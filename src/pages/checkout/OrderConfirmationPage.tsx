import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { Clock, MessageCircle } from 'lucide-react';
import { Badge, Button, Container, Divider, OrderItemThumb, Section } from '@/components/ui';
import { fetchOrderByNumber, type CustomerOrder } from '@/services/orderService';
import { buildWhatsAppOrderUrl } from '@/utils/whatsappOrder';

export function OrderConfirmationPage() {
  const { orderNumber } = useParams();
  const location = useLocation();
  const initialOrder =
    (location.state as { order?: CustomerOrder } | null)?.order ?? null;

  const [order, setOrder] = useState<CustomerOrder | null>(initialOrder);
  const [loading, setLoading] = useState(!initialOrder);

  useEffect(() => {
    if (!orderNumber) {
      setLoading(false);
      return;
    }
    fetchOrderByNumber(orderNumber)
      .then((fetched) => {
        if (fetched) setOrder(fetched);
      })
      .finally(() => setLoading(false));
  }, [orderNumber]);

  const formatMoney = (amount: number) =>
    new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(amount);

  const whatsappUrl = order ? buildWhatsAppOrderUrl(order) : null;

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
            <Clock size={28} style={{ color: 'var(--color-secondary)' }} />
            <div>
              <span className="type-overline text-accent">Order Saved · Payment Pending</span>
              <h1 className="type-display-lg">Complete Payment via WhatsApp</h1>
            </div>
          </div>

          <p className="type-body text-secondary">
            Your order ID is <strong>{orderNumber}</strong>. V2 BOUTIQUE will share our GPay UPI ID or QR code on WhatsApp. Your payment status remains <strong>Pending</strong> until our team verifies your transaction.
          </p>

          {loading ? (
            <p className="type-body-sm text-secondary">Loading order details...</p>
          ) : (
            order && (
              <>
                <div style={{ display: 'flex', gap: 'var(--space-3)', flexWrap: 'wrap' }}>
                  <Badge variant="accent">
                    Order Status: {order.orderStatus === 'new' ? 'New' : order.orderStatus}
                  </Badge>
                  <Badge variant="outline">
                    Payment Status:{' '}
                    {order.paymentStatus === 'pending' || order.paymentStatus === 'cod_pending'
                      ? 'Pending Payment'
                      : order.paymentStatus}
                  </Badge>
                </div>

                {whatsappUrl ? (
                  <div
                    style={{
                      padding: 'var(--space-4)',
                      backgroundColor: 'var(--color-bg-secondary)',
                      border: '1px solid var(--color-border-default)',
                      display: 'flex',
                      flexWrap: 'wrap',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 'var(--space-3)',
                    }}
                  >
                    <p className="type-body-sm text-secondary">
                      Did WhatsApp not open? Tap below to send your order details directly to V2 BOUTIQUE.
                    </p>
                    <a
                      href={whatsappUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <Button variant="primary" size="md" leftIcon={<MessageCircle size={16} />}>
                        Send Order on WhatsApp
                      </Button>
                    </a>
                  </div>
                ) : (
                  <p className="type-caption text-muted">
                    Boutique WhatsApp notification number is not configured yet (set VITE_BOUTIQUE_WHATSAPP_NUMBER).
                  </p>
                )}

                <Divider />

                <div>
                  <h2 className="type-h4" style={{ marginBottom: 'var(--space-2)' }}>
                    Delivery Address
                  </h2>
                  <p className="type-body-sm text-secondary">
                    {order.deliveryAddress.fullName} ({order.deliveryAddress.mobileNumber}) ·{' '}
                    {order.deliveryAddress.houseFlat}, {order.deliveryAddress.street},{' '}
                    {order.deliveryAddress.area}, {order.deliveryAddress.city},{' '}
                    {order.deliveryAddress.state} — {order.deliveryAddress.pinCode}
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
                          Size: {item.selectedSize} · Colour: {item.selectedColour} · Qty: {item.quantity} ·{' '}
                          {formatMoney(item.unitPrice)} each
                        </p>
                      </div>
                      <span className="type-body-sm">{formatMoney(item.lineTotal)}</span>
                    </div>
                  ))}
                </div>

                <Divider />

                <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span className="type-body-sm text-secondary">Subtotal</span>
                    <span className="type-body-sm">{formatMoney(order.subtotal)}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span className="type-body-sm text-secondary">Delivery Charge</span>
                    <span className="type-body-sm">
                      {order.deliveryCharge === 0 ? 'Free' : formatMoney(order.deliveryCharge)}
                    </span>
                  </div>
                  <p className="type-caption text-muted" style={{ marginTop: '-4px' }}>
                    Delivery charges may vary based on your location.
                  </p>
                  {order.estimatedDeliveryDate || order.createdAt ? (
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span className="type-body-sm text-secondary">Estimated Delivery</span>
                      <span className="type-body-sm">
                        {new Date(
                          order.estimatedDeliveryDate ??
                            new Date(new Date(order.createdAt).getTime() + 7 * 86400000).toISOString()
                        ).toLocaleDateString('en-IN', {
                          day: 'numeric',
                          month: 'long',
                          year: 'numeric',
                        })}
                      </span>
                    </div>
                  ) : null}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginTop: 'var(--space-2)' }}>
                    <strong className="type-h4">Total Amount</strong>
                    <strong className="type-h2" style={{ color: 'var(--color-secondary)' }}>
                      {formatMoney(order.totalAmount)}
                    </strong>
                  </div>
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
