import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import { Empty, ErrorMessage, Loading } from '../components/StatusMessage.jsx';
import { fetchClasses } from '../store/actions.js';

// Screen 1: every class with its number of children.
export default function ClassListPage() {
  const dispatch = useDispatch();
  const { items: classes, status, error } = useSelector((state) => state.classes);

  useEffect(() => {
    dispatch(fetchClasses());
  }, [dispatch]);

  if (status === 'failed') return <ErrorMessage error={error} onRetry={() => dispatch(fetchClasses())} />;
  if (status !== 'ready') return <Loading />;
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
            {cls.teacherName && <p className="class-teacher">Teacher: {cls.teacherName}</p>}
            <div className="class-card-actions">
              <Link className="btn btn-white" to={`/classes/${cls.id}/attendance`}>
                ✏️ Mark attendance
              </Link>
              <Link className="btn btn-ghost" to={`/classes/${cls.id}/summary`}>
                📊 Summary
              </Link>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}