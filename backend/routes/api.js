const express = require("express");
const router = express.Router();
const crypto = require("crypto");
const db = require("../config/database");

const httpError = (status, message) => Object.assign(new Error(message), { status });
const ORDER_TYPES = ["dine_in", "takeaway", "delivery", "partner"];
const PAYMENT_REFS = ["order", "purchase", "event", "partner_invoice", "expense"];
const PAYMENT_METHODS = ["cash", "bank_transfer", "card", "other"];

// Only accept known columns, and ignore blank "" values from empty form inputs
// (MySQL rejects "" for INT / DATE / TIME columns).
const pickFields = (cfg, body = {}) =>
  cfg.columns.filter(c => body[c] !== undefined && body[c] !== null && body[c] !== "");

const resources = {
  menu: {
    table: "menu_items",
    columns: ["name", "description", "price", "category_id", "is_available"],
    order: "id DESC"
  },
  partners: {
    table: "partners",
    columns: ["organization_name", "partner_type", "contact_person", "phone", "email", "address", "agreed_price_note"],
    order: "id DESC"
  },
  suppliers: {
    table: "suppliers",
    columns: ["supplier_name", "contact_person", "phone", "email", "address"],
    order: "id DESC"
  },
  inventory: {
    table: "ingredients",
    columns: ["name", "unit", "quantity", "reorder_level"],
    order: "name ASC"
  },
  employees: {
    table: "employees",
    columns: ["full_name", "phone", "job_title", "salary", "employment_status"],
    order: "id DESC"
  },
  events: {
    table: "events",
    columns: ["customer_name", "phone", "event_type", "service_type", "event_date", "event_time", "location", "guest_count", "package_name", "total_amount", "deposit_amount", "status", "notes"],
    order: "event_date ASC"
  },
  expenses: {
    table: "expenses",
    columns: ["title", "category", "amount", "expense_date", "note"],
    order: "expense_date DESC"
  }
};

router.get("/dashboard", async (req, res, next) => {
  try {
    const [[menu]] = await db.query("SELECT COUNT(*) AS total FROM menu_items");
    const [[partners]] = await db.query("SELECT COUNT(*) AS total FROM partners");
    const [[orders]] = await db.query("SELECT COUNT(*) AS total FROM orders WHERE DATE(created_at)=CURDATE()");
    const [[sales]] = await db.query("SELECT COALESCE(SUM(total_amount),0) AS total FROM orders WHERE DATE(created_at)=CURDATE() AND order_status <> 'cancelled'");
    const [[events]] = await db.query("SELECT COUNT(*) AS total FROM events WHERE status IN ('requested','quoted','confirmed','preparing')");
    const [recent] = await db.query("SELECT id, order_code, customer_name, order_type, total_amount, order_status, created_at FROM orders ORDER BY id DESC LIMIT 6");
    res.json({ stats: { menu: menu.total, partners: partners.total, orders: orders.total, sales: sales.total, events: events.total }, recent });
  } catch (err) { next(err); }
});

router.get("/reports/summary", async (req, res, next) => {
  try {
    const [[sales]] = await db.query("SELECT COALESCE(SUM(total_amount),0) total FROM orders WHERE order_status <> 'cancelled'");
    const [[purchases]] = await db.query("SELECT COALESCE(SUM(total_amount),0) total FROM purchases WHERE status <> 'cancelled'");
    const [[expenses]] = await db.query("SELECT COALESCE(SUM(amount),0) total FROM expenses");
    res.json({ sales: sales.total, purchases: purchases.total, expenses: expenses.total, estimatedGross: Number(sales.total)-Number(purchases.total)-Number(expenses.total) });
  } catch (err) { next(err); }
});

