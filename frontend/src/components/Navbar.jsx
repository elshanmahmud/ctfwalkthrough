import { Link } from "react-router";
import { useAuth } from "../authContext";

export default function Navbar() {
  const { user, isAdmin, logout } = useAuth();

  return (
    <nav
      style={{
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        padding: "12px 20px",
        borderBottom: "1px solid #e2e8f0",
        marginBottom: 24,
      }}
    >
      <div style={{ display: "flex", gap: 16 }}>
        <Link to="/">Write-Ups</Link>
        {isAdmin && <Link to="/admin">Admin</Link>}
      </div>

      <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
        {user ? (
          <>
            <span>
              {user.username} ({user.role})
            </span>
            <button type="button" onClick={logout}>
              Logout
            </button>
          </>
        ) : (
          <Link to="/login">Login / Register</Link>
        )}
      </div>
    </nav>
  );
}
