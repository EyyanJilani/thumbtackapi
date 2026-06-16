const config = require("../config");
const emailLogRepository = require("../repositories/emailLogRepository");
const logger = require("../utils/logger");

const subject = "New Thumbtack Lead Received";

function escapeHtml(value) {
  if (value === null || value === undefined || String(value).trim() === "") return "N/A";
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function row(label, value, tinted) {
  return `
    <tr style="background:${tinted ? "#f8fafc" : "#ffffff"}">
      <td style="width:34%;padding:14px 16px;border-bottom:1px solid #e2e8f0;color:#475569;font-weight:700;font-size:14px">${label}</td>
      <td style="padding:14px 16px;border-bottom:1px solid #e2e8f0;color:#172033;font-size:14px;line-height:21px">${value}</td>
    </tr>`;
}

function buildHtml(lead) {
  return `<!doctype html>
  <html lang="en">
  <head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
  <body style="margin:0;padding:0;background:#f3f6fb;font-family:Arial,Helvetica,sans-serif;color:#172033">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f3f6fb;padding:28px 12px">
      <tr><td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:680px;background:#fff;border-radius:8px;overflow:hidden;border:1px solid #dbe4f0">
          <tr><td style="background:#0f766e;padding:26px 30px;color:#fff">
            <h1 style="margin:0;font-size:26px;line-height:32px">New Thumbtack Lead</h1>
            <p style="margin:8px 0 0;font-size:15px;color:#d9fffb">A new lead was received and saved in Thumbtack Lead Hub.</p>
          </td></tr>
          <tr><td style="padding:28px 30px">
            <h2 style="margin:0 0 16px;font-size:18px">Lead Information</h2>
            <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-collapse:collapse;border:1px solid #e2e8f0">
              ${row("Lead ID", escapeHtml(lead.leadId), true)}
              ${row("Name", escapeHtml(lead.customerName), false)}
              ${row("Email", escapeHtml(lead.customerEmail), true)}
              ${row("Phone", escapeHtml(lead.customerPhone), false)}
              ${row("Service", escapeHtml(lead.serviceName), true)}
              ${row("Message", escapeHtml(lead.leadMessage).replaceAll("\n", "<br>"), false)}
              ${row("Date", escapeHtml(new Date(lead.createdDate).toISOString()), true)}
            </table>
          </td></tr>
          <tr><td style="padding:20px 30px;background:#eff6ff;border-top:1px solid #dbeafe;color:#355070;font-size:13px">
            This notification was generated automatically by Thumbtack Lead Hub.
          </td></tr>
        </table>
      </td></tr>
    </table>
  </body></html>`;
}

async function getAccessToken() {
  const tokenUrl = `https://login.microsoftonline.com/${encodeURIComponent(config.email.tenantId)}/oauth2/v2.0/token`;
  const body = new URLSearchParams({
    client_id: config.email.clientId,
    client_secret: config.email.clientSecret,
    scope: "https://graph.microsoft.com/.default",
    grant_type: "client_credentials"
  });

  const response = await fetch(tokenUrl, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body
  });
  const responseText = await response.text();

  if (!response.ok) {
    throw new Error(`OAuth token request failed (${response.status}): ${responseText}`);
  }

  const data = JSON.parse(responseText);
  if (!data.access_token) throw new Error("OAuth token response did not include access_token");
  return data.access_token;
}

async function sendLeadNotification(lead) {
  const recipientText = config.email.recipients.join(", ");

  try {
    const accessToken = await getAccessToken();
    const response = await fetch(
      `https://graph.microsoft.com/v1.0/users/${encodeURIComponent(config.email.sender)}/sendMail`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          message: {
            subject,
            body: { contentType: "HTML", content: buildHtml(lead) },
            toRecipients: config.email.recipients.map((address) => ({
              emailAddress: { address }
            }))
          },
          saveToSentItems: true
        })
      }
    );
    const responseText = await response.text();

    if (!response.ok) {
      throw new Error(`Graph sendMail failed (${response.status}): ${responseText}`);
    }

    await emailLogRepository.create({
      leadId: lead.id,
      recipient: recipientText,
      subject,
      status: "Sent",
      errorMessage: null,
      createdDate: new Date()
    });
    logger.info("Lead email sent", { leadId: lead.id, recipients: recipientText });
    return { status: "Sent", recipients: config.email.recipients };
  } catch (error) {
    await emailLogRepository.create({
      leadId: lead.id,
      recipient: recipientText,
      subject,
      status: "Failed",
      errorMessage: error.message,
      createdDate: new Date()
    });
    logger.error("Lead email failed", { leadId: lead.id, error: error.message });
    return { status: "Failed", recipients: config.email.recipients, error: error.message };
  }
}

module.exports = { sendLeadNotification };
