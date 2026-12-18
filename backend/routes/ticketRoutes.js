import express from "express";
import {
  getTicketStats,
  createTicket,
  getTickets,
  getTicketById,
  updateTicket,
  reopenTicket,
  deleteTicket,
  getTicketMessages,
  addTicketMessage,
} from "../controllers/ticketController.js";
import { protect, authorizeRoles } from "../middleware/authMiddleware.js";

const router = express.Router();

// Every ticket endpoint requires a valid JWT
router.use(protect);

// Must be declared before /:id so "stats" is not treated as an ID
router.get("/stats", getTicketStats);

router.route("/").get(getTickets).post(createTicket);

router
  .route("/:id")
  .get(getTicketById)
  .patch(authorizeRoles("agent", "admin"), updateTicket)
  .delete(authorizeRoles("agent", "admin"), deleteTicket);

router.patch("/:id/reopen", reopenTicket);

router.route("/:id/messages").get(getTicketMessages).post(addTicketMessage);

export default router;
