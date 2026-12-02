import express from "express";

import { getDemandForecast } from "../controllers/demandForecastController.js";
import authMiddleware from "../middleware/authMiddleware.js";
import { authorizeRoles } from "../middleware/adminMiddleware.js";

const router = express.Router();

router.use(authMiddleware);
router.use(authorizeRoles("admin", "manager"));

// Demand Forecast API
router.get("/", getDemandForecast);

export default router;
