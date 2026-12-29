// API tests: one block per rule from the assignment.
// Each test gets a fresh in-memory database, so tests never affect each other.
import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { createDatabase } = require('../db');
const { createApp } = require('../src/app');
const { toDateString } = require('../src/utils/dates');

// Fixed past dates, so results do not depend on when the tests run.
const DAY = '2026-11-10';

let db;
let app;

beforeEach(() => {
  db = createDatabase(':memory:');
  db.$client.exec(`
    INSERT INTO classes (id, name, teacher_name) VALUES (1, 'Class A', 'Ms Rao'), (2, 'Class B', '');
    INSERT INTO children (id, name, class_id) VALUES
      (10, 'Alice', 1), (11, 'Bob', 1), (20, 'Charlie', 2);
  `);
  app = createApp(db);
});

function save(classId, date, records) {
  return request(app).put(`/api/classes/${classId}/attendance`).send({ date, records });
}

function rowsFor(childId, date) {
  return db.$client.prepare('SELECT * FROM attendance WHERE child_id = ? AND date = ?').all(childId, date);
}

describe('Classes and reading attendance', () => {
  it('lists classes with their number of children', async () => {
    const res = await request(app).get('/api/classes').expect(200);
    expect(res.body).toEqual([
      { id: 1, name: 'Class A', teacherName: 'Ms Rao', childCount: 2 },
      { id: 2, name: 'Class B', teacherName: '', childCount: 1 },
    ]);
  });

  it('returns every child for a date, with null for unmarked children', async () => {
    await save(1, DAY, [{ childId: 10, status: 'Present' }]).expect(200);
    const res = await request(app).get(`/api/classes/1/attendance?date=${DAY}`).expect(200);
    expect(res.body.children).toEqual([
      { childId: 10, name: 'Alice', status: 'Present' },
      { childId: 11, name: 'Bob', status: null },
    ]);
  });

  it('answers 404 for a class that does not exist', async () => {
    await request(app).get('/api/classes/99/attendance').expect(404);
  });
});

describe('Rule 1: one record per child per date', () => {
  it('saving the same date twice updates the record instead of adding one', async () => {
    await save(1, DAY, [{ childId: 10, status: 'Present' }]).expect(200);
    await save(1, DAY, [{ childId: 10, status: 'Absent' }]).expect(200);

    const rows = rowsFor(10, DAY);
    expect(rows).toHaveLength(1);
    expect(rows[0].status).toBe('Absent');
  });

  it('the database itself refuses a second row for the same child and date', () => {
    const insert = db.$client.prepare('INSERT INTO attendance (child_id, date, status) VALUES (?, ?, ?)');
    insert.run(10, DAY, 'Present');
    expect(() => insert.run(10, DAY, 'Absent')).toThrow(/UNIQUE/);
  });
});

describe('Rule 2: no future dates', () => {
  it('rejects tomorrow and saves nothing', async () => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const date = toDateString(tomorrow);

    const res = await save(1, date, [{ childId: 10, status: 'Present' }]).expect(400);
    expect(res.body.error).toMatch(/future/);
    expect(rowsFor(10, date)).toHaveLength(0);
  });

  it('accepts today', async () => {
    await save(1, toDateString(), [{ childId: 10, status: 'Present' }]).expect(200);
  });

  it('rejects a date that does not exist', async () => {
    const res = await save(1, '2026-02-31', [{ childId: 10, status: 'Present' }]).expect(400);
    expect(res.body.details.join(' ')).toMatch(/real date/);
  });
});

describe('Rule 3: a child is marked only in their own class', () => {
  it('rejects a child from another class and names them', async () => {
    const res = await save(1, DAY, [{ childId: 20, status: 'Present' }]).expect(400);
    expect(res.body.details).toEqual(['child 20: is not in class "Class A"']);
    expect(rowsFor(20, DAY)).toHaveLength(0);
  });
});

