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
import { isSupabaseConfigured, supabase } from '@/lib/supabase';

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

  // Persist guest cart in localStorage when logged out
  useEffect(() => {
    if (!user) {
      writeStoredCart(items);
    }
  }, [items, user]);

  // Sync with customer_cart_items when user logs in (and Supabase is configured)
  useEffect(() => {
    if (!user || !isSupabaseConfigured || !supabase) {
      setPendingGuestItems([]);
      return;
    }

    let active = true;
    const syncAccountCart = async () => {
      const client = supabase;
      if (!client) return;

      const { data, error } = await client
        .from('customer_cart_items')
        .select('product_id, slug, name, size, colour, quantity');

      if (!active || error) return;

      const dbItems: CartItem[] = (data ?? []).map((row) => {
        const matched = ALL_PRODUCTS.find((p) => p.id === row.product_id || p.slug === row.slug);
        return {
          key: makeVariantKey(row.product_id, row.size, row.colour),
          productId: row.product_id,
          slug: row.slug,
          name: row.name,
          price: matched?.price ?? 0,
          image: matched?.images[0] ?? '',
          size: row.size,
          colour: row.colour,
          quantity: row.quantity,
        };
      });

      const guestItems = readStoredCart();
      if (guestItems.length > 0 && dbItems.length === 0) {
        // Automatically carry guest cart into empty account cart
        await client.from('customer_cart_items').upsert(
          guestItems.map((g) => ({
            user_id: user.id,
            product_id: g.productId,
            slug: g.slug,
            name: g.name,
            size: g.size,
            colour: g.colour,
            quantity: g.quantity,
          })),
          { onConflict: 'user_id,product_id,size,colour' }
        );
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

        if (user && isSupabaseConfigured && supabase) {
          void supabase.from('customer_cart_items').upsert(
            {
              user_id: user.id,
              product_id: input.productId,
              slug: input.slug,
              name: input.name,
              size: input.size,
              colour: input.colour,
              quantity: nextQty,
            },
            { onConflict: 'user_id,product_id,size,colour' }
          );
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
      setItems((prev) => {
        const target = prev.find((e) => e.key === key);
        if (quantity <= 0) {
          if (target && user && isSupabaseConfigured && supabase) {
            void supabase
              .from('customer_cart_items')
              .delete()
              .eq('user_id', user.id)
              .eq('product_id', target.productId)
              .eq('size', target.size)
              .eq('colour', target.colour);
          }
          return prev.filter((entry) => entry.key !== key);
        }

        const clamped = Math.min(10, quantity);
        if (target && user && isSupabaseConfigured && supabase) {
          void supabase
            .from('customer_cart_items')
            .update({ quantity: clamped })
            .eq('user_id', user.id)
            .eq('product_id', target.productId)
            .eq('size', target.size)
            .eq('colour', target.colour);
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
      setItems((prev) => {
        const target = prev.find((e) => e.key === key);
        if (target && user && isSupabaseConfigured && supabase) {
          void supabase
            .from('customer_cart_items')
            .delete()
            .eq('user_id', user.id)
            .eq('product_id', target.productId)
            .eq('size', target.size)
            .eq('colour', target.colour);
        }
        return prev.filter((entry) => entry.key !== key);
      });
    },
    [user]
  );

  const clearCart = useCallback(() => {
    setItems([]);
    if (user && isSupabaseConfigured && supabase) {
      void supabase.from('customer_cart_items').delete().eq('user_id', user.id);
    } else {
      writeStoredCart([]);
    }
  }, [user]);

  const mergeGuestCart = useCallback(async () => {
    if (pendingGuestItems.length === 0) return;
    const mergedMap = new Map<string, CartItem>();
    for (const item of items) mergedMap.set(item.key, item);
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
    setItems(merged);
    setPendingGuestItems([]);
    writeStoredCart([]);

    if (user && isSupabaseConfigured && supabase) {
      await supabase.from('customer_cart_items').upsert(
        merged.map((m) => ({
          user_id: user.id,
          product_id: m.productId,
          slug: m.slug,
          name: m.name,
          size: m.size,
          colour: m.colour,
          quantity: m.quantity,
        })),
        { onConflict: 'user_id,product_id,size,colour' }
      );
    }
  }, [items, pendingGuestItems, user]);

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

  const value = useMemo(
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
    throw new Error('useCart must be used within a CartProvider');
  }
  return ctx;
}
