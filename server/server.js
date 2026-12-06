import dotenv from "dotenv";
dotenv.config({ override: true });

import app from "./app.js";
import connectDB from "./config/db.js";
import { startBackupScheduler } from "./scripts/backup.js";

const PORT = process.env.PORT || 5000;

const startServer = async () => {
    try {
        await connectDB();

        if (process.env.AUTO_BACKUP_ENABLED !== "false") {
            const intervalHours = Number(process.env.BACKUP_INTERVAL_HOURS) || 24;
            startBackupScheduler(intervalHours);
        }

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
