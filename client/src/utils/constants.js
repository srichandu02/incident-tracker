// Keep in sync with server/src/utils/constants.js.
export const SEVERITIES = ['P1', 'P2', 'P3', 'P4'];

// Client-only: labels for the severity dropdown.
export const SEVERITY_LABELS = {
  P1: 'P1 - Critical',
  P2: 'P2 - High',
  P3: 'P3 - Medium',
  P4: 'P4 - Low',
};

export const STATUSES =['Open', 'Investigating', 'Resolved'];

export const SERVICES = [
  'auth-service',
  'payment-service',
  'frontend',
  'api-gateway',
  'database',
  'notification-service',
];

export const ALLOWED_TRANSITIONS = {
  Open: ['Investigating'],
  Investigating: ['Resolved'],
  Resolved: ['Investigating'],
};
