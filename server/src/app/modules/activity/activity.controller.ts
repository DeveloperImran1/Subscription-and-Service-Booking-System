import { Request, Response } from 'express';
import httpStatus from 'http-status';
import catchAsync from '../../../shared/catchAsync';
import sendResponse from '../../../shared/sendResponse';
import pick from '../../../helpers/pick';
import { ActivityService } from './activity.service';

const getAllActivityLogs = catchAsync(async (req: Request, res: Response) => {
  const filters = pick(req.query, ['userId', 'action', 'page', 'limit']);
  const result = await ActivityService.getAllActivityLogs(filters as any);

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: 'Activity logs retrieved successfully!',
    meta: result.meta,
    data: result.data,
  });
});

const getRecentActivities = catchAsync(async (req: Request, res: Response) => {
  const limit = req.query.limit ? Number(req.query.limit) : 10;
  const result = await ActivityService.getRecentActivities(limit);

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: 'Recent activities retrieved successfully!',
    data: result,
  });
});

export const ActivityController = {
  getAllActivityLogs,
  getRecentActivities,
};
