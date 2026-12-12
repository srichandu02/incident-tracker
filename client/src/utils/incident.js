import { ALLOWED_TRANSITIONS } from './constants.js';

// Statuses this incident may move to next; [] for unknown values.
export const getNextStatuses = (status) =>
  Object.prototype.hasOwnProperty.call(ALLOWED_TRANSITIONS, status)
    ? ALLOWED_TRANSITIONS[status]
    : [];

export const getTransitionLabel = (from, to) => {
  if (to === 'Resolved') return 'Resolve';
  if (from === 'Resolved' && to === 'Investigating') return 'Reopen';
  if (to === 'Investigating') return 'Start investigating';
  return `Mark as ${to}`;
};

// Newest first, without mutating the input. Entries with the same time keep
// the later one (higher index) first.
export const sortUpdatesNewestFirst = (updates) =>
  (updates || [])
    .map((update, index) => ({ update, index, time: new Date(update.createdAt).getTime() || 0 }))
    .sort((a, b) => b.time - a.time || b.index - a.index)
    .map(({ update }) => update);

// The server's own "missing incident" answers: 404 "Incident not found", or
// 400 "Invalid incident ID" for a malformed id. Other 404s (e.g. "Route not
// found" from a wrong API URL) are real errors, not a missing incident.
export const isNotFoundError = (err) =>
  (err?.status === 404 && err?.message === 'Incident not found') ||
  (err?.status === 400 && err?.message === 'Invalid incident ID');

export const timeToResolveMs = (incident) => {
  if (incident?.status !== 'Resolved' || !incident.resolvedAt || !incident.createdAt) return null;
  const ms = new Date(incident.resolvedAt) - new Date(incident.createdAt);
  return Number.isNaN(ms) ? null : ms;
};
