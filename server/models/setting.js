// ========================================
// LUXURYSTAY - SYSTEM SETTINGS MODEL
// ========================================

import mongoose from "mongoose";

const settingSchema = new mongoose.Schema(
    {
        hotelName: {
            type: String,
            default: "LuxuryStay Hospitality",
            trim: true,
        },

        email: {
            type: String,
            trim: true,
            lowercase: true,
            default: "",
        },

        phone: {
            type: String,
            trim: true,
            default: "",
        },

        address: {
            type: String,
            trim: true,
            default: "",
        },

        city: {
            type: String,
            trim: true,
            default: "Karachi",
        },

        country: {
            type: String,
            trim: true,
            default: "Pakistan",
        },

        checkInTime: {
            type: String,
            default: "02:00 PM",
        },

        checkOutTime: {
            type: String,
            default: "12:00 PM",
        },

        currency: {
            type: String,
            default: "PKR",
        },

        taxRate: {
            type: Number,
            default: 0,
            min: 0,
            max: 100,
        },

        cancellationPolicy: {
            type: String,
            default: "Cancellation policy not configured.",
        },

        bookingPolicy: {
            type: String,
            default: "Booking policy not configured.",
        },

        roomRates: [
            {
                roomType: {
                    type: String,
                    required: true,
                    trim: true,
                },

                pricePerNight: {
                    type: Number,
                    required: true,
                    min: 0,
                },
            },
        ],

        updatedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            default: null,
        },
    },
    {
        timestamps: true,
    }
);

const Setting = mongoose.model("Setting", settingSchema);

export default Setting;