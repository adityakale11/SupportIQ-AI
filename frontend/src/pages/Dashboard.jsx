import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import DashboardLayout from "../layouts/DashboardLayout";
import StatCard from "../components/StatCard";
import PriorityBadge from "../components/PriorityBadge";
import StatusBadge from "../components/StatusBadge";
import api from "../services/api";

function Dashboard() {
  const [stats, setStats] = useState({
    total: 0,
    open: 0,
    inProgress: 0,
    resolved: 0,
    highPriority: 0,
  });
  const [recentTickets, setRecentTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchDashboard = async () => {
      try {
        const [statsRes, ticketsRes] = await Promise.all([
          api.get("/tickets/stats"),
          api.get("/tickets"),
        ]);
        setStats(statsRes.data);
        setRecentTickets(ticketsRes.data.slice(0, 5));
      } catch (err) {
        setError(err.response?.data?.message || "Failed to load dashboard data");
      } finally {
        setLoading(false);
      }
    };

    fetchDashboard();
  }, []);

  return (
    <DashboardLayout>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-2xl font-bold text-gray-900">Dashboard</h2>
        <Link
          to="/tickets/new"
          className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
        >
          New Ticket
        </Link>
      </div>

      {error && (
        <p className="mb-6 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>
      )}

      <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <StatCard title="Total Tickets" value={loading ? "..." : stats.total} />
        <StatCard
          title="Open"
          value={loading ? "..." : stats.open}
          accent="text-blue-700"
          bg="bg-blue-50"
        />
        <StatCard
          title="In Progress"
          value={loading ? "..." : stats.inProgress}
          accent="text-amber-700"
          bg="bg-amber-50"
        />
        <StatCard
          title="Resolved"
          value={loading ? "..." : stats.resolved}
          accent="text-green-700"
          bg="bg-green-50"
        />
        <StatCard
          title="High / Critical"
          value={loading ? "..." : stats.highPriority}
          accent="text-red-700"
          bg="bg-red-50"
        />
      </div>

      <div className="rounded-xl border border-gray-200 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-gray-200 px-5 py-4">
          <h3 className="font-semibold text-gray-900">Recent Tickets</h3>
          <Link to="/tickets" className="text-sm font-medium text-blue-600 hover:underline">
            View all
          </Link>
        </div>

        {loading ? (
          <p className="p-8 text-center text-sm text-gray-500">Loading recent tickets...</p>
        ) : recentTickets.length === 0 ? (
          <p className="p-8 text-center text-sm text-gray-500">
            No tickets yet. Create your first ticket to get started.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-gray-50 text-gray-500">
                <tr>
                  <th className="px-5 py-3">Ticket ID</th>
                  <th className="px-5 py-3">Title</th>
                  <th className="px-5 py-3">Category</th>
                  <th className="px-5 py-3">Priority</th>
                  <th className="px-5 py-3">Status</th>
                </tr>
              </thead>
              <tbody>
                {recentTickets.map((t) => (
                  <tr key={t._id} className="border-t border-gray-100 hover:bg-gray-50">
                    <td className="px-5 py-3 font-mono text-gray-600">{t.ticketId}</td>
                    <td className="px-5 py-3">
                      <Link
                        to={`/tickets/${t._id}`}
                        className="font-medium text-blue-600 hover:underline"
                      >
                        {t.title}
                      </Link>
                    </td>
                    <td className="px-5 py-3 text-gray-600">{t.category}</td>
                    <td className="px-5 py-3">
                      <PriorityBadge priority={t.priority} />
                    </td>
                    <td className="px-5 py-3">
                      <StatusBadge status={t.status} />
                    </td>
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

export default Dashboard;
