import axios from 'axios';

/**
 * Emitted when any API request receives 401, except requests that explicitly
 * opt out (for example, a failed login attempt).
 */
export const UNAUTHORIZED_EVENT = 'aiikt:unauthorized';

export const CSRF_HEADER_NAME =
  process.env.NEXT_PUBLIC_CSRF_HEADER_NAME ?? 'X-CSRF-Token';

const SAFE_METHODS = new Set(['get', 'head', 'options']);

/**
 * CSRF token lives in memory only. It is restored from GET /auth/me on a full
 * page load and is never written to browser storage.
 */
let csrfToken: string | null = null;

export function setCsrfToken(token: string | null): void {
  csrfToken = token;
}

export function getCsrfToken(): string | null {
  return csrfToken;
}

export function clearCsrfToken(): void {
  csrfToken = null;
}

export const apiClient = axios.create({
  baseURL:
    process.env.NEXT_PUBLIC_API_URL ?? 'http://127.0.0.1:8000/api/v1',
  timeout: 30000,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
});

declare module 'axios' {
  interface AxiosRequestConfig {
    /** Set on requests whose 401 response must not clear the current session. */
    skipUnauthorizedHandling?: boolean;
  }
}

apiClient.interceptors.request.use(
  (config) => {
    if (
      csrfToken &&
      config.method &&
      !SAFE_METHODS.has(config.method.toLowerCase())
    ) {
      config.headers.set(CSRF_HEADER_NAME, csrfToken);
    }

    return config;
  },
  (error: unknown) => Promise.reject(error),
);

apiClient.interceptors.response.use(
  (response) => response,
  (error: unknown) => {
    if (
      axios.isAxiosError(error) &&
      error.response?.status === 401 &&
      !error.config?.skipUnauthorizedHandling &&
      typeof window !== 'undefined'
    ) {
      window.dispatchEvent(new CustomEvent(UNAUTHORIZED_EVENT));
    }

    return Promise.reject(error);
  },
);
