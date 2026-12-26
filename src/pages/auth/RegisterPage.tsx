import { useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';
import { Button, Container, Input, Section } from '@/components/ui';
import { useAuth } from '@/context/AuthContext';
import { validateIndianMobile } from '@/utils/mobileValidation';
import './AuthPage.css';

export function RegisterPage() {
  const { user, loading, isConfigured, signUp } = useAuth();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState('');
  const [mobileNumber, setMobileNumber] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  if (!loading && user) {
    return <Navigate to="/" replace />;
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!fullName.trim()) {
      setError('Please enter your full name.');
      return;
    }

    const mobileCheck = validateIndianMobile(mobileNumber);
    if (!mobileCheck.valid) {
      setError(mobileCheck.error ?? 'Please enter a valid 10-digit Indian mobile number.');
      return;
    }

    if (!email.trim() || !email.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }

    if (password.length < 6) {
      setError('Please choose a password with at least 6 characters.');
      return;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match. Please enter both again.');
      return;
    }

    setSubmitting(true);
    try {
      const result = await signUp({
        fullName: fullName.trim(),
        email: email.trim(),
        mobileNumber: mobileCheck.normalized,
        password,
      });

      if (result.needsEmailConfirmation) {
        setSuccess('Your account is created. Please sign in to continue.');
      } else {
        navigate('/', { replace: true });
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not create your account. Please try again.'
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
            <h1 className="type-display-lg">Create Account</h1>
            <p className="type-body-sm text-secondary">
              Register with your mobile number to save addresses and track your orders.
            </p>
          </div>

          {!isConfigured && (
            <div className="v2-auth-alert v2-auth-alert--error" role="alert">
              Backend API is not configured. Please set VITE_API_BASE_URL.
            </div>
          )}

          {error && (
            <div className="v2-auth-alert v2-auth-alert--error" role="alert">
              {error}
            </div>
          )}

          {success && (
            <div className="v2-auth-alert v2-auth-alert--success" role="status">
              {success}
            </div>
          )}

          <form onSubmit={handleSubmit} className="v2-auth-form" noValidate>
            <Input
              label="Full Name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Your full name"
              autoComplete="name"
              required
            />

            <Input
              label="Mobile Number"
              type="tel"
              value={mobileNumber}
              onChange={(e) => setMobileNumber(e.target.value)}
              placeholder="10-digit Indian mobile (e.g. 9876543210)"
              autoComplete="tel"
              required
            />

            <Input
              label="Email Address"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              autoComplete="email"
              required
            />

            <div className="v2-password-wrap">
              <label htmlFor="register-password" className="v2-field__label">
                Password
              </label>
              <div className="v2-password-box">
                <input
                  id="register-password"
                  type={showPassword ? 'text' : 'password'}
                  className="v2-field__input"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  autoComplete="new-password"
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

            <div className="v2-password-wrap">
              <label htmlFor="register-confirm-password" className="v2-field__label">
                Confirm Password
              </label>
              <div className="v2-password-box">
                <input
                  id="register-confirm-password"
                  type={showConfirm ? 'text' : 'password'}
                  className="v2-field__input"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter password"
                  autoComplete="new-password"
                  required
                />
                <button
                  type="button"
                  className="v2-password-toggle"
                  onClick={() => setShowConfirm((prev) => !prev)}
                  aria-label={showConfirm ? 'Hide password' : 'Show password'}
                >
                  {showConfirm ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            <Button
              type="submit"
              variant="primary"
              size="lg"
              fullWidth
              disabled={submitting || !isConfigured}
            >
              {submitting ? 'Creating Account...' : 'Create Account'}
            </Button>
          </form>

          <div className="v2-auth-footer">
            <span>Already have an account?</span>
            <Link to="/login" className="v2-auth-link">
              Sign In
            </Link>
          </div>
        </div>
      </Container>
    </Section>
  );
}
