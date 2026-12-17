import type { ReactNode } from 'react';
import { Navigate } from 'react-router-dom';
import { useDevTestAuth } from '@/context/DevTestAuthContext';

export function DevTestProtectedRoute({ children }: { children: ReactNode }) {
  const { isEnabled, isAuthenticated } = useDevTestAuth();

  if (!isEnabled || !isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return <>{children}</>;
}
