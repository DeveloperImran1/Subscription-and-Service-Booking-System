export type UserRole = 'ADMIN' | 'STAFF' | 'CUSTOMER';
export type UserStatus = 'ACTIVE' | 'INACTIVE' | 'BLOCKED';
export type ServiceStatus = 'ACTIVE' | 'INACTIVE';
export type SubscriptionStatus = 'ACTIVE' | 'EXPIRED' | 'CANCELLED';
export type BookingType = 'SUBSCRIPTION' | 'ONE_TIME';
export type BookingStatus = 'PENDING' | 'CONFIRMED' | 'COMPLETED' | 'CANCELLED';
export type PaymentStatus = 'PENDING' | 'PAID' | 'FAILED' | 'REFUNDED';
export type ActivityType =
  | 'USER_REGISTERED'
  | 'USER_LOGGED_IN'
  | 'SUBSCRIPTION_PURCHASED'
  | 'SUBSCRIPTION_CANCELLED'
  | 'BOOKING_CREATED'
  | 'BOOKING_CONFIRMED'
  | 'BOOKING_COMPLETED'
  | 'BOOKING_CANCELLED'
  | 'PAYMENT_COMPLETED'
  | 'REFUND_PROCESSED'
  | 'SERVICE_CREATED'
  | 'SLOT_CREATED';

export interface IUserProfile {
  id: string;
  userId: string;
  fullName: string;
  phone?: string;
  avatar?: string;
  address?: string;
}

export interface IUser {
  id: string;
  email: string;
  name?: string;
  phone?: string;
  role: UserRole;
  status: UserStatus;
  createdAt: string;
  profile?: IUserProfile;
  subscriptions?: ISubscription[];
}

export interface ICategory {
  id: string;
  name: string;
  slug: string;
  description?: string;
  icon?: string;
  createdAt: string;
  services?: IService[];
  _count?: {
    services: number;
  };
}

export interface IService {
  id: string;
  categoryId: string;
  name: string;
  slug: string;
  description: string;
  price: number;
  durationMin: number;
  status: ServiceStatus;
  image?: string;
  imageUrl?: string;
  createdAt: string;
  category?: ICategory;
  slots?: ISlot[];
  _count?: {
    slots: number;
    bookings: number;
  };
}

export interface ISubscriptionPlan {
  id: string;
  name: string;
  description: string;
  price: number;
  durationDays: number;
  serviceCredits: number;
  isActive: boolean;
  createdAt: string;
  planServices?: Array<{
    id: string;
    serviceId: string;
    service: IService;
  }>;
  _count?: {
    subscriptions: number;
  };
}

export interface ISubscription {
  id: string;
  customerId: string;
  subscriptionPlanId: string;
  startDate: string;
  endDate: string;
  totalCredits: number;
  remainingCredits: number;
  status: SubscriptionStatus;
  createdAt: string;
  plan?: ISubscriptionPlan;
  customer?: IUser;
}

export interface ISlot {
  id: string;
  serviceId: string;
  date: string;
  startTime: string;
  endTime: string;
  capacity: number;
  bookedCount: number;
  isActive: boolean;
  createdAt: string;
  service?: IService;
  staff?: IUser;
  staffSlots?: Array<{
    id: string;
    staffId: string;
    staff: IUser;
  }>;
}

export interface IPayment {
  id: string;
  bookingId: string;
  transactionId: string;
  amount: number;
  status: PaymentStatus;
  paymentMethod: string;
  paidAt?: string;
  refundedAt?: string;
  createdAt: string;
  booking?: IBooking;
}

export interface IBooking {
  id: string;
  bookingCode: string;
  customerId: string;
  serviceId: string;
  slotId: string;
  subscriptionId?: string;
  bookingType: BookingType;
  price: number;
  status: BookingStatus;
  createdAt: string;
  service: IService;
  slot: ISlot;
  subscription?: ISubscription;
  customer?: IUser;
  user?: IUser;
  payment?: IPayment;
}

export interface IActivityLog {
  id: string;
  userId?: string;
  action: ActivityType;
  description: string;
  metadata?: Record<string, unknown>;
  createdAt: string;
  user?: IUser;
}

export interface IAdminDashboardMeta {
  totalCustomers: number;
  totalStaff: number;
  totalServices: number;
  activeSubscriptions: number;
  todayBookingsCount: number;
  totalBookingsCount: number;
  todayRevenue: number;
  totalRevenue: number;
  completedBookingsCount: number;
  cancelledBookingsCount: number;
  pieChartData: Array<{ name: string; value: number; color: string }>;
  barChartData: Array<{ month: string; count: number; revenue: number }>;
  recentActivityLogs: IActivityLog[];
  recentBookings: IBooking[];
}

export interface IStaffDashboardMeta {
  todayAssignedCount: number;
  upcomingServicesCount: number;
  completedServicesCount: number;
  todayAssignedBookings: IBooking[];
  upcomingBookings: IBooking[];
  recentAssignedSlots: ISlot[];
}

export interface ICustomerDashboardMeta {
  currentSubscription?: ISubscription;
  remainingCredits: number;
  totalCredits: number;
  upcomingBookingsCount: number;
  totalBookingsCount: number;
  completedBookingsCount: number;
  totalSpent: number;
  upcomingBookings: IBooking[];
  recentPayments: IPayment[];
}
