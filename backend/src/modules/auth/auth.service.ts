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
    avatar?: string;
    avatarUrl?: string;
  };
}

const normalizeRole = (role: string) => {
  const normalized = role.toLowerCase().replace(/[\s_-]/g, '');
  return normalized === 'supportagent' ? 'support' : normalized;
};

const isAllowedAdminRole = (role?: string) => {
  if (!role) return false;
  const allowedRoles = env.ADMIN_ALLOWED_ROLES.map(normalizeRole);
  return allowedRoles.includes(normalizeRole(role));
};

const mapExternalRole = (role?: string) => {
  const normalized = normalizeRole(role || '');
  if (normalized === 'superadmin' || normalized === 'owner') return 'super_admin';
  if (normalized === 'admin') return 'admin';
  return 'support_agent';
};

const getProfileAvatarUrl = (profile: any, response: any): string | undefined => {
  const avatarValue =
    profile?.avatarUrl ||
    profile?.avatar_url ||
    profile?.avatar ||
    profile?.picture ||
    profile?.photoUrl ||
    profile?.photoURL ||
    profile?.metadata?.avatarUrl ||
    profile?.metadata?.avatar ||
    response?.avatarUrl ||
    response?.avatar_url ||
    response?.avatar ||
    response?.picture;
  const rawAvatar = typeof avatarValue === 'string'
    ? avatarValue
    : avatarValue?.url || avatarValue?.src || avatarValue?.href;
  if (typeof rawAvatar !== 'string' || !rawAvatar.trim()) return undefined;
  try {
    const avatarUrl = new URL(rawAvatar.trim(), env.AUTH_API_URL);
    return avatarUrl.protocol === 'https:' || (avatarUrl.protocol === 'http:' && env.NODE_ENV !== 'production')
      ? avatarUrl.toString()
      : undefined;
  } catch {
    return undefined;
  }
};

