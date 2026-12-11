// Keep in sync with server/src/utils/constants.js.
export const SEVERITIES = ['P1', 'P2', 'P3', 'P4'];

export const STATUSES = ['Open', 'Investigating', 'Resolved'];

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
