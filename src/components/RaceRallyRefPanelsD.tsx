import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Download,
  Flame,
  Gauge,
  Info,
  Layers,
  Maximize2,
  Printer,
  Sliders,
  Wind,
  Zap,
} from 'lucide-react';
import { UnitSystem } from '../types/engineering';
import { fmtLen } from '../utils/engineeringRefMath';
import { fmtMass, fmtSpeed } from '../utils/raceRallyRefMath';
import {
  BrakeThermalInput,
  calculateBrakeThermal,
  calculateCornerNotches,
  calculateDamperDyno,
  calculatePieCutsAndMerges,
  calculateSurgeTanks,
  CornerNotchInput,
  DamperDynoInput,
  FiringOrderType,
  HeaderLayoutType,
  PieCutInput,
  SurgeTankInput,
} from '../utils/raceRallyExtendedMath2';
import {
  exportCornerNotchPanDXF,
  exportMergeCollectorDXF,
  exportPieCutDXF,
  exportSurgeTankDXF,
} from '../utils/engineeringRefExporters2';
import {
  exportCornerNotchPanPDF,
  exportMergeCollectorPDF,
  exportPieCutPDF,
  exportSurgeTankPDF,
} from '../utils/refPdfExporters';
import { HeaderRunnerPanel } from './HeaderRunnerPanel';

// ============================================================================
// 17. EXHAUST PIE-CUTS & MERGE COLLECTOR PANEL
// ============================================================================

