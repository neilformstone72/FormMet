import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Cog,
  Disc,
  Droplets,
  FileSpreadsheet,
  Gauge,
  Printer,
  RotateCcw,
  Search,
} from 'lucide-react';
import {
  DrillBitType,
  DrillCoolantType,
  DrillMachineType,
  DrillMaterialId,
  DrillSpeedInput,
  UnitSystem,
} from '../types/engineering';
import {
  buildDrillReferenceTable,
  calculateDrillSpeed,
  DRILL_BIT_TYPES,
  DRILL_MATERIALS,
  DRILL_PRESETS,
} from '../utils/drillingMath';
import {
  exportDrillingShopCardHTML,
  exportDrillingTableCSV,
} from '../utils/exporters';
import { createDefaultDrillSharpeningInput } from '../utils/drillSharpeningMath';
import { createDefaultChainDrillingInput } from '../utils/chainDrillingMath';
import { DrillSharpeningPanel } from './DrillSharpeningPanel';
import { ChainDrillingPanel } from './ChainDrillingPanel';
import { ThreadRepairPanel } from './ThreadRepairPanel';
import { ChainIndexingPanel } from './ChainIndexingPanel';

interface DrillingWorkspaceProps {
  unit: UnitSystem;
  onUnitChange: (unit: UnitSystem) => void;
  input: DrillSpeedInput;
  onChange: (next: DrillSpeedInput) => void;
  onReset: () => void;
}

const QUICK_DIAMETER_BUTTONS: Array<{ mm: number; label: string }> = [
  { mm: 3.2, label: '1/8" (3.2)' },
  { mm: 4.2, label: 'M5 (4.2)' },
  { mm: 5.0, label: 'M6 (5.0)' },
  { mm: 6.8, label: 'M8 (6.8)' },
  { mm: 8.5, label: 'M10 (8.5)' },
  { mm: 10.2, label: 'M12 (10.2)' },
  { mm: 12.7, label: '1/2" (12.7)' },
  { mm: 38.1, label: '1-1/2" Saw' },
];

