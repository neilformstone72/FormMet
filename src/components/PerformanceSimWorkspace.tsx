import React, { useCallback, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Car,
  Compass,
  Copy,
  FileSpreadsheet,
  Flag,
  Gauge,
  GitCompare,
  Info,
  Printer,
  RotateCcw,
  Sliders,
  Timer,
  Wind,
  Zap,
} from 'lucide-react';
import type { UnitSystem } from '../types/engineering';
import type { CarDriveType } from '../utils/carProfileStorage';
import {
  COMMON_DIFF_RATIOS,
  COMMON_TIRE_PRESETS,
  TORQUE_CURVE_PRESETS,
  TRANSMISSION_PRESETS,
  type TorqueCurveShapeId,
  type TransmissionSetupConfig,
} from '../utils/transmissionMath';
import {
  AERO_PRESETS,
  extractBaseScenario,
  simulateVehiclePerformance,
  TIRE_COMPOUND_PRESETS,
  type AeroPresetId,
  type DiffTypeId,
  type PerformanceAccelPoint,
  type PerformanceSimInput,
  type PerformanceSimScenario,
  type TireCompoundPresetId,
} from '../utils/performanceSimMath';
import {
  TRACK_PRESETS,
  type LapSimResult,
  type TrackConfig,
} from '../utils/lapTimeSimMath';
import {
  exportPerformanceSimCSV,
  exportPerformanceSimPDF,
} from '../utils/performanceSimExporters';
import { LapTimePanel } from './LapTimePanel';

interface PerformanceSimWorkspaceProps {
  unit: UnitSystem;
  onUnitChange: (unit: UnitSystem) => void;
  input: PerformanceSimInput;
  onChange: (next: PerformanceSimInput) => void;
  onReset: () => void;
  activeCarName?: string;
  onSyncActiveCar?: () => void;
}

const SHIFT_PRESETS = [
  { label: 'H-Pattern (0.22s)', sec: 0.22 },
  { label: 'Fast Road (0.16s)', sec: 0.16 },
  { label: 'Dog-Box (0.10s)', sec: 0.1 },
  { label: 'Sequential (0.06s)', sec: 0.06 },
];

