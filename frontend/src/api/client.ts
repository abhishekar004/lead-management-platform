import { ApiError } from '../types';

const getApiBase = (): string => {
  const envUrl = import.meta.env.VITE_API_BASE_URL;
  if (!envUrl) return '/api/v1';

  // Strip trailing slashes
  const cleanUrl = envUrl.replace(/\/+$/, '');

  // If user passed root URL without /api/v1, auto-append /api/v1
  if (!cleanUrl.endsWith('/api/v1')) {
    return `${cleanUrl}/api/v1`;
  }
  return cleanUrl;
};

const API_BASE = getApiBase();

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
    credentials: 'include',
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
