import React from 'react';
import { HiOutlineArrowUp, HiOutlineArrowDown } from 'react-icons/hi';

const accentMap = {
  accent: 'bg-accent-50 text-accent-600',
  amber: 'bg-amber-400/15 text-amber-500',
  coral: 'bg-coral-400/15 text-coral-500',
  ink: 'bg-ink-100 text-ink-600',
};

const KpiCard = ({ label, value, icon: Icon, tone = 'accent', delta, deltaLabel = 'vs last period' }) => {
  const isPositive = typeof delta === 'number' && delta >= 0;

  return (
    <div className="card flex flex-col gap-3 hover:shadow-card-hover transition-shadow">
      <div className="flex items-start justify-between">
        <span className="text-sm font-medium text-ink-500">{label}</span>
        {Icon && (
          <div className={`w-9 h-9 rounded-lg flex items-center justify-center ${accentMap[tone]}`}>
            <Icon className="text-lg" />
          </div>
        )}
      </div>
      <p className="text-2xl sm:text-3xl font-display font-bold text-ink-900 data-figure">{value}</p>
      {typeof delta === 'number' && (
        <div className="flex items-center gap-1.5 text-xs font-semibold">
          <span
            className={`flex items-center gap-0.5 ${isPositive ? 'text-accent-600' : 'text-coral-500'}`}
          >
            {isPositive ? <HiOutlineArrowUp /> : <HiOutlineArrowDown />}
            {Math.abs(delta).toFixed(1)}%
          </span>
          <span className="text-ink-400 font-normal">{deltaLabel}</span>
        </div>
      )}
    </div>
  );
};

export default KpiCard;
