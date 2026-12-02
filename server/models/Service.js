import mongoose from "mongoose";

const serviceSchema = new mongoose.Schema(
    {
        serviceName: {
            type: String,
            required: [true, "Service name is required"],
            trim: true,
        },

        category: {
            type: String,
            enum: [
                "Room Service",
                "Laundry",
                "Spa",
                "Restaurant",
                "Airport Transfer",
                "Wake-Up Call",
                "Concierge",
                "Other",
            ],
            required: true,
        },

        description: {
            type: String,
            required: true,
        },

        price: {
            type: Number,
            required: [true, "Service price is required"],
            min: 0,
        },

        availability: {
            type: String,
            enum: ["Available", "Unavailable"],
            default: "Available",
        },

        duration: {
            type: String,
            default: "",
        },

        image: {
            type: String,
            default: "",
        },
    },
    { timestamps: true }
);

const Service = mongoose.model("Service", serviceSchema);

export default Service;