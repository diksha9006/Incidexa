const express = require('express');

const controller = require('../controllers/serviceController');

const {
  validateObjectId,
} = require('../middleware/validateObjectId');

const authenticate = require('../middleware/authenticate');
const authorize = require('../middleware/authorize');

const { AUTH_CONFIG } = require('../config/auth');

const router = express.Router();

const { ADMIN, ENGINEER, VIEWER } = AUTH_CONFIG.ROLES;

// Define service permissions.
const canRead = authorize(ADMIN, ENGINEER, VIEWER);
const adminOnly = authorize(ADMIN);

// All service endpoints require authentication.
router.use(authenticate);

// List and create services.
router
  .route('/')
  .get(
    canRead,
    controller.getServices
  )
  .post(
    adminOnly,
    controller.createService
  );

// Get, update and delete an individual service.
router
  .route('/:id')
  .get(
    canRead,
    validateObjectId('id'),
    controller.getService
  )
  .put(
    adminOnly,
    validateObjectId('id'),
    controller.updateService
  )
  .delete(
    adminOnly,
    validateObjectId('id'),
    controller.deleteService
  );

module.exports = router;
