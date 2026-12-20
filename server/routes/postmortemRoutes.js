const express = require('express');
const controller = require('../controllers/postmortemController');
const { validateObjectId } = require('../middleware/validateObjectId');

const router = express.Router();

// All postmortems (with a short summary of their incident) for the Postmortems page.
router.get('/', controller.listPostmortems);

router
  .route('/incident/:incidentId')
  .all(validateObjectId('incidentId'))
  .get(controller.getPostmortem)
  .put(controller.savePostmortem)
  .delete(controller.deletePostmortem);

module.exports = router;
