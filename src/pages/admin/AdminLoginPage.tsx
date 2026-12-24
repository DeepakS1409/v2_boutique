import { useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { ArrowLeft, Eye, EyeOff, Shield, ShieldCheck } from 'lucide-react';
import { Badge, Button, Container, Divider, Input, Section } from '@/components/ui';
import { useAdminAuth } from '@/context/AdminAuthContext';
import '../auth/AuthPage.css';

export function AdminLoginPage() {
  const { isAdmin, loading, isConfigured, loginAdmin } = useAdminAuth();
  const navigate = useNavigate();

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (!loading && isAdmin) {
    return <Navigate to="/admin" replace />;
  }

  const runAdminLogin = async (identifierVal: string, passVal: string) => {
    setError('');

    if (!identifierVal.trim()) {
      setError('Please enter your admin email or mobile number.');
      return;
    }
    if (!passVal) {
      setError('Please enter your password.');
      return;
    }

    setSubmitting(true);
    try {
      await loginAdmin(identifierVal.trim(), passVal);
      navigate('/admin', { replace: true });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not sign in. Please check your credentials and try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    await runAdminLogin(identifier, password);
  };

  const handleDevTestLogin = async () => {
    if (!import.meta.env.DEV) return;
    const testEmail = (import.meta.env.VITE_DEV_ADMIN_EMAIL as string | undefined) ?? '';
    const testPwd = (import.meta.env.VITE_DEV_ADMIN_PASSWORD as string | undefined) ?? '';
    if (!testEmail || !testPwd) {
      setError('Set VITE_DEV_ADMIN_EMAIL and VITE_DEV_ADMIN_PASSWORD in .env.development.local to use Admin Test Mode.');
      return;
    }
    setIdentifier(testEmail);
    setPassword(testPwd);
    await runAdminLogin(testEmail, testPwd);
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
              <Badge variant="accent">Admin Access</Badge>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)', marginTop: 'var(--space-2)' }}>
              <Shield size={18} style={{ color: 'var(--color-primary)' }} />
              <h1 className="type-display-lg">ADMIN PORTAL</h1>
            </div>

            <p className="type-body-sm text-secondary">
              Sign in with your authorized V2 BOUTIQUE administrator account.
            </p>
          </div>

          {/* Strictly development-only test mode */}
          {import.meta.env.DEV && (
            <>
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
                <Button
                  type="button"
                  variant="secondary"
                  size="md"
                  fullWidth
                  disabled={submitting}
                  leftIcon={<ShieldCheck size={16} />}
                  onClick={() => void handleDevTestLogin()}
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
            </>
          )}

          {!isConfigured && (
            <div className="v2-auth-alert v2-auth-alert--error" role="alert">
              Backend API is not configured. Please set VITE_API_BASE_URL in .env.local.
            </div>
          )}

          {error && (
            <div className="v2-auth-alert v2-auth-alert--error" role="alert">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="v2-auth-form" noValidate>
            <Input
              label="Email or Mobile Number"
              type="text"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder="admin@v2boutique.com or +91 9876543210"
              autoComplete="username"
              required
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
                  placeholder="Enter your password"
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

            <Button
              type="submit"
              variant="primary"
              size="lg"
              fullWidth
              disabled={submitting || loading || !isConfigured}
            >
              {submitting ? 'Signing in...' : 'Sign In to Admin Portal'}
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
