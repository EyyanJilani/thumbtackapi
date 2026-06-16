const { pool } = require("../database");

async function create(log) {
  const [result] = await pool.execute(
    `INSERT INTO EmailLogs (LeadId, Recipient, Subject, Status, ErrorMessage, CreatedDate)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [log.leadId, log.recipient, log.subject, log.status, log.errorMessage, log.createdDate]
  );
  return result.insertId;
}

async function getRecent(limit = 50) {
  const safeLimit = Math.min(Math.max(Number(limit) || 50, 1), 200);
  const [rows] = await pool.query(
    `SELECT Id, LeadId, Recipient, Subject, Status, ErrorMessage, CreatedDate
     FROM EmailLogs ORDER BY Id DESC LIMIT ${safeLimit}`
  );

  return rows.map((row) => ({
    id: row.Id,
    leadId: row.LeadId,
    recipient: row.Recipient,
    subject: row.Subject,
    status: row.Status,
    errorMessage: row.ErrorMessage,
    createdDate: row.CreatedDate
  }));
}

module.exports = { create, getRecent };
