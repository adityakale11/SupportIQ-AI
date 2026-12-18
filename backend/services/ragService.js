import path from "path";
import { GoogleGenAI } from "@google/genai";
import { PDFParse } from "pdf-parse";
import KnowledgeChunk from "../models/KnowledgeChunk.js";
import { cosineSimilarity } from "../utils/cosineSimilarity.js";

const getClient = () => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || !apiKey.trim()) {
    const err = new Error(
      "GEMINI_API_KEY is not configured. Add it to backend/.env to enable RAG features."
    );
    err.statusCode = 503;
    throw err;
  }
  return new GoogleGenAI({ apiKey: apiKey.trim() });
};

const getGenerationModel = () => process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
const getEmbeddingModel = () => process.env.GEMINI_EMBEDDING_MODEL || "text-embedding-004";

export const extractTextFromFile = async (file) => {
  const ext = path.extname(file.originalname || "").toLowerCase();

  if (ext === ".txt" || ext === ".md") {
    return file.buffer.toString("utf8");
  }

  if (ext === ".pdf") {
    const parser = new PDFParse({ data: file.buffer });
    try {
      const result = await parser.getText();
      return result.text || "";
    } finally {
      if (typeof parser.destroy === "function") {
        await parser.destroy();
      }
    }
  }

  const err = new Error("Unsupported file type. Upload a .pdf, .txt, or .md file.");
  err.statusCode = 400;
  throw err;
};

export const generateEmbedding = async (text) => {
  const ai = getClient();

  const response = await ai.models.embedContent({
    model: getEmbeddingModel(),
    contents: text,
  });

  const values = response.embeddings?.[0]?.values || response.embedding?.values;
  if (!Array.isArray(values) || values.length === 0) {
    const err = new Error("Failed to generate embedding vector from Gemini");
    err.statusCode = 502;
    throw err;
  }

  return values;
};

export const retrieveRelevantChunks = async (question, topK = 4, minScore = 0.25) => {
  const allChunks = await KnowledgeChunk.find()
    .populate("document", "title originalFileName status")
    .lean();

  const readyChunks = allChunks.filter(
    (chunk) => chunk.document && chunk.document.status === "ready"
  );

  if (readyChunks.length === 0) {
    return [];
  }

  const queryEmbedding = await generateEmbedding(question);

  return readyChunks
    .map((chunk) => ({
      documentId: chunk.document._id,
      sourceTitle: chunk.sourceTitle || chunk.document.title,
      fileName: chunk.document.originalFileName,
      chunkIndex: chunk.chunkIndex,
      content: chunk.content,
      score: Number(cosineSimilarity(queryEmbedding, chunk.embedding).toFixed(4)),
    }))
    .filter((item) => item.score >= minScore)
    .sort((a, b) => b.score - a.score)
    .slice(0, topK);
};

export const answerQuestionWithRAG = async (question, topK = 4) => {
  const relevantChunks = await retrieveRelevantChunks(question, topK);

  if (relevantChunks.length === 0) {
    return {
      answer:
        "I could not find relevant information in the uploaded knowledge base to answer this question.",
      sources: [],
      grounded: false,
    };
  }

  const ai = getClient();

  const contextBlock = relevantChunks
    .map(
      (chunk, idx) =>
        `[Source ${idx + 1}: ${chunk.sourceTitle} (chunk #${chunk.chunkIndex + 1}, score: ${chunk.score})]\n${chunk.content}`
    )
    .join("\n\n");

  const prompt = `You are SupportIQ AI's knowledge base assistant.
Answer the user's question using ONLY the provided knowledge base sources below.

Strict rules:
- If the answer is not present in the sources, say exactly: "I could not find this information in the knowledge base."
- Do NOT invent policies, numbers, steps, or guarantees.
- Cite relevant source numbers inline like [Source 1], [Source 2].
- Keep the answer clear, accurate, and concise.

Knowledge Base Sources:
${contextBlock}

User Question: ${question}`;

  const response = await ai.models.generateContent({
    model: getGenerationModel(),
    contents: prompt,
  });

  const answer = response.text?.trim();
  if (!answer) {
    const err = new Error("Gemini returned an empty answer");
    err.statusCode = 502;
    throw err;
  }

  return {
    answer,
    grounded: true,
    sources: relevantChunks.map((chunk, idx) => ({
      sourceNumber: idx + 1,
      documentId: chunk.documentId,
      title: chunk.sourceTitle,
      fileName: chunk.fileName,
      chunkIndex: chunk.chunkIndex,
      score: chunk.score,
      excerpt: chunk.content.slice(0, 220) + (chunk.content.length > 220 ? "..." : ""),
    })),
  };
};
