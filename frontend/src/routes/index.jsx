// Every page URL, in one place.
import { createBrowserRouter, Navigate } from 'react-router-dom';
import ClassLayout from '../layouts/ClassLayout.jsx';
import HomeLayout from '../layouts/HomeLayout.jsx';
import ClassListPage from '../pages/ClassListPage.jsx';
import MarkAttendancePage from '../pages/MarkAttendancePage.jsx';
import MonthlySummaryPage from '../pages/MonthlySummaryPage.jsx';

export const router = createBrowserRouter([
  {
    element: <HomeLayout />,
    children: [{ path: '/', element: <ClassListPage /> }],
  },
  {
    path: '/classes/:classId',
    element: <ClassLayout />,
    children: [
      { index: true, element: <Navigate to="attendance" replace /> },
      { path: 'attendance', element: <MarkAttendancePage /> }, // ?date=YYYY-MM-DD
      { path: 'summary', element: <MonthlySummaryPage /> }, // ?month=YYYY-MM
    ],
  },
  { path: '*', element: <Navigate to="/" replace /> },
]);
