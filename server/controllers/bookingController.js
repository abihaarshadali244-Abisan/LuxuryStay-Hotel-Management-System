import crypto from "node:crypto";
import Booking from "../models/Booking.js";
import Room from "../models/Room.js";
import User from "../models/User.js";
import RoomKey from "../models/RoomKey.js";
import Housekeeping from "../models/Housekeeping.js";
import Payment from "../models/Payment.js";
import Invoice from "../models/Invoice.js";
import { notifyRoles, notifyUser } from "../utils/notificationHelper.js";
import { generateInvoiceForBooking } from "../utils/invoiceHelper.js";

// Paid reservations that have checked in must appear in the billing ledger,
// so make sure an invoice exists (and is marked paid) for them.
async function ensureInvoiceForPaidStay(booking, userId) {
    if (!booking || booking.paymentStatus !== "Paid" || booking.bookingStatus !== "Checked-In") {
        return null;
    }
    try {
        const { invoice } = await generateInvoiceForBooking({
            booking,
            notes: `Auto-generated at check-in for Booking #${booking._id}`,
            createdBy: userId,
        });

        if (invoice && invoice.paymentStatus !== "Paid") {
            invoice.amountPaid = invoice.totalAmount;
            invoice.balanceDue = 0;
            invoice.paymentStatus = "Paid";
            if (invoice.status === "Draft") invoice.status = "Issued";
            await invoice.save();
        }

        return invoice;
    } catch {
        return null;
    }
}

// The Payment dropdown on a reservation must also move the invoice, otherwise
// Billing and the Charges column keep saying "Unpaid" after staff mark it Paid.
async function syncInvoiceWithBookingPayment(booking, userId) {
    if (!booking) return null;
    try {
        let invoice = await Invoice.findOne({
            booking: booking._id,
            status: { $ne: "Cancelled" },
        });

        if (!invoice) {
            if (booking.paymentStatus !== "Paid") return null;
            const created = await generateInvoiceForBooking({
                booking,
                notes: `Invoice for Booking #${booking._id}`,
                createdBy: userId,
            });
            invoice = created?.invoice || null;
            if (!invoice) return null;
        }

        // Real payments recorded against the booking stay counted; a manual
        // "Paid" mark settles the rest of the invoice.
        const completedPayments = await Payment.aggregate([
            {
                $match: {
                    booking: booking._id,
                    paymentStatus: "Completed",
                },
            },
            { $group: { _id: null, totalPaid: { $sum: "$amount" } } },
        ]);
        const collected = completedPayments[0]?.totalPaid || 0;

        const amountPaid =
            booking.paymentStatus === "Paid"
                ? invoice.totalAmount
                : Math.min(collected, invoice.totalAmount);

        invoice.amountPaid = Number(amountPaid.toFixed(2));
        invoice.balanceDue = Number(Math.max(0, invoice.totalAmount - invoice.amountPaid).toFixed(2));
        invoice.paymentStatus =
            invoice.balanceDue === 0 ? "Paid" : invoice.amountPaid > 0 ? "Partially Paid" : "Unpaid";
        if (invoice.paymentStatus === "Paid" && invoice.status === "Draft") {
            invoice.status = "Issued";
        }
        await invoice.save();

        return invoice;
    } catch {
        return null;
    }
}

// Email the guest the exact PDF that staff see in the billing ledger.
async function emailInvoicePdf(invoice) {
    if (!invoice) return null;
    try {
        const populated = await Invoice.findById(invoice._id)
            .populate("guest", "fullName email")
            .populate("room", "roomNumber roomType")
            .populate("booking");
        if (!populated?.guest?.email) return null;
        const pdf = await renderInvoicePdf(populated);
        return await sendInvoicePdfEmail(populated, pdf);
    } catch {
        return null;
    }
}
import { renderInvoicePdf } from "../utils/invoicePdf.js";
import { sendBookingConfirmationEmail, sendInvoicePdfEmail } from "../utils/emailService.js";

const STAFF_ROLES = ["admin", "manager", "receptionist"];

