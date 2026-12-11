import { SERVICES, SEVERITIES } from './constants.js';

// Must match server/src/models/Incident.js.
export const LIMITS = {
  titleMin: 5,
  titleMax: 100,
  descriptionMax: 1000,
  reportedByMax: 50,
};

export const INCIDENT_FIELDS = ['title', 'description', 'service', 'severity', 'reportedBy'];

const text = (value) => (typeof value === 'string' ? value.trim() : '');

// Returns { field: message } for every invalid field; {} when valid.
// Messages use the same wording as the server.
export const validateIncident = (values) => {
  const errors = {};
  const title = text(values.title);
  const description = text(values.description);
  const service = text(values.service);
  const severity = text(values.severity);
  const reportedBy = text(values.reportedBy);

  if (!title) {
    errors.title = 'Title is required';
  } else if (title.length < LIMITS.titleMin || title.length > LIMITS.titleMax) {
    errors.title = `Title must be between ${LIMITS.titleMin} and ${LIMITS.titleMax} characters`;
  }

  if (!description) {
    errors.description = 'Description is required';
  } else if (description.length > LIMITS.descriptionMax) {
    errors.description = `Description cannot exceed ${LIMITS.descriptionMax} characters`;
  }

  if (!service) {
    errors.service = 'Service is required';
  } else if (!SERVICES.includes(service)) {
    errors.service = `Service must be one of ${SERVICES.join(', ')}`;
  }

  if (!severity) {
    errors.severity = 'Severity is required';
  } else if (!SEVERITIES.includes(severity)) {
    errors.severity = `Severity must be one of ${SEVERITIES.join(', ')}`;
  }

  if (!reportedBy) {
    errors.reportedBy = 'Reported by is required';
  } else if (reportedBy.length > LIMITS.reportedByMax) {
    errors.reportedBy = `Reported by cannot exceed ${LIMITS.reportedByMax} characters`;
  }

  return errors;
};

// The body for createIncident: only the five fields, trimmed.
export const toIncidentPayload = (values) =>
  Object.fromEntries(INCIDENT_FIELDS.map((field) => [field, text(values[field])]));
