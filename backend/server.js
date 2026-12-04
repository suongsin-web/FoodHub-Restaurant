require("dotenv").config();

const missing = ["DB_USER", "DB_NAME", "ADMIN_USER", "ADMIN_PASS"].filter(k => !process.env[k]);
if (missing.length) {
  console.error(`Missing required .env values: ${missing.join(", ")}`);
  process.exit(1);
}
if (/^change/i.test(process.env.ADMIN_PASS) || process.env.ADMIN_PASS.length < 8) {
  console.error("ADMIN_PASS is too weak. Use at least 8 characters and do not keep the example value.");
  process.exit(1);
}

const app = require("./app");
const PORT = process.env.PORT || 3000;
// 127.0.0.1 = only reachable through Nginx on the same server (safer)
const HOST = process.env.HOST || "127.0.0.1";

app.listen(PORT, HOST, () => {
  console.log(`FoodHub is running at http://${HOST}:${PORT}`);
});