// Spa / Gym / Kids area passes: each one gets an ID printed on the PDF.
const EXPERIENCE_TYPES = ["Spa", "Gym", "Kids area"];
const EXPERIENCE_PREFIX = { Spa: "SPA", Gym: "GYM", "Kids area": "KID" };
const EXPERIENCE_STATUSES = ["Scheduled", "Arrived", "Departed", "No Show"];

function makeExperienceId(type) {
    const prefix = EXPERIENCE_PREFIX[type] || "EXP";
    const stamp = Date.now().toString(36).toUpperCase().slice(-4);
    return `${prefix}-${stamp}${crypto.randomBytes(2).toString("hex").toUpperCase()}`;
}

// Normalise the passes sent from the reservation form.
function buildExperiences(experiences, addons, checkIn) {
    if (!Array.isArray(experiences)) return [];

    return experiences
        .filter((item) => item && EXPERIENCE_TYPES.includes(item.type))
        .map((item) => {
            const names = (Array.isArray(item.names) ? item.names : [])
                .map((name) => String(name).trim())
                .filter(Boolean);
            const days = (Array.isArray(item.days) ? item.days : [])
                .map((day) => new Date(day))
                .filter((day) => !Number.isNaN(day.getTime()));
            const addon = (addons || []).find((entry) => entry.name === item.type);

            return {
                experienceId: makeExperienceId(item.type),
                type: item.type,
                names: names.length ? names : ["Guest"],
                days: days.length ? days : [checkIn],
                price: addon ? Number(addon.price) || 0 : 0,
                status: "Scheduled",
            };
        });
}

