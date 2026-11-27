import User from "../models/User.js";
import jwt from "jsonwebtoken";

// =============================
// REGISTER USER
// =============================
export const registerUser = async (req, res) => {
    try {
        const { fullName, email, password, phone } = req.body;

        // Check required fields
        if (!fullName || !email || !password) {
            return res.status(400).json({
                success: false,
                message: "Name, email and password are required.",
            });
        }

        // Password validation
        if (password.length < 8) {
            return res.status(400).json({
                success: false,
                message: "Password must be at least 8 characters long.",
            });
        }

        // Check existing user
        const existingUser = await User.findOne({
            email: email.toLowerCase().trim(),
        });

        if (existingUser) {
            return res.status(409).json({
                success: false,
                message: "Email is already registered.",
            });
        }

        // Create user
        const user = await User.create({
            fullName,
            email,
            password,
            phone,
            role: "guest",
        });

        // Success response
        res.status(201).json({
            success: true,
            message: "Account registered successfully!",
            data: {
                user,
            },
        });

    } catch (error) {
        console.error("Register Error:", error.message);

        res.status(500).json({
            success: false,
            message: "Registration failed.",
        });
    }
};


// =============================
// LOGIN USER
// =============================
export const loginUser = async (req, res) => {
    try {
        const { email, password } = req.body;

        // Check required fields
        if (!email || !password) {
            return res.status(400).json({
                success: false,
                message: "Email and password are required.",
            });
        }

        // Find user
        const user = await User.findOne({
            email: email.toLowerCase().trim(),
        }).select("+password");

        if (!user) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password.",
            });
        }

        // Check password
        const isPasswordCorrect = await user.comparePassword(password);

        if (!isPasswordCorrect) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password.",
            });
        }

        // Check account status
        if (user.status !== "active") {
            return res.status(403).json({
                success: false,
                message: "Your account is inactive or suspended.",
            });
        }

        // Generate JWT token
        const token = jwt.sign(
            {
                id: user._id,
                role: user.role,
            },
            process.env.JWT_SECRET,
            {
                expiresIn: process.env.JWT_EXPIRES_IN || "1d",
            }
        );

        // Update last login
        user.lastLogin = new Date();
        await user.save();

        // Remove password from response
        const userData = user.toJSON();

        // Success response
        res.status(200).json({
            success: true,
            message: "Login successful!",
            token,
            data: {
                user: userData,
            },
        });

    } catch (error) {
        console.error("Login Error:", error.message);

        res.status(500).json({
            success: false,
            message: "Login failed.",
        });
    }
};