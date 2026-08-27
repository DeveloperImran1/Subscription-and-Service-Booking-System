import { z } from 'zod';

const purchaseSubscription = z.object({
  body: z.object({
    subscriptionPlanId: z.string({ required_error: 'Subscription plan ID is required' }),
  }),
});

export const SubscriptionValidation = {
  purchaseSubscription,
};
