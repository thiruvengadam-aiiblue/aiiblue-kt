import { AxiosHeaders } from 'axios';
import MockAdapter from 'axios-mock-adapter';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';

import {
  apiClient,
  clearCsrfToken,
  CSRF_HEADER_NAME,
  setCsrfToken,
} from '@/lib/api/api-client';

import { DEFAULT_USER_LIST_FILTERS } from '../constants/users.constants';
import type { CreateUserFormValues } from '../types/user.types';
import {
  changeUserRole,
  changeUserStatus,
  createUser,
  getUser,
  listUsers,
  updateUser,
} from './users.api';

const mock = new MockAdapter(apiClient);

const userId = '3f4a9c28-1d6b-4f8a-9c2e-7b5d0a1e6f34';
const otherUserId = '8f4a9c28-1d6b-4f8a-9c2e-7b5d0a1e6f35';

const apiUser = {
  id: userId,
  email: 'ada@example.com',
  full_name: 'Ada Lovelace',
  role: 'ADMIN',
  is_active: true,
  created_at: '2026-01-12T09:30:00Z',
};

function requestHeader(headers: unknown, name: string): string | undefined {
  if (headers instanceof AxiosHeaders) {
    const value = headers.get(name);
    return typeof value === 'string' ? value : undefined;
  }
  if (!headers || typeof headers !== 'object') return undefined;

  const value = (headers as Record<string, unknown>)[name];
  return typeof value === 'string' ? value : undefined;
}

function requestBody(data: unknown): Record<string, unknown> {
  return JSON.parse(String(data)) as Record<string, unknown>;
}

const createValues: CreateUserFormValues = {
  email: '  ADA@Example.com  ',
  fullName: 'Ada Lovelace',
  password: 'StrongPass123',
  role: 'ADMIN',
};

beforeEach(() => {
  mock.reset();
  clearCsrfToken();
});

afterAll(() => {
  mock.restore();
});

describe('users API', () => {
  it('lists users with the exact query contract and maps the response', async () => {
    mock.onGet('/users').reply(200, {
      items: [apiUser],
      total: 1,
      page: 2,
      page_size: 10,
    });

    const result = await listUsers({
      ...DEFAULT_USER_LIST_FILTERS,
      search: 'ada',
      role: 'ADMIN',
      isActive: true,
      page: 2,
      pageSize: 10,
      sortBy: 'email',
      sortOrder: 'desc',
    });

    const params = mock.history.get[0]?.params as URLSearchParams;
    expect(params.get('search')).toBe('ada');
    expect(params.get('role')).toBe('ADMIN');
    expect(params.get('is_active')).toBe('true');
    expect(params.get('page')).toBe('2');
    expect(params.get('page_size')).toBe('10');
    expect(params.get('sort_by')).toBe('email');
    expect(params.get('sort_order')).toBe('desc');
    expect(result).toMatchObject({
      total: 1,
      page: 2,
      pageSize: 10,
      items: [
        {
          id: userId,
          email: 'ada@example.com',
          fullName: 'Ada Lovelace',
          role: 'ADMIN',
          isActive: true,
          createdAt: '2026-01-12T09:30:00Z',
        },
      ],
    });
  });

  it('fetches one user by ID', async () => {
    mock.onGet(`/users/${userId}`).reply(200, apiUser);

    const user = await getUser(userId);

    expect(mock.history.get[0]?.url).toBe(`/users/${userId}`);
    expect(user.fullName).toBe('Ada Lovelace');
    expect(user).not.toHaveProperty('password');
  });

  it('creates a user with snake_case fields and the CSRF header', async () => {
    setCsrfToken('csrf-123');
    mock.onPost('/users').reply(201, apiUser);

    const user = await createUser(createValues);

    expect(requestBody(mock.history.post[0]?.data)).toEqual({
      email: 'ada@example.com',
      full_name: 'Ada Lovelace',
      password: 'StrongPass123',
      role: 'ADMIN',
    });
    expect(requestHeader(mock.history.post[0]?.headers, CSRF_HEADER_NAME)).toBe(
      'csrf-123',
    );
    expect(user.id).toBe(userId);
  });

  it('updates profile fields without sending password or role', async () => {
    setCsrfToken('csrf-123');
    mock.onPatch(`/users/${otherUserId}`).reply(200, apiUser);

    await updateUser(otherUserId, {
      email: 'GRACE@Example.com',
      fullName: 'Grace Hopper',
    });

    expect(requestBody(mock.history.patch[0]?.data)).toEqual({
      email: 'grace@example.com',
      full_name: 'Grace Hopper',
    });
  });

  it('uses the dedicated role and status endpoints', async () => {
    setCsrfToken('csrf-123');
    mock.onPatch(`/users/${otherUserId}/role`).reply(200, apiUser);
    mock.onPatch(`/users/${otherUserId}/status`).reply(200, apiUser);

    await changeUserRole(otherUserId, 'ADMIN');
    await changeUserStatus(otherUserId, false);

    expect(mock.history.patch[0]?.url).toBe(`/users/${otherUserId}/role`);
    expect(requestBody(mock.history.patch[0]?.data)).toEqual({ role: 'ADMIN' });
    expect(mock.history.patch[1]?.url).toBe(`/users/${otherUserId}/status`);
    expect(requestBody(mock.history.patch[1]?.data)).toEqual({ is_active: false });
  });

  it('rejects malformed API responses', async () => {
    mock.onGet(`/users/${userId}`).reply(200, {
      ...apiUser,
      role: 'OWNER',
    });

    await expect(getUser(userId)).rejects.toThrow();
  });
});
