import { useState } from "react";
import { Link, Navigate } from "react-router";
import { useAuth } from "../auth/authContext";
import { apiRequest } from "../api/client";

export default function ProfilePage() {
  const { user, loading, refreshUser } = useAuth();

  if (loading) return <p style={{ padding: 20 }}>Loading profile...</p>;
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
    <main style={{ maxWidth: 560, margin: "0 auto", padding: "0 20px" }}>
      <h1>Account settings</h1>
      {error && (
        <p role="alert" style={{ color: "crimson" }}>
          {error}
        </p>
      )}

      <section>
        <h2>Profile details</h2>
        {profileMessage && <p role="status">{profileMessage}</p>}
        <form
          onSubmit={handleProfileSubmit}
          style={{ display: "grid", gap: 12 }}
        >
          <label>
            Username
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              minLength={3}
              maxLength={50}
              required
            />
          </label>
          <label>
            Email
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </label>
          <button type="submit" disabled={savingProfile}>
            {savingProfile ? "Saving..." : "Save profile"}
          </button>
        </form>
      </section>

      <section style={{ marginTop: 32 }}>
        <h2>Change password</h2>
        {passwordMessage && <p role="status">{passwordMessage}</p>}
        <form
          onSubmit={handlePasswordSubmit}
          style={{ display: "grid", gap: 12 }}
        >
          <input
            type="password"
            placeholder="Current password"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            required
          />
          <input
            type="password"
            placeholder="New password (min 8 chars)"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            minLength={8}
            maxLength={128}
            required
          />
          <input
            type="password"
            placeholder="Confirm new password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            minLength={8}
            maxLength={128}
            required
          />
          <button type="submit" disabled={savingPassword}>
            {savingPassword ? "Changing..." : "Change password"}
          </button>
        </form>
      </section>
      <p>
        <Link to="/">Back to write-ups</Link>
      </p>
    </main>
  );
}
