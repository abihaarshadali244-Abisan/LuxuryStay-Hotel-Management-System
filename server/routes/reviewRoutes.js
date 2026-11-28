
import express from "express";

import {
  createReview,
  getAllReviews,
  getReviewById,
  updateReview,
  deleteReview,
} from "../controllers/reviewController.js";

import authMiddleware from "../middleware/authMiddleware.js";

const router = express.Router();

// Create Review
router.post("/", authMiddleware, createReview);

// Get All Reviews
router.get("/", getAllReviews);

// Get Review By ID
router.get("/:id", getReviewById);

// Update Review
router.put("/:id", authMiddleware, updateReview);

// Delete Review
router.delete("/:id", authMiddleware, deleteReview);

export default router;
