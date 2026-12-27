import {
  apiRequest,
  getAuthToken,
  isApiConfigured,
  setAuthToken,
} from '@/lib/apiClient';
import { emitAuthChange, type AuthUser } from '@/services/authService';

export async function fetchAdminMe(): Promise<AuthUser | null> {
  if (!isApiConfigured || !getAuthToken()) {
    return null;
  }

  try {
    const user = await apiRequest<AuthUser>('/admin/me', {
      method: 'GET',
      auth: true,
    });
    if (user && user.role === 'super_admin') {
      return user;
    }
    return null;
  } catch {
    return null;
  }
}

export async function verifyAdminRole(): Promise<boolean> {
  const adminUser = await fetchAdminMe();
  return Boolean(adminUser);
}

export async function loginAdmin(
  identifier: string,
  password: string
): Promise<AuthUser> {
  const result = await apiRequest<{ token: string; user: AuthUser }>(
    '/admin/login',
    {
      method: 'POST',
      body: {
        identifier: identifier.trim(),
        password,
      },
    }
  );

  if (!result?.token || !result?.user || result.user.role !== 'super_admin') {
    throw new Error('This account does not have Super Admin access.');
  }

  setAuthToken(result.token);
  emitAuthChange({ token: result.token, user: result.user });
  return result.user;
}

export async function updateAdminProfile(input: {
  name: string;
  email: string;
  mobileNumber: string;
}): Promise<AuthUser> {
  const token = getAuthToken();
  if (!isApiConfigured || !token) {
    throw new Error('Admin session is not connected.');
  }

  const updatedUser = await apiRequest<AuthUser>('/admin/profile', {
    method: 'PUT',
    auth: true,
    body: {
      name: input.name.trim(),
      email: input.email.trim(),
      mobile_number: input.mobileNumber.trim(),
    },
  });

  if (!updatedUser || updatedUser.role !== 'super_admin') {
    throw new Error('Unable to verify updated admin profile.');
  }

  emitAuthChange({ token, user: updatedUser });
  return updatedUser;
}

export async function logoutAdmin(): Promise<void> {
  try {
    if (isApiConfigured && getAuthToken()) {
      await apiRequest('/admin/logout', { method: 'POST', auth: true });
    }
  } finally {
    setAuthToken(null);
    emitAuthChange(null);
  }
}
