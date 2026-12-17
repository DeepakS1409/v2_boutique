import { ALL_PRODUCTS } from '@/data/products';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import type { GarmentRailEntry } from '@/types/garment';
import type { ProductColourOption, ProductSizeOption } from '@/types/product';
import {
  DEFAULT_CATALOGUE_FILTERS,
  filterAndSortProducts,
  type CatalogueFilterState,
} from '@/utils/catalogueFilter';

export type DataSource = 'supabase' | 'local';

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

interface DbCategoryRow {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  image_url?: string | null;
  status: string;
}

interface DbImageRow {
  id: string;
  image_url: string;
  storage_path: string;
  image_position: 1 | 2;
}

interface DbVariantRow {
  id: string;
  size: string;
  colour_name: string;
  colour_hex: string;
  stock_quantity: number;
  is_available: boolean;
}

interface DbProductRow {
  id: string;
  name: string;
  slug: string;
  description: string;
  selling_price: number;
  original_price: number | null;
  stock_quantity: number;
  status: 'draft' | 'active' | 'archived';
  is_featured: boolean;
  material: string | null;
  badge: string | null;
  edition_code: string | null;
  collection_tag: string | null;
  silhouette_note: string | null;
  tags: string[] | null;
  created_at: string;
  categories: DbCategoryRow | DbCategoryRow[] | null;
  product_images: DbImageRow[] | null;
  product_variants: DbVariantRow[] | null;
}

function mapDbProduct(row: DbProductRow): GarmentRailEntry | null {
  const sortedImages = [...(row.product_images ?? [])].sort(
    (a, b) => a.image_position - b.image_position
  );
  const photo1 = sortedImages.find((img) => img.image_position === 1)?.image_url;
  const photo2 = sortedImages.find((img) => img.image_position === 2)?.image_url;

  // Enforce the two-image requirement before rendering in storefront
  if (!photo1 || !photo2) return null;

  const categoryObj = Array.isArray(row.categories)
    ? row.categories[0]
    : row.categories;

  const variants = row.product_variants ?? [];
  const sizeMap = new Map<string, boolean>();
  const colourMap = new Map<string, { hex: string; available: boolean }>();

  for (const v of variants) {
    const available = v.is_available && v.stock_quantity > 0;
    sizeMap.set(v.size, Boolean(sizeMap.get(v.size)) || available);
    const prevColour = colourMap.get(v.colour_name);
    colourMap.set(v.colour_name, {
      hex: v.colour_hex,
      available: Boolean(prevColour?.available) || available,
    });
  }

  const sizes: ProductSizeOption[] =
    sizeMap.size > 0
      ? Array.from(sizeMap.entries()).map(([label, available]) => ({ label, available }))
      : [{ label: 'One Size', available: row.stock_quantity > 0 }];

  const colours: ProductColourOption[] =
    colourMap.size > 0
      ? Array.from(colourMap.entries()).map(([name, info]) => ({
          name,
          hex: info.hex,
          available: info.available,
        }))
      : [{ name: 'Signature', hex: '#C5A46D', available: row.stock_quantity > 0 }];

  const price = Number(row.selling_price);
  const originalPrice = row.original_price ? Number(row.original_price) : undefined;
  const discountPercent =
    originalPrice && originalPrice > price
      ? Math.round(((originalPrice - price) / originalPrice) * 100)
      : undefined;

  const inStock = row.stock_quantity > 0;
  const stockLabel = !inStock
    ? 'Out of stock'
    : row.stock_quantity <= 5
      ? `Only ${row.stock_quantity} left`
      : 'In stock';

  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    category: categoryObj?.name ?? 'Collection',
    collectionTag: row.collection_tag ?? `Capsule · ${categoryObj?.name ?? 'Boutique'}`,
    material: row.material ?? undefined,
    price,
    originalPrice,
    discountPercent,
    badge: row.badge ?? (discountPercent ? `${discountPercent}% Off` : undefined),
    editionCode: row.edition_code ?? 'ATELIER',
    silhouetteNote: row.silhouette_note ?? row.description,
    description: row.description,
    stockQuantity: row.stock_quantity,
    inStock,
    stockLabel,
    images: [photo1, photo2],
    image: photo1,
    secondaryImage: photo2,
    sizes,
    colours,
    tags: row.tags ?? [],
    createdAt: row.created_at,
    featured: row.is_featured,
  };
}

const PRODUCT_SELECT = `
  id,
  name,
  slug,
  description,
  selling_price,
  original_price,
  stock_quantity,
  status,
  is_featured,
  material,
  badge,
  edition_code,
  collection_tag,
  silhouette_note,
  tags,
  created_at,
  categories ( id, name, slug, status ),
  product_images ( id, image_url, storage_path, image_position ),
  product_variants ( id, size, colour_name, colour_hex, stock_quantity, is_available )
`;

