import { Router, Request, Response, NextFunction } from 'express';
import { prisma } from '../../database/client';
import { authenticateAdmin } from '../../middleware/auth';

const router = Router();

router.get('/', authenticateAdmin, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { page = '1', limit = '30', action, adminId } = req.query;
    const p = Math.max(1, parseInt(String(page), 10));
    const l = Math.min(100, Math.max(1, parseInt(String(limit), 10)));
    const skip = (p - 1) * l;

    const where: any = {};
    if (action && action !== 'all') where.action = String(action);
    if (adminId && adminId !== 'all') where.adminId = String(adminId);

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

    const parsed = logs.map((log) => ({
      ...log,
      details: log.details ? JSON.parse(log.details) : null,
    }));

    return res.json({
      success: true,
      logs: parsed,
      pagination: {
        page: p,
        limit: l,
        total,
        totalPages: Math.ceil(total / l),
      },
    });
  } catch (err: any) {
    next(err);
  }
});

export default router;

