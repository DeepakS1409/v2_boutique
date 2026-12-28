import { ALL_PRODUCTS } from '@/data/products';
import { apiRequest, isApiConfigured } from '@/lib/apiClient';
import type {
  ProductColourOption,
  ProductItem,
} from '@/types/product';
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

interface ApiProductResource {
  id: string;
  slug: string;
  name: string;
  description: string;
  category?: { id?: string; name?: string; slug?: string } | string | null;
  selling_price?: number;
  price?: number;
  original_price?: number | null;
  discount_percent?: number | null;
  currency?: string;
  stock_quantity?: number;
  in_stock?: boolean;
  stock_label?: string;
  is_featured?: boolean;
  material?: string | null;
  badge?: string | null;
  edition_code?: string | null;
  collection_tag?: string | null;
  silhouette_note?: string | null;
  tags?: string[];
  primary_image?: string | null;
  secondary_image?: string | null;
  primary_colour?: string | null;
  primary_colour_hex?: string | null;
  images?: Array<string | { position?: number; url?: string }>;
  sizes?: Array<{ label: string; available: boolean; stock_quantity?: number }>;
  colours?: ProductColourOption[];
  variants?: Array<{
    id?: string;
    size: string;
    colour_name: string;
    colour_hex?: string;
    stock_quantity: number;
    is_available: boolean;
  }>;
  created_at?: string;
}

export function isProductAvailableForCustomer(product: ProductItem): boolean {
  if (!product.inStock || product.stockQuantity <= 0) {
    return false;
  }
  if (product.sizes.length > 0 && !product.sizes.some((s) => s.available)) {
    return false;
  }
  if (product.colours.length > 0 && !product.colours.some((c) => c.available)) {
    return false;
  }
  return true;
}

function mapApiProduct(row: ApiProductResource): ProductItem {
  const imageUrls = Array.isArray(row.images)
    ? row.images
        .map((img) => (typeof img === 'string' ? img : img?.url ?? ''))
        .filter(Boolean)
    : [];

  const img1 = row.primary_image || imageUrls[0] || '';
  const img2 = row.secondary_image || imageUrls[1] || img1;

  const categoryName =
    typeof row.category === 'string'
      ? row.category
      : row.category?.name ?? 'Catalogue';

  const stockQty = Number(row.stock_quantity ?? 0);
  const inStock = row.in_stock ?? stockQty > 0;

  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    category: categoryName,
    price: Number(row.selling_price ?? row.price ?? 0),
    originalPrice:
      row.original_price !== null && row.original_price !== undefined
        ? Number(row.original_price)
        : undefined,
    discountPercent:
      row.discount_percent !== null && row.discount_percent !== undefined
        ? Number(row.discount_percent)
        : undefined,
    currency: row.currency ?? 'INR',
    images: [img1, img2],
    image: img1,
    secondaryImage: img2,
    badge: row.badge ?? undefined,
    material: row.material ?? undefined,
    description: row.description ?? '',
    stockQuantity: stockQty,
    inStock,
    stockLabel:
      row.stock_label ??
      (!inStock
        ? 'Out of stock'
        : stockQty <= 5
          ? `Only ${stockQty} left`
          : 'In stock'),
    sizes: (row.sizes ?? []).map((s) => ({
      label: s.label,
      available: Boolean(s.available),
      stockQuantity:
        s.stock_quantity !== undefined ? Number(s.stock_quantity) : undefined,
    })),
    colours: row.colours ?? [],
    primaryColour: row.primary_colour ?? row.colours?.[0]?.name ?? undefined,
    primaryColourHex: row.primary_colour_hex ?? row.colours?.[0]?.hex ?? undefined,
    variants: (row.variants ?? []).map((v) => ({
      id: v.id,
      size: v.size,
      colourName: v.colour_name,
      colourHex: v.colour_hex ?? '#D8CBB8',
      stockQuantity: Number(v.stock_quantity ?? 0),
      isAvailable: Boolean(v.is_available),
    })),
    tags: row.tags ?? [],
    createdAt: row.created_at ?? new Date().toISOString(),
    featured: Boolean(row.is_featured),
    editionCode: row.edition_code ?? undefined,
    collectionTag: row.collection_tag ?? undefined,
    silhouetteNote: row.silhouette_note ?? undefined,
  };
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
    const available = ALL_PRODUCTS.filter(isProductAvailableForCustomer);
    const start = (page - 1) * pageSize;
    return {
      products: available.slice(start, start + pageSize),
      total: available.length,
      source: 'local',
    };
  }

  try {
    const raw = await apiRequest<
      ApiProductResource[] | { products: ApiProductResource[]; total?: number }
    >(`/products?page=${page}&per_page=${pageSize}`);

    const list = Array.isArray(raw) ? raw : raw?.products ?? [];
    if (list.length === 0) {
      const available = ALL_PRODUCTS.filter(isProductAvailableForCustomer);
      const start = (page - 1) * pageSize;
      return {
        products: available.slice(start, start + pageSize),
        total: available.length,
        source: 'local',
      };
    }

    const mapped = list.map(mapApiProduct).filter(isProductAvailableForCustomer);
    return {
      products: mapped,
      total: Array.isArray(raw) ? mapped.length : raw?.total ?? mapped.length,
      source: 'api',
    };
  } catch {
    const available = ALL_PRODUCTS.filter(isProductAvailableForCustomer);
    const start = (page - 1) * pageSize;
    return {
      products: available.slice(start, start + pageSize),
      total: available.length,
      source: 'local',
    };
  }
}

