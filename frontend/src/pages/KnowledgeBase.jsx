import { useEffect, useState } from "react";
import DashboardLayout from "../layouts/DashboardLayout";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";

function KnowledgeBase() {
  const { isStaff } = useAuth();

  const [documents, setDocuments] = useState([]);
  const [loadingDocs, setLoadingDocs] = useState(true);
  const [docError, setDocError] = useState("");

  const [title, setTitle] = useState("");
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);

  const [question, setQuestion] = useState("");
  const [asking, setAsking] = useState(false);
  const [answerResult, setAnswerResult] = useState(null);
  const [askError, setAskError] = useState("");

  const fetchDocuments = async () => {
    try {
      const res = await api.get("/knowledge/documents");
      setDocuments(res.data);
    } catch (err) {
      setDocError(err.response?.data?.message || "Failed to load knowledge documents");
    } finally {
      setLoadingDocs(false);
    }
  };

  useEffect(() => {
    fetchDocuments();
  }, []);

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!file) {
      setDocError("Please choose a .pdf, .txt, or .md file.");
      return;
    }

    setDocError("");
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      if (title.trim()) formData.append("title", title.trim());

      await api.post("/knowledge/documents", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      setTitle("");
      setFile(null);
      await fetchDocuments();
    } catch (err) {
      setDocError(err.response?.data?.message || "Document upload failed");
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (docId) => {
    try {
      await api.delete(`/knowledge/documents/${docId}`);
      setDocuments((prev) => prev.filter((d) => d._id !== docId));
    } catch (err) {
      setDocError(err.response?.data?.message || "Failed to delete document");
    }
  };

  const handleAsk = async (e) => {
    e.preventDefault();
    if (!question.trim() || asking) return;

    setAskError("");
    setAsking(true);
    try {
      const res = await api.post("/knowledge/ask", { question: question.trim() });
      setAnswerResult(res.data);
    } catch (err) {
      setAskError(err.response?.data?.message || "Failed to query knowledge base");
    } finally {
      setAsking(false);
    }
  };

  return (
    <DashboardLayout>
      <h2 className="mb-6 text-2xl font-bold text-gray-900">Knowledge Base Assistant (RAG)</h2>

      {/* Ask AI */}
      <div className="mb-8 rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
        <h3 className="mb-3 text-lg font-semibold text-gray-900">Ask a Question</h3>
        <form onSubmit={handleAsk} className="flex flex-col gap-3 sm:flex-row">
          <input
            type="text"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="e.g., What is the refund window for annual plans?"
            className="flex-1 rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-blue-500"
          />
          <button
            type="submit"
            disabled={asking}
            className="rounded-lg bg-blue-600 px-5 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-60"
          >
            {asking ? "Searching..." : "Ask AI"}
          </button>
        </form>

        {askError && (
          <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{askError}</p>
        )}

        {answerResult && (
          <div className="mt-5 rounded-lg border border-blue-100 bg-blue-50/40 p-4">
            <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-blue-700">
              {answerResult.grounded ? "Grounded Answer" : "Not Found in Knowledge Base"}
            </p>
            <p className="whitespace-pre-wrap text-sm text-gray-900">{answerResult.answer}</p>

            {answerResult.sources?.length > 0 && (
              <div className="mt-4 border-t border-blue-100 pt-3">
                <p className="mb-2 text-xs font-semibold text-gray-600">Sources</p>
                <ul className="space-y-2 text-xs text-gray-700">
                  {answerResult.sources.map((src) => (
                    <li key={`${src.documentId}-${src.chunkIndex}`} className="rounded bg-white p-2.5">
                      <p className="font-semibold text-gray-900">
                        [Source {src.sourceNumber}] {src.title} ({src.fileName}) · Score {src.score}
                      </p>
                      <p className="mt-1 text-gray-600">{src.excerpt}</p>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Upload (agents/admins) */}
      {isStaff && (
        <div className="mb-6 rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
          <h3 className="mb-3 text-lg font-semibold text-gray-900">Upload Document</h3>
          <form onSubmit={handleUpload} className="grid gap-3 sm:grid-cols-3">
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Document title (optional)"
              className="rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-blue-500"
            />
            <input
              type="file"
              accept=".pdf,.txt,.md"
              onChange={(e) => setFile(e.target.files?.[0] || null)}
              className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm"
            />
            <button
              type="submit"
              disabled={uploading}
              className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-60"
            >
              {uploading ? "Indexing..." : "Upload & Index"}
            </button>
          </form>
        </div>
      )}

      {/* Documents list */}
      <div className="rounded-xl border border-gray-200 bg-white shadow-sm">
        <h3 className="border-b border-gray-200 px-5 py-4 font-semibold text-gray-900">
          Indexed Documents
        </h3>
        {docError && (
          <p className="m-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{docError}</p>
        )}
        {loadingDocs ? (
          <p className="p-8 text-center text-sm text-gray-500">Loading documents...</p>
        ) : documents.length === 0 ? (
          <p className="p-8 text-center text-sm text-gray-500">
            No knowledge base documents uploaded yet.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-gray-50 text-gray-500">
                <tr>
                  <th className="px-5 py-3">Title</th>
                  <th className="px-5 py-3">File</th>
                  <th className="px-5 py-3">Chunks</th>
                  <th className="px-5 py-3">Status</th>
                  {isStaff && <th className="px-5 py-3">Action</th>}
                </tr>
              </thead>
              <tbody>
                {documents.map((d) => (
                  <tr key={d._id} className="border-t border-gray-100">
                    <td className="px-5 py-3 font-medium text-gray-900">{d.title}</td>
                    <td className="px-5 py-3 text-gray-600">{d.originalFileName}</td>
                    <td className="px-5 py-3 text-gray-600">{d.totalChunks}</td>
                    <td className="px-5 py-3 capitalize text-gray-700">{d.status}</td>
                    {isStaff && (
                      <td className="px-5 py-3">
                        <button
                          onClick={() => handleDelete(d._id)}
                          className="text-xs font-medium text-red-600 hover:underline"
                        >
                          Delete
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}

export default KnowledgeBase;
