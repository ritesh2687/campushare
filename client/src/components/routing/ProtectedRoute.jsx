import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import Loader from '../ui/Loader';

/**
 * Frontend Route Guard.
 *
 * NOTE: Frontend route guards are UX-only (they prevent accidental navigation
 * and show cleaner redirects). Real Role-Based Access Control (RBAC) and
 * authentication MUST be enforced on the Express backend via JWT/session
 * middleware on every protected API endpoint.
 */
export default function ProtectedRoute({ allowedRoles = [], children }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return <Loader fullPage label="Checking session..." />;
  }

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  if (allowedRoles.length > 0 && !allowedRoles.includes(user.role)) {
    return <Navigate to="/unauthorized" replace />;
  }

  return children;
}
