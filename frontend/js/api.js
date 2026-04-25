/**
 * API Client - Handles all HTTP requests to the backend
 */
const API = {
  baseURL: '/api',
  token: localStorage.getItem('token'),

  setToken(token) {
    this.token = token;
    if (token) localStorage.setItem('token', token);
    else localStorage.removeItem('token');
  },

  async request(method, path, body = null) {
    const opts = {
      method,
      headers: { 'Content-Type': 'application/json' }
    };
    if (this.token) opts.headers['Authorization'] = `Bearer ${this.token}`;
    if (body) opts.body = JSON.stringify(body);

    const res = await fetch(`${this.baseURL}${path}`, opts);
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Request failed');
    return data;
  },

  // Auth
  register: (body) => API.request('POST', '/auth/register', body),
  login: (body) => API.request('POST', '/auth/login', body),

  // User
  getProfile: () => API.request('GET', '/users/me'),
  updateProfile: (body) => API.request('PUT', '/users/me', body),

  // Tasks
  getTasks: (params = '') => API.request('GET', `/tasks${params ? '?' + params : ''}`),
  getTask: (id) => API.request('GET', `/tasks/${id}`),
  createTask: (body) => API.request('POST', '/tasks', body),
  updateTask: (id, body) => API.request('PUT', `/tasks/${id}`, body),
  deleteTask: (id) => API.request('DELETE', `/tasks/${id}`),

  // Smart Features
  getStats: () => API.request('GET', '/tasks/stats'),
  getSchedule: (date) => API.request('GET', `/tasks/schedule${date ? '?date=' + date : ''}`),
  getCalendar: (month, year) => API.request('GET', `/tasks/calendar?month=${month}&year=${year}`)
};
