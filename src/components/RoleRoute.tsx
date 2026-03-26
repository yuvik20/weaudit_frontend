import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/authContext';
import LoadingSpinner from './LoadingSpinner';

interface RoleRouteProps {
  children: React.ReactElement;
  allowedRoles: string[];
}

const RoleRoute: React.FC<RoleRouteProps> = ({ children, allowedRoles }) => {
  const { isInitialized, isAuthenticated, user } = useAuth();
  const location = useLocation();

  if (!isInitialized) return <LoadingSpinner />;
  if (!isAuthenticated) return <Navigate to="/login" replace state={{ from: location }} />;

  const roles = (user?.role ?? []).map((r) => r.toLowerCase());
  const hasRole = roles.some((r) => allowedRoles.map((a) => a.toLowerCase()).includes(r));
  if (!hasRole) return <Navigate to="/dashboard" replace />;

  return children;
};

export default RoleRoute;
