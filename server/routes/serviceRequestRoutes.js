// ========================================
// LUXURYSTAY - SERVICE REQUEST ROUTES
// ========================================

import express from "express";

import {
    createServiceRequest,
    getAllServiceRequests,
    getServiceRequestById,
    updateServiceRequestStatus,
    cancelServiceRequest,
} from "../controllers/serviceRequestController.js";

import authMiddleware from "../middleware/authMiddleware.js";
import adminMiddleware from "../middleware/adminMiddleware.js";

const router = express.Router();

// Guest creates a service request
router.post("/", authMiddleware, createServiceRequest);

// Guest sees own requests | Admin sees all
router.get("/", authMiddleware, getAllServiceRequests);

// Get single request
router.get("/:id", authMiddleware, getServiceRequestById);

// Admin updates status / staff assignment
router.put("/:id/status", authMiddleware, adminMiddleware, updateServiceRequestStatus);

// Guest cancels own request
router.put("/:id/cancel", authMiddleware, cancelServiceRequest);

export default router;