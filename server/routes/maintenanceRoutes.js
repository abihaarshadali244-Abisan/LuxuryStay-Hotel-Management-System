// ========================================
// LUXURYSTAY - MAINTENANCE ROUTES
// ========================================

import express from "express";

import {
    createMaintenance,
    getAllMaintenance,
    getMaintenanceById,
    assignMaintenance,
    updateMaintenanceStatus,
    deleteMaintenance,
} from "../controllers/maintenanceController.js";

import authMiddleware from "../middleware/authMiddleware.js";
import adminMiddleware from "../middleware/adminMiddleware.js";

const router = express.Router();

// Guest / Staff / Admin can create maintenance request
router.post("/", authMiddleware, createMaintenance);

// Authenticated users can view permitted requests
router.get("/", authMiddleware, getAllMaintenance);

// View one maintenance request
router.get("/:id", authMiddleware, getMaintenanceById);

// Only admin can assign tasks
router.put("/:id/assign", authMiddleware, adminMiddleware, assignMaintenance);

// Admin, manager or assigned staff can update status
router.put("/:id/status", authMiddleware, updateMaintenanceStatus);

// Only admin can delete requests
router.delete("/:id", authMiddleware, adminMiddleware, deleteMaintenance);

export default router;