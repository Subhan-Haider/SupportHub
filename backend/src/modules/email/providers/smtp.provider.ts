import nodemailer from 'nodemailer';
import { IEmailProvider, SendEmailOptions, EmailSendResult } from '../email.types';
import { logger } from '../../../utils/logger';

export interface SmtpConfig {
  name?: string;
  type?: string;
  host: string;
  port: number;
  secure?: boolean;
  username?: string;
  password?: string;
  encryption?: string; // 'tls' | 'ssl' | 'none'
  fromEmail?: string;
  fromName?: string;
  replyTo?: string;
}

export class SmtpEmailProvider implements IEmailProvider {
  name: string;
  type: string;
  private config: SmtpConfig;
  private transporter: nodemailer.Transporter;

  constructor(config: SmtpConfig) {
    this.name = config.name || 'SMTP Provider';
    this.type = config.type || 'smtp';
    this.config = config;

    const isSecure = config.encryption === 'ssl' || config.port === 465;

    this.transporter = nodemailer.createTransport({
      host: config.host,
      port: config.port,
      secure: isSecure,
      auth: config.username && config.password ? {
        user: config.username,
        pass: config.password,
      } : undefined,
      tls: {
        rejectUnauthorized: false, // Prevents self-signed SSL cert rejections
      },
    });
  }

  async sendEmail(options: SendEmailOptions): Promise<EmailSendResult> {
    try {
      const from = `"${options.fromName || this.config.fromName || 'SupportHub'}" <${options.fromEmail || this.config.fromEmail || this.config.username}>`;
      
      const mailOptions: nodemailer.SendMailOptions = {
        from,
        to: options.to,
        subject: options.subject,
        html: options.html,
        text: options.text,
        replyTo: options.replyTo || this.config.replyTo || options.fromEmail || this.config.fromEmail,
        attachments: options.attachments?.map((a) => ({
          filename: a.filename,
          content: a.content,
          path: a.path,
          contentType: a.contentType,
        })),
      };

      const info = await this.transporter.sendMail(mailOptions);
      logger.info(`Email sent via SMTP to ${options.to}`, { messageId: info.messageId });

      return {
        success: true,
        messageId: info.messageId,
        status: 'accepted',
      };
    } catch (err: any) {
      logger.error(`Failed to send email via SMTP to ${options.to}:`, err.message);
      return {
        success: false,
        status: 'failed',
        error: err.message || 'SMTP transmission failed',
      };
    }
  }

  async testConnection(): Promise<{ success: boolean; message: string }> {
    try {
      await this.transporter.verify();
      return {
        success: true,
        message: 'Successfully connected and authenticated with SMTP server.',
      };
    } catch (err: any) {
      return {
        success: false,
        message: `SMTP connection failed: ${err.message}`,
      };
    }
  }
}

