// Controllers translate between HTTP and the services: read the request, call
// a service, send the result. Anything thrown goes to the error handler.
const { parse, classIdSchema, dateSchema, monthSchema } = require('../schemas');
const { toDateString } = require('../utils/dates');

function createControllers(services) {
  const classFrom = (req) => services.getClass(parse(classIdSchema, req.params.classId));

  return {
    listClasses(req, res) {
      res.json(services.listClasses());
    },

    // The date defaults to today.
    getAttendance(req, res) {
      const cls = classFrom(req);
      const date = parse(dateSchema, req.query.date ?? toDateString());
      res.json(services.getAttendance(cls, date));
    },

    saveAttendance(req, res) {
      const cls = classFrom(req);
      res.json(services.saveAttendance(cls, req.body ?? {}));
    },

    // The month defaults to the current one.
    getSummary(req, res) {
      const cls = classFrom(req);
      const month = parse(monthSchema, req.query.month ?? toDateString().slice(0, 7));
      res.json(services.getSummary(cls, month));
    },
  };
}

module.exports = { createControllers };
