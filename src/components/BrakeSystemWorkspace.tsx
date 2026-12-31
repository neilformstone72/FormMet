import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Car,
  CheckCircle2,
  Disc,
  Flame,
  Gauge,
  Info,
  RotateCcw,
  Sliders,
  Zap,
} from 'lucide-react';
import type { UnitSystem } from '../types/engineering';
import {
  calculateBrakeSystem,
  CALIPER_PRESETS,
  N_TO_LBF,
  PAD_COMPOUND_PRESETS,
  STANDARD_MC_BORES_IN,
  type BrakeSystemInput,
} from '../utils/brakeSystemMath';

interface BrakeSystemWorkspaceProps {
  unit: UnitSystem;
  onUnitChange: (unit: UnitSystem) => void;
  input: BrakeSystemInput;
  onChange: (next: BrakeSystemInput) => void;
  onReset: () => void;
  activeCarName?: string;
  onSyncActiveCar?: () => void;
  onApplyBiasToPerformance?: (frontBiasPct: number) => void;
}

export const BrakeSystemWorkspace: React.FC<BrakeSystemWorkspaceProps> = ({
  unit,
  onUnitChange,
  input,
  onChange,
  onReset,
  activeCarName,
  onSyncActiveCar,
  onApplyBiasToPerformance,
}) => {
  const [sidebarTab, setSidebarTab] = useState<'pedal' | 'calipers' | 'thermal'>('pedal');
  const [showEquations, setShowEquations] = useState(false);

  const isImperial = unit === 'in';
  const result = useMemo(() => calculateBrakeSystem(input), [input]);

  const update = (patch: Partial<BrakeSystemInput>) => {
    onChange({ ...input, ...patch });
  };

  const fmtForce = (n: number) =>
    isImperial ? `${Math.round(n * N_TO_LBF)} lbf` : `${Math.round(n)} N`;
  const fmtPressure = (bar: number, psi: number) =>
    isImperial ? `${Math.round(psi)} psi` : `${bar.toFixed(0)} bar`;
  const fmtTemp = (c: number) =>
    isImperial ? `${Math.round((c * 9) / 5 + 32)} °F` : `${Math.round(c)} °C`;
  const fmtDeltaTemp = (dc: number) =>
    isImperial ? `+${Math.round((dc * 9) / 5)} °F` : `+${Math.round(dc)} °C`;
  const fmtStroke = (mm: number) =>
    isImperial ? `${(mm / 25.4).toFixed(2)} in` : `${mm.toFixed(1)} mm`;

  const lockupTone =
    result.lockupOrder === 'Rear Locks First (Unstable!)'
      ? 'bg-red-50 text-red-700 border-red-200'
      : result.lockupOrder === 'Balanced Near Threshold'
      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
      : 'bg-sky-50 text-sky-700 border-sky-200';

  // =========================================================================
  // Limpert Parabolic Front vs Rear Braking Force SVG Geometry
  // =========================================================================
  const biasChart = useMemo(() => {
    const W = 540;
    const H = 265;
    const padL = 52;
    const padR = 24;
    const padT = 18;
    const padB = 38;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;

    const maxFrontKN = Math.max(
      10,
      Math.ceil(
        Math.max(
          ...result.curve.map((c) => Math.max(c.idealFrontForceN, c.actualFrontForceN))
        ) / 2000
      ) * 2
    );
    const maxRearKN = Math.max(
      6,
      Math.ceil(
        Math.max(
          ...result.curve.map((c) => Math.max(c.idealRearForceN, c.actualRearForceN))
        ) / 1000
      ) * 1
    );

    const xOf = (fKN: number) => padL + (Math.min(maxFrontKN, Math.max(0, fKN)) / maxFrontKN) * plotW;
    const yOf = (rKN: number) =>
      padT + plotH - (Math.min(maxRearKN, Math.max(0, rKN)) / maxRearKN) * plotH;

    const idealPoly = result.curve
      .map((c) => `${xOf(c.idealFrontForceN / 1000).toFixed(1)},${yOf(c.idealRearForceN / 1000).toFixed(1)}`)
      .join(' ');

    const actualPoly = result.curve
      .map((c) => `${xOf(c.actualFrontForceN / 1000).toFixed(1)},${yOf(c.actualRearForceN / 1000).toFixed(1)}`)
      .join(' ');

    // Shaded unstable region (above ideal parabola = rear locks first)
    const unstablePath =
      `M${xOf(0).toFixed(1)},${yOf(maxRearKN).toFixed(1)} ` +
      result.curve
        .map((c) => `L${xOf(c.idealFrontForceN / 1000).toFixed(1)},${yOf(c.idealRearForceN / 1000).toFixed(1)}`)
        .join(' ') +
      ` L${xOf(maxFrontKN).toFixed(1)},${yOf(maxRearKN).toFixed(1)} Z`;

    const targetWeightKN = (input.vehicleMassKg * 9.80665) / 1000;
    const targetF = targetWeightKN * input.targetDecelG * (result.actualFrontBiasPct / 100);
    const targetR = targetWeightKN * input.targetDecelG * (1 - result.actualFrontBiasPct / 100);
    const idealTargetF = targetWeightKN * input.targetDecelG * (result.idealFrontBiasAtTargetG / 100);
    const idealTargetR =
      targetWeightKN * input.targetDecelG * (1 - result.idealFrontBiasAtTargetG / 100);

    return {
      W,
      H,
      padL,
      padR,
      padT,
      padB,
      plotW,
      plotH,
      maxFrontKN,
      maxRearKN,
      xOf,
      yOf,
      idealPoly,
      actualPoly,
      unstablePath,
      targetF,
      targetR,
      idealTargetF,
      idealTargetR,
    };
  }, [result, input.vehicleMassKg, input.targetDecelG]);

  const frontCalipers = CALIPER_PRESETS.filter((c) => c.axle === 'front' || c.axle === 'both');
  const rearCalipers = CALIPER_PRESETS.filter((c) => c.axle === 'rear' || c.axle === 'both');

  return (
    <div className="min-h-full bg-slate-50/70 pb-10">
      {/* Header Bar */}
      <div className="bg-white border-b border-slate-200 px-4 sm:px-6 py-4">
        <div className="max-w-[1440px] mx-auto flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-slate-900 text-white flex items-center justify-center shrink-0">
              <Disc className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-lg font-bold text-slate-900 tracking-tight">
                  Brake System &amp; Pedal Box Sizer
                </h1>
                {activeCarName && (
                  <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-slate-100 border border-slate-200 text-xs font-medium text-slate-700">
                    <Car className="w-3.5 h-3.5 text-slate-500" />
                    {activeCarName}
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500">
                Dual master-cylinder hydraulics, balance bar bias curve, pedal effort/travel &amp; rotor thermal fade
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {onSyncActiveCar && (
              <button
                type="button"
                onClick={onSyncActiveCar}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-900 text-white text-xs font-semibold transition-colors"
              >
                <Zap className="w-3.5 h-3.5" />
                Sync Active Car
              </button>
            )}
            {onApplyBiasToPerformance && (
              <button
                type="button"
                onClick={() =>
                  onApplyBiasToPerformance(Number(result.actualFrontBiasPct.toFixed(1)))
                }
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition-colors"
              >
                <span>Send {result.actualFrontBiasPct.toFixed(1)}% Bias to Perf Sim</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}

            <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5 text-xs font-semibold">
              <button
                type="button"
                onClick={() => onUnitChange('mm')}
                className={`px-2.5 py-1 rounded-md transition-colors ${
                  !isImperial ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Metric (bar/N/°C)
              </button>
              <button
                type="button"
                onClick={() => onUnitChange('in')}
                className={`px-2.5 py-1 rounded-md transition-colors ${
                  isImperial ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Imperial (psi/lbf/°F)
              </button>
            </div>

            <button
              type="button"
              onClick={onReset}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset
            </button>
          </div>
        </div>
      </div>

      {/* Main Container */}
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 pt-5 space-y-5">
        {/* Hero KPI Strip */}
        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3">
          <div className="bg-white rounded-xl border border-slate-200 p-3.5 shadow-2xs">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Actual Front Bias
            </div>
            <div className="mt-1 text-2xl font-bold text-slate-900 tabular-nums">
              {result.actualFrontBiasPct.toFixed(1)}%
            </div>
            <div className="mt-1 text-[11px] text-slate-500 tabular-nums">
              Ideal @{input.targetDecelG.toFixed(2)}g: {result.idealFrontBiasAtTargetG.toFixed(1)}% (
              {result.biasMarginPct >= 0 ? '+' : ''}
              {result.biasMarginPct.toFixed(1)}%)
            </div>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-3.5 shadow-2xs">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Lockup Stability
            </div>
            <div className={`mt-1.5 inline-block px-2 py-1 rounded border text-xs font-bold ${lockupTone}`}>
              {result.lockupOrder}
            </div>
            <div className="mt-1 text-[11px] text-slate-500 tabular-nums">
              Threshold: {result.thresholdDecelG.toFixed(2)} G (μ={input.tireMuPeak.toFixed(2)})
            </div>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-3.5 shadow-2xs">
            <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              <span>1.0g Pedal Effort</span>
              <Sliders className="w-3.5 h-3.5 text-blue-600" />
            </div>
            <div className="mt-1 text-2xl font-bold text-slate-900 tabular-nums">
              {fmtForce(result.pedalForceFor1G_N)}
            </div>
            <div className="mt-1 text-[11px] text-slate-500 tabular-nums">
              At threshold: {fmtForce(result.pedalForceAtThresholdN)}
            </div>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-3.5 shadow-2xs">
            <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              <span>Pedal Travel (1.0g)</span>
              <Gauge className="w-3.5 h-3.5 text-indigo-600" />
            </div>
            <div className="mt-1 text-2xl font-bold text-slate-900 tabular-nums">
              {fmtStroke(result.pedalTravelAt1G_Mm)}
            </div>
            <div className="mt-1 text-[11px] text-slate-500 tabular-nums">
              MC stroke: {result.frontMcStroke1G_Mm.toFixed(1)} / {result.rearMcStroke1G_Mm.toFixed(1)} mm
            </div>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-3.5 shadow-2xs">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Line Pressure ({fmtForce(input.pedalForceN)})
            </div>
            <div className="mt-1 text-xl font-bold text-slate-900 tabular-nums">
              {fmtPressure(result.frontLineBar, result.frontLinePsi)}
            </div>
            <div className="mt-1 text-[11px] text-slate-500 tabular-nums">
              Rear: {fmtPressure(result.rearLineBar, result.rearLinePsi)} · {result.achievedDecelG.toFixed(2)} G
            </div>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-3.5 shadow-2xs">
            <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              <span>Front Rotor Peak</span>
              <Flame className="w-3.5 h-3.5 text-orange-600" />
            </div>
            <div className="mt-1 text-2xl font-bold text-slate-900 tabular-nums">
              {fmtTemp(result.frontRotorPeakRepeatedC)}
            </div>
            <div className="mt-1 text-[11px] text-slate-500 tabular-nums">
              1-stop {fmtDeltaTemp(result.frontRotorSingleStopDeltaC)} · R: {fmtTemp(result.rearRotorPeakRepeatedC)}
            </div>
          </div>
        </div>

        {/* Main 2-Column Layout */}
        <div className="grid grid-cols-1 xl:grid-cols-[370px_1fr] gap-5 items-start">
          {/* LEFT SIDEBAR */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
            <div className="grid grid-cols-3 border-b border-slate-200 bg-slate-50 text-xs font-semibold">
              <button
                type="button"
                onClick={() => setSidebarTab('pedal')}
                className={`py-2.5 px-2 text-center border-b-2 transition-colors ${
                  sidebarTab === 'pedal'
                    ? 'border-blue-600 text-blue-700 bg-white'
                    : 'border-transparent text-slate-600 hover:text-slate-900'
                }`}
              >
                Pedal &amp; MCs
              </button>
              <button
                type="button"
                onClick={() => setSidebarTab('calipers')}
                className={`py-2.5 px-2 text-center border-b-2 transition-colors ${
                  sidebarTab === 'calipers'
                    ? 'border-blue-600 text-blue-700 bg-white'
                    : 'border-transparent text-slate-600 hover:text-slate-900'
                }`}
              >
                Calipers &amp; Discs
              </button>
              <button
                type="button"
                onClick={() => setSidebarTab('thermal')}
                className={`py-2.5 px-2 text-center border-b-2 transition-colors ${
                  sidebarTab === 'thermal'
                    ? 'border-blue-600 text-blue-700 bg-white'
                    : 'border-transparent text-slate-600 hover:text-slate-900'
                }`}
              >
                Vehicle &amp; Heat
              </button>
            </div>

            <div className="p-4 space-y-4">
              {sidebarTab === 'pedal' && (
                <div className="space-y-4">
                  <div>
                    <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-2">
                      Pedal Box &amp; Balance Bar
                    </h3>
                    <div className="grid grid-cols-2 gap-2.5">
                      <label className="block">
                        <span className="text-[11px] font-medium text-slate-600">
                          Pedal Ratio (:1)
                        </span>
                        <input
                          type="number"
                          min={3.5}
                          max={8.0}
                          step={0.1}
                          value={input.pedalRatio}
                          onChange={(e) => update({ pedalRatio: Number(e.target.value) || 5.8 })}
                          className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm font-medium tabular-nums"
                        />
                      </label>
                      <label className="block">
                        <span className="text-[11px] font-medium text-slate-600">
                          Test Pedal Force (N)
                        </span>
                        <input
                          type="number"
                          min={50}
                          max={1200}
                          step={25}
                          value={input.pedalForceN}
                          onChange={(e) => update({ pedalForceN: Number(e.target.value) || 400 })}
                          className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm font-medium tabular-nums"
                        />
                      </label>
                    </div>

                    <div className="mt-3">
                      <div className="flex items-center justify-between text-[11px] font-medium text-slate-600">
                        <span>Balance Bar Front Split</span>
                        <span className="font-bold text-slate-900 tabular-nums">
                          {input.balanceBarFrontPct}% F / {100 - input.balanceBarFrontPct}% R
                        </span>
                      </div>
                      <input
                        type="range"
                        min={38}
                        max={64}
                        step={1}
                        value={input.balanceBarFrontPct}
                        onChange={(e) => update({ balanceBarFrontPct: Number(e.target.value) })}
                        className="mt-1 w-full accent-blue-600"
                      />
                    </div>
                  </div>

                  <div className="pt-2 border-t border-slate-100">
                    <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-2">
                      Dual Master Cylinder Bores
                    </h3>
                    <div className="grid grid-cols-2 gap-2.5">
                      <label className="block">
                        <span className="text-[11px] font-medium text-slate-600">
                          Front Master Cyl
                        </span>
                        <select
                          value={input.frontMcDiaIn}
                          onChange={(e) => update({ frontMcDiaIn: Number(e.target.value) })}
                          className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold tabular-nums"
                        >
                          {STANDARD_MC_BORES_IN.map((b) => (
                            <option key={b.value} value={b.value}>
                              {b.label}
                            </option>
                          ))}
                        </select>
                      </label>
                      <label className="block">
                        <span className="text-[11px] font-medium text-slate-600">
                          Rear Master Cyl
                        </span>
                        <select
                          value={input.rearMcDiaIn}
                          onChange={(e) => update({ rearMcDiaIn: Number(e.target.value) })}
                          className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold tabular-nums"
                        >
                          {STANDARD_MC_BORES_IN.map((b) => (
                            <option key={b.value} value={b.value}>
                              {b.label}
                            </option>
                          ))}
                        </select>
                      </label>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-slate-100">
                    <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-2">
                      Hydraulic Feel &amp; Travel Inputs
                    </h3>
                    <div className="grid grid-cols-2 gap-2.5">
                      <label className="block">
                        <span className="text-[11px] font-medium text-slate-600">
                          Pad Clearance (mm)
                        </span>
                        <input
                          type="number"
                          min={0.05}
                          max={0.8}
                          step={0.05}
                          value={input.padKnockbackMm}
                          onChange={(e) => update({ padKnockbackMm: Number(e.target.value) || 0.25 })}
                          className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm font-medium tabular-nums"
                        />
                      </label>
                      <label className="block">
                        <span className="text-[11px] font-medium text-slate-600">
                          Hose/Caliper Compliance
                        </span>
                        <select
                          value={input.complianceMultiplier}
                          onChange={(e) =>
                            update({ complianceMultiplier: Number(e.target.value) })
                          }
                          className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs font-medium"
                        >
                          <option value={1.25}>Hard Line + Monobloc (1.25×)</option>
                          <option value={1.4}>Braided PTFE + Alloy (1.40×)</option>
                          <option value={1.7}>Rubber Hose + Slider (1.70×)</option>
                        </select>
                      </label>
                    </div>
                  </div>
                </div>
              )}

              {sidebarTab === 'calipers' && (
                <div className="space-y-4">
                  {/* Front Axle */}
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                        Front Caliper &amp; Rotor
                      </h3>
                      <span className="text-[10px] font-mono text-slate-500">
                        R_eff = {result.frontEffRadiusMm.toFixed(1)} mm
                      </span>
                    </div>
                    <select
                      value=""
                      onChange={(e) => {
                        const found = frontCalipers.find((c) => c.id === e.target.value);
                        if (found) {
                          update({
                            frontPistonsPerSide: found.pistonsPerSide,
                            frontPistonDiaMm: found.pistonDiaMm,
                            frontPadHeightMm: found.padRadialHeightMm,
                          });
                        }
                      }}
                      className="mb-2 w-full rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-700"
                    >
                      <option value="">Load Front Caliper Preset…</option>
                      {frontCalipers.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.label}
                        </option>
                      ))}
                    </select>
                    <div className="grid grid-cols-2 gap-2">
                      <label className="block">
                        <span className="text-[11px] text-slate-600">Pistons / Side</span>
                        <input
                          type="number"
                          min={1}
                          max={4}
                          step={1}
                          value={input.frontPistonsPerSide}
                          onChange={(e) =>
                            update({ frontPistonsPerSide: Number(e.target.value) || 2 })
                          }
                          className="mt-1 w-full rounded-lg border border-slate-300 px-2 py-1 text-xs font-semibold tabular-nums"
                        />
                      </label>
                      <label className="block">
                        <span className="text-[11px] text-slate-600">Piston Ø (mm)</span>
                        <input
                          type="number"
                          min={20}
                          max={70}
                          step={0.1}
                          value={input.frontPistonDiaMm}
                          onChange={(e) =>
                            update({ frontPistonDiaMm: Number(e.target.value) || 38 })
                          }
                          className="mt-1 w-full rounded-lg border border-slate-300 px-2 py-1 text-xs font-semibold tabular-nums"
                        />
                      </label>
                      <label className="block">
                        <span className="text-[11px] text-slate-600">Disc Ø (mm)</span>
                        <input
                          type="number"
                          min={200}
                          max={420}
                          step={5}
                          value={input.frontDiscDiaMm}
                          onChange={(e) =>
                            update({ frontDiscDiaMm: Number(e.target.value) || 285 })
                          }
                          className="mt-1 w-full rounded-lg border border-slate-300 px-2 py-1 text-xs font-semibold tabular-nums"
                        />
                      </label>
                      <label className="block">
                        <span className="text-[11px] text-slate-600">Pad Height (mm)</span>
                        <input
                          type="number"
                          min={25}
                          max={75}
                          step={1}
                          value={input.frontPadHeightMm}
                          onChange={(e) =>
                            update({ frontPadHeightMm: Number(e.target.value) || 44 })
                          }
                          className="mt-1 w-full rounded-lg border border-slate-300 px-2 py-1 text-xs font-semibold tabular-nums"
                        />
                      </label>
                      <label className="block">
                        <span className="text-[11px] text-slate-600">Front Pad μ</span>
                        <input
                          type="number"
                          min={0.25}
                          max={0.7}
                          step={0.01}
                          value={input.frontPadMu}
                          onChange={(e) =>
                            update({ frontPadMu: Number(e.target.value) || 0.45 })
                          }
                          className="mt-1 w-full rounded-lg border border-slate-300 px-2 py-1 text-xs font-semibold tabular-nums"
                        />
                      </label>
                      <label className="block">
                        <span className="text-[11px] text-slate-600">Rotor Mass (kg)</span>
                        <input
                          type="number"
                          min={2}
                          max={15}
                          step={0.2}
                          value={input.frontRotorMassKg}
                          onChange={(e) =>
                            update({ frontRotorMassKg: Number(e.target.value) || 5.4 })
                          }
                          className="mt-1 w-full rounded-lg border border-slate-300 px-2 py-1 text-xs font-semibold tabular-nums"
                        />
                      </label>
                    </div>
                  </div>

                  {/* Rear Axle */}
                  <div className="pt-2 border-t border-slate-100">
                    <div className="flex items-center justify-between mb-1.5">
                      <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                        Rear Caliper &amp; Rotor
                      </h3>
                      <span className="text-[10px] font-mono text-slate-500">
                        R_eff = {result.rearEffRadiusMm.toFixed(1)} mm
                      </span>
                    </div>
                    <select
                      value=""
                      onChange={(e) => {
                        const found = rearCalipers.find((c) => c.id === e.target.value);
                        if (found) {
                          update({
                            rearPistonsPerSide: found.pistonsPerSide,
                            rearPistonDiaMm: found.pistonDiaMm,
                            rearPadHeightMm: found.padRadialHeightMm,
                          });
                        }
                      }}
                      className="mb-2 w-full rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-700"
                    >
                      <option value="">Load Rear Caliper Preset…</option>
                      {rearCalipers.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.label}
                        </option>
                      ))}
                    </select>
                    <div className="grid grid-cols-2 gap-2">
                      <label className="block">
                        <span className="text-[11px] text-slate-600">Pistons / Side</span>
                        <input
                          type="number"
                          min={1}
                          max={4}
                          step={1}
                          value={input.rearPistonsPerSide}
                          onChange={(e) =>
                            update({ rearPistonsPerSide: Number(e.target.value) || 1 })
                          }
                          className="mt-1 w-full rounded-lg border border-slate-300 px-2 py-1 text-xs font-semibold tabular-nums"
                        />
                      </label>
                      <label className="block">
                        <span className="text-[11px] text-slate-600">Piston Ø (mm)</span>
                        <input
                          type="number"
                          min={20}
                          max={60}
                          step={0.1}
                          value={input.rearPistonDiaMm}
                          onChange={(e) =>
                            update({ rearPistonDiaMm: Number(e.target.value) || 34 })
                          }
                          className="mt-1 w-full rounded-lg border border-slate-300 px-2 py-1 text-xs font-semibold tabular-nums"
                        />
                      </label>
                      <label className="block">
                        <span className="text-[11px] text-slate-600">Disc Ø (mm)</span>
                        <input
                          type="number"
                          min={180}
                          max={380}
                          step={5}
                          value={input.rearDiscDiaMm}
                          onChange={(e) =>
                            update({ rearDiscDiaMm: Number(e.target.value) || 260 })
                          }
                          className="mt-1 w-full rounded-lg border border-slate-300 px-2 py-1 text-xs font-semibold tabular-nums"
                        />
                      </label>
                      <label className="block">
                        <span className="text-[11px] text-slate-600">Pad Height (mm)</span>
                        <input
                          type="number"
                          min={20}
                          max={65}
                          step={1}
                          value={input.rearPadHeightMm}
                          onChange={(e) =>
                            update({ rearPadHeightMm: Number(e.target.value) || 38 })
                          }
                          className="mt-1 w-full rounded-lg border border-slate-300 px-2 py-1 text-xs font-semibold tabular-nums"
                        />
                      </label>
                      <label className="block">
                        <span className="text-[11px] text-slate-600">Rear Pad μ</span>
                        <input
                          type="number"
                          min={0.25}
                          max={0.7}
                          step={0.01}
                          value={input.rearPadMu}
                          onChange={(e) =>
                            update({ rearPadMu: Number(e.target.value) || 0.45 })
                          }
                          className="mt-1 w-full rounded-lg border border-slate-300 px-2 py-1 text-xs font-semibold tabular-nums"
                        />
                      </label>
                      <label className="block">
                        <span className="text-[11px] text-slate-600">Rotor Mass (kg)</span>
                        <input
                          type="number"
                          min={1.5}
                          max={12}
                          step={0.2}
                          value={input.rearRotorMassKg}
                          onChange={(e) =>
                            update({ rearRotorMassKg: Number(e.target.value) || 3.6 })
                          }
                          className="mt-1 w-full rounded-lg border border-slate-300 px-2 py-1 text-xs font-semibold tabular-nums"
                        />
                      </label>
                    </div>
                  </div>

                  {/* Quick Pad Compound Presets */}
                  <div className="pt-2 border-t border-slate-100">
                    <span className="text-[11px] font-medium text-slate-600">
                      Quick Pad μ Presets (Applies to F/R)
                    </span>
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {PAD_COMPOUND_PRESETS.map((p) => (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => update({ frontPadMu: p.mu, rearPadMu: Math.max(0.35, Number((p.mu - 0.02).toFixed(2))) })}
                          className="px-2 py-1 rounded border border-slate-200 bg-white hover:bg-slate-50 text-[10.5px] font-semibold text-slate-700"
                        >
                          {p.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {sidebarTab === 'thermal' && (
                <div className="space-y-4">
                  <div>
                    <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-2">
                      Vehicle Geometry &amp; Tyre Grip
                    </h3>
                    <div className="grid grid-cols-2 gap-2.5">
                      <label className="block">
                        <span className="text-[11px] text-slate-600">Running Mass (kg)</span>
                        <input
                          type="number"
                          min={400}
                          max={3000}
                          step={10}
                          value={input.vehicleMassKg}
                          onChange={(e) => update({ vehicleMassKg: Number(e.target.value) || 1000 })}
                          className="mt-1 w-full rounded-lg border border-slate-300 px-2 py-1.5 text-xs font-semibold tabular-nums"
                        />
                      </label>
                      <label className="block">
                        <span className="text-[11px] text-slate-600">Static Front (%)</span>
                        <input
                          type="number"
                          min={25}
                          max={75}
                          step={1}
                          value={input.staticFrontPct}
                          onChange={(e) => update({ staticFrontPct: Number(e.target.value) || 53 })}
                          className="mt-1 w-full rounded-lg border border-slate-300 px-2 py-1.5 text-xs font-semibold tabular-nums"
                        />
                      </label>
                      <label className="block">
                        <span className="text-[11px] text-slate-600">CG Height (mm)</span>
                        <input
                          type="number"
                          min={200}
                          max={850}
                          step={5}
                          value={input.cgHeightMm}
                          onChange={(e) => update({ cgHeightMm: Number(e.target.value) || 455 })}
                          className="mt-1 w-full rounded-lg border border-slate-300 px-2 py-1.5 text-xs font-semibold tabular-nums"
                        />
                      </label>
                      <label className="block">
                        <span className="text-[11px] text-slate-600">Wheelbase (mm)</span>
                        <input
                          type="number"
                          min={1500}
                          max={3600}
                          step={10}
                          value={input.wheelbaseMm}
                          onChange={(e) => update({ wheelbaseMm: Number(e.target.value) || 2408 })}
                          className="mt-1 w-full rounded-lg border border-slate-300 px-2 py-1.5 text-xs font-semibold tabular-nums"
                        />
                      </label>
                      <label className="block">
                        <span className="text-[11px] text-slate-600">Tyre Radius (mm)</span>
                        <input
                          type="number"
                          min={200}
                          max={420}
                          step={2}
                          value={input.tireRadiusMm}
                          onChange={(e) => update({ tireRadiusMm: Number(e.target.value) || 292 })}
                          className="mt-1 w-full rounded-lg border border-slate-300 px-2 py-1.5 text-xs font-semibold tabular-nums"
                        />
                      </label>
                      <label className="block">
                        <span className="text-[11px] text-slate-600">Tyre μ / Target G</span>
                        <div className="mt-1 grid grid-cols-2 gap-1">
                          <input
                            type="number"
                            min={0.5}
                            max={2.0}
                            step={0.05}
                            value={input.tireMuPeak}
                            onChange={(e) => update({ tireMuPeak: Number(e.target.value) || 1.2 })}
                            aria-label="Tyre peak friction mu"
                            className="w-full rounded-lg border border-slate-300 px-1.5 py-1.5 text-xs font-semibold tabular-nums"
                          />
                          <input
                            type="number"
                            min={0.4}
                            max={1.8}
                            step={0.05}
                            value={input.targetDecelG}
                            onChange={(e) => update({ targetDecelG: Number(e.target.value) || 1.1 })}
                            aria-label="Target deceleration G"
                            className="w-full rounded-lg border border-slate-300 px-1.5 py-1.5 text-xs font-semibold tabular-nums"
                          />
                        </div>
                      </label>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-slate-100">
                    <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-2">
                      Repeated-Stop Rotor Thermal Scenario
                    </h3>
                    <div className="grid grid-cols-2 gap-2.5">
                      <label className="block">
                        <span className="text-[11px] text-slate-600">Entry Speed (km/h)</span>
                        <input
                          type="number"
                          min={60}
                          max={300}
                          step={5}
                          value={input.thermalStartKmh}
                          onChange={(e) =>
                            update({ thermalStartKmh: Number(e.target.value) || 160 })
                          }
                          className="mt-1 w-full rounded-lg border border-slate-300 px-2 py-1.5 text-xs font-semibold tabular-nums"
                        />
                      </label>
                      <label className="block">
                        <span className="text-[11px] text-slate-600">Apex Speed (km/h)</span>
                        <input
                          type="number"
                          min={0}
                          max={200}
                          step={5}
                          value={input.thermalEndKmh}
                          onChange={(e) => update({ thermalEndKmh: Number(e.target.value) || 0 })}
                          className="mt-1 w-full rounded-lg border border-slate-300 px-2 py-1.5 text-xs font-semibold tabular-nums"
                        />
                      </label>
                      <label className="block">
                        <span className="text-[11px] text-slate-600">Consecutive Stops</span>
                        <input
                          type="number"
                          min={1}
                          max={15}
                          step={1}
                          value={input.repeatedStopsCount}
                          onChange={(e) =>
                            update({ repeatedStopsCount: Number(e.target.value) || 5 })
                          }
                          className="mt-1 w-full rounded-lg border border-slate-300 px-2 py-1.5 text-xs font-semibold tabular-nums"
                        />
                      </label>
                      <label className="block">
                        <span className="text-[11px] text-slate-600">Heat Retention (0.5–0.9)</span>
                        <input
                          type="number"
                          min={0.4}
                          max={0.92}
                          step={0.02}
                          value={input.coolingRetentionPerStop}
                          onChange={(e) =>
                            update({ coolingRetentionPerStop: Number(e.target.value) || 0.72 })
                          }
                          className="mt-1 w-full rounded-lg border border-slate-300 px-2 py-1.5 text-xs font-semibold tabular-nums"
                        />
                      </label>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* RIGHT ANALYTICS COLUMN */}
          <div className="space-y-5 min-w-0">
            {/* Limpert Ideal Parabolic Bias Curve */}
            <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <div>
                  <h2 className="text-sm font-bold text-slate-900">
                    Limpert Ideal Parabolic Balance Curve (Front vs. Rear Braking Force)
                  </h2>
                  <p className="text-xs text-slate-500">
                    Keep your actual bias line below the ideal parabola up to peak braking G so front wheels lock before rear
                  </p>
                </div>
                <div className="flex items-center gap-3 text-[11px] font-medium text-slate-600">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-3 h-0.5 bg-slate-700 border-t border-dashed inline-block" /> Ideal Parabola
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-3 h-0.5 bg-blue-600 inline-block" /> Actual Bias ({result.actualFrontBiasPct.toFixed(1)}%)
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-xs bg-red-100 border border-red-200 inline-block" /> Rear-Lock Risk
                  </span>
                </div>
              </div>

              <svg
                viewBox={`0 0 ${biasChart.W} ${biasChart.H}`}
                className="w-full h-auto max-h-[300px] select-none"
              >
                {/* Unstable Rear-Lock-First Shaded Zone */}
                <path d={biasChart.unstablePath} fill="#fee2e2" opacity={0.5} />

                {/* Grid */}
                {[0, 0.25, 0.5, 0.75, 1].map((f) => {
                  const y = biasChart.padT + biasChart.plotH * (1 - f);
                  const rVal = biasChart.maxRearKN * f;
                  const x = biasChart.padL + biasChart.plotW * f;
                  const fVal = biasChart.maxFrontKN * f;
                  return (
                    <g key={f}>
                      <line
                        x1={biasChart.padL}
                        y1={y}
                        x2={biasChart.W - biasChart.padR}
                        y2={y}
                        stroke="#e2e8f0"
                        strokeWidth="1"
                      />
                      <text
                        x={biasChart.padL - 8}
                        y={y + 3.5}
                        textAnchor="end"
                        className="fill-slate-500 text-[10px] tabular-nums"
                      >
                        {rVal.toFixed(1)} kN
                      </text>
                      <line
                        x1={x}
                        y1={biasChart.padT}
                        x2={x}
                        y2={biasChart.padT + biasChart.plotH}
                        stroke="#f1f5f9"
                        strokeWidth="1"
                      />
                      <text
                        x={x}
                        y={biasChart.H - 12}
                        textAnchor="middle"
                        className="fill-slate-500 text-[10px] tabular-nums"
                      >
                        {fVal.toFixed(1)} kN
                      </text>
                    </g>
                  );
                })}

                {/* Ideal Parabola */}
                <polyline
                  fill="none"
                  stroke="#334155"
                  strokeWidth="2"
                  strokeDasharray="5 4"
                  points={biasChart.idealPoly}
                />

                {/* Actual Hydraulic Bias Line */}
                <polyline
                  fill="none"
                  stroke="#2563eb"
                  strokeWidth="2.5"
                  points={biasChart.actualPoly}
                />

                {/* Target Decel Markers */}
                <circle
                  cx={biasChart.xOf(biasChart.idealTargetF)}
                  cy={biasChart.yOf(biasChart.idealTargetR)}
                  r={4}
                  fill="#334155"
                  stroke="#ffffff"
                  strokeWidth="1.5"
                />
                <circle
                  cx={biasChart.xOf(biasChart.targetF)}
                  cy={biasChart.yOf(biasChart.targetR)}
                  r={5}
                  fill={result.biasMarginPct < -1.5 ? '#dc2626' : '#2563eb'}
                  stroke="#ffffff"
                  strokeWidth="1.5"
                />
                <text
                  x={biasChart.xOf(biasChart.targetF) + 7}
                  y={biasChart.yOf(biasChart.targetR) - 4}
                  className="fill-slate-800 text-[10px] font-bold"
                >
                  @{input.targetDecelG.toFixed(2)}g
                </text>

                {/* Labels */}
                <text
                  x={biasChart.padL + biasChart.plotW / 2}
                  y={biasChart.H - 1}
                  textAnchor="middle"
                  className="fill-slate-600 text-[10px] font-semibold"
                >
                  Front Axle Braking Force (kN)
                </text>
                <text
                  x={biasChart.padL + 6}
                  y={biasChart.padT + 14}
                  className="fill-red-700 text-[9.5px] font-bold"
                >
                  REAR LOCKS FIRST (UNSTABLE)
                </text>
              </svg>
            </div>

            {/* Dual Tables: MC Bore Recommender Matrix + Dynamic Weight Transfer */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              {/* Master Cylinder Bore Combo Matrix */}
              <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-2xs">
                <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
                  <h2 className="text-sm font-bold text-slate-900">
                    Master Cylinder Bore Recommender
                  </h2>
                  <span className="text-[11px] text-slate-500">Click any row to apply</span>
                </div>
                <div className="overflow-x-auto max-h-[300px]">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-slate-50 text-[10.5px] uppercase tracking-wider text-slate-500 border-b border-slate-200 sticky top-0">
                      <tr>
                        <th className="py-2 px-3">F / R Bore</th>
                        <th className="py-2 px-2 text-right">Front Bias</th>
                        <th className="py-2 px-2 text-right">1.0g Force</th>
                        <th className="py-2 px-2 text-right">Travel</th>
                        <th className="py-2 px-3 text-right">Verdict</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 tabular-nums">
                      {result.mcMatrix.map((row) => {
                        const isActive =
                          Math.abs(row.frontMcIn - input.frontMcDiaIn) < 0.002 &&
                          Math.abs(row.rearMcIn - input.rearMcDiaIn) < 0.002;
                        return (
                          <tr
                            key={`${row.frontMcIn}-${row.rearMcIn}`}
                            onClick={() =>
                              update({
                                frontMcDiaIn: row.frontMcIn,
                                rearMcDiaIn: row.rearMcIn,
                              })
                            }
                            className={`cursor-pointer transition-colors ${
                              isActive ? 'bg-blue-50/80' : 'hover:bg-slate-50'
                            }`}
                          >
                            <td className="py-1.5 px-3 font-bold text-slate-900">
                              {row.frontMcIn.toFixed(3)}&quot; / {row.rearMcIn.toFixed(3)}&quot;
                            </td>
                            <td className="py-1.5 px-2 text-right font-semibold text-slate-800">
                              {row.actualFrontBiasPct.toFixed(1)}%
                            </td>
                            <td className="py-1.5 px-2 text-right text-slate-700">
                              {fmtForce(row.pedalForce1G_N)}
                            </td>
                            <td className="py-1.5 px-2 text-right text-slate-600">
                              {fmtStroke(row.pedalTravel1G_Mm)}
                            </td>
                            <td className="py-1.5 px-3 text-right">
                              {row.status === 'optimal' ? (
                                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold">
                                  <CheckCircle2 className="w-3 h-3" /> Optimal
                                </span>
                              ) : row.status === 'rear-lock-risk' ? (
                                <span className="px-1.5 py-0.5 rounded bg-red-50 text-red-700 border border-red-200 text-[10px] font-bold">
                                  Rear Risk
                                </span>
                              ) : (
                                <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 text-[10px] font-semibold">
                                  Front Safe
                                </span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Dynamic Weight Transfer & Rotor Thermal Breakdown */}
              <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-2xs flex flex-col">
                <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
                  <h2 className="text-sm font-bold text-slate-900">
                    Dynamic Load Transfer &amp; Thermal Summary
                  </h2>
                  <span className="text-[11px] text-slate-500 tabular-nums">
                    1-Stop Energy: {result.singleStopEnergyKJ.toFixed(0)} kJ
                  </span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-slate-50 text-[10.5px] uppercase tracking-wider text-slate-500 border-b border-slate-200">
                      <tr>
                        <th className="py-2 px-3">Decel</th>
                        <th className="py-2 px-2 text-right">Dyn Front</th>
                        <th className="py-2 px-2 text-right">Dyn Rear</th>
                        <th className="py-2 px-2 text-right">Ideal %F</th>
                        <th className="py-2 px-3 text-right">Margin</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 tabular-nums">
                      {result.curve
                        .filter((c) => c.decelG >= 0.2 && Math.round(c.decelG * 10) % 2 === 0)
                        .map((c) => {
                          const mgn = c.actualFrontPct - c.idealFrontPct;
                          return (
                            <tr key={c.decelG} className="hover:bg-slate-50/70">
                              <td className="py-1.5 px-3 font-bold text-slate-900">
                                {c.decelG.toFixed(1)} G
                              </td>
                              <td className="py-1.5 px-2 text-right text-slate-700">
                                {c.frontDynLoadKg} kg
                              </td>
                              <td className="py-1.5 px-2 text-right text-slate-700">
                                {c.rearDynLoadKg} kg
                              </td>
                              <td className="py-1.5 px-2 text-right font-medium text-slate-800">
                                {c.idealFrontPct.toFixed(1)}%
                              </td>
                              <td
                                className={`py-1.5 px-3 text-right font-bold ${
                                  mgn < -1.5
                                    ? 'text-red-600'
                                    : mgn <= 3.5
                                    ? 'text-emerald-700'
                                    : 'text-sky-700'
                                }`}
                              >
                                {mgn >= 0 ? '+' : ''}
                                {mgn.toFixed(1)}%
                              </td>
                            </tr>
                          );
                        })}
                    </tbody>
                  </table>
                </div>

                <div className="p-3 bg-slate-50 border-t border-slate-200 grid grid-cols-2 gap-3 text-xs tabular-nums">
                  <div>
                    <div className="text-[10.5px] uppercase font-bold text-slate-500">
                      Front Rotor ({input.frontRotorMassKg.toFixed(1)} kg ea)
                    </div>
                    <div className="font-bold text-slate-900 mt-0.5">
                      1-Stop: {fmtDeltaTemp(result.frontRotorSingleStopDeltaC)} · {input.repeatedStopsCount}× Peak:{' '}
                      {fmtTemp(result.frontRotorPeakRepeatedC)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10.5px] uppercase font-bold text-slate-500">
                      Rear Rotor ({input.rearRotorMassKg.toFixed(1)} kg ea)
                    </div>
                    <div className="font-bold text-slate-900 mt-0.5">
                      1-Stop: {fmtDeltaTemp(result.rearRotorSingleStopDeltaC)} · {input.repeatedStopsCount}× Peak:{' '}
                      {fmtTemp(result.rearRotorPeakRepeatedC)}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Warnings & Equations */}
            <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-600" />
                  Hydraulic &amp; Thermal Diagnostics
                </h2>
                <button
                  type="button"
                  onClick={() => setShowEquations((v) => !v)}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-700"
                >
                  <Info className="w-3.5 h-3.5" />
                  {showEquations ? 'Hide Physics Equations' : 'View Physics Equations'}
                </button>
              </div>

              {result.warnings.length > 0 ? (
                <ul className="space-y-1.5 text-xs text-slate-700 list-disc pl-4">
                  {result.warnings.map((w, idx) => (
                    <li key={idx}>{w}</li>
                  ))}
                </ul>
              ) : (
                <p className="text-xs text-emerald-700 font-medium">
                  Hydraulic bias, pedal effort, and rotor thermal margins are all within balanced motorsport operating bands.
                </p>
              )}

              {showEquations && (
                <div className="rounded-lg bg-slate-50 border border-slate-200 p-3 text-xs text-slate-700 space-y-1 font-mono">
                  <div>• Annular Effective Radius: R_eff = (2/3)·(R_o³ − R_i³) / (R_o² − R_i²)</div>
                  <div>• Line Pressure: P_f = (F_pedal · R_p · β_bar) / (π/4 · d_mc,f²)</div>
                  <div>• Axle Torque (2 wheels × 2 pad faces): T_axle = 4 · μ_pad · P · A_side · R_eff</div>
                  <div>• Ideal Dynamic Front Share: β_ideal(g) = W_f0/W + g · (h_CG / L)</div>
                  <div>• Rotor Temp Rise: ΔT = [α · ½m(v₁² − v₂²) · β] / (2 · m_rotor · c_p), c_p = 460 J/(kg·K), α = 0.88</div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
