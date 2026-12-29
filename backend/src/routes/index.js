// Every API route, in one place. Mounted under /api by app.js.
const { Router } = require('express');

function createRoutes(controllers) {
  const router = Router();

  router.get('/classes', controllers.listClasses);
  router.get('/classes/:classId/attendance', controllers.getAttendance);
  // PUT because saving the same thing twice leaves the same result (rule 1).
  router.put('/classes/:classId/attendance', controllers.saveAttendance);
  router.get('/classes/:classId/summary', controllers.getSummary);

  return router;
}

module.exports = { createRoutes };
