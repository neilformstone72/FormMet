import React, { useEffect, useState } from 'react';
import {
  Box,
  FileSpreadsheet,
  Layers,
  Printer,
  RotateCcw,
  Triangle,
  Wrench,
} from 'lucide-react';
import { UnitSystem } from '../types/engineering';
import {
  createDefaultWorkshopFabState,
  WorkshopFabState,
} from '../utils/workshopFabMath';
import {
  exportWorkshopFabCSV,
  exportWorkshopFabShopCardPDF,
} from '../utils/workshopFabExporters';
import { WishboneJigPanel } from './WorkshopFabPanelsA';
import {
  ChassisGussetPanel,
  SquareToRoundPanel,
} from './WorkshopFabPanelsB';
import { SheetNestingPanel } from './SheetNestingPanel';

export type MotorsportFabToolId = 'wishbone-jig' | 'square-to-round' | 'chassis-gusset' | 'sheet-nesting';

interface MotorsportFabWorkspaceProps {
  unit: UnitSystem;
  onUnitChange: (unit: UnitSystem) => void;
  requestedTool?: { toolId: MotorsportFabToolId; seq: number } | null;
}

const REF_STORAGE_KEY = 'formmet.engineeringRefs.v4';
const FAB_SUBTAB_KEY = 'formmet.motorsportFabSubTab.v1';

function loadWorkshopFabSlice(): WorkshopFabState {
  const def = createDefaultWorkshopFabState();
  try {
    const raw = window.localStorage.getItem(REF_STORAGE_KEY);
    if (!raw) return def;
    const parsed = JSON.parse(raw);
    const wf = parsed?.workshopFab ?? {};
    return {
      stockCut: { ...def.stockCut, ...(wf.stockCut ?? {}) },
      wishbone: { ...def.wishbone, ...(wf.wishbone ?? {}) },
      squareToRound: { ...def.squareToRound, ...(wf.squareToRound ?? {}) },
      gusset: { ...def.gusset, ...(wf.gusset ?? {}) },
      jobQuote: { ...def.jobQuote, ...(wf.jobQuote ?? {}) },
    };
  } catch {
    return def;
  }
}

