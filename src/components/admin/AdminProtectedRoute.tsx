import type { ReactNode } from 'react';
import { Navigate } from 'react-router-dom';
import { Container, Section } from '@/components/ui';
import { useAdminAuth } from '@/context/AdminAuthContext';

export function AdminProtectedRoute({ children }: { children: ReactNode }) {
  const { isAdmin, loading } = useAdminAuth();

  if (loading) {
    return (
      <Section surface="primary" spacing="lg">
        <Container size="sm" style={{ textAlign: 'center' }}>
          <p className="type-body text-secondary">Verifying admin access...</p>
        </Container>
      </Section>
    );
  }

  if (!isAdmin) {
    return <Navigate to="/admin/login" replace />;
  }

  return <>{children}</>;
}
