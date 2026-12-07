import { Navigate } from "react-router-dom";

import { useAuth } from "../context/AuthContext";

function ProtectedRoute({ children }) {
  const { isAuthenticated, loading } = useAuth();

  // Wait until the saved login session has been checked.
  if (loading) {
    return (
      <div className="auth-page">
        <div className="auth-container">
          <div className="auth-brand">
            <div className="auth-brand-icon">
              <span>SS</span>
            </div>

            <div>
              <h1>StockSphere</h1>
              <span>VERIFYING YOUR SESSION</span>
            </div>
          </div>

          <p
            style={{
              color: "#94a3b8",
              textAlign: "center",
              fontSize: "13px",
            }}
          >
            Loading your trading workspace...
          </p>
        </div>
      </div>
    );
  }

  // Redirect unauthenticated users to the login page.
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return children;
}

export default ProtectedRoute;
