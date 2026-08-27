import express from 'express';
import { UserRole } from '@prisma/client';
import auth from '../../middlewares/auth';
import { ActivityController } from './activity.controller';

const router = express.Router();

router.get(
  '/',
  auth(UserRole.ADMIN),
  ActivityController.getAllActivityLogs,
);

router.get(
  '/recent',
  auth(UserRole.ADMIN, UserRole.STAFF),
  ActivityController.getRecentActivities,
);

export const ActivityRoutes = router;
