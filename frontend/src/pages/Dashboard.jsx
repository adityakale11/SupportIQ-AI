import DashboardLayout from "../layouts/DashboardLayout";
import StatCard from "../components/StatCard";
import PriorityBadge from "../components/PriorityBadge";
import StatusBadge from "../components/StatusBadge";

// TEMPORARY sample data - replaced by API data in Phase 3
const sampleTickets = [
  { id: "TKT-001", title: "Cannot log in to my account", priority: "High", status: "Open" },
  { id: "TKT-002", title: "Charged twice for subscription", priority: "Critical", status: "In Progress" },
  { id: "TKT-003", title: "Internet keeps disconnecting", priority: "Medium", status: "Resolved" },
];

function Dashboard() {
  const total = sampleTickets.length;
  const open = sampleTickets.filter((t) => t.status === "Open").length;
  const inProgress = sampleTickets.filter((t) => t.status === "In Progress").length;
  const resolved = sampleTickets.filter((t) => t.status === "Resolved").length;

  return (
    <DashboardLayout>
      <h2 className="mb-6 text-2xl font-bold text-gray-900">Dashboard</h2>

      <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard title="Total Tickets" value={total} />
        <StatCard title="Open" value={open} accent="text-blue-700" bg="bg-blue-50" />
        <StatCard title="In Progress" value={inProgress} accent="text-amber-700" bg="bg-amber-50" />
        <StatCard title="Resolved" value={resolved} accent="text-green-700" bg="bg-green-50" />
      </div>

      <div className="rounded-xl border border-gray-200 bg-white shadow-sm">
        <h3 className="border-b border-gray-200 px-5 py-4 font-semibold text-gray-900">
          Recent Tickets
        </h3>

        {sampleTickets.length === 0 ? (
          <p className="p-8 text-center text-gray-500">No tickets yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-gray-50 text-gray-500">
                <tr>
                  <th className="px-5 py-3">ID</th>
                  <th className="px-5 py-3">Title</th>
                  <th className="px-5 py-3">Priority</th>
                  <th className="px-5 py-3">Status</th>
                </tr>
              </thead>
              <tbody>
                {sampleTickets.map((t) => (
                  <tr key={t.id} className="border-t border-gray-100">
                    <td className="px-5 py-3 font-mono text-gray-600">{t.id}</td>
                    <td className="px-5 py-3 text-gray-900">{t.title}</td>
                    <td className="px-5 py-3"><PriorityBadge priority={t.priority} /></td>
                    <td className="px-5 py-3"><StatusBadge status={t.status} /></td>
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