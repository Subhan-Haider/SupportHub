import dotenv from 'dotenv';
import path from 'path';

const cloudPort = process.env.PORT;
dotenv.config({ path: path.join(__dirname, '../../.env.local') });
dotenv.config({ path: path.join(__dirname, '../../.env') });
if (cloudPort) {
  process.env.PORT = cloudPort;
}

export const env = {
  MAILHUB_API_KEY: process.env.MAILHUB_API_KEY?.trim() || '',
  PORT: process.env.PORT ? parseInt(process.env.PORT, 10) : 4000,
  NODE_ENV: process.env.NODE_ENV || 'development',
  DATABASE_URL: process.env.DATABASE_URL || 'file:./dev.db',
  APP_URL: process.env.APP_URL || 'https://support.subhanh.com',
  API_URL: process.env.API_URL || 'https://support.subhanh.com/api',
  FRONTEND_URL: process.env.FRONTEND_URL || 'http://localhost:5173',

  // Authentication API Integration
  AUTH_API_URL: process.env.AUTH_API_URL || 'https://server.lootops.me',
  ADMIN_ALLOWED_ROLES: (process.env.ADMIN_ALLOWED_ROLES || 'admin,superadmin,owner,support')
    .split(',')
    .map((r) => r.trim().toLowerCase()),
  INITIAL_SUPERADMIN_EMAIL: process.env.INITIAL_SUPERADMIN_EMAIL || 'admin@lootops.me',

  // Secrets
  SESSION_SECRET: process.env.SESSION_SECRET || 'supporthub_super_secure_session_secret_32_characters_min',
  ENCRYPTION_KEY: process.env.ENCRYPTION_KEY || '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef',

  // JWT
  JWT_ISSUER: process.env.JWT_ISSUER || 'lootops.me',
  JWT_AUDIENCE: process.env.JWT_AUDIENCE || 'supporthub',

  // SMTP Defaults
  SMTP_ENABLED: process.env.SMTP_ENABLED === 'true' || process.env.SMTP_ENABLED === '1',
  SMTP_HOST: process.env.SMTP_HOST || 'smtp.gmail.com',
  SMTP_PORT: parseInt(process.env.SMTP_PORT || '587', 10),
  SMTP_USER: process.env.SMTP_USER || '',
  SMTP_PASS: process.env.SMTP_PASS || process.env.SMTP_PASSWORD || '',
  SMTP_PASSWORD: process.env.SMTP_PASS || process.env.SMTP_PASSWORD || '',
  SMTP_SECURE: process.env.SMTP_SECURE === 'true' || process.env.SMTP_SECURE === '1' || process.env.SMTP_PORT === '465',
  SMTP_FROM_EMAIL: process.env.SMTP_FROM || process.env.SMTP_FROM_EMAIL || 'support@subhan.tech',
  SMTP_FROM_NAME: (process.env.SMTP_FROM_NAME || 'SupportHub').replace(/"/g, ''),

  // Upload limits
  MAX_FILE_SIZE: parseInt(process.env.MAX_FILE_SIZE || '15728640', 10), // 15MB
  MAX_FILES_COUNT: parseInt(process.env.MAX_FILES_COUNT || '5', 10),
  UPLOAD_DIR: process.env.UPLOAD_DIR || path.join(__dirname, '../../uploads'),
};

