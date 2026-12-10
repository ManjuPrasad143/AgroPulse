import bcrypt from "bcryptjs";
import { CropCategory, PrismaClient } from "../generated/prisma";
import type { Prisma } from "../generated/prisma";

const prisma = new PrismaClient();
const farmerCount = 700;
const buyerCount = 300;
const listingsPerFarmer = 3;

const firstNames = [
  "Aarav", "Asha", "Dev", "Gita", "Ishaan", "Jaya", "Kiran", "Leela",
  "Mohan", "Neha", "Om", "Pooja", "Ravi", "Sana", "Tara", "Vikram",
];
const lastNames = [
  "Patel", "Sharma", "Singh", "Reddy", "Kumar", "Devi", "Das", "Joshi",
  "Nair", "Rao", "Gupta", "Pawar", "Yadav", "Khan", "Mehta", "Iyer",
];
const villageNames = [
  "Rampur", "Lakshmipur", "Shivapur", "Anandpur", "Devgaon", "Kalyanpur",
  "Gopalpur", "Sundarpur", "Nandgaon", "Rajapur", "Haripur", "Madhopur",
];
const crops: Array<{ name: string; category: CropCategory; basePrice: number }> = [
  { name: "Tomato", category: CropCategory.VEGETABLES, basePrice: 1800 },
  { name: "Onion", category: CropCategory.VEGETABLES, basePrice: 2200 },
  { name: "Potato", category: CropCategory.VEGETABLES, basePrice: 1500 },
  { name: "Rice", category: CropCategory.GRAINS, basePrice: 3400 },
  { name: "Wheat", category: CropCategory.GRAINS, basePrice: 2800 },
  { name: "Maize", category: CropCategory.GRAINS, basePrice: 2100 },
  { name: "Tur Dal", category: CropCategory.PULSES, basePrice: 7600 },
  { name: "Groundnut", category: CropCategory.OILSEEDS, basePrice: 6200 },
  { name: "Cotton", category: CropCategory.OTHER, basePrice: 6800 },
  { name: "Banana", category: CropCategory.FRUITS, basePrice: 2400 },
  { name: "Chilli", category: CropCategory.SPICES, basePrice: 5400 },
];

