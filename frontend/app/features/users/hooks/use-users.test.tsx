import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { DEFAULT_USER_LIST_FILTERS } from '../constants/users.constants';
import type { User } from '../types/user.types';
import {
  useChangeUserRole,
  useChangeUserStatus,
  useCreateUser,
  useUpdateUser,
  useUsers,
} from './use-users';

const user: User = {
  id: '9c8e7d6c-5b4a-4f3e-8d2c-1b0a9f8e7d6c',
  email: 'ada@example.com',
  fullName: 'Ada Lovelace',
  role: 'EMPLOYEE',
  isActive: true,
  createdAt: '2026-01-12T09:30:00Z',
};

const mocks = vi.hoisted(() => ({
  listUsers: vi.fn(),
  createUser: vi.fn(),
  updateUser: vi.fn(),
  changeUserRole: vi.fn(),
  changeUserStatus: vi.fn(),
}));

vi.mock('../api/users.api', () => mocks);

let queryClient: QueryClient;

function wrapper({ children }: { children: ReactNode }) {
  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
}

beforeEach(() => {
  queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });
  vi.clearAllMocks();
  mocks.listUsers.mockResolvedValue({
    items: [user],
    total: 1,
    page: 1,
    pageSize: 20,
  });
  mocks.createUser.mockResolvedValue(user);
  mocks.updateUser.mockResolvedValue(user);
  mocks.changeUserRole.mockResolvedValue({ ...user, role: 'ADMIN' });
  mocks.changeUserStatus.mockResolvedValue({ ...user, isActive: false });
});

describe('users hooks', () => {
  it('fetches the filtered list and exposes the total', async () => {
    const { result } = renderHook(
      () => useUsers(DEFAULT_USER_LIST_FILTERS),
      { wrapper },
    );

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(mocks.listUsers).toHaveBeenCalledWith(DEFAULT_USER_LIST_FILTERS);
    expect(result.current.data?.total).toBe(1);
  });

  it('invalidates user queries and caches the result after each mutation', async () => {
    const invalidate = vi.spyOn(queryClient, 'invalidateQueries');

    const create = renderHook(() => useCreateUser(), { wrapper });
    await act(async () => {
      await create.result.current.mutateAsync({
        email: 'ada@example.com',
        fullName: 'Ada Lovelace',
        password: 'StrongPass123',
        role: 'EMPLOYEE',
      });
    });

    const update = renderHook(() => useUpdateUser(), { wrapper });
    await act(async () => {
      await update.result.current.mutateAsync({
        userId: user.id,
        values: { email: 'ada@example.com', fullName: 'Ada Lovelace' },
      });
    });

    const role = renderHook(() => useChangeUserRole(), { wrapper });
    await act(async () => {
      await role.result.current.mutateAsync({ userId: user.id, role: 'ADMIN' });
    });

    const status = renderHook(() => useChangeUserStatus(), { wrapper });
    await act(async () => {
      await status.result.current.mutateAsync({
        userId: user.id,
        isActive: false,
      });
    });

    expect(invalidate).toHaveBeenCalledTimes(4);
    expect(invalidate).toHaveBeenCalledWith(
      expect.objectContaining({ queryKey: ['users'] }),
    );
    expect(queryClient.getQueryData(['users', 'detail', user.id])).toBeDefined();
  });
});
