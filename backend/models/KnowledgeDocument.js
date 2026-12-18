import mongoose from "mongoose";

const knowledgeDocumentSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Document title is required"],
      trim: true,
      maxlength: [160, "Title cannot exceed 160 characters"],
    },
    originalFileName: {
      type: String,
      required: true,
      trim: true,
    },
    mimeType: {
      type: String,
      required: true,
    },
    fileSize: {
      type: Number,
      required: true,
    },
    uploadedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    totalChunks: {
      type: Number,
      default: 0,
    },
    status: {
      type: String,
      enum: ["processing", "ready", "failed"],
      default: "processing",
    },
    errorMessage: {
      type: String,
      default: "",
    },
  },
  { timestamps: true }
);

knowledgeDocumentSchema.index({ createdAt: -1 });
knowledgeDocumentSchema.index({ status: 1 });

export default mongoose.model("KnowledgeDocument", knowledgeDocumentSchema);
