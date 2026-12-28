import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Car, Clock, Search, Star, X, Zap } from 'lucide-react';
import {
  QUICK_SEARCH_ITEMS,
  QuickSearchTarget,
} from '../data/quickSearchItems';
import {
  loadPinnedToolIds,
  loadRecentTools,
  NAV_PREFS_EVENT,
  recordRecentToolId,
  togglePinnedToolId,
} from '../utils/toolNavigationStorage';

export { QUICK_SEARCH_ITEMS };
export type { QuickSearchTarget };

interface QuickSearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectTarget: (target: QuickSearchTarget) => void;
  activeCarName: string;
}

interface GroupedSection {
  key: string;
  label: string;
  items: QuickSearchTarget[];
}

const ITEM_BY_ID = new Map<string, QuickSearchTarget>(
  QUICK_SEARCH_ITEMS.map((item) => [item.id, item])
);

const QUICK_ACTION_IDS = [
  'act-car-overview',
  'act-cage-cut-pdf',
  'act-export-hub',
  'act-car',
  'act-proj',
  'act-toggle-units',
];

export const QuickSearchModal: React.FC<QuickSearchModalProps> = ({
  isOpen,
  onClose,
  onSelectTarget,
  activeCarName,
}) => {
  const [query, setQuery] = useState('');
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [pinnedIds, setPinnedIds] = useState<string[]>(() => loadPinnedToolIds());
  const [recentIds, setRecentIds] = useState<string[]>(() =>
    loadRecentTools().map((r) => r.id)
  );
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const syncPrefs = () => {
      setPinnedIds(loadPinnedToolIds());
      setRecentIds(loadRecentTools().map((r) => r.id));
    };
    window.addEventListener(NAV_PREFS_EVENT, syncPrefs);
    return () => window.removeEventListener(NAV_PREFS_EVENT, syncPrefs);
  }, []);

  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setSelectedIdx(0);
      setPinnedIds(loadPinnedToolIds());
      setRecentIds(loadRecentTools().map((r) => r.id));
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [isOpen]);

  const sections = useMemo<GroupedSection[]>(() => {
    const q = query.trim().toLowerCase();
    if (q) {
      const terms = q.split(/\s+/);
      const matches = QUICK_SEARCH_ITEMS.filter((item) => {
        const hay = `${item.title} ${item.category} ${item.keywords}`.toLowerCase();
        return terms.every((t) => hay.includes(t));
      });
      // Boost pinned items to the top of matching search results
      const pinnedSet = new Set(pinnedIds);
      const sorted = [...matches].sort((a, b) => {
        const ap = pinnedSet.has(a.id) ? 0 : 1;
        const bp = pinnedSet.has(b.id) ? 0 : 1;
        return ap - bp;
      });
      return sorted.length > 0
        ? [{ key: 'results', label: `Matches (${sorted.length})`, items: sorted }]
        : [];
    }

    const out: GroupedSection[] = [];
    const pinnedItems = pinnedIds
      .map((id) => ITEM_BY_ID.get(id))
      .filter((item): item is QuickSearchTarget => Boolean(item));
    if (pinnedItems.length > 0) {
      out.push({ key: 'pinned', label: 'Pinned Favorites', items: pinnedItems });
    }

    const pinnedSet = new Set(pinnedIds);
    const recentItems = recentIds
      .filter((id) => !pinnedSet.has(id))
      .map((id) => ITEM_BY_ID.get(id))
      .filter((item): item is QuickSearchTarget => Boolean(item))
      .slice(0, 6);
    if (recentItems.length > 0) {
      out.push({ key: 'recent', label: 'Recently Used', items: recentItems });
    }

    const quickActions = QUICK_ACTION_IDS.map((id) => ITEM_BY_ID.get(id)).filter(
      (item): item is QuickSearchTarget => Boolean(item)
    );
    out.push({ key: 'actions', label: 'Quick Workshop Actions', items: quickActions });

    if (pinnedItems.length === 0 && recentItems.length === 0) {
      const popular = QUICK_SEARCH_ITEMS.filter(
        (item) => !item.action && item.category === 'Workspace'
      ).slice(0, 8);
      out.push({ key: 'workspaces', label: 'Core Workspaces', items: popular });
    }

    return out;
  }, [query, pinnedIds, recentIds]);

  const flatItems = useMemo(
    () => sections.flatMap((section) => section.items),
    [sections]
  );

  useEffect(() => {
    setSelectedIdx(0);
  }, [query]);

  if (!isOpen) return null;

  const pinnedSet = new Set(pinnedIds);

  const pickItem = (item: QuickSearchTarget) => {
    if (!item.action) {
      recordRecentToolId(item.id);
    }
    onSelectTarget(item);
    onClose();
  };

  const handleTogglePin = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    setPinnedIds(togglePinnedToolId(id));
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIdx((i) => Math.min(Math.max(0, flatItems.length - 1), i + 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIdx((i) => Math.max(0, i - 1));
    } else if (e.key === 'Enter' && flatItems[selectedIdx]) {
      e.preventDefault();
      pickItem(flatItems[selectedIdx]);
    } else if (e.key === 'Escape') {
      onClose();
    }
  };

  let runningIdx = -1;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-slate-900/55 pt-12 sm:pt-16 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Quick Search FormMetal"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl bg-white border border-slate-200 rounded-lg shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2.5 px-4 py-3 border-b border-slate-200">
          <Search className="w-4 h-4 text-slate-400 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder='Jump to any tool, ref, or action… e.g. "brake bias", "cut sheet", "escort", "lathe"'
            className="flex-1 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                inputRef.current?.focus();
              }}
              aria-label="Clear query"
              className="p-1 text-slate-400 hover:text-slate-700 rounded cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Quick Search"
            className="p-1 text-slate-400 hover:text-slate-700 rounded cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-[430px] overflow-y-auto">
          {flatItems.length === 0 ? (
            <div className="p-6 text-center text-xs text-slate-500">
              No matching fabrication tool, reference, or action for &ldquo;{query}&rdquo;.
            </div>
          ) : (
            sections.map((section) => (
              <div key={section.key} className="border-b border-slate-100 last:border-b-0">
                <div className="px-4 py-1.5 bg-slate-50 border-b border-slate-100 flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-wider text-slate-500">
                  {section.key === 'pinned' && <Star className="w-3 h-3 text-amber-500 fill-amber-400" />}
                  {section.key === 'recent' && <Clock className="w-3 h-3 text-slate-400" />}
                  {section.key === 'actions' && <Zap className="w-3 h-3 text-blue-600" />}
                  <span>{section.label}</span>
                </div>
                <div className="divide-y divide-slate-100">
                  {section.items.map((item) => {
                    runningIdx += 1;
                    const idx = runningIdx;
                    const active = idx === selectedIdx;
                    const isPinned = pinnedSet.has(item.id);
                    return (
                      <div
                        key={`${section.key}-${item.id}`}
                        onMouseEnter={() => setSelectedIdx(idx)}
                        onClick={() => pickItem(item)}
                        role="button"
                        tabIndex={-1}
                        className={`w-full text-left px-4 py-2.5 flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                          active
                            ? 'bg-blue-50 text-blue-900'
                            : 'bg-white text-slate-800 hover:bg-slate-50'
                        }`}
                      >
                        <div className="min-w-0 flex-1">
                          <div className="text-xs sm:text-sm font-semibold truncate flex items-center gap-2">
                            {(item.action === 'open-car-profile' ||
                              item.action === 'open-car-overview') && (
                              <Car className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                            )}
                            <span className="truncate">{item.title}</span>
                            {(item.action === 'open-car-profile' ||
                              item.action === 'open-car-overview') && (
                              <span className="text-[11px] font-mono text-slate-500 shrink-0">
                                · {activeCarName}
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-slate-500 truncate">
                            {item.category}
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          {!item.action && (
                            <button
                              type="button"
                              onClick={(e) => handleTogglePin(e, item.id)}
                              title={isPinned ? 'Unpin favorite' : 'Pin to favorites'}
                              aria-label={isPinned ? `Unpin ${item.title}` : `Pin ${item.title}`}
                              className={`p-1 rounded transition-colors cursor-pointer ${
                                isPinned
                                  ? 'text-amber-500 hover:text-amber-600'
                                  : 'text-slate-300 hover:text-slate-600'
                              }`}
                            >
                              <Star
                                className={`w-3.5 h-3.5 ${isPinned ? 'fill-amber-400' : ''}`}
                              />
                            </button>
                          )}
                          <ArrowRight
                            className={`w-3.5 h-3.5 ${
                              active ? 'text-blue-600' : 'text-slate-300'
                            }`}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))
          )}
        </div>

        <div className="px-4 py-2 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-[11px] text-slate-500">
          <span>↑↓ Navigate · Enter Open · ★ Pin Favorite · Esc Close</span>
          <span className="font-mono tabular-nums">
            {QUICK_SEARCH_ITEMS.length} tools · Ctrl+K
          </span>
        </div>
      </div>
    </div>
  );
};
