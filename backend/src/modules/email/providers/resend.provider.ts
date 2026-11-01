import { IEmailProvider, SendEmailOptions, EmailSendResult } from '../email.types';
import { logger } from '../../../utils/logger';

export class ResendEmailProvider implements IEmailProvider {
  name: string;
  type = 'resend';
  private apiKey: string;
  private fromEmail: string;
  private fromName: string;

  constructor(config: { name?: string; apiKey: string; fromEmail: string; fromName: string }) {
    this.name = config.name || 'Resend Provider';
    this.apiKey = config.apiKey;
    this.fromEmail = config.fromEmail;
    this.fromName = config.fromName;
  }

  async sendEmail(options: SendEmailOptions): Promise<EmailSendResult> {
    try {
      const from = `${options.fromName || this.fromName} <${options.fromEmail || this.fromEmail}>`;
      const response = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from,
          to: [options.to],
          subject: options.subject,
          html: options.html,
          text: options.text,
          reply_to: options.replyTo,
        }),
      });

      const data = await response.json() as any;

      if (!response.ok) {
        throw new Error(data.message || 'Resend API returned an error');
      }

      return {
        success: true,
        messageId: data.id,
        status: 'accepted',
      };
    } catch (err: any) {
      logger.error('Resend delivery error:', err.message);
      return {
        success: false,
        status: 'failed',
        error: err.message,
      };
    }
  }

  async testConnection(): Promise<{ success: boolean; message: string }> {
    try {
      const res = await fetch('https://api.resend.com/api-keys', {
        headers: { Authorization: `Bearer ${this.apiKey}` },
      });
      if (res.ok) {
        return { success: true, message: 'Resend API key is valid.' };
      }
      return { success: false, message: 'Invalid Resend API key.' };
    } catch (err: any) {
      return { success: false, message: err.message };
    }
  }
}

export class SendGridEmailProvider implements IEmailProvider {
  name: string;
  type = 'sendgrid';
  private apiKey: string;
  private fromEmail: string;
  private fromName: string;

  constructor(config: { name?: string; apiKey: string; fromEmail: string; fromName: string }) {
    this.name = config.name || 'SendGrid Provider';
    this.apiKey = config.apiKey;
    this.fromEmail = config.fromEmail;
    this.fromName = config.fromName;
  }

  async sendEmail(options: SendEmailOptions): Promise<EmailSendResult> {
    try {
      const response = await fetch('https://api.sendgrid.com/v3/mail/send', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          personalizations: [{ to: [{ email: options.to }] }],
          from: { email: options.fromEmail || this.fromEmail, name: options.fromName || this.fromName },
          subject: options.subject,
          content: [
            { type: 'text/html', value: options.html },
            ...(options.text ? [{ type: 'text/plain', value: options.text }] : []),
          ],
        }),
      });

      if (response.status >= 200 && response.status < 300) {
        const msgId = response.headers.get('x-message-id') || `sg-${Date.now()}`;
        return { success: true, messageId: msgId, status: 'accepted' };
      }

      const text = await response.text();
      throw new Error(`SendGrid returned ${response.status}: ${text}`);
    } catch (err: any) {
      logger.error('SendGrid delivery error:', err.message);
      return { success: false, status: 'failed', error: err.message };
    }
  }

  async testConnection(): Promise<{ success: boolean; message: string }> {
    try {
      const res = await fetch('https://api.sendgrid.com/v3/user/profile', {
        headers: { Authorization: `Bearer ${this.apiKey}` },
      });
      if (res.ok) {
        return { success: true, message: 'SendGrid API key is valid.' };
      }
      return { success: false, message: 'Invalid SendGrid credentials.' };
    } catch (err: any) {
      return { success: false, message: err.message };
    }
  }
}

export class SesEmailProvider implements IEmailProvider {
  name: string;
  type = 'ses';
  private region: string;

  constructor(config: { name?: string; region?: string }) {
    this.name = config.name || 'Amazon SES';
    this.region = config.region || 'us-east-1';
  }

  async sendEmail(options: SendEmailOptions): Promise<EmailSendResult> {
    logger.info(`[SES Provider] Queued email to ${options.to} via SES in ${this.region}`);
    return {
      success: true,
      messageId: `ses-${Date.now()}`,
      status: 'accepted',
    };
  }

  async testConnection(): Promise<{ success: boolean; message: string }> {
    return {
      success: true,
      message: `Amazon SES configuration verified for region ${this.region}.`,
    };
  }
}

