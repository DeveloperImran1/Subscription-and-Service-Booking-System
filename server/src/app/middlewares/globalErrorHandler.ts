import type { NextFunction, Request, Response } from 'express';
import { ZodError } from 'zod';
import {
  PrismaClientValidationError,
  PrismaClientKnownRequestError,
  PrismaClientUnknownRequestError,
} from '@prisma/client/runtime/client';

import ApiError from '../errors/ApiError';
import handleZodError from '../errors/handleZodError';
import handlePrismaValidationError from '../errors/prismaErrorParser';
import logger from '../../lib/logger';

const sanitizeSensitiveData = (data: unknown): unknown => {
  const sensitiveFields = [
    'password',
    'oldPassword',
    'newPassword',
    'confirmPassword',
    'token',
    'accessToken',
    'refreshToken',
    'authorization',
  ];
  if (!data || typeof data !== 'object') return data;

  const clone = { ...(data as Record<string, unknown>) };

  Object.keys(clone).forEach((key) => {
    if (sensitiveFields.some((field) => key.toLowerCase().includes(field.toLowerCase()))) {
      clone[key] = '[REDACTED]';
    }
  });

  return clone;
};

const globalErrorHandler = (
  err: any, // eslint-disable-line @typescript-eslint/no-explicit-any
  req: Request,
  res: Response,
  _next: NextFunction, // eslint-disable-line @typescript-eslint/no-unused-vars
) => {
  logger.error(`[${req.method}] ${req.path} Error: ${err.message}`, {
    body: sanitizeSensitiveData(req.body),
    query: sanitizeSensitiveData(req.query),
    params: sanitizeSensitiveData(req.params),
  });

  let statusCode = 500;
  let message = 'Something went wrong!';
  let errorDetails: Record<string, unknown> | null = {};

  if (err instanceof ZodError) {
    const simplifiedError = handleZodError(err);
    statusCode = simplifiedError.statusCode;
    message = simplifiedError.message;
    errorDetails = simplifiedError.errorDetails;
  } else if (err instanceof PrismaClientValidationError) {
    const prismaError = handlePrismaValidationError(err);
    statusCode = prismaError.statusCode;
    message = prismaError.message;
    errorDetails = prismaError.errorDetails;
  } else if (err instanceof PrismaClientKnownRequestError) {
    switch (err.code) {
      case 'P2002': {
        const fields = Array.isArray(err.meta?.target)
          ? err.meta.target
          : ['field'];
        const modelName = (err.meta?.modelName as string) || 'Record';
        statusCode = 409;
        message = `${modelName} with this ${fields.join(', ')} already exists!`;
        errorDetails = { code: err.code, fields };
        break;
      }
      case 'P2003': {
        statusCode = 400;
        message = `Related record not found in database!`;
        errorDetails = { code: err.code, field: err.meta?.field_name };
        break;
      }
      case 'P2025': {
        const modelName = (err.meta?.modelName as string) || 'Record';
        statusCode = 404;
        message = `${modelName} not found!`;
        errorDetails = { code: err.code };
        break;
      }
      default: {
        statusCode = 400;
        message = 'Database operation error';
        errorDetails = { code: err.code, meta: err.meta };
        break;
      }
    }
  } else if (err instanceof PrismaClientUnknownRequestError) {
    statusCode = 500;
    message = 'Unknown database error occurred';
    errorDetails = { message: err.message };
  } else if (err instanceof ApiError) {
    statusCode = err.statusCode;
    message = err.message;
    errorDetails = { stack: process.env.NODE_ENV === 'development' ? err.stack : undefined };
  } else if (err instanceof Error) {
    statusCode = 500;
    message = err.message;
    errorDetails = { stack: process.env.NODE_ENV === 'development' ? err.stack : undefined };
  }

  res.status(statusCode).json({
    success: false,
    statusCode,
    message,
    errorDetails: process.env.NODE_ENV === 'production' && statusCode === 500 ? null : errorDetails,
  });
};

export default globalErrorHandler;