export const DrillingWorkspace: React.FC<DrillingWorkspaceProps> = ({
  unit,
  onUnitChange,
  input,
  onChange,
  onReset,
}) => {
  const [tableSearch, setTableSearch] = useState('');

  const result = useMemo(() => calculateDrillSpeed(input), [input]);
  const referenceRows = useMemo(() => buildDrillReferenceTable(input), [input]);

  const filteredRows = useMemo(() => {
    const q = tableSearch.trim().toLowerCase();
    if (!q) return referenceRows;
    return referenceRows.filter(
      (r) =>
        r.diaMm.toFixed(2).includes(q) ||
        r.imperialLabel.toLowerCase().includes(q) ||
        r.tapOrClearanceNote.toLowerCase().includes(q)
    );
  }, [referenceRows, tableSearch]);

  const diaDisplay =
    unit === 'in'
      ? Number((input.drillDiaMm / 25.4).toFixed(3))
      : Number(input.drillDiaMm.toFixed(2));

  const depthDisplay =
    unit === 'in'
      ? Number((input.holeDepthMm / 25.4).toFixed(2))
      : Number(input.holeDepthMm.toFixed(1));

  const machineOptions: Array<{ id: DrillMachineType; label: string }> = [
    { id: 'bench-drill-press', label: 'Bench / Floor Drill Press' },
    { id: 'knee-mill', label: 'Bridgeport / Knee Mill' },
    { id: 'hand-drill', label: 'Cordless / Hand Drill' },
    { id: 'cnc-machining-center', label: 'CNC Machining Center' },
  ];

  const handleMachineChange = (machineType: DrillMachineType) => {
    const defaults: Record<DrillMachineType, { min: number; max: number }> = {
      'bench-drill-press': { min: 220, max: 3100 },
      'knee-mill': { min: 70, max: 4200 },
      'hand-drill': { min: 0, max: 2000 },
      'cnc-machining-center': { min: 100, max: 10000 },
    };
    const nextRange = defaults[machineType];
    onChange({
      ...input,
      machineType,
      machineMinRpm: nextRange.min,
      machineMaxRpm: nextRange.max,
    });
  };

  // Visual SVG point cone geometry based on bit type & point angle
  const pointHalfAngleRad =
    ((result.materialSpec.pointAngleDeg || 118) / 2) * (Math.PI / 180);
  const bitHalfWidthPx =
    input.bitType === 'hole-saw' || input.bitType === 'annular-rotacut'
      ? 34
      : Math.max(11, Math.min(34, 10 + input.drillDiaMm * 0.65));
  const tipDropPx =
    input.bitType === 'hole-saw' ||
    input.bitType === 'annular-rotacut' ||
    input.bitType === 'step-drill'
      ? 0
      : Math.max(8, Math.min(26, bitHalfWidthPx / Math.tan(pointHalfAngleRad)));

  const plateHeightPx = Math.max(22, Math.min(68, 16 + input.holeDepthMm * 1.15));
  const plateTopY = 122;
  const bitTipY = 136;

  // Spindle RPM gauge bar position (0..safeRpmMax*1.4)
  const gaugeMax = Math.max(result.safeRpmMax * 1.35, result.recommendedRpm * 1.15, 300);
  const safeStartPct = Math.min(100, (result.safeRpmMin / gaugeMax) * 100);
  const safeWidthPct = Math.max(
    4,
    Math.min(100 - safeStartPct, ((result.safeRpmMax - result.safeRpmMin) / gaugeMax) * 100)
  );
  const recMarkerPct = Math.max(2, Math.min(98, (result.recommendedRpm / gaugeMax) * 100));

  return (
    <div className="max-w-[1600px] mx-auto px-4 sm:px-6 py-5 space-y-5">
      {/* Header Strip */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <h1 className="text-xl font-semibold text-slate-900 tracking-tight">
            Drill &amp; Drill Press Speed, Feed &amp; Pulley Calculator
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Surface cutting speed (SFM &amp; m/min), spindle RPM, 12-step pulley belt ladder, chip load feed rate, pilot drill sizing &amp; peck cycle depth
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(input.activeMode ?? 'speeds-feeds') === 'speeds-feeds' && (
            <>
              <button
                type="button"
                onClick={() => exportDrillingShopCardHTML(input, result, referenceRows)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 rounded-md cursor-pointer whitespace-nowrap shrink-0"
              >
                <Printer className="w-3.5 h-3.5 text-blue-600" />
                Print Speed Chart
              </button>
              <button
                type="button"
                onClick={() => exportDrillingTableCSV(input, result, referenceRows)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 rounded-md cursor-pointer whitespace-nowrap shrink-0"
              >
                <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
                Export Speeds CSV
              </button>
            </>
          )}

          <div
            role="group"
            aria-label="Unit system"
            className="flex items-center bg-slate-100 p-1 rounded-md border border-slate-200"
          >
            {(
              [
                { id: 'mm', label: 'Metric (mm)' },
                { id: 'in', label: 'Imperial (in)' },
              ] as const
            ).map((u) => (
              <button
                key={u.id}
                type="button"
                onClick={() => onUnitChange(u.id)}
                className={`px-2.5 py-1 text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                  unit === u.id
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {u.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Mode Switcher: Speeds & Feeds, Sharpening Jig, Chain Drilling */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Drilling workspace mode"
          className="inline-flex flex-wrap items-center bg-slate-100 p-1 rounded-lg border border-slate-200 gap-0.5"
        >
          {(
            [
              { id: 'speeds-feeds', label: 'Speeds, Feeds & Tap Charts' },
              { id: 'sharpening-jig', label: 'Sharpening Jig, 4-Facet & 1:1 Gauge' },
              { id: 'chain-drilling', label: 'Chain Drilling Advisor' },
              { id: 'thread-repair', label: 'Thread Repair & Extraction' },
              { id: 'chain-indexing', label: 'Dividing Head & Chain Drive' },
            ] as const
          ).map((tab) => {
            const isActive = (input.activeMode ?? 'speeds-feeds') === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() =>
                  onChange({
                    ...input,
                    activeMode: tab.id,
                    sharpening:
                      input.sharpening ?? createDefaultDrillSharpeningInput(input.drillDiaMm),
                    chainDrilling:
                      input.chainDrilling ?? createDefaultChainDrillingInput(input.drillDiaMm),
                  })
                }
                className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  isActive
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {(input.activeMode ?? 'speeds-feeds') === 'sharpening-jig' ? (
        <DrillSharpeningPanel
          unit={unit}
          input={input.sharpening ?? createDefaultDrillSharpeningInput(input.drillDiaMm)}
          onChange={(nextSharpening) =>
            onChange({
              ...input,
              activeMode: 'sharpening-jig',
              sharpening: nextSharpening,
            })
          }
          onReset={() =>
            onChange({
              ...input,
              activeMode: 'sharpening-jig',
              sharpening: createDefaultDrillSharpeningInput(input.drillDiaMm),
            })
          }
        />
      ) : (input.activeMode ?? 'speeds-feeds') === 'chain-drilling' ? (
        <ChainDrillingPanel
          unit={unit}
          input={input.chainDrilling ?? createDefaultChainDrillingInput(input.drillDiaMm)}
          onChange={(nextChain) =>
            onChange({
              ...input,
              activeMode: 'chain-drilling',
              chainDrilling: nextChain,
            })
          }
          onReset={() =>
            onChange({
              ...input,
              activeMode: 'chain-drilling',
              chainDrilling: createDefaultChainDrillingInput(input.drillDiaMm),
            })
          }
        />
      ) : (input.activeMode ?? 'speeds-feeds') === 'thread-repair' ? (
        <ThreadRepairPanel unit={unit} />
      ) : (input.activeMode ?? 'speeds-feeds') === 'chain-indexing' ? (
        <ChainIndexingPanel unit={unit} />
      ) : (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Configurator Sidebar */}
        <aside className="lg:col-span-4 xl:col-span-3 space-y-4">
          <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-900 flex items-center gap-1.5">
                <Disc className="w-4 h-4 text-blue-600" />
                Drilling Setup Parameters
              </h2>
              <button
                type="button"
                onClick={onReset}
                title="Reset drilling parameters"
                className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 hover:text-slate-800 cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                Reset
              </button>
            </div>

            {/* Quick Shop Presets */}
            <div>
              <div className="text-[11px] font-medium text-slate-500 mb-1.5">
                Quick Shop Presets
              </div>
              <div className="grid grid-cols-1 gap-1.5">
                {DRILL_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() =>
                      onChange({
                        ...input,
                        ...preset.input,
                      })
                    }
                    className="px-2.5 py-1.5 text-left bg-slate-50 hover:bg-blue-50 border border-slate-200 hover:border-blue-300 rounded cursor-pointer transition-colors"
                  >
                    <div className="text-[11px] font-semibold text-slate-900">
                      {preset.label}
                    </div>
                    <div className="text-[10px] font-mono text-slate-500">
                      {preset.subtitle}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Machine Type + Pulley/VFD Bounds */}
            <div className="space-y-2 pt-1 border-t border-slate-100">
              <label
                htmlFor="drill-machine-type"
                className="block text-[11px] font-medium text-slate-600"
              >
                Machine / Spindle Rigidity
              </label>
              <select
                id="drill-machine-type"
                value={input.machineType}
                onChange={(e) => handleMachineChange(e.target.value as DrillMachineType)}
                className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:border-blue-500"
              >
                {machineOptions.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.label}
                  </option>
                ))}
              </select>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label
                    htmlFor="drill-min-rpm"
                    className="block text-[10px] text-slate-500 mb-0.5"
                  >
                    Min Spindle RPM
                  </label>
                  <input
                    id="drill-min-rpm"
                    type="number"
                    min={0}
                    max={2000}
                    step={10}
                    value={input.machineMinRpm}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      if (!Number.isFinite(val)) return;
                      onChange({
                        ...input,
                        machineMinRpm: Math.max(0, Math.min(input.machineMaxRpm - 50, val)),
                      });
                    }}
                    className="w-full px-2 py-1 text-xs font-mono tabular-nums bg-white border border-slate-300 rounded text-slate-900"
                  />
                </div>
                <div>
                  <label
                    htmlFor="drill-max-rpm"
                    className="block text-[10px] text-slate-500 mb-0.5"
                  >
                    Max Spindle RPM
                  </label>
                  <input
                    id="drill-max-rpm"
                    type="number"
                    min={300}
                    max={24000}
                    step={50}
                    value={input.machineMaxRpm}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      if (!Number.isFinite(val)) return;
                      onChange({
                        ...input,
                        machineMaxRpm: Math.max(input.machineMinRpm + 100, Math.min(24000, val)),
                      });
                    }}
                    className="w-full px-2 py-1 text-xs font-mono tabular-nums bg-white border border-slate-300 rounded text-slate-900"
                  />
                </div>
              </div>
            </div>

            {/* Material Being Drilled */}
            <div className="pt-1 border-t border-slate-100">
              <label
                htmlFor="drill-material"
                className="block text-[11px] font-medium text-slate-600 mb-1"
              >
                Material Being Drilled
              </label>
              <select
                id="drill-material"
                value={input.materialId}
                onChange={(e) =>
                  onChange({
                    ...input,
                    materialId: e.target.value as DrillMaterialId,
                  })
                }
                className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:border-blue-500"
              >
                {DRILL_MATERIALS.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.label}
                  </option>
                ))}
              </select>
              <div className="mt-1 text-[10px] font-mono text-slate-500">
                Base HSS {result.materialSpec.baseSfmHss} SFM · {result.materialSpec.vcMinMMin}–{result.materialSpec.vcMaxMMin} m/min
              </div>
            </div>

            {/* Drill Bit / Tool Type */}
            <div>
              <label
                htmlFor="drill-bit-type"
                className="block text-[11px] font-medium text-slate-600 mb-1"
              >
                Drill Bit / Cutter Type
              </label>
              <select
                id="drill-bit-type"
                value={input.bitType}
                onChange={(e) =>
                  onChange({
                    ...input,
                    bitType: e.target.value as DrillBitType,
                  })
                }
                className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:border-blue-500"
              >
                {DRILL_BIT_TYPES.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.label}
                  </option>
                ))}
              </select>
              <div className="mt-1 text-[10px] text-slate-500 leading-snug">
                {result.bitSpec.notes}
              </div>
            </div>

            {/* Drill Diameter + Quick Size Buttons */}
            <div className="space-y-2 pt-1 border-t border-slate-100">
              <div className="flex items-center justify-between text-[11px]">
                <label htmlFor="drill-dia-input" className="font-medium text-slate-600">
                  Drill Diameter ({unit})
                </label>
                <span className="font-mono font-semibold text-blue-700 tabular-nums">
                  {input.drillDiaMm.toFixed(2)} mm ({(input.drillDiaMm / 25.4).toFixed(3)}&quot;)
                </span>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="range"
                  min={1.5}
                  max={60.0}
                  step={0.1}
                  value={Math.min(60, input.drillDiaMm)}
                  onChange={(e) =>
                    onChange({ ...input, drillDiaMm: Number(e.target.value) })
                  }
                  className="flex-1 accent-blue-600 cursor-pointer"
                />
                <input
                  id="drill-dia-input"
                  type="number"
                  min={unit === 'in' ? 0.04 : 1.0}
                  max={unit === 'in' ? 4.2 : 110}
                  step={unit === 'in' ? 0.005 : 0.1}
                  value={diaDisplay}
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    if (!Number.isFinite(val)) return;
                    const mm = unit === 'in' ? val * 25.4 : val;
                    onChange({
                      ...input,
                      drillDiaMm: Math.max(0.8, Math.min(110, Number(mm.toFixed(2)))),
                    });
                  }}
                  className="w-20 px-2 py-1 text-xs font-mono tabular-nums bg-white border border-slate-300 rounded text-slate-900"
                />
              </div>

              <div className="grid grid-cols-4 gap-1">
                {QUICK_DIAMETER_BUTTONS.map((btn) => {
                  const active = Math.abs(input.drillDiaMm - btn.mm) < 0.08;
                  return (
                    <button
                      key={btn.mm}
                      type="button"
                      onClick={() => onChange({ ...input, drillDiaMm: btn.mm })}
                      className={`px-1 py-1 text-[10px] font-mono tabular-nums rounded border cursor-pointer ${
                        active
                          ? 'bg-blue-600 text-white border-blue-600'
                          : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {btn.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Hole Depth / Plate Thickness + Coolant */}
            <div className="grid grid-cols-2 gap-2 pt-1 border-t border-slate-100">
              <div>
                <label
                  htmlFor="drill-depth-input"
                  className="block text-[11px] font-medium text-slate-600 mb-1"
                >
                  Hole Depth ({unit})
                </label>
                <input
                  id="drill-depth-input"
                  type="number"
                  min={unit === 'in' ? 0.04 : 1}
                  max={unit === 'in' ? 8 : 200}
                  step={unit === 'in' ? 0.05 : 0.5}
                  value={depthDisplay}
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    if (!Number.isFinite(val)) return;
                    const mm = unit === 'in' ? val * 25.4 : val;
                    onChange({
                      ...input,
                      holeDepthMm: Math.max(0.5, Math.min(200, Number(mm.toFixed(1)))),
                    });
                  }}
                  className="w-full px-2 py-1.5 text-xs font-mono tabular-nums bg-white border border-slate-300 rounded-md text-slate-900"
                />
              </div>

              <div>
                <label
                  htmlFor="drill-coolant-mode"
                  className="block text-[11px] font-medium text-slate-600 mb-1"
                >
                  Coolant / Lube
                </label>
                <select
                  id="drill-coolant-mode"
                  value={input.coolantMode}
                  onChange={(e) =>
                    onChange({
                      ...input,
                      coolantMode: e.target.value as DrillCoolantType,
                    })
                  }
                  className="w-full px-2 py-1.5 text-xs bg-white border border-slate-300 rounded-md text-slate-900"
                >
                  <option value="auto">Auto (By Material)</option>
                  <option value="cutting-oil">Cutting Oil</option>
                  <option value="flood-mist">Flood / Mist</option>
                  <option value="kerosene-wd40">WD-40 / Wax</option>
                  <option value="dry">Dry (Air Clear)</option>
                </select>
              </div>
            </div>
          </div>
        </aside>

        {/* Main Engineering Workspace */}
        <div className="lg:col-span-8 xl:col-span-9 space-y-5">
          {/* 4 KPI Summary Tiles */}
          <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
            <div className="bg-white border border-slate-200 rounded-lg p-3.5">
              <div className="text-[11px] font-medium text-slate-500">
                Target Spindle Speed
              </div>
              <div className="mt-1 text-2xl font-bold font-mono tabular-nums text-blue-700">
                {result.recommendedRpm}{' '}
                <span className="text-sm font-semibold text-slate-500">RPM</span>
              </div>
              <div className="mt-1 text-xs font-mono tabular-nums text-slate-600">
                {input.machineType === 'bench-drill-press'
                  ? `Ideal ${result.idealRpm} · Belt Step #${result.pulleyStepIndex}/12`
                  : `Safe Band ${result.safeRpmMin}–${result.safeRpmMax} RPM`}
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-lg p-3.5">
              <div className="text-[11px] font-medium text-slate-500">
                Surface Cutting Speed
              </div>
              <div className="mt-1 text-2xl font-bold font-mono tabular-nums text-slate-900">
                {result.effectiveVcMMin.toFixed(1)}{' '}
                <span className="text-sm font-semibold text-slate-500">m/min</span>
              </div>
              <div className="mt-1 text-xs font-mono tabular-nums text-blue-700">
                {result.effectiveSfm} SFM · {result.bitSpec.shortLabel}
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-lg p-3.5">
              <div className="text-[11px] font-medium text-slate-500">
                Feed Rate &amp; Chip Load
              </div>
              <div className="mt-1 text-2xl font-bold font-mono tabular-nums text-slate-900">
                {result.feedRateMmMin}{' '}
                <span className="text-sm font-semibold text-slate-500">mm/min</span>
              </div>
              <div className="mt-1 text-xs font-mono tabular-nums text-slate-600">
                {result.feedRateIpm} IPM · {result.feedPerRevMm.toFixed(3)} mm/rev
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-lg p-3.5">
              <div className="text-[11px] font-medium text-slate-500">
                Pilot Drill &amp; Peck Depth
              </div>
              <div className="mt-1 text-xl font-bold font-mono tabular-nums text-slate-900">
                {result.pilotRecommended
                  ? `Ø${result.pilotDiaMm.toFixed(1)} mm`
                  : 'Direct Plunge'}
              </div>
              <div className="mt-1 text-xs font-mono tabular-nums text-slate-600">
                {result.peckRequired
                  ? `Peck ${result.subsequentPeckMm} mm (L/D ${result.aspectRatioLD}×)`
                  : `Single pass · L/D ${result.aspectRatioLD}×`}
              </div>
            </div>
          </div>

          {/* Warnings */}
          {result.warnings.length > 0 && (
            <div className="bg-amber-50 border border-amber-200 rounded-lg p-3.5 space-y-1.5">
              {result.warnings.map((w, idx) => (
                <div key={idx} className="flex items-start gap-2 text-xs text-amber-900">
                  <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  <span>{w}</span>
                </div>
              ))}
            </div>
          )}

          {/* Machine Pulley Card + Interactive Drill Geometry SVG */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
            <div className="xl:col-span-7 bg-white border border-slate-200 rounded-lg p-4 space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100">
                <div>
                  <h2 className="text-sm font-semibold text-slate-900 flex items-center gap-1.5">
                    <Gauge className="w-4 h-4 text-blue-600" />
                    Spindle &amp; Pulley Setup — {result.materialSpec.shortLabel} (Ø{input.drillDiaMm.toFixed(1)} mm)
                  </h2>
                  <p className="text-xs text-slate-500">
                    {result.bitSpec.label} · Depth {input.holeDepthMm.toFixed(1)} mm ({(input.holeDepthMm / 25.4).toFixed(2)}&quot;)
                  </p>
                </div>
                <span className="text-xs font-mono text-slate-700 bg-slate-100 px-2 py-1 rounded border border-slate-200">
                  Safe {result.safeRpmMin}–{result.safeRpmMax} RPM
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs">
                <div className="bg-slate-50 border border-slate-200 rounded p-2.5">
                  <div className="text-[11px] text-slate-500">Recommended Coolant</div>
                  <div className="mt-0.5 font-semibold text-slate-900">
                    {result.effectiveCoolantLabel}
                  </div>
                </div>

                <div className="bg-slate-50 border border-slate-200 rounded p-2.5">
                  <div className="text-[11px] text-slate-500">Point Geometry</div>
                  <div className="mt-0.5 font-mono font-semibold text-slate-900">
                    {result.pointAngleLabel}
                  </div>
                </div>

                <div className="bg-slate-50 border border-slate-200 rounded p-2.5">
                  <div className="text-[11px] text-slate-500">Pilot Hole Check</div>
                  <div className="mt-0.5 font-mono font-semibold text-slate-900">
                    {result.pilotRecommended
                      ? `Ø${result.pilotDiaLabel}`
                      : 'Center Punch Only'}
                  </div>
                </div>

                <div className="bg-slate-50 border border-slate-200 rounded p-2.5">
                  <div className="text-[11px] text-slate-500">Chip Load (IPR / mm)</div>
                  <div className="mt-0.5 font-mono font-semibold text-slate-900 tabular-nums">
                    {result.feedPerRevMm.toFixed(3)} mm/r
                    <div className="text-[10px] text-blue-700">
                      {result.feedPerRevIn.toFixed(4)}&quot;/rev
                    </div>
                  </div>
                </div>

                <div className="bg-slate-50 border border-slate-200 rounded p-2.5">
                  <div className="text-[11px] text-slate-500">Est. Thrust &amp; Torque</div>
                  <div className="mt-0.5 font-mono font-semibold text-slate-900 tabular-nums">
                    {result.estThrustN} N · {result.estTorqueNm} Nm
                  </div>
                </div>

                <div className="bg-slate-50 border border-slate-200 rounded p-2.5">
                  <div className="text-[11px] text-slate-500">Peck Schedule</div>
                  <div className="mt-0.5 font-mono font-semibold text-slate-900 tabular-nums">
                    {result.peckRequired
                      ? `${result.initialPeckMm} → ${result.subsequentPeckMm} mm`
                      : `Continuous (L/D ${result.aspectRatioLD}×)`}
                  </div>
                </div>
              </div>

              {/* 12-Step Drill Press Pulley Belt Speed Ladder */}
              <div className="pt-2 border-t border-slate-100 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-800 flex items-center gap-1.5">
                    <Cog className="w-3.5 h-3.5 text-blue-600" />
                    12-Step Pulley Belt Speed Ladder ({input.machineMinRpm}–{input.machineMaxRpm} RPM)
                  </span>
                  <span className="font-mono text-[11px] text-blue-700 font-semibold">
                    Step #{result.pulleyStepIndex}: {result.nearestPulleyRpm} RPM
                  </span>
                </div>

                <div className="grid grid-cols-4 sm:grid-cols-6 gap-1.5">
                  {result.pulleyLadderRpms.map((rpm, idx) => {
                    const stepNum = idx + 1;
                    const isActive = stepNum === result.pulleyStepIndex;
                    const inSafeBand = rpm >= result.safeRpmMin && rpm <= result.safeRpmMax;
                    return (
                      <div
                        key={stepNum}
                        className={`px-2 py-1.5 rounded border text-center font-mono tabular-nums ${
                          isActive
                            ? 'bg-blue-600 text-white border-blue-600'
                            : inSafeBand
                              ? 'bg-emerald-50 text-emerald-900 border-emerald-200'
                              : 'bg-slate-50 text-slate-600 border-slate-200'
                        }`}
                      >
                        <div
                          className={`text-[9px] uppercase ${
                            isActive ? 'text-blue-100' : 'text-slate-400'
                          }`}
                        >
                          Belt #{stepNum}
                        </div>
                        <div className="text-xs font-bold">{rpm}</div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Workshop Chip & Coolant Tips */}
              <div className="space-y-1.5 pt-2 border-t border-slate-100 text-xs text-slate-600">
                <div className="font-semibold text-slate-800 flex items-center gap-1.5">
                  <Droplets className="w-3.5 h-3.5 text-blue-600" />
                  Workshop Chip Control &amp; Coolant Notes
                </div>
                {result.shopTips.map((tip, idx) => (
                  <p key={idx} className="text-[11px] text-slate-600 leading-relaxed">
                    · {tip}
                  </p>
                ))}
              </div>
            </div>

            {/* Technical SVG Tooling, Peck & Spindle Window Diagram */}
            <div className="xl:col-span-5 bg-white border border-slate-200 rounded-lg p-4 flex flex-col justify-between space-y-3">
              <div className="flex items-center justify-between">
                <div className="text-xs font-semibold text-slate-900">
                  Cutter Engagement, Pilot &amp; Peck Geometry
                </div>
                <span className="text-[11px] font-mono text-slate-500">
                  Ø{input.drillDiaMm.toFixed(1)} × {input.holeDepthMm.toFixed(1)} mm
                </span>
              </div>

              <svg
                viewBox="0 0 380 235"
                className="w-full h-auto"
                aria-label="Drill bit point geometry, pilot hole and peck depth diagram"
              >
                <rect x="0" y="0" width="380" height="235" rx="6" fill="#f8fafc" />

                {/* Workpiece Plate */}
                <rect
                  x="36"
                  y={plateTopY}
                  width="308"
                  height={plateHeightPx}
                  fill="#cbd5e1"
                  stroke="#334155"
                  strokeWidth="1.5"
                />

                {/* Optional Pilot Hole Dashed Cutout */}
                {result.pilotRecommended && (
                  <rect
                    x={190 - Math.max(5, bitHalfWidthPx * 0.38)}
                    y={plateTopY}
                    width={Math.max(10, bitHalfWidthPx * 0.76)}
                    height={plateHeightPx}
                    fill="#f8fafc"
                    stroke="#2563eb"
                    strokeWidth="1"
                    strokeDasharray="3 2"
                  />
                )}

                {/* Chuck / Arbor Collar */}
                <path
                  d="M 152 14 L 228 14 L 222 44 L 158 44 Z"
                  fill="#475569"
                  stroke="#0f172a"
                  strokeWidth="1.4"
                />
                <rect
                  x="168"
                  y="44"
                  width="44"
                  height="12"
                  fill="#94a3b8"
                  stroke="#334155"
                  strokeWidth="1.2"
                />

                {/* Drill Body by Cutter Type */}
                {input.bitType === 'hole-saw' || input.bitType === 'annular-rotacut' ? (
                  <>
                    {/* Hollow Cup Shell */}
                    <rect
                      x={190 - bitHalfWidthPx}
                      y={56}
                      width={bitHalfWidthPx * 2}
                      height={bitTipY - 56}
                      fill="#e2e8f0"
                      stroke="#1e293b"
                      strokeWidth="1.5"
                    />
                    <rect
                      x={190 - bitHalfWidthPx + 6}
                      y={68}
                      width={(bitHalfWidthPx - 6) * 2}
                      height={bitTipY - 68}
                      fill="#f8fafc"
                      stroke="#64748b"
                      strokeWidth="1"
                    />
                    {/* Center Pilot Drill inside Hole Saw */}
                    <path
                      d={`M 186 56 L 194 56 L 194 ${bitTipY + 14} L 190 ${bitTipY + 20} L 186 ${bitTipY + 14} Z`}
                      fill="#334155"
                    />
                  </>
                ) : input.bitType === 'step-drill' ? (
                  <>
                    {/* Stepped Cone */}
                    <path
                      d={`M 164 56 L 216 56 L 216 74 L 210 74 L 210 92 L 204 92 L 204 110 L 198 110 L 198 ${bitTipY - 4} L 190 ${bitTipY + 6} L 182 ${bitTipY - 4} L 182 110 L 176 110 L 176 92 L 170 92 L 170 74 L 164 74 Z`}
                      fill="#64748b"
                      stroke="#0f172a"
                      strokeWidth="1.4"
                    />
                  </>
                ) : (
                  <>
                    {/* Standard Twist / Cobalt / Carbide Body & Point Angle */}
                    <path
                      d={`M ${190 - bitHalfWidthPx} 56 L ${190 + bitHalfWidthPx} 56 L ${190 + bitHalfWidthPx} ${bitTipY - tipDropPx} L 190 ${bitTipY} L ${190 - bitHalfWidthPx} ${bitTipY - tipDropPx} Z`}
                      fill={input.bitType === 'tin-coated' ? '#facc15' : '#64748b'}
                      fillOpacity={input.bitType === 'tin-coated' ? 0.78 : 0.85}
                      stroke="#0f172a"
                      strokeWidth="1.4"
                    />
                    {/* Spiral Flute Lines */}
                    <line
                      x1={190 - bitHalfWidthPx * 0.65}
                      y1="62"
                      x2={190 + bitHalfWidthPx * 0.55}
                      y2="92"
                      stroke="#1e293b"
                      strokeWidth="1.2"
                    />
                    <line
                      x1={190 - bitHalfWidthPx * 0.65}
                      y1="88"
                      x2={190 + bitHalfWidthPx * 0.55}
                      y2="118"
                      stroke="#1e293b"
                      strokeWidth="1.2"
                    />
                  </>
                )}

                {/* Coolant Spray Stream */}
                {input.coolantMode !== 'dry' &&
                  result.materialSpec.recommendedCoolant !== 'dry' && (
                    <g>
                      <line
                        x1="92"
                        y1="84"
                        x2={184 - bitHalfWidthPx}
                        y2={plateTopY - 2}
                        stroke="#2563eb"
                        strokeWidth="1.5"
                        strokeDasharray="4 3"
                      />
                      <text
                        x="26"
                        y="78"
                        fontSize="9.5"
                        fontFamily="monospace"
                        fill="#1d4ed8"
                        fontWeight="700"
                      >
                        Coolant Jet
                      </text>
                    </g>
                  )}

                {/* Peck Step Depth Ticks inside Plate */}
                {result.peckRequired && (
                  <g>
                    <line
                      x1={190 + bitHalfWidthPx + 12}
                      y1={plateTopY + plateHeightPx * 0.35}
                      x2={190 + bitHalfWidthPx + 30}
                      y2={plateTopY + plateHeightPx * 0.35}
                      stroke="#d97706"
                      strokeWidth="1.4"
                    />
                    <line
                      x1={190 + bitHalfWidthPx + 12}
                      y1={plateTopY + plateHeightPx * 0.7}
                      x2={190 + bitHalfWidthPx + 30}
                      y2={plateTopY + plateHeightPx * 0.7}
                      stroke="#d97706"
                      strokeWidth="1.4"
                    />
                    <text
                      x={190 + bitHalfWidthPx + 34}
                      y={plateTopY + plateHeightPx * 0.55}
                      fontSize="9.5"
                      fontFamily="monospace"
                      fill="#b45309"
                      fontWeight="700"
                    >
                      Peck {result.subsequentPeckMm} mm
                    </text>
                  </g>
                )}

                {/* Diameter Dimension Callout */}
                <text x="242" y="34" fontSize="10" fontFamily="monospace" fill="#0f172a" fontWeight="700">
                  Target: {result.recommendedRpm} RPM
                </text>
                <text x="242" y="50" fontSize="10" fontFamily="monospace" fill="#1d4ed8">
                  Vc: {result.effectiveVcMMin} m/min ({result.effectiveSfm} SFM)
                </text>
                <text x="242" y="66" fontSize="10" fontFamily="monospace" fill="#334155">
                  Feed: {result.feedRateMmMin} mm/min
                </text>
                <text x="242" y="82" fontSize="9.5" fontFamily="monospace" fill="#475569">
                  {result.pointAngleLabel.slice(0, 22)}
                </text>

                {/* Bottom Depth & Pilot Readout */}
                <text x="36" y={plateTopY + plateHeightPx + 18} fontSize="10" fontFamily="monospace" fill="#334155">
                  Plate: {input.holeDepthMm.toFixed(1)} mm · L/D {result.aspectRatioLD}× ·{' '}
                  {result.pilotRecommended
                    ? `Pilot Ø${result.pilotDiaMm.toFixed(1)} mm`
                    : 'No Pilot Needed'}
                </text>
              </svg>

              {/* Safe RPM Band Gauge */}
              <div className="pt-2 border-t border-slate-100 space-y-1.5">
                <div className="flex items-center justify-between text-[11px] font-mono text-slate-600">
                  <span>Spindle Speed Window</span>
                  <span>
                    Safe {result.safeRpmMin}–{result.safeRpmMax} RPM · Selected{' '}
                    <strong className="text-blue-700">{result.recommendedRpm} RPM</strong>
                  </span>
                </div>
                <div className="relative h-2.5 bg-slate-100 rounded-full overflow-hidden border border-slate-200">
                  <div
                    className="absolute top-0 bottom-0 bg-emerald-200 border-x border-emerald-500"
                    style={{ left: `${safeStartPct}%`, width: `${safeWidthPct}%` }}
                  />
                  <div
                    className="absolute top-0 bottom-0 w-1 bg-blue-600"
                    style={{ left: `calc(${recMarkerPct}% - 2px)` }}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Interactive Drill Size Speed & Feed Reference Table */}
          <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-semibold text-slate-900">
                  Drill Speed, Pulley &amp; Tap Size Chart — {result.materialSpec.shortLabel} ({result.bitSpec.shortLabel})
                </h2>
                <p className="text-[11px] text-slate-500">
                  Click any drill size row to load that diameter into the calculator above · Coolant: {result.effectiveCoolantLabel}
                </p>
              </div>

              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={tableSearch}
                  onChange={(e) => setTableSearch(e.target.value)}
                  placeholder="Filter size, fraction, or tap..."
                  className="pl-7 pr-2.5 py-1 text-xs bg-white border border-slate-300 rounded-md text-slate-900 w-56 focus:outline-none focus:border-blue-500"
                />
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-2.5 font-semibold whitespace-nowrap">Drill Diameter</th>
                    <th className="px-3 py-2.5 font-semibold">Tap / Clearance App</th>
                    <th className="px-3 py-2.5 font-semibold text-right whitespace-nowrap">Surface Speed</th>
                    <th className="px-3 py-2.5 font-semibold text-right whitespace-nowrap">Ideal RPM</th>
                    <th className="px-3 py-2.5 font-semibold text-right whitespace-nowrap">Pulley RPM</th>
                    <th className="px-3 py-2.5 font-semibold text-right whitespace-nowrap">Chip Load</th>
                    <th className="px-3 py-2.5 font-semibold text-right whitespace-nowrap">Feed Rate</th>
                    <th className="px-4 py-2.5 font-semibold text-right whitespace-nowrap">Pilot Drill</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {filteredRows.map((row) => {
                    const isSelected = Math.abs(input.drillDiaMm - row.diaMm) < 0.12;
                    return (
                      <tr
                        key={row.id}
                        onClick={() =>
                          onChange({
                            ...input,
                            drillDiaMm: row.diaMm,
                          })
                        }
                        className={`cursor-pointer transition-colors ${
                          isSelected ? 'bg-blue-50/70' : 'hover:bg-slate-50'
                        }`}
                      >
                        <td className="px-4 py-2.5 font-mono tabular-nums whitespace-nowrap">
                          <span className="font-semibold text-slate-900">
                            {row.diaMm.toFixed(2)} mm
                          </span>{' '}
                          <span className="text-slate-500">({row.imperialLabel})</span>
                        </td>
                        <td className="px-3 py-2.5 text-slate-600">
                          {row.tapOrClearanceNote}
                        </td>
                        <td className="px-3 py-2.5 font-mono tabular-nums text-right whitespace-nowrap text-slate-700">
                          {row.sfm} SFM{' '}
                          <span className="text-slate-400">({row.vcMMin.toFixed(1)} m/m)</span>
                        </td>
                        <td className="px-3 py-2.5 font-mono tabular-nums text-right whitespace-nowrap text-slate-700">
                          {row.idealRpm}
                        </td>
                        <td className="px-3 py-2.5 font-mono tabular-nums text-right whitespace-nowrap font-bold text-blue-700">
                          {row.pulleyRpm} RPM
                        </td>
                        <td className="px-3 py-2.5 font-mono tabular-nums text-right whitespace-nowrap text-slate-700">
                          {row.feedPerRevMm.toFixed(3)} mm/r
                        </td>
                        <td className="px-3 py-2.5 font-mono tabular-nums text-right whitespace-nowrap">
                          <span className="font-semibold text-slate-900">
                            {row.feedRateMmMin} mm/min
                          </span>
                          <div className="text-[10px] text-slate-500">
                            {(row.feedRateMmMin / 25.4).toFixed(2)} IPM
                          </div>
                        </td>
                        <td className="px-4 py-2.5 font-mono tabular-nums text-right whitespace-nowrap text-slate-700">
                          {row.pilotMm !== null ? `Ø${row.pilotMm.toFixed(1)} mm` : '—'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
      )}
    </div>
  );
};
