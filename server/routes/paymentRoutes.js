import express from "express";

import {
    createPayment,
    getAllPayments,
    getPaymentById,
    refundPayment,
} from "../controllers/paymentController.js";

import protect from "../middleware/authMiddleware.js";
import { authorizeRoles } from "../middleware/adminMiddleware.js";
import { validateObjectId } from "../middleware/validateMiddleware.js";

const router = express.Router();

router.post("/", protect, createPayment);
router.get("/", protect, getAllPayments);
router.get("/:id", protect, validateObjectId(), getPaymentById);
router.patch(
    "/:id/refund",
    protect,
    authorizeRoles("admin", "manager"),
    validateObjectId(),
    refundPayment
);

export default router;
