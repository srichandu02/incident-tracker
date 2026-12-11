const Incident = require('../models/Incident');

const CREATE_FIELDS = ['title', 'description', 'service', 'severity', 'reportedBy'];
const UPDATE_FIELDS = ['title', 'description', 'service', 'severity'];

// Copy only the listed fields that are present in the body.
const pick = (body, fields) =>
  fields.reduce((result, field) => {
    if (body && body[field] !== undefined) result[field] = body[field];
    return result;
  }, {});

// Query values must be plain non-empty strings. Express parses ?status[$ne]=x
// into an object, which would otherwise reach MongoDB as a query operator.
const isFilterValue = (value) => typeof value === 'string' && value.trim() !== '';

const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const notFoundError = () => {
  const error = new Error('Incident not found');
  error.statusCode = 404;
  return error;
};

const getIncidents = async (req, res, next) => {
  try {
    const { status, severity, service, search } = req.query;
    const filter = {};

    if (isFilterValue(status)) filter.status = status;
    if (isFilterValue(severity)) filter.severity = severity;
    if (isFilterValue(service)) filter.service = service;
    if (isFilterValue(search)) {
      const pattern = new RegExp(escapeRegex(search.trim()), 'i');
      filter.$or = [{ title: pattern }, { description: pattern }];
    }

    const incidents = await Incident.find(filter).sort({ createdAt: -1 });
    res.status(200).json({ success: true, data: incidents });
  } catch (error) {
    next(error);
  }
};

const getIncidentById = async (req, res, next) => {
  try {
    const incident = await Incident.findById(req.params.id);
    if (!incident) return next(notFoundError());

    res.status(200).json({ success: true, data: incident });
  } catch (error) {
    next(error);
  }
};

const createIncident = async (req, res, next) => {
  try {
    const incident = await Incident.create({
      ...pick(req.body, CREATE_FIELDS),
      updates: [{ message: 'Incident reported', status: 'Open' }],
    });

    res.status(201).json({ success: true, data: incident });
  } catch (error) {
    next(error);
  }
};

const updateIncident = async (req, res, next) => {
  try {
    const incident = await Incident.findByIdAndUpdate(
      req.params.id,
      pick(req.body, UPDATE_FIELDS),
      { returnDocument: 'after', runValidators: true }
    );
    if (!incident) return next(notFoundError());

    res.status(200).json({ success: true, data: incident });
  } catch (error) {
    next(error);
  }
};

const deleteIncident = async (req, res, next) => {
  try {
    const incident = await Incident.findByIdAndDelete(req.params.id);
    if (!incident) return next(notFoundError());

    res.status(200).json({
      success: true,
      message: 'Incident deleted successfully',
      data: { id: req.params.id },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getIncidents,
  getIncidentById,
  createIncident,
  updateIncident,
  deleteIncident,
};
