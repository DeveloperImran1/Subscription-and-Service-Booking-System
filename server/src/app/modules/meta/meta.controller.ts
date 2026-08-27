import { Request, Response } from 'express';
import httpStatus from 'http-status';
import catchAsync from '../../../shared/catchAsync';
import sendResponse from '../../../shared/sendResponse';
import { MetaService } from './meta.service';

const getDashboardMeta = catchAsync(async (req: Request, res: Response) => {
  const userId = req.user!.id;
  const userRole = req.user!.role;
  const result = await MetaService.getDashboardMeta(userId, userRole);

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: 'Dashboard meta retrieved successfully!',
    data: result,
  });
});

export const MetaController = {
  getDashboardMeta,
};
