import KnowledgeDocument from "../models/KnowledgeDocument.js";
import KnowledgeChunk from "../models/KnowledgeChunk.js";
import { chunkText } from "../utils/textChunker.js";
import {
  extractTextFromFile,
  generateEmbedding,
  answerQuestionWithRAG,
} from "../services/ragService.js";

// @desc    Upload, extract, chunk, embed, and index a knowledge base document
// @route   POST /api/knowledge/documents
// @access  Private (agent, admin)
export const uploadDocument = async (req, res, next) => {
  let docRecord = null;

  try {
    if (!req.file) {
      return res.status(400).json({ message: "Please upload a PDF, TXT, or MD file (field name: file)" });
    }

    const title = req.body.title?.trim() || req.file.originalname.replace(/\.[^/.]+$/, "");

    docRecord = await KnowledgeDocument.create({
      title,
      originalFileName: req.file.originalname,
      mimeType: req.file.mimetype,
      fileSize: req.file.size,
      uploadedBy: req.user._id,
      status: "processing",
    });

    const extractedText = await extractTextFromFile(req.file);
    const chunks = chunkText(extractedText, { chunkSize: 220, overlap: 40 });

    if (chunks.length === 0) {
      docRecord.status = "failed";
      docRecord.errorMessage = "No readable text could be extracted from this file.";
      await docRecord.save();
      return res.status(400).json({ message: docRecord.errorMessage });
    }

    const chunkDocs = [];
    for (let i = 0; i < chunks.length; i++) {
      const embedding = await generateEmbedding(chunks[i]);
      chunkDocs.push({
        document: docRecord._id,
        sourceTitle: title,
        chunkIndex: i,
        content: chunks[i],
        embedding,
      });
    }

    await KnowledgeChunk.insertMany(chunkDocs);

    docRecord.totalChunks = chunkDocs.length;
    docRecord.status = "ready";
    await docRecord.save();

    res.status(201).json({
      message: "Knowledge document uploaded and indexed successfully",
      document: docRecord,
    });
  } catch (err) {
    if (docRecord) {
      docRecord.status = "failed";
      docRecord.errorMessage = err.message || "Indexing failed";
      await docRecord.save().catch(() => {});
    }
    next(err);
  }
};

// @desc    List all knowledge base documents
// @route   GET /api/knowledge/documents
// @access  Private
export const listDocuments = async (req, res, next) => {
  try {
    const documents = await KnowledgeDocument.find()
      .populate("uploadedBy", "name email role")
      .sort({ createdAt: -1 });

    res.status(200).json(documents);
  } catch (err) {
    next(err);
  }
};

// @desc    Delete a knowledge base document and all of its chunks
// @route   DELETE /api/knowledge/documents/:id
// @access  Private (agent, admin)
export const deleteDocument = async (req, res, next) => {
  try {
    const doc = await KnowledgeDocument.findById(req.params.id);
    if (!doc) {
      return res.status(404).json({ message: "Knowledge document not found" });
    }

    await KnowledgeChunk.deleteMany({ document: doc._id });
    await doc.deleteOne();

    res.status(200).json({
      message: "Knowledge document and its indexed chunks deleted successfully",
      documentId: doc._id,
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Ask the RAG Knowledge Base assistant a question
// @route   POST /api/knowledge/ask
// @access  Private
export const askKnowledgeBase = async (req, res, next) => {
  try {
    const { question, topK } = req.body;

    if (!question || !question.trim()) {
      return res.status(400).json({ message: "Question is required" });
    }

    const limit = Math.min(Math.max(Number(topK) || 4, 1), 8);
    const result = await answerQuestionWithRAG(question.trim(), limit);

    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
};
