const AppError = require('../utils/AppError');

const OBJECT_ID = /^[a-f\d]{24}$/i; // MongoDB ids are 24 hex characters

// Usage: router.get('/:id', validateObjectId('id'), controller)
// Rejects malformed ids with 400 before they reach the database.
const validateObjectId = (paramName = 'id') => (req, res, next) => {
  if (!OBJECT_ID.test(req.params[paramName])) {
    return next(new AppError(`Invalid ${paramName}: "${req.params[paramName]}"`, 400));
  }
  next();
};

module.exports = { validateObjectId, OBJECT_ID };
