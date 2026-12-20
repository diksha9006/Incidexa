// Express 4 does not catch errors thrown inside async functions.
// This wrapper sends any error to our central error handler automatically,
// so controllers do not need try/catch blocks everywhere.
const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

module.exports = asyncHandler;
