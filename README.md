# Pulse BI — Data Analytics & Business Intelligence Dashboard

A full-stack, production-style **Business Intelligence Dashboard** built for analyzing
revenue, customers, products, and orders. Built with **React (Vite)**, **Node.js +
Express**, and **PostgreSQL**.

---

## ✨ Features

- **Secure Authentication** — JWT-based login with bcrypt password hashing
- **Role-Based Access Control** — `Admin` (full access incl. user management, imports,
  deletes) and `Analyst` (read/write access to data, no destructive/admin actions)
- **KPI Monitoring** — Revenue, Profit, Orders, Active Customers, Average Order Value
- **Interactive Charts** — Line, Bar, and Doughnut charts (Chart.js) for sales trends,
  monthly reports, regional breakdowns, and customer segments
- **Customer Analytics** — Segment breakdown, top customers by lifetime value, new vs.
  returning customers
- **Product Analytics** — Top sellers, category breakdown, low-stock alerts
- **Full CRUD** — Customers, Products, and Orders (with transactional multi-line-item
  order creation)
- **Search, Filter & Pagination** — On every data table in the app
- **CSV / Excel Import** — Bulk-import customers and products (Admin only)
- **PDF / Excel Export** — Download a business summary PDF report, or export
  Customers / Products / Orders to Excel
- **Audit Logging** — All create/update/delete/import/export/login actions are logged
- **Responsive, Professional UI** — Built with Tailwind CSS, works on mobile/tablet/desktop

---

## 🗂 Project Structure

```
bi-dashboard/
├── backend/                 # Node.js + Express API
│   ├── config/db.js         # PostgreSQL connection pool
│   ├── controllers/         # Route handler logic
│   ├── middleware/          # Auth, RBAC, validation, error handling, uploads
│   ├── routes/               # Express route definitions
│   ├── scripts/
│   │   ├── migrate.js       # Applies database/schema.sql
│   │   └── seed.js          # Seeds realistic sample data
│   ├── utils/                # JWT, error class, audit logger, file parser
│   ├── uploads/              # Temp storage for uploaded import files
│   ├── .env.example
│   ├── package.json
│   └── server.js
│
├── frontend/                 # React (Vite) SPA
│   ├── src/
│   │   ├── components/       # Reusable UI (Sidebar, Topbar, Modal, KpiCard, etc.)
│   │   ├── context/AuthContext.jsx
│   │   ├── hooks/useDebounce.js
│   │   ├── pages/             # Login, Dashboard, Customers, Products, Orders, Reports, Admin, Profile
│   │   ├── services/          # Axios instance + API endpoint functions
│   │   ├── utils/              # Formatting helpers, Chart.js setup
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── .env.example
│   ├── tailwind.config.js
│   ├── vite.config.js
│   └── package.json
│
├── database/
│   └── schema.sql            # Full PostgreSQL schema (tables, views, triggers, indexes)
│
├── sample-data/               # Sample CSV/XLSX files to test the Import feature
│
└── README.md                  # You are here
```

---

## 🛠 Tech Stack

| Layer       | Technology                                              |
|-------------|----------------------------------------------------------|
| Frontend    | React 18 (Vite), Tailwind CSS, Chart.js, React Router, Axios |
| Backend     | Node.js, Express.js, JWT, bcryptjs, Multer               |
| Database    | PostgreSQL (raw `pg` driver, no ORM)                      |
| Import      | csv-parse, xlsx (SheetJS)                                  |
| Export      | exceljs (Excel), pdfkit (PDF)                              |

---

## 🚀 Quick Start

See **[INSTALLATION.md](./INSTALLATION.md)** for full step-by-step setup instructions.

In short:

```bash
# 1. Database
createdb bi_dashboard
cd backend && cp .env.example .env   # then edit DB credentials
npm install
npm run migrate
npm run seed

# 2. Backend
npm run dev          # runs on http://localhost:5000

# 3. Frontend (new terminal)
cd ../frontend
npm install
npm run dev           # runs on http://localhost:5173
```

### Demo Login Credentials (created by the seed script)

| Role    | Email                     | Password     |
|---------|----------------------------|--------------|
| Admin   | admin@bidashboard.com      | Admin@123    |
| Analyst | analyst@bidashboard.com    | Analyst@123  |

---

## 🔐 Roles & Permissions