function createRandom(seed: number) {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

async function main() {
  const demoPassword = process.env.DEMO_ACCOUNT_PASSWORD;
  if (!demoPassword || demoPassword.length < 12) {
    throw new Error("Set DEMO_ACCOUNT_PASSWORD to at least 12 characters before seeding demo accounts.");
  }

  const random = createRandom(20261210);
  const locations = await prisma.state.findMany({
    select: {
      id: true,
      name: true,
      districts: { select: { id: true, name: true } },
    },
  });
  const districts = locations.flatMap((state) =>
    state.districts.map((district) => ({ ...district, stateId: state.id, stateName: state.name })),
  );

  if (!districts.length) {
    throw new Error("No districts found. Run `npm run db:seed` to seed locations first.");
  }

  const passwordHash = await bcrypt.hash(demoPassword, 12);
  const users: Prisma.UserCreateManyInput[] = [];
  const profiles: Prisma.FarmerProfileCreateManyInput[] = [];
  const generatedFarmers: Array<{
    id: string;
    city: string;
    state: string;
    stateId: string;
    districtId: string;
    village: string;
    primaryCrops: string[];
  }> = [];

  for (let index = 1; index <= farmerCount + buyerCount; index += 1) {
    const isFarmer = index <= farmerCount;
    const farmerNumber = isFarmer ? index : index - farmerCount;
    const id = isFarmer
      ? `generated_farmer_${String(farmerNumber).padStart(4, "0")}`
      : `generated_buyer_${String(farmerNumber).padStart(4, "0")}`;
    const location = districts[Math.floor(random() * districts.length)]!;
    const village = `${villageNames[Math.floor(random() * villageNames.length)]} ${farmerNumber}`;
    const fullName = `${firstNames[Math.floor(random() * firstNames.length)]} ${lastNames[Math.floor(random() * lastNames.length)]}`;
    const phone = `+91${String(9000000000 + index).slice(-10)}`;
    const primaryCrops = Array.from(
      new Set(
        Array.from({ length: 1 + Math.floor(random() * 3) }, () =>
          crops[Math.floor(random() * crops.length)]!.name,
        ),
      ),
    );

    users.push({
      id,
      name: fullName,
      email: `sample.${isFarmer ? "farmer" : "buyer"}.${String(farmerNumber).padStart(4, "0")}@agropulse.demo`,
      password: passwordHash,
      role: isFarmer ? "FARMER" : "BUYER",
      phone,
      city: location.name,
      state: location.stateName,
      pincode: String(100000 + Math.floor(random() * 899999)),
      address: `${village}, ${location.name}`,
      trustScore: Math.round(random() * 100),
      totalRatings: Math.floor(random() * 50),
      avgRating: Math.round((3 + random() * 2) * 10) / 10,
    });

    if (isFarmer) {
      profiles.push({
        userId: id,
        phone,
        village,
        stateId: location.stateId,
        districtId: location.id,
        farmSizeAcres: Math.round((1 + random() * 49) * 10) / 10,
        primaryCrops,
      });
      generatedFarmers.push({
        id,
        city: location.name,
        state: location.stateName,
        stateId: location.stateId,
        districtId: location.id,
        village,
        primaryCrops,
      });
    }
  }

  const listings: Prisma.CropListingCreateManyInput[] = [];
  for (const [farmerIndex, farmer] of generatedFarmers.entries()) {
    for (let productIndex = 0; productIndex < listingsPerFarmer; productIndex += 1) {
      const crop = crops[Math.floor(random() * crops.length)]!;
      const quantity = Math.round((5 + random() * 195) * 10) / 10;
      const expectedPrice = Math.round(crop.basePrice * (0.8 + random() * 0.4));
      const sequence = farmerIndex * listingsPerFarmer + productIndex + 1;
      listings.push({
        id: `generated_listing_${String(sequence).padStart(5, "0")}`,
        farmerId: farmer.id,
        stateId: farmer.stateId,
        districtId: farmer.districtId,
        cropName: crop.name,
        category: crop.category,
        quantity,
        unit: "quintal",
        expectedPrice,
        minPrice: Math.round(expectedPrice * 0.9),
        description: `${crop.name} grown in ${farmer.village}, ${farmer.city}. Fresh produce available for local buyers.`,
        qualityGrade: ["A", "B", "Premium"][Math.floor(random() * 3)]!,
        isCertified: random() < 0.2,
        certifications: [],
        images: [],
        harvestLocation: `${farmer.village}, ${farmer.city}, ${farmer.state}`,
        harvestDate: new Date(Date.UTC(2026, Math.floor(random() * 12), 1 + Math.floor(random() * 27))),
        status: "ACTIVE",
        expiresAt: new Date(Date.now() + (7 + Math.floor(random() * 60)) * 24 * 60 * 60 * 1000),
      });
    }
  }

  const createdUsers = await prisma.user.createMany({ data: users, skipDuplicates: true });
  const createdProfiles = await prisma.farmerProfile.createMany({ data: profiles, skipDuplicates: true });
  const createdListings = await prisma.cropListing.createMany({ data: listings, skipDuplicates: true });
  const [persistedUsers, persistedProfiles, persistedListings, farmerDemo, buyerDemo] =
    await Promise.all([
      prisma.user.count({ where: { id: { startsWith: "generated_" } } }),
      prisma.farmerProfile.count({ where: { userId: { startsWith: "generated_farmer_" } } }),
      prisma.cropListing.count({ where: { id: { startsWith: "generated_listing_" } } }),
      prisma.user.findUnique({
        where: { email: "farmer@demo.com" },
        select: { role: true, password: true },
      }),
      prisma.user.findUnique({
        where: { email: "buyer@demo.com" },
        select: { role: true, password: true },
      }),
    ]);

  if (
    persistedUsers !== farmerCount + buyerCount ||
    persistedProfiles !== farmerCount ||
    persistedListings !== farmerCount * listingsPerFarmer ||
    farmerDemo?.role !== "FARMER" ||
    buyerDemo?.role !== "BUYER" ||
    !farmerDemo.password ||
    !buyerDemo.password ||
    !(await bcrypt.compare(demoPassword, farmerDemo.password)) ||
    !(await bcrypt.compare(demoPassword, buyerDemo.password))
  ) {
    throw new Error("Database verification failed for generated marketplace data or demo accounts.");
  }

  console.log(
    `Added ${createdUsers.count} generated users (${farmerCount} farmers, ${buyerCount} buyers), ` +
      `${createdProfiles.count} farmer profiles, and ${createdListings.count} active crop listings. ` +
      `Verified ${persistedUsers} users, ${persistedProfiles} profiles, and ${persistedListings} listings in PostgreSQL.`,
  );
  console.log("Generated marketplace accounts were verified.");
  console.log("Farmer email pattern: sample.farmer.0001@agropulse.demo");
  console.log("Buyer email pattern: sample.buyer.0001@agropulse.demo");
}

main()
  .catch((error: unknown) => {
    console.error("Marketplace demo seed failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
