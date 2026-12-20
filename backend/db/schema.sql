-- Create the table if it is not there


CREATE TABLE IF NOT EXISTS classes (
  id   INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS children (
  id       INTEGER PRIMARY KEY AUTOINCREMENT,
  name     TEXT NOT NULL,
  class_id INTEGER NOT NULL REFERENCES classes(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS attendance (
  id       INTEGER PRIMARY KEY AUTOINCREMENT,
  child_id INTEGER NOT NULL REFERENCES children(id) ON DELETE CASCADE,
  -- Stored as 'YYYY-MM-DD' text, so dates sort and compare correctly as strings.
  date     TEXT NOT NULL CHECK (date GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'),
  -- Rule 4: only these three statuses can ever be stored.
  status   TEXT NOT NULL CHECK (status IN ('Present', 'Absent', 'On leave')),
  -- Rule 1: at most one record per child per date. This also creates an index
  -- on (child_id, date), which the attendance and summary queries use.
  UNIQUE (child_id, date)
);

-- Used to list the children of a class (every screen does this).
CREATE INDEX IF NOT EXISTS idx_children_class_id ON children(class_id);