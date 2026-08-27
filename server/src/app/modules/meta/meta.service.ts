import { BookingStatus, PaymentStatus, SubscriptionStatus, UserRole } from '@prisma/client';
import prisma from '../../../shared/prisma';

const getAdminDashboardMeta = async () => {
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);

  const todayEnd = new Date();
  todayEnd.setHours(23, 59, 59, 999);

  const [
    totalCustomers,
    totalStaff,
    totalServices,
    activeSubscriptions,
    todayBookingsCount,
    totalBookingsCount,
    completedBookingsCount,
    cancelledBookingsCount,
    pendingBookingsCount,
    confirmedBookingsCount,
    todayPayments,
    totalRevenueResult,
    recentActivityLogs,
    recentBookings,
  ] = await Promise.all([
    prisma.user.count({ where: { role: UserRole.CUSTOMER } }),
    prisma.user.count({ where: { role: UserRole.STAFF } }),
    prisma.service.count({ where: { status: 'ACTIVE' } }),
    prisma.subscription.count({
      where: {
        status: SubscriptionStatus.ACTIVE,
        endDate: { gte: new Date() },
      },
    }),
    prisma.booking.count({
      where: {
        createdAt: { gte: todayStart, lte: todayEnd },
      },
    }),
    prisma.booking.count(),
    prisma.booking.count({ where: { status: BookingStatus.COMPLETED } }),
    prisma.booking.count({ where: { status: BookingStatus.CANCELLED } }),
    prisma.booking.count({ where: { status: BookingStatus.PENDING } }),
    prisma.booking.count({ where: { status: BookingStatus.CONFIRMED } }),
    prisma.payment.aggregate({
      where: {
        status: PaymentStatus.PAID,
        paidAt: { gte: todayStart, lte: todayEnd },
      },
      _sum: { amount: true },
    }),
    prisma.payment.aggregate({
      where: { status: PaymentStatus.PAID },
      _sum: { amount: true },
    }),
    prisma.activityLog.findMany({
      take: 8,
      orderBy: { createdAt: 'desc' },
      include: {
        user: {
          select: { id: true, email: true, profile: true },
        },
      },
    }),
    prisma.booking.findMany({
      take: 5,
      orderBy: { createdAt: 'desc' },
      include: {
        service: true,
        customer: { select: { id: true, email: true, profile: true } },
        payment: true,
      },
    }),
  ]);

  const todayRevenue = Number(todayPayments._sum.amount || 0);
  const totalRevenue = Number(totalRevenueResult._sum.amount || 0);

  // Status breakdown for Pie Chart
  const pieChartData = [
    { name: 'Confirmed', value: confirmedBookingsCount, color: '#10B981' },
    { name: 'Completed', value: completedBookingsCount, color: '#3B82F6' },
    { name: 'Pending', value: pendingBookingsCount, color: '#F59E0B' },
    { name: 'Cancelled', value: cancelledBookingsCount, color: '#EF4444' },
  ];

  // Past 6 months booking bar chart
  const sixMonthsAgo = new Date();
  sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 5);
  sixMonthsAgo.setDate(1);

  const monthlyBookings = await prisma.$queryRaw<Array<{ month: string; count: number; revenue: number }>>`
    SELECT 
      TO_CHAR("createdAt", 'Mon YYYY') as month,
      DATE_TRUNC('month', "createdAt") as sort_date,
      COUNT(*)::int as count,
      COALESCE(SUM("price"), 0)::float as revenue
    FROM "bookings"
    WHERE "createdAt" >= ${sixMonthsAgo}
    GROUP BY month, sort_date
    ORDER BY sort_date ASC
  `;

  return {
    totalCustomers,
    totalStaff,
    totalServices,
    activeSubscriptions,
    todayBookingsCount,
    totalBookingsCount,
    todayRevenue,
    totalRevenue,
    completedBookingsCount,
    cancelledBookingsCount,
    pieChartData,
    barChartData: monthlyBookings,
    recentActivityLogs,
    recentBookings,
  };
};

