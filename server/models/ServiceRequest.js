// ========================================
// LUXURYSTAY - SERVICE REQUEST MODEL
// ========================================

import mongoose from "mongoose";

const serviceRequestSchema = new mongoose.Schema(
    {
        guest: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },

        booking: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Booking",
            required: true,
        },

        room: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Room",
            required: true,
        },

        service: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Service",
            required: true,
        },

        quantity: {
            type: Number,
            default: 1,
            min: 1,
        },

        totalPrice: {
            type: Number,
            required: true,
            min: 0,
        },

        specialInstructions: {
            type: String,
            trim: true,
            maxlength: 500,
            default: "",
        },

        status: {
            type: String,
            enum: [
                "Pending",
                "Approved",
                "In Progress",
                "Completed",
                "Rejected",
                "Cancelled",
            ],
            default: "Pending",
        },

        assignedStaff: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Staff",
            default: null,
        },

        requestedAt: {
            type: Date,
            default: Date.now,
        },

        completedAt: {
            type: Date,
            default: null,
        },
    },
    {
        timestamps: true,
    }
);

serviceRequestSchema.index({ booking: 1, status: 1 });
serviceRequestSchema.index({ guest: 1, createdAt: -1 });

const ServiceRequest = mongoose.model(
    "ServiceRequest",
    serviceRequestSchema
);

export default ServiceRequest;