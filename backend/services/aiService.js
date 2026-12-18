import { GoogleGenAI, Type } from "@google/genai";

const ALLOWED_CATEGORIES = ["Technical", "Billing", "Account", "Network", "Other"];
const ALLOWED_PRIORITIES = ["Low", "Medium", "High", "Critical"];
const ALLOWED_SENTIMENTS = ["Positive", "Neutral", "Negative"];

const getModelName = () => process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";

const getClient = () => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || !apiKey.trim()) {
    const err = new Error(
      "GEMINI_API_KEY is not configured. Add it to backend/.env to enable AI features."
    );
    err.statusCode = 503;
    throw err;
  }
  return new GoogleGenAI({ apiKey: apiKey.trim() });
};

const safeEnum = (value, allowed, fallback) => {
  return allowed.includes(value) ? value : fallback;
};

export const isAIConfigured = () => Boolean(process.env.GEMINI_API_KEY?.trim());

export const classifyTicket = async ({ title, description }) => {
  const ai = getClient();

  const prompt = `You are a senior customer support triage AI for SupportIQ AI.
Analyze the customer support ticket below and classify it accurately.

Rules:
- category: one of "Technical", "Billing", "Account", "Network", "Other".
- priority: one of "Low", "Medium", "High", "Critical".
  - Critical: complete outage, payment double-charge, security breach, data loss, or business halted.
  - High: major feature broken or user locked out with urgent impact.
  - Medium: partial issue or inconvenience with a possible workaround.
  - Low: general question, invoice request, minor UI issue, or feature suggestion.
- sentiment: one of "Positive", "Neutral", "Negative".
- summary: concise 1-sentence summary of the issue.
- reason: short 1-2 sentence justification explaining the category and priority.

Ticket Title: ${title}
Ticket Description: ${description}`;

  const response = await ai.models.generateContent({
    model: getModelName(),
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          category: { type: Type.STRING, enum: ALLOWED_CATEGORIES },
          priority: { type: Type.STRING, enum: ALLOWED_PRIORITIES },
          sentiment: { type: Type.STRING, enum: ALLOWED_SENTIMENTS },
          summary: { type: Type.STRING },
          reason: { type: Type.STRING },
        },
        required: ["category", "priority", "sentiment", "summary", "reason"],
      },
    },
  });

  const rawText = response.text?.trim();
  if (!rawText) {
    const err = new Error("Gemini returned an empty classification response");
    err.statusCode = 502;
    throw err;
  }

  let parsed;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    const err = new Error("Gemini returned invalid JSON for ticket classification");
    err.statusCode = 502;
    throw err;
  }

  return {
    category: safeEnum(parsed.category, ALLOWED_CATEGORIES, "Other"),
    priority: safeEnum(parsed.priority, ALLOWED_PRIORITIES, "Medium"),
    sentiment: safeEnum(parsed.sentiment, ALLOWED_SENTIMENTS, "Neutral"),
    summary: String(parsed.summary || "").trim(),
    reason: String(parsed.reason || "").trim(),
    analyzedAt: new Date(),
  };
};

const formatConversation = (ticket, messages = []) => {
  const lines = [`Customer (Original Ticket): ${ticket.description}`];

  for (const msg of messages) {
    const roleLabel = msg.senderRole === "customer" ? "Customer" : "Support Agent";
    lines.push(`${roleLabel}: ${msg.message}`);
  }

  return lines.join("\n");
};

export const suggestReply = async ({ ticket, messages = [] }) => {
  const ai = getClient();
  const transcript = formatConversation(ticket, messages);

  const prompt = `You are a professional, empathetic customer support agent for SupportIQ AI.
Draft a clear, polite, helpful response to the customer based on the ticket below.

Guidelines:
- Acknowledge the customer's issue empathetically.
- Provide practical next steps or ask for the minimal clarifying info needed.
- Do NOT invent refunds, account actions, or guarantees that have not happened yet.
- Keep it concise (3 to 6 sentences), plain text, ready for a human agent to review and approve before sending.

Ticket ID: ${ticket.ticketId}
Title: ${ticket.title}
Category: ${ticket.category}
Priority: ${ticket.priority}
Status: ${ticket.status}

Conversation:
${transcript}`;

  const response = await ai.models.generateContent({
    model: getModelName(),
    contents: prompt,
  });

  const draft = response.text?.trim();
  if (!draft) {
    const err = new Error("Gemini returned an empty reply suggestion");
    err.statusCode = 502;
    throw err;
  }

  return { suggestedReply: draft };
};

export const summarizeTicket = async ({ ticket, messages = [] }) => {
  const ai = getClient();
  const transcript = formatConversation(ticket, messages);

  const prompt = `Summarize this customer support ticket and conversation history for a busy support agent.
Include:
1) Core problem (1 sentence)
2) Key updates or actions taken so far (if any)
3) Recommended next step (1 sentence)

Keep the summary concise and factual. Do not invent facts.

Ticket ID: ${ticket.ticketId}
Title: ${ticket.title}
Status: ${ticket.status}
Category: ${ticket.category}
Priority: ${ticket.priority}

Conversation:
${transcript}`;

  const response = await ai.models.generateContent({
    model: getModelName(),
    contents: prompt,
  });

  const summary = response.text?.trim();
  if (!summary) {
    const err = new Error("Gemini returned an empty summary");
    err.statusCode = 502;
    throw err;
  }

  return { summary };
};
