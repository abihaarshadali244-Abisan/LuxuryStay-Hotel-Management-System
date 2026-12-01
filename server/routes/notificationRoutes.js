// ========================================
// LUXURYSTAY - NOTIFICATION ROUTES
// ========================================

import express from "express";

import {
    createNotification,
    getMyNotifications,
    markNotificationAsRead,
    markAllNotificationsAsRead,
    deleteNotification,
} from "../controllers/notificationController.js";

import authMiddleware from "../middleware/authMiddleware.js";
import adminMiddleware from "../middleware/adminMiddleware.js";

const router = express.Router();

// All notification routes require login
router.use(authMiddleware);

// Admin creates notification
router.post("/", adminMiddleware, createNotification);

// Get my notifications
router.get("/", getMyNotifications);

// Mark all as read (keep this before /:id)
router.put("/read-all", markAllNotificationsAsRead);

// Mark one notification as read
router.put("/:id/read", markNotificationAsRead);

// Delete my notification
router.delete("/:id", deleteNotification);

export default router;