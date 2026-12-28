import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { CheckCircle2, Package, Search, Truck } from 'lucide-react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Badge, Button, Container, Section } from '@/components/ui';
import { apiRequest } from '@/lib/apiClient';

interface PublicOrderTracking {
  orderNumber: string;
  labelCode: string;
  orderStatus: string;
  orderDate: string | null;
  orderDateFormatted: string;
  estimatedDeliveryDate: string | null;
  estimatedDeliveryFormatted: string;
  destinationCity: string;
  destinationState: string;
  itemCount: number;
}

const TIMELINE_STEPS = [
  { key: 'new', label: 'Order Placed' },
  { key: 'accepted', label: 'Accepted' },
  { key: 'packed', label: 'Packed' },
  { key: 'dispatched', label: 'Dispatched' },
  { key: 'delivered', label: 'Delivered' },
] as const;

function resolveStepIndex(status: string): number {
  const normalized = status.trim().toLowerCase();
  if (normalized === 'pending' || normalized === 'confirmed') return 0;
  const idx = TIMELINE_STEPS.findIndex((s) => s.key === normalized);
  return idx >= 0 ? idx : 0;
}

export function TrackOrderPage() {
  const { code: routeCode } = useParams<{ code?: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const initialCode = (
    routeCode ||
    searchParams.get('code') ||
    searchParams.get('scan') ||
    ''
  ).trim();

  const [lookupInput, setLookupInput] = useState(initialCode);
  const [tracking, setTracking] = useState<PublicOrderTracking | null>(null);
  const [loading, setLoading] = useState(Boolean(initialCode));
  const [notFound, setNotFound] = useState(false);

  const fetchTracking = useCallback(async (rawCode: string) => {
    const clean = rawCode.trim();
    if (!clean) {
      setTracking(null);
      setNotFound(false);
      setLoading(false);
      return;
    }

    setLoading(true);
    setNotFound(false);
    try {
      const data = await apiRequest<PublicOrderTracking>(
        `/track/${encodeURIComponent(clean)}`,
        { method: 'GET' }
      );
      setTracking(data);
    } catch {
      setTracking(null);
      setNotFound(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    setLookupInput(initialCode);
    void fetchTracking(initialCode);
  }, [initialCode, fetchTracking]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const clean = lookupInput.trim();
    if (!clean) return;
    navigate(`/track/${encodeURIComponent(clean)}`);
  };

  const activeStep = tracking ? resolveStepIndex(tracking.orderStatus) : 0;

  return (
    <Section>
      <Container>
        <div style={{ maxWidth: '46rem', margin: '0 auto' }}>
          <div style={{ marginBottom: 'var(--space-6)', textAlign: 'center' }}>
            <div
              className="type-caption"
              style={{
                letterSpacing: '0.14em',
                textTransform: 'uppercase',
                color: 'var(--color-accent-gold, #B68D40)',
                marginBottom: '6px',
              }}
            >
              V2 BOUTIQUE ORDER TRACKING
            </div>
            <h1 className="type-h2" style={{ margin: 0 }}>
              Track Your Shipment
            </h1>
            <p className="type-body-sm text-secondary" style={{ marginTop: '8px' }}>
              Enter your V2 BOUTIQUE Order ID or Shipping Label Code (e.g. V2LBL-...) to check live shipment status.
            </p>
          </div>

          <form
            onSubmit={handleSubmit}
            style={{
              display: 'flex',
              gap: 'var(--space-2)',
              marginBottom: 'var(--space-6)',
              flexWrap: 'wrap',
            }}
          >
            <div style={{ position: 'relative', flex: '1 1 16rem' }}>
              <Search
                size={16}
                style={{
                  position: 'absolute',
                  left: '12px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: 'var(--color-text-muted)',
                }}
              />
              <input
                type="text"
                value={lookupInput}
                onChange={(e) => setLookupInput(e.target.value)}
                placeholder="Order ID or Tracking Code (V2LBL-...)"
                className="v2-field__input"
                style={{ paddingLeft: '2.4rem' }}
              />
            </div>
            <Button type="submit" variant="primary" size="md">
              Track Order
            </Button>
          </form>

          {loading ? (
            <div
              style={{
                padding: 'var(--space-8)',
                textAlign: 'center',
                border: '1px solid var(--color-border-subtle)',
                borderRadius: '8px',
              }}
            >
              <p className="type-body-sm text-secondary">Looking up shipment details...</p>
            </div>
          ) : notFound ? (
            <div
              style={{
                padding: 'var(--space-8)',
                textAlign: 'center',
                border: '1px solid var(--color-border-subtle)',
                borderRadius: '8px',
              }}
            >
              <Package size={32} style={{ margin: '0 auto 12px', opacity: 0.6 }} />
              <h2 className="type-h4" style={{ margin: '0 0 8px' }}>
                Tracking Reference Not Found
              </h2>
              <p className="type-body-sm text-secondary" style={{ marginBottom: 'var(--space-5)' }}>
                We could not find an order matching &ldquo;{initialCode}&rdquo;. Please verify the code on your shipping label or order confirmation.
              </p>
              <Link to="/collections">
                <Button variant="outline" size="sm">
                  Browse Boutique
                </Button>
              </Link>
            </div>
          ) : tracking ? (
            <div
              style={{
                border: '1px solid var(--color-border-subtle)',
                borderRadius: '10px',
                padding: 'var(--space-6)',
                backgroundColor: 'var(--color-surface, #FFFFFF)',
                display: 'flex',
                flexDirection: 'column',
                gap: 'var(--space-5)',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 'var(--space-3)',
                  borderBottom: '1px solid var(--color-border-subtle)',
                  paddingBottom: 'var(--space-4)',
                }}
              >
                <div>
                  <div className="type-caption text-muted">ORDER NUMBER</div>
                  <div className="type-h3" style={{ margin: '2px 0 0' }}>
                    {tracking.orderNumber}
                  </div>
                  <div className="type-caption text-muted" style={{ marginTop: '4px' }}>
                    Label Code: {tracking.labelCode}
                  </div>
                </div>
                <Badge variant="accent">
                  {tracking.orderStatus.toUpperCase()}
                </Badge>
              </div>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
                  gap: 'var(--space-4)',
                }}
              >
                <div>
                  <div className="type-caption text-muted">ORDER DATE</div>
                  <div className="type-body-sm" style={{ fontWeight: 600, marginTop: '2px' }}>
                    {tracking.orderDateFormatted}
                  </div>
                </div>
                <div>
                  <div className="type-caption text-muted">ESTIMATED DELIVERY</div>
                  <div className="type-body-sm" style={{ fontWeight: 600, marginTop: '2px' }}>
                    {tracking.estimatedDeliveryFormatted}
                  </div>
                </div>
                <div>
                  <div className="type-caption text-muted">DESTINATION</div>
                  <div className="type-body-sm" style={{ fontWeight: 600, marginTop: '2px' }}>
                    {[tracking.destinationCity, tracking.destinationState]
                      .filter(Boolean)
                      .join(', ') || 'India'}
                  </div>
                </div>
                <div>
                  <div className="type-caption text-muted">PACKAGE ITEMS</div>
                  <div className="type-body-sm" style={{ fontWeight: 600, marginTop: '2px' }}>
                    {tracking.itemCount} {tracking.itemCount === 1 ? 'item' : 'items'}
                  </div>
                </div>
              </div>

              <div>
                <div className="type-caption text-muted" style={{ marginBottom: 'var(--space-3)' }}>
                  SHIPMENT PROGRESS
                </div>
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(110px, 1fr))',
                    gap: 'var(--space-3)',
                  }}
                >
                  {TIMELINE_STEPS.map((step, index) => {
                    const completed = index <= activeStep;
                    return (
                      <div
                        key={step.key}
                        style={{
                          padding: '10px 12px',
                          borderRadius: '8px',
                          border: completed
                            ? '1px solid var(--color-accent-gold, #B68D40)'
                            : '1px solid var(--color-border-subtle)',
                          opacity: completed ? 1 : 0.55,
                          display: 'flex',
                          alignItems: 'center',
                          gap: '8px',
                        }}
                      >
                        {step.key === 'dispatched' ? (
                          <Truck size={15} />
                        ) : (
                          <CheckCircle2 size={15} />
                        )}
                        <span className="type-caption" style={{ fontWeight: completed ? 600 : 400 }}>
                          {step.label}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          ) : null}
        </div>
      </Container>
    </Section>
  );
}
