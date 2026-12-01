// ========================================
// LUXURYSTAY - NOTIFICATION CONTROLLER
// ========================================

import Notification from "../models/Notification.js";

// ========================================
// CREATE NOTIFICATION (ADMIN)
// ========================================

export const createNotification = async (req, res) => {
    try {
        const {
            recipient,
            title,
            message,
            type,
            priority,
            relatedModel,
            relatedId,
        } = req.body;

        if (!recipient || !title || !message) {
            return res.status(400).json({
                success: false,
                message: "Recipient, title and message are required!",
            });
        }

        const notification = await Notification.create({
            recipient,
            title,
            message,
            type,
            priority,
            relatedModel,
            relatedId,
            createdBy: req.user?._id || req.user?.id,
        });

        const populatedNotification =
            await Notification.findById(notification._id)
                .populate("recipient", "fullName email role")
                .populate("createdBy", "fullName email");

        res.status(201).json({
            success: true,
            message: "Notification created successfully!",
            notification: populatedNotification,
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Failed to create notification!",
            error: error.message,
        });
    }
};


// ========================================
// GET MY NOTIFICATIONS
// ========================================

export const getMyNotifications = async (req, res) => {
    try {
        const userId = req.user?._id || req.user?.id;

        const notifications = await Notification.find({
            recipient: userId,
        })
            .sort({ createdAt: -1 })
            .populate("createdBy", "fullName email");

        const unreadCount = await Notification.countDocuments({
            recipient: userId,
            isRead: false,
        });

        res.status(200).json({
            success: true,
            totalNotifications: notifications.length,
            unreadCount,
            notifications,
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Failed to fetch notifications!",
            error: error.message,
        });
    }
};


// ========================================
// MARK NOTIFICATION AS READ
// ========================================

export const markNotificationAsRead = async (req, res) => {
    try {
        const userId = req.user?._id || req.user?.id;

        const notification = await Notification.findOne({
            _id: req.params.id,
            recipient: userId,
        });

        if (!notification) {
            return res.status(404).json({
                success: false,
                message: "Notification not found!",
            });
        }

        notification.isRead = true;
        notification.readAt = new Date();

        await notification.save();

        res.status(200).json({
            success: true,
            message: "Notification marked as read!",
            notification,
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Failed to update notification!",
            error: error.message,
        });
    }
};


// ========================================
// MARK ALL NOTIFICATIONS AS READ
// ========================================

export const markAllNotificationsAsRead = async (req, res) => {
    try {
        const userId = req.user?._id || req.user?.id;

        await Notification.updateMany(
            {
                recipient: userId,
                isRead: false,
            },
            {
                $set: {
                    isRead: true,
                    readAt: new Date(),
                },
            }
        );

        res.status(200).json({
            success: true,
            message: "All notifications marked as read!",
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Failed to update notifications!",
            error: error.message,
        });
    }
};


// ========================================
// DELETE MY NOTIFICATION
// ========================================

export const deleteNotification = async (req, res) => {
    try {
        const userId = req.user?._id || req.user?.id;

        const notification = await Notification.findOneAndDelete({
            _id: req.params.id,
            recipient: userId,
        });

        if (!notification) {
            return res.status(404).json({
                success: false,
                message: "Notification not found!",
            });
        }

        res.status(200).json({
            success: true,
            message: "Notification deleted successfully!",
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Failed to delete notification!",
            error: error.message,
        });
    }
};