import express from "express";

import {
    createStaff,
    getAllStaff,
    getStaffById,
    updateStaff,
    updateStaffStatus,
    deleteStaff,
} from "../controllers/staffController.js";

import authMiddleware from "../middleware/authMiddleware.js";
import adminMiddleware, { authorizeRoles } from "../middleware/adminMiddleware.js";
import { validateObjectId } from "../middleware/validateMiddleware.js";

const router = express.Router();

// Create Staff (Admin Only)
router.post("/", authMiddleware, adminMiddleware, createStaff);

// Get All Staff (Admin or Manager)
router.get("/", authMiddleware, authorizeRoles("admin", "manager"), getAllStaff);

// Get Single Staff (Admin or Manager)
router.get("/:id", authMiddleware, authorizeRoles("admin", "manager"), validateObjectId(), getStaffById);

// Update Staff (Admin or Manager)
router.put("/:id", authMiddleware, authorizeRoles("admin", "manager"), validateObjectId(), updateStaff);

// Deactivate / Activate Staff (Admin Only)
router.patch("/:id/status", authMiddleware, adminMiddleware, validateObjectId(), updateStaffStatus);

// Delete Staff (Admin Only)
router.delete("/:id", authMiddleware, adminMiddleware, validateObjectId(), deleteStaff);

export default router;