// ==================================
// 1. CREATE BOOKING (Guest or Staff on behalf of Guest)
// ==================================
export const createBooking = async (req, res) => {
    try {
        const {
            room,
            guest,
            guestId,
            checkInDate,
            checkOutDate,
            adults,
            children,
            specialRequests,
            confirmImmediately,
            addons,
            experiences,
        } = req.body;

        const isStaff = STAFF_ROLES.includes(req.user.role);
        let bookingGuestId = req.user.id;

        if (isStaff && (guestId || guest)) {
            const targetGuestId = guestId || guest;
            const guestUser = await User.findById(targetGuestId);
            if (!guestUser) {
                return res.status(404).json({
                    success: false,
                    message: "Guest user not found!",
                });
            }
            bookingGuestId = guestUser._id;
        }

        const selectedRoom = await Room.findById(room);

        if (!selectedRoom) {
            return res.status(404).json({
                success: false,
                message: "Room not found!",
            });
        }

        if (selectedRoom.status === "Maintenance") {
            return res.status(400).json({
                success: false,
                message: "Room is currently under maintenance and cannot be booked.",
            });
        }

        const checkIn = new Date(checkInDate);
        const checkOut = new Date(checkOutDate);

        if (
            isNaN(checkIn.getTime()) ||
            isNaN(checkOut.getTime()) ||
            checkOut <= checkIn
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid check-in or check-out dates!",
            });
        }

        const nights = Math.ceil(
            (checkOut - checkIn) / (1000 * 60 * 60 * 24)
        );

        const safeAddons = Array.isArray(addons)
            ? addons
                  .filter((item) => item && item.name)
                  .map((item) => ({
                      name: String(item.name).trim(),
                      price: Number(item.price) || 0,
                  }))
            : [];
        const addonsPerNight = safeAddons.reduce((sum, item) => sum + (Number(item.price) || 0), 0);
        const addonsTotal = addonsPerNight * nights;
        const safeExperiences = buildExperiences(experiences, safeAddons, checkIn);
        const totalPrice = nights * selectedRoom.pricePerNight + addonsTotal;

        const totalGuests = (adults || 1) + (children || 0);

        // Per-room-type occupancy rule: max 2 adults; Standard/Deluxe: max 3 children; Luxury: max 2 children
        const maxAdults = 2;
        const maxChildren = selectedRoom.roomType === "Luxury" ? 2 : 3;
        if ((adults || 1) > maxAdults) {
            return res.status(400).json({
                success: false,
                message: `Maximum ${maxAdults} adults allowed in a ${selectedRoom.roomType} room.`,
            });
        }
        if ((children || 0) > maxChildren) {
            return res.status(400).json({
                success: false,
                message: `Maximum ${maxChildren} children allowed in a ${selectedRoom.roomType} room.`,
            });
        }

        const policyMaxGuests = maxAdults + maxChildren;
        const allowedGuests = Math.max(selectedRoom.capacity || 0, policyMaxGuests);
        if (totalGuests > allowedGuests) {
            return res.status(400).json({
                success: false,
                message: `Room allows maximum ${allowedGuests} guests (${maxAdults} adults, ${maxChildren} children).`,
            });
        }

        const existingBooking = await Booking.findOne({
            room: room,
            bookingStatus: {
                $nin: ["Cancelled", "Checked-Out"],
            },
            checkInDate: {
                $lt: checkOut,
            },
            checkOutDate: {
                $gt: checkIn,
            },
        });

        if (existingBooking) {
            return res.status(400).json({
                success: false,
                message: "Room is already booked for these dates!",
            });
        }

        const bookingStatus = isStaff && confirmImmediately ? "Confirmed" : "Pending";

        const booking = await Booking.create({
            guest: bookingGuestId,
            room,
            checkInDate: checkIn,
            checkOutDate: checkOut,
            adults: adults || 1,
            children: children || 0,
            totalPrice,
            addons: safeAddons,
            addonsTotal,
            experiences: safeExperiences,
            bookingStatus,
            specialRequests,
            createdBy: req.user.id,
        });

        if (bookingStatus === "Confirmed" && selectedRoom.status === "Available") {
            selectedRoom.status = "Reserved";
            await selectedRoom.save();
        }

        const guestRecord = await User.findById(bookingGuestId).select("fullName email").lean();

        await Promise.all([
            notifyRoles({
                roles: ["admin", "manager", "receptionist"],
                title: "New Room Booking",
                message: `Booking ${booking.confirmationCode} created for Room ${selectedRoom.roomNumber} (${nights} night(s)).`,
                type: "Booking",
                relatedModel: "Booking",
                relatedId: booking._id,
                createdBy: req.user.id,
            }),
            notifyUser({
                recipient: bookingGuestId,
                title: `Booking ${bookingStatus}`,
                message: `Your reservation (${booking.confirmationCode}) for Room ${selectedRoom.roomNumber} (${selectedRoom.roomType}) is ${bookingStatus}.`,
                type: "Booking",
                relatedModel: "Booking",
                relatedId: booking._id,
                createdBy: req.user.id,
            }),
            sendBookingConfirmationEmail({
                guest: guestRecord,
                booking,
                room: selectedRoom,
            }),
        ]);

        // The booking receipt exists from the moment the reservation is made:
        // the guest can download it, it lands in Billing for staff, and a copy
        // is emailed. No online payment is needed — the stay is paid in cash
        // at the hotel.
        let bookingInvoice = null;
        try {
            const { invoice } = await generateInvoiceForBooking({
                booking,
                notes: "Booking receipt — payment due in cash at the hotel.",
                createdBy: req.user.id,
            });
            bookingInvoice = invoice;
            await emailInvoicePdf(invoice);
        } catch {
            /* the reservation must not fail because the receipt could not be prepared */
        }

        res.status(201).json({
            success: true,
            message: "Booking created successfully!",
            confirmationCode: booking.confirmationCode,
            booking,
            ...(bookingInvoice && { invoice: bookingInvoice }),
        });
    } catch (error) {
        res.status(400).json({
            success: false,
            message: error.message,
        });
    }
};

