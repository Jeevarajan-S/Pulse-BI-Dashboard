const { Pool } = require('pg');
require('dotenv').config();

// Use DATABASE_URL if provided, otherwise build from individual parts.
const poolConfig = process.env.DATABASE_URL
  ? { connectionString: process.env.DATABASE_URL }
  : {
      host: process.env.DB_HOST || 'localhost',
      port: parseInt(process.env.DB_PORT, 10) || 5432,
      database: process.env.DB_NAME || 'bi_dashboard',
      user: process.env.DB_USER || 'postgres',
      password: process.env.DB_PASSWORD || '',
    };

const pool = new Pool({
  ...poolConfig,
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 5000,
});

pool.on('error', (err) => {
  // eslint-disable-next-line no-console
  console.error('Unexpected PostgreSQL pool error:', err.message);
});

/**
 * Run a single query against the pool.
 * @param {string} text - SQL query text
 * @param {Array} params - query parameters
 */
const query = (text, params) => pool.query(text, params);

/**
 * Get a single client from the pool for transactions.
 * Caller is responsible for calling client.release().
 */
const getClient = () => pool.connect();

module.exports = { pool, query, getClient };
