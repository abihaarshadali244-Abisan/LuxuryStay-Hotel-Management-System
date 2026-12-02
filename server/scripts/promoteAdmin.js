import dotenv from "dotenv";
import connectDB from "../config/db.js";
import User from "../models/User.js";

dotenv.config();

const promoteAdmin = async () => {
    try {
        await connectDB();

        const user = await User.findOneAndUpdate(
            { email: "admin2@gmail.com" },
            { role: "admin" },
            { returnDocument: "after" }
        );

        if (!user) {
            console.log("User not found!");
        } else {
            console.log("--------------------------------");
            console.log("ADMIN ROLE UPDATED SUCCESSFULLY!");
            console.log("Email:", user.email);
            console.log("Role:", user.role);
            console.log("--------------------------------");
        }

        process.exit(0);

    } catch (error) {
        console.error("Error:", error.message);
        process.exit(1);
    }
};

promoteAdmin();