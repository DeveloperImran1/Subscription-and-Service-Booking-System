import httpStatus from 'http-status';
import {
  ActivityType,
  BookingStatus,
  BookingType,
  PaymentStatus,
  Prisma,
  ServiceStatus,
  SubscriptionStatus,
} from '@prisma/client';
import prisma from '../../../shared/prisma';
import ApiError from '../../errors/ApiError';
import { paginationHelper } from '../../../helpers/paginationHelper';

interface ICreateBookingPayload {
  serviceId: string;
  slotId: string;
  bookingType: BookingType;
  subscriptionId?: string;
}

const generateBookingCode = () => {
  const timestamp = Date.now().toString().slice(-6);
  const random = Math.floor(1000 + Math.random() * 9000);
  return `BK-${timestamp}-${random}`;
};

const createBooking = async (customerId: string, payload: ICreateBookingPayload) => {
  const { serviceId, slotId, bookingType, subscriptionId } = payload;

  // 1. Validate Service
  const service = await prisma.service.findUnique({
    where: { id: serviceId },
    include: { category: true },
  });

  if (!service) {
    throw new ApiError(httpStatus.NOT_FOUND, 'Service not found!');
  }

  if (service.status !== ServiceStatus.ACTIVE) {
    throw new ApiError(httpStatus.BAD_REQUEST, 'This service is currently inactive and cannot be booked.');
  }

  // 2. Check for duplicate booking by this customer on this slot
  const existingBooking = await prisma.booking.findFirst({
    where: {
      customerId,
      slotId,
      status: { in: [BookingStatus.PENDING, BookingStatus.CONFIRMED] },
    },
  });

  if (existingBooking) {
    throw new ApiError(httpStatus.CONFLICT, 'You already have an active booking for this slot!');
  }

  // 3. Execute Transaction with PostgreSQL Row Locking for Concurrency
  return prisma.$transaction(async (tx) => {
    // Acquire exclusive row lock on target slot
    const lockedSlots: Array<{
      id: string;
      serviceId: string;
      capacity: number;
      bookedCount: number;
      isActive: boolean;
    }> = await tx.$queryRaw`
      SELECT "id", "serviceId", "capacity", "bookedCount", "isActive"
      FROM "slots"
      WHERE "id" = ${slotId}
      FOR UPDATE
    `;

    const targetSlot = lockedSlots[0];

    if (!targetSlot) {
      throw new ApiError(httpStatus.NOT_FOUND, 'Slot not found!');
    }

    if (!targetSlot.isActive) {
      throw new ApiError(httpStatus.BAD_REQUEST, 'Selected slot is no longer active!');
    }

    if (targetSlot.serviceId !== serviceId) {
      throw new ApiError(httpStatus.BAD_REQUEST, 'Slot does not belong to the selected service!');
    }

    // CONCURRENCY GUARANTEE: Invariant check under row lock
    if (targetSlot.bookedCount >= targetSlot.capacity) {
      throw new ApiError(httpStatus.CONFLICT, 'Slot is already fully booked! Please select another slot.');
    }

    let activeSubscriptionId: string | null = null;
    let initialBookingStatus: BookingStatus = BookingStatus.PENDING;
    let initialPaymentStatus: PaymentStatus = PaymentStatus.PENDING;

    // 4. Handle Subscription-based Booking
    if (bookingType === BookingType.SUBSCRIPTION) {
      const now = new Date();

      // Find eligible active subscription
      const subQuery = subscriptionId
        ? { id: subscriptionId, customerId }
        : {
            customerId,
            status: SubscriptionStatus.ACTIVE,
            endDate: { gte: now },
            remainingCredits: { gt: 0 },
          };

      const subscription = await tx.subscription.findFirst({
        where: subQuery,
        include: {
          plan: {
            include: {
              planServices: true,
            },
          },
        },
      });

      if (!subscription) {
        throw new ApiError(
          httpStatus.BAD_REQUEST,
          'No valid active subscription with remaining credits found!',
        );
      }

      if (subscription.status !== SubscriptionStatus.ACTIVE || subscription.endDate < now) {
        throw new ApiError(httpStatus.BAD_REQUEST, 'Your subscription has expired!');
      }

      if (subscription.remainingCredits <= 0) {
        throw new ApiError(httpStatus.BAD_REQUEST, 'Your subscription credits are exhausted (0 credits remaining)!');
      }

      // Check if service is included in the subscription plan
      const isServiceIncluded = subscription.plan.planServices.some(
        (ps) => ps.serviceId === serviceId,
      );

      if (!isServiceIncluded) {
        throw new ApiError(
          httpStatus.BAD_REQUEST,
          `The service "${service.name}" is not included in your ${subscription.plan.name} plan!`,
        );
      }

      // Deduct 1 credit atomically
      await tx.subscription.update({
        where: { id: subscription.id },
        data: {
          remainingCredits: { decrement: 1 },
        },
      });

      activeSubscriptionId = subscription.id;
      initialBookingStatus = BookingStatus.CONFIRMED; // Instant confirm for subscription
      initialPaymentStatus = PaymentStatus.PAID;
    }

    // 5. Increment slot booked count
    await tx.slot.update({
      where: { id: slotId },
      data: {
        bookedCount: { increment: 1 },
      },
    });

    // 6. Create Booking Record
    const bookingCode = generateBookingCode();
    const booking = await tx.booking.create({
      data: {
        bookingCode,
        customerId,
        serviceId,
        slotId,
        subscriptionId: activeSubscriptionId,
        bookingType,
        price: bookingType === BookingType.SUBSCRIPTION ? 0.0 : service.price,
        status: initialBookingStatus,
      },
      include: {
        service: { include: { category: true } },
        slot: true,
        subscription: { include: { plan: true } },
        customer: { select: { id: true, email: true, profile: true } },
      },
    });

    // 7. Create Payment Record
    const transactionId = `TXN-${Date.now()}-${Math.floor(100000 + Math.random() * 900000)}`;
    const payment = await tx.payment.create({
      data: {
        bookingId: booking.id,
        transactionId,
        amount: bookingType === BookingType.SUBSCRIPTION ? 0.0 : service.price,
        status: initialPaymentStatus,
        paymentMethod: bookingType === BookingType.SUBSCRIPTION ? 'SUBSCRIPTION_CREDIT' : 'MOCK_GATEWAY',
        paidAt: initialPaymentStatus === PaymentStatus.PAID ? new Date() : null,
      },
    });

    // 8. Log Activity
    await tx.activityLog.create({
      data: {
        userId: customerId,
        action: ActivityType.BOOKING_CREATED,
        description: `Created ${bookingType.toLowerCase()} booking ${booking.bookingCode} for "${service.name}"`,
        metadata: {
          bookingId: booking.id,
          bookingCode: booking.bookingCode,
          slotId,
          type: bookingType,
        },
      },
    });

    return {
      ...booking,
      payment,
    };
  });
};

