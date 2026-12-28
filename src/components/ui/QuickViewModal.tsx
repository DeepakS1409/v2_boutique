import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Heart, Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useCart } from '@/context/CartContext';
import { useWishlist } from '@/context/WishlistContext';
import type { ProductItem } from '@/types/product';
import { Button, getButtonClassName } from './Button';
import './QuickViewModal.css';

export interface QuickViewModalProps {
  product: ProductItem | null;
  onClose: () => void;
}

export function QuickViewModal({ product, onClose }: QuickViewModalProps) {
  const { user } = useAuth();
  const { items: cartItems, addItem, updateQuantity, removeItem, openCart } = useCart();
  const { isWishlisted, toggleWishlist } = useWishlist();
  const navigate = useNavigate();
  const location = useLocation();
  const [activePhoto, setActivePhoto] = useState<0 | 1>(0);
  const [selectedSize, setSelectedSize] = useState<string>('');
  const [sizeError, setSizeError] = useState<string>('');

  useEffect(() => {
    if (!product) return;
    setActivePhoto(0);
    const firstAvailable = product.sizes.find((s) => s.available)?.label ?? '';
    setSelectedSize(firstAvailable);
    setSizeError('');
  }, [product]);

  useEffect(() => {
    if (!product) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [product, onClose]);

  if (!product) return null;

  const wishlisted = isWishlisted(product.id);
  const formatMoney = (amount: number) =>
    new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: product.currency ?? 'INR',
      maximumFractionDigits: 0,
    }).format(amount);

  const availableSizes = product
    ? product.sizes.filter(
        (s) => s.available && (s.stockQuantity === undefined || s.stockQuantity > 0)
      )
    : [];

  const defaultColour =
    product.primaryColour ??
    product.colours.find((c) => c.available)?.name ??
    product.colours[0]?.name ??
    'Default';
  const existingCartItem = cartItems.find(
    (entry) =>
      entry.productId === product.id &&
      entry.size === (selectedSize || 'One Size') &&
      entry.colour === defaultColour
  );

  const handleAdd = () => {
    if (availableSizes.length > 0 && !selectedSize) {
      setSizeError('Please select a size.');
      return;
    }

    const redirect = `${location.pathname}${location.search}`;
    if (
      !user ||
      !addItem({
        productId: product.id,
        slug: product.slug,
        name: product.name,
        price: product.price,
        image: product.images[0],
        size: selectedSize || 'One Size',
        colour: defaultColour,
        quantity: 1,
      })
    ) {
      onClose();
      navigate(
        `/login?message=${encodeURIComponent('Please log in to continue.')}&redirect=${encodeURIComponent(redirect)}`
      );
      return;
    }
    onClose();
    openCart();
  };

  return (
    <div
      className="v2-qv-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={`Quick view ${product.name}`}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="v2-qv-dialog">
        <button
          type="button"
          className="v2-qv-close"
          onClick={onClose}
          aria-label="Close quick view"
        >
          <X size={18} strokeWidth={1.6} />
        </button>

        <div className="v2-qv-media">
          <img src={product.images[activePhoto]} alt={product.name} />
          <div className="v2-qv-thumbs">
            {([0, 1] as const).map((idx) => (
              <button
                key={idx}
                type="button"
                className={`v2-qv-thumb ${activePhoto === idx ? 'v2-qv-thumb--active' : ''}`}
                onClick={() => setActivePhoto(idx)}
                aria-label={`View photo ${idx + 1}`}
              >
                <img src={product.images[idx]} alt="" />
              </button>
            ))}
          </div>
        </div>

        <div className="v2-qv-body">
          <div>
            <span className="type-overline text-secondary">{product.category}</span>
            <h2 className="type-h2" style={{ marginTop: 'var(--space-1)' }}>
              {product.name}
            </h2>
            <div
              style={{
                display: 'flex',
                alignItems: 'baseline',
                gap: 'var(--space-3)',
                marginTop: 'var(--space-2)',
              }}
            >
              <span className="type-h4">{formatMoney(product.price)}</span>
              {product.originalPrice && (
                <span className="type-body-sm text-muted" style={{ textDecoration: 'line-through' }}>
                  {formatMoney(product.originalPrice)}
                </span>
              )}
            </div>
          </div>

          <p className="type-body-sm text-secondary">{product.description}</p>

          {availableSizes.length > 0 && (
            <div>
              <span className="type-overline text-secondary" style={{ display: 'block', marginBottom: 'var(--space-2)' }}>
                Select Size
              </span>
              <div className="v2-qv-sizes">
                {availableSizes.map((size) => (
                  <button
                    key={size.label}
                    type="button"
                    className={`v2-qv-size ${selectedSize === size.label ? 'v2-qv-size--active' : ''}`}
                    onClick={() => {
                      setSelectedSize(size.label);
                      setSizeError('');
                    }}
                  >
                    {size.label}
                  </button>
                ))}
              </div>
              {sizeError && (
                <p className="type-caption" style={{ color: 'var(--color-error)', marginTop: 'var(--space-2)' }}>
                  {sizeError}
                </p>
              )}
            </div>
          )}

          <div style={{ display: 'flex', gap: 'var(--space-3)', marginTop: 'auto', alignItems: 'center' }}>
            {existingCartItem ? (
              <div
                style={{
                  flex: 1,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 'var(--space-2)',
                  padding: '0.35rem 0.65rem',
                  border: '1px solid var(--color-primary)',
                  backgroundColor: 'var(--color-bg-secondary)',
                }}
              >
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: 'var(--space-2)' }}>
                  <button
                    type="button"
                    aria-label="Decrease cart quantity"
                    onClick={() => updateQuantity(existingCartItem.key, existingCartItem.quantity - 1)}
                    style={{ width: '1.75rem', height: '1.75rem', border: '1px solid var(--color-border-default)', display: 'grid', placeItems: 'center' }}
                  >
                    <Minus size={12} />
                  </button>
                  <span className="type-body-sm" style={{ fontWeight: 600 }}>
                    {existingCartItem.quantity}
                  </span>
                  <button
                    type="button"
                    aria-label="Increase cart quantity"
                    onClick={() => updateQuantity(existingCartItem.key, existingCartItem.quantity + 1)}
                    style={{ width: '1.75rem', height: '1.75rem', border: '1px solid var(--color-border-default)', display: 'grid', placeItems: 'center' }}
                  >
                    <Plus size={12} />
                  </button>
                  <button
                    type="button"
                    aria-label="Remove from cart"
                    onClick={() => removeItem(existingCartItem.key)}
                    style={{ color: 'var(--color-error)', padding: '0.25rem' }}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
                <Button
                  type="button"
                  variant="primary"
                  size="sm"
                  onClick={() => {
                    onClose();
                    openCart();
                  }}
                >
                  In Cart · View
                </Button>
              </div>
            ) : (
              <Button
                type="button"
                variant="primary"
                fullWidth
                disabled={!product.inStock}
                onClick={handleAdd}
              >
                <ShoppingBag size={15} strokeWidth={1.6} />
                {product.inStock ? 'Add to Cart' : 'Out of Stock'}
              </Button>
            )}
            <Button
              type="button"
              variant="outline"
              aria-label={wishlisted ? 'Remove from wishlist' : 'Save to wishlist'}
              onClick={() => {
                if (!toggleWishlist(product.id)) {
                  const redirect = `${location.pathname}${location.search}`;
                  onClose();
                  navigate(
                    `/login?message=${encodeURIComponent('Please log in to continue.')}&redirect=${encodeURIComponent(redirect)}`
                  );
                }
              }}
            >
              <Heart size={16} strokeWidth={1.6} fill={wishlisted ? 'currentColor' : 'none'} />
            </Button>
          </div>

          <Link
            to={`/product/${product.slug}`}
            onClick={onClose}
            className={getButtonClassName({ variant: 'secondary', size: 'sm', fullWidth: true })}
          >
            View Full Details
          </Link>
        </div>
      </div>
    </div>
  );
}
