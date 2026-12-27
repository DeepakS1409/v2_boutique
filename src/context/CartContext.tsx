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
import { apiRequest, isApiConfigured } from '@/lib/apiClient';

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
  addItem: (item: AddCartItemInput) => void;
  updateQuantity: (key: string, quantity: number) => void;
  removeItem: (key: string) => void;
  clearCart: () => void;
  mergeGuestCart: () => Promise<void>;
  dismissGuestMerge: () => void;
}

const STORAGE_KEY = 'v2_boutique_cart_v1';

const CartContext = createContext<CartContextValue | null>(null);

function makeVariantKey(productId: string, size: string, colour: string): string {
  return `${productId}__${size}__${colour}`;
}

function readStoredCart(): CartItem[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeStoredCart(items: CartItem[]) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  } catch {
    // Ignore storage quota errors
  }
}

export function CartProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [items, setItems] = useState<CartItem[]>(readStoredCart);
  const [pendingGuestItems, setPendingGuestItems] = useState<CartItem[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);

  useEffect(() => {
    if (!user) {
      writeStoredCart(items);
    }
  }, [items, user]);

  useEffect(() => {
    if (!user || !isApiConfigured) {
      setPendingGuestItems([]);
      return;
    }

    let active = true;
    const syncAccountCart = async () => {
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

        const guestItems = readStoredCart();
        if (guestItems.length > 0 && dbItems.length === 0) {
          await apiRequest('/cart/merge', {
            method: 'POST',
            auth: true,
            body: { items: guestItems },
          });
          if (active) {
            setItems(guestItems);
            writeStoredCart([]);
          }
        } else if (guestItems.length > 0 && dbItems.length > 0) {
          if (active) {
            setItems(dbItems);
            setPendingGuestItems(guestItems);
          }
        } else if (active) {
          setItems(dbItems);
        }
      } catch {
        // Keep local state if backend cart endpoint is not yet populated
      }
    };

    void syncAccountCart();
    return () => {
      active = false;
    };
  }, [user]);

  const openCart = useCallback(() => setIsCartOpen(true), []);
  const closeCart = useCallback(() => setIsCartOpen(false), []);

  const addItem = useCallback(
    (input: AddCartItemInput) => {
      const key = makeVariantKey(input.productId, input.size, input.colour);
      setItems((prev) => {
        const existing = prev.find((entry) => entry.key === key);
        const nextQty = existing
          ? Math.min(10, existing.quantity + input.quantity)
          : Math.min(10, input.quantity);

        if (user && isApiConfigured) {
          void apiRequest('/cart/items', {
            method: 'PUT',
            auth: true,
            body: { ...input, quantity: nextQty },
          }).catch(() => {});
        }

        if (existing) {
          return prev.map((entry) =>
            entry.key === key ? { ...entry, quantity: nextQty } : entry
          );
        }
        return [...prev, { ...input, key, quantity: nextQty }];
      });
    },
    [user]
  );

  const updateQuantity = useCallback(
    (key: string, quantity: number) => {
      const clamped = Math.max(0, Math.min(10, quantity));
      setItems((prev) => {
        const target = prev.find((entry) => entry.key === key);
        if (target && user && isApiConfigured) {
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
    [user]
  );

  const removeItem = useCallback(
    (key: string) => {
      updateQuantity(key, 0);
    },
    [updateQuantity]
  );

  const clearCart = useCallback(() => {
    setItems([]);
    if (user && isApiConfigured) {
      void apiRequest('/cart', { method: 'DELETE', auth: true }).catch(() => {});
    } else {
      writeStoredCart([]);
    }
  }, [user]);

  const mergeGuestCart = useCallback(async () => {
    if (!user || !isApiConfigured || pendingGuestItems.length === 0) return;

    const mergedMap = new Map<string, CartItem>();
    for (const item of items) {
      mergedMap.set(item.key, item);
    }
    for (const guest of pendingGuestItems) {
      const existing = mergedMap.get(guest.key);
      if (existing) {
        mergedMap.set(guest.key, {
          ...existing,
          quantity: Math.min(10, existing.quantity + guest.quantity),
        });
      } else {
        mergedMap.set(guest.key, guest);
      }
    }

    const merged = Array.from(mergedMap.values());
    await apiRequest('/cart/merge', {
      method: 'POST',
      auth: true,
      body: { items: merged },
    }).catch(() => {});

    setItems(merged);
    setPendingGuestItems([]);
    writeStoredCart([]);
  }, [user, items, pendingGuestItems]);

  const dismissGuestMerge = useCallback(() => {
    setPendingGuestItems([]);
    writeStoredCart([]);
  }, []);

  const totalItems = useMemo(
    () => items.reduce((sum, item) => sum + item.quantity, 0),
    [items]
  );

  const subtotal = useMemo(
    () => items.reduce((sum, item) => sum + item.price * item.quantity, 0),
    [items]
  );

  const value = useMemo<CartContextValue>(
    () => ({
      items,
      totalItems,
      subtotal,
      isCartOpen,
      pendingGuestMergeCount: pendingGuestItems.length,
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
      items,
      totalItems,
      subtotal,
      isCartOpen,
      pendingGuestItems.length,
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
