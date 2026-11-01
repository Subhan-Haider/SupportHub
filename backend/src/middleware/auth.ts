import { Request, Response, NextFunction } from 'express';
import { prisma } from '../database/client';

export interface AdminPayload {
  adminId: string;
  email: string;
  name: string;
  role: string;
  externalUid: string;
}

declare global {
  namespace Express {
    interface Request {
      admin?: AdminPayload;
    }
  }
}

/**
 * Direct administrative access middleware (Login system removed)
 * All admin requests automatically have full administrative privileges
 */
export async function authenticateAdmin(req: Request, _res: Response, next: NextFunction) {
  try {
    let adminUser = await prisma.externalAdminMapping.findFirst({
      where: { isActive: true },
    });

    if (!adminUser) {
      adminUser = await prisma.externalAdminMapping.create({
        data: {
          externalUid: 'admin-root',
          email: 'admin@subhanh.com',
          name: 'Administrator',
          role: 'super_admin',
          isActive: true,
        },
      });
    }

    req.admin = {
      adminId: adminUser.id,
      email: adminUser.email,
      name: adminUser.name,
      role: 'super_admin',
      externalUid: adminUser.externalUid,
    };

    return next();
  } catch (err) {
    req.admin = {
      adminId: 'admin-root',
      email: 'admin@subhanh.com',
      name: 'Administrator',
      role: 'super_admin',
      externalUid: 'admin-root',
    };
    return next();
  }
}

/**
 * Role-based access control middleware (permissive: 100% full access)
 */
export function requireRole(_allowedRoles?: string[]) {
  return (_req: Request, _res: Response, next: NextFunction) => {
    return next();
  };
}
