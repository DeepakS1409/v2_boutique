import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { ALL_PRODUCTS } from '@/data/products';
import {
  DEFAULT_ADMIN_SETTINGS,
  SAMPLE_ADMIN_CATEGORIES,
  SAMPLE_ADMIN_CUSTOMERS,
  SAMPLE_ADMIN_ORDERS,
  type AdminCategoryRecord,
  type AdminCustomerRecord,
  type AdminOrderRecord,
  type AdminProductRecord,
  type AdminSettingsState,
  type AdminSizeStockEntry,
} from '@/data/adminSampleData';
import { invalidateProductsCache } from '@/hooks/useProducts';
import { isApiConfigured } from '@/lib/apiClient';
import {
  canUseAdminProductApi,
  createAdminProduct,
  deleteAdminProduct,
  fetchAdminCategories,
  fetchAdminProducts,
  updateAdminProduct,
  updateAdminProductStock,
  type AdminProductPayload,
} from '@/services/adminProductService';

import {
  fetchStoreSettings,
  saveStoreSettings,
} from '@/services/storeSettingsService';

interface AdminContextValue {
  products: AdminProductRecord[];
  productsLoading: boolean;
  categories: AdminCategoryRecord[];
  orders: AdminOrderRecord[];
  customers: AdminCustomerRecord[];
  settings: AdminSettingsState;
  refreshProducts: () => Promise<void>;
  addProduct: (product: AdminProductPayload) => Promise<AdminProductRecord>;
  updateProduct: (id: string, product: AdminProductPayload) => Promise<AdminProductRecord>;
  deleteProduct: (id: string) => Promise<void>;
  updateStock: (
    id: string,
    nextStockOrSizes: number | AdminSizeStockEntry[]
  ) => Promise<void>;
  addCategory: (cat: Omit<AdminCategoryRecord, 'id' | 'slug'>) => void;
  updateCategory: (id: string, cat: Omit<AdminCategoryRecord, 'id' | 'slug'>) => void;
  deleteCategory: (id: string) => void;
  updateOrderStatus: (id: string, status: AdminOrderRecord['orderStatus']) => void;
  updateSettings: (next: AdminSettingsState) => Promise<AdminSettingsState>;
}

const AdminContext = createContext<AdminContextValue | null>(null);

