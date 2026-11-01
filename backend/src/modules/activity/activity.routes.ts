import { Router, Request, Response, NextFunction } from 'express';
import { prisma } from '../../database/client';
import { authenticateAdmin } from '../../middleware/auth';

const router = Router();

router.get('/', authenticateAdmin, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { page = '1', limit = '30', action, adminId, search } = req.query;
    const p = Math.max(1, parseInt(String(page), 10));
    const l = Math.min(100, Math.max(1, parseInt(String(limit), 10)));
    const skip = (p - 1) * l;

    const where: any = {};
    if (action && action !== 'all') where.action = String(action);
    if (adminId && adminId !== 'all') where.adminId = String(adminId);
    if (search && String(search).trim()) {
      const q = String(search).trim();
      where.OR = [
        { action: { contains: q } },
        { targetType: { contains: q } },
        { targetId: { contains: q } },
        { details: { contains: q } },
        { ipAddress: { contains: q } },
      ];
    }

    const [total, logs] = await Promise.all([
      prisma.activityLog.count({ where }),
      prisma.activityLog.findMany({
        where,
        skip,
        take: l,
        orderBy: { createdAt: 'desc' },
        include: {
          admin: { select: { id: true, name: true, email: true, avatarUrl: true } },
        },
      }),
    ]);

    const parsed = logs.map((log) => {
      let parsedDetails = null;
      if (log.details) {
        try {
          parsedDetails = JSON.parse(log.details);
        } catch {
          parsedDetails = log.details;
        }
      }
      return {
        ...log,
        details: parsedDetails,
      };
    });

    return res.json({
      success: true,
      logs: parsed,
      pagination: {
        page: p,
        limit: l,
        total,
        totalPages: Math.ceil(total / l) || 1,
      },
    });
  } catch (err: any) {
    next(err);
  }
});

router.get('/meta', authenticateAdmin, async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const [actionRows, admins] = await Promise.all([
      prisma.activityLog.findMany({
        select: { action: true },
        distinct: ['action'],
      }),
      prisma.externalAdminMapping.findMany({
        select: { id: true, name: true, email: true },
        orderBy: { name: 'asc' },
      }),
    ]);

    const actions = actionRows.map((r) => r.action).sort();

    return res.json({
      success: true,
      actions,
      admins,
    });
  } catch (err: any) {
    next(err);
  }
});

export default router;
