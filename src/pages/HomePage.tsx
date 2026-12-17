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
  return (
    <>
      {/* 1. Editorial Hero Section */}
      <section className="v2-hero" aria-label="V2 Boutique Seasonal Introduction">
        <div className="v2-hero__content">
          <span className="type-overline v2-hero__overline">
            Midnight Atelier · New Collection
          </span>
          <h1 className="type-display-2xl v2-hero__title">
            Timeless Luxury, <span className="editorial-italic">Effortless</span> Wear
          </h1>
          <p className="type-body-lg v2-hero__subtitle">
            Discover coats, dresses, and tailoring crafted from pure cashmere, silk, and fine
            wool—designed for comfort and lasting style.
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
        </div>

        <div className="v2-hero__media">
          <img
            src="https://images.unsplash.com/photo-1490481651871-ab68de25d43d?auto=format&fit=crop&w=1200&q=85"
            alt="V2 Boutique luxury fashion editorial look"
            className="v2-hero__img"
          />
        </div>
      </section>

      {/* 2. Interactive Scroll-Driven Garment Showcase */}
      <div id="garment-showcase">
        <GarmentRail items={railItems} initialIndex={0} />
      </div>

      {/* 3. Featured Collection */}
      <Section surface="primary" spacing="lg">
        <Container>
          <div className="v2-section-header">
            <div>
              <p className="type-overline v2-section-header__kicker">Featured Collection</p>
              <h2 className="type-display-lg">Selected Outfits</h2>
            </div>
            <Link
              to="/collections"
              className={getButtonClassName({ variant: 'ghost', size: 'sm' })}
            >
              <span>See All Outfits</span>
              <ArrowRight size={14} strokeWidth={1.5} />
            </Link>
          </div>

          <div className="v2-product-grid">
            {featuredItems.map((piece) => (
              <ProductCard key={piece.id} product={piece} />
            ))}
          </div>
        </Container>
      </Section>

      {/* 4. Brand Story */}
      <Section id="story" surface="secondary" spacing="lg">
        <Container>
          <div className="v2-editorial-split">
            <div className="v2-editorial-split__media">
              <img
                src="https://images.unsplash.com/photo-1558769132-cb1aea458c5e?auto=format&fit=crop&w=1000&q=80"
                alt="V2 Boutique natural fabrics and tailoring"
                loading="lazy"
              />
            </div>

            <div className="v2-editorial-split__body">
              <span className="type-overline text-accent">Brand Story</span>
              <h2 className="type-display-xl">
                Simple beauty, made with <span className="editorial-italic">care</span>.
              </h2>
              <p className="type-body-lg text-secondary">
                Every V2 BOUTIQUE outfit starts with soft, natural fabrics from trusted makers. We
                keep the design clean and timeless so it feels comfortable and looks effortless.
              </p>
              <div>
                <Link
                  to="/collections"
                  className={getButtonClassName({ variant: 'outline', size: 'md' })}
                >
                  Explore Collection
                </Link>
              </div>
            </div>
          </div>
        </Container>
      </Section>
    </>
  );
}
