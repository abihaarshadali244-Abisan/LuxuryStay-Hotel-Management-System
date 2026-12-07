// ========================================
// LUXURYSTAY - SEED ROOMS
// ========================================
import dotenv from "dotenv";
import connectDB from "../config/db.js";
import Room from "../models/Room.js";

dotenv.config({ override: true });

const AMENITIES = {
  Standard: ["Wi-Fi", "Air conditioning", "Mini bar", "City view", "Safe", "Turndown"],
  Deluxe: ["Wi-Fi", "Air conditioning", "Mini bar", "City view", "Safe", "Turndown", "Balcony", "Bathtub"],
  Luxury: ["Wi-Fi", "Air conditioning", "Mini bar", "Panoramic view", "Safe", "Turndown", "Balcony", "Jacuzzi", "Butler service", "Lounge access", "Two bedrooms", "Private lounge", "Mini kitchen"],
};

const GALLERY_BY_TYPE = {
  Standard: ["/images/standard-room.jpg", "/images/marble-bath.jpg"],
  Deluxe: ["/images/deluxe-room.jpg", "/images/marble-bath.jpg"],
  Luxury: [
    "/images/luxury-bedroom.jpg",
    "/images/suite.jpg",
    "/images/luxury-living.jpg",
    "/images/luxury-kitchen.jpg",
    "/images/marble-bath.jpg",
  ],
};

const DESCRIPTIONS = {
  Standard: "Comfortable standard room with marble bath, blackout drapes and a bed dressed in linen.",
  Deluxe: "Spacious deluxe room with balcony, bathtub and skyline views.",
  Luxury: "Luxury residence with two bedrooms, a private lounge and a mini kitchen (espresso machine and wine fridge), plus panoramic views, jacuzzi and butler service.",
};

const PRICES = {
  Standard: [8000, 9000, 9500, 10000, 10500, 11000, 11500, 12000],
  Deluxe: [15000, 16500, 18000, 19500, 21000, 22500, 24000, 25500],
  Luxury: [32000, 34500, 37000, 39500, 42000, 44500, 47000, 49500],
};

const STATUSES = ["Available", "Available", "Available", "Available", "Available", "Available", "Available", "Occupied", "Reserved", "Cleaning"];

const seedRooms = async () => {
  try {
    await connectDB();

    const roomsToCreate = [];
    let counter = 0;

    for (const type of ["Standard", "Deluxe", "Luxury"]) {
      for (let i = 1; i <= 15; i++) {
        const roomNumber = `${type === "Standard" ? 1 : type === "Deluxe" ? 2 : 3}${String(i).padStart(2, "0")}`;
        const priceList = PRICES[type];
        const price = priceList[(i - 1) % priceList.length];
        const floor = Math.ceil(i / 5) + (type === "Standard" ? 0 : type === "Deluxe" ? 1 : 2);
        const capacity = type === "Standard" ? 2 : type === "Deluxe" ? (i % 2 === 0 ? 3 : 2) : (i % 2 === 0 ? 4 : 3);
        const status = STATUSES[counter % STATUSES.length];

        roomsToCreate.push({
          roomNumber,
          roomType: type,
          pricePerNight: price,
          capacity,
          floor,
          description: DESCRIPTIONS[type],
          amenities: AMENITIES[type],
          images: GALLERY_BY_TYPE[type],
          status,
        });
        counter++;
      }
    }

    let created = 0;
    let skipped = 0;
    for (const room of roomsToCreate) {
      const existing = await Room.findOne({ roomNumber: room.roomNumber });
      if (existing) {
        skipped++;
        continue;
      }
      await Room.create(room);
      created++;
    }

    console.log(`Seed complete. Created: ${created}, Skipped (existing): ${skipped}. Total target: ${roomsToCreate.length}`);
  } catch (error) {
    console.log("Error:", error.message);
  } finally {
    process.exit();
  }
};

seedRooms();
