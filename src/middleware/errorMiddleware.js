const logger = require("../utils/logger");

function notFoundHandler(req, res) {
  res.status(404).json({
    success: false,
    message: "Route not found"
  });
}

function errorHandler(error, req, res, next) {
  logger.error("Unhandled request error", {
    method: req.method,
    path: req.originalUrl,
    error: error.message,
    stack: error.stack
  });

  if (res.headersSent) return next(error);

  return res.status(500).json({
    success: false,
    message: "Internal Server Error",
    error: process.env.NODE_ENV === "development" ? error.message : undefined
  });
}

module.exports = { notFoundHandler, errorHandler };
