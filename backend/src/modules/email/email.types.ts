export interface EmailAttachment {
  filename: string;
  content?: Buffer | string;
  path?: string;
  contentType?: string;
}

export interface SendEmailOptions {
  to: string;
  subject: string;
  html: string;
  text?: string;
  fromName?: string;
  fromEmail?: string;
  replyTo?: string;
  attachments?: EmailAttachment[];
}

export interface EmailSendResult {
  success: boolean;
  messageId?: string;
  status: 'accepted' | 'delivered' | 'failed';
  error?: string;
}

export interface IEmailProvider {
  name: string;
  type: string;
  sendEmail(options: SendEmailOptions): Promise<EmailSendResult>;
  testConnection(): Promise<{ success: boolean; message: string }>;
}

