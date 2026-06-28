import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const FullScreenLoader = () => (
  <div className="min-h-screen flex items-center justify-center bg-ink-50">
    <div className="flex flex-col items-center gap-3">
      <div className="w-10 h-10 border-3 border-ink-200 border-t-accent-500 rounded-full animate-spin" />
      <p className="text-ink-400 text-sm font-medium">Loading Pulse BI…</p>
    </div>
  </div>
);

const ProtectedRoute = ({ children, adminOnly = false }) => {
  const { user, loading, isAdmin } = useAuth();

  if (loading) return <FullScreenLoader />;
  if (!user) return <Navigate to="/login" replace />;
  if (adminOnly && !isAdmin) return <Navigate to="/dashboard" replace />;

  return children;
};

export default ProtectedRoute;