export async function fetchStorefrontProducts(options?: {
  page?: number;
  pageSize?: number;
}): Promise<{
  products: GarmentRailEntry[];
  total: number;
  source: DataSource;
}> {
  const page = Math.max(1, options?.page ?? 1);
  const pageSize = Math.max(1, options?.pageSize ?? 50);

  if (!isSupabaseConfigured || !supabase) {
    const start = (page - 1) * pageSize;
    return {
      products: ALL_PRODUCTS.slice(start, start + pageSize),
      total: ALL_PRODUCTS.length,
      source: 'local',
    };
  }

  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  const { data, error, count } = await supabase
    .from('products')
    .select(PRODUCT_SELECT, { count: 'exact' })
    .eq('status', 'active')
    .order('created_at', { ascending: false })
    .range(from, to);

  if (error) {
    throw new Error('We could not load outfits right now. Please try again.');
  }

  const mapped = (data as unknown as DbProductRow[])
    .map(mapDbProduct)
    .filter((item): item is GarmentRailEntry => item !== null);

  return {
    products: mapped,
    total: count ?? mapped.length,
    source: 'supabase',
  };
}

export async function fetchFeaturedProducts(limit = 4): Promise<{
  products: GarmentRailEntry[];
  source: DataSource;
}> {
  if (!isSupabaseConfigured || !supabase) {
    const flagged = ALL_PRODUCTS.filter((p) => p.featured);
    return {
      products: (flagged.length > 0 ? flagged : ALL_PRODUCTS).slice(0, limit),
      source: 'local',
    };
  }

  const { data, error } = await supabase
    .from('products')
    .select(PRODUCT_SELECT)
    .eq('status', 'active')
    .eq('is_featured', true)
    .order('created_at', { ascending: false })
    .limit(limit);

  if (error) {
    throw new Error('We could not load featured outfits right now.');
  }

  const mapped = (data as unknown as DbProductRow[])
    .map(mapDbProduct)
    .filter((item): item is GarmentRailEntry => item !== null);

  return { products: mapped, source: 'supabase' };
}

export async function fetchActiveCategories(): Promise<{
  categories: StorefrontCategory[];
  source: DataSource;
}> {
  if (!isSupabaseConfigured || !supabase) {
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

  const { data, error } = await supabase
    .from('categories')
    .select('id, name, slug, description, image_url')
    .eq('status', 'active')
    .eq('is_active', true)
    .order('name', { ascending: true });

  if (error) {
    throw new Error('Could not load categories right now.');
  }

  return {
    categories: (data ?? []).map((row) => ({
      id: row.id,
      name: row.name,
      slug: row.slug,
      description: row.description ?? null,
      imageUrl: row.image_url ?? null,
    })),
    source: 'supabase',
  };
}

export async function searchStorefrontProducts(query: string): Promise<{
  products: GarmentRailEntry[];
  source: DataSource;
}> {
  const { products, source } = await fetchStorefrontProducts();
  const filtered = filterAndSortProducts(products, {
    ...DEFAULT_CATALOGUE_FILTERS,
    search: query,
  }) as GarmentRailEntry[];
  return { products: filtered, source };
}

export async function queryStorefrontProducts(
  filters: Partial<CatalogueFilterState>,
  pagination?: { page?: number; pageSize?: number }
): Promise<{
  products: GarmentRailEntry[];
  total: number;
  source: DataSource;
}> {
  const { products, source } = await fetchStorefrontProducts();
  const mergedFilters: CatalogueFilterState = {
    ...DEFAULT_CATALOGUE_FILTERS,
    ...filters,
  };
  const allMatched = filterAndSortProducts(products, mergedFilters) as GarmentRailEntry[];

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
  product: GarmentRailEntry | null;
  source: DataSource;
}> {
  if (!isSupabaseConfigured || !supabase) {
    return {
      product: ALL_PRODUCTS.find((p) => p.slug === slug) ?? null,
      source: 'local',
    };
  }

  const { data, error } = await supabase
    .from('products')
    .select(PRODUCT_SELECT)
    .eq('slug', slug)
    .eq('status', 'active')
    .maybeSingle();

  if (error) {
    throw new Error('We could not load this outfit right now. Please try again.');
  }

  if (!data) return { product: null, source: 'supabase' };
  return {
    product: mapDbProduct(data as unknown as DbProductRow),
    source: 'supabase',
  };
}

export async function fetchProductInventory(
  productId: string
): Promise<ProductInventorySummary | null> {
  if (!isSupabaseConfigured || !supabase) {
    const local = ALL_PRODUCTS.find((p) => p.id === productId);
    if (!local) return null;
    return {
      productId: local.id,
      stockQuantity: local.stockQuantity,
      inStock: local.inStock,
      variants: local.sizes.map((s) => ({
        size: s.label,
        colourName: local.colours[0]?.name ?? 'Signature',
        stockQuantity: s.available ? local.stockQuantity : 0,
        isAvailable: s.available,
      })),
      source: 'local',
    };
  }

  const { data, error } = await supabase
    .from('products')
    .select('id, stock_quantity, product_variants ( size, colour_name, stock_quantity, is_available )')
    .eq('id', productId)
    .eq('status', 'active')
    .maybeSingle();

  if (error || !data) return null;

  const variants = (
    (data.product_variants as unknown as {
      size: string;
      colour_name: string;
      stock_quantity: number;
      is_available: boolean;
    }[]) ?? []
  ).map((v) => ({
    size: v.size,
    colourName: v.colour_name,
    stockQuantity: v.stock_quantity,
    isAvailable: v.is_available && v.stock_quantity > 0,
  }));

  return {
    productId: data.id,
    stockQuantity: data.stock_quantity,
    inStock: data.stock_quantity > 0,
    variants,
    source: 'supabase',
  };
}
