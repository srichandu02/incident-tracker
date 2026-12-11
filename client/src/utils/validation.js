import { SERVICES, SEVERITIES } from './constants.js';

// Must match server/src/models/Incident.js and the server's status/update routes.
export const LIMITS = {
  titleMin: 5,
  titleMax: 100,
  descriptionMax: 1000,
  reportedByMax: 50,
  messageMax: 500,
  rootCauseMax: 1000,
};

export const INCIDENT_FIELDS = ['title', 'description', 'service', 'severity', 'reportedBy'];
export const EDIT_FIELDS = ['title', 'description', 'service', 'severity'];

const text = (value) => (typeof value === 'string' ? value.trim() : '');

const RULES = {
  title: (title) => {
    if (!title) return 'Title is required';
    if (title.length < LIMITS.titleMin || title.length > LIMITS.titleMax) {
      return `Title must be between ${LIMITS.titleMin} and ${LIMITS.titleMax} characters`;
    }
    return '';
  },
  description: (description) => {
    if (!description) return 'Description is required';
    if (description.length > LIMITS.descriptionMax) {
      return `Description cannot exceed ${LIMITS.descriptionMax} characters`;
    }
    return '';
  },
  service: (service) => {
    if (!service) return 'Service is required';
    if (!SERVICES.includes(service)) return `Service must be one of ${SERVICES.join(', ')}`;
    return '';
  },
  severity: (severity) => {
    if (!severity) return 'Severity is required';
    if (!SEVERITIES.includes(severity)) return `Severity must be one of ${SEVERITIES.join(', ')}`;
    return '';
  },
  reportedBy: (reportedBy) => {
    if (!reportedBy) return 'Reported by is required';
    if (reportedBy.length > LIMITS.reportedByMax) {
      return `Reported by cannot exceed ${LIMITS.reportedByMax} characters`;
    }
    return '';
  },
};

// Returns { field: message } for every invalid field among `fields`; {} when valid.
// Values are trimmed first and messages use the same wording as the server.
export const validateIncident = (values, fields = INCIDENT_FIELDS) => {
  const errors = {};
  for (const field of fields) {
    const message = RULES[field](text(values[field]));
    if (message) errors[field] = message;
  }
  return errors;
};

// The body for createIncident: only the five fields, trimmed.
export const toIncidentPayload = (values) =>
  Object.fromEntries(INCIDENT_FIELDS.map((field) => [field, text(values[field])]));

// The body for updateIncident: only editable fields whose trimmed value changed.
export const toEditPayload = (original, values) => {
  const payload = {};
  for (const field of EDIT_FIELDS) {
    const value = text(values[field]);
    if (value !== text(original[field])) payload[field] = value;
  }
  return payload;
};

// Timeline note: required, max 500. Returns '' when valid.
export const validateUpdateMessage = (message) => {
  const value = text(message);
  if (!value) return 'Message is required';
  if (value.length > LIMITS.messageMax) {
    return `Message cannot exceed ${LIMITS.messageMax} characters`;
  }
  return '';
};

// Status change: optional message (max 500); root cause required when resolving.
export const validateStatusChange = ({ status, message, rootCause }) => {
  const errors = {};
  if (text(message).length > LIMITS.messageMax) {
    errors.message = `Message cannot exceed ${LIMITS.messageMax} characters`;
  }
  if (status === 'Resolved') {
    const cause = text(rootCause);
    if (!cause) {
      errors.rootCause = 'Root cause is required to resolve an incident';
    } else if (cause.length > LIMITS.rootCauseMax) {
      errors.rootCause = `Root cause cannot exceed ${LIMITS.rootCauseMax} characters`;
    }
  }
  return errors;
};

// The body for changeStatus: blank message dropped, rootCause only when resolving.
export const toStatusPayload = ({ status, message, rootCause }) => {
  const payload = { status };
  const note = text(message);
  if (note) payload.message = note;
  if (status === 'Resolved') payload.rootCause = text(rootCause);
  return payload;
};
