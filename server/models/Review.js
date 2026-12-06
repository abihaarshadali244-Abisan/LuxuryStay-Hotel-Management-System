import mongoose from "mongoose";

const reviewSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    room: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Room",
      default: null,
    },

    booking: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Booking",
      default: null,
    },

    // room type selected by the reviewer (works without a linked room record)
    roomType: {
      type: String,
      enum: ["Standard", "Deluxe", "Suite", "Luxury", "Presidential", ""],
      default: "",
    },

    rating: {
      type: Number,
      required: true,
      min: 1,
      max: 5,
    },

    comment: {
      type: String,
      required: true,
      trim: true,
    },

    category: {
      type: String,
      enum: ["Room", "Hotel", "Service", "Staff"],
      default: "Hotel",
    },

    // reviewer contact details (captured at review time)
    phone: {
      type: String,
      default: "",
      trim: true,
    },

    // how many people stayed
    numberOfGuests: {
      type: Number,
      default: 1,
      min: 1,
    },

    // stay dates (from booking if available)
    checkInDate: {
      type: Date,
      default: null,
    },

    checkOutDate: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

reviewSchema.index({ room: 1, rating: -1 });
reviewSchema.index({ user: 1, createdAt: -1 });

const Review = mongoose.model("Review", reviewSchema);

export default Review;
