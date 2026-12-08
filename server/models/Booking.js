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

        // Add-ons selected with the reservation (breakfast, lunch, dinner, spa, gym, kids area, ...)
        addons: {
            type: [
                new mongoose.Schema(
                    {
                        name: { type: String, required: true, trim: true },
                        price: { type: Number, required: true, min: 0, default: 0 },
                    },
                    { _id: false },
                ),
            ],
            default: [],
        },

        // Total price of selected add-ons (stored for invoice/reporting)
        addonsTotal: {
            type: Number,
            default: 0,
            min: 0,
        },

        // Spa / Gym / Kids area passes booked with the reservation. Every pass
        // carries its own ID (printed on the booking PDF) plus the names of the
        // people/kids using it and the days they will visit.
        experiences: {
            type: [
                new mongoose.Schema(
                    {
                        experienceId: { type: String, required: true, trim: true },
                        type: {
                            type: String,
                            enum: ["Spa", "Gym", "Kids area"],
                            required: true,
                        },
                        names: { type: [String], default: [] },
                        days: { type: [Date], default: [] },
                        price: { type: Number, default: 0, min: 0 },
                        status: {
                            type: String,
                            enum: ["Scheduled", "Arrived", "Departed", "No Show"],
                            default: "Scheduled",
                        },
                        arrivedAt: { type: Date, default: null },
                        departedAt: { type: Date, default: null },
                    },
                    { _id: false },
                ),
            ],
            default: [],
        },

        // Total booking price (room + add-ons)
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