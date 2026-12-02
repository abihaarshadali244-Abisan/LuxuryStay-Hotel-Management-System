// ========================================
// LUXURYSTAY - NOTIFICATION HELPER
// ========================================

import Notification from "../models/Notification.js";
import User from "../models/User.js";

/**
 * Send a notification to a specific user (safely swallows non-critical errors).
 */
export const notifyUser = async ({
    recipient,
    title,
    message,
    type = "General",
    priority = "Normal",
    relatedModel = null,
    relatedId = null,
    createdBy = null,
}) => {
    try {
        if (!recipient) return null;
        return await Notification.create({
            recipient,
            title,
            message,
            type,
            priority,
            relatedModel,
            relatedId,
            createdBy,
        });
    } catch (error) {
        console.error("Notification error (single):", error.message);
        return null;
    }
};

/**
 * Broadcast a notification to all active users matching any of the given roles.
 */
export const notifyRoles = async ({
    roles = ["admin", "manager"],
    title,
    message,
    type = "General",
    priority = "Normal",
    relatedModel = null,
    relatedId = null,
    createdBy = null,
}) => {
    try {
        const recipients = await User.find({
            role: { $in: roles },
            status: "active",
        })
            .select("_id")
            .lean();

        if (!recipients.length) return [];

        const docs = recipients.map((user) => ({
            recipient: user._id,
            title,
            message,
            type,
            priority,
            relatedModel,
            relatedId,
            createdBy,
        }));

        return await Notification.insertMany(docs);
    } catch (error) {
        console.error("Notification error (roles):", error.message);
        return [];
    }
};
