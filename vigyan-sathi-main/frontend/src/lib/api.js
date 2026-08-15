const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8787';

const getToken = () => localStorage.getItem('vigyansathi_token') || '';
const getUser = () => {
  try { return JSON.parse(localStorage.getItem('vigyansathi_user') || 'null'); } catch { return null; }
};

const setSession = (token, user) => {
  localStorage.setItem('vigyansathi_token', token);
  localStorage.setItem('vigyansathi_user', JSON.stringify(user));
};

const clearSession = () => {
  localStorage.removeItem('vigyansathi_token');
  localStorage.removeItem('vigyansathi_user');
};

const authHeaders = (extra = {}) => ({
  'Content-Type': 'application/json',
  ...(getToken() ? { Authorization: `Bearer ${getToken()}` } : {}),
  ...extra,
});

const apiFetch = async (url, options = {}) => {
  const res = await fetch(`${API_BASE}${url}`, options);
  return res;
};

const authFetch = async (url, options = {}) => {
  const res = await fetch(`${API_BASE}${url}`, { ...options, headers: authHeaders(options.headers) });
  return res;
};

export { API_BASE, getToken, getUser, setSession, clearSession, authHeaders, apiFetch, authFetch };