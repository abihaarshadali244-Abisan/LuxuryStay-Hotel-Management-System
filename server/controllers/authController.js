import crypto from "node:crypto";
import User from "../models/User.js";
import TokenBlacklist from "../models/TokenBlacklist.js";
import jwt from "jsonwebtoken";

// =============================
// REGISTER USER
// =============================
export const registerUser = async (req, res) => {
    try {
        const {
            fullName,
            email,
            password,
            phone,
            address,
            nationality,
            gdprConsent,
            dataProcessingPurposes,
        } = req.body;

        if (!fullName || !email || !password) {
            return res.status(400).json({
                success: false,
                message: "Name, email and password are required.",
            });
        }

        if (password.length < 8) {
            return res.status(400).json({
                success: false,
                message: "Password must be at least 8 characters long.",
            });
        }

        const existingUser = await User.findOne({
            email: email.toLowerCase().trim(),
        });

        if (existingUser) {
            return res.status(409).json({
                success: false,
                message: "Email is already registered.",
            });
        }

        const user = await User.create({
            fullName,
            email,
            password,
            phone,
            address: address || "",
            nationality: nationality || "",
            role: "guest",
            gdprConsent: Boolean(gdprConsent),
            consentUpdatedAt: gdprConsent ? new Date() : null,
            ...(dataProcessingPurposes && { dataProcessingPurposes }),
        });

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

        if (!email || !password) {
            return res.status(400).json({
                success: false,
                message: "Email and password are required.",
            });
        }

        const user = await User.findOne({
            email: email.toLowerCase().trim(),
        }).select("+password");

        if (!user) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password.",
            });
        }

        const isPasswordCorrect = await user.comparePassword(password);

        if (!isPasswordCorrect) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password.",
            });
        }

        if (user.status !== "active") {
            return res.status(403).json({
                success: false,
                message: "Your account is inactive or suspended.",
            });
        }

        const token = jwt.sign(
            {
                id: user._id,
                role: user.role,
                tokenVersion: user.tokenVersion || 0,
            },
            process.env.JWT_SECRET,
            {
                expiresIn: process.env.JWT_EXPIRES_IN || "1d",
                jwtid: crypto.randomUUID(),
            }
        );

        user.lastLogin = new Date();
        await user.save();

        const userData = user.toJSON();

        res.cookie("token", token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "lax",
            maxAge: 24 * 60 * 60 * 1000,
        });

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

// =============================
// LOGOUT USER
// =============================
export const logoutUser = async (req, res) => {
    try {
        const token = req.token;

        if (token) {
            const decoded = jwt.decode(token);
            const expiresAt = decoded?.exp
                ? new Date(decoded.exp * 1000)
                : new Date(Date.now() + 24 * 60 * 60 * 1000);

            await TokenBlacklist.updateOne(
                { token },
                {
                    $setOnInsert: {
                        token,
                        user: req.user?.id || null,
                        expiresAt,
                    },
                },
                { upsert: true }
            );
        }

        res.clearCookie("token", {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "lax",
        });

        res.status(200).json({
            success: true,
            message: "Logged out successfully!",
        });
    } catch (error) {
        console.error("Logout Error:", error.message);

        res.status(500).json({
            success: false,
            message: "Logout failed.",
        });
    }
};

// =============================
// GET CURRENT LOGGED-IN USER
// =============================
export const getCurrentUser = async (req, res) => {
    try {
        const user = await User.findById(req.user.id);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found.",
            });
        }

        res.status(200).json({
            success: true,
            data: { user },
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};
