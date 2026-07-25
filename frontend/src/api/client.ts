import { ApiError } from '../types';

const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api/v1';

export class FetchError extends Error {
  code: string;
  status: number;

  constructor(message: string, code: string, status: number) {
    super(message);
    this.code = code;
    this.status = status;
  }
}

export const apiRequest = async <T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> => {
  const defaultHeaders: Record<string, string> = {
    'Content-Type': 'application/json',
  };

  const response = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers: {
      ...defaultHeaders,
      ...options.headers,
    },
    credentials: 'include', // Ensure httpOnly cookies are included in cross-origin requests
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const errorData: ApiError = data.error || {
      message: 'An unexpected network error occurred.',
      code: 'NETWORK_ERROR',
    };
    throw new FetchError(errorData.message, errorData.code, response.status);
  }

  return data;
};
