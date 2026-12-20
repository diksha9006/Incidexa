// An error we throw on purpose, with an HTTP status code attached.
// Example: throw new AppError('Incident not found', 404);
class AppError extends Error {
  constructor(message, statusCode = 500, errors = undefined) {
    super(message);
    this.statusCode = statusCode;
    this.errors = errors; // optional list of field-level problems
    this.isOperational = true;
  }
}

module.exports = AppError;
