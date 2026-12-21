import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  FileSpreadsheet,
  Flame,
  Gauge,
  Printer,
  RotateCcw,
  Search,
  Wind,
} from 'lucide-react';
import {
  MigTransferMode,
  TigPulseMode,
  UnitSystem,
  WeldBaseMaterialId,
  WeldFillerDiaMm,
  WeldJointType,
  WeldPosition,
  WeldProcess,
  WeldTungstenDiaMm,
  WeldWireRodAlloyId,
  WeldingInput,
} from '../types/engineering';
import {
  exportWeldingShopCardHTML,
  exportWeldingTableCSV,
} from '../utils/exporters';
import {
  buildWeldReferenceTable,
  calculateWeldingSettings,
  getBaseMaterialSpec,
  MIG_WIRE_SIZES,
  TIG_FILLER_SIZES,
  TIG_TUNGSTEN_SIZES,
  WELD_BASE_MATERIALS,
  WELD_FILLER_ALLOYS,
  WELDING_PRESETS,
} from '../utils/weldingMath';
import { WeldStrengthPanel } from './WeldStrengthPanel';

interface WeldingWorkspaceProps {
  unit: UnitSystem;
  onUnitChange: (unit: UnitSystem) => void;
  input: WeldingInput;
  onChange: (next: WeldingInput) => void;
  onReset: () => void;
}

const QUICK_THICKNESS_BUTTONS: Array<{ mm: number; label: string }> = [
  { mm: 0.8, label: '22ga (0.8)' },
  { mm: 1.0, label: '20ga (1.0)' },
  { mm: 1.2, label: '18ga (1.2)' },
  { mm: 1.5, label: '16ga (1.5)' },
  { mm: 2.0, label: '14ga (2.0)' },
  { mm: 3.0, label: '11ga (3.0)' },
  { mm: 5.0, label: '3/16" (5.0)' },
  { mm: 6.0, label: '1/4" (6.0)' },
];

