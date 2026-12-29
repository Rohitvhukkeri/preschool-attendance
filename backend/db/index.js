// Opens the SQLite database and brings its tables up to date.
// node:sqlite is built into Node (22.13+), so there is nothing to compile.
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');
const { drizzle } = require('drizzle-orm/node-sqlite');
const { migrate } = require('drizzle-orm/node-sqlite/migrator');
const { dbFile } = require('../src/config');

// Tests pass ':memory:' to get a fresh, throwaway database each time.
// Returns the Drizzle database; the plain SQLite connection is db.$client.
function createDatabase(file = dbFile) {
  const client = new DatabaseSync(file);
  client.exec('PRAGMA foreign_keys = ON;'); // SQLite leaves foreign keys off unless asked
  client.exec('PRAGMA busy_timeout = 5000;'); // wait for another writer instead of failing
  if (file !== ':memory:') {
    client.exec('PRAGMA journal_mode = WAL;'); // reads do not block while a save is running
  }
  addTeacherNameToOldDatabase(client);

  const db = drizzle({ client });
  migrate(db, { migrationsFolder: path.join(__dirname, 'migrations') }); // runs only new ones
  return db;
}

// The first databases were made without migrations, some of them before
// teacher_name existed. New columns do not need this: use a migration.
function addTeacherNameToOldDatabase(client) {
  const columns = client.prepare('PRAGMA table_info(classes)').all().map((c) => c.name);
  if (columns.length > 0 && !columns.includes('teacher_name')) {
    client.exec("ALTER TABLE classes ADD COLUMN teacher_name TEXT NOT NULL DEFAULT ''");
  }
}

module.exports = { createDatabase };
