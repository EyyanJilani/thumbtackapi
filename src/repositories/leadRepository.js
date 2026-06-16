const { pool } = require("../database");

function mapLead(row) {
  return {
    id: row.Id,
    leadId: row.LeadId,
    customerName: row.CustomerName,
    customerEmail: row.CustomerEmail,
    customerPhone: row.CustomerPhone,
    serviceName: row.ServiceName,
    leadMessage: row.LeadMessage,
    rawPayload: row.RawPayload,
    source: row.Source,
    status: row.Status,
    createdDate: row.CreatedDate,
    updatedDate: row.UpdatedDate
  };
}

async function create(lead) {
  const [result] = await pool.execute(
    `INSERT INTO leads
      (LeadId, CustomerName, CustomerEmail, CustomerPhone, ServiceName, LeadMessage, RawPayload, Source, Status, CreatedDate, UpdatedDate)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      lead.leadId,
      lead.customerName,
      lead.customerEmail,
      lead.customerPhone,
      lead.serviceName,
      lead.leadMessage,
      lead.rawPayload,
      lead.source,
      lead.status,
      lead.createdDate,
      lead.updatedDate
    ]
  );

  return { ...lead, id: result.insertId };
}

async function getAll() {
  const [rows] = await pool.query("SELECT * FROM leads ORDER BY CreatedDate DESC, Id DESC");
  return rows.map(mapLead);
}

async function getById(id) {
  const [rows] = await pool.execute("SELECT * FROM leads WHERE Id = ? LIMIT 1", [id]);
  return rows.length ? mapLead(rows[0]) : null;
}

async function remove(id) {
  const [result] = await pool.execute("DELETE FROM leads WHERE Id = ?", [id]);
  return result.affectedRows > 0;
}

async function getStats() {
  const [rows] = await pool.query(`
    SELECT
      COUNT(*) AS totalLeads,
      SUM(CASE WHEN DATE(CreatedDate) = UTC_DATE() THEN 1 ELSE 0 END) AS todayLeads,
      SUM(CASE WHEN YEAR(CreatedDate) = YEAR(UTC_DATE()) AND MONTH(CreatedDate) = MONTH(UTC_DATE()) THEN 1 ELSE 0 END) AS thisMonthLeads
    FROM leads
  `);

  return {
    totalLeads: Number(rows[0].totalLeads || 0),
    todayLeads: Number(rows[0].todayLeads || 0),
    thisMonthLeads: Number(rows[0].thisMonthLeads || 0)
  };
}

module.exports = { create, getAll, getById, remove, getStats };
