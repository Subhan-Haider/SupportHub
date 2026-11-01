import axios from 'axios';

export const api = axios.create({
  baseURL: '/api/v1',
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to attach JWT token
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token') || localStorage.getItem('supporthub_token');
  if (token && config.headers) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Response interceptor for token expiration
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && window.location.pathname.startsWith('/admin') && window.location.pathname !== '/admin') {
      localStorage.removeItem('token');
      localStorage.removeItem('supporthub_token');
      localStorage.removeItem('supporthub_admin');
      window.location.href = '/admin?expired=1';
    }
    return Promise.reject(error);
  }
);

