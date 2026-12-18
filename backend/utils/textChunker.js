/**
 * Splits extracted document text into overlapping word-based chunks.
 * Overlap helps preserve context across chunk boundaries for better retrieval.
 */
export const chunkText = (rawText, { chunkSize = 220, overlap = 40 } = {}) => {
  const cleaned = String(rawText || "")
    .replace(/\r\n/g, "\n")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

  if (!cleaned) return [];

  const words = cleaned.split(/\s+/).filter(Boolean);
  if (words.length <= chunkSize) {
    return [words.join(" ")];
  }

  const chunks = [];
  const step = Math.max(1, chunkSize - overlap);

  for (let start = 0; start < words.length; start += step) {
    const slice = words.slice(start, start + chunkSize);
    if (slice.length > 0) {
      chunks.push(slice.join(" "));
    }
    if (start + chunkSize >= words.length) break;
  }

  return chunks;
};
