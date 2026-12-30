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
import { AUTH_EXPIRED_EVENT } from '@/lib/apiClient';
import { setAdminTrackingExclusion } from '@/services/visitorTrackingService';
import {
  fetchAdminMe,
  loginAdmin as loginAdminService,
  logoutAdmin as logoutAdminService,
  updateAdminProfile as updateAdminProfileService,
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
  updateAdminProfile: (input: {
    name: string;
    email: string;
    mobileNumber: string;
  }) => Promise<AuthUser>;
}

const AdminAuthContext = createContext<AdminAuthContextValue | null>(null);

export function AdminAuthProvider({ children }: { children: ReactNode }) {
  const { user, loading: authLoading, isConfigured } = useAuth();
  const [isAdmin, setIsAdmin] = useState(false);
  const [verifiedAdminUser, setVerifiedAdminUser] = useState<AuthUser | null>(null);
  const [checkingAdmin, setCheckingAdmin] = useState(false);

  const refreshAdminStatus = useCallback(async (): Promise<boolean> => {
    if (!user || !isConfigured) {
      setIsAdmin(false);
      setVerifiedAdminUser(null);
      return false;
    }

    setCheckingAdmin(true);
    try {
      const admin = await fetchAdminMe();
      const verified = Boolean(admin && admin.role === 'super_admin');
      setIsAdmin(verified);
      setVerifiedAdminUser(verified ? admin : null);
      return verified;
    } finally {
      setCheckingAdmin(false);
    }
  }, [user, isConfigured]);

  useEffect(() => {
    setAdminTrackingExclusion(isAdmin);
  }, [isAdmin]);

  useEffect(() => {
    const onExpired = () => {
      setIsAdmin(false);
      setVerifiedAdminUser(null);
    };
    window.addEventListener(AUTH_EXPIRED_EVENT, onExpired);
    return () => window.removeEventListener(AUTH_EXPIRED_EVENT, onExpired);
  }, []);

  useEffect(() => {
    if (authLoading) return;
    if (!user || user.role !== 'super_admin' || !isConfigured) {
      setIsAdmin(false);
      setVerifiedAdminUser(null);
      setCheckingAdmin(false);
      return;
    }

    let active = true;
    setCheckingAdmin(true);
    fetchAdminMe()
      .then((admin) => {
        if (!active) return;
        const verified = Boolean(admin && admin.role === 'super_admin');
        setIsAdmin(verified);
        setVerifiedAdminUser(verified ? admin : null);
      })
      .catch(() => {
        if (!active) return;
        setIsAdmin(false);
        setVerifiedAdminUser(null);
      })
      .finally(() => {
        if (active) setCheckingAdmin(false);
      });

    return () => {
      active = false;
    };
  }, [user, authLoading, isConfigured]);

  const loginAdmin = useCallback(async (email: string, password: string) => {
    const loggedIn = await loginAdminService(email, password);
    setVerifiedAdminUser(loggedIn);
    setIsAdmin(true);
  }, []);

  const logoutAdmin = useCallback(async () => {
    await logoutAdminService();
    setVerifiedAdminUser(null);
    setIsAdmin(false);
  }, []);

  const updateAdminProfile = useCallback(
    async (input: { name: string; email: string; mobileNumber: string }) => {
      const updated = await updateAdminProfileService(input);
      setVerifiedAdminUser(updated);
      setIsAdmin(true);
      return updated;
    },
    []
  );

  const value = useMemo<AdminAuthContextValue>(
    () => ({
      adminUser: isAdmin ? (verifiedAdminUser ?? user) : null,
      isAdmin,
      loading: authLoading || checkingAdmin,
      isConfigured,
      loginAdmin,
      logoutAdmin,
      refreshAdminStatus,
      updateAdminProfile,
    }),
    [
      isAdmin,
      verifiedAdminUser,
      user,
      authLoading,
      checkingAdmin,
      isConfigured,
      loginAdmin,
      logoutAdmin,
      refreshAdminStatus,
      updateAdminProfile,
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
