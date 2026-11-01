import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { prisma } from '../../database/client';
import { logActivity } from '../../middleware/auditLog';

export async function listTeamMembersHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const members = await prisma.externalAdminMapping.findMany({
      orderBy: { createdAt: 'asc' },
      include: {
        permissions: true,
        projectMembers: {
          include: { project: { select: { id: true, name: true } } },
        },
        _count: {
          select: {
            assignedTickets: true,
            replies: true,
          },
        },
      },
    });

    return res.json({
      success: true,
      members: members.map((m) => ({
        id: m.id,
        externalUid: m.externalUid,
        email: m.email,
        name: m.name,
        role: m.role,
        isActive: m.isActive,
        avatarUrl: m.avatarUrl,
        lastLoginAt: m.lastLoginAt,
        createdAt: m.createdAt,
        assignedTicketsCount: m._count.assignedTickets,
        repliesCount: m._count.replies,
        permissions: m.permissions.map((p) => p.permission),
        projects: m.projectMembers.map((pm) => ({ id: pm.project.id, name: pm.project.name, role: pm.role })),
      })),
    });
  } catch (err: any) {
    next(err);
  }
}

export async function addTeamMemberHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const schema = z.object({
      email: z.string().email(),
      name: z.string().min(2),
      role: z.enum(['super_admin', 'admin', 'support_agent', 'read_only']),
      externalUid: z.string().optional(),
    });

    const data = schema.parse(req.body);
    const adminId = req.admin!.adminId;

    const existing = await prisma.externalAdminMapping.findUnique({
      where: { email: data.email.toLowerCase() },
    });

    if (existing) {
      return res.status(400).json({
        success: false,
        error: { code: 'DUPLICATE_EMAIL', message: 'Team member with this email already exists.' },
      });
    }

    const member = await prisma.externalAdminMapping.create({
      data: {
        email: data.email.toLowerCase(),
        name: data.name,
        role: data.role,
        externalUid: data.externalUid || `lootops-${Date.now()}`,
        isActive: true,
      },
    });

    await logActivity({
      adminId,
      action: 'team.add_member',
      targetType: 'admin_user',
      targetId: member.id,
      details: { email: member.email, role: member.role },
    });

    return res.status(201).json({ success: true, member });
  } catch (err: any) {
    next(err);
  }
}

export async function updateTeamMemberHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const { id } = req.params;
    const { role, isActive, name } = req.body;
    const adminId = req.admin!.adminId;

    const updated = await prisma.externalAdminMapping.update({
      where: { id },
      data: {
        ...(role ? { role } : {}),
        ...(isActive !== undefined ? { isActive } : {}),
        ...(name ? { name } : {}),
      },
    });

    await logActivity({
      adminId,
      action: 'team.update_member',
      targetType: 'admin_user',
      targetId: id,
      details: { email: updated.email, role: updated.role, isActive: updated.isActive },
    });

    return res.json({ success: true, member: updated });
  } catch (err: any) {
    next(err);
  }
}

export async function deleteTeamMemberHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const { id } = req.params;
    const adminId = req.admin!.adminId;

    if (id === adminId) {
      return res.status(400).json({
        success: false,
        error: { code: 'SELF_DELETION', message: 'You cannot remove your own administrator account.' },
      });
    }

    await prisma.externalAdminMapping.delete({ where: { id } });

    await logActivity({
      adminId,
      action: 'team.remove_member',
      targetType: 'admin_user',
      targetId: id,
    });

    return res.json({ success: true, message: 'Team member removed.' });
  } catch (err: any) {
    next(err);
  }
}

