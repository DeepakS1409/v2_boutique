import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { validateIndianMobile } from '@/utils/mobileValidation';

interface DevTestAuthContextValue {
  isEnabled: boolean;
  isAuthenticated: boolean;
  testMobile: string | null;
  login: (mobileInput: string, password: string) => { ok: boolean; error?: string };
  logout: () => void;
}

const DEV_SESSION_KEY = 'v2_dev_test_session_v1';

const DevTestAuthContext = createContext<DevTestAuthContextValue | null>(null);

function readDevSession(): string | null {
  if (!import.meta.env.DEV || typeof window === 'undefined') return null;
  try {
    return window.sessionStorage.getItem(DEV_SESSION_KEY);
  } catch {
    return null;
  }
}

export function DevTestAuthProvider({ children }: { children: ReactNode }) {
  const isEnabled = import.meta.env.DEV;
  const [testMobile, setTestMobile] = useState<string | null>(readDevSession);

  const login = useCallback(
    (mobileInput: string, password: string): { ok: boolean; error?: string } => {
      if (!import.meta.env.DEV) {
        return { ok: false, error: 'Development login is disabled in production.' };
      }

      const mobileCheck = validateIndianMobile(mobileInput);
      if (!mobileCheck.valid) {
        return {
          ok: false,
          error: mobileCheck.error ?? 'Please enter a valid 10-digit Indian mobile number.',
        };
      }

      if (!password) {
        return { ok: false, error: 'Please enter your password.' };
      }

      const expectedMobile = (import.meta.env.VITE_DEV_TEST_MOBILE as string | undefined)?.trim();
      const expectedPassword = import.meta.env.VITE_DEV_TEST_PASSWORD as string | undefined;

      if (!expectedMobile || !expectedPassword) {
        return {
          ok: false,
          error: 'Development test credentials are not configured in .env.development.local.',
        };
      }

      if (mobileCheck.digits10 !== expectedMobile || password !== expectedPassword) {
        return { ok: false, error: 'Mobile number or password is incorrect. Please try again.' };
      }

      // Store only the non-sensitive test mobile identifier in sessionStorage (never password)
      try {
        window.sessionStorage.setItem(DEV_SESSION_KEY, mobileCheck.digits10);
      } catch {
        // Ignore storage errors
      }
      setTestMobile(mobileCheck.digits10);
      return { ok: true };
    },
    []
  );

  const logout = useCallback(() => {
    if (typeof window !== 'undefined') {
      try {
        window.sessionStorage.removeItem(DEV_SESSION_KEY);
      } catch {
        // Ignore storage errors
      }
    }
    setTestMobile(null);
  }, []);

  const value = useMemo<DevTestAuthContextValue>(
    () => ({
      isEnabled,
      isAuthenticated: Boolean(isEnabled && testMobile),
      testMobile: isEnabled ? testMobile : null,
      login,
      logout,
    }),
    [isEnabled, testMobile, login, logout]
  );

  return (
    <DevTestAuthContext.Provider value={value}>{children}</DevTestAuthContext.Provider>
  );
}

export function useDevTestAuth(): DevTestAuthContextValue {
  const ctx = useContext(DevTestAuthContext);
  if (!ctx) {
    throw new Error('useDevTestAuth must be used within a DevTestAuthProvider');
  }
  return ctx;
}
