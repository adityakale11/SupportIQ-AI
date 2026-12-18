import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import DashboardLayout from "../layouts/DashboardLayout";
import PriorityBadge from "../components/PriorityBadge";
import StatusBadge from "../components/StatusBadge";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";

function TicketDetails() {
  const { id } = useParams();
  const { isStaff } = useAuth();

  const [ticket, setTicket] = useState(null);
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [reply, setReply] = useState("");
  const [sending, setSending] = useState(false);

  const [updating, setUpdating] = useState(false);
  const [aiLoading, setAiLoading] = useState("");
  const [aiError, setAiError] = useState("");
  const [aiSummary, setAiSummary] = useState("");

  const fetchTicket = async () => {
    try {
      const res = await api.get(`/tickets/${id}`);
      setTicket(res.data);
      setMessages(res.data.messages || []);
    } catch (err) {
      setError(err.response?.data?.message || "Ticket not found");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTicket();
  }, [id]);

  const handleSend = async (e) => {
    e.preventDefault();
    if (!reply.trim() || sending) return;

    setSending(true);
    try {
      const res = await api.post(`/tickets/${id}/messages`, { message: reply.trim() });
      setMessages((prev) => [...prev, res.data]);
      setReply("");
      if (isStaff && ticket?.status === "Open") {
        setTicket((prev) => ({ ...prev, status: "In Progress" }));
      }
    } catch (err) {
      alert(err.response?.data?.message || "Failed to send response");
    } finally {
      setSending(false);
    }
  };

  const handleUpdate = async (updates) => {
    setUpdating(true);
    try {
      const res = await api.patch(`/tickets/${id}`, updates);
      setTicket((prev) => ({ ...prev, ...res.data }));
    } catch (err) {
      alert(err.response?.data?.message || "Failed to update ticket");
    } finally {
      setUpdating(false);
    }
  };

  const handleReopen = async () => {
    setUpdating(true);
    try {
      const res = await api.patch(`/tickets/${id}/reopen`, {
        reason: "Reopened by user from ticket page",
      });
      setTicket((prev) => ({ ...prev, ...res.data }));
    } catch (err) {
      alert(err.response?.data?.message || "Failed to reopen ticket");
    } finally {
      setUpdating(false);
    }
  };

  const handleClassify = async () => {
    setAiLoading("classify");
    setAiError("");
    try {
      const res = await api.post(`/ai/classify/${id}`);
      setTicket((prev) => ({ ...prev, aiAnalysis: res.data.aiAnalysis }));
    } catch (err) {
      setAiError(err.response?.data?.message || "AI classification failed");
    } finally {
      setAiLoading("");
    }
  };

  const handleSuggestReply = async () => {
    setAiLoading("reply");
    setAiError("");
    try {
      const res = await api.post(`/ai/suggest-reply/${id}`);
      setReply(res.data.suggestedReply);
    } catch (err) {
      setAiError(err.response?.data?.message || "Failed to generate reply suggestion");
    } finally {
      setAiLoading("");
    }
  };

  const handleSummary = async () => {
    setAiLoading("summary");
    setAiError("");
    try {
      const res = await api.post(`/ai/summary/${id}`);
      setAiSummary(res.data.summary);
    } catch (err) {
      setAiError(err.response?.data?.message || "Failed to summarize ticket");
    } finally {
      setAiLoading("");
    }
  };

  if (loading) {
    return (
      <DashboardLayout>
        <p className="p-10 text-center text-gray-500">Loading ticket...</p>
      </DashboardLayout>
    );
  }

  if (error || !ticket) {
    return (
      <DashboardLayout>
        <div className="rounded-xl border border-gray-200 bg-white p-10 text-center shadow-sm">
          <h2 className="text-xl font-semibold text-gray-900">Ticket not found</h2>
          <p className="mt-1 text-gray-500">{error || `No ticket exists with ID ${id}.`}</p>
          <Link to="/tickets" className="mt-4 inline-block text-sm font-medium text-blue-600 hover:underline">
            ← Back to tickets
          </Link>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <Link to="/tickets" className="text-sm font-medium text-blue-600 hover:underline">
        ← Back to tickets
      </Link>

      {/* Ticket info */}
      <div className="mt-4 rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="font-mono text-sm text-gray-500">{ticket.ticketId}</p>
            <h2 className="text-2xl font-bold text-gray-900">{ticket.title}</h2>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <PriorityBadge priority={ticket.priority} />
            <StatusBadge status={ticket.status} />
            {(ticket.status === "Resolved" || ticket.status === "Closed") && (
              <button
                onClick={handleReopen}
                disabled={updating}
                className="rounded-lg border border-blue-600 px-3 py-1 text-xs font-medium text-blue-600 hover:bg-blue-50 disabled:opacity-60"
              >
                Reopen
              </button>
            )}
          </div>
        </div>

        <div className="mt-6 grid gap-4 text-sm sm:grid-cols-4">
          <div>
            <p className="text-gray-500">Category</p>
            <p className="font-medium text-gray-900">{ticket.category}</p>
          </div>
          <div>
            <p className="text-gray-500">Customer</p>
            <p className="font-medium text-gray-900">{ticket.customer?.name || "Customer"}</p>
          </div>
          <div>
            <p className="text-gray-500">Assigned to</p>
            <p className="font-medium text-gray-900">{ticket.assignedTo?.name || "Unassigned"}</p>
          </div>
          <div>
            <p className="text-gray-500">Created</p>
            <p className="font-medium text-gray-900">
              {new Date(ticket.createdAt).toLocaleString()}
            </p>
          </div>
        </div>

        {isStaff && (
          <div className="mt-5 flex flex-wrap gap-3 border-t border-gray-100 pt-4">
            <select
              value={ticket.status}
              disabled={updating}
              onChange={(e) => handleUpdate({ status: e.target.value })}
              className="rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm"
            >
              <option>Open</option>
              <option>In Progress</option>
              <option>Resolved</option>
              <option>Closed</option>
            </select>
            <select
              value={ticket.priority}
              disabled={updating}
              onChange={(e) => handleUpdate({ priority: e.target.value })}
              className="rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm"
            >
              <option>Low</option>
              <option>Medium</option>
              <option>High</option>
              <option>Critical</option>
            </select>
            <select
              value={ticket.category}
              disabled={updating}
              onChange={(e) => handleUpdate({ category: e.target.value })}
              className="rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm"
            >
              <option>Technical</option>
              <option>Billing</option>
              <option>Account</option>
              <option>Network</option>
              <option>Other</option>
            </select>
          </div>
        )}

        <div className="mt-6">
          <p className="text-sm text-gray-500">Description</p>
          <p className="mt-1 whitespace-pre-wrap text-gray-900">{ticket.description}</p>
        </div>
      </div>

      {/* Gemini AI Insights */}
      <div className="mt-6 rounded-xl border border-blue-200 bg-blue-50/40 p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-lg font-semibold text-blue-900">AI Insights (Gemini)</h3>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={handleClassify}
              disabled={Boolean(aiLoading)}
              className="rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-60"
            >
              {aiLoading === "classify" ? "Analyzing..." : "Analyze Ticket"}
            </button>
            <button
              onClick={handleSummary}
              disabled={Boolean(aiLoading)}
              className="rounded-lg border border-blue-600 bg-white px-3 py-1.5 text-xs font-medium text-blue-700 hover:bg-blue-50 disabled:opacity-60"
            >
              {aiLoading === "summary" ? "Summarizing..." : "Summarize Thread"}
            </button>
            {isStaff && (
              <button
                onClick={handleSuggestReply}
                disabled={Boolean(aiLoading)}
                className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-indigo-700 disabled:opacity-60"
              >
                {aiLoading === "reply" ? "Drafting..." : "Suggest Reply"}
              </button>
            )}
          </div>
        </div>

        {aiError && (
          <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{aiError}</p>
        )}

        {ticket.aiAnalysis && (
          <div className="mt-4 grid gap-3 rounded-lg bg-white p-4 text-sm sm:grid-cols-3">
            <div>
              <p className="text-gray-500">AI Category</p>
              <p className="font-semibold text-gray-900">{ticket.aiAnalysis.category}</p>
            </div>
            <div>
              <p className="text-gray-500">AI Priority</p>
              <p className="font-semibold text-gray-900">{ticket.aiAnalysis.priority}</p>
            </div>
            <div>
              <p className="text-gray-500">Sentiment</p>
              <p className="font-semibold text-gray-900">{ticket.aiAnalysis.sentiment}</p>
            </div>
            {ticket.aiAnalysis.summary && (
              <div className="sm:col-span-3">
                <p className="text-gray-500">Issue Summary</p>
                <p className="text-gray-800">{ticket.aiAnalysis.summary}</p>
              </div>
            )}
            {ticket.aiAnalysis.reason && (
              <div className="sm:col-span-3">
                <p className="text-gray-500">Reason</p>
                <p className="text-gray-700">{ticket.aiAnalysis.reason}</p>
              </div>
            )}
          </div>
        )}

        {aiSummary && (
          <div className="mt-4 rounded-lg bg-white p-4 text-sm">
            <p className="mb-1 font-semibold text-gray-900">Conversation Summary</p>
            <p className="whitespace-pre-wrap text-gray-700">{aiSummary}</p>
          </div>
        )}
      </div>

      {/* Conversation */}
      <div className="mt-6 rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
        <h3 className="mb-4 text-lg font-semibold text-gray-900">Conversation</h3>

        <div className="space-y-3">
          <div className="max-w-[85%] rounded-lg bg-gray-100 p-3 text-gray-800">
            <p className="mb-1 text-xs font-semibold">
              {ticket.customer?.name || "Customer"} ·{" "}
              <span className="font-normal text-gray-500">
                {new Date(ticket.createdAt).toLocaleString()}
              </span>
            </p>
            <p className="whitespace-pre-wrap text-sm">{ticket.description}</p>
          </div>

          {messages.map((m) => (
            <div
              key={m._id}
              className={`max-w-[85%] rounded-lg p-3 ${
                m.senderRole === "customer"
                  ? "bg-gray-100 text-gray-800"
                  : "ml-auto bg-blue-50 text-blue-900"
              }`}
            >
              <p className="mb-1 text-xs font-semibold">
                {m.sender?.name || m.senderRole} ·{" "}
                <span className="font-normal text-gray-500">
                  {new Date(m.createdAt).toLocaleString()}
                </span>
              </p>
              <p className="whitespace-pre-wrap text-sm">{m.message}</p>
            </div>
          ))}
        </div>

        <form onSubmit={handleSend} className="mt-5">
          <textarea
            value={reply}
            onChange={(e) => setReply(e.target.value)}
            rows={4}
            placeholder="Write a response (agents can click Suggest Reply above to draft with AI)..."
            className="w-full rounded-lg border border-gray-300 p-3 text-sm outline-none focus:border-blue-500"
          />
          <button
            type="submit"
            disabled={sending}
            className="mt-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-60"
          >
            {sending ? "Sending..." : "Send response"}
          </button>
        </form>
      </div>
    </DashboardLayout>
  );
}

export default TicketDetails;
