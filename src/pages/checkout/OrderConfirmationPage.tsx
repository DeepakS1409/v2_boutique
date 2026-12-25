import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { CheckCircle2 } from 'lucide-react';
import { Badge, Button, Container, Divider, OrderItemThumb, Section } from '@/components/ui';
import { fetchOrderByNumber, type CustomerOrder } from '@/services/orderService';

export function OrderConfirmationPage() {
  const { orderNumber } = useParams();
  const [order, setOrder] = useState<CustomerOrder | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!orderNumber) {
      setLoading(false);
      return;
    }
    fetchOrderByNumber(orderNumber)
      .then(setOrder)
      .finally(() => setLoading(false));
  }, [orderNumber]);

  const formatMoney = (amount: number) =>
    new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      maximumFractionDigits: 0,
    }).format(amount);

  return (
    <Section surface="primary" spacing="lg">
      <Container size="md">
        <div
          style={{
            backgroundColor: 'var(--color-bg-elevated)',
            border: '1px solid var(--color-border-subtle)',
            padding: 'clamp(1.75rem, 4vw, 3rem)',
            display: 'flex',
            flexDirection: 'column',
            gap: 'var(--space-6)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)' }}>
            <CheckCircle2 size={28} style={{ color: 'var(--color-success)' }} />
            <div>
              <span className="type-overline text-accent">Order Placed</span>
              <h1 className="type-display-lg">Thank you for your order</h1>
            </div>
          </div>

          <p className="type-body text-secondary">
            Your order number is <strong>{orderNumber}</strong>.
          </p>

          {loading ? (
            <p className="type-body-sm text-secondary">Loading order details...</p>
          ) : (
            order && (
              <>
                <div style={{ display: 'flex', gap: 'var(--space-3)', flexWrap: 'wrap' }}>
                  <Badge variant="accent">Order: {order.orderStatus}</Badge>
                  <Badge variant="outline">
                    Payment: {order.paymentStatus === 'cod_pending' ? 'Pay on Delivery' : order.paymentStatus}
                  </Badge>
                </div>

                <Divider />

                <div>
                  <h2 className="type-h4" style={{ marginBottom: 'var(--space-2)' }}>
                    Delivery Address
                  </h2>
                  <p className="type-body-sm text-secondary">
                    {order.deliveryAddress.fullName} · {order.deliveryAddress.houseFlat},{' '}
                    {order.deliveryAddress.street}, {order.deliveryAddress.area},{' '}
                    {order.deliveryAddress.city}, {order.deliveryAddress.state} —{' '}
                    {order.deliveryAddress.pinCode}
                  </p>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
                  <h2 className="type-h4">Items Ordered</h2>
                  {order.items.map((item) => (
                    <div
                      key={item.id}
                      style={{
                        display: 'grid',
                        gridTemplateColumns: '3rem 1fr auto',
                        gap: 'var(--space-3)',
                        alignItems: 'center',
                      }}
                    >
                      <OrderItemThumb
                        src={item.productImageSnapshot}
                        alt={item.productNameSnapshot}
                        size="sm"
                      />
                      <div>
                        <p className="type-body-sm">{item.productNameSnapshot}</p>
                        <p className="type-caption text-muted">
                          Size: {item.selectedSize} · Colour: {item.selectedColour} · Qty: {item.quantity}
                        </p>
                      </div>
                      <span className="type-body-sm">{formatMoney(item.lineTotal)}</span>
                    </div>
                  ))}
                </div>

                <Divider />

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
                  <strong className="type-h4">Total Amount</strong>
                  <strong className="type-h2" style={{ color: 'var(--color-secondary)' }}>
                    {formatMoney(order.totalAmount)}
                  </strong>
                </div>
              </>
            )
          )}

          <div style={{ display: 'flex', gap: 'var(--space-4)', flexWrap: 'wrap' }}>
            <Link to="/account">
              <Button variant="primary" size="md">
                View My Orders
              </Button>
            </Link>
            <Link to="/collections">
              <Button variant="outline" size="md">
                Continue Shopping
              </Button>
            </Link>
          </div>
        </div>
      </Container>
    </Section>
  );
}
