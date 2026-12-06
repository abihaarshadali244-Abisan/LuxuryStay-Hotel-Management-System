import Review from "../models/Review.js";
import Room from "../models/Room.js";
import Booking from "../models/Booking.js";

// Create Review
export const createReview = async (req, res) => {
    try {
        const { room, roomType, rating, comment, category, phone, numberOfGuests, booking } = req.body;

        if (room) {
            const roomExists = await Room.findById(room);
            if (!roomExists) {
                return res.status(404).json({
                    success: false,
                    message: "Room not found!",
                });
            }
        }

        let checkInDate = null;
        let checkOutDate = null;
        let resolvedRoom = room || null;
        let resolvedGuests = numberOfGuests || 1;

        if (booking) {
            const b = await Booking.findById(booking);
            if (!b) {
                return res.status(404).json({ success: false, message: "Booking not found!" });
            }
            if (b.guest.toString() !== req.user.id) {
                return res.status(403).json({ success: false, message: "You can only review your own stay." });
            }
            if (b.bookingStatus !== "Checked-Out") {
                return res.status(400).json({ success: false, message: "You can review only after checkout." });
            }
            // prevent duplicate review for same booking
            const existing = await Review.findOne({ booking: b._id });
            if (existing) {
                return res.status(409).json({ success: false, message: "You already reviewed this stay." });
            }
            checkInDate = b.checkInDate;
            checkOutDate = b.checkedOutAt || b.checkOutDate;
            resolvedRoom = b.room;
            resolvedGuests = (b.adults || 1) + (b.children || 0);
        }

        const review = await Review.create({
            user: req.user.id,
            room: resolvedRoom,
            roomType: roomType || "",
            booking: booking || null,
            rating,
            comment,
            category,
            phone: phone || "",
            numberOfGuests: resolvedGuests,
            checkInDate,
            checkOutDate,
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
            .populate("user", "fullName email phone avatar")
            .populate("room", "roomNumber roomType images")
            .populate("booking", "confirmationCode checkInDate checkOutDate adults children bookingStatus")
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
            .populate("user", "fullName email phone avatar")
            .populate("room", "roomNumber roomType images")
            .populate("booking", "confirmationCode checkInDate checkOutDate adults children bookingStatus");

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
