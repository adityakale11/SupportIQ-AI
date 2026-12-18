const styles = {
  Low: "bg-gray-100 text-gray-700",
  Medium: "bg-yellow-100 text-yellow-800",
  High: "bg-orange-100 text-orange-800",
  Critical: "bg-red-100 text-red-700",
};

function PriorityBadge({ priority }) {
  return (
    <span
      className={`rounded-full px-2.5 py-1 text-xs font-medium ${
        styles[priority] || styles.Low
      }`}
    >
      {priority}
    </span>
  );
}

export default PriorityBadge;