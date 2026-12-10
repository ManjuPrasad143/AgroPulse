CREATE TABLE "State" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    CONSTRAINT "State_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "State_name_key" ON "State"("name");

CREATE TABLE "District" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "stateId" TEXT NOT NULL,
    "latitude" DOUBLE PRECISION,
    "longitude" DOUBLE PRECISION,
    CONSTRAINT "District_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "District_stateId_name_key" ON "District"("stateId", "name");
CREATE INDEX "District_stateId_idx" ON "District"("stateId");
ALTER TABLE "District" ADD CONSTRAINT "District_stateId_fkey"
    FOREIGN KEY ("stateId") REFERENCES "State"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "FarmerProfile" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "phone" TEXT,
    "village" TEXT,
    "stateId" TEXT NOT NULL,
    "districtId" TEXT NOT NULL,
    "farmSizeAcres" DOUBLE PRECISION,
    "primaryCrops" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "FarmerProfile_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "FarmerProfile_userId_key" ON "FarmerProfile"("userId");
CREATE INDEX "FarmerProfile_stateId_idx" ON "FarmerProfile"("stateId");
CREATE INDEX "FarmerProfile_districtId_idx" ON "FarmerProfile"("districtId");
ALTER TABLE "FarmerProfile" ADD CONSTRAINT "FarmerProfile_userId_fkey"
    FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "FarmerProfile" ADD CONSTRAINT "FarmerProfile_stateId_fkey"
    FOREIGN KEY ("stateId") REFERENCES "State"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "FarmerProfile" ADD CONSTRAINT "FarmerProfile_districtId_fkey"
    FOREIGN KEY ("districtId") REFERENCES "District"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "CropListing" ADD COLUMN "districtId" TEXT;
ALTER TABLE "CropListing" ADD COLUMN "stateId" TEXT;
CREATE INDEX "CropListing_status_stateId_districtId_category_expectedPrice_idx"
    ON "CropListing"("status", "stateId", "districtId", "category", "expectedPrice");
CREATE INDEX "CropListing_stateId_idx" ON "CropListing"("stateId");
CREATE INDEX "CropListing_districtId_idx" ON "CropListing"("districtId");
CREATE INDEX "CropListing_expectedPrice_idx" ON "CropListing"("expectedPrice");
ALTER TABLE "CropListing" ADD CONSTRAINT "CropListing_stateId_fkey"
    FOREIGN KEY ("stateId") REFERENCES "State"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "CropListing" ADD CONSTRAINT "CropListing_districtId_fkey"
    FOREIGN KEY ("districtId") REFERENCES "District"("id") ON DELETE SET NULL ON UPDATE CASCADE;
