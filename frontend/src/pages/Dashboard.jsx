import React, { useEffect, useState } from 'react';
import {
  HiOutlineCurrencyRupee,
  HiOutlineShoppingCart,
  HiOutlineUsers,
  HiOutlineTrendingUp,
} from 'react-icons/hi';
import { Line, Doughnut } from 'react-chartjs-2';
import AppLayout from '../components/AppLayout';
import KpiCard from '../components/KpiCard';
import { getKpis, getSalesTrend, getRegionBreakdown, getCustomerAnalytics } from '../services/endpoints';
import { formatCurrency, formatNumber, formatDate } from '../utils/format';

const REGION_COLORS = ['#16a87a', '#f5b14d', '#e35e4a', '#4a5f8a', '#67e0b4'];

const Dashboard = () => {
  const [kpis, setKpis] = useState(null);
  const [trend, setTrend] = useState([]);
  const [regions, setRegions] = useState([]);
  const [topCustomers, setTopCustomers] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const [kpiRes, trendRes, regionRes, customerRes] = await Promise.all([
          getKpis(),
          getSalesTrend({ days: 30 }),
          getRegionBreakdown(),
          getCustomerAnalytics(),
        ]);
        setKpis(kpiRes.data.data);
        setTrend(trendRes.data.data);
        setRegions(regionRes.data.data);
        setTopCustomers(customerRes.data.data.topCustomers.slice(0, 5));
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const lineData = {
    labels: trend.map((t) => formatDate(t.period)),
    datasets: [
      {
        label: 'Revenue',
        data: trend.map((t) => parseFloat(t.revenue)),
        borderColor: '#16a87a',
        backgroundColor: 'rgba(22,168,122,0.08)',
        tension: 0.35,
        fill: true,
        pointRadius: 0,
        borderWidth: 2.5,
      },
      {
        label: 'Profit',
        data: trend.map((t) => parseFloat(t.profit)),
        borderColor: '#4a5f8a',
        backgroundColor: 'transparent',
        tension: 0.35,
        pointRadius: 0,
        borderWidth: 2,
        borderDash: [5, 4],
      },
    ],
  };

  const doughnutData = {
    labels: regions.map((r) => r.region),
    datasets: [
      {
        data: regions.map((r) => parseFloat(r.revenue)),
        backgroundColor: REGION_COLORS,
        borderWidth: 0,
      },
    ],
  };

  if (loading) {
    return (
      <AppLayout title="Overview" subtitle="Your business at a glance">
        <div className="h-96 flex items-center justify-center text-ink-400">Loading dashboard…</div>
      </AppLayout>
    );
  }

  return (
    <AppLayout title="Overview" subtitle="Your business at a glance — last 30 days trend shown below">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <KpiCard
          label="Total Revenue"
          value={formatCurrency(kpis.totalRevenue)}
          icon={HiOutlineCurrencyRupee}
          tone="accent"
        />
        <KpiCard
          label="Total Profit"
          value={formatCurrency(kpis.totalProfit)}
          icon={HiOutlineTrendingUp}
          tone="ink"
        />
        <KpiCard
          label="Total Orders"
          value={formatNumber(kpis.totalOrders)}
          icon={HiOutlineShoppingCart}
          tone="amber"
        />
        <KpiCard
          label="Active Customers"
          value={formatNumber(kpis.activeCustomers)}
          icon={HiOutlineUsers}
          tone="coral"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="card lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-display font-bold text-ink-900">Revenue & Profit Trend</h3>
            <span className="text-xs text-ink-400 font-medium">Last 30 days</span>
          </div>
          <div className="h-72">
            <Line
              data={lineData}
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
          </div>
        </div>

        <div className="card">
          <h3 className="font-display font-bold text-ink-900 mb-4">Revenue by Region</h3>
          <div className="h-56 flex items-center justify-center">
            <Doughnut
              data={doughnutData}
              options={{
                plugins: { legend: { position: 'bottom', labels: { boxWidth: 10, font: { size: 11 } } } },
                cutout: '65%',
              }}
            />
          </div>
        </div>
      </div>

      <div className="card mt-5">
        <h3 className="font-display font-bold text-ink-900 mb-4">Top Customers by Lifetime Value</h3>
        <div className="overflow-x-auto -mx-5">
          <table className="table-base">
            <thead>
              <tr>
                <th>Customer</th>
                <th>Segment</th>
                <th>Orders</th>
                <th>Lifetime Value</th>
              </tr>
            </thead>
            <tbody>
              {topCustomers.map((c) => (
                <tr key={c.id}>
                  <td className="font-medium text-ink-900">{c.name}</td>
                  <td>{c.segment}</td>
                  <td className="data-figure">{c.order_count}</td>
                  <td className="data-figure font-semibold">{formatCurrency(c.lifetime_value)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </AppLayout>
  );
};

export default Dashboard;
