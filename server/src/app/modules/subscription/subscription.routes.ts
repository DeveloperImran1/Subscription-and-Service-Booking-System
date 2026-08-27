import express from 'express';
import { UserRole } from '@prisma/client';
import auth from '../../middlewares/auth';
import validateRequest from '../../middlewares/validateRequest';
import { SubscriptionController } from './subscription.controller';
import { SubscriptionValidation } from './subscription.validation';

const router = express.Router();

router.post(
  '/purchase',
  auth(UserRole.CUSTOMER),
  validateRequest(SubscriptionValidation.purchaseSubscription),
  SubscriptionController.purchaseSubscription,
);

router.get(
  '/my-subscriptions',
  auth(UserRole.CUSTOMER),
  SubscriptionController.getMySubscriptions,
);

router.get(
  '/my-active-subscription',
  auth(UserRole.CUSTOMER),
  SubscriptionController.getMyActiveSubscription,
);

router.get(
  '/',
  auth(UserRole.ADMIN),
  SubscriptionController.getAllSubscriptions,
);

export const SubscriptionRoutes = router;
