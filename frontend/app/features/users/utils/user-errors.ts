import axios from 'axios';

import {
  getApiErrorMessage,
  isUnauthorizedError,
} from '@/lib/api/api-error';

export function isForbiddenError(error: unknown): boolean {
  return axios.isAxiosError(error) && error.response?.status === 403;
}

export function getUsersErrorMessage(error: unknown): string {
  if (isUnauthorizedError(error)) {
    return 'Your session has expired. Please sign in again.';
  }

  if (isForbiddenError(error)) {
    return 'You do not have permission to manage users.';
  }

  return getApiErrorMessage(error);
}
