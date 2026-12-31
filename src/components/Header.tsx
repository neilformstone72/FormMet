import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Car,
  Check,
  ChevronDown,
  FilePlus2,
  FolderOpen,
  Info,
  Menu,
  Printer,
  Redo2,
  Save,
  Search,
  SlidersHorizontal,
  Star,
  Undo2,
  Wrench,
  X,
} from 'lucide-react';
import { WorkspaceTab } from '../types/engineering';
import { PWAInstallButton } from './PWAInstallButton';
import { QUICK_SEARCH_ITEMS, QuickSearchTarget } from '../data/quickSearchItems';
import {
  loadPinnedToolIds,
  loadRecentTools,
  NAV_PREFS_EVENT,
} from '../utils/toolNavigationStorage';

interface HeaderProps {
  activeTab: WorkspaceTab;
  onSelectTab: (tab: WorkspaceTab) => void;
  onOpenExport: () => void;
  onOpenEscortSamples: () => void;
  onOpenAbout: () => void;
  activeProjectName: string;
  linkedFileName: string | null;
  projectCount: number;
  justSaved: boolean;
  hasUnsavedChanges?: boolean;
  onSaveProject: () => void;
  onSaveAsFile: () => void;
  onOpenProjects: () => void;
  onCreateNewProject: () => void;
  activeCarName: string;
  onOpenCarProfile: () => void;
  onOpenCarOverview?: () => void;
  onOpenShopLibrary: () => void;
  onOpenQuickSearch: () => void;
  onSelectQuickSearchTarget: (target: QuickSearchTarget) => void;
  canUndo?: boolean;
  canRedo?: boolean;
  onUndo?: () => void;
  onRedo?: () => void;
}

interface NavGroupItem {
  id: WorkspaceTab;
  label: string;
  desc: string;
}

interface NavGroup {
  id: string;
  label: string;
  directTab?: WorkspaceTab;
  items: NavGroupItem[];
}

type SearchScopeFilter = 'all' | 'workspaces' | 'tool-making' | 'refs';