describe('Rule 4: status must be Present, Absent or On leave', () => {
  it('rejects any other status with a clear error', async () => {
    const res = await save(1, DAY, [{ childId: 10, status: 'Late' }]).expect(400);
    expect(res.body.details).toEqual(['child 10: status must be one of: Present, Absent, On leave']);
  });

  it('the database itself refuses an unknown status', () => {
    const insert = db.$client.prepare('INSERT INTO attendance (child_id, date, status) VALUES (?, ?, ?)');
    expect(() => insert.run(10, DAY, 'Late')).toThrow(/CHECK/);
  });
});

describe('Rule 5: unmarked days are not absences', () => {
  it('percentage is present days / marked days, and unmarked children have none', async () => {
    // Alice: 3 marked days in November (2 present, 1 absent). Bob: never marked.
    await save(1, '2026-11-02', [{ childId: 10, status: 'Present' }]).expect(200);
    await save(1, '2026-11-03', [{ childId: 10, status: 'Absent' }]).expect(200);
    await save(1, '2026-11-04', [{ childId: 10, status: 'Present' }]).expect(200);
    // A day in another month must not be counted.
    await save(1, '2026-10-30', [{ childId: 10, status: 'Absent' }]).expect(200);

    const res = await request(app).get('/api/classes/1/summary?month=2026-11').expect(200);
    const [alice, bob] = res.body.children;

    expect(alice).toMatchObject({ present: 2, absent: 1, onLeave: 0, marked: 3, percentage: 66.7 });
    expect(bob).toMatchObject({ present: 0, absent: 0, marked: 0, percentage: null });
    expect(res.body.classAverage).toBe(66.7);
  });

  it('On leave counts as marked but not present', async () => {
    await save(1, '2026-11-02', [{ childId: 10, status: 'Present' }]).expect(200);
    await save(1, '2026-11-03', [{ childId: 10, status: 'On leave' }]).expect(200);

    const res = await request(app).get('/api/classes/1/summary?month=2026-11').expect(200);
    expect(res.body.children[0]).toMatchObject({ marked: 2, onLeave: 1, percentage: 50 });
  });
});

describe('Rule 6: saving a class is all or nothing', () => {
  it('saves nothing when one record has a bad status, and names that child', async () => {
    const res = await save(1, DAY, [
      { childId: 10, status: 'Present' },
      { childId: 11, status: 'Sick' },
    ]).expect(400);

    expect(res.body.error).toMatch(/Nothing was saved/);
    expect(res.body.details).toEqual(['child 11: status must be one of: Present, Absent, On leave']);
    expect(db.$client.prepare('SELECT COUNT(*) AS n FROM attendance').get().n).toBe(0);
  });

  it('saves nothing when one child is from another class', async () => {
    await save(1, DAY, [
      { childId: 10, status: 'Present' },
      { childId: 20, status: 'Present' },
    ]).expect(400);
    expect(db.$client.prepare('SELECT COUNT(*) AS n FROM attendance').get().n).toBe(0);
  });

  it('lists every problem in one answer, naming each child', async () => {
    const res = await save(1, DAY, [
      { childId: 10, status: 'Present' },
      { childId: 11, status: 'Sick' },
      { childId: 20, status: 'Absent' },
    ]).expect(400);

    expect(res.body.error).toBe('Nothing was saved: 2 problems found');
    expect(res.body.details).toEqual([
      'child 11: status must be one of: Present, Absent, On leave',
      'child 20: is not in class "Class A"',
    ]);
    expect(db.$client.prepare('SELECT COUNT(*) AS n FROM attendance').get().n).toBe(0);
  });

  it('explains a missing date in plain words', async () => {
    const res = await request(app)
      .put('/api/classes/1/attendance')
      .send({ records: [{ childId: 10, status: 'Present' }] })
      .expect(400);
    expect(res.body.details).toEqual(['date is required, in YYYY-MM-DD format']);
  });

  it('keeps the earlier saved values when a later save fails', async () => {
    await save(1, DAY, [{ childId: 10, status: 'Present' }]).expect(200);
    await save(1, DAY, [
      { childId: 10, status: 'Absent' },
      { childId: 11, status: 'Sick' },
    ]).expect(400);
    expect(rowsFor(10, DAY)[0].status).toBe('Present');
  });
});