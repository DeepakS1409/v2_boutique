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
import { apiRequest, getAuthToken, isApiConfigured } from '@/lib/apiClient';

const LEGACY_WISHLIST_STORAGE_KEY = 'v2_boutique_wishlist_v1';

interface WishlistContextValue {
  wishlistIds: string[];
  wishlistCount: number;
  loading: boolean;
  isWishlisted: (productId: string) => boolean;
  toggleWishlist: (productId: string) => boolean;
  removeFromWishlist: (productId: string) => void;
  clearWishlist: () => void;
}

const WishlistContext = createContext<WishlistContextValue | undefined>(undefined);

function clearLegacyWishlist(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(LEGACY_WISHLIST_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

export function WishlistProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [wishlistIds, setWishlistIds] = useState<string[]>([]);
  const [loading, setLoading] = useState<boolean>(false);

  const userId = user?.id ?? null;

  useEffect(() => {
    clearLegacyWishlist();
    // Always clear previous customer's in-memory wishlist immediately on logout or account switch
    setWishlistIds([]);

    if (!userId || !isApiConfigured || !getAuthToken()) {
      setLoading(false);
      return;
    }

    let active = true;
    setLoading(true);
    apiRequest<string[]>('/wishlist', { method: 'GET', auth: true })
      .then((ids) => {
        if (!active) return;
        setWishlistIds(Array.isArray(ids) ? ids : []);
      })
      .catch(() => {
        if (active) setWishlistIds([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [userId]);

  const isWishlisted = useCallback(
    (productId: string) => Boolean(userId && wishlistIds.includes(productId)),
    [userId, wishlistIds]
  );

  const toggleWishlist = useCallback(
    (productId: string): boolean => {
      if (!userId || !isApiConfigured || !getAuthToken()) {
        return false;
      }

      const currentlySaved = wishlistIds.includes(productId);
      setWishlistIds((prev) =>
        currentlySaved
          ? prev.filter((id) => id !== productId)
          : prev.includes(productId)
            ? prev
            : [productId, ...prev]
      );

      if (currentlySaved) {
        void apiRequest<string[]>(`/wishlist/${encodeURIComponent(productId)}`, {
          method: 'DELETE',
          auth: true,
        })
          .then((serverIds) => {
            if (Array.isArray(serverIds)) setWishlistIds(serverIds);
          })
          .catch(() => {});
      } else {
        void apiRequest<string[]>('/wishlist', {
          method: 'POST',
          auth: true,
          body: { productId },
        })
          .then((serverIds) => {
            if (Array.isArray(serverIds)) setWishlistIds(serverIds);
          })
          .catch(() => {});
      }

      return true;
    },
    [userId, wishlistIds]
  );

  const removeFromWishlist = useCallback(
    (productId: string) => {
      if (!userId || !isApiConfigured || !getAuthToken()) return;
      setWishlistIds((prev) => prev.filter((id) => id !== productId));
      void apiRequest<string[]>(`/wishlist/${encodeURIComponent(productId)}`, {
        method: 'DELETE',
        auth: true,
      }).catch(() => {});
    },
    [userId]
  );

  const clearWishlist = useCallback(() => {
    setWishlistIds([]);
    if (userId && isApiConfigured && getAuthToken()) {
      void apiRequest('/wishlist', { method: 'DELETE', auth: true }).catch(() => {});
    }
  }, [userId]);

  const value = useMemo<WishlistContextValue>(
    () => ({
      wishlistIds: userId ? wishlistIds : [],
      wishlistCount: userId ? wishlistIds.length : 0,
      loading,
      isWishlisted,
      toggleWishlist,
      removeFromWishlist,
      clearWishlist,
    }),
    [
      userId,
      wishlistIds,
      loading,
      isWishlisted,
      toggleWishlist,
      removeFromWishlist,
      clearWishlist,
    ]
  );

  return (
    <WishlistContext.Provider value={value}>
      {children}
    </WishlistContext.Provider>
  );
}

export function useWishlist(): WishlistContextValue {
  const ctx = useContext(WishlistContext);
  if (!ctx) {
    throw new Error('useWishlist must be used within a WishlistProvider.');
  }
  return ctx;
}
