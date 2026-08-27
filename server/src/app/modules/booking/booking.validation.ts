import { z } from 'zod';
import { BookingStatus, BookingType } from '@prisma/client';

const createBooking = z.object({
  body: z.object({
    serviceId: z.string({ required_error: 'Service ID is required' }),
    slotId: z.string({ required_error: 'Slot ID is required' }),
    bookingType: z.nativeEnum(BookingType, {
      required_error: 'Booking type is required (SUBSCRIPTION or ONE_TIME)',
    }),
    subscriptionId: z.string().optional(),
  }),
});

const updateBookingStatus = z.object({
  body: z.object({
    status: z.nativeEnum(BookingStatus, {
      required_error: 'Status is required (PENDING, CONFIRMED, COMPLETED, CANCELLED)',
    }),
  }),
});

export const BookingValidation = {
  createBooking,
  updateBookingStatus,
};
