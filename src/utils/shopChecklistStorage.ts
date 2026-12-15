import { safeStorageGetJson, safeStorageSetJson } from './safeStorage';

export const SHOP_CHECKLIST_STORAGE_KEY = 'formmet.shopChecklists.v1';

export type ShopChecklistMap = Record<string, boolean>;

export function loadShopChecklists(): ShopChecklistMap {
  const parsed = safeStorageGetJson<ShopChecklistMap>(SHOP_CHECKLIST_STORAGE_KEY);
  return parsed && typeof parsed === 'object' ? parsed : {};
}

export function saveShopChecklists(map: ShopChecklistMap): void {
  safeStorageSetJson(SHOP_CHECKLIST_STORAGE_KEY, map, 'shop checklists');
}

export function makeChecklistKey(scope: string, itemId: string | number): string {
  return `${scope}::${String(itemId)}`;
}

export function countCheckedInScope(map: ShopChecklistMap, scope: string, ids: Array<string | number>): number {
  let count = 0;
  for (const id of ids) {
    if (map[makeChecklistKey(scope, id)]) count++;
  }
  return count;
}

export function clearChecklistScope(map: ShopChecklistMap, scope: string): ShopChecklistMap {
  const prefix = `${scope}::`;
  const next: ShopChecklistMap = {};
  for (const [k, v] of Object.entries(map)) {
    if (!k.startsWith(prefix)) {
      next[k] = v;
    }
  }
  return next;
}
