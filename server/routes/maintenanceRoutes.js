import express from "express";

import {
    createMaintenanceRequest,
    getAllMaintenanceRequests,
    getMaintenanceById,
    updateMaintenanceStatus,
    assignMaintenanceToStaff,
    getMaintenanceByRoom,
} from "../controllers/maintenanceController.js";

import authMiddleware from "../middleware/authMiddleware.js";
import adminMiddleware, { authorizeRoles } from "../middleware/adminMiddleware.js";

const router = express.Router();

// Create maintenance request (Guest, Staff, Admin)
router.post(
    "/",
    authMiddleware,
    createMaintenanceRequest
);

// Get all maintenance requests (Admin, Manager, Staff)
router.get(
    "/",
    authMiddleware,
    authorizeRoles("admin", "manager", "receptionist", "staff"),
    getAllMaintenanceRequests
);

// Get single maintenance request (Admin, Manager)
router.get(
    "/:id",
    authMiddleware,
    authorizeRoles("admin", "manager", "receptionist"),
    getMaintenanceById
);

// Update maintenance status (Admin, Manager only)
router.patch(
    "/:id/status",
    authMiddleware,
    authorizeRoles("admin", "manager"),
    updateMaintenanceStatus
);

// Assign maintenance to staff (Admin, Manager only)
router.patch(
    "/:id/assign",
    authMiddleware,
    authorizeRoles("admin", "manager"),
    assignMaintenanceToStaff
);

// Get maintenance by room (Admin, Manager, Staff)
router.get(
    "/room/:roomId",
    authMiddleware,
    authorizeRoles("admin", "manager", "receptionist", "staff"),
    getMaintenanceByRoom
);

export default router;