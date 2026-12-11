import React from 'react';
import { BookOpen, Car, Check, FilePlus2, FolderOpen, Info, Save, Search } from 'lucide-react';
import { WorkspaceTab } from '../types/engineering';
import { PWAInstallButton } from './PWAInstallButton';

interface HeaderProps {
  activeTab: WorkspaceTab;
  onSelectTab: (tab: WorkspaceTab) => void;
  onOpenExport: () => void;
  onOpenEscortSamples: () => void;
  onOpenAbout: () => void;
  activeProjectName: string;
  projectCount: number;
  justSaved: boolean;
  onSaveProject: () => void;
  onOpenProjects: () => void;
  onCreateNewProject: () => void;
  activeCarName: string;
  onOpenCarProfile: () => void;
  onOpenQuickSearch: () => void;
}

const NAV_ITEMS: Array<{ id: WorkspaceTab; label: string }> = [
  { id: 'sheet', label: 'Sheet Bending' },
  { id: 'rolling', label: 'Metal Rolling' },
  { id: 'shrink-stretch', label: 'Shrink & Stretch' },
  { id: 'panel-forming', label: 'Panel Forming' },
  { id: 'brackets', label: 'Brackets & Gussets' },
  { id: 'fab-tools', label: 'Jigs & Shrouds' },
  { id: 'tube', label: 'Tube Bending' },
  { id: 'joint', label: 'Joint Profiling' },
  { id: 'cage', label: 'Cage Assembly' },
  { id: 'suspension', label: 'Suspension' },
  { id: 'transmission', label: 'Transmission' },
  { id: 'wiring', label: 'Wiring' },
  { id: 'tool-making', label: 'Tool Making' },
  { id: 'welding', label: 'Welding' },
  { id: 'drilling', label: 'Drilling' },
  { id: 'materials', label: 'Materials' },
  { id: 'torque', label: 'Torque Spec' },
  { id: 'engineering-ref', label: 'Engineering References & Calculators' },
];

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  onSelectTab,
  onOpenExport,
  onOpenEscortSamples,
  onOpenAbout,
  activeProjectName,
  projectCount,
  justSaved,
  onSaveProject,
  onOpenProjects,
  onCreateNewProject,
  activeCarName,
  onOpenCarProfile,
  onOpenQuickSearch,
}) => {
  return (
    <header className="sticky top-0 z-30 bg-white border-b border-slate-200">
      <div className="max-w-[1600px] mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-2.5 sm:gap-3">
        {/* Zone 1: Brand wordmark + Active Project & Active Car Switchers */}
        <div className="flex items-center gap-2 shrink-0">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onSelectTab('sheet')}
              className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-blue-600 focus-visible:outline-offset-2"
              title="FormMetal - Metal Fabrication & Motorsport Suite"
            >
              FormMetal
            </button>
          </div>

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
            title="Switch, manage, or import saved projects"
            className="hidden lg:inline-flex items-center gap-1.5 max-w-[140px] px-2 py-1 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200/80 border border-slate-200 rounded-md transition-colors cursor-pointer shrink-0"
          >
            <FolderOpen className="w-3.5 h-3.5 text-slate-500 shrink-0" />
            <span className="truncate">{activeProjectName}</span>
            {projectCount > 1 && (
              <span className="text-[10px] font-mono text-slate-500 shrink-0">
                ({projectCount})
              </span>
            )}
          </button>
        </div>

        {/* Zone 2: Clean single-line text nav links */}
        <nav
          aria-label="Primary Workspace Navigation"
          className="flex items-center gap-2.5 xl:gap-3.5 overflow-x-auto no-scrollbar"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`relative py-4 text-xs xl:text-[13px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-blue-600 ${
                  isActive
                    ? 'text-blue-600'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 bottom-0 h-0.5 bg-blue-600"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Quick Search + Offline Install + Save/New + Samples + Export */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onOpenQuickSearch}
            title="Quick jump to any workspace or calculator (Ctrl+K)"
            className="inline-flex items-center gap-1.5 px-2 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200/70 border border-slate-200 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Search className="w-3.5 h-3.5 text-slate-500 shrink-0" />
            <span className="hidden xl:inline text-[11px] font-mono text-slate-500">Ctrl+K</span>
          </button>
          <PWAInstallButton />
          <button
            type="button"
            onClick={onSaveProject}
            title="Save current model state"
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
                <span className="hidden 2xl:inline">Save</span>
              </>
            )}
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
