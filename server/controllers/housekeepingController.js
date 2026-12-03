import Housekeeping from "../models/Housekeeping.js";
import Room from "../models/Room.js";
import Staff from "../models/Staff.js";
import { notifyRoles, notifyUser } from "../utils/notificationHelper.js";

// CREATE HOUSEKEEPING TASK
export const createTask = async (req, res) => {
    try {
        const {
            room,
            assignedStaff,
            taskType,
            priority,
            notes,
            scheduledDate,
            markRoomCleaning,
        } = req.body;

        const roomExists = await Room.findById(room);

        if (!roomExists) {
            return res.status(404).json({
                success: false,
                message: "Room not found!",
            });
        }

        let staffMember = null;
        if (assignedStaff) {
            staffMember = await Staff.findById(assignedStaff);

            if (!staffMember) {
                return res.status(404).json({
                    success: false,
                    message: "Staff member not found!",
                });
            }
        }

        const task = await Housekeeping.create({
            room,
            assignedStaff,
            taskType,
            priority,
            notes,
            scheduledDate,
        });

        if (markRoomCleaning && roomExists.status === "Available") {
            roomExists.status = "Cleaning";
            await roomExists.save();
        }

        if (staffMember?.user) {
            await notifyUser({
                recipient: staffMember.user,
                title: "New Housekeeping Task Assigned",
                message: `Room ${roomExists.roomNumber}: ${task.taskType} (${task.priority} priority).`,
                type: "Housekeeping",
                priority: task.priority === "High" ? "High" : "Normal",
                relatedModel: "Housekeeping",
                relatedId: task._id,
                createdBy: req.user.id,
            });
        }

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

// GET ALL HOUSEKEEPING TASKS (with optional filters)
export const getAllTasks = async (req, res) => {
    try {
        const filter = {};
        if (req.query.status) filter.status = req.query.status;
        if (req.query.priority) filter.priority = req.query.priority;
        if (req.query.taskType) filter.taskType = req.query.taskType;
        if (req.query.room) filter.room = req.query.room;
        if (req.query.assignedStaff) filter.assignedStaff = req.query.assignedStaff;
        if (req.query.myTasks === "true") {
            const myStaff = await Staff.findOne({ user: req.user.id }).select("_id").lean();
            filter.assignedStaff = myStaff ? myStaff._id : null;
        }

        const tasks = await Housekeeping.find(filter)
            .populate("room")
            .populate("assignedStaff")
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

// GET SINGLE TASK
export const getTaskById = async (req, res) => {
    try {
        const task = await Housekeeping.findById(req.params.id)
            .populate("room")
            .populate("assignedStaff");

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

// UPDATE TASK
export const updateTask = async (req, res) => {
    try {
        const allowedFields = [
            "assignedStaff",
            "taskType",
            "status",
            "priority",
            "notes",
            "scheduledDate",
        ];
        const updateData = {};
        allowedFields.forEach((field) => {
            if (req.body[field] !== undefined) {
                updateData[field] = req.body[field];
            }
        });

        if (updateData.status === "Completed") {
            updateData.completedAt = new Date();
        } else if (updateData.status && updateData.status !== "Completed") {
            updateData.completedAt = null;
        }

        const task = await Housekeeping.findByIdAndUpdate(
            req.params.id,
            { $set: updateData },
            {
                returnDocument: "after",
                runValidators: true,
            }
        )
            .populate("room")
            .populate("assignedStaff");

        if (!task) {
            return res.status(404).json({
                success: false,
                message: "Housekeeping task not found!",
            });
        }

        if (updateData.status === "Completed" && task.room?.status === "Cleaning") {
            await Room.findByIdAndUpdate(task.room._id, { status: "Available" });
            task.room.status = "Available";
        }

        res.status(200).json({
            success: true,
            message: "Housekeeping task updated successfully!",
            task,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

// COMPLETE TASK (auto-marks Cleaning room as Available)
export const completeTask = async (req, res) => {
    try {
        const task = await Housekeeping.findByIdAndUpdate(
            req.params.id,
            {
                status: "Completed",
                completedAt: new Date(),
            },
            {
                returnDocument: "after",
                runValidators: true,
            }
        )
            .populate("room")
            .populate("assignedStaff");

        if (!task) {
            return res.status(404).json({
                success: false,
                message: "Housekeeping task not found!",
            });
        }

        if (task.room && task.room.status === "Cleaning") {
            await Room.findByIdAndUpdate(task.room._id, { status: "Available" });
            task.room.status = "Available";
        }

        await notifyRoles({
            roles: ["admin", "manager", "receptionist"],
            title: "Housekeeping Task Completed",
            message: `Room ${task.room?.roomNumber || ""} ${task.taskType} completed.`,
            type: "Housekeeping",
            relatedModel: "Housekeeping",
            relatedId: task._id,
            createdBy: req.user.id,
        });

        res.status(200).json({
            success: true,
            message: "Housekeeping task completed successfully!",
            task,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

// DELETE TASK
export const deleteTask = async (req, res) => {
    try {
        const task = await Housekeeping.findByIdAndDelete(req.params.id);

        if (!task) {
            return res.status(404).json({
                success: false,
                message: "Housekeeping task not found!",
            });
        }

        res.status(200).json({
            success: true,
            message: "Housekeeping task deleted successfully!",
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};
