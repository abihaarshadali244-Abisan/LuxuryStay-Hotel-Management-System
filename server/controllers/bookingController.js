import Booking from "../models/Booking.js";
import Room from "../models/Room.js";

// ==================================
// 1. CREATE BOOKING
// ==================================
export const createBooking = async (req, res) => {
    try {
        const {
            room,
            checkInDate,
            checkOutDate,
            adults,
            children,
            specialRequests,
        } = req.body;

        // Check room exists
        const selectedRoom = await Room.findById(room);

        if (!selectedRoom) {
            return res.status(404).json({
                success: false,
                message: "Room not found!",
            });
        }

        // Check dates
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

        // Calculate nights
        const nights = Math.ceil(
            (checkOut - checkIn) / (1000 * 60 * 60 * 24)
        );

        // Calculate total price
        const totalPrice = nights * selectedRoom.pricePerNight;

        // Check guest capacity
        const totalGuests = (adults || 1) + (children || 0);

        if (totalGuests > selectedRoom.capacity) {
            return res.status(400).json({
                success: false,
                message: `Room capacity is ${selectedRoom.capacity} guests only.`,
            });
        }

        // Check room availability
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

        // Create booking
        const booking = await Booking.create({
            guest: req.user.id,
            room,
            checkInDate: checkIn,
            checkOutDate: checkOut,
            adults: adults || 1,
            children: children || 0,
            totalPrice,
            specialRequests,
        });

        res.status(201).json({
            success: true,
            message: "Booking created successfully!",
            booking,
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
        const bookings = await Booking.find()
            .populate("guest", "fullName email")
            .populate("room", "roomNumber roomType pricePerNight");

        res.status(200).json({
            success: true,
            totalBookings: bookings.length,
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
            .populate("guest", "fullName email")
            .populate("room", "roomNumber roomType pricePerNight");

        if (!booking) {
            return res.status(404).json({
                success: false,
                message: "Booking not found!",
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
// 4. CANCEL BOOKING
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

        booking.bookingStatus = "Cancelled";

        await booking.save();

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
// 5. CHECK-IN GUEST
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

        booking.bookingStatus = "Checked-In";

        await booking.save();

        res.status(200).json({
            success: true,
            message: "Guest checked in successfully!",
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
// 6. CHECK-OUT GUEST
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

        await booking.save();

        res.status(200).json({
            success: true,
            message: "Guest checked out successfully!",
            booking,
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};