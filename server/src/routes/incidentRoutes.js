const express = require('express');
const validateObjectId = require('../middleware/validateObjectId');
const {
  getStats,
  getIncidents,
  getIncidentById,
  createIncident,
  updateIncident,
  deleteIncident,
  changeStatus,
  addUpdate,
} = require('../controllers/incidentController');

const router = express.Router();

router.route('/').get(getIncidents).post(createIncident);

// Must stay above /:id, or "stats" would be rejected as an invalid incident ID.
router.get('/stats', getStats);

router
  .route('/:id')
  .get(validateObjectId, getIncidentById)
  .patch(validateObjectId, updateIncident)
  .delete(validateObjectId, deleteIncident);

router.patch('/:id/status', validateObjectId, changeStatus);
router.post('/:id/updates', validateObjectId, addUpdate);

module.exports = router;
