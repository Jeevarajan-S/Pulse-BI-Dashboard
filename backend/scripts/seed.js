/**
 * Seeds the database with realistic sample business data:
 * - 2 demo users (admin + analyst)
 * - 40 customers (Indian cities/companies)
 * - 30 products across categories
 * - ~250 orders spread over the last 12 months with line items
 *
 * Usage: npm run seed
 * WARNING: This clears existing data in these tables before seeding.
 */
require('dotenv').config();
const bcrypt = require('bcryptjs');
const { pool } = require('../config/db');

const CITIES = [
  { city: 'Mumbai', state: 'Maharashtra' },
  { city: 'Delhi', state: 'Delhi' },
  { city: 'Bengaluru', state: 'Karnataka' },
  { city: 'Hyderabad', state: 'Telangana' },
  { city: 'Chennai', state: 'Tamil Nadu' },
  { city: 'Pune', state: 'Maharashtra' },
  { city: 'Kolkata', state: 'West Bengal' },
  { city: 'Ahmedabad', state: 'Gujarat' },
  { city: 'Jaipur', state: 'Rajasthan' },
  { city: 'Lucknow', state: 'Uttar Pradesh' },
  { city: 'Chandigarh', state: 'Chandigarh' },
  { city: 'Kochi', state: 'Kerala' },
];

const REGIONS = ['North', 'South', 'East', 'West', 'Central'];
const SEGMENTS = ['Retail', 'Corporate', 'SMB', 'Enterprise'];
const PAYMENT_METHODS = ['Card', 'UPI', 'Net Banking', 'Cash on Delivery', 'Wallet'];

const FIRST_NAMES = [
  'Aarav', 'Vivaan', 'Aditya', 'Vihaan', 'Arjun', 'Sai', 'Reyansh', 'Krishna', 'Ishaan', 'Rohan',
  'Ananya', 'Diya', 'Saanvi', 'Aadhya', 'Kiara', 'Myra', 'Pari', 'Anika', 'Navya', 'Riya',
  'Rahul', 'Amit', 'Sanjay', 'Vikram', 'Suresh', 'Priya', 'Neha', 'Pooja', 'Kavya', 'Meera',
];
const LAST_NAMES = [
  'Sharma', 'Verma', 'Gupta', 'Patel', 'Iyer', 'Reddy', 'Nair', 'Singh', 'Mehta', 'Kapoor',
  'Joshi', 'Rao', 'Desai', 'Agarwal', 'Malhotra', 'Chopra', 'Bose', 'Pillai', 'Menon', 'Saxena',
];
const COMPANY_PREFIXES = [
  'Nimbus', 'Vertex', 'Bluepeak', 'Crestline', 'Orbit', 'Sundial', 'Lattice', 'Northwind',
  'Brightedge', 'Falcon', 'Meridian', 'Cobalt', 'Skyline', 'Pinnacle', 'Quantum', 'Solstice',
];
const COMPANY_SUFFIXES = ['Technologies', 'Solutions', 'Industries', 'Retail Pvt Ltd', 'Enterprises', 'Systems', 'Trading Co'];

