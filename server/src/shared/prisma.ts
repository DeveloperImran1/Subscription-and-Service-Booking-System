import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '@prisma/client';
import { Pool } from 'pg';
import logger from '../lib/logger';

const connectionString = process.env.DATABASE_URL || 'postgresql://postgres:password123@localhost:5433/subscription_booking_db';

const pool = new Pool({
  connectionString,
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 30000,
});

const adapter = new PrismaPg(pool);

const prisma = new PrismaClient({
  adapter,
  log: [
    { emit: 'event', level: 'query' },
    { emit: 'event', level: 'error' },
    { emit: 'event', level: 'warn' },
  ],
});

prisma.$on('query' as never, (e: { duration: number; query: string; params: string }) => {
  if (e.duration > 150) {
    logger.warn(`⚠️ Slow query detected (${e.duration}ms): ${e.query}`);
  }
});

export default prisma;
