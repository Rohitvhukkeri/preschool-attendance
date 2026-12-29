# Notes

## Choices and why

- **SQLite via Node's built-in `node:sqlite`:** no database server and no native package to compile, so it runs with one command.
- **Drizzle ORM for queries and migrations:** tables are defined once in `schema.js`, queries use those definitions instead of SQL strings, and every table change is a versioned migration. It works on `node:sqlite`, so there is still nothing to compile. That driver is only in the Drizzle 1.0 release candidate, so the version is pinned.
- **Rules in the database where possible:** `UNIQUE (child_id, date)` (rule 1) and `CHECK` on status (rule 4) hold even if the API has a bug. Rules 2 and 3 are checked in the API.
- **Validate everything, then save in one INSERT (rule 6):** all problems are returned together, naming each child.
- **`PUT` for saving:** saving the same thing twice gives the same result, matching the upsert.
- **`YYYY-MM-DD` dates, with Day.js in the API:** they sort correctly as text. Day.js works out "today" in India time (`Asia/Kolkata`), even if the server runs in UTC.
- **Class average = total present ÷ total marked days**, and "No data" instead of 0% when nothing is marked (rule 5).
- **Layers with one job each:** routes, controllers, services, queries, schemas and errors are separate, so SQL, rules and HTTP can change without touching each other.
- **Redux Toolkit for server data:** screens dispatch actions and read from the store. Things only one screen needs, like the search text, stay in that screen.
- **React Router:** each screen has a URL that survives a refresh and can be shared, including the date or month.
- **No CSS framework:** one CSS file is enough for three screens.

## Left out, and next steps

Teacher login; screens to add and edit classes and children; frontend tests; school holidays; an audit trail of changes; tests in CI.

## With 5 million attendance rows

The `UNIQUE (child_id, date)` index means each query reads one class's children for one date or month (a few hundred rows), not 5 million. I would confirm this with `EXPLAIN QUERY PLAN`. SQLite handles that size, but it allows only one writer at a time, so for many schools saving at once I would move to PostgreSQL (Drizzle supports it; the table definitions and the synchronous calls would need changing). Next steps after that: archive old years and cache past months' summaries.

## Where AI was used and what I changed

I used Claude as a pair programmer to plan, scaffold and explain the code, then rebuilt it step by step myself, committing as I went. What I caught and changed:
- zod 4 ignores the suggested `errorMap` option, so I switched to `message` and added a test.
- better-sqlite3 failed to install on Windows, so I switched to `node:sqlite`.
- Replaced UTC dates (`toISOString`) with local-time dates.
- A save with several problems reported only one, and a missing date gave a technical error. Fixed both and added tests.
- Changed the seed to Indian names, and made only the list and table scroll, with 10+ rows visible.

I verified everything myself: the API calls, all 18 tests, and every screen state.