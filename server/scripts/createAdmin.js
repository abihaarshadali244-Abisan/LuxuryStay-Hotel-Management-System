// ========================================
// LUXURYSTAY - CREATE ADMIN ACCOUNT
// ========================================

import dotenv from "dotenv";
import connectDB from "../config/db.js";
import User from "../models/User.js";

dotenv.config({ override: true });

const createAdmin = async () => {
    try {
        await connectDB();

        const { ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;

        if (!ADMIN_NAME || !ADMIN_EMAIL || !ADMIN_PASSWORD) {
            throw new Error("Please add admin credentials to your .env file.");
        }

        if (ADMIN_PASSWORD.length < 8) {
            throw new Error("Admin password must be at least 8 characters.");
        }

        const existingUser = await User.findOne({
            email: ADMIN_EMAIL.toLowerCase(),
        });

        if (existingUser) {
            console.log("This email already exists. Admin was not created.");
            return;
        }

        const admin = await User.create({
            fullName: ADMIN_NAME,
            email: ADMIN_EMAIL,
            password: ADMIN_PASSWORD,
            role: "admin",
            status: "active",
        });

        console.log("Admin account created successfully!");
        console.log("Name:", admin.fullName);
        console.log("Email:", admin.email);
        console.log("Role:", admin.role);

    } catch (error) {
        console.log("Error:", error.message);
    } finally {
        process.exit();
    }
};

createAdmin();