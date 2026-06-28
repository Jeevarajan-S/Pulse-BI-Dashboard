const asyncHandler = require('express-async-handler');
const { query, getClient } = require('../config/db');
const ApiError = require('../utils/ApiError');
const { logAction } = require('../utils/auditLogger');

// @desc    Get orders with search, filter, pagination
// @route   GET /api/orders
const getOrders = asyncHandler(async (req, res) => {
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 100);
  const offset = (page - 1) * limit;
  const { search, status, region, startDate, endDate } = req.query;

  const conditions = [];
  const params = [];
  let idx = 1;

  if (search) {
    conditions.push(`(o.order_number ILIKE $${idx} OR c.name ILIKE $${idx})`);
    params.push(`%${search}%`);
    idx++;
  }
  if (status) {
    conditions.push(`o.status = $${idx}`);
    params.push(status);
    idx++;
  }
  if (region) {
    conditions.push(`o.region = $${idx}`);
    params.push(region);
    idx++;
  }
  if (startDate) {
    conditions.push(`o.order_date >= $${idx}`);
    params.push(startDate);
    idx++;
  }
  if (endDate) {
    conditions.push(`o.order_date <= $${idx}`);
    params.push(endDate);
    idx++;
  }

  const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

  const countResult = await query(
    `SELECT COUNT(*) AS total FROM orders o JOIN customers c ON c.id = o.customer_id ${whereClause}`,
    params
  );
  const total = parseInt(countResult.rows[0].total, 10);

  const dataResult = await query(
    `SELECT o.*, c.name AS customer_name, c.email AS customer_email
     FROM orders o
     JOIN customers c ON c.id = o.customer_id
     ${whereClause}
     ORDER BY o.order_date DESC, o.id DESC
     LIMIT $${idx} OFFSET $${idx + 1}`,
    [...params, limit, offset]
  );

  res.json({
    success: true,
    data: dataResult.rows,
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) || 1 },
  });
});

const getOrderById = asyncHandler(async (req, res) => {
  const orderResult = await query(
    `SELECT o.*, c.name AS customer_name, c.email AS customer_email
     FROM orders o JOIN customers c ON c.id = o.customer_id WHERE o.id = $1`,
    [req.params.id]
  );
  if (!orderResult.rows[0]) throw new ApiError(404, 'Order not found');

  const items = await query(
    `SELECT oi.*, p.name AS product_name, p.sku
     FROM order_items oi JOIN products p ON p.id = oi.product_id
     WHERE oi.order_id = $1`,
    [req.params.id]
  );

  res.json({ success: true, data: { ...orderResult.rows[0], items: items.rows } });
});

// @desc    Create order with line items (transactional)
// @route   POST /api/orders
const createOrder = asyncHandler(async (req, res) => {
  const { customer_id, status, order_date, payment_method, region, items } = req.body;

  if (!Array.isArray(items) || items.length === 0) {
    throw new ApiError(400, 'Order must include at least one item');
  }

  const client = await getClient();
  try {
    await client.query('BEGIN');

    let totalAmount = 0;
    let totalCost = 0;
    const lineItems = [];

    for (const item of items) {
      const productResult = await client.query('SELECT * FROM products WHERE id = $1', [item.product_id]);
      const product = productResult.rows[0];
      if (!product) {
        throw new ApiError(400, `Product with id ${item.product_id} not found`);
      }
      const quantity = parseInt(item.quantity, 10);
      const unitPrice = item.unit_price != null ? parseFloat(item.unit_price) : parseFloat(product.price);
      const unitCost = parseFloat(product.cost);
      const lineTotal = quantity * unitPrice;

      totalAmount += lineTotal;
      totalCost += quantity * unitCost;
      lineItems.push({ product_id: product.id, quantity, unitPrice, unitCost, lineTotal });
    }

    const profit = totalAmount - totalCost;
    const orderNumber = `ORD-${Date.now()}`;

    const orderResult = await client.query(
      `INSERT INTO orders (order_number, customer_id, status, order_date, total_amount, total_cost, profit, payment_method, region)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *`,
      [
        orderNumber,
        customer_id,
        status || 'completed',
        order_date || new Date().toISOString().slice(0, 10),
        totalAmount,
        totalCost,
        profit,
        payment_method || 'Card',
        region || null,
      ]
    );

    const order = orderResult.rows[0];

    for (const li of lineItems) {
      await client.query(
        `INSERT INTO order_items (order_id, product_id, quantity, unit_price, unit_cost, line_total)
         VALUES ($1,$2,$3,$4,$5,$6)`,
        [order.id, li.product_id, li.quantity, li.unitPrice, li.unitCost, li.lineTotal]
      );
      // Decrement stock
      await client.query('UPDATE products SET stock_quantity = GREATEST(stock_quantity - $1, 0) WHERE id = $2', [
        li.quantity,
        li.product_id,
      ]);
    }

    await client.query('COMMIT');
    await logAction(req.user.id, 'CREATE', 'orders', order.id, { orderNumber });

    res.status(201).json({ success: true, data: order });
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
});

// @desc    Update order status / details (not line items)
// @route   PUT /api/orders/:id
const updateOrder = asyncHandler(async (req, res) => {
  const existing = await query('SELECT id FROM orders WHERE id = $1', [req.params.id]);
  if (!existing.rows[0]) throw new ApiError(404, 'Order not found');

  const { status, payment_method, region } = req.body;

  const result = await query(
    `UPDATE orders SET
       status = COALESCE($1, status),
       payment_method = COALESCE($2, payment_method),
       region = COALESCE($3, region)
     WHERE id = $4 RETURNING *`,
    [status, payment_method, region, req.params.id]
  );

  await logAction(req.user.id, 'UPDATE', 'orders', req.params.id, req.body);
  res.json({ success: true, data: result.rows[0] });
});

const deleteOrder = asyncHandler(async (req, res) => {
  const result = await query('DELETE FROM orders WHERE id = $1 RETURNING id', [req.params.id]);
  if (!result.rows[0]) throw new ApiError(404, 'Order not found');

  await logAction(req.user.id, 'DELETE', 'orders', req.params.id, {});
  res.json({ success: true, message: 'Order deleted successfully' });
});

module.exports = { getOrders, getOrderById, createOrder, updateOrder, deleteOrder };
