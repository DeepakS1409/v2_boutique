import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2 } from 'lucide-react';
import { Badge, Button, Divider, OrderItemThumb } from '@/components/ui';
import {
  cancelCustomerOrder,
  fetchCustomerOrders,
  type CustomerOrder,
  type PaymentStatus,
} from '@/services/orderService';

const TRACKING_STEPS = [
  { key: 'new', label: 'Order Placed' },
  { key: 'accepted', label: 'Accepted' },
  { key: 'packed', label: 'Packed' },
  { key: 'dispatched', label: 'Dispatched' },
  { key: 'delivered', label: 'Delivered' },
];

function getTrackingStepIndex(status: string): number {
  const s = status.toLowerCase();
  if (s === 'delivered') return 4;
  if (s === 'dispatched' || s === 'shipped') return 3;
  if (s === 'packed' || s === 'processing') return 2;
  if (s === 'accepted') return 1;
  return 0;
}

function formatPaymentStatus(status: PaymentStatus): string {
  switch (status) {
    case 'paid':
      return 'Paid';
    case 'cod_pending':
      return 'Pay on Delivery';
    case 'failed':
      return 'Payment Failed';
    case 'refunded':
      return 'Refunded';
    default:
      return 'Payment Pending';
  }
}

export function OrdersSection() {
  const [orders, setOrders] = useState<CustomerOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [cancellingId, setCancellingId] = useState<string | null>(null);

  const loadOrders = async () => {
    setLoading(true);
    setError('');
    try {
      const list = await fetchCustomerOrders();
      setOrders(list);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load orders.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadOrders();
  }, []);

  const formatMoney = (amount: number) =>
    new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(amount);

  const handleCancel = async (orderId: string) => {
    setCancellingId(orderId);
    setError('');
    try {
      await cancelCustomerOrder(orderId);
      await loadOrders();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not cancel this order.');
    } finally {
      setCancellingId(null);
    }
  };

  if (loading) {
    return <p className="type-body-sm text-secondary">Loading your orders...</p>;
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-6)' }}>
      <div>
        <h2 className="type-h2">My Orders</h2>
        <p className="type-body-sm text-secondary">
          Track your purchases and view delivery details.
        </p>
      </div>

      {error && (
        <div className="v2-auth-alert v2-auth-alert--error" role="alert">
          {error}
        </div>
      )}

      {orders.length === 0 ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
          <p className="type-body-sm text-secondary">
            You have not placed any orders yet.
          </p>
          <div>
            <Link to="/collections">
              <Button variant="outline" size="md">
                Browse Outfits
              </Button>
            </Link>
          </div>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-5)' }}>
          {orders.map((order) => {
            const canCancel =
              order.orderStatus === 'new' ||
              order.orderStatus === 'pending' ||
              order.orderStatus === 'confirmed';
            return (
              <article
                key={order.id}
                style={{
                  backgroundColor: 'var(--color-bg-secondary)',
                  border: '1px solid var(--color-border-default)',
                  padding: 'var(--space-5)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 'var(--space-4)',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: 'var(--space-3)',
                  }}
                >
                  <div>
                    <strong className="type-h4">{order.orderNumber}</strong>
                    <p className="type-caption text-muted">
                      Placed on {new Date(order.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                      {' · '}
                      Est. Delivery:{' '}
                      {new Date(
                        order.estimatedDeliveryDate ??
                          new Date(new Date(order.createdAt).getTime() + 7 * 86400000).toISOString()
                      ).toLocaleDateString('en-IN', {
                        day: 'numeric',
                        month: 'long',
                        year: 'numeric',
                      })}
                    </p>
                  </div>
                  <div style={{ display: 'flex', gap: 'var(--space-2)', flexWrap: 'wrap' }}>
                    <Badge variant="accent">Order: {order.orderStatus}</Badge>
                    <Badge variant="outline">{formatPaymentStatus(order.paymentStatus)}</Badge>
                  </div>
                </div>

                <Divider />

                {/* Shipment / Order Tracking Timeline */}
                {order.orderStatus === 'cancelled' ? (
                  <p className="type-caption" style={{ color: 'var(--color-error)', fontWeight: 600 }}>
                    This order was cancelled.
                  </p>
                ) : (
                  <div
                    aria-label="Order tracking timeline"
                    className="v2-order-timeline"
                  >
                    {TRACKING_STEPS.map((step, idx) => {
                      const activeStep = getTrackingStepIndex(order.orderStatus);
                      const completed = idx <= activeStep;
                      return (
                        <div
                          key={step.key}
                          className={`v2-order-timeline__step ${completed ? 'v2-order-timeline__step--done' : ''}`.trim()}
                          style={{
                            borderTop: `2px solid ${
                              completed ? 'var(--color-primary)' : 'var(--color-border-default)'
                            }`,
                          }}
                        >
                          <span
                            className="type-caption"
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '4px',
                              color: completed ? 'var(--color-text-primary)' : 'var(--color-text-muted)',
                              fontWeight: completed ? 600 : 400,
                            }}
                          >
                            {completed && <CheckCircle2 size={12} />}
                            <span>{step.label}</span>
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}

                <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
                  {order.items.map((item) => (
                    <div
                      key={item.id}
                      style={{
                        display: 'grid',
                        gridTemplateColumns: '3.5rem 1fr auto',
                        gap: 'var(--space-3)',
                        alignItems: 'center',
                      }}
                    >
                      <OrderItemThumb
                        src={item.productImageSnapshot}
                        alt={item.productNameSnapshot}
                        size="md"
                      />
                      <div>
                        <p className="type-body-sm">{item.productNameSnapshot}</p>
                        <p className="type-caption text-muted">
                          Size: {item.selectedSize} · Colour: {item.selectedColour} · Qty:{' '}
                          {item.quantity}
                        </p>
                      </div>
                      <span className="type-body-sm">{formatMoney(item.lineTotal)}</span>
                    </div>
                  ))}
                </div>

                <Divider />

                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: 'var(--space-4)',
                  }}
                >
                  <p className="type-caption text-secondary">
                    Deliver to: {order.deliveryAddress.fullName}, {order.deliveryAddress.city} —{' '}
                    {order.deliveryAddress.pinCode}
                  </p>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-4)' }}>
                    <strong className="type-h4" style={{ color: 'var(--color-secondary)' }}>
                      Total: {formatMoney(order.totalAmount)}
                    </strong>
                    {canCancel && (
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={cancellingId === order.id}
                        onClick={() => void handleCancel(order.id)}
                      >
                        {cancellingId === order.id ? 'Cancelling...' : 'Cancel Order'}
                      </Button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
