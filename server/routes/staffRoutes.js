import express from "express";

import {
    createStaff,
    getAllStaff,
    getStaffById,
    updateStaff,
    deleteStaff,
} from "../controllers/staffController.js";

import protect from "../middleware/authMiddleware.js";

const router = express.Router();

// Create Staff
router.post("/", protect, createStaff);

// Get All Staff
router.get("/", protect, getAllStaff);

// Get Single Staff
router.get("/:id", protect, getStaffById);

// Update Staff
router.put("/:id", protect, updateStaff);

// Delete Staff
router.delete("/:id", protect, deleteStaff);

export default router;