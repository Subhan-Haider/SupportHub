import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { prisma } from '../../database/client';
import { encrypt, maskSecret } from '../../utils/crypto';
import { emailService } from './email.service';
import { authenticateAdmin, requireRole } from '../../middleware/auth';
import { logActivity } from '../../middleware/auditLog';
import { renderTemplateString, renderEmail, normalizeTemplateVariables } from './templates/templateEngine';
import { EmailThemeType } from './templates/themes';

const router = Router();

// ----------------- Email Providers -----------------

router.get('/admin/providers', authenticateAdmin, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const providers = await prisma.emailProvider.findMany({
      orderBy: [{ isDefault: 'desc' }, { createdAt: 'desc' }],
      include: {
        _count: { select: { projects: true, emailLogs: true } },
      },
    });

    // Mask sensitive passwords & keys
    const masked = providers.map((p) => ({
      ...p,
      encryptedPassword: p.encryptedPassword ? maskSecret(p.encryptedPassword) : null,
      encryptedApiKey: p.encryptedApiKey ? maskSecret(p.encryptedApiKey) : null,
      hasPassword: Boolean(p.encryptedPassword),
      hasApiKey: Boolean(p.encryptedApiKey),
    }));

    return res.json({ success: true, providers: masked });
  } catch (err: any) {
    next(err);
  }
});

router.post('/admin/providers', authenticateAdmin, requireRole(['super_admin', 'admin']), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const schema = z.object({
      name: z.string().min(2),
      type: z.enum(['smtp', 'gmail_smtp', 'mailhub', 'resend', 'sendgrid', 'ses', 'mock']),
      host: z.string().optional(),
      port: z.number().optional(),
      username: z.string().optional(),
      password: z.string().optional(),
      apiKey: z.string().optional(),
      encryption: z.enum(['tls', 'ssl', 'none']).optional(),
      fromName: z.string().min(1),
      fromEmail: z.string().email(),
      replyTo: z.string().email().optional(),
      isDefault: z.boolean().optional(),
      isEnabled: z.boolean().optional(),
      region: z.string().optional(),
    });

    const data = schema.parse(req.body);
    if (data.type === 'mailhub' && !data.apiKey?.trim()) {
      return res.status(400).json({ success: false, message: 'Mailhub API key required' });
    }

    if (data.isDefault) {
      await prisma.emailProvider.updateMany({
        where: { isDefault: true },
        data: { isDefault: false },
      });
    }

    const provider = await prisma.emailProvider.create({
      data: {
        name: data.name,
        type: data.type,
        host: data.host,
        port: data.port,
        username: data.username,
        encryptedPassword: data.password ? encrypt(data.password) : null,
        encryptedApiKey: data.apiKey ? encrypt(data.apiKey) : null,
        encryption: data.encryption || 'tls',
        fromName: data.fromName,
        fromEmail: data.fromEmail,
        replyTo: data.replyTo || (data.type === 'mailhub' ? data.fromEmail : undefined),
        isDefault: data.isDefault ?? false,
        isEnabled: data.isEnabled ?? true,
        region: data.region,
      },
    });

    await logActivity({
      adminId: req.admin!.adminId,
      action: 'email_provider.create',
      targetType: 'email_provider',
      targetId: provider.id,
      details: { name: provider.name, type: provider.type },
    });

    return res.status(201).json({
      success: true,
      provider: {
        ...provider,
        encryptedPassword: provider.encryptedPassword ? maskSecret(provider.encryptedPassword) : null,
        encryptedApiKey: provider.encryptedApiKey ? maskSecret(provider.encryptedApiKey) : null,
      },
    });
  } catch (err: any) {
    next(err);
  }
});

router.patch('/admin/providers/:id', authenticateAdmin, requireRole(['super_admin', 'admin']), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const body = req.body;

    const updates: any = {};
    if (body.name) updates.name = body.name;
    if (body.type) updates.type = body.type;
    if (body.host !== undefined) updates.host = body.host;
    if (body.port !== undefined) updates.port = body.port ? parseInt(body.port, 10) : null;
    if (body.username !== undefined) updates.username = body.username;
    if (body.encryption !== undefined) updates.encryption = body.encryption;
    if (body.fromName) updates.fromName = body.fromName;
    if (body.fromEmail) updates.fromEmail = body.fromEmail;
    if (body.replyTo !== undefined) updates.replyTo = body.replyTo;
    if (body.isEnabled !== undefined) updates.isEnabled = body.isEnabled;
    if (body.region !== undefined) updates.region = body.region;

    if (body.password) {
      updates.encryptedPassword = encrypt(body.password);
    }
    if (body.apiKey) {
      updates.encryptedApiKey = encrypt(body.apiKey);
    }

    if (body.isDefault) {
      await prisma.emailProvider.updateMany({
        where: { isDefault: true, id: { not: id } },
        data: { isDefault: false },
      });
      updates.isDefault = true;
    }

    const updated = await prisma.emailProvider.update({
      where: { id },
      data: updates,
    });

    await logActivity({
      adminId: req.admin!.adminId,
      action: 'email_provider.update',
      targetType: 'email_provider',
      targetId: id,
      details: { name: updated.name },
    });

    return res.json({
      success: true,
      provider: {
        ...updated,
        encryptedPassword: updated.encryptedPassword ? maskSecret(updated.encryptedPassword) : null,
        encryptedApiKey: updated.encryptedApiKey ? maskSecret(updated.encryptedApiKey) : null,
      },
    });
  } catch (err: any) {
    next(err);
  }
});