export const PerformanceSimWorkspace: React.FC<PerformanceSimWorkspaceProps> = ({
  unit,
  onUnitChange,
  input,
  onChange,
  onReset,
  activeCarName,
  onSyncActiveCar,
}) => {
  const [viewMode, setViewMode] = useState<'accel-corner' | 'lap-sim'>('accel-corner');
  const [sidebarTab, setSidebarTab] = useState<'chassis' | 'aero' | 'drivetrain'>('chassis');
  const [editingTarget, setEditingTarget] = useState<'A' | 'B'>('A');
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const [showEquations, setShowEquations] = useState(false);
  const [activeTrack, setActiveTrack] = useState<TrackConfig>(() => ({
    ...TRACK_PRESETS[0],
    segments: TRACK_PRESETS[0].segments.map((s) => ({ ...s })),
  }));
  const [latestLapResults, setLatestLapResults] = useState<{
    lapA?: LapSimResult;
    lapB?: LapSimResult | null;
  }>({});

  const isImperial = unit === 'in';
  const spdLabel = isImperial ? 'mph' : 'km/h';

  const compareEnabled = Boolean(input.compareEnabled && input.compareSetup);
  const setupALabel = input.setupALabel || 'Setup A';
  const setupBLabel = input.setupBLabel || 'Setup B';
  const editInput: PerformanceSimScenario =
    editingTarget === 'B' && compareEnabled && input.compareSetup ? input.compareSetup : input;

  const result = useMemo(() => simulateVehiclePerformance(input), [input]);
  const resultB = useMemo(
    () => (compareEnabled && input.compareSetup ? simulateVehiclePerformance(input.compareSetup) : null),
    [compareEnabled, input.compareSetup]
  );
  const editResult = editingTarget === 'B' && resultB ? resultB : result;

  const toggleCompare = () => {
    if (compareEnabled) {
      setEditingTarget('A');
      onChange({ ...input, compareEnabled: false });
    } else {
      const clonedB = input.compareSetup ?? extractBaseScenario(input);
      onChange({
        ...input,
        compareEnabled: true,
        setupALabel: input.setupALabel || 'Setup A (Baseline)',
        setupBLabel: input.setupBLabel || 'Setup B (Mod)',
        compareSetup: clonedB,
      });
      setEditingTarget('B');
    }
  };

  const copyAToB = () => {
    onChange({
      ...input,
      compareEnabled: true,
      compareSetup: extractBaseScenario(input),
    });
  };

  const updateInput = (patch: Partial<PerformanceSimScenario>) => {
    if (editingTarget === 'B' && compareEnabled && input.compareSetup) {
      onChange({
        ...input,
        compareSetup: { ...input.compareSetup, ...patch },
      });
    } else {
      onChange({ ...input, ...patch });
    }
  };

  const updateDrivetrain = (patch: Partial<TransmissionSetupConfig>) => {
    if (editingTarget === 'B' && compareEnabled && input.compareSetup) {
      onChange({
        ...input,
        compareSetup: {
          ...input.compareSetup,
          drivetrain: { ...input.compareSetup.drivetrain, ...patch },
        },
      });
    } else {
      onChange({
        ...input,
        drivetrain: { ...input.drivetrain, ...patch },
      });
    }
  };

  const handleLapResultsChange = useCallback((lapA: LapSimResult, lapB: LapSimResult | null) => {
    setLatestLapResults({ lapA, lapB });
  }, []);

  const renderDeltaBadge = (
    valA: number | null,
    valB: number | null,
    unitSuffix: string,
    lowerIsBetter: boolean,
    digits = 2
  ) => {
    if (!resultB || valA === null || valB === null) return null;
    const diff = valB - valA;
    if (Math.abs(diff) < Math.pow(10, -digits) * 0.5) {
      return (
        <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 text-[10px] font-semibold tabular-nums">
          0{unitSuffix}
        </span>
      );
    }
    const improved = lowerIsBetter ? diff < 0 : diff > 0;
    return (
      <span
        className={`px-1.5 py-0.5 rounded text-[10px] font-bold tabular-nums ${
          improved
            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
            : 'bg-amber-50 text-amber-800 border border-amber-200'
        }`}
        title={`Setup B (${valB.toFixed(digits)}${unitSuffix}) vs Setup A`}
      >
        {diff > 0 ? '+' : ''}
        {diff.toFixed(digits)}
        {unitSuffix}
      </span>
    );
  };

  const handleTirePresetChange = (presetId: TireCompoundPresetId) => {
    if (presetId === 'custom') {
      updateInput({ tireCompoundId: 'custom' });
      return;
    }
    const found = TIRE_COMPOUND_PRESETS.find((p) => p.id === presetId);
    if (!found) return;
    updateInput({
      tireCompoundId: presetId,
      tireMuPeak: found.muPeak,
      tireLoadSensitivity: found.loadSensitivity,
      rollingCoeffCrr: found.rollingCrr,
    });
  };

  const handleAeroPresetChange = (presetId: AeroPresetId) => {
    if (presetId === 'custom') {
      updateInput({ aeroPresetId: 'custom' });
      return;
    }
    const found = AERO_PRESETS.find((p) => p.id === presetId);
    if (!found) return;
    updateInput({
      aeroPresetId: presetId,
      dragCdA: found.dragCdA,
      downforceClA: found.downforceClA,
      aeroFrontPct: found.aeroFrontPct,
    });
  };

  const handleGearboxPresetChange = (presetId: string) => {
    const preset = TRANSMISSION_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    updateDrivetrain({
      presetId: preset.id,
      ratios: [...preset.ratios],
    });
  };

  const fmtSec = (val: number | null, digits = 2) =>
    val === null ? '—' : `${val.toFixed(digits)} s`;

  const fmtSpeedPrimary = (mph: number, kmh: number) =>
    isImperial ? `${mph.toFixed(1)} mph` : `${kmh.toFixed(1)} km/h`;

  const fmtSpeedSecondary = (mph: number, kmh: number) =>
    isImperial ? `${kmh.toFixed(0)} km/h` : `${mph.toFixed(0)} mph`;

  const balanceBadge = (bal: 'understeer' | 'oversteer' | 'neutral') => {
    if (bal === 'understeer') {
      return {
        label: 'Understeer Limit',
        cls: 'bg-sky-50 text-sky-700 border-sky-200',
      };
    }
    if (bal === 'oversteer') {
      return {
        label: 'Oversteer Limit',
        cls: 'bg-amber-50 text-amber-800 border-amber-200',
      };
    }
    return {
      label: 'Neutral Balance',
      cls: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    };
  };

  // =========================================================================
  // Acceleration Chart Geometry
  // =========================================================================
  const accelChart = useMemo(() => {
    const trace = result.accelTrace;
    const W = 720;
    const H = 260;
    const padL = 50;
    const padR = 46;
    const padT = 18;
    const padB = 34;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;

    // Limit visual time span nicely around 1/4 mile or 0-120 mph (min 15 s, max 30 s)
    const targetSpan = Math.max(
      15,
      Math.min(
        30,
        Math.ceil(
          Math.max(
            result.quarterMileTimeSec ? result.quarterMileTimeSec * 1.25 : 16,
            result.zeroTo100MphSec ? result.zeroTo100MphSec * 1.2 : 16
          ) / 5
        ) * 5
      )
    );
    const visiblePts = trace.filter((p) => p.timeSec <= targetSpan + 0.01);
    const maxTime = Math.max(10, targetSpan);
    const maxSpeedDisp = Math.max(
      isImperial ? 110 : 180,
      Math.ceil(
        Math.max(
          isImperial ? result.topSpeedMph : result.topSpeedKmh,
          resultB ? (isImperial ? resultB.topSpeedMph : resultB.topSpeedKmh) : 0
        ) / 20
      ) * 20
    );
    const maxG = Math.max(
      1.0,
      Math.ceil((Math.max(result.peakLaunchG, resultB?.peakLaunchG ?? 0) + 0.15) * 4) / 4
    );

    const xOf = (t: number) => padL + (Math.min(maxTime, Math.max(0, t)) / maxTime) * plotW;
    const ySpeedOf = (spd: number) =>
      padT + plotH - (Math.min(maxSpeedDisp, Math.max(0, spd)) / maxSpeedDisp) * plotH;
    const yGOf = (g: number) =>
      padT + plotH - (Math.min(maxG, Math.max(0, g)) / maxG) * plotH;

    const speedPoints = visiblePts
      .map((p) => {
        const spd = isImperial ? p.speedMph : p.speedKmh;
        return `${xOf(p.timeSec).toFixed(1)},${ySpeedOf(spd).toFixed(1)}`;
      })
      .join(' ');

    const speedPointsB = resultB
      ? resultB.accelTrace
          .filter((p) => p.timeSec <= targetSpan + 0.01)
          .map((p) => {
            const spd = isImperial ? p.speedMph : p.speedKmh;
            return `${xOf(p.timeSec).toFixed(1)},${ySpeedOf(spd).toFixed(1)}`;
          })
          .join(' ')
      : '';

    const gPoints = visiblePts
      .map((p) => `${xOf(p.timeSec).toFixed(1)},${yGOf(Math.max(0, p.accelG)).toFixed(1)}`)
      .join(' ');

    // Find traction-limited time intervals for subtle shading
    const tractionBands: Array<{ x1: number; x2: number }> = [];
    let bandStart: number | null = null;
    for (let i = 0; i < visiblePts.length; i++) {
      const p = visiblePts[i];
      if (p.isTractionLimited && bandStart === null) {
        bandStart = p.timeSec;
      } else if (!p.isTractionLimited && bandStart !== null) {
        tractionBands.push({ x1: xOf(bandStart), x2: xOf(p.timeSec) });
        bandStart = null;
      }
    }
    if (bandStart !== null && visiblePts.length > 0) {
      tractionBands.push({
        x1: xOf(bandStart),
        x2: xOf(visiblePts[visiblePts.length - 1].timeSec),
      });
    }

    // Shift markers
    const shiftTimes = result.gearSplits
      .slice(0, -1)
      .filter((s) => s.endTimeSec > 0 && s.endTimeSec <= maxTime)
      .map((s) => ({ timeSec: s.endTimeSec, toGear: s.gear + 1 }));

    const ref60Disp = isImperial ? 60 : 96.56;
    const ref100Disp = isImperial ? 100 : 160.93;

    return {
      W,
      H,
      padL,
      padR,
      padT,
      padB,
      plotW,
      plotH,
      maxTime,
      maxSpeedDisp,
      maxG,
      visiblePts,
      xOf,
      ySpeedOf,
      yGOf,
      speedPoints,
      speedPointsB,
      gPoints,
      tractionBands,
      shiftTimes,
      ref60Disp,
      ref100Disp,
    };
  }, [result, resultB, isImperial]);

  const hoveredPoint: PerformanceAccelPoint | null =
    hoverIdx !== null && accelChart.visiblePts[hoverIdx]
      ? accelChart.visiblePts[hoverIdx]
      : null;

  // =========================================================================
  // Cornering G vs Speed Chart Geometry
  // =========================================================================
  const cornerChart = useMemo(() => {
    const W = 360;
    const H = 220;
    const padL = 42;
    const padR = 18;
    const padT = 18;
    const padB = 32;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;

    const pts = result.corneringSpeedCurve;
    const ptsB = resultB?.corneringSpeedCurve ?? [];
    const maxSpd = Math.max(
      isImperial ? 100 : 160,
      pts.length > 0
        ? isImperial
          ? pts[pts.length - 1].speedMph
          : pts[pts.length - 1].speedKmh
        : 120,
      ptsB.length > 0
        ? isImperial
          ? ptsB[ptsB.length - 1].speedMph
          : ptsB[ptsB.length - 1].speedKmh
        : 0
    );
    const allG = [...pts.map((p) => p.maxLatG), ...ptsB.map((p) => p.maxLatG), 0.7];
    const minG = Math.max(0, Math.floor((Math.min(...allG) - 0.15) * 5) / 5);
    const maxG = Math.max(
      minG + 0.6,
      Math.ceil(
        (Math.max(
          result.peakCorneringG,
          result.mechCorneringG,
          resultB?.peakCorneringG ?? 0
        ) +
          0.2) *
          5
      ) / 5
    );

    const xOf = (spd: number) => padL + (Math.min(maxSpd, Math.max(0, spd)) / maxSpd) * plotW;
    const yOf = (g: number) =>
      padT + plotH - ((Math.min(maxG, Math.max(minG, g)) - minG) / (maxG - minG)) * plotH;

    const polyline = pts
      .map((p) => `${xOf(isImperial ? p.speedMph : p.speedKmh).toFixed(1)},${yOf(p.maxLatG).toFixed(1)}`)
      .join(' ');
    const polylineB = ptsB
      .map((p) => `${xOf(isImperial ? p.speedMph : p.speedKmh).toFixed(1)},${yOf(p.maxLatG).toFixed(1)}`)
      .join(' ');

    return {
      W,
      H,
      padL,
      padR,
      padT,
      padB,
      plotW,
      plotH,
      maxSpd,
      minG,
      maxG,
      pts,
      xOf,
      yOf,
      polyline,
      polylineB,
    };
  }, [result, resultB, isImperial]);

  // =========================================================================
  // G-G Friction Envelope Geometry
  // =========================================================================
  const ggChart = useMemo(() => {
    const size = 220;
    const cx = size / 2;
    const cy = size / 2;
    const rMax = 84;
    const gScale = Math.max(
      1.5,
      Math.ceil(
        Math.max(
          result.peakLaunchG,
          result.peakBrakingG,
          result.mechCorneringG,
          result.aeroCorneringGAt100Mph,
          resultB?.peakLaunchG ?? 0,
          resultB?.peakBrakingG ?? 0,
          resultB?.mechCorneringG ?? 0
        ) * 4
      ) /
        4 +
        0.25
    );
    const toPx = (g: number) => (g / gScale) * rMax;

    const buildEnvelopePath = (latG: number, accelG: number, brakeG: number) => {
      const steps = 64;
      const coords: string[] = [];
      for (let i = 0; i <= steps; i++) {
        const theta = (i / steps) * Math.PI * 2;
        const gx = Math.cos(theta) * latG;
        const sinT = Math.sin(theta);
        const gy = sinT >= 0 ? sinT * accelG : sinT * brakeG;
        const px = cx + toPx(gx);
        const py = cy - toPx(gy);
        coords.push(`${i === 0 ? 'M' : 'L'}${px.toFixed(1)},${py.toFixed(1)}`);
      }
      return `${coords.join(' ')} Z`;
    };

    const mechPath = buildEnvelopePath(
      result.mechCorneringG,
      result.peakLaunchG,
      result.peakBrakingG
    );
    const aeroPath = buildEnvelopePath(
      result.aeroCorneringGAt100Mph,
      result.peakLaunchG,
      result.peakBrakingG
    );
    const mechPathB = resultB
      ? buildEnvelopePath(resultB.mechCorneringG, resultB.peakLaunchG, resultB.peakBrakingG)
      : '';

    return { size, cx, cy, rMax, gScale, toPx, mechPath, aeroPath, mechPathB };
  }, [result, resultB]);

  const mechBal = balanceBadge(result.corneringBalanceAt50Kmh);
  const minWheelLiftG = Math.min(result.frontWheelLiftG, result.rearWheelLiftG);

  return (
    <div className="min-h-full bg-slate-50/70 pb-10">
      {/* Top Workspace Header */}
      <div className="bg-white border-b border-slate-200 px-4 sm:px-6 py-4">
        <div className="max-w-[1440px] mx-auto flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-slate-900 text-white flex items-center justify-center shrink-0">
              <Gauge className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-lg font-bold text-slate-900 tracking-tight">
                  Vehicle Performance Simulator
                </h1>
                {activeCarName && (
                  <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-slate-100 border border-slate-200 text-xs font-medium text-slate-700">
                    <Car className="w-3.5 h-3.5 text-slate-500" />
                    {activeCarName}
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500">
                First-principles longitudinal ODE &amp; 4-wheel lateral load-transfer estimator (approximate calculated figures)
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {/* View Mode Toggle: Accel & Cornering vs Lap Time & Circuits */}
            <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5 text-xs font-semibold">
              <button
                type="button"
                onClick={() => setViewMode('accel-corner')}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md transition-colors ${
                  viewMode === 'accel-corner'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Gauge className="w-3.5 h-3.5" />
                Accel &amp; Cornering
              </button>
              <button
                type="button"
                onClick={() => setViewMode('lap-sim')}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md transition-colors ${
                  viewMode === 'lap-sim'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Flag className="w-3.5 h-3.5" />
                Lap Time &amp; Circuits
              </button>
            </div>

            <button
              type="button"
              onClick={toggleCompare}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-semibold transition-colors ${
                compareEnabled
                  ? 'bg-violet-600 border-violet-700 text-white shadow-xs'
                  : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              <GitCompare className="w-3.5 h-3.5" />
              {compareEnabled ? 'Comparing A vs B' : 'Compare A vs B'}
            </button>

            {onSyncActiveCar && (
              <button
                type="button"
                onClick={onSyncActiveCar}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition-colors shadow-xs"
              >
                <Zap className="w-3.5 h-3.5" />
                Sync Car &amp; Systems
              </button>
            )}

            <button
              type="button"
              onClick={() =>
                exportPerformanceSimCSV(input, result, unit, {
                  activeCarName,
                  setupALabel,
                  setupBLabel,
                  inputB: compareEnabled ? input.compareSetup : undefined,
                  resB: resultB ?? undefined,
                  lapA: latestLapResults.lapA,
                  lapB: latestLapResults.lapB ?? undefined,
                })
              }
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold"
              title="Export CSV Spec Sheet"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
              CSV
            </button>
            <button
              type="button"
              onClick={() =>
                exportPerformanceSimPDF(input, result, unit, {
                  activeCarName,
                  setupALabel,
                  setupBLabel,
                  inputB: compareEnabled ? input.compareSetup : undefined,
                  resB: resultB ?? undefined,
                  lapA: latestLapResults.lapA,
                  lapB: latestLapResults.lapB ?? undefined,
                })
              }
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold"
              title="Export Printable PDF Spec Sheet"
            >
              <Printer className="w-3.5 h-3.5 text-slate-600" />
              PDF
            </button>

            <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5 text-xs font-semibold">
              <button
                type="button"
                onClick={() => onUnitChange('in')}
                className={`px-2 py-1 rounded-md transition-colors ${
                  isImperial ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                mph
              </button>
              <button
                type="button"
                onClick={() => onUnitChange('mm')}
                className={`px-2 py-1 rounded-md transition-colors ${
                  !isImperial ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                km/h
              </button>
            </div>

            <button
              type="button"
              onClick={onReset}
              className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-colors"
              title="Reset simulator inputs to defaults"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Main Content Container */}
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 pt-5 space-y-5">
        {/* Hero KPI Strip */}
        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3">
          {/* 0-60 mph */}
          <div className="bg-white rounded-xl border border-slate-200 p-3.5 shadow-2xs">
            <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              <span>0–60 mph</span>
              <Timer className="w-3.5 h-3.5 text-blue-600" />
            </div>
            <div className="mt-1.5 flex items-baseline justify-between gap-1">
              <span className="text-2xl font-bold text-slate-900 tabular-nums">
                {fmtSec(result.zeroTo60MphSec)}
              </span>
              {renderDeltaBadge(result.zeroTo60MphSec, resultB?.zeroTo60MphSec ?? null, 's', true)}
            </div>
            <div className="mt-1 text-[11px] text-slate-500 tabular-nums flex items-center justify-between">
              <span>
                {resultB
                  ? `B: ${fmtSec(resultB.zeroTo60MphSec)}`
                  : `0–100 km/h: ${fmtSec(result.zeroTo100KmhSec)}`}
              </span>
              <span>G{result.gearsUsedTo60Mph}</span>
            </div>
          </div>

          {/* 0-100 mph */}
          <div className="bg-white rounded-xl border border-slate-200 p-3.5 shadow-2xs">
            <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              <span>0–100 mph</span>
              <Zap className="w-3.5 h-3.5 text-indigo-600" />
            </div>
            <div className="mt-1.5 flex items-baseline justify-between gap-1">
              <span className="text-2xl font-bold text-slate-900 tabular-nums">
                {fmtSec(result.zeroTo100MphSec)}
              </span>
              {renderDeltaBadge(result.zeroTo100MphSec, resultB?.zeroTo100MphSec ?? null, 's', true)}
            </div>
            <div className="mt-1 text-[11px] text-slate-500 tabular-nums flex items-center justify-between">
              <span>
                {resultB
                  ? `B: ${fmtSec(resultB.zeroTo100MphSec)}`
                  : `60–100: ${fmtSec(result.sixtyTo100MphSec)}`}
              </span>
              <span>G{result.gearsUsedTo100Mph}</span>
            </div>
          </div>

          {/* Top Speed */}
          <div className="bg-white rounded-xl border border-slate-200 p-3.5 shadow-2xs">
            <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              <span>Top Speed (Vmax)</span>
              <Wind className="w-3.5 h-3.5 text-sky-600" />
            </div>
            <div className="mt-1.5 flex items-baseline justify-between gap-1">
              <span className="text-2xl font-bold text-slate-900 tabular-nums">
                {fmtSpeedPrimary(result.topSpeedMph, result.topSpeedKmh)}
              </span>
              {renderDeltaBadge(
                isImperial ? result.topSpeedMph : result.topSpeedKmh,
                resultB ? (isImperial ? resultB.topSpeedMph : resultB.topSpeedKmh) : null,
                '',
                false,
                1
              )}
            </div>
            <div className="mt-1 text-[11px] text-slate-500 tabular-nums flex items-center justify-between gap-1">
              <span>
                {resultB
                  ? `B: ${fmtSpeedPrimary(resultB.topSpeedMph, resultB.topSpeedKmh)}`
                  : fmtSpeedSecondary(result.topSpeedMph, result.topSpeedKmh)}
              </span>
              <span
                className={`px-1.5 py-0.2 rounded text-[10px] font-semibold ${
                  result.topSpeedLimiter === 'gear-redline'
                    ? 'bg-amber-50 text-amber-800 border border-amber-200'
                    : 'bg-sky-50 text-sky-700 border border-sky-200'
                }`}
              >
                {result.topSpeedLimiter === 'gear-redline' ? 'Gear-Lim' : 'Aero-Lim'}
              </span>
            </div>
          </div>

          {/* Max Cornering G */}
          <div className="bg-white rounded-xl border border-slate-200 p-3.5 shadow-2xs">
            <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              <span>Max Cornering G</span>
              <Compass className="w-3.5 h-3.5 text-emerald-600" />
            </div>
            <div className="mt-1.5 flex items-baseline justify-between gap-1">
              <span className="text-2xl font-bold text-slate-900 tabular-nums">
                {result.mechCorneringG.toFixed(2)} G
              </span>
              {renderDeltaBadge(result.mechCorneringG, resultB?.mechCorneringG ?? null, 'g', false)}
            </div>
            <div className="mt-1 text-[11px] text-slate-500 tabular-nums flex items-center justify-between gap-1">
              <span>
                {resultB
                  ? `B: ${resultB.mechCorneringG.toFixed(2)} G`
                  : `@100 mph: ${result.aeroCorneringGAt100Mph.toFixed(2)} G`}
              </span>
              <span className="truncate font-medium text-slate-600">
                {result.corneringBalanceAt50Kmh === 'understeer'
                  ? 'US'
                  : result.corneringBalanceAt50Kmh === 'oversteer'
                  ? 'OS'
                  : 'Neu'}
              </span>
            </div>
          </div>

          {/* 1/4 Mile */}
          <div className="bg-white rounded-xl border border-slate-200 p-3.5 shadow-2xs">
            <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              <span>¼ Mile (402 m)</span>
              <Gauge className="w-3.5 h-3.5 text-violet-600" />
            </div>
            <div className="mt-1.5 flex items-baseline justify-between gap-1">
              <span className="text-2xl font-bold text-slate-900 tabular-nums">
                {fmtSec(result.quarterMileTimeSec)}
              </span>
              {renderDeltaBadge(
                result.quarterMileTimeSec,
                resultB?.quarterMileTimeSec ?? null,
                's',
                true
              )}
            </div>
            <div className="mt-1 text-[11px] text-slate-500 tabular-nums">
              {resultB
                ? `B: ${fmtSec(resultB.quarterMileTimeSec)}`
                : result.quarterMileTrapMph !== null && result.quarterMileTrapKmh !== null
                ? `Trap: ${fmtSpeedPrimary(result.quarterMileTrapMph, result.quarterMileTrapKmh)}`
                : 'Did not finish in 60 s'}
            </div>
          </div>

          {/* 60-0 Braking */}
          <div className="bg-white rounded-xl border border-slate-200 p-3.5 shadow-2xs">
            <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              <span>60–0 mph Brake</span>
              <Sliders className="w-3.5 h-3.5 text-rose-600" />
            </div>
            <div className="mt-1.5 flex items-baseline justify-between gap-1">
              <span className="text-2xl font-bold text-slate-900 tabular-nums">
                {isImperial
                  ? `${result.braking60To0Ft.toFixed(0)} ft`
                  : `${result.braking60To0M.toFixed(1)} m`}
              </span>
              {renderDeltaBadge(
                isImperial ? result.braking60To0Ft : result.braking60To0M,
                resultB ? (isImperial ? resultB.braking60To0Ft : resultB.braking60To0M) : null,
                isImperial ? 'ft' : 'm',
                true,
                1
              )}
            </div>
            <div className="mt-1 text-[11px] text-slate-500 tabular-nums flex items-center justify-between">
              <span>Peak: {result.peakBrakingG.toFixed(2)} G</span>
              <span>{result.braking60To0Sec.toFixed(2)} s</span>
            </div>
          </div>
        </div>

        {/* Two-Column Main Layout */}
        <div className="grid grid-cols-1 xl:grid-cols-[360px_1fr] gap-5 items-start">
          {/* LEFT CONFIGURATION SIDEBAR */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
            {/* Setup A / B Editor Switcher when comparing */}
            {compareEnabled && (
              <div className="p-2.5 bg-violet-50/70 border-b border-violet-200 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="grid grid-cols-2 flex-1 rounded-lg bg-white border border-violet-200 p-0.5 text-xs font-bold">
                    <button
                      type="button"
                      onClick={() => setEditingTarget('A')}
                      className={`py-1 rounded-md transition-colors ${
                        editingTarget === 'A'
                          ? 'bg-blue-600 text-white'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Edit Setup A
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingTarget('B')}
                      className={`py-1 rounded-md transition-colors ${
                        editingTarget === 'B'
                          ? 'bg-violet-600 text-white'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Edit Setup B
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={copyAToB}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-white border border-violet-200 hover:bg-violet-100 text-[11px] font-semibold text-violet-800"
                    title="Copy Setup A parameters into Setup B"
                  >
                    <Copy className="w-3 h-3" />
                    A→B
                  </button>
                </div>
                <input
                  type="text"
                  value={editingTarget === 'B' ? setupBLabel : setupALabel}
                  onChange={(e) =>
                    onChange(
                      editingTarget === 'B'
                        ? { ...input, setupBLabel: e.target.value }
                        : { ...input, setupALabel: e.target.value }
                    )
                  }
                  placeholder="Setup label..."
                  className="w-full rounded border border-violet-200 bg-white px-2 py-1 text-xs font-medium text-slate-800"
                />
              </div>
            )}

            {/* Sidebar Sub-Tabs */}
            <div className="grid grid-cols-3 border-b border-slate-200 bg-slate-50 text-xs font-semibold">
              <button
                type="button"
                onClick={() => setSidebarTab('chassis')}
                className={`py-2.5 px-2 text-center border-b-2 transition-colors ${
                  sidebarTab === 'chassis'
                    ? 'border-blue-600 text-blue-700 bg-white'
                    : 'border-transparent text-slate-600 hover:text-slate-900'
                }`}
              >
                Chassis &amp; Tyres
              </button>
              <button
                type="button"
                onClick={() => setSidebarTab('aero')}
                className={`py-2.5 px-2 text-center border-b-2 transition-colors ${
                  sidebarTab === 'aero'
                    ? 'border-blue-600 text-blue-700 bg-white'
                    : 'border-transparent text-slate-600 hover:text-slate-900'
                }`}
              >
                Aero &amp; Launch
              </button>
              <button
                type="button"
                onClick={() => setSidebarTab('drivetrain')}
                className={`py-2.5 px-2 text-center border-b-2 transition-colors ${
                  sidebarTab === 'drivetrain'
                    ? 'border-blue-600 text-blue-700 bg-white'
                    : 'border-transparent text-slate-600 hover:text-slate-900'
                }`}
              >
                Engine &amp; Gears
              </button>
            </div>

            <div className="p-4 space-y-4">
              {/* Quick Summary Strip inside Sidebar */}
              <div className="rounded-lg bg-slate-50 border border-slate-200 px-3 py-2 flex items-center justify-between text-xs tabular-nums">
                <div>
                  <span className="text-slate-500">
                    {compareEnabled ? `[${editingTarget}] ` : ''}Mass:
                  </span>{' '}
                  <span className="font-bold text-slate-900">{editResult.runningMassKg} kg</span>
                </div>
                <div>
                  <span className="font-bold text-slate-900">
                    {Math.round(editResult.peakEngineHp)} hp
                  </span>{' '}
                  <span className="text-slate-500">
                    ({Math.round(editResult.powerToWeightHpPerTonne)} hp/t)
                  </span>
                </div>
              </div>

              {sidebarTab === 'chassis' && (
                <div className="space-y-4">
                  {/* Mass & Weight Distribution */}
                  <div>
                    <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-2">
                      Mass &amp; Geometry
                    </h3>
                    <div className="grid grid-cols-2 gap-2.5">
                      <label className="block">
                        <span className="text-[11px] font-medium text-slate-600">
                          Vehicle Mass (kg)
                        </span>
                        <input
                          type="number"
                          min={300}
                          max={3500}
                          step={5}
                          value={editInput.vehicleMassKg}
                          onChange={(e) =>
                            updateInput({ vehicleMassKg: Number(e.target.value) || 0 })
                          }
                          className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm font-medium tabular-nums focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                      </label>
                      <label className="block">
                        <span className="text-[11px] font-medium text-slate-600">
                          Driver &amp; Fuel (kg)
                        </span>
                        <input
                          type="number"
                          min={0}
                          max={400}
                          step={5}
                          value={editInput.driverAndFuelMassKg}
                          onChange={(e) =>
                            updateInput({ driverAndFuelMassKg: Number(e.target.value) || 0 })
                          }
                          className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm font-medium tabular-nums focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                      </label>
                      <label className="block">
                        <span className="text-[11px] font-medium text-slate-600">
                          Static Front (%)
                        </span>
                        <input
                          type="number"
                          min={25}
                          max={75}
                          step={1}
                          value={editInput.staticFrontPct}
                          onChange={(e) =>
                            updateInput({ staticFrontPct: Number(e.target.value) || 50 })
                          }
                          className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm font-medium tabular-nums focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                      </label>
                      <label className="block">
                        <span className="text-[11px] font-medium text-slate-600">
                          CG Height (mm)
                        </span>
                        <input
                          type="number"
                          min={200}
                          max={900}
                          step={5}
                          value={editInput.cgHeightMm}
                          onChange={(e) =>
                            updateInput({ cgHeightMm: Number(e.target.value) || 450 })
                          }
                          className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm font-medium tabular-nums focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                      </label>
                      <label className="block">
                        <span className="text-[11px] font-medium text-slate-600">
                          Wheelbase (mm)
                        </span>
                        <input
                          type="number"
                          min={1500}
                          max={4000}
                          step={5}
                          value={editInput.wheelbaseMm}
                          onChange={(e) =>
                            updateInput({ wheelbaseMm: Number(e.target.value) || 2400 })
                          }
                          className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm font-medium tabular-nums focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                      </label>
                      <label className="block">
                        <span className="text-[11px] font-medium text-slate-600">
                          Front / Rear Track (mm)
                        </span>
                        <div className="mt-1 grid grid-cols-2 gap-1.5">
                          <input
                            type="number"
                            min={1000}
                            max={2100}
                            step={5}
                            value={editInput.frontTrackMm}
                            onChange={(e) =>
                              updateInput({ frontTrackMm: Number(e.target.value) || 1400 })
                            }
                            aria-label="Front track mm"
                            className="w-full rounded-lg border border-slate-300 px-2 py-1.5 text-xs font-medium tabular-nums focus:outline-none focus:ring-2 focus:ring-blue-500"
                          />
                          <input
                            type="number"
                            min={1000}
                            max={2100}
                            step={5}
                            value={editInput.rearTrackMm}
                            onChange={(e) =>
                              updateInput({ rearTrackMm: Number(e.target.value) || 1400 })
                            }
                            aria-label="Rear track mm"
                            className="w-full rounded-lg border border-slate-300 px-2 py-1.5 text-xs font-medium tabular-nums focus:outline-none focus:ring-2 focus:ring-blue-500"
                          />
                        </div>
                      </label>
                    </div>
                  </div>

                  {/* Drive & Chassis Balance */}
                  <div className="pt-2 border-t border-slate-100">
                    <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-2">
                      Drive Layout &amp; Chassis Balance
                    </h3>
                    <div className="grid grid-cols-2 gap-2.5">
                      <div>
                        <span className="text-[11px] font-medium text-slate-600">Driven Axle</span>
                        <div className="mt-1 grid grid-cols-3 rounded-lg border border-slate-200 bg-slate-100 p-0.5 text-xs font-semibold">
                          {(['rwd', 'fwd', 'awd'] as CarDriveType[]).map((dt) => (
                            <button
                              key={dt}
                              type="button"
                              onClick={() => updateInput({ driveType: dt })}
                              className={`py-1 rounded uppercase transition-colors ${
                                editInput.driveType === dt
                                  ? 'bg-white text-slate-900 shadow-xs'
                                  : 'text-slate-600 hover:text-slate-900'
                              }`}
                            >
                              {dt}
                            </button>
                          ))}
                        </div>
                      </div>
                      <div>
                        <span className="text-[11px] font-medium text-slate-600">Differential</span>
                        <div className="mt-1 grid grid-cols-2 rounded-lg border border-slate-200 bg-slate-100 p-0.5 text-xs font-semibold">
                          {(['lsd', 'open'] as DiffTypeId[]).map((diff) => (
                            <button
                              key={diff}
                              type="button"
                              onClick={() => updateInput({ diffType: diff })}
                              className={`py-1 rounded uppercase transition-colors ${
                                editInput.diffType === diff
                                  ? 'bg-white text-slate-900 shadow-xs'
                                  : 'text-slate-600 hover:text-slate-900'
                              }`}
                            >
                              {diff}
                            </button>
                          ))}
                        </div>
                      </div>
                      <label className="block">
                        <span className="text-[11px] font-medium text-slate-600">
                          Front Roll Split TLLTD (%)
                        </span>
                        <input
                          type="number"
                          min={25}
                          max={80}
                          step={1}
                          value={editInput.frontRollStiffnessPct}
                          onChange={(e) =>
                            updateInput({ frontRollStiffnessPct: Number(e.target.value) || 55 })
                          }
                          className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm font-medium tabular-nums focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                      </label>
                      <label className="block">
                        <span className="text-[11px] font-medium text-slate-600">
                          Front Brake Bias (%)
                        </span>
                        <input
                          type="number"
                          min={45}
                          max={85}
                          step={1}
                          value={editInput.frontBrakeBiasPct}
                          onChange={(e) =>
                            updateInput({ frontBrakeBiasPct: Number(e.target.value) || 68 })
                          }
                          className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm font-medium tabular-nums focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                      </label>
                    </div>
                  </div>

                  {/* Tyre Compound & Grip Model */}
                  <div className="pt-2 border-t border-slate-100">
                    <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-2">
                      Tyre Grip &amp; Surface Model
                    </h3>
                    <label className="block mb-2.5">
                      <span className="text-[11px] font-medium text-slate-600">
                        Compound / Surface Preset
                      </span>
                      <select
                        value={editInput.tireCompoundId}
                        onChange={(e) =>
                          handleTirePresetChange(e.target.value as TireCompoundPresetId)
                        }
                        className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                      >
                        {TIRE_COMPOUND_PRESETS.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.label} (μ={p.muPeak.toFixed(2)})
                          </option>
                        ))}
                        <option value="custom">Custom Grip Parameters</option>
                      </select>
                    </label>
                    <div className="grid grid-cols-3 gap-2">
                      <label className="block">
                        <span className="text-[11px] font-medium text-slate-600">Peak μ</span>
                        <input
                          type="number"
                          min={0.4}
                          max={2.2}
                          step={0.02}
                          value={editInput.tireMuPeak}
                          onChange={(e) =>
                            updateInput({
                              tireCompoundId: 'custom',
                              tireMuPeak: Number(e.target.value) || 1.0,
                            })
                          }
                          className="mt-1 w-full rounded-lg border border-slate-300 px-2 py-1.5 text-xs font-semibold tabular-nums focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                      </label>
                      <label className="block">
                        <span className="text-[11px] font-medium text-slate-600">Load Sens k_μ</span>
                        <input
                          type="number"
                          min={0}
                          max={0.28}
                          step={0.01}
                          value={editInput.tireLoadSensitivity}
                          onChange={(e) =>
                            updateInput({
                              tireCompoundId: 'custom',
                              tireLoadSensitivity: Number(e.target.value) || 0,
                            })
                          }
                          className="mt-1 w-full rounded-lg border border-slate-300 px-2 py-1.5 text-xs font-semibold tabular-nums focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                      </label>
                      <label className="block">
                        <span className="text-[11px] font-medium text-slate-600">Rolling C_rr</span>
                        <input
                          type="number"
                          min={0.006}
                          max={0.05}
                          step={0.001}
                          value={editInput.rollingCoeffCrr}
                          onChange={(e) =>
                            updateInput({
                              tireCompoundId: 'custom',
                              rollingCoeffCrr: Number(e.target.value) || 0.015,
                            })
                          }
                          className="mt-1 w-full rounded-lg border border-slate-300 px-2 py-1.5 text-xs font-semibold tabular-nums focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                      </label>
                    </div>
                  </div>
                </div>
              )}

              {sidebarTab === 'aero' && (
                <div className="space-y-4">
                  {/* Aerodynamics */}
                  <div>
                    <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-2">
                      Aerodynamics &amp; Atmosphere
                    </h3>
                    <label className="block mb-2.5">
                      <span className="text-[11px] font-medium text-slate-600">
                        Body / Aero Package Preset
                      </span>
                      <select
                        value={editInput.aeroPresetId}
                        onChange={(e) => handleAeroPresetChange(e.target.value as AeroPresetId)}
                        className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                      >
                        {AERO_PRESETS.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.label} (CdA {p.dragCdA.toFixed(2)})
                          </option>
                        ))}
                        <option value="custom">Custom Aero Figures</option>
                      </select>
                    </label>
                    <div className="grid grid-cols-2 gap-2.5">
                      <label className="block">
                        <span className="text-[11px] font-medium text-slate-600">
                          Drag Area CdA (m²)
                        </span>
                        <input
                          type="number"
                          min={0.2}
                          max={2.2}
                          step={0.02}
                          value={editInput.dragCdA}
                          onChange={(e) =>
                            updateInput({
                              aeroPresetId: 'custom',
                              dragCdA: Number(e.target.value) || 0.7,
                            })
                          }
                          className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm font-medium tabular-nums focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                      </label>
                      <label className="block">
                        <span className="text-[11px] font-medium text-slate-600">
                          Downforce ClA (m²)
                        </span>
                        <input
                          type="number"
                          min={-0.4}
                          max={3.0}
                          step={0.02}
                          value={editInput.downforceClA}
                          onChange={(e) =>
                            updateInput({
                              aeroPresetId: 'custom',
                              downforceClA: Number(e.target.value) || 0,
                            })
                          }
                          className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm font-medium tabular-nums focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                        <span className="text-[10px] text-slate-400">
                          + downforce / − lift ({editResult.aeroDownforceAt100MphKg >= 0 ? '+' : ''}
                          {editResult.aeroDownforceAt100MphKg.toFixed(0)} kg @ 100 mph)
                        </span>
                      </label>
                      <label className="block">
                        <span className="text-[11px] font-medium text-slate-600">
                          Aero Front Balance (%)
                        </span>
                        <input
                          type="number"
                          min={15}
                          max={85}
                          step={1}
                          value={editInput.aeroFrontPct}
                          onChange={(e) =>
                            updateInput({
                              aeroPresetId: 'custom',
                              aeroFrontPct: Number(e.target.value) || 40,
                            })
                          }
                          className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm font-medium tabular-nums focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                      </label>
                      <label className="block">
                        <span className="text-[11px] font-medium text-slate-600">
                          Air Density ρ (kg/m³)
                        </span>
                        <input
                          type="number"
                          min={0.9}
                          max={1.4}
                          step={0.005}
                          value={editInput.airDensityKgM3}
                          onChange={(e) =>
                            updateInput({ airDensityKgM3: Number(e.target.value) || 1.225 })
                          }
                          className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm font-medium tabular-nums focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                      </label>
                    </div>
                  </div>

                  {/* Launch & Shifting */}
                  <div className="pt-2 border-t border-slate-100">
                    <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-2">
                      Launch, Shifting &amp; Rotational Inertia
                    </h3>
                    <div className="flex flex-wrap gap-1.5 mb-2.5">
                      {SHIFT_PRESETS.map((sp) => (
                        <button
                          key={sp.label}
                          type="button"
                          onClick={() => updateInput({ shiftTimeSec: sp.sec })}
                          className={`px-2 py-1 rounded text-[11px] font-semibold border transition-colors ${
                            Math.abs(editInput.shiftTimeSec - sp.sec) < 0.005
                              ? 'bg-blue-50 border-blue-300 text-blue-700'
                              : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                          }`}
                        >
                          {sp.label}
                        </button>
                      ))}
                    </div>
                    <div className="grid grid-cols-2 gap-2.5">
                      <label className="block">
                        <span className="text-[11px] font-medium text-slate-600">
                          Shift Cut Time (s)
                        </span>
                        <input
                          type="number"
                          min={0.03}
                          max={0.8}
                          step={0.02}
                          value={editInput.shiftTimeSec}
                          onChange={(e) =>
                            updateInput({ shiftTimeSec: Number(e.target.value) || 0.22 })
                          }
                          className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm font-medium tabular-nums focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                      </label>
                      <label className="block">
                        <span className="text-[11px] font-medium text-slate-600">
                          Launch Clutch RPM
                        </span>
                        <input
                          type="number"
                          min={1800}
                          max={Math.max(2500, editInput.drivetrain.redlineRpm - 400)}
                          step={100}
                          value={editInput.launchRpm}
                          onChange={(e) =>
                            updateInput({ launchRpm: Number(e.target.value) || 4000 })
                          }
                          className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm font-medium tabular-nums focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                      </label>
                      <label className="block">
                        <span className="text-[11px] font-medium text-slate-600">
                          Wheel Inertia (%)
                        </span>
                        <input
                          type="number"
                          min={0}
                          max={12}
                          step={0.5}
                          value={editInput.wheelInertiaFactorPct}
                          onChange={(e) =>
                            updateInput({ wheelInertiaFactorPct: Number(e.target.value) || 0 })
                          }
                          className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm font-medium tabular-nums focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                      </label>
                      <label className="block">
                        <span className="text-[11px] font-medium text-slate-600">
                          Flywheel/Eng I_e (kg·m²)
                        </span>
                        <input
                          type="number"
                          min={0.04}
                          max={0.8}
                          step={0.02}
                          value={editInput.engineInertiaKgM2}
                          onChange={(e) =>
                            updateInput({ engineInertiaKgM2: Number(e.target.value) || 0.18 })
                          }
                          className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm font-medium tabular-nums focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                      </label>
                    </div>
                  </div>
                </div>
              )}

              {sidebarTab === 'drivetrain' && (
                <div className="space-y-4">
                  {/* Engine Curve */}
                  <div>
                    <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-2">
                      Engine Output (What-If Override)
                    </h3>
                    <label className="block mb-2.5">
                      <span className="text-[11px] font-medium text-slate-600">
                        Torque Curve Profile
                      </span>
                      <select
                        value={editInput.drivetrain.torqueShapeId}
                        onChange={(e) =>
                          updateDrivetrain({
                            torqueShapeId: e.target.value as TorqueCurveShapeId,
                          })
                        }
                        className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                      >
                        {(
                          Object.entries(TORQUE_CURVE_PRESETS) as Array<
                            [Exclude<TorqueCurveShapeId, 'custom-points'>, { label: string }]
                          >
                        ).map(([id, tc]) => (
                          <option key={id} value={id}>
                            {tc.label}
                          </option>
                        ))}
                        {editInput.drivetrain.torqueShapeId === 'custom-points' && (
                          <option value="custom-points">Custom Dyno Points (from Transmission)</option>
                        )}
                      </select>
                    </label>
                    <div className="grid grid-cols-2 gap-2.5">
                      <label className="block">
                        <span className="text-[11px] font-medium text-slate-600">
                          Peak Torque (Nm)
                        </span>
                        <input
                          type="number"
                          min={60}
                          max={1500}
                          step={5}
                          value={editInput.drivetrain.peakTorqueNm}
                          onChange={(e) =>
                            updateDrivetrain({ peakTorqueNm: Number(e.target.value) || 200 })
                          }
                          className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm font-medium tabular-nums focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                      </label>
                      <label className="block">
                        <span className="text-[11px] font-medium text-slate-600">
                          Redline RPM
                        </span>
                        <input
                          type="number"
                          min={3500}
                          max={12000}
                          step={100}
                          value={editInput.drivetrain.redlineRpm}
                          onChange={(e) =>
                            updateDrivetrain({ redlineRpm: Number(e.target.value) || 7500 })
                          }
                          className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm font-medium tabular-nums focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                      </label>
                      <label className="block">
                        <span className="text-[11px] font-medium text-slate-600">
                          Shift RPM
                        </span>
                        <input
                          type="number"
                          min={3000}
                          max={12000}
                          step={100}
                          value={editInput.drivetrain.shiftRpm}
                          onChange={(e) =>
                            updateDrivetrain({
                              shiftRpm: Number(e.target.value) || 7200,
                              useOptimalShiftPoints: false,
                            })
                          }
                          className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm font-medium tabular-nums focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                      </label>
                      <label className="block">
                        <span className="text-[11px] font-medium text-slate-600">
                          Drivetrain Loss (%)
                        </span>
                        <input
                          type="number"
                          min={4}
                          max={30}
                          step={1}
                          value={editInput.drivetrain.drivetrainLossPct}
                          onChange={(e) =>
                            updateDrivetrain({ drivetrainLossPct: Number(e.target.value) || 12 })
                          }
                          className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm font-medium tabular-nums focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                      </label>
                    </div>
                  </div>

                  {/* Gearbox & Final Drive */}
                  <div className="pt-2 border-t border-slate-100">
                    <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-2">
                      Gearbox, Diff &amp; Driven Tyre
                    </h3>
                    <label className="block mb-2.5">
                      <span className="text-[11px] font-medium text-slate-600">
                        Gearbox Preset
                      </span>
                      <select
                        value={editInput.drivetrain.presetId}
                        onChange={(e) => handleGearboxPresetChange(e.target.value)}
                        className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                      >
                        {TRANSMISSION_PRESETS.map((gb) => (
                          <option key={gb.id} value={gb.id}>
                            {gb.name} ({gb.ratios.length}-spd)
                          </option>
                        ))}
                      </select>
                    </label>

                    <div className="mb-2.5">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-medium text-slate-600">
                          Final Drive Ratio
                        </span>
                        <input
                          type="number"
                          min={2.2}
                          max={6.5}
                          step={0.05}
                          value={editInput.drivetrain.finalDrive}
                          onChange={(e) =>
                            updateDrivetrain({ finalDrive: Number(e.target.value) || 4.11 })
                          }
                          className="w-20 rounded border border-slate-300 px-2 py-0.5 text-xs font-semibold text-right tabular-nums"
                        />
                      </div>
                      <div className="mt-1.5 flex flex-wrap gap-1">
                        {COMMON_DIFF_RATIOS.slice(0, 8).map((ratioVal) => (
                          <button
                            key={ratioVal}
                            type="button"
                            onClick={() => updateDrivetrain({ finalDrive: ratioVal })}
                            className={`px-2 py-0.5 rounded text-[11px] font-semibold tabular-nums border ${
                              Math.abs(editInput.drivetrain.finalDrive - ratioVal) < 0.02
                                ? 'bg-blue-50 border-blue-300 text-blue-700'
                                : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                            }`}
                          >
                            {ratioVal.toFixed(2)}
                          </button>
                        ))}
                      </div>
                    </div>

                    <label className="block">
                      <span className="text-[11px] font-medium text-slate-600">
                        Driven Tyre Size (r_w = {(editResult.loadedRollingRadiusM * 1000).toFixed(0)} mm)
                      </span>
                      <select
                        value={`${editInput.drivetrain.tireWidthMm}/${editInput.drivetrain.tireAspectPct}R${editInput.drivetrain.rimDiaIn}`}
                        onChange={(e) => {
                          const found = COMMON_TIRE_PRESETS.find(
                            (tp) => `${tp.w}/${tp.a}R${tp.r}` === e.target.value
                          );
                          if (found) {
                            updateDrivetrain({
                              tireWidthMm: found.w,
                              tireAspectPct: found.a,
                              rimDiaIn: found.r,
                            });
                          }
                        }}
                        className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                      >
                        {COMMON_TIRE_PRESETS.map((tp) => (
                          <option key={tp.label} value={`${tp.w}/${tp.a}R${tp.r}`}>
                            {tp.label}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* RIGHT ANALYTICS & CHARTS COLUMN */}
          <div className="space-y-5 min-w-0">
            {viewMode === 'lap-sim' ? (
              <LapTimePanel
                unit={unit}
                inputA={input}
                inputB={compareEnabled ? input.compareSetup ?? null : null}
                setupALabel={setupALabel}
                setupBLabel={setupBLabel}
                activeTrack={activeTrack}
                onTrackChange={setActiveTrack}
                onLapResultsChange={handleLapResultsChange}
              />
            ) : (
            <>
            {/* Acceleration & Longitudinal G vs Time Chart */}
            <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <div>
                  <h2 className="text-sm font-bold text-slate-900">
                    Acceleration Profile (Speed &amp; Longitudinal G vs Time)
                  </h2>
                  <p className="text-xs text-slate-500">
                    RK2 integration (dt = 0.01 s) with clutch launch, traction limit, upshift torque cuts &amp; rotational inertia
                  </p>
                </div>
                <div className="flex items-center gap-3 text-[11px] font-medium text-slate-600">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-3 h-0.5 bg-blue-600 inline-block" /> Speed ({spdLabel})
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-3 h-0.5 bg-emerald-600 inline-block" /> Accel (G)
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-xs bg-amber-200/80 border border-amber-300 inline-block" /> Traction-Limited
                  </span>
                </div>
              </div>

              {/* Hover Readout Strip */}
              <div className="mb-2 min-h-[28px] rounded-lg bg-slate-50 border border-slate-200 px-3 py-1 flex flex-wrap items-center justify-between gap-2 text-xs tabular-nums">
                {hoveredPoint ? (
                  <>
                    <div className="flex items-center gap-3 flex-wrap">
                      <span className="font-bold text-slate-900">
                        t = {hoveredPoint.timeSec.toFixed(2)} s
                      </span>
                      <span className="text-blue-700 font-semibold">
                        {fmtSpeedPrimary(hoveredPoint.speedMph, hoveredPoint.speedKmh)}
                      </span>
                      <span className="text-emerald-700 font-semibold">
                        {hoveredPoint.accelG.toFixed(2)} G
                      </span>
                      <span className="text-slate-600">
                        Gear {hoveredPoint.gear} · {hoveredPoint.rpm.toLocaleString()} RPM
                      </span>
                      <span className="text-slate-500">
                        {hoveredPoint.distanceM.toFixed(0)} m
                      </span>
                    </div>
                    <div>
                      {hoveredPoint.isShifting ? (
                        <span className="px-1.5 py-0.5 rounded bg-slate-200 text-slate-700 text-[10px] font-bold uppercase">
                          Shifting
                        </span>
                      ) : hoveredPoint.isTractionLimited ? (
                        <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 text-[10px] font-bold uppercase">
                          Traction Limited
                        </span>
                      ) : (
                        <span className="px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 text-[10px] font-bold uppercase">
                          Power Limited
                        </span>
                      )}
                    </div>
                  </>
                ) : (
                  <div className="flex items-center justify-between w-full text-slate-500">
                    <span>Hover chart to inspect instantaneous speed, G-force, RPM &amp; gear</span>
                    <span className="text-slate-600 font-medium">
                      Peak Launch: {result.peakLaunchG.toFixed(2)} G · ⅛ mi:{' '}
                      {fmtSec(result.eighthMileTimeSec)} · 1 km: {fmtSec(result.oneKmTimeSec)}
                    </span>
                  </div>
                )}
              </div>

              <div className="w-full overflow-x-auto">
                <svg
                  viewBox={`0 0 ${accelChart.W} ${accelChart.H}`}
                  className="w-full h-auto min-w-[540px] select-none"
                  onMouseLeave={() => setHoverIdx(null)}
                  onMouseMove={(e) => {
                    const rect = e.currentTarget.getBoundingClientRect();
                    const relX = ((e.clientX - rect.left) / rect.width) * accelChart.W;
                    const tHover =
                      ((relX - accelChart.padL) / accelChart.plotW) * accelChart.maxTime;
                    if (tHover < 0 || tHover > accelChart.maxTime) {
                      setHoverIdx(null);
                      return;
                    }
                    let bestIdx = 0;
                    let bestDiff = Infinity;
                    for (let i = 0; i < accelChart.visiblePts.length; i++) {
                      const d = Math.abs(accelChart.visiblePts[i].timeSec - tHover);
                      if (d < bestDiff) {
                        bestDiff = d;
                        bestIdx = i;
                      }
                    }
                    setHoverIdx(bestIdx);
                  }}
                >
                  {/* Gridlines */}
                  {[0, 0.25, 0.5, 0.75, 1].map((frac) => {
                    const y = accelChart.padT + accelChart.plotH * (1 - frac);
                    const spdVal = accelChart.maxSpeedDisp * frac;
                    const gVal = accelChart.maxG * frac;
                    return (
                      <g key={frac}>
                        <line
                          x1={accelChart.padL}
                          y1={y}
                          x2={accelChart.W - accelChart.padR}
                          y2={y}
                          stroke="#e2e8f0"
                          strokeWidth="1"
                        />
                        <text
                          x={accelChart.padL - 8}
                          y={y + 3.5}
                          textAnchor="end"
                          className="fill-slate-500 text-[10px] tabular-nums"
                        >
                          {Math.round(spdVal)}
                        </text>
                        <text
                          x={accelChart.W - accelChart.padR + 8}
                          y={y + 3.5}
                          textAnchor="start"
                          className="fill-emerald-600 text-[10px] tabular-nums"
                        >
                          {gVal.toFixed(2)}g
                        </text>
                      </g>
                    );
                  })}

                  {/* X-axis ticks */}
                  {Array.from({ length: 7 }).map((_, idx) => {
                    const tTick = (accelChart.maxTime * idx) / 6;
                    const x = accelChart.xOf(tTick);
                    return (
                      <g key={idx}>
                        <line
                          x1={x}
                          y1={accelChart.padT}
                          x2={x}
                          y2={accelChart.padT + accelChart.plotH}
                          stroke="#f1f5f9"
                          strokeWidth="1"
                        />
                        <text
                          x={x}
                          y={accelChart.H - 10}
                          textAnchor="middle"
                          className="fill-slate-500 text-[10px] tabular-nums"
                        >
                          {tTick.toFixed(0)}s
                        </text>
                      </g>
                    );
                  })}

                  {/* Traction-limited shading */}
                  {accelChart.tractionBands.map((b, i) => (
                    <rect
                      key={i}
                      x={b.x1}
                      y={accelChart.padT}
                      width={Math.max(2, b.x2 - b.x1)}
                      height={accelChart.plotH}
                      fill="#fef3c7"
                      opacity={0.7}
                    />
                  ))}

                  {/* 60 mph & 100 mph reference lines */}
                  {accelChart.ref60Disp <= accelChart.maxSpeedDisp && (
                    <g>
                      <line
                        x1={accelChart.padL}
                        y1={accelChart.ySpeedOf(accelChart.ref60Disp)}
                        x2={accelChart.W - accelChart.padR}
                        y2={accelChart.ySpeedOf(accelChart.ref60Disp)}
                        stroke="#94a3b8"
                        strokeWidth="1"
                        strokeDasharray="4 4"
                      />
                      <text
                        x={accelChart.W - accelChart.padR - 4}
                        y={accelChart.ySpeedOf(accelChart.ref60Disp) - 4}
                        textAnchor="end"
                        className="fill-slate-500 text-[9px] font-semibold"
                      >
                        60 mph
                      </text>
                    </g>
                  )}
                  {accelChart.ref100Disp <= accelChart.maxSpeedDisp && (
                    <g>
                      <line
                        x1={accelChart.padL}
                        y1={accelChart.ySpeedOf(accelChart.ref100Disp)}
                        x2={accelChart.W - accelChart.padR}
                        y2={accelChart.ySpeedOf(accelChart.ref100Disp)}
                        stroke="#94a3b8"
                        strokeWidth="1"
                        strokeDasharray="4 4"
                      />
                      <text
                        x={accelChart.W - accelChart.padR - 4}
                        y={accelChart.ySpeedOf(accelChart.ref100Disp) - 4}
                        textAnchor="end"
                        className="fill-slate-500 text-[9px] font-semibold"
                      >
                        100 mph
                      </text>
                    </g>
                  )}

                  {/* Gear shift vertical lines */}
                  {accelChart.shiftTimes.map((st, idx) => (
                    <g key={idx}>
                      <line
                        x1={accelChart.xOf(st.timeSec)}
                        y1={accelChart.padT}
                        x2={accelChart.xOf(st.timeSec)}
                        y2={accelChart.padT + accelChart.plotH}
                        stroke="#cbd5e1"
                        strokeWidth="1"
                        strokeDasharray="2 3"
                      />
                      <text
                        x={accelChart.xOf(st.timeSec) + 2}
                        y={accelChart.padT + 10}
                        className="fill-slate-400 text-[9px] font-semibold"
                      >
                        G{st.toGear}
                      </text>
                    </g>
                  ))}

                  {/* Longitudinal G curve */}
                  <polyline
                    fill="none"
                    stroke="#059669"
                    strokeWidth="1.75"
                    strokeLinejoin="round"
                    points={accelChart.gPoints}
                    opacity={0.85}
                  />

                  {/* Setup B Speed curve overlay */}
                  {resultB && accelChart.speedPointsB && (
                    <polyline
                      fill="none"
                      stroke="#7c3aed"
                      strokeWidth="2"
                      strokeDasharray="5 3"
                      strokeLinejoin="round"
                      points={accelChart.speedPointsB}
                    />
                  )}

                  {/* Speed curve */}
                  <polyline
                    fill="none"
                    stroke="#2563eb"
                    strokeWidth="2.5"
                    strokeLinejoin="round"
                    points={accelChart.speedPoints}
                  />

                  {/* 0-60 and 0-100 milestone dots */}
                  {result.zeroTo60MphSec !== null &&
                    result.zeroTo60MphSec <= accelChart.maxTime && (
                      <circle
                        cx={accelChart.xOf(result.zeroTo60MphSec)}
                        cy={accelChart.ySpeedOf(accelChart.ref60Disp)}
                        r={4}
                        fill="#2563eb"
                        stroke="#ffffff"
                        strokeWidth="1.5"
                      />
                    )}
                  {result.zeroTo100MphSec !== null &&
                    result.zeroTo100MphSec <= accelChart.maxTime && (
                      <circle
                        cx={accelChart.xOf(result.zeroTo100MphSec)}
                        cy={accelChart.ySpeedOf(accelChart.ref100Disp)}
                        r={4}
                        fill="#4f46e5"
                        stroke="#ffffff"
                        strokeWidth="1.5"
                      />
                    )}

                  {/* Hover Crosshair */}
                  {hoveredPoint && (
                    <g>
                      <line
                        x1={accelChart.xOf(hoveredPoint.timeSec)}
                        y1={accelChart.padT}
                        x2={accelChart.xOf(hoveredPoint.timeSec)}
                        y2={accelChart.padT + accelChart.plotH}
                        stroke="#334155"
                        strokeWidth="1"
                        strokeDasharray="3 2"
                      />
                      <circle
                        cx={accelChart.xOf(hoveredPoint.timeSec)}
                        cy={accelChart.ySpeedOf(
                          isImperial ? hoveredPoint.speedMph : hoveredPoint.speedKmh
                        )}
                        r={4.5}
                        fill="#2563eb"
                        stroke="#ffffff"
                        strokeWidth="1.5"
                      />
                      <circle
                        cx={accelChart.xOf(hoveredPoint.timeSec)}
                        cy={accelChart.yGOf(Math.max(0, hoveredPoint.accelG))}
                        r={3.5}
                        fill="#059669"
                        stroke="#ffffff"
                        strokeWidth="1.5"
                      />
                    </g>
                  )}

                  {/* Axis unit labels */}
                  <text
                    x={accelChart.padL}
                    y={11}
                    className="fill-blue-700 text-[10px] font-semibold"
                  >
                    Speed ({spdLabel})
                  </text>
                  <text
                    x={accelChart.W - accelChart.padR}
                    y={11}
                    textAnchor="end"
                    className="fill-emerald-700 text-[10px] font-semibold"
                  >
                    Longitudinal G
                  </text>
                </svg>
              </div>
            </div>

            {/* Dual Charts: Cornering G vs Speed + G-G Friction Envelope */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              {/* Cornering G vs Speed */}
              <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs">
                <div className="flex items-start justify-between gap-2 mb-2">
                  <div>
                    <h2 className="text-sm font-bold text-slate-900">
                      Cornering G vs Speed
                    </h2>
                    <p className="text-xs text-slate-500">
                      Steady-state 4-wheel load transfer + aero ClA effect
                    </p>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded border text-[11px] font-semibold ${mechBal.cls}`}
                  >
                    {mechBal.label}
                  </span>
                </div>

                <svg
                  viewBox={`0 0 ${cornerChart.W} ${cornerChart.H}`}
                  className="w-full h-auto select-none"
                >
                  {[0, 0.25, 0.5, 0.75, 1].map((f) => {
                    const gVal = cornerChart.minG + (cornerChart.maxG - cornerChart.minG) * f;
                    const y = cornerChart.yOf(gVal);
                    return (
                      <g key={f}>
                        <line
                          x1={cornerChart.padL}
                          y1={y}
                          x2={cornerChart.W - cornerChart.padR}
                          y2={y}
                          stroke="#e2e8f0"
                          strokeWidth="1"
                        />
                        <text
                          x={cornerChart.padL - 6}
                          y={y + 3.5}
                          textAnchor="end"
                          className="fill-slate-500 text-[10px] tabular-nums"
                        >
                          {gVal.toFixed(2)}g
                        </text>
                      </g>
                    );
                  })}

                  {[0, 0.25, 0.5, 0.75, 1].map((f) => {
                    const spd = cornerChart.maxSpd * f;
                    const x = cornerChart.xOf(spd);
                    return (
                      <text
                        key={f}
                        x={x}
                        y={cornerChart.H - 8}
                        textAnchor="middle"
                        className="fill-slate-500 text-[10px] tabular-nums"
                      >
                        {Math.round(spd)} {spdLabel}
                      </text>
                    );
                  })}

                  {/* Inside-wheel lift reference line if visible */}
                  {minWheelLiftG >= cornerChart.minG && minWheelLiftG <= cornerChart.maxG && (
                    <g>
                      <line
                        x1={cornerChart.padL}
                        y1={cornerChart.yOf(minWheelLiftG)}
                        x2={cornerChart.W - cornerChart.padR}
                        y2={cornerChart.yOf(minWheelLiftG)}
                        stroke="#f59e0b"
                        strokeWidth="1.25"
                        strokeDasharray="4 3"
                      />
                      <text
                        x={cornerChart.W - cornerChart.padR - 4}
                        y={cornerChart.yOf(minWheelLiftG) - 4}
                        textAnchor="end"
                        className="fill-amber-700 text-[9px] font-semibold"
                      >
                        Wheel Lift ({minWheelLiftG.toFixed(2)}g)
                      </text>
                    </g>
                  )}

                  {resultB && cornerChart.polylineB && (
                    <polyline
                      fill="none"
                      stroke="#7c3aed"
                      strokeWidth="1.85"
                      strokeDasharray="5 3"
                      strokeLinejoin="round"
                      points={cornerChart.polylineB}
                    />
                  )}

                  <polyline
                    fill="none"
                    stroke="#0d9488"
                    strokeWidth="2.25"
                    strokeLinejoin="round"
                    points={cornerChart.polyline}
                  />

                  {cornerChart.pts
                    .filter((_, idx) => idx % 3 === 0)
                    .map((p, idx) => {
                      const fill =
                        p.limitingAxle === 'front'
                          ? '#0284c7'
                          : p.limitingAxle === 'rear'
                          ? '#d97706'
                          : '#059669';
                      return (
                        <circle
                          key={idx}
                          cx={cornerChart.xOf(isImperial ? p.speedMph : p.speedKmh)}
                          cy={cornerChart.yOf(p.maxLatG)}
                          r={3}
                          fill={fill}
                          stroke="#ffffff"
                          strokeWidth="1"
                        />
                      );
                    })}
                </svg>

                <div className="mt-2 pt-2 border-t border-slate-100 grid grid-cols-3 gap-2 text-[11px] tabular-nums">
                  <div>
                    <div className="text-slate-500">SSF Rollover</div>
                    <div className="font-bold text-slate-900">
                      {result.staticStabilityFactorG.toFixed(2)} G
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-500">Front Lift G</div>
                    <div className="font-bold text-slate-900">
                      {result.frontWheelLiftG.toFixed(2)} G
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-500">Rear Lift G</div>
                    <div className="font-bold text-slate-900">
                      {result.rearWheelLiftG.toFixed(2)} G
                    </div>
                  </div>
                </div>
              </div>

              {/* G-G Friction Envelope */}
              <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs">
                <div className="flex items-start justify-between gap-2 mb-2">
                  <div>
                    <h2 className="text-sm font-bold text-slate-900">
                      G-G Traction Envelope
                    </h2>
                    <p className="text-xs text-slate-500">
                      Combined acceleration, braking &amp; lateral grip capability
                    </p>
                  </div>
                  <div className="text-[10px] text-slate-500 text-right">
                    <div>Solid: Mechanical</div>
                    <div>Dashed: 100 mph Aero</div>
                  </div>
                </div>

                <div className="flex items-center justify-center">
                  <svg
                    viewBox={`0 0 ${ggChart.size} ${ggChart.size}`}
                    className="w-[220px] h-[220px] select-none"
                  >
                    {/* Concentric G rings */}
                    {[0.5, 1.0, 1.5, 2.0]
                      .filter((g) => g <= ggChart.gScale + 0.01)
                      .map((g) => (
                        <g key={g}>
                          <circle
                            cx={ggChart.cx}
                            cy={ggChart.cy}
                            r={ggChart.toPx(g)}
                            fill="none"
                            stroke="#e2e8f0"
                            strokeWidth="1"
                          />
                          <text
                            x={ggChart.cx + 3}
                            y={ggChart.cy - ggChart.toPx(g) + 9}
                            className="fill-slate-400 text-[8.5px] tabular-nums"
                          >
                            {g.toFixed(1)}g
                          </text>
                        </g>
                      ))}

                    {/* Axes */}
                    <line
                      x1={ggChart.cx - ggChart.rMax - 8}
                      y1={ggChart.cy}
                      x2={ggChart.cx + ggChart.rMax + 8}
                      y2={ggChart.cy}
                      stroke="#cbd5e1"
                      strokeWidth="1"
                    />
                    <line
                      x1={ggChart.cx}
                      y1={ggChart.cy - ggChart.rMax - 8}
                      x2={ggChart.cx}
                      y2={ggChart.cy + ggChart.rMax + 8}
                      stroke="#cbd5e1"
                      strokeWidth="1"
                    />

                    {/* 100 mph Aero Envelope */}
                    <path
                      d={ggChart.aeroPath}
                      fill="#0ea5e9"
                      fillOpacity={0.08}
                      stroke="#0284c7"
                      strokeWidth="1.5"
                      strokeDasharray="4 3"
                    />

                    {/* Mechanical Envelope */}
                    <path
                      d={ggChart.mechPath}
                      fill="#10b981"
                      fillOpacity={0.14}
                      stroke="#059669"
                      strokeWidth="2"
                    />

                    {/* Setup B Mechanical Envelope Overlay */}
                    {resultB && ggChart.mechPathB && (
                      <path
                        d={ggChart.mechPathB}
                        fill="#7c3aed"
                        fillOpacity={0.07}
                        stroke="#7c3aed"
                        strokeWidth="1.75"
                        strokeDasharray="4 3"
                      />
                    )}

                    {/* Axis Titles */}
                    <text
                      x={ggChart.cx}
                      y={11}
                      textAnchor="middle"
                      className="fill-slate-600 text-[9px] font-bold"
                    >
                      ACCEL +{result.peakLaunchG.toFixed(2)}g
                    </text>
                    <text
                      x={ggChart.cx}
                      y={ggChart.size - 4}
                      textAnchor="middle"
                      className="fill-slate-600 text-[9px] font-bold"
                    >
                      BRAKE −{result.peakBrakingG.toFixed(2)}g
                    </text>
                    <text
                      x={6}
                      y={ggChart.cy - 4}
                      textAnchor="start"
                      className="fill-slate-500 text-[9px] font-semibold"
                    >
                      LH
                    </text>
                    <text
                      x={ggChart.size - 6}
                      y={ggChart.cy - 4}
                      textAnchor="end"
                      className="fill-slate-500 text-[9px] font-semibold"
                    >
                      RH
                    </text>
                  </svg>
                </div>

                <div className="mt-1 pt-2 border-t border-slate-100 grid grid-cols-3 gap-2 text-[11px] tabular-nums">
                  <div>
                    <div className="text-slate-500">Peak Accel</div>
                    <div className="font-bold text-slate-900">
                      {result.peakLaunchG.toFixed(2)} G
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-500">Peak Brake</div>
                    <div className="font-bold text-slate-900">
                      {result.peakBrakingG.toFixed(2)} G
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-500">Brake Limit</div>
                    <div className="font-bold text-slate-900 capitalize">
                      {result.brakingLimitingAxle}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Data Tables: Per-Gear Splits & Corner Speed by Radius */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              {/* Per-Gear Acceleration Splits */}
              <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-2xs">
                <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
                  <h2 className="text-sm font-bold text-slate-900">
                    Per-Gear Acceleration Splits
                  </h2>
                  <span className="text-[11px] text-slate-500 tabular-nums">
                    Final Drive {input.drivetrain.finalDrive.toFixed(2)}:1
                  </span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500 border-b border-slate-200">
                      <tr>
                        <th className="py-2 px-3">Gear</th>
                        <th className="py-2 px-2 text-right">Eff. Mass</th>
                        <th className="py-2 px-2 text-right">Speed Band</th>
                        <th className="py-2 px-2 text-right">Duration</th>
                        <th className="py-2 px-2 text-right">Peak G</th>
                        <th className="py-2 px-3 text-right">Traction</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 tabular-nums">
                      {result.gearSplits.map((sp) => (
                        <tr key={sp.gear} className="hover:bg-slate-50/70">
                          <td className="py-2 px-3 font-bold text-slate-900">
                            G{sp.gear}{' '}
                            <span className="font-normal text-slate-400">
                              ({sp.ratio.toFixed(2)})
                            </span>
                          </td>
                          <td className="py-2 px-2 text-right text-slate-600">
                            {Math.round(sp.effectiveMassKg)} kg
                          </td>
                          <td className="py-2 px-2 text-right font-medium text-slate-800">
                            {isImperial
                              ? `${sp.startSpeedMph.toFixed(0)}–${sp.endSpeedMph.toFixed(0)} mph`
                              : `${sp.startSpeedKmh.toFixed(0)}–${sp.endSpeedKmh.toFixed(0)} km/h`}
                          </td>
                          <td className="py-2 px-2 text-right text-slate-700">
                            {sp.durationSec.toFixed(2)} s
                          </td>
                          <td className="py-2 px-2 text-right font-semibold text-emerald-700">
                            {sp.peakAccelG.toFixed(2)} G
                          </td>
                          <td className="py-2 px-3 text-right">
                            {sp.wasTractionLimited ? (
                              <span className="px-1.5 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200 text-[10px] font-semibold">
                                Grip-Lim
                              </span>
                            ) : (
                              <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 text-[10px] font-medium">
                                Hooked
                              </span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Corner Speed vs Turn Radius */}
              <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-2xs">
                <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
                  <h2 className="text-sm font-bold text-slate-900">
                    Steady-State Corner Speed vs Radius
                  </h2>
                  <span className="text-[11px] text-slate-500">
                    v = √(a_y · R)
                  </span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500 border-b border-slate-200">
                      <tr>
                        <th className="py-2 px-3">Corner Type</th>
                        <th className="py-2 px-2 text-right">Radius</th>
                        <th className="py-2 px-2 text-right">Max G</th>
                        <th className="py-2 px-2 text-right">Speed</th>
                        <th className="py-2 px-3 text-right">Limit</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 tabular-nums">
                      {result.cornerRadiusTable.map((cr) => (
                        <tr key={cr.radiusM} className="hover:bg-slate-50/70">
                          <td className="py-2 px-3 font-medium text-slate-800">
                            {cr.label}
                          </td>
                          <td className="py-2 px-2 text-right text-slate-600">
                            {cr.radiusM} m
                          </td>
                          <td className="py-2 px-2 text-right font-bold text-teal-700">
                            {cr.maxLatG.toFixed(2)} G
                          </td>
                          <td className="py-2 px-2 text-right font-semibold text-slate-900">
                            {fmtSpeedPrimary(cr.maxSpeedMph, cr.maxSpeedKmh)}
                          </td>
                          <td className="py-2 px-3 text-right">
                            <span
                              className={`px-1.5 py-0.5 rounded text-[10px] font-semibold ${
                                cr.limitingAxle === 'front'
                                  ? 'bg-sky-50 text-sky-700'
                                  : cr.limitingAxle === 'rear'
                                  ? 'bg-amber-50 text-amber-800'
                                  : 'bg-emerald-50 text-emerald-700'
                              }`}
                            >
                              {cr.limitingAxle === 'front'
                                ? 'Front (US)'
                                : cr.limitingAxle === 'rear'
                                ? 'Rear (OS)'
                                : 'Neutral'}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            {/* Diagnostics & First-Principles Physics Notes */}
            <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-600" />
                  Engineering Diagnostics &amp; Model Basis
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

              {result.notes.length > 0 && (
                <ul className="space-y-1.5 text-xs text-slate-700 list-disc pl-4">
                  {result.notes.map((note, idx) => (
                    <li key={idx}>{note}</li>
                  ))}
                </ul>
              )}

              {showEquations && (
                <div className="rounded-lg bg-slate-50 border border-slate-200 p-3 text-xs text-slate-700 space-y-1.5 font-mono">
                  <div>
                    • Effective Mass (Gillespie): m_eff(i) = m·(1 + δ_w) + I_e · G_i² · η / r_w²
                  </div>
                  <div>
                    • Longitudinal ODE (RK2, dt=0.01s): a_x = [min(F_wheel, F_trac) − ½ρ·CdA·v² − C_rr·(mg + F_aero)] / m_eff
                  </div>
                  <div>
                    • Tyre Load Sensitivity (Milliken): μ(F_z) = μ_0 · clamp(1 − k_μ·(F_z − F_z0)/F_z0, 0.50, 1.15)
                  </div>
                  <div>
                    • Lateral Load Transfer: ΔF_z,f = m·a_y·h_CG·λ_f / t_f, ΔF_z,r = m·a_y·h_CG·(1−λ_f) / t_r
                  </div>
                  <div>
                    • Rigid Rollover Threshold: SSF = t_avg / (2 · h_CG)
                  </div>
                </div>
              )}

              <p className="text-[11px] text-slate-500 border-t border-slate-100 pt-2.5">
                <strong>Approximate Calculated Figures:</strong> Results assume flat dry level tarmac (0% grade, zero wind, ISA sea-level air unless edited) and ideal clutch slip &amp; gear-shift timing. Real-world times and cornering G vary with surface micro-roughness, tyre temperature/camber/slip-angle stiffness, suspension bump-stop compliance, and driver technique.
              </p>
            </div>
            </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
