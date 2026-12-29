// Every error the API can answer with on purpose. Services and schemas throw
// these; middleware/index.js turns them into the HTTP response.
class AppError extends Error {
  constructor(status, message, details) {
    super(message);
    this.name = this.constructor.name;
    this.status = status;
    this.details = details;
  }
}

class BadRequestError extends AppError {
  constructor(message, details = []) {
    super(400, message, details);
  }
}

class NotFoundError extends AppError {
  constructor(message) {
    super(404, message);
  }
}

module.exports = { AppError, BadRequestError, NotFoundError };
