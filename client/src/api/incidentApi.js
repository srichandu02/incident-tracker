import axios from 'axios';

// `?.` lets this module load outside Vite (e.g. in Node checks); Vite still
// replaces import.meta.env with the real values in dev and build.
export const api = axios.create({
  baseURL: import.meta.env?.VITE_API_URL || 'http://localhost:5000/api',
  timeout: 10000,
});

const TIMEOUT_CODES = ['ECONNABORTED', 'ETIMEDOUT'];

// Turn every failure into an Error with a message that can be shown to the user.
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const { response } = error;
    let message;

    if (!response && TIMEOUT_CODES.includes(error.code)) {
      message = 'The server took too long to respond';
    } else if (!response) {
      message = 'Cannot reach the server. Check that the API is running.';
    } else if (typeof response.data?.message === 'string' && response.data.message) {
      message = response.data.message;
    } else {
      message = `Request failed (status ${response.status})`;
    }

    const readable = new Error(message);
    readable.status = response?.status;
    return Promise.reject(readable);
  }
);

// Every function resolves to the `data` field of the server's response.
// Anything that isn't { success: true, ... } (e.g. an HTML page from a wrong
// API URL) is rejected instead of crashing the page later.
const unwrap = (response) => {
  if (response?.data?.success !== true) {
    throw new Error('Unexpected response from the server');
  }
  return response.data.data;
};
const incidentPath = (id) => `/incidents/${encodeURIComponent(id)}`;

// Drop filters that are empty, blank, null or undefined.
// Booleans are sent as 'true' when true and left out when false.
const cleanFilters = (filters = {}) =>
  Object.fromEntries(
    Object.entries(filters)
      .filter(
        ([, value]) =>
          value !== undefined && value !== null && value !== false && String(value).trim() !== ''
      )
      .map(([key, value]) => [key, value === true ? 'true' : value])
  );

export const getIncidents = (filters) =>
  api.get('/incidents', { params: cleanFilters(filters) }).then(unwrap);

export const getIncident = (id) => api.get(incidentPath(id)).then(unwrap);

export const createIncident = (data) => api.post('/incidents', data).then(unwrap);

export const updateIncident = (id, data) => api.patch(incidentPath(id), data).then(unwrap);

export const changeStatus = (id, data) =>
  api.patch(`${incidentPath(id)}/status`, data).then(unwrap);

export const addUpdate = (id, message) =>
  api.post(`${incidentPath(id)}/updates`, { message }).then(unwrap);

export const deleteIncident = (id) => api.delete(incidentPath(id)).then(unwrap);

export const getStats = () => api.get('/incidents/stats').then(unwrap);
