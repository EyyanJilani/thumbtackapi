const config = require("../config");
const logger = require("../utils/logger");

function validateWebhookHeader(req, res, next) {
  const { customHeaderName, customHeaderValue } = config.webhook;

  if (!customHeaderName || !customHeaderValue) return next();

  const receivedValue = req.get(customHeaderName);
  if (receivedValue !== customHeaderValue) {
    logger.warn("Webhook rejected because custom header did not match", {
      headerName: customHeaderName,
      hasHeader: Boolean(receivedValue)
    });
    return res.status(401).json({
      success: false,
      message: "Invalid webhook header"
    });
  }

  return next();
}

module.exports = { validateWebhookHeader };
