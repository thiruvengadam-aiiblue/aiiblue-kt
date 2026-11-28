'use client';

import { useCallback, useEffect, useMemo, type ReactNode } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { clearCsrfToken, setCsrfToken, UNAUTHORIZED_EVENT } from '@/lib/api/api-client';

import * as authApi from '../api/auth.api';
import { AuthContext, type AuthContextValue } from '../hooks/use-auth';
import type { AuthSession, LoginCredentials } from '../types/auth.types';

export const authSessionKey = ['auth', 'session'] as const;

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();

  const sessionQuery = useQuery<AuthSession | null>({
    queryKey: authSessionKey,
    queryFn: authApi.getCurrentUser,
    retry: false,
    staleTime: Infinity,
    refetchOnWindowFocus: false,
  });

  const session = sessionQuery.data ?? null;
  const user = session?.user ?? null;
  const status = sessionQuery.isPending
    ? 'loading'
    : session?.user
      ? 'authenticated'
      : 'unauthenticated';

  const clearSession = useCallback(() => {
    clearCsrfToken();
    queryClient.setQueryData(authSessionKey, null);
  }, [queryClient]);

  useEffect(() => {
    if (session) {
      setCsrfToken(session.csrfToken);
    }
  }, [session]);

  useEffect(() => {
    function handleUnauthorized() {
      clearSession();
    }

    window.addEventListener(UNAUTHORIZED_EVENT, handleUnauthorized);
    return () => window.removeEventListener(UNAUTHORIZED_EVENT, handleUnauthorized);
  }, [clearSession]);

  const loginMutation = useMutation({
    mutationFn: (credentials: LoginCredentials) => authApi.login(credentials),
    onSuccess: (nextSession) => {
      setCsrfToken(nextSession.csrfToken);
      queryClient.setQueryData(authSessionKey, nextSession);
    },
  });

  const logoutMutation = useMutation({
    mutationFn: authApi.logout,
  });

  const login = useCallback(
    async (credentials: LoginCredentials) => {
      const nextSession = await loginMutation.mutateAsync(credentials);
      return nextSession.user;
    },
    [loginMutation],
  );

  const logout = useCallback(async () => {
    try {
      await logoutMutation.mutateAsync();
    } catch {
      // An expired session or network failure must still end the local session.
    } finally {
      clearSession();
    }
  }, [clearSession, logoutMutation]);

  const refreshSession = useCallback(async () => {
    await sessionQuery.refetch();
  }, [sessionQuery]);

  const value = useMemo<AuthContextValue>(
    () => ({
      status,
      user,
      isLoading: sessionQuery.isPending,
      login,
      logout,
      refreshSession,
      clearSession,
    }),
    [status, user, sessionQuery.isPending, login, logout, refreshSession, clearSession],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
