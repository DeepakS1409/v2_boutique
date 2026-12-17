import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';
import { Button, Container, Section } from '@/components/ui';
import { useAuth } from '@/context/AuthContext';
import './AuthPage.css';

export function ResetPasswordPage() {
  const { updatePassword } = useAuth();
  const navigate = useNavigate();

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');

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
      await updatePassword(password);
      setDone(true);
      setTimeout(() => navigate('/account', { replace: true }), 1500);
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
            <span className="type-overline text-accent">Account Security</span>
            <h1 className="type-display-lg">Set New Password</h1>
            <p className="type-body-sm text-secondary">
              Enter your new password below.
            </p>
          </div>

          {error && (
            <div className="v2-auth-alert v2-auth-alert--error" role="alert">
              {error}
            </div>
          )}

          {done ? (
            <div className="v2-auth-alert v2-auth-alert--success" role="status">
              Your password has been updated. Taking you to your account...
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="v2-auth-form" noValidate>
              <div className="v2-password-wrap">
                <label htmlFor="reset-password" className="v2-field__label">
                  New Password
                </label>
                <div className="v2-password-box">
                  <input
                    id="reset-password"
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
                <label htmlFor="reset-confirm" className="v2-field__label">
                  Confirm New Password
                </label>
                <input
                  id="reset-confirm"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  placeholder="Re-enter your new password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="v2-field__input"
                />
              </div>

              <Button type="submit" variant="primary" size="lg" fullWidth disabled={submitting}>
                {submitting ? 'Saving...' : 'Save New Password'}
              </Button>
            </form>
          )}

          <div className="v2-auth-footer">
            <Link to="/login" className="v2-auth-link">
              Back to Log In
            </Link>
          </div>
        </div>
      </Container>
    </Section>
  );
}