const cancelBooking = async (bookingId: string, requestedByUserId: string, userRole: string) => {
  return prisma.$transaction(async (tx) => {
    // 1. Lock booking record
    const booking = await tx.booking.findUnique({
      where: { id: bookingId },
      include: {
        slot: true,
        service: true,
        subscription: true,
        payment: true,
      },
    });

    if (!booking) {
      throw new ApiError(httpStatus.NOT_FOUND, 'Booking not found!');
    }

    // Role verification (Customer can only cancel their own booking)
    if (userRole === 'CUSTOMER' && booking.customerId !== requestedByUserId) {
      throw new ApiError(httpStatus.FORBIDDEN, 'You are not authorized to cancel this booking!');
    }

    // Business Rules Check
    if (booking.status === BookingStatus.COMPLETED) {
      throw new ApiError(httpStatus.BAD_REQUEST, 'Completed bookings cannot be cancelled!');
    }

    if (booking.status === BookingStatus.CANCELLED) {
      throw new ApiError(httpStatus.BAD_REQUEST, 'This booking has already been cancelled!');
    }

    // 2. Transition Booking Status to CANCELLED
    const updatedBooking = await tx.booking.update({
      where: { id: bookingId },
      data: { status: BookingStatus.CANCELLED },
      include: {
        service: true,
        slot: true,
        subscription: true,
        payment: true,
      },
    });

    // 3. Restore Slot Capacity (Atomic Decrement)
    await tx.slot.update({
      where: { id: booking.slotId },
      data: {
        bookedCount: {
          decrement: booking.slot.bookedCount > 0 ? 1 : 0,
        },
      },
    });

    // 4. Restore Subscription Credits (if subscription booking)
    if (booking.bookingType === BookingType.SUBSCRIPTION && booking.subscriptionId) {
      await tx.subscription.update({
        where: { id: booking.subscriptionId },
        data: {
          remainingCredits: { increment: 1 },
        },
      });

      await tx.activityLog.create({
        data: {
          userId: booking.customerId,
          action: ActivityType.SUBSCRIPTION_CANCELLED,
          description: `Restored 1 service credit to subscription for cancelled booking ${booking.bookingCode}`,
          metadata: { bookingId: booking.id, subscriptionId: booking.subscriptionId },
        },
      });
    }

    // 5. Process Refund (if paid one-time booking)
    if (booking.payment && booking.payment.status === PaymentStatus.PAID) {
      await tx.payment.update({
        where: { id: booking.payment.id },
        data: {
          status: PaymentStatus.REFUNDED,
          refundedAt: new Date(),
        },
      });

      await tx.activityLog.create({
        data: {
          userId: booking.customerId,
          action: ActivityType.REFUND_PROCESSED,
          description: `Processed refund of ৳${booking.payment.amount} for cancelled booking ${booking.bookingCode}`,
          metadata: { bookingId: booking.id, paymentId: booking.payment.id, amount: booking.payment.amount },
        },
      });
    }

    // 6. Record Cancellation Activity Log
    await tx.activityLog.create({
      data: {
        userId: requestedByUserId,
        action: ActivityType.BOOKING_CANCELLED,
        description: `Booking ${booking.bookingCode} for "${booking.service.name}" was cancelled`,
        metadata: { bookingId: booking.id, bookingCode: booking.bookingCode },
      },
    });

    return updatedBooking;
  });
};

