import { z } from 'zod';

const registerUser = z.object({
  body: z.object({
    email: z.string().email('Invalid email address format'),
    password: z.string().min(6, 'Password must be at least 6 characters'),
    fullName: z.string().min(2, 'Full name must be at least 2 characters'),
    phone: z.string().optional(),
    address: z.string().optional(),
  }),
});

const loginUser = z.object({
  body: z.object({
    email: z.string().email('Invalid email address format'),
    password: z.string().min(1, 'Password is required'),
  }),
});

const refreshToken = z.object({
  cookies: z.object({
    refreshToken: z.string().min(1, 'Refresh token is required in cookies'),
  }),
});

export const AuthValidation = {
  register: registerUser,
  registerUser,
  login: loginUser,
  loginUser,
  refreshToken,
};
