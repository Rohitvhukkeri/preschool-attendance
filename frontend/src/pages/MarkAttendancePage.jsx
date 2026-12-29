import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useParams, useSearchParams } from 'react-router-dom';
import Avatar from '../components/Avatar.jsx';
import { Empty, ErrorMessage, Loading } from '../components/StatusMessage.jsx';
import { fetchAttendance, markAllPresent, markChild, saveAttendance } from '../store/actions.js';
import { formatLongDate, isPastOrToday, today } from '../utils/dates.js';

const STATUSES = ['Present', 'Absent', 'On leave'];
const ICONS = { Present: '✓', Absent: '✕', 'On leave': '✈' };
const CSS_CLASS = { Present: 'present', Absent: 'absent', 'On leave': 'leave' };

// Screen 2: pick a date, mark each child, save. Opening a saved date shows
// what was saved, so it can be changed and saved again.
export default function MarkAttendancePage() {
  const { classId } = useParams();
  const [params, setParams] = useSearchParams();
  const date = isPastOrToday(params.get('date')) ? params.get('date') : today();
  const setDate = (value) => setParams({ date: value }, { replace: true });

  const dispatch = useDispatch();
  const { children, marks, savedMarks, status: loadStatus, error, saveRequestId, saveError } =
    useSelector((state) => state.attendance);
  const saving = saveRequestId !== null;
  const [search, setSearch] = useState(''); // only this screen needs it, so not in Redux

  // Load the children and their saved status whenever the class or date changes.
  const load = () => dispatch(fetchAttendance({ classId, date }));
  useEffect(() => {
    dispatch(fetchAttendance({ classId, date }));
  }, [dispatch, classId, date]);

  // Numbers for the tally in the save bar.
  const total = children.length;
  const statuses = Object.values(marks);
  const count = (status) => statuses.filter((s) => s === status).length;
  const marked = statuses.length;
  const unsaved = JSON.stringify(marks) !== JSON.stringify(savedMarks);
  const percentOfClass = (n) => `${total ? (n / total) * 100 : 0}%`;
  const visible = children.filter((c) => c.name.toLowerCase().includes(search.toLowerCase()));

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
            <button className="btn btn-success" onClick={() => dispatch(markAllPresent())}>
              ✓ Mark all present
            </button>
          </div>
        )}
      </div>

      {loadStatus === 'failed' && <ErrorMessage error={error} onRetry={load} />}
      {(loadStatus === 'idle' || loadStatus === 'loading') && <Loading />}
      {loadStatus === 'ready' && total === 0 && <Empty title="No children in this class">Children added to this class will appear here.</Empty>}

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
                          onClick={() => dispatch(markChild({ childId: child.childId, status }))}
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
            <button
              className="btn btn-primary"
              onClick={() => dispatch(saveAttendance({ classId, date, marks }))}
              disabled={saving || marked === 0 || !unsaved}
            >
              {saving ? 'Saving…' : 'Save attendance'}
            </button>
          </div>
        </>
      )}
    </section>
  );
}