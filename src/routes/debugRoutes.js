const express = require("express");
const asyncHandler = require("../middleware/asyncHandler");
const emailLogRepository = require("../repositories/emailLogRepository");
const webhookLogRepository = require("../repositories/webhookLogRepository");
const config = require("../config");

const router = express.Router();

router.get("/email-logs", asyncHandler(async (req, res) => {
  const data = await emailLogRepository.getRecent(req.query.limit);
  res.json({ success: true, count: data.length, data });
}));

router.get("/webhook-logs", asyncHandler(async (req, res) => {
  const data = await webhookLogRepository.getRecent(req.query.limit);
  res.json({ success: true, count: data.length, data });
}));

router.get("/config", (req, res) => {
  res.json({
    success: true,
    data: {
      environment: config.environment,
      databaseHost: config.database.host,
      databaseName: config.database.name,
      emailProvider: "Microsoft Graph",
      sender: config.email.sender,
      recipients: config.email.recipients,
      webhookHeaderName: config.webhook.customHeaderName || null,
      webhookHeaderAuthEnabled: Boolean(config.webhook.customHeaderName && config.webhook.customHeaderValue),
      credentialsConfigured: Boolean(
        config.email.tenantId &&
        config.email.clientId &&
        config.email.clientSecret
      )
    }
  });
});

module.exports = router;
