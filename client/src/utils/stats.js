import { SEVERITIES, SEVERITY_LABELS, STATUSES } from './constants.js';
import { EMPTY_FILTERS, writeFilters } from './filters.js';
import { formatDuration } from './format.js';

const MIN_VISIBLE_PERCENT = 2;

// Minutes -> "45m", "2h 15m", "1d 1h"; 0 -> "< 1m"; null/undefined -> null.
export const formatMttr = (minutes) => {
  if (typeof minutes !== 'number' || !Number.isFinite(minutes) || minutes < 0) return null;
  if (minutes === 0) return '< 1m';
  return formatDuration(minutes * 60000);
};

// Bar width as a percentage of the largest count. Non-zero counts get a
// minimum width so they stay visible.
export const barPercent = (count, max) => {
  if (!max || max <= 0 || !count || count <= 0) return 0;
  return Math.max(MIN_VISIBLE_PERCENT, Math.round((count / max) * 100));
};

// Link to the incident list with the given filters, in the list page's own format.
const listLink = (filters) => `/?${writeFilters({ ...EMPTY_FILTERS, ...filters }).toString()}`;

const toRows = (items, filterKey, extraFilters = {}) => {
  const max = Math.max(0, ...items.map((item) => item.count));
  return items.map(({ key, label, count }) => ({
    key,
    label,
    count,
    percent: barPercent(count, max),
    to: listLink({ [filterKey]: key, ...extraFilters }),
  }));
};

// Severity counts are of unresolved incidents, so the links are too.
export const severityRows = (bySeverity = {}) =>
  toRows(
    SEVERITIES.map((s) => ({ key: s, label: SEVERITY_LABELS[s], count: bySeverity?.[s] ?? 0 })),
    'severity',
    { unresolved: true }
  );

export const statusRows = (byStatus = {}) =>
  toRows(
    STATUSES.map((s) => ({ key: s, label: s, count: byStatus?.[s] ?? 0 })),
    'status'
  );

// Keeps the server's order (busiest first).
export const serviceRows = (byService = []) =>
  toRows(
    (byService || []).map(({ service, count }) => ({ key: service, label: service, count })),
    'service'
  );

export const summaryCards = (stats) => {
  const mttr = formatMttr(stats.mttrMinutes);
  return [
    { key: 'total', label: 'Total incidents', value: String(stats.total ?? 0) },
    {
      key: 'open',
      label: 'Open (unresolved)',
      value: String(stats.open ?? 0),
      to: listLink({ unresolved: true }),
    },
    { key: 'resolved', label: 'Resolved', value: String(stats.byStatus?.Resolved ?? 0) },
    mttr === null
      ? { key: 'mttr', label: 'MTTR', value: '—', hint: 'No resolved incidents yet' }
      : { key: 'mttr', label: 'MTTR', value: mttr, hint: 'Mean time to resolve' },
  ];
};
