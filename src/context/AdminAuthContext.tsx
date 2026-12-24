import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { useAuth } from '@/context/AuthContext';
import {
  fetchAdminMe,
  loginAdmin as loginAdminService,
  logoutAdmin as logoutAdminService,
} from '@/services/adminAuthService';
import type { AuthUser } from '@/services/authService';

interface AdminAuthContextValue {
  adminUser: AuthUser | null;
  isAdmin: boolean;
  loading: boolean;
  isConfigured: boolean;
  loginAdmin: (email: string, password: string) => Promise<void>;
  logoutAdmin: () => Promise<void>;
  refreshAdminStatus: () => Promise<boolean>;
}

const AdminAuthContext = createContext<AdminAuthContextValue | null>(null);

export function AdminAuthProvider({ children }: { children: ReactNode }) {
  const { user, loading: authLoading, isConfigured } = useAuth();
  const [isAdmin, setIsAdmin] = useState(false);
  const [checkingAdmin, setCheckingAdmin] = useState(false);

  const refreshAdminStatus = useCallback(async (): Promise<boolean> => {
    if (!user || !isConfigured) {
      setIsAdmin(false);
      return false;
    }

    setCheckingAdmin(true);
    try {
      const admin = await fetchAdminMe();
      const verified = Boolean(admin && admin.role === 'super_admin');
      setIsAdmin(verified);
      return verified;
    } finally {
      setCheckingAdmin(false);
    }
  }, [user, isConfigured]);

  useEffect(() => {
    if (authLoading) return;
    if (!user || !isConfigured) {
      setIsAdmin(false);
      setCheckingAdmin(false);
      return;
    }

    let active = true;
    setCheckingAdmin(true);
    fetchAdminMe()
      .then((admin) => {
        if (active) setIsAdmin(Boolean(admin && admin.role === 'super_admin'));
      })
      .catch(() => {
        if (active) setIsAdmin(false);
      })
      .finally(() => {
        if (active) setCheckingAdmin(false);
      });

    return () => {
      active = false;
    };
  }, [user, authLoading, isConfigured]);

  const loginAdmin = useCallback(async (email: string, password: string) => {
    await loginAdminService(email, password);
    setIsAdmin(true);
  }, []);

  const logoutAdmin = useCallback(async () => {
    await logoutAdminService();
    setIsAdmin(false);
  }, []);

  const value = useMemo<AdminAuthContextValue>(
    () => ({
      adminUser: isAdmin ? user : null,
      isAdmin,
      loading: authLoading || checkingAdmin,
      isConfigured,
      loginAdmin,
      logoutAdmin,
      refreshAdminStatus,
    }),
    [
      isAdmin,
      user,
      authLoading,
      checkingAdmin,
      isConfigured,
      loginAdmin,
      logoutAdmin,
      refreshAdminStatus,
    ]
  );

  return (
    <AdminAuthContext.Provider value={value}>
      {children}
    </AdminAuthContext.Provider>
  );
}

export function useAdminAuth(): AdminAuthContextValue {
  const ctx = useContext(AdminAuthContext);
  if (!ctx) {
    throw new Error('useAdminAuth must be used within an AdminAuthProvider.');
  }
  return ctx;
}
