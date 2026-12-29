// Starts the API on a port. Kept apart from app.js so tests can use the app
// without opening a port.
const { createDatabase } = require('../db');
const { createApp } = require('./app');
const { port } = require('./config');

const db = createDatabase();
const server = createApp(db).listen(port, (err) => {
  if (err) throw err; // e.g. the port is already in use
  console.log(`API running at http://localhost:${port}`);
});

// Finish the requests in progress, then close the database.
function shutdown() {
  server.close(() => {
    db.$client.close();
    process.exit(0);
  });
}
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
