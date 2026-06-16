const fs = require("fs");
const path = require("path");

const logsDirectory = path.join(__dirname, "..", "..", "logs");
fs.mkdirSync(logsDirectory, { recursive: true });

function write(level, message, metadata = {}) {
  const timestamp = new Date().toISOString();
  const entry = JSON.stringify({ timestamp, level, message, ...metadata });
  const date = timestamp.slice(0, 10);
  fs.appendFileSync(path.join(logsDirectory, `${date}-log.txt`), `${entry}\n`, "utf8");

  if (level === "error") {
    console.error(entry);
  } else {
    console.log(entry);
  }
}

module.exports = {
  info: (message, metadata) => write("info", message, metadata),
  warn: (message, metadata) => write("warn", message, metadata),
  error: (message, metadata) => write("error", message, metadata),
  stream: {
    write: (message) => write("http", message.trim())
  }
};
