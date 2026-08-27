import { z } from 'zod';
import { BookingType, BookingStatus } from '@prisma/client';

const createBooking = z.object({
  body: z.object({
    serviceId: z.string().min(1, 'Service ID is required'),
    slotId: z.string().min(1, 'Slot ID is required'),
    bookingType: z.nativeEnum(BookingType),
    userSubscriptionId: z.string().optional(),
    subscriptionId: z.string().optional(),
    customerNote: z.string().optional(),
  }),
});

const updateBookingStatus = z.object({
  body: z.object({
    status: z.nativeEnum(BookingStatus),
  }),
});

export const BookingValidation = {
  createBooking,
  updateBookingStatus,
};
