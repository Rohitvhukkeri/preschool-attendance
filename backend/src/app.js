// Puts the layers together: routes -> controllers -> services -> queries -> db.
// Takes the database as an argument so tests can pass an in-memory one.
const express = require('express');
const { createQueries } = require('./queries');
const { createServices } = require('./services');
const { createControllers } = require('./controllers');
const { createRoutes } = require('./routes');
const { notFound, errorHandler } = require('./middleware');

function createApp(db) {
  const controllers = createControllers(createServices(createQueries(db)));

  const app = express();
  app.use(express.json());
  app.use('/api', createRoutes(controllers));
  app.use('/api', notFound);
  app.use(errorHandler);
  return app;
}

module.exports = { createApp };
