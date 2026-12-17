import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Button, Container, Input, Section } from '@/components/ui';
import { useAuth } from '@/context/AuthContext';
import './AuthPage.css';

export function ForgotPasswordPage() {
  const { requestPasswordReset } = useAuth();
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');

    if (!email.trim() || !email.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }

    setSubmitting(true);
    try {
      await requestPasswordReset(email);
      setSent(true);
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
            <span className="type-overline text-accent">Account Help</span>
            <h1 className="type-display-lg">Forgot Password</h1>
            <p className="type-body-sm text-secondary">
              Enter your email address and we will send you a link to set a new password.
            </p>
          </div>

          {error && (
            <div className="v2-auth-alert v2-auth-alert--error" role="alert">
              {error}
            </div>
          )}

          {sent ? (
            <div className="v2-auth-alert v2-auth-alert--success" role="status">
              If an account exists for <strong>{email}</strong>, a password reset link has been
              sent. Please check your inbox.
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="v2-auth-form" noValidate>
              <Input
                label="Email Address"
                type="email"
                autoComplete="email"
                placeholder="name@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />

              <Button type="submit" variant="primary" size="lg" fullWidth disabled={submitting}>
                {submitting ? 'Sending link...' : 'Send Reset Link'}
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
