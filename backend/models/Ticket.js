import mongoose from "mongoose";

const historyEntrySchema = new mongoose.Schema(
  {
    action: { type: String, required: true },
    note: { type: String, default: "" },
    changedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    changedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const aiAnalysisSchema = new mongoose.Schema(
  {
    category: {
      type: String,
      enum: ["Technical", "Billing", "Account", "Network", "Other"],
    },
    priority: {
      type: String,
      enum: ["Low", "Medium", "High", "Critical"],
    },
    sentiment: {
      type: String,
      enum: ["Positive", "Neutral", "Negative"],
    },
    summary: { type: String, default: "" },
    reason: { type: String, default: "" },
    analyzedAt: { type: Date },
  },
  { _id: false }
);

const ticketSchema = new mongoose.Schema(
  {
    ticketId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    title: {
      type: String,
      required: [true, "Title is required"],
      trim: true,
      minlength: [5, "Title must be at least 5 characters"],
      maxlength: [160, "Title cannot exceed 160 characters"],
    },
    description: {
      type: String,
      required: [true, "Description is required"],
      trim: true,
      minlength: [20, "Description must be at least 20 characters"],
    },
    category: {
      type: String,
      enum: ["Technical", "Billing", "Account", "Network", "Other"],
      default: "Other",
    },
    priority: {
      type: String,
      enum: ["Low", "Medium", "High", "Critical"],
      default: "Medium",
    },
    status: {
      type: String,
      enum: ["Open", "In Progress", "Resolved", "Closed"],
      default: "Open",
    },
    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    assignedTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    aiAnalysis: {
      type: aiAnalysisSchema,
      default: undefined,
    },
    history: {
      type: [historyEntrySchema],
      default: [],
    },
  },
  { timestamps: true }
);

ticketSchema.index({ customer: 1, createdAt: -1 });
ticketSchema.index({ status: 1, priority: 1, category: 1 });
ticketSchema.index({ assignedTo: 1, status: 1 });

export default mongoose.model("Ticket", ticketSchema);
