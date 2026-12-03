// ========================================
// LUXURYSTAY - USER & GUEST CONTROLLER
// ========================================

import crypto from "crypto";
import User from "../models/User.js";
import Booking from "../models/Booking.js";
import Invoice from "../models/Invoice.js";
import Payment from "../models/Payment.js";
import Review from "../models/Review.js";
import ServiceRequest from "../models/ServiceRequest.js";

// ========================================
// 1. GET MY PROFILE
// ========================================
export const getMyProfile = async (req, res) => {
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
            user,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

// ========================================
// 2. UPDATE MY PROFILE
// ========================================
export const updateMyProfile = async (req, res) => {
    try {
        const allowedFields = [
            "fullName",
            "phone",
            "avatar",
            "address",
            "nationality",
            "idNumber",
        ];

        const user = await User.findById(req.user.id);
        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found.",
            });
        }

        allowedFields.forEach((field) => {
            if (req.body[field] !== undefined) {
                user[field] = req.body[field];
            }
        });

        if (req.body.preferences && typeof req.body.preferences === "object") {
            user.preferences = {
                ...user.preferences.toObject(),
                ...req.body.preferences,
            };
        }

        await user.save();

        res.status(200).json({
            success: true,
            message: "Profile updated successfully!",
            user,
        });
    } catch (error) {
        res.status(400).json({
            success: false,
            message: error.message,
        });
    }
};

// ========================================
// 3. CHANGE MY PASSWORD
// ========================================
export const changeMyPassword = async (req, res) => {
    try {
        const { currentPassword, newPassword } = req.body;

        if (!currentPassword || !newPassword) {
            return res.status(400).json({
                success: false,
                message: "Current password and new password are required.",
            });
        }

        if (newPassword.length < 8) {
            return res.status(400).json({
                success: false,
                message: "New password must be at least 8 characters long.",
            });
        }

        const user = await User.findById(req.user.id).select("+password");
        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found.",
            });
        }

        const isMatch = await user.comparePassword(currentPassword);
        if (!isMatch) {
            return res.status(401).json({
                success: false,
                message: "Current password is incorrect.",
            });
        }

        user.password = newPassword;
        user.tokenVersion = (user.tokenVersion || 0) + 1;
        await user.save();

        res.status(200).json({
            success: true,
            message: "Password changed successfully! Please login again with your new password.",
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

// ========================================
// 4. UPDATE GDPR CONSENT & PRIVACY SETTINGS
// ========================================
export const updateConsent = async (req, res) => {
    try {
        const { gdprConsent, dataProcessingPurposes } = req.body;

        const user = await User.findById(req.user.id);
        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found.",
            });
        }

        if (gdprConsent !== undefined) {
            user.gdprConsent = Boolean(gdprConsent);
            user.consentUpdatedAt = new Date();
        }

        if (dataProcessingPurposes && typeof dataProcessingPurposes === "object") {
            user.dataProcessingPurposes = {
                ...user.dataProcessingPurposes.toObject(),
                ...(dataProcessingPurposes.marketing !== undefined && {
                    marketing: Boolean(dataProcessingPurposes.marketing),
                }),
                ...(dataProcessingPurposes.analytics !== undefined && {
                    analytics: Boolean(dataProcessingPurposes.analytics),
                }),
                ...(dataProcessingPurposes.thirdPartySharing !== undefined && {
                    thirdPartySharing: Boolean(dataProcessingPurposes.thirdPartySharing),
                }),
            };
            user.consentUpdatedAt = new Date();
        }

        await user.save();

        res.status(200).json({
            success: true,
            message: "Privacy and consent preferences updated!",
            privacy: {
                gdprConsent: user.gdprConsent,
                consentUpdatedAt: user.consentUpdatedAt,
                dataProcessingPurposes: user.dataProcessingPurposes,
            },
        });
    } catch (error) {
        res.status(400).json({
            success: false,
            message: error.message,
        });
    }
};

