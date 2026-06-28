# Installation Guide

This guide walks through setting up **Pulse BI** from a completely fresh machine.
Estimated time: 10–15 minutes.

---

## Prerequisites

Install these first if you don't already have them:

| Tool        | Minimum Version | Check with        |
|-------------|------------------|--------------------|
| Node.js     | 18.x             | `node --version`   |
| npm         | 9.x              | `npm --version`    |
| PostgreSQL  | 13.x             | `psql --version`   |

---

## Step 1 — Create the PostgreSQL database

**Option A: Using `createdb` (command line)**
```bash
createdb bi_dashboard
```

**Option B: Using `psql`**
```bash
psql -U postgres
```
Then inside the psql prompt:
```sql
CREATE DATABASE bi_dashboard;
\q
```

**Option C: Using a GUI tool** (pgAdmin, TablePlus, DBeaver, etc.)
Just create a new database named `bi_dashboard` (or any name you like — you'll set it
in the `.env` file next).

---

## Step 2 — Configure the backend

```bash
cd backend
cp .env.example .env
```

Open `.env` in a text editor and fill in your PostgreSQL credentials:

```env
DB_HOST=localhost
DB_PORT=5432
DB_NAME=bi_dashboard
DB_USER=postgres
DB_PASSWORD=jeeva29

JWT_SECRET=replace_this_with_a_long_random_string
```

> 💡 Tip: Generate a strong `JWT_SECRET` with:
> `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`

---

## Step 3 — Install backend dependencies

```bash
npm install
```

This installs Express, pg, bcryptjs, jsonwebtoken, multer, exceljs, pdfkit, xlsx,
csv-parse, and all other backend dependencies listed in `package.json`.

---

## Step 4 — Apply the database schema

```bash
npm run migrate
```

This runs `database/schema.sql` against your database, creating all tables, enums,
indexes, triggers, and views. You should see:
```
Schema applied successfully.
```

> If you get a connection error here, double-check your `.env` values from Step 2.

---

## Step 5 — Seed realistic sample data

```bash
npm run seed
```

This populates the database with:
- 2 demo users (1 Admin, 1 Analyst)
- 40 customers across major Indian cities
- 30 products across 6 categories
- ~260 orders spread across the last 12 months, with line items

You'll see progress logs and, at the end, the demo login credentials.

> ⚠️ Re-running `npm run seed` will **wipe and re-seed** all data (it runs `TRUNCATE`
> first). Don't run it again once you've added your own real data.

---

## Step 6 — Start the backend server

```bash
npm run dev
```

You should see:
```
BI Dashboard API server running on port 5000 [development]
```

Leave this terminal running. Test it's alive by visiting:
`http://localhost:5000/api/health`

---

## Step 7 — Install & start the frontend

Open a **new terminal window**, then:

```bash
cd frontend
npm install
npm run dev
```

You should see Vite's local server URL, typically:
```
Local:   http://localhost:5173/
```

---

## Step 8 — Log in

Open `http://localhost:5173` in your browser. Use the demo credentials:

| Role    | Email                     | Password     |
|---------|----------------------------|--------------|
| Admin   | admin@bidashboard.com      | Admin@123    |
| Analyst | analyst@bidashboard.com    | Analyst@123  |

The Login page also has **"Use Admin" / "Use Analyst"** buttons that auto-fill these
for you.

---

## Troubleshooting

**`ECONNREFUSED` or `password authentication failed` when running `npm run migrate`**
→ PostgreSQL isn't running, or your `.env` credentials are wrong. Confirm Postgres is
running (`pg_isready` or check your service manager) and that the user/password/db
name in `.env` match what you created in Step 1.

**Frontend shows "Network Error" / can't reach the API**
→ Make sure the backend (`npm run dev` in `backend/`) is running on port 5000 *before*
starting the frontend. The Vite dev server proxies `/api` requests to it (see
`frontend/vite.config.js`).

**Port 5000 or 5173 already in use**
→ Change `PORT` in `backend/.env`, or pass `--port` to Vite (`npm run dev -- --port 5174`).
If you change the backend port, also update the proxy target in
`frontend/vite.config.js`.

**Login fails with "Invalid email or password" even with demo credentials**
→ Run `npm run seed` again from the `backend` folder to make sure demo users exist.

**Import fails with "Only CSV and Excel files are allowed"**
→ Confirm your file has a `.csv`, `.xlsx`, or `.xls` extension. Sample files to test
with are provided in `sample-data/`.

---

## Production Deployment Notes

- Set `NODE_ENV=production` in the backend `.env`
- Set `CLIENT_ORIGIN` to your deployed frontend's URL (for CORS)
- Run `npm run build` in `frontend/` to produce a static `dist/` folder, and serve it
  via any static host (Vercel, Netlify, Nginx, etc.)
- Use a process manager (PM2, systemd, or a container) to keep the backend alive
- Use a managed PostgreSQL instance (RDS, Supabase, Neon, Railway, etc.) and set
  `DATABASE_URL` in `.env` instead of individual `DB_*` variables