export const WeldingWorkspace: React.FC<WeldingWorkspaceProps> = ({
  unit,
  onUnitChange,
  input,
  onChange,
  onReset,
}) => {
  const [activeSubMode, setActiveSubMode] = useState<'settings' | 'strength'>('settings');
  const [tableSearch, setTableSearch] = useState('');

  const result = useMemo(() => calculateWeldingSettings(input), [input]);
  const referenceRows = useMemo(() => buildWeldReferenceTable(input), [input]);

  const filteredRows = useMemo(() => {
    const q = tableSearch.trim().toLowerCase();
    if (!q) return referenceRows;
    return referenceRows.filter(
      (r) =>
        r.gaugeLabel.toLowerCase().includes(q) ||
        r.thicknessMm.toFixed(1).includes(q) ||
        r.thicknessInLabel.toLowerCase().includes(q) ||
        r.typicalApp.toLowerCase().includes(q) ||
        r.fillerInLabel.toLowerCase().includes(q)
    );
  }, [referenceRows, tableSearch]);

  const fillerOptions = useMemo(() => {
    const mat = getBaseMaterialSpec(input.baseMaterial);
    return WELD_FILLER_ALLOYS.filter((f) => mat.recommendedFillers.includes(f.id));
  }, [input.baseMaterial]);

  const sizeOptions = input.process === 'mig' ? MIG_WIRE_SIZES : TIG_FILLER_SIZES;

  const thicknessDisplay =
    unit === 'in'
      ? Number((input.thicknessMm / 25.4).toFixed(3))
      : Number(input.thicknessMm.toFixed(1));

  const handleProcessChange = (nextProc: WeldProcess) => {
    if (nextProc === input.process) return;
    const nextSize: WeldFillerDiaMm = nextProc === 'mig' ? 0.8 : 1.6;
    onChange({
      ...input,
      process: nextProc,
      fillerSizeMm: nextSize,
      cupOrNozzleSize: nextProc === 'tig' ? Math.max(6, input.cupOrNozzleSize) : Math.min(7, input.cupOrNozzleSize),
    });
  };

  const handleBaseMaterialChange = (nextMatId: WeldBaseMaterialId) => {
    const mat = getBaseMaterialSpec(nextMatId);
    const keepFiller = mat.recommendedFillers.includes(input.fillerAlloy);
    onChange({
      ...input,
      baseMaterial: nextMatId,
      fillerAlloy: keepFiller ? input.fillerAlloy : mat.defaultFiller,
    });
  };

  const handleFillerAlloyChange = (nextAlloy: WeldWireRodAlloyId) => {
    onChange({
      ...input,
      fillerAlloy: nextAlloy,
    });
  };

  return (
    <div className="max-w-[1600px] mx-auto px-4 sm:px-6 py-5 space-y-5">
      {/* Header Strip */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <h1 className="text-xl font-semibold text-slate-900 tracking-tight">
            MIG &amp; TIG Welding Settings Calculator &amp; Parameter Table
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Wire &amp; filler rod sizing, wire feed speed (m/min &amp; IPM), voltage/amperage, shielding gas flow (L/min &amp; CFH) &amp; pre/post-gas timing
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => exportWeldingShopCardHTML(input, result, referenceRows)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 rounded-md cursor-pointer whitespace-nowrap shrink-0"
          >
            <Printer className="w-3.5 h-3.5 text-blue-600" />
            Print Shop Chart
          </button>
          <button
            type="button"
            onClick={() => exportWeldingTableCSV(input, result, referenceRows)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 rounded-md cursor-pointer whitespace-nowrap shrink-0"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
            Export Settings CSV
          </button>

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

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Welding workspace mode"
          className="inline-flex items-center bg-slate-100 p-1 rounded-lg border border-slate-200 gap-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeSubMode === 'settings'}
            onClick={() => setActiveSubMode('settings')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
              activeSubMode === 'settings'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            MIG / TIG Settings &amp; Table
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeSubMode === 'strength'}
            onClick={() => setActiveSubMode('strength')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
              activeSubMode === 'strength'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Weld Throat Strength &amp; Distortion Pre-Set
          </button>
        </div>
      </div>

      {activeSubMode === 'strength' ? (
        <WeldStrengthPanel unit={unit} />
      ) : (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Configurator Sidebar */}
        <aside className="lg:col-span-4 xl:col-span-3 space-y-4">
          <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-900 flex items-center gap-1.5">
                <Flame className="w-4 h-4 text-blue-600" />
                Welding Setup Parameters
              </h2>
              <button
                type="button"
                onClick={onReset}
                title="Reset welding parameters"
                className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 hover:text-slate-800 cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                Reset
              </button>
            </div>

            {/* Process Toggle: MIG vs TIG */}
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                Welding Process
              </label>
              <div className="grid grid-cols-2 bg-slate-100 p-0.5 rounded border border-slate-200">
                {(
                  [
                    { id: 'mig', label: 'MIG (GMAW)' },
                    { id: 'tig', label: 'TIG (GTAW)' },
                  ] as Array<{ id: WeldProcess; label: string }>
                ).map((proc) => (
                  <button
                    key={proc.id}
                    type="button"
                    onClick={() => handleProcessChange(proc.id)}
                    className={`py-1.5 text-xs font-semibold rounded cursor-pointer whitespace-nowrap ${
                      input.process === proc.id
                        ? 'bg-white text-blue-700 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {proc.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Motorsport & Fabrication Presets */}
            <div>
              <div className="text-[11px] font-medium text-slate-500 mb-1.5">
                Quick Shop Presets
              </div>
              <div className="grid grid-cols-1 gap-1.5">
                {WELDING_PRESETS.map((preset) => (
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

            {/* Base Material */}
            <div>
              <label
                htmlFor="weld-base-material"
                className="block text-[11px] font-medium text-slate-600 mb-1"
              >
                Base Material
              </label>
              <select
                id="weld-base-material"
                value={input.baseMaterial}
                onChange={(e) => handleBaseMaterialChange(e.target.value as WeldBaseMaterialId)}
                className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:border-blue-500"
              >
                {WELD_BASE_MATERIALS.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Filler Wire / Rod Material */}
            <div>
              <label
                htmlFor="weld-filler-alloy"
                className="block text-[11px] font-medium text-slate-600 mb-1"
              >
                {input.process === 'mig' ? 'MIG Wire Alloy' : 'TIG Filler Rod Alloy'}
              </label>
              <select
                id="weld-filler-alloy"
                value={input.fillerAlloy}
                onChange={(e) => handleFillerAlloyChange(e.target.value as WeldWireRodAlloyId)}
                className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:border-blue-500"
              >
                {fillerOptions.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.label}
                  </option>
                ))}
                {!fillerOptions.some((f) => f.id === input.fillerAlloy) && (
                  <option value={result.fillerSpec.id}>{result.fillerSpec.label}</option>
                )}
              </select>
              <div className="mt-1 text-[10px] font-mono text-slate-500">
                {result.fillerSpec.awsClass} · UTS ~{result.fillerSpec.tensileMPa} MPa
              </div>
            </div>

            {/* Material Thickness + Gauge Quick Buttons */}
            <div className="space-y-2 pt-1 border-t border-slate-100">
              <div className="flex items-center justify-between text-[11px]">
                <label htmlFor="weld-thickness-input" className="font-medium text-slate-600">
                  Material Thickness ({unit})
                </label>
                <span className="font-mono font-semibold text-blue-700 tabular-nums">
                  {input.thicknessMm.toFixed(1)} mm ({(input.thicknessMm / 25.4).toFixed(3)}&quot;)
                </span>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="range"
                  min={0.6}
                  max={10.0}
                  step={0.1}
                  value={input.thicknessMm}
                  onChange={(e) =>
                    onChange({ ...input, thicknessMm: Number(e.target.value) })
                  }
                  className="flex-1 accent-blue-600 cursor-pointer"
                />
                <input
                  id="weld-thickness-input"
                  type="number"
                  min={unit === 'in' ? 0.024 : 0.6}
                  max={unit === 'in' ? 0.45 : 12}
                  step={unit === 'in' ? 0.005 : 0.1}
                  value={thicknessDisplay}
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    if (!Number.isFinite(val)) return;
                    const mm = unit === 'in' ? val * 25.4 : val;
                    onChange({
                      ...input,
                      thicknessMm: Math.max(0.5, Math.min(12, Number(mm.toFixed(2)))),
                    });
                  }}
                  className="w-20 px-2 py-1 text-xs font-mono tabular-nums bg-white border border-slate-300 rounded text-slate-900"
                />
              </div>

              <div className="grid grid-cols-4 gap-1">
                {QUICK_THICKNESS_BUTTONS.map((btn) => {
                  const active = Math.abs(input.thicknessMm - btn.mm) < 0.06;
                  return (
                    <button
                      key={btn.mm}
                      type="button"
                      onClick={() => onChange({ ...input, thicknessMm: btn.mm })}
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

            {/* Wire / Filler Rod Size & Tungsten Size */}
            <div className="space-y-2 pt-1 border-t border-slate-100">
              <div className="flex items-center justify-between">
                <label className="text-[11px] font-medium text-slate-600">
                  {input.process === 'mig' ? 'MIG Wire Diameter' : 'Filler Rod & Tungsten'}
                </label>
                <label className="inline-flex items-center gap-1.5 text-[11px] text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={input.autoFillerSize}
                    onChange={(e) =>
                      onChange({
                        ...input,
                        autoFillerSize: e.target.checked,
                        fillerSizeMm: result.effectiveFillerMm,
                        tungstenDiaMm: result.effectiveTungstenMm,
                      })
                    }
                    className="rounded border-slate-300 text-blue-600"
                  />
                  Auto-Size
                </label>
              </div>

              <div className="grid grid-cols-1 gap-2">
                <select
                  aria-label="Filler diameter"
                  disabled={input.autoFillerSize}
                  value={result.effectiveFillerMm}
                  onChange={(e) =>
                    onChange({
                      ...input,
                      autoFillerSize: false,
                      fillerSizeMm: Number(e.target.value) as WeldFillerDiaMm,
                    })
                  }
                  className="w-full px-2.5 py-1.5 text-xs font-mono bg-white disabled:bg-slate-100 border border-slate-300 rounded-md text-slate-900"
                >
                  {sizeOptions.map((s) => (
                    <option key={s.mm} value={s.mm}>
                      {input.process === 'mig' ? 'Wire: ' : 'Rod: '}
                      {s.label}
                    </option>
                  ))}
                </select>

                {input.process === 'tig' && (
                  <select
                    aria-label="Tungsten electrode diameter"
                    disabled={input.autoFillerSize}
                    value={result.effectiveTungstenMm}
                    onChange={(e) =>
                      onChange({
                        ...input,
                        autoFillerSize: false,
                        tungstenDiaMm: Number(e.target.value) as WeldTungstenDiaMm,
                      })
                    }
                    className="w-full px-2.5 py-1.5 text-xs font-mono bg-white disabled:bg-slate-100 border border-slate-300 rounded-md text-slate-900"
                  >
                    {TIG_TUNGSTEN_SIZES.map((w) => (
                      <option key={w.mm} value={w.mm}>
                        Tungsten: {w.label}
                      </option>
                    ))}
                  </select>
                )}
              </div>
            </div>

            {/* Joint Type & Position */}
            <div className="grid grid-cols-2 gap-2 pt-1 border-t border-slate-100">
              <div>
                <label
                  htmlFor="weld-joint-type"
                  className="block text-[11px] font-medium text-slate-600 mb-1"
                >
                  Joint Type
                </label>
                <select
                  id="weld-joint-type"
                  value={input.jointType}
                  onChange={(e) =>
                    onChange({ ...input, jointType: e.target.value as WeldJointType })
                  }
                  className="w-full px-2 py-1.5 text-xs bg-white border border-slate-300 rounded-md text-slate-900"
                >
                  <option value="butt">Butt Joint</option>
                  <option value="fillet-t">T-Fillet</option>
                  <option value="lap">Lap Joint</option>
                  <option value="outside-corner">Outside Corner</option>
                  <option value="tube-cope">Tube Cope / Saddle</option>
                </select>
              </div>
              <div>
                <label
                  htmlFor="weld-position"
                  className="block text-[11px] font-medium text-slate-600 mb-1"
                >
                  Weld Position
                </label>
                <select
                  id="weld-position"
                  value={input.position}
                  onChange={(e) =>
                    onChange({ ...input, position: e.target.value as WeldPosition })
                  }
                  className="w-full px-2 py-1.5 text-xs bg-white border border-slate-300 rounded-md text-slate-900"
                >
                  <option value="flat-1g">Flat (1G/1F)</option>
                  <option value="horizontal-2f">Horizontal (2F)</option>
                  <option value="vertical-up-3f">Vertical-Up (3F)</option>
                  <option value="overhead-4f">Overhead (4F)</option>
                </select>
              </div>
            </div>

            {/* Transfer Mode / Pulse + Shielding Cup & Draft */}
            <div className="space-y-2.5 pt-1 border-t border-slate-100">
              {input.process === 'mig' ? (
                <div>
                  <label
                    htmlFor="mig-transfer-mode"
                    className="block text-[11px] font-medium text-slate-600 mb-1"
                  >
                    MIG Transfer Mode
                  </label>
                  <select
                    id="mig-transfer-mode"
                    value={input.migTransferMode}
                    onChange={(e) =>
                      onChange({
                        ...input,
                        migTransferMode: e.target.value as MigTransferMode,
                      })
                    }
                    className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md text-slate-900"
                  >
                    <option value="auto">Auto (Short-Circuit / Spray by Thickness)</option>
                    <option value="short-circuit">Short-Circuit (Sheet &amp; All-Position)</option>
                    <option value="spray">Axial Spray (Heavy Plate Flat/Horiz)</option>
                    <option value="pulse">Synergic Pulse MIG</option>
                  </select>
                </div>
              ) : (
                <div>
                  <label
                    htmlFor="tig-pulse-mode"
                    className="block text-[11px] font-medium text-slate-600 mb-1"
                  >
                    TIG Current Control / Pulse
                  </label>
                  <select
                    id="tig-pulse-mode"
                    value={input.tigPulseMode}
                    onChange={(e) =>
                      onChange({
                        ...input,
                        tigPulseMode: e.target.value as TigPulseMode,
                      })
                    }
                    className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md text-slate-900"
                  >
                    <option value="manual-pedal">Foot Pedal / Finger Amptrol</option>
                    <option value="low-freq-pulse">Low-Freq Pulse (1.5–2.5 Hz)</option>
                    <option value="high-freq-pulse">High-Freq Pulse (120–250 Hz)</option>
                    <option value="off">Steady Lift/HF Arc</option>
                  </select>
                </div>
              )}

              <div>
                <div className="flex items-center justify-between text-[11px] mb-1">
                  <span className="font-medium text-slate-600">
                    {input.process === 'tig' ? 'TIG Cup Size' : 'MIG Nozzle Bore'}
                  </span>
                  <span className="font-mono font-semibold text-slate-900">
                    {input.process === 'tig' ? `#${input.cupOrNozzleSize}` : result.cupNozzleLabel}
                  </span>
                </div>
                <input
                  type="range"
                  min={5}
                  max={12}
                  step={1}
                  value={input.cupOrNozzleSize}
                  onChange={(e) =>
                    onChange({ ...input, cupOrNozzleSize: Number(e.target.value) })
                  }
                  className="w-full accent-blue-600 cursor-pointer"
                />
              </div>

              <div className="flex flex-wrap gap-3 text-[11px] text-slate-700">
                {input.process === 'tig' && (
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={input.useGasLens}
                      onChange={(e) => onChange({ ...input, useGasLens: e.target.checked })}
                      className="rounded border-slate-300 text-blue-600"
                    />
                    Gas Lens Screen
                  </label>
                )}
                <label className="inline-flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={input.draftyShop}
                    onChange={(e) => onChange({ ...input, draftyShop: e.target.checked })}
                    className="rounded border-slate-300 text-blue-600"
                  />
                  Drafty Bay (+20% Gas)
                </label>
              </div>
            </div>
          </div>
        </aside>

        {/* Main Workspace Content */}
        <div className="lg:col-span-8 xl:col-span-9 space-y-5">
          {/* 4 KPI Summary Tiles */}
          <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
            <div className="bg-white border border-slate-200 rounded-lg p-3.5">
              <div className="text-[11px] font-medium text-slate-500">
                {input.process === 'mig' ? 'Voltage & Arc Current' : 'Target Amperage & Polarity'}
              </div>
              <div className="mt-1 text-2xl font-bold font-mono tabular-nums text-slate-900">
                {input.process === 'mig' ? (
                  <>
                    {result.migVoltsTarget.toFixed(1)}{' '}
                    <span className="text-sm font-semibold text-slate-500">V</span>
                  </>
                ) : (
                  <>
                    {result.ampsMin}–{result.ampsMax}{' '}
                    <span className="text-sm font-semibold text-slate-500">A</span>
                  </>
                )}
              </div>
              <div className="mt-1 text-xs font-mono tabular-nums text-blue-700">
                {input.process === 'mig'
                  ? `Range ${result.migVoltsMin}–${result.migVoltsMax} V · ${result.ampsMin}–${result.ampsMax} A`
                  : `${result.polarityLabel} · Peak ${result.ampsTarget} A`}
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-lg p-3.5">
              <div className="text-[11px] font-medium text-slate-500">
                {input.process === 'mig'
                  ? 'Wire Feed Speed (WFS)'
                  : 'Filler Rod & Tungsten Electrode'}
              </div>
              <div className="mt-1 text-2xl font-bold font-mono tabular-nums text-blue-700">
                {input.process === 'mig' ? (
                  <>
                    {result.wireFeedMpmTarget.toFixed(1)}{' '}
                    <span className="text-sm font-semibold text-slate-500">m/min</span>
                  </>
                ) : (
                  <>
                    {result.effectiveTungstenMm.toFixed(1)}{' '}
                    <span className="text-sm font-semibold text-slate-500">mm W</span>
                  </>
                )}
              </div>
              <div className="mt-1 text-xs font-mono tabular-nums text-slate-600">
                {input.process === 'mig'
                  ? `${result.wireFeedIpmTarget} IPM (${result.wireFeedIpmMin}–${result.wireFeedIpmMax} IPM) · ${result.effectiveFillerMm} mm`
                  : `Rod ${result.effectiveFillerMm} mm (${result.fillerImperialLabel}) · ${result.tungstenColorBand}`}
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-lg p-3.5">
              <div className="text-[11px] font-medium text-slate-500">
                Shielding Gas Flow Rate
              </div>
              <div className="mt-1 text-2xl font-bold font-mono tabular-nums text-slate-900">
                {result.gasFlowLpmTarget.toFixed(1)}{' '}
                <span className="text-sm font-semibold text-slate-500">L/min</span>
                <span className="text-base font-semibold text-blue-700 ml-1.5">
                  ({result.gasFlowCfhTarget} CFH)
                </span>
              </div>
              <div className="mt-1 text-xs font-mono tabular-nums text-slate-600 truncate" title={result.shieldingGasMix}>
                {result.shieldingGasMix}
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-lg p-3.5">
              <div className="text-[11px] font-medium text-slate-500">
                Pre-Flow &amp; Post-Gas Flow
              </div>
              <div className="mt-1 text-2xl font-bold font-mono tabular-nums text-slate-900">
                {result.postFlowSec.toFixed(1)}{' '}
                <span className="text-sm font-semibold text-slate-500">s post</span>
              </div>
              <div className="mt-1 text-xs font-mono tabular-nums text-slate-600">
                Pre-Flow {result.preFlowSec.toFixed(1)} s · {result.cupNozzleLabel}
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

          {/* Machine Dial Card + Technical Torch & Gas Envelope Diagram */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
            <div className="xl:col-span-7 bg-white border border-slate-200 rounded-lg p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100">
                <div>
                  <h2 className="text-sm font-semibold text-slate-900 flex items-center gap-1.5">
                    <Gauge className="w-4 h-4 text-blue-600" />
                    Machine Setup Card — {result.materialSpec.shortLabel} ({input.thicknessMm.toFixed(1)} mm)
                  </h2>
                  <p className="text-xs text-slate-500">
                    {result.fillerSpec.label} · {result.fillerSpec.awsClass}
                  </p>
                </div>
                <span className="text-xs font-mono text-slate-700 bg-slate-100 px-2 py-1 rounded border border-slate-200">
                  {input.process === 'mig' ? result.activeTransferMode : result.polarityLabel}
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs">
                <div className="bg-slate-50 border border-slate-200 rounded p-2.5">
                  <div className="text-[11px] text-slate-500">
                    {input.process === 'mig' ? 'Wire Size' : 'Filler Rod Size'}
                  </div>
                  <div className="mt-0.5 font-mono font-semibold text-slate-900 tabular-nums">
                    {result.effectiveFillerMm.toFixed(1)} mm ({result.fillerImperialLabel})
                  </div>
                </div>

                {input.process === 'mig' ? (
                  <>
                    <div className="bg-slate-50 border border-slate-200 rounded p-2.5">
                      <div className="text-[11px] text-slate-500">Wire Feed Speed</div>
                      <div className="mt-0.5 font-mono font-semibold text-slate-900 tabular-nums">
                        {result.wireFeedMpmMin}–{result.wireFeedMpmMax} m/min
                        <div className="text-[10px] text-blue-700">
                          {result.wireFeedIpmMin}–{result.wireFeedIpmMax} IPM
                        </div>
                      </div>
                    </div>
                    <div className="bg-slate-50 border border-slate-200 rounded p-2.5">
                      <div className="text-[11px] text-slate-500">Stickout (CTWD)</div>
                      <div className="mt-0.5 font-mono font-semibold text-slate-900 tabular-nums">
                        {result.migStickoutMm} mm ({result.migStickoutIn}&quot;)
                      </div>
                    </div>
                    <div className="bg-slate-50 border border-slate-200 rounded p-2.5">
                      <div className="text-[11px] text-slate-500">Drive Rollers</div>
                      <div className="mt-0.5 font-mono font-semibold text-slate-900">
                        {result.migDriveRoll}
                      </div>
                    </div>
                    <div className="bg-slate-50 border border-slate-200 rounded p-2.5">
                      <div className="text-[11px] text-slate-500">Inductance / Arc</div>
                      <div className="mt-0.5 font-mono font-semibold text-slate-900">
                        {result.migInductanceLabel}
                      </div>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="bg-slate-50 border border-slate-200 rounded p-2.5">
                      <div className="text-[11px] text-slate-500">Tungsten Electrode</div>
                      <div className="mt-0.5 font-mono font-semibold text-slate-900 tabular-nums">
                        {result.effectiveTungstenMm} mm ({result.tungstenImperialLabel}) · {result.tungstenColorBand}
                      </div>
                    </div>
                    <div className="bg-slate-50 border border-slate-200 rounded p-2.5">
                      <div className="text-[11px] text-slate-500">Max Tungsten Stickout</div>
                      <div className="mt-0.5 font-mono font-semibold text-slate-900 tabular-nums">
                        {result.tigMaxStickoutMm} mm ({(result.tigMaxStickoutMm / 25.4).toFixed(2)}&quot;)
                      </div>
                    </div>
                    <div className="bg-slate-50 border border-slate-200 rounded p-2.5">
                      <div className="text-[11px] text-slate-500">
                        {result.tigAcBalanceEnPct !== null ? 'AC Balance & Freq' : 'Pulse / Control'}
                      </div>
                      <div className="mt-0.5 font-mono font-semibold text-slate-900 tabular-nums">
                        {result.tigAcBalanceEnPct !== null
                          ? `${result.tigAcBalanceEnPct}% EN · ${result.tigAcFreqHz} Hz`
                          : result.tigPulseSpec}
                      </div>
                    </div>
                    <div className="bg-slate-50 border border-slate-200 rounded p-2.5">
                      <div className="text-[11px] text-slate-500">Est. Travel Speed</div>
                      <div className="mt-0.5 font-mono font-semibold text-slate-900 tabular-nums">
                        ~{result.travelSpeedMmMin} mm/min
                      </div>
                    </div>
                  </>
                )}

                <div className="bg-slate-50 border border-slate-200 rounded p-2.5">
                  <div className="text-[11px] text-slate-500">Gas Flow Window</div>
                  <div className="mt-0.5 font-mono font-semibold text-slate-900 tabular-nums">
                    {result.gasFlowLpmMin}–{result.gasFlowLpmMax} L/min ({result.gasFlowCfhMin}–{result.gasFlowCfhMax} CFH)
                  </div>
                </div>
              </div>

              <div className="space-y-1.5 pt-2 border-t border-slate-100 text-xs text-slate-600">
                <div className="font-semibold text-slate-800 flex items-center gap-1.5">
                  <Wind className="w-3.5 h-3.5 text-blue-600" />
                  Workshop Procedure &amp; Shielding Notes
                </div>
                {input.process === 'tig' && (
                  <p className="text-[11px] text-slate-600 leading-relaxed">
                    <span className="font-semibold text-slate-800">Tungsten Grind:</span>{' '}
                    {result.tungstenPrepNote}
                  </p>
                )}
                {result.setupNotes.map((note, idx) => (
                  <p key={idx} className="text-[11px] text-slate-600 leading-relaxed">
                    · {note}
                  </p>
                ))}
              </div>
            </div>

            {/* Technical SVG Torch, Gas Envelope & Stickout Diagram */}
            <div className="xl:col-span-5 bg-white border border-slate-200 rounded-lg p-4 flex flex-col justify-between">
              <div className="flex items-center justify-between mb-1">
                <div className="text-xs font-semibold text-slate-900">
                  {input.process === 'mig'
                    ? 'MIG Nozzle, CTWD Stickout & Shielding Cone'
                    : 'TIG Cup / Gas Lens, Tungsten Stickout & Post-Flow'}
                </div>
                <span className="text-[11px] font-mono text-slate-500">
                  {result.preFlowSec}s pre · {result.postFlowSec}s post
                </span>
              </div>

              <svg
                viewBox="0 0 380 225"
                className="w-full h-auto"
                aria-label="Welding torch setup and gas shielding diagram"
              >
                <rect x="0" y="0" width="380" height="225" rx="6" fill="#f8fafc" />
                {/* Shielding Gas Curtain */}
                <path
                  d={
                    input.process === 'mig'
                      ? 'M 155 86 L 116 178 L 222 178 L 191 86 Z'
                      : 'M 150 96 L 106 178 L 234 178 L 194 96 Z'
                  }
                  fill="#dbeafe"
                  fillOpacity="0.65"
                  stroke="#3b82f6"
                  strokeWidth="1"
                  strokeDasharray="4 3"
                />

                {/* Torch / Nozzle Body (Angled 12 deg push) */}
                <g transform="translate(172, 62) rotate(-12)">
                  {input.process === 'mig' ? (
                    <>
                      {/* Copper Shroud */}
                      <path
                        d="M -20 -42 L 20 -42 L 16 26 L -16 26 Z"
                        fill="#e2e8f0"
                        stroke="#334155"
                        strokeWidth="1.5"
                      />
                      {/* Contact Tip */}
                      <rect
                        x="-5"
                        y="-10"
                        width="10"
                        height="26"
                        fill="#d97706"
                        stroke="#78350f"
                        strokeWidth="1"
                      />
                      {/* Wire Electrode */}
                      <line
                        x1="0"
                        y1="16"
                        x2="0"
                        y2="110"
                        stroke="#1e293b"
                        strokeWidth="2.2"
                      />
                    </>
                  ) : (
                    <>
                      {/* TIG Ceramic Cup */}
                      <path
                        d="M -18 -40 L 18 -40 L 22 36 L -22 36 Z"
                        fill="#fda4af"
                        fillOpacity="0.75"
                        stroke="#9f1239"
                        strokeWidth="1.5"
                      />
                      {input.useGasLens && (
                        <rect
                          x="-17"
                          y="20"
                          width="34"
                          height="8"
                          fill="#cbd5e1"
                          stroke="#475569"
                          strokeWidth="1"
                        />
                      )}
                      {/* Tungsten Electrode */}
                      <path
                        d="M -3.5 0 L 3.5 0 L 3.5 94 L 0 108 L -3.5 94 Z"
                        fill="#475569"
                        stroke="#0f172a"
                        strokeWidth="1"
                      />
                    </>
                  )}
                </g>

                {/* TIG Filler Rod Feed (if TIG) */}
                {input.process === 'tig' && (
                  <g>
                    <line
                      x1="44"
                      y1="142"
                      x2="162"
                      y2="174"
                      stroke="#2563eb"
                      strokeWidth="3"
                      strokeLinecap="round"
                    />
                    <text
                      x="24"
                      y="134"
                      fontSize="10"
                      fontFamily="monospace"
                      fill="#1d4ed8"
                      fontWeight="700"
                    >
                      15° Rod ({result.effectiveFillerMm} mm)
                    </text>
                  </g>
                )}

                {/* Arc Plasma Cone */}
                <polygon
                  points="183,164 170,178 196,178"
                  fill="#f59e0b"
                  fillOpacity="0.75"
                />

                {/* Base Plate */}
                <rect
                  x="30"
                  y="178"
                  width="320"
                  height="16"
                  fill="#94a3b8"
                  stroke="#334155"
                  strokeWidth="1.5"
                />
                {/* Weld Puddle Bead */}
                <ellipse cx="183" cy="178" rx="18" ry="5" fill="#475569" />

                {/* Callouts */}
                <text x="232" y="42" fontSize="10" fontFamily="monospace" fill="#0f172a" fontWeight="700">
                  {input.process === 'mig'
                    ? `Wire: ${result.effectiveFillerMm} mm (${result.fillerImperialLabel})`
                    : `Tungsten: ${result.effectiveTungstenMm} mm (${result.tungstenColorBand})`}
                </text>
                <text x="232" y="58" fontSize="10" fontFamily="monospace" fill="#1d4ed8">
                  {input.process === 'mig'
                    ? `WFS: ${result.wireFeedMpmTarget} m/min (${result.wireFeedIpmTarget} IPM)`
                    : `Max Stickout: ${result.tigMaxStickoutMm} mm`}
                </text>
                <text x="232" y="74" fontSize="10" fontFamily="monospace" fill="#334155">
                  {input.process === 'mig'
                    ? `CTWD: ${result.migStickoutMm} mm (${result.migStickoutIn}")`
                    : `Cup: #${input.cupOrNozzleSize} ${input.useGasLens ? 'Gas Lens' : 'Collet'}`}
                </text>
                <text x="236" y="138" fontSize="10" fontFamily="monospace" fill="#1d4ed8" fontWeight="700">
                  {result.gasFlowLpmTarget} L/min ({result.gasFlowCfhTarget} CFH)
                </text>
                <text x="236" y="153" fontSize="9.5" fontFamily="monospace" fill="#475569">
                  Post-Flow: {result.postFlowSec}s hold
                </text>
                <text x="34" y="210" fontSize="10" fontFamily="monospace" fill="#334155">
                  Plate: {input.thicknessMm.toFixed(1)} mm · {result.materialSpec.shortLabel} · {result.heatInputNote.slice(0, 48)}
                </text>
              </svg>

              <div className="mt-2 pt-2 border-t border-slate-100 text-[11px] text-slate-600 font-mono flex flex-wrap justify-between gap-2">
                <span>Gas: {result.shieldingGasMix}</span>
                <span>Pre {result.preFlowSec}s · Post {result.postFlowSec}s</span>
              </div>
            </div>
          </div>

          {/* Complete Thickness & Gauge Welding Settings Table */}
          <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-semibold text-slate-900">
                  {input.process === 'mig'
                    ? `MIG (GMAW) Settings Reference Table — ${result.materialSpec.shortLabel}`
                    : `TIG (GTAW) Settings Reference Table — ${result.materialSpec.shortLabel}`}
                </h2>
                <p className="text-[11px] text-slate-500">
                  Click any sheet gauge or plate row to load those settings into the calculator above · Joint: {input.jointType} · Position: {input.position}
                </p>
              </div>

              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={tableSearch}
                  onChange={(e) => setTableSearch(e.target.value)}
                  placeholder="Filter gauge, mm, or joint..."
                  className="pl-7 pr-2.5 py-1 text-xs bg-white border border-slate-300 rounded-md text-slate-900 w-52 focus:outline-none focus:border-blue-500"
                />
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-2.5 font-semibold whitespace-nowrap">Thickness / Gauge</th>
                    <th className="px-3 py-2.5 font-semibold">Typical Part</th>
                    <th className="px-3 py-2.5 font-semibold whitespace-nowrap">
                      {input.process === 'mig' ? 'Wire Size' : 'Filler Rod'}
                    </th>
                    {input.process === 'tig' && (
                      <th className="px-3 py-2.5 font-semibold whitespace-nowrap">Tungsten</th>
                    )}
                    <th className="px-3 py-2.5 font-semibold text-right whitespace-nowrap">Amps</th>
                    {input.process === 'mig' ? (
                      <>
                        <th className="px-3 py-2.5 font-semibold text-right whitespace-nowrap">Volts</th>
                        <th className="px-3 py-2.5 font-semibold text-right whitespace-nowrap">
                          Wire Feed Speed
                        </th>
                      </>
                    ) : (
                      <th className="px-3 py-2.5 font-semibold whitespace-nowrap">Polarity / AC</th>
                    )}
                    <th className="px-3 py-2.5 font-semibold whitespace-nowrap">Shielding Gas</th>
                    <th className="px-3 py-2.5 font-semibold text-right whitespace-nowrap">Flow Rate</th>
                    <th className="px-4 py-2.5 font-semibold text-right whitespace-nowrap">Pre / Post Flow</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {filteredRows.map((row) => {
                    const isSelected = Math.abs(input.thicknessMm - row.thicknessMm) < 0.15;
                    return (
                      <tr
                        key={row.id}
                        onClick={() =>
                          onChange({
                            ...input,
                            thicknessMm: row.thicknessMm,
                            autoFillerSize: true,
                          })
                        }
                        className={`cursor-pointer transition-colors ${
                          isSelected
                            ? 'bg-blue-50/70'
                            : 'hover:bg-slate-50'
                        }`}
                      >
                        <td className="px-4 py-2.5 font-mono tabular-nums whitespace-nowrap">
                          <span className="font-semibold text-slate-900">
                            {row.thicknessMm.toFixed(1)} mm
                          </span>{' '}
                          <span className="text-slate-500">
                            ({row.gaugeLabel} · {row.thicknessInLabel})
                          </span>
                        </td>
                        <td className="px-3 py-2.5 text-slate-600">{row.typicalApp}</td>
                        <td className="px-3 py-2.5 font-mono tabular-nums whitespace-nowrap text-slate-900">
                          {row.fillerMm.toFixed(1)} mm{' '}
                          <span className="text-slate-500">({row.fillerInLabel})</span>
                        </td>
                        {input.process === 'tig' && (
                          <td className="px-3 py-2.5 font-mono tabular-nums whitespace-nowrap text-slate-900">
                            {row.tungstenMm.toFixed(1)} mm{' '}
                            <span className="text-slate-500">({row.tungstenInLabel})</span>
                          </td>
                        )}
                        <td className="px-3 py-2.5 font-mono tabular-nums text-right whitespace-nowrap font-semibold text-slate-900">
                          {row.ampsMin}–{row.ampsMax} A
                        </td>
                        {input.process === 'mig' ? (
                          <>
                            <td className="px-3 py-2.5 font-mono tabular-nums text-right whitespace-nowrap text-blue-700 font-semibold">
                              {row.migVoltsMin.toFixed(1)}–{row.migVoltsMax.toFixed(1)} V
                            </td>
                            <td className="px-3 py-2.5 font-mono tabular-nums text-right whitespace-nowrap">
                              <span className="font-semibold text-slate-900">
                                {row.wireFeedMpmMin.toFixed(1)}–{row.wireFeedMpmMax.toFixed(1)} m/min
                              </span>
                              <div className="text-[10px] text-slate-500">
                                {row.wireFeedIpmMin}–{row.wireFeedIpmMax} IPM
                              </div>
                            </td>
                          </>
                        ) : (
                          <td className="px-3 py-2.5 font-mono tabular-nums whitespace-nowrap text-blue-700 font-medium">
                            {row.transferOrPolarity}
                          </td>
                        )}
                        <td className="px-3 py-2.5 text-slate-700 max-w-[200px]">
                          {row.gasMix}
                        </td>
                        <td className="px-3 py-2.5 font-mono tabular-nums text-right whitespace-nowrap">
                          <span className="font-semibold text-slate-900">
                            {row.gasFlowLpm.toFixed(1)} L/min
                          </span>
                          <div className="text-[10px] text-slate-500">{row.gasFlowCfh} CFH</div>
                        </td>
                        <td className="px-4 py-2.5 font-mono tabular-nums text-right whitespace-nowrap font-semibold text-blue-700">
                          {row.preFlowSec.toFixed(1)}s / {row.postFlowSec.toFixed(1)}s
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
