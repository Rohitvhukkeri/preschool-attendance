# Notes

## Choices and why

- **SQLite via Node's built-in `node:sqlite`:** no database server and no native package to compile, so it runs with one command.
- **Rules in the database where possible:** `UNIQUE (child_id, date)` (rule 1) and `CHECK` on status (rule 4) hold even if the API has a bug. Rules 2 and 3 are checked in the API.
- **Validate everything, then save in one transaction (rule 6):** all problems are returned together, naming each child.
- **`PUT` for saving:** saving the same thing twice gives the same result, matching the upsert.
- **Local-time `YYYY-MM-DD` dates:** they sort correctly as text and avoid UTC giving the wrong "today" in India.
- **Class average = total present ÷ total marked days**, and "No data" instead of 0% when nothing is marked (rule 5).
- **No router, state library or CSS framework:** three screens and one CSS file keep it simple.

## Left out, and next steps

Teacher login; screens to add and edit classes and children; URLs per screen (React Router); frontend tests; school holidays; an audit trail of changes; tests in CI.

## With 5 million attendance rows

The `UNIQUE (child_id, date)` index means each query reads one class's children for one date or month (a few hundred rows), not 5 million. I would confirm this with `EXPLAIN QUERY PLAN`. SQLite handles that size, but it allows only one writer at a time, so for many schools saving at once I would move to PostgreSQL (the SQL carries over). Next steps after that: archive old years and cache past months' summaries.

## Where AI was used and what I changed

I used Claude as a pair programmer to plan, scaffold and explain the code, then rebuilt it step by step myself, committing as I went. What I caught and changed:
- zod 4 ignores the suggested `errorMap` option, so I switched to `message` and added a test.
- better-sqlite3 failed to install on Windows, so I switched to `node:sqlite`.
- Replaced UTC dates (`toISOString`) with local-time dates.
- A save with several problems reported only one, and a missing date gave a technical error. Fixed both and added tests.
- Changed the seed to Indian names, and made only the list and table scroll, with 10+ rows visible.

I verified everything myself: the API calls, all 18 tests, and every screen state.