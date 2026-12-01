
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

const router = express.Router();

// Only Admin and Manager can access reports
const authorizeRoles = (...roles) => {
    return (req, res, next) => {
        if (!req.user || !roles.includes(req.user.role)) {
            return res.status(403).json({
                success: false,
                message: "Access denied. You are not authorized.",
            });
        }

        next();
    };
};

// Authentication and authorization
router.use(authMiddleware);
router.use(authorizeRoles("admin", "manager"));

// Report Routes
router.get("/bookings", getBookingReport);
router.get("/revenue", getRevenueReport);
router.get("/occupancy", getOccupancyReport);
router.get("/guests", getGuestReport);
router.get("/reviews", getReviewReport);
router.get("/services", getServiceReport);
router.get("/housekeeping", getHousekeepingReport);
router.get("/maintenance", getMaintenanceReport);

export default router;
