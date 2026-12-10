import { z } from "zod";
import { Prisma } from "../../../../generated/prisma";

import { createTRPCRouter, protectedProcedure } from "~/server/api/trpc";

const categorySchema = z.enum([
  "GRAINS",
  "VEGETABLES",
  "FRUITS",
  "PULSES",
  "OILSEEDS",
  "SPICES",
  "OTHER",
]);

export const analyticsRouter = createTRPCRouter({
  rollupByLocation: protectedProcedure
    .input(z.object({ crop: z.string().min(1).max(80) }))
    .query(({ ctx, input }) =>
      ctx.db.$queryRaw<
        Array<{
          state: string;
          district: string;
          avg_modal_price: number;
          total_arrival_qtl: number;
          num_records: number;
        }>
      >(Prisma.sql`
        SELECT
          CASE WHEN GROUPING(s.state_name) = 1 THEN 'All states' ELSE s.state_name END AS state,
          CASE WHEN GROUPING(d.district_name) = 1 THEN 'All districts' ELSE d.district_name END AS district,
          AVG(f.modal_price)::float8 AS avg_modal_price,
          SUM(f.arrival_qtl)::float8 AS total_arrival_qtl,
          COUNT(*)::int AS num_records
        FROM fact_market_sales f
        JOIN dim_crop c ON c.crop_id = f.crop_id
        JOIN dim_market m ON m.market_id = f.market_id
        JOIN dim_district d ON d.district_id = m.district_id
        JOIN dim_state s ON s.state_id = d.state_id
        WHERE c.crop_name = ${input.crop}
        GROUP BY ROLLUP(s.state_name, d.district_name)
        ORDER BY GROUPING(s.state_name), s.state_name, GROUPING(d.district_name) DESC, d.district_name
      `),
    ),

  drillDownTime: protectedProcedure
    .input(z.object({ crop: z.string().min(1).max(80) }))
    .query(({ ctx, input }) =>
      ctx.db.$queryRaw<
        Array<{
          year: number;
          quarter: number | null;
          month_no: number | null;
          avg_modal_price: number;
          total_arrival_qtl: number;
        }>
      >(Prisma.sql`
        SELECT d.year, d.quarter, d.month_no,
               AVG(f.modal_price)::float8 AS avg_modal_price,
               SUM(f.arrival_qtl)::float8 AS total_arrival_qtl
        FROM fact_market_sales f
        JOIN dim_crop c ON c.crop_id = f.crop_id
        JOIN dim_date d ON d.full_date = f.sale_date
        WHERE c.crop_name = ${input.crop}
        GROUP BY ROLLUP(d.year, d.quarter, d.month_no)
        ORDER BY GROUPING(d.year), d.year, GROUPING(d.quarter), d.quarter,
                 GROUPING(d.month_no), d.month_no
      `),
    ),

  sliceDice: protectedProcedure
    .input(
      z.object({
        season: z.enum(["Kharif", "Rabi", "Zaid"]).optional(),
        state: z.string().min(1).optional(),
        category: categorySchema.optional(),
        years: z.array(z.number().int().min(2022).max(2024)).max(3).optional(),
      }),
    )
    .query(({ ctx, input }) => {
      const filters = [];
      if (input.season) filters.push(Prisma.sql`dt.season = ${input.season}`);
      if (input.state) filters.push(Prisma.sql`st.state_name = ${input.state}`);
      if (input.category)
        filters.push(Prisma.sql`c.category = ${input.category}`);
      if (input.years?.length)
        filters.push(Prisma.sql`dt.year = ANY(${input.years}::int[])`);
      const where = filters.length
        ? Prisma.sql`WHERE ${Prisma.join(filters, " AND ")}`
        : Prisma.empty;

      return ctx.db.$queryRaw<
        Array<{
          year: number;
          season: string;
          state_name: string;
          crop_name: string;
          category: string;
          avg_modal_price: number;
          total_arrival_qtl: number;
          num_records: number;
        }>
      >(Prisma.sql`
        SELECT dt.year, dt.season, st.state_name, c.crop_name, c.category,
               AVG(f.modal_price)::float8 AS avg_modal_price,
               SUM(f.arrival_qtl)::float8 AS total_arrival_qtl,
               COUNT(*)::int AS num_records
        FROM fact_market_sales f
        JOIN dim_date dt ON dt.full_date = f.sale_date
        JOIN dim_market m ON m.market_id = f.market_id
        JOIN dim_district d ON d.district_id = m.district_id
        JOIN dim_state st ON st.state_id = d.state_id
        JOIN dim_crop c ON c.crop_id = f.crop_id
        ${where}
        GROUP BY dt.year, dt.season, st.state_name, c.crop_name, c.category
        ORDER BY dt.year DESC, st.state_name, c.crop_name
      `);
    }),

  movingAverage: protectedProcedure
    .input(z.object({ crop: z.string().min(1).max(80) }))
    .query(({ ctx, input }) =>
      ctx.db.$queryRaw<
        Array<{
          sale_date: string;
          daily_avg_price: number;
          moving_avg_7_day: number;
        }>
      >(Prisma.sql`
        WITH daily_prices AS (
          SELECT f.sale_date, AVG(f.modal_price)::float8 AS daily_avg_price
          FROM fact_market_sales f
          JOIN dim_crop c ON c.crop_id = f.crop_id
          WHERE c.crop_name = ${input.crop}
          GROUP BY f.sale_date
        )
        SELECT sale_date::text AS sale_date, daily_avg_price,
               AVG(daily_avg_price) OVER (
                 ORDER BY sale_date ROWS BETWEEN 6 PRECEDING AND CURRENT ROW
               )::float8 AS moving_avg_7_day
        FROM daily_prices
        ORDER BY sale_date
      `),
    ),

  monthlySummary: protectedProcedure
    .input(
      z
        .object({
          state: z.string().min(1).optional(),
          season: z.enum(["Kharif", "Rabi", "Zaid"]).optional(),
          category: categorySchema.optional(),
        })
        .optional(),
    )
    .query(({ ctx, input }) => {
      const filters = [];
      if (input?.state)
        filters.push(Prisma.sql`summary.state_name = ${input.state}`);
      if (input?.season)
        filters.push(Prisma.sql`summary.season = ${input.season}`);
      if (input?.category)
        filters.push(Prisma.sql`crop.category = ${input.category}`);
      const where = filters.length
        ? Prisma.sql`WHERE ${Prisma.join(filters, " AND ")}`
        : Prisma.empty;

      return ctx.db.$queryRaw<
        Array<{
          year: number;
          month_no: number;
          season: string;
          state_name: string;
          crop_name: string;
          avg_modal_price: number;
          total_arrival_qtl: number;
          num_records: number;
        }>
      >(Prisma.sql`
        SELECT summary.year, summary.month_no, summary.season,
               summary.state_name, summary.crop_name,
               summary.avg_modal_price::float8 AS avg_modal_price,
               summary.total_arrival_qtl::float8 AS total_arrival_qtl,
               summary.num_records::int AS num_records
        FROM mv_monthly_crop_state summary
        JOIN dim_crop crop ON crop.crop_name = summary.crop_name
        ${where}
        ORDER BY summary.year DESC, summary.month_no DESC, summary.state_name, summary.crop_name
        LIMIT 500
      `);
    }),

  recentAlerts: protectedProcedure.query(({ ctx }) =>
    ctx.db.$queryRaw<
      Array<{
        alert_id: string;
        sale_date: string;
        crop_name: string;
        market_name: string;
        modal_price: number;
        average_30_day: number;
        created_at: Date;
      }>
    >(Prisma.sql`
      SELECT a.alert_id::text AS alert_id, a.sale_date::text AS sale_date,
             c.crop_name, m.market_name, a.modal_price::float8 AS modal_price,
             a.average_30_day::float8 AS average_30_day, a.created_at
      FROM price_alerts a
      JOIN dim_crop c ON c.crop_id = a.crop_id
      JOIN dim_market m ON m.market_id = a.market_id
      ORDER BY a.created_at DESC
      LIMIT 25
    `),
  ),

  refreshSummary: protectedProcedure.mutation(async ({ ctx }) => {
    await ctx.db
      .$executeRaw`REFRESH MATERIALIZED VIEW CONCURRENTLY mv_monthly_crop_state`;
    return { refreshed: true };
  }),
});
