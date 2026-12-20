import axios from 'axios';

// All communication with the backend happens in this file.
// Pages and components never call axios directly.
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
  timeout: 10000,
});

// Turns any axios error into { message, errors } that is safe to show to the user.
export const parseError = (err) => {
  // Already parsed once? Return it unchanged.
  if (err && err.isParsed) return err;
  if (err.response) {
    return {
      isParsed: true,
      message: err.response.data?.message || `Request failed (${err.response.status})`,
      errors: err.response.data?.errors || [],
      status: err.response.status,
    };
  }
  if (err.request) {
    return {
      isParsed: true,
      message: 'Cannot reach the server. Check that the backend is running and VITE_API_URL is correct.',
      errors: [],
    };
  }
  return { isParsed: true, message: err.message || 'Something went wrong', errors: [] };
};

// Every backend response looks like { success, data }, so we return just "data".
const unwrap = (promise) => promise.then((res) => res.data.data);

// Is the API (and its database) up? Returns { status, database }.
export const healthApi = {
  get: () => api.get('/health', { timeout: 5000 }).then((res) => res.data),
};

export const statsApi = {
  // days: 7 | 14 | 30. The time zone offset makes "today" match the user's clock.
  get: (days = 7) => unwrap(api.get('/stats', { params: { days, tzOffset: new Date().getTimezoneOffset() } })),
};

export const serviceApi = {
  list: () => unwrap(api.get('/services')),
  get: (id) => unwrap(api.get(`/services/${id}`)),
  create: (body) => unwrap(api.post('/services', body)),
  update: (id, body) => unwrap(api.put(`/services/${id}`, body)),
  remove: (id) => api.delete(`/services/${id}`),
};

export const incidentApi = {
  list: (params) => unwrap(api.get('/incidents', { params })),
  get: (id) => unwrap(api.get(`/incidents/${id}`)),
  create: (body) => unwrap(api.post('/incidents', body)),
  update: (id, body) => unwrap(api.put(`/incidents/${id}`, body)),
  remove: (id) => api.delete(`/incidents/${id}`),
  addTimeline: (id, body) => unwrap(api.post(`/incidents/${id}/timeline`, body)),
};

export const postmortemApi = {
  list: (params) => unwrap(api.get('/postmortems', { params })),
  get: (incidentId) => unwrap(api.get(`/postmortems/incident/${incidentId}`)),
  save: (incidentId, body) => unwrap(api.put(`/postmortems/incident/${incidentId}`, body)),
  remove: (incidentId) => api.delete(`/postmortems/incident/${incidentId}`),
};
