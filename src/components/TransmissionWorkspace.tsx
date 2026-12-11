import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Car,
  CheckCircle2,
  Copy,
  FileSpreadsheet,
  GitCompare,
  Plus,
  Printer,
  RotateCcw,
  Sliders,
  Trash2,
  Zap,
} from 'lucide-react';
import { UnitSystem } from '../types/engineering';
import { fmtLen } from '../utils/engineeringRefMath';
import { fmtSpeed } from '../utils/raceRallyRefMath';
import {
  calculateTransmissionSetup,
  CircuitCornerTarget,
  COMMON_DIFF_RATIOS,
  COMMON_TIRE_PRESETS,
  DEFAULT_CIRCUIT_CORNERS,
  interpolateEngineTorqueNm,
  TORQUE_CURVE_PRESETS,
  TorqueCurveShapeId,
  TRANSMISSION_PRESETS,
  TransmissionSetupConfig,
  TransmissionWorkspaceInput,
} from '../utils/transmissionMath';
import {
  exportTransmissionCSV,
  exportTransmissionPDF,
} from '../utils/transmissionExporters';

interface TransmissionWorkspaceProps {
  unit: UnitSystem;
  onUnitChange: (unit: UnitSystem) => void;
  input: TransmissionWorkspaceInput;
  onChange: (next: TransmissionWorkspaceInput) => void;
  onReset: () => void;
  activeCarName?: string;
  onSyncActiveCar?: () => void;
}

const GEAR_COLORS = [
  '#2563eb',
  '#0284c7',
  '#0d9488',
  '#d97706',
  '#7c3aed',
  '#db2777',
  '#4f46e5',
];

