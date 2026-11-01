import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { prisma } from '../../database/client';
import { logActivity } from '../../middleware/auditLog';
import crypto from 'crypto';

const projectSchema = z.object({
  name: z.string().min(2).max(100),
  slug: z.string().min(2).max(50),
  description: z.string().optional(),
  domain: z.string().optional(),
  supportEmail: z.string().email(),
  brandingColor: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional(),
  categories: z.string().optional(),
  notificationEmails: z.array(z.string().email()).optional(),
  enabled: z.boolean().optional(),
  isDefault: z.boolean().optional(),
  emailProviderId: z.string().nullable().optional(),
});

export async function getPublicProjectsHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const projects = await prisma.project.findMany({
      where: { enabled: true },
      select: {
        id: true,
        name: true,
        slug: true,
        description: true,
        domain: true,
        brandingColor: true,
        categories: true,
        publicKey: true,
        isDefault: true,
      },
      orderBy: [{ isDefault: 'desc' }, { name: 'asc' }],
    });

    return res.json({
      success: true,
      projects,
    });
  } catch (err: any) {
    next(err);
  }
}

export async function listProjectsAdminHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const projects = await prisma.project.findMany({
      include: {
        emailProvider: {
          select: { id: true, name: true, type: true, fromEmail: true },
        },
        _count: {
          select: {
            tickets: true,
            apiKeys: true,
          },
        },
      },
      orderBy: [{ isDefault: 'desc' }, { createdAt: 'desc' }],
    });

    // Compute active vs resolved ticket counts for each project
    const projectsWithStats = await Promise.all(
      projects.map(async (p) => {
        const [openCount, resolvedCount] = await Promise.all([
          prisma.ticket.count({
            where: { projectId: p.id, status: { in: ['new', 'open', 'in_progress', 'waiting_team'] } },
          }),
          prisma.ticket.count({
            where: { projectId: p.id, status: { in: ['resolved', 'closed'] } },
          }),
        ]);

        return {
          ...p,
          notificationEmails: p.notificationEmails ? JSON.parse(p.notificationEmails) : [],
          stats: {
            totalTickets: p._count.tickets,
            openTickets: openCount,
            resolvedTickets: resolvedCount,
          },
        };
      })
    );

    return res.json({
      success: true,
      projects: projectsWithStats,
    });
  } catch (err: any) {
    next(err);
  }
}

export async function createProjectAdminHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const data = projectSchema.parse(req.body);
    const adminId = req.admin!.adminId;

    // Check slug uniqueness
    const existing = await prisma.project.findUnique({ where: { slug: data.slug } });
    if (existing) {
      return res.status(400).json({
        success: false,
        error: { code: 'DUPLICATE_SLUG', message: 'A project with this slug already exists.' },
      });
    }

    const publicKey = `pk_live_${data.slug}_${crypto.randomBytes(8).toString('hex')}`;
    const apiSecret = `sk_live_${data.slug}_${crypto.randomBytes(16).toString('hex')}`;

    if (data.isDefault) {
      // Unset previous defaults
      await prisma.project.updateMany({
        where: { isDefault: true },
        data: { isDefault: false },
      });
    }

    const project = await prisma.project.create({
      data: {
        name: data.name,
        slug: data.slug,
        description: data.description,
        domain: data.domain,
        supportEmail: data.supportEmail,
        brandingColor: data.brandingColor || '#10b981',
        categories: data.categories || 'General Support,Technical Issue,Billing & Account,Bug Report',
        notificationEmails: data.notificationEmails ? JSON.stringify(data.notificationEmails) : null,
        publicKey,
        apiSecret,
        enabled: data.enabled ?? true,
        isDefault: data.isDefault ?? false,
        emailProviderId: data.emailProviderId || null,
      },
    });

    await logActivity({
      adminId,
      action: 'project.create',
      targetType: 'project',
      targetId: project.id,
      details: { name: project.name, slug: project.slug },
    });

    return res.status(201).json({
      success: true,
      project,
    });
  } catch (err: any) {
    next(err);
  }
}

export async function updateProjectAdminHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const { id } = req.params;
    const adminId = req.admin!.adminId;
    const data = projectSchema.partial().parse(req.body);

    if (data.isDefault) {
      await prisma.project.updateMany({
        where: { isDefault: true, id: { not: id } },
        data: { isDefault: false },
      });
    }

    const updateData: any = { ...data };
    if (data.notificationEmails) {
      updateData.notificationEmails = JSON.stringify(data.notificationEmails);
    }

    const updated = await prisma.project.update({
      where: { id },
      data: updateData,
    });

    await logActivity({
      adminId,
      action: 'project.update',
      targetType: 'project',
      targetId: id,
      details: { name: updated.name },
    });

    return res.json({
      success: true,
      project: updated,
    });
  } catch (err: any) {
    next(err);
  }
}

export async function rotateProjectKeysHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const { id } = req.params;
    const adminId = req.admin!.adminId;
    const { type } = req.body; // 'public' | 'secret' | 'both'

    const project = await prisma.project.findUnique({ where: { id } });
    if (!project) throw new Error('Project not found');

    const updates: any = {};
    if (type === 'public' || type === 'both') {
      updates.publicKey = `pk_live_${project.slug}_${crypto.randomBytes(8).toString('hex')}`;
    }
    if (type === 'secret' || type === 'both') {
      updates.apiSecret = `sk_live_${project.slug}_${crypto.randomBytes(16).toString('hex')}`;
    }

    const updated = await prisma.project.update({
      where: { id },
      data: updates,
    });

    await logActivity({
      adminId,
      action: 'project.rotate_keys',
      targetType: 'project',
      targetId: id,
      details: { type },
    });

    return res.json({
      success: true,
      publicKey: updated.publicKey,
      apiSecret: updated.apiSecret,
    });
  } catch (err: any) {
    next(err);
  }
}

export async function deleteProjectAdminHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const { id } = req.params;
    const adminId = req.admin!.adminId;

    const project = await prisma.project.findUnique({
      where: { id },
      include: { _count: { select: { tickets: true } } },
    });

    if (!project) throw new Error('Project not found');

    if (project._count.tickets > 0) {
      // Archive instead of delete if tickets exist
      await prisma.project.update({
        where: { id },
        data: { enabled: false },
      });
      return res.json({
        success: true,
        message: 'Project contains existing tickets and has been disabled/archived.',
      });
    }

    await prisma.project.delete({ where: { id } });

    await logActivity({
      adminId,
      action: 'project.delete',
      targetType: 'project',
      targetId: id,
      details: { name: project.name },
    });

    return res.json({
      success: true,
      message: 'Project deleted successfully',
    });
  } catch (err: any) {
    next(err);
  }
}

