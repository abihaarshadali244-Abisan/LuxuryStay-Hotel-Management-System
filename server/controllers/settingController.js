// ========================================
// LUXURYSTAY - SETTINGS CONTROLLER
// ========================================

import Setting from "../models/setting.js";

// ========================================
// GET HOTEL SETTINGS
// ========================================

export const getSettings = async (req, res) => {
    try {
        let settings = await Setting.findOne();

        // Agar settings pehle create nahi hui
        if (!settings) {
            settings = await Setting.create({});
        }

        res.status(200).json({
            success: true,
            settings,
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Failed to fetch hotel settings!",
            error: error.message,
        });
    }
};


// ========================================
// UPDATE HOTEL SETTINGS (ADMIN)
// ========================================

export const updateSettings = async (req, res) => {
    try {
        const allowedFields = [
            "hotelName",
            "email",
            "phone",
            "address",
            "city",
            "country",
            "checkInTime",
            "checkOutTime",
            "currency",
            "taxRate",
            "cancellationPolicy",
            "bookingPolicy",
            "roomRates",
        ];

        const updateData = {};

        // Sirf allowed fields update hongi
        allowedFields.forEach((field) => {
            if (req.body[field] !== undefined) {
                updateData[field] = req.body[field];
            }
        });

        if (Object.keys(updateData).length === 0) {
            return res.status(400).json({
                success: false,
                message: "Please provide settings to update!",
            });
        }

        // Updated by admin
        updateData.updatedBy = req.user?._id || req.user?.id || null;

        let settings = await Setting.findOne();

        if (!settings) {
            settings = await Setting.create(updateData);
        } else {
            settings = await Setting.findByIdAndUpdate(
                settings._id,
                { $set: updateData },
                {
                    new: true,
                    runValidators: true,
                }
            );
        }

        res.status(200).json({
            success: true,
            message: "Hotel settings updated successfully!",
            settings,
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Failed to update hotel settings!",
            error: error.message,
        });
    }
};