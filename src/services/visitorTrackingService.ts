import { API_BASE_URL, isApiConfigured } from '@/lib/apiClient';

const VISITOR_ID_KEY = 'v2_visitor_anon_id';
const SESSION_UTM_KEY = 'v2_visitor_session_utm';
const ADMIN_FLAG_KEY = 'v2_boutique_is_admin_session';

interface SessionAttribution {
  utm_source?: string;
  utm_medium?: string;
  utm_campaign?: string;
  referrer?: string;
}

export interface TrackPageOptions {
  path: string;
  pageTitle?: string;
  isProductPage?: boolean;
  productSlug?: string;
  productName?: string;
}

function generateAnonId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `v2-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export function getAnonymousVisitorId(): string {
  if (typeof window === 'undefined') return '';
  try {
    let id = window.localStorage.getItem(VISITOR_ID_KEY);
    if (!id || id.length < 8) {
      id = generateAnonId();
      window.localStorage.setItem(VISITOR_ID_KEY, id);
    }
    return id;
  } catch {
    return generateAnonId();
  }
}

export function setAdminTrackingExclusion(isAdmin: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    if (isAdmin) {
      window.sessionStorage.setItem(ADMIN_FLAG_KEY, '1');
    } else {
      window.sessionStorage.removeItem(ADMIN_FLAG_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

function isExcludedContext(pathname: string): boolean {
  const lower = pathname.toLowerCase();
  if (
    lower.startsWith('/admin') ||
    lower.startsWith('/dev-admin') ||
    lower.startsWith('/dev-test')
  ) {
    return true;
  }
  try {
    if (window.sessionStorage.getItem(ADMIN_FLAG_KEY) === '1') {
      return true;
    }
  } catch {
    // Ignore
  }
  return false;
}

function getSessionAttribution(): SessionAttribution {
  if (typeof window === 'undefined') return {};
  try {
    const params = new URLSearchParams(window.location.search);
    const utmSource = params.get('utm_source')?.trim();
    const utmMedium = params.get('utm_medium')?.trim();
    const utmCampaign = params.get('utm_campaign')?.trim();
    const referrer = typeof document !== 'undefined' ? document.referrer : '';

    const cachedRaw = window.sessionStorage.getItem(SESSION_UTM_KEY);
    const cached: SessionAttribution = cachedRaw ? JSON.parse(cachedRaw) : {};

    const merged: SessionAttribution = {
      utm_source: utmSource || cached.utm_source,
      utm_medium: utmMedium || cached.utm_medium,
      utm_campaign: utmCampaign || cached.utm_campaign,
      referrer: cached.referrer || referrer || undefined,
    };

    window.sessionStorage.setItem(SESSION_UTM_KEY, JSON.stringify(merged));
    return merged;
  } catch {
    return {};
  }
}

let lastTrackedKey = '';
let lastTrackedAt = 0;

export function trackVisitorPageView(options: TrackPageOptions): void {
  if (typeof window === 'undefined' || !isApiConfigured) return;
  const cleanPath = options.path || window.location.pathname || '/';
  if (isExcludedContext(cleanPath)) return;

  const now = Date.now();
  const dedupeKey = `${cleanPath}|${options.productSlug || ''}`;
  if (dedupeKey === lastTrackedKey && now - lastTrackedAt < 2500) {
    return;
  }
  lastTrackedKey = dedupeKey;
  lastTrackedAt = now;

  const visitorId = getAnonymousVisitorId();
  if (!visitorId) return;

  const attr = getSessionAttribution();
  const payload = {
    visitor_id: visitorId,
    path: cleanPath,
    page_title: (options.pageTitle || (typeof document !== 'undefined' ? document.title : '')).slice(0, 180),
    referrer: attr.referrer ?? null,
    utm_source: attr.utm_source ?? null,
    utm_medium: attr.utm_medium ?? null,
    utm_campaign: attr.utm_campaign ?? null,
    is_product_page: Boolean(options.isProductPage),
    product_slug: options.productSlug ?? null,
    product_name: options.productName ?? null,
  };

  void fetch(`${API_BASE_URL}/analytics/track`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify(payload),
    keepalive: true,
  }).catch(() => {
    // Analytics must never block or throw into storefront UI
  });
}

export function sendVisitorHeartbeat(pathname: string): void {
  if (typeof window === 'undefined' || !isApiConfigured) return;
  if (typeof document !== 'undefined' && document.visibilityState !== 'visible') return;
  if (isExcludedContext(pathname)) return;

  const visitorId = getAnonymousVisitorId();
  if (!visitorId) return;

  void fetch(`${API_BASE_URL}/analytics/heartbeat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({ visitor_id: visitorId, path: pathname }),
    keepalive: true,
  }).catch(() => {
    // Silent failure
  });
}
