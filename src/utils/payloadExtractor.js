const paths = {
  leadId: ["lead_id", "leadId", "id", "lead.id", "negotiation.id", "negotiationID", "data.negotiationID"],
  customerName: ["customer.name", "customer.displayName", "customer.full_name", "customer.fullName", "customer_name", "customerName", "data.customer.displayName", "full_name", "fullName", "name"],
  customerEmail: ["customer.email", "customer_email", "customerEmail", "email"],
  customerPhone: ["customer.phone", "customer.mobile", "customer_phone", "customerPhone", "mobile", "phone"],
  serviceName: ["service.name", "service.title", "service_name", "serviceName", "category.name", "category", "job_type", "jobType", "service"],
  leadMessage: ["data.text", "text", "lead.message", "customer.message", "message", "description", "job_description", "jobDescription", "details"],
  messageId: ["data.messageID", "messageID", "message_id"],
  messageFrom: ["data.from", "from", "sender.type", "senderType"],
  sentAt: ["data.sentAt", "sentAt", "sent_at"],
  businessName: ["data.business.displayName", "business.displayName", "business.name"],
  eventType: ["event.eventType", "eventType", "type"]
};

function normalize(value) {
  if (value === null || value === undefined) return null;
  if (typeof value === "string") return value.trim() || null;
  if (typeof value === "number" || typeof value === "boolean") return String(value);
  return JSON.stringify(value);
}

function getByPath(root, path) {
  let current = root;
  for (const segment of path.split(".")) {
    if (!current || typeof current !== "object" || Array.isArray(current)) return null;
    const key = Object.keys(current).find((candidate) => candidate.toLowerCase() === segment.toLowerCase());
    if (!key) return null;
    current = current[key];
  }
  return normalize(current);
}

function findRecursive(value, keys) {
  if (!value || typeof value !== "object") return null;

  if (!Array.isArray(value)) {
    for (const [key, child] of Object.entries(value)) {
      if (keys.some((candidate) => candidate.toLowerCase() === key.toLowerCase())) {
        const normalized = normalize(child);
        if (normalized) return normalized;
      }
    }
  }

  for (const child of Array.isArray(value) ? value : Object.values(value)) {
    const found = findRecursive(child, keys);
    if (found) return found;
  }

  return null;
}

function findFirst(root, candidates) {
  for (const path of candidates) {
    const value = getByPath(root, path);
    if (value) return value;
  }
  return findRecursive(root, [...new Set(candidates.map((path) => path.split(".").at(-1)))]);
}

function extractLeadFields(payload) {
  const eventType = findFirst(payload, paths.eventType);
  const messageFrom = findFirst(payload, paths.messageFrom);

  return {
    leadId: findFirst(payload, paths.leadId),
    customerName: findFirst(payload, paths.customerName),
    customerEmail: findFirst(payload, paths.customerEmail),
    customerPhone: findFirst(payload, paths.customerPhone),
    serviceName: findFirst(payload, paths.serviceName) || (eventType === "MessageCreatedV4" ? "Thumbtack Message" : null),
    leadMessage: findFirst(payload, paths.leadMessage),
    messageId: findFirst(payload, paths.messageId),
    messageFrom,
    messageDirection: messageFrom && messageFrom.toLowerCase() === "customer" ? "Incoming" : messageFrom ? "Outgoing" : null,
    messageSentAt: findFirst(payload, paths.sentAt),
    businessName: findFirst(payload, paths.businessName),
    eventType
  };
}

module.exports = { extractLeadFields };
