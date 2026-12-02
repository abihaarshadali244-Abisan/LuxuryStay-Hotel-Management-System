import Review from "../models/Review.js";
import Room from "../models/Room.js";

// Create Review
export const createReview = async (req, res) => {
    try {
        const { room, rating, comment, category } = req.body;

        if (room) {
            const roomExists = await Room.findById(room);
            if (!roomExists) {
                return res.status(404).json({
                    success: false,
                    message: "Room not found!",
                });
            }
        }

        const review = await Review.create({
            user: req.user.id,
            room: room || null,
            rating,
            comment,
            category,
        });

        res.status(201).json({
            success: true,
            message: "Review created successfully!",
            review,
        });
    } catch (error) {
        res.status(400).json({
            success: false,
            message: error.message,
        });
    }
};

// Get All Reviews
export const getAllReviews = async (req, res) => {
    try {
        const filter = {};
        if (req.query.category) filter.category = req.query.category;
        if (req.query.room) filter.room = req.query.room;

        const reviews = await Review.find(filter)
            .populate("user", "fullName email")
            .populate("room", "roomNumber roomType")
            .sort({ createdAt: -1 });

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

// Get Review By ID
export const getReviewById = async (req, res) => {
    try {
        const review = await Review.findById(req.params.id)
            .populate("user", "fullName email")
            .populate("room", "roomNumber roomType");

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

// Update Review (Owner or Admin/Manager Only)
export const updateReview = async (req, res) => {
    try {
        const review = await Review.findById(req.params.id);

        if (!review) {
            return res.status(404).json({
                success: false,
                message: "Review not found!",
            });
        }

        const isPrivileged = ["admin", "manager"].includes(req.user.role);
        const isOwner = review.user.toString() === req.user.id;

        if (!isPrivileged && !isOwner) {
            return res.status(403).json({
                success: false,
                message: "Access denied. You can only edit your own review.",
            });
        }

        const { rating, comment, category } = req.body;
        if (rating !== undefined) review.rating = rating;
        if (comment !== undefined) review.comment = comment;
        if (category !== undefined) review.category = category;

        await review.save();

        res.status(200).json({
            success: true,
            message: "Review updated successfully!",
            review,
        });
    } catch (error) {
        res.status(400).json({
            success: false,
            message: error.message,
        });
    }
};

// Delete Review (Owner or Admin/Manager Only)
export const deleteReview = async (req, res) => {
    try {
        const review = await Review.findById(req.params.id);

        if (!review) {
            return res.status(404).json({
                success: false,
                message: "Review not found!",
            });
        }

        const isPrivileged = ["admin", "manager"].includes(req.user.role);
        const isOwner = review.user.toString() === req.user.id;

        if (!isPrivileged && !isOwner) {
            return res.status(403).json({
                success: false,
                message: "Access denied. You can only delete your own review.",
            });
        }

        await Review.findByIdAndDelete(req.params.id);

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
