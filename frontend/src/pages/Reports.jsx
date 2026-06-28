import React, { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Doughnut, Bar } from 'react-chartjs-2';
import { HiOutlineDocumentDownload, HiOutlineDocumentText } from 'react-icons/hi';
import AppLayout from '../components/AppLayout';
import { getCustomerAnalytics, exportSummaryPdf, exportCustomersExcel, exportProductsExcel, exportOrdersExcel } from '../services/endpoints';
import { formatCurrency, downloadBlob } from '../utils/format';

const SEGMENT_COLORS = ['#16a87a', '#f5b14d', '#e35e4a', '#4a5f8a'];

const Reports = () => {
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(null);

  useEffect(() => {
    getCustomerAnalytics()
      .then(({ data }) => setAnalytics(data.data))
      .catch(() => toast.error('Failed to load customer analytics'))
      .finally(() => setLoading(false));
  }, []);

  const handleExport = async (type, fn, filename) => {
    setExporting(type);
    try {
      const { data } = await fn();
      downloadBlob(data, filename);
      toast.success('Report downloaded');
    } catch (err) {
      toast.error('Export failed');
    } finally {
      setExporting(null);
    }
  };

  const segmentChart = analytics && {
    labels: analytics.segmentBreakdown.map((s) => s.segment),
    datasets: [{ data: analytics.segmentBreakdown.map((s) => parseInt(s.customer_count, 10)), backgroundColor: SEGMENT_COLORS, borderWidth: 0 }],
  };

  const newVsReturningChart = analytics && {
    labels: analytics.newVsReturning.map((n) => n.customer_type),
    datasets: [{ data: analytics.newVsReturning.map((n) => parseInt(n.count, 10)), backgroundColor: ['#16a87a', '#9fb0cc'], borderRadius: 6, maxBarThickness: 60 }],
  };

  const exportCards = [
    { key: 'summary', label: 'Business Summary', desc: 'KPIs, monthly trend, top products', icon: HiOutlineDocumentText, fn: exportSummaryPdf, filename: 'business_summary_report.pdf' },
    { key: 'customers', label: 'Customer Export', desc: 'All customer records with lifetime value', icon: HiOutlineDocumentDownload, fn: exportCustomersExcel, filename: 'customers_export.xlsx' },
    { key: 'products', label: 'Product Export', desc: 'Full product catalog with stock levels', icon: HiOutlineDocumentDownload, fn: exportProductsExcel, filename: 'products_export.xlsx' },
    { key: 'orders', label: 'Orders Export', desc: 'Complete order history with profit data', icon: HiOutlineDocumentDownload, fn: exportOrdersExcel, filename: 'orders_export.xlsx' },
  ];

  return (
    <AppLayout title="Reports" subtitle="Customer analytics and downloadable business reports">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {exportCards.map(({ key, label, desc, icon: Icon, fn, filename }) => (
          <button
            key={key}
            onClick={() => handleExport(key, fn, filename)}
            disabled={exporting === key}
            className="card text-left hover:shadow-card-hover transition-shadow disabled:opacity-60"
          >
            <Icon className="text-2xl text-accent-600 mb-3" />
            <p className="font-display font-bold text-ink-900 text-sm mb-1">{label}</p>
            <p className="text-xs text-ink-500 leading-relaxed">{desc}</p>
            <p className="text-xs font-semibold text-accent-600 mt-3">{exporting === key ? 'Generating…' : 'Download →'}</p>
          </button>
        ))}
      </div>

      {loading ? (
        <div className="h-64 flex items-center justify-center text-ink-400">Loading analytics…</div>
      ) : analytics ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 mb-5">
          <div className="card">
            <h3 className="font-display font-bold text-ink-900 mb-4">Customer Segments</h3>
            <div className="h-60 flex items-center justify-center">
              <Doughnut data={segmentChart} options={{ plugins: { legend: { position: 'bottom', labels: { boxWidth: 10, font: { size: 11 } } } }, cutout: '65%' }} />
            </div>
          </div>
          <div className="card">
            <h3 className="font-display font-bold text-ink-900 mb-4">New vs Returning Customers</h3>
            <div className="h-60">
              <Bar data={newVsReturningChart} options={{ responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { y: { grid: { color: '#eef1f6' } }, x: { grid: { display: false } } } }} />
            </div>
          </div>
        </div>
      ) : null}

      {analytics && (
        <div className="card">
          <h3 className="font-display font-bold text-ink-900 mb-4">Top 10 Customers</h3>
          <div className="overflow-x-auto -mx-5">
            <table className="table-base">
              <thead>
                <tr><th>Customer</th><th>Segment</th><th>Orders</th><th>Lifetime Value</th></tr>
              </thead>
              <tbody>
                {analytics.topCustomers.map((c) => (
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
      )}
    </AppLayout>
  );
};

export default Reports;
