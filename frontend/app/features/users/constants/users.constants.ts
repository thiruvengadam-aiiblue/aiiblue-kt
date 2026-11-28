import { AUTH_ROLES } from '@/features/auth/constants/auth.constants';
import type { UserRole } from '@/features/auth/types/auth.types';
import type { UserSortField, UserSortOrder } from '../types/user.types';

export const USER_ROLES = AUTH_ROLES;

export const USERS_ROUTE = '/users';

export const USERS_API_ENDPOINTS = {
  LIST: '/users',
  DETAIL: (userId: string) => `/users/${userId}`,
  ROLE: (userId: string) => `/users/${userId}/role`,
  STATUS: (userId: string) => `/users/${userId}/status`,
} as const;

export const USER_ROLE_OPTIONS = [
  { value: USER_ROLES.ADMIN, label: 'Administrator' },
  { value: USER_ROLES.EMPLOYEE, label: 'Employee' },
] as const;

export const USER_ROLE_FILTER_OPTIONS = [
  { value: '', label: 'All roles' },
  ...USER_ROLE_OPTIONS,
] as const;

export const USER_STATUS_FILTER_OPTIONS = [
  { value: '', label: 'All statuses' },
  { value: 'true', label: 'Active' },
  { value: 'false', label: 'Inactive' },
] as const;

export const USER_SORT_OPTIONS = [
  { value: 'created_at', label: 'Created date' },
  { value: 'email', label: 'Email' },
  { value: 'full_name', label: 'Name' },
  { value: 'role', label: 'Role' },
  { value: 'is_active', label: 'Status' },
] as const satisfies ReadonlyArray<{
  value: UserSortField;
  label: string;
}>;

export const USER_SORT_ORDER_OPTIONS = [
  { value: 'asc', label: 'Ascending' },
  { value: 'desc', label: 'Descending' },
] as const satisfies ReadonlyArray<{
  value: UserSortOrder;
  label: string;
}>;

export const USER_PAGE_SIZE_OPTIONS = [10, 20, 50] as const;

export const DEFAULT_USER_LIST_FILTERS = {
  search: '',
  role: null,
  isActive: null,
  page: 1,
  pageSize: 20,
  sortBy: 'created_at',
  sortOrder: 'asc',
} as const satisfies UserListFilterValues;

type UserListFilterValues = {
  search: string;
  role: UserRole | null;
  isActive: boolean | null;
  page: number;
  pageSize: number;
  sortBy: UserSortField;
  sortOrder: UserSortOrder;
};

export const USER_VALIDATION_MESSAGES = {
  EMAIL_REQUIRED: 'Email is required',
  EMAIL_INVALID: 'Enter a valid email address',
  FULL_NAME_REQUIRED: 'Full name is required',
  FULL_NAME_TOO_LONG: 'Full name must be 120 characters or fewer',
  PASSWORD_REQUIRED: 'Password is required',
  PASSWORD_TOO_SHORT: 'Password must be at least 12 characters',
  PASSWORD_TOO_LONG: 'Password must be 72 characters or fewer',
  PASSWORD_NEEDS_LETTER: 'Password must contain at least one letter',
  PASSWORD_NEEDS_NUMBER: 'Password must contain at least one number',
  ROLE_REQUIRED: 'Select a role',
} as const;

export const USER_STATUS_LABELS = {
  active: 'Active',
  inactive: 'Inactive',
} as const;
