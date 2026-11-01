import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { ticketsService } from './tickets.service';
import { prisma } from '../../database/client';

const createTicketSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters').max(100),
  email: z.string().email('Please enter a valid email address'),
  subject: z.string().min(3, 'Subject must be at least 3 characters').max(200),
  description: z.string().min(10, 'Message must be at least 10 characters').max(10000).optional(),
  message: z.string().min(10, 'Message must be at least 10 characters').max(10000).optional(),
  category: z.string().optional(),
  priority: z.enum(['low', 'normal', 'high', 'urgent']).optional(),
  projectKey: z.string().optional(),
}).refine((data) => !!(data.description || data.message), {
  message: 'Message must be at least 10 characters',
  path: ['message'],
});

export async function createTicketHandler(req: Request, res: Response, next: NextFunction) {
  try {
    // Project key can come from header or body
    const headerKey = req.headers['x-project-key'] as string;
    const bodyData = {
      ...req.body,
      projectKey: headerKey || req.body.projectKey,
    };

    const validated = createTicketSchema.parse(bodyData);
    const textContent = (validated.message || validated.description || '').trim();
    const files = req.files as Express.Multer.File[] | undefined;
    const clientIp = req.ip || req.socket.remoteAddress;

    const result = await ticketsService.createTicket({
      ...validated,
      description: textContent,
      files,
    }, clientIp);

    // Set 3-day (72-hour) authentication cookie for newly created ticket
    const threeDaysMs = 3 * 24 * 60 * 60 * 1000;
    if (result.customerToken) {
      res.cookie(`supporthub_tkt_${result.reference}`, result.customerToken, {
        maxAge: threeDaysMs,
        httpOnly: false,
        sameSite: 'lax',
        path: '/',
      });
      res.cookie('supporthub_customer_email', validated.email.trim(), {
        maxAge: threeDaysMs,
        httpOnly: false,
        sameSite: 'lax',
        path: '/',
      });
    }

    return res.status(201).json({
      success: true,
      message: 'Your message has been successfully submitted.',
      reference: result.reference,
      customerToken: result.customerToken,
      customerEmail: validated.email.trim(),
      expiresAt: result.expiresAt,
      ticket: result,
    });
  } catch (err: any) {
    next(err);
  }
}

export async function requestVerificationHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const { reference } = req.params;
    const { email } = z.object({ email: z.string().email('Please enter a valid email address') }).parse(req.body);

    const result = await ticketsService.requestVerification(reference, email);
    return res.json(result);
  } catch (err: any) {
    return res.status(400).json({
      success: false,
      error: {
        code: 'EMAIL_MISMATCH',
        message: err.message || 'The email address entered does not match this ticket.',
      },
    });
  }
}

export async function verifyCodeHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const { reference } = req.params;
    const { code } = z.object({ code: z.string().min(4).max(10) }).parse(req.body);

    const result = await ticketsService.verifyCode(reference, code);

    // Set 3-day (72-hour) persistent authentication cookies
    const threeDaysMs = 3 * 24 * 60 * 60 * 1000;
    res.cookie(`supporthub_tkt_${reference.trim()}`, result.token, {
      maxAge: threeDaysMs,
      httpOnly: false,
      sameSite: 'lax',
      path: '/',
    });
    if (result.email) {
      res.cookie('supporthub_customer_email', result.email, {
        maxAge: threeDaysMs,
        httpOnly: false,
        sameSite: 'lax',
        path: '/',
      });
    }

    return res.json(result);
  } catch (err: any) {
    return res.status(400).json({
      success: false,
      error: {
        code: 'INVALID_CODE',
        message: err.message || 'Invalid or expired verification code.',
      },
    });
  }
}

export async function getTicketForCustomerHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const { reference } = req.params;
    const cookieToken = req.cookies?.[`supporthub_tkt_${reference.trim()}`];
    const token =
      (req.query.token as string) ||
      (req.headers['x-customer-token'] as string) ||
      cookieToken;

    if (!token) {
      return res.status(401).json({
        success: false,
        error: { code: 'VERIFICATION_REQUIRED', message: 'Verification token required to view this ticket.' },
      });
    }

    const ticket = await ticketsService.getTicketForCustomer(reference, token);
    return res.json({
      success: true,
      ticket,
      token, // Return token so frontend stays in sync
    });
  } catch (err: any) {
    if (err.statusCode === 401 || err.code === 'SESSION_EXPIRED' || err.code === 'INVALID_TOKEN') {
      res.clearCookie(`supporthub_tkt_${req.params.reference.trim()}`, { path: '/' });
      return res.status(401).json({
        success: false,
        error: {
          code: err.code || 'SESSION_EXPIRED',
          message: err.message || 'Your 3-day verification session has expired. Please verify your email again.',
        },
      });
    }
    next(err);
  }
}

export async function addCustomerReplyHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const { reference } = req.params;
    const cookieToken = req.cookies?.[`supporthub_tkt_${reference.trim()}`];
    const token =
      (req.body.token as string) ||
      (req.headers['x-customer-token'] as string) ||
      cookieToken;
    const { message } = z.object({ message: z.string().min(1, 'Message cannot be empty') }).parse(req.body);
    const files = req.files as Express.Multer.File[] | undefined;

    if (!token) {
      return res.status(401).json({
        success: false,
        error: { code: 'UNAUTHORIZED', message: 'Verification token required to post a reply.' },
      });
    }

    const reply = await ticketsService.addCustomerReply(reference, token, message, files);
    return res.json({
      success: true,
      message: 'Reply posted successfully',
      data: reply,
    });
  } catch (err: any) {
    if (err.statusCode === 401 || err.code === 'SESSION_EXPIRED' || err.code === 'INVALID_TOKEN') {
      res.clearCookie(`supporthub_tkt_${req.params.reference.trim()}`, { path: '/' });
      return res.status(401).json({
        success: false,
        error: {
          code: err.code || 'SESSION_EXPIRED',
          message: err.message || 'Your 3-day verification session has expired. Please verify your email again.',
        },
      });
    }
    next(err);
  }
}

