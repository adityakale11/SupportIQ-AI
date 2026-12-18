import { useEffect, useState } from "react";
import api from "./services/api";

function App() {
  const [status, setStatus] = useState("loading");
  const [message, setMessage] = useState("Checking backend connection...");

  useEffect(() => {
    api
      .get("/health")
      .then((res) => {
        setStatus("connected");
        setMessage(res.data.message);
      })
      .catch(() => {
        setStatus("error");
        setMessage("Cannot reach the backend. Is the server running on port 5000?");
      });
  }, []);

  const badgeStyles = {
    loading: "bg-yellow-100 text-yellow-800",
    connected: "bg-green-100 text-green-800",
    error: "bg-red-100 text-red-800",
  };

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-xl shadow-md p-8 max-w-md w-full text-center">
        <h1 className="text-3xl font-bold text-blue-600">SupportIQ AI</h1>
        <p className="text-slate-500 mt-1 mb-6">
          Intelligent Customer Support &amp; Ticket Management
        </p>
        <span
          className={`inline-block px-3 py-1 rounded-full text-sm font-medium ${badgeStyles[status]}`}
        >
          {status}
        </span>
        <p className="mt-4 text-slate-700">{message}</p>
      </div>
    </div>
  );
}

export default App;