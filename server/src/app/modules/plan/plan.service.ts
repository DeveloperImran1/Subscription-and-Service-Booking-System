import httpStatus from 'http-status';
import prisma from '../../../shared/prisma';
import ApiError from '../../errors/ApiError';

interface ICreatePlanPayload {
  name: string;
  description: string;
  price: number;
  durationDays: number;
  serviceCredits: number;
  serviceIds: string[];
  isActive?: boolean;
}

const createPlan = async (payload: ICreatePlanPayload) => {
  const existing = await prisma.subscriptionPlan.findUnique({
    where: { name: payload.name },
  });

  if (existing) {
    throw new ApiError(httpStatus.CONFLICT, 'A plan with this name already exists!');
  }

  // Validate service IDs
  const services = await prisma.service.findMany({
    where: { id: { in: payload.serviceIds } },
  });

  if (services.length !== payload.serviceIds.length) {
    throw new ApiError(httpStatus.BAD_REQUEST, 'One or more selected services do not exist!');
  }

  return prisma.subscriptionPlan.create({
    data: {
      name: payload.name,
      description: payload.description,
      price: payload.price,
      durationDays: payload.durationDays,
      serviceCredits: payload.serviceCredits,
      isActive: payload.isActive !== undefined ? payload.isActive : true,
      planServices: {
        create: payload.serviceIds.map((serviceId) => ({
          serviceId,
        })),
      },
    },
    include: {
      planServices: {
        include: {
          service: true,
        },
      },
    },
  });
};

const getAllPlans = async (isActiveOnly = false) => {
  return prisma.subscriptionPlan.findMany({
    where: isActiveOnly ? { isActive: true } : {},
    include: {
      planServices: {
        include: {
          service: {
            include: {
              category: true,
            },
          },
        },
      },
      _count: {
        select: { subscriptions: true },
      },
    },
    orderBy: { price: 'asc' },
  });
};

const getPlanById = async (id: string) => {
  const plan = await prisma.subscriptionPlan.findUnique({
    where: { id },
    include: {
      planServices: {
        include: {
          service: {
            include: {
              category: true,
            },
          },
        },
      },
      _count: {
        select: { subscriptions: true },
      },
    },
  });

  if (!plan) {
    throw new ApiError(httpStatus.NOT_FOUND, 'Subscription plan not found!');
  }

  return plan;
};

const updatePlan = async (id: string, payload: Partial<ICreatePlanPayload>) => {
  const plan = await prisma.subscriptionPlan.findUnique({ where: { id } });
  if (!plan) {
    throw new ApiError(httpStatus.NOT_FOUND, 'Subscription plan not found!');
  }

  return prisma.$transaction(async (tx) => {
    if (payload.serviceIds) {
      await tx.planService.deleteMany({
        where: { subscriptionPlanId: id },
      });

      await tx.planService.createMany({
        data: payload.serviceIds.map((serviceId) => ({
          subscriptionPlanId: id,
          serviceId,
        })),
      });
    }

    const { serviceIds: _, ...planData } = payload;

    return tx.subscriptionPlan.update({
      where: { id },
      data: planData,
      include: {
        planServices: {
          include: {
            service: true,
          },
        },
      },
    });
  });
};

const deletePlan = async (id: string) => {
  const activeSubs = await prisma.subscription.count({
    where: { subscriptionPlanId: id, status: 'ACTIVE' },
  });

  if (activeSubs > 0) {
    throw new ApiError(httpStatus.BAD_REQUEST, 'Cannot delete plan with active subscriptions! Toggle isActive to false instead.');
  }

  return prisma.subscriptionPlan.delete({ where: { id } });
};

export const PlanService = {
  createPlan,
  getAllPlans,
  getPlanById,
  updatePlan,
  deletePlan,
};