export const PieCutsMergesPanel: React.FC<{
  unit: UnitSystem;
  input: PieCutInput;
  onChange: (next: PieCutInput) => void;
}> = ({ unit, input, onChange }) => {
  const [subMode, setSubMode] = useState<'pie-cuts' | 'merge-collector' | 'header-equalizer'>('pie-cuts');
  const result = useMemo(() => calculatePieCutsAndMerges(input), [input]);
  const mc = result.mergeCollector;

  React.useEffect(() => {
    const onOpenHeader = () => setSubMode('header-equalizer');
    window.addEventListener('formmet:open-header-equalizer', onOpenHeader);
    return () => window.removeEventListener('formmet:open-header-equalizer', onOpenHeader);
  }, []);

  const handleExportDXF = () => {
    exportPieCutDXF(input, result, unit);
  };

  return (
    <div className="space-y-4">
      {/* Sub-mode switcher: Pie-Cut Bends vs 4-1 / 4-2-1 Merge Collector & Header Tuner */}
      <div className="flex flex-wrap items-center justify-between gap-2 bg-white border border-slate-200 rounded-lg p-2.5">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setSubMode('pie-cuts')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer transition-colors ${
              subMode === 'pie-cuts'
                ? 'bg-blue-600 text-white'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            Pie-Cut Bends &amp; Wrappers
          </button>
          <button
            type="button"
            onClick={() => setSubMode('merge-collector')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer transition-colors ${
              subMode === 'merge-collector'
                ? 'bg-blue-600 text-white'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            4-into-1 / 4-2-1 Merge Collector &amp; Header Tuner
          </button>
          <button
            type="button"
            onClick={() => setSubMode('header-equalizer')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer transition-colors ${
              subMode === 'header-equalizer'
                ? 'bg-blue-600 text-white'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            Equal-Length Header Runner Builder
          </button>
        </div>

        <span className="text-[11px] font-mono text-slate-500 px-2">
          {subMode === 'pie-cuts'
            ? `Ø${fmtLen(input.tubeOdMm, unit, 1, 2)} · ${input.totalBendAngleDeg}° · ${input.numCuts} cuts`
            : subMode === 'merge-collector'
            ? `${mc.layout.toUpperCase()} · Tuned ${fmtLen(mc.primaryLengthMm, unit, 0, 1)} @ ${input.targetPeakTorqueRpm ?? 6000} RPM`
            : 'Multi-Cylinder Primary Runner Length Equalizer'}
        </span>
      </div>

      {subMode === 'header-equalizer' ? (
        <HeaderRunnerPanel unit={unit} />
      ) : subMode === 'merge-collector' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left Column: Header & Merge Collector Controls */}
          <aside className="lg:col-span-4 space-y-4">
            <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Header &amp; Merge Collector Tuner
                </h2>
                <span className="text-[10px] font-mono text-blue-600 bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                  Ref 17B
                </span>
              </div>

              {/* Engine Header Presets */}
              <div className="grid grid-cols-2 gap-1.5">
                {[
                  {
                    label: '2.0L Rally 4-2-1',
                    sub: '5600 RPM · 1.75"',
                    patch: {
                      headerLayout: '4-2-1' as HeaderLayoutType,
                      firingOrder: '1-3-4-2' as FiringOrderType,
                      targetPeakTorqueRpm: 5600,
                      exhaustValveOpeningBbdcDeg: 52,
                      primaryOdMm: 44.45,
                      primaryWallMm: 1.5,
                      collectorIncludedAngleDeg: 14,
                      collectorExitDiaMm: 63.5,
                    },
                  },
                  {
                    label: 'Race 4-into-1',
                    sub: '7200 RPM · 1.875"',
                    patch: {
                      headerLayout: '4-into-1' as HeaderLayoutType,
                      firingOrder: '1-3-4-2' as FiringOrderType,
                      targetPeakTorqueRpm: 7200,
                      exhaustValveOpeningBbdcDeg: 64,
                      primaryOdMm: 47.6,
                      primaryWallMm: 1.5,
                      collectorIncludedAngleDeg: 15,
                      collectorExitDiaMm: 76.2,
                    },
                  },
                  {
                    label: 'Inline-6 Twin 3-1',
                    sub: '6400 RPM · 1.625"',
                    patch: {
                      headerLayout: '3-into-1' as HeaderLayoutType,
                      firingOrder: '1-5-3-6-2-4' as FiringOrderType,
                      targetPeakTorqueRpm: 6400,
                      exhaustValveOpeningBbdcDeg: 56,
                      primaryOdMm: 41.3,
                      primaryWallMm: 1.5,
                      collectorIncludedAngleDeg: 14,
                      collectorExitDiaMm: 63.5,
                    },
                  },
                  {
                    label: 'V8 4-into-1 Bank',
                    sub: '5400 RPM · 1.75"',
                    patch: {
                      headerLayout: '4-into-1' as HeaderLayoutType,
                      firingOrder: '1-8-4-3-6-5-7-2' as FiringOrderType,
                      targetPeakTorqueRpm: 5400,
                      exhaustValveOpeningBbdcDeg: 58,
                      primaryOdMm: 44.45,
                      primaryWallMm: 1.6,
                      collectorIncludedAngleDeg: 16,
                      collectorExitDiaMm: 76.2,
                    },
                  },
                ].map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => onChange({ ...input, ...preset.patch })}
                    className="text-left p-1.5 rounded border border-slate-200 hover:bg-slate-50 cursor-pointer"
                  >
                    <div className="text-[11px] font-semibold text-slate-800">{preset.label}</div>
                    <div className="text-[10px] text-slate-500 font-mono">{preset.sub}</div>
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-0.5">
                    Header Layout
                  </label>
                  <select
                    value={input.headerLayout ?? '4-into-1'}
                    onChange={(e) =>
                      onChange({ ...input, headerLayout: e.target.value as HeaderLayoutType })
                    }
                    className="w-full px-2 py-1 text-xs border border-slate-300 rounded-md bg-white"
                  >
                    <option value="4-into-1">4-into-1 (Peak Power)</option>
                    <option value="4-2-1">4-2-1 Tri-Y (Mid-Range)</option>
                    <option value="3-into-1">3-into-1 (I6 / V6 Bank)</option>
                    <option value="2-into-1">2-into-1 (Y-Merge)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-0.5">
                    Firing Order
                  </label>
                  <select
                    value={input.firingOrder ?? '1-3-4-2'}
                    onChange={(e) =>
                      onChange({ ...input, firingOrder: e.target.value as FiringOrderType })
                    }
                    className="w-full px-2 py-1 text-xs border border-slate-300 rounded-md bg-white font-mono"
                  >
                    <option value="1-3-4-2">1-3-4-2 (I4 Std)</option>
                    <option value="1-2-4-3">1-2-4-3 (Kent/BMC)</option>
                    <option value="1-5-3-6-2-4">1-5-3-6-2-4 (I6)</option>
                    <option value="1-8-4-3-6-5-7-2">1-8-4-3-6-5-7-2 (V8)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-0.5">
                    Target Torque RPM
                  </label>
                  <input
                    type="number"
                    step="100"
                    value={input.targetPeakTorqueRpm ?? 6000}
                    onChange={(e) =>
                      onChange({ ...input, targetPeakTorqueRpm: parseFloat(e.target.value) || 6000 })
                    }
                    className="w-full px-2 py-1 text-xs border border-slate-300 rounded-md font-mono"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-0.5">
                    EVO (° BBDC)
                  </label>
                  <input
                    type="number"
                    step="2"
                    value={input.exhaustValveOpeningBbdcDeg ?? 55}
                    onChange={(e) =>
                      onChange({
                        ...input,
                        exhaustValveOpeningBbdcDeg: parseFloat(e.target.value) || 55,
                      })
                    }
                    className="w-full px-2 py-1 text-xs border border-slate-300 rounded-md font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-0.5">
                    Primary OD ({unit})
                  </label>
                  <input
                    type="number"
                    step={unit === 'in' ? '0.05' : '0.5'}
                    value={
                      unit === 'in'
                        ? Number(((input.primaryOdMm ?? 44.45) / 25.4).toFixed(3))
                        : (input.primaryOdMm ?? 44.45)
                    }
                    onChange={(e) => {
                      const v = parseFloat(e.target.value) || 0;
                      onChange({ ...input, primaryOdMm: unit === 'in' ? v * 25.4 : v });
                    }}
                    className="w-full px-2 py-1 text-xs border border-slate-300 rounded-md font-mono"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-0.5">
                    Primary Wall ({unit})
                  </label>
                  <input
                    type="number"
                    step={unit === 'in' ? '0.005' : '0.1'}
                    value={
                      unit === 'in'
                        ? Number(((input.primaryWallMm ?? 1.5) / 25.4).toFixed(3))
                        : (input.primaryWallMm ?? 1.5)
                    }
                    onChange={(e) => {
                      const v = parseFloat(e.target.value) || 0;
                      onChange({ ...input, primaryWallMm: unit === 'in' ? v * 25.4 : v });
                    }}
                    className="w-full px-2 py-1 text-xs border border-slate-300 rounded-md font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-0.5">
                    Merge Cone Angle (°)
                  </label>
                  <input
                    type="number"
                    step="1"
                    min="10"
                    max="28"
                    value={input.collectorIncludedAngleDeg || 15}
                    onChange={(e) =>
                      onChange({
                        ...input,
                        collectorIncludedAngleDeg: parseFloat(e.target.value) || 15,
                      })
                    }
                    className="w-full px-2 py-1 text-xs border border-slate-300 rounded-md font-mono"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-0.5">
                    Tailpipe Exit OD ({unit})
                  </label>
                  <input
                    type="number"
                    step={unit === 'in' ? '0.1' : '1'}
                    value={
                      unit === 'in'
                        ? Number(((input.collectorExitDiaMm || 63.5) / 25.4).toFixed(2))
                        : (input.collectorExitDiaMm || 63.5)
                    }
                    onChange={(e) => {
                      const v = parseFloat(e.target.value) || 0;
                      onChange({ ...input, collectorExitDiaMm: unit === 'in' ? v * 25.4 : v });
                    }}
                    className="w-full px-2 py-1 text-xs border border-slate-300 rounded-md font-mono"
                  />
                </div>
              </div>

              <button
                type="button"
                onClick={() => exportMergeCollectorDXF(input, result, unit)}
                className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-md shadow-sm transition-colors cursor-pointer mt-1"
              >
                <Download className="w-3.5 h-3.5" />
                Download Merge Miter Wrap DXF
              </button>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => exportMergeCollectorPDF(input, result, unit, '1to1')}
                  className="inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 rounded-md cursor-pointer"
                  title="Print exact 1:1 wrap-around miter template for each primary tube"
                >
                  <Printer className="w-3.5 h-3.5 text-slate-700" />
                  1:1 Merge PDF
                </button>
                <button
                  type="button"
                  onClick={() => exportMergeCollectorPDF(input, result, unit, 'fit-page')}
                  className="inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 rounded-md cursor-pointer"
                  title="Print scaled Fit-to-Page merge collector wrap template"
                >
                  <Maximize2 className="w-3.5 h-3.5 text-amber-600" />
                  Fit PDF
                </button>
              </div>
            </div>
          </aside>

          {/* Right Column: Tuned Lengths, Pairing & Merge Geometry Diagrams */}
          <div className="lg:col-span-8 space-y-4">
            {/* KPI Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-white border border-slate-200 rounded-lg p-3.5">
              <div>
                <div className="text-[10.5px] uppercase font-bold tracking-wider text-slate-500">
                  {mc.layout === '4-2-1' ? 'Primary / Secondary' : 'Tuned Primary L'}
                </div>
                <div className="text-base sm:text-lg font-bold text-blue-600 mt-0.5 font-mono">
                  {fmtLen(mc.primaryLengthMm, unit, 0, 1)}
                </div>
                <div className="text-[11px] text-slate-600">
                  {mc.layout === '4-2-1'
                    ? `+ Sec ${fmtLen(mc.secondaryLengthMm, unit, 0, 1)} (Ø${fmtLen(mc.recommendedSecondaryOdMm, unit, 1, 2)})`
                    : `Wave total @ ${input.targetPeakTorqueRpm ?? 6000} RPM`}
                </div>
              </div>

              <div>
                <div className="text-[10.5px] uppercase font-bold tracking-wider text-slate-500">
                  Saw Tilt / Rotation
                </div>
                <div className="text-base sm:text-lg font-bold text-slate-900 mt-0.5 font-mono">
                  {mc.sawMiterAngleDeg.toFixed(1)}°
                </div>
                <div className="text-[11px] text-slate-600">
                  {mc.pipeRotationStepDeg > 0
                    ? `Rotate ${mc.pipeRotationStepDeg}° for 2nd cut`
                    : 'Single bisecting cut'}
                </div>
              </div>

              <div>
                <div className="text-[10.5px] uppercase font-bold tracking-wider text-slate-500">
                  Venturi Choke ID
                </div>
                <div className="text-base sm:text-lg font-bold text-emerald-700 mt-0.5 font-mono">
                  Ø{fmtLen(mc.chokeIdMm, unit, 1, 2)}
                </div>
                <div className="text-[11px] text-slate-600">
                  OD Ø{fmtLen(mc.chokeOdMm, unit, 1, 2)} throat
                </div>
              </div>

              <div>
                <div className="text-[10.5px] uppercase font-bold tracking-wider text-slate-500">
                  Diffuser Megaphone
                </div>
                <div className="text-base sm:text-lg font-bold text-slate-900 mt-0.5 font-mono">
                  {fmtLen(mc.diffuserLengthMm, unit, 0, 1)}
                </div>
                <div className="text-[11px] text-slate-600">
                  7° cone to Ø{fmtLen(mc.diffuserExitOdMm, unit, 1, 2)}
                </div>
              </div>
            </div>

            {/* Firing Order & Pairing Guidance */}
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 space-y-1.5 text-xs text-blue-900">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-bold flex items-center gap-1.5">
                  <Flame className="w-3.5 h-3.5 text-blue-600" />
                  Cylinder Pairing &amp; Rotary Collector Sequence ({mc.firingOrder})
                </span>
                <span className="font-mono text-[11px] bg-white px-2 py-0.5 rounded border border-blue-200 text-blue-800">
                  {mc.rotaryClockOrder}
                </span>
              </div>
              <p className="text-blue-800 leading-relaxed">{mc.tuningNote}</p>
            </div>

            {/* Merge Collector Profile & Unwrapped Primary Miter Curve SVG */}
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
              {/* End-on Star & Side Merge Elevation */}
              <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-600">
                    Collector Geometry ({mc.pipesPerMerge}-Pipe Star)
                  </span>
                  <span className="text-[11px] font-mono text-slate-500">
                    Cone {mc.includedConeAngleDeg}°
                  </span>
                </div>
                <div className="w-full flex items-center justify-center p-3 bg-slate-900 border border-slate-800 rounded">
                  <svg viewBox="0 0 340 190" className="w-full h-44">
                    {/* Left: End-on N-pipe merge cluster */}
                    {(() => {
                      const cx = 82;
                      const cy = 95;
                      const rPipe = 22;
                      const offsetR = mc.pipesPerMerge === 2 ? rPipe * 0.72 : mc.pipesPerMerge === 3 ? rPipe * 0.88 : rPipe * 1.02;
                      const circles = [];
                      for (let i = 0; i < mc.pipesPerMerge; i++) {
                        const a = (i / mc.pipesPerMerge) * Math.PI * 2 - Math.PI / 4;
                        const px = cx + Math.cos(a) * offsetR;
                        const py = cy + Math.sin(a) * offsetR;
                        circles.push(
                          <g key={i}>
                            <circle cx={px} cy={py} r={rPipe} fill="rgba(56,189,248,0.2)" stroke="#38bdf8" strokeWidth="1.8" />
                            <text x={px} y={py + 4} textAnchor="middle" className="text-[10px] fill-sky-200 font-mono font-bold">
                              #{i + 1}
                            </text>
                          </g>
                        );
                      }
                      return (
                        <>
                          {circles}
                          <circle cx={cx} cy={cy} r={rPipe * 1.35} fill="none" stroke="#f59e0b" strokeWidth="1.5" strokeDasharray="3 2" />
                          <text x={cx} y="176" textAnchor="middle" className="text-[9px] fill-amber-300 font-mono">
                            CHOKE Ø{mc.chokeIdMm}mm
                          </text>
                        </>
                      );
                    })()}

                    {/* Right: Side elevation of merge + choke + 7° diffuser */}
                    <line x1="168" y1="95" x2="328" y2="95" stroke="#475569" strokeDasharray="4 3" strokeWidth="1" />
                    {/* Converging primaries */}
                    <polygon
                      points="170,42 238,72 238,118 170,148"
                      fill="rgba(56,189,248,0.18)"
                      stroke="#38bdf8"
                      strokeWidth="1.8"
                    />
                    {/* Central star weld apex */}
                    <polyline points="170,95 224,95 238,72" fill="none" stroke="#f87171" strokeWidth="1.4" strokeDasharray="3 2" />
                    <polyline points="224,95 238,118" fill="none" stroke="#f87171" strokeWidth="1.4" strokeDasharray="3 2" />
                    {/* Choke collar */}
                    <rect x="238" y="72" width="18" height="46" fill="rgba(245,158,11,0.2)" stroke="#f59e0b" strokeWidth="1.6" />
                    {/* 7° Diffuser megaphone */}
                    <polygon
                      points="256,72 324,58 324,132 256,118"
                      fill="rgba(16,185,129,0.2)"
                      stroke="#10b981"
                      strokeWidth="1.8"
                    />
                    <text x="202" y="34" textAnchor="middle" className="text-[9px] fill-sky-300 font-mono">
                      MERGE {mc.includedConeAngleDeg}°
                    </text>
                    <text x="290" y="48" textAnchor="middle" className="text-[9px] fill-emerald-300 font-mono">
                      7° DIFFUSER
                    </text>
                    <text x="247" y="176" textAnchor="middle" className="text-[9px] fill-slate-300 font-mono">
                      CUT-BACK {fmtLen(mc.mergeCutBackMaxMm, unit, 1, 2)}
                    </text>
                  </svg>
                </div>
              </div>

              {/* Unwrapped 1:1 Primary Miter Wrap Preview */}
              <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-600">
                    Unwrapped Primary Miter Template
                  </span>
                  <span className="text-[11px] font-mono text-slate-500">
                    Circ {fmtLen(mc.primaryCircumferenceMm, unit, 1, 2)}
                  </span>
                </div>
                <div className="w-full flex items-center justify-center p-3 bg-slate-900 border border-slate-800 rounded">
                  <svg viewBox="0 0 340 190" className="w-full h-44">
                    {(() => {
                      const padX = 24;
                      const padY = 20;
                      const drawW = 292;
                      const drawH = 132;
                      const maxH = mc.collarHeightMm + mc.mergeCutBackMaxMm;
                      const sx = drawW / Math.max(1, mc.primaryCircumferenceMm);
                      const sy = drawH / Math.max(1, maxH);
                      const pts = [
                        `${padX},${padY}`,
                        `${padX + drawW},${padY}`,
                        ...mc.mergeWrapPoints
                          .slice()
                          .reverse()
                          .map(([x, y]) => `${(padX + x * sx).toFixed(1)},${(padY + y * sy).toFixed(1)}`),
                      ].join(' ');
                      return (
                        <>
                          <polygon points={pts} fill="rgba(59,130,246,0.28)" stroke="#60a5fa" strokeWidth="1.8" />
                          <line
                            x1={padX}
                            y1={padY + mc.collarHeightMm * sy}
                            x2={padX + drawW}
                            y2={padY + mc.collarHeightMm * sy}
                            stroke="#f59e0b"
                            strokeDasharray="3 2"
                            strokeWidth="1.2"
                          />
                          {[0, 0.25, 0.5, 0.75, 1].map((f) => (
                            <line
                              key={f}
                              x1={padX + drawW * f}
                              y1={padY}
                              x2={padX + drawW * f}
                              y2={padY + drawH}
                              stroke="#475569"
                              strokeDasharray="2 3"
                              strokeWidth="1"
                            />
                          ))}
                          <text x={padX} y="176" className="text-[9px] fill-slate-300 font-mono">
                            0° Apex
                          </text>
                          <text x={padX + drawW * 0.5} y="176" textAnchor="middle" className="text-[9px] fill-amber-300 font-mono">
                            180° Outer Spine
                          </text>
                          <text x={padX + drawW} y="176" textAnchor="end" className="text-[9px] fill-slate-300 font-mono">
                            360°
                          </text>
                        </>
                      );
                    })()}
                  </svg>
                </div>
              </div>
            </div>

            {/* Merge Fabrication Schedule Table */}
            <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-2">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-600">
                Header &amp; Merge Collector Fabrication Spec Sheet
              </span>
              <table className="w-full text-left text-xs border-collapse font-mono">
                <tbody className="divide-y divide-slate-100">
                  <tr>
                    <td className="py-1.5 px-3 font-sans text-slate-600">Primary Tube &amp; ID</td>
                    <td className="py-1.5 px-3 font-bold text-slate-900">
                      Ø{fmtLen(mc.primaryOdMm, unit, 1, 2)} × {fmtLen(input.primaryWallMm ?? 1.5, unit, 2, 3)} wall (ID Ø{fmtLen(mc.primaryIdMm, unit, 1, 2)})
                    </td>
                  </tr>
                  <tr>
                    <td className="py-1.5 px-3 font-sans text-slate-600">Tuned Wave Length</td>
                    <td className="py-1.5 px-3 font-bold text-blue-700">
                      {mc.layout === '4-2-1'
                        ? `Primary ${fmtLen(mc.primaryLengthMm, unit, 0, 1)} + Secondary ${fmtLen(mc.secondaryLengthMm, unit, 0, 1)} (Total ${fmtLen(mc.tunedTotalLengthMm, unit, 0, 1)})`
                        : `Primary ${fmtLen(mc.primaryLengthMm, unit, 0, 1)} (Head flange to merge star tip)`}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-1.5 px-3 font-sans text-slate-600">Bandsaw / Jig Setup</td>
                    <td className="py-1.5 px-3 text-slate-900">
                      Tilt {mc.sawMiterAngleDeg.toFixed(2)}° from tube axis · Max cut-back {fmtLen(mc.mergeCutBackMaxMm, unit, 1, 2)} ·{' '}
                      {mc.pipeRotationStepDeg > 0 ? `Index ${mc.pipeRotationStepDeg}° for 2nd bevel` : 'Single flat bevel'}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-1.5 px-3 font-sans text-slate-600">Choke Throat &amp; Diffuser</td>
                    <td className="py-1.5 px-3 text-slate-900">
                      Choke ID Ø{fmtLen(mc.chokeIdMm, unit, 1, 2)} -&gt; 7° Megaphone ({fmtLen(mc.diffuserLengthMm, unit, 0, 1)} long) -&gt; Exit Ø{fmtLen(mc.diffuserExitOdMm, unit, 1, 2)}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      {/* Left Column: Inputs & Presets */}
      <aside className="lg:col-span-4 xl:col-span-4 space-y-4">
        <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Pie-Cut Tube Parameters
            </h2>
            <span className="text-[10px] font-mono text-blue-600 bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
              Ref 17
            </span>
          </div>

          <div className="space-y-2.5">
            <div>
              <div className="flex justify-between text-[11px] font-medium text-slate-600 mb-0.5">
                <span>Tube Outer Diameter ({unit})</span>
                <span className="font-mono text-slate-900 font-bold">{fmtLen(input.tubeOdMm, unit, 1, 2)}</span>
              </div>
              <input
                type="number"
                step={unit === 'in' ? '0.1' : '1'}
                value={unit === 'in' ? Number((input.tubeOdMm / 25.4).toFixed(3)) : input.tubeOdMm}
                onChange={(e) => {
                  const val = parseFloat(e.target.value) || 0;
                  onChange({ ...input, tubeOdMm: unit === 'in' ? val * 25.4 : val });
                }}
                className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-md font-mono"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-0.5">
                  Total Bend Angle (°)
                </label>
                <input
                  type="number"
                  step="5"
                  value={input.totalBendAngleDeg}
                  onChange={(e) => onChange({ ...input, totalBendAngleDeg: parseFloat(e.target.value) || 90 })}
                  className="w-full px-2 py-1 text-xs border border-slate-300 rounded-md font-mono"
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-0.5">
                  Number of Cuts
                </label>
                <input
                  type="number"
                  step="1"
                  min="1"
                  max="20"
                  value={input.numCuts}
                  onChange={(e) => onChange({ ...input, numCuts: parseInt(e.target.value, 10) || 5 })}
                  className="w-full px-2 py-1 text-xs border border-slate-300 rounded-md font-mono"
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between text-[11px] font-medium text-slate-600 mb-0.5">
                <span>Centerline Bend Radius CLR ({unit})</span>
                <span className="font-mono text-slate-700">
                  {(input.bendRadiusClrMm / input.tubeOdMm).toFixed(2)}D
                </span>
              </div>
              <input
                type="number"
                step={unit === 'in' ? '0.1' : '2'}
                value={unit === 'in' ? Number((input.bendRadiusClrMm / 25.4).toFixed(2)) : input.bendRadiusClrMm}
                onChange={(e) => {
                  const val = parseFloat(e.target.value) || 0;
                  onChange({ ...input, bendRadiusClrMm: unit === 'in' ? val * 25.4 : val });
                }}
                className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-md font-mono"
              />
              <div className="flex gap-1.5 mt-1.5">
                {[1.0, 1.25, 1.5, 2.0].map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => onChange({ ...input, bendRadiusClrMm: input.tubeOdMm * d })}
                    className="flex-1 py-0.5 text-[10px] font-mono border border-slate-200 rounded hover:bg-slate-50 cursor-pointer"
                  >
                    {d}D
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-0.5">
                  Wall ({unit})
                </label>
                <input
                  type="number"
                  step={unit === 'in' ? '0.01' : '0.1'}
                  value={unit === 'in' ? Number((input.wallThicknessMm / 25.4).toFixed(3)) : input.wallThicknessMm}
                  onChange={(e) => {
                    const val = parseFloat(e.target.value) || 0;
                    onChange({ ...input, wallThicknessMm: unit === 'in' ? val * 25.4 : val });
                  }}
                  className="w-full px-2 py-1 text-xs border border-slate-300 rounded-md font-mono"
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-0.5">
                  Material
                </label>
                <select
                  value={input.material}
                  onChange={(e) =>
                    onChange({
                      ...input,
                      material: e.target.value as typeof input.material,
                    })
                  }
                  className="w-full px-2 py-1 text-xs border border-slate-300 rounded-md bg-white"
                >
                  <option value="stainless-304">Stainless 304/321</option>
                  <option value="titanium-gr2">Titanium Grade 2</option>
                  <option value="mild-steel">Mild Steel</option>
                  <option value="aluminum-6061">Aluminum 6061</option>
                </select>
              </div>
            </div>

            <div className="pt-2">
              <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={input.useHalfCutEnds}
                  onChange={(e) => onChange({ ...input, useHalfCutEnds: e.target.checked })}
                  className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                />
                <span>Square-cut half-ends (plumb to straight runner)</span>
              </label>
            </div>
          </div>

          <button
            type="button"
            onClick={handleExportDXF}
            className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-md shadow-sm transition-colors cursor-pointer mt-2"
          >
            <Download className="w-3.5 h-3.5" />
            Download Pie-Cut Wrapper DXF
          </button>
          <div className="grid grid-cols-2 gap-1.5 mt-1.5">
            <button
              type="button"
              onClick={() => exportPieCutPDF(input, result, unit, '1to1')}
              className="inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 rounded-md cursor-pointer"
              title="Export exact 1:1 actual-size printable PDF pie-cut wrapper template"
            >
              <Printer className="w-3.5 h-3.5 text-slate-700" />
              1:1 PDF
            </button>
            <button
              type="button"
              onClick={() => exportPieCutPDF(input, result, unit, 'fit-page')}
              className="inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 rounded-md cursor-pointer"
              title="Export scaled Fit-to-Page single-sheet PDF pie-cut wrapper"
            >
              <Maximize2 className="w-3.5 h-3.5 text-amber-600" />
              Fit PDF
            </button>
          </div>
        </div>
      </aside>

      {/* Right Column: KPIs, Diagrams & Cut Schedule */}
      <div className="lg:col-span-8 xl:col-span-8 space-y-4">
        {/* KPI Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-white border border-slate-200 rounded-lg p-3.5">
          <div>
            <div className="text-[10.5px] uppercase font-bold tracking-wider text-slate-500">
              Miter Half-Angle
            </div>
            <div className="text-base sm:text-lg font-bold text-blue-600 mt-0.5 font-mono">
              {result.miterHalfAngleDeg.toFixed(2)}°
            </div>
            <div className="text-[11px] text-slate-600">
              Wedge Angle: {result.cutAnglePerSegmentDeg.toFixed(2)}°
            </div>
          </div>

          <div>
            <div className="text-[10.5px] uppercase font-bold tracking-wider text-slate-500">
              Full Segment Center L
            </div>
            <div className="text-base sm:text-lg font-bold text-slate-900 mt-0.5 font-mono">
              {fmtLen(result.segments[1]?.centerLengthMm || 20, unit, 1, 2)}
            </div>
            <div className="text-[11px] text-slate-600">
              Inside: {fmtLen(result.segments[1]?.insideLengthMm || 15, unit, 1, 2)}
            </div>
          </div>

          <div>
            <div className="text-[10.5px] uppercase font-bold tracking-wider text-slate-500">
              Total Segments
            </div>
            <div className="text-base sm:text-lg font-bold text-slate-900 mt-0.5 font-mono">
              {result.totalSegments}
            </div>
            <div className="text-[11px] text-slate-600">
              {input.numCuts} cuts across tube
            </div>
          </div>

          <div>
            <div className="text-[10.5px] uppercase font-bold tracking-wider text-slate-500">
              Weight &amp; Arc Length
            </div>
            <div className="text-base sm:text-lg font-bold text-emerald-700 mt-0.5 font-mono">
              {fmtMass(result.totalWeightKg, unit, 2)}
            </div>
            <div className="text-[11px] text-slate-600">
              Arc: {fmtLen(result.centerArcLengthTotalMm, unit, 0, 1)}
            </div>
          </div>
        </div>

        {/* 2D Pie-Cut Bend Visualizer SVG */}
        <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-600">
              Assembled Pie-Cut Bend Elevation
            </span>
            <span className="text-[11px] font-mono text-slate-500">
              {input.totalBendAngleDeg}° total bend · CLR {fmtLen(input.bendRadiusClrMm, unit, 0, 1)}
            </span>
          </div>

          <div className="w-full flex items-center justify-center p-3 bg-slate-900 border border-slate-800 rounded">
            <svg viewBox="0 0 460 220" className="w-full h-48">
              {/* Centerline arc */}
              <circle cx="80" cy="180" r="120" fill="none" stroke="#64748b" strokeDasharray="3 3" strokeWidth="1.5" />

              {/* Draw segments radially */}
              {(() => {
                const ox = 80;
                const oy = 180;
                const rIn = 80;
                const rOut = 160;
                let curAng = 0;
                const paths = [];

                for (let i = 0; i < result.segments.length; i++) {
                  const s = result.segments[i];
                  const ang = s.angleDeg;
                  const a1 = (curAng * Math.PI) / 180;
                  const a2 = ((curAng + ang) * Math.PI) / 180;

                  const p1x = ox + rIn * Math.cos(a1);
                  const p1y = oy - rIn * Math.sin(a1);
                  const p2x = ox + rOut * Math.cos(a1);
                  const p2y = oy - rOut * Math.sin(a1);
                  const p3x = ox + rOut * Math.cos(a2);
                  const p3y = oy - rOut * Math.sin(a2);
                  const p4x = ox + rIn * Math.cos(a2);
                  const p4y = oy - rIn * Math.sin(a2);

                  paths.push(
                    <polygon
                      key={i}
                      points={`${p1x},${p1y} ${p2x},${p2y} ${p3x},${p3y} ${p4x},${p4y}`}
                      fill={i % 2 === 0 ? 'rgba(56, 189, 248, 0.25)' : 'rgba(59, 130, 246, 0.35)'}
                      stroke="#38bdf8"
                      strokeWidth="1.5"
                    />
                  );
                  curAng += ang;
                }
                return paths;
              })()}

              <text x="320" y="40" className="text-[11px] fill-slate-300 font-mono">
                OD: {fmtLen(input.tubeOdMm, unit, 1, 2)}
              </text>
              <text x="320" y="60" className="text-[11px] fill-slate-300 font-mono">
                Wedge: {result.cutAnglePerSegmentDeg.toFixed(1)}°
              </text>
              <text x="320" y="80" className="text-[11px] fill-amber-300 font-mono font-bold">
                Miter: {result.miterHalfAngleDeg.toFixed(2)}°
              </text>
            </svg>
          </div>
        </div>

        {/* Segment Schedule Table */}
        <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-2">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-600">
            Cut Length Schedule
          </span>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-[11px] text-slate-600 font-semibold">
                  <th className="py-1.5 px-3">Segment</th>
                  <th className="py-1.5 px-3">Type</th>
                  <th className="py-1.5 px-3">Included Angle</th>
                  <th className="py-1.5 px-3">Centerline Length</th>
                  <th className="py-1.5 px-3">Short (Inside) Length</th>
                  <th className="py-1.5 px-3">Long (Outside) Length</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-mono">
                {result.segments.map((s) => (
                  <tr key={s.segmentIndex} className="hover:bg-slate-50">
                    <td className="py-1.5 px-3 font-bold text-slate-800">#{s.segmentIndex}</td>
                    <td className="py-1.5 px-3 font-sans text-slate-600">
                      {s.isEndSegment ? 'Half-Cut End' : 'Full Wedge'}
                    </td>
                    <td className="py-1.5 px-3 text-blue-700 font-bold">{s.angleDeg.toFixed(2)}°</td>
                    <td className="py-1.5 px-3">{fmtLen(s.centerLengthMm, unit, 1, 2)}</td>
                    <td className="py-1.5 px-3 text-slate-600">{fmtLen(s.insideLengthMm, unit, 1, 2)}</td>
                    <td className="py-1.5 px-3 text-slate-600">{fmtLen(s.outsideLengthMm, unit, 1, 2)}</td>
                  </tr>
                ))}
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

// ============================================================================
// 18. CORNER NOTCHES & FOLDED TRAY / BOX PANEL
// ============================================================================

export const CornerNotchesPanel: React.FC<{
  unit: UnitSystem;
  input: CornerNotchInput;
  onChange: (next: CornerNotchInput) => void;
}> = ({ unit, input, onChange }) => {
  const result = useMemo(() => calculateCornerNotches(input), [input]);

  const handleExportDXF = () => {
    exportCornerNotchPanDXF(input, result, unit);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      {/* Left Column: Dimensions & Relief Style */}
      <aside className="lg:col-span-4 xl:col-span-4 space-y-4">
        <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Box &amp; Tray Dimensions
            </h2>
            <span className="text-[10px] font-mono text-blue-600 bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
              Ref 18
            </span>
          </div>

          <div className="space-y-2.5">
            <div>
              <div className="flex justify-between text-[11px] font-medium text-slate-600 mb-0.5">
                <span>Finished Inside Length ({unit})</span>
                <span className="font-mono text-slate-900">{fmtLen(input.boxLengthMm, unit, 0, 1)}</span>
              </div>
              <input
                type="number"
                step={unit === 'in' ? '0.5' : '10'}
                value={unit === 'in' ? Number((input.boxLengthMm / 25.4).toFixed(2)) : input.boxLengthMm}
                onChange={(e) => {
                  const val = parseFloat(e.target.value) || 0;
                  onChange({ ...input, boxLengthMm: unit === 'in' ? val * 25.4 : val });
                }}
                className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-md font-mono"
              />
            </div>

            <div>
              <div className="flex justify-between text-[11px] font-medium text-slate-600 mb-0.5">
                <span>Finished Inside Width ({unit})</span>
                <span className="font-mono text-slate-900">{fmtLen(input.boxWidthMm, unit, 0, 1)}</span>
              </div>
              <input
                type="number"
                step={unit === 'in' ? '0.5' : '10'}
                value={unit === 'in' ? Number((input.boxWidthMm / 25.4).toFixed(2)) : input.boxWidthMm}
                onChange={(e) => {
                  const val = parseFloat(e.target.value) || 0;
                  onChange({ ...input, boxWidthMm: unit === 'in' ? val * 25.4 : val });
                }}
                className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-md font-mono"
              />
            </div>

            <div>
              <div className="flex justify-between text-[11px] font-medium text-slate-600 mb-0.5">
                <span>Flange / Wall Height ({unit})</span>
                <span className="font-mono text-slate-900">{fmtLen(input.flangeHeightMm, unit, 0, 1)}</span>
              </div>
              <input
                type="number"
                step={unit === 'in' ? '0.25' : '5'}
                value={unit === 'in' ? Number((input.flangeHeightMm / 25.4).toFixed(2)) : input.flangeHeightMm}
                onChange={(e) => {
                  const val = parseFloat(e.target.value) || 0;
                  onChange({ ...input, flangeHeightMm: unit === 'in' ? val * 25.4 : val });
                }}
                className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-md font-mono"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-0.5">
                  Thickness T ({unit})
                </label>
                <input
                  type="number"
                  step={unit === 'in' ? '0.01' : '0.1'}
                  value={unit === 'in' ? Number((input.sheetThicknessMm / 25.4).toFixed(3)) : input.sheetThicknessMm}
                  onChange={(e) => {
                    const val = parseFloat(e.target.value) || 0;
                    onChange({ ...input, sheetThicknessMm: unit === 'in' ? val * 25.4 : val });
                  }}
                  className="w-full px-2 py-1 text-xs border border-slate-300 rounded-md font-mono"
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-0.5">
                  Notch Relief Style
                </label>
                <select
                  value={input.notchStyle}
                  onChange={(e) =>
                    onChange({
                      ...input,
                      notchStyle: e.target.value as typeof input.notchStyle,
                    })
                  }
                  className="w-full px-2 py-1 text-xs border border-slate-300 rounded-md bg-white"
                >
                  <option value="miter-45">45° Miter Corner</option>
                  <option value="square-notch">Square / Rect Notch</option>
                  <option value="circular-relief">Drill Hole Relief</option>
                </select>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={handleExportDXF}
            className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-md shadow-sm transition-colors cursor-pointer mt-2"
          >
            <Download className="w-3.5 h-3.5" />
            Download Flat Blank DXF
          </button>
          <div className="grid grid-cols-2 gap-1.5 mt-1.5">
            <button
              type="button"
              onClick={() => exportCornerNotchPanPDF(input, result, unit, '1to1')}
              className="inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 rounded-md cursor-pointer"
              title="Export exact 1:1 actual-size printable PDF tray blank template"
            >
              <Printer className="w-3.5 h-3.5 text-slate-700" />
              1:1 PDF
            </button>
            <button
              type="button"
              onClick={() => exportCornerNotchPanPDF(input, result, unit, 'fit-page')}
              className="inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 rounded-md cursor-pointer"
              title="Export scaled Fit-to-Page single-sheet PDF tray blank"
            >
              <Maximize2 className="w-3.5 h-3.5 text-amber-600" />
              Fit PDF
            </button>
          </div>
        </div>
      </aside>

      {/* Right Column: Calculations & SVG Visualizer */}
      <div className="lg:col-span-8 xl:col-span-8 space-y-4">
        {/* KPI Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-white border border-slate-200 rounded-lg p-3.5">
          <div>
            <div className="text-[10.5px] uppercase font-bold tracking-wider text-slate-500">
              Flat Blank Size
            </div>
            <div className="text-base sm:text-lg font-bold text-slate-900 mt-0.5 font-mono">
              {fmtLen(result.flatBlankLengthMm, unit, 1, 2)}
            </div>
            <div className="text-[11px] text-slate-600">
              × {fmtLen(result.flatBlankWidthMm, unit, 1, 2)}
            </div>
          </div>

          <div>
            <div className="text-[10.5px] uppercase font-bold tracking-wider text-slate-500">
              Corner Cutout
            </div>
            <div className="text-base sm:text-lg font-bold text-blue-600 mt-0.5 font-mono">
              {fmtLen(result.cornerCutoutSizeMm, unit, 1, 2)}
            </div>
            <div className="text-[11px] text-slate-600">
              Setback SB: {fmtLen(result.setbackMm, unit, 2, 3)}
            </div>
          </div>

          <div>
            <div className="text-[10.5px] uppercase font-bold tracking-wider text-slate-500">
              Bend Deduction
            </div>
            <div className="text-base sm:text-lg font-bold text-slate-900 mt-0.5 font-mono">
              {fmtLen(result.bendDeductionMm, unit, 2, 3)}
            </div>
            <div className="text-[11px] text-slate-600">
              BA: {fmtLen(result.bendAllowanceMm, unit, 2, 3)}
            </div>
          </div>

          <div>
            <div className="text-[10.5px] uppercase font-bold tracking-wider text-slate-500">
              Finished Blank Mass
            </div>
            <div className="text-base sm:text-lg font-bold text-emerald-700 mt-0.5 font-mono">
              {fmtMass(result.partMassKg, unit, 2)}
            </div>
            <div className="text-[11px] text-slate-600">
              T = {fmtLen(input.sheetThicknessMm, unit, 2, 3)}
            </div>
          </div>
        </div>

        {/* 2D Flat Sheet Layout Preview SVG */}
        <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-600">
              Flat Blank Geometry with Dashed Bend Lines
            </span>
            <span className="text-[11px] font-mono text-slate-500">
              Cut lines in cyan · Bend lines in dashed red
            </span>
          </div>

          <div className="w-full flex items-center justify-center p-3 bg-slate-900 border border-slate-800 rounded">
            <svg viewBox="0 0 460 260" className="w-full h-56">
              {/* Outer blank outline */}
              <rect x="50" y="30" width="360" height="200" fill="none" stroke="#475569" strokeWidth="1" strokeDasharray="3 3" />

              {/* Notched contour polygon */}
              <polygon
                points="110,30 350,30 350,70 410,70 410,190 350,190 350,230 110,230 110,190 50,190 50,70 110,70"
                fill="rgba(59, 130, 246, 0.2)"
                stroke="#38bdf8"
                strokeWidth="2"
              />

              {/* Dashed Bend lines */}
              <line x1="110" y1="70" x2="350" y2="70" stroke="#ef4444" strokeWidth="1.5" strokeDasharray="4 3" />
              <line x1="110" y1="190" x2="350" y2="190" stroke="#ef4444" strokeWidth="1.5" strokeDasharray="4 3" />
              <line x1="110" y1="70" x2="110" y2="190" stroke="#ef4444" strokeWidth="1.5" strokeDasharray="4 3" />
              <line x1="350" y1="70" x2="350" y2="190" stroke="#ef4444" strokeWidth="1.5" strokeDasharray="4 3" />

              {/* Annotations */}
              <text x="230" y="135" textAnchor="middle" className="text-[11px] fill-slate-300 font-mono font-bold">
                PAN BASE: {fmtLen(input.boxLengthMm, unit, 0, 1)} × {fmtLen(input.boxWidthMm, unit, 0, 1)}
              </text>
              <text x="230" y="15" textAnchor="middle" className="text-[10px] fill-slate-400 font-mono">
                FLAT BLANK: {fmtLen(result.flatBlankLengthMm, unit, 1, 2)}
              </text>
            </svg>
          </div>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// 19. BRAKE ROTOR THERMAL ENERGY PANEL
// ============================================================================

export const BrakeThermalPanel: React.FC<{
  unit: UnitSystem;
  input: BrakeThermalInput;
  onChange: (next: BrakeThermalInput) => void;
}> = ({ unit, input, onChange }) => {
  const result = useMemo(() => calculateBrakeThermal(input), [input]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      {/* Left Column: Braking Conditions */}
      <aside className="lg:col-span-4 xl:col-span-4 space-y-4">
        <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Vehicle &amp; Brake Parameters
            </h2>
            <span className="text-[10px] font-mono text-blue-600 bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
              Ref 19
            </span>
          </div>

          <div className="space-y-2.5">
            <div>
              <div className="flex justify-between text-[11px] font-medium text-slate-600 mb-0.5">
                <span>Vehicle Total Mass ({unit === 'in' ? 'lb' : 'kg'})</span>
                <span className="font-mono text-slate-900">{fmtMass(input.vehicleMassKg, unit, 0)}</span>
              </div>
              <input
                type="number"
                step="25"
                value={unit === 'in' ? Math.round(input.vehicleMassKg * 2.20462) : input.vehicleMassKg}
                onChange={(e) => {
                  const val = parseFloat(e.target.value) || 0;
                  onChange({ ...input, vehicleMassKg: unit === 'in' ? val / 2.20462 : val });
                }}
                className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-md font-mono"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-0.5">
                  Speed From ({unit === 'in' ? 'mph' : 'km/h'})
                </label>
                <input
                  type="number"
                  step="5"
                  value={unit === 'in' ? Math.round(input.initialSpeedKmh * 0.621371) : input.initialSpeedKmh}
                  onChange={(e) => {
                    const val = parseFloat(e.target.value) || 0;
                    onChange({ ...input, initialSpeedKmh: unit === 'in' ? val / 0.621371 : val });
                  }}
                  className="w-full px-2 py-1 text-xs border border-slate-300 rounded-md font-mono"
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-0.5">
                  Front Bias %
                </label>
                <input
                  type="number"
                  step="1"
                  value={input.frontBrakeBiasPct}
                  onChange={(e) => onChange({ ...input, frontBrakeBiasPct: parseFloat(e.target.value) || 68 })}
                  className="w-full px-2 py-1 text-xs border border-slate-300 rounded-md font-mono"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-0.5">
                  Front Rotor Mass ({unit === 'in' ? 'lb' : 'kg'})
                </label>
                <input
                  type="number"
                  step="0.2"
                  value={unit === 'in' ? Number((input.frontRotorMassKg * 2.20462).toFixed(1)) : input.frontRotorMassKg}
                  onChange={(e) => {
                    const val = parseFloat(e.target.value) || 0;
                    onChange({ ...input, frontRotorMassKg: unit === 'in' ? val / 2.20462 : val });
                  }}
                  className="w-full px-2 py-1 text-xs border border-slate-300 rounded-md font-mono"
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-0.5">
                  Deceleration (g)
                </label>
                <input
                  type="number"
                  step="0.05"
                  value={input.decelerationG}
                  onChange={(e) => onChange({ ...input, decelerationG: parseFloat(e.target.value) || 1.1 })}
                  className="w-full px-2 py-1 text-xs border border-slate-300 rounded-md font-mono"
                />
              </div>
            </div>
          </div>
        </div>
      </aside>

      {/* Right Column: KPIs & Thermal Bar */}
      <div className="lg:col-span-8 xl:col-span-8 space-y-4">
        {/* KPI Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-white border border-slate-200 rounded-lg p-3.5">
          <div>
            <div className="text-[10.5px] uppercase font-bold tracking-wider text-slate-500">
              Total Energy (Ek)
            </div>
            <div className="text-base sm:text-lg font-bold text-slate-900 mt-0.5 font-mono">
              {result.kineticEnergyTotalKJ} kJ
            </div>
            <div className="text-[11px] text-slate-600">
              Front Rotor: {result.frontEnergyPerRotorKJ} kJ
            </div>
          </div>

          <div>
            <div className="text-[10.5px] uppercase font-bold tracking-wider text-slate-500">
              Single-Stop Rise
            </div>
            <div className="text-base sm:text-lg font-bold text-red-600 mt-0.5 font-mono">
              +{result.singleStopTempRiseFrontC}°C
            </div>
            <div className="text-[11px] text-slate-600">
              Peak: {result.finalRotorTempFrontC}°C
            </div>
          </div>

          <div>
            <div className="text-[10.5px] uppercase font-bold tracking-wider text-slate-500">
              Stopping Distance
            </div>
            <div className="text-base sm:text-lg font-bold text-blue-600 mt-0.5 font-mono">
              {result.stoppingDistanceMeters} m
            </div>
            <div className="text-[11px] text-slate-600">
              {result.stoppingDistanceFeet} ft ({result.stoppingTimeSeconds} s)
            </div>
          </div>

          <div>
            <div className="text-[10.5px] uppercase font-bold tracking-wider text-slate-500">
              Peak Braking Power
            </div>
            <div className="text-base sm:text-lg font-bold text-emerald-700 mt-0.5 font-mono">
              {result.peakBrakingPowerHp} HP
            </div>
            <div className="text-[11px] text-slate-600">
              {result.peakBrakingPowerKw} kW
            </div>
          </div>
        </div>

        {/* Rotor Temperature Gauge Bar */}
        <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-600">
              Rotor Operating Temperature Envelope
            </span>
            <span className={`text-xs font-bold ${result.finalRotorTempFrontC > 650 ? 'text-red-600' : 'text-blue-700'}`}>
              {result.thermalStatus}
            </span>
          </div>

          <div className="w-full h-7 bg-slate-100 rounded-md relative overflow-hidden border border-slate-200">
            <div className="h-full bg-emerald-200 absolute left-0" style={{ width: '45%' }} title="Street / Fast Road (<350°C)" />
            <div className="h-full bg-amber-200 absolute left-[45%]" style={{ width: '25%' }} title="Track Club (350-550°C)" />
            <div className="h-full bg-red-200 absolute left-[70%]" style={{ width: '30%' }} title="Severe Fade Danger (>550°C)" />
            <div
              className="h-full w-2 bg-slate-900 absolute top-0 shadow"
              style={{ left: `${Math.min(98, (result.finalRotorTempFrontC / 800) * 100)}%` }}
            />
          </div>

          <div className="flex justify-between text-[11px] font-mono text-slate-500">
            <span>Ambient (20°C)</span>
            <span>Road Limit (350°C)</span>
            <span>Club Race (550°C)</span>
            <span className="text-red-600 font-bold">Fade Danger (750°C)</span>
          </div>
        </div>

        <div className="bg-slate-50 border border-slate-200 rounded-lg p-3.5 text-xs text-slate-700 space-y-1">
          <div className="font-bold text-slate-900 flex items-center gap-1.5">
            <Info className="w-4 h-4 text-blue-600" />
            Thermal Engineering Verdict
          </div>
          <p className="leading-relaxed">{result.verdictNote}</p>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// 20. DAMPER VALVING & SHOCK DYNO PANEL
// ============================================================================

export const DamperDynoPanel: React.FC<{
  unit: UnitSystem;
  input: DamperDynoInput;
  onChange: (next: DamperDynoInput) => void;
}> = ({ unit, input, onChange }) => {
  const result = useMemo(() => calculateDamperDyno(input), [input]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      <aside className="lg:col-span-4 xl:col-span-4 space-y-4">
        <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Damper &amp; Spring Setup
            </h2>
            <span className="text-[10px] font-mono text-blue-600 bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
              Ref 20
            </span>
          </div>

          <div className="space-y-2.5">
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-0.5">
                Corner Sprung Mass ({unit === 'in' ? 'lb' : 'kg'})
              </label>
              <input
                type="number"
                step="10"
                value={unit === 'in' ? Math.round(input.cornerSprungMassKg * 2.20462) : input.cornerSprungMassKg}
                onChange={(e) => {
                  const val = parseFloat(e.target.value) || 0;
                  onChange({ ...input, cornerSprungMassKg: unit === 'in' ? val / 2.20462 : val });
                }}
                className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-md font-mono"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-0.5">
                  Wheel Rate (N/mm)
                </label>
                <input
                  type="number"
                  step="2"
                  value={input.wheelRateNmm}
                  onChange={(e) => onChange({ ...input, wheelRateNmm: parseFloat(e.target.value) || 35 })}
                  className="w-full px-2 py-1 text-xs border border-slate-300 rounded font-mono"
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-0.5">
                  Motion Ratio
                </label>
                <input
                  type="number"
                  step="0.05"
                  value={input.motionRatio}
                  onChange={(e) => onChange({ ...input, motionRatio: parseFloat(e.target.value) || 0.95 })}
                  className="w-full px-2 py-1 text-xs border border-slate-300 rounded font-mono"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-0.5">
                  Rebound Ratio %
                </label>
                <input
                  type="number"
                  step="2"
                  value={input.reboundDampingRatioPct}
                  onChange={(e) => onChange({ ...input, reboundDampingRatioPct: parseFloat(e.target.value) || 68 })}
                  className="w-full px-2 py-1 text-xs border border-slate-300 rounded font-mono"
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-0.5">
                  Bump Ratio %
                </label>
                <input
                  type="number"
                  step="2"
                  value={input.bumpDampingRatioPct}
                  onChange={(e) => onChange({ ...input, bumpDampingRatioPct: parseFloat(e.target.value) || 32 })}
                  className="w-full px-2 py-1 text-xs border border-slate-300 rounded font-mono"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-0.5">
                Valving Characteristic
              </label>
              <select
                value={input.pistonCurveType}
                onChange={(e) =>
                  onChange({
                    ...input,
                    pistonCurveType: e.target.value as typeof input.pistonCurveType,
                  })
                }
                className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded bg-white"
              >
                <option value="digressive">Digressive (Standard Race Shim Stack)</option>
                <option value="linear">Linear (Fixed Bleed Orifice)</option>
                <option value="progressive">Progressive (High-Speed Packing)</option>
              </select>
            </div>
          </div>
        </div>
      </aside>

      <div className="lg:col-span-8 xl:col-span-8 space-y-4">
        {/* KPI Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-white border border-slate-200 rounded-lg p-3.5">
          <div>
            <div className="text-[10.5px] uppercase font-bold tracking-wider text-slate-500">
              Ride Frequency
            </div>
            <div className="text-base sm:text-lg font-bold text-blue-700 mt-0.5 font-mono">
              {result.naturalFrequencyHz} Hz
            </div>
            <div className="text-[11px] text-slate-600">
              Target: 1.8–2.5 Hz (Rally/Track)
            </div>
          </div>

          <div>
            <div className="text-[10.5px] uppercase font-bold tracking-wider text-slate-500">
              Low-Speed Rebound
            </div>
            <div className="text-base sm:text-lg font-bold text-slate-900 mt-0.5 font-mono">
              {result.lowSpeedReboundCoeffNsM} N·s/m
            </div>
            <div className="text-[11px] text-slate-600">
              Bump: {result.lowSpeedBumpCoeffNsM} N·s/m
            </div>
          </div>

          <div>
            <div className="text-[10.5px] uppercase font-bold tracking-wider text-slate-500">
              Rebound @ 10 in/s
            </div>
            <div className="text-base sm:text-lg font-bold text-blue-600 mt-0.5 font-mono">
              {result.points[6]?.reboundForceN} N
            </div>
            <div className="text-[11px] text-slate-600">
              {result.points[6]?.reboundForceLbf} lbf
            </div>
          </div>

          <div>
            <div className="text-[10.5px] uppercase font-bold tracking-wider text-slate-500">
              Bump @ 10 in/s
            </div>
            <div className="text-base sm:text-lg font-bold text-emerald-700 mt-0.5 font-mono">
              {result.points[6]?.bumpForceN} N
            </div>
            <div className="text-[11px] text-slate-600">
              {result.points[6]?.bumpForceLbf} lbf
            </div>
          </div>
        </div>

        {/* Force vs Velocity Dyno Table */}
        <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-2">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-600">
            Shock Dyno Velocity Matrix
          </span>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-[11px] text-slate-600 font-semibold">
                  <th className="py-1.5 px-3">Piston Velocity</th>
                  <th className="py-1.5 px-3">Rebound Force (N)</th>
                  <th className="py-1.5 px-3">Rebound Force (lbf)</th>
                  <th className="py-1.5 px-3">Bump Force (N)</th>
                  <th className="py-1.5 px-3">Bump Force (lbf)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-mono">
                {result.points.map((p) => (
                  <tr key={p.velocityInSec} className="hover:bg-slate-50">
                    <td className="py-1.5 px-3 font-bold text-slate-800">
                      {p.velocityInSec} in/s ({p.velocityMmSec} mm/s)
                    </td>
                    <td className="py-1.5 px-3 text-blue-700 font-bold">{p.reboundForceN} N</td>
                    <td className="py-1.5 px-3 text-slate-600">{p.reboundForceLbf} lbf</td>
                    <td className="py-1.5 px-3 text-emerald-700 font-bold">{p.bumpForceN} N</td>
                    <td className="py-1.5 px-3 text-slate-600">{p.bumpForceLbf} lbf</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// 21. FUEL SURGE TANKS & SWIRL POT PANEL
// ============================================================================

export const SurgeTanksPanel: React.FC<{
  unit: UnitSystem;
  input: SurgeTankInput;
  onChange: (next: SurgeTankInput) => void;
}> = ({ unit, input, onChange }) => {
  const result = useMemo(() => calculateSurgeTanks(input), [input]);

  const handleExportDXF = () => {
    exportSurgeTankDXF(input, result, unit);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      <aside className="lg:col-span-4 xl:col-span-4 space-y-4">
        <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Tank Sizing &amp; Engine
            </h2>
            <span className="text-[10px] font-mono text-blue-600 bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
              Ref 21
            </span>
          </div>

          <div className="space-y-2.5">
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-0.5">
                Tank Geometry Type
              </label>
              <select
                value={input.tankType}
                onChange={(e) =>
                  onChange({
                    ...input,
                    tankType: e.target.value as typeof input.tankType,
                  })
                }
                className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded bg-white"
              >
                <option value="cylindrical-swirl">Cylindrical Swirl Pot (Centrifugal)</option>
                <option value="rectangular-surge">Rectangular Baffled Surge Tank</option>
                <option value="dry-sump-oil">Dry Sump Oil Tank (De-aeration)</option>
              </select>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-0.5">
                  Diameter / Width ({unit})
                </label>
                <input
                  type="number"
                  step={unit === 'in' ? '0.25' : '5'}
                  value={unit === 'in' ? Number(((input.tankDiameterMm || 120) / 25.4).toFixed(2)) : input.tankDiameterMm}
                  onChange={(e) => {
                    const val = parseFloat(e.target.value) || 0;
                    onChange({
                      ...input,
                      tankDiameterMm: unit === 'in' ? val * 25.4 : val,
                      tankWidthMm: unit === 'in' ? val * 25.4 : val,
                    });
                  }}
                  className="w-full px-2 py-1 text-xs border border-slate-300 rounded font-mono"
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-0.5">
                  Height ({unit})
                </label>
                <input
                  type="number"
                  step={unit === 'in' ? '0.5' : '10'}
                  value={unit === 'in' ? Number((input.tankHeightMm / 25.4).toFixed(2)) : input.tankHeightMm}
                  onChange={(e) => {
                    const val = parseFloat(e.target.value) || 0;
                    onChange({ ...input, tankHeightMm: unit === 'in' ? val * 25.4 : val });
                  }}
                  className="w-full px-2 py-1 text-xs border border-slate-300 rounded font-mono"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-0.5">
                  Engine Max HP
                </label>
                <input
                  type="number"
                  step="25"
                  value={input.engineHp}
                  onChange={(e) => onChange({ ...input, engineHp: parseFloat(e.target.value) || 350 })}
                  className="w-full px-2 py-1 text-xs border border-slate-300 rounded font-mono"
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-0.5">
                  Fuel Type
                </label>
                <select
                  value={input.fuelType}
                  onChange={(e) =>
                    onChange({
                      ...input,
                      fuelType: e.target.value as typeof input.fuelType,
                    })
                  }
                  className="w-full px-2 py-1 text-xs border border-slate-300 rounded bg-white"
                >
                  <option value="gasoline">Gasoline / Pump 98</option>
                  <option value="e85">E85 Ethanol (+40% Flow)</option>
                  <option value="race-fuel">Race Fuel</option>
                </select>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={handleExportDXF}
            className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-md shadow-sm transition-colors cursor-pointer mt-2"
          >
            <Download className="w-3.5 h-3.5" />
            Download Tank Wrapper DXF
          </button>
          <div className="grid grid-cols-2 gap-1.5 mt-1.5">
            <button
              type="button"
              onClick={() => exportSurgeTankPDF(input, result, unit, '1to1')}
              className="inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 rounded-md cursor-pointer"
              title="Export exact 1:1 actual-size printable PDF surge tank wrapper"
            >
              <Printer className="w-3.5 h-3.5 text-slate-700" />
              1:1 PDF
            </button>
            <button
              type="button"
              onClick={() => exportSurgeTankPDF(input, result, unit, 'fit-page')}
              className="inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 rounded-md cursor-pointer"
              title="Export scaled Fit-to-Page single-sheet PDF surge tank wrapper"
            >
              <Maximize2 className="w-3.5 h-3.5 text-amber-600" />
              Fit PDF
            </button>
          </div>
        </div>
      </aside>

      <div className="lg:col-span-8 xl:col-span-8 space-y-4">
        {/* KPI Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-white border border-slate-200 rounded-lg p-3.5">
          <div>
            <div className="text-[10.5px] uppercase font-bold tracking-wider text-slate-500">
              Usable Volume
            </div>
            <div className="text-base sm:text-lg font-bold text-blue-700 mt-0.5 font-mono">
              {result.usableVolumeLiters} L
            </div>
            <div className="text-[11px] text-slate-600">
              Gross: {result.grossVolumeLiters} L ({result.grossVolumeUsGal} gal)
            </div>
          </div>

          <div>
            <div className="text-[10.5px] uppercase font-bold tracking-wider text-slate-500">
              Full-Throttle Buffer
            </div>
            <div className="text-base sm:text-lg font-bold text-emerald-700 mt-0.5 font-mono">
              {result.fullThrottleBufferSeconds} s
            </div>
            <div className="text-[11px] text-slate-600">
              Before lift pump cavitation
            </div>
          </div>

          <div>
            <div className="text-[10.5px] uppercase font-bold tracking-wider text-slate-500">
              WOT Consumption
            </div>
            <div className="text-base sm:text-lg font-bold text-slate-900 mt-0.5 font-mono">
              {result.fuelConsumptionLph} LPH
            </div>
            <div className="text-[11px] text-slate-600">
              {result.fuelConsumptionLpm} L/min @ {input.engineHp} HP
            </div>
          </div>

          <div>
            <div className="text-[10.5px] uppercase font-bold tracking-wider text-slate-500">
              Bubble Separation
            </div>
            <div className="text-base sm:text-lg font-bold text-slate-900 mt-0.5 font-mono">
              {result.centrifugalSeparationG} g
            </div>
            <div className="text-[11px] text-slate-600">
              Tangential vortex force
            </div>
          </div>
        </div>

        {/* Plumbing Guide */}
        <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-2">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-600">
            Recommended Plumbing &amp; AN Port Dimensions
          </span>
          <div className="grid grid-cols-3 gap-3 pt-2 font-mono text-xs">
            <div className="p-2.5 bg-slate-50 rounded border border-slate-200">
              <span className="text-[10px] text-slate-500 uppercase font-sans font-bold">Feed to Rail</span>
              <div className="font-bold text-blue-700 mt-1">{result.recommendedOutletAn}</div>
            </div>
            <div className="p-2.5 bg-slate-50 rounded border border-slate-200">
              <span className="text-[10px] text-slate-500 uppercase font-sans font-bold">Inlet From Lift</span>
              <div className="font-bold text-slate-800 mt-1">{result.recommendedInletAn}</div>
            </div>
            <div className="p-2.5 bg-slate-50 rounded border border-slate-200">
              <span className="text-[10px] text-slate-500 uppercase font-sans font-bold">Tank Return/Vent</span>
              <div className="font-bold text-slate-800 mt-1">{result.recommendedVentAn}</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
