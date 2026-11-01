import { prisma } from '../../database/client';
import { generateTicketReference } from '../../utils/ticketRef';
import { emailService } from '../email/email.service';
import { automationService } from '../automation/automation.service';
import { logActivity } from '../../middleware/auditLog';
import { env } from '../../config/env';
import crypto from 'crypto';

export interface CreateTicketParams {
  name: string;
  email: string;
  subject: string;
  description: string;
  category?: string;
  priority?: string;
  projectKey?: string;
  files?: Express.Multer.File[];
}

export class TicketsService {
  /**
   * Public Contact Form Submission
   */
  async createTicket(params: CreateTicketParams, clientIp?: string) {
    const cleanEmail = params.email.trim().toLowerCase();
    const cleanName = params.name.trim();
    const cleanSubject = params.subject.trim();
    const cleanDescription = params.description.trim();
    const category = params.category?.trim() || 'General Support';
    const priority = params.priority || 'normal';

    // 1. Resolve Project
    let project = null;
    if (params.projectKey) {
      project = await prisma.project.findUnique({
        where: { publicKey: params.projectKey },
      });
    }

    if (!project) {
      // Fallback to default project
      project = await prisma.project.findFirst({
        where: { isDefault: true, enabled: true },
      });
    }

    if (!project) {
      // Fallback to any enabled project
      project = await prisma.project.findFirst({
        where: { enabled: true },
      });
    }

    if (!project) {
      throw new Error('No active project found to assign this ticket.');
    }

    // 2. Find or Create Customer
    let customer = await prisma.customer.findUnique({
      where: { email: cleanEmail },
    });

    if (customer) {
      if (customer.isBlocked) {
        throw new Error('This email address has been flagged and is unable to submit tickets.');
      }
      // Update name if changed
      if (cleanName && customer.name !== cleanName) {
        customer = await prisma.customer.update({
          where: { id: customer.id },
          data: { name: cleanName },
        });
      }
    } else {
      customer = await prisma.customer.create({
        data: {
          email: cleanEmail,
          name: cleanName,
        },
      });
    }

    // 3. Generate Reference
    const reference = await generateTicketReference();

    // 4. Create Ticket & Initial Message in Transaction
    const ticket = await prisma.$transaction(async (tx) => {
      const newTicket = await tx.ticket.create({
        data: {
          reference,
          projectId: project!.id,
          customerId: customer!.id,
          subject: cleanSubject,
          description: cleanDescription,
          category,
          priority,
          status: 'new',
        },
      });

      // Initial customer message
      const initialMessage = await tx.ticketMessage.create({
        data: {
          ticketId: newTicket.id,
          senderType: 'customer',
          senderName: cleanName,
          senderEmail: cleanEmail,
          body: cleanDescription,
          isInternal: false,
        },
      });

      // Attachments if uploaded
      if (params.files && params.files.length > 0) {
        for (const file of params.files) {
          await tx.ticketAttachment.create({
            data: {
              ticketId: newTicket.id,
              messageId: initialMessage.id,
              fileName: file.filename,
              originalName: file.originalname,
              mimeType: file.mimetype,
              fileSize: file.size,
              filePath: file.path,
              storageType: 'local',
              uploadedBy: 'customer',
            },
          });
        }
      }

      return newTicket;
    });

    // 5. Trigger Automation Engine (Asynchronously)
    automationService.processTicketEvent('ticket_created', {
      ticketId: ticket.id,
      projectId: project.id,
      subject: ticket.subject,
      description: cleanDescription,
      category: ticket.category,
      priority: ticket.priority,
      status: ticket.status,
    }).catch(console.error);

    // 6. Send Customer Confirmation Email
    emailService.sendTemplateEmail({
      eventKey: 'customer_ticket_confirmation',
      recipient: cleanEmail,
      variables: {
        customer_name: cleanName,
        customer_email: cleanEmail,
        ticket_id: reference,
        ticket_subject: cleanSubject,
        message: cleanDescription,
      },
      projectId: project.id,
      ticketId: ticket.id,
    }).catch(console.error);

    // 7. Send Admin Notification Email
    const adminRecipients: string[] = project.notificationEmails
      ? JSON.parse(project.notificationEmails)
      : [env.SMTP_FROM_EMAIL];

    for (const adminEmail of adminRecipients) {
      emailService.sendTemplateEmail({
        eventKey: 'admin_ticket_notification',
        recipient: adminEmail,
        variables: {
          customer_name: cleanName,
          customer_email: cleanEmail,
          ticket_id: reference,
          ticket_subject: cleanSubject,
          ticket_priority: priority,
          project_name: project.name,
          message: cleanDescription,
          ticket_url: `${env.APP_URL}/admin/tickets/${ticket.id}`,
        },
        projectId: project.id,
        ticketId: ticket.id,
      }).catch(console.error);
    }

    // 8. Generate 3-Day Customer Access Token for seamless immediate tracking
    const customerToken = crypto.randomBytes(32).toString('hex');
    const sessionExpiresAt = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000); // 3 days (72 hours)
    await prisma.customerVerification.create({
      data: {
        customerId: customer!.id,
        ticketId: ticket.id,
        token: customerToken,
        code: 'DIRECT_ACCESS',
        usedAt: new Date(),
        expiresAt: sessionExpiresAt,
      },
    });

