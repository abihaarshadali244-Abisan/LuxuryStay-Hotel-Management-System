import express from "express";

import {
    createInvoice,
    getAllInvoices,
    getInvoiceById,
    updateInvoicePayment,
    cancelInvoice,
    emailInvoice,
    printInvoice,
} from "../controllers/invoiceController.js";

import authMiddleware from "../middleware/authMiddleware.js";
import { authorizeRoles } from "../middleware/adminMiddleware.js";
import { validateObjectId } from "../middleware/validateMiddleware.js";

const router = express.Router();

const billingStaff = authorizeRoles("admin", "manager", "receptionist");

// Create invoice (Admin / Manager / Receptionist)
router.post("/", authMiddleware, billingStaff, createInvoice);

// Get all invoices (Staff gets all; Guest gets own)
router.get("/", authMiddleware, getAllInvoices);

// Get single invoice
router.get("/:id", authMiddleware, validateObjectId(), getInvoiceById);

// Update invoice payment (Admin / Manager / Receptionist)
router.put("/:id/payment", authMiddleware, billingStaff, validateObjectId(), updateInvoicePayment);

// Cancel invoice (Admin / Manager)
router.put(
    "/:id/cancel",
    authMiddleware,
    authorizeRoles("admin", "manager"),
    validateObjectId(),
    cancelInvoice
);

// Send Invoice Email (Admin / Manager / Receptionist)
router.post("/:id/email", authMiddleware, billingStaff, validateObjectId(), emailInvoice);

// Print / Download Invoice PDF
router.get("/:id/print", authMiddleware, validateObjectId(), printInvoice);

export default router;
