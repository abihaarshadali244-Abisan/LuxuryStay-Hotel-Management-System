import Invoice from "../models/Invoice.js";
import Booking from "../models/Booking.js";
import ServiceRequest from "../models/ServiceRequest.js";
import Setting from "../models/setting.js";
import Payment from "../models/Payment.js";
import { sendInvoiceEmail } from "../utils/emailService.js";
import { notifyUser } from "../utils/notificationHelper.js";
import PDFDocument from "pdfkit";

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

        const existingInvoice = await Invoice.findOne({
            booking: bookingId,
            status: { $ne: "Cancelled" },
        });

        if (existingInvoice) {
            return res.status(409).json({
                success: false,
                message: "Invoice already exists for this booking.",
            });
        }

        // Auto-aggregate service requests for this booking if serviceCharges not explicitly passed
        let resolvedServiceCharges = 0;
        let serviceItems = [];

        const serviceRequests = await ServiceRequest.find({
            booking: booking._id,
            status: { $in: ["Approved", "In Progress", "Completed"] },
        }).populate("service", "serviceName price");

        if (serviceRequests.length > 0) {
            serviceItems = serviceRequests.map((item) => ({
                serviceName: item.service?.serviceName || "Hotel Service",
                quantity: item.quantity || 1,
                unitPrice: item.service?.price || item.totalPrice,
                totalPrice: item.totalPrice,
            }));
        }

        if (serviceCharges !== undefined) {
            if (!Number.isFinite(Number(serviceCharges)) || Number(serviceCharges) < 0) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid service charges.",
                });
            }
            resolvedServiceCharges = Number(serviceCharges);
        } else {
            resolvedServiceCharges = serviceItems.reduce(
                (sum, item) => sum + item.totalPrice,
                0
            );
        }

        // Auto-resolve taxRate from Setting if omitted
        let resolvedTaxRate = 0;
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
            resolvedTaxRate = Number(taxRate);
        } else {
            const settings = await Setting.findOne().lean();
            resolvedTaxRate = settings?.taxRate ?? 0;
        }

        const roomCharges = Number(booking.totalPrice);
        const additional = Number(additionalCharges);

        const subtotal = Number((roomCharges + resolvedServiceCharges + additional).toFixed(2));
        const taxAmount = Number(((subtotal * resolvedTaxRate) / 100).toFixed(2));
        const totalAmount = Number((subtotal + taxAmount).toFixed(2));

        // Account for any already completed payments on this booking
        const completedPayments = await Payment.aggregate([
            {
                $match: {
                    booking: booking._id,
                    paymentStatus: "Completed",
                },
            },
            {
                $group: {
                    _id: null,
                    totalPaid: { $sum: "$amount" },
                },
            },
        ]);

        const alreadyPaid = completedPayments[0]?.totalPaid || 0;
        const amountPaid = Number(Math.min(alreadyPaid, totalAmount).toFixed(2));
        const balanceDue = Number(Math.max(0, totalAmount - amountPaid).toFixed(2));
        const paymentStatus =
            balanceDue === 0 ? "Paid" : amountPaid > 0 ? "Partially Paid" : "Unpaid";

        const invoiceNumber = `INV-${Date.now()}`;

        const invoice = await Invoice.create({
            invoiceNumber,
            booking: booking._id,
            guest: booking.guest,
            room: booking.room,
            roomCharges,
            serviceCharges: resolvedServiceCharges,
            serviceItems,
            additionalCharges: additional,
            subtotal,
            taxRate: resolvedTaxRate,
            taxAmount,
            totalAmount,
            amountPaid,
            balanceDue,
            paymentStatus,
            status: "Issued",
            dueDate: dueDate || null,
            notes,
        });

        const populatedInvoice = await Invoice.findById(invoice._id)
            .populate("guest", "fullName email")
            .populate("room", "roomNumber roomType")
            .populate("booking");

        await notifyUser({
            recipient: booking.guest,
            title: "Invoice Issued",
            message: `Invoice ${invoiceNumber} for Rs. ${totalAmount} has been issued.`,
            type: "Payment",
            relatedModel: "Invoice",
            relatedId: invoice._id,
            createdBy: req.user.id,
        });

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

        const doc = new PDFDocument({ margin: 50 });

        res.setHeader("Content-Type", "application/pdf");
        res.setHeader(
            "Content-Disposition",
            `attachment; filename="${invoice.invoiceNumber}.pdf"`
        );

        doc.pipe(res);

        // Hotel Header
        doc.fontSize(25)
            .fillColor("#B08D57")
            .text("LuxuryStay Hotel", { align: "center" });

        doc.moveDown();

        doc.fontSize(18)
            .fillColor("#333333")
            .text("INVOICE", { align: "center" });

        doc.moveDown(2);

        // Invoice Information
        doc.fontSize(11).fillColor("black");
        doc.text(`Invoice Number: ${invoice.invoiceNumber}`);
        doc.text(`Invoice ID: ${invoice._id}`);
        doc.text(`Invoice Date: ${new Date(invoice.createdAt).toLocaleDateString()}`);

        doc.moveDown();

        // Guest Information
        doc.fontSize(14).text("Guest Information");
        doc.fontSize(11);
        doc.text(`Guest Name: ${invoice.guest?.fullName || "Guest"}`);
        doc.text(`Email: ${invoice.guest?.email || "N/A"}`);
        doc.text(`Room Number: ${invoice.room?.roomNumber || "N/A"}`);
        doc.text(`Room Type: ${invoice.room?.roomType || "N/A"}`);

        doc.moveDown(2);

        // Charges
        doc.fontSize(14).text("Charges Breakdown");
        doc.moveDown();
        doc.fontSize(11);

        doc.text(`Room Charges: Rs. ${invoice.roomCharges}`);
        doc.text(`Service Charges: Rs. ${invoice.serviceCharges}`);

        if (Array.isArray(invoice.serviceItems) && invoice.serviceItems.length > 0) {
            invoice.serviceItems.forEach((item) => {
                doc.fontSize(10).text(
                    `   - ${item.serviceName} (x${item.quantity}): Rs. ${item.totalPrice}`
                );
            });
            doc.fontSize(11);
        }

        doc.text(`Additional Charges: Rs. ${invoice.additionalCharges}`);
        doc.moveDown();

        doc.text(`Subtotal: Rs. ${invoice.subtotal}`);
        doc.text(`Tax Rate: ${invoice.taxRate}%`);
        doc.text(`Tax Amount: Rs. ${invoice.taxAmount}`);
        doc.moveDown();

        doc.fontSize(14)
            .fillColor("#B08D57")
            .text(`Total Amount: Rs. ${invoice.totalAmount}`);
        doc.moveDown();

        doc.fontSize(11).fillColor("black");
        doc.text(`Amount Paid: Rs. ${invoice.amountPaid}`);
        doc.text(`Balance Due: Rs. ${invoice.balanceDue}`);
        doc.text(`Payment Status: ${invoice.paymentStatus}`);
        doc.text(`Invoice Status: ${invoice.status}`);

        if (invoice.notes) {
            doc.moveDown();
            doc.text(`Notes: ${invoice.notes}`);
        }

        doc.moveDown(3);

        doc.fontSize(12)
            .fillColor("#B08D57")
            .text("Thank you for choosing LuxuryStay!", { align: "center" });

        doc.end();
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
