import Staff from "../models/Staff.js";
import User from "../models/User.js";

/**
 * Maps a staff department to its corresponding system RBAC role.
 */
const mapDepartmentToRole = (department) => {
    if (department === "Management") return "manager";
    if (department === "Reception") return "receptionist";
    return "staff";
};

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
            availability,
            teamName,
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

        const role = mapDepartmentToRole(department);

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
                availability: availability === "Available" ? "Available" : "Not Available",
                availabilityUpdatedAt: new Date(),
                teamName: teamName || "",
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
        const filter = {};
        if (req.query.department) filter.department = req.query.department;
        if (req.query.status) filter.status = req.query.status;

        const staff = await Staff.find(filter)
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
        const staff = await Staff.findById(req.params.id).populate(
            "user",
            "email role status lastLogin"
        );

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
            "availability",
            "teamName",
        ];

        allowedFields.forEach((field) => {
            if (req.body[field] !== undefined) {
                staff[field] = req.body[field];
            }
        });

        if (req.body.availability !== undefined) {
            staff.availabilityUpdatedAt = new Date();
        }

        await staff.save();

        if (staff.user) {
            const userUpdates = {};

            if (req.body.fullName !== undefined) {
                userUpdates.fullName = req.body.fullName;
            }

            if (req.body.phone !== undefined) {
                userUpdates.phone = req.body.phone;
            }

            if (req.body.department !== undefined) {
                userUpdates.role = mapDepartmentToRole(req.body.department);
            }

            if (req.body.status !== undefined) {
                userUpdates.status =
                    req.body.status === "Active" ? "active" : "inactive";
            }

            if (Object.keys(userUpdates).length > 0) {
                const shouldInvalidateTokens =
                    req.body.status === "Inactive" || req.body.department !== undefined;
                await User.findByIdAndUpdate(
                    staff.user,
                    {
                        $set: userUpdates,
                        ...(shouldInvalidateTokens && { $inc: { tokenVersion: 1 } }),
                    },
                    { runValidators: true }
                );
            }
        }

        const updatedStaff = await Staff.findById(staff._id).populate(
            "user",
            "email role status lastLogin"
        );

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

// 5. TOGGLE / UPDATE STAFF STATUS (DEACTIVATE OR REACTIVATE WITHOUT DELETING HISTORY)
export const updateStaffStatus = async (req, res) => {
    try {
        const { status } = req.body;
        if (!["Active", "Inactive"].includes(status)) {
            return res.status(400).json({
                success: false,
                message: "Status must be 'Active' or 'Inactive'.",
            });
        }

        const staff = await Staff.findById(req.params.id);
        if (!staff) {
            return res.status(404).json({
                success: false,
                message: "Staff member not found!",
            });
        }

        staff.status = status;
        await staff.save();

        if (staff.user) {
            await User.findByIdAndUpdate(staff.user, {
                status: status === "Active" ? "active" : "inactive",
                ...(status === "Inactive" && { $inc: { tokenVersion: 1 } }),
            });
        }

        res.status(200).json({
            success: true,
            message: `Staff member marked as ${status}.`,
            staff,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

// 6. DELETE STAFF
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
                $inc: { tokenVersion: 1 },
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