export const TransmissionWorkspace: React.FC<TransmissionWorkspaceProps> = ({
  unit,
  onUnitChange,
  input,
  onChange,
  onReset,
  activeCarName,
  onSyncActiveCar,
}) => {
  const [sidebarTab, setSidebarTab] = useState<'gearbox' | 'engine' | 'tires'>('gearbox');
  const [editingTarget, setEditingTarget] = useState<'A' | 'B'>('A');
  const [chartMode, setChartMode] = useState<'both' | 'sawtooth' | 'tractive'>('both');
  const [hoverSpeedKmh, setHoverSpeedKmh] = useState<number | null>(null);

  const activeSetup: TransmissionSetupConfig =
    editingTarget === 'B' && input.compareEnabled ? input.setupB : input.setupA;

  const updateSetup = (
    target: 'A' | 'B',
    patch: Partial<TransmissionSetupConfig>
  ) => {
    if (target === 'A') {
      onChange({ ...input, setupA: { ...input.setupA, ...patch } });
    } else {
      onChange({ ...input, setupB: { ...input.setupB, ...patch } });
    }
  };

  const circuitCorners = useMemo<CircuitCornerTarget[]>(
    () => input.circuitCorners ?? DEFAULT_CIRCUIT_CORNERS,
    [input.circuitCorners]
  );

  const resultA = useMemo(
    () =>
      calculateTransmissionSetup(
        input.setupA,
        input.vehicleMassKg,
        input.cornerTargetSpeedKmh,
        {
          dragCdA: input.dragCdA,
          rollingCoeffCrr: input.rollingCoeffCrr,
          circuitCorners,
        }
      ),
    [
      input.setupA,
      input.vehicleMassKg,
      input.cornerTargetSpeedKmh,
      input.dragCdA,
      input.rollingCoeffCrr,
      circuitCorners,
    ]
  );

  const resultB = useMemo(
    () =>
      input.compareEnabled
        ? calculateTransmissionSetup(
            input.setupB,
            input.vehicleMassKg,
            input.cornerTargetSpeedKmh,
            {
              dragCdA: input.dragCdA,
              rollingCoeffCrr: input.rollingCoeffCrr,
              circuitCorners,
            }
          )
        : null,
    [
      input.compareEnabled,
      input.setupB,
      input.vehicleMassKg,
      input.cornerTargetSpeedKmh,
      input.dragCdA,
      input.rollingCoeffCrr,
      circuitCorners,
    ]
  );

  const isIn = unit === 'in';
  const spdUnitLabel = isIn ? 'mph' : 'km/h';
  const forceUnitLabel = isIn ? 'lbf' : 'N';
  const torqueUnitLabel = isIn ? 'lb-ft' : 'Nm';

  const fmtTorque = (nm: number) =>
    isIn ? `${Math.round(nm * 0.737562)} lb-ft` : `${Math.round(nm)} Nm`;
  const fmtForce = (newtons: number) =>
    isIn ? `${Math.round(newtons * 0.224809)} lbf` : `${Math.round(newtons)} N`;
  const displaySpeedVal = (kmh: number) => (isIn ? kmh * 0.621371 : kmh);
  const parseSpeedInput = (val: number) => (isIn ? val / 0.621371 : val);

  const maxChartSpdKmh = Math.max(
    130,
    resultA.topSpeedKmh * 1.07,
    resultB ? resultB.topSpeedKmh * 1.07 : 0
  );
  const maxChartRpm = Math.max(
    6000,
    input.setupA.redlineRpm * 1.06,
    input.compareEnabled ? input.setupB.redlineRpm * 1.06 : 0
  );
  const maxChartForceN = Math.max(
    4000,
    ...resultA.rows.map((r) => r.peakTractiveForceN * 1.08),
    ...(resultB ? resultB.rows.map((r) => r.peakTractiveForceN * 1.08) : [])
  );

  // Sawtooth SVG geometry
  const W = 720;
  const H_SAW = 260;
  const padL = 58;
  const padR = 24;
  const padT = 24;
  const padB = 34;
  const plotW = W - padL - padR;
  const xOfSpd = (kmh: number) => padL + (kmh / maxChartSpdKmh) * plotW;
  const yOfRpm = (rpm: number) =>
    H_SAW - padB - (rpm / maxChartRpm) * (H_SAW - padT - padB);

  // Tractive Force SVG geometry
  const H_TRC = 250;
  const yOfForce = (forceN: number) =>
    H_TRC - padB - (forceN / maxChartForceN) * (H_TRC - padT - padB);

  const handleSvgMouseMove = (e: React.MouseEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width <= 0) return;
    const svgX = ((e.clientX - rect.left) / rect.width) * W;
    const clampedX = Math.max(padL, Math.min(padL + plotW, svgX));
    const spd = ((clampedX - padL) / plotW) * maxChartSpdKmh;
    setHoverSpeedKmh(spd);
  };

  const hoverGearReadings = useMemo(() => {
    if (hoverSpeedKmh === null) return [];
    const diff = Math.max(1.5, input.setupA.finalDrive);
    const drop = Math.max(0.5, input.setupA.dropGearRatio);
    const growthScale = 1 + Math.max(0, input.setupA.tireGrowthPct) / 100;
    const growth = 1 + (growthScale - 1) * Math.min(1, hoverSpeedKmh / 240);
    return resultA.rows
      .map((r) => {
        const rpm = Math.round(
          (hoverSpeedKmh / growth / ((resultA.tireCircMm / 1_000_000) * 60)) *
            (r.ratio * diff * drop)
        );
        return { gear: r.gear, rpm };
      })
      .filter((x) => x.rpm >= 1200 && x.rpm <= input.setupA.redlineRpm + 250);
  }, [hoverSpeedKmh, input.setupA, resultA]);

  const updateRatio = (idx: number, val: number) => {
    const next = [...activeSetup.ratios];
    next[idx] = Math.max(0.4, Math.min(6.0, val));
    updateSetup(editingTarget === 'B' && input.compareEnabled ? 'B' : 'A', {
      ratios: next,
    });
  };

  const addGear = () => {
    if (activeSetup.ratios.length >= 7) return;
    const last = activeSetup.ratios[activeSetup.ratios.length - 1] ?? 1.0;
    const next = [...activeSetup.ratios, Number(Math.max(0.5, last * 0.82).toFixed(3))];
    updateSetup(editingTarget === 'B' && input.compareEnabled ? 'B' : 'A', {
      ratios: next,
    });
  };

  const removeLastGear = () => {
    if (activeSetup.ratios.length <= 4) return;
    const next = activeSetup.ratios.slice(0, -1);
    updateSetup(editingTarget === 'B' && input.compareEnabled ? 'B' : 'A', {
      ratios: next,
    });
  };

  const targetKey: 'A' | 'B' =
    editingTarget === 'B' && input.compareEnabled ? 'B' : 'A';

  return (
    <div className="max-w-[1600px] mx-auto px-4 sm:px-6 py-5 space-y-5">
      {/* Header Strip */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <h1 className="text-xl font-semibold text-slate-900 tracking-tight">
            Transmission, Final Drive &amp; Shift Point RPM Optimizer
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Compare gearbox gearsets and CWP final drives · Evaluate RPM drop against cam powerband · Solve optimal tractive-force shift crossover RPMs
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() =>
              exportTransmissionPDF(
                input.setupA,
                resultA,
                unit,
                input.vehicleMassKg,
                activeCarName,
                input.compareEnabled ? input.setupB : undefined,
                resultB ?? undefined
              )
            }
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 rounded-md cursor-pointer whitespace-nowrap shrink-0"
          >
            <Printer className="w-3.5 h-3.5 text-blue-600" />
            Print Ratio Sheet
          </button>

          <button
            type="button"
            onClick={() =>
              exportTransmissionCSV(
                input.setupA,
                resultA,
                unit,
                input.compareEnabled ? input.setupB : undefined,
                resultB ?? undefined
              )
            }
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 rounded-md cursor-pointer whitespace-nowrap shrink-0"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
            Export Ratios CSV
          </button>

          <div
            role="group"
            aria-label="Unit system"
            className="flex items-center bg-slate-100 p-1 rounded-md border border-slate-200"
          >
            {(
              [
                { id: 'mm', label: 'Metric (km/h · Nm)' },
                { id: 'in', label: 'Imperial (mph · lb-ft)' },
              ] as const
            ).map((u) => (
              <button
                key={u.id}
                type="button"
                onClick={() => onUnitChange(u.id)}
                className={`px-2.5 py-1 text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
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

      {/* Main Split Console */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Control Column */}
        <aside className="lg:col-span-4 xl:col-span-3 space-y-4">
          <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-slate-900 flex items-center gap-1.5">
                <Sliders className="w-4 h-4 text-blue-600" />
                Drivetrain Parameters
              </h2>
              <div className="flex items-center gap-2">
                {onSyncActiveCar && (
                  <button
                    type="button"
                    onClick={onSyncActiveCar}
                    title={
                      activeCarName
                        ? `Pull diff ratio, tire size, redline & torque from Active Car (${activeCarName})`
                        : 'Pull specs from Active Car Profile'
                    }
                    className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Car className="w-3 h-3" />
                    Pull Car
                  </button>
                )}
                <button
                  type="button"
                  onClick={onReset}
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 hover:text-slate-800 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <RotateCcw className="w-3 h-3" />
                  Reset
                </button>
              </div>
            </div>

            {/* A/B Comparison Switcher */}
            <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => {
                  if (!input.compareEnabled) {
                    onChange({
                      ...input,
                      compareEnabled: true,
                      setupB: {
                        ...input.setupA,
                        label: 'Setup B (Compare)',
                        customTorquePoints: input.setupA.customTorquePoints.map((p) => ({
                          ...p,
                        })),
                      },
                    });
                    setEditingTarget('B');
                  } else {
                    onChange({ ...input, compareEnabled: false });
                    setEditingTarget('A');
                  }
                }}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md border transition-colors cursor-pointer whitespace-nowrap ${
                  input.compareEnabled
                    ? 'bg-teal-50 text-teal-800 border-teal-300'
                    : 'bg-slate-50 text-slate-700 hover:bg-slate-100 border-slate-200'
                }`}
              >
                <GitCompare className="w-3.5 h-3.5" />
                {input.compareEnabled ? 'Comparing A vs B' : 'Compare Setup B'}
              </button>

              {input.compareEnabled && (
                <div className="flex items-center bg-slate-100 p-0.5 rounded-md border border-slate-200">
                  {(['A', 'B'] as const).map((side) => (
                    <button
                      key={side}
                      type="button"
                      onClick={() => setEditingTarget(side)}
                      className={`px-2.5 py-1 text-[11px] font-semibold rounded cursor-pointer ${
                        targetKey === side
                          ? side === 'A'
                            ? 'bg-blue-600 text-white'
                            : 'bg-teal-600 text-white'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Edit {side}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Sidebar Sub-Tabs */}
            <div className="grid grid-cols-3 gap-1 bg-slate-100 p-1 rounded-md border border-slate-200">
              {(
                [
                  { id: 'gearbox', label: 'Gearbox' },
                  { id: 'engine', label: 'Engine & Shift' },
                  { id: 'tires', label: 'Tires & Aero' },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setSidebarTab(t.id)}
                  className={`py-1 text-[11px] font-semibold rounded cursor-pointer whitespace-nowrap ${
                    sidebarTab === t.id
                      ? 'bg-white text-blue-700 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {/* Sub-tab 1: Gearbox & Final Drive */}
            {sidebarTab === 'gearbox' && (
              <div className="space-y-3">
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Gearbox Preset ({targetKey})
                  </label>
                  <select
                    value={activeSetup.presetId}
                    onChange={(e) => {
                      const preset = TRANSMISSION_PRESETS.find(
                        (p) => p.id === e.target.value
                      );
                      if (preset) {
                        updateSetup(targetKey, {
                          presetId: preset.id,
                          ratios: [...preset.ratios],
                          finalDrive: preset.defaultDiff,
                          dropGearRatio: preset.dropGearRatio,
                          drivetrainLossPct: preset.drivetrainLossPct,
                        });
                      }
                    }}
                    className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md"
                  >
                    {TRANSMISSION_PRESETS.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-[11px] font-medium text-slate-600">
                      Forward Gear Ratios ({activeSetup.ratios.length}-Spd)
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={addGear}
                        disabled={activeSetup.ratios.length >= 7}
                        title="Add gear (up to 7 speeds)"
                        className="p-1 text-slate-600 hover:text-blue-700 disabled:opacity-40 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={removeLastGear}
                        disabled={activeSetup.ratios.length <= 4}
                        title="Remove highest gear (minimum 4 speeds)"
                        className="p-1 text-slate-600 hover:text-rose-600 disabled:opacity-40 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    {activeSetup.ratios.map((r, i) => (
                      <div key={i}>
                        <label className="block text-[10.5px] font-medium text-slate-500 mb-0.5">
                          Gear {i + 1}
                        </label>
                        <input
                          type="number"
                          step={0.01}
                          min={0.4}
                          max={6.0}
                          value={r}
                          onChange={(e) =>
                            updateRatio(i, parseFloat(e.target.value) || 1.0)
                          }
                          className="w-full px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded"
                        />
                      </div>
                    ))}
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-100 space-y-2">
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[11px] font-medium text-slate-600 mb-1">
                        Final Drive (CWP)
                      </label>
                      <input
                        type="number"
                        step={0.05}
                        min={1.8}
                        max={6.5}
                        value={activeSetup.finalDrive}
                        onChange={(e) =>
                          updateSetup(targetKey, {
                            finalDrive: Math.max(
                              1.8,
                              parseFloat(e.target.value) || 4.11
                            ),
                          })
                        }
                        className="w-full px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium text-slate-600 mb-1">
                        Drop / Transfer Ratio
                      </label>
                      <input
                        type="number"
                        step={0.02}
                        min={0.5}
                        max={3.0}
                        value={activeSetup.dropGearRatio}
                        onChange={(e) =>
                          updateSetup(targetKey, {
                            dropGearRatio: Math.max(
                              0.5,
                              parseFloat(e.target.value) || 1.0
                            ),
                          })
                        }
                        className="w-full px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded"
                      />
                    </div>
                  </div>

                  <div>
                    <div className="text-[10.5px] text-slate-500 mb-1">
                      Common Motorsport Diff Ratios
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {COMMON_DIFF_RATIOS.map((d) => (
                        <button
                          key={d}
                          type="button"
                          onClick={() => updateSetup(targetKey, { finalDrive: d })}
                          className={`px-1.5 py-0.5 text-[10.5px] font-mono tabular-nums rounded border cursor-pointer ${
                            Math.abs(activeSetup.finalDrive - d) < 0.015
                              ? 'bg-blue-600 text-white border-blue-600'
                              : 'bg-slate-50 text-slate-700 hover:bg-blue-50 border-slate-200'
                          }`}
                        >
                          {d.toFixed(2)}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Sub-tab 2: Engine Torque Curve & Shift Strategy */}
            {sidebarTab === 'engine' && (
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">
                      Redline RPM
                    </label>
                    <input
                      type="number"
                      step={100}
                      min={3500}
                      max={14000}
                      value={activeSetup.redlineRpm}
                      onChange={(e) =>
                        updateSetup(targetKey, {
                          redlineRpm: Math.max(
                            3500,
                            parseInt(e.target.value, 10) || 7800
                          ),
                        })
                      }
                      className="w-full px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">
                      Powerband Floor
                    </label>
                    <input
                      type="number"
                      step={100}
                      min={1500}
                      max={10000}
                      value={activeSetup.powerbandFloorRpm}
                      onChange={(e) =>
                        updateSetup(targetKey, {
                          powerbandFloorRpm: Math.max(
                            1500,
                            parseInt(e.target.value, 10) || 4600
                          ),
                        })
                      }
                      className="w-full px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">
                      Peak Torque (Nm)
                    </label>
                    <input
                      type="number"
                      step={5}
                      min={50}
                      max={1500}
                      value={activeSetup.peakTorqueNm}
                      onChange={(e) =>
                        updateSetup(targetKey, {
                          peakTorqueNm: Math.max(
                            50,
                            parseFloat(e.target.value) || 225
                          ),
                        })
                      }
                      className="w-full px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">
                      Drivetrain Loss (%)
                    </label>
                    <input
                      type="number"
                      step={1}
                      min={4}
                      max={30}
                      value={activeSetup.drivetrainLossPct}
                      onChange={(e) =>
                        updateSetup(targetKey, {
                          drivetrainLossPct: Math.max(
                            4,
                            Math.min(30, parseFloat(e.target.value) || 12)
                          ),
                        })
                      }
                      className="w-full px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded"
                    />
                  </div>
                </div>

                {/* Shift Mode Toggle */}
                <div className="pt-2 border-t border-slate-100 space-y-2">
                  <div className="text-[11px] font-medium text-slate-600">
                    Shift Point Mode
                  </div>
                  <div className="grid grid-cols-2 gap-1 bg-slate-100 p-1 rounded-md border border-slate-200">
                    <button
                      type="button"
                      onClick={() =>
                        updateSetup(targetKey, { useOptimalShiftPoints: true })
                      }
                      className={`py-1 text-[11px] font-semibold rounded cursor-pointer ${
                        activeSetup.useOptimalShiftPoints
                          ? 'bg-white text-blue-700 shadow-xs'
                          : 'text-slate-600'
                      }`}
                    >
                      Auto Optimal
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        updateSetup(targetKey, { useOptimalShiftPoints: false })
                      }
                      className={`py-1 text-[11px] font-semibold rounded cursor-pointer ${
                        !activeSetup.useOptimalShiftPoints
                          ? 'bg-white text-blue-700 shadow-xs'
                          : 'text-slate-600'
                      }`}
                    >
                      Fixed RPM
                    </button>
                  </div>

                  {!activeSetup.useOptimalShiftPoints && (
                    <div>
                      <div className="flex justify-between text-[11px] text-slate-600 mb-1">
                        <span>Manual Shift RPM</span>
                        <span className="font-mono tabular-nums font-semibold text-slate-900">
                          {activeSetup.shiftRpm} RPM
                        </span>
                      </div>
                      <input
                        type="range"
                        min={Math.max(3000, activeSetup.powerbandFloorRpm)}
                        max={activeSetup.redlineRpm}
                        step={50}
                        value={activeSetup.shiftRpm}
                        onChange={(e) =>
                          updateSetup(targetKey, {
                            shiftRpm: parseInt(e.target.value, 10),
                          })
                        }
                        className="w-full accent-blue-600"
                      />
                    </div>
                  )}
                </div>

                {/* Engine Torque Curve Shape */}
                <div className="pt-2 border-t border-slate-100 space-y-2">
                  <label className="block text-[11px] font-medium text-slate-600">
                    Engine Torque Curve Profile
                  </label>
                  <select
                    value={activeSetup.torqueShapeId}
                    onChange={(e) =>
                      updateSetup(targetKey, {
                        torqueShapeId: e.target.value as TorqueCurveShapeId,
                      })
                    }
                    className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md"
                  >
                    {Object.entries(TORQUE_CURVE_PRESETS).map(([k, v]) => (
                      <option key={k} value={k}>
                        {v.label}
                      </option>
                    ))}
                    <option value="custom-points">Custom 7-Point Torque Curve</option>
                  </select>

                  {activeSetup.torqueShapeId === 'custom-points' ? (
                    <div className="space-y-1.5 pt-1">
                      {activeSetup.customTorquePoints.map((pt, idx) => (
                        <div key={idx} className="grid grid-cols-12 items-center gap-1.5 text-[11px]">
                          <span className="col-span-4 font-mono tabular-nums text-slate-600">
                            {Math.round(pt.rpmPct * activeSetup.redlineRpm)} RPM
                          </span>
                          <input
                            type="range"
                            min={40}
                            max={100}
                            step={1}
                            value={Math.round(pt.torquePct * 100)}
                            onChange={(e) => {
                              const nextPts = activeSetup.customTorquePoints.map((x, j) =>
                                j === idx
                                  ? { ...x, torquePct: parseInt(e.target.value, 10) / 100 }
                                  : x
                              );
                              updateSetup(targetKey, { customTorquePoints: nextPts });
                            }}
                            className="col-span-6 accent-blue-600"
                          />
                          <span className="col-span-2 text-right font-mono tabular-nums text-slate-900">
                            {Math.round(pt.torquePct * 100)}%
                          </span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-[11px] text-slate-500">
                      {TORQUE_CURVE_PRESETS[activeSetup.torqueShapeId].summary}
                    </p>
                  )}

                  {/* Mini Engine Torque & HP Preview */}
                  <div className="pt-1">
                    <svg
                      viewBox="0 0 260 88"
                      className="w-full h-auto border border-slate-200 rounded bg-slate-50"
                      role="img"
                      aria-label="Engine Torque Curve Shape"
                    >
                      {(() => {
                        const pts: string[] = [];
                        const hpPts: string[] = [];
                        const red = activeSetup.redlineRpm;
                        for (let i = 0; i <= 20; i++) {
                          const rpm = red * (0.3 + 0.7 * (i / 20));
                          const tqRatio =
                            interpolateEngineTorqueNm(rpm, activeSetup) /
                            Math.max(1, activeSetup.peakTorqueNm);
                          const hpRatio =
                            (tqRatio * rpm) / Math.max(1, red);
                          const x = 14 + (i / 20) * 232;
                          const yTq = 74 - tqRatio * 56;
                          const yHp = 74 - hpRatio * 58;
                          pts.push(`${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${yTq.toFixed(1)}`);
                          hpPts.push(`${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${yHp.toFixed(1)}`);
                        }
                        return (
                          <>
                            <path d={pts.join(' ')} fill="none" stroke="#2563eb" strokeWidth={1.8} />
                            <path d={hpPts.join(' ')} fill="none" stroke="#ea580c" strokeWidth={1.5} strokeDasharray="3,2" />
                            <text x={14} y={13} fontSize={8} fontFamily="monospace" fill="#2563eb">
                              ― Torque
                            </text>
                            <text x={70} y={13} fontSize={8} fontFamily="monospace" fill="#ea580c">
                              --- Power ({Math.round(resultA.peakEngineHp)} HP)
                            </text>
                          </>
                        );
                      })()}
                    </svg>
                  </div>
                </div>
              </div>
            )}

            {/* Sub-tab 3: Tires, Growth, Mass & Corner Speed */}
            {sidebarTab === 'tires' && (
              <div className="space-y-3">
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Tire Size (Width / Aspect / Rim&quot;)
                  </label>
                  <div className="grid grid-cols-3 gap-1.5">
                    <input
                      type="number"
                      step={5}
                      min={115}
                      max={355}
                      value={activeSetup.tireWidthMm}
                      onChange={(e) =>
                        updateSetup(targetKey, {
                          tireWidthMm: parseInt(e.target.value, 10) || 205,
                        })
                      }
                      className="px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded"
                    />
                    <input
                      type="number"
                      step={5}
                      min={25}
                      max={85}
                      value={activeSetup.tireAspectPct}
                      onChange={(e) =>
                        updateSetup(targetKey, {
                          tireAspectPct: parseInt(e.target.value, 10) || 50,
                        })
                      }
                      className="px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded"
                    />
                    <input
                      type="number"
                      step={1}
                      min={10}
                      max={22}
                      value={activeSetup.rimDiaIn}
                      onChange={(e) =>
                        updateSetup(targetKey, {
                          rimDiaIn: parseInt(e.target.value, 10) || 15,
                        })
                      }
                      className="px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded"
                    />
                  </div>
                  <div className="flex flex-wrap gap-1 mt-1.5">
                    {COMMON_TIRE_PRESETS.map((t) => (
                      <button
                        key={t.label}
                        type="button"
                        onClick={() =>
                          updateSetup(targetKey, {
                            tireWidthMm: t.w,
                            tireAspectPct: t.a,
                            rimDiaIn: t.r,
                          })
                        }
                        className="px-1.5 py-0.5 text-[10px] font-mono bg-slate-100 hover:bg-blue-50 hover:text-blue-700 border border-slate-200 rounded cursor-pointer"
                      >
                        {t.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100">
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">
                      Squat Factor
                    </label>
                    <input
                      type="number"
                      step={0.005}
                      min={0.93}
                      max={1.0}
                      value={activeSetup.loadedRadiusFactor}
                      onChange={(e) =>
                        updateSetup(targetKey, {
                          loadedRadiusFactor:
                            parseFloat(e.target.value) || 0.97,
                        })
                      }
                      className="w-full px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">
                      Vmax Growth (%)
                    </label>
                    <input
                      type="number"
                      step={0.5}
                      min={0}
                      max={4}
                      value={activeSetup.tireGrowthPct}
                      onChange={(e) =>
                        updateSetup(targetKey, {
                          tireGrowthPct: parseFloat(e.target.value) || 0,
                        })
                      }
                      className="w-full px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">
                      Vehicle Mass (kg)
                    </label>
                    <input
                      type="number"
                      step={10}
                      min={350}
                      max={2500}
                      value={input.vehicleMassKg}
                      onChange={(e) =>
                        onChange({
                          ...input,
                          vehicleMassKg: Math.max(
                            350,
                            parseFloat(e.target.value) || 940
                          ),
                        })
                      }
                      className="w-full px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">
                      Apex Target ({spdUnitLabel})
                    </label>
                    <input
                      type="number"
                      step={2}
                      min={15}
                      max={250}
                      value={Math.round(displaySpeedVal(input.cornerTargetSpeedKmh))}
                      onChange={(e) =>
                        onChange({
                          ...input,
                          cornerTargetSpeedKmh: Math.max(
                            20,
                            parseSpeedInput(parseFloat(e.target.value) || 70)
                          ),
                        })
                      }
                      className="w-full px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">
                      Aero Drag (Cd·A m²)
                    </label>
                    <input
                      type="number"
                      step={0.02}
                      min={0.2}
                      max={2.0}
                      value={input.dragCdA ?? 0.68}
                      onChange={(e) =>
                        onChange({
                          ...input,
                          dragCdA: Math.max(
                            0.2,
                            Math.min(2.0, parseFloat(e.target.value) || 0.68)
                          ),
                        })
                      }
                      className="w-full px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">
                      Rolling Drag (Crr)
                    </label>
                    <input
                      type="number"
                      step={0.002}
                      min={0.006}
                      max={0.045}
                      value={input.rollingCoeffCrr ?? 0.015}
                      onChange={(e) =>
                        onChange({
                          ...input,
                          rollingCoeffCrr: Math.max(
                            0.006,
                            Math.min(0.045, parseFloat(e.target.value) || 0.015)
                          ),
                        })
                      }
                      className="w-full px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap gap-1 pt-1">
                  {[
                    { label: 'Formula CdA 0.52', cdA: 0.52, crr: 0.013 },
                    { label: 'Touring / GT 0.68', cdA: 0.68, crr: 0.015 },
                    { label: 'Boxy Hatch 0.78', cdA: 0.78, crr: 0.017 },
                  ].map((aero) => (
                    <button
                      key={aero.label}
                      type="button"
                      onClick={() =>
                        onChange({
                          ...input,
                          dragCdA: aero.cdA,
                          rollingCoeffCrr: aero.crr,
                        })
                      }
                      className="px-1.5 py-0.5 text-[10px] font-mono bg-slate-100 hover:bg-blue-50 hover:text-blue-700 border border-slate-200 rounded cursor-pointer"
                    >
                      {aero.label}
                    </button>
                  ))}
                </div>

                {input.compareEnabled && (
                  <button
                    type="button"
                    onClick={() => {
                      onChange({
                        ...input,
                        setupB: {
                          ...input.setupA,
                          label: 'Setup B (Cloned)',
                          customTorquePoints: input.setupA.customTorquePoints.map((p) => ({
                            ...p,
                          })),
                        },
                      });
                    }}
                    className="w-full inline-flex items-center justify-center gap-1.5 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-md cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    Clone Setup A into B
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Corner Apex Speed Gear Finder Card */}
          <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Corner Apex Gear Solver
              </h3>
              <span className="text-xs font-mono tabular-nums font-semibold text-blue-700">
                {fmtSpeed(input.cornerTargetSpeedKmh, unit, 0)}
              </span>
            </div>
            <input
              type="range"
              min={25}
              max={200}
              step={2}
              value={Math.round(input.cornerTargetSpeedKmh)}
              onChange={(e) =>
                onChange({
                  ...input,
                  cornerTargetSpeedKmh: parseInt(e.target.value, 10),
                })
              }
              className="w-full accent-blue-600"
            />
            <div className="divide-y divide-slate-100">
              {resultA.cornerRecommendations
                .filter(
                  (c) =>
                    c.rpmAtApex >= 2000 &&
                    c.rpmAtApex <= input.setupA.redlineRpm + 300
                )
                .map((c) => (
                  <div
                    key={c.gear}
                    className="py-1.5 flex items-center justify-between text-xs"
                  >
                    <span className="font-mono font-semibold text-slate-800">
                      Gear {c.gear}
                    </span>
                    <span className="font-mono tabular-nums text-slate-700">
                      {c.rpmAtApex} RPM
                    </span>
                    <span
                      className={`font-mono text-[11px] font-semibold ${
                        c.inPowerband
                          ? 'text-emerald-700'
                          : c.rpmAtApex > input.setupA.redlineRpm
                          ? 'text-rose-700'
                          : 'text-amber-700'
                      }`}
                    >
                      {c.rpmAtApex > input.setupA.redlineRpm
                        ? 'Over-Rev'
                        : c.inPowerband
                        ? 'On-Cam'
                        : 'Low Cam'}
                    </span>
                  </div>
                ))}
            </div>
          </div>
        </aside>

        {/* Main Viewport Stage */}
        <section className="lg:col-span-8 xl:col-span-9 space-y-4">
          {/* 4-Column KPI Strip */}
          <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
            <div className="bg-white border border-slate-200 rounded-lg p-3.5">
              <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wide">
                Aero-Limited vs Gear Vmax
              </div>
              <div className="mt-1 text-lg font-bold font-mono tabular-nums text-blue-600">
                {fmtSpeed(resultA.aeroLimitedTopSpeedKmh, unit, 1)}
              </div>
              <div className="mt-0.5 text-xs text-slate-500 font-mono tabular-nums">
                {resultA.isGearLimitedVmax
                  ? `Gear-limited @ ${input.setupA.redlineRpm} RPM`
                  : `Aero-limited (Gear ${fmtSpeed(resultA.topSpeedKmh, unit, 0)})`}
                {resultB
                  ? ` · B: ${fmtSpeed(resultB.aeroLimitedTopSpeedKmh, unit, 1)}`
                  : ''}
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-lg p-3.5">
              <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wide">
                Wheel Power &amp; 1st Pull
              </div>
              <div className="mt-1 text-lg font-bold font-mono tabular-nums text-slate-900">
                {Math.round(resultA.peakWheelHp)} whp
              </div>
              <div className="mt-0.5 text-xs text-slate-500 font-mono tabular-nums">
                {resultA.rows[0]
                  ? `${fmtForce(resultA.rows[0].peakTractiveForceN)} (${resultA.rows[0].peakTractiveG.toFixed(2)} G)`
                  : '—'}
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-lg p-3.5">
              <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wide">
                Shift Drop Envelope
              </div>
              <div className="mt-1 text-lg font-bold font-mono tabular-nums text-slate-900">
                {resultA.avgRpmDropPct.toFixed(1)}% Avg
              </div>
              <div className="mt-0.5 text-xs text-slate-500 font-mono tabular-nums">
                Max drop {resultA.maxShiftDropRpm} RPM · Cam floor {input.setupA.powerbandFloorRpm}
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-lg p-3.5">
              <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wide">
                Rolling Tire &amp; Cruise
              </div>
              <div className="mt-1 text-lg font-bold font-mono tabular-nums text-slate-900">
                {unit === 'in'
                  ? `${resultA.rpmAt70MphTopGear} @ 70 mph`
                  : `${resultA.rpmAt100KmhTopGear} @ 100 km/h`}
              </div>
              <div className="mt-0.5 text-xs text-slate-500 font-mono tabular-nums">
                Ø{fmtLen(resultA.tireDiaMm, unit, 1, 2)} · Diff {input.setupA.finalDrive.toFixed(2)}:1
              </div>
            </div>
          </div>

          {/* Powerband Warning or Nominal Status */}
          {resultA.powerbandWarnings.length > 0 ? (
            <div className="bg-amber-50 border border-amber-200 rounded-lg px-3.5 py-2.5 flex items-start gap-2.5 text-xs text-amber-900">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <div className="space-y-0.5">
                {resultA.powerbandWarnings.map((w, i) => (
                  <div key={i}>{w}</div>
                ))}
              </div>
            </div>
          ) : (
            <div className="bg-emerald-50 border border-emerald-200 rounded-lg px-3.5 py-2 flex items-center justify-between gap-3 text-xs text-emerald-900">
              <span className="inline-flex items-center gap-2 font-medium">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                Every upshift lands cleanly inside the {input.setupA.powerbandFloorRpm}–{input.setupA.redlineRpm} RPM powerband.
              </span>
              <span className="font-mono text-[11px] text-emerald-700 shrink-0">
                {input.setupA.useOptimalShiftPoints ? 'Optimal Crossover Shift Active' : `Fixed Shift @ ${input.setupA.shiftRpm} RPM`}
              </span>
            </div>
          )}

          {/* Chart Stage Controls */}
          <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-md border border-slate-200">
                {(
                  [
                    { id: 'both', label: 'Dual Telemetry View' },
                    { id: 'sawtooth', label: 'RPM Sawtooth Only' },
                    { id: 'tractive', label: 'Wheel Force Curves Only' },
                  ] as const
                ).map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setChartMode(m.id)}
                    className={`px-2.5 py-1 text-xs font-medium rounded cursor-pointer whitespace-nowrap ${
                      chartMode === m.id
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>

              <div className="text-xs font-mono tabular-nums text-slate-600">
                {hoverSpeedKmh !== null ? (
                  <span>
                    Probe: <strong className="text-slate-900">{fmtSpeed(hoverSpeedKmh, unit, 1)}</strong>
                    {hoverGearReadings.length > 0 &&
                      ` · ${hoverGearReadings
                        .slice(0, 4)
                        .map((g) => `G${g.gear}: ${g.rpm}`)
                        .join(' / ')} RPM`}
                  </span>
                ) : (
                  <span>Move cursor over charts to probe gear RPMs at any road speed</span>
                )}
              </div>
            </div>

            {/* Chart 1: Speed vs Engine RPM Sawtooth */}
            {(chartMode === 'both' || chartMode === 'sawtooth') && (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-900">
                    Speed-in-Gear Sawtooth &amp; Powerband Window
                  </span>
                  <span className="font-mono text-slate-500">
                    Blue: Setup A ({input.setupA.finalDrive.toFixed(2)}:1)
                    {resultB ? ` · Teal Dashed: Setup B (${input.setupB.finalDrive.toFixed(2)}:1)` : ''}
                  </span>
                </div>
                <svg
                  viewBox={`0 0 ${W} ${H_SAW}`}
                  className="w-full h-auto border border-slate-200 rounded bg-slate-50 cursor-crosshair"
                  onMouseMove={handleSvgMouseMove}
                  onMouseLeave={() => setHoverSpeedKmh(null)}
                  role="img"
                  aria-label="Speed vs Engine RPM Sawtooth Chart"
                >
                  {/* On-Cam Powerband Shading */}
                  <rect
                    x={padL}
                    y={yOfRpm(input.setupA.redlineRpm)}
                    width={plotW}
                    height={Math.max(
                      0,
                      yOfRpm(input.setupA.powerbandFloorRpm) -
                        yOfRpm(input.setupA.redlineRpm)
                    )}
                    fill="#eff6ff"
                  />

                  {/* Horizontal RPM gridlines */}
                  {[2000, 4000, 6000, 8000, 10000]
                    .filter((r) => r < maxChartRpm * 0.96)
                    .map((r) => (
                      <g key={r}>
                        <line
                          x1={padL}
                          y1={yOfRpm(r)}
                          x2={padL + plotW}
                          y2={yOfRpm(r)}
                          stroke="#e2e8f0"
                          strokeWidth={1}
                        />
                        <text
                          x={padL - 6}
                          y={yOfRpm(r) + 3}
                          textAnchor="end"
                          fontSize={9.5}
                          fontFamily="monospace"
                          fill="#64748b"
                        >
                          {(r / 1000).toFixed(0)}k
                        </text>
                      </g>
                    ))}

                  {/* Vertical Speed ticks */}
                  {[40, 80, 120, 160, 200, 240, 280]
                    .filter((s) => s < maxChartSpdKmh * 0.96)
                    .map((s) => (
                      <g key={s}>
                        <line
                          x1={xOfSpd(s)}
                          y1={padT}
                          x2={xOfSpd(s)}
                          y2={H_SAW - padB}
                          stroke="#e2e8f0"
                          strokeWidth={1}
                        />
                        <text
                          x={xOfSpd(s)}
                          y={H_SAW - padB + 14}
                          textAnchor="middle"
                          fontSize={9.5}
                          fontFamily="monospace"
                          fill="#64748b"
                        >
                          {Math.round(displaySpeedVal(s))}
                        </text>
                      </g>
                    ))}

                  {/* Axes */}
                  <line
                    x1={padL}
                    y1={H_SAW - padB}
                    x2={padL + plotW}
                    y2={H_SAW - padB}
                    stroke="#64748b"
                    strokeWidth={1.2}
                  />
                  <line
                    x1={padL}
                    y1={padT}
                    x2={padL}
                    y2={H_SAW - padB}
                    stroke="#64748b"
                    strokeWidth={1.2}
                  />

                  {/* Powerband Floor & Redline */}
                  <line
                    x1={padL}
                    y1={yOfRpm(input.setupA.powerbandFloorRpm)}
                    x2={padL + plotW}
                    y2={yOfRpm(input.setupA.powerbandFloorRpm)}
                    stroke="#0284c7"
                    strokeWidth={1}
                    strokeDasharray="4,3"
                  />
                  <text
                    x={padL + 6}
                    y={yOfRpm(input.setupA.powerbandFloorRpm) - 4}
                    fontSize={9}
                    fontFamily="monospace"
                    fill="#0369a1"
                  >
                    CAM FLOOR {input.setupA.powerbandFloorRpm} RPM
                  </text>

                  <line
                    x1={padL}
                    y1={yOfRpm(input.setupA.redlineRpm)}
                    x2={padL + plotW}
                    y2={yOfRpm(input.setupA.redlineRpm)}
                    stroke="#dc2626"
                    strokeWidth={1.2}
                    strokeDasharray="5,3"
                  />
                  <text
                    x={padL + 6}
                    y={yOfRpm(input.setupA.redlineRpm) - 4}
                    fontSize={9}
                    fontFamily="monospace"
                    fill="#dc2626"
                  >
                    REDLINE {input.setupA.redlineRpm} RPM
                  </text>

                  {/* Setup B Comparison Overlay */}
                  {resultB &&
                    resultB.rows.map((row, idx) => {
                      const prev = idx > 0 ? resultB.rows[idx - 1] : null;
                      const x0 = prev
                        ? xOfSpd(prev.speedAtShiftKmh)
                        : xOfSpd(row.speedAtShiftKmh * 0.35);
                      const y0 = prev
                        ? yOfRpm(prev.rpmAfterUpshift ?? 4000)
                        : yOfRpm(row.chosenShiftRpm * 0.35);
                      const x1 = xOfSpd(row.speedAtShiftKmh);
                      const y1 = yOfRpm(row.chosenShiftRpm);
                      return (
                        <g key={`b-${row.gear}`}>
                          <line
                            x1={x0}
                            y1={y0}
                            x2={x1}
                            y2={y1}
                            stroke="#0d9488"
                            strokeWidth={2}
                            strokeDasharray="5,3"
                          />
                          {row.rpmAfterUpshift !== null && (
                            <line
                              x1={x1}
                              y1={y1}
                              x2={x1}
                              y2={yOfRpm(row.rpmAfterUpshift)}
                              stroke="#0d9488"
                              strokeWidth={1.2}
                              strokeDasharray="2,2"
                            />
                          )}
                        </g>
                      );
                    })}

                  {/* Setup A Gear Rays + Active Sawtooth */}
                  {resultA.rows.map((row, idx) => {
                    const prev = idx > 0 ? resultA.rows[idx - 1] : null;
                    const xStart = prev
                      ? xOfSpd(prev.speedAtShiftKmh)
                      : xOfSpd(row.speedAtShiftKmh * 0.35);
                    const yStart = prev
                      ? yOfRpm(prev.rpmAfterUpshift ?? 4000)
                      : yOfRpm(row.chosenShiftRpm * 0.35);
                    const xShift = xOfSpd(row.speedAtShiftKmh);
                    const yShift = yOfRpm(row.chosenShiftRpm);
                    const xRed = xOfSpd(row.speedAtRedlineKmh);
                    const yRed = yOfRpm(input.setupA.redlineRpm);

                    return (
                      <g key={row.gear}>
                        <line
                          x1={padL}
                          y1={H_SAW - padB}
                          x2={xRed}
                          y2={yRed}
                          stroke="#94a3b8"
                          strokeWidth={1}
                          strokeDasharray="2,3"
                        />
                        <line
                          x1={xStart}
                          y1={yStart}
                          x2={xShift}
                          y2={yShift}
                          stroke="#2563eb"
                          strokeWidth={2.5}
                        />
                        {row.rpmAfterUpshift !== null && (
                          <line
                            x1={xShift}
                            y1={yShift}
                            x2={xShift}
                            y2={yOfRpm(row.rpmAfterUpshift)}
                            stroke={row.belowPowerband ? '#dc2626' : '#ea580c'}
                            strokeWidth={1.8}
                            strokeDasharray="3,2"
                          />
                        )}
                        <circle cx={xShift} cy={yShift} r={3} fill="#2563eb" />
                        <text
                          x={xRed}
                          y={yRed - 6}
                          textAnchor="middle"
                          fontSize={9.5}
                          fontWeight="bold"
                          fontFamily="monospace"
                          fill="#1d4ed8"
                        >
                          G{row.gear}
                        </text>
                      </g>
                    );
                  })}

                  {/* Hover crosshair */}
                  {hoverSpeedKmh !== null && (
                    <line
                      x1={xOfSpd(hoverSpeedKmh)}
                      y1={padT}
                      x2={xOfSpd(hoverSpeedKmh)}
                      y2={H_SAW - padB}
                      stroke="#0f172a"
                      strokeWidth={1}
                      strokeDasharray="2,2"
                    />
                  )}

                  <text
                    x={padL + plotW / 2}
                    y={H_SAW - 6}
                    textAnchor="middle"
                    fontSize={10}
                    fontFamily="monospace"
                    fill="#475569"
                  >
                    Road Speed ({spdUnitLabel})
                  </text>
                </svg>
              </div>
            )}

            {/* Chart 2: Rear-Wheel Tractive Force & Shift Crossovers */}
            {(chartMode === 'both' || chartMode === 'tractive') && (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-900">
                    Wheel Tractive Force ({forceUnitLabel}) &amp; Shift Crossover Points
                  </span>
                  <span className="font-mono text-slate-500">
                    Dots mark exact crossover speed where Gear N+1 overtakes Gear N
                  </span>
                </div>
                <svg
                  viewBox={`0 0 ${W} ${H_TRC}`}
                  className="w-full h-auto border border-slate-200 rounded bg-slate-50 cursor-crosshair"
                  onMouseMove={handleSvgMouseMove}
                  onMouseLeave={() => setHoverSpeedKmh(null)}
                  role="img"
                  aria-label="Wheel Tractive Force vs Road Speed Chart"
                >
                  {/* Grid */}
                  {[0.25, 0.5, 0.75].map((frac) => {
                    const fN = maxChartForceN * frac;
                    const y = yOfForce(fN);
                    return (
                      <g key={frac}>
                        <line
                          x1={padL}
                          y1={y}
                          x2={padL + plotW}
                          y2={y}
                          stroke="#e2e8f0"
                          strokeWidth={1}
                        />
                        <text
                          x={padL - 6}
                          y={y + 3}
                          textAnchor="end"
                          fontSize={9.5}
                          fontFamily="monospace"
                          fill="#64748b"
                        >
                          {isIn ? Math.round(fN * 0.224809) : Math.round(fN)}
                        </text>
                      </g>
                    );
                  })}

                  {[40, 80, 120, 160, 200, 240, 280]
                    .filter((s) => s < maxChartSpdKmh * 0.96)
                    .map((s) => (
                      <g key={s}>
                        <line
                          x1={xOfSpd(s)}
                          y1={padT}
                          x2={xOfSpd(s)}
                          y2={H_TRC - padB}
                          stroke="#e2e8f0"
                          strokeWidth={1}
                        />
                        <text
                          x={xOfSpd(s)}
                          y={H_TRC - padB + 14}
                          textAnchor="middle"
                          fontSize={9.5}
                          fontFamily="monospace"
                          fill="#64748b"
                        >
                          {Math.round(displaySpeedVal(s))}
                        </text>
                      </g>
                    ))}

                  <line
                    x1={padL}
                    y1={H_TRC - padB}
                    x2={padL + plotW}
                    y2={H_TRC - padB}
                    stroke="#64748b"
                    strokeWidth={1.2}
                  />
                  <line
                    x1={padL}
                    y1={padT}
                    x2={padL}
                    y2={H_TRC - padB}
                    stroke="#64748b"
                    strokeWidth={1.2}
                  />

                  {/* Setup B curves (dashed muted teal) */}
                  {resultB &&
                    resultB.rows.map((row) => {
                      const d = row.samples
                        .map(
                          (pt, idx) =>
                            `${idx === 0 ? 'M' : 'L'}${xOfSpd(pt.speedKmh).toFixed(1)},${yOfForce(pt.wheelForceN).toFixed(1)}`
                        )
                        .join(' ');
                      return (
                        <path
                          key={`fb-${row.gear}`}
                          d={d}
                          fill="none"
                          stroke="#0d9488"
                          strokeWidth={1.3}
                          strokeDasharray="4,3"
                          opacity={0.65}
                        />
                      );
                    })}

                  {/* Setup A tractive force curves */}
                  {resultA.rows.map((row, rIdx) => {
                    const color = GEAR_COLORS[rIdx % GEAR_COLORS.length];
                    const d = row.samples
                      .map(
                        (pt, idx) =>
                          `${idx === 0 ? 'M' : 'L'}${xOfSpd(pt.speedKmh).toFixed(1)},${yOfForce(pt.wheelForceN).toFixed(1)}`
                      )
                      .join(' ');
                    const midPt = row.samples[Math.floor(row.samples.length * 0.52)];
                    return (
                      <g key={row.gear}>
                        <path d={d} fill="none" stroke={color} strokeWidth={2.2} />
                        {midPt && (
                          <text
                            x={xOfSpd(midPt.speedKmh)}
                            y={yOfForce(midPt.wheelForceN) - 6}
                            textAnchor="middle"
                            fontSize={9.5}
                            fontWeight="bold"
                            fontFamily="monospace"
                            fill={color}
                          >
                            G{row.gear}
                          </text>
                        )}
                      </g>
                    );
                  })}

                  {/* Aero + Rolling Drag Resistance Curve */}
                  {resultA.dragCurve.length > 1 && (
                    <g>
                      <path
                        d={resultA.dragCurve
                          .filter((pt) => pt.speedKmh <= maxChartSpdKmh)
                          .map(
                            (pt, idx) =>
                              `${idx === 0 ? 'M' : 'L'}${xOfSpd(pt.speedKmh).toFixed(1)},${yOfForce(pt.totalDragN).toFixed(1)}`
                          )
                          .join(' ')}
                        fill="none"
                        stroke="#dc2626"
                        strokeWidth={1.8}
                        strokeDasharray="6,3"
                      />
                      <text
                        x={padL + plotW - 6}
                        y={Math.max(
                          padT + 12,
                          yOfForce(
                            resultA.dragCurve[resultA.dragCurve.length - 1]?.totalDragN ?? 0
                          ) - 6
                        )}
                        textAnchor="end"
                        fontSize={8.5}
                        fontWeight="bold"
                        fontFamily="monospace"
                        fill="#dc2626"
                      >
                        --- Aero+Roll Drag (CdA {(input.dragCdA ?? 0.68).toFixed(2)})
                      </text>
                      {!resultA.isGearLimitedVmax && (
                        <g>
                          <line
                            x1={xOfSpd(resultA.aeroLimitedTopSpeedKmh)}
                            y1={padT}
                            x2={xOfSpd(resultA.aeroLimitedTopSpeedKmh)}
                            y2={H_TRC - padB}
                            stroke="#dc2626"
                            strokeWidth={1.1}
                            strokeDasharray="3,2"
                          />
                          <text
                            x={xOfSpd(resultA.aeroLimitedTopSpeedKmh) - 4}
                            y={padT + 12}
                            textAnchor="end"
                            fontSize={8.5}
                            fontWeight="bold"
                            fontFamily="monospace"
                            fill="#dc2626"
                          >
                            Aero Vmax: {fmtSpeed(resultA.aeroLimitedTopSpeedKmh, unit, 0)}
                          </text>
                        </g>
                      )}
                    </g>
                  )}

                  {/* Shift crossover markers */}
                  {resultA.crossovers.map((c) => {
                    const cx = xOfSpd(c.speedKmh);
                    const cy = yOfForce(c.wheelForceN);
                    return (
                      <g key={`${c.fromGear}-${c.toGear}`}>
                        <circle
                          cx={cx}
                          cy={cy}
                          r={4}
                          fill="#ffffff"
                          stroke={c.isAtRedline ? '#dc2626' : '#ea580c'}
                          strokeWidth={2}
                        />
                        <text
                          x={cx + 5}
                          y={cy - 6}
                          fontSize={8.5}
                          fontFamily="monospace"
                          fill="#0f172a"
                        >
                          {c.fromGear}→{c.toGear} @ {c.fromGearRpm}
                        </text>
                      </g>
                    );
                  })}

                  {hoverSpeedKmh !== null && (
                    <line
                      x1={xOfSpd(hoverSpeedKmh)}
                      y1={padT}
                      x2={xOfSpd(hoverSpeedKmh)}
                      y2={H_TRC - padB}
                      stroke="#0f172a"
                      strokeWidth={1}
                      strokeDasharray="2,2"
                    />
                  )}

                  <text
                    x={padL + plotW / 2}
                    y={H_TRC - 6}
                    textAnchor="middle"
                    fontSize={10}
                    fontFamily="monospace"
                    fill="#475569"
                  >
                    Road Speed ({spdUnitLabel}) · Tractive Force ({forceUnitLabel})
                  </text>
                </svg>
              </div>
            )}
          </div>

          {/* Gear & Optimal Shift Point Matrix */}
          <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-slate-900">
                Gear-by-Gear Ratio, Shift Point &amp; Wheel Torque Matrix
              </h3>
              {!input.setupA.useOptimalShiftPoints && (
                <button
                  type="button"
                  onClick={() =>
                    updateSetup('A', { useOptimalShiftPoints: true })
                  }
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded cursor-pointer"
                >
                  <Zap className="w-3.5 h-3.5" />
                  Use Optimal Shift Crossovers
                </button>
              )}
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-left text-slate-600">
                    <th className="py-2 px-2.5 font-semibold">Gear</th>
                    <th className="py-2 px-2.5 font-semibold text-right">Ratio</th>
                    <th className="py-2 px-2.5 font-semibold text-right">Overall</th>
                    <th className="py-2 px-2.5 font-semibold text-right">Optimal Shift</th>
                    <th className="py-2 px-2.5 font-semibold text-right">Speed @ Shift</th>
                    <th className="py-2 px-2.5 font-semibold text-right">Speed @ Redline</th>
                    <th className="py-2 px-2.5 font-semibold text-right">RPM After Shift</th>
                    <th className="py-2 px-2.5 font-semibold text-right">
                      Peak Wheel ({torqueUnitLabel})
                    </th>
                    <th className="py-2 px-2.5 font-semibold text-right">
                      Pull ({forceUnitLabel})
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {resultA.rows.map((r) => (
                    <tr
                      key={r.gear}
                      className="border-b border-slate-100 hover:bg-slate-50/70"
                    >
                      <td className="py-2 px-2.5 font-mono font-bold text-blue-700">
                        Gear {r.gear}
                      </td>
                      <td className="py-2 px-2.5 text-right font-mono tabular-nums">
                        {r.ratio.toFixed(3)}:1
                      </td>
                      <td className="py-2 px-2.5 text-right font-mono tabular-nums text-slate-600">
                        {r.overallRatio.toFixed(2)}:1
                      </td>
                      <td className="py-2 px-2.5 text-right font-mono tabular-nums">
                        {r.gear === resultA.rows.length
                          ? 'Redline'
                          : r.isShortShiftOptimal
                          ? `${r.optimalShiftRpm} RPM (Short)`
                          : `${r.optimalShiftRpm} RPM`}
                      </td>
                      <td className="py-2 px-2.5 text-right font-mono tabular-nums">
                        {fmtSpeed(r.speedAtShiftKmh, unit, 1)}
                      </td>
                      <td className="py-2 px-2.5 text-right font-mono tabular-nums font-semibold text-slate-900">
                        {fmtSpeed(r.speedAtRedlineKmh, unit, 1)}
                      </td>
                      <td
                        className={`py-2 px-2.5 text-right font-mono tabular-nums ${
                          r.belowPowerband
                            ? 'text-amber-700 font-semibold'
                            : 'text-slate-700'
                        }`}
                      >
                        {r.rpmAfterUpshift !== null
                          ? `${r.rpmAfterUpshift} (-${r.rpmDrop} / ${r.rpmDropPct?.toFixed(0)}%)`
                          : 'Top Gear'}
                      </td>
                      <td className="py-2 px-2.5 text-right font-mono tabular-nums text-slate-800">
                        {fmtTorque(r.peakWheelTorqueNm)}
                      </td>
                      <td className="py-2 px-2.5 text-right font-mono tabular-nums font-semibold text-emerald-700">
                        {fmtForce(r.peakTractiveForceN)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Circuit Corner Speeds & Mid-Corner Shift Risk Table */}
          <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-semibold text-slate-900">
                  Circuit Corner Speeds &amp; Mid-Corner Shift Analysis
                </h3>
                <p className="text-[11px] text-slate-500">
                  Evaluates optimal corner gear, exit RPM, and flags corners sitting within ±{fmtSpeed(6, unit, 0)} or &ge;93% of an upshift point.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    onChange({
                      ...input,
                      circuitCorners: DEFAULT_CIRCUIT_CORNERS.map((c) => ({ ...c })),
                    })
                  }
                  className="px-2.5 py-1 text-xs font-medium text-slate-600 bg-slate-100 hover:bg-slate-200 rounded cursor-pointer"
                >
                  Reset Corners
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onChange({
                      ...input,
                      circuitCorners: [
                        ...circuitCorners,
                        {
                          id: `c_${Date.now().toString(36)}`,
                          name: `Turn ${circuitCorners.length + 1}`,
                          speedKmh: 95,
                        },
                      ],
                    })
                  }
                  disabled={circuitCorners.length >= 10}
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-40 rounded cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Corner
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-left text-slate-600">
                    <th className="py-2 px-2.5 font-semibold">Corner / Straight</th>
                    <th className="py-2 px-2.5 font-semibold text-right">
                      Target ({spdUnitLabel})
                    </th>
                    <th className="py-2 px-2.5 font-semibold text-center">Best Gear</th>
                    <th className="py-2 px-2.5 font-semibold text-right">Engine RPM</th>
                    <th className="py-2 px-2.5 font-semibold text-right">Headroom</th>
                    <th className="py-2 px-2.5 font-semibold text-right">Shift Gap</th>
                    <th className="py-2 px-2.5 font-semibold text-left">Status</th>
                    <th className="py-2 px-1"></th>
                  </tr>
                </thead>
                <tbody>
                  {resultA.circuitCornerEvaluations.map((ev, idx) => (
                    <tr key={ev.id} className="border-b border-slate-100 hover:bg-slate-50/70">
                      <td className="py-1.5 px-2.5">
                        <input
                          type="text"
                          value={circuitCorners[idx]?.name ?? ev.name}
                          onChange={(e) => {
                            const next = circuitCorners.map((c, j) =>
                              j === idx ? { ...c, name: e.target.value } : c
                            );
                            onChange({ ...input, circuitCorners: next });
                          }}
                          className="w-full min-w-[130px] rounded border border-slate-200 px-2 py-1 text-xs font-medium"
                        />
                      </td>
                      <td className="py-1.5 px-2.5 w-28">
                        <input
                          type="number"
                          step={2}
                          min={20}
                          max={320}
                          value={Math.round(displaySpeedVal(circuitCorners[idx]?.speedKmh ?? ev.speedKmh))}
                          onChange={(e) => {
                            const val = parseFloat(e.target.value) || 60;
                            const kmh = Math.max(20, Math.min(340, parseSpeedInput(val)));
                            const next = circuitCorners.map((c, j) =>
                              j === idx ? { ...c, speedKmh: kmh } : c
                            );
                            onChange({ ...input, circuitCorners: next });
                          }}
                          className="w-full rounded border border-slate-200 px-2 py-1 text-xs font-mono tabular-nums text-right"
                        />
                      </td>
                      <td className="py-1.5 px-2.5 text-center font-mono font-bold text-blue-700">
                        G{ev.recommendedGear}
                      </td>
                      <td className="py-1.5 px-2.5 text-right font-mono tabular-nums text-slate-900">
                        {ev.rpmAtCorner} RPM ({ev.rpmPctOfShift.toFixed(0)}%)
                      </td>
                      <td className="py-1.5 px-2.5 text-right font-mono tabular-nums text-slate-600">
                        +{ev.headroomToShiftRpm} RPM
                      </td>
                      <td className="py-1.5 px-2.5 text-right font-mono tabular-nums text-slate-600">
                        ±{fmtSpeed(ev.nearestShiftSpeedDeltaKmh, unit, 1)}
                      </td>
                      <td className="py-1.5 px-2.5">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold whitespace-nowrap ${
                            ev.shiftProximityWarning
                              ? 'bg-amber-100 text-amber-900'
                              : ev.inPowerband
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-slate-100 text-slate-700'
                          }`}
                        >
                          {ev.shiftProximityWarning && (
                            <AlertTriangle className="w-3 h-3 text-amber-700" />
                          )}
                          {ev.statusLabel}
                        </span>
                      </td>
                      <td className="py-1.5 px-1 text-right">
                        {circuitCorners.length > 1 && (
                          <button
                            type="button"
                            onClick={() =>
                              onChange({
                                ...input,
                                circuitCorners: circuitCorners.filter((_, j) => j !== idx),
                              })
                            }
                            className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                            title="Remove corner"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
