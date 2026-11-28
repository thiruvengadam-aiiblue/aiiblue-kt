export const AUTH_ROUTES = {
  HOME: '/',
  LOGIN: '/login',
  DASHBOARD: '/dashboard',
} as const;

export const AUTH_DEFAULT_REDIRECT = AUTH_ROUTES.DASHBOARD;
export const AUTH_REDIRECT_PARAM = 'next';

export const AUTH_API_ENDPOINTS = {
  LOGIN: '/auth/login',
  LOGOUT: '/auth/logout',
  ME: '/auth/me',
  CSRF: '/auth/csrf',
} as const;

export const AUTH_ROLES = {
  ADMIN: 'ADMIN',
  EMPLOYEE: 'EMPLOYEE',
} as const;

export const AUTH_VALIDATION_MESSAGES = {
  EMAIL_REQUIRED: 'Email is required',
  EMAIL_INVALID: 'Enter a valid email address',
  PASSWORD_REQUIRED: 'Password is required',
  LOGIN_FAILED: 'Unable to sign in. Please try again.',
} as const;

export { CSRF_HEADER_NAME } from '@/lib/api/api-client';
