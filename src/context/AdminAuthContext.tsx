import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { User } from '@supabase/supabase-js';
import { useAuth } from '@/context/AuthContext';
import {
  loginAdminWithSupabase,
  logoutAdminWithSupabase,
  verifyAdminRole,
} from '@/services/adminAuthService';

interface AdminAuthContextValue {
  adminUser: User | null;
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
      const verified = await verifyAdminRole();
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
    verifyAdminRole()
      .then((verified) => {
        if (active) setIsAdmin(verified);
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
    await loginAdminWithSupabase(email, password);
    setIsAdmin(true);
  }, []);

  const logoutAdmin = useCallback(async () => {
    await logoutAdminWithSupabase();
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
    [user, isAdmin, authLoading, checkingAdmin, isConfigured, loginAdmin, logoutAdmin, refreshAdminStatus]
  );

  return (
    <AdminAuthContext.Provider value={value}>{children}</AdminAuthContext.Provider>
  );
}

export function useAdminAuth(): AdminAuthContextValue {
  const ctx = useContext(AdminAuthContext);
  if (!ctx) {
    throw new Error('useAdminAuth must be used within an AdminAuthProvider');
  }
  return ctx;
}
