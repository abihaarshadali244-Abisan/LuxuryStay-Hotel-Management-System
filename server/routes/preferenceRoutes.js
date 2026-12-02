
import express from "express";
import authMiddleware from "../middleware/authMiddleware.js";

import {
    getPreferences,
    updatePreferences,
} from "../controllers/preferenceController.js";

const router = express.Router();

// Get logged-in user preferences
router.get("/", authMiddleware, getPreferences);

// Update logged-in user preferences
router.put("/", authMiddleware, updatePreferences);

export default router;
