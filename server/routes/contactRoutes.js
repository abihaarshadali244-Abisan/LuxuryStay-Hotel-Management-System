import express from "express";
import { createContact, getContacts, updateContactStatus } from "../controllers/contactController.js";
import authMiddleware from "../middleware/authMiddleware.js";
import { authorizeRoles } from "../middleware/adminMiddleware.js";

const router = express.Router();

router.post("/", createContact);

router.use(authMiddleware);
router.use(authorizeRoles("admin", "manager", "receptionist"));
router.get("/", getContacts);
router.patch("/:id/status", updateContactStatus);

export default router;
