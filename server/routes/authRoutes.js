import express from "express";
import { body } from "express-validator";
import rateLimit from "express-rate-limit";

import authMiddleware from "../middleware/authMiddleware.js";
import { validateRequest } from "../middleware/validateMiddleware.js";

import {
    registerUser,
    loginUser,
    logoutUser,
    getCurrentUser,
} from "../controllers/authController.js";

const router = express.Router();

const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 30,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        success: false,
        message: "Too many authentication attempts. Please try again later.",
    },
});

// ==================================
// REGISTER USER
// ==================================
router.post(
    "/register",
    authLimiter,
    [
        body("fullName").trim().notEmpty().withMessage("Full name is required."),
        body("email").isEmail().withMessage("Valid email is required."),
        body("password")
            .isLength({ min: 8 })
            .withMessage("Password must be at least 8 characters long."),
        validateRequest,
    ],
    registerUser
);

// ==================================
// LOGIN USER
// ==================================
router.post(
    "/login",
    authLimiter,
    [
        body("email").isEmail().withMessage("Valid email is required."),
        body("password").notEmpty().withMessage("Password is required."),
        validateRequest,
    ],
    loginUser
);

// ==================================
// LOGOUT USER
// ==================================
router.post("/logout", authMiddleware, logoutUser);

// ==================================
// CURRENT USER SESSION
// ==================================
router.get("/me", authMiddleware, getCurrentUser);

// ==================================
// PROTECTED ROUTE (LOGIN REQUIRED)
// ==================================
router.get("/protected", authMiddleware, (req, res) => {
    res.status(200).json({
        success: true,
        message: "Access granted! You are logged in.",
        user: req.user,
    });
});

export default router;
