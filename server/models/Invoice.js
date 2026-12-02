
import mongoose from "mongoose";

const invoiceSchema = new mongoose.Schema(
    {
        invoiceNumber: {
            type: String,
            required: true,
            unique: true,
            trim: true,
        },

        booking: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Booking",
            required: true,
        },

        guest: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },

        room: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Room",
            required: true,
        },

        roomCharges: {
            type: Number,
            required: true,
            min: 0,
        },

        serviceCharges: {
            type: Number,
            default: 0,
            min: 0,
        },

        serviceItems: [
            {
                serviceName: { type: String, trim: true },
                quantity: { type: Number, min: 1, default: 1 },
                unitPrice: { type: Number, min: 0, default: 0 },
                totalPrice: { type: Number, min: 0, default: 0 },
            },
        ],

        additionalCharges: {
            type: Number,
            default: 0,
            min: 0,
        },

        subtotal: {
            type: Number,
            required: true,
            min: 0,
        },

        taxRate: {
            type: Number,
            default: 0,
            min: 0,
        },

        taxAmount: {
            type: Number,
            default: 0,
            min: 0,
        },

        totalAmount: {
            type: Number,
            required: true,
            min: 0,
        },

        amountPaid: {
            type: Number,
            default: 0,
            min: 0,
        },

        balanceDue: {
            type: Number,
            required: true,
            min: 0,
        },

        paymentStatus: {
            type: String,
            enum: ["Unpaid", "Partially Paid", "Paid"],
            default: "Unpaid",
        },

        status: {
            type: String,
            enum: ["Draft", "Issued", "Cancelled"],
            default: "Draft",
        },

        issueDate: {
            type: Date,
            default: Date.now,
        },

        dueDate: {
            type: Date,
            default: null,
        },

        notes: {
            type: String,
            trim: true,
            default: "",
        },
    },
    {
        timestamps: true,
    }
);

invoiceSchema.index({ booking: 1 });
invoiceSchema.index({ guest: 1, createdAt: -1 });
invoiceSchema.index({ paymentStatus: 1, status: 1 });

const Invoice = mongoose.model("Invoice", invoiceSchema);

export default Invoice;
