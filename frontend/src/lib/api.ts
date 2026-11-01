import axios from 'axios';

export const api = axios.create({
  baseURL: '/api/v1',
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to attach JWT token if present
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('supporthub_token') || localStorage.getItem('token') || 'direct-admin-token';
  if (token && config.headers) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Response interceptor (no session expiration redirects - login system removed)
api.interceptors.response.use(
  (response) => response,
  (error) => Promise.reject(error)
);
