import express from "express";

import authMiddleware from "../middleware/authMiddleware.js";
import adminMiddleware from "../middleware/adminMiddleware.js";

import {
    createRoom,
    getAllRooms,
    getRoomById,
    updateRoom,
    deleteRoom,
} from "../controllers/roomController.js";

const router = express.Router();

// GET ALL ROOMS (Public)
router.get("/", getAllRooms);

// GET SINGLE ROOM (Public)
router.get("/:id", getRoomById);

// ADD NEW ROOM (Admin Only)
router.post("/", authMiddleware, adminMiddleware, createRoom);

// UPDATE ROOM (Admin Only)
router.put("/:id", authMiddleware, adminMiddleware, updateRoom);

// DELETE ROOM (Admin Only)
router.delete("/:id", authMiddleware, adminMiddleware, deleteRoom);

export default router;