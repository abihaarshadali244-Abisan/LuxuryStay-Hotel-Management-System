import Housekeeping from "../models/Housekeeping.js";
import Room from "../models/Room.js";
import Staff from "../models/Staff.js";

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
    } = req.body;

    const roomExists = await Room.findById(room);

    if (!roomExists) {
      return res.status(404).json({
        success: false,
        message: "Room not found!",
      });
    }

    if (assignedStaff) {
      const staffExists = await Staff.findById(assignedStaff);

      if (!staffExists) {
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

// GET ALL HOUSEKEEPING TASKS
export const getAllTasks = async (req, res) => {
  try {
    const tasks = await Housekeeping.find()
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
    const task = await Housekeeping.findByIdAndUpdate(
      req.params.id,
      req.body,
      {
        new: true,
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

// COMPLETE TASK
export const completeTask = async (req, res) => {
  try {
    const task = await Housekeeping.findByIdAndUpdate(
      req.params.id,
      {
        status: "Completed",
        completedAt: new Date(),
      },
      {
        new: true,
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