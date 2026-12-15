import { useState } from "react";
import { Link, Navigate } from "react-router";
import { useAuth } from "../auth/authContext";
import { apiRequest } from "../api/client";

const inputClass =
  "mt-1.5 w-full rounded-lg border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-slate-100 placeholder-slate-500 transition focus:border-sky-400 focus:outline-none";

export default function ProfilePage() {
  const { user, loading, refreshUser } = useAuth();

  if (loading) {
    return (
      <p className="mx-auto max-w-2xl px-4 py-8 text-sm text-slate-400">
        Loading profile...
      </p>
    );
  }
  if (!user) return <Navigate to="/login" replace />;
  return <ProfileSettings user={user} refreshUser={refreshUser} />;
}

function ProfileSettings({ user, refreshUser }) {
  const [username, setUsername] = useState(user?.username || "");
  const [email, setEmail] = useState(user?.email || "");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [profileMessage, setProfileMessage] = useState("");
  const [passwordMessage, setPasswordMessage] = useState("");
  const [error, setError] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);

  async function handleProfileSubmit(e) {
    e.preventDefault();
    setError("");
    setProfileMessage("");
    setSavingProfile(true);
    try {
      const updates = { username: username.trim() };
      if (email.trim()) updates.email = email.trim();
      await apiRequest("/users/me", {
        method: "PATCH",
        body: updates,
        auth: true,
      });
      await refreshUser();
      setProfileMessage("Profile updated.");
    } catch (err) {
      setError(err.message);
    } finally {
      setSavingProfile(false);
    }
  }

  async function handlePasswordSubmit(e) {
    e.preventDefault();
    setError("");
    setPasswordMessage("");
    if (newPassword !== confirmPassword) {
      setError("New passwords do not match.");
      return;
    }
    setSavingPassword(true);
    try {
      const response = await apiRequest("/users/me/change-password", {
        method: "POST",
        body: {
          current_password: currentPassword,
          new_password: newPassword,
        },
        auth: true,
      });
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setPasswordMessage(response.detail);
    } catch (err) {
      setError(err.message);
    } finally {
      setSavingPassword(false);
    }
  }

  return (
    <main className="mx-auto max-w-2xl px-4 pb-12 sm:px-6">
      <h1 className="text-2xl font-bold tracking-tight text-slate-50">
        Account settings
      </h1>

      {error && (
        <p
          role="alert"
          className="mt-4 rounded-lg border border-rose-500/30 bg-rose-950/40 px-3.5 py-2.5 text-sm text-rose-300"
        >
          {error}
        </p>
      )}

      <section className="mt-6 rounded-xl border border-slate-800 bg-slate-900/80 p-6">
        <h2 className="text-lg font-semibold text-slate-100">
          Profile details
        </h2>
        {profileMessage && (
          <p
            role="status"
            className="mt-3 rounded-lg border border-emerald-500/30 bg-emerald-950/40 px-3.5 py-2 text-sm text-emerald-300"
          >
            {profileMessage}
          </p>
        )}
        <form onSubmit={handleProfileSubmit} className="mt-4 grid gap-3.5">
          <label className="block text-sm text-slate-300">
            Username
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              minLength={3}
              maxLength={50}
              className={inputClass}
              required
            />
          </label>
          <label className="block text-sm text-slate-300">
            Email
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={inputClass}
            />
          </label>
          <button
            type="submit"
            disabled={savingProfile}
            className="mt-1 w-fit cursor-pointer rounded-lg bg-sky-500 px-4 py-2 text-sm font-semibold text-slate-950 transition hover:bg-sky-400 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {savingProfile ? "Saving..." : "Save profile"}
          </button>
        </form>
      </section>

      <section className="mt-6 rounded-xl border border-slate-800 bg-slate-900/80 p-6">
        <h2 className="text-lg font-semibold text-slate-100">
          Change password
        </h2>
        {passwordMessage && (
          <p
            role="status"
            className="mt-3 rounded-lg border border-emerald-500/30 bg-emerald-950/40 px-3.5 py-2 text-sm text-emerald-300"
          >
            {passwordMessage}
          </p>
        )}
        <form onSubmit={handlePasswordSubmit} className="mt-4 grid gap-3.5">
          <input
            type="password"
            placeholder="Current password"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-slate-100 placeholder-slate-500 transition focus:border-sky-400 focus:outline-none"
            required
          />
          <input
            type="password"
            placeholder="New password (min 8 chars)"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            minLength={8}
            maxLength={128}
            className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-slate-100 placeholder-slate-500 transition focus:border-sky-400 focus:outline-none"
            required
          />
          <input
            type="password"
            placeholder="Confirm new password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            minLength={8}
            maxLength={128}
            className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-slate-100 placeholder-slate-500 transition focus:border-sky-400 focus:outline-none"
            required
          />
          <button
            type="submit"
            disabled={savingPassword}
            className="mt-1 w-fit cursor-pointer rounded-lg bg-sky-500 px-4 py-2 text-sm font-semibold text-slate-950 transition hover:bg-sky-400 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {savingPassword ? "Changing..." : "Change password"}
          </button>
        </form>
      </section>

      <p className="mt-6 text-sm">
        <Link
          to="/"
          className="text-sky-400 hover:text-sky-300 hover:underline"
        >
          Back to write-ups
        </Link>
      </p>
    </main>
  );
}
