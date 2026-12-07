// ========================================
// LUXURYSTAY - INVOICE PDF RENDERER
// One renderer for every surface so the guest's copy and the copy in the
// staff billing ledger are always the same document.
// ========================================

import PDFDocument from "pdfkit";

// variant: "current" (live invoice), "booking" (the receipt issued with the
// reservation, before payment) or "paid" (receipt after payment).
export function renderInvoicePdf(invoice, variant = "current") {
    return new Promise((resolve, reject) => {
        const doc = new PDFDocument({ margin: 50 });
        const chunks = [];

        doc.on("data", (chunk) => chunks.push(chunk));
        doc.on("end", () => resolve(Buffer.concat(chunks)));
        doc.on("error", reject);

        const money = (value) => `Rs. ${Number(value || 0).toLocaleString("en-PK")}`;
        const guestName = invoice.guest?.fullName || "Guest";
        const bookingCode = invoice.booking?.confirmationCode || "";
        const isBookingDoc = variant === "booking";
        const totalAmount = Number(invoice.totalAmount || 0);
        const amountPaid = isBookingDoc ? 0 : Number(invoice.amountPaid || 0);
        const balanceDue = isBookingDoc ? totalAmount : Number(invoice.balanceDue || 0);
        const paymentStatus = isBookingDoc ? "Unpaid" : invoice.paymentStatus;

        doc.fontSize(25).fillColor("#B08D57").text("LuxuryStay Hotel", { align: "center" });
        doc.moveDown();
        doc.fontSize(18)
            .fillColor("#333333")
            .text(isBookingDoc ? "BOOKING RECEIPT" : "INVOICE", { align: "center" });
        doc.moveDown(2);

        doc.fontSize(11).fillColor("black");
        doc.text(`Invoice Number: ${invoice.invoiceNumber}`);
        doc.text(`Invoice ID: ${invoice._id}`);
        doc.text(`Invoice Date: ${new Date(invoice.createdAt).toLocaleDateString("en-GB")}`);
        if (bookingCode) doc.text(`Booking Code: ${bookingCode}`);

        doc.moveDown();
        doc.fontSize(14).text("Guest Information");
        doc.fontSize(11);
        doc.text(`Guest Name: ${guestName}`);
        doc.text(`Email: ${invoice.guest?.email || "N/A"}`);
        doc.text(`Room Number: ${invoice.room?.roomNumber || "N/A"}`);
        doc.text(`Room Type: ${invoice.room?.roomType || "N/A"}`);
        if (invoice.booking?.checkInDate && invoice.booking?.checkOutDate) {
            doc.text(
                `Stay: ${new Date(invoice.booking.checkInDate).toLocaleDateString("en-GB")} to ${new Date(
                    invoice.booking.checkOutDate
                ).toLocaleDateString("en-GB")}`
            );
        }

        doc.moveDown(2);
        doc.fontSize(14).text("Charges Breakdown");
        doc.moveDown();
        doc.fontSize(11);

        doc.text(`Room Charges: ${money(invoice.roomCharges)}`);
        doc.text(`Service Charges: ${money(invoice.serviceCharges)}`);

        if (Array.isArray(invoice.serviceItems) && invoice.serviceItems.length > 0) {
            invoice.serviceItems.forEach((item) => {
                doc.fontSize(10).text(
                    `   - ${item.serviceName} (x${item.quantity}): ${money(item.totalPrice)}`
                );
            });
            doc.fontSize(11);
        }

        doc.text(`Additional Charges: ${money(invoice.additionalCharges)}`);
        doc.moveDown();
        doc.text(`Subtotal: ${money(invoice.subtotal)}`);
        doc.text(`Tax Rate: ${invoice.taxRate}%`);
        doc.text(`Tax Amount: ${money(invoice.taxAmount)}`);
        doc.moveDown();
        doc.fontSize(14).fillColor("#B08D57").text(`Total Amount: ${money(totalAmount)}`);
        doc.moveDown();

        doc.fontSize(11).fillColor("black");
        doc.text(`Amount Paid: ${money(amountPaid)}`);
        doc.text(`Balance Due: ${money(balanceDue)}`);
        doc.text(`Payment Status: ${paymentStatus}`);
        doc.text(`Invoice Status: ${invoice.status}`);

        if (invoice.notes) {
            doc.moveDown();
            doc.text(`Notes: ${invoice.notes}`);
        }

        doc.moveDown(1.5);
        doc.fontSize(14).fillColor("#B08D57").text("Payment & Arrival Instructions");
        doc.moveDown(0.5);
        doc.fontSize(11).fillColor("black");

        if (balanceDue > 0) {
            doc.text(
                `Payment: Please pay ${money(balanceDue)} in cash at the hotel. No online payment is required.`,
                { lineGap: 3 }
            );
            doc.moveDown(0.5);
            doc.text(
                "When you arrive, show this PDF at the reception desk and pay in cash. After the payment is received, you will be given your room keys.",
                { lineGap: 3 }
            );
        } else {
            doc.text(
                "Payment: This booking is fully paid — no cash payment is required at the hotel.",
                { lineGap: 3 }
            );
            doc.moveDown(0.5);
            doc.text(
                "When you arrive, show this PDF at the reception desk. After the desk checks it, you will be given your room keys.",
                { lineGap: 3 }
            );
        }

        doc.moveDown(2);
        doc.fontSize(12).fillColor("#B08D57").text("Thank you for choosing LuxuryStay!", { align: "center" });

        doc.end();
    });
}
