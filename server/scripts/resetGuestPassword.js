import dotenv from "dotenv";
dotenv.config();

import connectDB from "../config/db.js";
import User from "../models/User.js";

const resetGuestPassword = async () => {
    try {
        await connectDB();

        const email = "guest2@gmail.com";
        const newPassword = process.env.SECOND_GUEST_RESET_PASSWORD;

        if (!newPassword || newPassword.length < 8) {
            throw new Error("Password must be at least 8 characters.");
        }

        const user = await User.findOne({ email }).select("+password");

        if (!user) {
            throw new Error("Second Guest account not found.");
        }

        user.password = newPassword;
        await user.save();

        console.log("Second Guest password reset successfully!");
        console.log("Email:", email);

        process.exit(0);

    } catch (error) {
        console.error("Password reset failed:", error.message);
        process.exit(1);
    }
};

resetGuestPassword();