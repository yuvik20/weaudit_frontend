import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/authContext';
import LoadingSpinner from './LoadingSpinner';

interface ScopeRouteProps {
  children: React.ReactElement;
  scope: 'tenant' | 'platform';
}

const ScopeRoute: React.FC<ScopeRouteProps> = ({ children, scope }) => {
  const { isAuthenticated, isInitialized, user } = useAuth();
  const location = useLocation();

  if (!isInitialized) return <LoadingSpinner />;
  if (!isAuthenticated) return <Navigate to={scope === 'platform' ? '/platform/login' : '/login'} replace state={{ from: location }} />;

  const userScope = user?.scope ?? 'tenant';
  if (userScope !== scope) {
    return <Navigate to={userScope === 'platform' ? '/platform' : '/dashboard'} replace />;
  }
  return children;
};

export default ScopeRoute;
