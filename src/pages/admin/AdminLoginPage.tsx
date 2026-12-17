import { useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { ArrowLeft, Eye, EyeOff, Shield, ShieldCheck } from 'lucide-react';
import { Badge, Button, Container, Divider, Input, Section } from '@/components/ui';
import { useDevAdminAuth } from '@/context/DevAdminAuthContext';
import '../auth/AuthPage.css';

export function AdminLoginPage() {
  const { isEnabled, isAdminAuthenticated, loginAdmin } = useDevAdminAuth();
  const navigate = useNavigate();

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');

  if (!import.meta.env.DEV || !isEnabled) {
    return (
      <Section surface="primary" spacing="lg">
        <Container>
          <div className="v2-auth-card" style={{ textAlign: 'center' }}>
            <span className="type-overline text-accent">V2 BOUTIQUE</span>
            <h1 className="type-h2">Admin Portal Unavailable</h1>
            <p className="type-body-sm text-secondary">
              The development demo admin login is disabled in production builds.
            </p>
            <Link to="/">
              <Button variant="primary" size="md">
                Back to Store
              </Button>
            </Link>
          </div>
        </Container>
      </Section>
    );
  }

  if (isAdminAuthenticated) {
    return <Navigate to="/admin" replace />;
  }

  const runAdminLogin = (userVal: string, passVal: string) => {
    setError('');
    const result = loginAdmin(userVal, passVal);
    if (!result.ok) {
      setError(result.error ?? 'Username or password is incorrect. Please try again.');
      return;
    }
    navigate('/admin', { replace: true });
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    runAdminLogin(username, password);
  };

  const handleAdminTestLogin = () => {
    const testUser = (import.meta.env.VITE_DEV_ADMIN_USERNAME as string | undefined) ?? '';
    const testPwd = (import.meta.env.VITE_DEV_ADMIN_PASSWORD as string | undefined) ?? '';
    setUsername(testUser);
    setPassword(testPwd);
    runAdminLogin(testUser, testPwd);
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
              <Badge variant="accent">Dev Demo Only</Badge>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)', marginTop: 'var(--space-2)' }}>
              <Shield size={18} style={{ color: 'var(--color-primary)' }} />
              <h1 className="type-display-lg">ADMIN PORTAL</h1>
            </div>

            <p className="type-body-sm text-secondary">
              Development-only demo authentication for previewing the admin dashboard. Not real
              production security.
            </p>
          </div>

          {/* Development-Only Admin Test Mode */}
          <div
            style={{
              padding: 'var(--space-4)',
              backgroundColor: 'var(--color-secondary-soft)',
              border: '1px solid var(--color-primary)',
              display: 'flex',
              flexDirection: 'column',
              gap: 'var(--space-3)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 'var(--space-2)' }}>
              <strong className="type-overline" style={{ color: 'var(--color-secondary)' }}>
                ADMIN TEST MODE
              </strong>
              <Badge variant="outline">Dev Only</Badge>
            </div>
            <p className="type-caption text-secondary">
              One-tap demo access using the predefined development admin account.
            </p>
            <Button
              type="button"
              variant="secondary"
              size="md"
              fullWidth
              leftIcon={<ShieldCheck size={16} />}
              onClick={handleAdminTestLogin}
              style={{
                borderColor: 'var(--color-primary)',
                color: 'var(--color-secondary)',
              }}
            >
              Continue with Admin Test Account
            </Button>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)' }}>
            <Divider style={{ flex: 1 }} />
            <span className="type-overline text-muted">OR</span>
            <Divider style={{ flex: 1 }} />
          </div>

          {error && (
            <div className="v2-auth-alert v2-auth-alert--error" role="alert">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="v2-auth-form" noValidate>
            <Input
              label="Email / Username"
              type="text"
              autoComplete="username"
              placeholder="Enter admin username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
            />

            <div className="v2-password-wrap">
              <label htmlFor="admin-login-password" className="v2-field__label">
                Password
              </label>
              <div className="v2-password-box">
                <input
                  id="admin-login-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  placeholder="Enter admin password"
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

          <div className="v2-auth-footer">
            <Link
              to="/"
              className="v2-auth-link"
              style={{ display: 'inline-flex', alignItems: 'center', gap: 'var(--space-2)' }}
            >
              <ArrowLeft size={14} />
              <span>Back to Store</span>
            </Link>
          </div>
        </div>
      </Container>
    </Section>
  );
}
