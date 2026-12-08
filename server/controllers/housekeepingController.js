// ========================================
// LUXURYSTAY - HOUSEKEEPING CONTROLLER
// ========================================

import Housekeeping from "../models/Housekeeping.js";
import Room from "../models/Room.js";
import Booking from "../models/Booking.js";
import Staff from "../models/Staff.js";
import { authorizeRoles } from "../middleware/adminMiddleware.js";

const STAFF_ROLES = ["admin", "manager", "receptionist"];

// ========================================
// 1. CREATE HOUSEKEEPING TASK
// ========================================

export const createHousekeepingTask = async (req, res) => {
    try {
        const { room, taskType, priority, notes } = req.body;

        if (!room || !taskType) {
            return res.status(400).json({
                success: false,
                message: "Room and task type are required.",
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

        // Check if room is already has pending task
        const existingTask = await Housekeeping.findOne({
            room,
            status: { $in: ["Pending", "In Progress"] },
        });

        if (existingTask) {
            return res.status(400).json({
                success: false,
                message: "Room already has a pending housekeeping task.",
            });
        }

        const task = await Housekeeping.create({
            room,
            taskType,
            priority: priority || "Medium",
            notes: notes || "",
            status: "Pending",
            assignedStaff: req.user?.id || undefined,
        });

        // Notify staff
        await authorizeRoles("admin", "manager", "receptionist")({
            req,
            res,
            next: async () => {
                // Could send notification here
            },
        });

        res.status(201).json({
            success: true,
            message: "Housekeeping task created successfully!",
            task,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

// ========================================
// 2. GET ALL HOUSEKEEPING TASKS
// ========================================

export const getAllHousekeepingTasks = async (req, res) => {
    try {
        const { status, taskType, priority, room, assignedStaff } = req.query;
        const filter = {};

        if (status) filter.status = status;
        if (taskType) filter.taskType = taskType;
        if (priority) filter.priority = priority;
        if (room) filter.room = room;
        if (assignedStaff) filter.assignedStaff = assignedStaff;

        const tasks = await Housekeeping.find(filter)
            .populate("room", "roomNumber roomType")
            .populate("assignedStaff", "fullName role")
            .sort({ createdAt: -1 });

        res.status(200).json({
            success: true,
            totalTasks: tasks.length,
            tasks,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

// ========================================
// 3. GET SINGLE HOUSEKEEPING TASK
// ========================================

export const getHousekeepingTaskById = async (req, res) => {
    try {
        const task = await Housekeeping.findById(req.params.id)
            .populate("room", "roomNumber roomType")
            .populate("assignedStaff", "fullName role");

        if (!task) {
            return res.status(404).json({
                success: false,
                message: "Housekeeping task not found!",
            });
        }

        res.status(200).json({
            success: true,
            task,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

// ========================================
// 4. UPDATE HOUSEKEEPING TASK STATUS
// ========================================

export const updateHousekeepingTask = async (req, res) => {
    try {
        const { status, notes } = req.body;

        const task = await Housekeeping.findById(req.params.id);
        if (!task) {
            return res.status(404).json({
                success: false,
                message: "Housekeeping task not found!",
            });
        }

        task.status = status || task.status;
        if (status === "Completed") {
            task.completedAt = new Date();
        }
        if (notes !== undefined) {
            task.notes = notes;
        }

        await task.save();

        res.status(200).json({
            success: true,
            message: `Task status updated to ${task.status}!`,
            task,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

// ========================================
// 5. ASSIGN STAFF TO TASK
// ========================================

export const assignStaffToTask = async (req, res) => {
    try {
        const { assignedStaff } = req.body;

        const task = await Housekeeping.findById(req.params.id);
        if (!task) {
            return res.status(404).json({
                success: false,
                message: "Housekeeping task not found!",
            });
        }

        task.assignedStaff = assignedStaff || task.assignedStaff;
        await task.save();

        res.status(200).json({
            success: true,
            message: "Staff assigned to task successfully!",
            task,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

// ========================================
// 6. AUTO-GENERATE CLEANING TASK ON CHECK-OUT
// ========================================

export const autoGenerateCleaningTask = async (req, res) => {
    try {
        const bookingId = req.params.bookingId;

        const booking = await Booking.findById(bookingId);
        if (!booking) {
            return res.status(404).json({
                success: false,
                message: "Booking not found!",
            });
        }

        if (booking.bookingStatus !== "Checked-Out") {
            return res.status(400).json({
                success: false,
                message: "Task only generates on check-out.",
            });
        }

        // Check if task already exists
        const existingTask = await Housekeeping.findOne({
            room: booking.room,
            taskType: "Cleaning",
            status: { $in: ["Pending", "In Progress"] },
        });

        if (existingTask) {
            return res.status(200).json({
                success: true,
                message: "Cleaning task already exists.",
                task: existingTask,
            });
        }

        // Get the room
        const room = await Room.findById(booking.room);
        if (!room) {
            return res.status(404).json({
                success: false,
                message: "Room not found!",
            });
        }

        const task = await Housekeeping.create({
            room: booking.room,
            taskType: "Cleaning",
            priority: "High",
            notes: `Auto-scheduled post-checkout cleaning for Booking #${booking._id}`,
            status: "Pending",
        });

        res.status(201).json({
            success: true,
            message: "Cleaning task auto-generated successfully!",
            task,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

// ========================================
// 7. COMPLETE HOUSEKEEPING TASK
// ========================================

export const completeHousekeepingTask = async (req, res) => {
    try {
        const task = await Housekeeping.findById(req.params.id);
        if (!task) {
            return res.status(404).json({
                success: false,
                message: "Housekeeping task not found!",
            });
        }

        task.status = "Completed";
        task.completedAt = new Date();
        if (req.body?.notes !== undefined) {
            task.notes = req.body.notes;
        }
        await task.save();

        // A cleaned room goes back on sale.
        const room = await Room.findById(task.room);
        if (room && room.status === "Cleaning") {
            room.status = "Available";
            await room.save();
        }

        res.status(200).json({
            success: true,
            message: "Task completed successfully!",
            task,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

export default {
    createHousekeepingTask,
    getAllHousekeepingTasks,
    getHousekeepingTaskById,
    updateHousekeepingTask,
    assignStaffToTask,
    autoGenerateCleaningTask,
    completeHousekeepingTask,
};