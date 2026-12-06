import express from "express";

import {
    createInvoice,
    getInvoiceById,
    getInvoicesByGuest,
    getAllInvoices,
    updateInvoicePayment,
} from "../controllers/invoiceController.js";

import authMiddleware from "../middleware/authMiddleware.js";
import adminMiddleware, { authorizeRoles } from "../middleware/adminMiddleware.js";

const router = express.Router();

// Create invoice for a booking (Admin, Manager)
// router.post("/", authMiddleware, adminMiddleware, createInvoice);

 // Get single invoice (Guest can view own, Admin/Manager can view any)
router.get(
    "/:id",
    authMiddleware,
    getInvoiceById
);

// Get invoices by guest (Guest can view own, Admin/Manager can view any)
router.get(
    "/guest/:guestId",
    authMiddleware,
    getInvoicesByGuest
);

// Get all invoices (Admin only)
router.get(
    "/",
    authMiddleware,
    adminMiddleware,
    getAllInvoices
);

// Update invoice payment status (Admin, Manager)
// router.patch("/:id/payment", authMiddleware, adminMiddleware, updateInvoicePaymentStatus);

export default router;