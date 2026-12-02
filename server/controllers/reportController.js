import Booking from "../models/Booking.js";
import Payment from "../models/Payment.js";
import Room from "../models/Room.js";
import User from "../models/User.js";
import Review from "../models/Review.js";
import Service from "../models/Service.js";
import ServiceRequest from "../models/ServiceRequest.js";
import Housekeeping from "../models/Housekeeping.js";
import Maintenance from "../models/Maintenance.js";

// ========================================
// LUXURYSTAY - DETAILED CUSTOMIZABLE REPORTS
// ========================================

/**
 * Helper to build an optional MongoDB date-range filter from query params.
 */
const buildDateRangeFilter = (query, field = "createdAt") => {
    const { startDate, endDate } = query || {};
    if (!startDate && !endDate) return {};

    const range = {};
    if (startDate) {
        const start = new Date(startDate);
        if (!isNaN(start.getTime())) range.$gte = start;
    }
    if (endDate) {
        const end = new Date(endDate);
        if (!isNaN(end.getTime())) {
            end.setHours(23, 59, 59, 999);
            range.$lte = end;
        }
    }

    return Object.keys(range).length > 0 ? { [field]: range } : {};
};

// 1. BOOKING REPORT
export const getBookingReport = async (req, res) => {
    try {
        const dateFilter = buildDateRangeFilter(req.query, "createdAt");
        const totalBookings = await Booking.countDocuments(dateFilter);

        const statusReport = await Booking.aggregate([
            ...(Object.keys(dateFilter).length ? [{ $match: dateFilter }] : []),
            {
                $group: {
                    _id: "$bookingStatus",
                    total: { $sum: 1 },
                },
            },
        ]);

        const monthlyBookings = await Booking.aggregate([
            ...(Object.keys(dateFilter).length ? [{ $match: dateFilter }] : []),
            {
                $group: {
                    _id: {
                        year: { $year: "$createdAt" },
                        month: { $month: "$createdAt" },
                    },
                    totalBookings: { $sum: 1 },
                },
            },
            { $sort: { "_id.year": 1, "_id.month": 1 } },
        ]);

        res.status(200).json({
            success: true,
            message: "Booking report generated successfully!",
            report: { totalBookings, statusReport, monthlyBookings },
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// 2. REVENUE REPORT
export const getRevenueReport = async (req, res) => {
    try {
        const dateFilter = buildDateRangeFilter(req.query, "paymentDate");
        const matchStage = { paymentStatus: "Completed", ...dateFilter };

        const revenue = await Payment.aggregate([
            { $match: matchStage },
            {
                $group: {
                    _id: null,
                    totalRevenue: { $sum: "$amount" },
                    totalTransactions: { $sum: 1 },
                    averagePayment: { $avg: "$amount" },
                },
            },
        ]);

        const monthlyRevenue = await Payment.aggregate([
            { $match: matchStage },
            {
                $group: {
                    _id: {
                        year: { $year: "$paymentDate" },
                        month: { $month: "$paymentDate" },
                    },
                    revenue: { $sum: "$amount" },
                    transactions: { $sum: 1 },
                },
            },
            { $sort: { "_id.year": 1, "_id.month": 1 } },
        ]);

        const paymentMethods = await Payment.aggregate([
            { $match: matchStage },
            {
                $group: {
                    _id: "$paymentMethod",
                    totalAmount: { $sum: "$amount" },
                    transactions: { $sum: 1 },
                },
            },
        ]);

        res.status(200).json({
            success: true,
            message: "Revenue report generated successfully!",
            report: {
                summary: revenue[0] || {
                    totalRevenue: 0,
                    totalTransactions: 0,
                    averagePayment: 0,
                },
                monthlyRevenue,
                paymentMethods,
            },
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// 3. ROOM OCCUPANCY REPORT
export const getOccupancyReport = async (req, res) => {
    try {
        const totalRooms = await Room.countDocuments();

        const roomStatusReport = await Room.aggregate([
            {
                $group: {
                    _id: "$status",
                    total: { $sum: 1 },
                },
            },
        ]);

        const occupiedRooms = await Room.countDocuments({
            status: "Occupied",
        });

        const occupancyRate =
            totalRooms > 0
                ? Number(((occupiedRooms / totalRooms) * 100).toFixed(2))
                : 0;

        const roomTypeReport = await Room.aggregate([
            {
                $group: {
                    _id: "$roomType",
                    totalRooms: { $sum: 1 },
                    averagePrice: { $avg: "$pricePerNight" },
                },
            },
        ]);

        res.status(200).json({
            success: true,
            message: "Occupancy report generated successfully!",
            report: {
                totalRooms,
                occupiedRooms,
                occupancyRate,
                roomStatusReport,
                roomTypeReport,
            },
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// 4. GUEST REPORT
export const getGuestReport = async (req, res) => {
    try {
        const dateFilter = buildDateRangeFilter(req.query, "createdAt");
        const guestMatch = { role: "guest", ...dateFilter };

        const totalGuests = await User.countDocuments(guestMatch);

        const guestStatusReport = await User.aggregate([
            { $match: guestMatch },
            {
                $group: {
                    _id: "$status",
                    total: { $sum: 1 },
                },
            },
        ]);

        const monthlyRegistrations = await User.aggregate([
            { $match: guestMatch },
            {
                $group: {
                    _id: {
                        year: { $year: "$createdAt" },
                        month: { $month: "$createdAt" },
                    },
                    totalGuests: { $sum: 1 },
                },
            },
            { $sort: { "_id.year": 1, "_id.month": 1 } },
        ]);

        res.status(200).json({
            success: true,
            message: "Guest report generated successfully!",
            report: { totalGuests, guestStatusReport, monthlyRegistrations },
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// 5. REVIEW AND FEEDBACK REPORT
export const getReviewReport = async (req, res) => {
    try {
        const dateFilter = buildDateRangeFilter(req.query, "createdAt");
        const matchStage = Object.keys(dateFilter).length ? [{ $match: dateFilter }] : [];

        const summary = await Review.aggregate([
            ...matchStage,
            {
                $group: {
                    _id: null,
                    totalReviews: { $sum: 1 },
                    averageRating: { $avg: "$rating" },
                },
            },
        ]);

        const categoryReport = await Review.aggregate([
            ...matchStage,
            {
                $group: {
                    _id: "$category",
                    totalReviews: { $sum: 1 },
                    averageRating: { $avg: "$rating" },
                },
            },
        ]);

        const ratingDistribution = await Review.aggregate([
            ...matchStage,
            {
                $group: {
                    _id: "$rating",
                    total: { $sum: 1 },
                },
            },
            { $sort: { _id: 1 } },
        ]);

        const recentReviews = await Review.find(dateFilter)
            .populate("user", "fullName")
            .populate("room", "roomNumber roomType")
            .sort({ createdAt: -1 })
            .limit(10);

        res.status(200).json({
            success: true,
            message: "Review report generated successfully!",
            report: {
                summary: summary[0] || {
                    totalReviews: 0,
                    averageRating: 0,
                },
                categoryReport,
                ratingDistribution,
                recentReviews,
            },
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// 6. SERVICE REPORT
export const getServiceReport = async (req, res) => {
    try {
        const dateFilter = buildDateRangeFilter(req.query, "createdAt");
        const matchStage = Object.keys(dateFilter).length ? [{ $match: dateFilter }] : [];

        const totalServices = await Service.countDocuments();
        const totalRequests = await ServiceRequest.countDocuments(dateFilter);

        const requestStatusReport = await ServiceRequest.aggregate([
            ...matchStage,
            {
                $group: {
                    _id: "$status",
                    total: { $sum: 1 },
                },
            },
        ]);

        const servicePerformance = await ServiceRequest.aggregate([
            ...matchStage,
            {
                $group: {
                    _id: "$service",
                    totalRequests: { $sum: 1 },
                    totalCharges: { $sum: "$totalPrice" },
                },
            },
            {
                $lookup: {
                    from: "services",
                    localField: "_id",
                    foreignField: "_id",
                    as: "serviceDetails",
                },
            },
            {
                $unwind: {
                    path: "$serviceDetails",
                    preserveNullAndEmptyArrays: true,
                },
            },
            {
                $project: {
                    serviceName: "$serviceDetails.serviceName",
                    totalRequests: 1,
                    totalCharges: 1,
                },
            },
        ]);

        const completedRequests = await ServiceRequest.countDocuments({
            status: "Completed",
            ...dateFilter,
        });

        res.status(200).json({
            success: true,
            message: "Service report generated successfully!",
            report: {
                totalServices,
                totalRequests,
                completedRequests,
                requestStatusReport,
                servicePerformance,
            },
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// 7. HOUSEKEEPING REPORT
export const getHousekeepingReport = async (req, res) => {
    try {
        const dateFilter = buildDateRangeFilter(req.query, "createdAt");
        const matchStage = Object.keys(dateFilter).length ? [{ $match: dateFilter }] : [];

        const totalTasks = await Housekeeping.countDocuments(dateFilter);

        const statusReport = await Housekeeping.aggregate([
            ...matchStage,
            {
                $group: {
                    _id: "$status",
                    total: { $sum: 1 },
                },
            },
        ]);

        const taskTypeReport = await Housekeeping.aggregate([
            ...matchStage,
            {
                $group: {
                    _id: "$taskType",
                    total: { $sum: 1 },
                },
            },
        ]);

        const priorityReport = await Housekeeping.aggregate([
            ...matchStage,
            {
                $group: {
                    _id: "$priority",
                    total: { $sum: 1 },
                },
            },
        ]);

        res.status(200).json({
            success: true,
            message: "Housekeeping report generated successfully!",
            report: { totalTasks, statusReport, taskTypeReport, priorityReport },
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// 8. MAINTENANCE REPORT
export const getMaintenanceReport = async (req, res) => {
    try {
        const dateFilter = buildDateRangeFilter(req.query, "createdAt");
        const matchStage = Object.keys(dateFilter).length ? [{ $match: dateFilter }] : [];

        const totalRequests = await Maintenance.countDocuments(dateFilter);

        const statusReport = await Maintenance.aggregate([
            ...matchStage,
            {
                $group: {
                    _id: "$status",
                    total: { $sum: 1 },
                },
            },
        ]);

        const priorityReport = await Maintenance.aggregate([
            ...matchStage,
            {
                $group: {
                    _id: "$priority",
                    total: { $sum: 1 },
                },
            },
        ]);

        const categoryReport = await Maintenance.aggregate([
            ...matchStage,
            {
                $group: {
                    _id: "$category",
                    total: { $sum: 1 },
                },
            },
        ]);

        res.status(200).json({
            success: true,
            message: "Maintenance report generated successfully!",
            report: { totalRequests, statusReport, priorityReport, categoryReport },
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};
