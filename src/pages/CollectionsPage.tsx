import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Search, X } from 'lucide-react';
import { CatalogueFilters } from '@/components/catalogue';
import { Button, Container, ProductCard, QuickViewModal, Section } from '@/components/ui';
import { useProducts } from '@/hooks/useProducts';
import type { ProductItem } from '@/types/product';
import {
  DEFAULT_CATALOGUE_FILTERS,
  SORT_OPTIONS,
  filterAndSortProducts,
  getCatalogueCategories,
  getCatalogueColours,
  getCatalogueSizes,
  type CatalogueFilterState,
  type SortOptionId,
} from '@/utils/catalogueFilter';
import './CollectionsPage.css';

export function CollectionsPage() {
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const { products, loading, error, reload } = useProducts();
  const [quickViewProduct, setQuickViewProduct] = useState<ProductItem | null>(null);
  const [filters, setFilters] = useState<CatalogueFilterState>(() => ({
    ...DEFAULT_CATALOGUE_FILTERS,
    category: searchParams.get('category') || DEFAULT_CATALOGUE_FILTERS.category,
    search: searchParams.get('q') || '',
  }));

  useEffect(() => {
    const categoryParam = searchParams.get('category');
    const queryParam = searchParams.get('q');

    if (!categoryParam && queryParam === null) {
      setFilters(DEFAULT_CATALOGUE_FILTERS);
      return;
    }

    setFilters({
      ...DEFAULT_CATALOGUE_FILTERS,
      category: categoryParam || DEFAULT_CATALOGUE_FILTERS.category,
      search: queryParam ?? '',
    });
  }, [searchParams, location.key]);

  const categories = useMemo(() => getCatalogueCategories(products), [products]);
  const availableSizes = useMemo(() => getCatalogueSizes(products), [products]);
  const availableColours = useMemo(() => getCatalogueColours(products), [products]);

  const filteredProducts = useMemo(
    () => filterAndSortProducts(products, filters),
    [products, filters]
  );

  const updateFilters = (patch: Partial<CatalogueFilterState>) => {
    setFilters((prev) => ({ ...prev, ...patch }));
  };

  const resetFilters = () => {
    setFilters(DEFAULT_CATALOGUE_FILTERS);
    if (searchParams.toString()) {
      setSearchParams({}, { replace: true });
    }
  };

  return (
    <>
      <Section surface="secondary" spacing="sm">
        <Container className="v2-catalogue-header">
          <Link
            to="/"
            className="type-overline text-secondary"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 'var(--space-2)',
              minHeight: '2.75rem',
              width: 'fit-content',
            }}
          >
            <ArrowLeft size={14} strokeWidth={1.5} />
            <span>Back to Home</span>
          </Link>

          <h1 className="type-display-xl">
            V2 Boutique <span className="editorial-italic">Collections</span>
          </h1>
          <p className="type-body text-secondary" style={{ maxWidth: '38rem' }}>
            Search or filter by category, price, size, colour, and availability.
          </p>
        </Container>
      </Section>

      <Section surface="primary" spacing="md">
        <Container>
          {/* Row 1: Search, Result Count & Sort */}
          <div className="v2-catalogue-top-row">
            <div className="v2-catalogue-search">
              <label
                htmlFor="catalogue-search"
                className="type-overline text-secondary"
                style={{ display: 'block', marginBottom: 'var(--space-2)' }}
              >
                Search Outfits
              </label>
              <div className="v2-catalogue-search__box">
                <Search size={16} className="v2-catalogue-search__icon" aria-hidden="true" />
                <input
                  id="catalogue-search"
                  type="search"
                  value={filters.search}
                  onChange={(e) => updateFilters({ search: e.target.value })}
                  placeholder="Search coats, silk, dresses, wool..."
                  className="v2-catalogue-search__input"
                />
                {filters.search && (
                  <button
                    type="button"
                    aria-label="Clear search"
                    onClick={() => updateFilters({ search: '' })}
                    className="v2-catalogue-search__clear"
                  >
                    <X size={15} />
                  </button>
                )}
              </div>
            </div>

            <div className="v2-catalogue-meta-sort">
              <p className="type-body-sm text-secondary" aria-live="polite">
                Showing <strong>{filteredProducts.length}</strong>{' '}
                {filteredProducts.length === 1 ? 'outfit' : 'outfits'}
              </p>

              <div className="v2-catalogue-sort">
                <label htmlFor="catalogue-sort" className="type-overline text-secondary">
                  Sort By
                </label>
                <select
                  id="catalogue-sort"
                  value={filters.sortBy}
                  onChange={(e) =>
                    updateFilters({ sortBy: e.target.value as SortOptionId })
                  }
                >
                  {SORT_OPTIONS.map((option) => (
                    <option key={option.id} value={option.id}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Row 2: Horizontal Filter Toolbar + Selected Chips */}
          <CatalogueFilters
            filters={filters}
            categories={categories}
            availableSizes={availableSizes}
            availableColours={availableColours}
            onChange={updateFilters}
            onReset={resetFilters}
          />

          {/* Full-Width Product Grid */}
          {error ? (
            <div className="v2-catalogue-empty" role="alert">
              <h2 className="type-h2">Could not load outfits</h2>
              <p className="type-body text-secondary">{error}</p>
              <Button variant="primary" size="md" onClick={reload}>
                Try Again
              </Button>
            </div>
          ) : loading && products.length === 0 ? (
            <div className="v2-catalogue-empty" aria-busy="true">
              <p className="type-body text-secondary">Loading outfits...</p>
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="v2-catalogue-empty">
              <h2 className="type-h2">No products available</h2>
              <p className="type-body text-secondary">
                No in-stock products match this selection right now. Try clearing your filters to view all available outfits.
              </p>
              <Button variant="primary" size="md" onClick={resetFilters}>
                Clear All
              </Button>
            </div>
          ) : (
            <div className="v2-catalogue-grid">
              {filteredProducts.map((piece) => (
                <ProductCard
                  key={piece.id}
                  product={piece}
                  onQuickView={setQuickViewProduct}
                />
              ))}
            </div>
          )}
        </Container>
      </Section>

      <QuickViewModal
        product={quickViewProduct}
        onClose={() => setQuickViewProduct(null)}
      />
    </>
  );
}
