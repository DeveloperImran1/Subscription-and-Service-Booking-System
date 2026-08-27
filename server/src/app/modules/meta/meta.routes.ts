import express from 'express';
import { UserRole } from '@prisma/client';
import auth from '../../middlewares/auth';
import { MetaController } from './meta.controller';

const router = express.Router();

router.get(
  '/',
  auth(UserRole.ADMIN, UserRole.STAFF, UserRole.CUSTOMER),
  MetaController.getDashboardMeta,
);

export const MetaRoutes = router;
