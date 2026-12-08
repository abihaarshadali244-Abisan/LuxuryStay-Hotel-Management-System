import express from "express";

import {
    createHousekeepingTask,
    getAllHousekeepingTasks,
    getHousekeepingTaskById,
    updateHousekeepingTask,
    assignStaffToTask,
    autoGenerateCleaningTask,
    completeHousekeepingTask,
} from "../controllers/housekeepingController.js";

import authMiddleware from "../middleware/authMiddleware.js";
import adminMiddleware, { authorizeRoles } from "../middleware/adminMiddleware.js";

const router = express.Router();

// Create housekeeping task (Admin / Manager / Receptionist only)
router.post(
    "/",
    authMiddleware,
    authorizeRoles("admin", "manager", "receptionist"),
    createHousekeepingTask
);

// Get all housekeeping tasks (Admin / Manager / Receptionist / Staff)
router.get(
    "/",
    authMiddleware,
    authorizeRoles("admin", "manager", "receptionist", "staff"),
    getAllHousekeepingTasks
);

// Get single housekeeping task (Admin / Manager / Receptionist)
router.get(
    "/:id",
    authMiddleware,
    authorizeRoles("admin", "manager", "receptionist"),
    getHousekeepingTaskById
);

// Update housekeeping task status (Admin / Manager / Receptionist only)
router.patch(
    "/:id",
    authMiddleware,
    authorizeRoles("admin", "manager", "receptionist"),
    updateHousekeepingTask
);

// Complete housekeeping task (Admin / Manager / Receptionist / Staff)
router.patch(
    "/:id/complete",
    authMiddleware,
    authorizeRoles("admin", "manager", "receptionist", "staff"),
    completeHousekeepingTask
);

// Assign staff to task (Admin / Manager / Receptionist only)
router.patch(
    "/:id/assign-staff",
    authMiddleware,
    authorizeRoles("admin", "manager", "receptionist"),
    assignStaffToTask
);

// Auto-generate cleaning task on check-out (Admin / Manager / Receptionist only)
router.post(
    "/booking/:bookingId/auto-clean",
    authMiddleware,
    authorizeRoles("admin", "manager", "receptionist"),
    autoGenerateCleaningTask
);

export default router;