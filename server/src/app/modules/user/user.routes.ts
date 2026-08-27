import express from 'express';
import { UserRole } from '@prisma/client';
import auth from '../../middlewares/auth';
import validateRequest from '../../middlewares/validateRequest';
import { UserController } from './user.controller';
import { UserValidation } from './user.validation';

const router = express.Router();

router.get(
  '/',
  auth(UserRole.ADMIN),
  UserController.getAllUsers,
);

router.get(
  '/staffs',
  auth(UserRole.ADMIN, UserRole.STAFF),
  UserController.getStaffMembers,
);

router.post(
  '/create-staff',
  auth(UserRole.ADMIN),
  validateRequest(UserValidation.createStaff),
  UserController.createStaff,
);

router.patch(
  '/:id/status',
  auth(UserRole.ADMIN),
  validateRequest(UserValidation.updateStatus),
  UserController.updateUserStatus,
);

router.patch(
  '/profile',
  auth(UserRole.ADMIN, UserRole.STAFF, UserRole.CUSTOMER),
  validateRequest(UserValidation.updateProfile),
  UserController.updateProfile,
);

export const UserRoutes = router;
