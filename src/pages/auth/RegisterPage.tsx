import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';
import { Button, Container, Input, Section } from '@/components/ui';
import { useAuth } from '@/context/AuthContext';
import { validateIndianMobile } from '@/utils/mobileValidation';
import './AuthPage.css';

export function RegisterPage() {
  const { signUpMobile } = useAuth();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState('');
  const [mobileNumber, setMobileNumber] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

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
      const result = await signUpMobile({
        fullName,
        mobileNumber,
        password,
      });

      if (result.needsLogin) {
        setSuccess('Your account is created. Please log in with your mobile number.');
      } else {
        navigate('/account', { replace: true });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Section surface="primary" spacing="lg">
      <Container>
        <div className="v2-auth-card">
          <div className="v2-auth-card__header">
            <span className="type-overline text-accent">New Customer</span>
            <h1 className="type-display-lg">Create Account</h1>
            <p className="type-body-sm text-secondary">
              Register with your mobile number. No email or OTP needed.
            </p>
          </div>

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
              type="text"
              autoComplete="name"
              placeholder="Your full name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
            />

            <Input
              label="Mobile Number"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              placeholder="9876543210 or +91 9876543210"
              hint="Enter your 10-digit Indian mobile number."
              value={mobileNumber}
              onChange={(e) => setMobileNumber(e.target.value)}
            />

            <div className="v2-password-wrap">
              <label htmlFor="reg-password" className="v2-field__label">
                Password
              </label>
              <div className="v2-password-box">
                <input
                  id="reg-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  placeholder="At least 6 characters"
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

            <div className="v2-password-wrap">
              <label htmlFor="reg-confirm" className="v2-field__label">
                Confirm Password
              </label>
              <div className="v2-password-box">
                <input
                  id="reg-confirm"
                  type={showConfirm ? 'text' : 'password'}
                  autoComplete="new-password"
                  placeholder="Re-enter your password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="v2-field__input"
                />
                <button
                  type="button"
                  className="v2-password-toggle"
                  onClick={() => setShowConfirm((prev) => !prev)}
                  aria-label={showConfirm ? 'Hide confirm password' : 'Show confirm password'}
                >
                  {showConfirm ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <Button type="submit" variant="primary" size="lg" fullWidth disabled={submitting}>
              {submitting ? 'Creating Account...' : 'Register'}
            </Button>
          </form>

          <div className="v2-auth-footer">
            <span>
              Already have an account?{' '}
              <Link to="/login" className="v2-auth-link">
                Log In
              </Link>
            </span>
          </div>
        </div>
      </Container>
    </Section>
  );
}
