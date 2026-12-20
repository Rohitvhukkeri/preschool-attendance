import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { Empty, ErrorMessage, Loading } from './StatusMessage.jsx';

// Screen 1: every class with its number of children.
export default function ClassList({ onOpen }) {
  const [classes, setClasses] = useState(null); // null = still loading
  const [error, setError] = useState(null);
  const [reloadKey, setReloadKey] = useState(0); // bump to load again

  useEffect(() => {
    setClasses(null);
    setError(null);
    api.getClasses().then(setClasses).catch(setError);
  }, [reloadKey]);

  if (error) return <ErrorMessage error={error} onRetry={() => setReloadKey((k) => k + 1)} />;
  if (!classes) return <Loading />;
  if (classes.length === 0) return <Empty title="No classes yet">Run npm run setup to add the sample classes.</Empty>;

  return (
    <section>
      <h1 className="page-title">Good day, teacher! 👋</h1>
      <p className="page-sub">Pick a class to mark attendance or see the monthly summary.</p>

      <ul className="class-grid">
        {classes.map((cls) => (
          <li key={cls.id} className={`class-card theme-${cls.id}`}>
            <div className="class-card-top">
              <span className="emoji" aria-hidden="true" />
              <span className="class-count">
                <strong>{cls.childCount}</strong> children
              </span>
            </div>
            <h2>{cls.name}</h2>
            <div className="class-card-actions">
              <button className="btn btn-white" onClick={() => onOpen(cls, 'mark')}>
                ✏️ Mark attendance
              </button>
              <button className="btn btn-ghost" onClick={() => onOpen(cls, 'summary')}>
                📊 Summary
              </button>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}