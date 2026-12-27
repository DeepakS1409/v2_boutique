import { lazy, type ComponentType } from 'react';

const CHUNK_RELOAD_KEY = 'v2_chunk_reload_at';
const RELOAD_COOLDOWN_MS = 10_000;

function isChunkLoadError(error: unknown): boolean {
  if (!(error instanceof Error)) return false;
  const msg = error.message.toLowerCase();
  return (
    msg.includes('failed to fetch dynamically imported module') ||
    msg.includes('importing a module script failed') ||
    msg.includes('chunkloaderror') ||
    msg.includes('loading chunk')
  );
}

/**
 * Wraps React.lazy with a single-shot page reload on stale deployment chunk errors,
 * preventing infinite reload loops via a 10s cooldown in sessionStorage.
 */
export function lazyWithRetry<T extends ComponentType<unknown>>(
  importer: () => Promise<{ default: T }>
) {
  return lazy(async () => {
    try {
      return await importer();
    } catch (error) {
      if (typeof window !== 'undefined' && isChunkLoadError(error)) {
        const lastReload = Number(
          window.sessionStorage.getItem(CHUNK_RELOAD_KEY) || '0'
        );
        const now = Date.now();

        if (now - lastReload > RELOAD_COOLDOWN_MS) {
          window.sessionStorage.setItem(CHUNK_RELOAD_KEY, String(now));
          window.location.reload();
          // Keep promise pending while browser navigates/reloads
          return new Promise<{ default: T }>(() => {});
        }
      }

      throw error;
    }
  });
}
