import { z } from 'zod';

const processPayment = z.object({
  body: z.object({
    bookingId: z.string({ required_error: 'Booking ID is required' }),
    paymentMethod: z.string().optional().default('MOCK_CREDIT_CARD'),
  }),
});

export const PaymentValidation = {
  processPayment,
};
