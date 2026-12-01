
import Booking from "../models/Booking.js";
import Room from "../models/Room.js";

// Demand Forecast Report
export const getDemandForecast = async (req, res) => {
    try {
        const monthsToAnalyze = 6;
        const now = new Date();

        // Last 6 months ki booking history
        const startDate = new Date(
            now.getFullYear(),
            now.getMonth() - (monthsToAnalyze - 1),
            1
        );

        const monthlyDemand = await Booking.aggregate([
            {
                $match: {
                    createdAt: { $gte: startDate },
                    bookingStatus: { $ne: "Cancelled" },
                },
            },
            {
                $group: {
                    _id: {
                        year: { $year: "$createdAt" },
                        month: { $month: "$createdAt" },
                    },
                    totalBookings: { $sum: 1 },
                    expectedRevenue: { $sum: "$totalPrice" },
                },
            },
            {
                $sort: {
                    "_id.year": 1,
                    "_id.month": 1,
                },
            },
        ]);

        // Missing months ko zero ke saath include karo
        const history = [];

        for (let i = 0; i < monthsToAnalyze; i++) {
            const date = new Date(
                now.getFullYear(),
                now.getMonth() - (monthsToAnalyze - 1) + i,
                1
            );

            const year = date.getFullYear();
            const month = date.getMonth() + 1;

            const found = monthlyDemand.find(
                (item) =>
                    item._id.year === year &&
                    item._id.month === month
            );

            history.push({
                year,
                month,
                totalBookings: found ? found.totalBookings : 0,
                expectedRevenue: found ? found.expectedRevenue : 0,
            });
        }

        // Next month forecast: last 6 months ka average
        const totalBookings = history.reduce(
            (sum, item) => sum + item.totalBookings,
            0
        );

        const totalRevenue = history.reduce(
            (sum, item) => sum + item.expectedRevenue,
            0
        );

        const predictedBookings = Math.round(
            totalBookings / monthsToAnalyze
        );

        const predictedRevenue = Math.round(
            totalRevenue / monthsToAnalyze
        );

        const totalRooms = await Room.countDocuments();

        // Expected room demand based on predicted bookings
        const predictedRoomDemand = Math.min(
            predictedBookings,
            totalRooms
        );

        res.status(200).json({
            success: true,
            message: "Demand forecast generated successfully!",
            forecast: {
                analysisPeriodMonths: monthsToAnalyze,
                monthlyHistory: history,
                nextMonthPrediction: {
                    predictedBookings,
                    predictedRevenue,
                    predictedRoomDemand,
                    totalAvailableRooms: totalRooms,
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