const getStaffDashboardMeta = async (staffId: string) => {
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);

  const todayEnd = new Date();
  todayEnd.setHours(23, 59, 59, 999);

  const [
    todayAssignedBookings,
    upcomingBookings,
    completedBookingsCount,
    recentAssignedSlots,
  ] = await Promise.all([
    prisma.booking.findMany({
      where: {
        slot: {
          staffSlots: { some: { staffId } },
          date: { gte: todayStart, lte: todayEnd },
        },
        status: { in: [BookingStatus.CONFIRMED, BookingStatus.PENDING] },
      },
      include: {
        service: true,
        slot: true,
        customer: { select: { id: true, email: true, profile: true } },
      },
      orderBy: { slot: { startTime: 'asc' } },
    }),
    prisma.booking.findMany({
      where: {
        slot: {
          staffSlots: { some: { staffId } },
          date: { gt: todayEnd },
        },
        status: { in: [BookingStatus.CONFIRMED, BookingStatus.PENDING] },
      },
      include: {
        service: true,
        slot: true,
        customer: { select: { id: true, email: true, profile: true } },
      },
      take: 10,
      orderBy: { slot: { date: 'asc' } },
    }),
    prisma.booking.count({
      where: {
        slot: { staffSlots: { some: { staffId } } },
        status: BookingStatus.COMPLETED,
      },
    }),
    prisma.slot.findMany({
      where: {
        staffSlots: { some: { staffId } },
        date: { gte: todayStart },
      },
      include: {
        service: true,
        _count: { select: { bookings: true } },
      },
      take: 8,
      orderBy: { date: 'asc' },
    }),
  ]);

  return {
    todayAssignedCount: todayAssignedBookings.length,
    upcomingServicesCount: upcomingBookings.length,
    completedServicesCount: completedBookingsCount,
    todayAssignedBookings,
    upcomingBookings,
    recentAssignedSlots,
  };
};

const getCustomerDashboardMeta = async (customerId: string) => {
  const now = new Date();

  const [
    currentSubscription,
    upcomingBookings,
    pastBookingsCount,
    completedBookingsCount,
    totalSpentResult,
    recentPayments,
  ] = await Promise.all([
    prisma.subscription.findFirst({
      where: {
        customerId,
        status: SubscriptionStatus.ACTIVE,
        endDate: { gte: now },
      },
      include: {
        plan: {
          include: {
            planServices: { include: { service: true } },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.booking.findMany({
      where: {
        customerId,
        status: { in: [BookingStatus.CONFIRMED, BookingStatus.PENDING] },
        slot: { date: { gte: new Date(new Date().setHours(0, 0, 0, 0)) } },
      },
      include: {
        service: true,
        slot: true,
        payment: true,
      },
      orderBy: { slot: { date: 'asc' } },
    }),
    prisma.booking.count({ where: { customerId } }),
    prisma.booking.count({ where: { customerId, status: BookingStatus.COMPLETED } }),
    prisma.payment.aggregate({
      where: {
        booking: { customerId },
        status: PaymentStatus.PAID,
      },
      _sum: { amount: true },
    }),
    prisma.payment.findMany({
      where: { booking: { customerId } },
      include: {
        booking: { include: { service: true } },
      },
      take: 5,
      orderBy: { createdAt: 'desc' },
    }),
  ]);

  return {
    currentSubscription,
    remainingCredits: currentSubscription ? currentSubscription.remainingCredits : 0,
    totalCredits: currentSubscription ? currentSubscription.totalCredits : 0,
    upcomingBookingsCount: upcomingBookings.length,
    totalBookingsCount: pastBookingsCount,
    completedBookingsCount,
    totalSpent: Number(totalSpentResult._sum.amount || 0),
    upcomingBookings,
    recentPayments,
  };
};

const getDashboardMeta = async (userId: string, userRole: string) => {
  if (userRole === UserRole.ADMIN) {
    return getAdminDashboardMeta();
  } else if (userRole === UserRole.STAFF) {
    return getStaffDashboardMeta(userId);
  } else {
    return getCustomerDashboardMeta(userId);
  }
};

export const MetaService = {
  getDashboardMeta,
};
