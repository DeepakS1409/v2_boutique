import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, LogOut } from 'lucide-react';
import { Badge, Button, Container, Input, Section } from '@/components/ui';
import { useDevTestAuth } from '@/context/DevTestAuthContext';
import '../auth/AuthPage.css';

export function DevTestLoginPage() {
  const { isEnabled, isAuthenticated, testMobile, login, logout } = useDevTestAuth();
  const navigate = useNavigate();

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');

  if (!isEnabled) {
    return (
      <Section surface="primary" spacing="lg">
        <Container>
          <div className="v2-auth-card" style={{ textAlign: 'center' }}>
            <span className="type-overline text-accent">V2 BOUTIQUE</span>
            <h1 className="type-h2">Development Login Unavailable</h1>
            <p className="type-body-sm text-secondary">
              Temporary testing login is disabled in production builds.
            </p>
            <Link to="/">
              <Button variant="primary" size="md">
                Return Home
              </Button>
            </Link>
          </div>
        </Container>
      </Section>
    );
  }

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setError('');

    if (!identifier.trim()) {
      setError('Please enter your email or username.');
      return;
    }
    if (!password) {
      setError('Please enter your password.');
      return;
    }

    const result = login(identifier, password);
    if (!result.ok) {
      setError(result.error ?? 'Email or password is incorrect. Please try again.');
      return;
    }

    navigate('/', { replace: true });
  };

  return (
    <Section surface="primary" spacing="lg">
      <Container>
        <div className="v2-auth-card">
          <div className="v2-auth-card__header">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 'var(--space-2)' }}>
              <span
                className="font-display"
                style={{ fontSize: '1.25rem', letterSpacing: '0.2em', textTransform: 'uppercase' }}
              >
                V2 BOUTIQUE
              </span>
              <Badge variant="accent">Dev Testing Only</Badge>
            </div>
            <h1 className="type-display-lg" style={{ marginTop: 'var(--space-2)' }}>
              Test Login
            </h1>
            <p className="type-body-sm text-secondary">
              Temporary development-only login for testing protected pages.
            </p>
          </div>

          {isAuthenticated ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
              <div className="v2-auth-alert v2-auth-alert--success" role="status">
                Logged in as <strong>{testMobile}</strong>.
              </div>
              <div style={{ display: 'flex', gap: 'var(--space-3)', flexWrap: 'wrap' }}>
                <Link to="/test-protected">
                  <Button variant="primary" size="md">
                    Open Protected Test Page
                  </Button>
                </Link>
                <Link to="/">
                  <Button variant="outline" size="md">
                    Go to Home
                  </Button>
                </Link>
                <Button
                  variant="ghost"
                  size="md"
                  leftIcon={<LogOut size={15} />}
                  onClick={logout}
                >
                  Log Out
                </Button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="v2-auth-form" noValidate>
              {error && (
                <div className="v2-auth-alert v2-auth-alert--error" role="alert">
                  {error}
                </div>
              )}

              <Input
                label="Email or Username"
                type="text"
                autoComplete="username"
                placeholder="Enter test email"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
              />

              <div className="v2-password-wrap">
                <label htmlFor="dev-test-password" className="v2-field__label">
                  Password
                </label>
                <div className="v2-password-box">
                  <input
                    id="dev-test-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    placeholder="Enter test password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="v2-field__input"
                  />
                  <button
                    type="button"
                    className="v2-password-toggle"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              <Button type="submit" variant="primary" size="lg" fullWidth>
                Log In
              </Button>
            </form>
          )}
        </div>
      </Container>
    </Section>
  );
}
