// ========================================
// LUXURYSTAY - MAINTENANCE CONTROLLER
// ========================================

import Maintenance from "../models/Maintenance.js";
import User from "../models/User.js";
import Room from "../models/Room.js";
import { authorizeRoles } from "../middleware/adminMiddleware.js";

const ADMIN_OR_MANAGER = ["admin", "manager"];

// ========================================
// 1. CREATE MAINTENANCE REQUEST
// ========================================

export const createMaintenanceRequest = async (req, res) => {
    try {
        const { room, title, description, category, priority } = req.body;

        if (!room || !title || !description) {
            return res.status(400).json({
                success: false,
                message: "Room, title, and description are required.",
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

        const maintenance = await Maintenance.create({
            room,
            reportedBy: req.user.id,
            title,
            description,
            category: category || "Other",
            priority: priority || "Medium",
            status: "Pending",
        });

        res.status(201).json({
            success: true,
            message: "Maintenance request created successfully!",
            maintenance,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

// ========================================
// 2. GET ALL MAINTENANCE REQUESTS
// ========================================

export const getAllMaintenanceRequests = async (req, res) => {
    try {
        const { status, category, priority, room, assignedTo } = req.query;
        const filter = {};

        if (status) filter.status = status;
        if (category) filter.category = category;
        if (priority) filter.priority = priority;
        if (room) filter.room = room;
        if (assignedTo) filter.assignedTo = assignedTo;

        const tasks = await Maintenance.find(filter)
            .populate("room", "roomNumber roomType")
            .populate("reportedBy", "fullName role")
            .populate("assignedTo", "fullName role")
            .sort({ createdAt: -1 });

        res.status(200).json({
            success: true,
            totalRequests: tasks.length,
            maintenance: tasks,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

// ========================================
// 3. GET SINGLE MAINTENANCE REQUEST
// ========================================

export const getMaintenanceById = async (req, res) => {
    try {
        const maintenance = await Maintenance.findById(req.params.id)
            .populate("room", "roomNumber roomType")
            .populate("reportedBy", "fullName role")
            .populate("assignedTo", "fullName role");

        if (!maintenance) {
            return res.status(404).json({
                success: false,
                message: "Maintenance request not found!",
            });
        }

        res.status(200).json({
            success: true,
            maintenance,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

// ========================================
// 4. UPDATE MAINTENANCE STATUS
// ========================================

export const updateMaintenanceStatus = async (req, res) => {
    try {
        const { status, resolutionNotes } = req.body;
        const allowedStatuses = ["Pending", "Assigned", "In Progress", "Resolved", "Closed"];

        if (!allowedStatuses.includes(status)) {
            return res.status(400).json({
                success: false,
                message: `Invalid status. Allowed: ${allowedStatuses.join(", ")}`,
            });
        }

        const maintenance = await Maintenance.findById(req.params.id);
        if (!maintenance) {
            return res.status(404).json({
                success: false,
                message: "Maintenance request not found!",
            });
        }

        maintenance.status = status;
        if (status === "Resolved") {
            maintenance.resolvedAt = new Date();
            if (resolutionNotes) {
                maintenance.resolutionNotes = resolutionNotes;
            }
        }

        await maintenance.save();

        // Resolving a request puts the room back into service automatically.
        if (status === "Resolved") {
            await Room.updateOne(
                { _id: maintenance.room, status: "Maintenance" },
                { $set: { status: "Available" } },
            );
        }

        res.status(200).json({
            success: true,
            message: `Maintenance status updated to ${maintenance.status}!`,
            maintenance,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

// ========================================
// 5. ASSIGN MAINTENANCE TO STAFF
// ========================================

export const assignMaintenanceToStaff = async (req, res) => {
    try {
        const { assignedTo } = req.body;

        const maintenance = await Maintenance.findById(req.params.id);
        if (!maintenance) {
            return res.status(404).json({
                success: false,
                message: "Maintenance request not found!",
            });
        }

        maintenance.assignedTo = assignedTo;
        await maintenance.save();

        res.status(200).json({
            success: true,
            message: "Maintenance request assigned to staff successfully!",
            maintenance,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

// ========================================
// 6. GET MAINTENANCE BY ROOM
// ========================================

export const getMaintenanceByRoom = async (req, res) => {
    try {
        const { room } = req.params;
        const { status } = req.query;

        const filter = { room };
        if (status) filter.status = status;

        const maintenance = await Maintenance.find(filter)
            .populate("room", "roomNumber roomType")
            .populate("reportedBy", "fullName role")
            .populate("assignedTo", "fullName role")
            .sort({ createdAt: -1 });

        res.status(200).json({
            success: true,
            total: maintenance.length,
            maintenance,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

export default {
    createMaintenanceRequest,
    getAllMaintenanceRequests,
    getMaintenanceById,
    updateMaintenanceStatus,
    assignMaintenanceToStaff,
    getMaintenanceByRoom,
};