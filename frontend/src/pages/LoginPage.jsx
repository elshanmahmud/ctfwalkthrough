import { useState } from "react";
import { Link, useNavigate } from "react-router";
import { useAuth } from "../auth/authContext";

const inputClass =
  "w-full rounded-lg border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-slate-100 placeholder-slate-500 transition focus:border-sky-400 focus:outline-none";

export default function LoginPage() {
  const { login, register } = useAuth();
  const navigate = useNavigate();

  const [mode, setMode] = useState("login");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      if (mode === "login") {
        const loggedInUser = await login(email, password);
        navigate(loggedInUser?.role === "admin" ? "/admin" : "/");
      } else {
        await register(username, email, password);
        navigate("/");
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="mx-auto max-w-md px-4 py-8 sm:px-6">
      <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-6 shadow-lg">
        <h1 className="text-2xl font-bold tracking-tight text-slate-50">
          {mode === "login" ? "Login" : "Create Account"}
        </h1>

        <div className="mt-4 mb-5 grid grid-cols-2 gap-2 rounded-lg border border-slate-800 bg-slate-950 p-1">
          <button
            type="button"
            onClick={() => setMode("login")}
            className={`cursor-pointer rounded-md py-1.5 text-sm font-medium transition ${
              mode === "login"
                ? "bg-slate-800 text-sky-300"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            Login
          </button>
          <button
            type="button"
            onClick={() => setMode("register")}
            className={`cursor-pointer rounded-md py-1.5 text-sm font-medium transition ${
              mode === "register"
                ? "bg-slate-800 text-sky-300"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            Register
          </button>
        </div>

        {error && (
          <p
            role="alert"
            className="mb-4 rounded-lg border border-rose-500/30 bg-rose-950/40 px-3.5 py-2.5 text-sm text-rose-300"
          >
            {error}
          </p>
        )}

        <form onSubmit={handleSubmit} className="grid gap-3.5">
          {mode === "register" && (
            <input
              type="text"
              placeholder="Username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className={inputClass}
              required
            />
          )}
          <input
            type="email"
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className={inputClass}
            required
          />
          <input
            type="password"
            placeholder="Password (min 8 chars)"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className={inputClass}
            required
          />
          <button
            type="submit"
            disabled={submitting}
            className="mt-1 cursor-pointer rounded-lg bg-sky-500 px-4 py-2 text-sm font-semibold text-slate-950 transition hover:bg-sky-400 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {submitting
              ? "Please wait..."
              : mode === "login"
                ? "Login"
                : "Sign Up"}
          </button>
        </form>

        {mode === "login" && (
          <p className="mt-4 text-sm">
            <Link
              to="/forgot-password"
              className="text-sky-400 hover:text-sky-300 hover:underline"
            >
              Forgot password?
            </Link>
          </p>
        )}
      </div>
    </main>
  );
}
