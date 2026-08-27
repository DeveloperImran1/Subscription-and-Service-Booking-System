import { z } from 'zod';
import { UserRole, UserStatus } from '@prisma/client';

const createStaff = z.object({
  body: z.object({
    email: z.string().email('Invalid email address'),
    password: z.string().min(6, 'Password must be at least 6 characters long'),
    fullName: z.string().min(2, 'Full name is required'),
    phone: z.string().optional(),
    address: z.string().optional(),
  }),
});

const updateProfile = z.object({
  body: z.object({
    fullName: z.string().min(2).optional(),
    phone: z.string().optional(),
    address: z.string().optional(),
    avatar: z.string().optional(),
  }),
});

const updateStatus = z.object({
  body: z.object({
    status: z.nativeEnum(UserStatus),
    role: z.nativeEnum(UserRole).optional(),
  }),
});

export const UserValidation = {
  createStaff,
  updateProfile,
  updateStatus,
};
