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
import { authorizeRoles } from "../middleware/adminMiddleware.js";
import { validateObjectId } from "../middleware/validateMiddleware.js";

const router = express.Router();

// All notification routes require login
router.use(authMiddleware);

// Admin or Manager creates notification
router.post("/", authorizeRoles("admin", "manager"), createNotification);

// Get my notifications
router.get("/", getMyNotifications);

// Mark all as read (keep this before /:id)
router.put("/read-all", markAllNotificationsAsRead);

// Mark one notification as read
router.put("/:id/read", validateObjectId(), markNotificationAsRead);

// Delete my notification
router.delete("/:id", validateObjectId(), deleteNotification);

export default router;