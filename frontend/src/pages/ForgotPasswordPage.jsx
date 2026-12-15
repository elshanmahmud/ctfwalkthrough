import { useState } from "react";
import { Link } from "react-router";
import { apiRequest } from "../api/client";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setMessage("");
    setSubmitting(true);
    try {
      const response = await apiRequest("/auth/forgot-password", {
        method: "POST",
        body: { email },
      });
      setMessage(response.detail);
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
          Reset your password
        </h1>
        <p className="mt-2 text-sm text-slate-400">
          Enter your account email and we’ll send reset instructions if it
          exists.
        </p>

        {message && (
          <p
            role="status"
            className="mt-4 rounded-lg border border-emerald-500/30 bg-emerald-950/40 px-3.5 py-2.5 text-sm text-emerald-300"
          >
            {message}
          </p>
        )}
        {error && (
          <p
            role="alert"
            className="mt-4 rounded-lg border border-rose-500/30 bg-rose-950/40 px-3.5 py-2.5 text-sm text-rose-300"
          >
            {error}
          </p>
        )}

        <form onSubmit={handleSubmit} className="mt-4 grid gap-3.5">
          <input
            type="email"
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-slate-100 placeholder-slate-500 transition focus:border-sky-400 focus:outline-none"
            required
          />
          <button
            type="submit"
            disabled={submitting}
            className="cursor-pointer rounded-lg bg-sky-500 px-4 py-2 text-sm font-semibold text-slate-950 transition hover:bg-sky-400 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {submitting ? "Sending..." : "Send reset link"}
          </button>
        </form>

        <p className="mt-4 text-sm">
          <Link
            to="/login"
            className="text-sky-400 hover:text-sky-300 hover:underline"
          >
            Back to login
          </Link>
        </p>
      </div>
    </main>
  );
}
