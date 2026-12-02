import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import TokenBlacklist from "../models/TokenBlacklist.js";
import User from "../models/User.js";

const authMiddleware = async (req, res, next) => {
    try {
        const authHeader = req.headers.authorization;
        let token = null;

        if (authHeader && authHeader.startsWith("Bearer ")) {
            token = authHeader.split(" ")[1];
        } else if (req.cookies?.token) {
            token = req.cookies.token;
        }

        // Check if token exists
        if (!token) {
            return res.status(401).json({
                success: false,
                message: "Access denied. Please login first.",
            });
        }

        // Verify token
        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        // If database is connected, verify token is not blacklisted and user is active
        if (mongoose.connection.readyState === 1) {
            const blacklisted = await TokenBlacklist.findOne({ token }).lean();
            if (blacklisted) {
                return res.status(401).json({
                    success: false,
                    message: "Session expired. Please login again.",
                });
            }

            const user = await User.findById(decoded.id)
                .select("role status tokenVersion")
                .lean();

            if (!user) {
                return res.status(401).json({
                    success: false,
                    message: "User account no longer exists.",
                });
            }

            if (user.status !== "active") {
                return res.status(403).json({
                    success: false,
                    message: "Your account is inactive or suspended.",
                });
            }

            if (
                decoded.tokenVersion !== undefined &&
                user.tokenVersion !== decoded.tokenVersion
            ) {
                return res.status(401).json({
                    success: false,
                    message: "Session invalidated. Please login again.",
                });
            }

            // Always attach authoritative role from DB
            decoded.role = user.role;
        }

        req.user = decoded;
        req.token = token;

        next();
    } catch (error) {
        return res.status(401).json({
            success: false,
            message: "Invalid or expired token.",
        });
    }
};

export default authMiddleware;
