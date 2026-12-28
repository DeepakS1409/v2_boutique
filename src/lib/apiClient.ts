const TOKEN_STORAGE_KEY = 'v2_boutique_auth_token';

const PRODUCTION_API_BASE_URL = 'https://v2-boutique-api.onrender.com/api';
const rawBaseUrl =
  (import.meta.env.VITE_API_BASE_URL as string | undefined)?.trim() ||
  PRODUCTION_API_BASE_URL;

function normalizeApiBaseUrl(url?: string): string {
  if (!url) return '';
  const cleaned = url.replace(/\/+$/, '');
  if (cleaned.endsWith('/api/v1')) return cleaned;
  if (cleaned.endsWith('/api')) return `${cleaned}/v1`;
  if (cleaned.endsWith('/v1')) return `${cleaned.slice(0, -3)}/api/v1`;
  return `${cleaned}/api/v1`;
}

export const API_BASE_URL = normalizeApiBaseUrl(rawBaseUrl);

export const isApiConfigured = Boolean(
  API_BASE_URL && !API_BASE_URL.includes('your-api-domain')
);

export function getAuthToken(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setAuthToken(token: string | null): void {
  if (typeof window === 'undefined') return;
  try {
    if (token) {
      window.localStorage.setItem(TOKEN_STORAGE_KEY, token);
    } else {
      window.localStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

export interface ApiRequestOptions extends Omit<RequestInit, 'body'> {
  body?: unknown;
  auth?: boolean;
}

export async function apiRequest<T>(
  path: string,
  options: ApiRequestOptions = {}
): Promise<T> {
  if (!isApiConfigured) {
    throw new Error(
      'Backend API is not configured. Please set VITE_API_BASE_URL in .env.local.'
    );
  }

  const { body, auth = false, headers: customHeaders, ...rest } = options;
  const headers = new Headers(customHeaders);

  const isFormData = typeof FormData !== 'undefined' && body instanceof FormData;
  if (!isFormData && body !== undefined && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  if (auth) {
    const token = getAuthToken();
    if (token) {
      headers.set('Authorization', `Bearer ${token}`);
    }
  }

  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const cleanEndpoint = normalizedPath
    .replace(/^\/api\/v1(?=\/|$)/, '')
    .replace(/^\/v1(?=\/|$)/, '') || '/';
  const response = await fetch(`${API_BASE_URL}${cleanEndpoint}`, {
    ...rest,
    headers,
    body:
      body === undefined
        ? undefined
        : isFormData
          ? (body as FormData)
          : JSON.stringify(body),
  });

  const payload = await response.json().catch(() => null);

  if (!response.ok) {
    const firstFieldError =
      payload &&
      typeof payload.errors === 'object' &&
      payload.errors !== null
        ? Object.values(payload.errors as Record<string, string[]>)
            .flat()
            .find((msg) => typeof msg === 'string' && msg.trim().length > 0)
        : undefined;
    const message =
      firstFieldError ||
      (payload && typeof payload.message === 'string' && payload.message) ||
      `Request failed (${response.status}).`;
    throw new Error(message);
  }

  return (payload && 'data' in payload ? payload.data : payload) as T;
}
