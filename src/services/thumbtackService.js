const leadRepository = require("../repositories/leadRepository");
const webhookLogRepository = require("../repositories/webhookLogRepository");
const emailService = require("./emailService");
const { extractLeadFields } = require("../utils/payloadExtractor");
const logger = require("../utils/logger");

async function receiveLead(rawBody, headers) {
  let payload = {};
  let parseError = null;

  try {
    payload = rawBody ? JSON.parse(rawBody) : {};
  } catch (error) {
    parseError = error.message;
    logger.warn("Webhook body was not valid JSON; raw payload will still be saved", { error: parseError });
  }

  const extracted = extractLeadFields(payload);
  const now = new Date();

  const lead = await leadRepository.create({
    ...extracted,
    rawPayload: rawBody || "",
    source: "Thumbtack",
    status: "New",
    createdDate: now,
    updatedDate: now
  });

  const email = await emailService.sendLeadNotification(lead);
  const response = {
    success: true,
    message: "Lead received",
    leadDatabaseId: lead.id,
    emailStatus: email.status
  };

  await webhookLogRepository.create({
    requestHeaders: JSON.stringify(headers),
    requestBody: rawBody || "",
    responseBody: JSON.stringify(response),
    createdDate: now
  });

  logger.info("Thumbtack webhook processed", {
    leadId: lead.id,
    externalLeadId: lead.leadId,
    emailStatus: email.status,
    parseError
  });

  return response;
}

module.exports = { receiveLead };
