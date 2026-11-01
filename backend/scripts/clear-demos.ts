import { prisma } from '../src/database/client';

async function clearDemos() {
  console.log('🧹 Clearing all demo data from database...');

  // 1. Delete all ticket-related demo data
  await prisma.ticketAttachment.deleteMany({});
  console.log('Cleared ticket attachments');

  await prisma.ticketTag.deleteMany({});
  console.log('Cleared ticket tags');

  await prisma.ticketMessage.deleteMany({});
  console.log('Cleared ticket messages');

  await prisma.ticketAssignment.deleteMany({});
  console.log('Cleared ticket assignments');

  await prisma.customerVerification.deleteMany({});
  console.log('Cleared customer verifications');

  await prisma.customerSatisfaction.deleteMany({});
  console.log('Cleared customer satisfaction ratings');

  await prisma.emailLog.deleteMany({});
  console.log('Cleared email logs');

  await prisma.emailWebhookEvent.deleteMany({});
  console.log('Cleared webhook events');

  await prisma.ticket.deleteMany({});
  console.log('Cleared all tickets');

  // 2. Delete all demo customers
  await prisma.customer.deleteMany({});
  console.log('Cleared all customers');

  // 3. Clear demo activity logs
  await prisma.activityLog.deleteMany({});
  console.log('Cleared activity logs');

  // 4. Remove demo projects (LootDrop and SmartFill), keep only SupportHub
  await prisma.projectMember.deleteMany({
    where: {
      projectId: { not: 'proj-supporthub-main' },
    },
  });

  await prisma.projectApiKey.deleteMany({
    where: {
      projectId: { not: 'proj-supporthub-main' },
    },
  });

  await prisma.automationRule.deleteMany({
    where: {
      projectId: { not: 'proj-supporthub-main' },
    },
  });

  await prisma.cannedResponse.deleteMany({
    where: {
      projectId: { not: 'proj-supporthub-main' },
    },
  });

  await prisma.project.deleteMany({
    where: {
      id: { not: 'proj-supporthub-main' },
    },
  });
  console.log('Cleared demo projects (retained only primary SupportHub project)');

  // 5. Ensure SupportHub project has correct production settings
  await prisma.project.update({
    where: { id: 'proj-supporthub-main' },
    data: {
      name: 'SupportHub',
      slug: 'supporthub',
      description: 'Customer Support and Contact Management Platform',
      domain: 'support.subhanh.com',
      supportEmail: 'support@subhan.tech',
      emailProviderId: 'smtp-gmail-provider',
      isDefault: true,
      enabled: true,
    },
  });

  // 6. Remove demo staff (Sarah Jenkins / demo agents), retain superadmin
  await prisma.externalAdminMapping.deleteMany({
    where: {
      email: { not: 'setupg98@gmail.com' },
    },
  });
  console.log('Cleared demo staff members (retained setupg98@gmail.com)');

  // 7. Remove mock email provider, retain real Gmail SMTP
  await prisma.emailProvider.deleteMany({
    where: { id: 'default-mock-provider' },
  });
  await prisma.emailProvider.updateMany({
    where: { id: 'smtp-gmail-provider' },
    data: { isDefault: true, isEnabled: true },
  });
  console.log('Cleared mock email provider (retained primary Gmail SMTP)');

  // 8. Vacuum SQLite database to remove any residual data
  try {
    await prisma.$executeRawUnsafe('VACUUM;');
    console.log('SQLite database vacuumed successfully');
  } catch (err) {
    // ignore if not supported
  }

  console.log('✨ All demo data successfully removed!');
}

clearDemos()
  .then(() => process.exit(0))
  .catch((e) => {
    console.error('Failed to clear demos:', e);
    process.exit(1);
  });
