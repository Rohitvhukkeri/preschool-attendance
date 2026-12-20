// The REST API. createApp takes the database as an argument so tests can pass
// an in-memory one; server.js passes the real file.
const express = require('express');
const { toDateString, isRealDate, monthRange } = require('./dates');

// Sends a 400 with a short summary plus every problem found.
function badRequest(res, error, details = []) {
  return res.status(400).json({ error, details });
}

function createApp(db) {
  const app = express();
  app.use(express.json());

  // Prepared once, reused on every request.
  const q = {
    classById: db.prepare('SELECT id, name FROM classes WHERE id = ?'),
    classes: db.prepare(`
      SELECT c.id, c.name, COUNT(ch.id) AS childCount
      FROM classes c
      LEFT JOIN children ch ON ch.class_id = c.id
      GROUP BY c.id
      ORDER BY c.name`),
    attendanceOnDate: db.prepare(`
      SELECT ch.id AS childId, ch.name, a.status
      FROM children ch
      LEFT JOIN attendance a ON a.child_id = ch.id AND a.date = ?
      WHERE ch.class_id = ?
      ORDER BY ch.name`),
    // Rule 5: only rows that exist are counted; an unmarked day adds nothing.
    summary: db.prepare(`
      SELECT ch.id AS childId, ch.name,
        COUNT(CASE WHEN a.status = 'Present'  THEN 1 END) AS present,
        COUNT(CASE WHEN a.status = 'Absent'   THEN 1 END) AS absent,
        COUNT(CASE WHEN a.status = 'On leave' THEN 1 END) AS onLeave,
        COUNT(a.id) AS marked
      FROM children ch
      LEFT JOIN attendance a
        ON a.child_id = ch.id AND a.date >= ? AND a.date < ?
      WHERE ch.class_id = ?
      GROUP BY ch.id
      ORDER BY ch.name`),
  };

  // Reads :classId, answering 400 or 404 itself when it is bad.
  // Returns the class row, or null when a response has already been sent.
  function findClass(req, res) {
    const classId = Number(req.params.classId);
    if (!Number.isInteger(classId) || classId <= 0) {
      badRequest(res, 'classId must be a positive whole number');
      return null;
    }
    const cls = q.classById.get(classId);
    if (!cls) {
      res.status(404).json({ error: `Class ${classId} not found` });
      return null;
    }
    return cls;
  }

  function percent(part, whole) {
    return whole === 0 ? null : Math.round((part / whole) * 1000) / 10; // one decimal
  }

  // Classes screen: every class with its number of children.
  app.get('/api/classes', (req, res) => {
    res.json(q.classes.all());
  });

  // Mark attendance screen: every child in the class, with their status on
  // the date (null when not marked yet). Defaults to today.
  app.get('/api/classes/:classId/attendance', (req, res) => {
    const cls = findClass(req, res);
    if (!cls) return;
    const date = req.query.date ?? toDateString();
    if (!isRealDate(date)) {
      return badRequest(res, 'date must be a real date in YYYY-MM-DD format');
    }
    res.json({ class: cls, date, children: q.attendanceOnDate.all(date, cls.id) });
  });

  // Monthly summary screen. Defaults to the current month.
  app.get('/api/classes/:classId/summary', (req, res) => {
    const cls = findClass(req, res);
    if (!cls) return;
    const month = req.query.month ?? toDateString().slice(0, 7);
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) {
      return badRequest(res, 'month must be in YYYY-MM format');
    }

    const [start, end] = monthRange(month);
    const children = q.summary.all(start, end, cls.id).map((row) => ({
      ...row,
      percentage: percent(row.present, row.marked), // rule 5: present / marked
    }));

    // Class average: all present days / all marked days in the class.
    const totalPresent = children.reduce((sum, c) => sum + c.present, 0);
    const totalMarked = children.reduce((sum, c) => sum + c.marked, 0);
    res.json({ class: cls, month, classAverage: percent(totalPresent, totalMarked), children });
  });

  // Unknown /api route.
  app.use('/api', (req, res) => {
    res.status(404).json({ error: `No route for ${req.method} ${req.originalUrl}` });
  });

  // Malformed JSON gets a 400; anything unexpected gets a 500 without internals.
  app.use((err, req, res, next) => {
    if (err.type === 'entity.parse.failed') {
      return badRequest(res, 'Request body is not valid JSON');
    }
    console.error(err);
    res.status(500).json({ error: 'Something went wrong on the server' });
  });

  return app;
}

module.exports = { createApp };