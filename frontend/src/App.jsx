import { useState } from 'react';
import ClassList from './components/ClassList.jsx';
import MarkAttendance from './components/MarkAttendance.jsx';
import MonthlySummary from './components/MonthlySummary.jsx';
import { formatLongDate, today } from './dates.js';

// Three screens, switched with state. Small enough that a router is not needed.
// view is { screen: 'classes' } or { screen: 'mark' | 'summary', cls }.
export default function App() {
  const [view, setView] = useState({ screen: 'classes' });

  if (view.screen === 'classes') {
    return (
      <div className="app">
        <header className="topbar">
          <span className="brand">
            <span className="brand-logo" aria-hidden="true">🌻</span>
            <span>
              <span className="brand-name">Little Steps</span>
              <span className="brand-sub">Preschool attendance</span>
            </span>
          </span>
          <span className="topbar-date">{formatLongDate(today())}</span>
        </header>
        <main className="content">
          <ClassList onOpen={(cls, screen) => setView({ screen, cls })} />
        </main>
      </div>
    );
  }

  const { cls, screen } = view;
  return (
    <div className="app">
      {/* Coloured banner for the class, with the two tabs */}
      <header className={`hero theme-${cls.id}`}>
        <div className="hero-main">
          <button className="hero-back" onClick={() => setView({ screen: 'classes' })} title="All classes">
            ←
          </button>
          <span className="emoji" aria-hidden="true" />
          <div>
            <h1>{cls.name}</h1>
            <p>{cls.childCount} children</p>
          </div>
        </div>
        <nav className="tabs">
          <button className={screen === 'mark' ? 'active' : ''} onClick={() => setView({ screen: 'mark', cls })}>
            ✏️ Mark attendance
          </button>
          <button className={screen === 'summary' ? 'active' : ''} onClick={() => setView({ screen: 'summary', cls })}>
            📊 Monthly summary
          </button>
        </nav>
      </header>

      <main className="content">
        {screen === 'mark' ? <MarkAttendance cls={cls} /> : <MonthlySummary cls={cls} />}
      </main>
    </div>
  );
}