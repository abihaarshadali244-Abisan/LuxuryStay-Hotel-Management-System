import Payment from "../models/Payment.js";
import Booking from "../models/Booking.js";

// ==================================
// 1. CREATE PAYMENT
// Admin or Booking Owner
// ==================================
export const createPayment = async (req, res) => {
    try {
        const {
            booking,
            amount,
            paymentMethod,
            transactionId,
            notes,
        } = req.body;

        const selectedBooking = await Booking.findById(booking);

        if (!selectedBooking) {
            return res.status(404).json({
                success: false,
                message: "Booking not found!",
            });
        }

        // Check booking ownership
        const isAdmin = req.user.role === "admin";

        const isOwner =
            selectedBooking.guest.toString() === req.user.id;

        if (!isAdmin && !isOwner) {
            return res.status(403).json({
                success: false,
                message: "Access denied. You can only pay for your own bookings.",
            });
        }

        // Cancelled booking check
        if (selectedBooking.bookingStatus === "Cancelled") {
            return res.status(400).json({
                success: false,
                message: "Payment cannot be made for a cancelled booking!",
            });
        }

        // Amount validation
        if (amount !== selectedBooking.totalPrice) {
            return res.status(400).json({
                success: false,
                message: `Payment amount must be Rs. ${selectedBooking.totalPrice}`,
            });
        }

        // Prevent duplicate completed payments
        const existingPayment = await Payment.findOne({
            booking,
            paymentStatus: "Completed",
        });

        if (existingPayment) {
            return res.status(400).json({
                success: false,
                message: "Payment has already been completed for this booking!",
            });
        }

        const payment = await Payment.create({
            booking,
            guest: selectedBooking.guest,
            amount,
            paymentMethod,
            transactionId,
            paymentStatus: "Completed",
            notes,
        });

        selectedBooking.paymentStatus = "Paid";
        await selectedBooking.save();

        res.status(201).json({
            success: true,
            message: "Payment completed successfully!",
            payment,
        });

    } catch (error) {
        res.status(400).json({
            success: false,
            message: error.message,
        });
    }
};


// ==================================
// 2. GET ALL PAYMENTS
// Admin: All payments
// Guest: Own payments only
// ==================================
export const getAllPayments = async (req, res) => {
    try {
        let query = {};

        if (req.user.role !== "admin") {
            query = {
                guest: req.user.id,
            };
        }

        const payments = await Payment.find(query)
            .populate("guest", "fullName email")
            .populate("booking");

        res.status(200).json({
            success: true,
            totalPayments: payments.length,
            payments,
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};


// ==================================
// 3. GET SINGLE PAYMENT
// Admin or Payment Owner
// ==================================
export const getPaymentById = async (req, res) => {
    try {
        const payment = await Payment.findById(req.params.id)
            .populate("guest", "fullName email")
            .populate("booking");

        if (!payment) {
            return res.status(404).json({
                success: false,
                message: "Payment not found!",
            });
        }

        const isAdmin = req.user.role === "admin";

        const isOwner =
            payment.guest._id.toString() === req.user.id;

        if (!isAdmin && !isOwner) {
            return res.status(403).json({
                success: false,
                message: "Access denied. You can only view your own payments.",
            });
        }

        res.status(200).json({
            success: true,
            payment,
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};