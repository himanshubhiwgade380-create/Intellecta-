// RoleGuard — Ensures user has the required role to access content
import { Navigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { ROUTES } from '../../utils/constants';
import LoadingSpinner from '../common/LoadingSpinner';

/**
 * @param {object} props
 * @param {string[]} props.allowedRoles - Array of roles allowed to view this content
 * @param {React.ReactNode} props.children - Content to render if authorized
 */
const RoleGuard = ({ allowedRoles, children }) => {
  const { userRole, loading } = useAuth();

  if (loading) {
    return <LoadingSpinner fullScreen text="Checking permissions..." />;
  }

  // User's role is not in the allowed list
  if (!userRole || !allowedRoles.includes(userRole)) {
    return <Navigate to={ROUTES.UNAUTHORIZED} replace />;
  }

  return children;
};

export default RoleGuard;