const PRODUCT_CATALOG = [
  // Electronics
  { name: 'Wireless Bluetooth Headphones', category: 'Electronics', price: 2499, cost: 1400 },
  { name: '4K Smart LED TV 43-inch', category: 'Electronics', price: 28999, cost: 21000 },
  { name: 'Portable Power Bank 20000mAh', category: 'Electronics', price: 1799, cost: 950 },
  { name: 'Smartwatch Fitness Tracker', category: 'Electronics', price: 3499, cost: 1900 },
  { name: 'USB-C Fast Charger 65W', category: 'Electronics', price: 1299, cost: 650 },
  { name: 'Wireless Mouse', category: 'Electronics', price: 799, cost: 350 },
  { name: 'Mechanical Keyboard RGB', category: 'Electronics', price: 3999, cost: 2200 },
  { name: 'Noise Cancelling Earbuds', category: 'Electronics', price: 4499, cost: 2600 },
  // Home & Kitchen
  { name: 'Stainless Steel Cookware Set', category: 'Home & Kitchen', price: 3299, cost: 1900 },
  { name: 'Electric Kettle 1.8L', category: 'Home & Kitchen', price: 1099, cost: 550 },
  { name: 'Air Fryer 4L', category: 'Home & Kitchen', price: 5999, cost: 3700 },
  { name: 'Mixer Grinder 750W', category: 'Home & Kitchen', price: 2899, cost: 1700 },
  { name: 'Memory Foam Pillow Set', category: 'Home & Kitchen', price: 1499, cost: 750 },
  { name: 'Ceramic Dinner Set 24pc', category: 'Home & Kitchen', price: 2199, cost: 1200 },
  // Fashion
  { name: "Men's Cotton Formal Shirt", category: 'Fashion', price: 899, cost: 420 },
  { name: "Women's Ethnic Kurta Set", category: 'Fashion', price: 1599, cost: 800 },
  { name: 'Running Shoes', category: 'Fashion', price: 2799, cost: 1500 },
  { name: 'Leather Wallet', category: 'Fashion', price: 699, cost: 320 },
  { name: 'Denim Jeans', category: 'Fashion', price: 1399, cost: 700 },
  { name: 'Sunglasses UV Protection', category: 'Fashion', price: 999, cost: 450 },
  // Office Supplies
  { name: 'Ergonomic Office Chair', category: 'Office Supplies', price: 7999, cost: 4800 },
  { name: 'Adjustable Laptop Stand', category: 'Office Supplies', price: 1199, cost: 600 },
  { name: 'A4 Paper Ream (500 sheets)', category: 'Office Supplies', price: 299, cost: 180 },
  { name: 'Whiteboard 3x2 ft', category: 'Office Supplies', price: 1899, cost: 1100 },
  { name: 'Premium Notebook Set', category: 'Office Supplies', price: 449, cost: 200 },
  // Beauty & Personal Care
  { name: 'Herbal Face Wash Combo', category: 'Beauty & Personal Care', price: 599, cost: 280 },
  { name: 'Hair Dryer 1800W', category: 'Beauty & Personal Care', price: 1499, cost: 800 },
  { name: 'Electric Trimmer Kit', category: 'Beauty & Personal Care', price: 1299, cost: 700 },
  // Sports & Fitness
  { name: 'Yoga Mat Premium', category: 'Sports & Fitness', price: 899, cost: 420 },
  { name: 'Adjustable Dumbbell Set 10kg', category: 'Sports & Fitness', price: 3299, cost: 1950 },
];

const randomInt = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
const randomFloat = (min, max, decimals = 2) => parseFloat((Math.random() * (max - min) + min).toFixed(decimals));
const pick = (arr) => arr[randomInt(0, arr.length - 1)];

const randomDateWithinLastMonths = (months) => {
  const now = new Date();
  const past = new Date();
  past.setMonth(now.getMonth() - months);
  const time = past.getTime() + Math.random() * (now.getTime() - past.getTime());
  return new Date(time).toISOString().slice(0, 10);
};

