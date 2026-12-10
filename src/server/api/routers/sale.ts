import { TRPCError } from "@trpc/server";
import { z } from "zod";

import { SaleStatus } from "../../../../generated/prisma";
import { createTRPCRouter, protectedProcedure } from "~/server/api/trpc";

export const saleRouter = createTRPCRouter({
  getMine: protectedProcedure.query(async ({ ctx }) => {
    const user = ctx.session.user;
    const where =
      user.role === "FARMER"
        ? { farmerId: user.id }
        : user.role === "BUYER"
          ? { buyerId: user.id }
          : null;

    if (!where) {
      throw new TRPCError({
        code: "FORBIDDEN",
        message: "Only farmers and buyers can view marketplace sales",
      });
    }

    return ctx.db.sale.findMany({
      where,
      orderBy: { createdAt: "desc" },
      include: {
        farmer: {
          select: { id: true, name: true },
        },
        buyer: {
          select: { id: true, name: true },
        },
        listing: {
          select: {
            id: true,
            district: {
              select: {
                name: true,
                state: { select: { name: true } },
              },
            },
            state: { select: { name: true } },
          },
        },
      },
    });
  }),

  markCompleted: protectedProcedure
    .input(z.object({ saleId: z.string().min(1) }))
    .mutation(async ({ ctx, input }) => {
      if (ctx.session.user.role !== "BUYER") {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "Only the buyer can confirm a completed purchase",
        });
      }

      const updated = await ctx.db.sale.updateMany({
        where: {
          id: input.saleId,
          buyerId: ctx.session.user.id,
          status: SaleStatus.CONFIRMED,
        },
        data: {
          status: SaleStatus.COMPLETED,
          completedAt: new Date(),
        },
      });

      if (updated.count !== 1) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "No confirmable purchase was found",
        });
      }

      return { success: true };
    }),
});
