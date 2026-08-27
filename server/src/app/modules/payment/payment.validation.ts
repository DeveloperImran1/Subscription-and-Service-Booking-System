import { z } from 'zod';

const createPayment = z.object({
  body: z.object({
    bookingId: z.string().min(1, 'Booking ID is required'),
    paymentMethod: z.string().optional().default('CREDIT_CARD'),
  }),
});

export const PaymentValidation = {
  createPayment,
  processPayment: createPayment,
};
