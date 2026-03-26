

import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/authContext'; // <-- Import your useAuth hook
const PrivateRoute: React.FC = () => {
  const { token } = useAuth(); // <-- Get the token from the context

  return token ? <Outlet /> : <Navigate to="/login" replace />;

};



export default PrivateRoute;