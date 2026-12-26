const express = require('express');

const controller = require('../controllers/incidentController');

const {
  validateObjectId,
} = require('../middleware/validateObjectId');

const authenticate = require('../middleware/authenticate');
const authorize = require('../middleware/authorize');

const { AUTH_CONFIG } = require('../config/auth');

const router = express.Router();

const { ADMIN, ENGINEER, VIEWER } = AUTH_CONFIG.ROLES;

// Define incident permissions.
const canRead = authorize(ADMIN, ENGINEER, VIEWER);
const canWrite = authorize(ADMIN, ENGINEER);
const adminOnly = authorize(ADMIN);

// All incident endpoints require authentication.
router.use(authenticate);

// List and create incidents.
router
  .route('/')
  .get(
    canRead,
    controller.getIncidents
  )
  .post(
    canWrite,
    controller.createIncident
  );

// Get, update and delete an individual incident.
router
  .route('/:id')
  .get(
    canRead,
    validateObjectId('id'),
    controller.getIncident
  )
  .put(
    canWrite,
    validateObjectId('id'),
    controller.updateIncident
  )
  .delete(
    adminOnly,
    validateObjectId('id'),
    controller.deleteIncident
  );

// Add a timeline entry.
router.post(
  '/:id/timeline',
  canWrite,
  validateObjectId('id'),
  controller.addTimelineEntry
);

// Edit or delete an individual timeline entry.
// Protected system history remains restricted
// by the existing incident controller.
router
  .route('/:id/timeline/:entryId')
  .patch(
    canWrite,
    validateObjectId('id'),
    validateObjectId('entryId'),
    controller.updateTimelineEntry
  )
  .delete(
    canWrite,
    validateObjectId('id'),
    validateObjectId('entryId'),
    controller.deleteTimelineEntry
  );

module.exports = router;
