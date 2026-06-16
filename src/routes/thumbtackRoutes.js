const express = require("express");
const controller = require("../controllers/thumbtackController");
const asyncHandler = require("../middleware/asyncHandler");
const { validateWebhookHeader } = require("../middleware/webhookAuth");

const router = express.Router();

router.post("/lead", validateWebhookHeader, express.text({ type: "*/*", limit: "2mb" }), controller.receiveLead);
router.get("/leads", asyncHandler(controller.getAllLeads));
router.get("/leads/:id", asyncHandler(controller.getLeadById));
router.delete("/leads/:id", asyncHandler(controller.deleteLead));
router.get("/stats", asyncHandler(controller.getStats));

module.exports = router;
