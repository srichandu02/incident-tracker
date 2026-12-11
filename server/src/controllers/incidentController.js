const Incident = require('../models/Incident');
const { SEVERITIES, STATUSES, ALLOWED_TRANSITIONS } = require('../utils/constants');

const MAX_MESSAGE_LENGTH = 500;
const MAX_ROOT_CAUSE_LENGTH = 1000;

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

const badRequest = (message) => {
  const error = new Error(message);
  error.statusCode = 400;
  return error;
};

const getIncidents = async (req, res, next) => {
  try {
    const { status, severity, service, search, unresolved } = req.query;
    const filter = {};

    // Only the exact string "true" turns on "unresolved"; anything else
    // (other spellings, arrays, objects) is ignored.
    const unresolvedOnly = unresolved === 'true';
    if (isFilterValue(status) && unresolvedOnly) {
      filter.status = { $eq: status, $ne: 'Resolved' };
    } else if (isFilterValue(status)) {
      filter.status = status;
    } else if (unresolvedOnly) {
      filter.status = { $ne: 'Resolved' };
    }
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

const changeStatus = async (req, res, next) => {
  try {
    const { status, message, rootCause } = req.body || {};

    // Validate all input before touching the database.
    if (typeof status !== 'string' || !STATUSES.includes(status)) {
      return next(badRequest(`Status must be one of ${STATUSES.join(', ')}`));
    }

    let updateMessage = `Status changed to ${status}`;
    if (message !== undefined && message !== null) {
      if (typeof message !== 'string') return next(badRequest('Message must be a string'));
      const trimmed = message.trim();
      if (trimmed.length > MAX_MESSAGE_LENGTH) {
        return next(badRequest(`Message cannot exceed ${MAX_MESSAGE_LENGTH} characters`));
      }
      if (trimmed) updateMessage = trimmed;
    }

    const incident = await Incident.findById(req.params.id);
    if (!incident) return next(notFoundError());

    const current = incident.status;
    // Same-status requests fail here too: no status lists itself.
    if (!(ALLOWED_TRANSITIONS[current] || []).includes(status)) {
      return next(badRequest(`Cannot change status from ${current} to ${status}`));
    }

    if (status === 'Resolved') {
      const cause = typeof rootCause === 'string' ? rootCause.trim() : '';
      if (!cause) return next(badRequest('Root cause is required to resolve an incident'));
      if (cause.length > MAX_ROOT_CAUSE_LENGTH) {
        return next(badRequest(`Root cause cannot exceed ${MAX_ROOT_CAUSE_LENGTH} characters`));
      }
      incident.rootCause = cause;
      incident.resolvedAt = new Date();
    } else if (current === 'Resolved') {
      // Reopening: the old resolution no longer applies.
      incident.rootCause = undefined;
      incident.resolvedAt = undefined;
    }

    incident.status = status;
    incident.updates.push({ message: updateMessage, status });
    await incident.save();

    res.status(200).json({ success: true, data: incident });
  } catch (error) {
    next(error);
  }
};

const addUpdate = async (req, res, next) => {
  try {
    const { message } = req.body || {};

    const trimmed = typeof message === 'string' ? message.trim() : '';
    if (!trimmed) return next(badRequest('Message is required'));
    if (trimmed.length > MAX_MESSAGE_LENGTH) {
      return next(badRequest(`Message cannot exceed ${MAX_MESSAGE_LENGTH} characters`));
    }

    const incident = await Incident.findById(req.params.id);
    if (!incident) return next(notFoundError());

    incident.updates.push({ message: trimmed, status: incident.status });
    await incident.save();

    res.status(201).json({ success: true, data: incident });
  } catch (error) {
    next(error);
  }
};

// Turn [{ _id, count }] rows into { key: count } with every key present.
const countsByKey = (rows, keys) =>
  Object.fromEntries(keys.map((key) => [key, rows.find((row) => row._id === key)?.count ?? 0]));

const getStats = async (req, res, next) => {
  try {
    const [result] = await Incident.aggregate([
      {
        $facet: {
          total: [{ $count: 'count' }],
          byStatus: [{ $group: { _id: '$status', count: { $sum: 1 } } }],
          bySeverity: [
            { $match: { status: { $ne: 'Resolved' } } },
            { $group: { _id: '$severity', count: { $sum: 1 } } },
          ],
          byService: [
            { $group: { _id: '$service', count: { $sum: 1 } } },
            { $sort: { count: -1, _id: 1 } },
          ],
          // Resolved incidents without resolvedAt are skipped so they can't skew MTTR.
          mttr: [
            { $match: { status: 'Resolved', resolvedAt: { $type: 'date' } } },
            {
              $group: {
                _id: null,
                avgMs: { $avg: { $subtract: ['$resolvedAt', '$createdAt'] } },
              },
            },
          ],
        },
      },
    ]);

    const total = result.total[0]?.count ?? 0;
    const byStatus = countsByKey(result.byStatus, STATUSES);
    const avgMs = result.mttr[0]?.avgMs;

    res.status(200).json({
      success: true,
      data: {
        total,
        open: total - byStatus.Resolved,
        bySeverity: countsByKey(result.bySeverity, SEVERITIES),
        byStatus,
        byService: result.byService.map(({ _id, count }) => ({ service: _id, count })),
        mttrMinutes: typeof avgMs === 'number' ? Math.round(avgMs / 60000) : null,
      },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getStats,
  getIncidents,
  getIncidentById,
  createIncident,
  updateIncident,
  deleteIncident,
  changeStatus,
  addUpdate,
};
