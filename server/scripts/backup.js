import dotenv from "dotenv";
import mongoose from "mongoose";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const BACKUP_DIR = path.join(__dirname, "..", "backups");

/**
 * Exports all MongoDB collections into a timestamped JSON backup file.
 */
export async function createDatabaseBackup() {
    const database = mongoose.connection.db;
    if (!database) {
        throw new Error("Database connection is not active.");
    }

    const collections = await database.listCollections().toArray();
    fs.mkdirSync(BACKUP_DIR, { recursive: true });

    const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
    const fileName = `backup-${timestamp}.json`;
    const backupPath = path.join(BACKUP_DIR, fileName);

    const backupData = {};
    for (const collectionInfo of collections) {
        const collectionName = collectionInfo.name;
        backupData[collectionName] = await database
            .collection(collectionName)
            .find({})
            .toArray();
    }

    fs.writeFileSync(backupPath, JSON.stringify(backupData, null, 2));

    return {
        fileName,
        backupPath,
        collectionsCount: collections.length,
        createdAt: new Date(),
    };
}

/**
 * Lists available JSON backup files on disk.
 */
export function listDatabaseBackups() {
    if (!fs.existsSync(BACKUP_DIR)) {
        return [];
    }

    return fs
        .readdirSync(BACKUP_DIR)
        .filter((name) => name.endsWith(".json"))
        .map((name) => {
            const fullPath = path.join(BACKUP_DIR, name);
            const stats = fs.statSync(fullPath);
            return {
                fileName: name,
                sizeBytes: stats.size,
                createdAt: stats.mtime,
            };
        })
        .sort((a, b) => b.createdAt - a.createdAt);
}

/**
 * Starts a periodic automated database backup job while the server runs.
 */
export function startBackupScheduler(intervalHours = 24) {
    const hours = Number(intervalHours);
    if (!Number.isFinite(hours) || hours <= 0) {
        return null;
    }

    const intervalMs = hours * 60 * 60 * 1000;
    const timer = setInterval(async () => {
        if (mongoose.connection.readyState !== 1) return;
        try {
            const result = await createDatabaseBackup();
            console.log(`Automated backup created: ${result.fileName}`);
        } catch (error) {
            console.error("Automated backup error:", error.message);
        }
    }, intervalMs);

    if (typeof timer.unref === "function") {
        timer.unref();
    }

    return timer;
}

// Run standalone when invoked directly from CLI (`node scripts/backup.js`)
const isMainModule =
    process.argv[1] && path.resolve(process.argv[1]) === __filename;

if (isMainModule) {
    (async () => {
        try {
            await mongoose.connect(process.env.MONGO_URI);
            const result = await createDatabaseBackup();
            console.log("Database backup completed!");
            console.log("Backup saved at:", result.backupPath);
        } catch (error) {
            console.error("Backup failed:", error.message);
            process.exitCode = 1;
        } finally {
            await mongoose.disconnect();
        }
    })();
}
