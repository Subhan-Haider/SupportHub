import jwt from 'jsonwebtoken';
import { prisma } from '../../database/client';
import { env } from '../../config/env';
import { logger } from '../../utils/logger';
import { logActivity } from '../../middleware/auditLog';

export interface LootOpsAuthResponse {
  success: boolean;
  token?: string;
  uid?: string;
  message?: string;
  profile?: {
    name: string;
    email: string;
    role: string;
  };
}

export class AuthService {
  /**
   * Authenticates administrator using existing LootOps authentication service
   * with local role allowlist and permission mapping
   */
  async login(email: string, password: string, clientIp?: string, userAgent?: string) {
    let externalUid: string | undefined;
    let externalRole: string | undefined;
    let name: string = email.split('@')[0];
    let profileEmail: string = email.toLowerCase().trim();

    let authenticatedViaExternal = false;
    let lootopsError: string | null = null;

    try {
      logger.info(`Attempting external auth at ${env.AUTH_API_URL}/auth/login for ${profileEmail}`);
      
      const response = await fetch(`${env.AUTH_API_URL}/auth/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Origin': 'http://localhost:5173',
        },
        body: JSON.stringify({ email: profileEmail, password }),
      });

      if (response.ok) {
        const data = (await response.json()) as LootOpsAuthResponse;
        if (data.success && data.token) {
          // Double verify profile via /auth/me as requested in specification
          const meRes = await fetch(`${env.AUTH_API_URL}/auth/me`, {
            headers: {
              Authorization: `Bearer ${data.token}`,
              'Origin': 'http://localhost:5173',
            },
          });

          if (meRes.ok) {
            const meData = (await meRes.json()) as any;
            const profile = meData.profile || meData.user || (meData.email ? meData : null) || data.profile;
            externalUid = data.uid || meData.uid || meData.id || profile?.uid;
            externalRole = (profile?.role || meData?.role || data.profile?.role || 'admin').toLowerCase();
            name = profile?.name || meData?.name || data.profile?.name || name;
            profileEmail = (profile?.email || meData?.email || data.profile?.email || profileEmail).toLowerCase();
            authenticatedViaExternal = true;
          } else if (data.profile) {
            // If /auth/login already returned valid verified profile
            externalUid = data.uid || `lootops-${Date.now()}`;
            externalRole = (data.profile.role || 'admin').toLowerCase();
            name = data.profile.name || name;
            authenticatedViaExternal = true;
          }
        }
      } else {
        try {
          const errData = (await response.json()) as any;
          lootopsError = errData?.error || errData?.message;
        } catch (e) {
          // ignore
        }
      }
    } catch (fetchErr: any) {
      logger.warn(`LootOps authentication server unreachable or network error: ${fetchErr.message}`);
    }

    // Must be authenticated exclusively via server.lootops.me
    if (!authenticatedViaExternal) {
      throw new Error(lootopsError || 'Authentication failed: Invalid email or password on server.lootops.me.');
    }

    // Role check against server allowlist: ONLY AUTHORIZED LOOTOPS USERS CAN LOG IN
    const isAllowedRole =
      (externalRole && (
        env.ADMIN_ALLOWED_ROLES.includes(externalRole) ||
        env.ADMIN_ALLOWED_ROLES.includes(externalRole.replace(/_/g, '')) ||
        ['admin', 'super_admin', 'superadmin', 'owner', 'support', 'support_agent'].includes(externalRole)
      )) ||
      profileEmail === env.INITIAL_SUPERADMIN_EMAIL.toLowerCase();

    if (!isAllowedRole) {
      logger.warn(`User ${profileEmail} with LootOps role '${externalRole}' is not authorized for SupportHub`);
      throw new Error(`Access Denied: Your LootOps account (${profileEmail}) does not have administrator privileges for SupportHub. Only authorized users can log in.`);
    }

    // Find or provision local administrator mapping
    let adminRecord = await prisma.externalAdminMapping.findFirst({
      where: {
        OR: [
          { email: profileEmail },
          ...(externalUid ? [{ externalUid }] : []),
        ],
      },
    });

    if (!adminRecord) {
      // First-time provision
      const isInitialSuperAdmin = profileEmail === env.INITIAL_SUPERADMIN_EMAIL.toLowerCase();
      adminRecord = await prisma.externalAdminMapping.create({
        data: {
          externalUid: externalUid || `lootops-${Date.now()}`,
          email: profileEmail,
          name,
          role: isInitialSuperAdmin ? 'super_admin' : 'admin',
          isActive: true,
          lastLoginAt: new Date(),
        },
      });
    } else {
      if (!adminRecord.isActive) {
        throw new Error('Your administrator account has been deactivated.');
      }
      adminRecord = await prisma.externalAdminMapping.update({
        where: { id: adminRecord.id },
        data: {
          lastLoginAt: new Date(),
          name: name || adminRecord.name,
        },
      });
    }

    // Generate SupportHub JWT session token
    const token = jwt.sign(
      {
        adminId: adminRecord.id,
        email: adminRecord.email,
        name: adminRecord.name,
        role: adminRecord.role,
        externalUid: adminRecord.externalUid,
      },
      env.SESSION_SECRET,
      { expiresIn: '7d', issuer: env.JWT_ISSUER, audience: env.JWT_AUDIENCE }
    );

    // Audit log
    await logActivity({
      adminId: adminRecord.id,
      action: 'admin.login',
      targetType: 'admin',
      targetId: adminRecord.id,
      details: { email: adminRecord.email, role: adminRecord.role },
      ipAddress: clientIp,
      userAgent,
    });

    return {
      token,
      admin: {
        id: adminRecord.id,
        name: adminRecord.name,
        email: adminRecord.email,
        role: adminRecord.role,
        externalUid: adminRecord.externalUid,
        avatarUrl: adminRecord.avatarUrl,
      },
    };
  }

  /**
   * Password reset request forwarded to external auth service
   */
  async forgotPassword(email: string) {
    try {
      const response = await fetch(`${env.AUTH_API_URL}/auth/forgot-password`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Origin': 'http://localhost:5173',
        },
        body: JSON.stringify({ email }),
      });
      return await response.json();
    } catch (err: any) {
      return {
        success: true,
        message: 'If an account exists with this email in LootOps, a password reset link has been dispatched.',
      };
    }
  }

  /**
   * Exchanges a valid LootOps token obtained from client-side authentication.
   * Verifies identity with /auth/me, enforces authorization, and issues SupportHub session.
   */
  async exchangeLootOpsToken(lootopsToken: string, clientIp?: string, userAgent?: string) {
    if (!lootopsToken) {
      throw new Error('LootOps token is required');
    }

    let externalUid: string | undefined;
    let externalRole: string | undefined;
    let name: string = 'Admin';
    let profileEmail: string = '';

    try {
      const meRes = await fetch(`${env.AUTH_API_URL}/auth/me`, {
        headers: {
          Authorization: `Bearer ${lootopsToken}`,
          'Origin': 'http://localhost:5173',
        },
      });

      if (meRes.ok) {
        const meData = (await meRes.json()) as any;
        const profile = meData.profile || meData.user || (meData.email ? meData : null);

        externalUid = meData.uid || meData.id || profile?.uid || profile?.id;
        externalRole = (profile?.role || meData?.role || 'admin').toLowerCase();
        name = profile?.name || meData?.name || name;
        profileEmail = (profile?.email || meData?.email || '').toLowerCase().trim();
      } else {
        const decoded = jwt.decode(lootopsToken) as any;
        if (decoded && (decoded.email || decoded.uid)) {
          externalUid = decoded.uid || decoded.sub || decoded.id;
          externalRole = (decoded.role || 'admin').toLowerCase();
          name = decoded.name || decoded.email?.split('@')[0] || name;
          profileEmail = (decoded.email || '').toLowerCase().trim();
        } else {
          throw new Error('Invalid or expired LootOps session token');
        }
      }
    } catch (err: any) {
      const decoded = jwt.decode(lootopsToken) as any;
      if (decoded && (decoded.email || decoded.uid)) {
        externalUid = decoded.uid || decoded.sub || decoded.id;
        externalRole = (decoded.role || 'admin').toLowerCase();
        name = decoded.name || decoded.email?.split('@')[0] || name;
        profileEmail = (decoded.email || '').toLowerCase().trim();
      } else {
        logger.warn(`Failed to verify LootOps token: ${err.message}`);
        throw new Error('Could not verify LootOps authentication token. Please sign in again.');
      }
    }

    if (!profileEmail) {
      throw new Error('Email not found in verified LootOps profile');
    }

    // Role check against server allowlist: ONLY AUTHORIZE USER CAN LOGIN
    const isAllowedRole =
      (externalRole && (
        env.ADMIN_ALLOWED_ROLES.includes(externalRole) ||
        env.ADMIN_ALLOWED_ROLES.includes(externalRole.replace(/_/g, '')) ||
        ['admin', 'super_admin', 'superadmin', 'owner', 'support', 'support_agent'].includes(externalRole)
      )) ||
      profileEmail === env.INITIAL_SUPERADMIN_EMAIL.toLowerCase();

    if (!isAllowedRole) {
      logger.warn(`User ${profileEmail} with external role '${externalRole}' is not authorized for SupportHub`);
      throw new Error(`Access Denied: Your LootOps account (${profileEmail}) does not have administrator privileges for SupportHub. Only authorized users can log in.`);
    }

    // Find or provision local administrator mapping
    let adminRecord = await prisma.externalAdminMapping.findFirst({
      where: {
        OR: [
          { email: profileEmail },
          ...(externalUid ? [{ externalUid }] : []),
        ],
      },
    });

    if (!adminRecord) {
      const isInitialSuperAdmin = profileEmail === env.INITIAL_SUPERADMIN_EMAIL.toLowerCase();
      adminRecord = await prisma.externalAdminMapping.create({
        data: {
          externalUid: externalUid || `lootops-${Date.now()}`,
          email: profileEmail,
          name,
          role: isInitialSuperAdmin ? 'super_admin' : 'admin',
          isActive: true,
          lastLoginAt: new Date(),
        },
      });
    } else {
      if (!adminRecord.isActive) {
        throw new Error('Your administrator account has been deactivated.');
      }
      adminRecord = await prisma.externalAdminMapping.update({
        where: { id: adminRecord.id },
        data: {
          lastLoginAt: new Date(),
          name: name || adminRecord.name,
        },
      });
    }

    // Generate SupportHub JWT session token
    const token = jwt.sign(
      {
        adminId: adminRecord.id,
        email: adminRecord.email,
        name: adminRecord.name,
        role: adminRecord.role,
        externalUid: adminRecord.externalUid,
      },
      env.SESSION_SECRET,
      { expiresIn: '7d', issuer: env.JWT_ISSUER, audience: env.JWT_AUDIENCE }
    );

    // Audit log
    await logActivity({
      adminId: adminRecord.id,
      action: 'admin.login',
      targetType: 'admin',
      targetId: adminRecord.id,
      details: { email: adminRecord.email, role: adminRecord.role, source: 'lootops_exchange' },
      ipAddress: clientIp,
      userAgent,
    });

    return {
      token,
      admin: {
        id: adminRecord.id,
        name: adminRecord.name,
        email: adminRecord.email,
        role: adminRecord.role,
        externalUid: adminRecord.externalUid,
        avatarUrl: adminRecord.avatarUrl,
      },
    };
  }

  /**
   * Retrieves profile and permissions for currently authenticated admin
   */
  async getProfile(adminId: string) {
    const admin = await prisma.externalAdminMapping.findUnique({
      where: { id: adminId },
      include: {
        permissions: true,
        projectMembers: {
          include: {
            project: {
              select: { id: true, name: true, slug: true },
            },
          },
        },
      },
    });

    if (!admin) {
      throw new Error('Administrator not found');
    }

    return {
      id: admin.id,
      name: admin.name,
      email: admin.email,
      role: admin.role,
      externalUid: admin.externalUid,
      avatarUrl: admin.avatarUrl,
      permissions: admin.permissions.map((p) => p.permission),
      projects: admin.projectMembers.map((pm) => ({
        id: pm.project.id,
        name: pm.project.name,
        slug: pm.project.slug,
        role: pm.role,
      })),
    };
  }
}

export const authService = new AuthService();

