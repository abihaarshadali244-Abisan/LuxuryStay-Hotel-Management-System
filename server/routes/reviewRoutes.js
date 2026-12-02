import express from "express";

import {
    createReview,
    getAllReviews,
    getReviewById,
    updateReview,
    deleteReview,
} from "../controllers/reviewController.js";

import authMiddleware from "../middleware/authMiddleware.js";
import { validateObjectId } from "../middleware/validateMiddleware.js";

const router = express.Router();

// Create Review
router.post("/", authMiddleware, createReview);

// Get All Reviews
router.get("/", getAllReviews);

// Get Review By ID
router.get("/:id", validateObjectId(), getReviewById);

// Update Review (Owner or Admin/Manager)
router.put("/:id", authMiddleware, validateObjectId(), updateReview);

// Delete Review (Owner or Admin/Manager)
router.delete("/:id", authMiddleware, validateObjectId(), deleteReview);

export default router;
