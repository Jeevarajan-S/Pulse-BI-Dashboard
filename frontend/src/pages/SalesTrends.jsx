import React, { useEffect, useState } from 'react';
import { Bar, Line } from 'react-chartjs-2';
import AppLayout from '../components/AppLayout';
import { getSalesTrend, getMonthlyReport } from '../services/endpoints';
import { formatCurrency, formatDate, formatMonth } from '../utils/format';

const RANGE_OPTIONS = [
  { label: '7 Days', value: 7 },
  { label: '30 Days', value: 30 },
  { label: '90 Days', value: 90 },
];

const SalesTrends = () => {
  const [range, setRange] = useState(30);
  const [trend, setTrend] = useState([]);
  const [monthly, setMonthly] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const [trendRes, monthlyRes] = await Promise.all([
          getSalesTrend({ days: range }),
          getMonthlyReport({ months: 12 }),
        ]);
        setTrend(trendRes.data.data);
        setMonthly(monthlyRes.data.data);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [range]);

  const trendChart = {
    labels: trend.map((t) => formatDate(t.period)),
    datasets: [
      {
        label: 'Revenue',
        data: trend.map((t) => parseFloat(t.revenue)),
        borderColor: '#16a87a',
        backgroundColor: 'rgba(22,168,122,0.08)',
        fill: true,
        tension: 0.35,
        pointRadius: 0,
        borderWidth: 2.5,
      },
    ],
  };

  const monthlyChart = {
    labels: monthly.map((m) => formatMonth(m.month)),
    datasets: [
      {
        label: 'Revenue',
        data: monthly.map((m) => parseFloat(m.total_revenue)),
        backgroundColor: '#16a87a',
        borderRadius: 6,
        maxBarThickness: 36,
      },
      {
        label: 'Profit',
        data: monthly.map((m) => parseFloat(m.total_profit)),
        backgroundColor: '#9fb0cc',
        borderRadius: 6,
        maxBarThickness: 36,
      },
    ],
  };

  return (
    <AppLayout title="Sales & Trends" subtitle="Revenue trajectory and monthly performance">
      <div className="card mb-5">
        <div className="flex items-center justify-between mb-4 flex-wrap gap-3">
          <h3 className="font-display font-bold text-ink-900">Sales Trend</h3>
          <div className="flex gap-2">
            {RANGE_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                onClick={() => setRange(opt.value)}
                className={`text-xs font-semibold px-3 py-1.5 rounded-full transition-colors ${
                  range === opt.value
                    ? 'bg-ink-900 text-white'
                    : 'bg-ink-100 text-ink-600 hover:bg-ink-200'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
        <div className="h-72">
          {loading ? (
            <div className="h-full flex items-center justify-center text-ink-400">Loading…</div>
          ) : (
            <Line
              data={trendChart}
              options={{
                responsive: true,
                maintainAspectRatio: false,
                plugins: { legend: { display: false } },
                scales: {
                  y: { ticks: { callback: (v) => `₹${(v / 1000).toFixed(0)}k` }, grid: { color: '#eef1f6' } },
                  x: { grid: { display: false } },
                },
              }}
            />
          )}
        </div>
      </div>

      <div className="card mb-5">
        <h3 className="font-display font-bold text-ink-900 mb-4">Monthly Revenue vs Profit (Last 12 Months)</h3>
        <div className="h-80">
          {loading ? (
            <div className="h-full flex items-center justify-center text-ink-400">Loading…</div>
          ) : (
            <Bar
              data={monthlyChart}
              options={{
                responsive: true,
                maintainAspectRatio: false,
                plugins: { legend: { position: 'top', align: 'end', labels: { boxWidth: 10, usePointStyle: true } } },
                scales: {
                  y: { ticks: { callback: (v) => `₹${(v / 1000).toFixed(0)}k` }, grid: { color: '#eef1f6' } },
                  x: { grid: { display: false } },
                },
              }}
            />
          )}
        </div>
      </div>

      <div className="card">
        <h3 className="font-display font-bold text-ink-900 mb-4">Monthly Report Table</h3>
        <div className="overflow-x-auto -mx-5">
          <table className="table-base">
            <thead>
              <tr>
                <th>Month</th>
                <th>Orders</th>
                <th>Unique Customers</th>
                <th>Revenue</th>
                <th>Profit</th>
              </tr>
            </thead>
            <tbody>
              {monthly.map((m) => (
                <tr key={m.month}>
                  <td className="font-medium text-ink-900">{formatMonth(m.month)}</td>
                  <td className="data-figure">{m.total_orders}</td>
                  <td className="data-figure">{m.unique_customers}</td>
                  <td className="data-figure font-semibold">{formatCurrency(m.total_revenue)}</td>
                  <td className="data-figure">{formatCurrency(m.total_profit)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </AppLayout>
  );
};

export default SalesTrends;