for (const [key, cfg] of Object.entries(resources)) {
  router.get(`/${key}`, async (req, res, next) => {
    try {
      const [rows] = await db.query(`SELECT * FROM ${cfg.table} ORDER BY ${cfg.order}`);
      res.json(rows);
    } catch (err) { next(err); }
  });

  router.post(`/${key}`, async (req, res, next) => {
    try {
      const fields = pickFields(cfg, req.body);
      if (!fields.length) return res.status(400).json({ message: "No valid fields supplied." });
      const values = fields.map(c => req.body[c]);
      const placeholders = fields.map(() => "?").join(",");
      const [result] = await db.query(
        `INSERT INTO ${cfg.table} (${fields.join(",")}) VALUES (${placeholders})`, values
      );
      const [rows] = await db.query(`SELECT * FROM ${cfg.table} WHERE id=?`, [result.insertId]);
      res.status(201).json(rows[0]);
    } catch (err) { next(err); }
  });

  router.put(`/${key}/:id`, async (req, res, next) => {
    try {
      const fields = pickFields(cfg, req.body);
      if (!fields.length) return res.status(400).json({ message: "No valid fields supplied." });
      const values = fields.map(c => req.body[c]);
      const [result] = await db.query(
        `UPDATE ${cfg.table} SET ${fields.map(c => `${c}=?`).join(",")} WHERE id=?`,
        [...values, req.params.id]
      );
      if (!result.affectedRows) return res.status(404).json({ message: "Record not found." });
      const [rows] = await db.query(`SELECT * FROM ${cfg.table} WHERE id=?`, [req.params.id]);
      res.json(rows[0]);
    } catch (err) { next(err); }
  });

  router.delete(`/${key}/:id`, async (req, res, next) => {
    try {
      const [result] = await db.query(`DELETE FROM ${cfg.table} WHERE id=?`, [req.params.id]);
      if (!result.affectedRows) return res.status(404).json({ message: "Record not found." });
      res.json({ message: "Record deleted." });
    } catch (err) { next(err); }
  });
}

router.get("/orders", async (req, res, next) => {
  try {
    const [rows] = await db.query("SELECT * FROM orders ORDER BY id DESC LIMIT 200");
    res.json(rows);
  } catch (err) { next(err); }
});

router.post("/orders", async (req, res, next) => {
  const { customer_name, order_type = "dine_in", partner_id = null, table_number = null, items = [], notes = "" } = req.body;
  if (!Array.isArray(items) || items.length === 0 || items.length > 100) return res.status(400).json({ message: "Add at least one menu item." });
  if (!ORDER_TYPES.includes(order_type)) return res.status(400).json({ message: "Invalid order type." });
  let conn;
  try {
    conn = await db.getConnection();
    await conn.beginTransaction();
    let total = 0;
    const orderCode = `FH-${Date.now()}-${crypto.randomInt(100, 1000)}`;
    const [order] = await conn.query(
      "INSERT INTO orders (order_code,customer_name,order_type,partner_id,table_number,notes) VALUES (?,?,?,?,?,?)",
      [orderCode, customer_name || "Walk-in customer", order_type, partner_id, table_number, notes]
    );
    for (const item of items) {
      const [menuRows] = await conn.query("SELECT id,price FROM menu_items WHERE id=? AND is_available=1", [item.menu_item_id]);
      if (!menuRows.length) throw httpError(400, `Menu item ${item.menu_item_id} is unavailable.`);
      const qty = Math.min(1000, Math.max(1, Math.floor(Number(item.quantity)) || 1));
      const price = Number(menuRows[0].price);
      const line = price * qty;
      total += line;
      await conn.query("INSERT INTO order_items (order_id,menu_item_id,quantity,unit_price,line_total) VALUES (?,?,?,?,?)",
        [order.insertId, item.menu_item_id, qty, price, line]);
    }
    await conn.query("UPDATE orders SET total_amount=? WHERE id=?", [total, order.insertId]);
    await conn.commit();
    res.status(201).json({ id: order.insertId, order_code: orderCode, total_amount: total });
  } catch (err) {
    if (conn) { try { await conn.rollback(); } catch (_) {} }
    next(err);
  } finally { if (conn) conn.release(); }
});

router.post("/payments", async (req, res, next) => {
  try {
    const { reference_type, reference_id, amount, payment_method = "cash", note = "" } = req.body;
    if (!reference_type || !reference_id || !(Number(amount) > 0)) return res.status(400).json({ message: "Reference and a positive amount are required." });
    if (!PAYMENT_REFS.includes(reference_type) || !PAYMENT_METHODS.includes(payment_method)) return res.status(400).json({ message: "Invalid reference type or payment method." });
    const [result] = await db.query(
      "INSERT INTO payments (reference_type,reference_id,amount,payment_method,note) VALUES (?,?,?,?,?)",
      [reference_type, reference_id, amount, payment_method, note]
    );
    res.status(201).json({ id: result.insertId, message: "Payment recorded." });
  } catch (err) { next(err); }
});

module.exports = router;
