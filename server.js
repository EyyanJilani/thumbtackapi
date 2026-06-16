const path = require("path");
const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const morgan = require("morgan");

const config = require("./src/config");
const { initializeDatabase, pool } = require("./src/database");
const thumbtackRoutes = require("./src/routes/thumbtackRoutes");
const debugRoutes = require("./src/routes/debugRoutes");
const { errorHandler, notFoundHandler } = require("./src/middleware/errorMiddleware");
const logger = require("./src/utils/logger");

const app = express();

app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      connectSrc: ["'self'"]
    }
  }
}));
app.use(cors());
app.use(morgan("combined", { stream: logger.stream }));

app.use("/api/thumbtack", thumbtackRoutes);
app.use("/api/debug", express.json({ limit: "2mb" }), debugRoutes);
app.use(express.static(path.join(__dirname, "public")));

app.get("/health", async (req, res) => {
  await pool.query("SELECT 1");
  res.json({
    success: true,
    service: "Thumbtack Webhooks API",
    database: "connected",
    emailProvider: "Microsoft Graph",
    timestamp: new Date().toISOString()
  });
});

app.use(notFoundHandler);
app.use(errorHandler);

async function start() {
  try {
    await initializeDatabase();

    app.listen(config.port, () => {
      logger.info("Server started", {
        port: config.port,
        url: `http://localhost:${config.port}`
      });
      console.log(`Thumbtack Webhooks API: http://localhost:${config.port}`);
    });
  } catch (error) {
    logger.error("Server startup failed", { error: error.message, stack: error.stack });
    console.error("Server startup failed:", error.message);
    process.exitCode = 1;
  }
}

start();

module.exports = app;
