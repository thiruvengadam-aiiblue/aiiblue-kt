import {
  apiClient,
  clearCsrfToken,
  getCsrfToken,
  CSRF_HEADER_NAME,
} from '@/lib/api/api-client';
import { isUnauthorizedError } from '@/lib/api/api-error';

import { AUTH_API_ENDPOINTS } from '../constants/auth.constants';
import { authSessionResponseSchema } from '../schemas/auth.schema';
import type { AuthSession, LoginCredentials } from '../types/auth.types';

let pendingLogin: Promise<AuthSession> | null = null;

export function login(credentials: LoginCredentials): Promise<AuthSession> {
  if (pendingLogin) return pendingLogin;

  const request = apiClient
    .post<unknown>(AUTH_API_ENDPOINTS.LOGIN, credentials, {
      skipUnauthorizedHandling: true,
    })
    .then(({ data }) => authSessionResponseSchema.parse(data))
    .finally(() => {
      pendingLogin = null;
    });

  pendingLogin = request;
  return request;
}

/**
 * Restores the session from the HttpOnly cookie. A 401 (missing, expired or
 * revoked session) is a normal unauthenticated state, not an API failure.
 */
export async function getCurrentUser(): Promise<AuthSession | null> {
  try {
    const { data } = await apiClient.get<unknown>(AUTH_API_ENDPOINTS.ME);
    return authSessionResponseSchema.parse(data);
  } catch (error) {
    if (isUnauthorizedError(error)) {
      clearCsrfToken();
      return null;
    }
    throw error;
  }
}

export async function logout(): Promise<void> {
  const csrfToken = getCsrfToken();

  await apiClient.post(
    AUTH_API_ENDPOINTS.LOGOUT,
    undefined,
    {
      headers: csrfToken ? { [CSRF_HEADER_NAME]: csrfToken } : undefined,
      skipUnauthorizedHandling: true,
    },
  );
}
