const express = require('express');
const controller = require('../controllers/serviceController');
const { validateObjectId } = require('../middleware/validateObjectId');

const router = express.Router();

router.route('/').get(controller.getServices).post(controller.createService);

router
  .route('/:id')
  .all(validateObjectId('id'))
  .get(controller.getService)
  .put(controller.updateService)
  .delete(controller.deleteService);

module.exports = router;
