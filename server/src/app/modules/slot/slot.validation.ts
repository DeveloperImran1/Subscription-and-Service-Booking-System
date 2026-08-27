import { z } from 'zod';

const createSlot = z.object({
  body: z.object({
    serviceId: z.string({ required_error: 'Service ID is required' }),
    date: z.string({ required_error: 'Date is required (YYYY-MM-DD)' }),
    startTime: z.string({ required_error: 'Start time is required (e.g. 10:00 AM)' }),
    endTime: z.string({ required_error: 'End time is required (e.g. 12:00 PM)' }),
    capacity: z.number().int().min(1, 'Capacity must be at least 1').default(1),
    staffIds: z.array(z.string()).optional(),
  }),
});

const updateSlot = z.object({
  body: z.object({
    capacity: z.number().int().min(1).optional(),
    isActive: z.boolean().optional(),
    staffIds: z.array(z.string()).optional(),
  }),
});

export const SlotValidation = {
  createSlot,
  updateSlot,
};
