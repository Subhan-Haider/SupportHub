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
  const token = localStorage.getItem('supporthub_token') || localStorage.getItem('token');
  if (token && config.headers) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Response interceptor for token expiration
api.interceptors.response.use(
  (response) => response,
  (error) => {
    // Only redirect if 401 on protected admin routes, never during auth requests
    const isAuthRoute =
      error.config?.url?.includes('/auth/login') ||
      error.config?.url?.includes('/auth/exchange') ||
      error.config?.url?.includes('/auth/forgot-password');

    const isAdminSubpage =
      window.location.pathname.startsWith('/admin/') &&
      window.location.pathname !== '/admin';

    if (error.response?.status === 401 && isAdminSubpage && !isAuthRoute) {
      localStorage.removeItem('token');
      localStorage.removeItem('supporthub_token');
      localStorage.removeItem('supporthub_admin');
      window.location.href = '/admin/login?expired=1';
    }
    return Promise.reject(error);
  }
);

