// ========================================
// LUXURYSTAY - ROOM KEY MODEL
// ========================================

import mongoose from "mongoose";

const roomKeySchema = new mongoose.Schema(
    {
        booking: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Booking",
            required: [true, "Booking is required"],
        },

        guest: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: [true, "Guest is required"],
        },

        room: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Room",
            required: [true, "Room is required"],
        },

        keyNumber: {
            type: String,
            required: [true, "Key number is required"],
            unique: true,
            trim: true,
        },

        keyType: {
            type: String,
            enum: ["Physical", "Electronic", "Key Card"],
            default: "Key Card",
        },

        status: {
            type: String,
            enum: ["Issued", "Returned", "Lost", "Deactivated"],
            default: "Issued",
        },

        issuedAt: {
            type: Date,
            default: Date.now,
        },

        returnedAt: {
            type: Date,
            default: null,
        },

        issuedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            default: null,
        },

        notes: {
            type: String,
            default: "",
            trim: true,
        },
    },
    {
        timestamps: true,
    }
);

const RoomKey = mongoose.model("RoomKey", roomKeySchema);

export default RoomKey;