import { useState } from "react";
import { Link } from "react-router";

export default function AuthForm({ isSignup, onSubmit }) {
  const [form, setForm] = useState({ name: "", email: "", password: "" });

  const change = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  function submit(e) {
    e.preventDefault();
    onSubmit(form);
  }

  const fields = [
    ...(isSignup ? [{ name: "name", label: "Name", type: "text" }] : []),
    { name: "email", label: "Email", type: "email" },
    { name: "password", label: "Password", type: "password" },
  ];

  return (
    <div
      className="flex min-h-screen items-center justify-center bg-slate-900 bg-cover bg-center p-4"
      style={{
        backgroundImage:
          "linear-gradient(rgba(0,0,0,0.5), rgba(0,0,0,0.5)), url('/gym-bg.jpg')",
      }}
    >
      <form
        onSubmit={submit}
        className="w-full max-w-sm space-y-4 rounded-2xl border border-white/20 bg-white/10 p-8 shadow-xl backdrop-blur-md"
      >
        <div className="text-center">
          <h1 className="text-3xl font-bold text-white">FitTrack</h1>
          <p className="mt-1 text-gray-200">
            {isSignup ? "Create your account" : "Welcome back"}
          </p>
        </div>

        {fields.map((f) => (
          <label key={f.name} className="block text-sm font-medium text-white">
            {f.label}
            <input
              name={f.name}
              type={f.type}
              value={form[f.name]}
              onChange={change}
              required
              minLength={isSignup && f.name === "password" ? 8 : undefined}
              className="mt-1 w-full rounded-lg border border-white/30 bg-white/10 p-3 text-white focus:border-orange-400 focus:ring-2 focus:ring-orange-400/50 focus:outline-none"
            />
          </label>
        ))}

        <button
          type="submit"
          className="w-full rounded-lg bg-orange-600 p-3 font-semibold text-white hover:bg-orange-700"
        >
          {isSignup ? "Create account" : "Log in"}
        </button>

        <Link
          to={isSignup ? "/login" : "/signup"}
          className="block text-center text-sm text-orange-300 hover:underline"
        >
          {isSignup ? "I already have an account" : "Create a new account"}
        </Link>
      </form>
    </div>
  );
}