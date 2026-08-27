import { z } from 'zod';

const createSubscription = z.object({
  body: z.object({
    subscriptionPlanId: z.string().min(1, 'Subscription plan ID is required'),
  }),
});

export const SubscriptionValidation = {
  createSubscription,
  purchaseSubscription: createSubscription,
};
