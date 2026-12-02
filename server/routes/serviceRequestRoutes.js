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
import { authorizeRoles } from "../middleware/adminMiddleware.js";
import { validateObjectId } from "../middleware/validateMiddleware.js";

const router = express.Router();

// Guest creates a service request
router.post("/", authMiddleware, createServiceRequest);

// Guest sees own requests | Staff sees all
router.get("/", authMiddleware, getAllServiceRequests);

// Get single request
router.get("/:id", authMiddleware, validateObjectId(), getServiceRequestById);

// Staff updates status / staff assignment
router.put(
    "/:id/status",
    authMiddleware,
    authorizeRoles("admin", "manager", "receptionist", "staff"),
    validateObjectId(),
    updateServiceRequestStatus
);

// Guest cancels own request
router.put("/:id/cancel", authMiddleware, validateObjectId(), cancelServiceRequest);

export default router;
