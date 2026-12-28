import { safeStorageSetJson } from './safeStorage';

export const PINNED_TOOLS_KEY = 'formmet.pinnedTools.v1';
export const RECENT_TOOLS_KEY = 'formmet.recentTools.v1';
export const NAV_PREFS_EVENT = 'formmet:nav-prefs-updated';
export const MAX_RECENT_TOOLS = 8;

export interface RecentToolEntry {
  id: string;
  timestamp: number;
}

export function togglePinnedToolInList(pinned: string[], id: string): string[] {
  const cleanId = id.trim();
  if (!cleanId) return pinned;
  if (pinned.includes(cleanId)) {
    return pinned.filter((item) => item !== cleanId);
  }
  return [cleanId, ...pinned];
}

export function recordRecentToolInList(
  recents: RecentToolEntry[],
  id: string,
  timestamp = Date.now(),
  maxItems = MAX_RECENT_TOOLS
): RecentToolEntry[] {
  const cleanId = id.trim();
  if (!cleanId) return recents;
  const deduped = recents.filter((entry) => entry.id !== cleanId);
  return [{ id: cleanId, timestamp }, ...deduped].slice(0, Math.max(1, maxItems));
}

export function loadPinnedToolIds(): string[] {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return [];
    const raw = window.localStorage.getItem(PINNED_TOOLS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((v): v is string => typeof v === 'string' && v.trim().length > 0);
  } catch {
    return [];
  }
}

export function savePinnedToolIds(ids: string[]): void {
  if (typeof window === 'undefined') return;
  safeStorageSetJson(PINNED_TOOLS_KEY, ids, 'pinned tools');
  window.dispatchEvent(new Event(NAV_PREFS_EVENT));
}

export function togglePinnedToolId(id: string): string[] {
  const next = togglePinnedToolInList(loadPinnedToolIds(), id);
  savePinnedToolIds(next);
  return next;
}

export function loadRecentTools(): RecentToolEntry[] {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return [];
    const raw = window.localStorage.getItem(RECENT_TOOLS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (v): v is RecentToolEntry =>
          Boolean(v) &&
          typeof v === 'object' &&
          typeof v.id === 'string' &&
          v.id.trim().length > 0 &&
          typeof v.timestamp === 'number'
      )
      .slice(0, MAX_RECENT_TOOLS);
  } catch {
    return [];
  }
}

export function recordRecentToolId(id: string): RecentToolEntry[] {
  const next = recordRecentToolInList(loadRecentTools(), id);
  if (typeof window !== 'undefined') {
    safeStorageSetJson(RECENT_TOOLS_KEY, next, 'recent tools');
    window.dispatchEvent(new Event(NAV_PREFS_EVENT));
  }
  return next;
}

export function clearRecentTools(): void {
  if (typeof window === 'undefined') return;
  safeStorageSetJson(RECENT_TOOLS_KEY, [], 'recent tools');
  window.dispatchEvent(new Event(NAV_PREFS_EVENT));
}
