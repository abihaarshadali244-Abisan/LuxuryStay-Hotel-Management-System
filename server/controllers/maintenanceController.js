// ========================================
// LUXURYSTAY - MAINTENANCE CONTROLLER
// ========================================

import Maintenance from "../models/Maintenance.js";
import Room from "../models/Room.js";
import User from "../models/User.js";

// ========================================
// 1. CREATE MAINTENANCE REQUEST
// ========================================

export const createMaintenance = async (req, res) => {
    try {
        const {
            room,
            title,
            description,
            category,
            priority,
        } = req.body;

        if (!room || !title || !description) {
            return res.status(400).json({
                success: false,
                message: "Room, title and description are required.",
            });
        }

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
            category,
            priority,
        });

        const populatedMaintenance = await Maintenance.findById(
            maintenance._id
        )
            .populate("room", "roomNumber roomType")
            .populate("reportedBy", "fullName email")
            .populate("assignedTo", "fullName email");

        res.status(201).json({
            success: true,
            message: "Maintenance request created successfully!",
            maintenance: populatedMaintenance,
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

export const getAllMaintenance = async (req, res) => {
    try {
        let filter = {};

        // Guests can only see their own requests
        if (req.user.role === "guest") {
            filter.reportedBy = req.user.id;
        }

        // Optional filters
        if (req.query.status) {
            filter.status = req.query.status;
        }

        if (req.query.priority) {
            filter.priority = req.query.priority;
        }

        if (req.query.room) {
            filter.room = req.query.room;
        }

        if (req.query.assignedTo) {
            filter.assignedTo = req.query.assignedTo;
        }

        const maintenanceRequests = await Maintenance.find(filter)
            .populate("room", "roomNumber roomType")
            .populate("reportedBy", "fullName email role")
            .populate("assignedTo", "fullName email role")
            .sort({ createdAt: -1 });

        res.status(200).json({
            success: true,
            totalRequests: maintenanceRequests.length,
            maintenanceRequests,
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};


// ========================================
// 3. GET MAINTENANCE BY ID
// ========================================

export const getMaintenanceById = async (req, res) => {
    try {
        const maintenance = await Maintenance.findById(req.params.id)
            .populate("room", "roomNumber roomType")
            .populate("reportedBy", "fullName email role")
            .populate("assignedTo", "fullName email role");

        if (!maintenance) {
            return res.status(404).json({
                success: false,
                message: "Maintenance request not found.",
            });
        }

        // Guests can only access their own requests
        if (
            req.user.role === "guest" &&
            maintenance.reportedBy._id.toString() !== req.user.id
        ) {
            return res.status(403).json({
                success: false,
                message: "Access denied. You can only view your own requests.",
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
// 4. ASSIGN MAINTENANCE TO STAFF
// ========================================

export const assignMaintenance = async (req, res) => {
    try {
        const { assignedTo } = req.body;

        if (!assignedTo) {
            return res.status(400).json({
                success: false,
                message: "Staff ID is required.",
            });
        }

        const maintenance = await Maintenance.findById(req.params.id);

        if (!maintenance) {
            return res.status(404).json({
                success: false,
                message: "Maintenance request not found.",
            });
        }

        const staffMember = await User.findById(assignedTo);

        if (!staffMember) {
            return res.status(404).json({
                success: false,
                message: "Staff member not found.",
            });
        }

        if (staffMember.role === "guest") {
            return res.status(400).json({
                success: false,
                message: "Maintenance cannot be assigned to a guest.",
            });
        }

        if (staffMember.status === "inactive") {
            return res.status(400).json({
                success: false,
                message: "Cannot assign task to inactive staff.",
            });
        }

        if (
            maintenance.status === "Resolved" ||
            maintenance.status === "Closed"
        ) {
            return res.status(400).json({
                success: false,
                message: "Resolved or closed requests cannot be reassigned.",
            });
        }

        maintenance.assignedTo = assignedTo;
        maintenance.status = "Assigned";

        await maintenance.save();

        const updatedMaintenance = await Maintenance.findById(
            maintenance._id
        )
            .populate("room", "roomNumber roomType")
            .populate("reportedBy", "fullName email")
            .populate("assignedTo", "fullName email role");

        res.status(200).json({
            success: true,
            message: "Maintenance assigned successfully!",
            maintenance: updatedMaintenance,
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};


// ========================================
// 5. UPDATE MAINTENANCE STATUS
// ========================================

export const updateMaintenanceStatus = async (req, res) => {
    try {
        const { status, resolutionNotes } = req.body;

        const allowedStatuses = [
            "Pending",
            "Assigned",
            "In Progress",
            "Resolved",
            "Closed",
        ];

        if (!allowedStatuses.includes(status)) {
            return res.status(400).json({
                success: false,
                message: "Invalid maintenance status.",
            });
        }

        const maintenance = await Maintenance.findById(req.params.id);

        if (!maintenance) {
            return res.status(404).json({
                success: false,
                message: "Maintenance request not found.",
            });
        }

        // Assigned staff can update their own tasks
        if (
            ["staff", "receptionist"].includes(req.user.role) &&
            maintenance.assignedTo?.toString() !== req.user.id
        ) {
            return res.status(403).json({
                success: false,
                message: "You can only update tasks assigned to you.",
            });
        }

        // Guests cannot update task status
        if (req.user.role === "guest") {
            return res.status(403).json({
                success: false,
                message: "Guests cannot update maintenance status.",
            });
        }

        // Closed requests cannot be reopened
        if (maintenance.status === "Closed") {
            return res.status(400).json({
                success: false,
                message: "Closed requests cannot be updated.",
            });
        }

        maintenance.status = status;

        if (resolutionNotes !== undefined) {
            maintenance.resolutionNotes = resolutionNotes;
        }

        if (status === "Resolved") {
            maintenance.resolvedAt = new Date();
        } else {
            maintenance.resolvedAt = null;
        }

        await maintenance.save();

        const updatedMaintenance = await Maintenance.findById(
            maintenance._id
        )
            .populate("room", "roomNumber roomType")
            .populate("reportedBy", "fullName email")
            .populate("assignedTo", "fullName email role");

        res.status(200).json({
            success: true,
            message: "Maintenance status updated successfully!",
            maintenance: updatedMaintenance,
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};


// ========================================
// 6. DELETE MAINTENANCE REQUEST
// ========================================

export const deleteMaintenance = async (req, res) => {
    try {
        const maintenance = await Maintenance.findById(req.params.id);

        if (!maintenance) {
            return res.status(404).json({
                success: false,
                message: "Maintenance request not found.",
            });
        }

        await Maintenance.findByIdAndDelete(req.params.id);

        res.status(200).json({
            success: true,
            message: "Maintenance request deleted successfully!",
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};