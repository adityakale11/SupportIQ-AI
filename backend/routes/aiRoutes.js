import express from "express";
import {
  classifyTicketById,
  suggestReplyForTicket,
  summarizeTicketById,
} from "../controllers/aiController.js";
import { protect, authorizeRoles } from "../middleware/authMiddleware.js";

const router = express.Router();

router.use(protect);

router.post("/classify/:id", classifyTicketById);
router.post("/suggest-reply/:id", authorizeRoles("agent", "admin"), suggestReplyForTicket);
router.post("/summary/:id", summarizeTicketById);

export default router;
