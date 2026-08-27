import { z } from 'zod';

const createSlot = z.object({
  body: z.object({
    serviceId: z.string().min(1, 'Service ID is required'),
    date: z.string().min(1, 'Date is required (YYYY-MM-DD)'),
    startTime: z.string().min(1, 'Start time is required (e.g. 10:00 AM)'),
    endTime: z.string().min(1, 'End time is required (e.g. 12:00 PM)'),
    capacity: z.number().int().positive('Capacity must be a positive integer').default(1),
    staffIds: z.array(z.string()).optional(),
    staffId: z.string().optional(),
  }),
});

const updateSlot = z.object({
  body: z.object({
    date: z.string().optional(),
    startTime: z.string().optional(),
    endTime: z.string().optional(),
    capacity: z.number().int().positive().optional(),
    isActive: z.boolean().optional(),
    staffIds: z.array(z.string()).optional(),
    staffId: z.string().optional(),
  }),
});

export const SlotValidation = {
  createSlot,
  updateSlot,
};
