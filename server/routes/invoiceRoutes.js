import express from "express";

import {
    createInvoice,
    getInvoiceById,
    getInvoicesByGuest,
    getAllInvoices,
    updateInvoicePayment,
    printInvoice,
    emailInvoice,
} from "../controllers/invoiceController.js";

import authMiddleware from "../middleware/authMiddleware.js";
import adminMiddleware, { authorizeRoles } from "../middleware/adminMiddleware.js";

const router = express.Router();

// Create invoice for a booking (Admin, Manager)
// router.post("/", authMiddleware, adminMiddleware, createInvoice);

// Download an invoice as a PDF (Guest can download own, staff any)
router.get(
    "/:id/print",
    authMiddleware,
    printInvoice
);

// Email an invoice to the guest (Admin / Manager / Receptionist)
router.post(
    "/:id/email",
    authMiddleware,
    emailInvoice
);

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

// Get all invoices (staff see the whole ledger, guests only their own rows —
// the controller scopes the query by role)
router.get(
    "/",
    authMiddleware,
    getAllInvoices
);

// Update invoice payment status (Admin, Manager)
// router.patch("/:id/payment", authMiddleware, adminMiddleware, updateInvoicePaymentStatus);

export default router;