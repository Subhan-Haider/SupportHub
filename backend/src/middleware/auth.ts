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
  authProvider?: string;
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

    let decoded: AdminPayload;
    try {
      decoded = jwt.verify(token, env.SESSION_SECRET, {
        issuer: env.JWT_ISSUER,
        audience: env.JWT_AUDIENCE,
      }) as AdminPayload;
    } catch (sessionErr: any) {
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

    if (decoded.authProvider !== 'lootops') {
      return res.status(401).json({
        success: false,
        error: {
          code: 'INVALID_AUTH_PROVIDER',
          message: 'Please sign in again with your authorized LootOps account.',
        },
      });
    }

    // Verify admin is still active in database
    const adminUser = await prisma.externalAdminMapping.findUnique({
      where: { id: decoded.adminId },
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

/** Restrict a route to authenticated administrators with one of the listed roles. */
export function requireRole(allowedRoles: string[] = []) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.admin) {
      return res.status(401).json({
        success: false,
        error: { code: 'UNAUTHORIZED', message: 'Authentication required.' },
      });
    }
    if (!allowedRoles.includes(req.admin.role)) {
      return res.status(403).json({
        success: false,
        error: { code: 'FORBIDDEN', message: 'Your administrator role cannot perform this action.' },
      });
    }
    return next();
  };
}

