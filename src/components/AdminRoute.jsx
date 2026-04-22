/**
 * src/components/AdminRoute.jsx
 * CHANGED: Removed aws-amplify dependency.
 *          Uses Keycloak isAuthenticated() + checkAdminAccess().
 */
import { useContext, useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import UserContext from "../Context/UserContext";
import { checkAdminAccess } from "../utils/adminAuth";
import { isAuthenticated } from "../config/keycloak.js";

const AdminRoute = ({ children }) => {
  const { userDetails } = useContext(UserContext);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Give Keycloak init a moment to populate userDetails
    const timer = setTimeout(() => setIsLoading(false), 800);
    return () => clearTimeout(timer);
  }, []);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-white">
        Loading…
      </div>
    );
  }

  // Not logged in → redirect to login
  if (!isAuthenticated() || !userDetails) {
    return <Navigate to="/login" replace />;
  }

  // Logged in but not admin → redirect to home
  if (!checkAdminAccess(userDetails)) {
    return <Navigate to="/" replace />;
  }

  return children;
};

export default AdminRoute;
