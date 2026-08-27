import httpStatus from 'http-status';
import { ActivityType, SubscriptionStatus } from '@prisma/client';
import prisma from '../../../shared/prisma';
import ApiError from '../../errors/ApiError';
import { paginationHelper } from '../../../helpers/paginationHelper';

const purchaseSubscription = async (customerId: string, subscriptionPlanId: string) => {
  const plan = await prisma.subscriptionPlan.findUnique({
    where: { id: subscriptionPlanId },
    include: { planServices: true },
  });

  if (!plan || !plan.isActive) {
    throw new ApiError(httpStatus.NOT_FOUND, 'Selected subscription plan is invalid or inactive!');
  }

  // Deactivate any previous active subscriptions if desired, or keep as stacked
  const now = new Date();
  const endDate = new Date(now);
  endDate.setDate(endDate.getDate() + plan.durationDays);

  const result = await prisma.$transaction(async (tx) => {
    const subscription = await tx.subscription.create({
      data: {
        customerId,
        subscriptionPlanId: plan.id,
        startDate: now,
        endDate,
        totalCredits: plan.serviceCredits,
        remainingCredits: plan.serviceCredits,
        status: SubscriptionStatus.ACTIVE,
      },
      include: {
        plan: {
          include: {
            planServices: {
              include: { service: true },
            },
          },
        },
      },
    });

    await tx.activityLog.create({
      data: {
        userId: customerId,
        action: ActivityType.SUBSCRIPTION_PURCHASED,
        description: `Purchased subscription: ${plan.name} (${plan.serviceCredits} service credits)`,
        metadata: {
          subscriptionId: subscription.id,
          planId: plan.id,
          price: plan.price,
        },
      },
    });

    return subscription;
  });

  return result;
};

const getCustomerSubscriptions = async (customerId: string) => {
  const now = new Date();

  // Check and auto-expire past subscriptions
  await prisma.subscription.updateMany({
    where: {
      customerId,
      status: SubscriptionStatus.ACTIVE,
      endDate: { lt: now },
    },
    data: {
      status: SubscriptionStatus.EXPIRED,
    },
  });

  return prisma.subscription.findMany({
    where: { customerId },
    include: {
      plan: {
        include: {
          planServices: {
            include: {
              service: true,
            },
          },
        },
      },
      _count: {
        select: { bookings: true },
      },
    },
    orderBy: { createdAt: 'desc' },
  });
};

const getActiveSubscription = async (customerId: string) => {
  const now = new Date();

  // Auto-expire past subscriptions
  await prisma.subscription.updateMany({
    where: {
      customerId,
      status: SubscriptionStatus.ACTIVE,
      endDate: { lt: now },
    },
    data: {
      status: SubscriptionStatus.EXPIRED,
    },
  });

  return prisma.subscription.findFirst({
    where: {
      customerId,
      status: SubscriptionStatus.ACTIVE,
      endDate: { gte: now },
      remainingCredits: { gt: 0 },
    },
    include: {
      plan: {
        include: {
          planServices: {
            include: {
              service: true,
            },
          },
        },
      },
    },
    orderBy: { createdAt: 'desc' },
  });
};

const getAllSubscriptions = async (filters: {
  status?: SubscriptionStatus;
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}) => {
  const { status, ...paginationOptions } = filters;
  const { page, limit, skip, sortBy, sortOrder } = paginationHelper.calculatePagination(paginationOptions);

  const whereConditions = status ? { status } : {};

  const [subscriptions, total] = await Promise.all([
    prisma.subscription.findMany({
      where: whereConditions,
      skip,
      take: limit,
      orderBy: { [sortBy]: sortOrder },
      include: {
        customer: {
          select: {
            id: true,
            email: true,
            profile: true,
          },
        },
        plan: true,
      },
    }),
    prisma.subscription.count({ where: whereConditions }),
  ]);

  return {
    meta: {
      page,
      limit,
      total,
      totalPage: Math.ceil(total / limit),
    },
    data: subscriptions,
  };
};

export const SubscriptionService = {
  purchaseSubscription,
  getCustomerSubscriptions,
  getActiveSubscription,
  getAllSubscriptions,
};
