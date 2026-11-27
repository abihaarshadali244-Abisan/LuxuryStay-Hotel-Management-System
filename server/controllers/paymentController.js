import Payment from "../models/Payment.js";
import Booking from "../models/Booking.js";

// ==================================
// 1. CREATE PAYMENT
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

        if (selectedBooking.bookingStatus === "Cancelled") {
            return res.status(400).json({
                success: false,
                message: "Payment cannot be made for a cancelled booking!",
            });
        }

        if (amount !== selectedBooking.totalPrice) {
            return res.status(400).json({
                success: false,
                message: `Payment amount must be Rs. ${selectedBooking.totalPrice}`,
            });
        }

        const payment = await Payment.create({
            booking,
            guest: req.user.id,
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
// ==================================
export const getAllPayments = async (req, res) => {
    try {
        const payments = await Payment.find()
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