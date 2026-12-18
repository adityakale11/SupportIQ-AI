import mongoose from "mongoose";
import Ticket from "../models/Ticket.js";
import TicketMessage from "../models/TicketMessage.js";
import { classifyTicket, suggestReply, summarizeTicket } from "../services/aiService.js";

const isStaff = (user) => user.role === "agent" || user.role === "admin";

const findTicketByIdOrCode = async (idOrCode) => {
  if (mongoose.Types.ObjectId.isValid(idOrCode)) {
    return Ticket.findById(idOrCode);
  }
  return Ticket.findOne({ ticketId: idOrCode.toUpperCase() });
};

const canAccessTicket = (ticket, user) => {
  return isStaff(user) || ticket.customer.toString() === user._id.toString();
};

// @desc    Run Gemini AI classification on a ticket and save analysis
// @route   POST /api/ai/classify/:id
// @access  Private (owner or agent/admin)
export const classifyTicketById = async (req, res, next) => {
  try {
    const ticket = await findTicketByIdOrCode(req.params.id);
    if (!ticket) {
      return res.status(404).json({ message: "Ticket not found" });
    }

    if (!canAccessTicket(ticket, req.user)) {
      return res.status(403).json({ message: "Forbidden: you cannot access this ticket" });
    }

    const analysis = await classifyTicket({
      title: ticket.title,
      description: ticket.description,
    });

    ticket.aiAnalysis = analysis;
    ticket.history.push({
      action: "AI analysis completed",
      note: `Suggested ${analysis.category} / ${analysis.priority} / ${analysis.sentiment}`,
      changedBy: req.user._id,
    });
    await ticket.save();

    res.status(200).json({
      ticketId: ticket.ticketId,
      aiAnalysis: ticket.aiAnalysis,
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Generate a draft professional response for agent review
// @route   POST /api/ai/suggest-reply/:id
// @access  Private (agent, admin)
export const suggestReplyForTicket = async (req, res, next) => {
  try {
    const ticket = await findTicketByIdOrCode(req.params.id);
    if (!ticket) {
      return res.status(404).json({ message: "Ticket not found" });
    }

    const messages = await TicketMessage.find({ ticket: ticket._id }).sort({ createdAt: 1 });
    const result = await suggestReply({ ticket, messages });

    res.status(200).json({
      ticketId: ticket.ticketId,
      suggestedReply: result.suggestedReply,
      note: "Draft generated for review. Edit and approve before sending to the customer.",
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Generate a concise summary of the ticket and conversation history
// @route   POST /api/ai/summary/:id
// @access  Private (owner or agent/admin)
export const summarizeTicketById = async (req, res, next) => {
  try {
    const ticket = await findTicketByIdOrCode(req.params.id);
    if (!ticket) {
      return res.status(404).json({ message: "Ticket not found" });
    }

    if (!canAccessTicket(ticket, req.user)) {
      return res.status(403).json({ message: "Forbidden: you cannot access this ticket" });
    }

    const messages = await TicketMessage.find({ ticket: ticket._id }).sort({ createdAt: 1 });
    const result = await summarizeTicket({ ticket, messages });

    res.status(200).json({
      ticketId: ticket.ticketId,
      summary: result.summary,
    });
  } catch (err) {
    next(err);
  }
};
