import Payment from "../models/Payment.js";
import Booking from "../models/Booking.js";
import Invoice from "../models/Invoice.js";
import { notifyUser } from "../utils/notificationHelper.js";

const STAFF_ROLES = ["admin", "manager", "receptionist"];

// ==================================
// 1. CREATE PAYMENT (Synced with Invoice & Booking)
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

        const isStaff = STAFF_ROLES.includes(req.user.role);
        const isOwner = selectedBooking.guest.toString() === req.user.id;

        if (!isStaff && !isOwner) {
            return res.status(403).json({
                success: false,
                message: "Access denied. You can only pay for your own bookings.",
            });
        }

        if (selectedBooking.bookingStatus === "Cancelled") {
            return res.status(400).json({
                success: false,
                message: "Payment cannot be made for a cancelled booking!",
            });
        }

        const numericAmount = Number(amount);
        if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
            return res.status(400).json({
                success: false,
                message: "Enter a valid payment amount.",
            });
        }

        // Check if an issued invoice exists for this booking
        const invoice = await Invoice.findOne({
            booking: selectedBooking._id,
            status: { $ne: "Cancelled" },
        });

        if (invoice) {
            if (invoice.balanceDue <= 0) {
                return res.status(400).json({
                    success: false,
                    message: "Invoice has already been fully paid!",
                });
            }

            if (numericAmount > invoice.balanceDue) {
                return res.status(400).json({
                    success: false,
                    message: `Payment cannot exceed outstanding invoice balance of Rs. ${invoice.balanceDue}.`,
                });
            }
        } else {
            if (numericAmount !== selectedBooking.totalPrice) {
                return res.status(400).json({
                    success: false,
                    message: `Payment amount must be Rs. ${selectedBooking.totalPrice}`,
                });
            }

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
        }

        const payment = await Payment.create({
            booking,
            invoice: invoice ? invoice._id : null,
            guest: selectedBooking.guest,
            amount: numericAmount,
            paymentMethod,
            transactionId,
            paymentStatus: "Completed",
            notes,
        });

        if (invoice) {
            invoice.amountPaid = Number((invoice.amountPaid + numericAmount).toFixed(2));
            invoice.balanceDue = Number(
                Math.max(0, invoice.totalAmount - invoice.amountPaid).toFixed(2)
            );
            invoice.paymentStatus =
                invoice.balanceDue === 0 ? "Paid" : "Partially Paid";
            await invoice.save();

            if (invoice.balanceDue === 0) {
                selectedBooking.paymentStatus = "Paid";
                await selectedBooking.save();
            }
        } else {
            selectedBooking.paymentStatus = "Paid";
            await selectedBooking.save();
        }

        await notifyUser({
            recipient: selectedBooking.guest,
            title: "Payment Received",
            message: `Payment of Rs. ${numericAmount} (${paymentMethod}) recorded successfully.`,
            type: "Payment",
            relatedModel: "Payment",
            relatedId: payment._id,
            createdBy: req.user.id,
        });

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
        const query = {};

        if (!STAFF_ROLES.includes(req.user.role)) {
            query.guest = req.user.id;
        }

        const payments = await Payment.find(query)
            .populate("guest", "fullName email")
            .populate("booking")
            .populate("invoice", "invoiceNumber totalAmount balanceDue paymentStatus")
            .sort({ createdAt: -1 });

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
            .populate("booking")
            .populate("invoice", "invoiceNumber totalAmount balanceDue paymentStatus");

        if (!payment) {
            return res.status(404).json({
                success: false,
                message: "Payment not found!",
            });
        }

        const isStaff = STAFF_ROLES.includes(req.user.role);
        const isOwner = payment.guest?._id?.toString() === req.user.id;

        if (!isStaff && !isOwner) {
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

// ==================================
// 4. REFUND PAYMENT (Admin / Manager)
// ==================================
export const refundPayment = async (req, res) => {
    try {
        const payment = await Payment.findById(req.params.id);

        if (!payment) {
            return res.status(404).json({
                success: false,
                message: "Payment not found!",
            });
        }

        if (payment.paymentStatus !== "Completed") {
            return res.status(400).json({
                success: false,
                message: "Only completed payments can be refunded.",
            });
        }

        payment.paymentStatus = "Refunded";
        if (req.body.notes) payment.notes = req.body.notes;
        await payment.save();

        await Booking.findByIdAndUpdate(payment.booking, {
            paymentStatus: "Refunded",
        });

        if (payment.invoice) {
            const invoice = await Invoice.findById(payment.invoice);
            if (invoice) {
                invoice.amountPaid = Math.max(0, Number((invoice.amountPaid - payment.amount).toFixed(2)));
                invoice.balanceDue = Number((invoice.totalAmount - invoice.amountPaid).toFixed(2));
                invoice.paymentStatus =
                    invoice.amountPaid === 0 ? "Unpaid" : "Partially Paid";
                await invoice.save();
            }
        }

        res.status(200).json({
            success: true,
            message: "Payment refunded successfully!",
            payment,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};
