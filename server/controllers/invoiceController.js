
import Invoice from "../models/Invoice.js";
import Booking from "../models/Booking.js";

// ========================================
// CREATE INVOICE
// ========================================
export const createInvoice = async (req, res) => {
    try {
        const { bookingId, serviceCharges = 0, additionalCharges = 0, taxRate = 0, dueDate, notes = "" } = req.body;

        if (!bookingId) {
            return res.status(400).json({
                success: false,
                message: "Booking ID is required.",
            });
        }

        if (
            !Number.isFinite(Number(serviceCharges)) ||
            !Number.isFinite(Number(additionalCharges)) ||
            !Number.isFinite(Number(taxRate)) ||
            Number(serviceCharges) < 0 ||
            Number(additionalCharges) < 0 ||
            Number(taxRate) < 0 ||
            Number(taxRate) > 100
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid charges or tax rate.",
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

        const existingInvoice = await Invoice.findOne({ booking: bookingId });

        if (existingInvoice) {
            return res.status(409).json({
                success: false,
                message: "Invoice already exists for this booking.",
            });
        }

        const roomCharges = Number(booking.totalPrice);
        const service = Number(serviceCharges);
        const additional = Number(additionalCharges);
        const rate = Number(taxRate);

        const subtotal = roomCharges + service + additional;
        const taxAmount = Number((subtotal * rate / 100).toFixed(2));
        const totalAmount = Number((subtotal + taxAmount).toFixed(2));

        const invoiceNumber = `INV-${Date.now()}`;

        const invoice = await Invoice.create({
            invoiceNumber,
            booking: booking._id,
            guest: booking.guest,
            room: booking.room,
            roomCharges,
            serviceCharges: service,
            additionalCharges: additional,
            subtotal,
            taxRate: rate,
            taxAmount,
            totalAmount,
            amountPaid: 0,
            balanceDue: totalAmount,
            paymentStatus: "Unpaid",
            status: "Issued",
            dueDate: dueDate || null,
            notes,
        });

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

        if (req.user.role !== "admin" && req.user.role !== "manager") {
            filter.guest = req.user.id;
        }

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
            !["admin", "manager"].includes(req.user.role) &&
            invoice.guest._id.toString() !== req.user.id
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
        const { amount } = req.body;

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
            invoice.balanceDue === 0
                ? "Paid"
                : "Partially Paid";

        await invoice.save();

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
