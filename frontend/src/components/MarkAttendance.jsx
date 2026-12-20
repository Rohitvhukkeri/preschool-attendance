import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { formatLongDate, today } from '../dates.js';
import Avatar from './Avatar.jsx';
import { Empty, ErrorMessage, Loading } from './StatusMessage.jsx';

const STATUSES = ['Present', 'Absent', 'On leave'];
const ICONS = { Present: '✓', Absent: '✕', 'On leave': '✈' };
const CSS_CLASS = { Present: 'present', Absent: 'absent', 'On leave': 'leave' };

// Screen 2: pick a date, mark each child, save. Opening a saved date shows
// what was saved, so it can be changed and saved again.
export default function MarkAttendance({ cls }) {
  const [date, setDate] = useState(today());
  const [children, setChildren] = useState(null); // null = still loading
  const [marks, setMarks] = useState({}); // { childId: status } on screen
  const [savedMarks, setSavedMarks] = useState({}); // what the server has
  const [loadError, setLoadError] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [search, setSearch] = useState('');
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState(null);

  // Load the children and their saved status whenever the date changes.
  useEffect(() => {
    let ignore = false; // if the date changes again, ignore this older answer
    setChildren(null);
    setLoadError(null);
    setSaveError(null);
    api
      .getAttendance(cls.id, date)
      .then((data) => {
        if (ignore) return;
        // Only marked children go in; unmarked stay unmarked (not absent).
        const saved = {};
        for (const child of data.children) {
          if (child.status) saved[child.childId] = child.status;
        }
        setChildren(data.children);
        setMarks(saved);
        setSavedMarks(saved);
      })
      .catch((err) => !ignore && setLoadError(err));
    return () => {
      ignore = true;
    };
  }, [cls.id, date, reloadKey]);

  function setMark(childId, status) {
    setMarks({ ...marks, [childId]: status });
  }

  function markAllPresent() {
    const all = {};
    for (const child of children) all[child.childId] = 'Present';
    setMarks(all);
  }

  async function save() {
    // Turn { 3: 'Present' } into [{ childId: 3, status: 'Present' }].
    const records = Object.entries(marks).map(([childId, status]) => ({
      childId: Number(childId),
      status,
    }));
    setSaving(true);
    setSaveError(null);
    try {
      await api.saveAttendance(cls.id, date, records);
      setSavedMarks(marks);
    } catch (err) {
      setSaveError(err);
    } finally {
      setSaving(false);
    }
  }

  // Numbers for the tally in the save bar.
  const total = children ? children.length : 0;
  const statuses = Object.values(marks);
  const count = (status) => statuses.filter((s) => s === status).length;
  const marked = statuses.length;
  const unsaved = JSON.stringify(marks) !== JSON.stringify(savedMarks);
  const percentOfClass = (n) => `${total ? (n / total) * 100 : 0}%`;
  const visible = (children ?? []).filter((c) => c.name.toLowerCase().includes(search.toLowerCase()));

  return (
    <section className="screen">
      {/* Toolbar: date on the left, search and "mark all" on the right */}
      <div className="panel toolbar">
        <input
          type="date"
          value={date}
          max={today()} // the API rejects future dates too (rule 2)
          onChange={(e) => e.target.value && setDate(e.target.value)}
        />
        <strong>{formatLongDate(date)}</strong>
        {date === today() ? (
          <span className="tag">Today</span>
        ) : (
          <button className="tag" onClick={() => setDate(today())}>
            Go to today
          </button>
        )}
        {total > 0 && (
          <div className="toolbar-end">
            <input
              type="search"
              className="search"
              placeholder="🔍 Search children…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <button className="btn btn-success" onClick={markAllPresent}>
              ✓ Mark all present
            </button>
          </div>
        )}
      </div>

      {loadError && <ErrorMessage error={loadError} onRetry={() => setReloadKey((k) => k + 1)} />}
      {!loadError && !children && <Loading />}
      {children && total === 0 && <Empty title="No children in this class">Children added to this class will appear here.</Empty>}

      {total > 0 && (
        <>
          {/* The list: only this part scrolls */}
          <div className="panel list">
            <div className="list-head">
              <span>#</span>
              <span>Child</span>
              <span>Status</span>
            </div>
            <ul className="rows">
              {visible.map((child) => {
                const current = marks[child.childId];
                return (
                  <li key={child.childId} className={`row ${CSS_CLASS[current] ?? ''}`}>
                    <span className="num">{children.indexOf(child) + 1}</span>
                    <span className="child">
                      <Avatar name={child.name} />
                      <strong>{child.name}</strong>
                      {!current && <span className="not-marked">Not marked</span>}
                    </span>
                    <span className="status-buttons">
                      {STATUSES.map((status) => (
                        <button
                          key={status}
                          className={current === status ? `on ${CSS_CLASS[status]}` : ''}
                          onClick={() => setMark(child.childId, status)}
                        >
                          {ICONS[status]} {status}
                        </button>
                      ))}
                    </span>
                  </li>
                );
              })}
              {visible.length === 0 && <li className="no-match">No child matches “{search}”.</li>}
            </ul>
          </div>

          {saveError && <ErrorMessage error={saveError} />}

          {/* Save bar: tally, progress and the save button */}
          <div className="panel save-bar">
            <span className="chip present">✓ {count('Present')}</span>
            <span className="chip absent">✕ {count('Absent')}</span>
            <span className="chip leave">✈ {count('On leave')}</span>
            <span className="chip">○ {total - marked}</span>
            <div className="save-progress">
              <span>
                <strong>
                  {marked} / {total} marked
                </strong>{' '}
                {unsaved ? (
                  <span className="unsaved">● Unsaved changes</span>
                ) : (
                  <span className="muted">{marked > 0 ? '✅ Saved' : 'Unmarked children are not counted as absent'}</span>
                )}
              </span>
              <div className="progress">
                <span className="present" style={{ width: percentOfClass(count('Present')) }} />
                <span className="absent" style={{ width: percentOfClass(count('Absent')) }} />
                <span className="leave" style={{ width: percentOfClass(count('On leave')) }} />
              </div>
            </div>
            <button className="btn btn-primary" onClick={save} disabled={saving || marked === 0 || !unsaved}>
              {saving ? 'Saving…' : 'Save attendance'}
            </button>
          </div>
        </>
      )}
    </section>
  );
}