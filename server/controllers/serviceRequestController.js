// ========================================
// LUXURYSTAY - SERVICE REQUEST CONTROLLER
// ========================================

import ServiceRequest from "../models/ServiceRequest.js";
import Booking from "../models/Booking.js";
import Service from "../models/Service.js";
import { notifyRoles, notifyUser } from "../utils/notificationHelper.js";

const STAFF_ROLES = ["admin", "manager", "receptionist", "staff"];

// ========================================
// CREATE SERVICE REQUEST (GUEST)
// ========================================

export const createServiceRequest = async (req, res) => {
    try {
        const { bookingId, serviceId, quantity, specialInstructions } = req.body;

        if (!bookingId || !serviceId) {
            return res.status(400).json({
                success: false,
                message: "Booking ID and Service ID are required.",
            });
        }

        const booking = await Booking.findById(bookingId);

        if (!booking) {
            return res.status(404).json({
                success: false,
                message: "Booking not found.",
            });
        }

        if (
            !STAFF_ROLES.includes(req.user.role) &&
            booking.guest.toString() !== req.user.id
        ) {
            return res.status(403).json({
                success: false,
                message: "You can only request services for your own booking.",
            });
        }

        if (
            booking.bookingStatus !== "Confirmed" &&
            booking.bookingStatus !== "Checked-In"
        ) {
            return res.status(400).json({
                success: false,
                message: "Services can only be requested for confirmed or checked-in bookings.",
            });
        }

        const service = await Service.findById(serviceId);

        if (!service) {
            return res.status(404).json({
                success: false,
                message: "Service not found.",
            });
        }

        if (service.availability !== "Available") {
            return res.status(400).json({
                success: false,
                message: "This service is currently unavailable.",
            });
        }

        const requestedQuantity = Number(quantity) || 1;

        if (!Number.isInteger(requestedQuantity) || requestedQuantity < 1) {
            return res.status(400).json({
                success: false,
                message: "Quantity must be a positive whole number.",
            });
        }

        const totalPrice = service.price * requestedQuantity;

        const serviceRequest = await ServiceRequest.create({
            guest: booking.guest,
            booking: booking._id,
            room: booking.room,
            service: service._id,
            quantity: requestedQuantity,
            totalPrice,
            specialInstructions,
        });

        await notifyRoles({
            roles: ["admin", "manager", "receptionist", "staff"],
            title: "New Guest Service Request",
            message: `${service.serviceName} (x${requestedQuantity}) requested for Booking #${booking._id}.`,
            type: "ServiceRequest",
            relatedModel: "ServiceRequest",
            relatedId: serviceRequest._id,
            createdBy: req.user.id,
        });

        const populatedRequest = await ServiceRequest.findById(serviceRequest._id)
            .populate("guest", "fullName email")
            .populate("booking")
            .populate("room", "roomNumber roomType")
            .populate("service", "serviceName category price")
            .populate("assignedStaff");

        res.status(201).json({
            success: true,
            message: "Service request created successfully!",
            serviceRequest: populatedRequest,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

// ========================================
// GET ALL SERVICE REQUESTS
// ========================================

export const getAllServiceRequests = async (req, res) => {
    try {
        const filter = {};

        if (!STAFF_ROLES.includes(req.user.role)) {
            filter.guest = req.user.id;
        }
        if (req.query.status) filter.status = req.query.status;
        if (req.query.booking) filter.booking = req.query.booking;

        const requests = await ServiceRequest.find(filter)
            .populate("guest", "fullName email")
            .populate("booking")
            .populate("room", "roomNumber roomType")
            .populate("service", "serviceName category price")
            .populate("assignedStaff")
            .sort({ createdAt: -1 });

        res.status(200).json({
            success: true,
            totalRequests: requests.length,
            serviceRequests: requests,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

// ========================================
// GET SINGLE SERVICE REQUEST
// ========================================

export const getServiceRequestById = async (req, res) => {
    try {
        const request = await ServiceRequest.findById(req.params.id)
            .populate("guest", "fullName email")
            .populate("booking")
            .populate("room", "roomNumber roomType")
            .populate("service", "serviceName category price")
            .populate("assignedStaff");

        if (!request) {
            return res.status(404).json({
                success: false,
                message: "Service request not found.",
            });
        }

        if (
            !STAFF_ROLES.includes(req.user.role) &&
            request.guest?._id?.toString() !== req.user.id
        ) {
            return res.status(403).json({
                success: false,
                message: "Access denied. You can only view your own service requests.",
            });
        }

        res.status(200).json({
            success: true,
            serviceRequest: request,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

// ========================================
// UPDATE SERVICE REQUEST STATUS (STAFF / ADMIN)
// ========================================

export const updateServiceRequestStatus = async (req, res) => {
    try {
        const { status, assignedStaff, specialInstructions } = req.body;

        const allowedStatuses = [
            "Pending",
            "Approved",
            "In Progress",
            "Completed",
            "Rejected",
            "Cancelled",
        ];

        if (!allowedStatuses.includes(status)) {
            return res.status(400).json({
                success: false,
                message: "Invalid service request status.",
            });
        }

        const request = await ServiceRequest.findById(req.params.id);

        if (!request) {
            return res.status(404).json({
                success: false,
                message: "Service request not found.",
            });
        }

        if (request.status === "Completed" || request.status === "Cancelled") {
            return res.status(400).json({
                success: false,
                message: "This service request can no longer be updated.",
            });
        }

        request.status = status;

        if (assignedStaff !== undefined) {
            request.assignedStaff = assignedStaff || null;
        }

        if (specialInstructions !== undefined) {
            request.specialInstructions = specialInstructions;
        }

        if (status === "Completed") {
            request.completedAt = new Date();
        }

        await request.save();

        await notifyUser({
            recipient: request.guest,
            title: "Service Request Update",
            message: `Your service request #${request._id} status is now ${status}.`,
            type: "ServiceRequest",
            relatedModel: "ServiceRequest",
            relatedId: request._id,
            createdBy: req.user.id,
        });

        const updatedRequest = await ServiceRequest.findById(request._id)
            .populate("guest", "fullName email")
            .populate("booking")
            .populate("room", "roomNumber roomType")
            .populate("service", "serviceName category price")
            .populate("assignedStaff");

        res.status(200).json({
            success: true,
            message: "Service request updated successfully!",
            serviceRequest: updatedRequest,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

// ========================================
// CANCEL SERVICE REQUEST (GUEST)
// ========================================

export const cancelServiceRequest = async (req, res) => {
    try {
        const request = await ServiceRequest.findById(req.params.id);

        if (!request) {
            return res.status(404).json({
                success: false,
                message: "Service request not found.",
            });
        }

        if (
            !STAFF_ROLES.includes(req.user.role) &&
            request.guest.toString() !== req.user.id
        ) {
            return res.status(403).json({
                success: false,
                message: "You can only cancel your own service requests.",
            });
        }

        if (request.status === "Completed") {
            return res.status(400).json({
                success: false,
                message: "Completed requests cannot be cancelled.",
            });
        }

        if (request.status === "Cancelled" || request.status === "Rejected") {
            return res.status(400).json({
                success: false,
                message: "This request is already cancelled or rejected.",
            });
        }

        request.status = "Cancelled";

        await request.save();

        res.status(200).json({
            success: true,
            message: "Service request cancelled successfully!",
            serviceRequest: request,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};
