import express from 'express';
import { UserRole } from '@prisma/client';
import auth from '../../middlewares/auth';
import validateRequest from '../../middlewares/validateRequest';
import { ServiceController } from './service.controller';
import { ServiceValidation } from './service.validation';

const router = express.Router();

router.get('/', ServiceController.getAllServices);
router.get('/:id', ServiceController.getServiceById);

router.post(
  '/',
  auth(UserRole.ADMIN, UserRole.STAFF),
  validateRequest(ServiceValidation.createService),
  ServiceController.createService,
);

router.patch(
  '/:id',
  auth(UserRole.ADMIN, UserRole.STAFF),
  validateRequest(ServiceValidation.updateService),
  ServiceController.updateService,
);

router.delete(
  '/:id',
  auth(UserRole.ADMIN),
  ServiceController.deleteService,
);

export const ServiceRoutes = router;
