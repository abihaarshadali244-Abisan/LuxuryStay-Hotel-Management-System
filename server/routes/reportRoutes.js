import express from "express";

import {
    getBookingReport,
    getRevenueReport,
    getOccupancyReport,
    getGuestReport,
    getReviewReport,
    getServiceReport,
    getHousekeepingReport,
    getMaintenanceReport,
} from "../controllers/reportController.js";

import authMiddleware from "../middleware/authMiddleware.js";
import { authorizeRoles } from "../middleware/adminMiddleware.js";

const router = express.Router();

// Authentication and authorization (Admin and Manager only)
router.use(authMiddleware);
router.use(authorizeRoles("admin", "manager"));

// Report Routes (support optional ?startDate=YYYY-MM-DD&endDate=YYYY-MM-DD)
router.get("/bookings", getBookingReport);
router.get("/revenue", getRevenueReport);
router.get("/occupancy", getOccupancyReport);
router.get("/guests", getGuestReport);
router.get("/reviews", getReviewReport);
router.get("/services", getServiceReport);
router.get("/housekeeping", getHousekeepingReport);
router.get("/maintenance", getMaintenanceReport);

export default router;
