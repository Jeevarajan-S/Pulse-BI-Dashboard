const asyncHandler = require('express-async-handler');
const { query } = require('../config/db');
const ApiError = require('../utils/ApiError');
const { logAction } = require('../utils/auditLogger');

// @desc    Get customers with search, filter, pagination
// @route   GET /api/customers
// @access  Private
const getCustomers = asyncHandler(async (req, res) => {
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 100);
  const offset = (page - 1) * limit;
  const { search, segment, status, city } = req.query;

  const conditions = [];
  const params = [];
  let idx = 1;

  if (search) {
    conditions.push(`(name ILIKE $${idx} OR email ILIKE $${idx} OR company ILIKE $${idx})`);
    params.push(`%${search}%`);
    idx++;
  }
  if (segment) {
    conditions.push(`segment = $${idx}`);
    params.push(segment);
    idx++;
  }
  if (status) {
    conditions.push(`status = $${idx}`);
    params.push(status);
    idx++;
  }
  if (city) {
    conditions.push(`city ILIKE $${idx}`);
    params.push(`%${city}%`);
    idx++;
  }

  const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

  const countResult = await query(
    `SELECT COUNT(*) AS total FROM customers ${whereClause}`,
    params
  );
  const total = parseInt(countResult.rows[0].total, 10);

  const dataResult = await query(
    `SELECT c.*,
       (SELECT COUNT(*) FROM orders o WHERE o.customer_id = c.id) AS total_orders,
       (SELECT COALESCE(SUM(o.total_amount), 0) FROM orders o WHERE o.customer_id = c.id AND o.status != 'cancelled') AS lifetime_value
     FROM customers c
     ${whereClause}
     ORDER BY c.created_at DESC
     LIMIT $${idx} OFFSET $${idx + 1}`,
    [...params, limit, offset]
  );

  res.json({
    success: true,
    data: dataResult.rows,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit) || 1,
    },
  });
});

// @desc    Get single customer with order history
// @route   GET /api/customers/:id
// @access  Private
const getCustomerById = asyncHandler(async (req, res) => {
  const result = await query('SELECT * FROM customers WHERE id = $1', [req.params.id]);
  if (!result.rows[0]) throw new ApiError(404, 'Customer not found');

  const orders = await query(
    'SELECT id, order_number, status, order_date, total_amount FROM orders WHERE customer_id = $1 ORDER BY order_date DESC LIMIT 20',
    [req.params.id]
  );

  res.json({ success: true, data: { ...result.rows[0], recentOrders: orders.rows } });
});

// @desc    Create customer
// @route   POST /api/customers
// @access  Private
const createCustomer = asyncHandler(async (req, res) => {
  const { name, email, phone, company, city, state, country, segment, status } = req.body;

  const result = await query(
    `INSERT INTO customers (name, email, phone, company, city, state, country, segment, status)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *`,
    [name, email || null, phone || null, company || null, city || null, state || null, country || 'India', segment || 'Retail', status || 'active']
  );

  await logAction(req.user.id, 'CREATE', 'customers', result.rows[0].id, { name });
  res.status(201).json({ success: true, data: result.rows[0] });
});

// @desc    Update customer
// @route   PUT /api/customers/:id
// @access  Private
const updateCustomer = asyncHandler(async (req, res) => {
  const existing = await query('SELECT id FROM customers WHERE id = $1', [req.params.id]);
  if (!existing.rows[0]) throw new ApiError(404, 'Customer not found');

  const { name, email, phone, company, city, state, country, segment, status } = req.body;

  const result = await query(
    `UPDATE customers SET
       name = COALESCE($1, name),
       email = COALESCE($2, email),
       phone = COALESCE($3, phone),
       company = COALESCE($4, company),
       city = COALESCE($5, city),
       state = COALESCE($6, state),
       country = COALESCE($7, country),
       segment = COALESCE($8, segment),
       status = COALESCE($9, status)
     WHERE id = $10 RETURNING *`,
    [name, email, phone, company, city, state, country, segment, status, req.params.id]
  );

  await logAction(req.user.id, 'UPDATE', 'customers', req.params.id, req.body);
  res.json({ success: true, data: result.rows[0] });
});

// @desc    Delete customer
// @route   DELETE /api/customers/:id
// @access  Private/Admin
const deleteCustomer = asyncHandler(async (req, res) => {
  const result = await query('DELETE FROM customers WHERE id = $1 RETURNING id', [req.params.id]);
  if (!result.rows[0]) throw new ApiError(404, 'Customer not found');

  await logAction(req.user.id, 'DELETE', 'customers', req.params.id, {});
  res.json({ success: true, message: 'Customer deleted successfully' });
});

// @desc    Get distinct filter options (segments, cities) for dropdowns
// @route   GET /api/customers/filters/options
// @access  Private
const getFilterOptions = asyncHandler(async (req, res) => {
  const segments = await query('SELECT DISTINCT segment FROM customers ORDER BY segment');
  const cities = await query('SELECT DISTINCT city FROM customers WHERE city IS NOT NULL ORDER BY city');
  res.json({
    success: true,
    data: {
      segments: segments.rows.map((r) => r.segment),
      cities: cities.rows.map((r) => r.city),
    },
  });
});

module.exports = {
  getCustomers,
  getCustomerById,
  createCustomer,
  updateCustomer,
  deleteCustomer,
  getFilterOptions,
};
