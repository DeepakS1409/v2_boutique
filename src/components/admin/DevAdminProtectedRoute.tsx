import type { ReactNode } from 'react';
import { Navigate } from 'react-router-dom';
import { useDevAdminAuth } from '@/context/DevAdminAuthContext';

export function DevAdminProtectedRoute({ children }: { children: ReactNode }) {
  const { isEnabled, isAdminAuthenticated } = useDevAdminAuth();

  if (!import.meta.env.DEV || !isEnabled || !isAdminAuthenticated) {
    return <Navigate to="/admin/login" replace />;
  }

  return <>{children}</>;
}