// ---------------- Admin Handlers ----------------

export async function listTicketsAdminHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const {
      page,
      limit,
      search,
      status,
      priority,
      projectId,
      category,
      assignedAdminId,
      sortBy,
      sortOrder,
    } = req.query;

    const result = await ticketsService.listTicketsAdmin({
      page: page ? parseInt(String(page), 10) : 1,
      limit: limit ? parseInt(String(limit), 10) : 20,
      search: search ? String(search) : undefined,
      status: status ? String(status) : undefined,
      priority: priority ? String(priority) : undefined,
      projectId: projectId ? String(projectId) : undefined,
      category: category ? String(category) : undefined,
      assignedAdminId: assignedAdminId ? String(assignedAdminId) : undefined,
      sortBy: sortBy ? String(sortBy) : 'createdAt',
      sortOrder: (sortOrder === 'asc' ? 'asc' : 'desc'),
    });

    return res.json({
      success: true,
      ...result,
    });
  } catch (err: any) {
    next(err);
  }
}

export async function getTicketByIdAdminHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const { id } = req.params;
    const ticket = await ticketsService.getTicketByIdAdmin(id);
    return res.json({
      success: true,
      ticket,
    });
  } catch (err: any) {
    next(err);
  }
}

export async function updateTicketAdminHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const { id } = req.params;
    const adminId = req.admin!.adminId;
    const clientIp = req.ip || req.socket.remoteAddress;

    const updated = await ticketsService.updateTicketAdmin({
      ticketId: id,
      adminId,
      status: req.body.status,
      priority: req.body.priority,
      category: req.body.category,
      assignedAdminId: req.body.assignedAdminId,
      tags: req.body.tags,
      clientIp,
    });

    return res.json({
      success: true,
      ticket: updated,
    });
  } catch (err: any) {
    next(err);
  }
}

export async function addAdminReplyHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const { id } = req.params;
    const adminId = req.admin!.adminId;
    const { message, newStatus } = z.object({
      message: z.string().min(1, 'Reply message cannot be empty'),
      newStatus: z.string().optional(),
    }).parse(req.body);
    const files = req.files as Express.Multer.File[] | undefined;
    const clientIp = req.ip || req.socket.remoteAddress;

    const reply = await ticketsService.addAdminReply({
      ticketId: id,
      adminId,
      body: message,
      newStatus,
      files,
      clientIp,
    });

    return res.json({
      success: true,
      message: 'Reply sent and customer notified via email.',
      data: reply,
    });
  } catch (err: any) {
    next(err);
  }
}

export async function addInternalNoteHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const { id } = req.params;
    const adminId = req.admin!.adminId;
    const { message } = z.object({
      message: z.string().min(1, 'Internal note cannot be empty'),
    }).parse(req.body);
    const files = req.files as Express.Multer.File[] | undefined;
    const clientIp = req.ip || req.socket.remoteAddress;

    const note = await ticketsService.addInternalNote({
      ticketId: id,
      adminId,
      body: message,
      files,
      clientIp,
    });

    return res.json({
      success: true,
      message: 'Internal note saved (not visible to customer).',
      data: note,
    });
  } catch (err: any) {
    next(err);
  }
}

export async function bulkActionAdminHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const adminId = req.admin!.adminId;
    const { ticketIds, action, value } = req.body;

    const result = await ticketsService.bulkActionAdmin({
      ticketIds,
      action,
      value,
      adminId,
    });

    return res.json(result);
  } catch (err: any) {
    next(err);
  }
}

export async function deleteTicketAdminHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const { id } = req.params;
    const adminId = req.admin!.adminId;
    const result = await ticketsService.deleteTicketAdmin(id, adminId);
    return res.json(result);
  } catch (err: any) {
    next(err);
  }
}

export async function exportTicketsCsvHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const tickets = await prisma.ticket.findMany({
      include: {
        customer: true,
        project: true,
        assignedAdmin: true,
      },
      orderBy: { createdAt: 'desc' },
      take: 1000,
    });

    const headers = [
      'Ticket ID',
      'Reference',
      'Customer Name',
      'Customer Email',
      'Subject',
      'Project',
      'Category',
      'Priority',
      'Status',
      'Assigned Admin',
      'Created At',
      'Updated At',
    ];

    const escapeCsv = (str?: string | null) => {
      if (!str) return '""';
      return `"${String(str).replace(/"/g, '""')}"`;
    };

    const rows = tickets.map((t) => [
      escapeCsv(t.id),
      escapeCsv(t.reference),
      escapeCsv(t.customer.name),
      escapeCsv(t.customer.email),
      escapeCsv(t.subject),
      escapeCsv(t.project.name),
      escapeCsv(t.category),
      escapeCsv(t.priority),
      escapeCsv(t.status),
      escapeCsv(t.assignedAdmin?.name || 'Unassigned'),
      escapeCsv(t.createdAt.toISOString()),
      escapeCsv(t.updatedAt.toISOString()),
    ]);

    const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\r\n');

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="supporthub-tickets-${new Date().toISOString().slice(0, 10)}.csv"`);
    return res.send(csvContent);
  } catch (err: any) {
    next(err);
  }
}

