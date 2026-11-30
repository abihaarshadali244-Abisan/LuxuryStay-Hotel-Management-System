import express from "express";

import {
    createStaff,
    getAllStaff,
    getStaffById,
    updateStaff,
    deleteStaff,
} from "../controllers/staffController.js";

import authMiddleware from "../middleware/authMiddleware.js";
import adminMiddleware from "../middleware/adminMiddleware.js";

const router = express.Router();

// Create Staff (Admin Only)
router.post("/", authMiddleware, adminMiddleware, createStaff);

// Get All Staff (Admin Only)
router.get("/", authMiddleware, adminMiddleware, getAllStaff);

// Get Single Staff (Admin Only)
router.get("/:id", authMiddleware, adminMiddleware, getStaffById);

// Update Staff (Admin Only)
router.put("/:id", authMiddleware, adminMiddleware, updateStaff);

// Delete Staff (Admin Only)
router.delete("/:id", authMiddleware, adminMiddleware, deleteStaff);

export default router;