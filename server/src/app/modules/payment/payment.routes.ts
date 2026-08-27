import express from 'express';
import { UserRole } from '@prisma/client';
import auth from '../../middlewares/auth';
import validateRequest from '../../middlewares/validateRequest';
import { PaymentController } from './payment.controller';
import { PaymentValidation } from './payment.validation';

const router = express.Router();

router.post(
  '/process',
  auth(UserRole.CUSTOMER),
  validateRequest(PaymentValidation.processPayment),
  PaymentController.processPayment,
);

router.get(
  '/',
  auth(UserRole.ADMIN),
  PaymentController.getAllPayments,
);

router.get(
  '/my-payments',
  auth(UserRole.CUSTOMER),
  PaymentController.getMyPayments,
);

export const PaymentRoutes = router;
