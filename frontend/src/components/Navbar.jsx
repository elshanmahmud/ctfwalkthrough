import { NavLink } from "react-router";
import { useAuth } from "../auth/authContext";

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
        <NavLink
          to="/"
          end
          style={({ isActive }) => ({
            fontWeight: isActive ? 700 : 400,
            textDecoration: isActive ? "underline" : "none",
          })}
        >
          Write-Ups
        </NavLink>
        {isAdmin && (
          <NavLink
            to="/admin"
            style={({ isActive }) => ({
              fontWeight: isActive ? 700 : 400,
              textDecoration: isActive ? "underline" : "none",
            })}
          >
            Admin
          </NavLink>
        )}
      </div>

      <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
        {user ? (
          <>
            <NavLink
              to="/profile"
              style={({ isActive }) => ({
                fontWeight: isActive ? 700 : 400,
                textDecoration: isActive ? "underline" : "none",
              })}
            >
              Profile
            </NavLink>
            <span>
              {user.username} ({user.role})
            </span>
            <button type="button" onClick={logout}>
              Logout
            </button>
          </>
        ) : (
          <NavLink
            to="/login"
            style={({ isActive }) => ({
              fontWeight: isActive ? 700 : 400,
              textDecoration: isActive ? "underline" : "none",
            })}
          >
            Login / Register
          </NavLink>
        )}
      </div>
    </nav>
  );
}
