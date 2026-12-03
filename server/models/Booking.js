import crypto from "node:crypto";
import mongoose from "mongoose";

const bookingSchema = new mongoose.Schema(
    {
        confirmationCode: {
            type: String,
            unique: true,
            default: () =>
                `LS-${Date.now().toString(36).toUpperCase()}-${crypto
                    .randomBytes(2)
                    .toString("hex")
                    .toUpperCase()}`,
        },

        // Guest who made the booking
        guest: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },

        // Room being booked
        room: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Room",
            required: true,
        },

        // Check-in date
        checkInDate: {
            type: Date,
            required: [true, "Check-in date is required"],
        },

        // Check-out date
        checkOutDate: {
            type: Date,
            required: [true, "Check-out date is required"],
        },

        // Number of guests
        adults: {
            type: Number,
            required: true,
            min: 1,
            default: 1,
        },

        children: {
            type: Number,
            default: 0,
            min: 0,
        },

        // Total booking price
        totalPrice: {
            type: Number,
            required: true,
            min: 0,
        },

        // Booking status
        bookingStatus: {
            type: String,
            enum: [
                "Pending",
                "Confirmed",
                "Checked-In",
                "Checked-Out",
                "Cancelled",
            ],
            default: "Pending",
        },

        // Payment status
        paymentStatus: {
            type: String,
            enum: [
                "Pending",
                "Paid",
                "Failed",
                "Refunded",
            ],
            default: "Pending",
        },

        // Additional guest requests
        specialRequests: {
            type: String,
            default: "",
        },

        checkedInAt: {
            type: Date,
            default: null,
        },

        checkedOutAt: {
            type: Date,
            default: null,
        },

        createdBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            default: null,
        },
    },
    {
        timestamps: true,
    }
);

bookingSchema.index({ guest: 1, createdAt: -1 });
bookingSchema.index({ room: 1, bookingStatus: 1, checkInDate: 1, checkOutDate: 1 });
bookingSchema.index({ bookingStatus: 1, paymentStatus: 1 });

// Create Booking Model
const Booking = mongoose.model("Booking", bookingSchema);

export default Booking;