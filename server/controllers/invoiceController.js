import Invoice from "../models/Invoice.js";
import Booking from "../models/Booking.js";
import Payment from "../models/Payment.js";
import { sendInvoiceEmail } from "../utils/emailService.js";
import { generateInvoiceForBooking } from "../utils/invoiceHelper.js";
import { renderInvoicePdf } from "../utils/invoicePdf.js";

const BILLING_STAFF_ROLES = ["admin", "manager", "receptionist"];

// ========================================
// CREATE INVOICE (auto-aggregates services & settings taxRate)
// ========================================
export const createInvoice = async (req, res) => {
    try {
        const {
            bookingId,
            serviceCharges,
            additionalCharges = 0,
            taxRate,
            dueDate,
            notes = "",
        } = req.body;

        if (!bookingId) {
            return res.status(400).json({
                success: false,
                message: "Booking ID is required.",
            });
        }

        if (
            !Number.isFinite(Number(additionalCharges)) ||
            Number(additionalCharges) < 0
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid additional charges.",
            });
        }

        const booking = await Booking.findById(bookingId);

        if (!booking) {
            return res.status(404).json({
                success: false,
                message: "Booking not found.",
            });
        }

        if (booking.bookingStatus === "Cancelled") {
            return res.status(400).json({
                success: false,
                message: "Cannot create invoice for a cancelled booking.",
            });
        }

        if (serviceCharges !== undefined) {
            if (!Number.isFinite(Number(serviceCharges)) || Number(serviceCharges) < 0) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid service charges.",
                });
            }
        }

        if (taxRate !== undefined) {
            if (
                !Number.isFinite(Number(taxRate)) ||
                Number(taxRate) < 0 ||
                Number(taxRate) > 100
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid tax rate.",
                });
            }
        }

        const { invoice, created } = await generateInvoiceForBooking({
            booking,
            serviceCharges,
            additionalCharges,
            taxRate,
            dueDate,
            notes,
            createdBy: req.user.id,
        });

        if (!created) {
            return res.status(409).json({
                success: false,
                message: "Invoice already exists for this booking.",
            });
        }

        const populatedInvoice = await Invoice.findById(invoice._id)
            .populate("guest", "fullName email")
            .populate("room", "roomNumber roomType")
            .populate("booking");

        return res.status(201).json({
            success: true,
            message: "Invoice created successfully!",
            invoice: populatedInvoice,
        });
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

