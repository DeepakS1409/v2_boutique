import { apiRequest, setAuthToken } from '@/lib/apiClient';
import {
  emitAuthChange,
  type AuthSession,
  type AuthUser,
} from '@/services/authService';
import { validateIndianMobile } from '@/utils/mobileValidation';

export interface MobileRegisterInput {
  fullName: string;
  mobileNumber: string;
  password: string;
}

export interface MobileLoginInput {
  mobileNumber: string;
  password: string;
}

export async function registerWithMobile(input: MobileRegisterInput): Promise<{
  user: AuthUser | null;
  needsLogin: boolean;
}> {
  const mobile = validateIndianMobile(input.mobileNumber);
  if (!mobile.valid) {
    throw new Error(mobile.error);
  }

  const result = await apiRequest<{
    token?: string;
    user: AuthUser;
    needsLogin?: boolean;
  }>('/auth/register-mobile', {
    method: 'POST',
    body: {
      name: input.fullName.trim(),
      mobile_number: mobile.normalized,
      password: input.password,
    },
  });

  if (result.token) {
    setAuthToken(result.token);
    emitAuthChange({ token: result.token, user: result.user });
  }

  return {
    user: result.user ?? null,
    needsLogin: result.needsLogin ?? !result.token,
  };
}

export async function loginWithMobile(
  input: MobileLoginInput
): Promise<AuthSession | null> {
  const mobile = validateIndianMobile(input.mobileNumber);
  if (!mobile.valid) {
    throw new Error(mobile.error);
  }

  const result = await apiRequest<{ token: string; user: AuthUser }>(
    '/auth/login-mobile',
    {
      method: 'POST',
      body: {
        mobile_number: mobile.normalized,
        password: input.password,
      },
    }
  );

  const session: AuthSession = { token: result.token, user: result.user };
  setAuthToken(result.token);
  emitAuthChange(session);
  return session;
}
