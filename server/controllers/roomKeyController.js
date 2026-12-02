// ========================================
// LUXURYSTAY - ROOM KEY CONTROLLER
// ========================================

import RoomKey from "../models/RoomKey.js";
import Booking from "../models/Booking.js";

const STAFF_ROLES = ["admin", "manager", "receptionist"];

// ========================================
// ISSUE ROOM KEY
// ========================================

export const issueRoomKey = async (req, res) => {
    try {
        const { bookingId, keyNumber, keyType, notes } = req.body;

        if (!bookingId || !keyNumber) {
            return res.status(400).json({
                success: false,
                message: "Booking ID and key number are required.",
            });
        }

        const booking = await Booking.findById(bookingId);

        if (!booking) {
            return res.status(404).json({
                success: false,
                message: "Booking not found.",
            });
        }

        if (["Cancelled", "Checked-Out"].includes(booking.bookingStatus)) {
            return res.status(400).json({
                success: false,
                message: "Cannot issue a key for a cancelled or checked-out booking.",
            });
        }

        const existingKey = await RoomKey.findOne({
            booking: bookingId,
            status: "Issued",
        });

        if (existingKey) {
            return res.status(409).json({
                success: false,
                message: "An active key has already been issued for this booking.",
                roomKey: existingKey,
            });
        }

        const roomKey = await RoomKey.create({
            booking: booking._id,
            guest: booking.guest,
            room: booking.room,
            keyNumber,
            keyType,
            notes,
            issuedBy: req.user.id,
        });

        res.status(201).json({
            success: true,
            message: "Room key issued successfully!",
            roomKey,
        });
    } catch (error) {
        res.status(400).json({
            success: false,
            message: error.message,
        });
    }
};

// ========================================
// GET ALL ROOM KEYS (Staff sees all; Guest sees own)
// ========================================

export const getAllRoomKeys = async (req, res) => {
    try {
        const filter = {};
        if (!STAFF_ROLES.includes(req.user.role)) {
            filter.guest = req.user.id;
        }
        if (req.query.status) {
            filter.status = req.query.status;
        }

        const roomKeys = await RoomKey.find(filter)
            .populate("booking")
            .populate("guest", "fullName email")
            .populate("room", "roomNumber roomType")
            .populate("issuedBy", "fullName")
            .sort({ createdAt: -1 });

        res.status(200).json({
            success: true,
            totalKeys: roomKeys.length,
            roomKeys,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

// ========================================
// RETURN ROOM KEY
// ========================================

export const returnRoomKey = async (req, res) => {
    try {
        const roomKey = await RoomKey.findById(req.params.id);

        if (!roomKey) {
            return res.status(404).json({
                success: false,
                message: "Room key not found.",
            });
        }

        if (roomKey.status !== "Issued") {
            return res.status(400).json({
                success: false,
                message: "This key is not currently issued.",
            });
        }

        roomKey.status = "Returned";
        roomKey.returnedAt = new Date();

        await roomKey.save();

        res.status(200).json({
            success: true,
            message: "Room key returned successfully!",
            roomKey,
        });
    } catch (error) {
        res.status(400).json({
            success: false,
            message: error.message,
        });
    }
};

// ========================================
// REPORT LOST / DEACTIVATE ROOM KEY
// ========================================

export const reportLostRoomKey = async (req, res) => {
    try {
        const roomKey = await RoomKey.findById(req.params.id);
        if (!roomKey) {
            return res.status(404).json({
                success: false,
                message: "Room key not found.",
            });
        }

        if (roomKey.status !== "Issued") {
            return res.status(400).json({
                success: false,
                message: "Only active issued keys can be marked lost/deactivated.",
            });
        }

        roomKey.status = req.body.status === "Deactivated" ? "Deactivated" : "Lost";
        if (req.body.notes) roomKey.notes = req.body.notes;
        await roomKey.save();

        res.status(200).json({
            success: true,
            message: `Room key marked as ${roomKey.status}.`,
            roomKey,
        });
    } catch (error) {
        res.status(400).json({
            success: false,
            message: error.message,
        });
    }
};
