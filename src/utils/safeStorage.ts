export interface SafeStorageWriteResult {
  ok: boolean;
  error?: string;
  quotaExceeded?: boolean;
}

export function isStorageQuotaError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const e = err as { name?: string; code?: number };
  return (
    e.name === 'QuotaExceededError' ||
    e.name === 'NS_ERROR_DOM_QUOTA_REACHED' ||
    e.code === 22 ||
    e.code === 1014
  );
}

export function notifyStorageWarning(detail: {
  level: 'warning' | 'error';
  message: string;
}): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent('formmet:storage-warning', { detail }));
}

export function safeStorageGet(key: string): string | null {
  if (typeof window === 'undefined' || !window.localStorage) return null;
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function safeStorageSet(
  key: string,
  value: string,
  label = 'workspace data'
): SafeStorageWriteResult {
  if (typeof window === 'undefined' || !window.localStorage) {
    return { ok: false, error: 'Browser storage unavailable.' };
  }
  try {
    window.localStorage.setItem(key, value);
    return { ok: true };
  } catch (err) {
    const quotaExceeded = isStorageQuotaError(err);
    const message = quotaExceeded
      ? `Browser storage is full while saving ${label}. Export your build as a .formmet.json file so changes are not lost.`
      : `Unable to save ${label} to browser storage.`;
    notifyStorageWarning({ level: 'error', message });
    return { ok: false, error: message, quotaExceeded };
  }
}

export function safeStorageGetJson<T>(key: string): T | null {
  const raw = safeStorageGet(key);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export function safeStorageSetJson(
  key: string,
  value: unknown,
  label = 'workspace data'
): SafeStorageWriteResult {
  try {
    return safeStorageSet(key, JSON.stringify(value), label);
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : `Unable to serialize ${label}.`,
    };
  }
}
