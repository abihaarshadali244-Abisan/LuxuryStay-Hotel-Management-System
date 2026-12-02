
// ========================================
// LUXURYSTAY - USER MODEL
// ========================================

import mongoose from "mongoose";
import bcrypt from "bcryptjs";

// User Schema
const userSchema = new mongoose.Schema(
    {
        fullName: {
            type: String,
            required: [true, "Full name is required"],
            trim: true,
        },

        email: {
            type: String,
            required: [true, "Email is required"],
            unique: true,
            lowercase: true,
            trim: true,
        },

        password: {
            type: String,
            required: [true, "Password is required"],
            minlength: 8,
            select: false,
        },

        phone: {
            type: String,
            default: "",
        },

        address: {
            type: String,
            default: "",
            trim: true,
        },

        nationality: {
            type: String,
            default: "",
            trim: true,
        },

        idNumber: {
            type: String,
            default: "",
            trim: true,
        },

        role: {
            type: String,
            enum: [
                "admin",
                "manager",
                "receptionist",
                "staff",
                "guest",
            ],
            default: "guest",
        },

        status: {
            type: String,
            enum: ["active", "inactive", "suspended"],
            default: "active",
        },

        avatar: {
            type: String,
            default: "",
        },

        // ========================================
        // GUEST PREFERENCES
        // ========================================

        preferences: {
            bedType: {
                type: String,
                enum: [
                    "Single",
                    "Double",
                    "Queen",
                    "King",
                    "Twin",
                    "No Preference",
                ],
                default: "No Preference",
            },

            foodPreferences: {
                type: [String],
                default: [],
            },

            smokingPreference: {
                type: String,
                enum: [
                    "Smoking",
                    "Non-Smoking",
                    "No Preference",
                ],
                default: "No Preference",
            },

            accessibilityRequirements: {
                type: String,
                default: "",
            },

            specialRequests: {
                type: String,
                default: "",
            },

            roomTemperature: {
                type: Number,
                default: null,
                min: 16,
                max: 30,
            },
        },

        // ========================================
        // GDPR PRIVACY & USER CONSENT
        // ========================================

        gdprConsent: {
            type: Boolean,
            default: false,
        },

        consentUpdatedAt: {
            type: Date,
            default: null,
        },

        dataProcessingPurposes: {
            marketing: {
                type: Boolean,
                default: false,
            },
            analytics: {
                type: Boolean,
                default: false,
            },
            thirdPartySharing: {
                type: Boolean,
                default: false,
            },
        },

        tokenVersion: {
            type: Number,
            default: 0,
        },

        lastLogin: {
            type: Date,
            default: null,
        },
    },
    {
        timestamps: true,
    }
);

// ========================================
// HASH PASSWORD BEFORE SAVING
// ========================================

userSchema.pre("save", async function () {
    if (!this.isModified("password")) {
        return;
    }

    this.password = await bcrypt.hash(this.password, 10);
});

// ========================================
// COMPARE PASSWORD
// ========================================

userSchema.methods.comparePassword = async function (enteredPassword) {
    return bcrypt.compare(enteredPassword, this.password);
};

// ========================================
// HIDE PASSWORD FROM RESPONSE
// ========================================

userSchema.set("toJSON", {
    transform: function (doc, ret) {
        delete ret.password;
        delete ret.__v;
        return ret;
    },
});

// ========================================
// CREATE USER MODEL
// ========================================

const User = mongoose.model("User", userSchema);

export default User;