router.delete('/admin/providers/:id', authenticateAdmin, requireRole(['super_admin', 'admin']), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    await prisma.emailProvider.delete({ where: { id } });

    await logActivity({
      adminId: req.admin!.adminId,
      action: 'email_provider.delete',
      targetType: 'email_provider',
      targetId: id,
    });

    return res.json({ success: true, message: 'Email provider removed.' });
  } catch (err: any) {
    next(err);
  }
});

router.post('/admin/providers/:id/test', authenticateAdmin, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const { testEmail } = req.body;
    const recipient = testEmail || req.admin!.email;

    const { provider } = await emailService.getProviderById(id);
    const connResult = await provider.testConnection();

    let sendResult = null;
    if (connResult.success) {
      sendResult = await provider.sendEmail({
        to: recipient,
        subject: 'SupportHub Email Connection Test',
        html: '<p style="margin:0 0 16px;font-size:15px;color:#1e293b;">Hello,</p><p style="margin:0 0 16px;font-size:15px;color:#334155;">Your SupportHub email provider connection is active and sending successfully.</p><p style="margin:24px 0 0;font-size:14px;color:#64748b;">SupportHub System</p>',
        text: 'Hello,\n\nYour SupportHub email provider connection is active and sending successfully.\n\nSupportHub System',
      });
    }

    return res.json({
      success: connResult.success,
      connection: connResult,
      sendResult,
    });
  } catch (err: any) {
    next(err);
  }
});

// ----------------- Email Logs -----------------

router.get('/admin/logs', authenticateAdmin, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { status, page = '1', limit = '20' } = req.query;
    const p = Math.max(1, parseInt(String(page), 10));
    const l = Math.min(100, Math.max(1, parseInt(String(limit), 10)));
    const skip = (p - 1) * l;

    const where: any = {};
    if (status && status !== 'all') {
      where.status = status;
    }

    const [total, logs] = await Promise.all([
      prisma.emailLog.count({ where }),
      prisma.emailLog.findMany({
        where,
        skip,
        take: l,
        orderBy: { createdAt: 'desc' },
        include: {
          provider: { select: { name: true, type: true } },
          ticket: { select: { reference: true, subject: true } },
        },
      }),
    ]);

    return res.json({
      success: true,
      logs,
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

router.post('/admin/logs/:id/retry', authenticateAdmin, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const result = await emailService.retryEmail(id);
    return res.json({ success: true, result });
  } catch (err: any) {
    next(err);
  }
});

// ----------------- Email Templates -----------------

router.get('/admin/templates', authenticateAdmin, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const templates = await prisma.emailTemplate.findMany({
      orderBy: { name: 'asc' },
    });

    const parsed = templates.map((t) => ({
      ...t,
      variables: JSON.parse(t.variables || '[]'),
    }));

    return res.json({ success: true, templates: parsed });
  } catch (err: any) {
    next(err);
  }
});

router.get('/admin/templates/:id', authenticateAdmin, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const template = await prisma.emailTemplate.findUnique({ where: { id } });
    if (!template) throw new Error('Template not found');

    return res.json({
      success: true,
      template: {
        ...template,
        variables: JSON.parse(template.variables || '[]'),
      },
    });
  } catch (err: any) {
    next(err);
  }
});

router.put('/admin/templates/:id', authenticateAdmin, requireRole(['super_admin', 'admin']), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const { subject, bodyHtml, bodyText, theme } = req.body;

    const updated = await prisma.emailTemplate.update({
      where: { id },
      data: {
        subject,
        bodyHtml,
        bodyText,
        theme,
        isDefault: false,
      },
    });

    await logActivity({
      adminId: req.admin!.adminId,
      action: 'email_template.update',
      targetType: 'email_template',
      targetId: id,
      details: { name: updated.name, eventKey: updated.eventKey },
    });

    return res.json({ success: true, template: updated });
  } catch (err: any) {
    next(err);
  }
});

router.post('/admin/templates/:id/test', authenticateAdmin, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const { recipient } = req.body;
    const targetEmail = recipient || req.admin!.email;

    const template = await prisma.emailTemplate.findUnique({ where: { id } });
    if (!template) throw new Error('Template not found');

    const sampleVars = {
      customer_name: 'Jane Doe',
      customer_email: targetEmail,
      ticket_id: 'TKT-20261031-TEST',
      ticket_subject: 'Sample Integration & Verification Test',
      ticket_priority: 'high',
      project_name: 'SupportHub Test',
      agent_name: req.admin!.name,
      message: 'This is a sample live preview test message sent from the SupportHub Email Template Manager.',
      ticket_url: `${req.protocol}://${req.get('host')}/ticket/TKT-20261031-TEST`,
      code: '894210',
    };

    const finalVars = normalizeTemplateVariables(template.bodyHtml, template.bodyText, sampleVars);
    const renderedSubject = renderTemplateString(template.subject, finalVars);
    const renderedHtml = renderEmail(template.bodyHtml, finalVars, template.theme as EmailThemeType);
    const renderedText = renderTemplateString(template.bodyText, finalVars);

    const { provider } = await emailService.getProviderById(id);
    const result = await provider.sendEmail({
      to: targetEmail,
      subject: `[TEST PREVIEW] ${renderedSubject}`,
      html: renderedHtml,
      text: renderedText,
    });

    return res.json({ success: true, result });
  } catch (err: any) {
    next(err);
  }
});

export default router;

