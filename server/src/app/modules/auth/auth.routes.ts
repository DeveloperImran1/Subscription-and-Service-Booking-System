import express from 'express';
import { UserRole } from '@prisma/client';
import auth from '../../middlewares/auth';
import { authLimiter } from '../../middlewares/rateLimiter';
import validateRequest from '../../middlewares/validateRequest';
import { AuthController } from './auth.controller';
import { AuthValidation } from './auth.validation';

const router = express.Router();

router.post(
  '/register',
  validateRequest(AuthValidation.register),
  AuthController.registerUser,
);

router.post(
  '/login',
  authLimiter,
  validateRequest(AuthValidation.login),
  AuthController.loginUser,
);

router.post(
  '/refresh-token',
  AuthController.refreshToken,
);

router.get(
  '/me',
  auth(UserRole.ADMIN, UserRole.STAFF, UserRole.CUSTOMER),
  AuthController.getMe,
);

router.post(
  '/logout',
  AuthController.logout,
);

export const AuthRoutes = router;
