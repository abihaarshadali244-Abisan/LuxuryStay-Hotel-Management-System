import crypto from "node:crypto";
import Invoice from "../models/Invoice.js";
import ServiceRequest from "../models/ServiceRequest.js";
import Setting from "../models/setting.js";
import Payment from "../models/Payment.js";
import { notifyUser } from "./notificationHelper.js";

/**
 * Generates an invoice for a booking, aggregating room charges, approved/completed
 * service requests, system tax rate, and any already completed payments.
 */
export async function generateInvoiceForBooking({
    booking,
    serviceCharges,
    additionalCharges = 0,
    taxRate,
    dueDate = null,
    notes = "",
    createdBy = null,
}) {
    const existingInvoice = await Invoice.findOne({
        booking: booking._id,
        status: { $ne: "Cancelled" },
    });

    if (existingInvoice) {
        return { invoice: existingInvoice, created: false };
    }

    const serviceRequests = await ServiceRequest.find({
        booking: booking._id,
        status: { $in: ["Approved", "In Progress", "Completed"] },
    }).populate("service", "serviceName price");

    const serviceItems = serviceRequests.map((item) => ({
        serviceName: item.service?.serviceName || "Hotel Service",
        quantity: item.quantity || 1,
        unitPrice: item.service?.price || item.totalPrice,
        totalPrice: item.totalPrice,
    }));

    const resolvedServiceCharges =
        serviceCharges !== undefined
            ? Number(serviceCharges)
            : serviceItems.reduce((sum, item) => sum + item.totalPrice, 0);

    let resolvedTaxRate = 0;
    if (taxRate !== undefined) {
        resolvedTaxRate = Number(taxRate);
    } else {
        const settings = await Setting.findOne().lean();
        resolvedTaxRate = settings?.taxRate ?? 0;
    }

    const roomCharges = Number(booking.totalPrice);
    const additional = Number(additionalCharges);

    const subtotal = Number(
        (roomCharges + resolvedServiceCharges + additional).toFixed(2)
    );
    const taxAmount = Number(((subtotal * resolvedTaxRate) / 100).toFixed(2));
    const totalAmount = Number((subtotal + taxAmount).toFixed(2));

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

    // A booking marked Paid counts as settled even before a Payment record exists.
    const markedPaid = booking.paymentStatus === "Paid" ? totalAmount : 0;
    const alreadyPaid = Math.max(completedPayments[0]?.totalPaid || 0, markedPaid);
    const amountPaid = Number(Math.min(alreadyPaid, totalAmount).toFixed(2));
    const balanceDue = Number(Math.max(0, totalAmount - amountPaid).toFixed(2));
    const paymentStatus =
        balanceDue === 0 ? "Paid" : amountPaid > 0 ? "Partially Paid" : "Unpaid";

    const invoiceNumber = `INV-${Date.now()}-${crypto
        .randomBytes(2)
        .toString("hex")
        .toUpperCase()}`;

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

    await notifyUser({
        recipient: booking.guest,
        title: "Invoice Issued",
        message: `Invoice ${invoiceNumber} for Rs. ${totalAmount} has been issued.`,
        type: "Payment",
        relatedModel: "Invoice",
        relatedId: invoice._id,
        createdBy,
    });

    return { invoice, created: true };
}
