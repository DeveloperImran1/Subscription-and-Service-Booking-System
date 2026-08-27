import { Server } from 'http';
import app from './app';
import config from './config';
import logger from './lib/logger';
import prisma from './shared/prisma';

let server: Server;

async function bootstrap() {
  try {
    // Verify database connection
    await prisma.$connect();
    logger.info('🐘 Connected to PostgreSQL Database successfully!');

    server = app.listen(config.port, () => {
      logger.info(`🚀 Server running in ${config.env} mode on http://localhost:${config.port}`);
      logger.info(`📡 API Base URL: http://localhost:${config.port}/api/v1`);
    });
  } catch (error) {
    logger.error('❌ Failed to connect database or start server:', error);
    process.exit(1);
  }

  const exitHandler = () => {
    if (server) {
      server.close(() => {
        logger.info('Server closed');
      });
    }
    process.exit(1);
  };

  const unexpectedErrorHandler = (error: unknown) => {
    logger.error('Unexpected Error:', error);
    exitHandler();
  };

  process.on('uncaughtException', unexpectedErrorHandler);
  process.on('unhandledRejection', unexpectedErrorHandler);

  process.on('SIGTERM', () => {
    logger.info('SIGTERM received');
    if (server) {
      server.close();
    }
  });
}

bootstrap();
