const express = require('express');
const validateObjectId = require('../middleware/validateObjectId');
const {
  getIncidents,
  getIncidentById,
  createIncident,
  updateIncident,
  deleteIncident,
} = require('../controllers/incidentController');

const router = express.Router();

router.route('/').get(getIncidents).post(createIncident);

router
  .route('/:id')
  .get(validateObjectId, getIncidentById)
  .patch(validateObjectId, updateIncident)
  .delete(validateObjectId, deleteIncident);

module.exports = router;
