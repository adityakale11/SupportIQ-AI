import { useState } from "react";
import { Link } from "react-router-dom";
import InputField from "../components/InputField";

function Login() {
  const [form, setForm] = useState({ email: "", password: "" });
  const [errors, setErrors] = useState({});
  const [info, setInfo] = useState("");

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const validate = () => {
    const newErrors = {};
    if (!/^\S+@\S+\.\S+$/.test(form.email)) newErrors.email = "Enter a valid email";
    if (form.password.length < 6) newErrors.password = "Password must be at least 6 characters";
    return newErrors;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const newErrors = validate();
    setErrors(newErrors);
    if (Object.keys(newErrors).length === 0) {
      setInfo("Form is valid. Real login will be connected to the backend in Phase 3.");
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-xl shadow-md p-8 w-full max-w-md">
        <h1 className="text-2xl font-bold text-blue-600 mb-1">SupportIQ AI</h1>
        <p className="text-slate-500 text-sm mb-6">Log in to your account</p>

        <form onSubmit={handleSubmit} noValidate>
          <InputField label="Email" type="email" name="email" value={form.email}
            onChange={handleChange} placeholder="you@example.com" error={errors.email} />
          <InputField label="Password" type="password" name="password" value={form.password}
            onChange={handleChange} placeholder="Your password" error={errors.password} />
          <button
            type="submit"
            className="w-full bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg py-2 transition"
          >
            Log in
          </button>
        </form>

        {info && <p className="mt-4 text-sm text-green-700">{info}</p>}

        <p className="text-sm text-slate-600 mt-6 text-center">
          New here?{" "}
          <Link to="/register" className="text-blue-600 font-medium hover:underline">
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}

export default Login;