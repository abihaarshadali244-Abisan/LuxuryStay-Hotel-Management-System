import express from "express";

import authMiddleware from "../middleware/authMiddleware.js";
import adminMiddleware, { authorizeRoles } from "../middleware/adminMiddleware.js";
import { validateObjectId } from "../middleware/validateMiddleware.js";

import {
    createRoom,
    getAllRooms,
    checkRoomAvailability,
    getRoomById,
    updateRoom,
    updateRoomStatus,
    deleteRoom,
} from "../controllers/roomController.js";

const router = express.Router();

// GET ALL ROOMS (Public)
router.get("/", getAllRooms);

// CHECK AVAILABILITY BY DATES (Public - must come before /:id)
router.get("/availability", checkRoomAvailability);

// GET SINGLE ROOM (Public)
router.get("/:id", validateObjectId(), getRoomById);

// ADD NEW ROOM (Admin or Manager)
router.post("/", authMiddleware, authorizeRoles("admin", "manager"), createRoom);

// UPDATE ROOM (Admin or Manager)
router.put("/:id", authMiddleware, authorizeRoles("admin", "manager"), validateObjectId(), updateRoom);

// REAL-TIME ROOM STATUS UPDATE (Staff, Receptionist, Manager, Admin)
router.patch(
    "/:id/status",
    authMiddleware,
    authorizeRoles("admin", "manager", "receptionist", "staff"),
    validateObjectId(),
    updateRoomStatus
);

// DELETE ROOM (Admin Only)
router.delete("/:id", authMiddleware, adminMiddleware, validateObjectId(), deleteRoom);

export default router;
