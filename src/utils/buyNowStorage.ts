import type { CartItem } from '@/context/CartContext';

const BUY_NOW_STORAGE_KEY = 'v2_boutique_buy_now_v1';

export type BuyNowCheckoutItem = CartItem;

export function saveBuyNowItem(item: Omit<BuyNowCheckoutItem, 'key'>): void {
  if (typeof window === 'undefined') return;
  const payload: BuyNowCheckoutItem = {
    ...item,
    key: `buy_now__${item.productId}__${item.size}__${item.colour}`,
  };
  try {
    window.sessionStorage.setItem(BUY_NOW_STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage errors
  }
}

export function readBuyNowItem(): BuyNowCheckoutItem | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.sessionStorage.getItem(BUY_NOW_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as BuyNowCheckoutItem | null;
    if (!parsed || typeof parsed.productId !== 'string') return null;
    return parsed;
  } catch {
    return null;
  }
}

export function clearBuyNowItem(): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.removeItem(BUY_NOW_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}
