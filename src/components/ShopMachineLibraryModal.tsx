import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  CircleDot,
  Download,
  Flame,
  Layers,
  Plus,
  RotateCcw,
  Scissors,
  Trash2,
  Upload,
  Wrench,
  X,
} from 'lucide-react';
import { BendProcess, UnitSystem } from '../types/engineering';
import { CNC_DIALECT_PRESETS, CncDialect, CncProcessType } from '../utils/cncGcodePostProcessor';
import { MATERIAL_DATABASE } from '../data/materials';
import {
  createDefaultShopMachineLibrary,
  exportShopMachineLibraryJson,
  loadShopMachineLibrary,
  parseShopMachineLibraryJson,
  saveShopMachineLibrary,
  SHOP_MACHINE_LIBRARY_EVENT,
  ShopCncCutChartEntry,
  ShopCncTableProfile,
  ShopMachineLibrary,
  ShopPressBrakeProfile,
  ShopRotaryBenderProfile,
  ShopSheetRemnant,
} from '../utils/shopMachineLibrary';

interface ShopMachineLibraryModalProps {
  isOpen: boolean;
  onClose: () => void;
  unit: UnitSystem;
  onApplyPressBrake?: (profile: ShopPressBrakeProfile) => void;
  onApplyRotaryBender?: (profile: ShopRotaryBenderProfile) => void;
  onApplyRemnantToNest?: (remnant: ShopSheetRemnant) => void;
}

type LibraryTab = 'brakes' | 'benders' | 'cnc' | 'remnants';

