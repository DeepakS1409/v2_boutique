import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { Eye, EyeOff, LogOut, Sparkles } from 'lucide-react';
import { Badge, Button, Container, Divider, Input, Section } from '@/components/ui';
import { useDevTestAuth } from '@/context/DevTestAuthContext';
import './AuthPage.css';

export function LoginPage() {
  const { isEnabled, isAuthenticated, testMobile, login, logout } = useDevTestAuth();
  const navigate = useNavigate();

  const [mobileNumber, setMobileNumber] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');

  if (!import.meta.env.DEV || !isEnabled) {
    return (
      <Section surface="primary" spacing="lg">
        <Container>
          <div className="v2-auth-card" style={{ textAlign: 'center' }}>
            <span className="type-overline text-accent">V2 BOUTIQUE</span>
            <h1 className="type-h2">Test Login Unavailable</h1>
            <p className="type-body-sm text-secondary">
              The temporary development-only test login is disabled in production builds.
            </p>
          </div>
        </Container>
      </Section>
    );
  }

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setError('');

    const result = login(mobileNumber, password);
    if (!result.ok) {
      setError(result.error ?? 'Mobile number or password is incorrect. Please try again.');
      return;
    }

    navigate('/', { replace: true });
  };

  const handleTestAccountLogin = () => {
    setError('');
    const testMob = (import.meta.env.VITE_DEV_TEST_MOBILE as string | undefined) ?? '';
    const testPwd = (import.meta.env.VITE_DEV_TEST_PASSWORD as string | undefined) ?? '';

    setMobileNumber(testMob);
    setPassword(testPwd);

    const result = login(testMob, testPwd);
    if (!result.ok) {
      setError(result.error ?? 'Could not sign in with test account.');
      return;
    }

    navigate('/', { replace: true });
  };

  return (
    <Section surface="primary" spacing="lg">
      <Container>
        <div className="v2-auth-card">
          <div className="v2-auth-card__header">
            <span className="type-overline text-accent">V2 BOUTIQUE · Dev Testing Only</span>
            <h1 className="type-display-lg">Log In</h1>
            <p className="type-body-sm text-secondary">
              Temporary frontend-only login for testing the boutique website.
            </p>
          </div>

          {isAuthenticated ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
              <div className="v2-auth-alert v2-auth-alert--success" role="status">
                Logged in with test mobile <strong>{testMobile}</strong>.
              </div>
              <div style={{ display: 'flex', gap: 'var(--space-3)', flexWrap: 'wrap' }}>
                <Button variant="primary" size="md" onClick={() => navigate('/')}>
                  Go to Homepage
                </Button>
                <Button
                  variant="outline"
                  size="md"
                  leftIcon={<LogOut size={15} />}
                  onClick={logout}
                >
                  Log Out
                </Button>
              </div>
            </div>
          ) : (
            <>
              {/* Prominent Development-Only Test Login */}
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
                    TEST LOGIN
                  </strong>
                  <Badge variant="outline">Dev Only</Badge>
                </div>
                <p className="type-caption text-secondary">
                  One-tap login with the single predefined test account.
                </p>
                <Button
                  type="button"
                  variant="secondary"
                  size="md"
                  fullWidth
                  leftIcon={<Sparkles size={15} />}
                  onClick={handleTestAccountLogin}
                  style={{
                    borderColor: 'var(--color-primary)',
                    color: 'var(--color-secondary)',
                  }}
                >
                  Continue with Test Account
                </Button>
              </div>

              <Divider />

              {error && (
                <div className="v2-auth-alert v2-auth-alert--error" role="alert">
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit} className="v2-auth-form" noValidate>
                <Input
                  label="Mobile Number"
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  placeholder="Enter 10-digit mobile number"
                  value={mobileNumber}
                  onChange={(e) => setMobileNumber(e.target.value)}
                />

                <div className="v2-password-wrap">
                  <label htmlFor="login-password" className="v2-field__label">
                    Password
                  </label>
                  <div className="v2-password-box">
                    <input
                      id="login-password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="current-password"
                      placeholder="Enter password"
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
            </>
          )}
        </div>
      </Container>
    </Section>
  );
}
