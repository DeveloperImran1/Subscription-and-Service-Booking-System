import express, { Application, Request, Response } from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import morgan from 'morgan';
import httpStatus from 'http-status';
import routes from './app/routes';
import globalErrorHandler from './app/middlewares/globalErrorHandler';
import { globalLimiter } from './app/middlewares/rateLimiter';
import config from './config';

const app: Application = express();

// Middlewares
app.use(
  cors({
    origin: [config.frontend_url, 'http://localhost:3000', 'http://127.0.0.1:3000'],
    credentials: true,
  }),
);

app.use(cookieParser());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(morgan('dev'));
app.use(globalLimiter);

// Root Welcome endpoint
app.get('/', (_req: Request, res: Response) => {
  res.status(httpStatus.OK).json({
    success: true,
    message: 'Welcome to Subscription & Service Booking System API Engine!',
    status: 'ACTIVE',
    version: '1.0.0',
    api_base: '/api/v1',
    health: '/health',
    timestamp: new Date().toISOString(),
  });
});

// Health check endpoint
app.get('/health', (_req: Request, res: Response) => {
  res.status(httpStatus.OK).json({
    success: true,
    message: 'Subscription & Service Booking API Server is healthy and running!',
    timestamp: new Date().toISOString(),
  });
});

// API Routes
app.use('/api/v1', routes);

// Global Error Handler
app.use(globalErrorHandler);

// 404 Handler
app.use((req: Request, res: Response) => {
  res.status(httpStatus.NOT_FOUND).json({
    success: false,
    message: 'API Route Not Found!',
    errorDetails: {
      path: req.originalUrl,
      method: req.method,
    },
  });
});

export default app;