export const ShopMachineLibraryModal: React.FC<ShopMachineLibraryModalProps> = ({
  isOpen,
  onClose,
  unit,
  onApplyPressBrake,
  onApplyRotaryBender,
  onApplyRemnantToNest,
}) => {
  const [library, setLibrary] = useState<ShopMachineLibrary>(() => loadShopMachineLibrary());
  const [activeTab, setActiveTab] = useState<LibraryTab>('brakes');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setLibrary(loadShopMachineLibrary());
  }, [isOpen]);

  useEffect(() => {
    const sync = () => setLibrary(loadShopMachineLibrary());
    window.addEventListener(SHOP_MACHINE_LIBRARY_EVENT, sync);
    return () => window.removeEventListener(SHOP_MACHINE_LIBRARY_EVENT, sync);
  }, []);

  if (!isOpen) return null;

  const persist = (next: ShopMachineLibrary, flash?: string) => {
    setLibrary(next);
    saveShopMachineLibrary(next);
    if (flash) {
      setStatusMsg(flash);
      setTimeout(() => setStatusMsg(null), 2400);
    }
  };

  const fmtL = (mm: number) =>
    unit === 'in' ? `${(mm / 25.4).toFixed(2)}"` : `${mm.toFixed(1)} mm`;

  // Press brake helpers
  const addPressBrake = () => {
    const next: ShopPressBrakeProfile = {
      id: `pb_${Date.now().toString(36)}`,
      name: 'New Press Brake Setup',
      machineModel: 'Hydraulic Press Brake',
      maxTonnageKN: 500,
      maxBendLengthMm: 2000,
      process: 'air',
      vDieOpeningMm: 16,
      punchRadiusMm: 2.0,
      materialId: 'mild-steel-a36',
      kFactorMode: 'manual',
      measuredKFactor: 0.38,
      springbackScale: 1.0,
    };
    persist({ ...library, pressBrakes: [next, ...library.pressBrakes] }, 'Added press brake setup');
  };

  const updateBrake = (id: string, patch: Partial<ShopPressBrakeProfile>) => {
    persist({
      ...library,
      pressBrakes: library.pressBrakes.map((b) => (b.id === id ? { ...b, ...patch } : b)),
    });
  };

  const deleteBrake = (id: string) => {
    persist({ ...library, pressBrakes: library.pressBrakes.filter((b) => b.id !== id) });
  };

  // Rotary bender helpers
  const addRotaryBender = () => {
    const next: ShopRotaryBenderProfile = {
      id: `rb_${Date.now().toString(36)}`,
      name: 'New Rotary Bender Die',
      manufacturer: 'Custom',
      tubeOdMm: 44.45,
      wallThicknessMm: 2.6,
      clrMm: 139.7,
      minClampStraightMm: 115,
      mandrelType: 'none',
      materialId: 'mild-steel-cds',
      springbackScale: 1.0,
      slackOffsetDeg: 0,
    };
    persist({ ...library, rotaryBenders: [next, ...library.rotaryBenders] }, 'Added rotary die');
  };

  const updateBender = (id: string, patch: Partial<ShopRotaryBenderProfile>) => {
    persist({
      ...library,
      rotaryBenders: library.rotaryBenders.map((b) => (b.id === id ? { ...b, ...patch } : b)),
    });
  };

  const deleteBender = (id: string) => {
    persist({ ...library, rotaryBenders: library.rotaryBenders.filter((b) => b.id !== id) });
  };

  // CNC table helpers
  const addCncTable = () => {
    const next: ShopCncTableProfile = {
      id: `cnc_${Date.now().toString(36)}`,
      name: 'New CNC Cutting Table',
      processType: 'plasma',
      dialect: 'mach3-4',
      tableWidthMm: 1250,
      tableHeightMm: 2500,
      enableIhs: true,
      autoSwirlDirection: true,
      smallHoleEnabled: true,
      smallHoleMaxDiaMm: 25,
      smallHoleFeedPct: 60,
      smallHoleThcInhibit: true,
      thcOffCode: 'M62 P1 (THC Inhibit)',
      thcOnCode: 'M63 P1 (THC Enable)',
      cutCharts: [
        {
          id: `cc_${Date.now().toString(36)}`,
          materialLabel: 'Mild Steel (A36 / S275)',
          thicknessMm: 3.0,
          kerfWidthMm: 1.4,
          cuttingFeedRateMmMin: 2200,
          pierceHeightMm: 3.5,
          cutHeightMm: 1.5,
          pierceDelaySec: 0.6,
          leadInLengthMm: 4.0,
          leadOutLengthMm: 1.5,
        },
      ],
    };
    persist({ ...library, cncTables: [next, ...library.cncTables] }, 'Added CNC table profile');
  };

  const updateCncTable = (id: string, patch: Partial<ShopCncTableProfile>) => {
    persist({
      ...library,
      cncTables: library.cncTables.map((t) => (t.id === id ? { ...t, ...patch } : t)),
    });
  };

  const deleteCncTable = (id: string) => {
    persist({ ...library, cncTables: library.cncTables.filter((t) => t.id !== id) });
  };

  const addCutChartRow = (tableId: string) => {
    const newRow: ShopCncCutChartEntry = {
      id: `cc_${Date.now().toString(36)}`,
      materialLabel: 'Mild Steel (A36 / S275)',
      thicknessMm: 3.0,
      kerfWidthMm: 1.4,
      cuttingFeedRateMmMin: 2200,
      pierceHeightMm: 3.5,
      cutHeightMm: 1.5,
      pierceDelaySec: 0.5,
      leadInLengthMm: 4.0,
      leadOutLengthMm: 1.5,
    };
    persist({
      ...library,
      cncTables: library.cncTables.map((t) =>
        t.id === tableId ? { ...t, cutCharts: [...t.cutCharts, newRow] } : t
      ),
    });
  };

  const updateCutChartRow = (
    tableId: string,
    rowId: string,
    patch: Partial<ShopCncCutChartEntry>
  ) => {
    persist({
      ...library,
      cncTables: library.cncTables.map((t) =>
        t.id === tableId
          ? {
              ...t,
              cutCharts: t.cutCharts.map((r) => (r.id === rowId ? { ...r, ...patch } : r)),
            }
          : t
      ),
    });
  };

  const deleteCutChartRow = (tableId: string, rowId: string) => {
    persist({
      ...library,
      cncTables: library.cncTables.map((t) =>
        t.id === tableId
          ? { ...t, cutCharts: t.cutCharts.filter((r) => r.id !== rowId) }
          : t
      ),
    });
  };

  // Remnant helpers
  const addManualRemnant = () => {
    const next: ShopSheetRemnant = {
      id: `rem_${Date.now().toString(36)}`,
      label: 'Shop Offcut Sheet',
      materialLabel: 'Mild Steel (A36 / S275)',
      thicknessMm: 3.0,
      widthMm: 620,
      heightMm: 1250,
      savedAt: new Date().toISOString().slice(0, 10),
    };
    persist({ ...library, remnants: [next, ...library.remnants] }, 'Added remnant sheet');
  };

  const deleteRemnant = (id: string) => {
    persist({ ...library, remnants: library.remnants.filter((r) => r.id !== id) });
  };

  const handleImportJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const parsed = parseShopMachineLibraryJson(String(reader.result ?? ''));
      if (parsed) {
        persist(parsed, 'Imported shop machine library');
      } else {
        setStatusMsg('Invalid shop machine JSON file');
        setTimeout(() => setStatusMsg(null), 2600);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/70 backdrop-blur-xs p-3 sm:p-6 overflow-y-auto">
      <div className="bg-white border border-slate-200 w-full max-w-5xl rounded-xl shadow-2xl flex flex-col max-h-[90vh] overflow-hidden">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 border-b border-slate-200 bg-slate-900 text-white">
          <div className="flex items-center gap-2.5">
            <Wrench className="w-5 h-5 text-blue-400" />
            <div>
              <h2 className="text-sm font-bold tracking-tight">
                Shared Shop Machine &amp; Calibration Library
              </h2>
              <p className="text-[11px] text-slate-300">
                Calibrated press brake V-dies, rotary bender dies, CNC plasma/laser cut charts, and saved sheet offcuts
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {statusMsg && (
              <span className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold bg-emerald-600/20 text-emerald-300 border border-emerald-500/30 rounded">
                <Check className="w-3 h-3" /> {statusMsg}
              </span>
            )}
            <button
              type="button"
              onClick={() => exportShopMachineLibraryJson(library)}
              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-200 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded cursor-pointer"
              title="Export library backup as JSON"
            >
              <Download className="w-3.5 h-3.5" /> Backup
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-200 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded cursor-pointer"
              title="Restore library from JSON"
            >
              <Upload className="w-3.5 h-3.5" /> Restore
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              onChange={handleImportJson}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => persist(createDefaultShopMachineLibrary(), 'Restored starter defaults')}
              className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium text-slate-300 hover:text-white bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded cursor-pointer"
              title="Reset to factory starter machines"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1 text-slate-400 hover:text-white rounded hover:bg-slate-800 cursor-pointer"
              aria-label="Close shop library"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Category Tabs */}
        <div className="flex items-center justify-between gap-2 px-5 pt-3 border-b border-slate-200 bg-slate-50">
          <div className="flex items-center gap-1 overflow-x-auto">
            {(
              [
                { id: 'brakes', label: `Press Brakes (${library.pressBrakes.length})`, icon: Layers },
                { id: 'benders', label: `Rotary Benders (${library.rotaryBenders.length})`, icon: CircleDot },
                { id: 'cnc', label: `CNC Cut Tables (${library.cncTables.length})`, icon: Flame },
                { id: 'remnants', label: `Saved Remnants (${library.remnants.length})`, icon: Scissors },
              ] as const
            ).map((t) => {
              const Icon = t.icon;
              const active = activeTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setActiveTab(t.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
                    active
                      ? 'border-blue-600 text-blue-700 bg-white rounded-t'
                      : 'border-transparent text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {t.label}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => {
              if (activeTab === 'brakes') addPressBrake();
              else if (activeTab === 'benders') addRotaryBender();
              else if (activeTab === 'cnc') addCncTable();
              else addManualRemnant();
            }}
            className="mb-1.5 inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded cursor-pointer shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            Add {activeTab === 'brakes' ? 'Brake Setup' : activeTab === 'benders' ? 'Die Profile' : activeTab === 'cnc' ? 'CNC Table' : 'Remnant'}
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4 bg-slate-50/50">
          {activeTab === 'brakes' && (
            <div className="space-y-3">
              {library.pressBrakes.map((b) => (
                <div
                  key={b.id}
                  className="bg-white border border-slate-200 rounded-lg p-4 space-y-3 shadow-2xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[220px]">
                      <input
                        type="text"
                        value={b.name}
                        onChange={(e) => updateBrake(b.id, { name: e.target.value })}
                        className="font-bold text-xs text-slate-900 border border-slate-300 rounded px-2 py-1 min-w-[220px]"
                      />
                      <input
                        type="text"
                        value={b.machineModel}
                        onChange={(e) => updateBrake(b.id, { machineModel: e.target.value })}
                        placeholder="Machine model"
                        className="text-xs text-slate-600 border border-slate-200 rounded px-2 py-1 flex-1 min-w-[160px]"
                      />
                    </div>
                    <div className="flex items-center gap-2">
                      {onApplyPressBrake && (
                        <button
                          type="button"
                          onClick={() => {
                            onApplyPressBrake(b);
                            onClose();
                          }}
                          className="px-2.5 py-1 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded cursor-pointer"
                        >
                          Apply to Sheet Bending
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => deleteBrake(b.id)}
                        className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"
                        title="Delete profile"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-6 gap-2 text-xs">
                    <label className="block">
                      <span className="text-[10.5px] font-semibold text-slate-500">Process</span>
                      <select
                        value={b.process}
                        onChange={(e) => updateBrake(b.id, { process: e.target.value as BendProcess })}
                        className="mt-0.5 w-full rounded border border-slate-300 px-2 py-1 bg-white"
                      >
                        <option value="air">Air Bend</option>
                        <option value="bottom">Bottoming</option>
                        <option value="coin">Coining</option>
                        <option value="folder">Box Folder</option>
                      </select>
                    </label>
                    <label className="block">
                      <span className="text-[10.5px] font-semibold text-slate-500">V-Die (mm)</span>
                      <input
                        type="number"
                        step={0.5}
                        value={b.vDieOpeningMm}
                        onChange={(e) => updateBrake(b.id, { vDieOpeningMm: Number(e.target.value) || 12 })}
                        className="mt-0.5 w-full rounded border border-slate-300 px-2 py-1 font-mono"
                      />
                    </label>
                    <label className="block">
                      <span className="text-[10.5px] font-semibold text-slate-500">Punch Ri (mm)</span>
                      <input
                        type="number"
                        step={0.2}
                        value={b.punchRadiusMm}
                        onChange={(e) => updateBrake(b.id, { punchRadiusMm: Number(e.target.value) || 1 })}
                        className="mt-0.5 w-full rounded border border-slate-300 px-2 py-1 font-mono"
                      />
                    </label>
                    <label className="block">
                      <span className="text-[10.5px] font-semibold text-slate-500">Measured K</span>
                      <input
                        type="number"
                        step={0.005}
                        min={0.15}
                        max={0.5}
                        value={b.measuredKFactor}
                        onChange={(e) => updateBrake(b.id, { measuredKFactor: Number(e.target.value) || 0.38 })}
                        className="mt-0.5 w-full rounded border border-slate-300 px-2 py-1 font-mono"
                      />
                    </label>
                    <label className="block">
                      <span className="text-[10.5px] font-semibold text-slate-500">Springback ×</span>
                      <input
                        type="number"
                        step={0.02}
                        min={0.5}
                        max={2.0}
                        value={b.springbackScale}
                        onChange={(e) => updateBrake(b.id, { springbackScale: Number(e.target.value) || 1.0 })}
                        className="mt-0.5 w-full rounded border border-slate-300 px-2 py-1 font-mono"
                      />
                    </label>
                    <label className="block">
                      <span className="text-[10.5px] font-semibold text-slate-500">Alloy</span>
                      <select
                        value={b.materialId ?? ''}
                        onChange={(e) => updateBrake(b.id, { materialId: e.target.value || undefined })}
                        className="mt-0.5 w-full rounded border border-slate-300 px-1.5 py-1 bg-white"
                      >
                        <option value="">Any Alloy</option>
                        {MATERIAL_DATABASE.map((m) => (
                          <option key={m.id} value={m.id}>
                            {m.name}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>
                </div>
              ))}
            </div>
          )}

          {activeTab === 'benders' && (
            <div className="space-y-3">
              {library.rotaryBenders.map((r) => (
                <div
                  key={r.id}
                  className="bg-white border border-slate-200 rounded-lg p-4 space-y-3 shadow-2xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[220px]">
                      <input
                        type="text"
                        value={r.name}
                        onChange={(e) => updateBender(r.id, { name: e.target.value })}
                        className="font-bold text-xs text-slate-900 border border-slate-300 rounded px-2 py-1 min-w-[240px]"
                      />
                      <input
                        type="text"
                        value={r.manufacturer}
                        onChange={(e) => updateBender(r.id, { manufacturer: e.target.value })}
                        placeholder="Bender brand"
                        className="text-xs text-slate-600 border border-slate-200 rounded px-2 py-1 w-32"
                      />
                    </div>
                    <div className="flex items-center gap-2">
                      {onApplyRotaryBender && (
                        <button
                          type="button"
                          onClick={() => {
                            onApplyRotaryBender(r);
                            onClose();
                          }}
                          className="px-2.5 py-1 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded cursor-pointer"
                        >
                          Apply to Tube Bender
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => deleteBender(r.id)}
                        className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"
                        title="Delete die"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-6 gap-2 text-xs">
                    <label className="block">
                      <span className="text-[10.5px] font-semibold text-slate-500">Tube OD (mm)</span>
                      <input
                        type="number"
                        step={0.1}
                        value={r.tubeOdMm}
                        onChange={(e) => updateBender(r.id, { tubeOdMm: Number(e.target.value) || 38.1 })}
                        className="mt-0.5 w-full rounded border border-slate-300 px-2 py-1 font-mono"
                      />
                    </label>
                    <label className="block">
                      <span className="text-[10.5px] font-semibold text-slate-500">Wall (mm)</span>
                      <input
                        type="number"
                        step={0.1}
                        value={r.wallThicknessMm}
                        onChange={(e) => updateBender(r.id, { wallThicknessMm: Number(e.target.value) || 2.5 })}
                        className="mt-0.5 w-full rounded border border-slate-300 px-2 py-1 font-mono"
                      />
                    </label>
                    <label className="block">
                      <span className="text-[10.5px] font-semibold text-slate-500">Die CLR (mm)</span>
                      <input
                        type="number"
                        step={0.5}
                        value={r.clrMm}
                        onChange={(e) => updateBender(r.id, { clrMm: Number(e.target.value) || 127 })}
                        className="mt-0.5 w-full rounded border border-slate-300 px-2 py-1 font-mono"
                      />
                    </label>
                    <label className="block">
                      <span className="text-[10.5px] font-semibold text-slate-500">Clamp Min (mm)</span>
                      <input
                        type="number"
                        step={1}
                        value={r.minClampStraightMm}
                        onChange={(e) => updateBender(r.id, { minClampStraightMm: Number(e.target.value) || 100 })}
                        className="mt-0.5 w-full rounded border border-slate-300 px-2 py-1 font-mono"
                      />
                    </label>
                    <label className="block">
                      <span className="text-[10.5px] font-semibold text-slate-500">Springback ×</span>
                      <input
                        type="number"
                        step={0.02}
                        value={r.springbackScale}
                        onChange={(e) => updateBender(r.id, { springbackScale: Number(e.target.value) || 1.0 })}
                        className="mt-0.5 w-full rounded border border-slate-300 px-2 py-1 font-mono"
                      />
                    </label>
                    <label className="block">
                      <span className="text-[10.5px] font-semibold text-slate-500">Slack Offset (°)</span>
                      <input
                        type="number"
                        step={0.1}
                        value={r.slackOffsetDeg}
                        onChange={(e) => updateBender(r.id, { slackOffsetDeg: Number(e.target.value) || 0 })}
                        className="mt-0.5 w-full rounded border border-slate-300 px-2 py-1 font-mono"
                      />
                    </label>
                  </div>
                </div>
              ))}
            </div>
          )}

          {activeTab === 'cnc' && (
            <div className="space-y-4">
              {library.cncTables.map((tbl) => (
                <div
                  key={tbl.id}
                  className="bg-white border border-slate-200 rounded-lg p-4 space-y-3 shadow-2xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <input
                      type="text"
                      value={tbl.name}
                      onChange={(e) => updateCncTable(tbl.id, { name: e.target.value })}
                      className="font-bold text-xs text-slate-900 border border-slate-300 rounded px-2 py-1 min-w-[260px]"
                    />
                    <div className="flex items-center gap-2 text-xs">
                      <select
                        value={tbl.processType}
                        onChange={(e) => updateCncTable(tbl.id, { processType: e.target.value as CncProcessType })}
                        className="rounded border border-slate-300 px-2 py-1 bg-white"
                      >
                        <option value="plasma">Plasma</option>
                        <option value="laser">Laser</option>
                        <option value="waterjet">Waterjet</option>
                      </select>
                      <select
                        value={tbl.dialect}
                        onChange={(e) => updateCncTable(tbl.id, { dialect: e.target.value as CncDialect })}
                        className="rounded border border-slate-300 px-2 py-1 bg-white font-mono"
                      >
                        {Object.entries(CNC_DIALECT_PRESETS).map(([id, d]) => (
                          <option key={id} value={id}>
                            {d.name}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={() => deleteCncTable(tbl.id)}
                        className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"
                        title="Delete CNC table"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-6 gap-2 text-xs">
                    <label className="block">
                      <span className="text-[10.5px] font-semibold text-slate-500">Bed W (mm)</span>
                      <input
                        type="number"
                        value={tbl.tableWidthMm}
                        onChange={(e) => updateCncTable(tbl.id, { tableWidthMm: Number(e.target.value) || 1250 })}
                        className="mt-0.5 w-full rounded border border-slate-300 px-2 py-1 font-mono"
                      />
                    </label>
                    <label className="block">
                      <span className="text-[10.5px] font-semibold text-slate-500">Bed H (mm)</span>
                      <input
                        type="number"
                        value={tbl.tableHeightMm}
                        onChange={(e) => updateCncTable(tbl.id, { tableHeightMm: Number(e.target.value) || 2500 })}
                        className="mt-0.5 w-full rounded border border-slate-300 px-2 py-1 font-mono"
                      />
                    </label>
                    <label className="block">
                      <span className="text-[10.5px] font-semibold text-slate-500">Small Hole ≤ (mm)</span>
                      <input
                        type="number"
                        value={tbl.smallHoleMaxDiaMm}
                        onChange={(e) => updateCncTable(tbl.id, { smallHoleMaxDiaMm: Number(e.target.value) || 25 })}
                        className="mt-0.5 w-full rounded border border-slate-300 px-2 py-1 font-mono"
                      />
                    </label>
                    <label className="block">
                      <span className="text-[10.5px] font-semibold text-slate-500">Hole Feed (%)</span>
                      <input
                        type="number"
                        min={20}
                        max={100}
                        value={tbl.smallHoleFeedPct}
                        onChange={(e) => updateCncTable(tbl.id, { smallHoleFeedPct: Number(e.target.value) || 60 })}
                        className="mt-0.5 w-full rounded border border-slate-300 px-2 py-1 font-mono"
                      />
                    </label>
                    <label className="block">
                      <span className="text-[10.5px] font-semibold text-slate-500">THC Off M-Code</span>
                      <input
                        type="text"
                        value={tbl.thcOffCode}
                        onChange={(e) => updateCncTable(tbl.id, { thcOffCode: e.target.value })}
                        className="mt-0.5 w-full rounded border border-slate-300 px-2 py-1 font-mono"
                      />
                    </label>
                    <label className="block">
                      <span className="text-[10.5px] font-semibold text-slate-500">THC On M-Code</span>
                      <input
                        type="text"
                        value={tbl.thcOnCode}
                        onChange={(e) => updateCncTable(tbl.id, { thcOnCode: e.target.value })}
                        className="mt-0.5 w-full rounded border border-slate-300 px-2 py-1 font-mono"
                      />
                    </label>
                  </div>

                  {/* Cut Chart Table */}
                  <div className="pt-2 border-t border-slate-100">
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-[11px] font-bold uppercase text-slate-500">
                        Calibrated Material Cut Chart ({tbl.cutCharts.length} entries)
                      </span>
                      <button
                        type="button"
                        onClick={() => addCutChartRow(tbl.id)}
                        className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded cursor-pointer"
                      >
                        <Plus className="w-3 h-3" /> Add Row
                      </button>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-[11px] border-collapse">
                        <thead>
                          <tr className="bg-slate-100 text-slate-600 text-left">
                            <th className="p-1.5">Material</th>
                            <th className="p-1.5 w-16">T (mm)</th>
                            <th className="p-1.5 w-16">Kerf</th>
                            <th className="p-1.5 w-20">Feed mm/m</th>
                            <th className="p-1.5 w-16">Pierce Z</th>
                            <th className="p-1.5 w-16">Cut Z</th>
                            <th className="p-1.5 w-16">Dwell s</th>
                            <th className="p-1.5 w-16">Lead-In</th>
                            <th className="p-1.5 w-8" />
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {tbl.cutCharts.map((row) => (
                            <tr key={row.id}>
                              <td className="p-1">
                                <input
                                  type="text"
                                  value={row.materialLabel}
                                  onChange={(e) =>
                                    updateCutChartRow(tbl.id, row.id, { materialLabel: e.target.value })
                                  }
                                  className="w-full rounded border border-slate-200 px-1.5 py-0.5"
                                />
                              </td>
                              <td className="p-1">
                                <input
                                  type="number"
                                  step={0.5}
                                  value={row.thicknessMm}
                                  onChange={(e) =>
                                    updateCutChartRow(tbl.id, row.id, { thicknessMm: Number(e.target.value) || 2 })
                                  }
                                  className="w-full rounded border border-slate-200 px-1 py-0.5 font-mono"
                                />
                              </td>
                              <td className="p-1">
                                <input
                                  type="number"
                                  step={0.05}
                                  value={row.kerfWidthMm}
                                  onChange={(e) =>
                                    updateCutChartRow(tbl.id, row.id, { kerfWidthMm: Number(e.target.value) || 1.2 })
                                  }
                                  className="w-full rounded border border-slate-200 px-1 py-0.5 font-mono"
                                />
                              </td>
                              <td className="p-1">
                                <input
                                  type="number"
                                  step={50}
                                  value={row.cuttingFeedRateMmMin}
                                  onChange={(e) =>
                                    updateCutChartRow(tbl.id, row.id, {
                                      cuttingFeedRateMmMin: Number(e.target.value) || 2000,
                                    })
                                  }
                                  className="w-full rounded border border-slate-200 px-1 py-0.5 font-mono"
                                />
                              </td>
                              <td className="p-1">
                                <input
                                  type="number"
                                  step={0.1}
                                  value={row.pierceHeightMm}
                                  onChange={(e) =>
                                    updateCutChartRow(tbl.id, row.id, { pierceHeightMm: Number(e.target.value) || 3.5 })
                                  }
                                  className="w-full rounded border border-slate-200 px-1 py-0.5 font-mono"
                                />
                              </td>
                              <td className="p-1">
                                <input
                                  type="number"
                                  step={0.1}
                                  value={row.cutHeightMm}
                                  onChange={(e) =>
                                    updateCutChartRow(tbl.id, row.id, { cutHeightMm: Number(e.target.value) || 1.5 })
                                  }
                                  className="w-full rounded border border-slate-200 px-1 py-0.5 font-mono"
                                />
                              </td>
                              <td className="p-1">
                                <input
                                  type="number"
                                  step={0.05}
                                  value={row.pierceDelaySec}
                                  onChange={(e) =>
                                    updateCutChartRow(tbl.id, row.id, { pierceDelaySec: Number(e.target.value) || 0.4 })
                                  }
                                  className="w-full rounded border border-slate-200 px-1 py-0.5 font-mono"
                                />
                              </td>
                              <td className="p-1">
                                <input
                                  type="number"
                                  step={0.5}
                                  value={row.leadInLengthMm}
                                  onChange={(e) =>
                                    updateCutChartRow(tbl.id, row.id, { leadInLengthMm: Number(e.target.value) || 3.5 })
                                  }
                                  className="w-full rounded border border-slate-200 px-1 py-0.5 font-mono"
                                />
                              </td>
                              <td className="p-1 text-center">
                                <button
                                  type="button"
                                  onClick={() => deleteCutChartRow(tbl.id, row.id)}
                                  className="text-slate-400 hover:text-red-600 cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {activeTab === 'remnants' && (
            <div className="space-y-2.5">
              {library.remnants.length === 0 ? (
                <div className="bg-white border border-dashed border-slate-300 rounded-lg p-8 text-center text-xs text-slate-500">
                  No saved sheet remnants yet. After nesting parts in <strong>2D Sheet Nesting</strong>, click{' '}
                  <strong>Save Remnant to Shop Stock</strong> (or click <strong>Add Remnant</strong> above) to reuse offcuts on future jobs.
                </div>
              ) : (
                library.remnants.map((rem) => (
                  <div
                    key={rem.id}
                    className="bg-white border border-slate-200 rounded-lg p-3.5 flex flex-wrap items-center justify-between gap-3"
                  >
                    <div>
                      <div className="text-xs font-bold text-slate-900">{rem.label}</div>
                      <div className="text-[11px] font-mono text-slate-600 mt-0.5">
                        {fmtL(rem.widthMm)} × {fmtL(rem.heightMm)} · {rem.thicknessMm} mm {rem.materialLabel} · Saved {rem.savedAt}
                      </div>
                      {rem.sourceNote && (
                        <div className="text-[10.5px] text-slate-400 mt-0.5">{rem.sourceNote}</div>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      {onApplyRemnantToNest && (
                        <button
                          type="button"
                          onClick={() => {
                            onApplyRemnantToNest(rem);
                            onClose();
                          }}
                          className="px-2.5 py-1 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded cursor-pointer"
                        >
                          Load into Sheet Nesting
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => deleteRemnant(rem.id)}
                        className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"
                        title="Delete remnant"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