function saveWorkshopFabSlice(nextSlice: WorkshopFabState) {
  try {
    const raw = window.localStorage.getItem(REF_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    const merged = {
      ...(parsed && typeof parsed === 'object' ? parsed : {}),
      workshopFab: nextSlice,
    };
    window.localStorage.setItem(REF_STORAGE_KEY, JSON.stringify(merged));
  } catch {
    // Ignore storage quota errors
  }
}

function loadInitialSubTab(): MotorsportFabToolId {
  try {
    const saved = window.localStorage.getItem(FAB_SUBTAB_KEY);
    if (
      saved === 'wishbone-jig' ||
      saved === 'square-to-round' ||
      saved === 'chassis-gusset' ||
      saved === 'sheet-nesting'
    ) {
      return saved;
    }
  } catch {
    // Ignore storage access errors
  }
  return 'wishbone-jig';
}

const TOOL_TABS: Array<{
  id: MotorsportFabToolId;
  title: string;
  subtitle: string;
  icon: React.ReactNode;
}> = [
  {
    id: 'wishbone-jig',
    title: 'Wishbone / A-Arm & 4-Link Jig',
    subtitle: 'Weld bungs, locknuts & rod-end deductions + 1:1 jig-pin DXF/PDF',
    icon: <Wrench className="w-4 h-4 shrink-0" />,
  },
  {
    id: 'square-to-round',
    title: 'Square-to-Round Transition',
    subtitle: 'Radiator/intercooler shrouds, brake ducts & plenums to DXF & 1:1 PDF',
    icon: <Box className="w-4 h-4 shrink-0" />,
  },
  {
    id: 'chassis-gusset',
    title: 'Chassis Gusset & Dimple-Die',
    subtitle: 'Hole spacing, edge margin, 90° stiffening flange straight to DXF',
    icon: <Triangle className="w-4 h-4 shrink-0" />,
  },
  {
    id: 'sheet-nesting',
    title: 'Multi-Part Sheet Nesting DXF',
    subtitle: 'Pack gussets, brackets & shrouds onto 1 sheet + combined CNC DXF',
    icon: <Layers className="w-4 h-4 shrink-0" />,
  },
];

export const MotorsportFabWorkspace: React.FC<MotorsportFabWorkspaceProps> = ({
  unit,
  onUnitChange,
  requestedTool,
}) => {
  const [activeTool, setActiveTool] = useState<MotorsportFabToolId>(loadInitialSubTab);
  const [fabState, setFabState] = useState<WorkshopFabState>(loadWorkshopFabSlice);

  useEffect(() => {
    saveWorkshopFabSlice(fabState);
  }, [fabState]);

  useEffect(() => {
    try {
      window.localStorage.setItem(FAB_SUBTAB_KEY, activeTool);
    } catch {
      // Ignore storage quota errors
    }
  }, [activeTool]);

  useEffect(() => {
    if (requestedTool?.toolId) {
      setActiveTool(requestedTool.toolId);
    }
  }, [requestedTool]);

  useEffect(() => {
    const handleBridgeRefresh = () => {
      setFabState(loadWorkshopFabSlice());
    };
    window.addEventListener('formmet:refs-updated', handleBridgeRefresh);
    return () => window.removeEventListener('formmet:refs-updated', handleBridgeRefresh);
  }, []);

  const handleResetActive = () => {
    const def = createDefaultWorkshopFabState();
    setFabState((prev) => ({
      ...prev,
      ...(activeTool === 'wishbone-jig' ? { wishbone: def.wishbone } : {}),
      ...(activeTool === 'square-to-round' ? { squareToRound: def.squareToRound } : {}),
      ...(activeTool === 'chassis-gusset' ? { gusset: def.gusset } : {}),
    }));
  };

  return (
    <div className="max-w-[1600px] mx-auto px-4 sm:px-6 py-5 space-y-5">
      {/* Workspace Header & Segmented Tool Switcher */}
      <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-base sm:text-lg font-bold text-slate-900">
              Motorsport Jigs, Shrouds &amp; Gussets
            </h1>
            <p className="text-xs text-slate-500">
              Dedicated fabrication suite for suspension arms, triangulated duct transitions, and dimple-die chassis gussets — with direct CNC DXF and 1:1 print templates.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-md border border-slate-300 bg-slate-50 p-0.5">
              {(['mm', 'in'] as UnitSystem[]).map((u) => (
                <button
                  key={u}
                  type="button"
                  onClick={() => onUnitChange(u)}
                  className={`px-2.5 py-1 text-xs font-semibold rounded cursor-pointer ${
                    unit === u
                      ? 'bg-blue-600 text-white'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {u === 'mm' ? 'Metric (mm)' : 'Imperial (in)'}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => exportWorkshopFabCSV(activeTool, fabState, unit)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 rounded-md cursor-pointer"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
              Export CSV
            </button>

            <button
              type="button"
              onClick={() => exportWorkshopFabShopCardPDF(activeTool, fabState, unit)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 rounded-md cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5 text-amber-600" />
              Shop Card PDF
            </button>

            <button
              type="button"
              onClick={handleResetActive}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 rounded-md cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset Tool
            </button>
          </div>
        </div>

        {/* 4-Card Tool Switcher */}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-2.5">
          {TOOL_TABS.map((t) => {
            const isActive = activeTool === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTool(t.id)}
                className={`text-left p-3 rounded-md border transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-blue-50/70 border-blue-500 ring-1 ring-blue-500'
                    : 'bg-slate-50/70 border-slate-200 hover:bg-slate-100/80'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-0.5">
                  <span
                    className={`text-xs sm:text-sm font-bold ${
                      isActive ? 'text-blue-800' : 'text-slate-900'
                    }`}
                  >
                    {t.title}
                  </span>
                  <span className={isActive ? 'text-blue-600' : 'text-slate-400'}>
                    {t.icon}
                  </span>
                </div>
                <p className="text-[11px] text-slate-600">{t.subtitle}</p>
              </button>
            );
          })}
        </div>
      </div>

      {activeTool === 'wishbone-jig' && (
        <WishboneJigPanel
          unit={unit}
          input={fabState.wishbone}
          onChange={(wishbone) => setFabState((prev) => ({ ...prev, wishbone }))}
        />
      )}

      {activeTool === 'square-to-round' && (
        <SquareToRoundPanel
          unit={unit}
          input={fabState.squareToRound}
          onChange={(squareToRound) => setFabState((prev) => ({ ...prev, squareToRound }))}
        />
      )}

      {activeTool === 'chassis-gusset' && (
        <ChassisGussetPanel
          unit={unit}
          input={fabState.gusset}
          onChange={(gusset) => setFabState((prev) => ({ ...prev, gusset }))}
        />
      )}

      {activeTool === 'sheet-nesting' && <SheetNestingPanel unit={unit} />}
    </div>
  );
};
