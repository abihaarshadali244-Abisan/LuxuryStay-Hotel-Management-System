import mongoose from "mongoose";

const housekeepingSchema = new mongoose.Schema(
  {
    room: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Room",
      required: true,
    },

    assignedStaff: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Staff",
      default: null,
    },

    taskType: {
      type: String,
      enum: ["Cleaning", "Maintenance", "Inspection"],
      default: "Cleaning",
    },

    status: {
      type: String,
      enum: ["Pending", "In Progress", "Completed"],
      default: "Pending",
    },

    priority: {
      type: String,
      enum: ["Low", "Medium", "High"],
      default: "Medium",
    },

    notes: {
      type: String,
      default: "",
    },

    scheduledDate: {
      type: Date,
      default: Date.now,
    },

    completedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

housekeepingSchema.index({ room: 1, status: 1 });
housekeepingSchema.index({ assignedStaff: 1, status: 1 });

const Housekeeping = mongoose.model(
  "Housekeeping",
  housekeepingSchema
);

export default Housekeeping;