import React, { useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  Car,
  Check,
  ChevronDown,
  FilePlus2,
  FolderOpen,
  Info,
  Save,
  Search,
} from 'lucide-react';
import { WorkspaceTab } from '../types/engineering';
import { PWAInstallButton } from './PWAInstallButton';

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
  onSaveProject: () => void;
  onSaveAsFile: () => void;
  onOpenProjects: () => void;
  onCreateNewProject: () => void;
  activeCarName: string;
  onOpenCarProfile: () => void;
  onOpenQuickSearch: () => void;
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

const NAV_GROUPS: NavGroup[] = [
  {
    id: 'sheet-panel',
    label: 'Sheet & Panel',
    items: [
      { id: 'sheet', label: 'Sheet Bending', desc: 'Press brake, K-factor, BA/BD & tonnage' },
      { id: 'rolling', label: 'Metal Rolling', desc: 'Cylinder & cone slip-roll layout' },
      { id: 'shrink-stretch', label: 'Shrink & Stretch', desc: 'Curved flange wheel-arch forming' },
      { id: 'panel-forming', label: 'Panel Forming', desc: 'Beads, dimple dies & joggles' },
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
    ],
  },
  {
    id: 'vehicle-systems',
    label: 'Vehicle Systems',
    items: [
      { id: 'suspension', label: 'Suspension', desc: '4-link, anti-squat & roll center' },
      { id: 'transmission', label: 'Transmission', desc: 'Gearbox ratios & speed-in-gear' },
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
    id: 'shop-ref',
    label: 'Shop & Reference',
    items: [
      { id: 'welding', label: 'Welding', desc: 'TIG / MIG amps, filler & purge specs' },
      { id: 'drilling', label: 'Drilling', desc: 'RPM, feeds & tap drill charts' },
      { id: 'materials', label: 'Materials & Dies', desc: 'Alloy database & saved tooling' },
      { id: 'torque', label: 'Torque Spec', desc: 'Bolt clamp load & wrench settings' },
      { id: 'engineering-ref', label: 'Engineering References', desc: 'Handbook, Cut-List, Quote & 50+ tools' },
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
  onSaveProject,
  onSaveAsFile,
  onOpenProjects,
  onCreateNewProject,
  activeCarName,
  onOpenCarProfile,
  onOpenQuickSearch,
}) => {
  const [openGroupId, setOpenGroupId] = useState<string | null>(null);
  const navRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const onPointerDown = (e: MouseEvent) => {
      if (navRef.current && !navRef.current.contains(e.target as Node)) {
        setOpenGroupId(null);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenGroupId(null);
    };
    document.addEventListener('mousedown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  return (
    <header className="sticky top-0 z-30 bg-white border-b border-slate-200">
      <div className="max-w-[1600px] mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-2.5 sm:gap-3">
        {/* Zone 1: Brand wordmark + Active Car & Project Switchers */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onSelectTab('sheet')}
            className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-blue-600 focus-visible:outline-offset-2"
            title="FormMetal - Metal Fabrication & Motorsport Suite"
          >
            FormMetal
          </button>

          <button
            type="button"
            onClick={onOpenCarProfile}
            title={`Active Car Profile: ${activeCarName} — Edit specs or sync to all calculators`}
            className="inline-flex items-center gap-1.5 max-w-[155px] px-2.5 py-1 text-xs font-semibold text-blue-800 bg-blue-50 hover:bg-blue-100/90 border border-blue-200 rounded-md transition-colors cursor-pointer shrink-0"
          >
            <Car className="w-3.5 h-3.5 text-blue-600 shrink-0" />
            <span className="truncate">{activeCarName}</span>
          </button>

          <button
            type="button"
            onClick={onOpenProjects}
            title={
              linkedFileName
                ? `Open project (${linkedFileName}) — Switch, save as, or open local file`
                : 'Switch, manage, or open local .formmet.json project files'
            }
            className="hidden lg:inline-flex items-center gap-1.5 max-w-[165px] px-2 py-1 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200/80 border border-slate-200 rounded-md transition-colors cursor-pointer shrink-0"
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

        {/* Zone 2: Clean 5-pillar workshop navigation */}
        <nav
          ref={navRef}
          aria-label="Primary Workspace Navigation"
          className="flex items-center gap-1 sm:gap-2 xl:gap-4"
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
                  className={`relative py-4 px-1.5 text-xs xl:text-[13px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-blue-600 ${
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
                  className={`relative inline-flex items-center gap-1 py-4 px-1.5 text-xs xl:text-[13px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-blue-600 ${
                    isGroupActive
                      ? 'text-blue-600'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <span>
                    {group.label}
                    {activeChild ? ` · ${activeChild.label}` : ''}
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

        {/* Zone 3: Quick Search + Save / Save As + New + Samples + Export */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onOpenQuickSearch}
            title="Quick jump to any workspace, tool or calculator (Ctrl+K)"
            className="inline-flex items-center gap-1.5 px-2 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200/70 border border-slate-200 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Search className="w-3.5 h-3.5 text-slate-500 shrink-0" />
            <span className="hidden xl:inline text-[11px] font-mono text-slate-500">Ctrl+K</span>
          </button>
          <PWAInstallButton />
          <button
            type="button"
            onClick={onSaveProject}
            title={
              linkedFileName
                ? `Save project & write to ${linkedFileName} (Ctrl+S)`
                : 'Save current model state (Ctrl+S)'
            }
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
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
                <span className="hidden xl:inline">Save</span>
              </>
            )}
          </button>
          <button
            type="button"
            onClick={onSaveAsFile}
            title="Save project as a local .formmet.json file (Save As dialog)"
            className="hidden sm:inline-flex items-center gap-1 px-2 py-1.5 text-xs font-semibold text-slate-700 hover:text-blue-700 bg-white hover:bg-blue-50 border border-slate-300 hover:border-blue-300 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>Save As…</span>
          </button>
          <button
            type="button"
            onClick={onCreateNewProject}
            title="Create a new separate model/project"
            className="inline-flex items-center gap-1 px-2 py-1.5 text-xs font-semibold text-slate-700 hover:text-blue-700 bg-white hover:bg-blue-50 border border-slate-300 hover:border-blue-300 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <FilePlus2 className="w-3.5 h-3.5 text-blue-600 shrink-0" />
            <span className="hidden 2xl:inline">New</span>
          </button>
          <button
            type="button"
            onClick={onOpenEscortSamples}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-slate-800 bg-slate-100 hover:bg-blue-50 hover:text-blue-700 border border-slate-300 hover:border-blue-300 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-blue-600 focus-visible:outline-offset-2"
          >
            <BookOpen className="w-3.5 h-3.5 text-blue-600 shrink-0" />
            <span className="hidden 2xl:inline">Samples</span>
          </button>
          <button
            type="button"
            onClick={onOpenAbout}
            title="Software info & engineering disclaimer"
            className="inline-flex items-center gap-1 px-2 py-1.5 text-xs font-semibold text-slate-700 hover:text-slate-900 bg-white hover:bg-slate-50 border border-slate-300 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-blue-600 focus-visible:outline-offset-2"
          >
            <Info className="w-3.5 h-3.5 text-slate-600 shrink-0" />
          </button>
          <button
            type="button"
            onClick={onOpenExport}
            className="px-3 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-blue-600 focus-visible:outline-offset-2"
          >
            Export
          </button>
        </div>
      </div>
    </header>
  );
};
