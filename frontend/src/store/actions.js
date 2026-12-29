// Every action in the app. Screens dispatch these; reducers.js reacts to them.
//
// Each createAsyncThunk makes three actions: pending (request started),
// fulfilled (data arrived) and rejected (it failed).
import { createAction, createAsyncThunk } from '@reduxjs/toolkit';
import { api } from '../api/index.js';

// Runs an API call and passes a failure on as plain data, because Redux
// should not hold Error objects.
function apiThunk(type, call, options) {
  return createAsyncThunk(
    type,
    async (arg, { rejectWithValue }) => {
      try {
        return await call(arg);
      } catch (err) {
        return rejectWithValue({ message: err.message, details: err.details ?? [] });
      }
    },
    options
  );
}

/* ----- API actions ----- */
export const fetchClasses = apiThunk('classes/fetch', () => api.getClasses(), {
  // Two screens may ask at the same time; one request is enough.
  condition: (_, { getState }) => getState().classes.status !== 'loading',
});

// { classId, date }
export const fetchAttendance = apiThunk('attendance/fetch', ({ classId, date }) =>
  api.getAttendance(classId, date)
);

// { classId, date, marks } where marks is { childId: status }
export const saveAttendance = apiThunk('attendance/save', ({ classId, date, marks }) =>
  // Turn { 3: 'Present' } into [{ childId: 3, status: 'Present' }].
  api.saveAttendance(
    classId,
    date,
    Object.entries(marks).map(([childId, status]) => ({ childId: Number(childId), status }))
  )
);

// { classId, month }
export const fetchSummary = apiThunk('summary/fetch', ({ classId, month }) =>
  api.getSummary(classId, month)
);

/* ----- Screen actions ----- */
export const markChild = createAction('attendance/markChild'); // { childId, status }
export const markAllPresent = createAction('attendance/markAllPresent');
