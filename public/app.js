const samplePayload = {
  lead_id: `test-${Date.now()}`,
  customer: {
    name: "Ayyan Jilani",
    email: "test@gmail.com",
    phone: "03001234567"
  },
  service: {
    name: "Web Development"
  },
  message: "Need website development services"
};

const state = {
  activeTab: "leads",
  leads: [],
  emails: [],
  webhooks: []
};

const $ = (selector) => document.querySelector(selector);
const payload = $("#payload");
const responseOutput = $("#responseOutput");
const responseCode = $("#responseCode");
const sendButton = $("#sendWebhook");
const headerName = $("#headerName");
const headerValue = $("#headerValue");

function resetPayload() {
  samplePayload.lead_id = `test-${Date.now()}`;
  payload.value = JSON.stringify(samplePayload, null, 2);
}

function formatDate(value) {
  if (!value) return "-";
  return new Date(value).toLocaleString();
}

function truncate(value, length = 110) {
  if (!value) return "-";
  const text = String(value);
  return text.length > length ? `${text.slice(0, length)}...` : text;
}

function escapeHtml(value) {
  return String(value ?? "-")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function toast(message, error = false) {
  const element = $("#toast");
  element.textContent = message;
  element.className = `toast${error ? " error" : ""}`;
  setTimeout(() => element.classList.add("hidden"), 3200);
}

async function request(url, options) {
  const response = await fetch(url, options);
  const text = await response.text();
  let body;
  try { body = JSON.parse(text); } catch { body = text; }
  if (!response.ok) {
    const error = new Error(body?.message || `HTTP ${response.status}`);
    error.status = response.status;
    error.body = body;
    throw error;
  }
  return { status: response.status, body };
}

async function loadHealth() {
  const element = $("#healthStatus");
  try {
    const [{ body: health }, { body: config }] = await Promise.all([
      request("/health"),
      request("/api/debug/config")
    ]);
    element.className = "health ok";
    element.innerHTML = "<span></span> Service online";
    $("#configSummary").innerHTML = [
      `<strong>Database:</strong> ${escapeHtml(health.database)}`,
      `<strong>Sender:</strong> ${escapeHtml(config.data.sender)}`,
      `<strong>Recipients:</strong> ${escapeHtml(config.data.recipients.join(", "))}`,
      `<strong>Provider:</strong> ${escapeHtml(config.data.emailProvider)}`,
      `<strong>Webhook header:</strong> ${config.data.webhookHeaderAuthEnabled ? escapeHtml(config.data.webhookHeaderName) : "Not required"}`
    ].join("<br>");
    if (config.data.webhookHeaderName && !headerName.value) {
      headerName.value = config.data.webhookHeaderName;
    }
  } catch (error) {
    element.className = "health error";
    element.innerHTML = "<span></span> Service unavailable";
    $("#configSummary").textContent = error.message;
  }
}

async function loadData() {
  try {
    const [statsResult, leadsResult, emailsResult, webhooksResult] = await Promise.all([
      request("/api/thumbtack/stats"),
      request("/api/thumbtack/leads"),
      request("/api/debug/email-logs?limit=50"),
      request("/api/debug/webhook-logs?limit=50")
    ]);
    const stats = statsResult.body.data;
    state.leads = leadsResult.body.data;
    state.emails = emailsResult.body.data;
    state.webhooks = webhooksResult.body.data;

    $("#totalLeads").textContent = stats.totalLeads;
    $("#todayLeads").textContent = stats.todayLeads;
    $("#monthLeads").textContent = stats.thisMonthLeads;
    $("#lastEmail").textContent = state.emails[0]?.status || "No attempts";
    renderTable();
  } catch (error) {
    toast(`Data refresh failed: ${error.message}`, true);
  }
}

function renderTable() {
  const head = $("#tableHead");
  const body = $("#tableBody");
  let rows = [];

  if (state.activeTab === "leads") {
    head.innerHTML = "<tr><th>ID</th><th>Customer</th><th>Contact</th><th>Service</th><th>Message</th><th>Received</th><th></th></tr>";
    rows = state.leads.map((lead) => `
      <tr>
        <td>${escapeHtml(lead.id)}<br><small>${escapeHtml(lead.leadId)}</small></td>
        <td><strong>${escapeHtml(lead.customerName)}</strong></td>
        <td>${escapeHtml(lead.customerEmail)}<br>${escapeHtml(lead.customerPhone)}</td>
        <td>${escapeHtml(lead.serviceName)}</td>
        <td title="${escapeHtml(lead.leadMessage)}">${escapeHtml(truncate(lead.leadMessage))}</td>
        <td>${escapeHtml(formatDate(lead.createdDate))}</td>
        <td><button class="delete-button" data-delete="${lead.id}" title="Delete lead" aria-label="Delete lead">×</button></td>
      </tr>`);
  } else if (state.activeTab === "emails") {
    head.innerHTML = "<tr><th>ID</th><th>Lead</th><th>Recipients</th><th>Status</th><th>Error</th><th>Date</th></tr>";
    rows = state.emails.map((log) => `
      <tr>
        <td>${escapeHtml(log.id)}</td>
        <td>${escapeHtml(log.leadId)}</td>
        <td>${escapeHtml(log.recipient)}</td>
        <td><span class="badge ${String(log.status).toLowerCase()}">${escapeHtml(log.status)}</span></td>
        <td title="${escapeHtml(log.errorMessage)}">${escapeHtml(truncate(log.errorMessage, 180))}</td>
        <td>${escapeHtml(formatDate(log.createdDate))}</td>
      </tr>`);
  } else {
    head.innerHTML = "<tr><th>ID</th><th>Request body</th><th>Response</th><th>Date</th></tr>";
    rows = state.webhooks.map((log) => `
      <tr>
        <td>${escapeHtml(log.id)}</td>
        <td title="${escapeHtml(log.requestBody)}">${escapeHtml(truncate(log.requestBody, 240))}</td>
        <td>${escapeHtml(truncate(log.responseBody, 180))}</td>
        <td>${escapeHtml(formatDate(log.createdDate))}</td>
      </tr>`);
  }

  body.innerHTML = rows.join("");
  $("#emptyState").classList.toggle("hidden", rows.length > 0);
}

async function sendWebhook() {
  let parsed;
  try {
    parsed = JSON.parse(payload.value);
  } catch (error) {
    responseCode.textContent = "Invalid JSON";
    responseCode.className = "response-code failure";
    responseOutput.textContent = error.message;
    return;
  }

  const started = performance.now();
  sendButton.disabled = true;
  sendButton.textContent = "Sending...";

  try {
    const headers = { "Content-Type": "application/json" };
    const customHeaderName = headerName.value.trim();
    const customHeaderValue = headerValue.value;
    if (customHeaderName && customHeaderValue) headers[customHeaderName] = customHeaderValue;

    const result = await request("/api/thumbtack/lead", {
      method: "POST",
      headers,
      body: JSON.stringify(parsed)
    });
    responseCode.textContent = `HTTP ${result.status}`;
    responseCode.className = "response-code success";
    responseOutput.textContent = JSON.stringify(result.body, null, 2);
    toast(`Lead saved. Email status: ${result.body.emailStatus || "unknown"}`);
    await loadData();
  } catch (error) {
    responseCode.textContent = `HTTP ${error.status || "Error"}`;
    responseCode.className = "response-code failure";
    responseOutput.textContent = JSON.stringify(error.body || { message: error.message }, null, 2);
    toast(error.message, true);
  } finally {
    $("#requestTime").textContent = `${Math.round(performance.now() - started)} ms`;
    sendButton.disabled = false;
    sendButton.textContent = "Send webhook";
  }
}

document.addEventListener("click", async (event) => {
  const tab = event.target.closest("[data-tab]");
  if (tab) {
    document.querySelectorAll(".tab").forEach((button) => button.classList.remove("active"));
    tab.classList.add("active");
    state.activeTab = tab.dataset.tab;
    renderTable();
  }

  const deleteButton = event.target.closest("[data-delete]");
  if (deleteButton && confirm(`Delete lead ${deleteButton.dataset.delete}?`)) {
    try {
      await request(`/api/thumbtack/leads/${deleteButton.dataset.delete}`, { method: "DELETE" });
      toast("Lead deleted");
      await loadData();
    } catch (error) {
      toast(error.message, true);
    }
  }
});

$("#sendWebhook").addEventListener("click", sendWebhook);
$("#resetPayload").addEventListener("click", resetPayload);
$("#refreshData").addEventListener("click", loadData);

resetPayload();
loadHealth();
loadData();
