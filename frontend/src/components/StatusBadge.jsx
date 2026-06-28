import React from 'react';

const STYLES = {
  active: 'bg-accent-50 text-accent-700',
  completed: 'bg-accent-50 text-accent-700',
  inactive: 'bg-ink-100 text-ink-500',
  pending: 'bg-amber-400/15 text-amber-600',
  processing: 'bg-amber-400/15 text-amber-600',
  cancelled: 'bg-coral-400/15 text-coral-500',
  refunded: 'bg-coral-400/15 text-coral-500',
  discontinued: 'bg-ink-100 text-ink-500',
  admin: 'bg-ink-900 text-white',
  analyst: 'bg-ink-100 text-ink-600',
};

const StatusBadge = ({ status }) => {
  const key = (status || '').toLowerCase();
  const style = STYLES[key] || 'bg-ink-100 text-ink-600';
  return <span className={`badge ${style} capitalize`}>{status}</span>;
};

export default StatusBadge;
