CREATE TABLE dim_state (
    state_id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    source_state_id TEXT UNIQUE,
    state_name TEXT NOT NULL UNIQUE
);
CREATE TABLE dim_district (
    district_id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    source_district_id TEXT UNIQUE,
    district_name TEXT NOT NULL,
    state_id INTEGER NOT NULL REFERENCES dim_state(state_id),
    latitude DOUBLE PRECISION,
    longitude DOUBLE PRECISION,
    UNIQUE (state_id, district_name)
);
CREATE TABLE dim_market (
    market_id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    market_name TEXT NOT NULL,
    district_id INTEGER NOT NULL REFERENCES dim_district(district_id),
    UNIQUE (district_id, market_name)
);
CREATE TABLE dim_crop (
    crop_id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    crop_name TEXT NOT NULL UNIQUE,
    category TEXT NOT NULL
);
CREATE TABLE dim_date (
    full_date DATE PRIMARY KEY,
    day INTEGER NOT NULL,
    week INTEGER NOT NULL,
    month_no INTEGER NOT NULL,
    month_name TEXT NOT NULL,
    quarter INTEGER NOT NULL,
    year INTEGER NOT NULL,
    season TEXT NOT NULL CHECK (season IN ('Kharif', 'Rabi', 'Zaid')),
    is_weekend BOOLEAN NOT NULL
);

INSERT INTO dim_state (source_state_id, state_name)
SELECT "id", "name" FROM "State"
ON CONFLICT (state_name) DO NOTHING;
INSERT INTO dim_district (source_district_id, district_name, state_id, latitude, longitude)
SELECT d."id", d."name", s.state_id, d."latitude", d."longitude"
FROM "District" d
JOIN dim_state s ON s.source_state_id = d."stateId"
ON CONFLICT (source_district_id) DO NOTHING;
INSERT INTO dim_market (market_name, district_id)
SELECT district_name || ' Market', district_id FROM dim_district
ON CONFLICT (district_id, market_name) DO NOTHING;
INSERT INTO dim_crop (crop_name, category) VALUES
    ('Tomato', 'VEGETABLES'), ('Onion', 'VEGETABLES'), ('Potato', 'VEGETABLES'),
    ('Rice', 'GRAINS'), ('Wheat', 'GRAINS'), ('Maize', 'GRAINS'),
    ('Tur Dal', 'PULSES'), ('Groundnut', 'OILSEEDS'), ('Cotton', 'OTHER'),
    ('Sugarcane', 'OTHER')
ON CONFLICT (crop_name) DO NOTHING;

INSERT INTO dim_date (full_date, day, week, month_no, month_name, quarter, year, season, is_weekend)
SELECT d::date, EXTRACT(DAY FROM d)::integer, EXTRACT(WEEK FROM d)::integer,
       EXTRACT(MONTH FROM d)::integer, TO_CHAR(d, 'FMMonth'),
       EXTRACT(QUARTER FROM d)::integer, EXTRACT(YEAR FROM d)::integer,
       CASE
         WHEN EXTRACT(MONTH FROM d) BETWEEN 6 AND 10 THEN 'Kharif'
         WHEN EXTRACT(MONTH FROM d) IN (11, 12, 1, 2) THEN 'Rabi'
         ELSE 'Zaid'
       END,
       EXTRACT(ISODOW FROM d) IN (6, 7)
FROM generate_series('2022-01-01'::date, '2024-12-31'::date, '1 day'::interval) AS d
ON CONFLICT (full_date) DO NOTHING;

CREATE TABLE fact_market_sales (
    sale_id BIGINT GENERATED ALWAYS AS IDENTITY,
    sale_date DATE NOT NULL,
    market_id INTEGER NOT NULL REFERENCES dim_market(market_id),
    crop_id INTEGER NOT NULL REFERENCES dim_crop(crop_id),
    arrival_qtl NUMERIC(12, 3) NOT NULL CHECK (arrival_qtl >= 0),
    min_price NUMERIC(12, 2) NOT NULL CHECK (min_price >= 0),
    max_price NUMERIC(12, 2) NOT NULL CHECK (max_price >= min_price),
    modal_price NUMERIC(12, 2) NOT NULL CHECK (modal_price >= 0),
    PRIMARY KEY (sale_id, sale_date)
) PARTITION BY RANGE (sale_date);
CREATE TABLE fact_market_sales_2022 PARTITION OF fact_market_sales
    FOR VALUES FROM ('2022-01-01') TO ('2023-01-01');
CREATE TABLE fact_market_sales_2023 PARTITION OF fact_market_sales
    FOR VALUES FROM ('2023-01-01') TO ('2024-01-01');
CREATE TABLE fact_market_sales_2024 PARTITION OF fact_market_sales
    FOR VALUES FROM ('2024-01-01') TO ('2025-01-01');
