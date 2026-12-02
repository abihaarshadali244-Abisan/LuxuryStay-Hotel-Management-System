import dotenv from "dotenv";
dotenv.config();

import app from "./app.js";
import connectDB from "./config/db.js";

const PORT = process.env.PORT || 5000;

const startServer = async () => {
    try {
        await connectDB();

        app.listen(PORT, () => {
            console.log("---------------------------------------");
            console.log("LuxuryStay Backend Server Started");
            console.log(`Server running on http://localhost:${PORT}`);
            console.log(`API Health: http://localhost:${PORT}/api/health`);
            console.log("---------------------------------------");
        });
    } catch (error) {
        console.error("Server startup failed:", error.message);
        process.exit(1);
    }
};

startServer();
