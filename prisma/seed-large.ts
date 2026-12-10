import { Prisma, PrismaClient } from "../generated/prisma";

const prisma = new PrismaClient();
const batchSize = 1000;
const rowCount = 5000;

const cropPrices: Record<string, number> = {
  Tomato: 1800,
  Onion: 2200,
  Potato: 1500,
  Rice: 3400,
  Wheat: 2800,
  Maize: 2100,
  "Tur Dal": 7600,
  Groundnut: 6200,
  Cotton: 6800,
  Sugarcane: 360,
};

function randomDateInRange() {
  const start = Date.UTC(2023, 0, 1);
  const end = Date.UTC(2024, 11, 31);
  return new Date(start + Math.floor(Math.random() * (end - start + 1)))
    .toISOString()
    .slice(0, 10);
}

async function main() {
  const markets = await prisma.$queryRaw<Array<{ market_id: number }>>`
    SELECT market_id FROM dim_market ORDER BY market_id
  `;
  const crops = await prisma.$queryRaw<
    Array<{ crop_id: number; crop_name: string }>
  >`
    SELECT crop_id, crop_name FROM dim_crop
    WHERE crop_name IN ('Tomato', 'Onion', 'Potato', 'Rice', 'Wheat', 'Maize',
                        'Tur Dal', 'Groundnut', 'Cotton', 'Sugarcane')
    ORDER BY crop_id
  `;
  if (!markets.length || crops.length !== Object.keys(cropPrices).length) {
    throw new Error(
      "Warehouse dimensions are empty. Run `npm run db:seed` first.",
    );
  }

  const rows = Array.from({ length: rowCount }, () => {
    const crop = crops[Math.floor(Math.random() * crops.length)]!;
    const saleDate = randomDateInRange();
    const month = Number(saleDate.slice(5, 7));
    const seasonalFactor =
      month >= 6 && month <= 10 ? 1.12 : month <= 2 ? 0.94 : 1;
    const noise = 0.92 + Math.random() * 0.16;
    const spikeFactor = Math.random() < 0.01 ? 1.35 + Math.random() * 0.3 : 1;
    const modalPrice =
      Math.round(
        cropPrices[crop.crop_name]! *
          seasonalFactor *
          noise *
          spikeFactor *
          100,
      ) / 100;
    const spread = 0.04 + Math.random() * 0.08;
    const arrival = Math.round((5 + Math.random() * 295) * 1000) / 1000;
    return {
      saleDate,
      marketId: markets[Math.floor(Math.random() * markets.length)]!.market_id,
      cropId: crop.crop_id,
      arrival,
      minPrice: Math.round(modalPrice * (1 - spread) * 100) / 100,
      maxPrice: Math.round(modalPrice * (1 + spread) * 100) / 100,
      modalPrice,
    };
  });

  await prisma.$executeRaw`ALTER TABLE fact_market_sales DISABLE TRIGGER trg_price_spike_alert`;
  try {
    for (let offset = 0; offset < rows.length; offset += batchSize) {
      const batch = rows.slice(offset, offset + batchSize);
      const values = batch.map(
        (row) => Prisma.sql`(
        ${row.saleDate}::date, ${row.marketId}, ${row.cropId}, ${row.arrival},
        ${row.minPrice}, ${row.maxPrice}, ${row.modalPrice}
      )`,
      );
      await prisma.$executeRaw(Prisma.sql`
        INSERT INTO fact_market_sales
          (sale_date, market_id, crop_id, arrival_qtl, min_price, max_price, modal_price)
        VALUES ${Prisma.join(values)}
      `);
      console.log(
        `Inserted ${Math.min(offset + batchSize, rows.length)} of ${rows.length} sales`,
      );
    }
  } finally {
    await prisma.$executeRaw`ALTER TABLE fact_market_sales ENABLE TRIGGER trg_price_spike_alert`;
  }

  await prisma.$executeRaw`
    INSERT INTO price_alerts
      (sale_id, sale_date, crop_id, market_id, modal_price, average_30_day)
    SELECT candidate.sale_id, candidate.sale_date, candidate.crop_id, candidate.market_id,
           candidate.modal_price, baseline.average_30_day
    FROM fact_market_sales candidate
    CROSS JOIN LATERAL (
      SELECT AVG(previous.modal_price)::NUMERIC(12, 2) AS average_30_day
      FROM fact_market_sales previous
      WHERE previous.crop_id = candidate.crop_id
        AND previous.market_id = candidate.market_id
        AND previous.sale_date >= candidate.sale_date - 30
        AND previous.sale_date < candidate.sale_date
    ) baseline
    WHERE baseline.average_30_day IS NOT NULL
      AND baseline.average_30_day > 0
      AND candidate.modal_price > baseline.average_30_day * 1.25
    ON CONFLICT (sale_id, sale_date) DO NOTHING
  `;
  await prisma.$executeRaw`REFRESH MATERIALIZED VIEW CONCURRENTLY mv_monthly_crop_state`;
  console.log(
    `Seeded ${rows.length} fact_market_sales rows and refreshed monthly summary.`,
  );
}

main()
  .catch((error: unknown) => {
    console.error("Large warehouse seed failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
