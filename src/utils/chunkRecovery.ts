const CHUNK_RELOAD_KEY = 'formmet.chunk_reload_at';
const CHUNK_RELOAD_COOLDOWN_MS = 15_000;

export function isChunkLoadError(error: unknown): boolean {
  const message =
    error instanceof Error
      ? error.message
      : typeof error === 'string'
        ? error
        : '';
  return /failed to fetch dynamically imported module|importing a module script failed|error loading dynamically imported module|loading chunk|loading css chunk|unable to preload css/i.test(
    message
  );
}

export async function clearStaleAppCaches(): Promise<void> {
  if (typeof window === 'undefined') return;
  try {
    if ('caches' in window) {
      const keys = await window.caches.keys();
      await Promise.all(
        keys
          .filter((k) => /formmetal|workbox|precache/i.test(k))
          .map((k) => window.caches.delete(k))
      );
    }
  } catch {
    // Best-effort cache cleanup
  }
}

export async function unregisterStaleServiceWorkers(): Promise<void> {
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return;
  try {
    const regs = await navigator.serviceWorker.getRegistrations();
    await Promise.all(regs.map((r) => r.unregister()));
  } catch {
    // Best-effort SW cleanup
  }
}

/**
 * Automatically recovers from stale Vite hashed dynamic-import chunks (e.g. after a rebuild/deploy)
 * by clearing stale caches and reloading once within a 15-second cooldown guard.
 * Returns true if a reload was initiated.
 */
export function attemptChunkErrorRecovery(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const now = Date.now();
    const last = Number(window.sessionStorage.getItem(CHUNK_RELOAD_KEY) || '0');
    if (Number.isFinite(last) && now - last < CHUNK_RELOAD_COOLDOWN_MS) {
      return false;
    }
    window.sessionStorage.setItem(CHUNK_RELOAD_KEY, String(now));
  } catch {
    // Proceed even if sessionStorage is unavailable
  }

  void clearStaleAppCaches().finally(() => {
    window.location.reload();
  });
  return true;
}

export async function forceCleanReload(): Promise<void> {
  if (typeof window === 'undefined') return;
  await Promise.all([clearStaleAppCaches(), unregisterStaleServiceWorkers()]);
  window.location.reload();
}
