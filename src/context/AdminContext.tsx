import {
  createContext,
  useContext,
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
} from '@/data/adminSampleData';

interface AdminContextValue {
  products: AdminProductRecord[];
  categories: AdminCategoryRecord[];
  orders: AdminOrderRecord[];
  customers: AdminCustomerRecord[];
  settings: AdminSettingsState;
  addProduct: (product: Omit<AdminProductRecord, 'id' | 'slug'>) => void;
  updateProduct: (id: string, product: Omit<AdminProductRecord, 'id' | 'slug'>) => void;
  deleteProduct: (id: string) => void;
  updateStock: (id: string, nextStock: number) => void;
  addCategory: (cat: Omit<AdminCategoryRecord, 'id' | 'slug'>) => void;
  updateCategory: (id: string, cat: Omit<AdminCategoryRecord, 'id' | 'slug'>) => void;
  deleteCategory: (id: string) => void;
  updateOrderStatus: (id: string, status: AdminOrderRecord['orderStatus']) => void;
  updateSettings: (next: AdminSettingsState) => void;
}

const AdminContext = createContext<AdminContextValue | null>(null);

function toSlug(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

const INITIAL_PRODUCTS: AdminProductRecord[] = ALL_PRODUCTS.map((p) => ({
  id: p.id,
  name: p.name,
  slug: p.slug,
  category: p.category,
  description: p.description,
  sellingPrice: p.price,
  originalPrice: p.originalPrice,
  stock: p.stockQuantity,
  sizes: p.sizes.filter((s) => s.available).map((s) => s.label),
  colours: p.colours.filter((c) => c.available).map((c) => c.name),
  status: 'active',
  images: p.images,
}));

export function AdminProvider({ children }: { children: ReactNode }) {
  const [products, setProducts] = useState<AdminProductRecord[]>(INITIAL_PRODUCTS);
  const [categories, setCategories] = useState<AdminCategoryRecord[]>(
    SAMPLE_ADMIN_CATEGORIES
  );
  const [orders, setOrders] = useState<AdminOrderRecord[]>(SAMPLE_ADMIN_ORDERS);
  const [customers] = useState<AdminCustomerRecord[]>(SAMPLE_ADMIN_CUSTOMERS);
  const [settings, setSettings] = useState<AdminSettingsState>(DEFAULT_ADMIN_SETTINGS);

  const addProduct = (input: Omit<AdminProductRecord, 'id' | 'slug'>) => {
    const id = `prod-${Date.now()}`;
    setProducts((prev) => [{ ...input, id, slug: toSlug(input.name) || id }, ...prev]);
  };

  const updateProduct = (id: string, input: Omit<AdminProductRecord, 'id' | 'slug'>) => {
    setProducts((prev) =>
      prev.map((p) => (p.id === id ? { ...input, id, slug: toSlug(input.name) || p.slug } : p))
    );
  };

  const deleteProduct = (id: string) => {
    setProducts((prev) => prev.filter((p) => p.id !== id));
  };

  const updateStock = (id: string, nextStock: number) => {
    const clamped = Math.max(0, nextStock);
    setProducts((prev) =>
      prev.map((p) => (p.id === id ? { ...p, stock: clamped } : p))
    );
  };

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

  const updateSettings = (next: AdminSettingsState) => {
    setSettings(next);
  };

  const value = useMemo(
    () => ({
      products,
      categories,
      orders,
      customers,
      settings,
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
    [products, categories, orders, customers, settings]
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
