import jwt from 'jsonwebtoken';
import { prisma } from '../../database/client';
import { env } from '../../config/env';

export class AuthService {
  /**
   * Direct admin login / identity (login system removed)
   */
  async login(email?: string, _password?: string, _clientIp?: string, _userAgent?: string) {
    const adminEmail = (email || 'admin@subhanh.com').toLowerCase().trim();
    let adminRecord = await prisma.externalAdminMapping.findFirst({
      where: { isActive: true },
    });

    if (!adminRecord) {
      adminRecord = await prisma.externalAdminMapping.create({
        data: {
          externalUid: 'admin-root',
          email: adminEmail,
          name: adminEmail.split('@')[0] || 'Administrator',
          role: 'super_admin',
          isActive: true,
          lastLoginAt: new Date(),
        },
      });
    }

    const token = jwt.sign(
      {
        adminId: adminRecord.id,
        email: adminRecord.email,
        name: adminRecord.name,
        role: 'super_admin',
        externalUid: adminRecord.externalUid,
      },
      env.SESSION_SECRET,
      { expiresIn: '365d' }
    );

    return {
      token,
      admin: {
        id: adminRecord.id,
        name: adminRecord.name,
        email: adminRecord.email,
        role: 'super_admin',
        externalUid: adminRecord.externalUid,
        avatarUrl: adminRecord.avatarUrl,
      },
    };
  }

  async forgotPassword(_email: string) {
    return {
      success: true,
      message: 'Password reset is not required as the login system is removed.',
    };
  }

  async exchangeLootOpsToken(_lootopsToken: string, _clientIp?: string, _userAgent?: string) {
    return this.login();
  }

  async getProfile(adminId?: string) {
    let admin = adminId
      ? await prisma.externalAdminMapping.findUnique({ where: { id: adminId } })
      : await prisma.externalAdminMapping.findFirst({ where: { isActive: true } });

    if (!admin) {
      admin = await prisma.externalAdminMapping.create({
        data: {
          externalUid: 'admin-root',
          email: 'admin@subhanh.com',
          name: 'Administrator',
          role: 'super_admin',
          isActive: true,
        },
      });
    }

    return {
      id: admin.id,
      name: admin.name,
      email: admin.email,
      role: 'super_admin',
      externalUid: admin.externalUid,
      avatarUrl: admin.avatarUrl,
      permissions: ['*'],
      projects: [],
    };
  }
}

export const authService = new AuthService();
