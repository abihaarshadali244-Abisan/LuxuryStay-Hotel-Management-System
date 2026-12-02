// ========================================
// LUXURYSTAY - EMAIL SERVICE
// ========================================

import nodemailer from "nodemailer";

const createTransporter = () => {
    const { EMAIL_HOST, EMAIL_PORT, EMAIL_USER, EMAIL_PASS } = process.env;

    if (!EMAIL_HOST || !EMAIL_USER || !EMAIL_PASS) {
        throw new Error(
            "Email service is not configured. Set EMAIL_HOST, EMAIL_PORT, EMAIL_USER, and EMAIL_PASS in .env."
        );
    }

    return nodemailer.createTransport({
        host: EMAIL_HOST,
        port: Number(EMAIL_PORT) || 587,
        secure: Number(EMAIL_PORT) === 465,
        auth: {
            user: EMAIL_USER,
            pass: EMAIL_PASS,
        },
    });
};

// Send Invoice Email
export const sendInvoiceEmail = async (invoice) => {
    const guestEmail = invoice.guest?.email;
    const guestName = invoice.guest?.fullName || "Valued Guest";

    if (!guestEmail) {
        throw new Error("Guest email address not found!");
    }

    const transporter = createTransporter();

    const serviceRows = Array.isArray(invoice.serviceItems) && invoice.serviceItems.length > 0
        ? `<ul>${invoice.serviceItems
              .map(
                  (item) =>
                      `<li>${item.serviceName} x${item.quantity} - Rs. ${item.totalPrice}</li>`
              )
              .join("")}</ul>`
        : "";

    const mailOptions = {
        from: `"LuxuryStay Hotel" <${process.env.EMAIL_USER}>`,
        to: guestEmail,
        subject: `LuxuryStay - Invoice ${invoice.invoiceNumber || "#" + invoice._id}`,
        html: `
            <div style="font-family: Arial, sans-serif; padding: 20px; color: #333;">
                <h1 style="color: #b08d57;">LuxuryStay Hotel</h1>
                <h2>Invoice Details</h2>
                <p>Dear ${guestName},</p>
                <p>Your hotel invoice has been generated.</p>
                <hr />
                <p><strong>Invoice Number:</strong> ${invoice.invoiceNumber || invoice._id}</p>
                <p><strong>Room Number:</strong> ${invoice.room?.roomNumber || "N/A"}</p>
                <p><strong>Room Charges:</strong> Rs. ${invoice.roomCharges}</p>
                <p><strong>Service Charges:</strong> Rs. ${invoice.serviceCharges}</p>
                ${serviceRows}
                <p><strong>Additional Charges:</strong> Rs. ${invoice.additionalCharges}</p>
                <p><strong>Subtotal:</strong> Rs. ${invoice.subtotal}</p>
                <p><strong>Tax (${invoice.taxRate}%):</strong> Rs. ${invoice.taxAmount}</p>
                <p><strong>Total Amount:</strong> Rs. ${invoice.totalAmount}</p>
                <p><strong>Paid Amount:</strong> Rs. ${invoice.amountPaid}</p>
                <p><strong>Remaining Balance:</strong> Rs. ${invoice.balanceDue}</p>
                <p><strong>Payment Status:</strong> ${invoice.paymentStatus}</p>
                <hr />
                <p>Thank you for choosing LuxuryStay!</p>
                <p>LuxuryStay Hospitality Management</p>
            </div>
        `,
    };

    return transporter.sendMail(mailOptions);
};