// ========================================
// GET ALL INVOICES
// ========================================
export const getAllInvoices = async (req, res) => {
    try {
        const filter = {};

        if (!BILLING_STAFF_ROLES.includes(req.user.role)) {
            filter.guest = req.user.id;
        }
        if (req.query.paymentStatus) filter.paymentStatus = req.query.paymentStatus;
        if (req.query.status) filter.status = req.query.status;

        const invoices = await Invoice.find(filter)
            .populate("guest", "fullName email")
            .populate("room", "roomNumber roomType")
            .populate("booking")
            .sort({ createdAt: -1 });

        return res.status(200).json({
            success: true,
            totalInvoices: invoices.length,
            invoices,
        });
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

// ========================================
// GET INVOICES BY GUEST (for guest to view own invoices)
// ========================================
export const getInvoicesByGuest = async (req, res) => {
    try {
        const filter = { guest: req.user.id };
        if (req.query.paymentStatus) filter.paymentStatus = req.query.paymentStatus;
        if (req.query.status) filter.status = req.query.status;

        const invoices = await Invoice.find(filter)
            .populate("guest", "fullName email")
            .populate("room", "roomNumber roomType")
            .populate("booking")
            .sort({ createdAt: -1 });

        return res.status(200).json({
            success: true,
            totalInvoices: invoices.length,
            invoices,
        });
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

// ========================================
// GET SINGLE INVOICE
// ========================================
export const getInvoiceById = async (req, res) => {
    try {
        const invoice = await Invoice.findById(req.params.id)
            .populate("guest", "fullName email")
            .populate("room", "roomNumber roomType")
            .populate("booking");

        if (!invoice) {
            return res.status(404).json({
                success: false,
                message: "Invoice not found.",
            });
        }

        if (
            !BILLING_STAFF_ROLES.includes(req.user.role) &&
            invoice.guest?._id?.toString() !== req.user.id
        ) {
            return res.status(403).json({
                success: false,
                message: "Access denied. You can only view your own invoices.",
            });
        }

        return res.status(200).json({
            success: true,
            invoice,
        });
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

// ========================================
// UPDATE INVOICE PAYMENT
// ========================================
export const updateInvoicePayment = async (req, res) => {
    try {
        const { amount, paymentMethod = "Cash", transactionId = "", notes = "" } = req.body;

        if (!Number.isFinite(Number(amount)) || Number(amount) <= 0) {
            return res.status(400).json({
                success: false,
                message: "Enter a valid payment amount.",
            });
        }

        const invoice = await Invoice.findById(req.params.id);

        if (!invoice) {
            return res.status(404).json({
                success: false,
                message: "Invoice not found.",
            });
        }

        if (invoice.status === "Cancelled") {
            return res.status(400).json({
                success: false,
                message: "Cannot pay a cancelled invoice.",
            });
        }

        if (Number(amount) > invoice.balanceDue) {
            return res.status(400).json({
                success: false,
                message: "Payment cannot exceed the outstanding balance.",
            });
        }

        invoice.amountPaid = Number(
            (invoice.amountPaid + Number(amount)).toFixed(2)
        );

        invoice.balanceDue = Number(
            (invoice.totalAmount - invoice.amountPaid).toFixed(2)
        );

        invoice.paymentStatus =
            invoice.balanceDue === 0 ? "Paid" : "Partially Paid";

        await invoice.save();

        // Sync payment record & booking payment status
        await Payment.create({
            booking: invoice.booking,
            invoice: invoice._id,
            guest: invoice.guest,
            amount: Number(amount),
            paymentMethod,
            transactionId,
            paymentStatus: "Completed",
            notes: notes || `Payment for ${invoice.invoiceNumber}`,
        });

        if (invoice.balanceDue === 0) {
            await Booking.findByIdAndUpdate(invoice.booking, {
                paymentStatus: "Paid",
            });
        }

        return res.status(200).json({
            success: true,
            message: "Invoice payment updated successfully!",
            invoice,
        });
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

// ========================================
// CANCEL INVOICE
// ========================================
export const cancelInvoice = async (req, res) => {
    try {
        const invoice = await Invoice.findById(req.params.id);

        if (!invoice) {
            return res.status(404).json({
                success: false,
                message: "Invoice not found.",
            });
        }

        if (invoice.amountPaid > 0) {
            return res.status(400).json({
                success: false,
                message: "Cannot cancel an invoice with recorded payments.",
            });
        }

        if (invoice.status === "Cancelled") {
            return res.status(400).json({
                success: false,
                message: "Invoice is already cancelled.",
            });
        }

        invoice.status = "Cancelled";
        await invoice.save();

        return res.status(200).json({
            success: true,
            message: "Invoice cancelled successfully!",
            invoice,
        });
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

// ========================================
// SEND INVOICE EMAIL
// ========================================
export const emailInvoice = async (req, res) => {
    try {
        const invoice = await Invoice.findById(req.params.id)
            .populate("guest", "fullName email")
            .populate("room", "roomNumber roomType")
            .populate("booking");

        if (!invoice) {
            return res.status(404).json({
                success: false,
                message: "Invoice not found!",
            });
        }

        const result = await sendInvoiceEmail(invoice);

        res.status(200).json({
            success: true,
            message: "Invoice email sent successfully!",
            email: invoice.guest?.email,
            messageId: result.messageId,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Failed to send invoice email!",
            error: error.message,
        });
    }
};

// ========================================
// PRINT / DOWNLOAD INVOICE PDF
// ========================================
export const printInvoice = async (req, res) => {
    try {
        const invoice = await Invoice.findById(req.params.id)
            .populate("guest", "fullName email phone")
            .populate("room", "roomNumber roomType")
            .populate("booking");

        if (!invoice) {
            return res.status(404).json({
                success: false,
                message: "Invoice not found.",
            });
        }

        if (
            !BILLING_STAFF_ROLES.includes(req.user.role) &&
            invoice.guest?._id?.toString() !== req.user.id
        ) {
            return res.status(403).json({
                success: false,
                message: "Access denied. You can only print your own invoices.",
            });
        }

        // ?variant=booking → the receipt issued with the reservation (payment
        // pending), ?variant=paid → the receipt after payment. Billing shows both.
        const variant =
            req.query.variant === "booking"
                ? "booking"
                : req.query.variant === "paid"
                  ? "paid"
                  : "current";

        const pdf = await renderInvoicePdf(invoice, variant);

        const suffix = variant === "booking" ? "-booking" : variant === "paid" ? "-paid" : "";

        res.setHeader("Content-Type", "application/pdf");
        res.setHeader(
            "Content-Disposition",
            `attachment; filename="${invoice.invoiceNumber}${suffix}.pdf"`
        );

        return res.send(pdf);
    } catch (error) {
        if (!res.headersSent) {
            return res.status(500).json({
                success: false,
                message: "Failed to generate invoice PDF.",
                error: error.message,
            });
        }
    }
};
