import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link, NavLink, Outlet, useParams } from 'react-router-dom';
import { Empty, ErrorMessage, Loading } from '../components/StatusMessage.jsx';
import { fetchClasses } from '../store/actions.js';

// The frame around one class: coloured banner with the two tabs.
export default function ClassLayout() {
  const { classId } = useParams();
  const dispatch = useDispatch();
  const { items, status, error } = useSelector((state) => state.classes);
  const cls = items.find((c) => String(c.id) === classId);

  // Already loaded when coming from the class list; not when the page is
  // refreshed or opened from a link.
  useEffect(() => {
    if (status === 'idle') dispatch(fetchClasses());
  }, [dispatch, status]);

  if (!cls) {
    return (
      <div className="app">
        <main className="content">
          {status === 'failed' && <ErrorMessage error={error} onRetry={() => dispatch(fetchClasses())} />}
          {status === 'ready' && (
            <Empty title="Class not found">
              <Link to="/">See all classes</Link>
            </Empty>
          )}
          {(status === 'idle' || status === 'loading') && <Loading />}
        </main>
      </div>
    );
  }

  return (
    <div className="app">
      <header className={`hero theme-${cls.id}`}>
        <div className="hero-main">
          <Link className="hero-back" to="/" title="All classes">
            ←
          </Link>
          <span className="emoji" aria-hidden="true" />
          <div>
            <h1>{cls.name}</h1>
            <p>
              {cls.childCount} children
              {cls.teacherName && ` · Teacher: ${cls.teacherName}`}
            </p>
          </div>
        </div>
        {/* NavLink adds the "active" class to the tab that is open */}
        <nav className="tabs">
          <NavLink to="attendance">✏️ Mark attendance</NavLink>
          <NavLink to="summary">📊 Monthly summary</NavLink>
        </nav>
      </header>

      <main className="content">
        <Outlet />
      </main>
    </div>
  );
}
