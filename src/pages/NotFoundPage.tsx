import { Link } from 'react-router-dom';
import { Container, Section, getButtonClassName } from '@/components/ui';

export function NotFoundPage() {
  return (
    <Section surface="primary" spacing="lg">
      <Container size="sm" style={{ textAlign: 'center' }}>
        <span className="type-overline text-accent">404 · Page Not Found</span>
        <h1 className="type-display-xl" style={{ marginTop: 'var(--space-4)' }}>
          We could not find that page.
        </h1>
        <p className="type-body-lg text-secondary" style={{ marginBlock: 'var(--space-6)' }}>
          Please go back to the home page to browse our outfits.
        </p>
        <Link to="/" className={getButtonClassName({ variant: 'primary', size: 'md' })}>
          Go to Home
        </Link>
      </Container>
    </Section>
  );
}
