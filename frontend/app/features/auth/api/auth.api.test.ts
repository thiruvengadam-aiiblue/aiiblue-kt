import { AxiosHeaders } from 'axios';
import MockAdapter from 'axios-mock-adapter';
import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  apiClient,
  clearCsrfToken,
  CSRF_HEADER_NAME,
  setCsrfToken,
  UNAUTHORIZED_EVENT,
} from '@/lib/api/api-client';

import { AUTH_API_ENDPOINTS } from '../constants/auth.constants';
import { getCurrentUser, login, logout } from './auth.api';
import type { LoginCredentials } from '../types/auth.types';

const mock = new MockAdapter(apiClient);

const storage = {
  length: 0,
  clear: vi.fn(),
  getItem: vi.fn(),
  key: vi.fn(),
  removeItem: vi.fn(),
  setItem: vi.fn(),
};

const credentials: LoginCredentials = {
  email: 'admin@example.com',
  password: 'StrongPass123',
};

function headerValue(
  config: { headers?: unknown } | undefined,
  name: string,
): string | undefined {
  const headers = config?.headers;
  if (!headers || typeof headers !== 'object') return undefined;

  if (headers instanceof AxiosHeaders) {
    const value = headers.get(name);
    return typeof value === 'string' ? value : undefined;
  }

  const entry = Object.entries(headers).find(
    ([key]) => key.toLowerCase() === name.toLowerCase(),
  );
  return typeof entry?.[1] === 'string' ? entry[1] : undefined;
}

const responseBody = {
  access_token: 'session-token-must-not-be-stored',
  token_type: 'bearer',
  expires_in: 604800,
  csrf_token: 'csrf-123',
  user: {
    id: '3f4a9c28-1d6b-4f8a-9c2e-7b5d0a1e6f34',
    email: 'admin@example.com',
    full_name: 'Ada Administrator',
    role: 'ADMIN',
    is_active: true,
    created_at: '2026-01-12T09:30:00Z',
  },
};

beforeEach(() => {
  vi.stubGlobal('localStorage', storage);
  vi.stubGlobal('sessionStorage', storage);
  mock.reset();
  clearCsrfToken();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

afterAll(() => {
  mock.restore();
});

describe('auth API', () => {
  it('logs in with credentials via the existing client and maps the response', async () => {
    mock.onPost(AUTH_API_ENDPOINTS.LOGIN).reply(200, responseBody);

    const session = await login(credentials);

    expect(session).toEqual({
      csrfToken: 'csrf-123',
      user: {
        id: responseBody.user.id,
        email: 'admin@example.com',
        fullName: 'Ada Administrator',
        role: 'ADMIN',
        isActive: true,
        createdAt: '2026-01-12T09:30:00Z',
      },
    });
    expect(JSON.parse(mock.history.post[0].data ?? '{}')).toEqual(credentials);
    expect(apiClient.defaults.withCredentials).toBe(true);
    expect(storage.setItem).not.toHaveBeenCalled();
    expect(storage.getItem).not.toHaveBeenCalled();
  });

  it('deduplicates concurrent login requests', async () => {
    let resolveRequest: (value: [number, unknown]) => void = () => {};
    const responsePromise = new Promise<[number, unknown]>((resolve) => {
      resolveRequest = resolve;
    });
    mock.onPost(AUTH_API_ENDPOINTS.LOGIN).reply(() => responsePromise);

    const first = login(credentials);
    const second = login(credentials);

    expect(second).toBe(first);
    resolveRequest([200, responseBody]);
    await first;
    expect(mock.history.post).toHaveLength(1);
  });

  it('restores the session from /auth/me', async () => {
    mock.onGet(AUTH_API_ENDPOINTS.ME).reply(200, responseBody);
    setCsrfToken('stale-token');

    const session = await getCurrentUser();

    expect(session?.user.email).toBe('admin@example.com');
    expect(session?.csrfToken).toBe('csrf-123');
    expect(headerValue(mock.history.get[0], 'Authorization')).toBeUndefined();
  });

  it('treats a 401 from /auth/me as an expired session', async () => {
    mock.onGet(AUTH_API_ENDPOINTS.ME).reply(401, { detail: 'Authentication required' });
    setCsrfToken('stale-token');

    await expect(getCurrentUser()).resolves.toBeNull();
    expect(storage.setItem).not.toHaveBeenCalled();
  });

  it('sends the in-memory CSRF token on logout', async () => {
    mock.onPost(AUTH_API_ENDPOINTS.LOGOUT).reply(200, { message: 'Logged out successfully' });
    setCsrfToken('csrf-123');

    await logout();

    expect(headerValue(mock.history.post[0], CSRF_HEADER_NAME)).toBe('csrf-123');
    expect(headerValue(mock.history.post[0], 'Authorization')).toBeUndefined();
  });

  it('broadcasts 401 responses except for failed login attempts', async () => {
    const listener = vi.fn();
    window.addEventListener(UNAUTHORIZED_EVENT, listener);
    mock.onGet(AUTH_API_ENDPOINTS.ME).reply(401, { detail: 'Authentication required' });
    mock.onPost(AUTH_API_ENDPOINTS.LOGIN).reply(401, { detail: 'Invalid email or password' });

    await expect(getCurrentUser()).resolves.toBeNull();
    await expect(login(credentials)).rejects.toThrow();

    expect(listener).toHaveBeenCalledTimes(1);
    window.removeEventListener(UNAUTHORIZED_EVENT, listener);
  });
});
