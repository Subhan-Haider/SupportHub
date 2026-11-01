import React, { createContext, useContext, useState, useEffect } from 'react';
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
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [admin, setAdmin] = useState<AdminUser | null>(() => {
    const saved = localStorage.getItem('supporthub_admin');
    return saved ? JSON.parse(saved) : null;
  });
  const [token, setToken] = useState<string | null>(() => localStorage.getItem('supporthub_token'));
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const refreshProfile = async () => {
    try {
      if (!localStorage.getItem('supporthub_token')) {
        setAdmin(null);
        setIsLoading(false);
        return;
      }
      const res = await api.get('/auth/me');
      if (res.data.success && res.data.admin) {
        setAdmin(res.data.admin);
        localStorage.setItem('supporthub_admin', JSON.stringify(res.data.admin));
      }
    } catch (err) {
      console.warn('Session check failed or expired');
      setAdmin(null);
      setToken(null);
      localStorage.removeItem('supporthub_token');
      localStorage.removeItem('supporthub_admin');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    refreshProfile();
  }, []);

  const login = async (email: string, password: string) => {
    const res = await api.post('/auth/login', { email, password });
    if (res.data.success) {
      const newToken = res.data.token;
      const adminData = res.data.admin;
      setToken(newToken);
      setAdmin(adminData);
      localStorage.setItem('supporthub_token', newToken);
      localStorage.setItem('supporthub_admin', JSON.stringify(adminData));
    } else {
      throw new Error(res.data.error?.message || 'Login failed');
    }
  };

  const logout = async () => {
    try {
      await api.post('/auth/logout');
    } catch (e) {
      // Ignore
    } finally {
      setAdmin(null);
      setToken(null);
      localStorage.removeItem('supporthub_token');
      localStorage.removeItem('supporthub_admin');
      window.location.href = '/admin';
    }
  };

  return (
    <AuthContext.Provider value={{ admin, token, isLoading, login, logout, refreshProfile }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

