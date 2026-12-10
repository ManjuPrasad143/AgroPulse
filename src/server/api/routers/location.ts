import { z } from "zod";

import { createTRPCRouter, publicProcedure } from "~/server/api/trpc";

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
});
