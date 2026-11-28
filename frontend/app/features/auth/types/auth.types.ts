import type { z } from 'zod';

import type { authUserSchema, loginSchema } from '../schemas/auth.schema';

export type AuthUser = z.infer<typeof authUserSchema>;
export type UserRole = AuthUser['role'];
export type LoginCredentials = z.infer<typeof loginSchema>;

/** Authentication data kept in memory; the session token never leaves its HttpOnly cookie. */
export type AuthSession = {
  user: AuthUser;
  csrfToken: string;
};

export type AuthStatus = 'loading' | 'authenticated' | 'unauthenticated';
