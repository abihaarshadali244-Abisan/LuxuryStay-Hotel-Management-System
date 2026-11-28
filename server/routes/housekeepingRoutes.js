import express from "express";

import authMiddleware from "../middleware/authMiddleware.js";

import {
  createTask,
  getAllTasks,
  getTaskById,
  updateTask,
  completeTask,
  deleteTask,
} from "../controllers/housekeepingController.js";

const router = express.Router();

// Create Task
router.post("/", authMiddleware, createTask);

// Get All Tasks
router.get("/", authMiddleware, getAllTasks);

// Get Single Task
router.get("/:id", authMiddleware, getTaskById);

// Update Task
router.put("/:id", authMiddleware, updateTask);

// Complete Task
router.patch("/:id/complete", authMiddleware, completeTask);

// Delete Task
router.delete("/:id", authMiddleware, deleteTask);

export default router;