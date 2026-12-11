const SEVERITIES = ['P1', 'P2', 'P3', 'P4'];

const STATUSES = ['Open', 'Investigating', 'Resolved'];

const SERVICES = [
  'auth-service',
  'payment-service',
  'frontend',
  'api-gateway',
  'database',
  'notification-service',
];

const ALLOWED_TRANSITIONS = {
  Open: ['Investigating'],
  Investigating: ['Resolved'],
  Resolved: ['Investigating'],
};

module.exports = {
  SEVERITIES,
  STATUSES,
  SERVICES,
  ALLOWED_TRANSITIONS,
};
