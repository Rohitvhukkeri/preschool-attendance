// Every reducer: how each action changes the state.
// status is 'idle' | 'loading' | 'ready' | 'failed'.
//
// Code here looks like it changes state directly. That is safe inside
// createReducer, which turns it into a new copy (using Immer).
import { createReducer } from '@reduxjs/toolkit';
import {
  fetchAttendance,
  fetchClasses,
  fetchSummary,
  markAllPresent,
  markChild,
  saveAttendance,
} from './actions.js';

// rejectWithValue puts our error in payload; anything else is a bug in the code.
const errorFrom = (action) => action.payload ?? { message: action.error.message, details: [] };

/* ----- Classes ----- */
const classesReducer = createReducer({ items: [], status: 'idle', error: null }, (builder) => {
  builder
    .addCase(fetchClasses.pending, (state) => {
      state.status = 'loading';
      state.error = null;
    })
    .addCase(fetchClasses.fulfilled, (state, action) => {
      state.status = 'ready';
      state.items = action.payload;
    })
    .addCase(fetchClasses.rejected, (state, action) => {
      state.status = 'failed';
      state.error = errorFrom(action);
    });
});

/* ----- Mark attendance ----- */
const initialAttendance = {
  children: [],
  marks: {}, // { childId: status } on screen
  savedMarks: {}, // what the server has
  status: 'idle',
  error: null,
  requestId: null, // the newest load; answers to older ones are ignored
  saveRequestId: null, // the save in progress for what is on screen, if any
  saveError: null,
};

const attendanceReducer = createReducer(initialAttendance, (builder) => {
  builder
    .addCase(fetchAttendance.pending, (state, action) => ({
      ...initialAttendance,
      status: 'loading',
      requestId: action.meta.requestId,
    }))
    .addCase(fetchAttendance.fulfilled, (state, action) => {
      if (state.requestId !== action.meta.requestId) return;
      // Only marked children go in; unmarked stay unmarked (not absent).
      const saved = {};
      for (const child of action.payload.children) {
        if (child.status) saved[child.childId] = child.status;
      }
      state.status = 'ready';
      state.children = action.payload.children;
      state.marks = saved;
      state.savedMarks = saved;
    })
    .addCase(fetchAttendance.rejected, (state, action) => {
      if (state.requestId !== action.meta.requestId) return;
      state.status = 'failed';
      state.error = errorFrom(action);
    })
    .addCase(markChild, (state, action) => {
      state.marks[action.payload.childId] = action.payload.status;
    })
    .addCase(markAllPresent, (state) => {
      for (const child of state.children) state.marks[child.childId] = 'Present';
    })
    // Loading another date clears saveRequestId, so a save that finishes after
    // that cannot change what the new date shows.
    .addCase(saveAttendance.pending, (state, action) => {
      state.saveRequestId = action.meta.requestId;
      state.saveError = null;
    })
    .addCase(saveAttendance.fulfilled, (state, action) => {
      if (state.saveRequestId !== action.meta.requestId) return;
      state.saveRequestId = null;
      state.savedMarks = action.meta.arg.marks;
    })
    .addCase(saveAttendance.rejected, (state, action) => {
      if (state.saveRequestId !== action.meta.requestId) return;
      state.saveRequestId = null;
      state.saveError = errorFrom(action);
    });
});

/* ----- Monthly summary ----- */
const initialSummary = { data: null, status: 'idle', error: null, requestId: null };

const summaryReducer = createReducer(initialSummary, (builder) => {
  builder
    .addCase(fetchSummary.pending, (state, action) => ({
      ...initialSummary,
      status: 'loading',
      requestId: action.meta.requestId,
    }))
    .addCase(fetchSummary.fulfilled, (state, action) => {
      if (state.requestId !== action.meta.requestId) return;
      state.status = 'ready';
      state.data = action.payload;
    })
    .addCase(fetchSummary.rejected, (state, action) => {
      if (state.requestId !== action.meta.requestId) return;
      state.status = 'failed';
      state.error = errorFrom(action);
    });
});

export const reducers = {
  classes: classesReducer,
  attendance: attendanceReducer,
  summary: summaryReducer,
};
