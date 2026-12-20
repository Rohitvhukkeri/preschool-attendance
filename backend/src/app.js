// The REST API. createApp takes the database as an argument so tests can pass
// an in-memory one; server.js passes the real file.
const express = require('express');
const { z } = require('zod');
const { transaction } = require('../db');
const { toDateString, isRealDate, monthRange } = require('./dates');

const STATUSES = ['Present', 'Absent', 'On leave'];

// Body of PUT /api/classes/:classId/attendance
// Every check has its own plain-English message (zod's defaults are too technical).
const saveSchema = z.object({
  date: z
    .string({ message: 'date is required, in YYYY-MM-DD format' })
    .refine(isRealDate, 'date must be a real date in YYYY-MM-DD format'),
  records: z
    .array(
      z.object(
        {
          childId: z
            .number({ message: 'childId must be a number' })
            .int('childId must be a whole number')
            .positive('childId must be a positive whole number'),
          status: z.enum(STATUSES, { message: `status must be one of: ${STATUSES.join(', ')}` }),
        },
        { message: 'each record must look like { childId, status }' }
      ),
      { message: 'records must be a list of { childId, status }' }
    )
    .min(1, 'records must contain at least one child'),
});

// Turns a zod issue into a message that names the child it is about.
function describeIssue(issue, body) {
  const [field, index] = issue.path;
  if (field === 'records' && typeof index === 'number') {
    const childId = body?.records?.[index]?.childId;
    const who = childId !== undefined ? `child ${childId}` : `record ${index + 1}`;
    return `${who}: ${issue.message}`;
  }
  return issue.message;
}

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
    childIdsInClass: db.prepare('SELECT id FROM children WHERE class_id = ?'),
    attendanceOnDate: db.prepare(`
      SELECT ch.id AS childId, ch.name, a.status
      FROM children ch
      LEFT JOIN attendance a ON a.child_id = ch.id AND a.date = ?
      WHERE ch.class_id = ?
      ORDER BY ch.name`),
    // Rule 1: saving the same child and date again updates the row.
    upsert: db.prepare(`
      INSERT INTO attendance (child_id, date, status) VALUES (?, ?, ?)
      ON CONFLICT (child_id, date) DO UPDATE SET status = excluded.status`),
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

  // Save attendance for one class and date. PUT because saving the same
  // thing twice leaves the same result (rule 1).
  // Rule 6: everything is checked first; if anything is wrong nothing is saved.
  app.put('/api/classes/:classId/attendance', (req, res) => {
    const cls = findClass(req, res);
    if (!cls) return;

    // Every check runs before anything is written, and every problem found is
    // collected, so the teacher sees all of them in one answer (rule 6).
    const body = req.body ?? {};

    // Rule 4 (and shape): date format, ids and statuses.
    const parsed = saveSchema.safeParse(body);
    const details = parsed.success ? [] : parsed.error.issues.map((issue) => describeIssue(issue, body));

    // Rule 2: no future dates.
    if (isRealDate(body.date) && body.date > toDateString()) {
      details.push(`${body.date} is in the future`);
    }

    // Rule 3: each child must belong to this class. Also no child twice.
    // Checked for every record with a usable id, even if another field failed.
    const inClass = new Set(q.childIdsInClass.all(cls.id).map((row) => row.id));
    const seen = new Set();
    const ids = Array.isArray(body.records) ? body.records.map((r) => r?.childId) : [];
    for (const childId of ids.filter((id) => Number.isInteger(id) && id > 0)) {
      if (seen.has(childId)) details.push(`child ${childId}: appears more than once`);
      else if (!inClass.has(childId)) details.push(`child ${childId}: is not in class "${cls.name}"`);
      seen.add(childId);
    }

    if (details.length > 0) {
      const summary = details.length === 1 ? details[0] : `${details.length} problems found`;
      return badRequest(res, `Nothing was saved: ${summary}`, details);
    }
    const { date, records } = parsed.data;

    // Rule 6: all rows in one transaction. If one write fails, all roll back.
    transaction(db, () => {
      for (const { childId, status } of records) q.upsert.run(childId, date, status);
    });
    res.json({ saved: records.length, date });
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

module.exports = { createApp, STATUSES };