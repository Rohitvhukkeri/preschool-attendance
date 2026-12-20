// All calls to the API go through here, so every screen gets errors the same way.

export class ApiError extends Error {
  constructor(message, details = []) {
    super(message);
    this.details = details; // list of specific problems, e.g. one per child
  }
}

async function request(path, options = {}) {
  let res;
  try {
    res = await fetch(`/api${path}`, {
      headers: { 'Content-Type': 'application/json' },
      ...options,
    });
  } catch {
    throw new ApiError('Could not reach the server. Is the API running?');
  }

  const body = await res.json().catch(() => null); // body may not be JSON on a crash
  if (!res.ok) {
    throw new ApiError(body?.error ?? `Request failed (${res.status})`, body?.details ?? []);
  }
  return body;
}

export const api = {
  getClasses: () => request('/classes'),
  getAttendance: (classId, date) => request(`/classes/${classId}/attendance?date=${date}`),
  saveAttendance: (classId, date, records) =>
    request(`/classes/${classId}/attendance`, {
      method: 'PUT',
      body: JSON.stringify({ date, records }),
    }),
  getSummary: (classId, month) => request(`/classes/${classId}/summary?month=${month}`),
};