import Room from "../models/Room.js";
import Booking from "../models/Booking.js";
import Payment from "../models/Payment.js";

// Pricing Analytics & Optimization Report
export const getPricingAnalytics = async (req, res) => {
    try {
        const pricingSummary = await Room.aggregate([
            {
                $group: {
                    _id: null,
                    totalRooms: { $sum: 1 },
                    averagePrice: { $avg: "$pricePerNight" },
                    minimumPrice: { $min: "$pricePerNight" },
                    maximumPrice: { $max: "$pricePerNight" },
                    totalRoomValue: { $sum: "$pricePerNight" },
                },
            },
        ]);

        const roomTypePricing = await Room.aggregate([
            {
                $group: {
                    _id: "$roomType",
                    totalRooms: { $sum: 1 },
                    occupiedRooms: {
                        $sum: { $cond: [{ $eq: ["$status", "Occupied"] }, 1, 0] },
                    },
                    averagePrice: { $avg: "$pricePerNight" },
                    minimumPrice: { $min: "$pricePerNight" },
                    maximumPrice: { $max: "$pricePerNight" },
                },
            },
            { $sort: { averagePrice: -1 } },
        ]);

        // Occupancy-based dynamic pricing recommendations per room type
        const pricingRecommendations = roomTypePricing.map((item) => {
            const occupancyRate =
                item.totalRooms > 0
                    ? Number(((item.occupiedRooms / item.totalRooms) * 100).toFixed(2))
                    : 0;

            let multiplier = 1.0;
            let strategy = "Maintain current rate (balanced demand)";

            if (occupancyRate >= 80) {
                multiplier = 1.15;
                strategy = "Increase rate by 15% (high demand)";
            } else if (occupancyRate <= 30 && item.totalRooms > 0) {
                multiplier = 0.9;
                strategy = "Apply 10% promotional discount (low occupancy)";
            }

            return {
                roomType: item._id,
                currentAveragePrice: Math.round(item.averagePrice),
                occupancyRate,
                suggestedRate: Math.round(item.averagePrice * multiplier),
                strategy,
            };
        });

        const roomPricing = await Room.find()
            .select("roomNumber roomType pricePerNight status")
            .sort({ pricePerNight: -1 });

        const bookingAnalytics = await Booking.aggregate([
            {
                $match: {
                    bookingStatus: { $ne: "Cancelled" },
                },
            },
            {
                $group: {
                    _id: null,
                    totalBookings: { $sum: 1 },
                    totalBookingValue: { $sum: "$totalPrice" },
                    averageBookingValue: { $avg: "$totalPrice" },
                },
            },
        ]);

        const paymentAnalytics = await Payment.aggregate([
            {
                $match: {
                    paymentStatus: "Completed",
                },
            },
            {
                $group: {
                    _id: null,
                    totalRevenue: { $sum: "$amount" },
                    totalTransactions: { $sum: 1 },
                },
            },
        ]);

        res.status(200).json({
            success: true,
            message: "Pricing analytics generated successfully!",
            analytics: {
                pricingSummary: pricingSummary[0] || {
                    totalRooms: 0,
                    averagePrice: 0,
                    minimumPrice: 0,
                    maximumPrice: 0,
                    totalRoomValue: 0,
                },
                roomTypePricing,
                pricingRecommendations,
                roomPricing,
                bookingAnalytics: bookingAnalytics[0] || {
                    totalBookings: 0,
                    totalBookingValue: 0,
                    averageBookingValue: 0,
                },
                paymentAnalytics: paymentAnalytics[0] || {
                    totalRevenue: 0,
                    totalTransactions: 0,
                },
            },
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};
