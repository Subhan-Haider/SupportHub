import { PrismaClient } from '@prisma/client';
import { encrypt } from '../src/utils/crypto';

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

  // 2. Primary Email Provider (Gmail SMTP)
  const smtpUser = process.env.SMTP_USER || 'pcsome6@gmail.com';
  const smtpPass = process.env.SMTP_PASS || process.env.SMTP_PASSWORD || 'kdbcxzrslogzclax';
  const smtpFrom = process.env.SMTP_FROM || process.env.SMTP_FROM_EMAIL || 'support@subhan.tech';
  const smtpFromName = (process.env.SMTP_FROM_NAME || 'SupportHub').replace(/"/g, '');
  const encPassword = smtpPass ? encrypt(smtpPass) : null;

  await prisma.emailProvider.upsert({
    where: { id: 'smtp-gmail-provider' },
    update: {
      isDefault: true,
      isEnabled: true,
      username: smtpUser,
      encryptedPassword: encPassword,
      fromEmail: smtpFrom,
      fromName: smtpFromName,
      replyTo: smtpFrom,
    },
    create: {
      id: 'smtp-gmail-provider',
      name: 'Primary SMTP (Gmail)',
      type: 'smtp',
      host: process.env.SMTP_HOST || 'smtp.gmail.com',
      port: parseInt(process.env.SMTP_PORT || '587', 10),
      encryption: 'tls',
      username: smtpUser,
      encryptedPassword: encPassword,
      fromName: smtpFromName,
      fromEmail: smtpFrom,
      replyTo: smtpFrom,
      isDefault: true,
      isEnabled: true,
    },
  });
  console.log('✅ Email providers seeded');

  // 3. Primary Project (SupportHub)
  const primaryProject = await prisma.project.upsert({
    where: { slug: 'supporthub' },
    update: {
      name: 'SupportHub',
      domain: 'support.subhanh.com',
      supportEmail: 'support@subhan.tech',
      emailProviderId: 'smtp-gmail-provider',
      isDefault: true,
      enabled: true,
    },
    create: {
      id: 'proj-supporthub-main',
      name: 'SupportHub',
      slug: 'supporthub',
      description: 'Primary platform support hub for subhanh.com services and inquiries',
      domain: 'support.subhanh.com',
      supportEmail: 'support@subhan.tech',
      publicKey: 'pk_live_supporthub_primary_9021',
      apiSecret: 'sk_live_supporthub_secret_key_8842',
      brandingColor: '#10b981',
      categories: 'General Support,Technical Issue,Billing & Account,Bug Report,Feature Request',
      notificationEmails: JSON.stringify(['setupg98@gmail.com', 'admin@lootops.me']),
      isDefault: true,
      enabled: true,
      emailProviderId: 'smtp-gmail-provider',
    },
  });
  console.log('✅ Projects seeded (single primary project: SupportHub)');

  // 4. External Admin Mappings (Authorized LootOps Users Only)
  await prisma.externalAdminMapping.upsert({
    where: { email: 'setupg98@gmail.com' },
    update: { role: 'super_admin', isActive: true },
    create: {
      id: 'admin-setupg98-superadmin',
      externalUid: 'lootops-superadmin-setupg98',
      email: 'setupg98@gmail.com',
      name: 'Super Admin',
      role: 'super_admin',
      isActive: true,
    },
  });

  await prisma.externalAdminMapping.upsert({
    where: { email: 'admin@lootops.me' },
    update: { role: 'super_admin', isActive: true },
    create: {
      id: 'admin-subhan-root',
      externalUid: 'lootops-admin-root-01',
      email: 'admin@lootops.me',
      name: 'Subhan H',
      role: 'super_admin',
      isActive: true,
    },
  });
  console.log('✅ Administrators mapped (authorized LootOps users)');

  // 5. Email Templates
  const emailTemplates = [
    {
      eventKey: 'customer_ticket_confirmation',
      name: 'Customer Ticket Confirmation',
      subject: 'We received your support request - {{ticket_id}}',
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
      subject: 'New Support Request - {{ticket_id}}',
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
      bodyText: `New Support Request - {{ticket_id}}\nProject: {{project_name}}\nCustomer: {{customer_name}} <{{customer_email}}>\nSubject: {{ticket_subject}}\nPriority: {{ticket_priority}}\n\nMessage:\n{{message}}\n\nOpen in Dashboard: {{ticket_url}}`,
    },
    {
      eventKey: 'admin_reply',
      name: 'Administrator Reply',
      subject: 'Update on your support request - {{ticket_id}}',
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
      subject: 'Customer replied to {{ticket_id}} - {{ticket_subject}}',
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

  console.log('🚀 SupportHub database seed completed successfully (production ready, zero demo data)!');
}

main()
  .catch((e) => {
    console.error('❌ Error during seeding:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
