// Opens the SQLite database and makes sure the tables exist.
// node:sqlite is built into Node (22.13+), so there is nothing to install.
const fs = require('node:fs');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');

const DEFAULT_DB_FILE = path.join(__dirname, '..', 'attendance.db');

// Tests pass ':memory:' to get a fresh, throwaway database each time.
function createDatabase(file = DEFAULT_DB_FILE) {
  const db = new DatabaseSync(file);
  db.exec('PRAGMA foreign_keys = ON;'); // SQLite leaves foreign keys off unless asked
  if (file !== ':memory:') {
    db.exec('PRAGMA journal_mode = WAL;'); // reads do not block while a save is running
  }
  db.exec(fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8'));
  return db;
}

// Runs fn inside one transaction: either every write in it is kept, or none is.
function transaction(db, fn) {
  db.exec('BEGIN');
  try {
    const result = fn();
    db.exec('COMMIT');
    return result;
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
}

module.exports = { createDatabase, transaction };