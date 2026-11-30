
import dotenv from "dotenv";
dotenv.config();

import connectDB from "../config/db.js";
import User from "../models/User.js";
import Staff from "../models/Staff.js";

const linkExistingStaff = async () => {
    try {
        await connectDB();

        const email = "ali@luxurystay.com";
        const password = process.env.STAFF_LOGIN_PASSWORD;

        const staff = await Staff.findOne({ email });

        if (!staff) {
            throw new Error("Ali Ahmed staff record not found.");
        }

        let user = await User.findOne({ email });

        if (user && user.role === "guest") {
            throw new Error(
                "This email already belongs to a guest account. Manual review required."
            );
        }

        if (!user) {
            if (!password || password.length < 8) {
                throw new Error(
                    "Add STAFF_LOGIN_PASSWORD (minimum 8 characters) to .env first."
                );
            }

            user = await User.create({
                fullName: staff.fullName,
                email: staff.email,
                password,
                phone: staff.phone,
                role:
                    staff.department === "Reception"
                        ? "receptionist"
                        : "staff",
                status: staff.status === "Active" ? "active" : "inactive",
            });
        }

        staff.user = user._id;
        await staff.save();

        console.log("Ali Ahmed linked successfully!");
        console.log("Staff ID:", staff._id.toString());
        console.log("User ID:", user._id.toString());
        console.log("Role:", user.role);

        process.exit(0);

    } catch (error) {
        console.error("Linking failed:", error.message);
        process.exit(1);
    }
};

linkExistingStaff();
