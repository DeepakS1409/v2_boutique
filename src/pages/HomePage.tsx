import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import {
  AppDownloadSection,
  Container,
  ProductCard,
  QuickViewModal,
  Section,
  getButtonClassName,
} from '@/components/ui';
import { useProducts } from '@/hooks/useProducts';
import type { ProductItem } from '@/types/product';
import './HomePage.css';

export function HomePage() {
  const { products } = useProducts();
  const [quickViewProduct, setQuickViewProduct] = useState<ProductItem | null>(null);

  const heroProduct = products[0];
  const newArrivals = useMemo(() => products.slice(0, 4), [products]);
  const trendingProducts = useMemo(() => {
    const featured = products.filter((p) => p.featured);
    return (featured.length >= 4 ? featured : products).slice(0, 4);
  }, [products]);

  const categories = useMemo(() => {
    const seen = new Map<string, { name: string; image: string; count: number }>();
    for (const item of products) {
      const existing = seen.get(item.category);
      if (existing) {
        existing.count += 1;
      } else {
        seen.set(item.category, {
          name: item.category,
          image: item.images[0],
          count: 1,
        });
      }
    }
    return Array.from(seen.values()).slice(0, 4);
  }, [products]);

  const collections = useMemo(
    () => [
      {
        title: 'Tailored Outerwear',
        subtitle: 'Double-faced wool & cashmere coats',
        image: products[0]?.images[0] ?? '',
        to: '/collections?category=Outerwear',
      },
      {
        title: 'Evening & Silk Dresses',
        subtitle: 'Fluid silhouettes in bias-cut silk',
        image: products[1]?.images[0] ?? products[0]?.images[1] ?? '',
        to: '/collections?category=Dresses',
      },
      {
        title: 'Modern Essentials',
        subtitle: 'Refined everyday tailoring & knitwear',
        image: products[2]?.images[0] ?? products[0]?.images[0] ?? '',
        to: '/collections',
      },
    ],
    [products]
  );

  const promoProduct = products[3] ?? products[0];
  const storyProduct = products[4] ?? products[1] ?? products[0];

  return (
    <>
      {/* 1. Editorial 2D Hero Banner */}
      <section className="v2-hero" aria-label="Featured seasonal edit">
        <div className="v2-hero__content">
          <span className="v2-hero__eyebrow">Autumn / Winter Collection</span>
          <h1 className="v2-hero__title">
            Quiet Tailoring, <span className="editorial-italic">Natural Form</span>
          </h1>
          <p className="v2-hero__desc">
            Thoughtfully crafted outerwear, fluid silk dresses, and timeless wardrobe foundations in warm neutral tones.
          </p>
          <div className="v2-hero__actions">
            <Link
              to="/collections"
              className={getButtonClassName({ variant: 'primary', size: 'lg' })}
            >
              <span>Shop Collection</span>
              <ArrowRight size={15} strokeWidth={1.6} />
            </Link>
            <Link
              to="/collections?category=Outerwear"
              className={getButtonClassName({ variant: 'outline', size: 'lg' })}
            >
              Explore Outerwear
            </Link>
          </div>
        </div>

        <div className="v2-hero__media">
          {heroProduct && (
            <img
              src={heroProduct.images[0]}
              alt={heroProduct.name}
            />
          )}
        </div>
      </section>

      {/* 2. Shop by Category */}
      <Section surface="primary" spacing="lg">
        <Container>
          <div className="v2-section-head">
            <div>
              <span className="type-overline text-secondary">Curated Edit</span>
              <h2 className="type-h1" style={{ marginTop: 'var(--space-2)' }}>
                Shop by Category
              </h2>
            </div>
            <Link
              to="/collections"
              className={getButtonClassName({ variant: 'outline', size: 'sm' })}
            >
              View All
              <ArrowRight size={14} strokeWidth={1.6} />
            </Link>
          </div>

          <div className="v2-category-grid">
            {categories.map((cat) => (
              <Link
                key={cat.name}
                to={`/collections?category=${encodeURIComponent(cat.name)}`}
                className="v2-category-card"
              >
                <div className="v2-category-card__media">
                  <img src={cat.image} alt={cat.name} loading="lazy" />
                </div>
                <div className="v2-category-card__meta">
                  <span className="type-h4">{cat.name}</span>
                  <span className="type-caption text-secondary">
                    {cat.count} {cat.count === 1 ? 'piece' : 'pieces'}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </Container>
      </Section>

      {/* 3. New Arrivals */}
      <Section surface="secondary" spacing="lg">
        <Container>
          <div className="v2-section-head">
            <div>
              <span className="type-overline text-secondary">Just Landed</span>
              <h2 className="type-h1" style={{ marginTop: 'var(--space-2)' }}>
                New Arrivals
              </h2>
            </div>
            <Link
              to="/collections"
              className={getButtonClassName({ variant: 'outline', size: 'sm' })}
            >
              Shop New Arrivals
              <ArrowRight size={14} strokeWidth={1.6} />
            </Link>
          </div>

          <div className="v2-product-grid">
            {newArrivals.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                onQuickView={setQuickViewProduct}
              />
            ))}
          </div>
        </Container>
      </Section>

      {/* 4. Promotional Fashion Banner */}
      {promoProduct && (
        <section className="v2-promo-banner" aria-label="Seasonal capsule spotlight">
          <div className="v2-promo-banner__media">
            <img src={promoProduct.images[0]} alt={promoProduct.name} loading="lazy" />
          </div>
          <div className="v2-promo-banner__body">
            <span className="type-overline" style={{ color: 'var(--color-secondary)' }}>
              Seasonal Capsule
            </span>
            <h2 className="type-display-lg" style={{ color: 'var(--color-text-inverse)' }}>
              Designed for Effortless Layering
            </h2>
            <p className="type-body" style={{ color: 'var(--color-text-inverse-muted)', maxWidth: '30rem' }}>
              Discover breathable natural fibres, clean architectural lines, and neutral shades made to pair seamlessly across seasons.
            </p>
            <div>
              <Link
                to="/collections"
                className={getButtonClassName({ variant: 'outline-light', size: 'md' })}
              >
                Discover the Capsule
                <ArrowRight size={15} strokeWidth={1.6} />
              </Link>
            </div>
          </div>
        </section>
      )}

      {/* 5. Trending Products */}
      <Section surface="primary" spacing="lg">
        <Container>
          <div className="v2-section-head">
            <div>
              <span className="type-overline text-secondary">Most Requested</span>
              <h2 className="type-h1" style={{ marginTop: 'var(--space-2)' }}>
                Trending Now
              </h2>
            </div>
            <Link
              to="/collections"
              className={getButtonClassName({ variant: 'outline', size: 'sm' })}
            >
              Explore All
              <ArrowRight size={14} strokeWidth={1.6} />
            </Link>
          </div>

          <div className="v2-product-grid">
            {trendingProducts.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                onQuickView={setQuickViewProduct}
              />
            ))}
          </div>
        </Container>
      </Section>

      {/* 6. Featured Collections */}
      <Section surface="secondary" spacing="lg">
        <Container>
          <div className="v2-section-head">
            <div>
              <span className="type-overline text-secondary">Editorial Stories</span>
              <h2 className="type-h1" style={{ marginTop: 'var(--space-2)' }}>
                Featured Collections
              </h2>
            </div>
          </div>

          <div className="v2-collection-grid">
            {collections.map((col) => (
              <Link key={col.title} to={col.to} className="v2-collection-card">
                <div className="v2-collection-card__media">
                  <img src={col.image} alt={col.title} loading="lazy" />
                </div>
                <div className="v2-collection-card__body">
                  <h3 className="type-h3">{col.title}</h3>
                  <p className="type-body-sm text-secondary">{col.subtitle}</p>
                  <span
                    className="type-overline"
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 'var(--space-1)',
                      marginTop: 'var(--space-2)',
                      color: 'var(--color-primary)',
                    }}
                  >
                    Explore <ArrowRight size={12} strokeWidth={1.6} />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </Container>
      </Section>

      {/* 7. Brand Story */}
      <Section id="story" surface="primary" spacing="lg">
        <Container>
          <div className="v2-story">
            {storyProduct && (
              <div className="v2-story__media">
                <img src={storyProduct.images[1] ?? storyProduct.images[0]} alt="V2 Boutique craftsmanship" loading="lazy" />
              </div>
            )}
            <div className="v2-story__content">
              <span className="type-overline text-secondary">About V2 BOUTIQUE</span>
              <h2 className="type-display-lg">
                Crafted with Restraint &amp; Precision
              </h2>
              <p className="type-body text-secondary">
                V2 BOUTIQUE is built around a quiet philosophy: fewer, better garments made from honest materials—virgin cashmere, heavyweight linen, and pure mulberry silk.
              </p>
              <p className="type-body text-secondary">
                Every silhouette is pattern-cut for comfort, longevity, and effortless everyday poise.
              </p>
              <div>
                <Link
                  to="/collections"
                  className={getButtonClassName({ variant: 'primary', size: 'md' })}
                >
                  Browse Full Wardrobe
                  <ArrowRight size={15} strokeWidth={1.6} />
                </Link>
              </div>
            </div>
          </div>
        </Container>
      </Section>

      {/* 8. Android App Download */}
      <AppDownloadSection />

      <QuickViewModal
        product={quickViewProduct}
        onClose={() => setQuickViewProduct(null)}
      />
    </>
  );
}
