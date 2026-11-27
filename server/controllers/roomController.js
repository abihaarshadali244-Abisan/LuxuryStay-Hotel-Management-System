import Room from "../models/Room.js";

// ==================================
// 1. ADD NEW ROOM
// ==================================
export const createRoom = async (req, res) => {
    try {
        const room = await Room.create(req.body);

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
// 2. GET ALL ROOMS
// ==================================
export const getAllRooms = async (req, res) => {
    try {
        const rooms = await Room.find();

        res.status(200).json({
            success: true,
            totalRooms: rooms.length,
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
// 3. GET SINGLE ROOM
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
// 4. UPDATE ROOM
// ==================================
export const updateRoom = async (req, res) => {
    try {
        const room = await Room.findByIdAndUpdate(
            req.params.id,
            req.body,
            {
                new: true,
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
// 5. DELETE ROOM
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