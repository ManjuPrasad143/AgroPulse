# AgroPulse database and warehouse

## Database layout

The application uses PostgreSQL through Prisma. `User`, `CropListing`, and the existing marketplace, authentication, and messaging models remain the operational schema. `FarmerProfile` extends a farmer's `User` row and references `State` and `District`; active listings record their state and district IDs. District rows belong to one state.

Accepting a buyer's bid creates an operational `Sale` snapshot in the same transaction that marks the listing sold and rejects competing bids. Farmers and buyers see their own sales at `/dashboard/sales`; buyers can confirm receipt to mark a sale completed. Existing accepted bids were backfilled into this table by the marketplace sales migration. This operational table is separate from the seeded warehouse `fact_market_sales` data, which represents generated market-level analytics rather than app purchases.

The analytics warehouse is separate from the operational marketplace. Its snowflake is `dim_state` ← `dim_district` ← `dim_market`; `dim_crop` and `dim_date` are additional dimensions. `fact_market_sales` stores market/crop/date measures and is range-partitioned by year, with partitions for 2022, 2023, and 2024. A year outside this range needs a new partition before sales for that year can be inserted.

## Advanced DBMS concepts

- **OLAP roll-up:** `analytics.rollupByLocation` uses `GROUP BY ROLLUP(state, district)` to show district, state, and grand totals.
- **Drill-down:** `analytics.drillDownTime` groups by year, quarter, and month, allowing a yearly total to be examined at finer time grains.
- **Slice:** the season and year filters select a subset of the warehouse.
- **Dice:** optional state and crop-category filters restrict that subset across multiple dimensions.
- **Partitioning:** yearly range partitions on `sale_date` reduce the data scanned for date-bounded queries.
- **Indexing:** the fact table has a B-tree index on `(crop_id, market_id, sale_date)`, a B-tree index on `market_id`, and a BRIN index on `sale_date`. Marketplace filters are indexed separately on `CropListing`.
- **Materialized view:** `mv_monthly_crop_state` stores aggregate monthly crop/state results. `analytics.refreshSummary` refreshes it concurrently using its unique index.
- **Trigger:** `trg_price_spike_alert` inserts a `price_alerts` row when a new modal price is more than 1.25 times the previous 30-day average for the same crop and market.
- **Stored function:** `fn_monthly_report(year, month, state)` returns crop averages, total arrivals, and the market with the highest average modal price for that period.
- **Time-series analysis:** `analytics.movingAverage` aggregates daily modal prices and computes a trailing seven-day moving average with a window function.
- **Farmer AI chat:** `FarmerAssistantExchange` stores each signed-in user's question, answer, language, and timestamp. Rows are scoped to that user and cascade-delete with the account; the assistant uses only that farmer's saved farm profile and active listings as private context.
- **Neon AI Gateway:** `neon.ts` enables the branch-scoped gateway. After signing in with the Neon CLI, run `neon env pull --service ai-gateway` to add its credentials to the ignored local `.env`; the app discovers an enabled text model at runtime and prefers Gemini Flash when available. A local `GEMINI_API_KEY` remains a supported fallback.

Warehouse tables are created by the raw SQL migration because Prisma does not model PostgreSQL partitions, triggers, materialized views, or stored functions. Run the normal location seed after applying migrations to populate warehouse state, district, and market dimensions.

## Database connection and commands

Use the local Docker PostgreSQL setup with the values in `.env.example`, or provide your own PostgreSQL/Neon connection string in `.env`. Neon offers a free tier subject to its current usage limits; create an account with Neon and paste its connection string locally. Do not commit `.env` or paste database credentials into source files.

```powershell
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
# Set AUTH_SECRET in .env (for example: npx auth secret)
npm install
docker compose up -d db
npm run db:generate
npm run db:migrate
npm run db:seed
npm run db:seed:large
npm run db:studio
```

`npm run db:migrate:dev` is for creating/applying development migrations; `npm run db:migrate` deploys committed migrations. The location seed preserves existing demo seed behavior and existing mandi/AI prediction rows. The large warehouse seed appends at least 5,000 generated facts per run, restores the trigger after bulk loading, backfills alerts for seeded spikes, and refreshes the summary.

## Comparing query plans

Run the same query first with index scans disabled to inspect a sequential plan, then with the planner defaults to inspect the indexed plan. Use representative IDs available in the warehouse dimensions and compare `Execution Time` and buffer reads; timings depend on database size and hardware.

```sql
-- Sequential-plan baseline (before-index equivalent)
SET enable_indexscan = off;
SET enable_bitmapscan = off;
EXPLAIN (ANALYZE, BUFFERS)
SELECT sale_date, modal_price
FROM fact_market_sales
WHERE crop_id = 1 AND market_id = 1
  AND sale_date >= DATE '2024-01-01'
  AND sale_date < DATE '2025-01-01';
RESET enable_indexscan;
RESET enable_bitmapscan;

-- Planner-selected plan using available indexes
EXPLAIN (ANALYZE, BUFFERS)
SELECT sale_date, modal_price
FROM fact_market_sales
WHERE crop_id = 1 AND market_id = 1
  AND sale_date >= DATE '2024-01-01'
  AND sale_date < DATE '2025-01-01';
```
