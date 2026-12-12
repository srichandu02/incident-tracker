export const formatDateTime = (value) => {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
};

// Durations as the two largest units: "45m", "2h 15m", "3d 4h".
export const formatDuration = (ms) => {
  if (typeof ms !== 'number' || !Number.isFinite(ms) || ms < 0) return '';
  const totalMinutes = Math.floor(ms / 60000);
  if (totalMinutes < 1) return 'less than 1 minute';

  const days = Math.floor(totalMinutes / (24 * 60));
  const hours = Math.floor((totalMinutes % (24 * 60)) / 60);
  const minutes = totalMinutes % 60;

  const parts = [];
  if (days) parts.push(`${days}d`);
  if (hours) parts.push(`${hours}h`);
  if (minutes) parts.push(`${minutes}m`);
  return parts.slice(0, 2).join(' ');
};

export const APP_NAME = 'Incident Tracker';

// Browser tab title: "<page> | Incident Tracker", or just the app name.
export const pageTitle = (page) => {
  const name = typeof page === 'string' ? page.trim() : '';
  return name ? `${name} | ${APP_NAME}` : APP_NAME;
};

export const formatCount = (count, noun) => `${count} ${noun}${count === 1 ? '' : 's'}`;
