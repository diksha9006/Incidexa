const AppError = require('../utils/AppError');

const { AUTH_CONFIG } = require('../config/auth');

const VALID_ROLES = Object.values(AUTH_CONFIG.ROLES);

// Create middleware that allows only specified roles.
const authorize = (...allowedRoles) => {
  // Reject invalid permission configurations.
  if (
    allowedRoles.length === 0 ||
    allowedRoles.some(
      (role) => !VALID_ROLES.includes(role)
    )
  ) {
    throw new Error(
      'Invalid authorization role configuration'
    );
  }

  const permittedRoles = new Set(allowedRoles);

  return (req, res, next) => {
    res.set('Cache-Control', 'no-store');

    // Authentication must run before authorization.
    if (!req.user) {
      return next(
        new AppError('Authentication required', 401)
      );
    }

    // Reject inactive users and invalid roles.
    if (
      req.user.isActive !== true ||
      !VALID_ROLES.includes(req.user.role)
    ) {
      return next(
        new AppError('Access denied', 403)
      );
    }

    // Check whether the current role has permission.
    if (!permittedRoles.has(req.user.role)) {
      return next(
        new AppError(
          'You do not have permission to perform this action',
          403
        )
      );
    }

    next();
  };
};

module.exports = authorize;
