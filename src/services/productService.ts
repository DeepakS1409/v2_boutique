import { ALL_PRODUCTS } from '@/data/products';
import { apiRequest, isApiConfigured } from '@/lib/apiClient';
import type { ProductItem } from '@/types/product';
import {
  DEFAULT_CATALOGUE_FILTERS,
  filterAndSortProducts,
  type CatalogueFilterState,
} from '@/utils/catalogueFilter';

export type DataSource = 'api' | 'local';

export interface StorefrontCategory {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  imageUrl: string | null;
}

export interface ProductInventorySummary {
  productId: string;
  stockQuantity: number;
  inStock: boolean;
  variants: {
    size: string;
    colourName: string;
    stockQuantity: number;
    isAvailable: boolean;
  }[];
  source: DataSource;
}

export async function fetchStorefrontProducts(options?: {
  page?: number;
  pageSize?: number;
}): Promise<{
  products: ProductItem[];
  total: number;
  source: DataSource;
}> {
  const page = Math.max(1, options?.page ?? 1);
  const pageSize = Math.max(1, options?.pageSize ?? 50);

  if (!isApiConfigured) {
    const start = (page - 1) * pageSize;
    return {
      products: ALL_PRODUCTS.slice(start, start + pageSize),
      total: ALL_PRODUCTS.length,
      source: 'local',
    };
  }

  try {
    const result = await apiRequest<{ products: ProductItem[]; total: number }>(
      `/products?page=${page}&pageSize=${pageSize}`
    );
    return {
      products: result.products ?? [],
      total: result.total ?? 0,
      source: 'api',
    };
  } catch {
    const start = (page - 1) * pageSize;
    return {
      products: ALL_PRODUCTS.slice(start, start + pageSize),
      total: ALL_PRODUCTS.length,
      source: 'local',
    };
  }
}

export async function fetchFeaturedProducts(limit = 4): Promise<{
  products: ProductItem[];
  source: DataSource;
}> {
  if (!isApiConfigured) {
    const flagged = ALL_PRODUCTS.filter((p) => p.featured);
    return {
      products: (flagged.length > 0 ? flagged : ALL_PRODUCTS).slice(0, limit),
      source: 'local',
    };
  }

  try {
    const products = await apiRequest<ProductItem[]>(
      `/products/featured?limit=${limit}`
    );
    return { products: products ?? [], source: 'api' };
  } catch {
    const flagged = ALL_PRODUCTS.filter((p) => p.featured);
    return {
      products: (flagged.length > 0 ? flagged : ALL_PRODUCTS).slice(0, limit),
      source: 'local',
    };
  }
}

export async function fetchActiveCategories(): Promise<{
  categories: StorefrontCategory[];
  source: DataSource;
}> {
  if (!isApiConfigured) {
    const names = Array.from(new Set(ALL_PRODUCTS.map((p) => p.category)));
    return {
      categories: names.map((name, idx) => ({
        id: `local-cat-${idx + 1}`,
        name,
        slug: name.toLowerCase().replace(/\s+/g, '-'),
        description: null,
        imageUrl: null,
      })),
      source: 'local',
    };
  }

  try {
    const categories = await apiRequest<StorefrontCategory[]>('/categories');
    return { categories: categories ?? [], source: 'api' };
  } catch {
    const names = Array.from(new Set(ALL_PRODUCTS.map((p) => p.category)));
    return {
      categories: names.map((name, idx) => ({
        id: `local-cat-${idx + 1}`,
        name,
        slug: name.toLowerCase().replace(/\s+/g, '-'),
        description: null,
        imageUrl: null,
      })),
      source: 'local',
    };
  }
}

export async function searchStorefrontProducts(query: string): Promise<{
  products: ProductItem[];
  source: DataSource;
}> {
  const { products, source } = await fetchStorefrontProducts();
  const filtered = filterAndSortProducts(products, {
    ...DEFAULT_CATALOGUE_FILTERS,
    search: query,
  });
  return { products: filtered, source };
}

export async function queryStorefrontProducts(
  filters: Partial<CatalogueFilterState>,
  pagination?: { page?: number; pageSize?: number }
): Promise<{
  products: ProductItem[];
  total: number;
  source: DataSource;
}> {
  const { products, source } = await fetchStorefrontProducts();
  const mergedFilters: CatalogueFilterState = {
    ...DEFAULT_CATALOGUE_FILTERS,
    ...filters,
  };
  const allMatched = filterAndSortProducts(products, mergedFilters);

  const page = Math.max(1, pagination?.page ?? 1);
  const pageSize = Math.max(1, pagination?.pageSize ?? 24);
  const start = (page - 1) * pageSize;

  return {
    products: allMatched.slice(start, start + pageSize),
    total: allMatched.length,
    source,
  };
}

export async function fetchProductBySlug(slug: string): Promise<{
  product: ProductItem | null;
  source: DataSource;
}> {
  if (!isApiConfigured) {
    return {
      product: ALL_PRODUCTS.find((p) => p.slug === slug) ?? null,
      source: 'local',
    };
  }

  try {
    const product = await apiRequest<ProductItem | null>(
      `/products/${encodeURIComponent(slug)}`
    );
    return { product: product ?? null, source: 'api' };
  } catch {
    return {
      product: ALL_PRODUCTS.find((p) => p.slug === slug) ?? null,
      source: 'local',
    };
  }
}

export async function fetchProductInventory(
  productIdOrSlug: string
): Promise<ProductInventorySummary | null> {
  if (!isApiConfigured) {
    const local = ALL_PRODUCTS.find(
      (p) => p.id === productIdOrSlug || p.slug === productIdOrSlug
    );
    if (!local) return null;
    return {
      productId: local.id,
      stockQuantity: local.stockQuantity,
      inStock: local.inStock,
      variants: [],
      source: 'local',
    };
  }

  try {
    return await apiRequest<ProductInventorySummary>(
      `/products/${encodeURIComponent(productIdOrSlug)}/inventory`
    );
  } catch {
    return null;
  }
}
