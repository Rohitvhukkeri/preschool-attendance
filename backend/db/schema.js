// Every table, column and rule in the database. Queries import the tables from
// here, so a column name is written in one place only.
//
// After changing this file run: npm run db:generate
// It writes a migration (the SQL for your change) into db/migrations. The API
// applies new migrations when it starts.
const { sql } = require('drizzle-orm');
const { check, index, integer, sqliteTable, text, unique } = require('drizzle-orm/sqlite-core');

const classes = sqliteTable('classes', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  name: text('name').notNull().unique(),
  teacherName: text('teacher_name').notNull().default(''), // '' means no teacher set yet
});

const children = sqliteTable(
  'children',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    name: text('name').notNull(),
    classId: integer('class_id')
      .notNull()
      .references(() => classes.id, { onDelete: 'cascade' }),
  },
  (table) => [
    // Used to list the children of a class (every screen does this).
    index('idx_children_class_id').on(table.classId),
  ]
);

const attendance = sqliteTable(
  'attendance',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    childId: integer('child_id')
      .notNull()
      .references(() => children.id, { onDelete: 'cascade' }),
    // 'YYYY-MM-DD' text, so dates sort and compare correctly as strings.
    date: text('date').notNull(),
    status: text('status').notNull(),
  },
  (table) => [
    // Rule 1: at most one record per child per date. This also creates an
    // index on (child_id, date), which the attendance and summary queries use.
    unique('attendance_child_date_unique').on(table.childId, table.date),
    check('attendance_date_format', sql`${table.date} GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'`),
    // Rule 4: only these three statuses can ever be stored.
    check('attendance_status_allowed', sql`${table.status} IN ('Present', 'Absent', 'On leave')`),
  ]
);

module.exports = { classes, children, attendance };
