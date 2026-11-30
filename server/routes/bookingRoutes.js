import express from "express";

import {
    createBooking,
    getAllBookings,
    getBookingById,
    cancelBooking,
    checkInGuest,
    checkOutGuest,
} from "../controllers/bookingController.js";

import authMiddleware from "../middleware/authMiddleware.js";
import adminMiddleware from "../middleware/adminMiddleware.js";

const router = express.Router();

// Create Booking (Logged-in User)
router.post("/", authMiddleware, createBooking);

// Get All Bookings (Admin gets all, Guest gets own)
router.get("/", authMiddleware, getAllBookings);

// Get Single Booking (Admin or Owner)
router.get("/:id", authMiddleware, getBookingById);

// Cancel Booking (Admin or Owner)
router.patch("/:id/cancel", authMiddleware, cancelBooking);

// Check-In Guest (Admin Only)
router.patch("/:id/checkin", authMiddleware, adminMiddleware, checkInGuest);

// Check-Out Guest (Admin Only)
router.patch("/:id/checkout", authMiddleware, adminMiddleware, checkOutGuest);

export default router;