// ========================================
// 5. EXPORT MY PERSONAL DATA (GDPR)
// ========================================
export const exportMyData = async (req, res) => {
    try {
        const userId = req.user.id;

        const [user, bookings, invoices, payments, serviceRequests, reviews] =
            await Promise.all([
                User.findById(userId),
                Booking.find({ guest: userId }).populate("room", "roomNumber roomType"),
                Invoice.find({ guest: userId }),
                Payment.find({ guest: userId }),
                ServiceRequest.find({ guest: userId }),
                Review.find({ user: userId }),
            ]);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found.",
            });
        }

        res.status(200).json({
            success: true,
            exportedAt: new Date(),
            data: {
                profile: user,
                bookings,
                invoices,
                payments,
                serviceRequests,
                reviews,
            },
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

// ========================================
// 6. DELETE / ANONYMIZE MY ACCOUNT (GDPR)
// ========================================
export const deleteMyAccount = async (req, res) => {
    try {
        const user = await User.findById(req.user.id);
        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found.",
            });
        }

        const activeBooking = await Booking.findOne({
            guest: user._id,
            bookingStatus: { $in: ["Pending", "Confirmed", "Checked-In"] },
        });

        if (activeBooking) {
            return res.status(400).json({
                success: false,
                message: "Cannot delete account while you have active or upcoming bookings.",
            });
        }

        // Anonymize PII while preserving financial/audit integrity
        user.fullName = "Deleted User";
        user.email = `deleted-${user._id}-${Date.now()}@anonymized.local`;
        user.phone = "";
        user.address = "";
        user.nationality = "";
        user.idNumber = "";
        user.avatar = "";
        user.status = "inactive";
        user.gdprConsent = false;
        user.tokenVersion = (user.tokenVersion || 0) + 1;

        await user.save();

        res.clearCookie("token");

        res.status(200).json({
            success: true,
            message: "Your personal data has been anonymized and your account deactivated.",
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

const escapeRegex = (value) =>
    value.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// ========================================
// 7. GET ALL USERS (ADMIN / MANAGER)
// ========================================
export const getAllUsers = async (req, res) => {
    try {
        const { role, status, search, page = 1, limit = 20 } = req.query;
        const filter = {};

        if (role) filter.role = role;
        if (status) filter.status = status;
        if (search) {
            const regex = new RegExp(escapeRegex(search), "i");
            filter.$or = [{ fullName: regex }, { email: regex }, { phone: regex }];
        }

        const pageNum = Math.max(1, Number(page) || 1);
        const limitNum = Math.min(100, Math.max(1, Number(limit) || 20));
        const skip = (pageNum - 1) * limitNum;

        const [users, totalUsers] = await Promise.all([
            User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limitNum),
            User.countDocuments(filter),
        ]);

        res.status(200).json({
            success: true,
            totalUsers,
            page: pageNum,
            totalPages: Math.ceil(totalUsers / limitNum),
            users,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

// ========================================
// 8. GET ALL GUESTS (ADMIN / MANAGER / RECEPTIONIST)
// ========================================
export const getAllGuests = async (req, res) => {
    try {
        const { status, search, page = 1, limit = 20 } = req.query;
        const filter = { role: "guest" };

        if (status) filter.status = status;
        if (search) {
            const regex = new RegExp(escapeRegex(search), "i");
            filter.$or = [{ fullName: regex }, { email: regex }, { phone: regex }];
        }

        const pageNum = Math.max(1, Number(page) || 1);
        const limitNum = Math.min(100, Math.max(1, Number(limit) || 20));
        const skip = (pageNum - 1) * limitNum;

        const [guests, totalGuests] = await Promise.all([
            User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limitNum),
            User.countDocuments(filter),
        ]);

        res.status(200).json({
            success: true,
            totalGuests,
            page: pageNum,
            totalPages: Math.ceil(totalGuests / limitNum),
            guests,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

// ========================================
// 9. CREATE GUEST PROFILE (STAFF / ADMIN)
// ========================================
export const createGuestProfile = async (req, res) => {
    try {
        const {
            fullName,
            email,
            password,
            phone,
            address,
            nationality,
            idNumber,
            preferences,
        } = req.body;

        if (!fullName || !email) {
            return res.status(400).json({
                success: false,
                message: "Full name and email are required.",
            });
        }

        const normalizedEmail = email.toLowerCase().trim();
        const existingUser = await User.findOne({ email: normalizedEmail });
        if (existingUser) {
            return res.status(409).json({
                success: false,
                message: "Email is already registered.",
            });
        }

        const guestPassword =
            password && password.length >= 8
                ? password
                : crypto.randomBytes(12).toString("hex");

        const guest = await User.create({
            fullName,
            email: normalizedEmail,
            password: guestPassword,
            phone: phone || "",
            address: address || "",
            nationality: nationality || "",
            idNumber: idNumber || "",
            role: "guest",
            status: "active",
            ...(preferences && { preferences }),
        });

        res.status(201).json({
            success: true,
            message: "Guest profile created successfully!",
            guest,
        });
    } catch (error) {
        res.status(400).json({
            success: false,
            message: error.message,
        });
    }
};

// ========================================
// 10. GET USER BY ID
// ========================================
export const getUserById = async (req, res) => {
    try {
        const user = await User.findById(req.params.id);
        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found.",
            });
        }

        if (req.user.role === "receptionist" && user.role !== "guest") {
            return res.status(403).json({
                success: false,
                message: "Receptionists can only view guest profiles.",
            });
        }

        res.status(200).json({
            success: true,
            user,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

// ========================================
// 11. UPDATE USER / GUEST PROFILE BY ID
// ========================================
export const updateUserById = async (req, res) => {
    try {
        const user = await User.findById(req.params.id);
        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found.",
            });
        }

        if (req.user.role === "receptionist" && user.role !== "guest") {
            return res.status(403).json({
                success: false,
                message: "Receptionists can only update guest profiles.",
            });
        }

        if (req.user.role === "manager" && user.role === "admin") {
            return res.status(403).json({
                success: false,
                message: "Managers cannot modify admin accounts.",
            });
        }

        const allowedFields = [
            "fullName",
            "phone",
            "avatar",
            "address",
            "nationality",
            "idNumber",
        ];

        allowedFields.forEach((field) => {
            if (req.body[field] !== undefined) {
                user[field] = req.body[field];
            }
        });

        if (req.body.preferences && typeof req.body.preferences === "object") {
            user.preferences = {
                ...user.preferences.toObject(),
                ...req.body.preferences,
            };
        }

        await user.save();

        res.status(200).json({
            success: true,
            message: "User profile updated successfully!",
            user,
        });
    } catch (error) {
        res.status(400).json({
            success: false,
            message: error.message,
        });
    }
};

// ========================================
// 12. UPDATE USER ROLE (ADMIN ONLY)
// ========================================
export const updateUserRole = async (req, res) => {
    try {
        const { role } = req.body;
        const allowedRoles = ["admin", "manager", "receptionist", "staff", "guest"];

        if (!allowedRoles.includes(role)) {
            return res.status(400).json({
                success: false,
                message: "Invalid user role.",
            });
        }

        const user = await User.findById(req.params.id);
        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found.",
            });
        }

        if (user._id.toString() === req.user.id && role !== "admin") {
            return res.status(400).json({
                success: false,
                message: "You cannot demote your own admin account.",
            });
        }

        user.role = role;
        user.tokenVersion = (user.tokenVersion || 0) + 1;
        await user.save();

        res.status(200).json({
            success: true,
            message: `User role updated to ${role} successfully!`,
            user,
        });
    } catch (error) {
        res.status(400).json({
            success: false,
            message: error.message,
        });
    }
};

// ========================================
// 13. UPDATE USER STATUS (ADMIN ONLY)
// ========================================
export const updateUserStatus = async (req, res) => {
    try {
        const { status } = req.body;
        const allowedStatuses = ["active", "inactive", "suspended"];

        if (!allowedStatuses.includes(status)) {
            return res.status(400).json({
                success: false,
                message: "Invalid status. Allowed: active, inactive, suspended.",
            });
        }

        const user = await User.findById(req.params.id);
        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found.",
            });
        }

        if (user._id.toString() === req.user.id && status !== "active") {
            return res.status(400).json({
                success: false,
                message: "You cannot deactivate your own admin account.",
            });
        }

        user.status = status;
        if (status !== "active") {
            user.tokenVersion = (user.tokenVersion || 0) + 1;
        }
        await user.save();

        res.status(200).json({
            success: true,
            message: `User status updated to ${status} successfully!`,
            user,
        });
    } catch (error) {
        res.status(400).json({
            success: false,
            message: error.message,
        });
    }
};
