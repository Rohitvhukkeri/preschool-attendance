// Express middleware shared by every route.
const { AppError, BadRequestError, NotFoundError } = require('../errors');

// Reached only when no route matched.
function notFound(req, res, next) {
  next(new NotFoundError(`No route for ${req.method} ${req.originalUrl}`));
}

// The only place that sends an error response. Express knows it is an error
// handler because it takes four arguments.
function errorHandler(err, req, res, next) {
  const known = err.type === 'entity.parse.failed'
    ? new BadRequestError('Request body is not valid JSON')
    : err;

  if (known instanceof AppError) {
    return res.status(known.status).json({ error: known.message, details: known.details });
  }

  // Unexpected: log it, and do not show internals to the user.
  console.error(err);
  res.status(500).json({ error: 'Something went wrong on the server' });
}

module.exports = { notFound, errorHandler };
