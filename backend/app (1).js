const express = require("express");
const path = require("path");
const crypto = require("crypto");
const api = require("./routes/api");

const app = express();
app.disable("x-powered-by");
app.use(express.json({ limit: "100kb" }));
app.use(express.urlencoded({ extended: true, limit: "100kb" }));

// Health check: no login needed (for monitoring / load balancer)
app.get("/api/health", (req, res) => res.json({ status: "ok", app: "FoodHub" }));

// ---- Login (HTTP Basic Auth) -------------------------------------------
// Protects BOTH the website and the API. Credentials come from .env
const digest = v => crypto.createHash("sha256").update(String(v)).digest();
const safeEqual = (a, b) => crypto.timingSafeEqual(digest(a), digest(b));

function requireLogin(req, res, next) {
  const { ADMIN_USER, ADMIN_PASS } = process.env;
  if (!ADMIN_USER || !ADMIN_PASS) {
    return res.status(500).send("Server login is not configured.");
  }
  const [scheme, encoded] = (req.headers.authorization || "").split(" ");
  if (scheme === "Basic" && encoded) {
    const decoded = Buffer.from(encoded, "base64").toString("utf8");
    const i = decoded.indexOf(":");
    if (i >= 0) {
      const userOk = safeEqual(decoded.slice(0, i), ADMIN_USER);
      const passOk = safeEqual(decoded.slice(i + 1), ADMIN_PASS);
      if (userOk && passOk) return next();
    }
  }
  res.set("WWW-Authenticate", 'Basic realm="FoodHub", charset="UTF-8"');
  res.status(401).send("Login required");
}
app.use(requireLogin);
// -------------------------------------------------------------------------

app.use("/api", api);
app.use("/api", (req, res) => res.status(404).json({ message: "Not found." }));
app.use(express.static(path.join(__dirname, "../frontend")));

// Central error handler: never leak SQL / internal details to the browser
app.use((err, req, res, next) => {
  let status = err.status || err.statusCode || 500;
  let message = err.message;

  if (err.code === "ER_NO_REFERENCED_ROW_2") { status = 400; message = "Related record does not exist (check the ID)."; }
  else if (err.code === "ER_ROW_IS_REFERENCED_2") { status = 409; message = "This record is in use and cannot be deleted."; }
  else if (["ER_DATA_TOO_LONG", "ER_TRUNCATED_WRONG_VALUE", "ER_TRUNCATED_WRONG_VALUE_FOR_FIELD", "ER_WRONG_VALUE_FOR_TYPE", "ER_WARN_DATA_OUT_OF_RANGE", "ER_BAD_NULL_ERROR"].includes(err.code)) {
    status = 400; message = "Invalid data. Please check the fields and try again.";
  } else if (err.code === "ER_DUP_ENTRY") { status = 409; message = "Duplicate record."; }

  if (status >= 500) {
    console.error(err);
    message = "Internal server error.";
  }
  res.status(status).json({ message });
});

module.exports = app;
