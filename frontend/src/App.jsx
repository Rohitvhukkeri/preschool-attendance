import { useEffect, useState } from 'react';
import { api } from './api.js';
import { formatLongDate, today } from './dates.js';

// Temporary screen for Step 7: proves React, the proxy and the API work together.
export default function App() {
  const [classes, setClasses] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    api.getClasses().then(setClasses).catch(setError);
  }, []);

  return (
    <div>
      <h1>Little Steps</h1>
      <p>{formatLongDate(today())}</p>
      {error && <p>⚠️ {error.message}</p>}
      {!classes && !error && <p>Loading…</p>}
      {classes && <pre>{JSON.stringify(classes, null, 2)}</pre>}
    </div>
  );
}