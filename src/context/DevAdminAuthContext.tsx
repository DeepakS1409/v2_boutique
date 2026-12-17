import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

interface DevAdminAuthContextValue {
  isEnabled: boolean;
  isAdminAuthenticated: boolean;
  adminUsername: string | null;
  loginAdmin: (username: string, password: string) => { ok: boolean; error?: string };
  logoutAdmin: () => void;
}

const DEV_ADMIN_SESSION_KEY = 'v2_dev_admin_session_v1';

const DevAdminAuthContext = createContext<DevAdminAuthContextValue | null>(null);

function readAdminSession(): string | null {
  if (!import.meta.env.DEV || typeof window === 'undefined') return null;
  try {
    return window.sessionStorage.getItem(DEV_ADMIN_SESSION_KEY);
  } catch {
    return null;
  }
}

export function DevAdminAuthProvider({ children }: { children: ReactNode }) {
  const isEnabled = import.meta.env.DEV;
  const [adminUsername, setAdminUsername] = useState<string | null>(readAdminSession);

  const loginAdmin = useCallback(
    (usernameInput: string, passwordInput: string): { ok: boolean; error?: string } => {
      if (!import.meta.env.DEV) {
        return { ok: false, error: 'Admin demo login is disabled in production.' };
      }

      if (!usernameInput.trim()) {
        return { ok: false, error: 'Please enter your username or email.' };
      }
      if (!passwordInput) {
        return { ok: false, error: 'Please enter your password.' };
      }

      const expectedUsername = (
        import.meta.env.VITE_DEV_ADMIN_USERNAME as string | undefined
      )?.trim();
      const expectedPassword = import.meta.env.VITE_DEV_ADMIN_PASSWORD as string | undefined;

      if (!expectedUsername || !expectedPassword) {
        return {
          ok: false,
          error: 'Development admin credentials are not configured in .env.development.local.',
        };
      }

      if (
        usernameInput.trim().toLowerCase() !== expectedUsername.toLowerCase() ||
        passwordInput !== expectedPassword
      ) {
        return { ok: false, error: 'Username or password is incorrect. Please try again.' };
      }

      try {
        window.sessionStorage.setItem(DEV_ADMIN_SESSION_KEY, expectedUsername);
      } catch {
        // Ignore storage errors
      }
      setAdminUsername(expectedUsername);
      return { ok: true };
    },
    []
  );

  const logoutAdmin = useCallback(() => {
    if (typeof window !== 'undefined') {
      try {
        window.sessionStorage.removeItem(DEV_ADMIN_SESSION_KEY);
      } catch {
        // Ignore storage errors
      }
    }
    setAdminUsername(null);
  }, []);

  const value = useMemo<DevAdminAuthContextValue>(
    () => ({
      isEnabled,
      isAdminAuthenticated: Boolean(isEnabled && adminUsername),
      adminUsername: isEnabled ? adminUsername : null,
      loginAdmin,
      logoutAdmin,
    }),
    [isEnabled, adminUsername, loginAdmin, logoutAdmin]
  );

  return (
    <DevAdminAuthContext.Provider value={value}>{children}</DevAdminAuthContext.Provider>
  );
}

export function useDevAdminAuth(): DevAdminAuthContextValue {
  const ctx = useContext(DevAdminAuthContext);
  if (!ctx) {
    throw new Error('useDevAdminAuth must be used within a DevAdminAuthProvider');
  }
  return ctx;
}
