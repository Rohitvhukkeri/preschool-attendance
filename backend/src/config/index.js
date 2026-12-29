// Every setting that can differ between machines, read from the environment once.
const path = require('node:path');

const port = Number(process.env.PORT || 4000);
if (!Number.isInteger(port) || port < 0 || port > 65535) {
  throw new Error(`PORT must be a port number, got "${process.env.PORT}"`);
}

module.exports = {
  port,
  dbFile: process.env.DB_FILE || path.join(__dirname, '..', '..', 'attendance.db'),
};
