import express from 'express';
import { UserRole } from '@prisma/client';
import auth from '../../middlewares/auth';
import validateRequest from '../../middlewares/validateRequest';
import { SlotController } from './slot.controller';
import { SlotValidation } from './slot.validation';

const router = express.Router();

router.get('/', SlotController.getAllSlots);
router.get('/:id', SlotController.getSlotById);

router.post(
  '/',
  auth(UserRole.ADMIN, UserRole.STAFF),
  validateRequest(SlotValidation.createSlot),
  SlotController.createSlot,
);

router.patch(
  '/:id',
  auth(UserRole.ADMIN, UserRole.STAFF),
  validateRequest(SlotValidation.updateSlot),
  SlotController.updateSlot,
);

router.delete(
  '/:id',
  auth(UserRole.ADMIN),
  SlotController.deleteSlot,
);

export const SlotRoutes = router;
