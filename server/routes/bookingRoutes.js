import express from "express";

import {
    createBooking,
    getAllBookings,
    getBookingById,
    confirmBooking,
    updatePaymentStatus,
    assignRoomToBooking,
    cancelBooking,
    checkInGuest,
    checkOutGuest,
    updateExperienceStatus,
} from "../controllers/bookingController.js";

import authMiddleware from "../middleware/authMiddleware.js";
import { authorizeRoles } from "../middleware/adminMiddleware.js";
import { validateObjectId } from "../middleware/validateMiddleware.js";

const router = express.Router();

// Create Booking (Logged-in User or Staff for Guest)
router.post("/", authMiddleware, createBooking);

// Get All Bookings (Admin/Manager/Receptionist get all, Guest gets own)
router.get("/", authMiddleware, getAllBookings);

// Get Single Booking (Staff or Owner)
router.get("/:id", authMiddleware, validateObjectId(), getBookingById);

// Confirm Booking (Admin / Manager / Receptionist)
router.patch(
    "/:id/confirm",
    authMiddleware,
    authorizeRoles("admin", "manager", "receptionist"),
    validateObjectId(),
    confirmBooking
);

// Update Payment Status (Admin / Manager / Receptionist)
router.patch(
    "/:id/payment",
    authMiddleware,
    authorizeRoles("admin", "manager", "receptionist"),
    validateObjectId(),
    updatePaymentStatus
);

// Assign / Reassign Room (Admin / Manager / Receptionist)
router.patch(
    "/:id/assign-room",
    authMiddleware,
    authorizeRoles("admin", "manager", "receptionist"),
    validateObjectId(),
    assignRoomToBooking
);

// Cancel Booking (Staff or Owner)
router.patch("/:id/cancel", authMiddleware, validateObjectId(), cancelBooking);

// Spa / Gym / Kids area pass — record arrival / departure (staff only)
router.patch(
    "/:id/experiences/:experienceId",
    authMiddleware,
    authorizeRoles("admin", "manager", "receptionist"),
    validateObjectId(),
    updateExperienceStatus
);

// Check-In Guest (Admin / Manager / Receptionist)
router.patch(
    "/:id/checkin",
    authMiddleware,
    authorizeRoles("admin", "manager", "receptionist"),
    validateObjectId(),
    checkInGuest
);

// Check-Out Guest (Admin / Manager / Receptionist)
router.patch(
    "/:id/checkout",
    authMiddleware,
    authorizeRoles("admin", "manager", "receptionist"),
    validateObjectId(),
    checkOutGuest
);

export default router;
