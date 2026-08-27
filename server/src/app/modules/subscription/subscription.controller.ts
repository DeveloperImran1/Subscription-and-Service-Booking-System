import { Request, Response } from 'express';
import httpStatus from 'http-status';
import catchAsync from '../../../shared/catchAsync';
import sendResponse from '../../../shared/sendResponse';
import pick from '../../../helpers/pick';
import { SubscriptionService } from './subscription.service';

const purchaseSubscription = catchAsync(async (req: Request, res: Response) => {
  const customerId = req.user!.id;
  const { subscriptionPlanId } = req.body;
  const result = await SubscriptionService.purchaseSubscription(customerId, subscriptionPlanId);

  sendResponse(res, {
    statusCode: httpStatus.CREATED,
    success: true,
    message: 'Subscription purchased successfully!',
    data: result,
  });
});

const getMySubscriptions = catchAsync(async (req: Request, res: Response) => {
  const customerId = req.user!.id;
  const result = await SubscriptionService.getCustomerSubscriptions(customerId);

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: 'Subscriptions retrieved successfully!',
    data: result,
  });
});

const getMyActiveSubscription = catchAsync(async (req: Request, res: Response) => {
  const customerId = req.user!.id;
  const result = await SubscriptionService.getActiveSubscription(customerId);

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: 'Active subscription retrieved successfully!',
    data: result,
  });
});

const getAllSubscriptions = catchAsync(async (req: Request, res: Response) => {
  const filters = pick(req.query, ['status', 'page', 'limit', 'sortBy', 'sortOrder']);
  const result = await SubscriptionService.getAllSubscriptions(filters as any);

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: 'All subscriptions retrieved successfully!',
    meta: result.meta,
    data: result.data,
  });
});

export const SubscriptionController = {
  purchaseSubscription,
  getMySubscriptions,
  getMyActiveSubscription,
  getAllSubscriptions,
};
