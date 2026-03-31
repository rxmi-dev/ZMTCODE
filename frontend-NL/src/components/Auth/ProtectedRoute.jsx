import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';  // Fixed import path

const ProtectedRoute = ({ children, requiredCredits = 0, fallback }) => {
  const { isLoggedIn, creditBalance, authChecked } = useAuth();

  if (!authChecked) {
    return (
      <div className="loading-screen">
        <div className="loading-spinner"></div>
        <p>Loading...</p>
      </div>
    );
  }

  if (!isLoggedIn) {
    return <Navigate to="/" replace />;
  }

  if (requiredCredits > 0 && creditBalance < requiredCredits) {
    if (fallback) {
      return fallback;
    }
    return <Navigate to="/?tab=account&insufficient=credits" replace />;
  }

  return children;
};

export default ProtectedRoute;