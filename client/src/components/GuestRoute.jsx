import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

// The opposite of ProtectedRoute: pages like /login and /register are
// only for logged-out users. A logged-in user is sent to the dashboard.
function GuestRoute({ children }) {
  const { user, token } = useAuth();

  if (token && user) {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
}

export default GuestRoute;
