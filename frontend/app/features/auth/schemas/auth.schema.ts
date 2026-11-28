import { z } from 'zod';

import { AUTH_ROLES, AUTH_VALIDATION_MESSAGES } from '../constants/auth.constants';

const apiUserSchema = z.object({
  id: z.string().uuid(),
  email: z.email(),
  full_name: z.string().min(1),
  role: z.enum([AUTH_ROLES.ADMIN, AUTH_ROLES.EMPLOYEE]),
  is_active: z.boolean(),
  created_at: z.string(),
});

export const authUserSchema = z.object({
  id: z.string().uuid(),
  email: z.email(),
  fullName: z.string().min(1),
  role: z.enum([AUTH_ROLES.ADMIN, AUTH_ROLES.EMPLOYEE]),
  isActive: z.boolean(),
  createdAt: z.string(),
});

/** Shared shape of POST /auth/login and GET /auth/me. */
export const authSessionResponseSchema = z
  .object({
    csrf_token: z.string().min(1),
    user: apiUserSchema,
  })
  .transform(({ csrf_token, user }) => ({
    csrfToken: csrf_token,
    user: {
      id: user.id,
      email: user.email,
      fullName: user.full_name,
      role: user.role,
      isActive: user.is_active,
      createdAt: user.created_at,
    },
  }));

export const loginSchema = z.object({
  email: z
    .string()
    .min(1, AUTH_VALIDATION_MESSAGES.EMAIL_REQUIRED)
    .email(AUTH_VALIDATION_MESSAGES.EMAIL_INVALID),
  password: z.string().min(1, AUTH_VALIDATION_MESSAGES.PASSWORD_REQUIRED),
});
