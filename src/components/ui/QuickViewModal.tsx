import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Heart, ShoppingBag, X } from 'lucide-react';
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
  const { addItem, openCart } = useCart();
  const { isWishlisted, toggleWishlist } = useWishlist();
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
    new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: product.currency ?? 'USD',
      maximumFractionDigits: 0,
    }).format(amount);

  const handleAdd = () => {
    if (product.sizes.length > 0 && !selectedSize) {
      setSizeError('Please select a size.');
      return;
    }
    const defaultColour =
      product.colours.find((c) => c.available)?.name ??
      product.colours[0]?.name ??
      'Default';

    addItem({
      productId: product.id,
      slug: product.slug,
      name: product.name,
      price: product.price,
      image: product.images[0],
      size: selectedSize || 'One Size',
      colour: defaultColour,
      quantity: 1,
    });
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

          {product.sizes.length > 0 && (
            <div>
              <span className="type-overline text-secondary" style={{ display: 'block', marginBottom: 'var(--space-2)' }}>
                Select Size
              </span>
              <div className="v2-qv-sizes">
                {product.sizes.map((size) => (
                  <button
                    key={size.label}
                    type="button"
                    disabled={!size.available}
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

          <div style={{ display: 'flex', gap: 'var(--space-3)', marginTop: 'auto' }}>
            <Button
              type="button"
              variant="primary"
              fullWidth
              disabled={!product.inStock}
              onClick={handleAdd}
            >
              <ShoppingBag size={15} strokeWidth={1.6} />
              {product.inStock ? 'Add to Bag' : 'Out of Stock'}
            </Button>
            <Button
              type="button"
              variant="outline"
              aria-label={wishlisted ? 'Remove from wishlist' : 'Save to wishlist'}
              onClick={() => toggleWishlist(product.id)}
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
