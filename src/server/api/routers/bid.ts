import { z } from "zod";
import { TRPCError } from "@trpc/server";

import { createTRPCRouter, protectedProcedure, publicProcedure } from "~/server/api/trpc";
import { BidStatus, CropStatus } from "../../../../generated/prisma";

export const bidRouter = createTRPCRouter({

  create: protectedProcedure
    .input(
      z.object({
        listingId: z.string(),
        bidAmount: z.number().positive("Bid amount must be positive"),
        quantity: z.number().positive("Quantity must be positive").optional(),
        message: z.string().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      if (ctx.session.user.role !== "BUYER") {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "Only buyers can place bids",
        });
      }

      
      const listing = await ctx.db.cropListing.findUnique({
        where: { id: input.listingId },
        include: { farmer: true },
      });

      if (!listing) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Listing not found",
        });
      }

      if (listing.status !== CropStatus.ACTIVE) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "This listing is no longer active",
        });
      }

      const bidQuantity = input.quantity || listing.quantity;

      if (bidQuantity > listing.quantity) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "Requested quantity exceeds available quantity",
        });
      }

     
      const existingBid = await ctx.db.bid.findFirst({
        where: {
          listingId: input.listingId,
          buyerId: ctx.session.user.id,
          status: BidStatus.PENDING,
        },
      });

      if (existingBid) {
        
        const updated = await ctx.db.bid.update({
          where: { id: existingBid.id },
          data: {
            bidAmount: input.bidAmount,
            quantity: bidQuantity,
            totalAmount: input.bidAmount * bidQuantity,
            message: input.message,
          },
          include: {
            listing: {
              select: { id: true, cropName: true },
            },
          },
        });

        return updated;
      }

      
      const bid = await ctx.db.bid.create({
        data: {
          listingId: input.listingId,
          buyerId: ctx.session.user.id,
          bidAmount: input.bidAmount,
          quantity: bidQuantity,
          totalAmount: input.bidAmount * bidQuantity,
          message: input.message,
        },
        include: {
          listing: {
            select: { id: true, cropName: true },
          },
          buyer: {
            select: { id: true, name: true, image: true },
          },
        },
      });

      return bid;
    }),

  
  getForListing: publicProcedure
    .input(z.object({ listingId: z.string() }))
    .query(async ({ ctx, input }) => {
      const bids = await ctx.db.bid.findMany({
        where: { listingId: input.listingId },
        orderBy: { bidAmount: "desc" },
        include: {
          buyer: {
            select: {
              id: true,
              name: true,
              image: true,
              city: true,
              state: true,
              avgRating: true,
            },
          },
        },
      });

      return bids;
    }),

  
  getMyBids: protectedProcedure
    .input(
      z.object({
        status: z.nativeEnum(BidStatus).optional(),
      })
    )
    .query(async ({ ctx, input }) => {
      if (ctx.session.user.role !== "BUYER") {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "Only buyers can view their bids",
        });
      }

      const bids = await ctx.db.bid.findMany({
        where: {
          buyerId: ctx.session.user.id,
          ...(input.status && { status: input.status }),
        },
        orderBy: { createdAt: "desc" },
        include: {
          listing: {
            include: {
              farmer: {
                select: {
                  id: true,
                  name: true,
                  city: true,
                  state: true,
                  image: true,
                },
              },
            },
          },
        },
      });

      return bids;
    }),

  
  accept: protectedProcedure
    .input(z.object({ bidId: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const bid = await ctx.db.bid.findUnique({
        where: { id: input.bidId },
        include: { listing: true },
      });

      if (!bid) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Bid not found",
        });
      }

      if (bid.listing.farmerId !== ctx.session.user.id) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "You can only accept bids on your own listings",
        });
      }

      await ctx.db.$transaction(async (tx) => {
        const claimedListing = await tx.cropListing.updateMany({
          where: {
            id: bid.listingId,
            status: CropStatus.ACTIVE,
          },
          data: { status: CropStatus.SOLD },
        });

        if (claimedListing.count !== 1) {
          throw new TRPCError({
            code: "CONFLICT",
            message: "This listing is no longer available",
          });
        }

        const acceptedBid = await tx.bid.updateMany({
          where: {
            id: input.bidId,
            status: BidStatus.PENDING,
          },
          data: { status: BidStatus.ACCEPTED },
        });

        if (acceptedBid.count !== 1) {
          throw new TRPCError({
            code: "CONFLICT",
            message: "This bid is no longer pending",
          });
        }

        await tx.bid.updateMany({
          where: {
            listingId: bid.listingId,
            id: { not: input.bidId },
            status: BidStatus.PENDING,
          },
          data: { status: BidStatus.REJECTED },
        });

        await tx.sale.create({
          data: {
            bidId: bid.id,
            listingId: bid.listingId,
            farmerId: bid.listing.farmerId,
            buyerId: bid.buyerId,
            cropName: bid.listing.cropName,
            quantity: bid.quantity,
            unit: bid.listing.unit,
            unitPrice: bid.bidAmount,
            totalAmount: bid.totalAmount,
          },
        });
      });

      return { success: true };
    }),

  
  reject: protectedProcedure
    .input(z.object({ bidId: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const bid = await ctx.db.bid.findUnique({
        where: { id: input.bidId },
        include: { listing: true },
      });

      if (!bid) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Bid not found",
        });
      }

      if (bid.listing.farmerId !== ctx.session.user.id) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "You can only reject bids on your own listings",
        });
      }

      await ctx.db.bid.update({
        where: { id: input.bidId },
        data: { status: BidStatus.REJECTED },
      });

      return { success: true };
    }),

  
  cancel: protectedProcedure
    .input(z.object({ bidId: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const bid = await ctx.db.bid.findUnique({
        where: { id: input.bidId },
      });

      if (!bid) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Bid not found",
        });
      }

      if (bid.buyerId !== ctx.session.user.id) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "You can only cancel your own bids",
        });
      }

      if (bid.status !== BidStatus.PENDING) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "Only pending bids can be cancelled",
        });
      }

      await ctx.db.bid.delete({
        where: { id: input.bidId },
      });

      return { success: true };
    }),

  // Get buyer dashboard stats
  getStats: protectedProcedure.query(async ({ ctx }) => {
    if (ctx.session.user.role !== "BUYER") {
      throw new TRPCError({
        code: "FORBIDDEN",
        message: "Only buyers can view their stats",
      });
    }

    const [activeBids, acceptedBids, totalSpent] = await Promise.all([
      ctx.db.bid.count({
        where: { buyerId: ctx.session.user.id, status: BidStatus.PENDING },
      }),
      ctx.db.bid.count({
        where: { buyerId: ctx.session.user.id, status: BidStatus.ACCEPTED },
      }),
      ctx.db.bid.aggregate({
        where: { buyerId: ctx.session.user.id, status: BidStatus.ACCEPTED },
        _sum: { totalAmount: true },
      }),
    ]);

    return {
      activeBids,
      acceptedBids,
      totalSpent: totalSpent._sum.totalAmount ?? 0,
    };
  }),
});
