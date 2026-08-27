import express from 'express';
import { AuthRoutes } from '../modules/auth/auth.routes';
import { UserRoutes } from '../modules/user/user.routes';
import { CategoryRoutes } from '../modules/category/category.routes';
import { ServiceRoutes } from '../modules/service/service.routes';
import { PlanRoutes } from '../modules/plan/plan.routes';
import { SubscriptionRoutes } from '../modules/subscription/subscription.routes';
import { SlotRoutes } from '../modules/slot/slot.routes';
import { BookingRoutes } from '../modules/booking/booking.routes';
import { PaymentRoutes } from '../modules/payment/payment.routes';
import { ActivityRoutes } from '../modules/activity/activity.routes';
import { MetaRoutes } from '../modules/meta/meta.routes';

const router = express.Router();

const moduleRoutes = [
  { path: '/auth', route: AuthRoutes },
  { path: '/users', route: UserRoutes },
  { path: '/categories', route: CategoryRoutes },
  { path: '/services', route: ServiceRoutes },
  { path: '/plans', route: PlanRoutes },
  { path: '/subscriptions', route: SubscriptionRoutes },
  { path: '/slots', route: SlotRoutes },
  { path: '/bookings', route: BookingRoutes },
  { path: '/payments', route: PaymentRoutes },
  { path: '/activities', route: ActivityRoutes },
  { path: '/activity-logs', route: ActivityRoutes },
  { path: '/logs', route: ActivityRoutes },
  { path: '/meta', route: MetaRoutes },
];

moduleRoutes.forEach((route) => router.use(route.path, route.route));

export default router;
