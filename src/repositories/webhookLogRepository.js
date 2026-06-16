const { pool } = require("../database");

async function create(log) {
  const [result] = await pool.execute(
    `INSERT INTO WebhookLogs (RequestHeaders, RequestBody, ResponseBody, CreatedDate)
     VALUES (?, ?, ?, ?)`,
    [log.requestHeaders, log.requestBody, log.responseBody, log.createdDate]
  );
  return result.insertId;
}

async function getRecent(limit = 50) {
  const safeLimit = Math.min(Math.max(Number(limit) || 50, 1), 200);
  const [rows] = await pool.query(
    `SELECT Id, RequestHeaders, RequestBody, ResponseBody, CreatedDate
     FROM WebhookLogs ORDER BY Id DESC LIMIT ${safeLimit}`
  );

  return rows.map((row) => ({
    id: row.Id,
    requestHeaders: row.RequestHeaders,
    requestBody: row.RequestBody,
    responseBody: row.ResponseBody,
    createdDate: row.CreatedDate
  }));
}

module.exports = { create, getRecent };
