const express = require('express');

const controller = require('../controllers/postmortemController');

const {
  validateObjectId,
} = require('../middleware/validateObjectId');

const authenticate = require('../middleware/authenticate');
const authorize = require('../middleware/authorize');

const { AUTH_CONFIG } = require('../config/auth');

const router = express.Router();

const { ADMIN, ENGINEER, VIEWER } = AUTH_CONFIG.ROLES;

// Define postmortem permissions.
const canRead = authorize(ADMIN, ENGINEER, VIEWER);
const canWrite = authorize(ADMIN, ENGINEER);
const adminOnly = authorize(ADMIN);

// All postmortem endpoints require authentication.
router.use(authenticate);

// List all postmortems with a short summary
// of their associated incidents.
router.get(
  '/',
  canRead,
  controller.listPostmortems
);

// Get, create, update or delete an incident postmortem.
router
  .route('/incident/:incidentId')
  .get(
    canRead,
    validateObjectId('incidentId'),
    controller.getPostmortem
  )
  .put(
    canWrite,
    validateObjectId('incidentId'),
    controller.savePostmortem
  )
  .delete(
    adminOnly,
    validateObjectId('incidentId'),
    controller.deletePostmortem
  );

module.exports = router;
