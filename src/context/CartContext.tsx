import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { useAuth } from '@/context/AuthContext';
import { ALL_PRODUCTS } from '@/data/products';
import { apiRequest, getAuthToken, isApiConfigured } from '@/lib/apiClient';

export interface CartItem {
  key: string;
  productId: string;
  slug: string;
  name: string;
  price: number;
  image: string;
  size: string;
  colour: string;
  quantity: number;
}

export type AddCartItemInput = Omit<CartItem, 'key'>;

interface CartContextValue {
  items: CartItem[];
  totalItems: number;
  subtotal: number;
  isCartOpen: boolean;
  pendingGuestMergeCount: number;
  openCart: () => void;
  closeCart: () => void;
  addItem: (item: AddCartItemInput) => boolean;
  updateQuantity: (key: string, quantity: number) => void;
  removeItem: (key: string) => void;
  clearCart: () => void;
  mergeGuestCart: () => Promise<void>;
  dismissGuestMerge: () => void;
}

const LEGACY_STORAGE_KEY = 'v2_boutique_cart_v1';

const CartContext = createContext<CartContextValue | null>(null);

function makeVariantKey(productId: string, size: string, colour: string): string {
  return `${productId}__${size}__${colour}`;
}

function clearLegacyStoredCart(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(LEGACY_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

export function CartProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [items, setItems] = useState<CartItem[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);

  const userId = user?.id ?? null;

  useEffect(() => {
    clearLegacyStoredCart();
    // Always clear previous customer's in-memory cart immediately on logout or account switch
    setItems([]);
    setIsCartOpen(false);

    if (!userId || !isApiConfigured || !getAuthToken()) {
      return;
    }

    let active = true;
    const fetchCustomerCart = async () => {
      try {
        const data = await apiRequest<
          {
            productId: string;
            slug: string;
            name: string;
            price?: number | null;
            image?: string;
            size: string;
            colour: string;
            quantity: number;
          }[]
        >('/cart', { method: 'GET', auth: true });

        if (!active) return;

        const dbItems: CartItem[] = (data ?? []).map((row) => {
          const matched = ALL_PRODUCTS.find(
            (p) => p.id === row.productId || p.slug === row.slug
          );
          return {
            key: makeVariantKey(row.productId, row.size, row.colour),
            productId: row.productId,
            slug: row.slug,
            name: row.name,
            price: row.price ?? matched?.price ?? 0,
            image: row.image || matched?.images[0] || '',
            size: row.size,
            colour: row.colour,
            quantity: row.quantity,
          };
        });

        setItems(dbItems);
      } catch {
        if (active) setItems([]);
      }
    };

    void fetchCustomerCart();
    return () => {
      active = false;
    };
  }, [userId]);

  const openCart = useCallback(() => {
    if (!userId) return;
    setIsCartOpen(true);
  }, [userId]);

  const closeCart = useCallback(() => setIsCartOpen(false), []);

  const addItem = useCallback(
    (input: AddCartItemInput): boolean => {
      if (!userId || !isApiConfigured || !getAuthToken()) {
        return false;
      }

      const key = makeVariantKey(input.productId, input.size, input.colour);
      setItems((prev) => {
        const existing = prev.find((entry) => entry.key === key);
        const nextQty = existing
          ? Math.min(10, existing.quantity + input.quantity)
          : Math.min(10, input.quantity);

        void apiRequest('/cart/items', {
          method: 'PUT',
          auth: true,
          body: {
            productId: input.productId,
            slug: input.slug,
            name: input.name,
            size: input.size,
            colour: input.colour,
            quantity: nextQty,
          },
        }).catch(() => {});

        if (existing) {
          return prev.map((entry) =>
            entry.key === key ? { ...entry, quantity: nextQty } : entry
          );
        }
        return [...prev, { ...input, key, quantity: nextQty }];
      });

      return true;
    },
    [userId]
  );

  const updateQuantity = useCallback(
    (key: string, quantity: number) => {
      if (!userId || !isApiConfigured || !getAuthToken()) return;

      const clamped = Math.max(0, Math.min(10, quantity));
      setItems((prev) => {
        const target = prev.find((entry) => entry.key === key);
        if (target) {
          if (clamped === 0) {
            void apiRequest('/cart/items', {
              method: 'DELETE',
              auth: true,
              body: {
                productId: target.productId,
                size: target.size,
                colour: target.colour,
              },
            }).catch(() => {});
          } else {
            void apiRequest('/cart/items', {
              method: 'PUT',
              auth: true,
              body: {
                productId: target.productId,
                slug: target.slug,
                name: target.name,
                size: target.size,
                colour: target.colour,
                quantity: clamped,
              },
            }).catch(() => {});
          }
        }

        if (clamped === 0) {
          return prev.filter((entry) => entry.key !== key);
        }
        return prev.map((entry) =>
          entry.key === key ? { ...entry, quantity: clamped } : entry
        );
      });
    },
    [userId]
  );

  const removeItem = useCallback(
    (key: string) => {
      updateQuantity(key, 0);
    },
    [updateQuantity]
  );

  const clearCart = useCallback(() => {
    setItems([]);
    if (userId && isApiConfigured && getAuthToken()) {
      void apiRequest('/cart', { method: 'DELETE', auth: true }).catch(() => {});
    }
  }, [userId]);

  const mergeGuestCart = useCallback(async () => {}, []);
  const dismissGuestMerge = useCallback(() => {}, []);

  const totalItems = useMemo(
    () => (userId ? items.reduce((sum, item) => sum + item.quantity, 0) : 0),
    [userId, items]
  );

  const subtotal = useMemo(
    () => (userId ? items.reduce((sum, item) => sum + item.price * item.quantity, 0) : 0),
    [userId, items]
  );

  const value = useMemo<CartContextValue>(
    () => ({
      items: userId ? items : [],
      totalItems,
      subtotal,
      isCartOpen: Boolean(userId && isCartOpen),
      pendingGuestMergeCount: 0,
      openCart,
      closeCart,
      addItem,
      updateQuantity,
      removeItem,
      clearCart,
      mergeGuestCart,
      dismissGuestMerge,
    }),
    [
      userId,
      items,
      totalItems,
      subtotal,
      isCartOpen,
      openCart,
      closeCart,
      addItem,
      updateQuantity,
      removeItem,
      clearCart,
      mergeGuestCart,
      dismissGuestMerge,
    ]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error('useCart must be used within a CartProvider.');
  }
  return ctx;
}
