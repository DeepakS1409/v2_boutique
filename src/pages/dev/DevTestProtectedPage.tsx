import { Link, useNavigate } from 'react-router-dom';
import { LogOut, ShieldCheck } from 'lucide-react';
import { Badge, Button, Container, Section } from '@/components/ui';
import { useDevTestAuth } from '@/context/DevTestAuthContext';

export function DevTestProtectedPage() {
  const { testMobile, logout } = useDevTestAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/test-login', { replace: true });
  };

  return (
    <Section surface="primary" spacing="lg">
      <Container size="sm">
        <div
          style={{
            backgroundColor: 'var(--color-bg-elevated)',
            border: '1px solid var(--color-border-subtle)',
            padding: 'var(--space-8)',
            display: 'flex',
            flexDirection: 'column',
            gap: 'var(--space-5)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 'var(--space-2)' }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 'var(--space-2)', color: 'var(--color-success)' }}>
              <ShieldCheck size={18} />
              <span className="type-overline">Protected Test Route</span>
            </span>
            <Badge variant="accent">Dev Testing Only</Badge>
          </div>

          <h1 className="type-display-lg">Test Session Active</h1>
          <p className="type-body text-secondary">
            You are signed in with temporary test account <strong>{testMobile}</strong>. This
            session persists across page refreshes in development mode.
          </p>

          <div style={{ display: 'flex', gap: 'var(--space-3)', flexWrap: 'wrap' }}>
            <Link to="/">
              <Button variant="primary" size="md">
                Go to Homepage
              </Button>
            </Link>
            <Button
              variant="outline"
              size="md"
              leftIcon={<LogOut size={15} />}
              onClick={handleLogout}
            >
              Log Out
            </Button>
          </div>
        </div>
      </Container>
    </Section>
  );
}
