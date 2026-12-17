import { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown, X } from 'lucide-react';
import {
  PRICE_RANGE_OPTIONS,
  type CatalogueFilterState,
  type PriceRangeId,
} from '@/utils/catalogueFilter';
import './CatalogueFilters.css';

export interface CatalogueFiltersProps {
  filters: CatalogueFilterState;
  categories: string[];
  availableSizes: string[];
  availableColours: { name: string; hex: string }[];
  onChange: (patch: Partial<CatalogueFilterState>) => void;
  onReset: () => void;
}

type FilterKey = 'category' | 'price' | 'size' | 'colour' | 'availability';

export function CatalogueFilters({
  filters,
  categories,
  availableSizes,
  availableColours,
  onChange,
  onReset,
}: CatalogueFiltersProps) {
  const [openKey, setOpenKey] = useState<FilterKey | null>(null);
  const barRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handlePointerDown = (e: MouseEvent) => {
      if (barRef.current && !barRef.current.contains(e.target as Node)) {
        setOpenKey(null);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenKey(null);
    };
    document.addEventListener('mousedown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const toggleMenu = (key: FilterKey) => {
    setOpenKey((prev) => (prev === key ? null : key));
  };

  const activePriceLabel = PRICE_RANGE_OPTIONS.find(
    (p) => p.id === filters.priceRange
  )?.label;

  const activeChips: { label: string; onRemove: () => void }[] = [];
  if (filters.search.trim()) {
    activeChips.push({
      label: `Search: "${filters.search.trim()}"`,
      onRemove: () => onChange({ search: '' }),
    });
  }
  if (filters.category !== 'All Products') {
    activeChips.push({
      label: `Category: ${filters.category}`,
      onRemove: () => onChange({ category: 'All Products' }),
    });
  }
  if (filters.priceRange !== 'all' && activePriceLabel) {
    activeChips.push({
      label: `Price: ${activePriceLabel}`,
      onRemove: () => onChange({ priceRange: 'all' }),
    });
  }
  if (filters.size !== 'All') {
    activeChips.push({
      label: `Size: ${filters.size}`,
      onRemove: () => onChange({ size: 'All' }),
    });
  }
  if (filters.colour !== 'All') {
    activeChips.push({
      label: `Colour: ${filters.colour}`,
      onRemove: () => onChange({ colour: 'All' }),
    });
  }
  if (filters.inStockOnly) {
    activeChips.push({
      label: 'In Stock Only',
      onRemove: () => onChange({ inStockOnly: false }),
    });
  }

  return (
    <div ref={barRef} className="v2-hbar" aria-label="Filter outfits">
      <div className="v2-hbar__row">
        {/* Category */}
        <div className="v2-hbar__dropdown-wrap">
          <button
            type="button"
            aria-expanded={openKey === 'category'}
            onClick={() => toggleMenu('category')}
            className={`v2-hbar__trigger ${filters.category !== 'All Products' ? 'v2-hbar__trigger--active' : ''} ${openKey === 'category' ? 'v2-hbar__trigger--open' : ''}`.trim()}
          >
            <span>
              {filters.category === 'All Products' ? 'Category' : filters.category}
            </span>
            <ChevronDown size={14} className="v2-hbar__chevron" />
          </button>

          {openKey === 'category' && (
            <div className="v2-hbar__panel" role="menu" aria-label="Category options">
              {categories.map((cat) => {
                const active = filters.category === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    role="menuitemradio"
                    aria-checked={active}
                    onClick={() => {
                      onChange({ category: cat });
                      setOpenKey(null);
                    }}
                    className={`v2-hbar__option ${active ? 'v2-hbar__option--active' : ''}`.trim()}
                  >
                    <span>{cat}</span>
                    {active && <Check size={14} />}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Price */}
        <div className="v2-hbar__dropdown-wrap">
          <button
            type="button"
            aria-expanded={openKey === 'price'}
            onClick={() => toggleMenu('price')}
            className={`v2-hbar__trigger ${filters.priceRange !== 'all' ? 'v2-hbar__trigger--active' : ''} ${openKey === 'price' ? 'v2-hbar__trigger--open' : ''}`.trim()}
          >
            <span>
              {filters.priceRange === 'all' ? 'Price' : activePriceLabel}
            </span>
            <ChevronDown size={14} className="v2-hbar__chevron" />
          </button>

          {openKey === 'price' && (
            <div className="v2-hbar__panel" role="menu" aria-label="Price options">
              {PRICE_RANGE_OPTIONS.map((option) => {
                const active = filters.priceRange === option.id;
                return (
                  <button
                    key={option.id}
                    type="button"
                    role="menuitemradio"
                    aria-checked={active}
                    onClick={() => {
                      onChange({ priceRange: option.id as PriceRangeId });
                      setOpenKey(null);
                    }}
                    className={`v2-hbar__option ${active ? 'v2-hbar__option--active' : ''}`.trim()}
                  >
                    <span>{option.label}</span>
                    {active && <Check size={14} />}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Size */}
        <div className="v2-hbar__dropdown-wrap">
          <button
            type="button"
            aria-expanded={openKey === 'size'}
            onClick={() => toggleMenu('size')}
            className={`v2-hbar__trigger ${filters.size !== 'All' ? 'v2-hbar__trigger--active' : ''} ${openKey === 'size' ? 'v2-hbar__trigger--open' : ''}`.trim()}
          >
            <span>{filters.size === 'All' ? 'Size' : `Size: ${filters.size}`}</span>
            <ChevronDown size={14} className="v2-hbar__chevron" />
          </button>

          {openKey === 'size' && (
            <div className="v2-hbar__panel" role="menu" aria-label="Size options">
              {availableSizes.map((size) => {
                const active = filters.size === size;
                return (
                  <button
                    key={size}
                    type="button"
                    role="menuitemradio"
                    aria-checked={active}
                    onClick={() => {
                      onChange({ size });
                      setOpenKey(null);
                    }}
                    className={`v2-hbar__option ${active ? 'v2-hbar__option--active' : ''}`.trim()}
                  >
                    <span>{size === 'All' ? 'All Sizes' : size}</span>
                    {active && <Check size={14} />}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Colour */}
        <div className="v2-hbar__dropdown-wrap">
          <button
            type="button"
            aria-expanded={openKey === 'colour'}
            onClick={() => toggleMenu('colour')}
            className={`v2-hbar__trigger ${filters.colour !== 'All' ? 'v2-hbar__trigger--active' : ''} ${openKey === 'colour' ? 'v2-hbar__trigger--open' : ''}`.trim()}
          >
            <span>{filters.colour === 'All' ? 'Colour' : filters.colour}</span>
            <ChevronDown size={14} className="v2-hbar__chevron" />
          </button>

          {openKey === 'colour' && (
            <div className="v2-hbar__panel" role="menu" aria-label="Colour options">
              <button
                type="button"
                role="menuitemradio"
                aria-checked={filters.colour === 'All'}
                onClick={() => {
                  onChange({ colour: 'All' });
                  setOpenKey(null);
                }}
                className={`v2-hbar__option ${filters.colour === 'All' ? 'v2-hbar__option--active' : ''}`.trim()}
              >
                <span>All Colours</span>
                {filters.colour === 'All' && <Check size={14} />}
              </button>
              {availableColours.map((colour) => {
                const active = filters.colour === colour.name;
                return (
                  <button
                    key={colour.name}
                    type="button"
                    role="menuitemradio"
                    aria-checked={active}
                    onClick={() => {
                      onChange({ colour: colour.name });
                      setOpenKey(null);
                    }}
                    className={`v2-hbar__option ${active ? 'v2-hbar__option--active' : ''}`.trim()}
                  >
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 'var(--space-2)' }}>
                      <span
                        aria-hidden="true"
                        className="v2-hbar__colour-dot"
                        style={{ backgroundColor: colour.hex }}
                      />
                      <span>{colour.name}</span>
                    </span>
                    {active && <Check size={14} />}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Availability */}
        <div className="v2-hbar__dropdown-wrap">
          <button
            type="button"
            aria-expanded={openKey === 'availability'}
            onClick={() => toggleMenu('availability')}
            className={`v2-hbar__trigger ${filters.inStockOnly ? 'v2-hbar__trigger--active' : ''} ${openKey === 'availability' ? 'v2-hbar__trigger--open' : ''}`.trim()}
          >
            <span>{filters.inStockOnly ? 'In Stock Only' : 'Availability'}</span>
            <ChevronDown size={14} className="v2-hbar__chevron" />
          </button>

          {openKey === 'availability' && (
            <div className="v2-hbar__panel" role="menu" aria-label="Availability options">
              <button
                type="button"
                role="menuitemradio"
                aria-checked={!filters.inStockOnly}
                onClick={() => {
                  onChange({ inStockOnly: false });
                  setOpenKey(null);
                }}
                className={`v2-hbar__option ${!filters.inStockOnly ? 'v2-hbar__option--active' : ''}`.trim()}
              >
                <span>All Outfits</span>
                {!filters.inStockOnly && <Check size={14} />}
              </button>
              <button
                type="button"
                role="menuitemradio"
                aria-checked={filters.inStockOnly}
                onClick={() => {
                  onChange({ inStockOnly: true });
                  setOpenKey(null);
                }}
                className={`v2-hbar__option ${filters.inStockOnly ? 'v2-hbar__option--active' : ''}`.trim()}
              >
                <span>In Stock Only</span>
                {filters.inStockOnly && <Check size={14} />}
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Selected Filter Chips */}
      {activeChips.length > 0 && (
        <div className="v2-chips" aria-label="Selected filters">
          {activeChips.map((chip) => (
            <button
              key={chip.label}
              type="button"
              onClick={chip.onRemove}
              className="v2-chip"
              aria-label={`Remove ${chip.label}`}
            >
              <span>{chip.label}</span>
              <X size={12} />
            </button>
          ))}
          <button
            type="button"
            onClick={onReset}
            className="v2-chips__clear"
          >
            Clear All
          </button>
        </div>
      )}
    </div>
  );
}
