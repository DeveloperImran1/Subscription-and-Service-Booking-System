import httpStatus from 'http-status';
import { ActivityType, BookingStatus, PaymentStatus } from '@prisma/client';
import prisma from '../../../shared/prisma';
import ApiError from '../../errors/ApiError';
import { paginationHelper } from '../../../helpers/paginationHelper';

const processPayment = async (bookingId: string, customerId: string, paymentMethod = 'MOCK_CREDIT_CARD') => {
  const booking = await prisma.booking.findUnique({
    where: { id: bookingId },
    include: { payment: true, service: true },
  });

  if (!booking) {
    throw new ApiError(httpStatus.NOT_FOUND, 'Booking not found!');
  }

  if (booking.customerId !== customerId) {
    throw new ApiError(httpStatus.FORBIDDEN, 'You do not own this booking!');
  }

  if (booking.status === BookingStatus.CANCELLED) {
    throw new ApiError(httpStatus.BAD_REQUEST, 'Cannot make payment for a cancelled booking!');
  }

  if (booking.payment && booking.payment.status === PaymentStatus.PAID) {
    return {
      message: 'Payment already completed for this booking.',
      payment: booking.payment,
    };
  }

  return prisma.$transaction(async (tx) => {
    let payment = booking.payment;

    if (!payment) {
      payment = await tx.payment.create({
        data: {
          bookingId: booking.id,
          transactionId: `TXN-${Date.now()}-${Math.floor(100000 + Math.random() * 900000)}`,
          amount: booking.price,
          status: PaymentStatus.PAID,
          paymentMethod,
          paidAt: new Date(),
        },
      });
    } else {
      payment = await tx.payment.update({
        where: { id: payment.id },
        data: {
          status: PaymentStatus.PAID,
          paymentMethod,
          paidAt: new Date(),
        },
      });
    }

    // Transition booking to CONFIRMED
    await tx.booking.update({
      where: { id: booking.id },
      data: { status: BookingStatus.CONFIRMED },
    });

    // Record Activity
    await tx.activityLog.create({
      data: {
        userId: customerId,
        action: ActivityType.PAYMENT_COMPLETED,
        description: `Payment completed for booking ${booking.bookingCode} (Amount: ৳${payment.amount})`,
        metadata: {
          bookingId: booking.id,
          paymentId: payment.id,
          amount: payment.amount,
        },
      },
    });

    return {
      message: 'Payment processed successfully!',
      payment,
    };
  });
};

const getAllPayments = async (filters: {
  status?: PaymentStatus;
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}) => {
  const { status, ...paginationOptions } = filters;
  const { page, limit, skip, sortBy, sortOrder } = paginationHelper.calculatePagination(paginationOptions);

  const whereConditions = status ? { status } : {};

  const [payments, total] = await Promise.all([
    prisma.payment.findMany({
      where: whereConditions,
      skip,
      take: limit,
      orderBy: { [sortBy]: sortOrder },
      include: {
        booking: {
          include: {
            service: true,
            customer: { select: { id: true, email: true, profile: true } },
          },
        },
      },
    }),
    prisma.payment.count({ where: whereConditions }),
  ]);

  return {
    meta: {
      page,
      limit,
      total,
      totalPage: Math.ceil(total / limit),
    },
    data: payments,
  };
};

const getCustomerPayments = async (customerId: string) => {
  return prisma.payment.findMany({
    where: {
      booking: { customerId },
    },
    include: {
      booking: {
        include: { service: true },
      },
    },
    orderBy: { createdAt: 'desc' },
  });
};

export const PaymentService = {
  processPayment,
  getAllPayments,
  getCustomerPayments,
};
