import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  DEFAULT_ADMIN_SETTINGS,
  type AdminCategoryRecord,
  type AdminCustomerRecord,
  type AdminOrderRecord,
  type AdminProductRecord,
  type AdminSettingsState,
  type AdminSizeStockEntry,
} from '@/data/adminSampleData';
import { invalidateProductsCache } from '@/hooks/useProducts';
import {
  canUseAdminProductApi,
  createAdminCategory,
  createAdminProduct,
  deleteAdminCategory,
  deleteAdminProduct,
  fetchAdminCategories,
  fetchAdminProducts,
  updateAdminCategory,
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
  addCategory: (cat: Omit<AdminCategoryRecord, 'id' | 'slug'>) => Promise<AdminCategoryRecord>;
  updateCategory: (id: string, cat: Omit<AdminCategoryRecord, 'id' | 'slug'>) => Promise<AdminCategoryRecord>;
  deleteCategory: (id: string) => Promise<void>;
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

export function AdminProvider({ children }: { children: ReactNode }) {
  const [products, setProducts] = useState<AdminProductRecord[]>([]);
  const [productsLoading, setProductsLoading] = useState<boolean>(false);
  const [categories, setCategories] = useState<AdminCategoryRecord[]>([]);
  const [orders, setOrders] = useState<AdminOrderRecord[]>([]);
  const [customers] = useState<AdminCustomerRecord[]>([]);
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
      if (Array.isArray(remoteCategories)) {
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

  const addCategory = useCallback(
    async (input: Omit<AdminCategoryRecord, 'id' | 'slug'>): Promise<AdminCategoryRecord> => {
      if (canUseAdminProductApi()) {
        const created = await createAdminCategory(input);
        setCategories((prev) => [...prev, created]);
        invalidateProductsCache();
        return created;
      }
      const id = `cat-${Date.now()}`;
      const local: AdminCategoryRecord = { ...input, id, slug: toSlug(input.name) || id };
      setCategories((prev) => [...prev, local]);
      return local;
    },
    []
  );

  const updateCategory = useCallback(
    async (id: string, input: Omit<AdminCategoryRecord, 'id' | 'slug'>): Promise<AdminCategoryRecord> => {
      if (canUseAdminProductApi()) {
        const updated = await updateAdminCategory(id, input);
        setCategories((prev) => prev.map((c) => (c.id === id ? updated : c)));
        invalidateProductsCache();
        return updated;
      }
      const local: AdminCategoryRecord = { ...input, id, slug: toSlug(input.name) || id };
      setCategories((prev) => prev.map((c) => (c.id === id ? local : c)));
      return local;
    },
    []
  );

  const deleteCategory = useCallback(async (id: string): Promise<void> => {
    if (canUseAdminProductApi()) {
      await deleteAdminCategory(id);
      setCategories((prev) => prev.filter((c) => c.id !== id));
      invalidateProductsCache();
      return;
    }
    setCategories((prev) => prev.filter((c) => c.id !== id));
  }, []);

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
