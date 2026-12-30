import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Check, Heart, Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react';
import { Badge, Button, Container, Divider, ProductCard, QuickViewModal, Section } from '@/components/ui';
import { useAuth } from '@/context/AuthContext';
import { useCart } from '@/context/CartContext';
import { useWishlist } from '@/context/WishlistContext';
import { useProducts } from '@/hooks/useProducts';
import { saveBuyNowItem } from '@/utils/buyNowStorage';
import { trackVisitorPageView } from '@/services/visitorTrackingService';
import type { ProductItem } from '@/types/product';
import './ProductDetailPage.css';

export function ProductDetailPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { items: cartItems, addItem, updateQuantity, removeItem, openCart } = useCart();
  const { isWishlisted, toggleWishlist } = useWishlist();
  const { products } = useProducts();
  const [quickViewProduct, setQuickViewProduct] = useState<ProductItem | null>(null);

  const product = slug
    ? products.find((p) => p.slug === slug) ?? null
    : products[0] ?? null;

  const wishlisted = product ? isWishlisted(product.id) : false;
  const relatedProducts = useMemo(() => {
    if (!product) return [];
    return products
      .filter((p) => p.id !== product.id && p.category === product.category)
      .concat(products.filter((p) => p.id !== product.id && p.category !== product.category))
      .slice(0, 4);
  }, [products, product]);

  const firstAvailableColour =
    product?.primaryColour ??
    product?.colours.find((c) => c.available)?.name ??
    product?.colours[0]?.name ??
    'Default';
  const primaryColourHex =
    product?.primaryColourHex ??
    product?.colours.find((c) => c.available)?.hex ??
    product?.colours[0]?.hex ??
    '#D8CBB8';

  const availableSizes = useMemo(
    () =>
      (product?.sizes ?? []).filter(
        (s) => s.available && (s.stockQuantity === undefined || s.stockQuantity > 0)
      ),
    [product]
  );

  const [activeImageIndex, setActiveImageIndex] = useState<0 | 1>(0);
  const [selectedSize, setSelectedSize] = useState<string>('');
  const [selectedColour, setSelectedColour] = useState<string>(firstAvailableColour);
  const [quantity, setQuantity] = useState<number>(1);
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [addedNotice, setAddedNotice] = useState<boolean>(false);

  useEffect(() => {
    if (!product) return;
    trackVisitorPageView({
      path: `/product/${product.slug}`,
      pageTitle: product.name,
      isProductPage: true,
      productSlug: product.slug,
      productName: product.name,
    });
  }, [product]);

  useEffect(() => {
    if (!product) return;
    setActiveImageIndex(0);
    setSelectedSize('');
    setSelectedColour(
      product.colours.find((c) => c.available)?.name ?? product.colours[0]?.name ?? 'Default'
    );
    setQuantity(1);
    setErrorMessage('');
    setAddedNotice(false);
  }, [product]);

  if (!product || !product.inStock || product.stockQuantity <= 0) {
    return (
      <Section surface="primary" spacing="lg">
        <Container size="sm" style={{ textAlign: 'center' }}>
          <h1 className="type-h1">No products available</h1>
          <p className="type-body text-secondary" style={{ marginBlock: 'var(--space-4)' }}>
            This outfit is currently unavailable. Explore our other in-stock pieces below.
          </p>
          <Link to="/collections">
            <Button variant="primary" size="md">
              Browse Available Outfits
            </Button>
          </Link>
        </Container>
      </Section>
    );
  }

  const formatMoney = (amount: number) =>
    new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: product.currency ?? 'INR',
      maximumFractionDigits: 0,
    }).format(amount);

  const activeSizeKey = selectedSize || (availableSizes.length === 0 ? 'One Size' : '');
  const selectedSizeObj = availableSizes.find((s) => s.label === selectedSize);
  const maxAvailableForSelection =
    selectedSizeObj?.stockQuantity !== undefined
      ? selectedSizeObj.stockQuantity
      : product.stockQuantity;

  const existingCartItem = cartItems.find(
    (entry) =>
      entry.productId === product.id &&
      (activeSizeKey
        ? entry.size === activeSizeKey && entry.colour === selectedColour
        : true)
  );

  const handleAddOrBuy = (mode: 'cart' | 'buy') => {
    if (!product.inStock || product.stockQuantity <= 0) {
      setErrorMessage('This item is currently unavailable.');
      return;
    }
    if (availableSizes.length > 0 && !selectedSize) {
      setAddedNotice(false);
      setErrorMessage('Please select a size.');
      return;
    }
    if (selectedSize && !selectedSizeObj) {
      setErrorMessage('Selected size is currently unavailable.');
      return;
    }
    if (quantity > maxAvailableForSelection) {
      setErrorMessage(
        selectedSize
          ? `Only ${maxAvailableForSelection} left in size ${selectedSize}.`
          : `Only ${maxAvailableForSelection} available in stock.`
      );
      return;
    }

    setErrorMessage('');
    const itemPayload = {
      productId: product.id,
      slug: product.slug,
      name: product.name,
      price: product.price,
      image: product.images[0],
      size: selectedSize || 'One Size',
      colour: selectedColour,
      quantity,
    };

    if (mode === 'buy') {
      saveBuyNowItem(itemPayload);
      navigate('/checkout?mode=buy-now');
      return;
    }

    if (!user || !addItem(itemPayload)) {
      navigate(
        `/login?message=${encodeURIComponent('Please log in to continue.')}&redirect=${encodeURIComponent(`/product/${product.slug}`)}`
      );
      return;
    }
    setAddedNotice(true);
  };

  return (
    <Section surface="primary" spacing="md">
      <Container>
        <Link
          to="/collections"
          className="type-overline text-secondary"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 'var(--space-2)',
            minHeight: '2.75rem',
            marginBottom: 'var(--space-6)',
          }}
        >
          <ArrowLeft size={14} strokeWidth={1.5} />
          <span>Back to Collection</span>
        </Link>

        <div className="v2-pdp-layout">
          {/* Two-Photo Gallery */}
          <div className="v2-pdp-gallery">
            <div className="v2-pdp-main-frame">
              {product.images.map((src, idx) => (
                <img
                  key={src}
                  src={src}
                  alt={`${product.name} — Photo ${idx + 1}`}
                  decoding="async"
                  fetchPriority={idx === activeImageIndex ? 'high' : 'low'}
                  className={`v2-pdp-main-img ${activeImageIndex === idx ? 'v2-pdp-main-img--active' : ''}`.trim()}
                />
              ))}
            </div>

            <div className="v2-pdp-thumbs" role="group" aria-label="Product photos">
              {product.images.map((src, idx) => {
                const isCurrent = activeImageIndex === idx;
                return (
                  <button
                    key={src}
                    type="button"
                    onClick={() => setActiveImageIndex(idx as 0 | 1)}
                    aria-pressed={isCurrent}
                    className={`v2-pdp-thumb ${isCurrent ? 'v2-pdp-thumb--active' : ''}`.trim()}
                  >
                    <img src={src} alt={`${product.name} thumbnail ${idx + 1}`} />
                    <div>
                      <div className="type-overline" style={{ color: isCurrent ? 'var(--color-primary)' : 'var(--color-text-secondary)' }}>
                        Photo {idx + 1} of 2
                      </div>
                      <div className="type-caption text-muted">
                        {idx === 0 ? 'Front View' : 'Detail View'}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Product Details & Shopping Actions */}
          <div className="v2-pdp-details">
            <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)', flexWrap: 'wrap' }}>
              {product.badge && <Badge variant="accent">{product.badge}</Badge>}
              <span className="type-caption" style={{ color: product.inStock ? 'var(--color-success)' : 'var(--color-error)' }}>
                {product.stockLabel}
              </span>
            </div>

            <h1 className="type-display-lg">{product.name}</h1>

            <div className="v2-pdp-price-row">
              <span className="type-h2" style={{ color: 'var(--color-secondary)' }}>
                {formatMoney(product.price)}
              </span>
              {product.originalPrice && (
                <span className="type-body text-muted" style={{ textDecoration: 'line-through' }}>
                  {formatMoney(product.originalPrice)}
                </span>
              )}
              {product.discountPercent && (
                <Badge variant="accent">Save {product.discountPercent}%</Badge>
              )}
            </div>

            <p className="type-body text-secondary">{product.description}</p>
            <p className="type-caption text-muted">{product.material}</p>

            <Divider />

            {/* Size Selection (only available sizes shown) */}
            {availableSizes.length > 0 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
                <span className="type-overline text-secondary">
                  1. Select Size {selectedSize ? `· ${selectedSize}` : ''}
                </span>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-2)' }}>
                  {availableSizes.map((size) => {
                    const active = size.label === selectedSize;
                    return (
                      <button
                        key={size.label}
                        type="button"
                        aria-pressed={active}
                        onClick={() => {
                          setSelectedSize(size.label);
                          const cap = size.stockQuantity ?? product.stockQuantity;
                          setQuantity((q) => Math.max(1, Math.min(q, Math.min(10, cap))));
                          setErrorMessage('');
                          setAddedNotice(false);
                        }}
                        className={`v2-pdp-option-btn type-body-sm ${active ? 'v2-pdp-option-btn--active' : ''}`.trim()}
                      >
                        {size.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Single Product Colour */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
              <span className="type-overline text-secondary">
                {availableSizes.length > 0 ? '2. Colour' : '1. Colour'} · {selectedColour}
              </span>
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: 'var(--space-2)' }}>
                <span
                  aria-hidden="true"
                  style={{
                    width: '1rem',
                    height: '1rem',
                    borderRadius: '50%',
                    backgroundColor: primaryColourHex,
                    border: '1px solid var(--color-border-default)',
                  }}
                />
                <span className="type-body-sm">{selectedColour}</span>
              </div>
            </div>

            {/* Quantity */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
              <span className="type-overline text-secondary">
                {availableSizes.length > 0 ? '3. Quantity' : '2. Quantity'}
              </span>
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: 'var(--space-2)' }}>
                <button
                  type="button"
                  aria-label="Decrease quantity"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="v2-pdp-option-btn"
                  style={{ display: 'grid', placeItems: 'center', paddingInline: 0 }}
                >
                  <Minus size={14} />
                </button>
                <span
                  className="type-body"
                  style={{ minWidth: '2.5rem', textAlign: 'center' }}
                  aria-live="polite"
                >
                  {quantity}
                </span>
                <button
                  type="button"
                  aria-label="Increase quantity"
                  onClick={() =>
                    setQuantity((q) =>
                      Math.min(Math.min(10, Math.max(1, maxAvailableForSelection)), q + 1)
                    )
                  }
                  className="v2-pdp-option-btn"
                  style={{ display: 'grid', placeItems: 'center', paddingInline: 0 }}
                >
                  <Plus size={14} />
                </button>
              </div>
            </div>

            {errorMessage && (
              <p
                role="alert"
                className="type-body-sm"
                style={{
                  color: 'var(--color-error)',
                  backgroundColor: 'var(--color-error-bg)',
                  padding: 'var(--space-3) var(--space-4)',
                }}
              >
                {errorMessage}
              </p>
            )}

            {addedNotice && (
              <div
                role="status"
                className="type-body-sm"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 'var(--space-3)',
                  color: 'var(--color-success)',
                  backgroundColor: 'var(--color-success-bg)',
                  padding: 'var(--space-3) var(--space-4)',
                }}
              >
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 'var(--space-2)' }}>
                  <Check size={16} />
                  <span>Added to your cart.</span>
                </span>
                <button
                  type="button"
                  onClick={openCart}
                  className="type-overline"
                  style={{ color: 'var(--color-primary)', textDecoration: 'underline' }}
                >
                  View Cart
                </button>
              </div>
            )}

            <div style={{ display: 'flex', gap: 'var(--space-4)', flexWrap: 'wrap', alignItems: 'center' }}>
              {existingCartItem ? (
                <div
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 'var(--space-2)',
                    padding: '0.35rem 0.65rem',
                    border: '1px solid var(--color-primary)',
                    backgroundColor: 'var(--color-bg-secondary)',
                  }}
                >
                  <span className="type-overline" style={{ marginRight: 'var(--space-1)' }}>
                    In Cart:
                  </span>
                  <button
                    type="button"
                    aria-label="Decrease cart quantity"
                    onClick={() =>
                      updateQuantity(existingCartItem.key, existingCartItem.quantity - 1)
                    }
                    className="v2-pdp-option-btn"
                    style={{ width: '2rem', height: '2rem', minWidth: '2rem', paddingInline: 0, display: 'grid', placeItems: 'center' }}
                  >
                    <Minus size={13} />
                  </button>
                  <span className="type-body-sm" style={{ minWidth: '1.5rem', textAlign: 'center', fontWeight: 600 }}>
                    {existingCartItem.quantity}
                  </span>
                  <button
                    type="button"
                    aria-label="Increase cart quantity"
                    onClick={() =>
                      updateQuantity(existingCartItem.key, existingCartItem.quantity + 1)
                    }
                    className="v2-pdp-option-btn"
                    style={{ width: '2rem', height: '2rem', minWidth: '2rem', paddingInline: 0, display: 'grid', placeItems: 'center' }}
                  >
                    <Plus size={13} />
                  </button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => removeItem(existingCartItem.key)}
                    aria-label="Remove from cart"
                  >
                    <Trash2 size={14} />
                  </Button>
                  <Button type="button" variant="primary" size="sm" onClick={openCart}>
                    View Cart
                  </Button>
                </div>
              ) : (
                <Button
                  variant="primary"
                  size="lg"
                  leftIcon={<ShoppingBag size={15} strokeWidth={1.5} />}
                  onClick={() => handleAddOrBuy('cart')}
                >
                  Add to Cart
                </Button>
              )}
              <Button
                variant="outline"
                size="lg"
                onClick={() => handleAddOrBuy('buy')}
              >
                Buy Now
              </Button>
              <Button
                variant="secondary"
                size="lg"
                aria-label={wishlisted ? 'Remove from wishlist' : 'Save to wishlist'}
                onClick={() => {
                  if (!toggleWishlist(product.id)) {
                    navigate(
                      `/login?message=${encodeURIComponent('Please log in to continue.')}&redirect=${encodeURIComponent(`/product/${product.slug}`)}`
                    );
                  }
                }}
              >
                <Heart size={16} strokeWidth={1.6} fill={wishlisted ? 'currentColor' : 'none'} />
                <span>{wishlisted ? 'Saved' : 'Wishlist'}</span>
              </Button>
            </div>

            <Divider />

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 'var(--space-4)' }}>
              <div>
                <span className="type-overline text-secondary">Category</span>
                <p className="type-body-sm" style={{ marginTop: 'var(--space-1)' }}>{product.category}</p>
              </div>
              <div>
                <span className="type-overline text-secondary">Availability</span>
                <p className="type-body-sm" style={{ marginTop: 'var(--space-1)' }}>{product.stockLabel}</p>
              </div>
              {product.material && (
                <div>
                  <span className="type-overline text-secondary">Composition</span>
                  <p className="type-body-sm" style={{ marginTop: 'var(--space-1)' }}>{product.material}</p>
                </div>
              )}
              <div>
                <span className="type-overline text-secondary">Reference</span>
                <p className="type-body-sm" style={{ marginTop: 'var(--space-1)' }}>{product.id.toUpperCase()}</p>
              </div>
            </div>
          </div>
        </div>

        {relatedProducts.length > 0 && (
          <div style={{ marginTop: 'var(--space-20)', paddingTop: 'var(--space-12)', borderTop: '1px solid var(--color-border-subtle)' }}>
            <span className="type-overline text-secondary">You May Also Like</span>
            <h2 className="type-h1" style={{ marginTop: 'var(--space-2)', marginBottom: 'var(--space-8)' }}>
              Related Pieces
            </h2>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))',
                gap: 'var(--space-8) var(--space-6)',
              }}
            >
              {relatedProducts.map((item) => (
                <ProductCard
                  key={item.id}
                  product={item}
                  onQuickView={setQuickViewProduct}
                />
              ))}
            </div>
          </div>
        )}
      </Container>

      <QuickViewModal
        product={quickViewProduct}
        onClose={() => setQuickViewProduct(null)}
      />
    </Section>
  );
}
