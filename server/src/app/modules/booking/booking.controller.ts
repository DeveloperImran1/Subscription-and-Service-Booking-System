import { Request, Response } from 'express';
import httpStatus from 'http-status';
import catchAsync from '../../../shared/catchAsync';
import sendResponse from '../../../shared/sendResponse';
import pick from '../../../helpers/pick';
import { BookingService } from './booking.service';

const createBooking = catchAsync(async (req: Request, res: Response) => {
  const customerId = req.user!.id;
  const result = await BookingService.createBooking(customerId, req.body);

  sendResponse(res, {
    statusCode: httpStatus.CREATED,
    success: true,
    message: 'Booking created successfully!',
    data: result,
  });
});

const cancelBooking = catchAsync(async (req: Request, res: Response) => {
  const { id } = req.params;
  const userId = req.user!.id;
  const userRole = req.user!.role;
  const result = await BookingService.cancelBooking(String(id), userId, userRole);

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: 'Booking cancelled successfully! Slot capacity and service credits/payments restored.',
    data: result,
  });
});

const updateBookingStatus = catchAsync(async (req: Request, res: Response) => {
  const { id } = req.params;
  const { status } = req.body;
  const userId = req.user!.id;
  const result = await BookingService.updateBookingStatus(String(id), status, userId);

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: 'Booking status updated successfully!',
    data: result,
  });
});

const getMyBookings = catchAsync(async (req: Request, res: Response) => {
  const userId = req.user!.id;
  const filters = { customerId: userId, limit: 100, sortBy: 'createdAt', sortOrder: 'desc' };
  const result = await BookingService.getAllBookings(filters as any);

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: 'My bookings retrieved successfully!',
    meta: result.meta,
    data: result.data,
  });
});

const getAllBookings = catchAsync(async (req: Request, res: Response) => {
  const userRole = req.user!.role;
  const userId = req.user!.id;

  const filters = pick(req.query, [
    'customerId',
    'serviceId',
    'status',
    'bookingType',
    'searchTerm',
    'page',
    'limit',
    'sortBy',
    'sortOrder',
  ]);

  // If customer, only show customer's own bookings
  if (userRole === 'CUSTOMER') {
    filters.customerId = userId;
  }

  const result = await BookingService.getAllBookings(filters as any);

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: 'Bookings retrieved successfully!',
    meta: result.meta,
    data: result.data,
  });
});

const getBookingById = catchAsync(async (req: Request, res: Response) => {
  const { id } = req.params;
  const result = await BookingService.getBookingById(String(id));

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: 'Booking retrieved successfully!',
    data: result,
  });
});

export const BookingController = {
  createBooking,
  cancelBooking,
  updateBookingStatus,
  getMyBookings,
  getAllBookings,
  getBookingById,
};
