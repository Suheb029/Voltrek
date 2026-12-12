import { Navigate, useLocation } from "react-router-dom";
import apiService from "../../services/api/apiService";

export default function ProtectedRoute({ children }) {
  const location = useLocation();

  if (!apiService.isAuthenticated()) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return children;
}
