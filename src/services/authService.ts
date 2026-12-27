import {
  apiRequest,
  getAuthToken,
  isApiConfigured,
  setAuthToken,
} from '@/lib/apiClient';

export interface AuthUser {
  id: string;
  email: string;
  name?: string;
  fullName?: string;
  mobileNumber?: string | null;
  mobile_number?: string | null;
  role?: 'customer' | 'staff' | 'admin' | 'super_admin';
  user_metadata?: {
    full_name?: string;
    mobile_number?: string | null;
  };
}

export interface AuthSession {
  token: string;
  user: AuthUser;
}

export interface RegisterInput {
  fullName: string;
  email: string;
  mobileNumber?: string;
  password: string;
}

export interface LoginInput {
  email: string;
  password: string;
}

const AUTH_EVENT_NAME = 'v2-auth-change';

export function emitAuthChange(session: AuthSession | null): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(AUTH_EVENT_NAME, { detail: session }));
}

export function onAuthChange(
  listener: (session: AuthSession | null) => void
): () => void {
  if (typeof window === 'undefined') return () => {};
  const handler = (event: Event) => {
    const custom = event as CustomEvent<AuthSession | null>;
    listener(custom.detail ?? null);
  };
  window.addEventListener(AUTH_EVENT_NAME, handler);
  return () => window.removeEventListener(AUTH_EVENT_NAME, handler);
}

export async function getCurrentSession(): Promise<AuthSession | null> {
  if (!isApiConfigured) return null;
  const token = getAuthToken();
  if (!token) return null;

  try {
    const user = await apiRequest<AuthUser>('/auth/me', {
      method: 'GET',
      auth: true,
    });
    return { token, user };
  } catch {
    setAuthToken(null);
    return null;
  }
}

export async function registerCustomer(input: RegisterInput): Promise<{
  user: AuthUser | null;
  needsEmailConfirmation: boolean;
}> {
  const result = await apiRequest<{
    token?: string;
    user: AuthUser;
    needsEmailConfirmation?: boolean;
  }>('/auth/register', {
    method: 'POST',
    body: {
      name: input.fullName.trim(),
      email: input.email.trim(),
      mobile_number: input.mobileNumber?.trim() || null,
      password: input.password,
      password_confirmation: input.password,
    },
  });

  if (result.token) {
    setAuthToken(result.token);
    emitAuthChange({ token: result.token, user: result.user });
  }

  return {
    user: result.user ?? null,
    needsEmailConfirmation: Boolean(result.needsEmailConfirmation),
  };
}

export async function loginCustomer(
  input: LoginInput
): Promise<AuthSession | null> {
  const result = await apiRequest<{ token: string; user: AuthUser }>(
    '/auth/login',
    {
      method: 'POST',
      body: {
        email: input.email.trim(),
        password: input.password,
      },
    }
  );

  const session: AuthSession = { token: result.token, user: result.user };
  setAuthToken(result.token);
  emitAuthChange(session);
  return session;
}

export async function logoutCustomer(): Promise<void> {
  try {
    if (isApiConfigured && getAuthToken()) {
      await apiRequest('/auth/logout', { method: 'POST', auth: true });
    }
  } finally {
    setAuthToken(null);
    emitAuthChange(null);
  }
}

export async function sendPasswordResetEmail(email: string): Promise<void> {
  await apiRequest('/auth/forgot-password', {
    method: 'POST',
    body: { email: email.trim() },
  });
}

export async function updateCustomerPassword(newPassword: string): Promise<void> {
  await apiRequest('/auth/reset-password', {
    method: 'POST',
    auth: true,
    body: { password: newPassword },
  });
}
