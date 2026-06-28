const asyncHandler = require('express-async-handler');
const fs = require('fs');
const { getClient } = require('../config/db');
const ApiError = require('../utils/ApiError');
const { parseFileToRecords } = require('../utils/fileParser');
const { logAction } = require('../utils/auditLogger');

// @desc    Import customers from uploaded CSV/Excel file
// @route   POST /api/import/customers
// @access  Private/Admin
const importCustomers = asyncHandler(async (req, res) => {
  if (!req.file) throw new ApiError(400, 'No file uploaded');

  let records;
  try {
    records = parseFileToRecords(req.file.path);
  } catch (err) {
    fs.unlinkSync(req.file.path);
    throw new ApiError(400, `Could not parse file: ${err.message}`);
  }

  if (records.length === 0) {
    fs.unlinkSync(req.file.path);
    throw new ApiError(400, 'The uploaded file contains no data rows');
  }

  const client = await getClient();
  let inserted = 0;
  let skipped = 0;
  const errors = [];

  try {
    await client.query('BEGIN');

    for (let i = 0; i < records.length; i++) {
      const row = records[i];
      const name = row.name || row.customer_name;
      if (!name) {
        skipped++;
        errors.push({ row: i + 2, reason: 'Missing required field: name' });
        continue;
      }

      try {
        await client.query(
          `INSERT INTO customers (name, email, phone, company, city, state, country, segment, status)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)
           ON CONFLICT (email) DO NOTHING`,
          [
            name,
            row.email || null,
            row.phone || null,
            row.company || null,
            row.city || null,
            row.state || null,
            row.country || 'India',
            row.segment || 'Retail',
            row.status || 'active',
          ]
        );
        inserted++;
      } catch (err) {
        skipped++;
        errors.push({ row: i + 2, reason: err.message });
      }
    }

    await client.query('COMMIT');
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
    fs.unlinkSync(req.file.path);
  }

  await logAction(req.user.id, 'IMPORT', 'customers', null, { inserted, skipped, totalRows: records.length });

  res.json({
    success: true,
    message: `Import complete: ${inserted} inserted, ${skipped} skipped`,
    data: { inserted, skipped, totalRows: records.length, errors: errors.slice(0, 20) },
  });
});

// @desc    Import products from uploaded CSV/Excel file
// @route   POST /api/import/products
// @access  Private/Admin
const importProducts = asyncHandler(async (req, res) => {
  if (!req.file) throw new ApiError(400, 'No file uploaded');

  let records;
  try {
    records = parseFileToRecords(req.file.path);
  } catch (err) {
    fs.unlinkSync(req.file.path);
    throw new ApiError(400, `Could not parse file: ${err.message}`);
  }

  if (records.length === 0) {
    fs.unlinkSync(req.file.path);
    throw new ApiError(400, 'The uploaded file contains no data rows');
  }

  const client = await getClient();
  let inserted = 0;
  let skipped = 0;
  const errors = [];

  try {
    await client.query('BEGIN');

    for (let i = 0; i < records.length; i++) {
      const row = records[i];
      const name = row.name || row.product_name;
      const price = parseFloat(row.price);

      if (!name || Number.isNaN(price)) {
        skipped++;
        errors.push({ row: i + 2, reason: 'Missing required field: name or valid price' });
        continue;
      }

      try {
        await client.query(
          `INSERT INTO products (name, sku, category, price, cost, stock_quantity, reorder_level, status)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
           ON CONFLICT (sku) DO NOTHING`,
          [
            name,
            row.sku || null,
            row.category || 'General',
            price,
            parseFloat(row.cost) || 0,
            parseInt(row.stock_quantity, 10) || 0,
            parseInt(row.reorder_level, 10) || 10,
            row.status || 'active',
          ]
        );
        inserted++;
      } catch (err) {
        skipped++;
        errors.push({ row: i + 2, reason: err.message });
      }
    }

    await client.query('COMMIT');
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
    fs.unlinkSync(req.file.path);
  }

  await logAction(req.user.id, 'IMPORT', 'products', null, { inserted, skipped, totalRows: records.length });

  res.json({
    success: true,
    message: `Import complete: ${inserted} inserted, ${skipped} skipped`,
    data: { inserted, skipped, totalRows: records.length, errors: errors.slice(0, 20) },
  });
});

module.exports = { importCustomers, importProducts };
