require("dotenv").config();
const bcrypt = require("bcryptjs");
const connectDB = require("./config/db");
const mongoose = require("mongoose");
const cloudinary = require("./config/cloudinary");
const User = require("./models/User");
const Property = require("./models/Property");
const Booking = require("./models/Booking");
const {
  calculateAmounts,
  countNights,
  PLATFORM_FEE_PERCENT,
} = require("./utils/pricing");
const path = require("path");
const fs = require("fs");

const SALT_ROUNDS = 10;

const IMAGE_DIR = path.join(__dirname, "seed-images");

async function uploadSeedImage(folder, fileName, publicId) {
  const filePath = path.join(IMAGE_DIR, folder, fileName);
  const result = await cloudinary.uploader.upload(filePath, {
    folder: "nearaiims",
    public_id: publicId,
  });
  return result.secure_url;
}

async function uploadListingImages(folder, key, count) {
  const folderPath = path.join(IMAGE_DIR, folder);
  const available = fs
    .readdirSync(folderPath)
    .filter((name) => name.endsWith(".jpg")).length;
  const total = Math.min(count, available);
  const urls = [];
  for (let n = 1; n <= total; n++) {
    const url = await uploadSeedImage(folder, `${n}.jpg`, `${key}-${n}`);
    urls.push(url);
  }
  return urls;
}

// a date `days` from today at UTC midnight (the form parseDate returns)
function daysFromNow(days) {
  const date = new Date();
  date.setUTCHours(0, 0, 0, 0);
  date.setUTCDate(date.getUTCDate() + days);
  return date;
}

// creates a booking with the same price snapshot the reserve route saves
async function createBooking(
  property,
  renter,
  startDays,
  endDays,
  status,
  extra = {},
) {
  const startDate = daysFromNow(startDays);
  const endDate = daysFromNow(endDays);
  const nights = countNights(startDate, endDate);
  const amounts = calculateAmounts(
    property.pricePerNight,
    nights,
    PLATFORM_FEE_PERCENT,
  );
  const paid = ["confirmed", "cancelled", "refunded"].includes(status);

  return Booking.create({
    property: property._id,
    renter: renter._id,
    owner: property.owner,
    startDate,
    endDate,
    status,
    pricePerNight: property.pricePerNight,
    nights,
    amount: amounts.amount,
    platformFeePercent: PLATFORM_FEE_PERCENT,
    platformFeeAmount: amounts.platformFeeAmount,
    ownerPayoutAmount: amounts.ownerPayoutAmount,
    razorpayOrderId: `order_seed_${startDays}`,
    razorpayPaymentId: paid ? `pay_seed_${startDays}` : undefined,
    paidAt: paid ? new Date() : undefined,
    ...extra,
  });
}

