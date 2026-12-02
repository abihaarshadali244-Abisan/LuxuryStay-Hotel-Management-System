import mongoose from "mongoose";

const paymentSchema = new mongoose.Schema(
    {
        booking: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Booking",
            required: true,
        },

        invoice: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Invoice",
            default: null,
        },

        guest: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },

        amount: {
            type: Number,
            required: [true, "Payment amount is required"],
            min: 1,
        },

        paymentMethod: {
            type: String,
            enum: ["Cash", "Credit Card", "Debit Card", "Bank Transfer", "Online"],
            required: true,
        },

        transactionId: {
            type: String,
            default: "",
        },

        paymentStatus: {
            type: String,
            enum: ["Pending", "Completed", "Failed", "Refunded"],
            default: "Pending",
        },

        paymentDate: {
            type: Date,
            default: Date.now,
        },

        notes: {
            type: String,
            default: "",
        },
    },
    {
        timestamps: true,
    }
);

paymentSchema.index({ booking: 1, paymentStatus: 1 });
paymentSchema.index({ guest: 1, paymentDate: -1 });

const Payment = mongoose.model("Payment", paymentSchema);

export default Payment;