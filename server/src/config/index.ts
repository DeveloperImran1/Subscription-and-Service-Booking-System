import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.join(process.cwd(), '.env') });

export default {
  env: process.env.NODE_ENV || 'development',
  port: process.env.PORT || 5000,
  database_url: process.env.DATABASE_URL,
  jwt: {
    secret: process.env.JWT_SECRET || 'default_jwt_secret_key_ultra_secure',
    refresh_secret: process.env.REFRESH_TOKEN_SECRET || 'default_refresh_token_secret_key',
    expires_in: process.env.EXPIRES_IN || '7d',
    refresh_expires_in: process.env.REFRESH_TOKEN_EXPIRES_IN || '90d',
  },
  frontend_url: process.env.FRONTEND_URL || 'http://localhost:3000',
  backend_url: process.env.BACKEND_URL || 'http://localhost:5000/api/v1',
  salt_round: Number(process.env.SALT_ROUND) || 10,
  super_admin: {
    email: process.env.SUPER_ADMIN_EMAIL || 'admin@system.com',
    password: process.env.SUPER_ADMIN_PASSWORD || 'admin1234',
  },
};
