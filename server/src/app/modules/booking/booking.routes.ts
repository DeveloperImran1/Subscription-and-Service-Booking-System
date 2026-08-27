import express from 'express';
import { UserRole } from '@prisma/client';
import auth from '../../middlewares/auth';
import validateRequest from '../../middlewares/validateRequest';
import { BookingController } from './booking.controller';
import { BookingValidation } from './booking.validation';

const router = express.Router();

router.post(
  '/',
  auth(UserRole.CUSTOMER),
  validateRequest(BookingValidation.createBooking),
  BookingController.createBooking,
);

router.get(
  '/my-bookings',
  auth(UserRole.CUSTOMER, UserRole.ADMIN, UserRole.STAFF),
  BookingController.getMyBookings,
);

router.get(
  '/',
  auth(UserRole.ADMIN, UserRole.STAFF, UserRole.CUSTOMER),
  BookingController.getAllBookings,
);

router.get(
  '/:id',
  auth(UserRole.ADMIN, UserRole.STAFF, UserRole.CUSTOMER),
  BookingController.getBookingById,
);

router.post(
  '/:id/cancel',
  auth(UserRole.ADMIN, UserRole.STAFF, UserRole.CUSTOMER),
  BookingController.cancelBooking,
);

router.patch(
  '/:id/cancel',
  auth(UserRole.ADMIN, UserRole.STAFF, UserRole.CUSTOMER),
  BookingController.cancelBooking,
);

router.patch(
  '/:id/status',
  auth(UserRole.ADMIN, UserRole.STAFF),
  validateRequest(BookingValidation.updateBookingStatus),
  BookingController.updateBookingStatus,
);

export const BookingRoutes = router;
