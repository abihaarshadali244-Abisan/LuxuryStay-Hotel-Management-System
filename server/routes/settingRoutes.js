// ========================================
// LUXURYSTAY - SETTINGS ROUTES
// ========================================

import express from "express";

import {
    getSettings,
    updateSettings,
    triggerBackup,
    getBackups,
} from "../controllers/settingController.js";

import authMiddleware from "../middleware/authMiddleware.js";
import adminMiddleware from "../middleware/adminMiddleware.js";

const router = express.Router();

// View hotel settings (login required)
router.get("/", authMiddleware, getSettings);

// Update settings (Admin only)
router.put("/", authMiddleware, adminMiddleware, updateSettings);

// Database backup endpoints (Admin only)
router.post("/backup", authMiddleware, adminMiddleware, triggerBackup);
router.get("/backups", authMiddleware, adminMiddleware, getBackups);

export default router;
