import { z } from 'zod';

const createPlan = z.object({
  body: z.object({
    name: z.string().min(2, 'Plan name must be at least 2 characters'),
    description: z.string().min(10, 'Description must be at least 10 characters'),
    price: z.number().positive('Price must be a positive number'),
    durationDays: z.number().int().positive('Duration must be a positive integer in days'),
    serviceCredits: z.number().int().positive('Service credits must be a positive integer'),
    serviceIds: z.array(z.string()).min(1, 'At least one service must be included in the plan'),
    isActive: z.boolean().optional(),
  }),
});

const updatePlan = z.object({
  body: z.object({
    name: z.string().min(2).optional(),
    description: z.string().min(10).optional(),
    price: z.number().positive().optional(),
    durationDays: z.number().int().positive().optional(),
    serviceCredits: z.number().int().positive().optional(),
    serviceIds: z.array(z.string()).optional(),
    isActive: z.boolean().optional(),
  }),
});

export const PlanValidation = {
  createPlan,
  updatePlan,
};
