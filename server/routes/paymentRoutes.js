import express from "express";

import {
    createPayment,
    getAllPayments,
    getPaymentById,
} from "../controllers/paymentController.js";

import protect from "../middleware/authMiddleware.js";

const router = express.Router();

router.post("/", protect, createPayment);
router.get("/", protect, getAllPayments);
router.get("/:id", protect, getPaymentById);

export default router;