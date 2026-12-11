import { z } from "zod";
import { TRPCError } from "@trpc/server";

import { BidStatus } from "../../../../generated/prisma";
import {
  createTRPCRouter,
  protectedProcedure,
  publicProcedure,
} from "~/server/api/trpc";

const LIVE_LOCATION_MAX_AGE_MS = 2 * 60 * 1000;

export const locationRouter = createTRPCRouter({
  getStates: publicProcedure.query(({ ctx }) =>
    ctx.db.state.findMany({
      orderBy: { name: "asc" },
      select: { id: true, name: true },
    }),
  ),

  getDistrictsByState: publicProcedure
    .input(z.object({ stateId: z.string().min(1) }))
    .query(({ ctx, input }) =>
      ctx.db.district.findMany({
        where: { stateId: input.stateId },
        orderBy: { name: "asc" },
        select: { id: true, name: true, stateId: true },
      }),
    ),

  getMyLiveLocationSharing: protectedProcedure.query(async ({ ctx }) => {
    if (ctx.session.user.role !== "FARMER") {
      throw new TRPCError({
        code: "FORBIDDEN",
        message: "Only farmers can manage live location sharing",
      });
    }

    const farmer = await ctx.db.user.findUnique({
      where: { id: ctx.session.user.id },
      select: {
        liveLocationEnabled: true,
        liveLocationUpdatedAt: true,
        liveLatitude: true,
        liveLongitude: true,
      },
    });

    if (!farmer) {
      throw new TRPCError({ code: "NOT_FOUND", message: "Farmer not found" });
    }

    const age = farmer.liveLocationUpdatedAt
      ? Date.now() - farmer.liveLocationUpdatedAt.getTime()
      : Number.POSITIVE_INFINITY;

    return {
      enabled: farmer.liveLocationEnabled,
      isLive:
        farmer.liveLocationEnabled &&
        age >= 0 &&
        age <= LIVE_LOCATION_MAX_AGE_MS &&
        farmer.liveLatitude !== null &&
        farmer.liveLongitude !== null,
      updatedAt: farmer.liveLocationUpdatedAt,
    };
  }),

  enableLiveLocationSharing: protectedProcedure.mutation(async ({ ctx }) => {
    if (ctx.session.user.role !== "FARMER") {
      throw new TRPCError({
        code: "FORBIDDEN",
        message: "Only farmers can share live location",
      });
    }

    await ctx.db.user.update({
      where: { id: ctx.session.user.id },
      data: {
        liveLocationEnabled: true,
        liveLatitude: null,
        liveLongitude: null,
        liveLocationUpdatedAt: null,
      },
    });

    return { enabled: true };
  }),

  updateMyLiveLocation: protectedProcedure
    .input(
      z.object({
        latitude: z.number().min(-90).max(90),
        longitude: z.number().min(-180).max(180),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      if (ctx.session.user.role !== "FARMER") {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "Only farmers can update live location",
        });
      }

      const result = await ctx.db.user.updateMany({
        where: {
          id: ctx.session.user.id,
          role: "FARMER",
          liveLocationEnabled: true,
        },
        data: {
          liveLatitude: input.latitude,
          liveLongitude: input.longitude,
          liveLocationUpdatedAt: new Date(),
        },
      });

      if (result.count !== 1) {
        throw new TRPCError({
          code: "PRECONDITION_FAILED",
          message: "Enable live location sharing before sending your location",
        });
      }

      return { updated: true };
    }),

  disableLiveLocationSharing: protectedProcedure.mutation(async ({ ctx }) => {
    if (ctx.session.user.role !== "FARMER") {
      throw new TRPCError({
        code: "FORBIDDEN",
        message: "Only farmers can manage live location sharing",
      });
    }

    await ctx.db.user.update({
      where: { id: ctx.session.user.id },
      data: {
        liveLocationEnabled: false,
        liveLatitude: null,
        liveLongitude: null,
        liveLocationUpdatedAt: null,
      },
    });

    return { enabled: false };
  }),

  getLiveLocationForListing: publicProcedure
    .input(z.object({ listingId: z.string().min(1) }))
    .query(async ({ ctx, input }) => {
      const listing = await ctx.db.cropListing.findUnique({
        where: { id: input.listingId },
        select: {
          district: { select: { name: true } },
          state: { select: { name: true } },
          farmer: {
            select: {
              city: true,
              state: true,
              liveLocationEnabled: true,
              liveLatitude: true,
              liveLongitude: true,
              liveLocationUpdatedAt: true,
            },
          },
        },
      });

      if (!listing) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Listing not found",
        });
      }

      const buyerId =
        ctx.session?.user.role === "BUYER" ? ctx.session.user.id : undefined;
      const acceptedBid = buyerId
        ? await ctx.db.bid.findFirst({
            where: {
              listingId: input.listingId,
              buyerId,
              status: BidStatus.ACCEPTED,
            },
            select: { id: true },
          })
        : null;

      const age = listing.farmer.liveLocationUpdatedAt
        ? Date.now() - listing.farmer.liveLocationUpdatedAt.getTime()
        : Number.POSITIVE_INFINITY;
      const isLive =
        listing.farmer.liveLocationEnabled &&
        age >= 0 &&
        age <= LIVE_LOCATION_MAX_AGE_MS &&
        listing.farmer.liveLatitude !== null &&
        listing.farmer.liveLongitude !== null;

      return {
        district: listing.district?.name ?? null,
        city: listing.farmer.city,
        state: listing.state?.name ?? listing.farmer.state,
        isLive,
        updatedAt: isLive ? listing.farmer.liveLocationUpdatedAt : null,
        exactLocation:
          isLive && acceptedBid
            ? {
                latitude: listing.farmer.liveLatitude,
                longitude: listing.farmer.liveLongitude,
              }
            : null,
      };
    }),
});
