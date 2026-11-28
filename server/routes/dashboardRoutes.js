
import express from "express";

import {
  getDashboardStats,
  getRecentBookings,
} from "../controllers/dashboardController.js";

import authMiddleware from "../middleware/authMiddleware.js";

const router = express.Router();

// Dashboard Statistics
router.get("/stats", authMiddleware, getDashboardStats);

// Recent Bookings
router.get("/recent-bookings", authMiddleware, getRecentBookings);

export default router;
