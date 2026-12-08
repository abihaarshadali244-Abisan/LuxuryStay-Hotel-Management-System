import express from "express";

import {
    createReview,
    getAllReviews,
    getReviewsByRoom,
    getReviewById,
    updateReview,
    deleteReview,
} from "../controllers/reviewController.js";

import authMiddleware from "../middleware/authMiddleware.js";
import adminMiddleware, { authorizeRoles } from "../middleware/adminMiddleware.js";

const router = express.Router();

// Get all reviews (Admin, Manager)
router.get(
    "/",
    authMiddleware,
    authorizeRoles("admin", "manager"),
    getAllReviews
);

// Create review (Guest, Staff)
router.post(
    "/",
    authMiddleware,
    createReview
);

// Get reviews for a room (Admin, Manager, Staff, Guest)
router.get(
    "/room/:roomId",
    authMiddleware,
    getReviewsByRoom
);

// Get single review (Admin, Manager)
router.get(
    "/:id",
    authMiddleware,
    authorizeRoles("admin", "manager"),
    getReviewById
);

// Update review (Author, Admin)
// Note: Could add role check in controller instead
router.patch(
    "/:id",
    authMiddleware,
    updateReview
);

// Delete review (Author, Admin)
router.delete(
    "/:id",
    authMiddleware,
    deleteReview
);

export default router;