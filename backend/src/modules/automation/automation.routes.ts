import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { prisma } from '../../database/client';
import { authenticateAdmin, requireRole } from '../../middleware/auth';
import { logActivity } from '../../middleware/auditLog';

const router = Router();

router.get('/admin', authenticateAdmin, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const rules = await prisma.automationRule.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        project: { select: { id: true, name: true } },
      },
    });

    const parsed = rules.map((r) => ({
      ...r,
      conditions: r.conditions ? JSON.parse(r.conditions) : {},
      actions: r.actions ? JSON.parse(r.actions) : {},
    }));

    return res.json({ success: true, rules: parsed });
  } catch (err: any) {
    next(err);
  }
});

router.post('/admin', authenticateAdmin, requireRole(['super_admin', 'admin']), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const schema = z.object({
      name: z.string().min(2),
      description: z.string().optional(),
      trigger: z.enum(['ticket_created', 'status_changed', 'time_elapsed']),
      conditions: z.record(z.any()),
      actions: z.record(z.any()),
      projectId: z.string().nullable().optional(),
      isEnabled: z.boolean().optional(),
    });

    const data = schema.parse(req.body);

    const rule = await prisma.automationRule.create({
      data: {
        name: data.name,
        description: data.description,
        trigger: data.trigger,
        conditions: JSON.stringify(data.conditions),
        actions: JSON.stringify(data.actions),
        projectId: data.projectId || null,
        isEnabled: data.isEnabled ?? true,
      },
    });

    await logActivity({
      adminId: req.admin!.adminId,
      action: 'automation.create',
      targetType: 'automation_rule',
      targetId: rule.id,
      details: { name: rule.name, trigger: rule.trigger },
    });

    return res.status(201).json({
      success: true,
      rule: {
        ...rule,
        conditions: JSON.parse(rule.conditions),
        actions: JSON.parse(rule.actions),
      },
    });
  } catch (err: any) {
    next(err);
  }
});

router.patch('/admin/:id', authenticateAdmin, requireRole(['super_admin', 'admin']), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const body = req.body;

    const updates: any = {};
    if (body.name) updates.name = body.name;
    if (body.description !== undefined) updates.description = body.description;
    if (body.trigger) updates.trigger = body.trigger;
    if (body.conditions) updates.conditions = JSON.stringify(body.conditions);
    if (body.actions) updates.actions = JSON.stringify(body.actions);
    if (body.isEnabled !== undefined) updates.isEnabled = body.isEnabled;
    if (body.projectId !== undefined) updates.projectId = body.projectId;

    const updated = await prisma.automationRule.update({
      where: { id },
      data: updates,
    });

    await logActivity({
      adminId: req.admin!.adminId,
      action: 'automation.update',
      targetType: 'automation_rule',
      targetId: id,
      details: { name: updated.name },
    });

    return res.json({
      success: true,
      rule: {
        ...updated,
        conditions: JSON.parse(updated.conditions),
        actions: JSON.parse(updated.actions),
      },
    });
  } catch (err: any) {
    next(err);
  }
});

router.delete('/admin/:id', authenticateAdmin, requireRole(['super_admin', 'admin']), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    await prisma.automationRule.delete({ where: { id } });

    await logActivity({
      adminId: req.admin!.adminId,
      action: 'automation.delete',
      targetType: 'automation_rule',
      targetId: id,
    });

    return res.json({ success: true, message: 'Automation rule deleted.' });
  } catch (err: any) {
    next(err);
  }
});

export default router;

