import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Heart } from 'lucide-react';
import type { ProductItem } from '@/types/product';
import { Badge } from './Badge';
import './ProductCard.css';

export interface ProductCardProps {
  product: ProductItem;
}

export function ProductCard({ product }: ProductCardProps) {
  const [wishlisted, setWishlisted] = useState(false);

  const formatMoney = (amount: number) =>
    new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: product.currency ?? 'USD',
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
          aria-label={wishlisted ? `Remove ${product.name} from saved` : `Save ${product.name}`}
          aria-pressed={wishlisted}
          onClick={() => setWishlisted((prev) => !prev)}
          className={`v2-product-card__wishlist ${wishlisted ? 'v2-product-card__wishlist--active' : ''}`.trim()}
        >
          <Heart size={15} strokeWidth={1.5} fill={wishlisted ? 'currentColor' : 'none'} />
        </button>

        <Link to={`/product/${product.slug}`} aria-label={product.name}>
          <img
            src={product.images[0]}
            alt={product.name}
            loading="lazy"
            className="v2-product-card__img v2-product-card__img--primary"
          />
          <img
            src={product.images[1]}
            alt=""
            loading="lazy"
            aria-hidden="true"
            className="v2-product-card__img v2-product-card__img--secondary"
          />
        </Link>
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
