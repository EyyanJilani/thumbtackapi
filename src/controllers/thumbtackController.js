const leadRepository = require("../repositories/leadRepository");
const thumbtackService = require("../services/thumbtackService");
const logger = require("../utils/logger");

async function receiveLead(req, res) {
  const rawBody = typeof req.body === "string" ? req.body : "";

  try {
    const result = await thumbtackService.receiveLead(rawBody, req.headers);
    return res.status(200).json(result);
  } catch (error) {
    logger.error("Webhook processing failed; acknowledging with HTTP 200", {
      error: error.message,
      stack: error.stack
    });
    return res.status(200).json({
      success: true,
      message: "Lead received",
      processingStatus: "Failed",
      error: "The webhook was acknowledged but could not be fully processed."
    });
  }
}

async function getAllLeads(req, res) {
  const leads = await leadRepository.getAll();
  res.json({
    success: true,
    message: "Leads fetched successfully",
    count: leads.length,
    data: leads
  });
}

async function getLeadById(req, res) {
  const lead = await leadRepository.getById(req.params.id);
  if (!lead) {
    return res.status(404).json({ success: false, message: "Lead not found" });
  }
  return res.json({ success: true, message: "Lead fetched successfully", data: lead });
}

async function deleteLead(req, res) {
  const deleted = await leadRepository.remove(req.params.id);
  if (!deleted) {
    return res.status(404).json({ success: false, message: "Lead not found" });
  }
  return res.json({ success: true, message: "Lead deleted successfully" });
}

async function getStats(req, res) {
  const data = await leadRepository.getStats();
  res.json({ success: true, message: "Lead statistics fetched successfully", data });
}

module.exports = { receiveLead, getAllLeads, getLeadById, deleteLead, getStats };
