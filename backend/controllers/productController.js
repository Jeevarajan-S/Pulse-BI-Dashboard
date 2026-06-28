const asyncHandler = require('express-async-handler');
const { query } = require('../config/db');
const ApiError = require('../utils/ApiError');
const { logAction } = require('../utils/auditLogger');

// @desc    Get products with search, filter, pagination
// @route   GET /api/products
const getProducts = asyncHandler(async (req, res) => {
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 100);
  const offset = (page - 1) * limit;
  const { search, category, status } = req.query;

  const conditions = [];
  const params = [];
  let idx = 1;

  if (search) {
    conditions.push(`(name ILIKE $${idx} OR sku ILIKE $${idx})`);
    params.push(`%${search}%`);
    idx++;
  }
  if (category) {
    conditions.push(`category = $${idx}`);
    params.push(category);
    idx++;
  }
  if (status) {
    conditions.push(`status = $${idx}`);
    params.push(status);
    idx++;
  }

  const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

  const countResult = await query(`SELECT COUNT(*) AS total FROM products ${whereClause}`, params);
  const total = parseInt(countResult.rows[0].total, 10);

  const dataResult = await query(
    `SELECT * FROM products ${whereClause} ORDER BY created_at DESC LIMIT $${idx} OFFSET $${idx + 1}`,
    [...params, limit, offset]
  );

  res.json({
    success: true,
    data: dataResult.rows,
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) || 1 },
  });
});

const getProductById = asyncHandler(async (req, res) => {
  const result = await query('SELECT * FROM products WHERE id = $1', [req.params.id]);
  if (!result.rows[0]) throw new ApiError(404, 'Product not found');
  res.json({ success: true, data: result.rows[0] });
});

const createProduct = asyncHandler(async (req, res) => {
  const { name, sku, category, price, cost, stock_quantity, reorder_level, status } = req.body;

  const result = await query(
    `INSERT INTO products (name, sku, category, price, cost, stock_quantity, reorder_level, status)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *`,
    [name, sku || null, category, price, cost || 0, stock_quantity || 0, reorder_level || 10, status || 'active']
  );

  await logAction(req.user.id, 'CREATE', 'products', result.rows[0].id, { name });
  res.status(201).json({ success: true, data: result.rows[0] });
});

const updateProduct = asyncHandler(async (req, res) => {
  const existing = await query('SELECT id FROM products WHERE id = $1', [req.params.id]);
  if (!existing.rows[0]) throw new ApiError(404, 'Product not found');

  const { name, sku, category, price, cost, stock_quantity, reorder_level, status } = req.body;

  const result = await query(
    `UPDATE products SET
       name = COALESCE($1, name),
       sku = COALESCE($2, sku),
       category = COALESCE($3, category),
       price = COALESCE($4, price),
       cost = COALESCE($5, cost),
       stock_quantity = COALESCE($6, stock_quantity),
       reorder_level = COALESCE($7, reorder_level),
       status = COALESCE($8, status)
     WHERE id = $9 RETURNING *`,
    [name, sku, category, price, cost, stock_quantity, reorder_level, status, req.params.id]
  );

  await logAction(req.user.id, 'UPDATE', 'products', req.params.id, req.body);
  res.json({ success: true, data: result.rows[0] });
});

const deleteProduct = asyncHandler(async (req, res) => {
  const result = await query('DELETE FROM products WHERE id = $1 RETURNING id', [req.params.id]);
  if (!result.rows[0]) throw new ApiError(404, 'Product not found');

  await logAction(req.user.id, 'DELETE', 'products', req.params.id, {});
  res.json({ success: true, message: 'Product deleted successfully' });
});

// @desc    Product analytics: top sellers, category breakdown, low stock
// @route   GET /api/products/analytics/summary
const getProductAnalytics = asyncHandler(async (req, res) => {
  const topProducts = await query(
    `SELECT * FROM product_performance ORDER BY revenue DESC LIMIT 10`
  );

  const categoryBreakdown = await query(
    `SELECT category, COUNT(*) AS product_count, COALESCE(SUM(stock_quantity),0) AS total_stock
     FROM products GROUP BY category ORDER BY product_count DESC`
  );

  const lowStock = await query(
    `SELECT id, name, sku, stock_quantity, reorder_level FROM products
     WHERE stock_quantity <= reorder_level AND status = 'active'
     ORDER BY stock_quantity ASC LIMIT 10`
  );

  res.json({
    success: true,
    data: {
      topProducts: topProducts.rows,
      categoryBreakdown: categoryBreakdown.rows,
      lowStock: lowStock.rows,
    },
  });
});

const getCategories = asyncHandler(async (req, res) => {
  const result = await query('SELECT DISTINCT category FROM products ORDER BY category');
  res.json({ success: true, data: result.rows.map((r) => r.category) });
});

module.exports = {
  getProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
  getProductAnalytics,
  getCategories,
};
