import { z } from 'zod';
import { ServiceStatus } from '@prisma/client';

const createService = z.object({
  body: z.object({
    categoryId: z.string().min(1, 'Category ID is required'),
    name: z.string().min(2, 'Service name must be at least 2 characters'),
    description: z.string().min(10, 'Description must be at least 10 characters'),
    price: z.number().positive('Price must be a positive number'),
    durationMin: z.number().int().positive('Duration must be a positive integer in minutes'),
    status: z.nativeEnum(ServiceStatus).optional(),
    image: z.string().optional(),
    imageUrl: z.string().optional(),
  }),
});

const updateService = z.object({
  body: z.object({
    categoryId: z.string().optional(),
    name: z.string().min(2).optional(),
    description: z.string().min(10).optional(),
    price: z.number().positive().optional(),
    durationMin: z.number().int().positive().optional(),
    status: z.nativeEnum(ServiceStatus).optional(),
    image: z.string().optional(),
    imageUrl: z.string().optional(),
  }),
});

export const ServiceValidation = {
  createService,
  updateService,
};
