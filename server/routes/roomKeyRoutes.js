import express from "express";
import authMiddleware from "../middleware/authMiddleware.js";
import { authorizeRoles } from "../middleware/adminMiddleware.js";
import { validateObjectId } from "../middleware/validateMiddleware.js";

import {
    issueRoomKey,
    getAllRoomKeys,
    returnRoomKey,
    reportLostRoomKey,
} from "../controllers/roomKeyController.js";

const router = express.Router();

// Issue a room key (Admin / Manager / Receptionist)
router.post(
    "/",
    authMiddleware,
    authorizeRoles("admin", "manager", "receptionist"),
    issueRoomKey
);

// Get issued/returned keys (Staff sees all; Guest sees own)
router.get("/", authMiddleware, getAllRoomKeys);

// Return a room key (Admin / Manager / Receptionist)
router.patch(
    "/:id/return",
    authMiddleware,
    authorizeRoles("admin", "manager", "receptionist"),
    validateObjectId(),
    returnRoomKey
);

// Mark key lost or deactivated (Admin / Manager / Receptionist)
router.patch(
    "/:id/lost",
    authMiddleware,
    authorizeRoles("admin", "manager", "receptionist"),
    validateObjectId(),
    reportLostRoomKey
);

export default router;
