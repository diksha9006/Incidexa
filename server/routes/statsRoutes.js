const express = require('express');

const { getStats } = require('../controllers/statsController');

const authenticate = require('../middleware/authenticate');
const authorize = require('../middleware/authorize');

const { AUTH_CONFIG } = require('../config/auth');

const router = express.Router();

const { ADMIN, ENGINEER, VIEWER } = AUTH_CONFIG.ROLES;

// All authenticated roles can view dashboard statistics.
const canRead = authorize(ADMIN, ENGINEER, VIEWER);

// All statistics endpoints require authentication.
router.use(authenticate);

// Get dashboard statistics.
router.get(
  '/',
  canRead,
  getStats
);

module.exports = router;
