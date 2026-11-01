import { prisma } from '../src/database/client';
import { encrypt } from '../src/utils/crypto';
import { env } from '../src/config/env';

async function syncSmtp() {
  console.log('Syncing .env SMTP settings into database...');
  console.log('Host:', env.SMTP_HOST);
  console.log('Port:', env.SMTP_PORT);
  console.log('User:', env.SMTP_USER);
  console.log('From:', env.SMTP_FROM_EMAIL);
  console.log('Pass length:', env.SMTP_PASSWORD ? env.SMTP_PASSWORD.length : 0);

  if (!env.SMTP_PASSWORD) {
    throw new Error('SMTP_PASSWORD or SMTP_PASS is empty in env');
  }

  const encPass = encrypt(env.SMTP_PASSWORD);

  // Set mock to non-default
  await prisma.emailProvider.updateMany({
    where: { id: 'default-mock-provider' },
    data: { isDefault: false },
  });

  const updated = await prisma.emailProvider.upsert({
    where: { id: 'smtp-gmail-provider' },
    update: {
      name: 'Primary SMTP (Gmail)',
      type: 'smtp',
      host: env.SMTP_HOST,
      port: env.SMTP_PORT,
      username: env.SMTP_USER,
      encryptedPassword: encPass,
      encryption: env.SMTP_SECURE ? 'ssl' : 'tls',
      fromEmail: env.SMTP_FROM_EMAIL,
      fromName: env.SMTP_FROM_NAME,
      replyTo: env.SMTP_FROM_EMAIL,
      isDefault: true,
      isEnabled: true,
    },
    create: {
      id: 'smtp-gmail-provider',
      name: 'Primary SMTP (Gmail)',
      type: 'smtp',
      host: env.SMTP_HOST,
      port: env.SMTP_PORT,
      username: env.SMTP_USER,
      encryptedPassword: encPass,
      encryption: env.SMTP_SECURE ? 'ssl' : 'tls',
      fromEmail: env.SMTP_FROM_EMAIL,
      fromName: env.SMTP_FROM_NAME,
      replyTo: env.SMTP_FROM_EMAIL,
      isDefault: true,
      isEnabled: true,
    },
  });

  console.log('✅ Successfully updated database email provider:', updated.name, 'isDefault:', updated.isDefault, 'isEnabled:', updated.isEnabled);
}

syncSmtp()
  .then(() => process.exit(0))
  .catch((e) => {
    console.error('Sync failed:', e);
    process.exit(1);
  });

