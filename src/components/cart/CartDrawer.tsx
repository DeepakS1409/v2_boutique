import { useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Minus, Plus, ShoppingBag, X } from 'lucide-react';
import { Button } from '@/components/ui';
import { useCart } from '@/context/CartContext';
import './CartDrawer.css';

export function CartDrawer() {
  const {
    items,
    totalItems,
    subtotal,
    isCartOpen,
    pendingGuestMergeCount,
    closeCart,
    updateQuantity,
    removeItem,
    mergeGuestCart,
    dismissGuestMerge,
  } = useCart();
  const navigate = useNavigate();

  useEffect(() => {
    if (!isCartOpen) {
      return;
    }
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeCart();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isCartOpen, closeCart]);

  if (!isCartOpen) return null;

  const formattedSubtotal = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(subtotal);

  return (
    <>
      <div className="v2-cart-backdrop" onClick={closeCart} aria-hidden="true" />
      <aside
        className="v2-cart-drawer"
        role="dialog"
        aria-modal="true"
        aria-label="Shopping cart"
      >
        <div className="v2-cart-drawer__header">
          <h2 className="type-h3">Your Cart ({totalItems})</h2>
          <button
            type="button"
            className="v2-cart-drawer__close"
            onClick={closeCart}
            aria-label="Close cart"
          >
            <X size={18} strokeWidth={1.5} />
          </button>
        </div>

        <div className="v2-cart-drawer__body">
          {pendingGuestMergeCount > 0 && (
            <div
              role="status"
              style={{
                padding: 'var(--space-4)',
                backgroundColor: 'var(--color-secondary-soft)',
                border: '1px solid var(--color-primary)',
                display: 'flex',
                flexDirection: 'column',
                gap: 'var(--space-3)',
              }}
            >
              <p className="type-body-sm">
                You added {pendingGuestMergeCount}{' '}
                {pendingGuestMergeCount === 1 ? 'item' : 'items'} before logging in. Would you
                like to add them to your cart?
              </p>
              <div style={{ display: 'flex', gap: 'var(--space-2)', flexWrap: 'wrap' }}>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => void mergeGuestCart()}
                >
                  Merge Items
                </Button>
                <Button variant="outline" size="sm" onClick={dismissGuestMerge}>
                  Keep Current
                </Button>
              </div>
            </div>
          )}

          {items.length === 0 ? (
            <div className="v2-cart-empty">
              <ShoppingBag size={32} strokeWidth={1.25} className="text-muted" />
              <p className="type-h3">Your cart is empty</p>
              <p className="type-body-sm text-secondary">
                Choose an outfit you like and tap Add to Cart.
              </p>
              <Link to="/collections" onClick={closeCart}>
                <Button variant="primary" size="md">
                  Browse Outfits
                </Button>
              </Link>
            </div>
          ) : (
            items.map((item) => {
              const itemTotal = new Intl.NumberFormat('en-US', {
                style: 'currency',
                currency: 'USD',
                maximumFractionDigits: 0,
              }).format(item.price * item.quantity);

              return (
                <div key={item.key} className="v2-cart-item">
                  <Link to={`/product/${item.slug}`} onClick={closeCart}>
                    <img
                      src={item.image}
                      alt={item.name}
                      className="v2-cart-item__img"
                    />
                  </Link>
                  <div className="v2-cart-item__info">
                    <div>
                      <Link
                        to={`/product/${item.slug}`}
                        onClick={closeCart}
                        className="type-h4"
                      >
                        {item.name}
                      </Link>
                      <p className="type-caption text-secondary" style={{ marginTop: '2px' }}>
                        Size: {item.size} · Colour: {item.colour}
                      </p>
                      <p className="type-body-sm" style={{ marginTop: '4px', color: 'var(--color-secondary)' }}>
                        {itemTotal}
                      </p>
                    </div>

                    <div className="v2-cart-item__controls">
                      <div className="v2-cart-qty">
                        <button
                          type="button"
                          aria-label={`Decrease quantity for ${item.name}`}
                          onClick={() => updateQuantity(item.key, item.quantity - 1)}
                        >
                          <Minus size={13} />
                        </button>
                        <span>{item.quantity}</span>
                        <button
                          type="button"
                          aria-label={`Increase quantity for ${item.name}`}
                          onClick={() => updateQuantity(item.key, item.quantity + 1)}
                        >
                          <Plus size={13} />
                        </button>
                      </div>

                      <button
                        type="button"
                        className="v2-cart-remove"
                        onClick={() => removeItem(item.key)}
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {items.length > 0 && (
          <div className="v2-cart-drawer__footer">
            <div className="v2-cart-subtotal">
              <span className="type-body text-secondary">Subtotal</span>
              <strong className="type-h3">{formattedSubtotal}</strong>
            </div>
            <p className="type-caption text-muted">
              Delivery charges are shown clearly before you pay.
            </p>
            <Button
              variant="primary"
              size="lg"
              fullWidth
              onClick={() => {
                closeCart();
                navigate('/checkout');
              }}
            >
              Buy Now / Continue
            </Button>
          </div>
        )}
      </aside>
    </>
  );
}
