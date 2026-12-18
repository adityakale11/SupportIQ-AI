import { useState } from "react";
import { Link } from "react-router-dom";
import InputField from "../components/InputField";

function Register() {
  const [form, setForm] = useState({ name: "", email: "", password: "", confirm: "" });
  const [errors, setErrors] = useState({});
  const [info, setInfo] = useState("");

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const validate = () => {
    const newErrors = {};
    if (form.name.trim().length < 2) newErrors.name = "Enter your name";
    if (!/^\S+@\S+\.\S+$/.test(form.email)) newErrors.email = "Enter a valid email";
    if (form.password.length < 6) newErrors.password = "Password must be at least 6 characters";
    if (form.confirm !== form.password) newErrors.confirm = "Passwords do not match";
    return newErrors;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const newErrors = validate();
    setErrors(newErrors);
    if (Object.keys(newErrors).length === 0) {
      setInfo("Form is valid. Real registration will be connected to the backend in Phase 3.");
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-xl shadow-md p-8 w-full max-w-md">
        <h1 className="text-2xl font-bold text-blue-600 mb-1">SupportIQ AI</h1>
        <p className="text-slate-500 text-sm mb-6">Create your account</p>

        <form onSubmit={handleSubmit} noValidate>
          <InputField label="Full name" name="name" value={form.name}
            onChange={handleChange} placeholder="Aditya Kale" error={errors.name} />
          <InputField label="Email" type="email" name="email" value={form.email}
            onChange={handleChange} placeholder="you@example.com" error={errors.email} />
          <InputField label="Password" type="password" name="password" value={form.password}
            onChange={handleChange} placeholder="At least 6 characters" error={errors.password} />
          <InputField label="Confirm password" type="password" name="confirm" value={form.confirm}
            onChange={handleChange} placeholder="Repeat password" error={errors.confirm} />
          <button
            type="submit"
            className="w-full bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg py-2 transition"
          >
            Register
          </button>
        </form>

        {info && <p className="mt-4 text-sm text-green-700">{info}</p>}

        <p className="text-sm text-slate-600 mt-6 text-center">
          Already have an account?{" "}
          <Link to="/login" className="text-blue-600 font-medium hover:underline">
            Log in
          </Link>
        </p>
      </div>
    </div>
  );
}

export default Register;