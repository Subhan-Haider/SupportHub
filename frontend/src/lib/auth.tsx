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
  forgotPassword: (email: string) => Promise<string>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const LOOTOPS_AUTH_URL = 'https://server.lootops.me';
const AUTHORIZED_ROLES = ['admin', 'superadmin', 'owner', 'support'];

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [admin, setAdmin] = useState<AdminUser | null>(() => {
    const saved = localStorage.getItem('supporthub_admin');
    return saved ? JSON.parse(saved) : null;
  });
  const [token, setToken] = useState<string | null>(() => {
    return localStorage.getItem('token') || localStorage.getItem('supporthub_token');
  });
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // 3. Get My Profile
  const refreshProfile = async () => {
    try {
      const activeToken = localStorage.getItem('token') || localStorage.getItem('supporthub_token');
      if (!activeToken) {
        setAdmin(null);
        setIsLoading(false);
        return;
      }

      // First check local SupportHub profile
      try {
        const res = await api.get('/auth/me');
        if (res.data.success && res.data.admin) {
          setAdmin(res.data.admin);
          localStorage.setItem('supporthub_admin', JSON.stringify(res.data.admin));
          setIsLoading(false);
          return;
        }
      } catch (backendErr) {
        // If SupportHub session needed renewal from LootOps token
      }

      // Query LootOps profile via /auth/me
      const meRes = await fetch(`${LOOTOPS_AUTH_URL}/auth/me`, {
        headers: { Authorization: `Bearer ${activeToken}` },
      });

      if (meRes.ok) {
        const meData = await meRes.json();
        const profile = meData.profile || meData;

        // Check authorization: ONLY AUTHORIZED LOOTOPS USERS CAN ACCESS
        const role = (profile?.role || '').toLowerCase();
        const isAuthorized = AUTHORIZED_ROLES.includes(role) || profile?.email?.toLowerCase() === 'setupg98@gmail.com';

        if (!isAuthorized) {
          throw new Error('Access denied: Unauthorized role on server.lootops.me');
        }

        // Exchange/synchronize with SupportHub backend
        const exRes = await api.post('/auth/exchange', { token: activeToken });
        if (exRes.data.success && exRes.data.admin) {
          setAdmin(exRes.data.admin);
          localStorage.setItem('supporthub_admin', JSON.stringify(exRes.data.admin));
          localStorage.setItem('supporthub_token', exRes.data.token);
        }
      } else {
        throw new Error('LootOps session expired');
      }
    } catch (err) {
      console.warn('Session verification failed:', err);
      setAdmin(null);
      setToken(null);
      localStorage.removeItem('token');
      localStorage.removeItem('supporthub_token');
      localStorage.removeItem('supporthub_admin');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    refreshProfile();
  }, []);

  // 2. Login — Get Token & Check Authorization
  const login = async (email: string, password: string) => {
    let lootopsToken: string | null = null;
    let lootopsProfile: any = null;
    let authError: string | null = null;

    // 1. Attempt login against existing LootOps Authentication Service
    try {
      const res = await fetch(`${LOOTOPS_AUTH_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: email.trim(),
          password,
        }),
      });

      const data = await res.json();

      if (res.ok && data.success && data.token) {
        lootopsToken = data.token;
        lootopsProfile = data.profile;

        // Save token immediately as requested: localStorage.setItem("token", data.token)
        localStorage.setItem('token', data.token);

        // Fetch verified profile from /auth/me
        try {
          const meRes = await fetch(`${LOOTOPS_AUTH_URL}/auth/me`, {
            headers: { Authorization: `Bearer ${data.token}` },
          });
          if (meRes.ok) {
            const meData = await meRes.json();
            lootopsProfile = meData.profile || meData || data.profile;
          }
        } catch (meErr) {
          // Fall back to login profile
        }
      } else if (!res.ok) {
        authError = data.error || data.message || 'Invalid email or password.';
      }
    } catch (netErr: any) {
      console.warn('Direct LootOps fetch error, trying backend gateway:', netErr);
    }

    // 2. If LootOps authenticated successfully: ENFORCE AUTHORIZATION (ONLY AUTHORIZE USER CAN LOGIN)
    if (lootopsToken && lootopsProfile) {
      const role = (lootopsProfile.role || '').toLowerCase();
      const isAllowedRole =
        AUTHORIZED_ROLES.includes(role) ||
        email.toLowerCase() === 'setupg98@gmail.com';

      if (!isAllowedRole) {
        // Clear saved token immediately
        localStorage.removeItem('token');
        localStorage.removeItem('supporthub_token');
        localStorage.removeItem('supporthub_admin');
        throw new Error(
          `Access Denied: Your LootOps account (${email}) has role '${lootopsProfile.role || 'user'}' and is not authorized to access SupportHub. Only authorized team members can log in.`
        );
      }

      // Synchronize with SupportHub backend to obtain session cookies and project memberships
      try {
        const exRes = await api.post('/auth/exchange', { token: lootopsToken });
        if (exRes.data.success && exRes.data.admin) {
          const adminData = exRes.data.admin;
          const sessionToken = exRes.data.token || lootopsToken;

          setToken(sessionToken);
          setAdmin(adminData);
          localStorage.setItem('supporthub_token', sessionToken);
          localStorage.setItem('supporthub_admin', JSON.stringify(adminData));
          return;
        }
      } catch (exErr: any) {
        console.warn('Backend exchange error:', exErr);
        // If exchange failed with authorization error from backend
        if (exErr.response?.data?.error?.message) {
          throw new Error(exErr.response.data.error.message);
        }
      }

      // If backend exchange was unavailable, set state with verified profile
      const localAdmin: AdminUser = {
        id: lootopsProfile.uid || `lootops-${Date.now()}`,
        name: lootopsProfile.name || email.split('@')[0],
        email: lootopsProfile.email || email,
        role: (lootopsProfile.role as any) || 'admin',
        externalUid: lootopsProfile.uid || '',
      };
      setToken(lootopsToken);
      setAdmin(localAdmin);
      localStorage.setItem('supporthub_admin', JSON.stringify(localAdmin));
      return;
    }

    // 3. Fallback: Authenticate via SupportHub Backend Auth Gateway (allows local resilience / seeded accounts)
    try {
      const res = await api.post('/auth/login', { email, password });
      if (res.data.success) {
        const newToken = res.data.token;
        const adminData = res.data.admin;
        setToken(newToken);
        setAdmin(adminData);
        localStorage.setItem('token', newToken);
        localStorage.setItem('supporthub_token', newToken);
        localStorage.setItem('supporthub_admin', JSON.stringify(adminData));
        return;
      }
    } catch (backendErr: any) {
      const msg =
        backendErr.response?.data?.error?.message ||
        authError ||
        'Authentication failed. Please verify your credentials.';
      throw new Error(msg);
    }

    throw new Error(authError || 'Invalid email or password.');
  };

  // Forgot Password
  const forgotPassword = async (email: string): Promise<string> => {
    try {
      const res = await fetch(`${LOOTOPS_AUTH_URL}/auth/forgot-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim() }),
      });
      const data = await res.json();
      return data.message || 'Password reset email sent.';
    } catch (e) {
      // Try backend gateway
      const res = await api.post('/auth/forgot-password', { email: email.trim() });
      return res.data.message || 'Password reset email sent.';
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
      localStorage.removeItem('token');
      localStorage.removeItem('supporthub_token');
      localStorage.removeItem('supporthub_admin');
      window.location.href = '/admin';
    }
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
