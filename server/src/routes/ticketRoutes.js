import express from "express";

import { authMiddleware } from "../middlewares/authMiddleware.js";
import { authorize } from "../middlewares/authorizeMiddleware.js";
import { validate } from "../middlewares/validateMiddleware.js";

import {
  createTicketSchema,
  updateTicketSchema,
  updateStatusSchema,
  assignTicketSchema,
} from "../schemas/ticket.schema.js";

import {
  createTicket,
  getTickets,
  getTicketById,
  updateTicket,
  cancelTicket,
  updateTicketStatus,
  assignTicket,
} from "../controllers/ticketController.js";

const router = express.Router();

// Authentication required
router.use(authMiddleware);

// Create
router.post(
  "/",
  authorize("EMPLOYEE"),
  validate(createTicketSchema),
  createTicket,
);

// Read
router.get("/", getTickets);
router.get("/:id", getTicketById);

// Update ticket information
router.patch("/:id", validate(updateTicketSchema), updateTicket);

// Cancel ticket
router.patch("/:id/cancel", cancelTicket);

// Update status
router.patch(
  "/:id/status",
  authorize("IT_SUPPORT", "ADMIN"),
  validate(updateStatusSchema),
  updateTicketStatus,
);

// Assign ticket
router.patch(
  "/:id/assign",
  authorize("ADMIN"),
  validate(assignTicketSchema),
  assignTicket,
);

export default router;
