import bcrypt from 'bcryptjs';
import httpStatus from 'http-status';
import { Prisma, UserRole, UserStatus } from '@prisma/client';
import config from '../../../config';
import ApiError from '../../errors/ApiError';
import prisma from '../../../shared/prisma';
import { paginationHelper } from '../../../helpers/paginationHelper';

interface IFilterOptions {
  searchTerm?: string;
  role?: UserRole;
  status?: UserStatus;
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

const getAllUsers = async (filters: IFilterOptions) => {
  const { searchTerm, role, status, ...paginationOptions } = filters;
  const { page, limit, skip, sortBy, sortOrder } = paginationHelper.calculatePagination(paginationOptions);

  const andConditions: Prisma.UserWhereInput[] = [];

  if (searchTerm) {
    andConditions.push({
      OR: [
        { email: { contains: searchTerm, mode: 'insensitive' } },
        { profile: { fullName: { contains: searchTerm, mode: 'insensitive' } } },
        { profile: { phone: { contains: searchTerm, mode: 'insensitive' } } },
      ],
    });
  }

  if (role) {
    andConditions.push({ role });
  }

  if (status) {
    andConditions.push({ status });
  }

  const whereConditions: Prisma.UserWhereInput = andConditions.length > 0 ? { AND: andConditions } : {};

  const [users, total] = await Promise.all([
    prisma.user.findMany({
      where: whereConditions,
      skip,
      take: limit,
      orderBy: { [sortBy]: sortOrder },
      select: {
        id: true,
        email: true,
        role: true,
        status: true,
        createdAt: true,
        updatedAt: true,
        profile: true,
      },
    }),
    prisma.user.count({ where: whereConditions }),
  ]);

  return {
    meta: {
      page,
      limit,
      total,
      totalPage: Math.ceil(total / limit),
    },
    data: users,
  };
};

const createStaff = async (payload: {
  email: string;
  password: string;
  fullName: string;
  phone?: string;
  address?: string;
}) => {
  const existingUser = await prisma.user.findUnique({
    where: { email: payload.email },
  });

  if (existingUser) {
    throw new ApiError(httpStatus.CONFLICT, 'User with this email already exists!');
  }

  const hashedPassword = await bcrypt.hash(payload.password, config.salt_round);

  const staff = await prisma.user.create({
    data: {
      email: payload.email,
      password: hashedPassword,
      role: UserRole.STAFF,
      status: UserStatus.ACTIVE,
      profile: {
        create: {
          fullName: payload.fullName,
          phone: payload.phone,
          address: payload.address,
        },
      },
    },
    include: {
      profile: true,
    },
  });

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { password: _, ...result } = staff;
  return result;
};

const getStaffMembers = async () => {
  return prisma.user.findMany({
    where: { role: UserRole.STAFF, status: UserStatus.ACTIVE },
    select: {
      id: true,
      email: true,
      role: true,
      profile: true,
    },
  });
};

const updateUserStatus = async (id: string, payload: { status: UserStatus; role?: UserRole }) => {
  const user = await prisma.user.findUnique({ where: { id } });
  if (!user) {
    throw new ApiError(httpStatus.NOT_FOUND, 'User not found!');
  }

  const updatedUser = await prisma.user.update({
    where: { id },
    data: payload,
    select: {
      id: true,
      email: true,
      role: true,
      status: true,
      profile: true,
    },
  });

  return updatedUser;
};

const updateProfile = async (userId: string, payload: { fullName?: string; phone?: string; address?: string; avatar?: string }) => {
  const profile = await prisma.profile.upsert({
    where: { userId },
    update: payload,
    create: {
      userId,
      fullName: payload.fullName || 'User',
      phone: payload.phone,
      address: payload.address,
      avatar: payload.avatar,
    },
  });

  return profile;
};

export const UserService = {
  getAllUsers,
  createStaff,
  getStaffMembers,
  updateUserStatus,
  updateProfile,
};
