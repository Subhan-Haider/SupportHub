import { PrismaClient } from '@prisma/client';
import * as crypto from 'crypto';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting SupportHub database seeding...');

  // 1. System Settings
  const settings = [
    { key: 'site_name', value: 'SupportHub', type: 'string', description: 'Application brand name' },
    { key: 'company_name', value: 'Subhan H Technologies', type: 'string', description: 'Parent company name' },
    { key: 'app_url', value: 'https://support.subhanh.com', type: 'string', description: 'Public URL of SupportHub' },
    { key: 'allow_guest_attachments', value: 'true', type: 'boolean', description: 'Allow public ticket file uploads' },
    { key: 'max_file_size_mb', value: '15', type: 'number', description: 'Maximum upload file size in megabytes' },
    { key: 'allowed_mime_types', value: 'image/png,image/jpeg,image/webp,application/pdf,text/plain,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/zip', type: 'string', description: 'Allowed upload MIME types' },
    { key: 'spam_protection_threshold', value: '5', type: 'number', description: 'Max ticket submissions per hour per IP' },
    { key: 'default_ticket_status', value: 'new', type: 'string', description: 'Initial status of created tickets' },
  ];

  for (const s of settings) {
    await prisma.systemSetting.upsert({
      where: { key: s.key },
      update: { value: s.value, type: s.type, description: s.description },
      create: s,
    });
  }
  console.log('✅ System settings seeded');

  // 2. Default Email Provider
  const defaultProvider = await prisma.emailProvider.upsert({
    where: { id: 'default-mock-provider' },
    update: {},
    create: {
      id: 'default-mock-provider',
      name: 'Built-in Test Dispatcher (Console & Log)',
      type: 'mock',
      fromName: 'SupportHub System',
      fromEmail: 'support@subhanh.com',
      replyTo: 'support@subhanh.com',
      isDefault: true,
      isEnabled: true,
    },
  });

  await prisma.emailProvider.upsert({
    where: { id: 'smtp-gmail-provider' },
    update: {},
    create: {
      id: 'smtp-gmail-provider',
      name: 'Primary SMTP (Gmail / Custom)',
      type: 'smtp',
      host: 'smtp.gmail.com',
      port: 587,
      encryption: 'tls',
      username: 'support@subhanh.com',
      fromName: 'SupportHub Team',
      fromEmail: 'support@subhanh.com',
      replyTo: 'support@subhanh.com',
      isDefault: false,
      isEnabled: false,
    },
  });
  console.log('✅ Email providers seeded');

  // 3. Projects
  const primaryProject = await prisma.project.upsert({
    where: { slug: 'supporthub' },
    update: {},
    create: {
      id: 'proj-supporthub-main',
      name: 'SupportHub',
      slug: 'supporthub',
      description: 'Primary platform support hub for subhanh.com services and inquiries',
      domain: 'support.subhanh.com',
      supportEmail: 'support@subhanh.com',
      publicKey: 'pk_live_supporthub_primary_9021',
      apiSecret: 'sk_live_supporthub_secret_key_8842',
      brandingColor: '#10b981',
      categories: 'General Support,Technical Issue,Billing & Account,Bug Report,Feature Request',
      notificationEmails: JSON.stringify(['admin@lootops.me', 'support@subhanh.com']),
      isDefault: true,
      enabled: true,
      emailProviderId: defaultProvider.id,
    },
  });

  const lootdropProject = await prisma.project.upsert({
    where: { slug: 'lootdrop' },
    update: {},
    create: {
      id: 'proj-lootdrop-main',
      name: 'LootDrop',
      slug: 'lootdrop',
      description: 'LootDrop Android & Web platform support',
      domain: 'lootops.me',
      supportEmail: 'support@lootops.me',
      publicKey: 'pk_live_lootdrop_app_9921',
      apiSecret: 'sk_live_lootdrop_sec_4812',
      brandingColor: '#3b82f6',
      categories: 'Gameplay,In-App Purchase,Account Recovery,Bug Report',
      notificationEmails: JSON.stringify(['admin@lootops.me']),
      isDefault: false,
      enabled: true,
    },
  });

  const smartfillProject = await prisma.project.upsert({
    where: { slug: 'smartfill' },
    update: {},
    create: {
      id: 'proj-smartfill-main',
      name: 'SmartFill',
      slug: 'smartfill',
      description: 'SmartFill Chrome Extension & productivity tool',
      domain: 'smartfill.app',
      supportEmail: 'help@smartfill.app',
      publicKey: 'pk_live_smartfill_web_5103',
      apiSecret: 'sk_live_smartfill_sec_1092',
      brandingColor: '#8b5cf6',
      categories: 'Extension Bug,Billing,Feedback,Sync Problem',
      notificationEmails: JSON.stringify(['admin@lootops.me']),
      isDefault: false,
      enabled: true,
    },
  });
  console.log('✅ Projects seeded');

  // 4. External Admin Mappings
  const superAdmin = await prisma.externalAdminMapping.upsert({
    where: { email: 'admin@lootops.me' },
    update: { role: 'super_admin', isActive: true },
    create: {
      id: 'admin-subhan-root',
      externalUid: 'lootops-admin-root-01',
      email: 'admin@lootops.me',
      name: 'Subhan H',
      role: 'super_admin',
      isActive: true,
      avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=128&h=128&fit=crop',
    },
  });

  const staffAdmin = await prisma.externalAdminMapping.upsert({
    where: { email: 'agent@subhanh.com' },
    update: {},
    create: {
      id: 'admin-sarah-staff',
      externalUid: 'lootops-agent-02',
      email: 'agent@subhanh.com',
      name: 'Sarah Jenkins',
      role: 'admin',
      isActive: true,
      avatarUrl: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=128&h=128&fit=crop',
    },
  });
  console.log('✅ Administrators mapped');

  // 5. Email Templates
  const emailTemplates = [
    {
      eventKey: 'customer_ticket_confirmation',
      name: 'Customer Ticket Confirmation',
      subject: 'We received your support request — {{ticket_id}}',
      theme: 'minimal_light',
      variables: JSON.stringify(['customer_name', 'ticket_id', 'ticket_subject', 'company_name', 'ticket_url', 'message']),
      bodyHtml: `<div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; color: #1e293b;">
  <div style="border-bottom: 2px solid #10b981; padding-bottom: 16px; margin-bottom: 24px;">
    <h2 style="color: #0f172a; margin: 0; font-size: 20px;">SupportHub</h2>
  </div>
  <p>Hello <strong>{{customer_name}}</strong>,</p>
  <p>Thank you for contacting us. Your support request has been successfully received.</p>
  <div style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 16px; margin: 20px 0;">
    <p style="margin: 4px 0;"><strong>Ticket Reference:</strong> <span style="font-family: monospace; color: #059669; font-weight: bold;">{{ticket_id}}</span></p>
    <p style="margin: 4px 0;"><strong>Subject:</strong> {{ticket_subject}}</p>
  </div>
  <p>Our team will review your request and respond as soon as possible.</p>
  <div style="margin: 28px 0;">
    <a href="{{ticket_url}}" style="background-color: #10b981; color: #ffffff; padding: 10px 20px; text-decoration: none; border-radius: 6px; font-weight: 500; display: inline-block;">View Ticket Status</a>
  </div>
  <p style="color: #64748b; font-size: 14px; margin-top: 32px; border-top: 1px solid #e2e8f0; padding-top: 16px;">
    Thank you,<br/><strong>{{company_name}} Support Team</strong>
  </p>
</div>`,
      bodyText: `Hello {{customer_name}},\n\nThank you for contacting us. Your support request has been successfully received.\n\nTicket Reference: {{ticket_id}}\nSubject: {{ticket_subject}}\n\nOur team will review your request and respond as soon as possible.\n\nTrack your ticket: {{ticket_url}}\n\nThank you,\n{{company_name}} Support Team`,
    },
    {
      eventKey: 'admin_ticket_notification',
      name: 'Admin Ticket Notification',
      subject: 'New Support Request — {{ticket_id}}',
      theme: 'modern_business',
      variables: JSON.stringify(['customer_name', 'customer_email', 'ticket_id', 'ticket_subject', 'ticket_priority', 'project_name', 'message', 'ticket_url']),
      bodyHtml: `<div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; color: #1e293b;">
  <div style="background-color: #0f172a; color: white; padding: 16px 20px; border-radius: 8px 8px 0 0;">
    <h3 style="margin: 0; font-size: 18px;">New Ticket: {{ticket_id}}</h3>
    <span style="font-size: 13px; color: #94a3b8;">Project: {{project_name}}</span>
  </div>
  <div style="border: 1px solid #e2e8f0; border-top: none; padding: 20px; border-radius: 0 0 8px 8px;">
    <p>A new support request has arrived:</p>
    <table style="width: 100%; border-collapse: collapse; margin: 16px 0; font-size: 14px;">
      <tr><td style="padding: 6px 0; color: #64748b; width: 120px;">Customer:</td><td style="font-weight: 600;">{{customer_name}} ({{customer_email}})</td></tr>
      <tr><td style="padding: 6px 0; color: #64748b;">Subject:</td><td style="font-weight: 600;">{{ticket_subject}}</td></tr>
      <tr><td style="padding: 6px 0; color: #64748b;">Priority:</td><td><span style="background-color: #fee2e2; color: #991b1b; padding: 2px 8px; border-radius: 4px; font-size: 12px; font-weight: bold;">{{ticket_priority}}</span></td></tr>
    </table>
    <div style="background: #f8fafc; border-left: 4px solid #10b981; padding: 12px 16px; margin: 16px 0; font-size: 14px; white-space: pre-wrap;">{{message}}</div>
    <div style="margin-top: 24px;">
      <a href="{{ticket_url}}" style="background-color: #0f172a; color: white; padding: 10px 20px; text-decoration: none; border-radius: 6px; font-weight: 500; display: inline-block;">Open in Admin Dashboard</a>
    </div>
  </div>
</div>`,
      bodyText: `New Support Request — {{ticket_id}}\nProject: {{project_name}}\nCustomer: {{customer_name}} <{{customer_email}}>\nSubject: {{ticket_subject}}\nPriority: {{ticket_priority}}\n\nMessage:\n{{message}}\n\nOpen in Dashboard: {{ticket_url}}`,
    },
    {
      eventKey: 'admin_reply',
      name: 'Administrator Reply',
      subject: 'Update on your support request — {{ticket_id}}',
      theme: 'minimal_light',
      variables: JSON.stringify(['customer_name', 'ticket_id', 'agent_name', 'message', 'ticket_url', 'company_name']),
      bodyHtml: `<div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; color: #1e293b;">
  <p>Hello <strong>{{customer_name}}</strong>,</p>
  <p>Our support specialist <strong>{{agent_name}}</strong> has replied to your ticket <strong>{{ticket_id}}</strong>:</p>
  <div style="background-color: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 8px; padding: 16px; margin: 20px 0; line-height: 1.6; white-space: pre-wrap;">{{message}}</div>
  <p>You can reply directly to this email or view the full ticket discussion below:</p>
  <div style="margin: 24px 0;">
    <a href="{{ticket_url}}" style="background-color: #10b981; color: white; padding: 10px 20px; text-decoration: none; border-radius: 6px; font-weight: 500; display: inline-block;">View Discussion</a>
  </div>
  <p style="color: #64748b; font-size: 14px; margin-top: 32px; border-top: 1px solid #e2e8f0; padding-top: 16px;">
    Best regards,<br/><strong>{{agent_name}}</strong> &bull; {{company_name}}
  </p>
</div>`,
      bodyText: `Hello {{customer_name}},\n\nOur support specialist {{agent_name}} has replied to your ticket {{ticket_id}}:\n\n{{message}}\n\nView the discussion: {{ticket_url}}\n\nBest regards,\n{{agent_name}}`,
    },
    {
      eventKey: 'customer_reply_notification',
      name: 'Customer Reply Notification',
      subject: 'Customer replied to {{ticket_id}} — {{ticket_subject}}',
      theme: 'modern_business',
      variables: JSON.stringify(['customer_name', 'ticket_id', 'ticket_subject', 'message', 'ticket_url']),
      bodyHtml: `<div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; color: #1e293b;">
  <h3 style="color: #0f172a; margin-top: 0;">New Customer Reply on {{ticket_id}}</h3>
  <p><strong>{{customer_name}}</strong> replied:</p>
  <div style="background: #f8fafc; border-left: 4px solid #3b82f6; padding: 12px 16px; margin: 16px 0; font-size: 14px; white-space: pre-wrap;">{{message}}</div>
  <div style="margin-top: 20px;">
    <a href="{{ticket_url}}" style="background-color: #0f172a; color: white; padding: 10px 20px; text-decoration: none; border-radius: 6px; font-weight: 500; display: inline-block;">View Ticket in Admin</a>
  </div>
</div>`,
      bodyText: `Customer replied to {{ticket_id}}\n\n{{customer_name}}:\n{{message}}\n\nView in admin: {{ticket_url}}`,
    },
    {
      eventKey: 'ticket_assigned',
      name: 'Ticket Assigned Notification',
      subject: 'Ticket {{ticket_id}} assigned to you',
      theme: 'minimal_light',
      variables: JSON.stringify(['agent_name', 'ticket_id', 'ticket_subject', 'ticket_priority', 'ticket_url']),
      bodyHtml: `<div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; padding: 20px; color: #1e293b;">
  <p>Hello <strong>{{agent_name}}</strong>,</p>
  <p>Ticket <strong>{{ticket_id}}</strong> has been assigned to you.</p>
  <p><strong>Subject:</strong> {{ticket_subject}}<br/><strong>Priority:</strong> {{ticket_priority}}</p>
  <div style="margin: 20px 0;">
    <a href="{{ticket_url}}" style="background-color: #10b981; color: white; padding: 10px 18px; text-decoration: none; border-radius: 6px; display: inline-block;">Open Ticket</a>
  </div>
</div>`,
      bodyText: `Hello {{agent_name}},\nTicket {{ticket_id}} has been assigned to you.\nSubject: {{ticket_subject}}\nPriority: {{ticket_priority}}\n\nOpen ticket: {{ticket_url}}`,
    },
    {
      eventKey: 'ticket_resolved',
      name: 'Ticket Resolved Notification',
      subject: 'Your ticket {{ticket_id}} has been marked as resolved',
      theme: 'minimal_light',
      variables: JSON.stringify(['customer_name', 'ticket_id', 'ticket_subject', 'company_name', 'ticket_url']),
      bodyHtml: `<div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; color: #1e293b;">
  <p>Hello <strong>{{customer_name}}</strong>,</p>
  <p>We wanted to let you know that your ticket <strong>{{ticket_id}}</strong> (<em>{{ticket_subject}}</em>) has been marked as <strong>Resolved</strong>.</p>
  <p>If you feel this issue is still not solved or you have further questions, simply reply to this email to automatically reopen it.</p>
  <div style="margin: 24px 0;">
    <a href="{{ticket_url}}" style="background-color: #10b981; color: white; padding: 10px 20px; text-decoration: none; border-radius: 6px; font-weight: 500; display: inline-block;">View Ticket</a>
  </div>
  <p style="color: #64748b; font-size: 14px;">Thank you for your patience,<br/>{{company_name}} Support Team</p>
</div>`,
      bodyText: `Hello {{customer_name}},\n\nYour ticket {{ticket_id}} has been marked as resolved.\nIf you have further questions, simply reply to this email to reopen it.\n\nView ticket: {{ticket_url}}`,
    },
    {
      eventKey: 'ticket_closed',
      name: 'Ticket Closed Notification',
      subject: 'Ticket {{ticket_id}} has been closed',
      theme: 'minimal_light',
      variables: JSON.stringify(['customer_name', 'ticket_id', 'company_name']),
      bodyHtml: `<div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; padding: 20px;">
  <p>Hello <strong>{{customer_name}}</strong>,</p>
  <p>Your ticket <strong>{{ticket_id}}</strong> has now been permanently closed. Thank you for contacting {{company_name}}.</p>
</div>`,
      bodyText: `Hello {{customer_name}},\nYour ticket {{ticket_id}} has now been permanently closed. Thank you for contacting {{company_name}}.`,
    },
    {
      eventKey: 'ticket_reopened',
      name: 'Ticket Reopened Notification',
      subject: 'Ticket {{ticket_id}} has been reopened',
      theme: 'minimal_light',
      variables: JSON.stringify(['customer_name', 'ticket_id', 'ticket_subject', 'ticket_url']),
      bodyHtml: `<div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; padding: 20px;">
  <p>Hello <strong>{{customer_name}}</strong>,</p>
  <p>Your ticket <strong>{{ticket_id}}</strong> has been reopened and our team has been notified.</p>
  <p><a href="{{ticket_url}}">View Ticket</a></p>
</div>`,
      bodyText: `Hello {{customer_name}},\nTicket {{ticket_id}} has been reopened.\nView ticket: {{ticket_url}}`,
    },
    {
      eventKey: 'password_reset',
      name: 'Password Reset',
      subject: 'Reset your password for {{company_name}}',
      theme: 'corporate_blue',
      variables: JSON.stringify(['customer_name', 'company_name', 'ticket_url']),
      bodyHtml: `<div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; padding: 20px;">
  <p>Hello,</p>
  <p>Please use your LootOps identity service to manage or reset your administrator password.</p>
</div>`,
      bodyText: `Hello,\nPlease use your LootOps identity service to manage or reset your administrator password.`,
    },
    {
      eventKey: 'email_verification',
      name: 'Customer Email Verification Code',
      subject: 'Your SupportHub Verification Code: {{code}}',
      theme: 'modern_business',
      variables: JSON.stringify(['customer_name', 'ticket_id', 'code', 'ticket_url']),
      bodyHtml: `<div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; color: #1e293b;">
  <h2 style="color: #0f172a; margin-top: 0;">Verify Your Email</h2>
  <p>Hello <strong>{{customer_name}}</strong>,</p>
  <p>Here is your single-use verification code to securely access ticket <strong>{{ticket_id}}</strong>:</p>
  <div style="background-color: #f1f5f9; padding: 16px 24px; border-radius: 8px; font-size: 28px; font-family: monospace; letter-spacing: 4px; font-weight: bold; text-align: center; color: #0f172a; margin: 24px 0;">
    {{code}}
  </div>
  <p style="color: #64748b; font-size: 14px;">This code will expire in 15 minutes. If you did not request this, please disregard this email.</p>
</div>`,
      bodyText: `Hello {{customer_name}},\n\nYour SupportHub verification code for ticket {{ticket_id}} is: {{code}}\n\nThis code expires in 15 minutes.`,
    },
    {
      eventKey: 'custom_notification',
      name: 'Custom Notification',
      subject: 'Notification from SupportHub: {{ticket_subject}}',
      theme: 'minimal_light',
      variables: JSON.stringify(['customer_name', 'message', 'company_name']),
      bodyHtml: `<div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; padding: 20px;">
  <p>Hello {{customer_name}},</p>
  <div>{{message}}</div>
  <p style="margin-top: 24px; color: #64748b;">{{company_name}}</p>
</div>`,
      bodyText: `Hello {{customer_name}},\n\n{{message}}\n\n{{company_name}}`,
    },
  ];

  for (const tpl of emailTemplates) {
    await prisma.emailTemplate.upsert({
      where: { eventKey: tpl.eventKey },
      update: tpl,
      create: tpl,
    });
  }
  console.log('✅ Email templates seeded');

  // 6. Canned Responses
  const canned = [
    { title: 'Standard Greeting', shortcut: 'greet', content: 'Hello {{customer_name}},\n\nThank you for reaching out to us. We have reviewed your request and are actively looking into it.' },
    { title: 'Request System Logs & Screenshot', shortcut: 'logs', content: 'Could you please provide a screenshot of the error, along with the device/browser version and approximate time this occurred? This will help us isolate the cause.' },
    { title: 'Issue Resolved & Confirmation', shortcut: 'resolved', content: 'We have applied a fix for this issue. Could you please verify on your end and let us know if everything is functioning as expected?' },
    { title: 'Billing & Refund Information', shortcut: 'refund', content: 'We have processed your request with our billing team. Any adjustments will reflect in your account within 3 to 5 business days.' },
  ];

  for (const c of canned) {
    const existing = await prisma.cannedResponse.findFirst({ where: { shortcut: c.shortcut } });
    if (!existing) {
      await prisma.cannedResponse.create({ data: { ...c, projectId: primaryProject.id } });
    }
  }
  console.log('✅ Canned responses seeded');

  // 7. Automation Rules
  const autoRules = [
    {
      name: 'Urgent Priority Email Alert',
      trigger: 'ticket_created',
      conditions: JSON.stringify({ priority: 'urgent' }),
      actions: JSON.stringify({ notifyAdmins: true, addTag: 'urgent-response' }),
      isEnabled: true,
    },
    {
      name: 'Auto-tag Billing Tickets',
      trigger: 'ticket_created',
      conditions: JSON.stringify({ category: 'Billing & Account' }),
      actions: JSON.stringify({ addTag: 'finance' }),
      isEnabled: true,
    },
    {
      name: 'Auto-Close Inactive Resolved Tickets',
      trigger: 'time_elapsed',
      conditions: JSON.stringify({ status: 'resolved', inactivityDays: 7 }),
      actions: JSON.stringify({ setStatus: 'closed', sendCustomerEmail: false }),
      isEnabled: true,
    },
  ];

  for (const r of autoRules) {
    const existing = await prisma.automationRule.findFirst({ where: { name: r.name } });
    if (!existing) {
      await prisma.automationRule.create({ data: { ...r, projectId: primaryProject.id } });
    }
  }
  console.log('✅ Automation rules seeded');

  // 8. Knowledge Base
  const catGettingStarted = await prisma.knowledgeCategory.upsert({
    where: { slug: 'getting-started' },
    update: {},
    create: {
      name: 'Getting Started',
      slug: 'getting-started',
      description: 'Basics of submitting and managing support requests',
      icon: 'HelpCircle',
      sortOrder: 1,
      projectId: primaryProject.id,
    },
  });

  const catIntegration = await prisma.knowledgeCategory.upsert({
    where: { slug: 'integration-api' },
    update: {},
    create: {
      name: 'API & External Integrations',
      slug: 'integration-api',
      description: 'Submitting tickets from external websites and mobile apps',
      icon: 'Code',
      sortOrder: 2,
      projectId: primaryProject.id,
    },
  });

  await prisma.knowledgeArticle.upsert({
    where: { slug: 'how-to-submit-a-ticket' },
    update: {},
    create: {
      title: 'How to Submit and Track a Support Ticket',
      slug: 'how-to-submit-a-ticket',
      categoryId: catGettingStarted.id,
      projectId: primaryProject.id,
      content: `### Welcome to SupportHub
To submit a support inquiry, simply navigate to the homepage at [support.subhanh.com](https://support.subhanh.com) and fill in:
1. **Full Name**
2. **Email Address**
3. **Subject**
4. **Description**
5. Optional screenshots or log files (PNG, JPG, PDF, TXT, DOCX, ZIP)

After submission, you will receive a unique ticket reference formatted like \`TKT-YYYYMMDD-XXXX\`. Keep this reference for future follow-ups. You will also receive an email confirmation.`,
      isPublished: true,
      keywords: 'submit, track, ticket, reference, email',
      views: 142,
      helpfulCount: 38,
    },
  });

  await prisma.knowledgeArticle.upsert({
    where: { slug: 'rest-api-ticket-submission' },
    update: {},
    create: {
      title: 'Submitting Tickets from React and Android Apps',
      slug: 'rest-api-ticket-submission',
      categoryId: catIntegration.id,
      projectId: primaryProject.id,
      content: `### Using Public Project Keys
SupportHub allows external web applications, React frontends, and native Android apps to send support tickets directly into your unified dashboard.

Header required:
\`\`\`http
X-Project-Key: pk_live_supporthub_primary_9021
Content-Type: application/json
\`\`\`

POST Endpoint: \`https://support.subhanh.com/api/v1/tickets\`
`,
      isPublished: true,
      keywords: 'api, integration, react, android, sdk',
      views: 89,
      helpfulCount: 24,
    },
  });
  console.log('✅ Knowledge Base seeded');

  // 9. Customers & Sample Tickets with rich conversations
  const customer1 = await prisma.customer.upsert({
    where: { email: 'alex.rivera@example.com' },
    update: {},
    create: {
      name: 'Alex Rivera',
      email: 'alex.rivera@example.com',
      notes: 'Frequent user of LootDrop. Always provides helpful screenshots.',
    },
  });

  const customer2 = await prisma.customer.upsert({
    where: { email: 'maya.lin@example.com' },
    update: {},
    create: {
      name: 'Maya Lin',
      email: 'maya.lin@example.com',
      notes: 'Reported extension sync latency.',
    },
  });

  const customer3 = await prisma.customer.upsert({
    where: { email: 'david.kim@example.com' },
    update: {},
    create: {
      name: 'David Kim',
      email: 'david.kim@example.com',
    },
  });

  // Ticket 1: Open, assigned to Subhan H
  const tkt1 = await prisma.ticket.upsert({
    where: { reference: 'TKT-20261031-0001' },
    update: {},
    create: {
      reference: 'TKT-20261031-0001',
      projectId: primaryProject.id,
      customerId: customer1.id,
      assignedAdminId: superAdmin.id,
      subject: 'Unable to sync game saves on Android build v2.4',
      description: 'Hi team, whenever I click the Cloud Save button in the Android app, I get error code #4012. I have checked my Wi-Fi and re-logged in twice. Any advice?',
      status: 'open',
      priority: 'high',
      category: 'Technical Issue',
      firstResponseAt: new Date(Date.now() - 3600 * 1000 * 4),
      createdAt: new Date(Date.now() - 3600 * 1000 * 6),
      updatedAt: new Date(Date.now() - 3600 * 1000 * 2),
    },
  });

  // Messages for Ticket 1
  await prisma.ticketMessage.createMany({
    data: [
      {
        ticketId: tkt1.id,
        senderType: 'customer',
        senderName: 'Alex Rivera',
        senderEmail: 'alex.rivera@example.com',
        body: 'Hi team, whenever I click the Cloud Save button in the Android app, I get error code #4012. I have checked my Wi-Fi and re-logged in twice. Any advice?',
        isInternal: false,
        createdAt: new Date(Date.now() - 3600 * 1000 * 6),
      },
      {
        ticketId: tkt1.id,
        senderType: 'admin',
        senderName: 'Subhan H',
        senderEmail: 'admin@lootops.me',
        adminId: superAdmin.id,
        body: 'Internal note: checked backend auth logs for user UID lootops-usr-441. Token expiration check passed. Seems like an SSL pinning issue with the new certificate on older Android SDK 30.',
        isInternal: true,
        createdAt: new Date(Date.now() - 3600 * 1000 * 5),
      },
      {
        ticketId: tkt1.id,
        senderType: 'admin',
        senderName: 'Subhan H',
        senderEmail: 'admin@lootops.me',
        adminId: superAdmin.id,
        body: 'Hi Alex, thanks for reporting this. We identified an issue with the certificate chain on older Android versions. A hotfix (v2.4.1) has been pushed to the internal test track. Could you update your build and verify?',
        isInternal: false,
        createdAt: new Date(Date.now() - 3600 * 1000 * 4),
      },
      {
        ticketId: tkt1.id,
        senderType: 'customer',
        senderName: 'Alex Rivera',
        senderEmail: 'alex.rivera@example.com',
        body: 'Thanks for the quick response! Updating to v2.4.1 right now to test.',
        isInternal: false,
        createdAt: new Date(Date.now() - 3600 * 1000 * 2),
      },
    ],
  });

  // Ticket 2: New, Unassigned
  const tkt2 = await prisma.ticket.upsert({
    where: { reference: 'TKT-20261031-0002' },
    update: {},
    create: {
      reference: 'TKT-20261031-0002',
      projectId: smartfillProject.id,
      customerId: customer2.id,
      subject: 'Inquiry regarding team workspace licenses',
      description: 'Hello, our team of 15 engineers is looking to adopt SmartFill across our department. Do you provide centralized billing and volume licensing discounts?',
      status: 'new',
      priority: 'normal',
      category: 'Billing & Account',
      createdAt: new Date(Date.now() - 3600 * 1000 * 1),
      updatedAt: new Date(Date.now() - 3600 * 1000 * 1),
    },
  });

  await prisma.ticketMessage.create({
    data: {
      ticketId: tkt2.id,
      senderType: 'customer',
      senderName: 'Maya Lin',
      senderEmail: 'maya.lin@example.com',
      body: 'Hello, our team of 15 engineers is looking to adopt SmartFill across our department. Do you provide centralized billing and volume licensing discounts?',
      isInternal: false,
      createdAt: new Date(Date.now() - 3600 * 1000 * 1),
    },
  });

  // Ticket 3: Resolved
  const tkt3 = await prisma.ticket.upsert({
    where: { reference: 'TKT-20261031-0003' },
    update: {},
    create: {
      reference: 'TKT-20261031-0003',
      projectId: lootdropProject.id,
      customerId: customer3.id,
      assignedAdminId: staffAdmin.id,
      subject: 'Duplicate charge during season pass checkout',
      description: 'I was charged twice on my credit card for the season pass.',
      status: 'resolved',
      priority: 'urgent',
      category: 'Billing & Account',
      firstResponseAt: new Date(Date.now() - 3600 * 1000 * 20),
      resolvedAt: new Date(Date.now() - 3600 * 1000 * 8),
      createdAt: new Date(Date.now() - 3600 * 1000 * 22),
      updatedAt: new Date(Date.now() - 3600 * 1000 * 8),
    },
  });

  await prisma.ticketMessage.createMany({
    data: [
      {
        ticketId: tkt3.id,
        senderType: 'customer',
        senderName: 'David Kim',
        senderEmail: 'david.kim@example.com',
        body: 'I was charged twice on my credit card for the season pass.',
        isInternal: false,
        createdAt: new Date(Date.now() - 3600 * 1000 * 22),
      },
      {
        ticketId: tkt3.id,
        senderType: 'admin',
        senderName: 'Sarah Jenkins',
        senderEmail: 'agent@subhanh.com',
        adminId: staffAdmin.id,
        body: 'Hello David, we confirmed the duplicate transaction and have voided the second charge immediately. It should appear back on your card statement within 2-3 business days.',
        isInternal: false,
        createdAt: new Date(Date.now() - 3600 * 1000 * 20),
      },
    ],
  });

  // Tags
  await prisma.ticketTag.upsert({
    where: { ticketId_name: { ticketId: tkt1.id, name: 'android' } },
    update: {},
    create: { ticketId: tkt1.id, name: 'android' },
  });
  await prisma.ticketTag.upsert({
    where: { ticketId_name: { ticketId: tkt1.id, name: 'sync-issue' } },
    update: {},
    create: { ticketId: tkt1.id, name: 'sync-issue' },
  });
  await prisma.ticketTag.upsert({
    where: { ticketId_name: { ticketId: tkt3.id, name: 'refunded' } },
    update: {},
    create: { ticketId: tkt3.id, name: 'refunded' },
  });

  // Activity logs
  await prisma.activityLog.createMany({
    data: [
      {
        adminId: superAdmin.id,
        action: 'admin.login',
        targetType: 'admin',
        targetId: superAdmin.id,
        details: JSON.stringify({ ip: '127.0.0.1', method: 'lootops_sso' }),
      },
      {
        adminId: superAdmin.id,
        action: 'ticket.reply',
        targetType: 'ticket',
        targetId: tkt1.id,
        details: JSON.stringify({ reference: 'TKT-20261031-0001', recipient: 'alex.rivera@example.com' }),
      },
      {
        adminId: staffAdmin.id,
        action: 'ticket.status_change',
        targetType: 'ticket',
        targetId: tkt3.id,
        details: JSON.stringify({ from: 'in_progress', to: 'resolved' }),
      },
    ],
  });

  console.log('✅ Sample tickets and activity logs seeded');
  console.log('🚀 SupportHub database seed completed successfully!');
}

main()
  .catch((e) => {
    console.error('❌ Error during seeding:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
