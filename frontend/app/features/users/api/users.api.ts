import { apiClient } from '@/lib/api/api-client';

import { USERS_API_ENDPOINTS } from '../constants/users.constants';
import type {
  CreateUserFormValues,
  UpdateUserFormValues,
  User,
  UserListFilters,
  UserListResponse,
  UserRole,
} from '../types/user.types';
import {
  userListResponseSchema,
  userSchema,
} from '../types/user.types';
import { userFiltersToSearchParams } from '../utils/user-filters';

export async function listUsers(
  filters: UserListFilters,
): Promise<UserListResponse> {
  const { data } = await apiClient.get<unknown>(USERS_API_ENDPOINTS.LIST, {
    params: userFiltersToSearchParams(filters),
  });

  return userListResponseSchema.parse(data);
}

export async function getUser(userId: string): Promise<User> {
  const { data } = await apiClient.get<unknown>(USERS_API_ENDPOINTS.DETAIL(userId));
  return userSchema.parse(data);
}

export async function createUser(values: CreateUserFormValues): Promise<User> {
  const { data } = await apiClient.post<unknown>(USERS_API_ENDPOINTS.LIST, {
    email: values.email.trim().toLowerCase(),
    full_name: values.fullName,
    password: values.password,
    role: values.role,
  });

  return userSchema.parse(data);
}

export async function updateUser(
  userId: string,
  values: UpdateUserFormValues,
): Promise<User> {
  const { data } = await apiClient.patch<unknown>(
    USERS_API_ENDPOINTS.DETAIL(userId),
    {
      email: values.email.trim().toLowerCase(),
      full_name: values.fullName,
    },
  );

  return userSchema.parse(data);
}

export async function changeUserRole(
  userId: string,
  role: UserRole,
): Promise<User> {
  const { data } = await apiClient.patch<unknown>(
    USERS_API_ENDPOINTS.ROLE(userId),
    { role },
  );

  return userSchema.parse(data);
}

export async function changeUserStatus(
  userId: string,
  isActive: boolean,
): Promise<User> {
  const { data } = await apiClient.patch<unknown>(
    USERS_API_ENDPOINTS.STATUS(userId),
    { is_active: isActive },
  );

  return userSchema.parse(data);
}