function toSlug(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

const INITIAL_PRODUCTS: AdminProductRecord[] = ALL_PRODUCTS.map((p) => {
  const primaryColour =
    p.primaryColour ??
    p.colours.find((c) => c.available)?.name ??
    p.colours[0]?.name ??
    'Sand';
  const primaryColourHex =
    p.primaryColourHex ??
    p.colours.find((c) => c.available)?.hex ??
    p.colours[0]?.hex ??
    '#D8CBB8';
  const activeSizes = p.sizes.filter((s) => s.available);
  const sizeStocks: AdminSizeStockEntry[] = activeSizes.map((s, idx) => ({
    size: s.label,
    stock:
      s.stockQuantity ??
      (idx === 0
        ? Math.max(0, p.stockQuantity - Math.floor(p.stockQuantity / activeSizes.length) * (activeSizes.length - 1))
        : Math.floor(p.stockQuantity / activeSizes.length)),
    available: (s.stockQuantity ?? p.stockQuantity) > 0,
  }));

  return {
    id: p.id,
    name: p.name,
    slug: p.slug,
    category: p.category,
    description: p.description,
    sellingPrice: p.price,
    originalPrice: p.originalPrice,
    stock: p.stockQuantity,
    primaryColour,
    primaryColourHex,
    sizes: sizeStocks.map((s) => s.size),
    sizeStocks,
    colours: [primaryColour],
    status: 'active',
    images: p.images,
  };
});

export function AdminProvider({ children }: { children: ReactNode }) {
  const [products, setProducts] = useState<AdminProductRecord[]>(
    isApiConfigured ? [] : INITIAL_PRODUCTS
  );
  const [productsLoading, setProductsLoading] = useState<boolean>(false);
  const [categories, setCategories] = useState<AdminCategoryRecord[]>(
    SAMPLE_ADMIN_CATEGORIES
  );
  const [orders, setOrders] = useState<AdminOrderRecord[]>(SAMPLE_ADMIN_ORDERS);
  const [customers] = useState<AdminCustomerRecord[]>(SAMPLE_ADMIN_CUSTOMERS);
  const [settings, setSettings] = useState<AdminSettingsState>(DEFAULT_ADMIN_SETTINGS);

  const refreshProducts = useCallback(async () => {
    if (!canUseAdminProductApi()) return;
    setProductsLoading(true);
    try {
      const [remoteProducts, remoteCategories] = await Promise.all([
        fetchAdminProducts(),
        fetchAdminCategories().catch(() => []),
      ]);
      if (Array.isArray(remoteProducts)) {
        setProducts(remoteProducts);
      }
      if (Array.isArray(remoteCategories) && remoteCategories.length > 0) {
        setCategories(remoteCategories);
      }
    } catch {
      // Keep current state if API is temporarily unreachable
    } finally {
      setProductsLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshProducts();
    fetchStoreSettings(true)
      .then((loaded) => setSettings(loaded))
      .catch(() => {});

    const handleFocusOrVisible = () => {
      if (document.visibilityState === 'visible') {
        void refreshProducts();
      }
    };
    window.addEventListener('focus', handleFocusOrVisible);
    document.addEventListener('visibilitychange', handleFocusOrVisible);
    return () => {
      window.removeEventListener('focus', handleFocusOrVisible);
      document.removeEventListener('visibilitychange', handleFocusOrVisible);
    };
  }, [refreshProducts]);

  const addProduct = useCallback(async (input: AdminProductPayload): Promise<AdminProductRecord> => {
    if (canUseAdminProductApi()) {
      const created = await createAdminProduct(input);
      setProducts((prev) => [created, ...prev]);
      invalidateProductsCache();
      return created;
    }

    const id = `prod-${Date.now()}`;
    const totalStock =
      input.sizeStocks.length > 0
        ? input.sizeStocks.reduce((sum, s) => sum + Math.max(0, s.stock), 0)
        : Math.max(0, input.stock);
    const localRecord: AdminProductRecord = {
      id,
      slug: toSlug(input.name) || id,
      name: input.name,
      category: input.category,
      description: input.description,
      sellingPrice: input.sellingPrice,
      originalPrice: input.originalPrice,
      stock: totalStock,
      primaryColour: input.primaryColour,
      primaryColourHex: input.primaryColourHex,
      sizes: input.sizeStocks.map((s) => s.size),
      sizeStocks: input.sizeStocks,
      colours: [input.primaryColour],
      status: input.status,
      images: input.images,
    };
    setProducts((prev) => [localRecord, ...prev]);
    invalidateProductsCache();
    return localRecord;
  }, []);

  const updateProduct = useCallback(
    async (id: string, input: AdminProductPayload): Promise<AdminProductRecord> => {
      if (canUseAdminProductApi()) {
        const updated = await updateAdminProduct(id, input);
        setProducts((prev) => prev.map((p) => (p.id === id ? updated : p)));
        invalidateProductsCache();
        return updated;
      }

      const totalStock =
        input.sizeStocks.length > 0
          ? input.sizeStocks.reduce((sum, s) => sum + Math.max(0, s.stock), 0)
          : Math.max(0, input.stock);
      let updatedRecord: AdminProductRecord | null = null;
      setProducts((prev) =>
        prev.map((p) => {
          if (p.id !== id) return p;
          updatedRecord = {
            ...p,
            slug: toSlug(input.name) || p.slug,
            name: input.name,
            category: input.category,
            description: input.description,
            sellingPrice: input.sellingPrice,
            originalPrice: input.originalPrice,
            stock: totalStock,
            primaryColour: input.primaryColour,
            primaryColourHex: input.primaryColourHex,
            sizes: input.sizeStocks.map((s) => s.size),
            sizeStocks: input.sizeStocks,
            colours: [input.primaryColour],
            status: input.status,
            images: input.images,
          };
          return updatedRecord;
        })
      );
      invalidateProductsCache();
      return updatedRecord!;
    },
    []
  );

  const deleteProduct = useCallback(async (id: string): Promise<void> => {
    if (canUseAdminProductApi()) {
      await deleteAdminProduct(id);
    }
    setProducts((prev) => prev.filter((p) => p.id !== id));
    invalidateProductsCache();
  }, []);

  const updateStock = useCallback(
    async (id: string, nextStockOrSizes: number | AdminSizeStockEntry[]): Promise<void> => {
      if (canUseAdminProductApi()) {
        const payload = Array.isArray(nextStockOrSizes)
          ? { sizeStocks: nextStockOrSizes }
          : { stock: Math.max(0, nextStockOrSizes) };
        const updated = await updateAdminProductStock(id, payload);
        setProducts((prev) => prev.map((p) => (p.id === id ? updated : p)));
        invalidateProductsCache();
        return;
      }

      setProducts((prev) =>
        prev.map((p) => {
          if (p.id !== id) return p;
          if (Array.isArray(nextStockOrSizes)) {
            const sanitized = nextStockOrSizes.map((s) => ({
              ...s,
              stock: Math.max(0, s.stock),
              available: Math.max(0, s.stock) > 0,
            }));
            const total = sanitized.reduce((sum, s) => sum + s.stock, 0);
            return {
              ...p,
              sizeStocks: sanitized,
              sizes: sanitized.map((s) => s.size),
              stock: total,
            };
          }
          return { ...p, stock: Math.max(0, nextStockOrSizes) };
        })
      );
      invalidateProductsCache();
    },
    []
  );

  const addCategory = (input: Omit<AdminCategoryRecord, 'id' | 'slug'>) => {
    const id = `cat-${Date.now()}`;
    setCategories((prev) => [...prev, { ...input, id, slug: toSlug(input.name) || id }]);
  };

  const updateCategory = (id: string, input: Omit<AdminCategoryRecord, 'id' | 'slug'>) => {
    setCategories((prev) =>
      prev.map((c) => (c.id === id ? { ...input, id, slug: toSlug(input.name) || c.slug } : c))
    );
  };

  const deleteCategory = (id: string) => {
    setCategories((prev) => prev.filter((c) => c.id !== id));
  };

  const updateOrderStatus = (id: string, orderStatus: AdminOrderRecord['orderStatus']) => {
    setOrders((prev) =>
      prev.map((o) => (o.id === id ? { ...o, orderStatus } : o))
    );
  };

  const updateSettings = useCallback(
    async (next: AdminSettingsState): Promise<AdminSettingsState> => {
      const saved = await saveStoreSettings(next);
      setSettings(saved);
      return saved;
    },
    []
  );

  const value = useMemo(
    () => ({
      products,
      productsLoading,
      categories,
      orders,
      customers,
      settings,
      refreshProducts,
      addProduct,
      updateProduct,
      deleteProduct,
      updateStock,
      addCategory,
      updateCategory,
      deleteCategory,
      updateOrderStatus,
      updateSettings,
    }),
    [
      products,
      productsLoading,
      categories,
      orders,
      customers,
      settings,
      refreshProducts,
      addProduct,
      updateProduct,
      deleteProduct,
      updateStock,
    ]
  );

  return <AdminContext.Provider value={value}>{children}</AdminContext.Provider>;
}

export function useAdmin(): AdminContextValue {
  const ctx = useContext(AdminContext);
  if (!ctx) {
    throw new Error('useAdmin must be used within an AdminProvider');
  }
  return ctx;
}
