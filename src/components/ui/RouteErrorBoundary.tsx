import { Link, isRouteErrorResponse, useRouteError } from 'react-router-dom';
import { RefreshCw } from 'lucide-react';
import { Button, Container, Section } from '@/components/ui';

export function RouteErrorBoundary() {
  const error = useRouteError();

  const isChunkError =
    error instanceof Error &&
    /dynamically imported module|importing a module script|chunk/i.test(
      error.message
    );

  const heading = isChunkError
    ? 'A new version is available'
    : isRouteErrorResponse(error)
      ? `${error.status} — ${error.statusText || 'Page Error'}`
      : 'Something went wrong';

  const description = isChunkError
    ? 'Your browser cached an older version of this page. Reload to load the latest update.'
    : 'This page could not be loaded right now. Please reload or return to the homepage.';

  return (
    <Section surface="primary" spacing="lg">
      <Container size="sm">
        <div
          style={{
            backgroundColor: 'var(--color-bg-elevated)',
            border: '1px solid var(--color-border-subtle)',
            padding: 'var(--space-8)',
            textAlign: 'center',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 'var(--space-4)',
          }}
        >
          <span className="type-overline text-accent">V2 BOUTIQUE</span>
          <h1 className="type-h1">{heading}</h1>
          <p className="type-body text-secondary">{description}</p>
          <div style={{ display: 'flex', gap: 'var(--space-3)', flexWrap: 'wrap', justifyContent: 'center' }}>
            <Button
              type="button"
              variant="primary"
              size="md"
              leftIcon={<RefreshCw size={15} />}
              onClick={() => window.location.reload()}
            >
              Reload Page
            </Button>
            <Link to="/">
              <Button type="button" variant="outline" size="md">
                Back to Home
              </Button>
            </Link>
          </div>
        </div>
      </Container>
    </Section>
  );
}
