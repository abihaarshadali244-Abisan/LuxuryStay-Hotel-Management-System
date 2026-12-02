// ========================================
// LUXURYSTAY - USER & GUEST ROUTES
// ========================================

import express from "express";
import { body } from "express-validator";
import authMiddleware from "../middleware/authMiddleware.js";
import adminMiddleware, { authorizeRoles } from "../middleware/adminMiddleware.js";
import { validateObjectId, validateRequest } from "../middleware/validateMiddleware.js";

import {
    getMyProfile,
    updateMyProfile,
    changeMyPassword,
    updateConsent,
    exportMyData,
    deleteMyAccount,
    getAllUsers,
    getAllGuests,
    createGuestProfile,
    getUserById,
    updateUserById,
    updateUserRole,
    updateUserStatus,
} from "../controllers/userController.js";

const router = express.Router();

router.use(authMiddleware);

// Self-service profile & GDPR privacy routes
router.get("/profile", getMyProfile);
router.put("/profile", updateMyProfile);
router.patch(
    "/change-password",
    [
        body("currentPassword").notEmpty().withMessage("Current password is required."),
        body("newPassword")
            .isLength({ min: 8 })
            .withMessage("New password must be at least 8 characters long."),
        validateRequest,
    ],
    changeMyPassword
);
router.patch("/consent", updateConsent);
router.get("/export-data", exportMyData);
router.delete("/account", deleteMyAccount);

// Guest profile management (Admin, Manager, Receptionist)
router.get(
    "/guests",
    authorizeRoles("admin", "manager", "receptionist"),
    getAllGuests
);
router.post(
    "/guests",
    authorizeRoles("admin", "manager", "receptionist"),
    [
        body("fullName").trim().notEmpty().withMessage("Full name is required."),
        body("email").isEmail().withMessage("Valid email is required."),
        validateRequest,
    ],
    createGuestProfile
);

// Admin & Manager user directory
router.get("/", authorizeRoles("admin", "manager"), getAllUsers);

// Single user operations (keep after static paths)
router.get(
    "/:id",
    authorizeRoles("admin", "manager", "receptionist"),
    validateObjectId(),
    getUserById
);
router.put(
    "/:id",
    authorizeRoles("admin", "manager", "receptionist"),
    validateObjectId(),
    updateUserById
);

// Admin-only role & status management
router.patch("/:id/role", adminMiddleware, validateObjectId(), updateUserRole);
router.patch("/:id/status", adminMiddleware, validateObjectId(), updateUserStatus);

export default router;
