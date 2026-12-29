// The Redux store: one object holding the data of every screen.
// configureStore also sets up async actions and the Redux DevTools.
import { configureStore } from '@reduxjs/toolkit';
import { reducers } from './reducers.js';

export const store = configureStore({ reducer: reducers });
