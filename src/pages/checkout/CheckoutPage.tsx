import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Check, MessageCircle, Plus } from 'lucide-react';
import { Badge, Button, Container, Divider, Input, Section } from '@/components/ui';
import { useAuth } from '@/context/AuthContext';
import { useCart } from '@/context/CartContext';
import {
  createCustomerAddress,
  fetchCustomerAddresses,
  type CustomerAddress,
  type CustomerAddressInput,
} from '@/services/accountService';
import {
  createCheckoutOrder,
  type CustomerOrder,
  type DeliveryAddressSnapshot,
} from '@/services/orderService';
import { clearBuyNowItem, readBuyNowItem } from '@/utils/buyNowStorage';
import { buildWhatsAppOrderUrl } from '@/utils/whatsappOrder';
import {
  addCalendarDays,
  ESTIMATED_DELIVERY_DAYS,
  formatEstimatedDeliveryDate,
  STANDARD_DELIVERY_CHARGE_INR,
} from '@/utils/deliveryDate';
import './CheckoutPage.css';
import '../auth/AuthPage.css';

const EMPTY_NEW_ADDRESS: CustomerAddressInput = {
  fullName: '',
  mobileNumber: '',
  houseFlat: '',
  street: '',
  area: '',
  city: '',
  state: '',
  pinCode: '',
  landmark: '',
  isDefault: true,
};

