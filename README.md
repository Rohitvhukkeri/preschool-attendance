# Little Steps · Preschool Attendance

Mark daily attendance for preschool classes and see a monthly summary.
React + Vite · Node.js + Express · SQLite (built into Node) · Vitest

**Requires Node.js 22.13+** (`node -v`)

## Setup, run, test

```bash
npm run setup   # install everything + seed 2 classes, 15 children each, 30 school days
npm start       # web app http://localhost:5173 · API http://localhost:4000
npm test        # 18 API tests
```

To reset the data: delete `backend/attendance.db`, then run `npm --prefix backend run seed`.

## API

| Method | Route | Purpose |
|---|---|---|
| GET | `/api/classes` | Classes with child counts |
| GET | `/api/classes/:id/attendance?date=YYYY-MM-DD` | Children and their status on a date (default today) |
| PUT | `/api/classes/:id/attendance` | Save `{ date, records: [{ childId, status }] }`, all or nothing |
| GET | `/api/classes/:id/summary?month=YYYY-MM` | Per-child counts, percentage, class average |

Errors: `{ "error": "...", "details": ["..."] }` with 400 (nothing saved) or 404.

## Rules

1. One record per child per date: `UNIQUE` constraint + upsert
2. No future dates: API check
3. Child only in their own class: API check
4. Status must be Present / Absent / On leave: zod + `CHECK` constraint
5. Unmarked days are not absent; % = present ÷ marked: summary query
6. All or nothing, error names the problem: validate first, then one transaction

**Extra:** search box and "Mark all present".