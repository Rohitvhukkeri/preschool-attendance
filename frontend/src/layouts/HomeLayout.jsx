import { Outlet } from 'react-router-dom';
import { formatLongDate, today } from '../utils/dates.js';

// The frame around the class list: logo and today's date on top.
export default function HomeLayout() {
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
        <Outlet />
      </main>
    </div>
  );
}