const NAV_GROUPS: NavGroup[] = [
  {
    id: 'sheet-panel',
    label: 'Sheet & Panel',
    items: [
      { id: 'sheet', label: 'Sheet Bending', desc: 'Press brake, K-factor, BA/BD & tonnage' },
      { id: 'rolling', label: 'Metal Rolling', desc: 'Cylinder & cone slip-roll layout' },
      { id: 'shrink-stretch', label: 'Shrink & Stretch', desc: 'Curved flange wheel-arch forming' },
      { id: 'panel-forming', label: 'Panel Forming', desc: 'Beads, dimple dies & joggles' },
      { id: 'coachbuilding', label: 'Coachbuilding & Edges', desc: 'English wheel, hems, wired edges, seams & punch dies' },
      { id: 'hydroforming', label: 'Hydroforming', desc: 'Exhaust cones, pillow domes, stars & cavity dies' },
      { id: 'festive-fab', label: 'Festive Metalcraft', desc: '3D folded stars, slotted trees & punched baubles' },
      { id: 'brackets', label: 'Brackets & Gussets', desc: 'Clevis tabs, tube mounts & DXF' },
      { id: 'fab-tools', label: 'Jigs & Shrouds', desc: 'Wishbone jigs, transitions & 2D nesting' },
    ],
  },
  {
    id: 'tube-cage',
    label: 'Tube & Cage',
    items: [
      { id: 'tube', label: 'Tube Bending', desc: 'Rotary draw, pie-cuts & LRA specs' },
      { id: 'joint', label: 'Joint Profiling', desc: 'Fishmouth saddle & miter wraps' },
      { id: 'cage', label: 'Cage Assembly', desc: '3D rollcage & spaceframe workbook' },
      { id: 'solid-studio', label: '3D Solid Studio', desc: 'Game-quality PBR car & cage showroom' },
    ],
  },
  {
    id: 'vehicle-systems',
    label: 'Vehicle Systems',
    items: [
      { id: 'suspension', label: 'Suspension', desc: '4-link, anti-squat & roll center' },
      { id: 'brakes', label: 'Brake System', desc: 'Pedal box, bias curve & rotor heat' },
      { id: 'transmission', label: 'Transmission', desc: 'Gearbox ratios & speed-in-gear' },
      { id: 'performance', label: 'Performance Simulator', desc: '0-60, Vmax, cornering G & lap times' },
      { id: 'wiring', label: 'Wiring', desc: 'AWG sizing, voltage drop & fusing' },
    ],
  },
  {
    id: 'tool-making',
    label: 'Tool Making',
    directTab: 'tool-making',
    items: [],
  },
  {
    id: 'clever-techniques',
    label: 'Clever Techniques',
    directTab: 'clever-techniques',
    items: [],
  },
  {
    id: 'shop-ref',
    label: 'Shop & Reference',
    items: [
      { id: 'welding', label: 'Welding', desc: 'TIG / MIG amps, filler & purge specs' },
      { id: 'drilling', label: 'Drilling', desc: 'RPM, feeds, tap charts, sharpening & chain drilling' },
      { id: 'lathe-turning', label: 'Lathe Turning', desc: 'Brake bells, wheel spacers, spigots, RPM & feeds' },
      { id: 'shop-geometry', label: 'Geometry & Layout', desc: 'Circle center, trilateration, ellipse, PCD & bend reverse' },
      { id: 'materials', label: 'Materials & Dies', desc: 'Alloy database & saved tooling' },
      { id: 'torque', label: 'Torque Spec', desc: 'Bolt clamp load & wrench settings' },
      { id: 'engineering-ref', label: 'Engineering References', desc: 'Handbook, Cut-List, Quote & 50+ tools' },
      { id: 'coffee-arcade', label: 'Coffee-Break Arcade', desc: 'Tool Invaders & 10 mm Maze mini-games' },
    ],
  },
];

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  onSelectTab,
  onOpenExport,
  onOpenEscortSamples,
  onOpenAbout,
  activeProjectName,
  linkedFileName,
  projectCount,
  justSaved,
  hasUnsavedChanges = false,
  onSaveProject,
  onSaveAsFile,
  onOpenProjects,
  onCreateNewProject,
  activeCarName,
  onOpenCarProfile,
  onOpenCarOverview,
  onOpenShopLibrary,
  onOpenQuickSearch,
  onSelectQuickSearchTarget,
  canUndo = false,
  canRedo = false,
  onUndo,
  onRedo,
}) => {
  const [openGroupId, setOpenGroupId] = useState<string | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchScope, setSearchScope] = useState<SearchScopeFilter>('all');
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [pinnedIds, setPinnedIds] = useState<string[]>(() => loadPinnedToolIds());
  const [recentIds, setRecentIds] = useState<string[]>(() =>
    loadRecentTools().map((entry) => entry.id)
  );

  useEffect(() => {
    const syncNavPrefs = () => {
      setPinnedIds(loadPinnedToolIds());
      setRecentIds(loadRecentTools().map((entry) => entry.id));
    };
    window.addEventListener(NAV_PREFS_EVENT, syncNavPrefs);
    return () => window.removeEventListener(NAV_PREFS_EVENT, syncNavPrefs);
  }, []);

  const navRef = useRef<HTMLElement | null>(null);
  const searchBoxRef = useRef<HTMLDivElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  const searchResults = useMemo(() => {
    const scoped = QUICK_SEARCH_ITEMS.filter((item) => {
      if (searchScope === 'workspaces') return item.category === 'Workspace';
      if (searchScope === 'tool-making') return Boolean(item.toolMakingToolId);
      if (searchScope === 'refs') return Boolean(item.refToolId);
      return true;
    });
    const q = searchQuery.trim().toLowerCase();
    if (!q) {
      if (searchScope !== 'all') return scoped.slice(0, 14);
      const byId = new Map(scoped.map((item) => [item.id, item]));
      const ordered: QuickSearchTarget[] = [];
      const seen = new Set<string>();
      const pushUnique = (item?: QuickSearchTarget) => {
        if (!item || seen.has(item.id)) return;
        seen.add(item.id);
        ordered.push(item);
      };
      pinnedIds.forEach((id) => pushUnique(byId.get(id)));
      recentIds.forEach((id) => pushUnique(byId.get(id)));
      scoped.forEach((item) => pushUnique(item));
      return ordered.slice(0, 14);
    }
    const terms = q.split(/\s+/);
    return scoped
      .filter((item) => {
        const hay = `${item.title} ${item.category} ${item.keywords}`.toLowerCase();
        return terms.every((t) => hay.includes(t));
      })
      .slice(0, 20);
  }, [searchQuery, searchScope, pinnedIds, recentIds]);

  useEffect(() => {
    setSelectedIdx(0);
  }, [searchQuery, searchScope]);

  useEffect(() => {
    const onPointerDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (navRef.current && !navRef.current.contains(target)) {
        setOpenGroupId(null);
      }
      if (searchBoxRef.current && !searchBoxRef.current.contains(target)) {
        setSearchOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpenGroupId(null);
        setSearchOpen(false);
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  const pickSearchTarget = (target: QuickSearchTarget) => {
    onSelectQuickSearchTarget(target);
    setSearchOpen(false);
    setSearchQuery('');
    searchInputRef.current?.blur();
  };

  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSearchOpen(true);
      setSelectedIdx((i) => Math.min(Math.max(0, searchResults.length - 1), i + 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIdx((i) => Math.max(0, i - 1));
    } else if (e.key === 'Enter' && searchResults[selectedIdx]) {
      e.preventDefault();
      pickSearchTarget(searchResults[selectedIdx]);
    } else if (e.key === 'Escape') {
      setSearchOpen(false);
      searchInputRef.current?.blur();
    }
  };

  return (
    <header className="sticky top-0 z-30 bg-white border-b border-slate-200">
      {/* Row 1: Primary Navigation Bar (Brand + 5-Pillar Nav + Quick Search) */}
      <div className="relative z-20 max-w-[1600px] mx-auto px-4 sm:px-6 min-h-12 flex items-center justify-between gap-3">
        {/* Brand + Primary Navigation */}
        <div className="flex items-center gap-3 lg:gap-5 min-w-0">
          <button
            type="button"
            onClick={() => onSelectTab('sheet')}
            className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-blue-600 focus-visible:outline-offset-2"
            title="FormMetal - Metal Fabrication & Motorsport Suite"
          >
            FormMetal
          </button>

          {/* Clean 5-pillar workshop navigation */}
          <nav
            ref={navRef}
            aria-label="Primary Workspace Navigation"
            className="hidden md:flex items-center gap-1 lg:gap-2 xl:gap-3"
          >
            {NAV_GROUPS.map((group) => {
              const activeChild = group.items.find((it) => it.id === activeTab);
              const isGroupActive =
                group.directTab === activeTab || Boolean(activeChild);
              const isOpen = openGroupId === group.id;

              if (group.directTab) {
                return (
                  <button
                    key={group.id}
                    type="button"
                    onClick={() => {
                      setOpenGroupId(null);
                      onSelectTab(group.directTab!);
                    }}
                    className={`relative py-3 px-2 text-xs xl:text-[13px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-blue-600 ${
                      isGroupActive
                        ? 'text-blue-600'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {group.label}
                    {isGroupActive && (
                      <span
                        aria-hidden="true"
                        className="absolute inset-x-0 bottom-0 h-0.5 bg-blue-600"
                      />
                    )}
                  </button>
                );
              }

              return (
                <div key={group.id} className="relative">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    aria-haspopup="menu"
                    onClick={() =>
                      setOpenGroupId((prev) => (prev === group.id ? null : group.id))
                    }
                    className={`relative inline-flex items-center gap-1 py-3 px-2 text-xs xl:text-[13px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-blue-600 ${
                      isGroupActive
                        ? 'text-blue-600'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <span>
                      {group.label}
                      {activeChild && (
                        <span className="hidden xl:inline"> · {activeChild.label}</span>
                      )}
                    </span>
                    <ChevronDown
                      className={`w-3.5 h-3.5 transition-transform ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                    {isGroupActive && (
                      <span
                        aria-hidden="true"
                        className="absolute inset-x-0 bottom-0 h-0.5 bg-blue-600"
                      />
                    )}
                  </button>

                  {isOpen && (
                    <div
                      role="menu"
                      className="absolute left-0 top-full mt-1 w-64 bg-white border border-slate-200 rounded-lg shadow-xl py-1.5 z-50"
                    >
                      {group.items.map((item) => {
                        const selected = activeTab === item.id;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            role="menuitem"
                            onClick={() => {
                              onSelectTab(item.id);
                              setOpenGroupId(null);
                            }}
                            className={`w-full text-left px-3 py-2 transition-colors cursor-pointer ${
                              selected
                                ? 'bg-blue-50 text-blue-800'
                                : 'text-slate-800 hover:bg-slate-50'
                            }`}
                          >
                            <div className="flex items-center justify-between text-xs font-semibold">
                              <span>{item.label}</span>
                              {selected && <Check className="w-3.5 h-3.5 text-blue-600" />}
                            </div>
                            <div className="text-[11px] text-slate-500 mt-0.5">
                              {item.desc}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </nav>
        </div>

        {/* Right: Quick Search Input + Mobile Navigation Toggle */}
        <div className="flex items-center gap-2 shrink-0">
          <div ref={searchBoxRef} className="relative">
            <div className="flex items-center bg-slate-100 hover:bg-slate-200/60 focus-within:bg-white focus-within:ring-2 focus-within:ring-blue-500/30 focus-within:border-blue-500 border border-slate-300 rounded-md px-2 py-1 transition-colors w-44 sm:w-56 lg:w-64">
              <Search className="w-3.5 h-3.5 text-slate-500 shrink-0 mr-1.5" />
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onFocus={() => {
                  setOpenGroupId(null);
                  setSearchOpen(true);
                }}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setSearchOpen(true);
                }}
                onKeyDown={handleSearchKeyDown}
                placeholder="Jump to tool, ref…"
                aria-label="Quick search any workspace, tool, or calculator"
                className="w-full min-w-0 bg-transparent text-xs text-slate-900 placeholder:text-slate-500 focus:outline-none"
              />
              {searchQuery ? (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    searchInputRef.current?.focus();
                  }}
                  aria-label="Clear search"
                  className="text-slate-400 hover:text-slate-700 ml-1 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onOpenQuickSearch}
                  title="Open full Quick Search popup (Ctrl+K)"
                  className="hidden sm:inline-block ml-1 px-1 py-0.5 text-[10px] font-mono text-slate-500 bg-white border border-slate-200 rounded hover:text-blue-700 hover:border-blue-300 cursor-pointer shrink-0"
                >
                  Ctrl+K
                </button>
              )}
            </div>

            {searchOpen && (
              <div
                role="listbox"
                aria-label="Quick navigation results"
                className="absolute right-0 top-full mt-1.5 w-[360px] sm:w-[440px] max-w-[92vw] bg-white border border-slate-200 rounded-lg shadow-2xl overflow-hidden z-50"
              >
                {/* Scope Filter Bar */}
                <div className="px-2.5 py-2 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1">
                    {(
                      [
                        { id: 'all', label: 'All' },
                        { id: 'workspaces', label: 'Screens' },
                        { id: 'tool-making', label: 'Tool Making' },
                        { id: 'refs', label: 'References' },
                      ] as const
                    ).map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setSearchScope(f.id)}
                        className={`px-2 py-0.5 rounded text-[11px] font-medium transition-colors cursor-pointer ${
                          searchScope === f.id
                            ? 'bg-blue-600 text-white'
                            : 'text-slate-600 hover:bg-slate-200/70'
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setSearchOpen(false);
                      onOpenQuickSearch();
                    }}
                    className="text-[11px] font-medium text-blue-600 hover:text-blue-800 whitespace-nowrap cursor-pointer"
                  >
                    Expand popup
                  </button>
                </div>

                {/* Matching Results */}
                <div className="max-h-[340px] overflow-y-auto divide-y divide-slate-100">
                  {searchResults.length === 0 ? (
                    <div className="p-5 text-center text-xs text-slate-500">
                      No matching screen, tool, or reference for &ldquo;{searchQuery}&rdquo;.
                    </div>
                  ) : (
                    searchResults.map((item, idx) => {
                      const active = idx === selectedIdx;
                      const isPinned = pinnedIds.includes(item.id);
                      const isRecent = !isPinned && recentIds.includes(item.id);
                      return (
                        <button
                          key={item.id}
                          type="button"
                          role="option"
                          aria-selected={active}
                          onMouseEnter={() => setSelectedIdx(idx)}
                          onClick={() => pickSearchTarget(item)}
                          className={`w-full text-left px-3 py-2 flex items-center justify-between gap-2.5 transition-colors cursor-pointer ${
                            active
                              ? 'bg-blue-50 text-blue-900'
                              : 'bg-white text-slate-800 hover:bg-slate-50'
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 text-xs font-semibold truncate">
                              {isPinned && (
                                <Star className="w-3 h-3 text-amber-500 fill-amber-400 shrink-0" />
                              )}
                              <span className="truncate">{item.title}</span>
                            </div>
                            <div className="text-[11px] text-slate-500 truncate">
                              {item.category}
                              {isRecent ? ' · Recent' : ''}
                            </div>
                          </div>
                          <ArrowRight
                            className={`w-3.5 h-3.5 shrink-0 ${
                              active ? 'text-blue-600' : 'text-slate-300'
                            }`}
                          />
                        </button>
                      );
                    })
                  )}
                </div>

                <div className="px-3 py-1.5 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-[10.5px] text-slate-500">
                  <span>↑↓ Navigate · Enter Jump · Esc Close</span>
                  <span className="font-mono">{QUICK_SEARCH_ITEMS.length} destinations</span>
                </div>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-expanded={mobileMenuOpen}
            aria-label="Toggle workshop navigation menu"
            className="md:hidden inline-flex items-center justify-center p-1.5 text-slate-700 hover:text-slate-900 bg-white hover:bg-slate-100 border border-slate-300 rounded-md cursor-pointer shrink-0"
          >
            {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Row 2: Workshop Utility Toolbar (Car / Shop / Project + Undo/Redo through Info) */}
      <div className="relative z-10 bg-slate-50/95 border-t border-slate-200/80">
        <div className="max-w-[1600px] mx-auto px-4 sm:px-6 py-1.5 flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5">
          {/* Left: Active Car Profile, Shop Library & Project Switcher */}
          <div className="flex flex-wrap items-center gap-1.5 min-w-0">
            <div className="inline-flex items-center border border-blue-200 bg-blue-50 rounded-md overflow-hidden shrink-0">
              <button
                type="button"
                onClick={onOpenCarOverview ?? onOpenCarProfile}
                title={`Active Car: ${activeCarName} — Open Live Setup Overview (Gearing, Brakes & Ride Hz)`}
                className="inline-flex items-center gap-1.5 max-w-[175px] px-2 py-1 text-xs font-semibold text-blue-800 hover:bg-blue-100/90 transition-colors cursor-pointer"
              >
                <Car className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                <span className="truncate">{activeCarName}</span>
              </button>
              {onOpenCarOverview && (
                <button
                  type="button"
                  onClick={onOpenCarProfile}
                  title="Edit Active Car Profile specs or switch presets"
                  aria-label="Edit Active Car Profile"
                  className="px-1.5 py-1 text-blue-700 hover:text-blue-900 hover:bg-blue-100/90 border-l border-blue-200 transition-colors cursor-pointer"
                >
                  <SlidersHorizontal className="w-3 h-3" />
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={onOpenShopLibrary}
              title="Shop Machine & Calibration Library — Press Brakes, Rotary Benders, CNC Cut Charts & Remnants"
              className="hidden sm:inline-flex items-center gap-1.5 px-2 py-1 text-xs font-semibold text-slate-700 bg-white hover:bg-amber-50 hover:text-amber-800 border border-slate-200 hover:border-amber-300 rounded-md transition-colors cursor-pointer shrink-0"
            >
              <Wrench className="w-3.5 h-3.5 text-amber-600 shrink-0" />
              <span>Shop</span>
            </button>

            <button
              type="button"
              onClick={onOpenProjects}
              title={
                linkedFileName
                  ? `Open project (${linkedFileName}) — Switch, save as, or open local file`
                  : 'Switch, manage, or open local .formmet.json project files'
              }
              className="hidden sm:inline-flex items-center gap-1.5 max-w-[200px] px-2 py-1 text-xs font-medium text-slate-700 bg-white hover:bg-slate-100 border border-slate-200 rounded-md transition-colors cursor-pointer shrink-0"
            >
              <FolderOpen className="w-3.5 h-3.5 text-slate-500 shrink-0" />
              <span className="truncate">{linkedFileName || activeProjectName}</span>
              {projectCount > 1 && (
                <span className="text-[10px] font-mono text-slate-500 shrink-0">
                  ({projectCount})
                </span>
              )}
            </button>
          </div>

          {/* Right: Undo/Redo through Info Button (wraps cleanly inside window width) */}
          <div className="flex flex-wrap items-center gap-1.5">
            {onUndo && onRedo && (
              <div className="hidden sm:inline-flex items-center border border-slate-300 rounded-md overflow-hidden bg-white shrink-0">
                <button
                  type="button"
                  onClick={onUndo}
                  disabled={!canUndo}
                  title="Undo last parameter edit (Ctrl+Z)"
                  aria-label="Undo"
                  className="px-1.5 py-1 text-slate-600 hover:text-slate-900 hover:bg-slate-50 disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
                >
                  <Undo2 className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={onRedo}
                  disabled={!canRedo}
                  title="Redo parameter edit (Ctrl+Y)"
                  aria-label="Redo"
                  className="px-1.5 py-1 text-slate-600 hover:text-slate-900 hover:bg-slate-50 border-l border-slate-200 disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
                >
                  <Redo2 className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            <PWAInstallButton />

            <button
              type="button"
              onClick={onSaveProject}
              title={
                linkedFileName
                  ? `Save project & write to ${linkedFileName} (Ctrl+S)${hasUnsavedChanges ? ' — Unsaved edits' : ''}`
                  : `Save current model state (Ctrl+S)${hasUnsavedChanges ? ' — Unsaved edits' : ''}`
              }
              className={`inline-flex items-center gap-1.5 px-2 py-1 text-xs font-semibold rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                justSaved
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-300'
                  : 'bg-white text-slate-700 hover:text-slate-900 hover:bg-slate-50 border-slate-300'
              }`}
            >
              {justSaved ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <span>Saved</span>
                </>
              ) : (
                <>
                  <Save className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <span className="hidden md:inline">Save</span>
                  {hasUnsavedChanges && (
                    <span
                      aria-label="Unsaved changes"
                      className="w-1.5 h-1.5 rounded-full bg-amber-500 shrink-0"
                    />
                  )}
                </>
              )}
            </button>

            <button
              type="button"
              onClick={onSaveAsFile}
              title="Save project as a local .formmet.json file (Save As dialog)"
              className="hidden sm:inline-flex items-center gap-1 px-2 py-1 text-xs font-semibold text-slate-700 hover:text-blue-700 bg-white hover:bg-blue-50 border border-slate-300 hover:border-blue-300 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Save As…</span>
            </button>

            <button
              type="button"
              onClick={onOpenExport}
              className="px-2.5 py-1 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-blue-600 focus-visible:outline-offset-2"
            >
              Export
            </button>

            <button
              type="button"
              onClick={onCreateNewProject}
              title="Create a new separate model/project"
              className="hidden sm:inline-flex items-center gap-1 px-2 py-1 text-xs font-semibold text-slate-700 hover:text-blue-700 bg-white hover:bg-blue-50 border border-slate-300 hover:border-blue-300 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <FilePlus2 className="w-3.5 h-3.5 text-blue-600 shrink-0" />
              <span className="hidden lg:inline">New</span>
            </button>

            <button
              type="button"
              onClick={onOpenEscortSamples}
              title="Build Guides & Motorsport Samples"
              className="hidden sm:inline-flex items-center gap-1.5 px-2 py-1 text-xs font-semibold text-slate-800 bg-white hover:bg-blue-50 hover:text-blue-700 border border-slate-300 hover:border-blue-300 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-blue-600 focus-visible:outline-offset-2"
            >
              <BookOpen className="w-3.5 h-3.5 text-blue-600 shrink-0" />
              <span className="hidden lg:inline">Samples</span>
            </button>

            <button
              type="button"
              onClick={() => window.print()}
              title="Print Shop Traveler Sheet (A4 / Letter)"
              aria-label="Print Shop Traveler Sheet"
              className="hidden sm:inline-flex items-center gap-1 px-2 py-1 text-xs font-semibold text-slate-700 hover:text-slate-900 bg-white hover:bg-slate-50 border border-slate-300 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-blue-600 focus-visible:outline-offset-2"
            >
              <Printer className="w-3.5 h-3.5 text-slate-600 shrink-0" />
              <span className="hidden xl:inline">Print</span>
            </button>

            <button
              type="button"
              onClick={onOpenAbout}
              title="Software info & engineering disclaimer"
              aria-label="About FormMetal"
              className="hidden sm:inline-flex items-center gap-1 px-2 py-1 text-xs font-semibold text-slate-700 hover:text-slate-900 bg-white hover:bg-slate-50 border border-slate-300 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-blue-600 focus-visible:outline-offset-2"
            >
              <Info className="w-3.5 h-3.5 text-slate-600 shrink-0" />
            </button>
          </div>
        </div>
      </div>

      {/* Responsive Mobile / Narrow-Tablet Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-slate-200 bg-white max-h-[75vh] overflow-y-auto px-4 py-3 space-y-4 shadow-lg">
          <div className="flex flex-wrap items-center gap-2 pb-2 border-b border-slate-200">
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenShopLibrary();
              }}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-amber-800 bg-amber-50 border border-amber-200 rounded-md cursor-pointer"
            >
              <Wrench className="w-3.5 h-3.5 text-amber-600" />
              <span>Shop Machines</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenProjects();
              }}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 border border-slate-200 rounded-md cursor-pointer"
            >
              <FolderOpen className="w-3.5 h-3.5 text-slate-500" />
              <span>Projects ({projectCount})</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onSaveAsFile();
              }}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md cursor-pointer"
            >
              Save As…
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onCreateNewProject();
              }}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md cursor-pointer"
            >
              <FilePlus2 className="w-3.5 h-3.5 text-blue-600" />
              New
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenEscortSamples();
              }}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md cursor-pointer"
            >
              <BookOpen className="w-3.5 h-3.5 text-blue-600" />
              Samples
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                setTimeout(() => window.print(), 80);
              }}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5 text-slate-600" />
              Print Sheet
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenAbout();
              }}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md cursor-pointer"
            >
              <Info className="w-3.5 h-3.5 text-slate-600" />
              About
            </button>
            {onUndo && onRedo && (
              <div className="inline-flex items-center gap-1 ml-auto">
                <button
                  type="button"
                  onClick={onUndo}
                  disabled={!canUndo}
                  className="px-2 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md disabled:opacity-40 cursor-pointer"
                >
                  Undo
                </button>
                <button
                  type="button"
                  onClick={onRedo}
                  disabled={!canRedo}
                  className="px-2 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md disabled:opacity-40 cursor-pointer"
                >
                  Redo
                </button>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {NAV_GROUPS.map((group) => (
              <div key={group.id} className="space-y-1">
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  {group.label}
                </div>
                {group.directTab ? (
                  <button
                    type="button"
                    onClick={() => {
                      onSelectTab(group.directTab!);
                      setMobileMenuOpen(false);
                    }}
                    className={`w-full text-left px-2.5 py-2 rounded-md text-xs font-semibold cursor-pointer ${
                      activeTab === group.directTab
                        ? 'bg-blue-50 text-blue-700 border border-blue-200'
                        : 'bg-slate-50 text-slate-800 hover:bg-slate-100'
                    }`}
                  >
                    {group.label}
                  </button>
                ) : (
                  <div className="space-y-1">
                    {group.items.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          onSelectTab(item.id);
                          setMobileMenuOpen(false);
                        }}
                        className={`w-full text-left px-2.5 py-1.5 rounded-md text-xs font-medium cursor-pointer flex items-center justify-between ${
                          activeTab === item.id
                            ? 'bg-blue-50 text-blue-700 font-semibold'
                            : 'text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        <span>{item.label}</span>
                        {activeTab === item.id && <Check className="w-3.5 h-3.5 text-blue-600" />}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </header>
  );
};
