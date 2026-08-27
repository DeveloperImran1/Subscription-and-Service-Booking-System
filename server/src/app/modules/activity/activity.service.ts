import { ActivityType } from '@prisma/client';
import prisma from '../../../shared/prisma';
import { paginationHelper } from '../../../helpers/paginationHelper';

const getAllActivityLogs = async (filters: {
  userId?: string;
  action?: ActivityType;
  page?: number;
  limit?: number;
}) => {
  const { userId, action, ...paginationOptions } = filters;
  const { page, limit, skip } = paginationHelper.calculatePagination(paginationOptions);

  const whereConditions: { userId?: string; action?: ActivityType } = {};
  if (userId) whereConditions.userId = userId;
  if (action) whereConditions.action = action;

  const [logs, total] = await Promise.all([
    prisma.activityLog.findMany({
      where: whereConditions,
      skip,
      take: limit,
      orderBy: { createdAt: 'desc' },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            role: true,
            profile: true,
          },
        },
      },
    }),
    prisma.activityLog.count({ where: whereConditions }),
  ]);

  return {
    meta: {
      page,
      limit,
      total,
      totalPage: Math.ceil(total / limit),
    },
    data: logs,
  };
};

const getRecentActivities = async (limitCount = 10) => {
  return prisma.activityLog.findMany({
    take: limitCount,
    orderBy: { createdAt: 'desc' },
    include: {
      user: {
        select: {
          id: true,
          email: true,
          role: true,
          profile: true,
        },
      },
    },
  });
};

export const ActivityService = {
  getAllActivityLogs,
  getRecentActivities,
};
