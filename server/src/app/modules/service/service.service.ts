import httpStatus from 'http-status';
import { Prisma, ServiceStatus, ActivityType } from '@prisma/client';
import prisma from '../../../shared/prisma';
import ApiError from '../../errors/ApiError';
import { paginationHelper } from '../../../helpers/paginationHelper';

interface IServiceFilterOptions {
  searchTerm?: string;
  categoryId?: string;
  status?: ServiceStatus;
  minPrice?: number;
  maxPrice?: number;
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

const createService = async (payload: {
  categoryId: string;
  name: string;
  description: string;
  price: number;
  durationMin: number;
  status?: ServiceStatus;
  image?: string;
}, userId?: string) => {
  const category = await prisma.category.findUnique({
    where: { id: payload.categoryId },
  });

  if (!category) {
    throw new ApiError(httpStatus.NOT_FOUND, 'Category not found!');
  }

  const slug = payload.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '');

  const existing = await prisma.service.findUnique({
    where: { slug },
  });

  if (existing) {
    throw new ApiError(httpStatus.CONFLICT, 'Service with this name already exists!');
  }

  const result = await prisma.service.create({
    data: {
      categoryId: payload.categoryId,
      name: payload.name,
      slug,
      description: payload.description,
      price: payload.price,
      durationMin: payload.durationMin,
      status: payload.status || ServiceStatus.ACTIVE,
      image: payload.image,
    },
    include: {
      category: true,
    },
  });

  if (userId) {
    await prisma.activityLog.create({
      data: {
        userId,
        action: ActivityType.SERVICE_CREATED,
        description: `New service created: ${result.name} (Category: ${category.name})`,
      },
    });
  }

  return result;
};

const getAllServices = async (filters: IServiceFilterOptions) => {
  const { searchTerm, categoryId, status, minPrice, maxPrice, ...paginationOptions } = filters;
  const { page, limit, skip, sortBy, sortOrder } = paginationHelper.calculatePagination(paginationOptions);

  const andConditions: Prisma.ServiceWhereInput[] = [];

  if (searchTerm) {
    andConditions.push({
      OR: [
        { name: { contains: searchTerm, mode: 'insensitive' } },
        { description: { contains: searchTerm, mode: 'insensitive' } },
      ],
    });
  }

  if (categoryId) {
    andConditions.push({ categoryId });
  }

  if (status) {
    andConditions.push({ status });
  }

  if (minPrice !== undefined || maxPrice !== undefined) {
    andConditions.push({
      price: {
        ...(minPrice !== undefined && { gte: minPrice }),
        ...(maxPrice !== undefined && { lte: maxPrice }),
      },
    });
  }

  const whereConditions: Prisma.ServiceWhereInput = andConditions.length > 0 ? { AND: andConditions } : {};

  const [services, total] = await Promise.all([
    prisma.service.findMany({
      where: whereConditions,
      skip,
      take: limit,
      orderBy: { [sortBy]: sortOrder },
      include: {
        category: true,
        _count: {
          select: { slots: true, bookings: true },
        },
      },
    }),
    prisma.service.count({ where: whereConditions }),
  ]);

  return {
    meta: {
      page,
      limit,
      total,
      totalPage: Math.ceil(total / limit),
    },
    data: services,
  };
};

const getServiceById = async (id: string) => {
  const service = await prisma.service.findUnique({
    where: { id },
    include: {
      category: true,
      slots: {
        where: {
          isActive: true,
          date: { gte: new Date(new Date().setHours(0, 0, 0, 0)) },
        },
        orderBy: [{ date: 'asc' }, { startTime: 'asc' }],
        include: {
          staffSlots: {
            include: {
              staff: {
                select: {
                  id: true,
                  profile: true,
                },
              },
            },
          },
        },
      },
    },
  });

  if (!service) {
    throw new ApiError(httpStatus.NOT_FOUND, 'Service not found!');
  }

  return service;
};

const updateService = async (id: string, payload: {
  categoryId?: string;
  name?: string;
  description?: string;
  price?: number;
  durationMin?: number;
  status?: ServiceStatus;
  image?: string;
  imageUrl?: string;
}) => {
  const service = await prisma.service.findUnique({ where: { id } });
  if (!service) {
    throw new ApiError(httpStatus.NOT_FOUND, 'Service not found!');
  }

  let slug = service.slug;
  if (payload.name && payload.name !== service.name) {
    slug = payload.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '');
  }

  const { imageUrl, image, ...restData } = payload;
  const finalImage = image !== undefined ? image : imageUrl;

  return prisma.service.update({
    where: { id },
    data: {
      ...restData,
      ...(finalImage !== undefined && { image: finalImage }),
      slug,
    },
    include: {
      category: true,
    },
  });
};

const deleteService = async (id: string) => {
  const activeBookings = await prisma.booking.count({
    where: {
      serviceId: id,
      status: { in: ['PENDING', 'CONFIRMED'] },
    },
  });

  if (activeBookings > 0) {
    throw new ApiError(httpStatus.BAD_REQUEST, 'Cannot delete service with active bookings! Set status to INACTIVE instead.');
  }

  return prisma.service.delete({ where: { id } });
};

export const ServiceService = {
  createService,
  getAllServices,
  getServiceById,
  updateService,
  deleteService,
};
