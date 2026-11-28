'use client';

import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { useSearchParams } from 'next/navigation';
import { useMemo } from 'react';

import * as usersApi from '../api/users.api';
import { parseUserListFilters } from '../utils/user-filters';
import type {
  CreateUserFormValues,
  UpdateUserFormValues,
  User,
  UserListFilters,
  UserRole,
} from '../types/user.types';

export const userKeys = {
  all: ['users'] as const,
  lists: () => [...userKeys.all, 'list'] as const,
  list: (filters: UserListFilters) => [...userKeys.lists(), filters] as const,
  details: () => [...userKeys.all, 'detail'] as const,
  detail: (userId: string) => [...userKeys.details(), userId] as const,
};

export function useUserListFilters(): UserListFilters {
  const searchParams = useSearchParams();
  const query = searchParams.toString();

  return useMemo(
    () => parseUserListFilters(new URLSearchParams(query)),
    [query],
  );
}

export function useUsers(
  filters: UserListFilters,
  options: { enabled?: boolean } = {},
) {
  return useQuery({
    queryKey: userKeys.list(filters),
    queryFn: () => usersApi.listUsers(filters),
    placeholderData: keepPreviousData,
    enabled: options.enabled ?? true,
  });
}

export function useUser(userId: string | null) {
  return useQuery({
    queryKey: userKeys.detail(userId ?? 'none'),
    queryFn: () => {
      if (!userId) throw new Error('A user ID is required');
      return usersApi.getUser(userId);
    },
    enabled: Boolean(userId),
  });
}

function useUserMutation() {
  const queryClient = useQueryClient();

  function syncUser(user: User) {
    queryClient.setQueryData(userKeys.detail(user.id), user);
    void queryClient.invalidateQueries({ queryKey: userKeys.all });
  }

  return { syncUser };
}

export function useCreateUser() {
  const { syncUser } = useUserMutation();

  return useMutation({
    mutationFn: (values: CreateUserFormValues) => usersApi.createUser(values),
    onSuccess: syncUser,
  });
}

export function useUpdateUser() {
  const { syncUser } = useUserMutation();

  return useMutation({
    mutationFn: ({
      userId,
      values,
    }: {
      userId: string;
      values: UpdateUserFormValues;
    }) => usersApi.updateUser(userId, values),
    onSuccess: syncUser,
  });
}

export function useChangeUserRole() {
  const { syncUser } = useUserMutation();

  return useMutation({
    mutationFn: ({ userId, role }: { userId: string; role: UserRole }) =>
      usersApi.changeUserRole(userId, role),
    onSuccess: syncUser,
  });
}

export function useChangeUserStatus() {
  const { syncUser } = useUserMutation();

  return useMutation({
    mutationFn: ({ userId, isActive }: { userId: string; isActive: boolean }) =>
      usersApi.changeUserStatus(userId, isActive),
    onSuccess: syncUser,
  });
}
