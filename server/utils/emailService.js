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

// Send Booking Confirmation Email (no-op if SMTP is not configured)
export const sendBookingConfirmationEmail = async ({
    guest,
    booking,
    room,
}) => {
    const { EMAIL_HOST, EMAIL_USER, EMAIL_PASS } = process.env;
    if (!EMAIL_HOST || !EMAIL_USER || !EMAIL_PASS || !guest?.email) {
        return { skipped: true };
    }

    try {
        const transporter = createTransporter();
        const mailOptions = {
            from: `"LuxuryStay Hotel" <${EMAIL_USER}>`,
            to: guest.email,
            subject: `LuxuryStay - Reservation Confirmation (${booking.confirmationCode || booking._id})`,
            html: `
                <div style="font-family: Arial, sans-serif; padding: 20px; color: #333;">
                    <h1 style="color: #b08d57;">LuxuryStay Hotel</h1>
                    <h2>Reservation ${booking.bookingStatus}</h2>
                    <p>Dear ${guest.fullName || "Valued Guest"},</p>
                    <p>Thank you for choosing LuxuryStay Hospitality. Here are your reservation details:</p>
                    <hr />
                    <p><strong>Confirmation Code:</strong> ${booking.confirmationCode || booking._id}</p>
                    <p><strong>Room:</strong> ${room?.roomNumber || "Assigned"} (${room?.roomType || "Room"})</p>
                    <p><strong>Check-In:</strong> ${new Date(booking.checkInDate).toDateString()}</p>
                    <p><strong>Check-Out:</strong> ${new Date(booking.checkOutDate).toDateString()}</p>
                    <p><strong>Total Room Charge:</strong> Rs. ${booking.totalPrice}</p>
                    <p><strong>Status:</strong> ${booking.bookingStatus}</p>
                    <hr />
                    <p>We look forward to hosting you!</p>
                </div>
            `,
        };

        return await transporter.sendMail(mailOptions);
    } catch (error) {
        console.error("Booking email error:", error.message);
        return { skipped: false, error: error.message };
    }
};

// Send the invoice/payment PDF to the guest (no-op when SMTP is not configured).
// The attachment is the exact same PDF the staff sees in the billing ledger.
export const sendInvoicePdfEmail = async (invoice, pdfBuffer) => {
    const { EMAIL_HOST, EMAIL_USER, EMAIL_PASS } = process.env;
    const guestEmail = invoice.guest?.email;
    if (!EMAIL_HOST || !EMAIL_USER || !EMAIL_PASS || !guestEmail) {
        return { skipped: true };
    }

    try {
        const transporter = createTransporter();
        const guestName = invoice.guest?.fullName || "Valued Guest";
        const isPaid = invoice.paymentStatus === "Paid";
        const subject = isPaid
            ? `LuxuryStay - Payment Receipt (${invoice.invoiceNumber})`
            : `LuxuryStay - Booking Confirmation (${invoice.invoiceNumber})`;
        const intro = isPaid
            ? `Thank you for your payment of Rs. ${invoice.amountPaid}. Your PDF receipt (${invoice.invoiceNumber}) is attached to this email.`
            : `Your booking PDF (${invoice.invoiceNumber}) is attached to this email. You will pay Rs. ${invoice.balanceDue} in cash at the hotel.`;

        return await transporter.sendMail({
            from: `"LuxuryStay Hotel" <${EMAIL_USER}>`,
            to: guestEmail,
            subject,
            html: `
                <div style="font-family: Arial, sans-serif; padding: 20px; color: #333;">
                    <h1 style="color: #b08d57;">LuxuryStay Hotel</h1>
                    <h2>${isPaid ? "Your payment receipt is attached" : "Your booking PDF is attached"}</h2>
                    <p>Dear ${guestName},</p>
                    <p>${intro}</p>
                    <p><strong>When you arrive at the hotel, please show this PDF at the reception desk and pay in cash. After the payment is received, you will be given your room keys.</strong></p>
                    <hr />
                    <p>Thank you for choosing LuxuryStay!</p>
                </div>
            `,
            attachments: [
                {
                    filename: `${invoice.invoiceNumber}.pdf`,
                    content: pdfBuffer,
                    contentType: "application/pdf",
                },
            ],
        });
    } catch (error) {
        console.error("Invoice email error:", error.message);
        return { skipped: false, error: error.message };
    }
};