const updateBookingStatus = async (bookingId: string, newStatus: BookingStatus, requestedByUserId: string) => {
  const booking = await prisma.booking.findUnique({
    where: { id: bookingId },
    include: { service: true },
  });

  if (!booking) {
    throw new ApiError(httpStatus.NOT_FOUND, 'Booking not found!');
  }

  // Allowed transitions check
  if (booking.status === BookingStatus.CANCELLED) {
    throw new ApiError(httpStatus.BAD_REQUEST, 'Cannot change status of a cancelled booking!');
  }

  if (booking.status === BookingStatus.COMPLETED && newStatus !== BookingStatus.COMPLETED) {
    throw new ApiError(httpStatus.BAD_REQUEST, 'Cannot modify a completed booking!');
  }

  const updated = await prisma.booking.update({
    where: { id: bookingId },
    data: { status: newStatus },
    include: {
      service: true,
      slot: true,
      customer: { select: { id: true, email: true, profile: true } },
      payment: true,
    },
  });

  if (newStatus === BookingStatus.COMPLETED) {
    await prisma.activityLog.create({
      data: {
        userId: requestedByUserId,
        action: ActivityType.BOOKING_COMPLETED,
        description: `Service completed for booking ${booking.bookingCode} ("${booking.service.name}")`,
        metadata: { bookingId: booking.id },
      },
    });
  }

  return updated;
};

const getAllBookings = async (filters: {
  customerId?: string;
  serviceId?: string;
  status?: BookingStatus;
  bookingType?: BookingType;
  searchTerm?: string;
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}) => {
  const { customerId, serviceId, status, bookingType, searchTerm, ...paginationOptions } = filters;
  const { page, limit, skip, sortBy, sortOrder } = paginationHelper.calculatePagination(paginationOptions);

  const andConditions: Prisma.BookingWhereInput[] = [];

  if (customerId) andConditions.push({ customerId });
  if (serviceId) andConditions.push({ serviceId });
  if (status) andConditions.push({ status });
  if (bookingType) andConditions.push({ bookingType });

  if (searchTerm) {
    andConditions.push({
      OR: [
        { bookingCode: { contains: searchTerm, mode: 'insensitive' } },
        { service: { name: { contains: searchTerm, mode: 'insensitive' } } },
        { customer: { email: { contains: searchTerm, mode: 'insensitive' } } },
        { customer: { profile: { fullName: { contains: searchTerm, mode: 'insensitive' } } } },
      ],
    });
  }

  const whereConditions: Prisma.BookingWhereInput = andConditions.length > 0 ? { AND: andConditions } : {};

  const [bookings, total] = await Promise.all([
    prisma.booking.findMany({
      where: whereConditions,
      skip,
      take: limit,
      orderBy: { [sortBy]: sortOrder },
      include: {
        service: { include: { category: true } },
        slot: {
          include: {
            staffSlots: {
              include: {
                staff: { select: { id: true, email: true, profile: true } },
              },
            },
          },
        },
        subscription: { include: { plan: true } },
        customer: { select: { id: true, email: true, profile: true } },
        payment: true,
      },
    }),
    prisma.booking.count({ where: whereConditions }),
  ]);

  return {
    meta: {
      page,
      limit,
      total,
      totalPage: Math.ceil(total / limit),
    },
    data: bookings,
  };
};

const getBookingById = async (id: string) => {
  const booking = await prisma.booking.findUnique({
    where: { id },
    include: {
      service: { include: { category: true } },
      slot: {
        include: {
          staffSlots: {
            include: {
              staff: { select: { id: true, email: true, profile: true } },
            },
          },
        },
      },
      subscription: { include: { plan: true } },
      customer: { select: { id: true, email: true, profile: true } },
      payment: true,
    },
  });

  if (!booking) {
    throw new ApiError(httpStatus.NOT_FOUND, 'Booking not found!');
  }

  return booking;
};

export const BookingService = {
  createBooking,
  cancelBooking,
  updateBookingStatus,
  getAllBookings,
  getBookingById,
};
