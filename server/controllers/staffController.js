import Staff from "../models/Staff.js";

// 1. CREATE STAFF
export const createStaff = async (req, res) => {
    try {
        const staff = await Staff.create(req.body);

        res.status(201).json({
            success: true,
            message: "Staff member added successfully!",
            staff,
        });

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
        const staff = await Staff.find();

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
        const staff = await Staff.findById(req.params.id);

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
        const staff = await Staff.findByIdAndUpdate(
            req.params.id,
            req.body,
            { new: true, runValidators: true }
        );

        if (!staff) {
            return res.status(404).json({
                success: false,
                message: "Staff member not found!",
            });
        }

        res.status(200).json({
            success: true,
            message: "Staff updated successfully!",
            staff,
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
        const staff = await Staff.findByIdAndDelete(req.params.id);

        if (!staff) {
            return res.status(404).json({
                success: false,
                message: "Staff member not found!",
            });
        }

        res.status(200).json({
            success: true,
            message: "Staff deleted successfully!",
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};