
import Staff from "../models/Staff.js";
import User from "../models/User.js";
import bcrypt from "bcryptjs";

// 1. CREATE STAFF + LOGIN ACCOUNT
export const createStaff = async (req, res) => {
    try {
        const {
            fullName,
            email,
            password,
            phone,
            position,
            department,
            salary,
            address,
        } = req.body;

        if (
            !fullName ||
            !email ||
            !password ||
            !phone ||
            !position ||
            !department ||
            salary === undefined
        ) {
            return res.status(400).json({
                success: false,
                message: "All required staff details must be provided.",
            });
        }

        if (password.length < 8) {
            return res.status(400).json({
                success: false,
                message: "Password must be at least 8 characters.",
            });
        }

        const normalizedEmail = email.toLowerCase().trim();

        const existingUser = await User.findOne({ email: normalizedEmail });
        const existingStaff = await Staff.findOne({ email: normalizedEmail });

        if (existingUser || existingStaff) {
            return res.status(409).json({
                success: false,
                message: "This email is already registered.",
            });
        }

        const role =
            department === "Reception"
                ? "receptionist"
                : "staff";

        const user = await User.create({
            fullName,
            email: normalizedEmail,
            password,
            phone,
            role,
            status: "active",
        });

        try {
            const staff = await Staff.create({
                user: user._id,
                fullName,
                email: normalizedEmail,
                phone,
                position,
                department,
                salary,
                address: address || "",
            });

            res.status(201).json({
                success: true,
                message: "Staff and login account created successfully!",
                staff,
            });

        } catch (staffError) {
            await User.findByIdAndDelete(user._id);
            throw staffError;
        }

    } catch (error) {
        res.status(400).json({
            success: false,
            message: error.message,
        });
    }
};


// 2. GET ALL STAFF
export const getAllStaff = async (req, res) => {
    try {
        const staff = await Staff.find()
            .populate("user", "email role status lastLogin")
            .sort({ createdAt: -1 });

        res.status(200).json({
            success: true,
            totalStaff: staff.length,
            staff,
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};


// 3. GET SINGLE STAFF
export const getStaffById = async (req, res) => {
    try {
        const staff = await Staff.findById(req.params.id)
            .populate("user", "email role status lastLogin");

        if (!staff) {
            return res.status(404).json({
                success: false,
                message: "Staff member not found!",
            });
        }

        res.status(200).json({
            success: true,
            staff,
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};


// 4. UPDATE STAFF
export const updateStaff = async (req, res) => {
    try {
        const staff = await Staff.findById(req.params.id);

        if (!staff) {
            return res.status(404).json({
                success: false,
                message: "Staff member not found!",
            });
        }

        const allowedFields = [
            "fullName",
            "phone",
            "position",
            "department",
            "salary",
            "address",
            "status",
        ];

        allowedFields.forEach((field) => {
            if (req.body[field] !== undefined) {
                staff[field] = req.body[field];
            }
        });

        await staff.save();

        if (staff.user) {
            const userUpdates = {};

            if (req.body.fullName !== undefined) {
                userUpdates.fullName = req.body.fullName;
            }

            if (req.body.phone !== undefined) {
                userUpdates.phone = req.body.phone;
            }

            if (req.body.status !== undefined) {
                userUpdates.status =
                    req.body.status === "Active" ? "active" : "inactive";
            }

            if (Object.keys(userUpdates).length > 0) {
                await User.findByIdAndUpdate(
                    staff.user,
                    userUpdates,
                    { runValidators: true }
                );
            }
        }

        const updatedStaff = await Staff.findById(staff._id)
            .populate("user", "email role status lastLogin");

        res.status(200).json({
            success: true,
            message: "Staff updated successfully!",
            staff: updatedStaff,
        });

    } catch (error) {
        res.status(400).json({
            success: false,
            message: error.message,
        });
    }
};


// 5. DELETE STAFF
export const deleteStaff = async (req, res) => {
    try {
        const staff = await Staff.findById(req.params.id);

        if (!staff) {
            return res.status(404).json({
                success: false,
                message: "Staff member not found!",
            });
        }

        if (staff.user) {
            await User.findByIdAndUpdate(staff.user, {
                status: "inactive",
            });
        }

        await Staff.findByIdAndDelete(staff._id);

        res.status(200).json({
            success: true,
            message: "Staff deleted and login account deactivated successfully!",
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};
