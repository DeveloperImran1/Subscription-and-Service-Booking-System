import { Request, Response } from 'express';
import httpStatus from 'http-status';
import catchAsync from '../../../shared/catchAsync';
import sendResponse from '../../../shared/sendResponse';
import { SlotService } from './slot.service';

const createSlot = catchAsync(async (req: Request, res: Response) => {
  const userId = req.user?.id;
  const result = await SlotService.createSlot(req.body, userId);

  sendResponse(res, {
    statusCode: httpStatus.CREATED,
    success: true,
    message: 'Time slot created successfully!',
    data: result,
  });
});

const getAllSlots = catchAsync(async (req: Request, res: Response) => {
  const { serviceId, date, staffId, page, limit, sortBy, sortOrder } = req.query;

  let isActive: boolean | undefined = undefined;
  if (req.query.isActive !== undefined) {
    isActive = String(req.query.isActive) === 'true';
  }

  const availableOnly = String(req.query.availableOnly) === 'true';

  const filters = {
    serviceId: serviceId as string,
    date: date as string,
    isActive,
    availableOnly,
    staffId: staffId as string,
    page: page ? Number(page) : undefined,
    limit: limit ? Number(limit) : 100,
    sortBy: (sortBy as string) || 'date',
    sortOrder: (sortOrder as 'asc' | 'desc') || 'asc',
  };

  const result = await SlotService.getAllSlots(filters);

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: 'Slots retrieved successfully!',
    meta: result.meta,
    data: result.data,
  });
});

const getSlotById = catchAsync(async (req: Request, res: Response) => {
  const { id } = req.params;
  const result = await SlotService.getSlotById(String(id));

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: 'Slot retrieved successfully!',
    data: result,
  });
});

const updateSlot = catchAsync(async (req: Request, res: Response) => {
  const { id } = req.params;
  const result = await SlotService.updateSlot(String(id), req.body);

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: 'Slot updated successfully!',
    data: result,
  });
});

const deleteSlot = catchAsync(async (req: Request, res: Response) => {
  const { id } = req.params;
  const result = await SlotService.deleteSlot(String(id));

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: 'Slot deleted successfully!',
    data: result,
  });
});

export const SlotController = {
  createSlot,
  getAllSlots,
  getSlotById,
  updateSlot,
  deleteSlot,
};