export function CheckoutPage() {
  const { user } = useAuth();
  const { items: cartItems, openCart, clearCart } = useCart();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const isBuyNowMode = searchParams.get('mode') === 'buy-now';
  const buyNowItem = useMemo(
    () => (isBuyNowMode ? readBuyNowItem() : null),
    [isBuyNowMode]
  );
  const items = useMemo(
    () => (isBuyNowMode ? (buyNowItem ? [buyNowItem] : []) : cartItems),
    [isBuyNowMode, buyNowItem, cartItems]
  );
  const subtotal = useMemo(
    () => items.reduce((sum, item) => sum + item.price * item.quantity, 0),
    [items]
  );

  const [step, setStep] = useState<1 | 2>(1);
  const [addresses, setAddresses] = useState<CustomerAddress[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState<string>('');
  const [showNewAddressForm, setShowNewAddressForm] = useState(false);
  const [newAddress, setNewAddress] = useState<CustomerAddressInput>(EMPTY_NEW_ADDRESS);

  const [loadingAddresses, setLoadingAddresses] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const idempotencyKey = useMemo(
    () => `chk_${user?.id ?? 'guest'}_${Date.now()}`,
    [user?.id]
  );

  const deliveryCharge = subtotal > 0 ? STANDARD_DELIVERY_CHARGE_INR : 0;
  const finalTotal = subtotal + deliveryCharge;
  const estimatedDeliveryLabel = useMemo(
    () =>
      formatEstimatedDeliveryDate(
        addCalendarDays(new Date(), ESTIMATED_DELIVERY_DAYS)
      ),
    []
  );

  const formatMoney = (amount: number) =>
    new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(amount);

  useEffect(() => {
    if (!user) {
      setLoadingAddresses(false);
      setShowNewAddressForm(true);
      return;
    }
    let active = true;
    setLoadingAddresses(true);
    fetchCustomerAddresses()
      .then((list) => {
        if (!active) return;
        setAddresses(list);
        const def = list.find((a) => a.isDefault) ?? list[0];
        if (def) {
          setSelectedAddressId(def.id);
        } else {
          setShowNewAddressForm(true);
        }
      })
      .catch(() => {
        if (active) setShowNewAddressForm(true);
      })
      .finally(() => {
        if (active) setLoadingAddresses(false);
      });

    return () => {
      active = false;
    };
  }, [user]);

  if (items.length === 0) {
    return (
      <Section surface="primary" spacing="lg">
        <Container size="sm" style={{ textAlign: 'center' }}>
          <h1 className="type-display-lg">Your cart is empty</h1>
          <p className="type-body text-secondary" style={{ marginBlock: 'var(--space-5)' }}>
            Add an outfit to your cart before checking out.
          </p>
          <Link to="/collections">
            <Button variant="primary" size="md">
              Browse Outfits
            </Button>
          </Link>
        </Container>
      </Section>
    );
  }

  const selectedAddress = addresses.find((a) => a.id === selectedAddressId);

  const handleSaveNewAddress = async (e: FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setError('');
    if (!user) {
      setError('Please log in to your customer account to save a delivery address.');
      return;
    }

    if (!newAddress.fullName.trim()) return setError('Please enter your full name.');
    if (!newAddress.mobileNumber.trim()) return setError('Please enter your mobile number.');
    if (!newAddress.houseFlat.trim()) return setError('Please enter your house or flat number.');
    if (!newAddress.street.trim()) return setError('Please enter your street.');
    if (!newAddress.area.trim()) return setError('Please enter your area.');
    if (!newAddress.city.trim()) return setError('Please enter your city.');
    if (!newAddress.state.trim()) return setError('Please enter your state.');
    if (!newAddress.pinCode.trim()) return setError('Please enter your PIN code.');

    setSubmitting(true);
    try {
      const created = await createCustomerAddress(user.id, newAddress);
      setAddresses((prev) =>
        prev.some((a) => a.id === created.id)
          ? prev.map((a) => (a.id === created.id ? created : a))
          : [created, ...prev]
      );
      setSelectedAddressId(created.id);
      setShowNewAddressForm(false);
      setNewAddress(EMPTY_NEW_ADDRESS);
      setStep(2);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save delivery address.');
    } finally {
      setSubmitting(false);
    }
  };

  const handlePlaceOrder = async () => {
    if (submitting) return;
    if (!selectedAddress) {
      setError('Please select a delivery address.');
      setStep(1);
      return;
    }

    setError('');
    setSubmitting(true);

    const addressSnapshot: DeliveryAddressSnapshot = {
      fullName: selectedAddress.fullName,
      mobileNumber: selectedAddress.mobileNumber,
      houseFlat: selectedAddress.houseFlat,
      street: selectedAddress.street,
      area: selectedAddress.area,
      city: selectedAddress.city,
      state: selectedAddress.state,
      pinCode: selectedAddress.pinCode,
      landmark: selectedAddress.landmark || undefined,
    };

    try {
      const orderRes = await createCheckoutOrder({
        address: addressSnapshot,
        items: items.map((item) => ({
          product_id: item.productId,
          slug: item.slug,
          size: item.size,
          colour: item.colour,
          quantity: item.quantity,
        })),
        paymentMethod: 'whatsapp',
        idempotencyKey,
        isBuyNow: isBuyNowMode,
      });

      const orderForWhatsApp: CustomerOrder = orderRes.order ?? {
        id: orderRes.orderId,
        orderNumber: orderRes.orderNumber,
        deliveryAddress: addressSnapshot,
        subtotal,
        deliveryCharge,
        discount: 0,
        totalAmount: orderRes.totalAmount,
        paymentMethod: 'whatsapp',
        paymentStatus: 'pending',
        orderStatus: 'new',
        createdAt: new Date().toISOString(),
        items: items.map((item, idx) => ({
          id: `${orderRes.orderId}-${idx}`,
          productId: item.productId,
          productNameSnapshot: item.name,
          productImageSnapshot: item.image,
          selectedSize: item.size,
          selectedColour: item.colour,
          quantity: item.quantity,
          unitPrice: item.price,
          lineTotal: item.price * item.quantity,
        })),
      };

      if (isBuyNowMode) {
        clearBuyNowItem();
      } else {
        clearCart();
      }

      const whatsappUrl = buildWhatsAppOrderUrl(orderForWhatsApp);
      if (whatsappUrl) {
        window.open(whatsappUrl, '_blank', 'noopener,noreferrer');
      }

      navigate(`/order-confirmation/${orderRes.orderNumber}`, {
        replace: true,
        state: { order: orderForWhatsApp },
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Section surface="primary" spacing="md">
      <Container>
        <div style={{ marginBottom: 'var(--space-6)' }}>
          <button
            type="button"
            onClick={openCart}
            className="type-overline text-secondary"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 'var(--space-2)',
              minHeight: '2.75rem',
            }}
          >
            <ArrowLeft size={14} strokeWidth={1.5} />
            <span>Back to Cart</span>
          </button>
          <h1 className="type-display-xl" style={{ marginTop: 'var(--space-2)' }}>
            Checkout
          </h1>
        </div>

        {/* 3-Step Indicator */}
        <div className="v2-checkout-steps" aria-label="Checkout steps">
          <div className={`v2-checkout-step ${step === 1 ? 'v2-checkout-step--active' : 'v2-checkout-step--done'}`}>
            <span>1. Delivery Address</span>
          </div>
          <div className={`v2-checkout-step ${step === 2 ? 'v2-checkout-step--active' : ''}`}>
            <span>2. Review &amp; Place Order</span>
          </div>
          <div className="v2-checkout-step">
            <span>3. WhatsApp &amp; Confirmation</span>
          </div>
        </div>

        {error && (
          <div
            className="v2-auth-alert v2-auth-alert--error"
            role="alert"
            style={{ marginBottom: 'var(--space-6)' }}
          >
            {error}
          </div>
        )}

        <div className="v2-checkout-layout">
          {/* Left Main Step Content */}
          <div className="v2-checkout-panel">
            {step === 1 && (
              <>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 'var(--space-3)' }}>
                  <div>
                    <h2 className="type-h2">1. Choose Delivery Address</h2>
                    <p className="type-body-sm text-secondary">
                      Select where you would like your outfits delivered.
                    </p>
                  </div>
                  {!showNewAddressForm && (
                    <Button
                      variant="outline"
                      size="sm"
                      leftIcon={<Plus size={14} />}
                      onClick={() => setShowNewAddressForm(true)}
                    >
                      Add New Address
                    </Button>
                  )}
                </div>

                {loadingAddresses ? (
                  <p className="type-body-sm text-secondary">Loading saved addresses...</p>
                ) : (
                  addresses.length > 0 &&
                  !showNewAddressForm && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
                      {addresses.map((addr) => {
                        const active = addr.id === selectedAddressId;
                        return (
                          <label
                            key={addr.id}
                            className={`v2-payment-option ${active ? 'v2-payment-option--active' : ''}`.trim()}
                          >
                            <input
                              type="radio"
                              name="delivery-address"
                              checked={active}
                              onChange={() => setSelectedAddressId(addr.id)}
                            />
                            <div style={{ flex: 1 }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
                                <strong className="type-h4">{addr.fullName}</strong>
                                {addr.isDefault && <Badge variant="accent">Default</Badge>}
                              </div>
                              <p className="type-body-sm text-secondary" style={{ marginTop: '4px' }}>
                                {addr.houseFlat}, {addr.street}, {addr.area}, {addr.city},{' '}
                                {addr.state} — {addr.pinCode}
                              </p>
                              <p className="type-caption text-muted">
                                Mobile: {addr.mobileNumber}
                              </p>
                            </div>
                          </label>
                        );
                      })}

                      <div style={{ marginTop: 'var(--space-2)' }}>
                        <Button
                          variant="primary"
                          size="lg"
                          onClick={() => {
                            if (!selectedAddress) {
                              setError('Please select a delivery address.');
                              return;
                            }
                            setError('');
                            setStep(2);
                          }}
                        >
                          Continue to Order Summary
                        </Button>
                      </div>
                    </div>
                  )
                )}

                {showNewAddressForm && (
                  <form onSubmit={handleSaveNewAddress} className="v2-auth-form" noValidate>
                    <div className="v2-account-form-grid">
                      <Input
                        label="Full Name"
                        value={newAddress.fullName}
                        onChange={(e) => setNewAddress({ ...newAddress, fullName: e.target.value })}
                      />
                      <Input
                        label="Mobile Number"
                        type="tel"
                        value={newAddress.mobileNumber}
                        onChange={(e) => setNewAddress({ ...newAddress, mobileNumber: e.target.value })}
                      />
                      <Input
                        label="House / Flat Number"
                        value={newAddress.houseFlat}
                        onChange={(e) => setNewAddress({ ...newAddress, houseFlat: e.target.value })}
                      />
                      <Input
                        label="Street"
                        value={newAddress.street}
                        onChange={(e) => setNewAddress({ ...newAddress, street: e.target.value })}
                      />
                      <Input
                        label="Area"
                        value={newAddress.area}
                        onChange={(e) => setNewAddress({ ...newAddress, area: e.target.value })}
                      />
                      <Input
                        label="City"
                        value={newAddress.city}
                        onChange={(e) => setNewAddress({ ...newAddress, city: e.target.value })}
                      />
                      <Input
                        label="State"
                        value={newAddress.state}
                        onChange={(e) => setNewAddress({ ...newAddress, state: e.target.value })}
                      />
                      <Input
                        label="PIN Code"
                        value={newAddress.pinCode}
                        onChange={(e) => setNewAddress({ ...newAddress, pinCode: e.target.value })}
                      />
                      <Input
                        label="Landmark (Optional)"
                        value={newAddress.landmark}
                        onChange={(e) => setNewAddress({ ...newAddress, landmark: e.target.value })}
                      />
                    </div>
                    <div style={{ display: 'flex', gap: 'var(--space-3)', flexWrap: 'wrap' }}>
                      <Button type="submit" variant="primary" size="md" disabled={submitting}>
                        {submitting ? 'Saving...' : 'Save & Continue'}
                      </Button>
                      {addresses.length > 0 && (
                        <Button
                          type="button"
                          variant="outline"
                          size="md"
                          onClick={() => setShowNewAddressForm(false)}
                        >
                          Use Saved Address
                        </Button>
                      )}
                    </div>
                  </form>
                )}
              </>
            )}

            {step === 2 && (
              <>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 'var(--space-3)' }}>
                  <h2 className="type-h2">2. Review Your Order</h2>
                  <Button variant="ghost" size="sm" onClick={() => setStep(1)}>
                    Change Address
                  </Button>
                </div>

                {selectedAddress && (
                  <div
                    style={{
                      padding: 'var(--space-4)',
                      backgroundColor: 'var(--color-bg-secondary)',
                      border: '1px solid var(--color-border-subtle)',
                    }}
                  >
                    <span className="type-overline text-muted">Delivering To</span>
                    <p className="type-body-sm" style={{ marginTop: '4px' }}>
                      <strong>{selectedAddress.fullName}</strong> · {selectedAddress.houseFlat},{' '}
                      {selectedAddress.street}, {selectedAddress.area}, {selectedAddress.city},{' '}
                      {selectedAddress.state} — {selectedAddress.pinCode}
                    </p>
                  </div>
                )}

                <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
                  {items.map((item) => (
                    <div
                      key={item.key}
                      style={{
                        display: 'grid',
                        gridTemplateColumns: '4.5rem 1fr auto',
                        gap: 'var(--space-4)',
                        alignItems: 'center',
                        paddingBottom: 'var(--space-4)',
                        borderBottom: '1px solid var(--color-border-subtle)',
                      }}
                    >
                      <img
                        src={item.image}
                        alt={item.name}
                        style={{ width: '4.5rem', height: '6rem', objectFit: 'cover' }}
                      />
                      <div>
                        <strong className="type-h4">{item.name}</strong>
                        <p className="type-caption text-secondary">
                          Size: {item.size} · Colour: {item.colour} · Qty: {item.quantity} ·{' '}
                          {formatMoney(item.price)} each
                        </p>
                      </div>
                      <span className="type-body" style={{ color: 'var(--color-secondary)' }}>
                        {formatMoney(item.price * item.quantity)}
                      </span>
                    </div>
                  ))}
                </div>

                <div
                  style={{
                    padding: 'var(--space-4)',
                    backgroundColor: 'var(--color-bg-secondary)',
                    border: '1px solid var(--color-border-default)',
                  }}
                >
                  <p className="type-body-sm">
                    <strong>Manual GPay / UPI Payment via WhatsApp</strong>
                  </p>
                  <p className="type-body-sm text-secondary" style={{ marginTop: '4px' }}>
                    After clicking <strong>Proceed to Payment</strong>, your order is saved with{' '}
                    <strong>Pending</strong> payment status and WhatsApp will open with your order summary.
                    V2 BOUTIQUE will share our GPay UPI ID or QR code on WhatsApp to complete payment.
                  </p>
                </div>

                <div style={{ display: 'flex', gap: 'var(--space-4)', flexWrap: 'wrap' }}>
                  <Button
                    variant="primary"
                    size="lg"
                    leftIcon={<MessageCircle size={16} />}
                    disabled={submitting}
                    onClick={() => void handlePlaceOrder()}
                  >
                    {submitting
                      ? 'Saving Order...'
                      : `Proceed to Payment (${formatMoney(finalTotal)})`}
                  </Button>
                  {!isBuyNowMode && (
                    <Button variant="outline" size="lg" onClick={openCart}>
                      Edit Cart
                    </Button>
                  )}
                </div>
              </>
            )}
          </div>

          {/* Right Order Summary Card */}
          <aside className="v2-checkout-summary" aria-label="Order price summary">
            <h2 className="type-h3">Price Details</h2>
            <Divider />
            <div className="v2-checkout-summary__row">
              <span className="type-body-sm text-secondary">
                Items ({items.reduce((s, i) => s + i.quantity, 0)})
              </span>
              <span className="type-body-sm">{formatMoney(subtotal)}</span>
            </div>
            <div className="v2-checkout-summary__row">
              <span className="type-body-sm text-secondary">Delivery Charge</span>
              <span className="type-body-sm">
                {formatMoney(deliveryCharge)}
              </span>
            </div>
            <p className="type-caption text-muted" style={{ marginTop: '-4px' }}>
              Delivery charges may vary based on your location.
            </p>
            <div className="v2-checkout-summary__row">
              <span className="type-body-sm text-secondary">Estimated Delivery</span>
              <span className="type-body-sm">{estimatedDeliveryLabel}</span>
            </div>
            <Divider />
            <div className="v2-checkout-summary__row">
              <strong className="type-h4">Final Total</strong>
              <strong className="type-h2" style={{ color: 'var(--color-secondary)' }}>
                {formatMoney(finalTotal)}
              </strong>
            </div>
            <p className="type-caption text-muted">
              <Check size={12} style={{ display: 'inline', marginRight: '4px' }} />
              Standard delivery charge {formatMoney(STANDARD_DELIVERY_CHARGE_INR)}. Estimated delivery in {ESTIMATED_DELIVERY_DAYS} days.
            </p>
          </aside>
        </div>
      </Container>
    </Section>
  );
}
