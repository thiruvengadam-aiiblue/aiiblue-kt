import '@testing-library/jest-dom/vitest';
import { useState, type ReactNode } from 'react';
import { act, renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
  clearCsrfToken,
  getCsrfToken,
  setCsrfToken,
  UNAUTHORIZED_EVENT,
} from '@/lib/api/api-client';

const { getCurrentUser, loginRequest, logoutRequest } = vi.hoisted(() => ({
  getCurrentUser: vi.fn(),
  loginRequest: vi.fn(),
  logoutRequest: vi.fn(),
}));

vi.mock('@/features/auth/api/auth.api', () => ({
  getCurrentUser,
  login: loginRequest,
  logout: logoutRequest,
}));

import { AuthProvider } from './auth-provider';
import { useAuth } from '../hooks/use-auth';
import type { AuthSession, LoginCredentials } from '../types/auth.types';

const session: AuthSession = {
  csrfToken: 'csrf-123',
  user: {
    id: '3f4a9c28-1d6b-4f8a-9c2e-7b5d0a1e6f34',
    email: 'admin@example.com',
    fullName: 'Ada Administrator',
    role: 'ADMIN',
    isActive: true,
    createdAt: '2026-01-12T09:30:00Z',
  },
};

const credentials: LoginCredentials = {
  email: 'admin@example.com',
  password: 'StrongPass123',
};

function Wrapper({ children }: { children: ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
      }),
  );

  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>{children}</AuthProvider>
    </QueryClientProvider>
  );
}

beforeEach(() => {
  getCurrentUser.mockReset();
  loginRequest.mockReset();
  logoutRequest.mockReset();
  clearCsrfToken();
});

describe('AuthProvider', () => {
  it('reports loading before the session request resolves', () => {
    getCurrentUser.mockImplementation(() => new Promise(() => {}));

    const { result } = renderHook(() => useAuth(), { wrapper: Wrapper });

    expect(result.current.status).toBe('loading');
    expect(result.current.user).toBeNull();
  });

  it('restores an authenticated session once', async () => {
    getCurrentUser.mockResolvedValue(session);

    const { result, rerender } = renderHook(() => useAuth(), { wrapper: Wrapper });
    rerender();

    await waitFor(() => expect(result.current.status).toBe('authenticated'));
    expect(result.current.user).toEqual(session.user);
    expect(getCsrfToken()).toBe(session.csrfToken);
    expect(getCurrentUser).toHaveBeenCalledTimes(1);
  });

  it('reports an unauthenticated state when no session exists', async () => {
    getCurrentUser.mockResolvedValue(null);

    const { result } = renderHook(() => useAuth(), { wrapper: Wrapper });

    await waitFor(() => expect(result.current.status).toBe('unauthenticated'));
    expect(result.current.user).toBeNull();
  });

  it('stores the authenticated user after login', async () => {
    getCurrentUser.mockResolvedValue(null);
    loginRequest.mockResolvedValue(session);

    const { result } = renderHook(() => useAuth(), { wrapper: Wrapper });
    await waitFor(() => expect(result.current.status).toBe('unauthenticated'));

    await act(async () => {
      await result.current.login(credentials);
    });

    await waitFor(() => expect(result.current.status).toBe('authenticated'));
    expect(result.current.user).toEqual(session.user);
    expect(getCsrfToken()).toBe(session.csrfToken);
  });

  it('clears authentication state on logout', async () => {
    getCurrentUser.mockResolvedValue(session);
    logoutRequest.mockResolvedValue(undefined);

    const { result } = renderHook(() => useAuth(), { wrapper: Wrapper });
    await waitFor(() => expect(result.current.status).toBe('authenticated'));
    setCsrfToken(session.csrfToken);

    await act(async () => {
      await result.current.logout();
    });

    expect(logoutRequest).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(result.current.status).toBe('unauthenticated'));
    expect(result.current.user).toBeNull();
    expect(getCsrfToken()).toBeNull();
  });

  it('clears state when a 401 is reported by the API client', async () => {
    getCurrentUser.mockResolvedValue(session);

    const { result } = renderHook(() => useAuth(), { wrapper: Wrapper });
    await waitFor(() => expect(result.current.status).toBe('authenticated'));

    act(() => {
      window.dispatchEvent(new CustomEvent(UNAUTHORIZED_EVENT));
    });

    await waitFor(() => expect(result.current.status).toBe('unauthenticated'));
    expect(result.current.user).toBeNull();
  });

  it('can explicitly restore the session', async () => {
    getCurrentUser.mockResolvedValue(session);

    const { result } = renderHook(() => useAuth(), { wrapper: Wrapper });
    await waitFor(() => expect(result.current.status).toBe('authenticated'));

    await act(async () => {
      await result.current.refreshSession();
    });

    expect(getCurrentUser).toHaveBeenCalledTimes(2);
    expect(result.current.user).toEqual(session.user);
  });
});