const seed = async () => {
  const client = await pool.connect();
  try {
    console.log('Clearing existing data...');
    await client.query('BEGIN');
    await client.query('TRUNCATE TABLE audit_logs, order_items, orders, products, customers, users RESTART IDENTITY CASCADE');

    // --- Users ---------------------------------------------------
    console.log('Seeding users...');
    const adminHash = await bcrypt.hash('Admin@123', 10);
    const analystHash = await bcrypt.hash('Analyst@123', 10);

    await client.query(
      `INSERT INTO users (name, email, password_hash, role) VALUES
       ($1, $2, $3, 'admin'), ($4, $5, $6, 'analyst')`,
      ['Admin User', 'admin@bidashboard.com', adminHash, 'Analyst User', 'analyst@bidashboard.com', analystHash]
    );

    // --- Customers -------------------------------------------------
    console.log('Seeding customers...');
    const customerIds = [];
    for (let i = 0; i < 40; i++) {
      const first = pick(FIRST_NAMES);
      const last = pick(LAST_NAMES);
      const name = `${first} ${last}`;
      const loc = pick(CITIES);
      const isCorporate = Math.random() > 0.5;
      const company = isCorporate ? `${pick(COMPANY_PREFIXES)} ${pick(COMPANY_SUFFIXES)}` : null;
      const email = `${first.toLowerCase()}.${last.toLowerCase()}${i}@example.com`;

      const result = await client.query(
        `INSERT INTO customers (name, email, phone, company, city, state, country, segment, status, created_at)
         VALUES ($1,$2,$3,$4,$5,$6,'India',$7,$8,$9) RETURNING id`,
        [
          name,
          email,
          `9${randomInt(100000000, 999999999)}`,
          company,
          loc.city,
          loc.state,
          pick(SEGMENTS),
          Math.random() > 0.1 ? 'active' : 'inactive',
          randomDateWithinLastMonths(18),
        ]
      );
      customerIds.push(result.rows[0].id);
    }

    // --- Products -------------------------------------------------
    console.log('Seeding products...');
    const productRows = [];
    for (let i = 0; i < PRODUCT_CATALOG.length; i++) {
      const p = PRODUCT_CATALOG[i];
      const sku = `SKU-${(i + 1).toString().padStart(4, '0')}`;
      const stock = randomInt(5, 300);
      const reorderLevel = randomInt(10, 30);

      const result = await client.query(
        `INSERT INTO products (name, sku, category, price, cost, stock_quantity, reorder_level, status)
         VALUES ($1,$2,$3,$4,$5,$6,$7,'active') RETURNING id, price, cost`,
        [p.name, sku, p.category, p.price, p.cost, stock, reorderLevel]
      );
      productRows.push(result.rows[0]);
    }

    // --- Orders + Order Items --------------------------------------
    console.log('Seeding orders and order items (this may take a moment)...');
    const ORDER_COUNT = 260;
    const statusWeights = ['completed', 'completed', 'completed', 'completed', 'pending', 'processing', 'cancelled', 'refunded'];

    for (let i = 0; i < ORDER_COUNT; i++) {
      const customerId = pick(customerIds);
      const orderDate = randomDateWithinLastMonths(12);
      const status = pick(statusWeights);
      const region = pick(REGIONS);
      const paymentMethod = pick(PAYMENT_METHODS);
      const orderNumber = `ORD-${(1000 + i).toString()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;

      const itemCount = randomInt(1, 4);
      const chosenProducts = new Set();
      while (chosenProducts.size < itemCount) {
        chosenProducts.add(pick(productRows));
      }

      let totalAmount = 0;
      let totalCost = 0;
      const lineItems = [];

      chosenProducts.forEach((prod) => {
        const quantity = randomInt(1, 5);
        const unitPrice = parseFloat(prod.price);
        const unitCost = parseFloat(prod.cost);
        const lineTotal = quantity * unitPrice;
        totalAmount += lineTotal;
        totalCost += quantity * unitCost;
        lineItems.push({ productId: prod.id, quantity, unitPrice, unitCost, lineTotal });
      });

      const profit = status === 'cancelled' ? 0 : totalAmount - totalCost;
      const effectiveTotal = status === 'cancelled' ? totalAmount : totalAmount;

      const orderResult = await client.query(
        `INSERT INTO orders (order_number, customer_id, status, order_date, total_amount, total_cost, profit, payment_method, region)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING id`,
        [orderNumber, customerId, status, orderDate, effectiveTotal, totalCost, profit, paymentMethod, region]
      );
      const orderId = orderResult.rows[0].id;

      for (const li of lineItems) {
        await client.query(
          `INSERT INTO order_items (order_id, product_id, quantity, unit_price, unit_cost, line_total)
           VALUES ($1,$2,$3,$4,$5,$6)`,
          [orderId, li.productId, li.quantity, li.unitPrice, li.unitCost, li.lineTotal]
        );
      }

      if (i % 50 === 0) console.log(`  ...${i}/${ORDER_COUNT} orders created`);
    }

    await client.query('COMMIT');
    console.log('\nSeed complete!');
    console.log('----------------------------------------');
    console.log('Demo login credentials:');
    console.log('  Admin   -> admin@bidashboard.com / Admin@123');
    console.log('  Analyst -> analyst@bidashboard.com / Analyst@123');
    console.log('----------------------------------------');
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Seeding failed:', err);
    process.exitCode = 1;
  } finally {
    client.release();
    await pool.end();
  }
};

seed();