export async function fetchFeaturedProducts(limit = 4): Promise<{
  products: ProductItem[];
  source: DataSource;
}> {
  if (!isApiConfigured) {
    const available = ALL_PRODUCTS.filter(isProductAvailableForCustomer);
    const flagged = available.filter((p) => p.featured);
    return {
      products: (flagged.length > 0 ? flagged : available).slice(0, limit),
      source: 'local',
    };
  }

  try {
    const raw = await apiRequest<ApiProductResource[]>(
      `/products/featured?limit=${limit}`
    );
    const list = Array.isArray(raw)
      ? raw.map(mapApiProduct).filter(isProductAvailableForCustomer)
      : [];
    return { products: list, source: 'api' };
  } catch {
    const available = ALL_PRODUCTS.filter(isProductAvailableForCustomer);
    const flagged = available.filter((p) => p.featured);
    return {
      products: (flagged.length > 0 ? flagged : available).slice(0, limit),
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
    const found = ALL_PRODUCTS.find((p) => p.slug === slug) ?? null;
    return {
      product: found && isProductAvailableForCustomer(found) ? found : null,
      source: 'local',
    };
  }

  try {
    const raw = await apiRequest<ApiProductResource | null>(
      `/products/${encodeURIComponent(slug)}`
    );
    const mapped = raw ? mapApiProduct(raw) : null;
    return {
      product: mapped && isProductAvailableForCustomer(mapped) ? mapped : null,
      source: 'api',
    };
  } catch {
    const found = ALL_PRODUCTS.find((p) => p.slug === slug) ?? null;
    return {
      product: found && isProductAvailableForCustomer(found) ? found : null,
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
    const raw = await apiRequest<ApiProductResource>(
      `/products/${encodeURIComponent(productIdOrSlug)}`
    );
    return {
      productId: raw.id,
      stockQuantity: Number(raw.stock_quantity ?? 0),
      inStock: Boolean(raw.in_stock ?? Number(raw.stock_quantity ?? 0) > 0),
      variants: (raw.variants ?? []).map((v) => ({
        size: v.size,
        colourName: v.colour_name,
        stockQuantity: v.stock_quantity,
        isAvailable: v.is_available,
      })),
      source: 'api',
    };
  } catch {
    return null;
  }
}
