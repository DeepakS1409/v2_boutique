import { apiRequest, getAuthToken, isApiConfigured } from '@/lib/apiClient';
import { loginCustomer, logoutCustomer } from '@/services/authService';

export async function verifyAdminRole(): Promise<boolean> {
  if (!isApiConfigured || !getAuthToken()) {
    return false;
  }

  try {
    const result = await apiRequest<{ isAdmin: boolean }>('/admin/verify', {
      method: 'GET',
      auth: true,
    });
    return Boolean(result?.isAdmin);
  } catch {
    return false;
  }
}

export async function loginAdmin(
  email: string,
  password: string
): Promise<void> {
  await loginCustomer({ email, password });

  const isAdmin = await verifyAdminRole();
  if (!isAdmin) {
    await logoutCustomer();
    throw new Error('This account does not have admin access.');
  }
}

export async function logoutAdmin(): Promise<void> {
  await logoutCustomer();
}
