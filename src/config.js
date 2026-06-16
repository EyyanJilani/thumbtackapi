const path = require("path");
require("dotenv").config({ path: path.join(__dirname, "..", ".env"), quiet: true });

function required(name) {
  const value = process.env[name];
  if (!value || !value.trim()) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value.trim();
}

module.exports = {
  port: Number(process.env.PORT || 5000),
  environment: process.env.NODE_ENV || "development",
  database: {
    host: required("DB_HOST"),
    port: Number(process.env.DB_PORT || 3306),
    user: required("DB_USER"),
    password: required("DB_PASS"),
    name: required("DB_NAME")
  },
  email: {
    tenantId: required("TENANT_ID"),
    clientId: required("CLIENT_ID"),
    clientSecret: required("CLIENT_SECRET"),
    sender: required("EMAIL_USER"),
    recipients: required("EMAIL_RECEIVER")
      .split(/[;,]/)
      .map((value) => value.trim())
      .filter(Boolean)
  },
  webhook: {
    customHeaderName: (process.env.WEBHOOK_HEADER_NAME || "").trim(),
    customHeaderValue: (process.env.WEBHOOK_HEADER_VALUE || "").trim()
  }
};
