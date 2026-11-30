import express from "express";

import {
    createService,
    getAllServices,
    getServiceById,
    updateService,
    deleteService,
} from "../controllers/serviceController.js";

import authMiddleware from "../middleware/authMiddleware.js";
import adminMiddleware from "../middleware/adminMiddleware.js";

const router = express.Router();

// Create Service (Admin Only)
router.post("/", authMiddleware, adminMiddleware, createService);

// Get All Services (Logged-in Users)
router.get("/", authMiddleware, getAllServices);

// Get Single Service (Logged-in Users)
router.get("/:id", authMiddleware, getServiceById);

// Update Service (Admin Only)
router.put("/:id", authMiddleware, adminMiddleware, updateService);

// Delete Service (Admin Only)
router.delete("/:id", authMiddleware, adminMiddleware, deleteService);

export default router;