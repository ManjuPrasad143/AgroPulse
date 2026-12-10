CREATE TYPE "SaleStatus" AS ENUM ('CONFIRMED', 'COMPLETED');

CREATE TABLE "Sale" (
    "id" TEXT NOT NULL,
    "bidId" TEXT NOT NULL,
    "listingId" TEXT NOT NULL,
    "farmerId" TEXT NOT NULL,
    "buyerId" TEXT NOT NULL,
    "cropName" TEXT NOT NULL,
    "quantity" DOUBLE PRECISION NOT NULL,
    "unit" TEXT NOT NULL,
    "unitPrice" DOUBLE PRECISION NOT NULL,
    "totalAmount" DOUBLE PRECISION NOT NULL,
    "status" "SaleStatus" NOT NULL DEFAULT 'CONFIRMED',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "completedAt" TIMESTAMP(3),

    CONSTRAINT "Sale_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "Sale_bidId_key" ON "Sale"("bidId");
CREATE INDEX "Sale_farmerId_createdAt_idx" ON "Sale"("farmerId", "createdAt");
CREATE INDEX "Sale_buyerId_createdAt_idx" ON "Sale"("buyerId", "createdAt");
CREATE INDEX "Sale_status_idx" ON "Sale"("status");

ALTER TABLE "Sale" ADD CONSTRAINT "Sale_bidId_fkey"
    FOREIGN KEY ("bidId") REFERENCES "Bid"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Sale" ADD CONSTRAINT "Sale_listingId_fkey"
    FOREIGN KEY ("listingId") REFERENCES "CropListing"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Sale" ADD CONSTRAINT "Sale_farmerId_fkey"
    FOREIGN KEY ("farmerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Sale" ADD CONSTRAINT "Sale_buyerId_fkey"
    FOREIGN KEY ("buyerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

INSERT INTO "Sale" (
    "id", "bidId", "listingId", "farmerId", "buyerId", "cropName",
    "quantity", "unit", "unitPrice", "totalAmount", "status",
    "createdAt", "updatedAt"
)
SELECT
    'sale_' || md5(b."id"),
    b."id",
    listing."id",
    listing."farmerId",
    b."buyerId",
    listing."cropName",
    b."quantity",
    listing."unit",
    b."bidAmount",
    b."totalAmount",
    'CONFIRMED',
    b."createdAt",
    b."updatedAt"
FROM "Bid" b
JOIN "CropListing" listing ON listing."id" = b."listingId"
WHERE b."status" = 'ACCEPTED'
ON CONFLICT ("bidId") DO NOTHING;
