import { ArrowRight, Sparkles } from 'lucide-react';
import {
  Badge,
  Button,
  Container,
  Divider,
  Input,
  Section,
} from '@/components/ui';
import { COLOR_TOKENS, TYPOGRAPHY_SCALE } from '@/styles/tokens';
import './DesignSystemPage.css';

export function DesignSystemPage() {
  return (
    <>
      <Section surface="secondary" spacing="md">
        <Container>
          <span className="type-overline text-accent">Phase 1 · Design Foundation</span>
          <h1 className="type-display-xl" style={{ marginTop: 'var(--space-3)' }}>
            V2 Boutique <span className="editorial-italic">Design System</span>
          </h1>
          <p
            className="type-body-lg text-secondary"
            style={{ marginTop: 'var(--space-4)', maxWidth: '40rem' }}
          >
            Living specification of color tokens, editorial typography scale, surface hierarchy, and
            reusable UI primitives.
          </p>
        </Container>
      </Section>

      {/* Colors */}
      <Section surface="primary" spacing="md">
        <Container className="v2-ds-block">
          <div>
            <span className="type-overline text-accent">01 · Color Tokens</span>
            <h2 className="type-h1" style={{ marginTop: 'var(--space-2)' }}>
              Palette &amp; Surfaces
            </h2>
          </div>

          {Object.entries(COLOR_TOKENS).map(([group, tokens]) => (
            <div key={group} style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
              <h3 className="type-overline text-muted">{group}</h3>
              <div className="v2-ds-swatches">
                {tokens.map((token) => (
                  <div key={token.variable} className="v2-ds-swatch">
                    <div
                      className="v2-ds-swatch__color"
                      style={{ backgroundColor: token.hex }}
                    />
                    <div className="v2-ds-swatch__info">
                      <strong className="type-body-sm">{token.name}</strong>
                      <code className="type-caption">{token.variable}</code>
                      <span className="type-caption">{token.hex}</span>
                      <span className="type-caption text-muted">{token.usage}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </Container>
      </Section>

      <Divider />

      {/* Typography */}
      <Section surface="primary" spacing="md">
        <Container className="v2-ds-block">
          <div>
            <span className="type-overline text-accent">02 · Typography</span>
            <h2 className="type-h1" style={{ marginTop: 'var(--space-2)' }}>
              Editorial Type Scale
            </h2>
          </div>

          <div>
            {TYPOGRAPHY_SCALE.map((item) => (
              <div key={item.name} className="v2-ds-type-row">
                <div>
                  <div className="type-body-sm" style={{ fontWeight: 500 }}>
                    {item.name}
                  </div>
                  <div className="type-caption text-muted">{item.spec}</div>
                  <code className="type-caption">{item.token}</code>
                </div>
                <div className={item.className}>{item.sample}</div>
              </div>
            ))}
          </div>
        </Container>
      </Section>

      {/* Components */}
      <Section surface="secondary" spacing="md">
        <Container className="v2-ds-block">
          <div>
            <span className="type-overline text-accent">03 · UI Primitives</span>
            <h2 className="type-h1" style={{ marginTop: 'var(--space-2)' }}>
              Buttons, Badges &amp; Inputs
            </h2>
          </div>

          <div className="v2-ds-components">
            <div className="v2-ds-panel">
              <h3 className="type-h3">Buttons</h3>
              <div className="v2-ds-row">
                <Button variant="primary">Primary Action</Button>
                <Button variant="secondary">Secondary</Button>
                <Button variant="outline">Outline</Button>
                <Button variant="ghost" rightIcon={<ArrowRight size={14} />}>
                  Ghost Link
                </Button>
              </div>
              <div className="v2-ds-row">
                <Button size="sm">Small</Button>
                <Button size="md">Medium</Button>
                <Button size="lg" leftIcon={<Sparkles size={14} />}>
                  Large Editorial
                </Button>
              </div>
            </div>

            <div className="v2-ds-panel">
              <h3 className="type-h3">Badges &amp; Form Fields</h3>
              <div className="v2-ds-row">
                <Badge variant="neutral">Neutral</Badge>
                <Badge variant="accent">Atelier</Badge>
                <Badge variant="dark">Limited</Badge>
                <Badge variant="outline">Pre-Order</Badge>
              </div>
              <Input
                label="Client Email"
                placeholder="atelier@v2boutique.com"
                hint="Receive private capsule invitations."
              />
              <Input
                label="Error State"
                defaultValue="invalid-email"
                error="Please enter a valid email address."
              />
            </div>
          </div>
        </Container>
      </Section>
    </>
  );
}
