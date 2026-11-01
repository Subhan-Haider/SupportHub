import React, { createContext, useContext, useState } from 'react';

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
}

const DEFAULT_ADMIN: AdminUser = {
  id: 'admin-root',
  name: 'Administrator',
  email: 'admin@subhanh.com',
  role: 'super_admin',
  externalUid: 'root',
  permissions: ['*'],
  projects: [],
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [admin] = useState<AdminUser | null>(DEFAULT_ADMIN);
  const [token] = useState<string | null>('direct-admin-token');
  const [isLoading] = useState<boolean>(false);

  const refreshProfile = async () => {};

  const login = async () => {};

  const logout = async () => {
    window.location.href = '/admin/dashboard';
  };

  const forgotPassword = async () => {
    return 'Login system is disabled. You are already an administrator.';
  };

  return (
    <AuthContext.Provider
      value={{
        admin,
        token,
        isLoading,
        login,
        logout,
        forgotPassword,
        refreshProfile,
      }}
    >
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
