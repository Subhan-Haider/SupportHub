import { IEmailProvider, SendEmailOptions, EmailSendResult } from '../email.types';
import { logger } from '../../../utils/logger';

export class MockEmailProvider implements IEmailProvider {
  name = 'Built-in Test Dispatcher';
  type = 'mock';

  async sendEmail(options: SendEmailOptions): Promise<EmailSendResult> {
    const fakeMessageId = `mock-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
    logger.info(`[Email Dispatcher] Mock sent email to ${options.to}`, {
      subject: options.subject,
      from: `${options.fromName || 'SupportHub'} <${options.fromEmail || 'support@subhanh.com'}>`,
      messageId: fakeMessageId,
    });
    return {
      success: true,
      messageId: fakeMessageId,
      status: 'accepted',
    };
  }

  async testConnection(): Promise<{ success: boolean; message: string }> {
    return {
      success: true,
      message: 'Test Dispatcher is active and ready to log outgoing notifications.',
    };
  }
}

