ALTER TABLE "User"
    ADD COLUMN "liveLocationEnabled" BOOLEAN NOT NULL DEFAULT false,
    ADD COLUMN "liveLatitude" DOUBLE PRECISION,
    ADD COLUMN "liveLongitude" DOUBLE PRECISION,
    ADD COLUMN "liveLocationUpdatedAt" TIMESTAMP(3);
