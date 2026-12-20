import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { formatMonth, thisMonth } from '../dates.js';
import Avatar from './Avatar.jsx';
import { Empty, ErrorMessage, Loading } from './StatusMessage.jsx';

// Colour for a percentage badge: green 90+, amber 75+, red below.
function badgeClass(percentage) {
  if (percentage === null) return 'none';
  if (percentage >= 90) return 'great';
  if (percentage >= 75) return 'ok';
  return 'low';
}

// Screen 3: per child days present / absent / on leave and percentage for a
// month, plus the class average. Percentage = present / marked days (rule 5).
export default function MonthlySummary({ cls }) {
  const [month, setMonth] = useState(thisMonth());
  const [summary, setSummary] = useState(null); // null = still loading
  const [error, setError] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let ignore = false; // if the month changes again, ignore this older answer
    setSummary(null);
    setError(null);
    api
      .getSummary(cls.id, month)
      .then((data) => !ignore && setSummary(data))
      .catch((err) => !ignore && setError(err));
    return () => {
      ignore = true;
    };
  }, [cls.id, month, reloadKey]);

  const children = summary ? summary.children : [];
  const anythingMarked = children.some((c) => c.marked > 0);
  const total = (field) => children.reduce((sum, c) => sum + c[field], 0);

  return (
    <section className="screen">
      {/* Toolbar: month on the left, the month's totals on the right */}
      <div className="panel toolbar">
        <input
          type="month"
          value={month}
          max={thisMonth()}
          onChange={(e) => e.target.value && setMonth(e.target.value)}
        />
        <strong>{formatMonth(month)}</strong>
        {anythingMarked && (
          <div className="toolbar-end">
            <span className="muted">Class average</span>
            <span className={`badge ${badgeClass(summary.classAverage)}`}>{summary.classAverage}%</span>
            <span className="chip present">✓ {total('present')}</span>
            <span className="chip absent">✕ {total('absent')}</span>
            <span className="chip leave">✈ {total('onLeave')}</span>
          </div>
        )}
      </div>

      {error && <ErrorMessage error={error} onRetry={() => setReloadKey((k) => k + 1)} />}
      {!error && !summary && <Loading />}
      {summary && children.length === 0 && <Empty title="No children in this class">There is nothing to summarise yet.</Empty>}
      {summary && children.length > 0 && !anythingMarked && (
        <Empty title="Nothing marked this month">No attendance was marked in {formatMonth(month)}.</Empty>
      )}

      {anythingMarked && (
        // Only the table scrolls; its header row stays fixed (see CSS).
        <div className="panel table-wrap">
          <table>
            <thead>
              <tr>
                <th className="num">#</th>
                <th>Child</th>
                <th className="right">Present</th>
                <th className="right">Absent</th>
                <th className="right">On leave</th>
                <th className="right">Days marked</th>
                <th className="right">Attendance</th>
              </tr>
            </thead>
            <tbody>
              {children.map((c, i) => (
                <tr key={c.childId}>
                  <td className="num">{i + 1}</td>
                  <td>
                    <span className="child">
                      <Avatar name={c.name} />
                      <strong>{c.name}</strong>
                    </span>
                  </td>
                  <td className="right">{c.present}</td>
                  <td className="right">{c.absent}</td>
                  <td className="right">{c.onLeave}</td>
                  <td className="right">{c.marked}</td>
                  <td className="right">
                    <span className={`badge ${badgeClass(c.percentage)}`}>
                      {c.percentage === null ? 'No data' : `${c.percentage}%`}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}