    return {
      id: ticket.id,
      reference: ticket.reference,
      subject: ticket.subject,
      status: ticket.status,
      createdAt: ticket.createdAt,
      customerToken,
      customerEmail: cleanEmail,
      expiresAt: sessionExpiresAt.toISOString(),
    };
  }

  /**
   * Request Email Verification Code for Customer Access
   */
  async requestVerification(reference: string, email: string) {
    const cleanEmail = email.trim().toLowerCase();
    const ticket = await prisma.ticket.findUnique({
      where: { reference: reference.trim() },
      include: { customer: true, project: true },
    });

    if (!ticket) {
      throw new Error(`Ticket with reference "${reference}" was not found. Please check your reference.`);
    }

    if (ticket.customer.email.trim().toLowerCase() !== cleanEmail) {
      throw new Error(`The email address entered does not match ticket "${reference}". Please enter the exact email address used when submitting this ticket.`);
    }

    // Generate 6-digit code and token
    const code = crypto.randomInt(100000, 1000000).toString();
    const token = crypto.randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + 30 * 60 * 1000); // 30 mins

    const verification = await prisma.customerVerification.create({
      data: {
        customerId: ticket.customerId,
        ticketId: ticket.id,
        token,
        code,
        expiresAt,
      },
    });

    // Send code to customer email
    const delivery = await emailService.sendTemplateEmail({
      eventKey: 'email_verification',
      recipient: cleanEmail,
      variables: {
        customer_name: ticket.customer.name,
        ticket_id: ticket.reference,
        code,
      },
      projectId: ticket.projectId,
      ticketId: ticket.id,
    });

    if (!delivery.success) {
      await prisma.customerVerification.delete({ where: { id: verification.id } });
      throw new Error('We could not send your verification code. Please try again later.');
    }

    return { success: true, message: `Verification code sent to ${cleanEmail}.` };
  }

  /**
   * Verify Code and Return Access Token (Valid for 3 Days / 72 Hours)
   */
  async verifyCode(reference: string, code: string) {
    const cleanRef = reference.trim();
    const ticket = await prisma.ticket.findUnique({
      where: { reference: cleanRef },
      include: { customer: true },
    });

    if (!ticket) {
      throw new Error('Ticket not found');
    }

    const verification = await prisma.customerVerification.findFirst({
      where: {
        ticketId: ticket.id,
        code: code.trim(),
        expiresAt: { gt: new Date() },
        usedAt: null,
      },
    });

    if (!verification) {
      throw new Error('Invalid or expired verification code');
    }

    // Extend session expiration to 3 days (72 hours)
    const sessionExpiresAt = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000);

    // Mark as used and extend session expiration
    await prisma.customerVerification.update({
      where: { id: verification.id },
      data: {
        usedAt: new Date(),
        expiresAt: sessionExpiresAt,
      },
    });

    return {
      success: true,
      token: verification.token,
      expiresAt: sessionExpiresAt.toISOString(),
      email: ticket.customer.email,
    };
  }

  /**
   * Get Ticket Details for Verified Customer (Internal Notes Filtered Out!)
   */
  async getTicketForCustomer(reference: string, token: string) {
    const verification = await prisma.customerVerification.findUnique({
      where: { token },
      include: { ticket: true },
    });

    if (!verification || verification.ticket?.reference !== reference) {
      const err = new Error('Invalid or unrecognized access token');
      (err as any).statusCode = 401;
      (err as any).code = 'INVALID_TOKEN';
      throw err;
    }

    // Check if 3-day session has expired
    if (verification.expiresAt && verification.expiresAt < new Date()) {
      const err = new Error('Your 3-day verification session has expired. Please verify your email again.');
      (err as any).statusCode = 401;
      (err as any).code = 'SESSION_EXPIRED';
      throw err;
    }

    const ticket = await prisma.ticket.findUnique({
      where: { reference },
      include: {
        customer: { select: { name: true, email: true } },
        project: { select: { name: true, brandingColor: true, supportEmail: true } },
        messages: {
          where: { isInternal: false }, // STRICT FILTER: Internal notes NEVER returned!
          orderBy: { createdAt: 'asc' },
          include: {
            admin: { select: { id: true, name: true, avatarUrl: true, email: true } },
            attachments: {
              select: { id: true, originalName: true, fileSize: true, mimeType: true },
            },
          },
        },
        attachments: {
          select: { id: true, originalName: true, fileSize: true, mimeType: true },
        },
      },
    });

    if (!ticket) {
      throw new Error('Ticket not found');
    }

    // Resolve admin profile photo for any admin messages
    const unlinkedAdminEmails = [
      ...new Set(
        ticket.messages
          .filter((m) => m.senderType === 'admin' && !m.admin?.avatarUrl && m.senderEmail)
          .map((m) => m.senderEmail!.trim().toLowerCase())
      ),
    ];
    const unlinkedAdmins = unlinkedAdminEmails.length
      ? await prisma.externalAdminMapping.findMany({
          where: { email: { in: unlinkedAdminEmails } },
          select: { id: true, name: true, email: true, avatarUrl: true },
        })
      : [];
    const adminsByEmail = new Map(unlinkedAdmins.map((a) => [a.email.toLowerCase(), a]));

    return {
      ...ticket,
      messages: ticket.messages.map((message) => {
        const resolvedAdmin =
          message.admin || adminsByEmail.get(message.senderEmail?.trim().toLowerCase() || '') || null;
        const resolvedAvatarUrl = (resolvedAdmin?.avatarUrl && !resolvedAdmin.avatarUrl.includes('unavatar.io'))
          ? resolvedAdmin.avatarUrl
          : null;

        return {
          ...message,
          admin: resolvedAdmin
            ? {
                id: resolvedAdmin.id,
                name: resolvedAdmin.name,
                avatarUrl: resolvedAvatarUrl,
              }
            : null,
          avatarUrl: resolvedAvatarUrl,
        };
      }),
    };
  }

  /**
   * Customer Adds Reply to Ticket
   */
  async addCustomerReply(reference: string, token: string, body: string, files?: Express.Multer.File[]) {
    const verification = await prisma.customerVerification.findUnique({
      where: { token },
      include: { ticket: { include: { customer: true, project: true, assignedAdmin: true } } },
    });

    if (!verification || verification.ticket?.reference !== reference) {
      const err = new Error('Invalid or unrecognized access token');
      (err as any).statusCode = 401;
      (err as any).code = 'INVALID_TOKEN';
      throw err;
    }

    // Check if 3-day session has expired
    if (verification.expiresAt && verification.expiresAt < new Date()) {
      const err = new Error('Your 3-day verification session has expired. Please verify your email again.');
      (err as any).statusCode = 401;
      (err as any).code = 'SESSION_EXPIRED';
      throw err;
    }

    const ticket = verification.ticket;

    // Create message
    const message = await prisma.ticketMessage.create({
      data: {
        ticketId: ticket.id,
        senderType: 'customer',
        senderName: ticket.customer.name,
        senderEmail: ticket.customer.email,
        body: body.trim(),
        isInternal: false,
      },
    });

    // Save attachments
    if (files && files.length > 0) {
      for (const file of files) {
        await prisma.ticketAttachment.create({
          data: {
            ticketId: ticket.id,
            messageId: message.id,
            fileName: file.filename,
            originalName: file.originalname,
            mimeType: file.mimetype,
            fileSize: file.size,
            filePath: file.path,
            uploadedBy: 'customer',
          },
        });
      }
    }

    // Update ticket status
    await prisma.ticket.update({
      where: { id: ticket.id },
      data: {
        status: ticket.status === 'resolved' || ticket.status === 'closed' ? 'open' : 'waiting_team',
        lastCustomerActivityAt: new Date(),
      },
    });

    // Notify assigned admin or team
    const notifyRecipient = ticket.assignedAdmin?.email || env.SMTP_FROM_EMAIL;
    emailService.sendTemplateEmail({
      eventKey: 'customer_reply_notification',
      recipient: notifyRecipient,
      variables: {
        customer_name: ticket.customer.name,
        ticket_id: ticket.reference,
        ticket_subject: ticket.subject,
        message: body.trim(),
        ticket_url: `${env.APP_URL}/admin/tickets/${ticket.id}`,
      },
      projectId: ticket.projectId,
      ticketId: ticket.id,
    }).catch(console.error);

    return message;
  }

  /**
   * Admin: List Tickets with Search, Filters, Sorting & Pagination
   */
  async listTicketsAdmin(params: {
    page?: number;
    limit?: number;
    search?: string;
    status?: string;
    priority?: string;
    projectId?: string;
    category?: string;
    assignedAdminId?: string;
    sortBy?: string;
    sortOrder?: 'asc' | 'desc';
  }) {
    const page = Math.max(1, params.page || 1);
    const limit = Math.min(100, Math.max(1, params.limit || 20));
    const skip = (page - 1) * limit;

    const where: any = {};

    if (params.status && params.status !== 'all') {
      where.status = params.status;
    }
    if (params.priority && params.priority !== 'all') {
      where.priority = params.priority;
    }
    if (params.projectId && params.projectId !== 'all') {
      where.projectId = params.projectId;
    }
    if (params.category && params.category !== 'all') {
      where.category = params.category;
    }
    if (params.assignedAdminId) {
      if (params.assignedAdminId === 'unassigned') {
        where.assignedAdminId = null;
      } else if (params.assignedAdminId !== 'all') {
        where.assignedAdminId = params.assignedAdminId;
      }
    }

    if (params.search && params.search.trim()) {
      const q = params.search.trim();
      where.OR = [
        { reference: { contains: q } },
        { subject: { contains: q } },
        { description: { contains: q } },
        { customer: { name: { contains: q } } },
        { customer: { email: { contains: q } } },
      ];
    }

    const orderBy: any = {};
    const sortField = params.sortBy || 'createdAt';
    const sortDir = params.sortOrder || 'desc';
    orderBy[sortField] = sortDir;

    const [total, tickets] = await Promise.all([
      prisma.ticket.count({ where }),
      prisma.ticket.findMany({
        where,
        skip,
        take: limit,
        orderBy,
        include: {
          customer: { select: { id: true, name: true, email: true } },
          project: { select: { id: true, name: true, brandingColor: true, slug: true } },
          assignedAdmin: { select: { id: true, name: true, email: true, avatarUrl: true } },
          tags: true,
          _count: { select: { messages: true, attachments: true } },
        },
      }),
    ]);

    return {
      tickets,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * Admin: Get Detailed Ticket
   */
  async getTicketByIdAdmin(ticketId: string) {
    const ticket = await prisma.ticket.findUnique({
      where: { id: ticketId },
      include: {
        customer: true,
        project: true,
        assignedAdmin: true,
        tags: true,
        messages: {
          orderBy: { createdAt: 'asc' },
          include: {
            admin: { select: { id: true, name: true, avatarUrl: true } },
            attachments: true,
          },
        },
        attachments: true,
        satisfaction: true,
      },
    });

    if (!ticket) {
      throw new Error('Ticket not found');
    }

    // Older replies may have a sender email but no adminId relation. Resolve
    // those senders by email so their current profile photo can still render.
    const unlinkedAdminEmails = [...new Set(
      ticket.messages
        .filter((message) => message.senderType === 'admin' && !message.admin && message.senderEmail)
        .map((message) => message.senderEmail!.trim().toLowerCase()),
    )];
    const unlinkedAdmins = unlinkedAdminEmails.length
      ? await prisma.externalAdminMapping.findMany({
          where: { email: { in: unlinkedAdminEmails } },
          select: { id: true, name: true, email: true, avatarUrl: true },
        })
      : [];
    const adminsByEmail = new Map(unlinkedAdmins.map((admin) => [admin.email.toLowerCase(), admin]));

    return {
      ...ticket,
      messages: ticket.messages.map((message) => {
        const resolvedAdmin = message.admin || adminsByEmail.get(message.senderEmail?.trim().toLowerCase() || '') || null;
        const resolvedAvatarUrl = (resolvedAdmin?.avatarUrl && !resolvedAdmin.avatarUrl.includes('unavatar.io'))
          ? resolvedAdmin.avatarUrl
          : null;

        return {
          ...message,
          admin: resolvedAdmin
            ? {
                ...resolvedAdmin,
                avatarUrl: resolvedAvatarUrl,
              }
            : null,
          avatarUrl: resolvedAvatarUrl,
        };
      }),
    };
  }

  /**
   * Admin: Add Public Reply (Sends Email to Customer)
   */
  async addAdminReply(params: {
    ticketId: string;
    adminId: string;
    body: string;
    newStatus?: string;
    files?: Express.Multer.File[];
    clientIp?: string;
  }) {
    const admin = await prisma.externalAdminMapping.findUnique({
      where: { id: params.adminId },
    });
    if (!admin) throw new Error('Admin not found');

    const ticket = await prisma.ticket.findUnique({
      where: { id: params.ticketId },
      include: { customer: true, project: true },
    });
    if (!ticket) throw new Error('Ticket not found');

    const cleanBody = params.body.trim();
    const newStatus = params.newStatus || 'waiting_customer';

    // 1. Create message
    const message = await prisma.ticketMessage.create({
      data: {
        ticketId: ticket.id,
        senderType: 'admin',
        senderName: admin.name,
        senderEmail: admin.email,
        adminId: admin.id,
        body: cleanBody,
        isInternal: false,
      },
    });

    // 2. Attachments
    if (params.files && params.files.length > 0) {
      for (const file of params.files) {
        await prisma.ticketAttachment.create({
          data: {
            ticketId: ticket.id,
            messageId: message.id,
            fileName: file.filename,
            originalName: file.originalname,
            mimeType: file.mimetype,
            fileSize: file.size,
            filePath: file.path,
            uploadedBy: 'admin',
          },
        });
      }
    }

    // 3. Update ticket status & firstResponseAt
    const updates: any = {
      status: newStatus,
      lastAdminActivityAt: new Date(),
    };
    if (!ticket.firstResponseAt) {
      updates.firstResponseAt = new Date();
    }
    if (newStatus === 'resolved' && !ticket.resolvedAt) {
      updates.resolvedAt = new Date();
    }

    await prisma.ticket.update({
      where: { id: ticket.id },
      data: updates,
    });

    // 4. Send email to customer
    emailService.sendTemplateEmail({
      eventKey: 'admin_reply',
      recipient: ticket.customer.email,
      variables: {
        customer_name: ticket.customer.name,
        ticket_id: ticket.reference,
        agent_name: admin.name,
        message: cleanBody,
        ticket_url: `${env.APP_URL}/ticket/${ticket.reference}`,
      },
      projectId: ticket.projectId,
      ticketId: ticket.id,
    }).catch(console.error);

    // 5. Activity log
    await logActivity({
      adminId: admin.id,
      action: 'ticket.reply',
      targetType: 'ticket',
      targetId: ticket.id,
      details: { reference: ticket.reference, newStatus },
      ipAddress: params.clientIp,
    });

    return message;
  }

  /**
   * Admin: Add Internal Note (NEVER visible to customer or emailed!)
   */
  async addInternalNote(params: {
    ticketId: string;
    adminId: string;
    body: string;
    files?: Express.Multer.File[];
    clientIp?: string;
  }) {
    const admin = await prisma.externalAdminMapping.findUnique({
      where: { id: params.adminId },
    });
    if (!admin) throw new Error('Admin not found');

    const ticket = await prisma.ticket.findUnique({
      where: { id: params.ticketId },
    });
    if (!ticket) throw new Error('Ticket not found');

    const cleanBody = params.body.trim();

    const note = await prisma.ticketMessage.create({
      data: {
        ticketId: ticket.id,
        senderType: 'admin',
        senderName: admin.name,
        senderEmail: admin.email,
        adminId: admin.id,
        body: cleanBody,
        isInternal: true, // STRICT: INTERNAL ONLY
      },
    });

    if (params.files && params.files.length > 0) {
      for (const file of params.files) {
        await prisma.ticketAttachment.create({
          data: {
            ticketId: ticket.id,
            messageId: note.id,
            fileName: file.filename,
            originalName: file.originalname,
            mimeType: file.mimetype,
            fileSize: file.size,
            filePath: file.path,
            uploadedBy: 'admin',
          },
        });
      }
    }

    await logActivity({
      adminId: admin.id,
      action: 'ticket.internal_note',
      targetType: 'ticket',
      targetId: ticket.id,
      details: { reference: ticket.reference },
      ipAddress: params.clientIp,
    });

    return note;
  }

  /**
   * Admin: Update Ticket (Status, Priority, Assignee, Category, Tags)
   */
  async updateTicketAdmin(params: {
    ticketId: string;
    adminId: string;
    status?: string;
    priority?: string;
    category?: string;
    assignedAdminId?: string | null;
    tags?: string[];
    clientIp?: string;
  }) {
    const ticket = await prisma.ticket.findUnique({
      where: { id: params.ticketId },
      include: { customer: true, project: true },
    });
    if (!ticket) throw new Error('Ticket not found');

    const updates: any = {};
    if (params.status && params.status !== ticket.status) {
      updates.status = params.status;
      if (params.status === 'resolved') {
        updates.resolvedAt = new Date();
        // Dispatch resolved notification
        emailService.sendTemplateEmail({
          eventKey: 'ticket_resolved',
          recipient: ticket.customer.email,
          variables: {
            customer_name: ticket.customer.name,
            ticket_id: ticket.reference,
            ticket_subject: ticket.subject,
          },
          projectId: ticket.projectId,
          ticketId: ticket.id,
        }).catch(console.error);
      } else if (params.status === 'closed') {
        updates.closedAt = new Date();
      }
    }

    if (params.priority && params.priority !== ticket.priority) {
      updates.priority = params.priority;
    }
    if (params.category && params.category !== ticket.category) {
      updates.category = params.category;
    }
    if (params.assignedAdminId !== undefined) {
      updates.assignedAdminId = params.assignedAdminId;
      if (params.assignedAdminId) {
        // Record assignment
        await prisma.ticketAssignment.create({
          data: {
            ticketId: ticket.id,
            adminId: params.assignedAdminId,
            assignedBy: params.adminId,
          },
        });
      }
    }

    const updated = await prisma.ticket.update({
      where: { id: params.ticketId },
      data: updates,
    });

    // Handle tags if provided
    if (params.tags) {
      await prisma.ticketTag.deleteMany({ where: { ticketId: ticket.id } });
      for (const t of params.tags) {
        if (t.trim()) {
          await prisma.ticketTag.create({
            data: { ticketId: ticket.id, name: t.trim().toLowerCase() },
          });
        }
      }
    }

    await logActivity({
      adminId: params.adminId,
      action: 'ticket.update',
      targetType: 'ticket',
      targetId: ticket.id,
      details: { updates, tags: params.tags },
      ipAddress: params.clientIp,
    });

    return updated;
  }

  /**
   * Admin: Bulk Actions
   */
  async bulkActionAdmin(params: {
    ticketIds: string[];
    action: 'change_status' | 'change_priority' | 'assign' | 'delete';
    value?: any;
    adminId: string;
  }) {
    const { ticketIds, action, value, adminId } = params;
    if (!ticketIds || ticketIds.length === 0) {
      throw new Error('No tickets selected');
    }

    switch (action) {
      case 'change_status':
        await prisma.ticket.updateMany({
          where: { id: { in: ticketIds } },
          data: { status: value },
        });
        break;
      case 'change_priority':
        await prisma.ticket.updateMany({
          where: { id: { in: ticketIds } },
          data: { priority: value },
        });
        break;
      case 'assign':
        await prisma.ticket.updateMany({
          where: { id: { in: ticketIds } },
          data: { assignedAdminId: value || null },
        });
        break;
      case 'delete':
        await prisma.ticket.deleteMany({
          where: { id: { in: ticketIds } },
        });
        break;
      default:
        throw new Error(`Unsupported bulk action: ${action}`);
    }

    await logActivity({
      adminId,
      action: `ticket.bulk_${action}`,
      targetType: 'ticket',
      details: { ticketIds, action, value },
    });

    return { success: true, count: ticketIds.length };
  }

  /**
   * Admin: Delete Single Ticket
   */
  async deleteTicketAdmin(ticketId: string, adminId: string) {
    const ticket = await prisma.ticket.findUnique({ where: { id: ticketId } });
    if (!ticket) throw new Error('Ticket not found');

    await prisma.ticket.delete({ where: { id: ticketId } });

    await logActivity({
      adminId,
      action: 'ticket.delete',
      targetType: 'ticket',
      targetId: ticketId,
      details: { reference: ticket.reference, subject: ticket.subject },
    });

    return { success: true };
  }
}

export const ticketsService = new TicketsService();

