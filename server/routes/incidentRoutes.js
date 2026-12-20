const express = require('express');
const controller = require('../controllers/incidentController');
const { validateObjectId } = require('../middleware/validateObjectId');

const router = express.Router();

router.route('/').get(controller.getIncidents).post(controller.createIncident);

router
  .route('/:id')
  .all(validateObjectId('id'))
  .get(controller.getIncident)
  .put(controller.updateIncident)
  .delete(controller.deleteIncident);

router.post('/:id/timeline', validateObjectId('id'), controller.addTimelineEntry);

module.exports = router;
