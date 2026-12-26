const express = require('express');

const authController = require('../controllers/authController');
const authenticate = require('../middleware/authenticate');
const loginRateLimiter = require('../middleware/loginRateLimiter');

const router = express.Router();

// Prevent authentication responses from being cached.
router.use((req, res, next) => {
  res.set('Cache-Control', 'no-store');
  next();
});

// Public authentication endpoint.
// Rate limiting runs before password verification.
router.post(
  '/login',
  loginRateLimiter,
  authController.login
);

// Protected endpoint: retrieve the current user.
router.get(
  '/me',
  authenticate,
  authController.getMe
);

// Protected endpoint: revoke the current session.
router.post(
  '/logout',
  authenticate,
  authController.logout
);

module.exports = router;
