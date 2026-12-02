import express from "express";

import authMiddleware from "../middleware/authMiddleware.js";
import { authorizeRoles } from "../middleware/adminMiddleware.js";
import { validateObjectId } from "../middleware/validateMiddleware.js";

import {
    createTask,
    getAllTasks,
    getTaskById,
    updateTask,
    completeTask,
    deleteTask,
} from "../controllers/housekeepingController.js";

const router = express.Router();

const housekeepingAccess = authorizeRoles("admin", "manager", "receptionist", "staff");

router.use(authMiddleware);

// Create Task (Admin / Manager / Receptionist / Staff)
router.post("/", housekeepingAccess, createTask);

// Get All Tasks
router.get("/", housekeepingAccess, getAllTasks);

// Get Single Task
router.get("/:id", housekeepingAccess, validateObjectId(), getTaskById);

// Update Task
router.put("/:id", housekeepingAccess, validateObjectId(), updateTask);

// Complete Task
router.patch("/:id/complete", housekeepingAccess, validateObjectId(), completeTask);

// Delete Task (Admin / Manager Only)
router.delete("/:id", authorizeRoles("admin", "manager"), validateObjectId(), deleteTask);

export default router;
