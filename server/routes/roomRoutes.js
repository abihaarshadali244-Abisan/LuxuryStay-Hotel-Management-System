import express from "express";

import authMiddleware from "../middleware/authMiddleware.js";

import {
    createRoom,
    getAllRooms,
    getRoomById,
    updateRoom,
    deleteRoom,
} from "../controllers/roomController.js";

const router = express.Router();

// GET ALL ROOMS
router.get("/", getAllRooms);

// GET SINGLE ROOM
router.get("/:id", getRoomById);

// ADD NEW ROOM
router.post("/", authMiddleware, createRoom);

// UPDATE ROOM
router.put("/:id", authMiddleware, updateRoom);

// DELETE ROOM
router.delete("/:id", authMiddleware, deleteRoom);

export default router;