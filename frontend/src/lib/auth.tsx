import React, { createContext, useContext, useEffect, useState } from 'react';
import { api } from './api';

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: 'super_admin' | 'admin' | 'support_agent' | 'read_only';
  externalUid: string;
  avatarUrl?: string;
  permissions?: string[];
  projects?: { id: string; name: string; slug: string; role: string }[];
}

interface AuthContextType {
  admin: AdminUser | null;
  token: string | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  forgotPassword: (email: string) => Promise<string>;
  refreshProfile: () => Promise<void>;
  updateProfile: (data: { name?: string; avatarUrl?: string | null }) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const clearAdminSession = () => {
  localStorage.removeItem('token');
  localStorage.removeItem('supporthub_token');
  localStorage.removeItem('supporthub_admin');
};

const normalizeAdminUser = (adminUser: AdminUser): AdminUser => {
  // Strip any legacy unavatar.io URLs so users never get strange third-party pixelated avatars
  const cleanAvatar = adminUser.avatarUrl?.includes('unavatar.io') ? undefined : adminUser.avatarUrl;
  return {
    ...adminUser,
    avatarUrl: cleanAvatar || undefined,
  };
};

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [admin, setAdmin] = useState<AdminUser | null>(() => {
    try {
      const saved = localStorage.getItem('supporthub_admin');
      return saved ? normalizeAdminUser(JSON.parse(saved)) : null;
    } catch {
      return null;
    }
  });
  const [token, setToken] = useState<string | null>(() => localStorage.getItem('supporthub_token'));
  const [isLoading, setIsLoading] = useState(true);

  const refreshProfile = async () => {
    const savedToken = localStorage.getItem('supporthub_token');
    if (!savedToken) {
      clearAdminSession();
      setAdmin(null);
      setToken(null);
      setIsLoading(false);
      return;
    }

    try {
      const res = await api.get('/auth/me');
      if (!res.data.success || !res.data.admin) {
        throw new Error('Unable to verify your admin account. Please sign in again.');
      }
      const normalized = normalizeAdminUser(res.data.admin);
      setAdmin(normalized);
      setToken(savedToken);
      localStorage.setItem('supporthub_admin', JSON.stringify(normalized));
    } catch {
      clearAdminSession();
      setAdmin(null);
      setToken(null);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void refreshProfile();
  }, []);

  const login = async (email: string, password: string) => {
    const res = await api.post('/auth/login', { email: email.trim(), password });
    if (!res.data.success || !res.data.token || !res.data.admin) {
      throw new Error('Sign in failed. Check your credentials and try again.');
    }

    const normalized = normalizeAdminUser(res.data.admin);
    setToken(res.data.token);
    setAdmin(normalized);
    localStorage.removeItem('token');
    localStorage.setItem('supporthub_token', res.data.token);
    localStorage.setItem('supporthub_admin', JSON.stringify(normalized));
  };

  const updateProfile = async (data: { name?: string; avatarUrl?: string | null }) => {
    const res = await api.patch('/auth/profile', data);
    if (res.data.success && res.data.admin) {
      const normalized = normalizeAdminUser(res.data.admin);
      setAdmin(normalized);
      localStorage.setItem('supporthub_admin', JSON.stringify(normalized));
    }
  };

  const forgotPassword = async (email: string): Promise<string> => {
    const res = await api.post('/auth/forgot-password', { email: email.trim() });
    return res.data.message || 'If the account exists, password reset instructions have been sent.';
  };

  const logout = async () => {
    try {
      await api.post('/auth/logout');
    } finally {
      clearAdminSession();
      setAdmin(null);
      setToken(null);
      window.location.href = '/admin/login';
    }
  };

  return (
    <AuthContext.Provider value={{ admin, token, isLoading, login, logout, forgotPassword, refreshProfile, updateProfile }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider');
  return context;
}
