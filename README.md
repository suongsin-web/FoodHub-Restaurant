# FoodHub Restaurant Management System

A bilingual (English/Khmer) full-stack starter system using HTML, CSS, JavaScript, Node.js, Express.js and MySQL.

## Included in this starter
- Modern Light responsive admin dashboard
- English / Khmer interface toggle
- Dashboard summary and recent orders
- Menu, partner, inventory, employee, event and expense record management (list/add/edit/delete API foundation; UI currently supports list/add)
- Customer order creation with MySQL transaction
- Basic payment recording API
- Reports summary API
- MySQL schema and sample menu/ingredient data

## Requirements
- Node.js 18+
- MySQL 8+
- npm

## Deploy to AWS
See `DEPLOY_KM.md` (Khmer) and the `deploy/` folder (Nginx, PM2, backup, DB user).

## Setup
1. Create the database by importing `database/foodhub.sql` using MySQL Workbench or phpMyAdmin.
2. Copy `.env.example` to `.env`.
3. Update database credentials and set `ADMIN_USER` / `ADMIN_PASS` in `.env` (the site now requires this login).
4. Open a terminal in the project folder and run:

   ```bash
   npm install
   npm run dev
   ```

5. Open http://localhost:3000

## API examples
- `GET /api/health`
- `GET /api/dashboard`
- `GET /api/menu`
- `POST /api/menu`
- `GET /api/partners`
- `POST /api/partners`
- `GET /api/inventory`
- `POST /api/inventory`
- `GET /api/orders`
- `POST /api/orders`
- `POST /api/payments`
- `GET /api/reports/summary`

## Important development notes
This is a development starter, not a production-ready business system. Before real business use, implement:
- Per-user authentication (password hashing, sessions/JWT) — the site currently uses one shared Basic Auth login
- Role-based authorization on every protected API route
- Partner-specific data access and portal
- Full purchase receiving and automatic stock movement transactions
- Recipe/BOM ingredient deduction when orders are completed
- Payment-to-reference validation, refunds and reconciliation
- Input validation, audit logs, backups, HTTPS and deployment hardening
- Multi-item order UI and full edit/delete screens
- Tests and database migration management

Never put real passwords or secrets in source control.
