import { useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';
import { Button, Container, Input, Section } from '@/components/ui';
import { useAuth } from '@/context/AuthContext';
import { validateIndianMobile } from '@/utils/mobileValidation';
import './AuthPage.css';

export function LoginPage() {
  const { user, loading, isConfigured, signInMobile } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const redirectTo = searchParams.get('redirect') || '/';
  const infoMessage = searchParams.get('message') || '';

  const [mobileNumber, setMobileNumber] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (!loading && user) {
    return <Navigate to={redirectTo} replace />;
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');

    const mobileCheck = validateIndianMobile(mobileNumber);
    if (!mobileCheck.valid) {
      setError(mobileCheck.error ?? 'Please enter a valid 10-digit Indian mobile number.');
      return;
    }

    if (!password) {
      setError('Please enter your password.');
      return;
    }

    setSubmitting(true);
    try {
      await signInMobile({ mobileNumber: mobileNumber.trim(), password });
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Mobile number or password is incorrect. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Section surface="primary" spacing="lg">
      <Container>
        <div className="v2-auth-card">
          <div className="v2-auth-card__header">
            <span className="type-overline text-accent">V2 BOUTIQUE</span>
            <h1 className="type-display-lg">Customer Sign In</h1>
            <p className="type-body-sm text-secondary">
              Sign in with your registered mobile number to shop and track your orders.
            </p>
          </div>

          {!isConfigured && (
            <div className="v2-auth-alert v2-auth-alert--error" role="alert">
              Backend API is not configured. Please set VITE_API_BASE_URL.
            </div>
          )}

          {infoMessage && !error && (
            <div className="v2-auth-alert v2-auth-alert--info" role="status">
              {infoMessage}
            </div>
          )}

          {error && (
            <div className="v2-auth-alert v2-auth-alert--error" role="alert">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="v2-auth-form" noValidate>
            <Input
              label="Mobile Number"
              type="tel"
              value={mobileNumber}
              onChange={(e) => setMobileNumber(e.target.value)}
              placeholder="10-digit mobile number (e.g. 9876543210)"
              autoComplete="tel"
              required
            />

            <div className="v2-password-wrap">
              <label htmlFor="customer-login-password" className="v2-field__label">
                Password
              </label>
              <div className="v2-password-box">
                <input
                  id="customer-login-password"
                  type={showPassword ? 'text' : 'password'}
                  className="v2-field__input"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  autoComplete="current-password"
                  required
                />
                <button
                  type="button"
                  className="v2-password-toggle"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <Link to="/forgot-password" className="type-caption v2-auth-link">
                Forgot password?
              </Link>
            </div>

            <Button
              type="submit"
              variant="primary"
              size="lg"
              fullWidth
              disabled={submitting || !isConfigured}
            >
              {submitting ? 'Signing in...' : 'Login'}
            </Button>
          </form>

          <div className="v2-auth-footer">
            <span>Don&apos;t have an account?</span>
            <Link to="/register" className="v2-auth-link">
              Sign Up
            </Link>
          </div>
        </div>
      </Container>
    </Section>
  );
}
