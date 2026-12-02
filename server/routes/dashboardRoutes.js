import express from "express";

import {
    getDashboardStats,
    getRecentBookings,
} from "../controllers/dashboardController.js";

import authMiddleware from "../middleware/authMiddleware.js";
import { authorizeRoles } from "../middleware/adminMiddleware.js";

const router = express.Router();

router.use(authMiddleware);
router.use(authorizeRoles("admin", "manager", "receptionist"));

// Dashboard Statistics
router.get("/stats", getDashboardStats);

// Recent Bookings
router.get("/recent-bookings", getRecentBookings);

export default router;
