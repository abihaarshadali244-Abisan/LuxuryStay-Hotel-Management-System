import express from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import rateLimit from "express-rate-limit";
import morgan from "morgan";
import mongoose from "mongoose";

import authRoutes from "./routes/authRoutes.js";
import userRoutes from "./routes/userRoutes.js";
import roomRoutes from "./routes/roomRoutes.js";
import bookingRoutes from "./routes/bookingRoutes.js";
import paymentRoutes from "./routes/paymentRoutes.js";
import staffRoutes from "./routes/staffRoutes.js";
import serviceRoutes from "./routes/serviceRoutes.js";
import housekeepingRoutes from "./routes/housekeepingRoutes.js";
import reviewRoutes from "./routes/reviewRoutes.js";
import dashboardRoutes from "./routes/dashboardRoutes.js";
import maintenanceRoutes from "./routes/maintenanceRoutes.js";
import invoiceRoutes from "./routes/invoiceRoutes.js";
import serviceRequestRoutes from "./routes/serviceRequestRoutes.js";
import settingRoutes from "./routes/settingRoutes.js";
import notificationRoutes from "./routes/notificationRoutes.js";
import reportRoutes from "./routes/reportRoutes.js";
import demandForecastRoutes from "./routes/demandForecastRoutes.js";
import pricingAnalyticsRoutes from "./routes/pricingAnalyticsRoutes.js";
import preferenceRoutes from "./routes/preferenceRoutes.js";
import roomKeyRoutes from "./routes/roomKeyRoutes.js";
import contactRoutes from "./routes/contactRoutes.js";

const app = express();

// SECURITY & LOGGING MIDDLEWARE
app.use(helmet());
app.use(
    cors({
        origin: process.env.CLIENT_URL || "http://localhost:5173",
        credentials: true,
    })
);

if (process.env.NODE_ENV !== "test") {
    app.use(morgan("dev"));
}

app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// GLOBAL API RATE LIMITER
const limiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    // The dashboard loads a dozen reports per view and polls on refresh, so the
    // general API budget is generous; sign-in/registration keep their own
    // stricter limiter in routes/authRoutes.js.
    limit: 2000,
    standardHeaders: true,
    legacyHeaders: false,
    // Reads are not throttled: the dashboard fires many GETs at once, while
    // write endpoints stay protected.
    skip: (req) => req.method === "GET",
    message: {
        success: false,
        message: "Too many requests. Please try again later.",
    },
});

app.use("/api", limiter);

// API ROUTES
app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/rooms", roomRoutes);
app.use("/api/bookings", bookingRoutes);
app.use("/api/payments", paymentRoutes);
app.use("/api/staff", staffRoutes);
app.use("/api/services", serviceRoutes);
app.use("/api/housekeeping", housekeepingRoutes);
app.use("/api/reviews", reviewRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/maintenance", maintenanceRoutes);
app.use("/api/invoices", invoiceRoutes);
app.use("/api/service-requests", serviceRequestRoutes);
app.use("/api/settings", settingRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/reports", reportRoutes);
app.use("/api/demand-forecast", demandForecastRoutes);
app.use("/api/pricing-analytics", pricingAnalyticsRoutes);
app.use("/api/preferences", preferenceRoutes);
app.use("/api/room-keys", roomKeyRoutes);
app.use("/api/contacts", contactRoutes);

// HOME ROUTE
app.get("/", (req, res) => {
    res.status(200).json({
        success: true,
        message: "Welcome to LuxuryStay Hotel Management System API",
    });
});

// HEALTH CHECK (includes DB status & uptime for monitoring)
app.get("/api/health", (req, res) => {
    const dbStates = {
        0: "Disconnected",
        1: "Connected",
        2: "Connecting",
        3: "Disconnecting",
    };

    const dbReadyState = mongoose.connection.readyState;
    const mem = process.memoryUsage();

    res.status(200).json({
        success: true,
        message: "LuxuryStay Backend is running successfully!",
        status: "Online",
        environment: process.env.NODE_ENV || "development",
        database: dbStates[dbReadyState] || "Unknown",
        uptimeSeconds: Math.round(process.uptime()),
        memoryUsageMB: Math.round(mem.rss / (1024 * 1024)),
        timestamp: new Date(),
    });
});

// 404 ROUTE HANDLER
app.use((req, res) => {
    res.status(404).json({
        success: false,
        message: `Route not found: ${req.method} ${req.originalUrl}`,
    });
});

// GLOBAL ERROR LOGGING MIDDLEWARE
app.use((err, req, res, next) => {
    console.error("Server Error:", err.message);

    res.status(err.status || 500).json({
        success: false,
        message: err.message || "Internal Server Error",
    });
});

export default app;
