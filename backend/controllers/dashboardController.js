const asyncHandler = require('express-async-handler');
const { query } = require('../config/db');

// @desc    Get top-level KPI cards: revenue, sales (orders), customers, profit
// @route   GET /api/dashboard/kpis
const getKpis = asyncHandler(async (req, res) => {
  const { startDate, endDate } = req.query;

  const conditions = [`status != 'cancelled'`];
  const params = [];
  let idx = 1;
  if (startDate) {
    conditions.push(`order_date >= $${idx}`);
    params.push(startDate);
    idx++;
  }
  if (endDate) {
    conditions.push(`order_date <= $${idx}`);
    params.push(endDate);
    idx++;
  }
  const whereClause = `WHERE ${conditions.join(' AND ')}`;

  const kpiResult = await query(
    `SELECT
       COALESCE(SUM(total_amount), 0) AS total_revenue,
       COALESCE(SUM(profit), 0) AS total_profit,
       COUNT(*) AS total_orders,
       COUNT(DISTINCT customer_id) AS active_customers
     FROM orders ${whereClause}`,
    params
  );

  const totalCustomersResult = await query('SELECT COUNT(*) AS total FROM customers');
  const totalProductsResult = await query('SELECT COUNT(*) AS total FROM products WHERE status = $1', ['active']);

  const kpis = kpiResult.rows[0];

  res.json({
    success: true,
    data: {
      totalRevenue: parseFloat(kpis.total_revenue),
      totalProfit: parseFloat(kpis.total_profit),
      totalOrders: parseInt(kpis.total_orders, 10),
      activeCustomers: parseInt(kpis.active_customers, 10),
      totalCustomers: parseInt(totalCustomersResult.rows[0].total, 10),
      totalProducts: parseInt(totalProductsResult.rows[0].total, 10),
      avgOrderValue: kpis.total_orders > 0 ? parseFloat(kpis.total_revenue) / parseInt(kpis.total_orders, 10) : 0,
    },
  });
});

// @desc    Sales trend over time (daily, for last N days, or monthly)
// @route   GET /api/dashboard/sales-trend
const getSalesTrend = asyncHandler(async (req, res) => {
  // DATE_TRUNC's unit argument cannot be safely bound as a query parameter
  // in all pg setups, so we whitelist it and inline it directly (not user input passthrough).
  const isMonthly = req.query.granularity === 'monthly';
  const dateTruncUnit = isMonthly ? 'month' : 'day';
  const days = parseInt(req.query.days, 10) || 30;
  const lookbackDays = isMonthly ? days * 6 : days;

  const result = await query(
    `SELECT
       DATE_TRUNC('${dateTruncUnit}', order_date)::DATE AS period,
       COALESCE(SUM(total_amount), 0) AS revenue,
       COALESCE(SUM(profit), 0) AS profit,
       COUNT(*) AS orders
     FROM orders
     WHERE status != 'cancelled' AND order_date >= CURRENT_DATE - $1::INTEGER
     GROUP BY 1 ORDER BY 1`,
    [lookbackDays]
  );

  res.json({ success: true, data: result.rows });
});

// @desc    Monthly report summary (uses the monthly_sales_summary view)
// @route   GET /api/dashboard/monthly-report
const getMonthlyReport = asyncHandler(async (req, res) => {
  const months = parseInt(req.query.months, 10) || 12;
  const result = await query(
    `SELECT * FROM monthly_sales_summary ORDER BY month DESC LIMIT $1`,
    [months]
  );
  res.json({ success: true, data: result.rows.reverse() });
});

// @desc    Customer analytics: segment breakdown, top customers, new vs returning
// @route   GET /api/dashboard/customer-analytics
const getCustomerAnalytics = asyncHandler(async (req, res) => {
  const segmentBreakdown = await query(
    `SELECT segment, COUNT(*) AS customer_count FROM customers GROUP BY segment ORDER BY customer_count DESC`
  );

  const topCustomers = await query(
    `SELECT c.id, c.name, c.email, c.segment,
       COUNT(o.id) AS order_count,
       COALESCE(SUM(o.total_amount), 0) AS lifetime_value
     FROM customers c
     LEFT JOIN orders o ON o.customer_id = c.id AND o.status != 'cancelled'
     GROUP BY c.id, c.name, c.email, c.segment
     ORDER BY lifetime_value DESC
     LIMIT 10`
  );

  const newVsReturning = await query(
    `SELECT
       CASE WHEN order_count = 1 THEN 'New' ELSE 'Returning' END AS customer_type,
       COUNT(*) AS count
     FROM (
       SELECT customer_id, COUNT(*) AS order_count
       FROM orders WHERE status != 'cancelled'
       GROUP BY customer_id
     ) sub
     GROUP BY 1`
  );

  res.json({
    success: true,
    data: {
      segmentBreakdown: segmentBreakdown.rows,
      topCustomers: topCustomers.rows,
      newVsReturning: newVsReturning.rows,
    },
  });
});

// @desc    Revenue breakdown by region
// @route   GET /api/dashboard/region-breakdown
const getRegionBreakdown = asyncHandler(async (req, res) => {
  const result = await query(
    `SELECT COALESCE(region, 'Unspecified') AS region, COALESCE(SUM(total_amount),0) AS revenue, COUNT(*) AS orders
     FROM orders WHERE status != 'cancelled' GROUP BY region ORDER BY revenue DESC`
  );
  res.json({ success: true, data: result.rows });
});

module.exports = {
  getKpis,
  getSalesTrend,
  getMonthlyReport,
  getCustomerAnalytics,
  getRegionBreakdown,
};
