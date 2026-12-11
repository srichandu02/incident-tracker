import { SERVICES, SEVERITIES, STATUSES } from './constants.js';

export const MAX_SEARCH_LENGTH = 100;

// Dropdown filters and the values each may take; the order here is the order
// they appear in the URL.
const ALLOWED_VALUES = {
  severity: SEVERITIES,
  status: STATUSES,
  service: SERVICES,
};

export const EMPTY_FILTERS = { severity: '', status: '', service: '', unresolved: false, search: '' };

// Read filters from the URL. Unknown dropdown values (e.g. a hand-edited
// ?severity=P9) are dropped so they simply show as "All".
export const readFilters = (searchParams) => {
  const filters = { ...EMPTY_FILTERS };
  for (const [key, allowed] of Object.entries(ALLOWED_VALUES)) {
    const value = searchParams.get(key);
    if (allowed.includes(value)) filters[key] = value;
  }
  filters.unresolved = searchParams.get('unresolved') === 'true';
  filters.search = (searchParams.get('search') || '').slice(0, MAX_SEARCH_LENGTH);
  return filters;
};

// Build the query string for the URL: only non-empty values, search trimmed.
export const writeFilters = (filters) => {
  const params = new URLSearchParams();
  for (const key of Object.keys(ALLOWED_VALUES)) {
    if (filters[key]) params.set(key, filters[key]);
  }
  if (filters.unresolved === true) params.set('unresolved', 'true');
  const search = (filters.search || '').trim();
  if (search) params.set('search', search);
  return params;
};

export const hasActiveFilters = (filters) =>
  Boolean(
    filters.severity ||
      filters.status ||
      filters.service ||
      filters.unresolved === true ||
      (filters.search || '').trim()
  );
