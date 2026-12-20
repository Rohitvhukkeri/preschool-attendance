// Starts the API on a port. Kept apart from app.js so tests can use the app
// without opening a port.
const { createDatabase } = require('../db');
const { createApp } = require('./app');

const PORT = Number(process.env.PORT) || 4000;
const app = createApp(createDatabase());

app.listen(PORT, () => {
  console.log(`API running at http://localhost:${PORT}`);
});