const styles = {
  Open: { dot: "bg-blue-500", text: "text-blue-700" },
  "In Progress": { dot: "bg-amber-500", text: "text-amber-700" },
  Resolved: { dot: "bg-green-500", text: "text-green-700" },
};

function StatusBadge({ status }) {
  const s = styles[status] || styles.Open;
  return (
    <span className={`inline-flex items-center gap-2 text-sm font-medium ${s.text}`}>
      <span className={`h-2 w-2 rounded-full ${s.dot}`}></span>
      {status}
    </span>
  );
}

export default StatusBadge;