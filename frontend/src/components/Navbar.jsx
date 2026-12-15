import { NavLink } from "react-router";
import { useAuth } from "../auth/authContext";

const navLinkClass = ({ isActive }) =>
  `rounded-lg px-3 py-1.5 text-sm transition ${
    isActive
      ? "bg-slate-800/90 font-semibold text-sky-300"
      : "text-slate-300 hover:bg-slate-900 hover:text-slate-100"
  }`;

export default function Navbar() {
  const { user, isAdmin, logout } = useAuth();

  return (
    <nav className="mb-8 border-b border-slate-800/90 bg-slate-950/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
        <div className="flex items-center gap-2">
          <NavLink to="/" end className={navLinkClass}>
            Write-Ups
          </NavLink>
          {isAdmin && (
            <NavLink to="/admin" className={navLinkClass}>
              Admin
            </NavLink>
          )}
        </div>

        <div className="flex items-center gap-3">
          {user ? (
            <>
              <NavLink to="/profile" className={navLinkClass}>
                Profile
              </NavLink>
              <span className="hidden font-mono text-xs text-slate-400 sm:inline">
                {user.username} ({user.role})
              </span>
              <button
                type="button"
                onClick={logout}
                className="cursor-pointer rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:border-rose-500/40 hover:bg-rose-950/40 hover:text-rose-200"
              >
                Logout
              </button>
            </>
          ) : (
            <NavLink to="/login" className={navLinkClass}>
              Login / Register
            </NavLink>
          )}
        </div>
      </div>
    </nav>
  );
}
