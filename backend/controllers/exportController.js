const asyncHandler = require('express-async-handler');
const ExcelJS = require('exceljs');
const PDFDocument = require('pdfkit');
const { query } = require('../config/db');
const { logAction } = require('../utils/auditLogger');

// @desc    Export customers as Excel
// @route   GET /api/export/customers/excel
const exportCustomersExcel = asyncHandler(async (req, res) => {
  const result = await query(
    `SELECT c.*, 
       (SELECT COUNT(*) FROM orders o WHERE o.customer_id = c.id) AS total_orders,
       (SELECT COALESCE(SUM(o.total_amount),0) FROM orders o WHERE o.customer_id = c.id AND o.status != 'cancelled') AS lifetime_value
     FROM customers c ORDER BY c.created_at DESC`
  );

  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet('Customers');

  sheet.columns = [
    { header: 'ID', key: 'id', width: 8 },
    { header: 'Name', key: 'name', width: 25 },
    { header: 'Email', key: 'email', width: 28 },
    { header: 'Phone', key: 'phone', width: 16 },
    { header: 'Company', key: 'company', width: 22 },
    { header: 'City', key: 'city', width: 16 },
    { header: 'Segment', key: 'segment', width: 14 },
    { header: 'Status', key: 'status', width: 12 },
    { header: 'Total Orders', key: 'total_orders', width: 14 },
    { header: 'Lifetime Value', key: 'lifetime_value', width: 16 },
  ];
  sheet.getRow(1).font = { bold: true };
  sheet.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF2563EB' } };
  sheet.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };

  result.rows.forEach((row) => sheet.addRow(row));

  await logAction(req.user.id, 'EXPORT', 'customers', null, { format: 'excel', count: result.rows.length });

  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.setHeader('Content-Disposition', 'attachment; filename="customers_export.xlsx"');
  await workbook.xlsx.write(res);
  res.end();
});

// @desc    Export products as Excel
// @route   GET /api/export/products/excel
const exportProductsExcel = asyncHandler(async (req, res) => {
  const result = await query('SELECT * FROM products ORDER BY created_at DESC');

  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet('Products');

  sheet.columns = [
    { header: 'ID', key: 'id', width: 8 },
    { header: 'Name', key: 'name', width: 28 },
    { header: 'SKU', key: 'sku', width: 16 },
    { header: 'Category', key: 'category', width: 18 },
    { header: 'Price', key: 'price', width: 12 },
    { header: 'Cost', key: 'cost', width: 12 },
    { header: 'Stock Qty', key: 'stock_quantity', width: 12 },
    { header: 'Status', key: 'status', width: 12 },
  ];
  sheet.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
  sheet.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF2563EB' } };

  result.rows.forEach((row) => sheet.addRow(row));

  await logAction(req.user.id, 'EXPORT', 'products', null, { format: 'excel', count: result.rows.length });

  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.setHeader('Content-Disposition', 'attachment; filename="products_export.xlsx"');
  await workbook.xlsx.write(res);
  res.end();
});

// @desc    Export orders as Excel
// @route   GET /api/export/orders/excel
const exportOrdersExcel = asyncHandler(async (req, res) => {
  const result = await query(
    `SELECT o.order_number, c.name AS customer_name, o.status, o.order_date,
            o.total_amount, o.total_cost, o.profit, o.payment_method, o.region
     FROM orders o JOIN customers c ON c.id = o.customer_id
     ORDER BY o.order_date DESC`
  );

  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet('Orders');

  sheet.columns = [
    { header: 'Order #', key: 'order_number', width: 20 },
    { header: 'Customer', key: 'customer_name', width: 26 },
    { header: 'Status', key: 'status', width: 14 },
    { header: 'Order Date', key: 'order_date', width: 14 },
    { header: 'Revenue', key: 'total_amount', width: 14 },
    { header: 'Cost', key: 'total_cost', width: 14 },
    { header: 'Profit', key: 'profit', width: 14 },
    { header: 'Payment', key: 'payment_method', width: 14 },
    { header: 'Region', key: 'region', width: 16 },
  ];
  sheet.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
  sheet.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF2563EB' } };

  result.rows.forEach((row) => sheet.addRow(row));

  await logAction(req.user.id, 'EXPORT', 'orders', null, { format: 'excel', count: result.rows.length });

  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.setHeader('Content-Disposition', 'attachment; filename="orders_export.xlsx"');
  await workbook.xlsx.write(res);
  res.end();
});

// @desc    Export a business summary report as PDF
// @route   GET /api/export/summary/pdf
const exportSummaryPdf = asyncHandler(async (req, res) => {
  const kpiResult = await query(
    `SELECT COALESCE(SUM(total_amount),0) AS revenue, COALESCE(SUM(profit),0) AS profit, COUNT(*) AS orders
     FROM orders WHERE status != 'cancelled'`
  );
  const customerCount = await query('SELECT COUNT(*) AS total FROM customers');
  const monthly = await query('SELECT * FROM monthly_sales_summary ORDER BY month DESC LIMIT 6');
  const topProducts = await query('SELECT * FROM product_performance ORDER BY revenue DESC LIMIT 5');

  const kpis = kpiResult.rows[0];

  await logAction(req.user.id, 'EXPORT', 'reports', null, { format: 'pdf' });

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', 'attachment; filename="business_summary_report.pdf"');

  const doc = new PDFDocument({ margin: 50 });
  doc.pipe(res);

  // Header
  doc.fillColor('#2563EB').fontSize(22).text('Business Intelligence Summary Report', { align: 'left' });
  doc.fillColor('#666').fontSize(10).text(`Generated on ${new Date().toLocaleString('en-IN')}`);
  doc.moveDown(1.5);

  // KPI Section
  doc.fillColor('#111').fontSize(14).text('Key Performance Indicators', { underline: true });
  doc.moveDown(0.5);
  doc.fontSize(11).fillColor('#333');
  doc.text(`Total Revenue: Rs. ${parseFloat(kpis.revenue).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`);
  doc.text(`Total Profit: Rs. ${parseFloat(kpis.profit).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`);
  doc.text(`Total Orders: ${kpis.orders}`);
  doc.text(`Total Customers: ${customerCount.rows[0].total}`);
  doc.moveDown(1.5);

  // Monthly trend
  doc.fontSize(14).fillColor('#111').text('Monthly Sales Trend (Last 6 Months)', { underline: true });
  doc.moveDown(0.5);
  doc.fontSize(10).fillColor('#333');
  monthly.rows.forEach((row) => {
    const month = new Date(row.month).toLocaleDateString('en-IN', { month: 'short', year: 'numeric' });
    doc.text(
      `${month}  —  Revenue: Rs. ${parseFloat(row.total_revenue).toLocaleString('en-IN')}   Orders: ${row.total_orders}   Profit: Rs. ${parseFloat(row.total_profit).toLocaleString('en-IN')}`
    );
  });
  doc.moveDown(1.5);

  // Top products
  doc.fontSize(14).fillColor('#111').text('Top 5 Products by Revenue', { underline: true });
  doc.moveDown(0.5);
  doc.fontSize(10).fillColor('#333');
  topProducts.rows.forEach((p, i) => {
    doc.text(`${i + 1}. ${p.name} (${p.category}) — Revenue: Rs. ${parseFloat(p.revenue).toLocaleString('en-IN')}, Units Sold: ${p.units_sold}`);
  });

  doc.moveDown(2);
  doc.fontSize(8).fillColor('#999').text('Generated by BI Dashboard System', { align: 'center' });

  doc.end();
});

module.exports = { exportCustomersExcel, exportProductsExcel, exportOrdersExcel, exportSummaryPdf };
