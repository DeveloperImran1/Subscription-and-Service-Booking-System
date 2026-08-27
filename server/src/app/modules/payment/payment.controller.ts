import { Request, Response } from 'express';
import httpStatus from 'http-status';
import catchAsync from '../../../shared/catchAsync';
import sendResponse from '../../../shared/sendResponse';
import pick from '../../../helpers/pick';
import { PaymentService } from './payment.service';

const processPayment = catchAsync(async (req: Request, res: Response) => {
  const customerId = req.user!.id;
  const { bookingId, paymentMethod } = req.body;
  const result = await PaymentService.processPayment(bookingId, customerId, paymentMethod);

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: result.message,
    data: result.payment,
  });
});

const getAllPayments = catchAsync(async (req: Request, res: Response) => {
  const filters = pick(req.query, ['status', 'page', 'limit', 'sortBy', 'sortOrder']);
  const result = await PaymentService.getAllPayments(filters as any);

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: 'Payments retrieved successfully!',
    meta: result.meta,
    data: result.data,
  });
});

const getMyPayments = catchAsync(async (req: Request, res: Response) => {
  const customerId = req.user!.id;
  const result = await PaymentService.getCustomerPayments(customerId);

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: 'Customer payments retrieved successfully!',
    data: result,
  });
});

export const PaymentController = {
  processPayment,
  getAllPayments,
  getMyPayments,
};
