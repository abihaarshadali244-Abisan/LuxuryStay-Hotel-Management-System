import mongoose from "mongoose";

const roomSchema = new mongoose.Schema(
    {
        roomNumber: {
            type: String,
            required: [true, "Room number is required"],
            unique: true,
            trim: true,
        },

        roomType: {
            type: String,
            required: [true, "Room type is required"],
            enum: ["Standard", "Deluxe", "Suite", "Luxury", "Presidential"],
        },

        pricePerNight: {
            type: Number,
            required: [true, "Room price is required"],
            min: 0,
        },

        capacity: {
            type: Number,
            required: [true, "Room capacity is required"],
            min: 1,
        },

        floor: {
            type: Number,
            required: true,
        },

        description: {
            type: String,
            default: "",
        },

        amenities: {
            type: [String],
            default: [],
        },

        images: {
            type: [String],
            default: [],
        },

        status: {
            type: String,
            enum: ["Available", "Occupied", "Reserved", "Cleaning", "Maintenance"],
            default: "Available",
        },
    },
    {
        timestamps: true,
    }
);

roomSchema.index({ status: 1, roomType: 1 });
roomSchema.index({ pricePerNight: 1 });

const Room = mongoose.model("Room", roomSchema);

export default Room;