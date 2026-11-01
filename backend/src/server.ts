import { app } from './app';
import { env } from './config/env';
import { logger } from './utils/logger';
import { prisma } from './database/client';

async function bootstrap() {
  try {
    // Test DB connection
    await prisma.$connect();
    logger.info('Connected to database successfully.');

    const server = app.listen(env.PORT, () => {
      logger.info(`🚀 SupportHub Unified Server listening on http://localhost:${env.PORT}`);
      logger.info(`🌐 Web Application: http://localhost:${env.PORT}/`);
      logger.info(`🛡️ Admin Dashboard: http://localhost:${env.PORT}/admin`);
      logger.info(`⚡ API Base: http://localhost:${env.PORT}/api/v1`);
      logger.info(`❤️ Health check: http://localhost:${env.PORT}/api/health`);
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

