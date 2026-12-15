import { Navigate } from "react-router";
import { useAuth } from "../auth/authContext";

export default function ProtectedAdminRoute({ children }) {
  const { user, loading, isAdmin } = useAuth();

  if (loading) {
    return <p>Checking permissions...</p>;
  }
  if (!user) {
    return <Navigate to="/login" replace />;
  }
  if (!isAdmin) {
    return (
      <section>
        <h2>403 — Admin Access Required</h2>
        <p>Your account ({user.username}) does not have admin privileges.</p>
      </section>
    );
  }
  return children;
}
