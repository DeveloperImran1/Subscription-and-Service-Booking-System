import httpStatus from 'http-status';
import { ActivityType, Prisma } from '@prisma/client';
import prisma from '../../../shared/prisma';
import ApiError from '../../errors/ApiError';
import { paginationHelper } from '../../../helpers/paginationHelper';

interface ICreateSlotPayload {
  serviceId: string;
  date: string;
  startTime: string;
  endTime: string;
  capacity: number;
  staffIds?: string[];
  staffId?: string;
}

const createSlot = async (payload: ICreateSlotPayload, userId?: string) => {
  const service = await prisma.service.findUnique({
    where: { id: payload.serviceId },
  });

  if (!service) {
    throw new ApiError(httpStatus.NOT_FOUND, 'Service not found!');
  }

  const slotDate = new Date(payload.date);
  const rawStaffIds = payload.staffIds || (payload.staffId ? [payload.staffId] : []);
  const staffIds = rawStaffIds.filter(Boolean);

  const slot = await prisma.slot.create({
    data: {
      serviceId: payload.serviceId,
      date: slotDate,
      startTime: payload.startTime,
      endTime: payload.endTime,
      capacity: Number(payload.capacity),
      bookedCount: 0,
      isActive: true,
      staffSlots: staffIds.length > 0
        ? {
            create: staffIds.map((staffId) => ({ staffId })),
          }
        : undefined,
    },
    include: {
      service: true,
      staffSlots: {
        include: {
          staff: {
            select: { id: true, email: true, profile: true },
          },
        },
      },
    },
  });

  if (userId) {
    await prisma.activityLog.create({
      data: {
        userId,
        action: ActivityType.SLOT_CREATED,
        description: `Created service slot for ${service.name} on ${payload.date} (${payload.startTime} - ${payload.endTime}) with capacity ${payload.capacity}`,
      },
    });
  }

  return slot;
};

const getAllSlots = async (filters: {
  serviceId?: string;
  date?: string;
  isActive?: boolean;
  availableOnly?: boolean;
  staffId?: string;
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}) => {
  const { serviceId, date, isActive, availableOnly, staffId, ...paginationOptions } = filters;
  const { page, limit, skip, sortBy, sortOrder } = paginationHelper.calculatePagination(paginationOptions);

  const andConditions: Prisma.SlotWhereInput[] = [];

  if (serviceId) {
    andConditions.push({ serviceId });
  }

  if (date) {
    andConditions.push({ date: new Date(date) });
  }

  if (isActive !== undefined) {
    andConditions.push({ isActive });
  }

  if (availableOnly) {
    andConditions.push({
      isActive: true,
      // Concurrency invariant: bookedCount < capacity
      // Using query filter
    });
  }

  if (staffId) {
    andConditions.push({
      staffSlots: {
        some: { staffId },
      },
    });
  }

  const whereConditions: Prisma.SlotWhereInput = andConditions.length > 0 ? { AND: andConditions } : {};

  const [slots, total] = await Promise.all([
    prisma.slot.findMany({
      where: whereConditions,
      skip,
      take: limit,
      orderBy: [{ date: 'asc' }, { [sortBy]: sortOrder }],
      include: {
        service: {
          include: { category: true },
        },
        staffSlots: {
          include: {
            staff: {
              select: { id: true, email: true, profile: true },
            },
          },
        },
        _count: {
          select: { bookings: true },
        },
      },
    }),
    prisma.slot.count({ where: whereConditions }),
  ]);

  const filteredSlots = availableOnly
    ? slots.filter((s) => s.bookedCount < s.capacity)
    : slots;

  return {
    meta: {
      page,
      limit,
      total,
      totalPage: Math.ceil(total / limit),
    },
    data: filteredSlots,
  };
};

const getSlotById = async (id: string) => {
  const slot = await prisma.slot.findUnique({
    where: { id },
    include: {
      service: {
        include: { category: true },
      },
      staffSlots: {
        include: {
          staff: {
            select: { id: true, email: true, profile: true },
          },
        },
      },
      bookings: {
        include: {
          customer: {
            select: { id: true, email: true, profile: true },
          },
        },
      },
    },
  });

  if (!slot) {
    throw new ApiError(httpStatus.NOT_FOUND, 'Slot not found!');
  }

  return slot;
};

const updateSlot = async (id: string, payload: {
  capacity?: number;
  isActive?: boolean;
  staffIds?: string[];
}) => {
  const slot = await prisma.slot.findUnique({ where: { id } });
  if (!slot) {
    throw new ApiError(httpStatus.NOT_FOUND, 'Slot not found!');
  }

  if (payload.capacity !== undefined && payload.capacity < slot.bookedCount) {
    throw new ApiError(httpStatus.BAD_REQUEST, `Capacity cannot be lower than existing booked count (${slot.bookedCount})!`);
  }

  return prisma.$transaction(async (tx) => {
    if (payload.staffIds) {
      await tx.staffSlot.deleteMany({
        where: { slotId: id },
      });

      await tx.staffSlot.createMany({
        data: payload.staffIds.map((staffId) => ({
          slotId: id,
          staffId,
        })),
      });
    }

    const { staffIds: _, ...slotData } = payload;

    return tx.slot.update({
      where: { id },
      data: slotData,
      include: {
        service: true,
        staffSlots: {
          include: {
            staff: {
              select: { id: true, email: true, profile: true },
            },
          },
        },
      },
    });
  });
};

const deleteSlot = async (id: string) => {
  const slot = await prisma.slot.findUnique({ where: { id } });
  if (!slot) {
    throw new ApiError(httpStatus.NOT_FOUND, 'Slot not found!');
  }

  if (slot.bookedCount > 0) {
    throw new ApiError(httpStatus.BAD_REQUEST, 'Cannot delete slot with active bookings! Set isActive to false instead.');
  }

  return prisma.slot.delete({ where: { id } });
};

export const SlotService = {
  createSlot,
  getAllSlots,
  getSlotById,
  updateSlot,
  deleteSlot,
};
