// The loading, empty and error states every screen shows.

export function Loading() {
  return <div className="state">⏳ Loading…</div>;
}

export function Empty({ title, children }) {
  return (
    <div className="state">
      <div className="state-icon" aria-hidden="true">🧸</div>
      <h3>{title}</h3>
      <p>{children}</p>
    </div>
  );
}

// error.details is the list of problems the API sent back (may be empty).
export function ErrorMessage({ error, onRetry }) {
  return (
    <div className="error-card" role="alert">
      <strong>⚠️ {error.message}</strong>
      {error.details?.length > 0 && (
        <ul>
          {error.details.map((detail) => (
            <li key={detail}>{detail}</li>
          ))}
        </ul>
      )}
      {onRetry && (
        <button className="btn btn-light" onClick={onRetry}>
          ↻ Try again
        </button>
      )}
    </div>
  );
}