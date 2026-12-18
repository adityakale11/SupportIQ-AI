function StatCard({ title, value, accent = "text-blue-600", bg = "bg-blue-50" }) {
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
      <div className={`mb-3 inline-block rounded-lg px-3 py-1 text-xs font-medium ${bg} ${accent}`}>
        {title}
      </div>
      <p className="text-3xl font-bold text-gray-900">{value}</p>
    </div>
  );
}

export default StatCard;