export class AuthService {
  /**
   * Authenticates administrator using existing LootOps authentication service
   * with local role allowlist and permission mapping
   */
  async login(email: string, password: string, clientIp?: string, userAgent?: string) {
    let externalUid: string | undefined;
    let externalRole: string | undefined;
    let externalAvatarUrl: string | undefined;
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
            },
          });

          if (meRes.ok) {
            const meData = (await meRes.json()) as any;
            const profile = meData.profile || meData.user || (meData.email ? meData : null);
            externalUid = data.uid || meData.uid || meData.id || profile?.uid;
            externalRole = (profile?.role || meData?.role || '').toLowerCase();
            externalAvatarUrl = getProfileAvatarUrl(profile, meData);
            const verifiedEmail = (profile?.email || meData?.email || '').trim().toLowerCase();
            if (verifiedEmail) {
              profileEmail = verifiedEmail;
              name = profile?.name || meData?.name || name;
              authenticatedViaExternal = true;
            }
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

    if (!isAllowedAdminRole(externalRole)) {
      throw new Error('This LootOps account does not have an approved administrator role.');
    }

    // Preserve SupportHub role and account status for existing team members.
    let adminRecord = await prisma.externalAdminMapping.findFirst({
      where: {
        OR: [
          { email: profileEmail },
          ...(externalUid ? [{ externalUid }] : []),
        ],
      },
    });

    if (adminRecord && !adminRecord.isActive) {
      throw new Error('This SupportHub administrator account is disabled. Contact a super administrator.');
    }

    if (!adminRecord) {
      adminRecord = await prisma.externalAdminMapping.create({
        data: {
          externalUid: externalUid || `lootops-${Date.now()}`,
          email: profileEmail,
          name,
          avatarUrl: externalAvatarUrl,
          role: mapExternalRole(externalRole),
          isActive: true,
          lastLoginAt: new Date(),
        },
      });
    } else {
      adminRecord = await prisma.externalAdminMapping.update({
        where: { id: adminRecord.id },
        data: {
          lastLoginAt: new Date(),
          name: name || adminRecord.name,
          ...(externalAvatarUrl ? { avatarUrl: externalAvatarUrl } : {}),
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
        authProvider: 'lootops',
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
        avatarUrl: adminRecord.avatarUrl || null,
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
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const result = await response.json().catch(() => ({})) as { success?: boolean; message?: string };
      if (!response.ok || result.success === false) {
        throw new Error(result.message || 'The password reset service could not process this request.');
      }
      return {
        success: true,
        message: result.message || 'If an account exists with this email, password reset instructions have been sent.',
      };
    } catch (err: any) {
      logger.error(`Password reset request failed: ${err.message}`);
      throw new Error(err.message || 'Could not reach the password reset service. Please try again.');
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
    let externalAvatarUrl: string | undefined;
    let name: string = 'Admin';
    let profileEmail: string = '';

    let meRes: Response;
    try {
      meRes = await fetch(`${env.AUTH_API_URL}/auth/me`, {
        headers: { Authorization: `Bearer ${lootopsToken}` },
      });
    } catch (err: any) {
      logger.warn(`Failed to verify LootOps token: ${err.message}`);
      throw new Error('Could not verify LootOps authentication token. Please sign in again.');
    }

    if (!meRes.ok) {
      throw new Error('Invalid or expired LootOps session token');
    }

    const meData = (await meRes.json()) as any;
    const profile = meData.profile || meData.user || (meData.email ? meData : null);
    externalUid = meData.uid || meData.id || profile?.uid || profile?.id;
    externalRole = (profile?.role || meData?.role || '').toLowerCase();
    externalAvatarUrl = getProfileAvatarUrl(profile, meData);
    name = profile?.name || meData?.name || name;
    profileEmail = (profile?.email || meData?.email || '').toLowerCase().trim();

    if (!profileEmail) {
      throw new Error('Email not found in verified LootOps profile');
    }

    if (!isAllowedAdminRole(externalRole)) {
      throw new Error('This LootOps account does not have an approved administrator role.');
    }

    // Preserve SupportHub role and account status for existing team members.
    let adminRecord = await prisma.externalAdminMapping.findFirst({
      where: {
        OR: [
          { email: profileEmail },
          ...(externalUid ? [{ externalUid }] : []),
        ],
      },
    });

    if (adminRecord && !adminRecord.isActive) {
      throw new Error('This SupportHub administrator account is disabled. Contact a super administrator.');
    }

    if (!adminRecord) {
      adminRecord = await prisma.externalAdminMapping.create({
        data: {
          externalUid: externalUid || `lootops-${Date.now()}`,
          email: profileEmail,
          name,
          avatarUrl: externalAvatarUrl,
          role: mapExternalRole(externalRole),
          isActive: true,
          lastLoginAt: new Date(),
        },
      });
    } else {
      adminRecord = await prisma.externalAdminMapping.update({
        where: { id: adminRecord.id },
        data: {
          lastLoginAt: new Date(),
          name: name || adminRecord.name,
          ...(externalAvatarUrl ? { avatarUrl: externalAvatarUrl } : {}),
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
        authProvider: 'lootops',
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
        avatarUrl: adminRecord.avatarUrl || null,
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
      avatarUrl: admin.avatarUrl || null,
      permissions: admin.permissions.map((p) => p.permission),
      projects: admin.projectMembers.map((pm) => ({
        id: pm.project.id,
        name: pm.project.name,
        slug: pm.project.slug,
        role: pm.role,
      })),
    };
  }

  async getTeamMembers(includeInactive = false) {
    return prisma.externalAdminMapping.findMany({
      where: includeInactive ? undefined : { isActive: true },
      select: { id: true, name: true, email: true, role: true, avatarUrl: true, isActive: true, lastLoginAt: true },
      orderBy: { name: 'asc' },
    });
  }

  async updateTeamMember(
    currentAdminId: string,
    targetAdminId: string,
    updates: { role?: string; isActive?: boolean; avatarUrl?: string | null },
  ) {
    const target = await prisma.externalAdminMapping.findUnique({ where: { id: targetAdminId } });
    if (!target) throw new Error('Team member not found');

    if (target.id === currentAdminId && (updates.isActive === false || (updates.role && updates.role !== 'super_admin'))) {
      throw new Error('You cannot disable or demote your own super administrator account.');
    }

    const losesSuperAdminAccess = target.role === 'super_admin' &&
      ((updates.role !== undefined && updates.role !== 'super_admin') || updates.isActive === false);
    if (losesSuperAdminAccess) {
      const otherActiveSuperAdmins = await prisma.externalAdminMapping.count({
        where: { id: { not: target.id }, role: 'super_admin', isActive: true },
      });
      if (otherActiveSuperAdmins === 0) {
        throw new Error('At least one active super administrator must remain.');
      }
    }

    return prisma.externalAdminMapping.update({
      where: { id: target.id },
      data: {
        ...(updates.role ? { role: updates.role } : {}),
        ...(updates.isActive !== undefined ? { isActive: updates.isActive } : {}),
        ...(updates.avatarUrl !== undefined ? { avatarUrl: updates.avatarUrl?.trim() || null } : {}),
      },
      select: { id: true, name: true, email: true, role: true, avatarUrl: true, isActive: true, lastLoginAt: true },
    });
  }

  async deleteTeamMember(currentAdminId: string, targetAdminId: string) {
    if (targetAdminId === currentAdminId) {
      throw new Error('You cannot remove your own administrator account.');
    }

    const target = await prisma.externalAdminMapping.findUnique({ where: { id: targetAdminId } });
    if (!target) throw new Error('Team member not found');

    if (target.role === 'super_admin' && target.isActive) {
      const otherActiveSuperAdmins = await prisma.externalAdminMapping.count({
        where: { id: { not: target.id }, role: 'super_admin', isActive: true },
      });
      if (otherActiveSuperAdmins === 0) {
        throw new Error('At least one active super administrator must remain.');
      }
    }

    await prisma.externalAdminMapping.delete({ where: { id: target.id } });
  }

  /**
   * Update administrator profile details (name, avatarUrl)
   */
  async updateProfile(adminId: string, data: { name?: string; avatarUrl?: string | null }) {
    await prisma.externalAdminMapping.update({
      where: { id: adminId },
      data: {
        ...(data.name ? { name: data.name.trim() } : {}),
        ...(data.avatarUrl !== undefined ? { avatarUrl: data.avatarUrl?.trim() || null } : {}),
      },
    });

    return this.getProfile(adminId);
  }
}

export const authService = new AuthService();

