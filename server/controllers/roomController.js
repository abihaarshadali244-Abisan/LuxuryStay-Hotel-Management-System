import Room from "../models/Room.js";
import Booking from "../models/Booking.js";
import Maintenance from "../models/Maintenance.js";
import { notifyRoles } from "../utils/notificationHelper.js";

const ROOM_ALLOWED_FIELDS = [
    "roomNumber",
    "roomType",
    "pricePerNight",
    "capacity",
    "floor",
    "description",
    "amenities",
    "images",
    "status",
];

const pickFields = (source, fields) => {
    const out = {};
    fields.forEach((field) => {
        if (source[field] !== undefined) out[field] = source[field];
    });
    return out;
};

// ==================================
// 1. ADD NEW ROOM
// ==================================
export const createRoom = async (req, res) => {
    try {
        const room = await Room.create(pickFields(req.body, ROOM_ALLOWED_FIELDS));

        res.status(201).json({
            success: true,
            message: "Room created successfully!",
            room,
        });
    } catch (error) {
        res.status(400).json({
            success: false,
            message: error.message,
        });
    }
};

// ==================================
// 2. GET ALL ROOMS (WITH FILTERS & PAGINATION)
// ==================================
export const getAllRooms = async (req, res) => {
    try {
        const {
            status,
            roomType,
            minPrice,
            maxPrice,
            capacity,
            floor,
            page,
            limit,
        } = req.query;

        const filter = {};
        if (status) filter.status = status;
        if (roomType) filter.roomType = roomType;
        if (floor !== undefined) filter.floor = Number(floor);
        if (capacity !== undefined) filter.capacity = { $gte: Number(capacity) };

        if (minPrice !== undefined || maxPrice !== undefined) {
            filter.pricePerNight = {};
            if (minPrice !== undefined) filter.pricePerNight.$gte = Number(minPrice);
            if (maxPrice !== undefined) filter.pricePerNight.$lte = Number(maxPrice);
        }

        let query = Room.find(filter).sort({ roomNumber: 1 });

        if (page !== undefined || limit !== undefined) {
            const pageNum = Math.max(1, Number(page) || 1);
            const limitNum = Math.min(100, Math.max(1, Number(limit) || 20));
            query = query.skip((pageNum - 1) * limitNum).limit(limitNum);
        }

        const [rooms, totalRooms] = await Promise.all([
            query,
            Room.countDocuments(filter),
        ]);

        res.status(200).json({
            success: true,
            totalRooms,
            rooms,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

// ==================================
// 3. CHECK ROOM AVAILABILITY BY DATE RANGE
// ==================================
export const checkRoomAvailability = async (req, res) => {
    try {
        const { checkInDate, checkOutDate, roomType, guests } = req.query;

        if (!checkInDate || !checkOutDate) {
            return res.status(400).json({
                success: false,
                message: "checkInDate and checkOutDate query parameters are required.",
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

        const conflictingRoomIds = await Booking.distinct("room", {
            bookingStatus: { $nin: ["Cancelled", "Checked-Out"] },
            checkInDate: { $lt: checkOut },
            checkOutDate: { $gt: checkIn },
        });

        const roomFilter = {
            _id: { $nin: conflictingRoomIds },
            status: { $ne: "Maintenance" },
        };

        if (roomType) roomFilter.roomType = roomType;
        if (guests) roomFilter.capacity = { $gte: Number(guests) };

        const availableRooms = await Room.find(roomFilter).sort({ pricePerNight: 1 });

        res.status(200).json({
            success: true,
            totalAvailable: availableRooms.length,
            checkInDate: checkIn,
            checkOutDate: checkOut,
            rooms: availableRooms,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

// ==================================
// 4. GET SINGLE ROOM
// ==================================
export const getRoomById = async (req, res) => {
    try {
        const room = await Room.findById(req.params.id);

        if (!room) {
            return res.status(404).json({
                success: false,
                message: "Room not found!",
            });
        }

        res.status(200).json({
            success: true,
            room,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

// ==================================
// 5. UPDATE ROOM
// ==================================
export const updateRoom = async (req, res) => {
    try {
        const room = await Room.findByIdAndUpdate(
            req.params.id,
            { $set: pickFields(req.body, ROOM_ALLOWED_FIELDS) },
            {
                returnDocument: "after",
                runValidators: true,
            }
        );

        if (!room) {
            return res.status(404).json({
                success: false,
                message: "Room not found!",
            });
        }

        res.status(200).json({
            success: true,
            message: "Room updated successfully!",
            room,
        });
    } catch (error) {
        res.status(400).json({
            success: false,
            message: error.message,
        });
    }
};

// ==================================
// 6. REAL-TIME ROOM STATUS UPDATE (STAFF / RECEPTION / ADMIN)
// ==================================
export const updateRoomStatus = async (req, res) => {
    try {
        const { status, title, description, category, priority } = req.body;
        const allowedStatuses = [
            "Available",
            "Occupied",
            "Reserved",
            "Cleaning",
            "Maintenance",
        ];

        if (!allowedStatuses.includes(status)) {
            return res.status(400).json({
                success: false,
                message: `Invalid room status. Allowed: ${allowedStatuses.join(", ")}.`,
            });
        }

        const room = await Room.findById(req.params.id);
        if (!room) {
            return res.status(404).json({
                success: false,
                message: "Room not found!",
            });
        }

        const previousStatus = room.status;
        room.status = status;
        await room.save();

        // Flagging a room for maintenance opens a maintenance ticket so the
        // maintenance board (and its reporting) always reflects the room state.
        // When the room comes back into service, open tickets for it are closed.
        if (status === "Maintenance") {
            const openTicket = await Maintenance.findOne({
                room: room._id,
                status: { $nin: ["Resolved", "Closed"] },
            });

            if (openTicket) {
                if (title) openTicket.title = title.trim();
                if (description) openTicket.description = description.trim();
                if (category) openTicket.category = category;
                if (priority) openTicket.priority = priority;
                await openTicket.save();
            } else {
                await Maintenance.create({
                    room: room._id,
                    reportedBy: req.user.id,
                    title:
                        (title || "").trim() ||
                        `${category || "Other"} maintenance required`,
                    description:
                        (description || "").trim() ||
                        `Room ${room.roomNumber} (${room.roomType}) was marked for maintenance from the room inventory.`,
                    category: category || "Other",
                    priority: priority || "Medium",
                    status: "Pending",
                });
            }
        }

        if (previousStatus === "Maintenance" && status !== "Maintenance") {
            await Maintenance.updateMany(
                { room: room._id, status: { $nin: ["Resolved", "Closed"] } },
                {
                    $set: {
                        status: "Resolved",
                        resolvedAt: new Date(),
                        resolutionNotes: `Room ${room.roomNumber} returned to service (${status}).`,
                    },
                },
            );
        }

        if (status === "Maintenance" || status === "Available") {
            await notifyRoles({
                roles: ["admin", "manager", "receptionist"],
                title: `Room ${room.roomNumber} Status Updated`,
                message: `Room ${room.roomNumber} (${room.roomType}) is now ${status}.`,
                type: "General",
                relatedModel: "Room",
                relatedId: room._id,
                createdBy: req.user?.id || null,
            });
        }

        res.status(200).json({
            success: true,
            message: `Room status updated to ${status}!`,
            room,
        });
    } catch (error) {
        res.status(400).json({
            success: false,
            message: error.message,
        });
    }
};

// ==================================
// 7. DELETE ROOM
// ==================================
export const deleteRoom = async (req, res) => {
    try {
        const room = await Room.findByIdAndDelete(req.params.id);

        if (!room) {
            return res.status(404).json({
                success: false,
                message: "Room not found!",
            });
        }

        res.status(200).json({
            success: true,
            message: "Room deleted successfully!",
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};
