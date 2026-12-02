import express from "express";

import {
    createService,
    getAllServices,
    getServiceById,
    updateService,
    deleteService,
} from "../controllers/serviceController.js";

import authMiddleware from "../middleware/authMiddleware.js";
import { authorizeRoles } from "../middleware/adminMiddleware.js";
import { validateObjectId } from "../middleware/validateMiddleware.js";

const router = express.Router();

// Create Service (Admin or Manager)
router.post("/", authMiddleware, authorizeRoles("admin", "manager"), createService);

// Get All Services (Logged-in Users)
router.get("/", authMiddleware, getAllServices);

// Get Single Service (Logged-in Users)
router.get("/:id", authMiddleware, validateObjectId(), getServiceById);

// Update Service (Admin or Manager)
router.put("/:id", authMiddleware, authorizeRoles("admin", "manager"), validateObjectId(), updateService);

// Delete Service (Admin Only)
router.delete("/:id", authMiddleware, authorizeRoles("admin"), validateObjectId(), deleteService);

export default router;