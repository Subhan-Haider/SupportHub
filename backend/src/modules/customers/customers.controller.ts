import { Request, Response, NextFunction } from 'express';
import { prisma } from '../../database/client';
import { logActivity } from '../../middleware/auditLog';

export async function listCustomersHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const { page = '1', limit = '20', search, status } = req.query;
    const p = Math.max(1, parseInt(String(page), 10));
    const l = Math.min(100, Math.max(1, parseInt(String(limit), 10)));
    const skip = (p - 1) * l;

    const where: any = {};
    if (search && String(search).trim()) {
      const q = String(search).trim();
      where.OR = [
        { name: { contains: q } },
        { email: { contains: q } },
      ];
    }

    if (status === 'blocked') {
      where.isBlocked = true;
    } else if (status === 'active') {
      where.isBlocked = false;
    }

    const [total, customers] = await Promise.all([
      prisma.customer.count({ where }),
      prisma.customer.findMany({
        where,
        skip,
        take: l,
        orderBy: { createdAt: 'desc' },
        include: {
          tickets: {
            select: {
              id: true,
              status: true,
              createdAt: true,
              project: { select: { id: true, name: true } },
            },
          },
        },
      }),
    ]);

    const formatted = customers.map((c) => {
      const totalTickets = c.tickets.length;
      const openTickets = c.tickets.filter((t) =>
        ['new', 'open', 'in_progress', 'waiting_team'].includes(t.status)
      ).length;
      const resolvedTickets = c.tickets.filter((t) =>
        ['resolved', 'closed'].includes(t.status)
      ).length;

      // Unique projects
      const projectMap = new Map<string, string>();
      c.tickets.forEach((t) => {
        if (t.project) projectMap.set(t.project.id, t.project.name);
      });
      const associatedProjects = Array.from(projectMap.values());

      return {
        id: c.id,
        name: c.name,
        email: c.email,
        isBlocked: c.isBlocked,
        notes: c.notes,
        totalTickets,
        openTickets,
        resolvedTickets,
        firstContact: c.createdAt,
        lastActivity: c.updatedAt,
        associatedProjects,
      };
    });

    return res.json({
      success: true,
      customers: formatted,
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
}

export async function getCustomerByIdHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const { id } = req.params;
    const customer = await prisma.customer.findUnique({
      where: { id },
      include: {
        tickets: {
          orderBy: { createdAt: 'desc' },
          include: {
            project: { select: { id: true, name: true, brandingColor: true } },
            assignedAdmin: { select: { name: true } },
          },
        },
      },
    });

    if (!customer) {
      return res.status(404).json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Customer not found' },
      });
    }

    return res.json({ success: true, customer });
  } catch (err: any) {
    next(err);
  }
}

export async function updateCustomerHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const { id } = req.params;
    const { notes, isBlocked } = req.body;
    const adminId = req.admin!.adminId;

    const updated = await prisma.customer.update({
      where: { id },
      data: {
        ...(notes !== undefined ? { notes } : {}),
        ...(isBlocked !== undefined ? { isBlocked } : {}),
      },
    });

    await logActivity({
      adminId,
      action: isBlocked ? 'customer.block' : 'customer.update',
      targetType: 'customer',
      targetId: id,
      details: { email: updated.email, isBlocked: updated.isBlocked },
    });

    return res.json({ success: true, customer: updated });
  } catch (err: any) {
    next(err);
  }
}

export async function exportCustomersCsvHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const customers = await prisma.customer.findMany({
      include: {
        tickets: { select: { status: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    const headers = [
      'Customer ID',
      'Name',
      'Email',
      'Status',
      'Total Tickets',
      'First Contact',
      'Last Activity',
      'Notes',
    ];

    const escapeCsv = (str?: string | null) => {
      if (!str) return '""';
      return `"${String(str).replace(/"/g, '""')}"`;
    };

    const rows = customers.map((c) => [
      escapeCsv(c.id),
      escapeCsv(c.name),
      escapeCsv(c.email),
      escapeCsv(c.isBlocked ? 'Blocked' : 'Active'),
      escapeCsv(String(c.tickets.length)),
      escapeCsv(c.createdAt.toISOString()),
      escapeCsv(c.updatedAt.toISOString()),
      escapeCsv(c.notes || ''),
    ]);

    const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\r\n');

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="supporthub-customers-${new Date().toISOString().slice(0, 10)}.csv"`);
    return res.send(csvContent);
  } catch (err: any) {
    next(err);
  }
}

