module.exports = {
  apps: [{
    name: "foodhub",
    script: "backend/server.js",
    instances: 1,
    autorestart: true,
    max_memory_restart: "300M",
    env: { NODE_ENV: "production" }
  }]
};
