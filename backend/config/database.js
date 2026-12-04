const mysql = require("mysql2/promise");
require("dotenv").config();

// Cambodia = +07:00. AWS servers use UTC, so we force the MySQL session
// time zone so "today" (CURDATE) and saved timestamps match local time.
const TZ_OFFSET = process.env.TZ_OFFSET || "+07:00";

const pool = mysql.createPool({
  host: process.env.DB_HOST || "localhost",
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "",
  database: process.env.DB_NAME || "foodhub",
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  dateStrings: true,   // DATE/TIMESTAMP returned as plain strings (no day shift)
  charset: "utf8mb4"
});

pool.pool.on("connection", conn => {
  conn.query(`SET time_zone = '${TZ_OFFSET}'`);
});

module.exports = pool;
