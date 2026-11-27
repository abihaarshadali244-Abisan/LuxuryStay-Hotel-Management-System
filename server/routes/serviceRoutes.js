import express from "express";

import {
    createService,
    getAllServices,
    getServiceById,
    updateService,
    deleteService,
} from "../controllers/serviceController.js";

import protect from "../middleware/authMiddleware.js";

const router = express.Router();

// Create Service
router.post("/", protect, createService);

// Get All Services
router.get("/", protect, getAllServices);

// Get Single Service
router.get("/:id", protect, getServiceById);

// Update Service
router.put("/:id", protect, updateService);

// Delete Service
router.delete("/:id", protect, deleteService);

export default router;