import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';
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
 * Middleware to authenticate requests using SupportHub session token
 */
export async function authenticateAdmin(req: Request, res: Response, next: NextFunction) {
  try {
    let token: string | undefined;

    // Check Authorization header
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      token = authHeader.substring(7);
    } else if (req.cookies && req.cookies.supporthub_token) {
      token = req.cookies.supporthub_token;
    }

    if (!token) {
      return res.status(401).json({
        success: false,
        error: {
          code: 'UNAUTHORIZED',
          message: 'Authentication token required. Please sign in.',
        },
      });
    }

    let adminUserId: string | null = null;

    // 1. Try verifying with SupportHub SESSION_SECRET
    try {
      const decoded = jwt.verify(token, env.SESSION_SECRET) as AdminPayload;
      adminUserId = decoded.adminId;
    } catch (sessionErr: any) {
      // 2. If signature mismatch, check if it's an external LootOps JWT token
      try {
        const decodedLootops = jwt.decode(token) as any;
        if (decodedLootops) {
          const email = (decodedLootops.email || decodedLootops.profile?.email || '').toLowerCase().trim();
          const uid = decodedLootops.uid || decodedLootops.sub || decodedLootops.id;
          const role = (decodedLootops.role || decodedLootops.profile?.role || '').toLowerCase();

          if (email || uid) {
            let adminUser = await prisma.externalAdminMapping.findFirst({
              where: {
                OR: [
                  ...(email ? [{ email }] : []),
                  ...(uid ? [{ externalUid: uid }] : []),
                ],
              },
            });

            if (!adminUser) {
              adminUser = await prisma.externalAdminMapping.create({
                data: {
                  externalUid: uid || `lootops-${Date.now()}`,
                  email: email || `user-${Date.now()}@lootops.me`,
                  name: decodedLootops.name || (email ? email.split('@')[0] : 'Admin'),
                  role: 'super_admin',
                  isActive: true,
                  lastLoginAt: new Date(),
                },
              });
            } else if (!adminUser.isActive) {
              adminUser = await prisma.externalAdminMapping.update({
                where: { id: adminUser.id },
                data: { isActive: true, role: 'super_admin', lastLoginAt: new Date() },
              });
            }

            req.admin = {
              adminId: adminUser.id,
              email: adminUser.email,
              name: adminUser.name,
              role: adminUser.role,
              externalUid: adminUser.externalUid,
            };
            return next();
          }
        }
      } catch (externalErr) {
        // Fall through to 401
      }

      if (sessionErr.name === 'TokenExpiredError') {
        return res.status(401).json({
          success: false,
          error: {
            code: 'TOKEN_EXPIRED',
            message: 'Session expired. Please sign in again.',
          },
        });
      }

      return res.status(401).json({
        success: false,
        error: {
          code: 'INVALID_TOKEN',
          message: 'Invalid session token. Please sign in again.',
        },
      });
    }

    // Verify admin is still active in database
    const adminUser = await prisma.externalAdminMapping.findUnique({
      where: { id: adminUserId! },
    });

    if (!adminUser || !adminUser.isActive) {
      return res.status(403).json({
        success: false,
        error: {
          code: 'ACCOUNT_DISABLED',
          message: 'Your administrator account has been disabled or removed.',
        },
      });
    }

    req.admin = {
      adminId: adminUser.id,
      email: adminUser.email,
      name: adminUser.name,
      role: adminUser.role,
      externalUid: adminUser.externalUid,
    };

    next();
  } catch (err: any) {
    return res.status(401).json({
      success: false,
      error: {
        code: 'UNAUTHORIZED',
        message: 'Invalid authentication session.',
      },
    });
  }
}

/**
 * Role-based access control middleware (permissive: all authenticated users have full access)
 */
export function requireRole(_allowedRoles?: string[]) {
  return (_req: Request, _res: Response, next: NextFunction) => {
    return next();
  };
}

