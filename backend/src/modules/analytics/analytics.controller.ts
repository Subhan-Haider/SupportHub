import { Request, Response, NextFunction } from 'express';
import { prisma } from '../../database/client';

export async function getAnalyticsOverviewHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const { range = '30d', projectId, startDate, endDate } = req.query;

    let fromDate = new Date();
    const toDate = endDate ? new Date(String(endDate)) : new Date();

    if (startDate) {
      fromDate = new Date(String(startDate));
    } else {
      switch (range) {
        case 'today':
          fromDate.setHours(0, 0, 0, 0);
          break;
        case '7d':
          fromDate.setDate(fromDate.getDate() - 7);
          break;
        case '90d':
          fromDate.setDate(fromDate.getDate() - 90);
          break;
        case '30d':
        default:
          fromDate.setDate(fromDate.getDate() - 30);
          break;
      }
    }

    const where: any = {
      createdAt: {
        gte: fromDate,
        lte: toDate,
      },
    };

    if (projectId && projectId !== 'all') {
      where.projectId = String(projectId);
    }

    // 1. Status Counts
    const [
      totalTickets,
      newTickets,
      openTickets,
      inProgressTickets,
      waitingCustomerTickets,
      resolvedTickets,
      closedTickets,
      unassignedTickets,
    ] = await Promise.all([
      prisma.ticket.count({ where }),
      prisma.ticket.count({ where: { ...where, status: 'new' } }),
      prisma.ticket.count({ where: { ...where, status: 'open' } }),
      prisma.ticket.count({ where: { ...where, status: 'in_progress' } }),
      prisma.ticket.count({ where: { ...where, status: 'waiting_customer' } }),
      prisma.ticket.count({ where: { ...where, status: 'resolved' } }),
      prisma.ticket.count({ where: { ...where, status: 'closed' } }),
      prisma.ticket.count({ where: { ...where, assignedAdminId: null } }),
    ]);

    // 2. Average First Response Time & Resolution Time
    const respondedTickets = await prisma.ticket.findMany({
      where: {
        ...where,
        firstResponseAt: { not: null },
      },
      select: { createdAt: true, firstResponseAt: true },
    });

    let avgFirstResponseMinutes = 0;
    if (respondedTickets.length > 0) {
      const totalResponseMinutes = respondedTickets.reduce((acc, t) => {
        const diff = (t.firstResponseAt!.getTime() - t.createdAt.getTime()) / (1000 * 60);
        return acc + Math.max(0, diff);
      }, 0);
      avgFirstResponseMinutes = Math.round(totalResponseMinutes / respondedTickets.length);
    }

    const resolvedTicketRecords = await prisma.ticket.findMany({
      where: {
        ...where,
        resolvedAt: { not: null },
      },
      select: { createdAt: true, resolvedAt: true },
    });

    let avgResolutionHours = 0;
    if (resolvedTicketRecords.length > 0) {
      const totalResHours = resolvedTicketRecords.reduce((acc, t) => {
        const diff = (t.resolvedAt!.getTime() - t.createdAt.getTime()) / (1000 * 60 * 60);
        return acc + Math.max(0, diff);
      }, 0);
      avgResolutionHours = Number((totalResHours / resolvedTicketRecords.length).toFixed(1));
    }

    // 3. Tickets Created Today
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    const ticketsToday = await prisma.ticket.count({
      where: {
        ...where,
        createdAt: { gte: todayStart },
      },
    });

    // 4. Breakdown by Category
    const categoryGroups = await prisma.ticket.groupBy({
      by: ['category'],
      where,
      _count: { id: true },
    });
    const byCategory = categoryGroups.map((g) => ({
      category: g.category,
      count: g._count.id,
    }));

    // 5. Breakdown by Priority
    const priorityGroups = await prisma.ticket.groupBy({
      by: ['priority'],
      where,
      _count: { id: true },
    });
    const byPriority = priorityGroups.map((g) => ({
      priority: g.priority,
      count: g._count.id,
    }));

    // 6. Breakdown by Project
    const projectGroups = await prisma.ticket.groupBy({
      by: ['projectId'],
      where,
      _count: { id: true },
    });
    const projectIds = projectGroups.map((g) => g.projectId);
    const projects = await prisma.project.findMany({
      where: { id: { in: projectIds } },
      select: { id: true, name: true, brandingColor: true },
    });
    const projectMap = new Map(projects.map((p) => [p.id, p]));
    const byProject = projectGroups.map((g) => ({
      projectId: g.projectId,
      name: projectMap.get(g.projectId)?.name || 'Unknown',
      color: projectMap.get(g.projectId)?.brandingColor || '#10b981',
      count: g._count.id,
    }));

    // 7. Daily Volume Timeline
    const ticketsInPeriod = await prisma.ticket.findMany({
      where,
      select: { createdAt: true, status: true },
      orderBy: { createdAt: 'asc' },
    });

    const dailyMap: { [key: string]: { date: string; created: number; resolved: number } } = {};
    const curr = new Date(fromDate);
    while (curr <= toDate) {
      const dateKey = curr.toISOString().slice(0, 10);
      dailyMap[dateKey] = { date: dateKey, created: 0, resolved: 0 };
      curr.setDate(curr.getDate() + 1);
    }

    ticketsInPeriod.forEach((t) => {
      const d = t.createdAt.toISOString().slice(0, 10);
      if (dailyMap[d]) {
        dailyMap[d].created += 1;
        if (t.status === 'resolved' || t.status === 'closed') {
          dailyMap[d].resolved += 1;
        }
      }
    });

    const volumeTimeline = Object.values(dailyMap);

    // 8. Agent Performance
    const agents = await prisma.externalAdminMapping.findMany({
      where: { isActive: true },
      include: {
        assignedTickets: {
          where,
          select: {
            id: true,
            status: true,
            createdAt: true,
            firstResponseAt: true,
            resolvedAt: true,
          },
        },
      },
    });

    const agentPerformance = agents.map((agent) => {
      const assignedCount = agent.assignedTickets.length;
      const resolvedCount = agent.assignedTickets.filter(
        (t) => t.status === 'resolved' || t.status === 'closed'
      ).length;

      const responded = agent.assignedTickets.filter((t) => t.firstResponseAt);
      let avgRespMins = 0;
      if (responded.length > 0) {
        const total = responded.reduce((acc, t) => {
          return acc + (t.firstResponseAt!.getTime() - t.createdAt.getTime()) / (1000 * 60);
        }, 0);
        avgRespMins = Math.round(total / responded.length);
      }

      return {
        id: agent.id,
        name: agent.name,
        email: agent.email,
        role: agent.role,
        assignedCount,
        resolvedCount,
        avgResponseMinutes: avgRespMins,
      };
    });

    // 9. Recent Conversations / Activity
    const recentTickets = await prisma.ticket.findMany({
      take: 6,
      orderBy: { updatedAt: 'desc' },
      include: {
        customer: { select: { name: true, email: true } },
        project: { select: { name: true, brandingColor: true } },
        assignedAdmin: { select: { name: true } },
      },
    });

    const recentActivity = await prisma.activityLog.findMany({
      take: 8,
      orderBy: { createdAt: 'desc' },
      include: {
        admin: { select: { name: true, email: true } },
      },
    });

    return res.json({
      success: true,
      metrics: {
        totalTickets,
        newTickets,
        openTickets,
        inProgressTickets,
        waitingCustomerTickets,
        resolvedTickets,
        closedTickets,
        unassignedTickets,
        ticketsToday,
        avgFirstResponseMinutes,
        avgResolutionHours,
      },
      charts: {
        volumeTimeline,
        byCategory,
        byPriority,
        byProject,
      },
      agentPerformance,
      recentTickets,
      recentActivity,
    });
  } catch (err: any) {
    next(err);
  }
}

