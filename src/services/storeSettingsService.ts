import { apiRequest, getAuthToken, isApiConfigured } from '@/lib/apiClient';

export interface StoreSettings {
  boutiqueName: string;
  storeDescription: string;
  contactEmail: string;
  contactPhone: string;
  showFeaturedCollections: boolean;
  showDiscounts: boolean;
  lowStockThreshold: number;
}

export const DEFAULT_STORE_SETTINGS: StoreSettings = {
  boutiqueName: 'V2 BOUTIQUE',
  storeDescription:
    'Timeless luxury clothing made with soft natural fabrics and careful tailoring.',
  contactEmail: '',
  contactPhone: '',
  showFeaturedCollections: true,
  showDiscounts: true,
  lowStockThreshold: 5,
};

const STORE_SETTINGS_EVENT = 'v2-store-settings-change';
let cachedStoreSettings: StoreSettings | null = null;

export function getCachedStoreSettings(): StoreSettings {
  return cachedStoreSettings ?? DEFAULT_STORE_SETTINGS;
}

export function onStoreSettingsChange(
  listener: (settings: StoreSettings) => void
): () => void {
  if (typeof window === 'undefined') return () => {};
  const handler = (event: Event) => {
    const custom = event as CustomEvent<StoreSettings>;
    if (custom.detail) {
      listener(custom.detail);
    }
  };
  window.addEventListener(STORE_SETTINGS_EVENT, handler);
  return () => window.removeEventListener(STORE_SETTINGS_EVENT, handler);
}

function emitStoreSettingsChange(settings: StoreSettings): void {
  cachedStoreSettings = settings;
  if (typeof window !== 'undefined') {
    window.dispatchEvent(
      new CustomEvent<StoreSettings>(STORE_SETTINGS_EVENT, { detail: settings })
    );
  }
}

export async function fetchStoreSettings(force = false): Promise<StoreSettings> {
  if (cachedStoreSettings && !force) {
    return cachedStoreSettings;
  }

  if (!isApiConfigured) {
    return getCachedStoreSettings();
  }

  try {
    const data = await apiRequest<StoreSettings>('/store-settings', {
      method: 'GET',
    });
    if (data) {
      const normalized: StoreSettings = {
        boutiqueName: data.boutiqueName || DEFAULT_STORE_SETTINGS.boutiqueName,
        storeDescription:
          data.storeDescription || DEFAULT_STORE_SETTINGS.storeDescription,
        contactEmail: data.contactEmail ?? '',
        contactPhone: data.contactPhone ?? '',
        showFeaturedCollections:
          data.showFeaturedCollections ??
          DEFAULT_STORE_SETTINGS.showFeaturedCollections,
        showDiscounts:
          data.showDiscounts ?? DEFAULT_STORE_SETTINGS.showDiscounts,
        lowStockThreshold:
          Number(data.lowStockThreshold) ||
          DEFAULT_STORE_SETTINGS.lowStockThreshold,
      };
      emitStoreSettingsChange(normalized);
      return normalized;
    }
  } catch {
    // Fall back to cached or default store settings when API is unreachable
  }

  return getCachedStoreSettings();
}

export async function saveStoreSettings(
  input: StoreSettings
): Promise<StoreSettings> {
  if (!isApiConfigured || !getAuthToken()) {
    emitStoreSettingsChange(input);
    return input;
  }

  const saved = await apiRequest<StoreSettings>('/admin/store-settings', {
    method: 'PUT',
    auth: true,
    body: {
      boutiqueName: input.boutiqueName.trim(),
      storeDescription: input.storeDescription.trim(),
      contactEmail: input.contactEmail.trim(),
      contactPhone: input.contactPhone.trim(),
      showFeaturedCollections: input.showFeaturedCollections,
      showDiscounts: input.showDiscounts,
      lowStockThreshold: Math.max(1, Number(input.lowStockThreshold) || 1),
    },
  });

  const normalized: StoreSettings = {
    boutiqueName: saved.boutiqueName || DEFAULT_STORE_SETTINGS.boutiqueName,
    storeDescription:
      saved.storeDescription || DEFAULT_STORE_SETTINGS.storeDescription,
    contactEmail: saved.contactEmail ?? '',
    contactPhone: saved.contactPhone ?? '',
    showFeaturedCollections:
      saved.showFeaturedCollections ?? input.showFeaturedCollections,
    showDiscounts: saved.showDiscounts ?? input.showDiscounts,
    lowStockThreshold:
      Number(saved.lowStockThreshold) || input.lowStockThreshold,
  };

  emitStoreSettingsChange(normalized);
  return normalized;
}
