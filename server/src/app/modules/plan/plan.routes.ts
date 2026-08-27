import express from 'express';
import { UserRole } from '@prisma/client';
import auth from '../../middlewares/auth';
import validateRequest from '../../middlewares/validateRequest';
import { PlanController } from './plan.controller';
import { PlanValidation } from './plan.validation';

const router = express.Router();

router.get('/', PlanController.getAllPlans);
router.get('/:id', PlanController.getPlanById);

router.post(
  '/',
  auth(UserRole.ADMIN),
  validateRequest(PlanValidation.createPlan),
  PlanController.createPlan,
);

router.patch(
  '/:id',
  auth(UserRole.ADMIN),
  validateRequest(PlanValidation.updatePlan),
  PlanController.updatePlan,
);

router.delete(
  '/:id',
  auth(UserRole.ADMIN),
  PlanController.deletePlan,
);

export const PlanRoutes = router;
