import express from "express";

import {
    getSettings,
    updateHotelSettings,
    createSettingBackup,
    listBackups,
    triggerBackup,
} from "../controllers/settingController.js";

import authMiddleware from "../middleware/authMiddleware.js";
import adminMiddleware, { authorizeRoles } from "../middleware/adminMiddleware.js";

const router = express.Router();

// Get hotel settings (Admin, Manager, Receptionist)
router.get(
    "/",
    authMiddleware,
    authorizeRoles("admin", "manager", "receptionist"),
    getSettings
);

// Update hotel settings (Admin only)
router.patch(
    "/",
    authMiddleware,
    adminMiddleware,
    updateHotelSettings
);

// Create setting backup (Admin only)
router.post(
    "/backup",
    authMiddleware,
    adminMiddleware,
    createSettingBackup
);

// List backups (Admin only)
router.get(
    "/backups",
    authMiddleware,
    adminMiddleware,
    listBackups
);

// Trigger backup restore (Admin only)
router.post(
    "/restore",
    authMiddleware,
    adminMiddleware,
    triggerBackup
);

export default router;