// ==================================
// 2. GET ALL BOOKINGS
// ==================================
export const getAllBookings = async (req, res) => {
    try {
        const query = {};

        if (!STAFF_ROLES.includes(req.user.role)) {
            query.guest = req.user.id;
        } else if (req.query.guest) {
            query.guest = req.query.guest;
        }

        if (req.query.bookingStatus) query.bookingStatus = req.query.bookingStatus;
        if (req.query.paymentStatus) query.paymentStatus = req.query.paymentStatus;
        if (req.query.room) query.room = req.query.room;

        let dbQuery = Booking.find(query)
            .populate("guest", "fullName email phone")
            .populate("room", "roomNumber roomType pricePerNight status")
            .sort({ createdAt: -1 });

        if (req.query.page || req.query.limit) {
            const pageNum = Math.max(1, Number(req.query.page) || 1);
            const limitNum = Math.min(100, Math.max(1, Number(req.query.limit) || 20));
            dbQuery = dbQuery.skip((pageNum - 1) * limitNum).limit(limitNum);
        }

        const [bookings, totalBookings] = await Promise.all([
            dbQuery,
            Booking.countDocuments(query),
        ]);

        res.status(200).json({
            success: true,
            totalBookings,
            bookings,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

// ==================================
// 3. GET SINGLE BOOKING
// ==================================
export const getBookingById = async (req, res) => {
    try {
        const booking = await Booking.findById(req.params.id)
            .populate("guest", "fullName email phone")
            .populate("room", "roomNumber roomType pricePerNight status");

        if (!booking) {
            return res.status(404).json({
                success: false,
                message: "Booking not found!",
            });
        }

        const isStaff = STAFF_ROLES.includes(req.user.role);
        const isOwner = booking.guest?._id?.toString() === req.user.id;

        if (!isStaff && !isOwner) {
            return res.status(403).json({
                success: false,
                message: "Access denied. You can only view your own bookings.",
            });
        }

        res.status(200).json({
            success: true,
            booking,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

// ==================================
// 4. CONFIRM BOOKING (Admin / Manager / Receptionist)
// ==================================
export const confirmBooking = async (req, res) => {
    try {
        const booking = await Booking.findById(req.params.id);

        if (!booking) {
            return res.status(404).json({
                success: false,
                message: "Booking not found!",
            });
        }

        if (booking.bookingStatus !== "Pending") {
            return res.status(400).json({
                success: false,
                message: `Only pending bookings can be confirmed. Current status: ${booking.bookingStatus}.`,
            });
        }

        booking.bookingStatus = "Confirmed";
        await booking.save();

        const room = await Room.findById(booking.room);
        if (room && room.status === "Available") {
            room.status = "Reserved";
            await room.save();
        }

        await notifyUser({
            recipient: booking.guest,
            title: "Booking Confirmed",
            message: `Your booking #${booking._id} has been confirmed!`,
            type: "Booking",
            relatedModel: "Booking",
            relatedId: booking._id,
            createdBy: req.user.id,
        });

        // Once the stay is approved the guest gets the booking PDF by email —
        // the same document staff see in Billing. Payment is collected in cash
        // at the hotel, so no online payment is required to receive the PDF.
        try {
            const { invoice } = await generateInvoiceForBooking({
                booking,
                notes:
                    booking.paymentStatus === "Paid"
                        ? "Payment receipt issued after approval."
                        : "Booking receipt — payment due in cash at the hotel.",
                createdBy: req.user.id,
            });

            if (invoice && booking.paymentStatus === "Paid" && invoice.paymentStatus !== "Paid") {
                invoice.amountPaid = invoice.totalAmount;
                invoice.balanceDue = 0;
                invoice.paymentStatus = "Paid";
                if (invoice.status === "Draft") invoice.status = "Issued";
                await invoice.save();
            }

            await emailInvoicePdf(invoice);
        } catch {
            /* approval must not fail because the email could not be sent */
        }

        res.status(200).json({
            success: true,
            message: "Booking confirmed successfully!",
            booking,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

// ==================================
// 4b. UPDATE PAYMENT STATUS (Admin / Manager / Receptionist)
// ==================================
export const updatePaymentStatus = async (req, res) => {
    try {
        const { paymentStatus } = req.body;

        if (!paymentStatus || !["Pending", "Paid", "Failed", "Refunded"].includes(paymentStatus)) {
            return res.status(400).json({
                success: false,
                message: "Invalid payment status. Must be one of: Pending, Paid, Failed, Refunded.",
            });
        }

        const booking = await Booking.findById(req.params.id).populate("guest", "fullName email");

        if (!booking) {
            return res.status(404).json({
                success: false,
                message: "Booking not found!",
            });
        }

        const previousStatus = booking.paymentStatus;
        booking.paymentStatus = paymentStatus;
        await booking.save();

        // Marking a booking as paid creates/updates its invoice in billing.
        const paymentInvoice = await syncInvoiceWithBookingPayment(booking, req.user.id);

        // If payment is marked as Paid, send notification to guest's email
        if (paymentStatus === "Paid" && previousStatus !== "Paid") {
            await notifyUser({
                recipient: booking.guest?._id || booking.guest,
                title: "Payment Confirmed",
                message: "Your payment has been received! Your booking is confirmed. Please check in at the hotel.",
                type: "Payment",
                relatedModel: "Booking",
                relatedId: booking._id,
                createdBy: req.user.id,
            });

            const { sendBookingConfirmationEmail } = await import("../utils/emailService.js");
            await sendBookingConfirmationEmail({ guest: booking.guest, booking, room: await Room.findById(booking.room) }).catch(() => {});

            // After the payment is recorded the guest gets the paid PDF by email.
            await emailInvoicePdf(paymentInvoice);
        }

        res.status(200).json({
            success: true,
            message: "Payment status updated to " + paymentStatus + "!",
            booking,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

// ==================================
// 5. ASSIGN / CHANGE ROOM FOR A BOOKING
// ==================================
export const assignRoomToBooking = async (req, res) => {
    try {
        const { roomId } = req.body;
        if (!roomId) {
            return res.status(400).json({
                success: false,
                message: "New roomId is required.",
            });
        }

        const booking = await Booking.findById(req.params.id);
        if (!booking) {
            return res.status(404).json({
                success: false,
                message: "Booking not found!",
            });
        }

        if (["Cancelled", "Checked-Out"].includes(booking.bookingStatus)) {
            return res.status(400).json({
                success: false,
                message: "Cannot reassign room for cancelled or checked-out bookings.",
            });
        }

        const newRoom = await Room.findById(roomId);
        if (!newRoom) {
            return res.status(404).json({
                success: false,
                message: "Target room not found!",
            });
        }

        if (newRoom.status === "Maintenance") {
            return res.status(400).json({
                success: false,
                message: "Cannot assign a room under maintenance.",
            });
        }

        const totalGuests = (booking.adults || 1) + (booking.children || 0);
        if (totalGuests > newRoom.capacity) {
            return res.status(400).json({
                success: false,
                message: `Target room capacity (${newRoom.capacity}) is smaller than booking guests (${totalGuests}).`,
            });
        }

        const conflict = await Booking.findOne({
            _id: { $ne: booking._id },
            room: roomId,
            bookingStatus: { $nin: ["Cancelled", "Checked-Out"] },
            checkInDate: { $lt: booking.checkOutDate },
            checkOutDate: { $gt: booking.checkInDate },
        });

        if (conflict) {
            return res.status(400).json({
                success: false,
                message: "Target room is already booked for these dates.",
            });
        }

        const oldRoomId = booking.room;
        const nights = Math.ceil(
            (booking.checkOutDate - booking.checkInDate) / (1000 * 60 * 60 * 24)
        );

        booking.room = newRoom._id;
        booking.totalPrice = nights * newRoom.pricePerNight + (booking.addonsTotal || 0);
        await booking.save();

        if (oldRoomId && oldRoomId.toString() !== newRoom._id.toString()) {
            const oldRoom = await Room.findById(oldRoomId);
            if (oldRoom && ["Reserved", "Occupied"].includes(oldRoom.status)) {
                oldRoom.status = "Available";
                await oldRoom.save();
            }
        }

        if (booking.bookingStatus === "Checked-In") {
            newRoom.status = "Occupied";
            await newRoom.save();
        } else if (booking.bookingStatus === "Confirmed" && newRoom.status === "Available") {
            newRoom.status = "Reserved";
            await newRoom.save();
        }

        res.status(200).json({
            success: true,
            message: `Room ${newRoom.roomNumber} assigned to booking successfully!`,
            booking,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

// ==================================
// 6. CANCEL BOOKING
// ==================================
export const cancelBooking = async (req, res) => {
    try {
        const booking = await Booking.findById(req.params.id);

        if (!booking) {
            return res.status(404).json({
                success: false,
                message: "Booking not found!",
            });
        }

        const isStaff = STAFF_ROLES.includes(req.user.role);
        const isOwner = booking.guest.toString() === req.user.id;

        if (!isStaff && !isOwner) {
            return res.status(403).json({
                success: false,
                message: "Access denied. You can only cancel your own bookings.",
            });
        }

        if (booking.bookingStatus === "Checked-In") {
            return res.status(400).json({
                success: false,
                message: "Checked-in bookings cannot be cancelled.",
            });
        }

        if (booking.bookingStatus === "Checked-Out") {
            return res.status(400).json({
                success: false,
                message: "Checked-out bookings cannot be cancelled.",
            });
        }

        if (booking.bookingStatus === "Cancelled") {
            return res.status(400).json({
                success: false,
                message: "Booking is already cancelled.",
            });
        }

        booking.bookingStatus = "Cancelled";
        await booking.save();

        // A cancelled reservation must not leave a live invoice in Billing.
        try {
            const openInvoice = await Invoice.findOne({
                booking: booking._id,
                status: { $ne: "Cancelled" },
                amountPaid: 0,
            });
            if (openInvoice) {
                openInvoice.status = "Cancelled";
                await openInvoice.save();
            }
        } catch {
            /* cancellation must not fail because the invoice could not be closed */
        }

        const room = await Room.findById(booking.room);
        if (room && room.status === "Reserved") {
            const otherActive = await Booking.findOne({
                _id: { $ne: booking._id },
                room: room._id,
                bookingStatus: { $in: ["Confirmed", "Checked-In"] },
            });
            if (!otherActive) {
                room.status = "Available";
                await room.save();
            }
        }

        await notifyRoles({
            roles: ["admin", "manager", "receptionist"],
            title: "Booking Cancelled",
            message: `Booking #${booking._id} has been cancelled.`,
            type: "Booking",
            relatedModel: "Booking",
            relatedId: booking._id,
            createdBy: req.user.id,
        });

        res.status(200).json({
            success: true,
            message: "Booking cancelled successfully!",
            booking,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

// ==================================
// 7. CHECK-IN GUEST (Admin / Manager / Receptionist)
// ==================================
export const checkInGuest = async (req, res) => {
    try {
        const booking = await Booking.findById(req.params.id);

        if (!booking) {
            return res.status(404).json({
                success: false,
                message: "Booking not found!",
            });
        }

        if (booking.bookingStatus === "Cancelled") {
            return res.status(400).json({
                success: false,
                message: "Cancelled booking cannot be checked in!",
            });
        }

        if (booking.bookingStatus === "Checked-In") {
            return res.status(400).json({
                success: false,
                message: "Guest is already checked in!",
            });
        }

        if (booking.bookingStatus === "Checked-Out") {
            return res.status(400).json({
                success: false,
                message: "Checked-out booking cannot be checked in again!",
            });
        }

        const { keyNumber, keyType, issueKey = true, roomId, autoAllocate = false } =
            req.body || {};

        let room = await Room.findById(roomId || booking.room);
        if (!room) {
            return res.status(404).json({
                success: false,
                message: "Assigned room not found!",
            });
        }

        // Automated fallback room allocation if requested and current room is unavailable
        if (
            autoAllocate &&
            !roomId &&
            ["Maintenance", "Occupied", "Cleaning"].includes(room.status)
        ) {
            const totalGuests = (booking.adults || 1) + (booking.children || 0);
            const conflictingIds = await Booking.distinct("room", {
                _id: { $ne: booking._id },
                bookingStatus: { $nin: ["Cancelled", "Checked-Out"] },
                checkInDate: { $lt: booking.checkOutDate },
                checkOutDate: { $gt: booking.checkInDate },
            });

            const replacementRoom = await Room.findOne({
                _id: { $nin: conflictingIds },
                roomType: room.roomType,
                status: { $in: ["Available", "Reserved"] },
                capacity: { $gte: totalGuests },
            }).sort({ roomNumber: 1 });

            if (replacementRoom) {
                room = replacementRoom;
            }
        }

        if (room.status === "Maintenance") {
            return res.status(400).json({
                success: false,
                message: "Assigned room is under maintenance. Please reassign a room before check-in.",
            });
        }

        if (room.status === "Occupied") {
            return res.status(400).json({
                success: false,
                message: "Assigned room is currently occupied.",
            });
        }

        // Update booking room if a different room was allocated at check-in
        if (room._id.toString() !== booking.room.toString()) {
            const oldRoom = await Room.findById(booking.room);
            if (oldRoom && oldRoom.status === "Reserved") {
                oldRoom.status = "Available";
                await oldRoom.save();
            }
            const nights = Math.ceil(
                (booking.checkOutDate - booking.checkInDate) / (1000 * 60 * 60 * 24)
            );
            booking.room = room._id;
            booking.totalPrice = nights * room.pricePerNight;
        }

        booking.bookingStatus = "Checked-In";
        booking.checkedInAt = new Date();

        // Spa / Gym / Kids passes start with the stay: a scheduled pass becomes
        // Arrived at check-in. Reception can still correct the time in the
        // Gym / Spa / Kids area dashboard sections.
        (booking.experiences || []).forEach((pass) => {
            if (pass.status === "Scheduled") {
                pass.status = "Arrived";
                pass.arrivedAt = booking.checkedInAt;
            }
        });

        await booking.save();

        // The billing ledger must hold this stay, and the guest gets the PDF at
        // check-in — paid receipt when settled, cash-due receipt otherwise.

        const checkInInvoice = await ensureInvoiceForPaidStay(booking, req.user.id);
        if (checkInInvoice) {
            await emailInvoicePdf(checkInInvoice);
        } else {
            try {
                const { invoice } = await generateInvoiceForBooking({
                    booking,
                    notes: "Booking receipt issued at check-in — payment due in cash.",
                    createdBy: req.user.id,
                });
                await emailInvoicePdf(invoice);
            } catch {
                /* check-in must not fail because the PDF could not be emailed */
            }
        }

        room.status = "Occupied";
        await room.save();

        // Automated key issuance on check-in (unless explicitly disabled via issueKey: false)
        let issuedKey = null;
        if (keyNumber || issueKey !== false) {
            const existingKey = await RoomKey.findOne({
                booking: booking._id,
                status: "Issued",
            });
            if (!existingKey) {
                issuedKey = await RoomKey.create({
                    booking: booking._id,
                    guest: booking.guest,
                    room: room._id,
                    keyNumber:
                        keyNumber ||
                        `KEY-${room.roomNumber}-${crypto
                            .randomBytes(3)
                            .toString("hex")
                            .toUpperCase()}`,
                    keyType: keyType || "Key Card",
                    issuedBy: req.user.id,
                });
            } else {
                issuedKey = existingKey;
            }
        }

        await notifyUser({
            recipient: booking.guest,
            title: "Welcome to LuxuryStay!",
            message: `You are checked into Room ${room.roomNumber}. Enjoy your stay!`,
            type: "Booking",
            relatedModel: "Booking",
            relatedId: booking._id,
            createdBy: req.user.id,
        });

        res.status(200).json({
            success: true,
            message: "Guest checked in successfully!",
            booking,
            roomStatus: room.status,
            ...(issuedKey && { roomKey: issuedKey }),
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

// ==================================
// 8. CHECK-OUT GUEST (Admin / Manager / Receptionist)
// ==================================
export const checkOutGuest = async (req, res) => {
    try {
        const booking = await Booking.findById(req.params.id);

        if (!booking) {
            return res.status(404).json({
                success: false,
                message: "Booking not found!",
            });
        }

        if (booking.bookingStatus !== "Checked-In") {
            return res.status(400).json({
                success: false,
                message: "Guest must be checked in before checkout!",
            });
        }

        booking.bookingStatus = "Checked-Out";
        booking.checkedOutAt = new Date();

        // Passes close with the stay: Arrived → Departed.
        (booking.experiences || []).forEach((pass) => {
            if (pass.status === "Arrived") {
                pass.status = "Departed";
                pass.departedAt = booking.checkedOutAt;
            }
        });

        await booking.save();

        // Update room to Cleaning
        const room = await Room.findById(booking.room);
        if (room) {
            room.status = "Cleaning";
            await room.save();
        }

        // Return any active room keys for this booking
        await RoomKey.updateMany(
            { booking: booking._id, status: "Issued" },
            { $set: { status: "Returned", returnedAt: new Date() } }
        );

        // Schedule housekeeping cleaning task automatically if none pending
        const pendingCleaning = await Housekeeping.findOne({
            room: booking.room,
            taskType: "Cleaning",
            status: { $in: ["Pending", "In Progress"] },
        });

        let cleaningTask = null;
        if (!pendingCleaning) {
            cleaningTask = await Housekeeping.create({
                room: booking.room,
                taskType: "Cleaning",
                priority: "High",
                notes: `Auto-scheduled post-checkout cleaning for Booking #${booking._id}`,
            });
        }

        // Automatically generate final invoice at checkout if none exists yet
        const { invoice } = await generateInvoiceForBooking({
            booking,
            notes: `Auto-generated on check-out for Booking #${booking._id}`,
            createdBy: req.user.id,
        });

        await Promise.all([
            notifyRoles({
                roles: ["admin", "manager", "staff"],
                title: "Post-Checkout Cleaning Required",
                message: `Room ${room?.roomNumber || booking.room} checked out and marked for Cleaning.`,
                type: "Housekeeping",
                priority: "High",
                relatedModel: "Room",
                relatedId: booking.room,
                createdBy: req.user.id,
            }),
            notifyUser({
                recipient: booking.guest,
                title: "Thank You for Staying with LuxuryStay",
                message: "You have been checked out. We hope to welcome you again soon!",
                type: "Booking",
                relatedModel: "Booking",
                relatedId: booking._id,
                createdBy: req.user.id,
            }),
        ]);

        res.status(200).json({
            success: true,
            message: "Guest checked out successfully!",
            booking,
            roomStatus: room ? room.status : undefined,
            invoice,
            ...(cleaningTask && { cleaningTask }),
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

// ==================================
// 9. UPDATE A SPA / GYM / KIDS AREA PASS
// Staff record when the pass holder arrived or left, or mark a no show.
// ==================================
export const updateExperienceStatus = async (req, res) => {
    try {
        const { experienceId } = req.params;
        const { status, arrivedAt, departedAt } = req.body || {};

        if (status !== undefined && !EXPERIENCE_STATUSES.includes(status)) {
            return res.status(400).json({
                success: false,
                message: `Invalid status. Use one of: ${EXPERIENCE_STATUSES.join(", ")}.`,
            });
        }

        const booking = await Booking.findById(req.params.id);
        if (!booking) {
            return res.status(404).json({
                success: false,
                message: "Booking not found!",
            });
        }

        const pass = (booking.experiences || []).find(
            (item) => item.experienceId === experienceId,
        );

        if (!pass) {
            return res.status(404).json({
                success: false,
                message: "Experience pass not found on this booking.",
            });
        }

        const toDate = (value) => {
            if (value === null || value === "") return null;
            const date = new Date(value);
            return Number.isNaN(date.getTime()) ? undefined : date;
        };

        const arrived = toDate(arrivedAt);
        const departed = toDate(departedAt);

        if (
            (arrivedAt !== undefined && arrived === undefined) ||
            (departedAt !== undefined && departed === undefined)
        ) {
            return res.status(400).json({
                success: false,
                message: "Enter a valid arrival or departure time.",
            });
        }

        if (departedAt !== undefined) {
            pass.departedAt = departed;
            if (departed) pass.status = "Departed";
        }

        if (arrivedAt !== undefined) {
            pass.arrivedAt = arrived;
            if (arrived) {
                pass.status = "Arrived";
                if (pass.departedAt && pass.departedAt < arrived) pass.departedAt = null;
            }
        }

        if (status !== undefined) {
            pass.status = status;
            if (status === "Scheduled" || status === "No Show") {
                pass.arrivedAt = null;
                pass.departedAt = null;
            }
            if (status === "Arrived" && !pass.arrivedAt) pass.arrivedAt = new Date();
            if (status === "Departed" && !pass.departedAt) pass.departedAt = new Date();
        }

        await booking.save();

        res.status(200).json({
            success: true,
            message: `${pass.type} pass ${pass.experienceId} → ${pass.status}`,
            experience: pass,
            booking,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};
