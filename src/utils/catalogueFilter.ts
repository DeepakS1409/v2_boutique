import type { ProductItem } from '@/types/product';

export type PriceRangeId = 'all' | 'under-1000' | '1000-1800' | 'over-1800';
export type SortOptionId = 'recommended' | 'newest' | 'price-asc' | 'price-desc';

export interface CatalogueFilterState {
  search: string;
  category: string;
  priceRange: PriceRangeId;
  size: string;
  colour: string;
  inStockOnly: boolean;
  sortBy: SortOptionId;
}

export const DEFAULT_CATALOGUE_FILTERS: CatalogueFilterState = {
  search: '',
  category: 'All Products',
  priceRange: 'all',
  size: 'All',
  colour: 'All',
  inStockOnly: false,
  sortBy: 'recommended',
};

export const PRICE_RANGE_OPTIONS: { id: PriceRangeId; label: string }[] = [
  { id: 'all', label: 'All Prices' },
  { id: 'under-1000', label: 'Under $1,000' },
  { id: '1000-1800', label: '$1,000 – $1,800' },
  { id: 'over-1800', label: 'Over $1,800' },
];

export const SORT_OPTIONS: { id: SortOptionId; label: string }[] = [
  { id: 'recommended', label: 'Recommended' },
  { id: 'newest', label: 'Newest First' },
  { id: 'price-asc', label: 'Price: Low to High' },
  { id: 'price-desc', label: 'Price: High to Low' },
];

export function getCatalogueCategories(products: ProductItem[]): string[] {
  const categories = ['All Products'];
  const hasNewArrivals = products.some((p) => p.tags?.includes('New Arrivals'));
  const hasBestSellers = products.some((p) => p.tags?.includes('Best Sellers'));

  if (hasNewArrivals) categories.push('New Arrivals');
  if (hasBestSellers) categories.push('Best Sellers');

  const uniqueProductCategories = Array.from(new Set(products.map((p) => p.category)));
  return [...categories, ...uniqueProductCategories];
}

export function getCatalogueSizes(products: ProductItem[]): string[] {
  const sizeOrder = ['XS', 'S', 'M', 'L', 'XL', 'One Size'];
  const present = new Set<string>();
  for (const product of products) {
    for (const s of product.sizes) {
      if (s.available) present.add(s.label);
    }
  }
  return ['All', ...sizeOrder.filter((s) => present.has(s))];
}

export function getCatalogueColours(
  products: ProductItem[]
): { name: string; hex: string }[] {
  const map = new Map<string, string>();
  for (const product of products) {
    for (const c of product.colours) {
      if (c.available && !map.has(c.name)) {
        map.set(c.name, c.hex);
      }
    }
  }
  return Array.from(map.entries()).map(([name, hex]) => ({ name, hex }));
}

export function countActiveFilters(state: CatalogueFilterState): number {
  let count = 0;
  if (state.search.trim()) count += 1;
  if (state.category !== 'All Products') count += 1;
  if (state.priceRange !== 'all') count += 1;
  if (state.size !== 'All') count += 1;
  if (state.colour !== 'All') count += 1;
  if (state.inStockOnly) count += 1;
  return count;
}

export function filterAndSortProducts(
  products: ProductItem[],
  filters: CatalogueFilterState
): ProductItem[] {
  const query = filters.search.trim().toLowerCase();

  const filtered = products.filter((product) => {
    // 1. Category or tag match
    if (filters.category !== 'All Products') {
      if (filters.category === 'New Arrivals' || filters.category === 'Best Sellers') {
        if (!product.tags?.includes(filters.category)) return false;
      } else if (product.category !== filters.category) {
        return false;
      }
    }

    // 2. Search match (name, category, material, description, tags)
    if (query) {
      const searchable = [
        product.name,
        product.category,
        product.material ?? '',
        product.description,
        ...(product.tags ?? []),
      ]
        .join(' ')
        .toLowerCase();
      if (!searchable.includes(query)) return false;
    }

    // 3. Price range
    if (filters.priceRange === 'under-1000' && product.price >= 1000) return false;
    if (
      filters.priceRange === '1000-1800' &&
      (product.price < 1000 || product.price > 1800)
    ) {
      return false;
    }
    if (filters.priceRange === 'over-1800' && product.price <= 1800) return false;

    // 4. Size availability
    if (filters.size !== 'All') {
      const hasSize = product.sizes.some(
        (s) => s.label === filters.size && s.available
      );
      if (!hasSize) return false;
    }

    // 5. Colour availability
    if (filters.colour !== 'All') {
      const hasColour = product.colours.some(
        (c) => c.name === filters.colour && c.available
      );
      if (!hasColour) return false;
    }

    // 6. Stock availability
    if (filters.inStockOnly && !product.inStock) return false;

    return true;
  });

  // Sort a shallow copy so original product data is never mutated
  const sorted = [...filtered];
  switch (filters.sortBy) {
    case 'newest':
      sorted.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      break;
    case 'price-asc':
      sorted.sort((a, b) => a.price - b.price);
      break;
    case 'price-desc':
      sorted.sort((a, b) => b.price - a.price);
      break;
    case 'recommended':
    default:
      sorted.sort((a, b) => Number(Boolean(b.featured)) - Number(Boolean(a.featured)));
      break;
  }

  return sorted;
}
