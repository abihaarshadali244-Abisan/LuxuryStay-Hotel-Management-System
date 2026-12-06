// ========================================
// LUXURYSTAY - SETTINGS CONTROLLER
// ========================================

import Setting from "../models/setting.js";
import {
    createDatabaseBackup,
    listDatabaseBackups,
} from "../scripts/backup.js";

// ========================================
// GET HOTEL SETTINGS
// ========================================

export const getSettings = async (req, res) => {
    try {
        let settings = await Setting.findOne();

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

        updateData.updatedBy = req.user?._id || req.user?.id || null;

        let settings = await Setting.findOne();

        if (!settings) {
            settings = await Setting.create(updateData);
        } else {
            settings = await Setting.findByIdAndUpdate(
                settings._id,
                { $set: updateData },
                {
                    returnDocument: "after",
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

// ========================================
// TRIGGER DATABASE BACKUP (ADMIN)
// ========================================

export const createSettingBackup = async (req, res) => {
    try {
        const backup = await createDatabaseBackup();
        res.status(201).json({
            success: true,
            message: "Setting backup created successfully!",
            backup: {
                fileName: backup.fileName,
                collectionsCount: backup.collectionsCount,
                createdAt: backup.createdAt,
            },
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Failed to create setting backup!",
            error: error.message,
        });
    }
};

// ========================================
// TRIGGER DATABASE BACKUP (ADMIN)
// ========================================
export const triggerBackup = async (req, res) => {
    try {
        const backup = await createDatabaseBackup();
        res.status(201).json({
            success: true,
            message: "Database backup completed successfully!",
            backup: {
                fileName: backup.fileName,
                collectionsCount: backup.collectionsCount,
                createdAt: backup.createdAt,
            },
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Failed to create database backup!",
            error: error.message,
        });
    }
};

// ========================================
// LIST DATABASE BACKUPS (ADMIN)
// ========================================
export const listBackups = async (req, res) => {
    try {
        const backups = listDatabaseBackups();
        res.status(200).json({
            success: true,
            totalBackups: backups.length,
            backups,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Failed to list database backups!",
            error: error.message,
        });
    }
};

