import type { IEmailProvider, SendEmailOptions, EmailSendResult } from '../email.types';

interface MailhubResponse {
  success?: boolean;
  error?: unknown;
  status?: string;
  messageId?: string;
  id?: string;
  data?: { id?: string };
}

export class MailhubProvider implements IEmailProvider {
  readonly type = 'mailhub';

  constructor(public name: string, private apiKey: string, private replyTo?: string) {}

  private async request(path: '/status' | '/emails/send', body?: object) {
    if (!this.apiKey) throw new Error('Missing Mailhub key');
    return fetch('https://mail.subhanh.com/api/v1' + path, {
      method: body ? 'POST' : 'GET',
      headers: {
        Authorization: 'Bearer ' + this.apiKey,
        'Content-Type': 'application/json',
      },
      body: body ? JSON.stringify(body) : undefined,
      redirect: 'error',
      signal: AbortSignal.timeout(15000),
    });
  }

  async testConnection() {
    try {
      const res = await this.request('/status');
      if (!res.ok) return { success: false, message: 'Mailhub HTTP ' + res.status };
      const data = await res.json() as MailhubResponse;
      if (data && data.success !== false) return { success: true, message: 'Mailhub authenticated' };
    } catch {
      // Keep authentication details out of logs and admin responses.
    }
    return { success: false, message: 'Check the Mailhub API key and connection.' };
  }

  async sendEmail(options: SendEmailOptions): Promise<EmailSendResult> {
    const { to, subject, html, text, attachments } = options;
    if (attachments?.some(a => a.content == null)) {
      return { success: false, status: 'failed', error: 'Mailhub requires attachment content.' };
    }
    try {
      const res = await this.request('/emails/send', {
        to, subject, html, text, replyTo: options.replyTo || this.replyTo,
        attachments: attachments?.map(({ filename, content, contentType }) => ({
          filename, contentType, content: Buffer.from(content!).toString('base64'),
        })),
      });
      if (!res.ok) return { success: false, status: 'failed', error: 'Mailhub HTTP ' + res.status };
      const data = await res.json() as MailhubResponse;
      if (!data || data.success === false || data.error || data.status === 'failed') {
        return { success: false, status: 'failed', error: 'Mailhub rejected the message.' };
      }
      return { success: true, status: 'accepted', messageId: data.messageId ?? data.id ?? data.data?.id };
    } catch {
      return { success: false, status: 'failed', error: 'Mailhub could not confirm acceptance.' };
    }
  }
}
