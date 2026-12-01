
import Room from "../models/Room.js";
import Booking from "../models/Booking.js";
import Payment from "../models/Payment.js";

// Pricing Analytics Report
export const getPricingAnalytics = async (req, res) => {
    try {
        // Overall room pricing statistics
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

        // Room type wise pricing
        const roomTypePricing = await Room.aggregate([
            {
                $group: {
                    _id: "$roomType",
                    totalRooms: { $sum: 1 },
                    averagePrice: { $avg: "$pricePerNight" },
                    minimumPrice: { $min: "$pricePerNight" },
                    maximumPrice: { $max: "$pricePerNight" },
                },
            },
            { $sort: { averagePrice: -1 } },
        ]);

        // Room wise pricing details
        const roomPricing = await Room.find()
            .select("roomNumber roomType pricePerNight status")
            .sort({ pricePerNight: -1 });

        // Booking revenue analysis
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

        // Actual completed payments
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