CREATE INDEX fact_market_sales_crop_market_date_idx
    ON fact_market_sales (crop_id, market_id, sale_date);
CREATE INDEX fact_market_sales_market_idx ON fact_market_sales (market_id);
CREATE INDEX fact_market_sales_date_brin_idx ON fact_market_sales USING BRIN (sale_date);

CREATE TABLE price_alerts (
    alert_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    sale_id BIGINT NOT NULL,
    sale_date DATE NOT NULL,
    crop_id INTEGER NOT NULL REFERENCES dim_crop(crop_id),
    market_id INTEGER NOT NULL REFERENCES dim_market(market_id),
    modal_price NUMERIC(12, 2) NOT NULL,
    average_30_day NUMERIC(12, 2) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (sale_id, sale_date) REFERENCES fact_market_sales(sale_id, sale_date) ON DELETE CASCADE
);
CREATE INDEX price_alerts_created_at_idx ON price_alerts(created_at DESC);
CREATE UNIQUE INDEX price_alerts_sale_key ON price_alerts(sale_id, sale_date);

CREATE FUNCTION fn_price_spike_alert() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
    baseline NUMERIC(12, 2);
BEGIN
    SELECT AVG(previous.modal_price)::NUMERIC(12, 2)
    INTO baseline
    FROM fact_market_sales previous
    WHERE previous.crop_id = NEW.crop_id
      AND previous.market_id = NEW.market_id
      AND previous.sale_date >= NEW.sale_date - 30
      AND previous.sale_date < NEW.sale_date;

    IF baseline IS NOT NULL AND baseline > 0 AND NEW.modal_price > baseline * 1.25 THEN
        INSERT INTO price_alerts (sale_id, sale_date, crop_id, market_id, modal_price, average_30_day)
        VALUES (NEW.sale_id, NEW.sale_date, NEW.crop_id, NEW.market_id, NEW.modal_price, baseline);
    END IF;
    RETURN NEW;
END;
$$;
CREATE TRIGGER trg_price_spike_alert
AFTER INSERT ON fact_market_sales
FOR EACH ROW EXECUTE FUNCTION fn_price_spike_alert();

CREATE MATERIALIZED VIEW mv_monthly_crop_state AS
SELECT dd.year, dd.month_no, dd.season, ds.state_name,
       dc.crop_name, AVG(f.modal_price)::NUMERIC(12, 2) AS avg_modal_price,
       SUM(f.arrival_qtl)::NUMERIC(14, 3) AS total_arrival_qtl,
       COUNT(*)::BIGINT AS num_records
FROM fact_market_sales f
JOIN dim_date dd ON dd.full_date = f.sale_date
JOIN dim_market dm ON dm.market_id = f.market_id
JOIN dim_district ddis ON ddis.district_id = dm.district_id
JOIN dim_state ds ON ds.state_id = ddis.state_id
JOIN dim_crop dc ON dc.crop_id = f.crop_id
GROUP BY dd.year, dd.month_no, dd.season, ds.state_name, dc.crop_name;
CREATE UNIQUE INDEX mv_monthly_crop_state_unique_idx
    ON mv_monthly_crop_state (year, month_no, season, state_name, crop_name);

CREATE FUNCTION fn_monthly_report(p_year INTEGER, p_month INTEGER, p_state TEXT)
RETURNS TABLE(crop TEXT, avg_price NUMERIC, total_quantity NUMERIC, best_market TEXT)
LANGUAGE sql STABLE AS $$
    WITH selected_sales AS (
        SELECT dc.crop_name, dm.market_name, f.modal_price, f.arrival_qtl
        FROM fact_market_sales f
        JOIN dim_date dd ON dd.full_date = f.sale_date
        JOIN dim_market dm ON dm.market_id = f.market_id
        JOIN dim_district ddis ON ddis.district_id = dm.district_id
        JOIN dim_state ds ON ds.state_id = ddis.state_id
        JOIN dim_crop dc ON dc.crop_id = f.crop_id
        WHERE dd.year = p_year AND dd.month_no = p_month AND ds.state_name = p_state
    ),
    crop_totals AS (
        SELECT crop_name, AVG(modal_price)::NUMERIC AS avg_price,
               SUM(arrival_qtl)::NUMERIC AS total_quantity
        FROM selected_sales GROUP BY crop_name
    ),
    ranked_markets AS (
        SELECT crop_name, market_name,
               ROW_NUMBER() OVER (PARTITION BY crop_name ORDER BY AVG(modal_price) DESC) AS position
        FROM selected_sales
        GROUP BY crop_name, market_name
    )
    SELECT totals.crop_name, totals.avg_price, totals.total_quantity, markets.market_name
    FROM crop_totals totals
    JOIN ranked_markets markets ON markets.crop_name = totals.crop_name AND markets.position = 1
    ORDER BY totals.crop_name;
$$;
