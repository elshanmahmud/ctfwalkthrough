import { Navigate } from "react-router";
import { useAuth } from "../auth/authContext";

export default function ProtectedAdminRoute({ children }) {
  const { user, loading, isAdmin } = useAuth();

  if (loading) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12 text-sm text-slate-400">
        Checking permissions...
      </div>
    );
  }
  if (!user) {
    return <Navigate to="/login" replace />;
  }
  if (!isAdmin) {
    return (
      <section className="mx-auto max-w-2xl px-4 py-12">
        <div className="rounded-xl border border-amber-500/30 bg-slate-900 p-6">
          <h2 className="text-lg font-semibold text-amber-300">
            403 — Admin Access Required
          </h2>
          <p className="mt-2 text-sm text-slate-300">
            Your account ({user.username}) does not have admin privileges.
          </p>
        </div>
      </section>
    );
  }
  return children;
}
