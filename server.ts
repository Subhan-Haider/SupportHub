// SupportHub - Custom Server Script (TypeScript)
// Complies with Cloud-Backend / PaaS port requirements to avoid 502 Bad Gateway

import { app } from './backend/src/app';
import { env } from './backend/src/config/env';
import { logger } from './backend/src/utils/logger';
import { prisma } from './backend/src/database/client';

async function bootstrap() {
  try {
    await prisma.$connect();
    logger.info('Connected to database successfully.');

    // Must listen on process.env.PORT to avoid 502 Bad Gateway error
    const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : (env.PORT || 4000);
    const HOST = process.env.HOST || '0.0.0.0';

    const server = app.listen(PORT, HOST, () => {
      logger.info(`🚀 SupportHub Unified Server listening on http://${HOST === '0.0.0.0' ? 'localhost' : HOST}:${PORT}`);
      logger.info(`🌐 Web Application: http://${HOST === '0.0.0.0' ? 'localhost' : HOST}:${PORT}/`);
      logger.info(`🛡️ Admin Dashboard: http://${HOST === '0.0.0.0' ? 'localhost' : HOST}:${PORT}/admin`);
      logger.info(`⚡ API Base: http://${HOST === '0.0.0.0' ? 'localhost' : HOST}:${PORT}/api/v1`);
      logger.info(`❤️ Health check: http://${HOST === '0.0.0.0' ? 'localhost' : HOST}:${PORT}/api/health`);
    });

    const shutdown = async () => {
      logger.info('Shutting down SupportHub server...');
      server.close(async () => {
        await prisma.$disconnect();
        logger.info('Server gracefully closed.');
        process.exit(0);
      });
    };

    process.on('SIGINT', shutdown);
    process.on('SIGTERM', shutdown);
  } catch (error: any) {
    logger.error('Failed to start server:', error);
    process.exit(1);
  }
}

bootstrap();

