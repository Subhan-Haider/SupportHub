import { prisma } from '../../database/client';
import { env } from '../../config/env';
import { decrypt } from '../../utils/crypto';
import { logger } from '../../utils/logger';
import { IEmailProvider, SendEmailOptions, EmailSendResult } from './email.types';
import { MockEmailProvider } from './providers/mock.provider';
import { SmtpEmailProvider } from './providers/smtp.provider';
import { ResendEmailProvider, SendGridEmailProvider, SesEmailProvider } from './providers/resend.provider';
import { renderTemplateString, renderEmail, TemplateVariables } from './templates/templateEngine';
import { EmailThemeType } from './templates/themes';

export class EmailService {
  /**
   * Resolves the configured provider instance for a project or fallback to default
   */
  async getProviderForProject(projectId?: string): Promise<{ provider: IEmailProvider; providerRecord?: any }> {
    let providerRecord = null;

    if (projectId) {
      const project = await prisma.project.findUnique({
        where: { id: projectId },
        include: { emailProvider: true },
      });
      if (project?.emailProvider && project.emailProvider.isEnabled) {
        providerRecord = project.emailProvider;
      }
    }

    if (!providerRecord) {
      providerRecord = await prisma.emailProvider.findFirst({
        where: { isDefault: true, isEnabled: true },
      });
    }

    if (!providerRecord) {
      // Fallback to in-memory mock dispatcher
      return { provider: new MockEmailProvider() };
    }

    // Instantiate appropriate provider
    switch (providerRecord.type) {
      case 'smtp':
      case 'gmail_smtp': {
        const decryptedPassword = providerRecord.encryptedPassword
          ? decrypt(providerRecord.encryptedPassword)
          : env.SMTP_PASSWORD;

        return {
          provider: new SmtpEmailProvider({
            name: providerRecord.name,
            type: providerRecord.type,
            host: providerRecord.host || env.SMTP_HOST,
            port: providerRecord.port || env.SMTP_PORT,
            encryption: providerRecord.encryption || 'tls',
            username: providerRecord.username || env.SMTP_USER,
            password: decryptedPassword,
            fromEmail: providerRecord.fromEmail || env.SMTP_FROM_EMAIL,
            fromName: providerRecord.fromName || env.SMTP_FROM_NAME,
            replyTo: providerRecord.replyTo || undefined,
          }),
          providerRecord,
        };
      }

      case 'resend': {
        const apiKey = providerRecord.encryptedApiKey ? decrypt(providerRecord.encryptedApiKey) : '';
        return {
          provider: new ResendEmailProvider({
            name: providerRecord.name,
            apiKey,
            fromEmail: providerRecord.fromEmail || env.SMTP_FROM_EMAIL,
            fromName: providerRecord.fromName || env.SMTP_FROM_NAME,
          }),
          providerRecord,
        };
      }

      case 'sendgrid': {
        const apiKey = providerRecord.encryptedApiKey ? decrypt(providerRecord.encryptedApiKey) : '';
        return {
          provider: new SendGridEmailProvider({
            name: providerRecord.name,
            apiKey,
            fromEmail: providerRecord.fromEmail || env.SMTP_FROM_EMAIL,
            fromName: providerRecord.fromName || env.SMTP_FROM_NAME,
          }),
          providerRecord,
        };
      }

      case 'ses': {
        return {
          provider: new SesEmailProvider({
            name: providerRecord.name,
            region: providerRecord.region || 'us-east-1',
          }),
          providerRecord,
        };
      }

      case 'mock':
      default:
        return { provider: new MockEmailProvider(), providerRecord };
    }
  }

  /**
   * Sends an automated event-driven email using stored templates and logs the attempt
   */
  async sendTemplateEmail(params: {
    eventKey: string;
    recipient: string;
    variables: TemplateVariables;
    projectId?: string;
    ticketId?: string;
  }): Promise<EmailSendResult> {
    const { eventKey, recipient, variables, projectId, ticketId } = params;

    // Load template
    const template = await prisma.emailTemplate.findUnique({
      where: { eventKey },
    });

    if (!template) {
      logger.warn(`Template not found for eventKey: ${eventKey}. Email skipped.`);
      return { success: false, status: 'failed', error: 'Template not found' };
    }

    // Get project branding if available
    let companyName = 'SupportHub';
    let brandColor = '#10b981';
    let supportEmail = env.SMTP_FROM_EMAIL;

    if (projectId) {
      const project = await prisma.project.findUnique({ where: { id: projectId } });
      if (project) {
        companyName = project.name;
        brandColor = project.brandingColor || brandColor;
        supportEmail = project.supportEmail || supportEmail;
      }
    }

    const mergedVars: TemplateVariables = {
      company_name: companyName,
      ticket_url: `${env.APP_URL}/ticket/${variables.ticket_id || ''}`,
      ...variables,
    };

    const renderedSubject = renderTemplateString(template.subject, mergedVars);
    const renderedHtml = renderEmail(template.bodyHtml, mergedVars, template.theme as EmailThemeType, {
      companyName,
      brandColor,
      supportEmail,
    });
    const renderedText = renderTemplateString(template.bodyText, mergedVars);

    // Create queued log entry
    const log = await prisma.emailLog.create({
      data: {
        eventKey,
        recipient,
        subject: renderedSubject,
        ticketId,
        status: 'sending',
        attempts: 1,
        lastAttemptAt: new Date(),
      },
    });

    try {
      const { provider, providerRecord } = await this.getProviderForProject(projectId);
      
      const result = await provider.sendEmail({
        to: recipient,
        subject: renderedSubject,
        html: renderedHtml,
        text: renderedText,
        fromEmail: providerRecord?.fromEmail || supportEmail,
        fromName: providerRecord?.fromName || companyName,
        replyTo: providerRecord?.replyTo || supportEmail,
      });

      // Update log
      await prisma.emailLog.update({
        where: { id: log.id },
        data: {
          providerId: providerRecord?.id,
          status: result.success ? result.status : 'failed',
          messageId: result.messageId,
          errorMessage: result.error,
        },
      });

      return result;
    } catch (err: any) {
      logger.error(`Error sending template email [${eventKey}] to ${recipient}:`, err.message);
      await prisma.emailLog.update({
        where: { id: log.id },
        data: {
          status: 'failed',
          errorMessage: err.message,
        },
      });
      return { success: false, status: 'failed', error: err.message };
    }
  }

  /**
   * Retries sending a previously failed email log entry
   */
  async retryEmail(logId: string): Promise<EmailSendResult> {
    const log = await prisma.emailLog.findUnique({
      where: { id: logId },
      include: { ticket: true },
    });

    if (!log) {
      throw new Error('Email log record not found');
    }

    const { provider, providerRecord } = await this.getProviderForProject(log.ticket?.projectId);
    
    // Increment attempts
    await prisma.emailLog.update({
      where: { id: logId },
      data: {
        attempts: { increment: 1 },
        lastAttemptAt: new Date(),
        status: 'sending',
      },
    });

    const result = await provider.sendEmail({
      to: log.recipient,
      subject: log.subject,
      html: `<p>Retried message for ${log.subject}</p>`,
    });

    await prisma.emailLog.update({
      where: { id: logId },
      data: {
        providerId: providerRecord?.id,
        status: result.success ? result.status : 'failed',
        messageId: result.messageId,
        errorMessage: result.error || null,
      },
    });

    return result;
  }
}

export const emailService = new EmailService();

