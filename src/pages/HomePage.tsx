import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { GarmentRail } from '@/components/rail';
import {
  Container,
  ProductCard,
  Section,
  getButtonClassName,
} from '@/components/ui';
import { useProducts } from '@/hooks/useProducts';
import './HomePage.css';

export function HomePage() {
  const { products } = useProducts();

  const railItems = useMemo(() => products.slice(0, 7), [products]);

  const featuredItems = useMemo(() => {
    const flagged = products.filter((p) => p.featured);
    return (flagged.length > 0 ? flagged : products).slice(0, 4);
  }, [products]);

  const newArrivals = useMemo(() => {
    const tagged = products.filter((p) => p.tags?.includes('New Arrivals'));
    return (tagged.length > 0 ? tagged : products).slice(0, 4);
  }, [products]);

  const leadArrival = newArrivals[0];
  const secondaryArrivals = newArrivals.slice(1, 4);

  return (
    <>
      {/* 1. Asymmetric Overlapping Editorial Hero */}
      <section className="v2-hero" aria-label="V2 Boutique Seasonal Introduction">
        <div className="v2-hero__content">
          <span className="type-overline v2-hero__overline">
            Midnight Atelier · Autumn / Winter
          </span>
          <h1 className="type-display-2xl v2-hero__title">
            Quiet Power. <span className="editorial-italic">Tailored</span> Permanence.
          </h1>
          <p className="type-body-lg v2-hero__subtitle">
            Architectural coats, fluid mulberry silk, and unbleached Italian cashmere—crafted in
            small batches for effortless everyday luxury.
          </p>
          <div className="v2-hero__actions">
            <Link
              to="/collections"
              className={getButtonClassName({ variant: 'primary', size: 'lg' })}
            >
              <span>Explore Collection</span>
              <ArrowRight size={15} strokeWidth={1.5} />
            </Link>
            <a
              href="#garment-showcase"
              className={getButtonClassName({ variant: 'outline', size: 'lg' })}
            >
              <span>Browse the Rail</span>
            </a>
          </div>

          <div className="v2-hero__atelier-notes">
            <span>Hand-Finished Seams</span>
            <span>Italian Cashmere &amp; Silk</span>
            <span>Small-Batch Editions</span>
          </div>
        </div>

        <div className="v2-hero__visual">
          <div className="v2-hero__primary-frame">
            <img
              src="https://images.unsplash.com/photo-1490481651871-ab68de25d43d?auto=format&fit=crop&w=1080&q=80"
              alt="V2 Boutique Midnight Atelier editorial look"
              className="v2-hero__img"
            />
          </div>

          <div className="v2-hero__inset" aria-hidden="true">
            <img
              src="https://images.unsplash.com/photo-1539533113208-f6df8cc8b543?auto=format&fit=crop&w=640&q=80"
              alt=""
            />
          </div>

          <p className="v2-hero__look-label">
            Look 01 · Double-Faced Cashmere &amp; Silk Tailoring
          </p>
        </div>
      </section>

      {/* 2. Interactive Scroll-Driven Garment Showcase (Preserved) */}
      <div id="garment-showcase">
        <GarmentRail items={railItems} initialIndex={0} />
      </div>

      {/* 3. Asymmetric Curated Capsule Spread */}
      <Section surface="secondary" spacing="lg">
        <Container>
          <div className="v2-section-header">
            <div>
              <p className="type-overline v2-section-header__kicker">Curated Capsules</p>
              <h2 className="type-display-lg">Seasonal Highlights</h2>
            </div>
            <Link
              to="/collections"
              className={getButtonClassName({ variant: 'ghost', size: 'sm' })}
            >
              <span>All Collections</span>
              <ArrowRight size={14} strokeWidth={1.5} />
            </Link>
          </div>

          <div className="v2-capsule-spread">
            <Link to="/collections" className="v2-capsule-feature">
              <div className="v2-capsule-feature__media">
                <img
                  src="https://images.unsplash.com/photo-1539533113208-f6df8cc8b543?auto=format&fit=crop&w=900&q=80"
                  alt="Winter Outerwear Capsule"
                  loading="lazy"
                  className="v2-capsule-feature__img"
                />
                <span className="v2-capsule-feature__num" aria-hidden="true">
                  01
                </span>
              </div>
              <div className="v2-capsule-feature__meta">
                <h3 className="type-display-lg">Architectural Outerwear</h3>
                <p className="type-body text-secondary">
                  Virgin cashmere coats and water-repellent cotton twill trenches tailored for soft
                  structure.
                </p>
                <span className="v2-capsule-feature__cta type-overline">
                  <span>Shop Outerwear</span>
                  <ArrowRight size={13} />
                </span>
              </div>
            </Link>

            <Link to="/collections" className="v2-capsule-feature v2-capsule-feature--offset">
              <div className="v2-capsule-feature__media">
                <img
                  src="https://images.unsplash.com/photo-1595777457583-95e059d581b8?auto=format&fit=crop&w=900&q=80"
                  alt="Evening Silk Capsule"
                  loading="lazy"
                  className="v2-capsule-feature__img"
                />
                <span className="v2-capsule-feature__num" aria-hidden="true">
                  02
                </span>
              </div>
              <div className="v2-capsule-feature__meta">
                <h3 className="type-display-lg">Evening Silk</h3>
                <p className="type-body text-secondary">
                  Bias-cut mulberry silk columns and draped shirting designed to move effortlessly.
                </p>
                <span className="v2-capsule-feature__cta type-overline">
                  <span>Shop Dresses &amp; Silk</span>
                  <ArrowRight size={13} />
                </span>
              </div>
            </Link>
          </div>
        </Container>
      </Section>

      {/* 4. Featured Collection — Staggered Magazine Rhythm */}
      <Section surface="primary" spacing="lg">
        <Container>
          <div className="v2-section-header">
            <div>
              <p className="type-overline v2-section-header__kicker">Featured Collection</p>
              <h2 className="type-display-lg">Signature Outfits</h2>
            </div>
            <Link
              to="/collections"
              className={getButtonClassName({ variant: 'ghost', size: 'sm' })}
            >
              <span>See All Outfits</span>
              <ArrowRight size={14} strokeWidth={1.5} />
            </Link>
          </div>

          <div className="v2-product-grid--staggered">
            {featuredItems.map((piece) => (
              <ProductCard key={piece.id} product={piece} />
            ))}
          </div>
        </Container>
      </Section>

      {/* 5. New Arrivals — Asymmetric Lead + Curated Strip */}
      <Section surface="secondary" spacing="lg">
        <Container>
          <div className="v2-section-header">
            <div>
              <p className="type-overline v2-section-header__kicker">Just Arrived</p>
              <h2 className="type-display-lg">New Arrivals</h2>
            </div>
            <Link
              to="/collections"
              className={getButtonClassName({ variant: 'ghost', size: 'sm' })}
            >
              <span>Shop New In</span>
              <ArrowRight size={14} strokeWidth={1.5} />
            </Link>
          </div>

          <div className="v2-arrivals-layout">
            {leadArrival && (
              <div className="v2-arrivals-lead">
                <ProductCard product={leadArrival} />
              </div>
            )}

            <div className="v2-arrivals-strip">
              {secondaryArrivals.map((piece) => (
                <ProductCard key={piece.id} product={piece} />
              ))}
            </div>
          </div>
        </Container>
      </Section>

      {/* 6. Brand Story — Overlapping Double-Image Composition */}
      <Section id="story" surface="primary" spacing="lg">
        <Container>
          <div className="v2-editorial-split">
            <div className="v2-story-collage">
              <div className="v2-story-collage__primary">
                <img
                  src="https://images.unsplash.com/photo-1558769132-cb1aea458c5e?auto=format&fit=crop&w=900&q=80"
                  alt="V2 Boutique natural fabrics and tailoring"
                  loading="lazy"
                />
              </div>
              <div className="v2-story-collage__inset" aria-hidden="true">
                <img
                  src="https://images.unsplash.com/photo-1591047139829-d91aecb6caea?auto=format&fit=crop&w=640&q=80"
                  alt=""
                  loading="lazy"
                />
              </div>
            </div>

            <div className="v2-editorial-split__body">
              <span className="type-overline text-accent">The Midnight Atelier</span>
              <h2 className="type-display-xl">
                Restraint as the highest form of <span className="editorial-italic">craft</span>.
              </h2>
              <p className="type-body-lg text-secondary">
                Every V2 BOUTIQUE piece begins with honest, tactile natural fibers—from brushed
                cashmere to fluid mulberry silk. We pare back excess so proportion, comfort, and
                quiet permanence take center stage.
              </p>
              <div>
                <Link
                  to="/collections"
                  className={getButtonClassName({ variant: 'outline', size: 'md' })}
                >
                  Explore the Collection
                </Link>
              </div>
            </div>
          </div>
        </Container>
      </Section>
    </>
  );
}
