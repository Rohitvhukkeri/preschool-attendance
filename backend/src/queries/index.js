// Every database query the API runs, written with Drizzle ORM. Drizzle sends
// all values separately from the SQL, so input can never be run as SQL.
const { and, asc, count, eq, getColumns, gte, lt, sql } = require('drizzle-orm');
const { attendance, children, classes } = require('../../db/schema');

// COUNT of the rows with this status.
const countStatus = (status) => sql`COUNT(*) FILTER (WHERE ${attendance.status} = ${status})`.mapWith(Number);

function createQueries(db) {
  return {
    findClasses() {
      return db
        .select({ ...getColumns(classes), childCount: count(children.id) })
        .from(classes)
        .leftJoin(children, eq(children.classId, classes.id))
        .groupBy(classes.id)
        .orderBy(asc(classes.name))
        .all();
    },

    // undefined when there is no such class.
    findClassById(classId) {
      return db.select().from(classes).where(eq(classes.id, classId)).get();
    },

    findChildIds(classId) {
      return db
        .select({ id: children.id })
        .from(children)
        .where(eq(children.classId, classId))
        .all()
        .map((row) => row.id);
    },

    // Every child in the class; status is null when not marked on the date.
    findAttendance(classId, date) {
      return db
        .select({ childId: children.id, name: children.name, status: attendance.status })
        .from(children)
        .leftJoin(attendance, and(eq(attendance.childId, children.id), eq(attendance.date, date)))
        .where(eq(children.classId, classId))
        .orderBy(asc(children.name))
        .all();
    },

    // Counts per child for start <= date < end.
    // Rule 5: only rows that exist are counted; an unmarked day adds nothing.
    findSummary(classId, start, end) {
      return db
        .select({
          childId: children.id,
          name: children.name,
          present: countStatus('Present'),
          absent: countStatus('Absent'),
          onLeave: countStatus('On leave'),
          marked: count(attendance.id),
        })
        .from(children)
        .leftJoin(
          attendance,
          and(eq(attendance.childId, children.id), gte(attendance.date, start), lt(attendance.date, end))
        )
        .where(eq(children.classId, classId))
        .groupBy(children.id)
        .orderBy(asc(children.name))
        .all();
    },

    // One INSERT for the whole class, so it is all or nothing (rule 6).
    // Saving the same child and date again updates the row (rule 1).
    saveAttendance(date, records) {
      db.insert(attendance)
        .values(records.map(({ childId, status }) => ({ childId, date, status })))
        .onConflictDoUpdate({
          target: [attendance.childId, attendance.date],
          set: { status: sql`excluded.status` },
        })
        .run();
    },
  };
}

module.exports = { createQueries };
