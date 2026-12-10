import { z } from "zod";
import { TRPCError } from "@trpc/server";

import {
  createTRPCRouter,
  protectedProcedure,
  publicProcedure,
} from "~/server/api/trpc";

const farmerProfileSelection = {
  id: true,
  name: true,
  phone: true,
  avgRating: true,
  totalRatings: true,
  trustScore: true,
  farmerProfile: {
    select: {
      phone: true,
      village: true,
      farmSizeAcres: true,
      primaryCrops: true,
      district: { select: { name: true } },
      state: { select: { name: true } },
    },
  },
  cropListings: {
    orderBy: { createdAt: "desc" as const },
    select: {
      id: true,
      cropName: true,
      category: true,
      quantity: true,
      unit: true,
      expectedPrice: true,
      qualityGrade: true,
      status: true,
      createdAt: true,
      district: { select: { name: true } },
      state: { select: { name: true } },
    },
  },
} as const;

const publicFarmerProfileSelection = {
  id: true,
  name: true,
  city: true,
  state: true,
  avgRating: true,
  totalRatings: true,
  trustScore: true,
  farmerProfile: {
    select: {
      district: { select: { name: true } },
      state: { select: { name: true } },
    },
  },
  cropListings: {
    orderBy: { createdAt: "desc" as const },
    where: { status: "ACTIVE" as const },
    select: {
      id: true,
      cropName: true,
      category: true,
      quantity: true,
      unit: true,
      expectedPrice: true,
      qualityGrade: true,
      district: { select: { name: true } },
      state: { select: { name: true } },
    },
  },
} as const;

export const farmerRouter = createTRPCRouter({
  getMyProfile: protectedProcedure.query(async ({ ctx }) => {
    const farmer = await ctx.db.user.findUnique({
      where: { id: ctx.session.user.id },
      select: farmerProfileSelection,
    });
    if (!farmer) {
      throw new TRPCError({ code: "NOT_FOUND", message: "User not found" });
    }
    return farmer;
  }),

  getPublicProfile: publicProcedure
    .input(z.object({ id: z.string().min(1) }))
    .query(({ ctx, input }) =>
      ctx.db.user.findUnique({
        where: { id: input.id, role: "FARMER", isActive: true },
        select: publicFarmerProfileSelection,
      }),
    ),
});
