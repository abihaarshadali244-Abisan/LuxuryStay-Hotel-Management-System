import express from "express";

import {
    createBooking,
    getAllBookings,
    getBookingById,
    cancelBooking,
    checkInGuest,
    checkOutGuest,
} from "../controllers/bookingController.js";

import protect from "../middleware/authMiddleware.js";

const router = express.Router();

// Create Booking
router.post("/", protect, createBooking);

// Get All Bookings
router.get("/", protect, getAllBookings);

// Get Single Booking
router.get("/:id", protect, getBookingById);

// Cancel Booking
router.patch("/:id/cancel", protect, cancelBooking);

// Check-In Guest
router.patch("/:id/checkin", protect, checkInGuest);

// Check-Out Guest
router.patch("/:id/checkout", protect, checkOutGuest);

export default router;