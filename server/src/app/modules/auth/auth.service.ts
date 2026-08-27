import bcrypt from 'bcryptjs';
import httpStatus from 'http-status';
import { Secret } from 'jsonwebtoken';
import { UserRole, ActivityType } from '@prisma/client';
import config from '../../../config';
import { jwtHelpers } from '../../../helpers/jwtHelpers';
import ApiError from '../../errors/ApiError';
import prisma from '../../../shared/prisma';

interface IRegisterUser {
  email: string;
  password: string;
  fullName: string;
  phone?: string;
  address?: string;
}

interface ILoginUser {
  email: string;
  password: string;
}

const registerUser = async (payload: IRegisterUser) => {
  const existingUser = await prisma.user.findUnique({
    where: { email: payload.email },
  });

  if (existingUser) {
    throw new ApiError(httpStatus.CONFLICT, 'User with this email already exists!');
  }

  const hashedPassword = await bcrypt.hash(payload.password, config.salt_round);

  const result = await prisma.$transaction(async (tx) => {
    const newUser = await tx.user.create({
      data: {
        email: payload.email,
        password: hashedPassword,
        role: UserRole.CUSTOMER,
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

    await tx.activityLog.create({
      data: {
        userId: newUser.id,
        action: ActivityType.USER_REGISTERED,
        description: `New customer registered: ${newUser.profile?.fullName || newUser.email}`,
      },
    });

    return newUser;
  });

  const accessToken = jwtHelpers.generateToken(
    { id: result.id, email: result.email, role: result.role },
    config.jwt.secret as Secret,
    config.jwt.expires_in,
  );

  const refreshToken = jwtHelpers.generateToken(
    { id: result.id, email: result.email, role: result.role },
    config.jwt.refresh_secret as Secret,
    config.jwt.refresh_expires_in,
  );

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { password: _, ...userWithoutPassword } = result;

  return {
    accessToken,
    refreshToken,
    user: userWithoutPassword,
  };
};

const loginUser = async (payload: ILoginUser) => {
  const user = await prisma.user.findUnique({
    where: { email: payload.email },
    include: {
      profile: true,
    },
  });

  if (!user) {
    throw new ApiError(httpStatus.UNAUTHORIZED, 'Invalid email or password');
  }

  if (user.status !== 'ACTIVE') {
    throw new ApiError(httpStatus.FORBIDDEN, `Your account is ${user.status.toLowerCase()}!`);
  }

  const isPasswordMatched = await bcrypt.compare(payload.password, user.password);
  if (!isPasswordMatched) {
    throw new ApiError(httpStatus.UNAUTHORIZED, 'Invalid email or password');
  }

  const accessToken = jwtHelpers.generateToken(
    { id: user.id, email: user.email, role: user.role },
    config.jwt.secret as Secret,
    config.jwt.expires_in,
  );

  const refreshToken = jwtHelpers.generateToken(
    { id: user.id, email: user.email, role: user.role },
    config.jwt.refresh_secret as Secret,
    config.jwt.refresh_expires_in,
  );

  await prisma.activityLog.create({
    data: {
      userId: user.id,
      action: ActivityType.USER_LOGGED_IN,
      description: `User logged in: ${user.profile?.fullName || user.email} (${user.role})`,
    },
  });

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { password: _, ...userWithoutPassword } = user;

  return {
    accessToken,
    refreshToken,
    user: userWithoutPassword,
  };
};

const refreshToken = async (token: string) => {
  let verifiedToken;
  try {
    verifiedToken = jwtHelpers.verifyToken(token, config.jwt.refresh_secret as Secret);
  } catch (err) {
    throw new ApiError(httpStatus.UNAUTHORIZED, 'Invalid Refresh Token');
  }

  const user = await prisma.user.findUnique({
    where: { id: verifiedToken.id },
  });

  if (!user || user.status !== 'ACTIVE') {
    throw new ApiError(httpStatus.UNAUTHORIZED, 'User no longer exists or is inactive');
  }

  const newAccessToken = jwtHelpers.generateToken(
    { id: user.id, email: user.email, role: user.role },
    config.jwt.secret as Secret,
    config.jwt.expires_in,
  );

  return {
    accessToken: newAccessToken,
  };
};

const getMe = async (userId: string) => {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: {
      profile: true,
      subscriptions: {
        where: { status: 'ACTIVE' },
        include: { plan: true },
      },
    },
  });

  if (!user) {
    throw new ApiError(httpStatus.NOT_FOUND, 'User not found');
  }

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { password: _, ...userWithoutPassword } = user;
  return userWithoutPassword;
};

export const AuthService = {
  registerUser,
  loginUser,
  refreshToken,
  getMe,
};
