import { prisma } from '../database/client';

export interface AuditLogOptions {
  adminId?: string;
  action: string;
  targetType: string;
  targetId?: string;
  details?: Record<string, any>;
  ipAddress?: string;
  userAgent?: string;
}

export async function logActivity(opts: AuditLogOptions) {
  try {
    await prisma.activityLog.create({
      data: {
        adminId: opts.adminId,
        action: opts.action,
        targetType: opts.targetType,
        targetId: opts.targetId,
        details: opts.details ? JSON.stringify(opts.details) : null,
        ipAddress: opts.ipAddress,
        userAgent: opts.userAgent,
      },
    });
  } catch (err) {
    console.error('Failed to write activity log:', err);
  }
}

