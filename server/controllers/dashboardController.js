
import Room from "../models/Room.js";
import Booking from "../models/Booking.js";
import Payment from "../models/Payment.js";
import User from "../models/User.js";
import Staff from "../models/Staff.js";
import Service from "../models/Service.js";
import Review from "../models/Review.js";

// Dashboard Statistics
export const getDashboardStats = async (req, res) => {
  try {
    const totalRooms = await Room.countDocuments();
    const occupiedRooms = await Room.countDocuments({
      status: "Occupied",
    });

    const totalBookings = await Booking.countDocuments();
    const pendingBookings = await Booking.countDocuments({
      bookingStatus: "Pending",
    });

    const totalGuests = await User.countDocuments({
      role: "guest",
    });

    const totalStaff = await Staff.countDocuments();
    const totalServices = await Service.countDocuments();
    const totalReviews = await Review.countDocuments();

    const revenueResult = await Payment.aggregate([
      {
        $match: {
          paymentStatus: "Completed",
        },
      },
      {
        $group: {
          _id: null,
          totalRevenue: {
            $sum: "$amount",
          },
        },
      },
    ]);

    const totalRevenue =
      revenueResult.length > 0
        ? revenueResult[0].totalRevenue
        : 0;

    const occupancyRate =
      totalRooms > 0
        ? ((occupiedRooms / totalRooms) * 100).toFixed(2)
        : 0;

    res.status(200).json({
      success: true,
      message: "Dashboard statistics fetched successfully!",
      stats: {
        totalRooms,
        occupiedRooms,
        totalBookings,
        pendingBookings,
        totalGuests,
        totalStaff,
        totalServices,
        totalReviews,
        totalRevenue,
        occupancyRate: Number(occupancyRate),
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// Recent Bookings
export const getRecentBookings = async (req, res) => {
  try {
    const bookings = await Booking.find()
      .populate("guest", "fullName email")
      .populate("room", "roomNumber roomType")
      .sort({ createdAt: -1 })
      .limit(5);

    res.status(200).json({
      success: true,
      totalBookings: bookings.length,
      bookings,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};