| Action                          | Admin | Analyst |
|----------------------------------|:-----:|:-------:|
| View dashboard, charts, reports  |  ✅   |   ✅    |
| Create / edit customers, products, orders | ✅ | ✅ |
| Delete customers, products, orders | ✅  |   ❌    |
| Import CSV/Excel data            |  ✅   |   ❌    |
| Export PDF/Excel reports         |  ✅   |   ✅    |
| Manage team members (add/remove/role) | ✅ | ❌  |

---

## 📡 API Overview

All endpoints are prefixed with `/api`. All routes except `/auth/login` and
`/health` require a `Bearer <token>` Authorization header.

| Method | Endpoint                          | Description                         | Access      |
|--------|-------------------------------------|---------------------------------------|-------------|
| POST   | `/auth/login`                       | Log in, returns JWT                   | Public      |
| GET    | `/auth/me`                          | Get current user profile              | Private     |
| POST   | `/auth/register`                    | Create a new user                     | Admin       |
| PUT    | `/auth/change-password`             | Change own password                   | Private     |
| GET    | `/dashboard/kpis`                   | Revenue/profit/orders/customers KPIs  | Private     |
| GET    | `/dashboard/sales-trend`            | Time-series revenue/profit data       | Private     |
| GET    | `/dashboard/monthly-report`         | Monthly aggregated report             | Private     |
| GET    | `/dashboard/customer-analytics`     | Segment/top-customer analytics        | Private     |
| GET    | `/dashboard/region-breakdown`       | Revenue by region                     | Private     |
| GET/POST/PUT/DELETE | `/customers`, `/customers/:id` | Customer CRUD                  | Private (delete: Admin) |
| GET/POST/PUT/DELETE | `/products`, `/products/:id`   | Product CRUD                   | Private (delete: Admin) |
| GET    | `/products/analytics/summary`       | Top products, categories, low stock   | Private     |
| GET/POST/PUT/DELETE | `/orders`, `/orders/:id`       | Order CRUD (transactional)     | Private (delete: Admin) |
| POST   | `/import/customers`                 | Import customers from CSV/Excel       | Admin       |
| POST   | `/import/products`                  | Import products from CSV/Excel        | Admin       |
| GET    | `/export/customers/excel`           | Download customers as .xlsx           | Private     |
| GET    | `/export/products/excel`            | Download products as .xlsx            | Private     |
| GET    | `/export/orders/excel`              | Download orders as .xlsx               | Private     |
| GET    | `/export/summary/pdf`               | Download business summary as .pdf      | Private     |
| GET/PUT/DELETE | `/users`, `/users/:id/...`    | Team member management                 | Admin       |

---

## 🗄 Database Schema Summary

- **users** — id, name, email, password_hash, role (`admin`/`analyst`), is_active
- **customers** — id, name, email, phone, company, city/state/country, segment, status
- **products** — id, name, sku, category, price, cost, stock_quantity, reorder_level, status
- **orders** — id, order_number, customer_id, status, order_date, total_amount, total_cost, profit, payment_method, region
- **order_items** — id, order_id, product_id, quantity, unit_price, unit_cost, line_total
- **audit_logs** — id, user_id, action, entity, entity_id, details (JSONB), created_at
- **Views**: `monthly_sales_summary`, `product_performance` (used by reports/analytics)

Full DDL with indexes, foreign keys, triggers (`updated_at` auto-update), and enums is in
[`database/schema.sql`](./database/schema.sql).

---

## 📥 Importing Data

Sample files to test the import feature are in [`sample-data/`](./sample-data):
- `sample_customers_import.csv` / `.xlsx`
- `sample_products_import.csv` / `.xlsx`

Required columns:
- **Customers**: `name` (required), `email`, `phone`, `company`, `city`, `state`, `country`, `segment`, `status`
- **Products**: `name` (required), `price` (required), `sku`, `category`, `cost`, `stock_quantity`, `reorder_level`, `status`

Column headers are case-insensitive and spaces are normalized to underscores
automatically (e.g. "Stock Quantity" → `stock_quantity`).

---

## 🧪 Notes on Production Readiness

- Passwords are hashed with bcrypt (10 salt rounds); JWTs expire after 8h by default
- All SQL queries use parameterized statements (no SQL injection risk)
- Centralized error handling with PostgreSQL-specific error code translation
- Helmet, CORS, and rate-limiting (on `/auth/login`) are enabled
- Order creation is wrapped in a database transaction (rolls back on any failure)
- Input validation via `express-validator` on all write endpoints

---

## 📄 License

This project was built as an internship/portfolio submission and is free to use,
modify, and extend.
