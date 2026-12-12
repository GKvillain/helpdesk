import express from "express";

import {
  getAllTickets,
  getTicketById,
  createTicket,
  updateTicket,
  cancelTicket,
} from "../controllers/ticketController.js";
import { authMiddleware } from "../middlewares/authMiddleware.js";
import { authorize } from "../middlewares/roleMiddleware.js";

const router = express.Router();

router.use(authMiddleware);

router.get("/", getAllTickets);
router.get("/:id", getTicketById);
router.post("/", authorize("EMPLOYEE"), createTicket);
router.patch("/:id", authorize("IT_SUPPORT", "ADMIN"), updateTicket);
router.patch("/:id/cancel", cancelTicket);
export default router;