async function seed() {
  await connectDB();

  // guard: refuse to run on any database except stayfinder_dev
  if (mongoose.connection.name !== "stayfinder_dev") {
    console.error(`Refusing to seed "${mongoose.connection.name}"`);
    process.exit(1);
  }

  console.log("Clearing existing data...");
  await Booking.deleteMany({});
  await Property.deleteMany({});
  await User.deleteMany({});

  const passwordHash = await bcrypt.hash("password123", SALT_ROUNDS);

  console.log("Creating users...");
  const asha = await User.create({
    name: "Asha Owner",
    email: "asha@test.com",
    passwordHash,
    phone: "9000000001",
  });

  const karan = await User.create({
    name: "Karan Owner",
    email: "karan@test.com",
    passwordHash,
    phone: "9000000002",
  });

  const priya = await User.create({
    name: "Priya Renter",
    email: "priya@test.com",
    passwordHash,
    phone: "9000000003",
  });

  const rahul = await User.create({
    name: "Rahul Dual",
    email: "rahul@test.com",
    passwordHash,
    phone: "9000000004",
  });

  const suresh = await User.create({
    name: "Suresh Owner",
    email: "suresh@test.com",
    passwordHash,
    phone: "9000000005",
  });

  const meena = await User.create({
    name: "Meena Owner",
    email: "meena@test.com",
    passwordHash,
    phone: "9000000006",
  });

  const deepak = await User.create({
    name: "Deepak Owner",
    email: "deepak@test.com",
    passwordHash,
    phone: "9000000007",
  });

  const anita = await User.create({
    name: "Anita Dual",
    email: "anita@test.com",
    passwordHash,
    phone: "9000000008",
  });

  const vikram = await User.create({
    name: "Vikram Renter",
    email: "vikram@test.com",
    passwordHash,
    phone: "9000000009",
  });

  const sunita = await User.create({
    name: "Sunita Renter",
    email: "sunita@test.com",
    passwordHash,
    phone: "9000000010",
  });

  const manoj = await User.create({
    name: "Manoj Renter",
    email: "manoj@test.com",
    passwordHash,
    phone: "9000000011",
  });

  console.log("Creating properties (uploading photos)...");
  const propertyA = await Property.create({
    owner: asha._id,
    propertyType: "Room",
    description: "Cozy single room, walking distance to AIIMS main gate.",
    location: "Tatibandh",
    address: "12 Tatibandh Road, Raipur",
    distanceFromAiimsKm: 0.5,
    pricePerNight: 900,
    amenities: ["furnished", "kitchenAccess"],
    ownerContactNumber: "9000000001",
    images: await uploadListingImages("room", "room-tatibandh", 3),
    isAvailable: true,
  });

  const propertyB = await Property.create({
    owner: asha._id,
    propertyType: "1 BHK",
    description: "Quiet 1BHK, ideal for a short family stay.",
    location: "Devendra Nagar",
    address: "45 Devendra Nagar, Raipur",
    distanceFromAiimsKm: 5,
    pricePerNight: 2000,
    amenities: ["furnished", "ac", "parking"],
    ownerContactNumber: "9000000001",
    images: await uploadListingImages("1bhk", "1bhk-devendra", 3),
    isAvailable: true,
  });

  const propertyC = await Property.create({
    owner: karan._id,
    propertyType: "PG",
    description: "Shared PG accommodation with meals included.",
    location: "Shankar Nagar",
    address: "9 Shankar Nagar, Raipur",
    distanceFromAiimsKm: 4,
    pricePerNight: 500,
    amenities: ["kitchenAccess"],
    ownerContactNumber: "9000000002",
    images: await uploadListingImages("pg", "pg-shankar", 3),
    isAvailable: true,
  });

  // deliberately unavailable, to test that UI state
  await Property.create({
    owner: rahul._id,
    propertyType: "2 BHK",
    description: "Spacious 2BHK, currently off the market.",
    location: "Pandri",
    address: "78 Pandri Main Road, Raipur",
    distanceFromAiimsKm: 6,
    pricePerNight: 2500,
    amenities: ["furnished", "ac"],
    ownerContactNumber: "9000000004",
    images: await uploadListingImages("2bhk", "2bhk-pandri", 3),
    isAvailable: false,
  });

  const propertyE = await Property.create({
    owner: karan._id,
    propertyType: "1 RK",
    description: "Compact studio with a small kitchen, good for one patient.",
    location: "Tatibandh",
    address: "3 Tatibandh Chowk, Raipur",
    distanceFromAiimsKm: 1,
    pricePerNight: 700,
    amenities: ["furnished", "kitchenAccess"],
    ownerContactNumber: "9000000002",
    images: await uploadListingImages("1rk", "1rk-tatibandh", 3),
  });

  const propertyF = await Property.create({
    owner: suresh._id,
    propertyType: "Room",
    description: "Budget room with a shared bathroom, easy auto access.",
    location: "Gudhiyari",
    address: "21 Gudhiyari Main Road, Raipur",
    distanceFromAiimsKm: 6,
    pricePerNight: 600,
    amenities: ["furnished"],
    ownerContactNumber: "9000000005",
    images: await uploadListingImages("room", "room-gudhiyari", 3),
  });

  const propertyG = await Property.create({
    owner: suresh._id,
    propertyType: "2 BHK",
    description: "Airy 2BHK with parking, suits a family of four.",
    location: "Avanti Vihar",
    address: "56 Avanti Vihar, Raipur",
    distanceFromAiimsKm: 6,
    pricePerNight: 2800,
    amenities: ["furnished", "ac", "kitchenAccess", "parking"],
    ownerContactNumber: "9000000005",
    images: await uploadListingImages("2bhk", "2bhk-avanti", 3),
  });

  const propertyH = await Property.create({
    owner: meena._id,
    propertyType: "Independent House",
    description: "Whole house with a garden, good for a long family stay.",
    location: "Pandri",
    address: "14 Pandri Colony, Raipur",
    distanceFromAiimsKm: 5,
    pricePerNight: 4500,
    amenities: ["furnished", "ac", "kitchenAccess", "parking"],
    ownerContactNumber: "9000000006",
    images: await uploadListingImages("house", "house-pandri", 3),
  });

  const propertyI = await Property.create({
    owner: meena._id,
    propertyType: "3 BHK",
    description: "Large 3BHK for a big family, with a dining area.",
    location: "Shankar Nagar",
    address: "33 Shankar Nagar, Raipur",
    distanceFromAiimsKm: 4,
    pricePerNight: 3500,
    amenities: ["furnished", "ac", "kitchenAccess"],
    ownerContactNumber: "9000000006",
    images: await uploadListingImages("3bhk", "3bhk-shankar", 3),
  });

  const propertyJ = await Property.create({
    owner: deepak._id,
    propertyType: "PG",
    description: "Two-sharing PG with study desks and a common kitchen.",
    location: "Devendra Nagar",
    address: "8 Devendra Nagar, Raipur",
    distanceFromAiimsKm: 5,
    pricePerNight: 450,
    amenities: ["kitchenAccess"],
    ownerContactNumber: "9000000007",
    images: await uploadListingImages("pg", "pg-devendra", 3),
  });

  const propertyK = await Property.create({
    owner: anita._id,
    propertyType: "1 BHK",
    description: "Bright 1BHK on the first floor, near a pharmacy.",
    location: "Samta Colony",
    address: "27 Samta Colony, Raipur",
    distanceFromAiimsKm: 7,
    pricePerNight: 1800,
    amenities: ["furnished", "ac"],
    ownerContactNumber: "9000000008",
    images: await uploadListingImages("1bhk", "1bhk-samta", 3),
  });

  const propertyL = await Property.create({
    owner: deepak._id,
    propertyType: "Independent House",
    description: "Peaceful independent house with a gated parking area.",
    location: "Tatibandh",
    address: "5 Tatibandh Colony, Raipur",
    distanceFromAiimsKm: 1.5,
    pricePerNight: 4000,
    amenities: ["furnished", "kitchenAccess", "parking"],
    ownerContactNumber: "9000000007",
    images: await uploadListingImages("house", "house-tatibandh", 3),
  });

  console.log("Creating bookings...");

  // confirmed - the renter sees the owner's contact number
  await createBooking(propertyA, priya, 10, 14, "confirmed");
  await createBooking(propertyB, rahul, 20, 23, "confirmed");

  // payment_pending - the popup was closed before paying
  await createBooking(propertyC, priya, 30, 35, "payment_pending");

  // payment_failed - the card was declined
  await createBooking(propertyC, rahul, 40, 45, "payment_failed");

  // more confirmed bookings, across different owners
  await createBooking(propertyE, vikram, 12, 15, "confirmed");
  await createBooking(propertyG, sunita, 18, 22, "confirmed");
  await createBooking(propertyH, manoj, 25, 30, "confirmed");
  await createBooking(propertyI, anita, 14, 17, "confirmed");
  await createBooking(propertyL, priya, 50, 54, "confirmed");

  // payment_pending and payment_failed
  await createBooking(propertyJ, sunita, 28, 33, "payment_pending");
  await createBooking(propertyK, vikram, 36, 38, "payment_failed");

  // cancelled, refund still pending
  await createBooking(propertyF, manoj, 45, 48, "cancelled", {
    cancelledAt: new Date(),
    refundId: "rfnd_seed_45",
    refundStatus: "pending",
  });

  // refund finished
  await createBooking(propertyK, manoj, 60, 62, "refunded", {
    cancelledAt: new Date(),
    refundId: "rfnd_seed_60",
    refundStatus: "processed",
  });

  console.log("Seed data created successfully.");
  console.log("All seeded users share the password: password123");
  console.log("  owners: asha, karan, suresh, meena, deepak (@test.com)");
  console.log("  dual role: rahul, anita - own listings and also book");
  console.log("  renters: priya, vikram, sunita, manoj");
  console.log("12 listings, 13 bookings across every payment status");
}

seed()
  .catch((error) => {
    console.error("Seeding failed:", error);
  })
  .finally(async () => {
    await mongoose.connection.close();
    process.exit();
  });
