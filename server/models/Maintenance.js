// ========================================
// LUXURYSTAY - MAINTENANCE MODEL
// ========================================

import mongoose from "mongoose";

const maintenanceSchema = new mongoose.Schema(
    {
        room: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Room",
            required: true,
        },

        reportedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },

        assignedTo: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            default: null,
        },

        title: {
            type: String,
            required: [true, "Maintenance title is required"],
            trim: true,
        },

        description: {
            type: String,
            required: [true, "Maintenance description is required"],
            trim: true,
        },

        category: {
            type: String,
            enum: [
                "Electrical",
                "Plumbing",
                "Furniture",
                "Air Conditioning",
                "Cleaning",
                "Internet",
                "Appliance",
                "Structural",
                "Other",
            ],
            default: "Other",
        },

        priority: {
            type: String,
            enum: ["Low", "Medium", "High", "Urgent"],
            default: "Medium",
        },

        status: {
            type: String,
            enum: [
                "Pending",
                "Assigned",
                "In Progress",
                "Resolved",
                "Closed",
            ],
            default: "Pending",
        },

        resolutionNotes: {
            type: String,
            default: "",
            trim: true,
        },

        resolvedAt: {
            type: Date,
            default: null,
        },
    },
    {
        timestamps: true,
    }
);

// Indexes for faster filtering
maintenanceSchema.index({ room: 1, status: 1 });
maintenanceSchema.index({ assignedTo: 1, status: 1 });
maintenanceSchema.index({ createdAt: -1 });

const Maintenance = mongoose.model(
    "Maintenance",
    maintenanceSchema
);

export default Maintenance;