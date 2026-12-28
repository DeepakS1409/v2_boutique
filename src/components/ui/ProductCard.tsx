import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowRight, Eye, Heart } from 'lucide-react';
import { useWishlist } from '@/context/WishlistContext';
import type { ProductItem } from '@/types/product';
import { Badge } from './Badge';
import './ProductCard.css';

export interface ProductCardProps {
  product: ProductItem;
  onQuickView?: (product: ProductItem) => void;
}

export function ProductCard({ product, onQuickView }: ProductCardProps) {
  const { isWishlisted, toggleWishlist } = useWishlist();
  const navigate = useNavigate();
  const location = useLocation();
  const wishlisted = isWishlisted(product.id);

  const formatMoney = (amount: number) =>
    new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: product.currency ?? 'INR',
      maximumFractionDigits: 0,
    }).format(amount);

  return (
    <article className="v2-product-card">
      <div className="v2-product-card__media">
        {product.badge && (
          <Badge variant="accent" className="v2-product-card__badge">
            {product.badge}
          </Badge>
        )}

        <button
          type="button"
          aria-label={wishlisted ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`}
          aria-pressed={wishlisted}
          onClick={() => {
            if (!toggleWishlist(product.id)) {
              const redirect = `${location.pathname}${location.search}`;
              navigate(
                `/login?message=${encodeURIComponent('Please log in to continue.')}&redirect=${encodeURIComponent(redirect)}`
              );
            }
          }}
          className={`v2-product-card__wishlist ${wishlisted ? 'v2-product-card__wishlist--active' : ''}`.trim()}
        >
          <Heart size={15} strokeWidth={1.6} fill={wishlisted ? 'currentColor' : 'none'} />
        </button>

        <Link to={`/product/${product.slug}`} aria-label={product.name}>
          <img
            src={product.images[0]}
            alt={product.name}
            loading="lazy"
            decoding="async"
            className="v2-product-card__img v2-product-card__img--primary"
          />
          <img
            src={product.images[1]}
            alt=""
            loading="lazy"
            decoding="async"
            aria-hidden="true"
            className="v2-product-card__img v2-product-card__img--secondary"
          />
        </Link>

        {onQuickView && (
          <button
            type="button"
            className="v2-product-card__quickview"
            onClick={() => onQuickView(product)}
            aria-label={`Quick view ${product.name}`}
          >
            <Eye size={14} strokeWidth={1.6} />
            <span>Quick View</span>
          </button>
        )}
      </div>

      <div className="v2-product-card__meta">
        <div className="v2-product-card__row">
          <Link to={`/product/${product.slug}`} className="v2-product-card__title">
            {product.name}
          </Link>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 'var(--space-2)' }}>
            {product.originalPrice && (
              <span
                className="type-caption text-muted"
                style={{ textDecoration: 'line-through' }}
              >
                {formatMoney(product.originalPrice)}
              </span>
            )}
            <span className="v2-product-card__price">{formatMoney(product.price)}</span>
          </div>
        </div>
        <span className="v2-product-card__subtitle">
          {product.material ?? product.category}
        </span>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 'var(--space-2)',
            marginTop: 'var(--space-2)',
          }}
        >
          <span
            className="type-caption"
            style={{
              color: product.inStock ? 'var(--color-success)' : 'var(--color-error)',
            }}
          >
            {product.stockLabel}
          </span>
          <Link
            to={`/product/${product.slug}`}
            className="type-overline"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 'var(--space-1)',
              color: 'var(--color-primary)',
            }}
          >
            <span>View Product</span>
            <ArrowRight size={12} strokeWidth={1.5} />
          </Link>
        </div>
      </div>
    </article>
  );
}
