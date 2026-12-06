// ========================================
// LUXURYSTAY - REVIEW CONTROLLER
// ========================================

import Review from "../models/Review.js";
import Booking from "../models/Booking.js";
import Room from "../models/Room.js";
import User from "../models/User.js";
import { authorizeRoles } from "../middleware/adminMiddleware.js";

// ========================================
// 1. CREATE REVIEW
// ========================================

export const createReview = async (req, res) => {
    try {
        const { room, rating, comment, category } = req.body;

        if (!room || !rating || rating < 1 || rating > 5 || !comment) {
            return res.status(400).json({
                success: false,
                message: "Room, rating (1-5), and comment are required.",
            });
        }

        // Check if room exists
        const roomExists = await Room.findById(room);
        if (!roomExists) {
            return res.status(404).json({
                success: false,
                message: "Room not found.",
            });
        }

        // Check if user has already reviewed this room
        const existingReview = await Review.findOne({
            user: req.user.id,
            room: room,
        });

        if (existingReview) {
            return res.status(409).json({
                success: false,
                message: "You have already reviewed this room.",
            });
        }

        const review = await Review.create({
            user: req.user.id,
            room,
            rating,
            comment,
            category: category || "Hotel",
        });

        res.status(201).json({
            success: true,
            message: "Review created successfully!",
            review,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

// ========================================
// 2. GET ALL REVIEWS FOR A ROOM
// ========================================

export const getReviewsByRoom = async (req, res) => {
    try {
        const { roomId } = req.params;
        const { category, minRating } = req.query;

        const filter = { room: roomId };

        if (category && category !== "all") {
            filter.category = category;
        }

        let reviews = await Review.find(filter)
            .populate("user", "fullName role")
            .sort({ createdAt: -1 });

        // Apply minRating filter if provided
        if (minRating) {
            const min = Number(minRating);
            if (!isNaN(min)) {
                reviews = reviews.filter((r) => r.rating >= min);
            }
        }

        res.status(200).json({
            success: true,
            totalReviews: reviews.length,
            reviews,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

// ========================================
// 3. GET REVIEW BY ID
// ========================================

export const getReviewById = async (req, res) => {
    try {
        const review = await Review.findById(req.params.id).populate(
            "user",
            "fullName role"
        );

        if (!review) {
            return res.status(404).json({
                success: false,
                message: "Review not found!",
            });
        }

        res.status(200).json({
            success: true,
            review,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

// ========================================
// 4. UPDATE REVIEW (Only by author or admin)
// ========================================

export const updateReview = async (req, res) => {
    try {
        const { rating, comment, category } = req.body;
        const review = await Review.findById(req.params.id);

        if (!review) {
            return res.status(404).json({
                success: false,
                message: "Review not found!",
            });
        }

        // Check if user is the author or admin
        if (review.user.toString() !== req.user.id && req.user.role !== "admin") {
            return res.status(403).json({
                success: false,
                message: "You can only update your own reviews.",
            });
        }

        if (rating !== undefined) {
            if (rating < 1 || rating > 5) {
                return res.status(400).json({
                    success: false,
                    message: "Rating must be between 1 and 5.",
                });
            }
            review.rating = rating;
        }

        if (comment !== undefined) {
            review.comment = comment;
        }

        if (category !== undefined) {
            review.category = category;
        }

        await review.save();

        res.status(200).json({
            success: true,
            message: "Review updated successfully!",
            review,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

// ========================================
// 5. DELETE REVIEW (Only by author or admin)
// ========================================

export const deleteReview = async (req, res) => {
    try {
        const review = await Review.findById(req.params.id);

        if (!review) {
            return res.status(404).json({
                success: false,
                message: "Review not found!",
            });
        }

        // Check if user is the author or admin
        if (review.user.toString() !== req.user.id && req.user.role !== "admin") {
            return res.status(403).json({
                success: false,
                message: "You can only delete your own reviews.",
            });
        }

        await review.deleteOne();

        res.status(200).json({
            success: true,
            message: "Review deleted successfully!",
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

export default {
    createReview,
    getReviewsByRoom,
    getReviewById,
    updateReview,
    deleteReview,
};