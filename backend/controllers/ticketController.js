import mongoose from "mongoose";
import Ticket from "../models/Ticket.js";
import TicketMessage from "../models/TicketMessage.js";
import User from "../models/User.js";
import generateTicketId from "../utils/generateTicketId.js";
import { classifyTicket, isAIConfigured } from "../services/aiService.js";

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

// @desc    Get dashboard ticket statistics
// @route   GET /api/tickets/stats
// @access  Private (scoped by role)
export const getTicketStats = async (req, res, next) => {
  try {
    const matchStage = isStaff(req.user) ? {} : { customer: req.user._id };

    const [statusCounts, priorityCounts, categoryCounts, total] = await Promise.all([
      Ticket.aggregate([
        { $match: matchStage },
        { $group: { _id: "$status", count: { $sum: 1 } } },
      ]),
      Ticket.aggregate([
        { $match: matchStage },
        { $group: { _id: "$priority", count: { $sum: 1 } } },
      ]),
      Ticket.aggregate([
        { $match: matchStage },
        { $group: { _id: "$category", count: { $sum: 1 } } },
      ]),
      Ticket.countDocuments(matchStage),
    ]);

    const toMap = (arr) =>
      arr.reduce((acc, item) => {
        acc[item._id] = item.count;
        return acc;
      }, {});

    const statuses = toMap(statusCounts);
    const priorities = toMap(priorityCounts);

    res.status(200).json({
      total,
      open: statuses["Open"] || 0,
      inProgress: statuses["In Progress"] || 0,
      resolved: statuses["Resolved"] || 0,
      closed: statuses["Closed"] || 0,
      highPriority: (priorities["High"] || 0) + (priorities["Critical"] || 0),
      byPriority: priorities,
      byCategory: toMap(categoryCounts),
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Create a new support ticket
// @route   POST /api/tickets
// @access  Private
export const createTicket = async (req, res, next) => {
  try {
    const { title, description, category, priority } = req.body;

    if (!title || !description) {
      return res.status(400).json({ message: "Title and description are required" });
    }

    const allowedPriorities = ["Low", "Medium", "High", "Critical"];
    const ticketPriority =
      isStaff(req.user) && allowedPriorities.includes(priority) ? priority : "Medium";

    const ticket = await Ticket.create({
      ticketId: generateTicketId(),
      title: title.trim(),
      description: description.trim(),
      category: category || "Other",
      priority: ticketPriority,
      customer: req.user._id,
      history: [
        {
          action: "Ticket created",
          note: `Submitted by ${req.user.name}`,
          changedBy: req.user._id,
        },
      ],
    });

    if (isAIConfigured()) {
      try {
        const analysis = await classifyTicket({
          title: ticket.title,
          description: ticket.description,
        });
        ticket.aiAnalysis = analysis;

        if (!isStaff(req.user)) {
          ticket.priority = analysis.priority;
          if (!category || category === "Other") {
            ticket.category = analysis.category;
          }
        }

        ticket.history.push({
          action: "AI auto-classification completed",
          note: `Suggested ${analysis.category} / ${analysis.priority} / ${analysis.sentiment}`,
          changedBy: req.user._id,
        });

        await ticket.save();
      } catch (aiErr) {
        console.warn("AI auto-classification skipped:", aiErr.message);
      }
    }

    await ticket.populate("customer", "name email role");

    res.status(201).json(ticket);
  } catch (err) {
    next(err);
  }
};

// @desc    Get tickets with search and filters
// @route   GET /api/tickets
// @access  Private (customer: own tickets, agent/admin: all tickets)
export const getTickets = async (req, res, next) => {
  try {
    const { search, category, priority, status } = req.query;
    const filter = {};

    if (!isStaff(req.user)) {
      filter.customer = req.user._id;
    }

    if (category && category !== "All") filter.category = category;
    if (priority && priority !== "All") filter.priority = priority;
    if (status && status !== "All") filter.status = status;

    if (search && search.trim()) {
      const regex = new RegExp(search.trim(), "i");
      filter.$or = [{ title: regex }, { ticketId: regex }, { description: regex }];
    }

    const tickets = await Ticket.find(filter)
      .populate("customer", "name email role")
      .populate("assignedTo", "name email role")
      .sort({ createdAt: -1 });

    res.status(200).json(tickets);
  } catch (err) {
    next(err);
  }
};

// @desc    Get single ticket with messages
// @route   GET /api/tickets/:id
// @access  Private (owner or agent/admin)
export const getTicketById = async (req, res, next) => {
  try {
    const ticket = await findTicketByIdOrCode(req.params.id);

    if (!ticket) {
      return res.status(404).json({ message: "Ticket not found" });
    }

    if (!canAccessTicket(ticket, req.user)) {
      return res.status(403).json({ message: "Forbidden: you can only view your own tickets" });
    }

    await ticket.populate([
      { path: "customer", select: "name email role" },
      { path: "assignedTo", select: "name email role" },
      { path: "history.changedBy", select: "name role" },
    ]);

    const messages = await TicketMessage.find({ ticket: ticket._id })
      .populate("sender", "name email role")
      .sort({ createdAt: 1 });

    res.status(200).json({ ...ticket.toObject(), messages });
  } catch (err) {
    next(err);
  }
};

// @desc    Update ticket category, priority, status, or assignment
// @route   PATCH /api/tickets/:id
// @access  Private (agent, admin)
export const updateTicket = async (req, res, next) => {
  try {
    const ticket = await findTicketByIdOrCode(req.params.id);

    if (!ticket) {
      return res.status(404).json({ message: "Ticket not found" });
    }

    const { status, priority, category, assignedTo } = req.body;
    const changes = [];

    if (status && status !== ticket.status) {
      changes.push(`Status: ${ticket.status} -> ${status}`);
      ticket.status = status;
    }

    if (priority && priority !== ticket.priority) {
      changes.push(`Priority: ${ticket.priority} -> ${priority}`);
      ticket.priority = priority;
    }

    if (category && category !== ticket.category) {
      changes.push(`Category: ${ticket.category} -> ${category}`);
      ticket.category = category;
    }

    if (assignedTo !== undefined) {
      if (assignedTo === null || assignedTo === "") {
        if (ticket.assignedTo !== null) {
          changes.push("Ticket unassigned");
          ticket.assignedTo = null;
        }
      } else {
        const assignee = await User.findById(assignedTo);
        if (!assignee || !isStaff(assignee)) {
          return res.status(400).json({ message: "Assignee must be a valid agent or admin" });
        }
        if (ticket.assignedTo?.toString() !== assignee._id.toString()) {
          changes.push(`Assigned to ${assignee.name}`);
          ticket.assignedTo = assignee._id;
        }
      }
    }

    if (changes.length === 0) {
      return res.status(400).json({ message: "No valid changes provided" });
    }

    ticket.history.push({
      action: "Ticket updated",
      note: changes.join("; "),
      changedBy: req.user._id,
    });

    await ticket.save();
    await ticket.populate([
      { path: "customer", select: "name email role" },
      { path: "assignedTo", select: "name email role" },
      { path: "history.changedBy", select: "name role" },
    ]);

    res.status(200).json(ticket);
  } catch (err) {
    next(err);
  }
};

// @desc    Reopen a resolved or closed ticket
// @route   PATCH /api/tickets/:id/reopen
// @access  Private (owner or agent/admin)
export const reopenTicket = async (req, res, next) => {
  try {
    const ticket = await findTicketByIdOrCode(req.params.id);

    if (!ticket) {
      return res.status(404).json({ message: "Ticket not found" });
    }

    if (!canAccessTicket(ticket, req.user)) {
      return res.status(403).json({ message: "Forbidden: you can only reopen your own tickets" });
    }

    if (ticket.status !== "Resolved" && ticket.status !== "Closed") {
      return res.status(400).json({ message: "Only resolved or closed tickets can be reopened" });
    }

    const previousStatus = ticket.status;
    ticket.status = "Open";
    ticket.history.push({
      action: "Ticket reopened",
      note: req.body?.reason?.trim() || `Status: ${previousStatus} -> Open`,
      changedBy: req.user._id,
    });

    await ticket.save();
    await ticket.populate([
      { path: "customer", select: "name email role" },
      { path: "assignedTo", select: "name email role" },
    ]);

    res.status(200).json(ticket);
  } catch (err) {
    next(err);
  }
};

// @desc    Delete a ticket and its messages
// @route   DELETE /api/tickets/:id
// @access  Private (agent, admin)
export const deleteTicket = async (req, res, next) => {
  try {
    const ticket = await findTicketByIdOrCode(req.params.id);

    if (!ticket) {
      return res.status(404).json({ message: "Ticket not found" });
    }

    await TicketMessage.deleteMany({ ticket: ticket._id });
    await ticket.deleteOne();

    res.status(200).json({ message: "Ticket deleted successfully", ticketId: ticket.ticketId });
  } catch (err) {
    next(err);
  }
};

// @desc    Get all messages for a ticket
// @route   GET /api/tickets/:id/messages
// @access  Private (owner or agent/admin)
export const getTicketMessages = async (req, res, next) => {
  try {
    const ticket = await findTicketByIdOrCode(req.params.id);

    if (!ticket) {
      return res.status(404).json({ message: "Ticket not found" });
    }

    if (!canAccessTicket(ticket, req.user)) {
      return res.status(403).json({ message: "Forbidden: you cannot view these messages" });
    }

    const messages = await TicketMessage.find({ ticket: ticket._id })
      .populate("sender", "name email role")
      .sort({ createdAt: 1 });

    res.status(200).json(messages);
  } catch (err) {
    next(err);
  }
};

// @desc    Add a reply message to a ticket
// @route   POST /api/tickets/:id/messages
// @access  Private (owner or agent/admin)
export const addTicketMessage = async (req, res, next) => {
  try {
    const { message } = req.body;

    if (!message || !message.trim()) {
      return res.status(400).json({ message: "Message cannot be empty" });
    }

    const ticket = await findTicketByIdOrCode(req.params.id);

    if (!ticket) {
      return res.status(404).json({ message: "Ticket not found" });
    }

    if (!canAccessTicket(ticket, req.user)) {
      return res.status(403).json({ message: "Forbidden: you cannot reply to this ticket" });
    }

    const newMessage = await TicketMessage.create({
      ticket: ticket._id,
      sender: req.user._id,
      senderRole: req.user.role,
      message: message.trim(),
    });

    if (isStaff(req.user) && ticket.status === "Open") {
      ticket.status = "In Progress";
      ticket.history.push({
        action: "Status updated automatically",
        note: "Moved to In Progress after agent response",
        changedBy: req.user._id,
      });
      await ticket.save();
    }

    await newMessage.populate("sender", "name email role");

    res.status(201).json(newMessage);
  } catch (err) {
    next(err);
  }
};
