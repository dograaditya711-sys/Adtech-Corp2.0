import axios from 'axios';

const rawBackend =
  import.meta.env.VITE_API_URL ??
  (import.meta.env.DEV ? 'http://localhost:5000' : '');

export const BACKEND = rawBackend.replace(/\/+$/, '');

const api = axios.create({
  baseURL: `${BACKEND}/api`,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

export default api;