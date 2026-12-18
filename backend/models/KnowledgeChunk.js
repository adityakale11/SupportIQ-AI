import mongoose from "mongoose";

const knowledgeChunkSchema = new mongoose.Schema(
  {
    document: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "KnowledgeDocument",
      required: true,
      index: true,
    },
    sourceTitle: {
      type: String,
      required: true,
      trim: true,
    },
    chunkIndex: {
      type: Number,
      required: true,
    },
    content: {
      type: String,
      required: true,
    },
    embedding: {
      type: [Number],
      required: true,
    },
  },
  { timestamps: true }
);

knowledgeChunkSchema.index({ document: 1, chunkIndex: 1 }, { unique: true });

export default mongoose.model("KnowledgeChunk", knowledgeChunkSchema);
