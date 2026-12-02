
import User from "../models/User.js";

// ========================================
// GET GUEST PREFERENCES
// ========================================

export const getPreferences = async (req, res) => {
    try {
        const user = await User.findById(req.user.id);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found!",
            });
        }

        res.status(200).json({
            success: true,
            preferences: user.preferences,
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

// ========================================
// UPDATE GUEST PREFERENCES
// ========================================

export const updatePreferences = async (req, res) => {
    try {
        const {
            bedType,
            foodPreferences,
            smokingPreference,
            accessibilityRequirements,
            specialRequests,
            roomTemperature,
        } = req.body;

        const user = await User.findById(req.user.id);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found!",
            });
        }

        user.preferences = {
            ...user.preferences.toObject(),
            ...(bedType !== undefined && { bedType }),
            ...(foodPreferences !== undefined && { foodPreferences }),
            ...(smokingPreference !== undefined && { smokingPreference }),
            ...(accessibilityRequirements !== undefined && {
                accessibilityRequirements,
            }),
            ...(specialRequests !== undefined && { specialRequests }),
            ...(roomTemperature !== undefined && { roomTemperature }),
        };

        await user.save();

        res.status(200).json({
            success: true,
            message: "Guest preferences updated successfully!",
            preferences: user.preferences,
        });

    } catch (error) {
        res.status(400).json({
            success: false,
            message: error.message,
        });
    }
};
