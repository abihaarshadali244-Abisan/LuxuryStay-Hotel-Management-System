
import express from "express";

import { getPricingAnalytics } from "../controllers/pricingAnalyticsController.js";
import authMiddleware from "../middleware/authMiddleware.js";

const router = express.Router();

// Admin and Manager authorization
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

router.use(authMiddleware);
router.use(authorizeRoles("admin", "manager"));

// Pricing Analytics API
router.get("/", getPricingAnalytics);

export default router;
