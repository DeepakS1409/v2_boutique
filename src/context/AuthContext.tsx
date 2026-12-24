import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { isApiConfigured } from '@/lib/apiClient';
import {
  getCurrentSession,
  loginCustomer,
  logoutCustomer,
  onAuthChange,
  registerCustomer,
  sendPasswordResetEmail,
  updateCustomerPassword,
  type AuthSession,
  type AuthUser,
  type LoginInput,
  type RegisterInput,
} from '@/services/authService';
import {
  loginWithMobile,
  registerWithMobile,
  type MobileLoginInput,
  type MobileRegisterInput,
} from '@/services/mobileAuthService';

interface AuthContextValue {
  user: AuthUser | null;
  session: AuthSession | null;
  loading: boolean;
  isConfigured: boolean;
  signIn: (input: LoginInput) => Promise<void>;
  signUp: (input: RegisterInput) => Promise<{ needsEmailConfirmation: boolean }>;
  signInMobile: (input: MobileLoginInput) => Promise<void>;
  signUpMobile: (input: MobileRegisterInput) => Promise<{ needsLogin: boolean }>;
  signOut: () => Promise<void>;
  requestPasswordReset: (email: string) => Promise<void>;
  updatePassword: (newPassword: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<AuthSession | null>(null);
  const [loading, setLoading] = useState<boolean>(isApiConfigured);

  useEffect(() => {
    if (!isApiConfigured) {
      setLoading(false);
      return;
    }

    let active = true;
    getCurrentSession()
      .then((initialSession) => {
        if (active) {
          setSession(initialSession);
          setLoading(false);
        }
      })
      .catch(() => {
        if (active) setLoading(false);
      });

    const unsubscribe = onAuthChange((nextSession) => {
      setSession(nextSession);
      setLoading(false);
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  const signIn = useCallback(async (input: LoginInput) => {
    await loginCustomer(input);
  }, []);

  const signUp = useCallback(async (input: RegisterInput) => {
    const res = await registerCustomer(input);
    return { needsEmailConfirmation: res.needsEmailConfirmation };
  }, []);

  const signInMobile = useCallback(async (input: MobileLoginInput) => {
    await loginWithMobile(input);
  }, []);

  const signUpMobile = useCallback(async (input: MobileRegisterInput) => {
    const res = await registerWithMobile(input);
    return { needsLogin: res.needsLogin };
  }, []);

  const signOut = useCallback(async () => {
    await logoutCustomer();
  }, []);

  const requestPasswordReset = useCallback(async (email: string) => {
    await sendPasswordResetEmail(email);
  }, []);

  const updatePassword = useCallback(async (newPassword: string) => {
    await updateCustomerPassword(newPassword);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user: session?.user ?? null,
      session,
      loading,
      isConfigured: isApiConfigured,
      signIn,
      signUp,
      signInMobile,
      signUpMobile,
      signOut,
      requestPasswordReset,
      updatePassword,
    }),
    [
      session,
      loading,
      signIn,
      signUp,
      signInMobile,
      signUpMobile,
      signOut,
      requestPasswordReset,
      updatePassword,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider.');
  }
  return ctx;
}
