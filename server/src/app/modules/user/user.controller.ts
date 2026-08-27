import { Request, Response } from 'express';
import httpStatus from 'http-status';
import catchAsync from '../../../shared/catchAsync';
import sendResponse from '../../../shared/sendResponse';
import pick from '../../../helpers/pick';
import { UserService } from './user.service';

const getAllUsers = catchAsync(async (req: Request, res: Response) => {
  const filters = pick(req.query, [
    'searchTerm',
    'role',
    'status',
    'page',
    'limit',
    'sortBy',
    'sortOrder',
  ]);

  const result = await UserService.getAllUsers(filters as any);

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: 'Users retrieved successfully!',
    meta: result.meta,
    data: result.data,
  });
});

const createStaff = catchAsync(async (req: Request, res: Response) => {
  const result = await UserService.createStaff(req.body);

  sendResponse(res, {
    statusCode: httpStatus.CREATED,
    success: true,
    message: 'Staff account created successfully!',
    data: result,
  });
});

const getStaffMembers = catchAsync(async (_req: Request, res: Response) => {
  const result = await UserService.getStaffMembers();

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: 'Staff members retrieved successfully!',
    data: result,
  });
});

const updateUserStatus = catchAsync(async (req: Request, res: Response) => {
  const { id } = req.params;
  const result = await UserService.updateUserStatus(String(id), req.body);

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: 'User updated successfully!',
    data: result,
  });
});

const updateProfile = catchAsync(async (req: Request, res: Response) => {
  const userId = req.user!.id;
  const result = await UserService.updateProfile(userId, req.body);

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: 'Profile updated successfully!',
    data: result,
  });
});

export const UserController = {
  getAllUsers,
  createStaff,
  getStaffMembers,
  updateUserStatus,
  updateProfile,
};
