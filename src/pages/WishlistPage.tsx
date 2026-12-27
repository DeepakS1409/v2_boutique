import { Heart, ArrowRight, Trash2 } from 'lucide-react';
import { Link, Navigate } from 'react-router-dom';
import { Container, ProductCard, Section, getButtonClassName } from '@/components/ui';
import { useAuth } from '@/context/AuthContext';
import { useWishlist } from '@/context/WishlistContext';
import { useProducts } from '@/hooks/useProducts';

export function WishlistPage() {
  const { user, loading: authLoading } = useAuth();
  const { wishlistIds, clearWishlist } = useWishlist();
  const { products, loading } = useProducts();

  if (!authLoading && !user) {
    return (
      <Navigate
        to={`/login?message=${encodeURIComponent('Please log in to continue.')}&redirect=/wishlist`}
        replace
      />
    );
  }

  const savedProducts = products.filter((p) => wishlistIds.includes(p.id));

  return (
    <Section surface="primary" spacing="lg">
      <Container>
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'flex-end',
            justifyContent: 'space-between',
            gap: 'var(--space-4)',
            paddingBottom: 'var(--space-8)',
            borderBottom: '1px solid var(--color-border-subtle)',
            marginBottom: 'var(--space-10)',
          }}
        >
          <div>
            <span className="type-overline text-secondary">Saved Selection</span>
            <h1 className="type-h1" style={{ marginTop: 'var(--space-2)' }}>
              Your Wishlist
            </h1>
            <p className="type-body text-secondary" style={{ marginTop: 'var(--space-2)' }}>
              {savedProducts.length === 0
                ? 'Save pieces you love to revisit or add to your bag anytime.'
                : `${savedProducts.length} ${savedProducts.length === 1 ? 'piece' : 'pieces'} saved`}
            </p>
          </div>

          {savedProducts.length > 0 && (
            <button
              type="button"
              onClick={clearWishlist}
              className={getButtonClassName({ variant: 'outline', size: 'sm' })}
            >
              <Trash2 size={14} strokeWidth={1.6} />
              Clear Wishlist
            </button>
          )}
        </div>

        {loading && savedProducts.length === 0 ? (
          <p className="type-body text-secondary">Loading saved pieces...</p>
        ) : savedProducts.length === 0 ? (
          <div
            style={{
              textAlign: 'center',
              padding: 'var(--space-16) var(--space-4)',
              backgroundColor: 'var(--color-bg-secondary)',
              border: '1px solid var(--color-border-subtle)',
            }}
          >
            <Heart
              size={32}
              strokeWidth={1.3}
              style={{
                marginInline: 'auto',
                marginBottom: 'var(--space-4)',
                color: 'var(--color-secondary)',
              }}
            />
            <h2 className="type-h2">Your wishlist is empty</h2>
            <p
              className="type-body text-secondary"
              style={{
                maxWidth: '30rem',
                marginInline: 'auto',
                marginTop: 'var(--space-2)',
                marginBottom: 'var(--space-6)',
              }}
            >
              Explore our current collections and tap the heart icon on any garment to save it here.
            </p>
            <Link
              to="/collections"
              className={getButtonClassName({ variant: 'primary', size: 'md' })}
            >
              Browse Collections
              <ArrowRight size={15} strokeWidth={1.6} />
            </Link>
          </div>
        ) : (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))',
              gap: 'var(--space-8) var(--space-6)',
            }}
          >
            {savedProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </Container>
    </Section>
  );
}
