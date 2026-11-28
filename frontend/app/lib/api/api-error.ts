import axios from 'axios';

interface ApiErrorResponse {
  detail?: string;
  message?: string;
}

export function isUnauthorizedError(error: unknown): boolean {
  return axios.isAxiosError(error) && error.response?.status === 401;
}

export function getApiErrorMessage(error: unknown): string {
  if (axios.isAxiosError<ApiErrorResponse>(error)) {
    const responseData = error.response?.data;

    if (typeof responseData?.detail === 'string') {
      return responseData.detail;
    }

    if (typeof responseData?.message === 'string') {
      return responseData.message;
    }

    if (error.code === 'ECONNABORTED') {
      return 'Request timed out. Please try again.';
    }

    if (!error.response) {
      return 'Unable to connect to the server.';
    }

    return error.message || 'Something went wrong.';
  }

  if (error instanceof Error) {
    return error.message;
  }

  return 'An unexpected error occurred.';
}
