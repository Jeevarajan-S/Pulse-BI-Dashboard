import React from 'react';
import { Link } from 'react-router-dom';

const NotFound = () => (
  <div className="min-h-screen flex items-center justify-center bg-ink-50 px-4">
    <div className="text-center">
      <p className="text-6xl font-display font-bold text-ink-900 mb-2">404</p>
      <p className="text-ink-500 mb-6">The page you're looking for doesn't exist.</p>
      <Link to="/dashboard" className="btn-accent">Back to Dashboard</Link>
    </div>
  </div>
);

export default NotFound;
