// The business rules. Services know nothing about HTTP or SQL: they take plain
// values, use the queries, and return data or throw an error from errors/.
const { BadRequestError, NotFoundError } = require('../errors');
const { saveAttendanceSchema, describeSaveIssue } = require('../schemas');
const { toDateString, monthRange } = require('../utils/dates');

function percent(part, whole) {
  return whole === 0 ? null : Math.round((part / whole) * 1000) / 10; // one decimal
}

function createServices(queries) {
  function listClasses() {
    return queries.findClasses();
  }

  function getClass(classId) {
    const cls = queries.findClassById(classId);
    if (!cls) throw new NotFoundError(`Class ${classId} not found`);
    return cls;
  }

  function getAttendance(cls, date) {
    return { class: cls, date, children: queries.findAttendance(cls.id, date) };
  }

  // Rule 6: every check runs before anything is written, and every problem is
  // collected, so the teacher sees all of them in one answer.
  function saveAttendance(cls, body) {
    // Rule 4 (and shape): date format, ids and statuses.
    const parsed = saveAttendanceSchema.safeParse(body);
    const details = parsed.success
      ? []
      : parsed.error.issues.map((issue) => describeSaveIssue(issue, body));

    // Rule 2: no future dates. Checked even if another field failed.
    const date = saveAttendanceSchema.shape.date.safeParse(body.date);
    if (date.success && date.data > toDateString()) {
      details.push(`${date.data} is in the future`);
    }

    // Rule 3: each child must belong to this class, and appear once.
    details.push(...findChildProblems(cls, body.records));

    if (details.length > 0) {
      const summary = details.length === 1 ? details[0] : `${details.length} problems found`;
      throw new BadRequestError(`Nothing was saved: ${summary}`, details);
    }

    const { records } = parsed.data;
    queries.saveAttendance(parsed.data.date, records);
    return { saved: records.length, date: parsed.data.date };
  }

  // Looks at every record with a usable id, even if its status is wrong.
  function findChildProblems(cls, records) {
    const problems = [];
    const inClass = new Set(queries.findChildIds(cls.id));
    const seen = new Set();
    const ids = Array.isArray(records) ? records.map((r) => r?.childId) : [];
    for (const childId of ids.filter((id) => Number.isInteger(id) && id > 0)) {
      if (seen.has(childId)) problems.push(`child ${childId}: appears more than once`);
      else if (!inClass.has(childId)) problems.push(`child ${childId}: is not in class "${cls.name}"`);
      seen.add(childId);
    }
    return problems;
  }

  function getSummary(cls, month) {
    const [start, end] = monthRange(month);
    const children = queries.findSummary(cls.id, start, end).map((row) => ({
      ...row,
      percentage: percent(row.present, row.marked), // rule 5: present / marked
    }));

    // Class average: all present days / all marked days in the class.
    const totalPresent = children.reduce((sum, c) => sum + c.present, 0);
    const totalMarked = children.reduce((sum, c) => sum + c.marked, 0);
    return { class: cls, month, classAverage: percent(totalPresent, totalMarked), children };
  }

  return { listClasses, getClass, getAttendance, saveAttendance, getSummary };
}

module.exports = { createServices };
