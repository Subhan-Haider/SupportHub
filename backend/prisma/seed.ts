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
      bodyHtml: `<p>Hello {{customer_name}},</p><p>We’ve received your support request and our team will reply by email.</p><p><strong>Ticket:</strong> {{ticket_id}}<br><strong>Subject:</strong> {{ticket_subject}}</p><p><a href="{{ticket_url}}" style="display:inline-block;background:#059669;color:#fff;padding:11px 18px;border-radius:7px;text-decoration:none;font-weight:600;">Track your request</a></p><p>Thanks,<br>{{company_name}} Support</p>`,
      bodyText: `Hello {{customer_name}},\n\nWe’ve received your support request and our team will reply by email.\n\nTicket: {{ticket_id}}\nSubject: {{ticket_subject}}\n\nTrack your request: {{ticket_url}}\n\nThanks,\n{{company_name}} Support`,
    },
    {
      eventKey: 'admin_ticket_notification',
      name: 'Admin Ticket Notification',
      subject: 'New Support Request - {{ticket_id}}',
      theme: 'minimal_light',
      variables: JSON.stringify(['customer_name', 'customer_email', 'ticket_id', 'ticket_subject', 'ticket_priority', 'project_name', 'message', 'ticket_url']),
      bodyHtml: `<p>A new support request was submitted.</p><p><strong>{{ticket_subject}}</strong><br>Ticket {{ticket_id}} · {{ticket_priority}} priority</p><p>From {{customer_name}} (<a href="mailto:{{customer_email}}">{{customer_email}}</a>)</p><p>{{message}}</p><p><a href="{{ticket_url}}" style="display:inline-block;background:#059669;color:#fff;padding:11px 18px;border-radius:7px;text-decoration:none;font-weight:600;">Open ticket</a></p>`,
      bodyText: `New support request: {{ticket_id}}\n\n{{ticket_subject}} · {{ticket_priority}} priority\nFrom: {{customer_name}} <{{customer_email}}>\n\n{{message}}\n\nOpen ticket: {{ticket_url}}`,
    },
    {
      eventKey: 'admin_reply',
      name: 'Administrator Reply',
      subject: 'Update on your support request - {{ticket_id}}',
      theme: 'minimal_light',
      variables: JSON.stringify(['customer_name', 'ticket_id', 'agent_name', 'message', 'ticket_url', 'company_name']),
      bodyHtml: `<p>Hello {{customer_name}},</p><p>{{agent_name}} replied to ticket <strong>{{ticket_id}}</strong>:</p><p style="padding:14px;background:#f8fafc;border-left:3px solid #059669;">{{message}}</p><p><a href="{{ticket_url}}" style="display:inline-block;background:#059669;color:#fff;padding:11px 18px;border-radius:7px;text-decoration:none;font-weight:600;">View conversation</a></p><p>Thanks,<br>{{agent_name}} · {{company_name}} Support</p>`,
      bodyText: `Hello {{customer_name}},\n\n{{agent_name}} replied to ticket {{ticket_id}}:\n\n{{message}}\n\nView conversation: {{ticket_url}}\n\nThanks,\n{{agent_name}} · {{company_name}} Support`,
    },
    {
      eventKey: 'customer_reply_notification',
      name: 'Customer Reply Notification',
      subject: 'Customer replied to {{ticket_id}} - {{ticket_subject}}',
      theme: 'minimal_light',
      variables: JSON.stringify(['customer_name', 'ticket_id', 'ticket_subject', 'message', 'ticket_url']),
      bodyHtml: `<p>{{customer_name}} replied to ticket <strong>{{ticket_id}}</strong>.</p><p style="padding:14px;background:#f8fafc;border-left:3px solid #059669;">{{message}}</p><p><a href="{{ticket_url}}" style="display:inline-block;background:#059669;color:#fff;padding:11px 18px;border-radius:7px;text-decoration:none;font-weight:600;">Open ticket</a></p>`,
      bodyText: `{{customer_name}} replied to ticket {{ticket_id}}:\n\n{{message}}\n\nOpen ticket: {{ticket_url}}`,
    },
    {
      eventKey: 'ticket_assigned',
      name: 'Ticket Assigned Notification',
      subject: 'Ticket {{ticket_id}} assigned to you',
      theme: 'minimal_light',
      variables: JSON.stringify(['agent_name', 'ticket_id', 'ticket_subject', 'ticket_priority', 'ticket_url']),
      bodyHtml: `<p>Hello {{agent_name}},</p><p>Ticket <strong>{{ticket_id}}</strong> was assigned to you.</p><p>{{ticket_subject}}<br>{{ticket_priority}} priority</p><p><a href="{{ticket_url}}" style="display:inline-block;background:#059669;color:#fff;padding:11px 18px;border-radius:7px;text-decoration:none;font-weight:600;">Open ticket</a></p>`,
      bodyText: `Hello {{agent_name}},\n\nTicket {{ticket_id}} was assigned to you.\n{{ticket_subject}} · {{ticket_priority}} priority\n\nOpen ticket: {{ticket_url}}`,
    },
    {
      eventKey: 'ticket_resolved',
      name: 'Ticket Resolved Notification',
      subject: 'Your ticket {{ticket_id}} has been marked as resolved',
      theme: 'minimal_light',
      variables: JSON.stringify(['customer_name', 'ticket_id', 'ticket_subject', 'company_name', 'ticket_url']),
      bodyHtml: `<p>Hello {{customer_name}},</p><p>Ticket <strong>{{ticket_id}}</strong> ({{ticket_subject}}) has been resolved.</p><p>If you still need help, reply to this email and we’ll reopen your request.</p><p><a href="{{ticket_url}}" style="display:inline-block;background:#059669;color:#fff;padding:11px 18px;border-radius:7px;text-decoration:none;font-weight:600;">View ticket</a></p><p>Thanks,<br>{{company_name}} Support</p>`,
      bodyText: `Hello {{customer_name}},\n\nTicket {{ticket_id}} ({{ticket_subject}}) has been resolved. Reply to this email if you still need help.\n\nView ticket: {{ticket_url}}\n\n{{company_name}} Support`,
    },
    {
      eventKey: 'ticket_closed',
      name: 'Ticket Closed Notification',
      subject: 'Ticket {{ticket_id}} has been closed',
      theme: 'minimal_light',
      variables: JSON.stringify(['customer_name', 'ticket_id', 'company_name']),
      bodyHtml: `<p>Hello {{customer_name}},</p><p>Ticket <strong>{{ticket_id}}</strong> is now closed. Thank you for contacting {{company_name}}.</p>`,
      bodyText: `Hello {{customer_name}},\nYour ticket {{ticket_id}} has now been permanently closed. Thank you for contacting {{company_name}}.`,
    },
    {
      eventKey: 'ticket_reopened',
      name: 'Ticket Reopened Notification',
      subject: 'Ticket {{ticket_id}} has been reopened',
      theme: 'minimal_light',
      variables: JSON.stringify(['customer_name', 'ticket_id', 'ticket_subject', 'ticket_url']),
      bodyHtml: `<p>Hello {{customer_name}},</p><p>Ticket <strong>{{ticket_id}}</strong> has been reopened and our team has been notified.</p><p><a href="{{ticket_url}}" style="color:#059669;font-weight:600;">View ticket</a></p>`,
      bodyText: `Hello {{customer_name}},\nTicket {{ticket_id}} has been reopened.\nView ticket: {{ticket_url}}`,
    },
    {
      eventKey: 'password_reset',
      name: 'Password Reset',
      subject: 'Reset your password for {{company_name}}',
      theme: 'minimal_light',
      variables: JSON.stringify(['customer_name', 'company_name', 'ticket_url']),
      bodyHtml: `<p>Hello,</p><p>Use your authorized LootOps account to reset your administrator password.</p>`,
      bodyText: `Hello,\nPlease use your LootOps identity service to manage or reset your administrator password.`,
    },
    {
      eventKey: 'email_verification',
      name: 'Customer Email Verification Code',
      subject: 'Your SupportHub Verification Code: {{code}}',
      theme: 'minimal_light',
      variables: JSON.stringify(['customer_name', 'ticket_id', 'code', 'ticket_url']),
      bodyHtml: `<p>Hello {{customer_name}},</p><p>Enter this code to view ticket <strong>{{ticket_id}}</strong>:</p><p style="padding:14px 18px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:7px;text-align:center;font-size:26px;letter-spacing:5px;font-weight:700;color:#047857;">{{code}}</p><p>This code expires in 30 minutes. If you didn’t request it, you can ignore this email.</p>`,
      bodyText: `Hello {{customer_name}},\n\nYour verification code for ticket {{ticket_id}} is {{code}}.\n\nThis code expires in 30 minutes. If you didn’t request it, you can ignore this email.`,
    },
    {
      eventKey: 'custom_notification',
      name: 'Custom Notification',
      subject: 'Notification from SupportHub: {{ticket_subject}}',
      theme: 'minimal_light',
      variables: JSON.stringify(['customer_name', 'message', 'company_name']),
      bodyHtml: `<p>Hello {{customer_name}},</p><p>{{message}}</p><p>— {{company_name}} Support</p>`,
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
