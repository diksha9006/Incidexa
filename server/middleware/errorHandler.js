
 // One place that turns every error into a consistent JSON response:
 //   { success: false, message: "...", errors: [{ field, message }] }

const errorHandler = (err, req, res, next) => { // eslint-disable-line no-unused-vars
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Something went wrong';
  let errors = err.errors;

  // Mongoose validation failed
  if (err.name === 'ValidationError' && err.errors) {
    statusCode = 400;
    errors = Object.values(err.errors).map((e) => ({
      field: e.path,
      message: e.message,
    }));
    message = 'Validation failed';
  }

  // A value could not be cast to the right type
  if (err.name === 'CastError') {
    statusCode = 400;
    message = `Invalid value for "${err.path}"`;
  }

  // Duplicate key (unique index)
  if (err.code === 11000) {
    statusCode = 409;
    const field = Object.keys(err.keyPattern || {})[0] || 'field';
    message = `A record with this ${field} already exists`;
    errors = [{ field, message }];
  }

  // Request body was not valid JSON
  if (err.type === 'entity.parse.failed') {
    statusCode = 400;
    message = 'Request body is not valid JSON';
  }

  // Request body exceeds the allowed size
  if (err.type === 'entity.too.large') {
    statusCode = 413;
    message = 'Request body exceeds the 100 KB limit';
  }

  // Do not leak internal details for unexpected errors
  if (statusCode === 500 && !err.isOperational) {
    console.error('Unexpected error:', err);
    message = 'Internal server error';
  }

  const body = { success: false, message };
  if (errors && errors.length) body.errors = errors;
  res.status(statusCode).json(body);
};

module.exports = errorHandler;
