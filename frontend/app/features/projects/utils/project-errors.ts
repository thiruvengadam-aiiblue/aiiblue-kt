import axios from 'axios';

import {
  getApiErrorMessage,
  isUnauthorizedError,
} from '@/lib/api/api-error';

export { isUnauthorizedError };

export function isForbiddenError(error: unknown): boolean {
  return axios.isAxiosError(error) && error.response?.status === 403;
}

export function isNotFoundError(error: unknown): boolean {
  return axios.isAxiosError(error) && error.response?.status === 404;
}

export function isPayloadTooLargeError(error: unknown): boolean {
  return axios.isAxiosError(error) && error.response?.status === 413;
}

export function isUnsupportedFileTypeError(error: unknown): boolean {
  return axios.isAxiosError(error) && error.response?.status === 415;
}

export function getProjectsErrorMessage(error: unknown): string {
  if (isUnauthorizedError(error)) {
    return 'Your session has expired. Please sign in again.';
  }

  if (isForbiddenError(error)) {
    return 'You do not have access to this project or permission to change it.';
  }

  if (isNotFoundError(error)) {
    return 'This project or file is no longer available.';
  }

  if (isPayloadTooLargeError(error)) {
    return 'A file exceeds the maximum allowed size.';
  }

  if (isUnsupportedFileTypeError(error)) {
    return 'This file type is not supported by project storage.';
  }

  return getApiErrorMessage(error);
}
