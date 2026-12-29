# Little Steps · Preschool Attendance

Mark daily attendance for preschool classes and see a monthly summary.
React + Redux Toolkit + React Router + Vite · Node.js + Express · Drizzle ORM · SQLite (built into Node) · Vitest

**Requires Node.js 22.13+** (`node -v`)

## Setup, run, test

```bash
npm run setup   # install everything + seed 2 classes, 15 children each, 30 school days
npm start       # web app http://localhost:5173 · API http://localhost:4000
npm test        # 18 API tests
```

To reset the data: delete `backend/attendance.db`, then run `npm --prefix backend run seed`.

## Structure

A request passes through one layer at a time, and each layer has one job.

```
backend/
  db/                schema.js (tables), migrations/, index.js (open the database), seed.js
  src/
    server.js        starts and stops the API
    app.js           connects the layers
    config/          settings from the environment (PORT, DB_FILE)
    routes/          every API route
    controllers/     read the request, call a service, send the result
    services/        business rules (the six rules below)
    queries/         every database query (Drizzle ORM)
    schemas/         every zod schema
    errors/          every error type
    middleware/      error handler and "no such route"
    utils/           date helpers
frontend/src/
  main.jsx           starts React with the store and the router
  routes/            every page URL
  api/               every API call
  store/             actions.js, reducers.js, index.js (the store)
  layouts/           the frame around pages
  pages/             one file per screen
  components/        small shared pieces
  styles/  utils/
```

Backend: route → controller → service → query → database
Frontend: page → dispatch(action) → API call → reducer → store → page

When a layer's file gets long, split it by feature inside the same folder
(`queries/classes.js`, `queries/attendance.js`) and keep `index.js` as the entry.

## Changing the database

1. Edit `backend/db/schema.js`, for example add `roomNumber: text('room_number')` to `classes`
2. Run `npm --prefix backend run db:generate -- --name add_room_number`
3. Restart the API. It applies new migrations when it starts, and keeps existing data

Commit the new folder in `db/migrations`, and never edit a migration that has already been used.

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
6. All or nothing, error names the problem: validate first, then one INSERT for the whole class

**Extra:** search box and "Mark all present".