import express from "express";

import { getPricingAnalytics } from "../controllers/pricingAnalyticsController.js";
import authMiddleware from "../middleware/authMiddleware.js";
import { authorizeRoles } from "../middleware/adminMiddleware.js";

const router = express.Router();

router.use(authMiddleware);
router.use(authorizeRoles("admin", "manager"));

// Pricing Analytics API
router.get("/", getPricingAnalytics);

export default router;
