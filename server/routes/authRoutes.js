import express from "express";

import authMiddleware from "../middleware/authMiddleware.js";

import {
    registerUser,
    loginUser,
} from "../controllers/authController.js";

const router = express.Router();


// ==================================
// REGISTER USER
// ==================================
router.post("/register", registerUser);


// ==================================
// LOGIN USER
// ==================================
router.post("/login", loginUser);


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


// ==================================
// EXPORT ROUTER
// ==================================
export default router;