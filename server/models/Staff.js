
import mongoose from "mongoose";

const staffSchema = new mongoose.Schema(
    {
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            default: null,
            unique: true,
            sparse: true,
        },

        fullName: {
            type: String,
            required: [true, "Staff name is required"],
            trim: true,
        },

        email: {
            type: String,
            required: [true, "Email is required"],
            unique: true,
            lowercase: true,
            trim: true,
        },

        phone: {
            type: String,
            required: [true, "Phone number is required"],
        },

        position: {
            type: String,
            required: [true, "Position is required"],
        },

        teamName: {
            type: String,
            default: "",
            trim: true,
        },

        department: {
            type: String,
            enum: [
                "Reception",
                "Housekeeping",
                "Kitchen",
                "Security",
                "Management",
                "Maintenance",
                "Spa",
                "Kids Area",
                "Gym",
            ],
            required: true,
        },

        salary: {
            type: Number,
            required: true,
            min: 0,
        },

        joiningDate: {
            type: Date,
            default: Date.now,
        },

        status: {
            type: String,
            enum: ["Active", "Inactive"],
            default: "Active",
        },

        availability: {
            type: String,
            enum: ["Available", "Not Available"],
            default: "Not Available",
        },

        availabilityUpdatedAt: {
            type: Date,
            default: Date.now,
        },

        address: {
            type: String,
            default: "",
        },
    },
    { timestamps: true }
);

const Staff = mongoose.model("Staff", staffSchema);

export default Staff;
