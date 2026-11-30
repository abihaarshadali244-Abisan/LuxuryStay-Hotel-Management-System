
import express from "express";

import {
    createInvoice,
    getAllInvoices,
    getInvoiceById,
    updateInvoicePayment,
    cancelInvoice,
} from "../controllers/invoiceController.js";

import authMiddleware from "../middleware/authMiddleware.js";
import adminMiddleware from "../middleware/adminMiddleware.js";

const router = express.Router();

// Create invoice (Admin only)
router.post("/", authMiddleware, adminMiddleware, createInvoice);

// Get all invoices (Logged-in users)
router.get("/", authMiddleware, getAllInvoices);

// Get single invoice
router.get("/:id", authMiddleware, getInvoiceById);

// Update invoice payment (Admin only)
router.put("/:id/payment", authMiddleware, adminMiddleware, updateInvoicePayment);

// Cancel invoice (Admin only)
router.put("/:id/cancel", authMiddleware, adminMiddleware, cancelInvoice);

export default router;
