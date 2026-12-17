import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { Container, Section } from '@/components/ui';
import { useAuth } from '@/context/AuthContext';

export function ProtectedRoute({
  children,
  silentRedirect = false,
}: {
  children: ReactNode;
  silentRedirect?: boolean;
}) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <Section surface="primary" spacing="lg">
        <Container size="sm" style={{ textAlign: 'center' }}>
          <p className="type-body text-secondary">Checking your account...</p>
        </Container>
      </Section>
    );
  }

  if (!user) {
    if (silentRedirect) {
      return <Navigate to="/login" replace />;
    }
    const redirect = encodeURIComponent(location.pathname + location.search);
    const message = encodeURIComponent('Please log in to view your account.');
    return <Navigate to={`/login?redirect=${redirect}&message=${message}`} replace />;
  }

  return <>{children}</>;
}
