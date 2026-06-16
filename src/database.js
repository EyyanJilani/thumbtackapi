const mysql = require("mysql2/promise");
const config = require("./config");
const logger = require("./utils/logger");

const pool = mysql.createPool({
  host: config.database.host,
  port: config.database.port,
  user: config.database.user,
  password: config.database.password,
  database: config.database.name,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  charset: "utf8mb4",
  timezone: "Z",
  enableKeepAlive: true
});

async function initializeDatabase() {
  const connection = await pool.getConnection();

  try {
    await connection.query(`
      CREATE TABLE IF NOT EXISTS leads (
        Id INT NOT NULL AUTO_INCREMENT,
        LeadId VARCHAR(200) NULL,
        CustomerName VARCHAR(300) NULL,
        CustomerEmail VARCHAR(300) NULL,
        CustomerPhone VARCHAR(100) NULL,
        ServiceName VARCHAR(300) NULL,
        LeadMessage LONGTEXT NULL,
        RawPayload LONGTEXT NOT NULL,
        Source VARCHAR(100) NULL,
        Status VARCHAR(100) NULL,
        CreatedDate DATETIME NOT NULL,
        UpdatedDate DATETIME NOT NULL,
        PRIMARY KEY (Id),
        INDEX IX_leads_CreatedDate (CreatedDate),
        INDEX IX_leads_LeadId (LeadId)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    const [legacyTables] = await connection.query("SHOW TABLES LIKE 'ThumbtackLeads'");
    if (legacyTables.length) {
      await connection.query(`
        INSERT IGNORE INTO leads
          (Id, LeadId, CustomerName, CustomerEmail, CustomerPhone, ServiceName, LeadMessage, RawPayload, Source, Status, CreatedDate, UpdatedDate)
        SELECT Id, LeadId, CustomerName, CustomerEmail, CustomerPhone, ServiceName, LeadMessage, RawPayload, Source, Status, CreatedDate, UpdatedDate
        FROM ThumbtackLeads
      `);
      logger.info("Legacy ThumbtackLeads rows copied into leads table");
    }

    await connection.query(`
      CREATE TABLE IF NOT EXISTS WebhookLogs (
        Id INT NOT NULL AUTO_INCREMENT,
        RequestHeaders LONGTEXT NULL,
        RequestBody LONGTEXT NULL,
        ResponseBody LONGTEXT NULL,
        CreatedDate DATETIME NOT NULL,
        PRIMARY KEY (Id),
        INDEX IX_WebhookLogs_CreatedDate (CreatedDate)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    await connection.query(`
      CREATE TABLE IF NOT EXISTS EmailLogs (
        Id INT NOT NULL AUTO_INCREMENT,
        LeadId INT NULL,
        Recipient VARCHAR(1000) NULL,
        Subject VARCHAR(500) NULL,
        Status VARCHAR(100) NULL,
        ErrorMessage LONGTEXT NULL,
        CreatedDate DATETIME NOT NULL,
        PRIMARY KEY (Id),
        INDEX IX_EmailLogs_LeadId (LeadId),
        INDEX IX_EmailLogs_CreatedDate (CreatedDate)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    logger.info("Database schema initialized");
  } finally {
    connection.release();
  }
}

module.exports = { pool, initializeDatabase };
