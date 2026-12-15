import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ChevronRight,
  Download,
  Gauge,
  Info,
  Maximize2,
  MoveHorizontal,
  Printer,
  RotateCcw,
  Sliders,
  Wind,
  Zap,
} from 'lucide-react';
import { UnitSystem } from '../types/engineering';
import { fmtLen } from '../utils/engineeringRefMath';
import { fmtMass, fmtSpeed } from '../utils/raceRallyRefMath';
import {
  AeroInput,
  calculateAeroBalance,
  calculateConeTransition,
  calculateShaftsAndSplines,
  calculateWheelOffsetAndScrub,
  CONE_PRESETS,
  ConeInput,
  MOTORSPORT_SPLINES,
  ShaftSplineInput,
  SplineSpec,
  WheelOffsetInput,
} from '../utils/raceRallyExtendedMath';
import { exportConeWrapperDXF } from '../utils/engineeringRefExporters';
import { exportConeWrapperPDF } from '../utils/refPdfExporters';

// ============================================================================
// 13. SHEET METAL CONES & EXHAUST MEGAPHONE FLAT PATTERN PANEL
// ============================================================================

export const ConeTransitionPanel: React.FC<{
  unit: UnitSystem;
  input: ConeInput;
  onChange: (next: ConeInput) => void;
}> = ({ unit, input, onChange }) => {
  const result = useMemo(() => calculateConeTransition(input), [input]);

  const handleExportDXF = () => {
    exportConeWrapperDXF(input, result, unit);
  };

  // SVG dimensions for flat wrapper preview
  const svgW = 480;
  const svgH = 260;
  const padding = 28;

  // Scale flat pattern coordinates to fit inside SVG canvas
  const boundW = Math.max(1, result.flatBoundingWidthMm);
  const boundH = Math.max(1, result.flatBoundingHeightMm);
  const scale = Math.min((svgW - padding * 2) / boundW, (svgH - padding * 2) / boundH);

  const cx = svgW / 2;
  const cy = 20;

  const outerPtsStr = result.cutArcOuterPoints
    .map((pt) => `${(cx + pt[0] * scale).toFixed(1)},${(cy + pt[1] * scale).toFixed(1)}`)
    .join(' ');

  const innerPtsStr = result.cutArcInnerPoints
    .map((pt) => `${(cx + pt[0] * scale).toFixed(1)},${(cy + pt[1] * scale).toFixed(1)}`)
    .join(' ');

  const revInnerPtsStr = [...result.cutArcInnerPoints]
    .reverse()
    .map((pt) => `${(cx + pt[0] * scale).toFixed(1)},${(cy + pt[1] * scale).toFixed(1)}`)
    .join(' ');

  const fullContourPolygon = `${outerPtsStr} ${revInnerPtsStr}`;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      {/* Left Column: Inputs & Presets */}
      <aside className="lg:col-span-4 xl:col-span-3 space-y-4">
        <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Cone &amp; Megaphone Inputs
            </h2>
            <span className="text-[10px] font-mono text-blue-600 bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
              Ref 13
            </span>
          </div>

          <div>
            <label className="block text-[11px] font-medium text-slate-600 mb-1">
              Fabrication Presets
            </label>
            <select
              value={input.presetId}
              onChange={(e) => {
                const p = CONE_PRESETS.find((x) => x.id === e.target.value);
                if (p) {
                  onChange({
                    ...input,
                    presetId: p.id,
                    bigDiaMm: p.bigDiaMm,
                    smallDiaMm: p.smallDiaMm,
                    heightMm: p.heightMm,
                    thicknessMm: p.thicknessMm,
                  });
                }
              }}
              className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md"
            >
              {CONE_PRESETS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-2.5">
            <div>
              <div className="flex justify-between text-[11px] font-medium text-slate-600 mb-0.5">
                <span>Base Large Diameter D1 ({unit})</span>
                <span className="font-mono text-slate-900">{fmtLen(input.bigDiaMm, unit, 1, 2)}</span>
              </div>
              <input
                type="number"
                step={unit === 'in' ? '0.1' : '1'}
                value={unit === 'in' ? Number((input.bigDiaMm / 25.4).toFixed(3)) : input.bigDiaMm}
                onChange={(e) => {
                  const val = parseFloat(e.target.value) || 0;
                  onChange({ ...input, bigDiaMm: unit === 'in' ? val * 25.4 : val });
                }}
                className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-md font-mono"
              />
            </div>

            <div>
              <div className="flex justify-between text-[11px] font-medium text-slate-600 mb-0.5">
                <span>Top Small Diameter D2 ({unit})</span>
                <span className="font-mono text-slate-900">{fmtLen(input.smallDiaMm, unit, 1, 2)}</span>
              </div>
              <input
                type="number"
                step={unit === 'in' ? '0.1' : '1'}
                value={unit === 'in' ? Number((input.smallDiaMm / 25.4).toFixed(3)) : input.smallDiaMm}
                onChange={(e) => {
                  const val = parseFloat(e.target.value) || 0;
                  onChange({ ...input, smallDiaMm: unit === 'in' ? val * 25.4 : val });
                }}
                className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-md font-mono"
              />
            </div>

            <div>
              <div className="flex justify-between text-[11px] font-medium text-slate-600 mb-0.5">
                <span>Axial Height H ({unit})</span>
                <span className="font-mono text-slate-900">{fmtLen(input.heightMm, unit, 1, 2)}</span>
              </div>
              <input
                type="number"
                step={unit === 'in' ? '0.1' : '1'}
                value={unit === 'in' ? Number((input.heightMm / 25.4).toFixed(3)) : input.heightMm}
                onChange={(e) => {
                  const val = parseFloat(e.target.value) || 0;
                  onChange({ ...input, heightMm: unit === 'in' ? val * 25.4 : val });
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
                  value={unit === 'in' ? Number((input.thicknessMm / 25.4).toFixed(3)) : input.thicknessMm}
                  onChange={(e) => {
                    const val = parseFloat(e.target.value) || 0;
                    onChange({ ...input, thicknessMm: unit === 'in' ? val * 25.4 : val });
                  }}
                  className="w-full px-2 py-1 text-xs border border-slate-300 rounded-md font-mono"
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-0.5">
                  Material Alloy
                </label>
                <select
                  value={input.materialDensityKgM3}
                  onChange={(e) => onChange({ ...input, materialDensityKgM3: parseFloat(e.target.value) || 7850 })}
                  className="w-full px-2 py-1 text-xs border border-slate-300 rounded-md bg-white"
                >
                  <option value={7850}>Mild / Chromoly (7.85)</option>
                  <option value={8000}>Stainless 304/321 (8.00)</option>
                  <option value={2700}>Aluminum 6061 (2.70)</option>
                  <option value={4500}>Titanium Gr.2 (4.50)</option>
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
            Download Flat Pattern DXF
          </button>
          <div className="grid grid-cols-2 gap-1.5 mt-1.5">
            <button
              type="button"
              onClick={() => exportConeWrapperPDF(input, result, unit, '1to1')}
              className="inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 rounded-md cursor-pointer"
              title="Export exact 1:1 actual-size printable PDF cone flat pattern"
            >
              <Printer className="w-3.5 h-3.5 text-slate-700" />
              1:1 PDF
            </button>
            <button
              type="button"
              onClick={() => exportConeWrapperPDF(input, result, unit, 'fit-page')}
              className="inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 rounded-md cursor-pointer"
              title="Export scaled Fit-to-Page single-sheet PDF cone pattern"
            >
              <Maximize2 className="w-3.5 h-3.5 text-amber-600" />
              Fit PDF
            </button>
          </div>
        </div>
      </aside>

      {/* Right Column: KPIs, Diagrams & Shop Notes */}
      <div className="lg:col-span-8 xl:col-span-9 space-y-4">
        {/* KPI Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-white border border-slate-200 rounded-lg p-3.5">
          <div>
            <div className="text-[10.5px] uppercase font-bold tracking-wider text-slate-500">
              Developed Radii
            </div>
            <div className="text-base sm:text-lg font-bold text-slate-900 mt-0.5 font-mono">
              {fmtLen(result.apexLargeRadiusMm, unit, 1, 2)}
            </div>
            <div className="text-[11px] text-slate-600">
              R2 = {fmtLen(result.apexSmallRadiusMm, unit, 1, 2)}
            </div>
          </div>

          <div>
            <div className="text-[10.5px] uppercase font-bold tracking-wider text-slate-500">
              Sector Angle θ
            </div>
            <div className="text-base sm:text-lg font-bold text-blue-600 mt-0.5 font-mono">
              {result.sectorAngleDeg.toFixed(1)}°
            </div>
            <div className="text-[11px] text-slate-600">
              Slant s = {fmtLen(result.slantHeightMm, unit, 1, 2)}
            </div>
          </div>

          <div>
            <div className="text-[10.5px] uppercase font-bold tracking-wider text-slate-500">
              Large Arc Chord
            </div>
            <div className="text-base sm:text-lg font-bold text-slate-900 mt-0.5 font-mono">
              {fmtLen(result.flatChordLargeMm, unit, 1, 2)}
            </div>
            <div className="text-[11px] text-slate-600">
              Small = {fmtLen(result.flatChordSmallMm, unit, 1, 2)}
            </div>
          </div>

          <div>
            <div className="text-[10.5px] uppercase font-bold tracking-wider text-slate-500">
              Blank Mass &amp; Vol
            </div>
            <div className="text-base sm:text-lg font-bold text-emerald-700 mt-0.5 font-mono">
              {fmtMass(result.massKg, unit, 2)}
            </div>
            <div className="text-[11px] text-slate-600">
              Internal Vol: {result.internalVolumeLiters.toFixed(2)} L
            </div>
          </div>
        </div>

        {/* 2D Flat Pattern Canvas & 3D Conical Geometry Cross-Section */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
          {/* Truncated Cone Elevation Profile */}
          <div className="md:col-span-5 bg-white border border-slate-200 rounded-lg p-4 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-600">
                  Formed Cone Elevation
                </span>
                <span className="text-[11px] font-mono text-slate-500">
                  Taper Half-Angle: {result.halfAngleDeg.toFixed(1)}°
                </span>
              </div>

              <div className="w-full flex items-center justify-center p-2 bg-slate-50 border border-slate-100 rounded">
                <svg viewBox="0 0 200 180" className="w-full h-44">
                  {/* Centerline */}
                  <line x1="100" y1="10" x2="100" y2="170" stroke="#94a3b8" strokeDasharray="4 3" strokeWidth="1" />
                  
                  {/* Truncated cone trapezoid */}
                  <polygon
                    points="70,40 130,40 160,140 40,140"
                    fill="#e0e7ff"
                    stroke="#3b82f6"
                    strokeWidth="2"
                    strokeLinejoin="round"
                  />

                  {/* Top diameter dimension */}
                  <line x1="70" y1="32" x2="130" y2="32" stroke="#475569" strokeWidth="1" markerEnd="url(#arrow)" />
                  <text x="100" y="26" textAnchor="middle" className="text-[9px] fill-slate-700 font-mono font-bold">
                    Ø D2: {fmtLen(result.smallDiaMm, unit, 1, 2)}
                  </text>

                  {/* Base diameter dimension */}
                  <line x1="40" y1="152" x2="160" y2="152" stroke="#475569" strokeWidth="1" />
                  <text x="100" y="164" textAnchor="middle" className="text-[9px] fill-slate-700 font-mono font-bold">
                    Ø D1: {fmtLen(result.bigDiaMm, unit, 1, 2)}
                  </text>

                  {/* Height dimension */}
                  <line x1="28" y1="40" x2="28" y2="140" stroke="#64748b" strokeWidth="1" />
                  <text x="22" y="94" textAnchor="middle" transform="rotate(-90 22 94)" className="text-[9px] fill-slate-700 font-mono">
                    H: {fmtLen(result.heightMm, unit, 1, 2)}
                  </text>

                  {/* Slant height annotation */}
                  <text x="156" y="88" textAnchor="start" className="text-[9px] fill-blue-700 font-mono">
                    s = {fmtLen(result.slantHeightMm, unit, 1, 2)}
                  </text>
                </svg>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 mt-3 text-[11px] pt-2 border-t border-slate-100">
              <div>
                <span className="text-slate-500">Included Taper:</span>{' '}
                <strong className="text-slate-800">{result.includedAngleDeg.toFixed(1)}°</strong>
              </div>
              <div>
                <span className="text-slate-500">Wall Thickness:</span>{' '}
                <strong className="text-slate-800">{fmtLen(input.thicknessMm, unit, 2, 3)}</strong>
              </div>
            </div>
          </div>

          {/* Unfolded Flat Pattern Wrapper SVG */}
          <div className="md:col-span-7 bg-white border border-slate-200 rounded-lg p-4 flex flex-col justify-between">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-600">
                Unfolded Flat Sheet Metal Wrapper Blank
              </span>
              <span className="text-[11px] font-mono text-emerald-700 font-semibold">
                Bounding: {fmtLen(result.flatBoundingWidthMm, unit, 1, 2)} × {fmtLen(result.flatBoundingHeightMm, unit, 1, 2)}
              </span>
            </div>

            <div className="w-full flex items-center justify-center p-2 bg-slate-900 border border-slate-800 rounded">
              <svg viewBox={`0 0 ${svgW} ${svgH}`} className="w-full h-44">
                {/* Construction radial rays from virtual apex */}
                {result.cutArcInnerPoints.length > 0 && result.cutArcOuterPoints.length > 0 && (
                  <>
                    <line
                      x1={cx}
                      y1={cy}
                      x2={(cx + result.cutArcOuterPoints[0][0] * scale).toFixed(1)}
                      y2={(cy + result.cutArcOuterPoints[0][1] * scale).toFixed(1)}
                      stroke="#ef4444"
                      strokeDasharray="3 3"
                      strokeWidth="1"
                    />
                    <line
                      x1={cx}
                      y1={cy}
                      x2={(cx + result.cutArcOuterPoints[result.cutArcOuterPoints.length - 1][0] * scale).toFixed(1)}
                      y2={(cy + result.cutArcOuterPoints[result.cutArcOuterPoints.length - 1][1] * scale).toFixed(1)}
                      stroke="#ef4444"
                      strokeDasharray="3 3"
                      strokeWidth="1"
                    />
                    <line
                      x1={cx}
                      y1={cy}
                      x2={cx}
                      y2={(cy + result.apexLargeRadiusMm * scale).toFixed(1)}
                      stroke="#ef4444"
                      strokeDasharray="4 2"
                      strokeWidth="1"
                    />
                  </>
                )}

                {/* Flat pattern blank polygon */}
                <polygon
                  points={fullContourPolygon}
                  fill="rgba(59, 130, 246, 0.25)"
                  stroke="#38bdf8"
                  strokeWidth="2"
                  strokeLinejoin="round"
                />

                {/* Apex origin marker */}
                <circle cx={cx} cy={cy} r="3" fill="#ef4444" />
                <text x={cx + 6} y={cy + 4} className="text-[9px] fill-red-400 font-mono">
                  Apex
                </text>

                {/* Dimension callouts */}
                <text
                  x={cx}
                  y={svgH - 8}
                  textAnchor="middle"
                  className="text-[10px] fill-amber-300 font-mono font-bold"
                >
                  Developed Arc Angle θ = {result.sectorAngleDeg.toFixed(1)}° · Chord = {fmtLen(result.flatChordLargeMm, unit, 1, 2)}
                </text>
              </svg>
            </div>

            <div className="flex flex-wrap items-center justify-between text-[11px] text-slate-500 mt-3 pt-2 border-t border-slate-100">
              <div>
                Outer Arc L = {fmtLen(Math.PI * (input.bigDiaMm - input.thicknessMm), unit, 1, 2)}
              </div>
              <div>
                Inner Arc L = {fmtLen(Math.PI * (input.smallDiaMm - input.thicknessMm), unit, 1, 2)}
              </div>
              <div className="font-semibold text-slate-700">
                Area: {(result.blankAreaMm2 / (unit === 'in' ? 645.16 : 1)).toFixed(0)} {unit === 'in' ? 'in²' : 'mm²'}
              </div>
            </div>
          </div>
        </div>

        {/* Workshop Rolling & TIG Welding Guide */}
        <div className="bg-slate-50 border border-slate-200 rounded-lg p-3.5 text-xs text-slate-700 space-y-1.5">
          <div className="font-bold text-slate-900 flex items-center gap-1.5">
            <Info className="w-4 h-4 text-blue-600" />
            Sheet Metal Cone Rolling &amp; Welding Discipline
          </div>
          <p className="leading-relaxed">
            1. <strong>Neutral Axis Diameter:</strong> When shearing or laser cutting the flat blank, neutral axis
            bending occurs at mean diameter <span className="font-mono font-semibold">Dm = D - T</span>.
            2. <strong>Roll Direction:</strong> Roll passes must run perpendicular to the apex centerline rays.
            Keep rolls skewed so the small diameter drives at slower surface speed than the large end.
            3. <strong>Weld Joint:</strong> For exhaust collectors and 2-stroke diffusers, run autogenous or 0.8mm
            filler pulsed TIG with Argon back-purge to eliminate root sugaring.
          </p>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// 14. HALFSHAFTS, DRIVESHAFT WHIRLING & MOTORSPORT SPLINE PANEL
// ============================================================================

export const ShaftsSplinesPanel: React.FC<{
  unit: UnitSystem;
  input: ShaftSplineInput;
  onChange: (next: ShaftSplineInput) => void;
}> = ({ unit, input, onChange }) => {
  const result = useMemo(() => calculateShaftsAndSplines(input), [input]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      {/* Left Column: Drivetrain Inputs */}
      <aside className="lg:col-span-4 xl:col-span-3 space-y-4">
        <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Torque &amp; Halfshaft Sizing
            </h2>
            <span className="text-[10px] font-mono text-blue-600 bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
              Ref 14
            </span>
          </div>

          <div className="space-y-2.5">
            <div>
              <div className="flex justify-between text-[11px] font-medium text-slate-600 mb-0.5">
                <span>Engine Max Torque (Nm)</span>
                <span className="font-mono text-slate-900">{input.engineTorqueNm} Nm</span>
              </div>
              <input
                type="number"
                step="10"
                value={input.engineTorqueNm}
                onChange={(e) => onChange({ ...input, engineTorqueNm: parseFloat(e.target.value) || 0 })}
                className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-md font-mono"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-0.5">
                  1st Gear Ratio
                </label>
                <input
                  type="number"
                  step="0.05"
                  value={input.firstGearRatio}
                  onChange={(e) => onChange({ ...input, firstGearRatio: parseFloat(e.target.value) || 2.45 })}
                  className="w-full px-2 py-1 text-xs border border-slate-300 rounded-md font-mono"
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-0.5">
                  Final Drive
                </label>
                <input
                  type="number"
                  step="0.05"
                  value={input.finalDriveRatio}
                  onChange={(e) => onChange({ ...input, finalDriveRatio: parseFloat(e.target.value) || 4.44 })}
                  className="w-full px-2 py-1 text-xs border border-slate-300 rounded-md font-mono"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-0.5">
                  Shock Factor
                </label>
                <select
                  value={input.shockLoadFactor}
                  onChange={(e) => onChange({ ...input, shockLoadFactor: parseFloat(e.target.value) || 1.6 })}
                  className="w-full px-2 py-1 text-xs border border-slate-300 rounded-md bg-white"
                >
                  <option value={1.2}>1.2x (Rolling Track)</option>
                  <option value={1.6}>1.6x (Rally Tarmac)</option>
                  <option value={2.0}>2.0x (Rally Gravel / Rut)</option>
                  <option value={2.4}>2.4x (Slick Drag Launch)</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-0.5">
                  Shaft Waist Ø ({unit})
                </label>
                <input
                  type="number"
                  step={unit === 'in' ? '0.05' : '1'}
                  value={unit === 'in' ? Number((input.shaftDiameterMm / 25.4).toFixed(3)) : input.shaftDiameterMm}
                  onChange={(e) => {
                    const val = parseFloat(e.target.value) || 0;
                    onChange({ ...input, shaftDiameterMm: unit === 'in' ? val * 25.4 : val });
                  }}
                  className="w-full px-2 py-1 text-xs border border-slate-300 rounded-md font-mono"
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between text-[11px] font-medium text-slate-600 mb-0.5">
                <span>Active Shaft Length ({unit})</span>
                <span className="font-mono text-slate-900">{fmtLen(input.shaftLengthMm, unit, 0, 1)}</span>
              </div>
              <input
                type="number"
                step={unit === 'in' ? '0.5' : '10'}
                value={unit === 'in' ? Number((input.shaftLengthMm / 25.4).toFixed(1)) : input.shaftLengthMm}
                onChange={(e) => {
                  const val = parseFloat(e.target.value) || 0;
                  onChange({ ...input, shaftLengthMm: unit === 'in' ? val * 25.4 : val });
                }}
                className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-md font-mono"
              />
            </div>

            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-0.5">
                Shaft Steel Grade (Yield MPa)
              </label>
              <select
                value={input.shaftMaterialYieldMPa}
                onChange={(e) => onChange({ ...input, shaftMaterialYieldMPa: parseFloat(e.target.value) || 1150 })}
                className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-md bg-white"
              >
                <option value={1500}>300M Aerospace Ultra (1500 MPa)</option>
                <option value={1150}>4340 / EN24T Heat Treated (1150 MPa)</option>
                <option value={850}>EN19 / 4140 Chromoly (850 MPa)</option>
                <option value={500}>1045 Carbon Steel OEM (500 MPa)</option>
              </select>
            </div>
          </div>
        </div>

        {/* Driveshaft / Propshaft Inputs */}
        <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Propshaft Whirling Inputs
          </h2>

          <div className="space-y-2">
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-0.5">
                  Length L ({unit})
                </label>
                <input
                  type="number"
                  step={unit === 'in' ? '0.5' : '20'}
                  value={unit === 'in' ? Number((input.propshaftLengthMm / 25.4).toFixed(1)) : input.propshaftLengthMm}
                  onChange={(e) => {
                    const val = parseFloat(e.target.value) || 0;
                    onChange({ ...input, propshaftLengthMm: unit === 'in' ? val * 25.4 : val });
                  }}
                  className="w-full px-2 py-1 text-xs border border-slate-300 rounded-md font-mono"
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-0.5">
                  Tube OD ({unit})
                </label>
                <input
                  type="number"
                  step={unit === 'in' ? '0.1' : '1'}
                  value={unit === 'in' ? Number((input.propshaftOdMm / 25.4).toFixed(2)) : input.propshaftOdMm}
                  onChange={(e) => {
                    const val = parseFloat(e.target.value) || 0;
                    onChange({ ...input, propshaftOdMm: unit === 'in' ? val * 25.4 : val });
                  }}
                  className="w-full px-2 py-1 text-xs border border-slate-300 rounded-md font-mono"
                />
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
                  value={unit === 'in' ? Number((input.propshaftWallMm / 25.4).toFixed(3)) : input.propshaftWallMm}
                  onChange={(e) => {
                    const val = parseFloat(e.target.value) || 0;
                    onChange({ ...input, propshaftWallMm: unit === 'in' ? val * 25.4 : val });
                  }}
                  className="w-full px-2 py-1 text-xs border border-slate-300 rounded-md font-mono"
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-0.5">
                  Material
                </label>
                <select
                  value={input.propshaftMaterial}
                  onChange={(e) => onChange({ ...input, propshaftMaterial: e.target.value as 'steel' | 'aluminum' | 'carbon' })}
                  className="w-full px-2 py-1 text-xs border border-slate-300 rounded-md bg-white"
                >
                  <option value="steel">Steel (CDS/DOM)</option>
                  <option value="aluminum">Aluminum 6061-T6</option>
                  <option value="carbon">Carbon Fiber Composite</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-0.5">
                  Max Engine RPM
                </label>
                <input
                  type="number"
                  step="250"
                  value={input.maxEngineRpm}
                  onChange={(e) => onChange({ ...input, maxEngineRpm: parseInt(e.target.value, 10) || 7500 })}
                  className="w-full px-2 py-1 text-xs border border-slate-300 rounded-md font-mono"
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-0.5">
                  Top Gear Ratio
                </label>
                <input
                  type="number"
                  step="0.05"
                  value={input.overdriveRatio}
                  onChange={(e) => onChange({ ...input, overdriveRatio: parseFloat(e.target.value) || 1.0 })}
                  className="w-full px-2 py-1 text-xs border border-slate-300 rounded-md font-mono"
                />
              </div>
            </div>
          </div>
        </div>
      </aside>

      {/* Right Column: Calculations & Comparison Tables */}
      <div className="lg:col-span-8 xl:col-span-9 space-y-4">
        {/* KPI Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-white border border-slate-200 rounded-lg p-3.5">
          <div>
            <div className="text-[10.5px] uppercase font-bold tracking-wider text-slate-500">
              Halfshaft Torque
            </div>
            <div className="text-base sm:text-lg font-bold text-slate-900 mt-0.5 font-mono">
              {Math.round(result.halfshaftTorquePerSideNm)} Nm
            </div>
            <div className="text-[11px] text-slate-600">
              Diff Total: {Math.round(result.wheelTorquePeakNm)} Nm
            </div>
          </div>

          <div>
            <div className="text-[10.5px] uppercase font-bold tracking-wider text-slate-500">
              Torsional Stress
            </div>
            <div className={`text-base sm:text-lg font-bold mt-0.5 font-mono ${result.halfshaftSafetyFactor < 1.0 ? 'text-red-600' : result.halfshaftSafetyFactor < 1.3 ? 'text-amber-600' : 'text-emerald-600'}`}>
              {Math.round(result.torsionalShearStressMPa)} MPa
            </div>
            <div className="text-[11px] text-slate-600">
              SF = <strong>{result.halfshaftSafetyFactor.toFixed(2)}x</strong> · Twist {result.halfshaftTwistDeg.toFixed(1)}°
            </div>
          </div>

          <div>
            <div className="text-[10.5px] uppercase font-bold tracking-wider text-slate-500">
              Whirling Critical RPM
            </div>
            <div className={`text-base sm:text-lg font-bold mt-0.5 font-mono ${result.whirlingSafetyFactor < 1.15 ? 'text-red-600' : 'text-blue-600'}`}>
              {result.criticalWhirlingRpm} RPM
            </div>
            <div className="text-[11px] text-slate-600">
              Safe 85%: {result.safeContinuousRpm} RPM
            </div>
          </div>

          <div>
            <div className="text-[10.5px] uppercase font-bold tracking-wider text-slate-500">
              Whirling Margin
            </div>
            <div className={`text-base sm:text-lg font-bold mt-0.5 font-mono ${result.whirlingSafetyFactor < 1.15 ? 'text-red-600' : 'text-emerald-700'}`}>
              {result.whirlingSafetyFactor.toFixed(2)}x
            </div>
            <div className="text-[11px] text-slate-600">
              Prop Wt: {fmtMass(result.propshaftWeightKg, unit, 1)}
            </div>
          </div>
        </div>

        {/* Warnings & Verdict Banners */}
        {result.warnings.length > 0 && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-3 space-y-1">
            <div className="flex items-center gap-1.5 text-xs font-bold text-red-800">
              <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
              Critical Drivetrain Warnings:
            </div>
            {result.warnings.map((w, idx) => (
              <p key={idx} className="text-xs text-red-700 ml-5">
                {w}
              </p>
            ))}
          </div>
        )}

        {/* Visual Propshaft Whirling Speed Gauge */}
        <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-600">
              Propshaft Whirling Resonance vs Operational RPM
            </span>
            <span className="text-xs font-semibold text-slate-700">{result.propshaftVerdict}</span>
          </div>

          <div className="space-y-1.5">
            <div className="w-full h-7 bg-slate-100 rounded-md relative overflow-hidden border border-slate-200">
              {/* Safe continuous 85% zone */}
              <div
                className="h-full bg-emerald-100 border-r-2 border-emerald-500 absolute left-0 top-0"
                style={{ width: `${Math.min(100, (result.safeContinuousRpm / (result.criticalWhirlingRpm * 1.15)) * 100)}%` }}
              />
              {/* Critical resonance mark */}
              <div
                className="h-full w-1 bg-red-600 absolute top-0"
                style={{ left: `${Math.min(100, (result.criticalWhirlingRpm / (result.criticalWhirlingRpm * 1.15)) * 100)}%` }}
                title={`Critical Whirling: ${result.criticalWhirlingRpm} RPM`}
              />
              {/* Max operating RPM indicator needle */}
              <div
                className="h-full w-2 bg-blue-700 absolute top-0 shadow"
                style={{ left: `${Math.min(100, (result.propshaftMaxRpm / (result.criticalWhirlingRpm * 1.15)) * 100)}%` }}
                title={`Max Propshaft Operational Speed: ${result.propshaftMaxRpm} RPM`}
              />
            </div>

            <div className="flex justify-between text-[11px] font-mono text-slate-500">
              <span>0 RPM</span>
              <span className="text-blue-700 font-bold">Max Op: {result.propshaftMaxRpm} RPM</span>
              <span className="text-emerald-700">85% Limit: {result.safeContinuousRpm} RPM</span>
              <span className="text-red-600 font-bold">Critical: {result.criticalWhirlingRpm} RPM</span>
            </div>
          </div>
        </div>

        {/* Motorsport Spline Catalog & Selection Table */}
        <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-600">
              Standard Motorsport Splines &amp; Halfshaft Flanges
            </span>
            <span className="text-[11px] text-slate-500">Click any row to test safety margin</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-[11px] text-slate-600 font-semibold">
                  <th className="py-2 px-2.5">Spline Designation</th>
                  <th className="py-2 px-2">Teeth</th>
                  <th className="py-2 px-2">Major Ø</th>
                  <th className="py-2 px-2">Minor Ø</th>
                  <th className="py-2 px-2">Angle</th>
                  <th className="py-2 px-2">Torque Cap</th>
                  <th className="py-2 px-2">SF</th>
                  <th className="py-2 px-2.5">Typical Application</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {MOTORSPORT_SPLINES.map((s) => {
                  const sf = s.torqueCapacityNm / Math.max(1, result.halfshaftTorquePerSideNm);
                  const isSelected = s.id === input.selectedSplineId;
                  return (
                    <tr
                      key={s.id}
                      onClick={() => onChange({ ...input, selectedSplineId: s.id })}
                      className={`cursor-pointer transition-colors ${
                        isSelected
                          ? 'bg-blue-50/80 font-semibold text-blue-900'
                          : 'hover:bg-slate-50 text-slate-700'
                      }`}
                    >
                      <td className="py-2 px-2.5">
                        <div className="flex items-center gap-1.5">
                          {isSelected && <CheckCircle2 className="w-3.5 h-3.5 text-blue-600 shrink-0" />}
                          <span>{s.name}</span>
                        </div>
                      </td>
                      <td className="py-2 px-2 font-mono">{s.teeth}</td>
                      <td className="py-2 px-2 font-mono">{s.majorDiaMm} mm</td>
                      <td className="py-2 px-2 font-mono">{s.minorDiaMm} mm</td>
                      <td className="py-2 px-2">{s.pressureAngleDeg}°</td>
                      <td className="py-2 px-2 font-mono font-bold">{s.torqueCapacityNm} Nm</td>
                      <td className="py-2 px-2 font-mono">
                        <span className={`px-1.5 py-0.5 rounded text-[10px] ${sf < 1.0 ? 'bg-red-100 text-red-800' : sf < 1.25 ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800'}`}>
                          {sf.toFixed(2)}x
                        </span>
                      </td>
                      <td className="py-2 px-2.5 text-[11px] text-slate-500 max-w-xs truncate">
                        {s.typicalApplication}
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
  );
};

// ============================================================================
// 15. WHEEL OFFSET (ET), BACKSPACING & SCRUB RADIUS PANEL
// ============================================================================

export const WheelOffsetScrubPanel: React.FC<{
  unit: UnitSystem;
  input: WheelOffsetInput;
  onChange: (next: WheelOffsetInput) => void;
}> = ({ unit, input, onChange }) => {
  const result = useMemo(() => calculateWheelOffsetAndScrub(input), [input]);

  const updateStock = (partial: Partial<WheelOffsetInput['stockWheel']>) => {
    onChange({ ...input, stockWheel: { ...input.stockWheel, ...partial } });
  };

  const updateNew = (partial: Partial<WheelOffsetInput['newWheel']>) => {
    onChange({ ...input, newWheel: { ...input.newWheel, ...partial } });
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      {/* Left Column: Side-by-side Stock vs New Wheel Inputs */}
      <aside className="lg:col-span-4 xl:col-span-4 space-y-4">
        {/* Quick Presets */}
        <div className="bg-white border border-slate-200 rounded-lg p-3.5 space-y-2">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Wheel Geometry Presets
            </h2>
            <span className="text-[10px] font-mono text-blue-600 bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
              Ref 15
            </span>
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() =>
                onChange({
                  ...input,
                  stockWheel: { rimWidthIn: 6.0, rimDiaIn: 13, offsetEtMm: 32, spacerMm: 0, tireWidthMm: 185, tireAspectPct: 60 },
                  newWheel: { rimWidthIn: 7.5, rimDiaIn: 13, offsetEtMm: 12, spacerMm: 0, tireWidthMm: 205, tireAspectPct: 60 },
                })
              }
              className="text-left p-1.5 rounded border border-slate-200 hover:bg-slate-50 text-[11px] cursor-pointer"
            >
              <div className="font-semibold text-slate-800">Escort Tarmac 7.5x13</div>
              <div className="text-[10px] text-slate-500">From 6.0 ET32 to 7.5 ET12</div>
            </button>
            <button
              type="button"
              onClick={() =>
                onChange({
                  ...input,
                  stockWheel: { rimWidthIn: 6.0, rimDiaIn: 13, offsetEtMm: 19, spacerMm: 0, tireWidthMm: 175, tireAspectPct: 70 },
                  newWheel: { rimWidthIn: 8.0, rimDiaIn: 13, offsetEtMm: -12, spacerMm: 10, tireWidthMm: 235, tireAspectPct: 50 },
                })
              }
              className="text-left p-1.5 rounded border border-slate-200 hover:bg-slate-50 text-[11px] cursor-pointer"
            >
              <div className="font-semibold text-slate-800">Grp 4 Rally Deep Dish</div>
              <div className="text-[10px] text-slate-500">8.0x13 ET-12 + 10mm Spacer</div>
            </button>
            <button
              type="button"
              onClick={() =>
                onChange({
                  ...input,
                  stockWheel: { rimWidthIn: 7.0, rimDiaIn: 15, offsetEtMm: 25, spacerMm: 0, tireWidthMm: 195, tireAspectPct: 55 },
                  newWheel: { rimWidthIn: 8.5, rimDiaIn: 15, offsetEtMm: 15, spacerMm: 0, tireWidthMm: 225, tireAspectPct: 50 },
                })
              }
              className="text-left p-1.5 rounded border border-slate-200 hover:bg-slate-50 text-[11px] cursor-pointer"
            >
              <div className="font-semibold text-slate-800">Classic 911 / RWD</div>
              <div className="text-[10px] text-slate-500">7.0 ET25 to 8.5 ET15</div>
            </button>
            <button
              type="button"
              onClick={() =>
                onChange({
                  ...input,
                  stockWheel: { rimWidthIn: 7.5, rimDiaIn: 17, offsetEtMm: 45, spacerMm: 0, tireWidthMm: 215, tireAspectPct: 45 },
                  newWheel: { rimWidthIn: 8.5, rimDiaIn: 18, offsetEtMm: 35, spacerMm: 5, tireWidthMm: 245, tireAspectPct: 40 },
                })
              }
              className="text-left p-1.5 rounded border border-slate-200 hover:bg-slate-50 text-[11px] cursor-pointer"
            >
              <div className="font-semibold text-slate-800">Touring Car 18&quot;</div>
              <div className="text-[10px] text-slate-500">Wide track upgrade</div>
            </button>
          </div>
        </div>

        {/* Side-by-side Configuration Cards */}
        <div className="grid grid-cols-2 gap-3">
          {/* Stock Wheel Setup */}
          <div className="bg-white border border-slate-200 rounded-lg p-3 space-y-2">
            <div className="text-xs font-bold text-slate-700 pb-1 border-b border-slate-100 flex items-center justify-between">
              <span>Stock Setup</span>
              <span className="w-2.5 h-2.5 rounded-full bg-slate-400" />
            </div>

            <div>
              <label className="block text-[10px] font-medium text-slate-500">Rim Width (in)</label>
              <input
                type="number"
                step="0.5"
                value={input.stockWheel.rimWidthIn}
                onChange={(e) => updateStock({ rimWidthIn: parseFloat(e.target.value) || 6.0 })}
                className="w-full px-2 py-1 text-xs border border-slate-300 rounded font-mono"
              />
            </div>

            <div>
              <label className="block text-[10px] font-medium text-slate-500">Rim Dia (in)</label>
              <input
                type="number"
                step="1"
                value={input.stockWheel.rimDiaIn}
                onChange={(e) => updateStock({ rimDiaIn: parseFloat(e.target.value) || 13 })}
                className="w-full px-2 py-1 text-xs border border-slate-300 rounded font-mono"
              />
            </div>

            <div>
              <label className="block text-[10px] font-medium text-slate-500">Offset ET (mm)</label>
              <input
                type="number"
                step="1"
                value={input.stockWheel.offsetEtMm}
                onChange={(e) => updateStock({ offsetEtMm: parseFloat(e.target.value) || 0 })}
                className="w-full px-2 py-1 text-xs border border-slate-300 rounded font-mono"
              />
            </div>

            <div>
              <label className="block text-[10px] font-medium text-slate-500">Spacer (mm)</label>
              <input
                type="number"
                step="1"
                value={input.stockWheel.spacerMm}
                onChange={(e) => updateStock({ spacerMm: parseFloat(e.target.value) || 0 })}
                className="w-full px-2 py-1 text-xs border border-slate-300 rounded font-mono"
              />
            </div>

            <div>
              <label className="block text-[10px] font-medium text-slate-500">Tire (Width / Aspect)</label>
              <div className="grid grid-cols-2 gap-1">
                <input
                  type="number"
                  step="10"
                  value={input.stockWheel.tireWidthMm}
                  onChange={(e) => updateStock({ tireWidthMm: parseFloat(e.target.value) || 185 })}
                  className="w-full px-1.5 py-1 text-xs border border-slate-300 rounded font-mono"
                />
                <input
                  type="number"
                  step="5"
                  value={input.stockWheel.tireAspectPct}
                  onChange={(e) => updateStock({ tireAspectPct: parseFloat(e.target.value) || 60 })}
                  className="w-full px-1.5 py-1 text-xs border border-slate-300 rounded font-mono"
                />
              </div>
            </div>
          </div>

          {/* New / Modified Wheel Setup */}
          <div className="bg-white border-2 border-blue-400 rounded-lg p-3 space-y-2">
            <div className="text-xs font-bold text-blue-900 pb-1 border-b border-blue-100 flex items-center justify-between">
              <span>New Setup</span>
              <span className="w-2.5 h-2.5 rounded-full bg-blue-600" />
            </div>

            <div>
              <label className="block text-[10px] font-medium text-slate-500">Rim Width (in)</label>
              <input
                type="number"
                step="0.5"
                value={input.newWheel.rimWidthIn}
                onChange={(e) => updateNew({ rimWidthIn: parseFloat(e.target.value) || 7.5 })}
                className="w-full px-2 py-1 text-xs border border-blue-300 rounded font-mono"
              />
            </div>

            <div>
              <label className="block text-[10px] font-medium text-slate-500">Rim Dia (in)</label>
              <input
                type="number"
                step="1"
                value={input.newWheel.rimDiaIn}
                onChange={(e) => updateNew({ rimDiaIn: parseFloat(e.target.value) || 13 })}
                className="w-full px-2 py-1 text-xs border border-blue-300 rounded font-mono"
              />
            </div>

            <div>
              <label className="block text-[10px] font-medium text-slate-500">Offset ET (mm)</label>
              <input
                type="number"
                step="1"
                value={input.newWheel.offsetEtMm}
                onChange={(e) => updateNew({ offsetEtMm: parseFloat(e.target.value) || 0 })}
                className="w-full px-2 py-1 text-xs border border-blue-300 rounded font-mono"
              />
            </div>

            <div>
              <label className="block text-[10px] font-medium text-slate-500">Spacer (mm)</label>
              <input
                type="number"
                step="1"
                value={input.newWheel.spacerMm}
                onChange={(e) => updateNew({ spacerMm: parseFloat(e.target.value) || 0 })}
                className="w-full px-2 py-1 text-xs border border-blue-300 rounded font-mono"
              />
            </div>

            <div>
              <label className="block text-[10px] font-medium text-slate-500">Tire (Width / Aspect)</label>
              <div className="grid grid-cols-2 gap-1">
                <input
                  type="number"
                  step="10"
                  value={input.newWheel.tireWidthMm}
                  onChange={(e) => updateNew({ tireWidthMm: parseFloat(e.target.value) || 205 })}
                  className="w-full px-1.5 py-1 text-xs border border-blue-300 rounded font-mono"
                />
                <input
                  type="number"
                  step="5"
                  value={input.newWheel.tireAspectPct}
                  onChange={(e) => updateNew({ tireAspectPct: parseFloat(e.target.value) || 60 })}
                  className="w-full px-1.5 py-1 text-xs border border-blue-300 rounded font-mono"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Kingpin & Suspension Geometry Inputs */}
        <div className="bg-white border border-slate-200 rounded-lg p-3 space-y-2">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Suspension Kingpin Geometry
          </h3>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[10px] font-medium text-slate-500">KPI Angle (°)</label>
              <input
                type="number"
                step="0.5"
                value={input.kingpinAngleDeg}
                onChange={(e) => onChange({ ...input, kingpinAngleDeg: parseFloat(e.target.value) || 11.5 })}
                className="w-full px-2 py-1 text-xs border border-slate-300 rounded font-mono"
              />
            </div>
            <div>
              <label className="block text-[10px] font-medium text-slate-500">Ground Line Offset (mm)</label>
              <input
                type="number"
                step="1"
                value={input.kingpinGroundXOffsetMm}
                onChange={(e) => onChange({ ...input, kingpinGroundXOffsetMm: parseFloat(e.target.value) || 42 })}
                className="w-full px-2 py-1 text-xs border border-slate-300 rounded font-mono"
              />
            </div>
          </div>
        </div>
      </aside>

      {/* Right Column: Visual Comparison, Scrub Vector & Metrics */}
      <div className="lg:col-span-8 xl:col-span-8 space-y-4">
        {/* KPI Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-white border border-slate-200 rounded-lg p-3.5">
          <div>
            <div className="text-[10.5px] uppercase font-bold tracking-wider text-slate-500">
              Inner Strut Clearance
            </div>
            <div className={`text-base sm:text-lg font-bold mt-0.5 font-mono ${result.innerStrutClearanceDeltaMm < 0 ? 'text-red-600' : 'text-emerald-700'}`}>
              {result.innerStrutClearanceDeltaMm >= 0 ? '+' : ''}{result.innerStrutClearanceDeltaMm.toFixed(1)} mm
            </div>
            <div className="text-[11px] text-slate-600">
              {result.innerStrutClearanceDeltaMm < 0 ? 'CLOSER to strut' : 'More inner clearance'}
            </div>
          </div>

          <div>
            <div className="text-[10.5px] uppercase font-bold tracking-wider text-slate-500">
              Outer Fender Poke
            </div>
            <div className={`text-base sm:text-lg font-bold mt-0.5 font-mono ${result.outerFenderPokeDeltaMm > 15 ? 'text-amber-600' : 'text-blue-600'}`}>
              {result.outerFenderPokeDeltaMm >= 0 ? '+' : ''}{result.outerFenderPokeDeltaMm.toFixed(1)} mm
            </div>
            <div className="text-[11px] text-slate-600">
              Frontspacing: {result.modified.frontspacingIn.toFixed(2)}&quot;
            </div>
          </div>

          <div>
            <div className="text-[10.5px] uppercase font-bold tracking-wider text-slate-500">
              Scrub Radius
            </div>
            <div className="text-base sm:text-lg font-bold text-slate-900 mt-0.5 font-mono">
              {result.modified.scrubRadiusMm.toFixed(1)} mm
            </div>
            <div className="text-[11px] text-slate-600">
              Δ {result.scrubRadiusDeltaMm >= 0 ? '+' : ''}{result.scrubRadiusDeltaMm.toFixed(1)} mm ({result.modified.scrubClassification})
            </div>
          </div>

          <div>
            <div className="text-[10.5px] uppercase font-bold tracking-wider text-slate-500">
              Speedometer Error
            </div>
            <div className="text-base sm:text-lg font-bold text-slate-900 mt-0.5 font-mono">
              {result.speedometerErrorPct >= 0 ? '+' : ''}{result.speedometerErrorPct.toFixed(2)}%
            </div>
            <div className="text-[11px] text-slate-600">
              Tire Dia: {(result.modified.tireRadiusMm * 2).toFixed(0)} mm
            </div>
          </div>
        </div>

        {/* Visual Wheel Cross-Section & Kingpin Scrub Line Diagram */}
        <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-600">
              Wheel Section &amp; Kingpin Scrub Radius Vector
            </span>
            <div className="flex items-center gap-3 text-xs">
              <span className="inline-flex items-center gap-1.5 text-slate-500">
                <span className="w-3 h-0.5 bg-slate-400 border-dashed" /> Stock Wheel
              </span>
              <span className="inline-flex items-center gap-1.5 text-blue-600 font-bold">
                <span className="w-3 h-1 bg-blue-600" /> New Wheel
              </span>
            </div>
          </div>

          <div className="w-full flex items-center justify-center p-3 bg-slate-900 border border-slate-800 rounded">
            <svg viewBox="0 0 540 240" className="w-full h-56">
              {/* Ground Plane */}
              <line x1="20" y1="210" x2="520" y2="210" stroke="#64748b" strokeWidth="2" />
              <text x="30" y="226" className="text-[9px] fill-slate-400 font-mono">
                GROUND ROAD PLANE
              </text>

              {/* Hub Mounting Face (x = 240) */}
              <line x1="240" y1="30" x2="240" y2="190" stroke="#cbd5e1" strokeWidth="3" />
              <text x="240" y="24" textAnchor="middle" className="text-[9px] fill-slate-300 font-bold font-mono">
                HUB FACE
              </text>

              {/* Inner Strut Obstacle Representation (Inboard x < 130) */}
              <rect x="70" y="40" width="30" height="120" rx="4" fill="#334155" stroke="#475569" strokeWidth="1" />
              <text x="85" y="105" textAnchor="middle" transform="rotate(-90 85 105)" className="text-[9px] fill-slate-300 font-mono">
                STRUT / COILOVER
              </text>

              {/* Stock Wheel Outline (dashed gray) */}
              {/* Center at 240 - effectiveET */}
              {(() => {
                const stockEt = result.stock.effectiveEtMm;
                const stockHalfW = (result.stock.totalWidthMm / 2);
                const stockLeft = 240 - stockEt - stockHalfW;
                const stockRight = 240 - stockEt + stockHalfW;
                const stockRadiusScale = 0.28;
                const stockTop = 210 - result.stock.tireRadiusMm * stockRadiusScale * 2;
                return (
                  <rect
                    x={stockLeft}
                    y={stockTop}
                    width={stockRight - stockLeft}
                    height={210 - stockTop}
                    fill="none"
                    stroke="#94a3b8"
                    strokeWidth="1.5"
                    strokeDasharray="4 3"
                    rx="4"
                  />
                );
              })()}

              {/* New Wheel Outline (solid blue) */}
              {(() => {
                const newEt = result.modified.effectiveEtMm;
                const newHalfW = (result.modified.totalWidthMm / 2);
                const newLeft = 240 - newEt - newHalfW;
                const newRight = 240 - newEt + newHalfW;
                const newRadiusScale = 0.28;
                const newTop = 210 - result.modified.tireRadiusMm * newRadiusScale * 2;
                const newCenter = 240 - newEt;
                const kpiGroundX = 240 - (input.kingpinGroundXOffsetMm || 42);

                return (
                  <>
                    <rect
                      x={newLeft}
                      y={newTop}
                      width={newRight - newLeft}
                      height={210 - newTop}
                      fill="rgba(59, 130, 246, 0.2)"
                      stroke="#3b82f6"
                      strokeWidth="2.5"
                      rx="4"
                    />

                    {/* New Tire Centerline */}
                    <line x1={newCenter} y1={newTop - 8} x2={newCenter} y2="210" stroke="#60a5fa" strokeWidth="1.5" strokeDasharray="3 2" />
                    <text x={newCenter} y={newTop - 12} textAnchor="middle" className="text-[9px] fill-blue-300 font-mono">
                      Rim Center (ET {result.modified.effectiveEtMm.toFixed(0)})
                    </text>

                    {/* Kingpin Steering Axis Inclination Line */}
                    <line x1="285" y1="40" x2={kpiGroundX} y2="210" stroke="#f59e0b" strokeWidth="2" strokeDasharray="5 3" />
                    <circle cx={kpiGroundX} cy="210" r="4" fill="#f59e0b" />
                    <text x={kpiGroundX - 10} y="226" textAnchor="end" className="text-[9px] fill-amber-400 font-mono font-bold">
                      KPI Ground Point
                    </text>

                    {/* Scrub Radius Dimension on Ground */}
                    <line x1={kpiGroundX} y1="205" x2={newCenter} y2="205" stroke="#ef4444" strokeWidth="3" />
                    <circle cx={newCenter} cy="210" r="3" fill="#60a5fa" />
                    <text
                      x={(kpiGroundX + newCenter) / 2}
                      y="198"
                      textAnchor="middle"
                      className="text-[10px] fill-red-400 font-mono font-bold"
                    >
                      Scrub Radius = {result.modified.scrubRadiusMm.toFixed(1)} mm
                    </text>
                  </>
                );
              })()}
            </svg>
          </div>
        </div>

        {/* Detailed Side-by-Side Comparison Metrics Table */}
        <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-2">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-600">
            Geometric Comparison Table
          </span>

          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-[11px] text-slate-600 font-semibold">
                <th className="py-2 px-3">Metric</th>
                <th className="py-2 px-3">Stock Setup</th>
                <th className="py-2 px-3">New Setup</th>
                <th className="py-2 px-3">Net Difference (Δ)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-mono">
              <tr>
                <td className="py-2 px-3 font-sans text-slate-600">Rim Spec</td>
                <td className="py-2 px-3">{input.stockWheel.rimWidthIn}&quot; × {input.stockWheel.rimDiaIn}&quot; ET{input.stockWheel.offsetEtMm}</td>
                <td className="py-2 px-3 font-bold text-blue-900">{input.newWheel.rimWidthIn}&quot; × {input.newWheel.rimDiaIn}&quot; ET{input.newWheel.offsetEtMm}</td>
                <td className="py-2 px-3 font-sans font-semibold">{(input.newWheel.rimWidthIn - input.stockWheel.rimWidthIn).toFixed(1)}&quot; wider rim</td>
              </tr>
              <tr>
                <td className="py-2 px-3 font-sans text-slate-600">Backspacing</td>
                <td className="py-2 px-3">{result.stock.backspacingIn.toFixed(2)}&quot; ({result.stock.backspacingMm.toFixed(1)} mm)</td>
                <td className="py-2 px-3 font-bold text-blue-900">{result.modified.backspacingIn.toFixed(2)}&quot; ({result.modified.backspacingMm.toFixed(1)} mm)</td>
                <td className="py-2 px-3 text-slate-700">{(result.modified.backspacingIn - result.stock.backspacingIn).toFixed(2)}&quot; ({(result.modified.backspacingMm - result.stock.backspacingMm).toFixed(1)} mm)</td>
              </tr>
              <tr>
                <td className="py-2 px-3 font-sans text-slate-600">Outer Poke (Frontspacing)</td>
                <td className="py-2 px-3">{result.stock.frontspacingIn.toFixed(2)}&quot; ({result.stock.frontspacingMm.toFixed(1)} mm)</td>
                <td className="py-2 px-3 font-bold text-blue-900">{result.modified.frontspacingIn.toFixed(2)}&quot; ({result.modified.frontspacingMm.toFixed(1)} mm)</td>
                <td className="py-2 px-3 font-bold text-blue-700">+{result.outerFenderPokeDeltaMm.toFixed(1)} mm poke</td>
              </tr>
              <tr>
                <td className="py-2 px-3 font-sans text-slate-600">Scrub Radius</td>
                <td className="py-2 px-3">{result.stock.scrubRadiusMm.toFixed(1)} mm</td>
                <td className="py-2 px-3 font-bold text-blue-900">{result.modified.scrubRadiusMm.toFixed(1)} mm</td>
                <td className="py-2 px-3 font-bold">{result.scrubRadiusDeltaMm >= 0 ? '+' : ''}{result.scrubRadiusDeltaMm.toFixed(1)} mm</td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* Handling & Bump Steer Notes */}
        <div className="bg-slate-50 border border-slate-200 rounded-lg p-3.5 text-xs text-slate-700 space-y-1">
          <div className="font-bold text-slate-900 flex items-center gap-1.5">
            <Info className="w-4 h-4 text-blue-600" />
            Handling Assessment &amp; Scrub Radius Analysis
          </div>
          <p className="leading-relaxed">{result.handlingNote}</p>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// 16. BASIC AERODYNAMIC DOWNFORCE, DRAG & AERO BALANCE (COP) PANEL
// ============================================================================

export const AeroBalancePanel: React.FC<{
  unit: UnitSystem;
  input: AeroInput;
  onChange: (next: AeroInput) => void;
}> = ({ unit, input, onChange }) => {
  const result = useMemo(() => calculateAeroBalance(input), [input]);

  // Dynamic curve values for speed 60 to 240 km/h
  const curvePoints = useMemo(() => {
    const pts: Array<{ spd: number; dfKg: number; dragN: number }> = [];
    for (let s = 60; s <= 240; s += 20) {
      const res = calculateAeroBalance({ ...input, speedKmh: s });
      pts.push({ spd: s, dfKg: res.totalDownforceKg, dragN: res.totalAeroDragN });
    }
    return pts;
  }, [input]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      {/* Left Column: Aero Parameters */}
      <aside className="lg:col-span-4 xl:col-span-4 space-y-4">
        {/* Test Speed & Atmosphere */}
        <div className="bg-white border border-slate-200 rounded-lg p-3.5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Speed &amp; Atmosphere
            </h2>
            <span className="text-[10px] font-mono text-blue-600 bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
              Ref 16
            </span>
          </div>

          <div className="space-y-2">
            <div>
              <div className="flex justify-between text-[11px] font-medium text-slate-600 mb-0.5">
                <span>Test Speed ({unit === 'in' ? 'mph' : 'km/h'})</span>
                <span className="font-mono text-slate-900 font-bold">{fmtSpeed(input.speedKmh, unit, 0)}</span>
              </div>
              <input
                type="number"
                step="5"
                value={unit === 'in' ? Math.round(input.speedKmh * 0.621371) : input.speedKmh}
                onChange={(e) => {
                  const val = parseFloat(e.target.value) || 0;
                  onChange({ ...input, speedKmh: unit === 'in' ? val / 0.621371 : val });
                }}
                className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-md font-mono"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-0.5">
                  Wheelbase ({unit})
                </label>
                <input
                  type="number"
                  step={unit === 'in' ? '1' : '20'}
                  value={unit === 'in' ? Number((input.wheelbaseMm / 25.4).toFixed(1)) : input.wheelbaseMm}
                  onChange={(e) => {
                    const val = parseFloat(e.target.value) || 0;
                    onChange({ ...input, wheelbaseMm: unit === 'in' ? val * 25.4 : val });
                  }}
                  className="w-full px-2 py-1 text-xs border border-slate-300 rounded font-mono"
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-0.5">
                  Air Density (kg/m³)
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={input.airDensityKgM3}
                  onChange={(e) => onChange({ ...input, airDensityKgM3: parseFloat(e.target.value) || 1.225 })}
                  className="w-full px-2 py-1 text-xs border border-slate-300 rounded font-mono"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Front Splitter Config */}
        <div className="bg-white border border-slate-200 rounded-lg p-3.5 space-y-2.5">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600">
            Front Splitter &amp; Air Dam
          </h3>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[10px] font-medium text-slate-500">Width ({unit})</label>
              <input
                type="number"
                step={unit === 'in' ? '1' : '50'}
                value={unit === 'in' ? Number((input.splitterWidthMm / 25.4).toFixed(1)) : input.splitterWidthMm}
                onChange={(e) => {
                  const val = parseFloat(e.target.value) || 0;
                  onChange({ ...input, splitterWidthMm: unit === 'in' ? val * 25.4 : val });
                }}
                className="w-full px-2 py-1 text-xs border border-slate-300 rounded font-mono"
              />
            </div>

            <div>
              <label className="block text-[10px] font-medium text-slate-500">Extension ({unit})</label>
              <input
                type="number"
                step={unit === 'in' ? '0.5' : '10'}
                value={unit === 'in' ? Number((input.splitterProtrusionMm / 25.4).toFixed(1)) : input.splitterProtrusionMm}
                onChange={(e) => {
                  const val = parseFloat(e.target.value) || 0;
                  onChange({ ...input, splitterProtrusionMm: unit === 'in' ? val * 25.4 : val });
                }}
                className="w-full px-2 py-1 text-xs border border-slate-300 rounded font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[10px] font-medium text-slate-500">Height off Ground ({unit})</label>
              <input
                type="number"
                step={unit === 'in' ? '0.25' : '5'}
                value={unit === 'in' ? Number((input.splitterHeightMm / 25.4).toFixed(1)) : input.splitterHeightMm}
                onChange={(e) => {
                  const val = parseFloat(e.target.value) || 0;
                  onChange({ ...input, splitterHeightMm: unit === 'in' ? val * 25.4 : val });
                }}
                className="w-full px-2 py-1 text-xs border border-slate-300 rounded font-mono"
              />
            </div>

            <div className="flex items-center pt-3">
              <label className="inline-flex items-center gap-1.5 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={input.hasEndplates}
                  onChange={(e) => onChange({ ...input, hasEndplates: e.target.checked })}
                  className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                />
                <span>Splitter Fences / Endplates</span>
              </label>
            </div>
          </div>
        </div>

        {/* Rear Wing Config */}
        <div className="bg-white border border-slate-200 rounded-lg p-3.5 space-y-2.5">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600">
            Rear Wing Aerofoil
          </h3>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[10px] font-medium text-slate-500">Wing Span ({unit})</label>
              <input
                type="number"
                step={unit === 'in' ? '1' : '50'}
                value={unit === 'in' ? Number((input.rearWingSpanMm / 25.4).toFixed(1)) : input.rearWingSpanMm}
                onChange={(e) => {
                  const val = parseFloat(e.target.value) || 0;
                  onChange({ ...input, rearWingSpanMm: unit === 'in' ? val * 25.4 : val });
                }}
                className="w-full px-2 py-1 text-xs border border-slate-300 rounded font-mono"
              />
            </div>

            <div>
              <label className="block text-[10px] font-medium text-slate-500">Chord Width ({unit})</label>
              <input
                type="number"
                step={unit === 'in' ? '0.5' : '10'}
                value={unit === 'in' ? Number((input.rearWingChordMm / 25.4).toFixed(1)) : input.rearWingChordMm}
                onChange={(e) => {
                  const val = parseFloat(e.target.value) || 0;
                  onChange({ ...input, rearWingChordMm: unit === 'in' ? val * 25.4 : val });
                }}
                className="w-full px-2 py-1 text-xs border border-slate-300 rounded font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[10px] font-medium text-slate-500">Angle of Attack (°)</label>
              <input
                type="number"
                step="1"
                value={input.wingAngleOfAttackDeg}
                onChange={(e) => onChange({ ...input, wingAngleOfAttackDeg: parseFloat(e.target.value) || 0 })}
                className="w-full px-2 py-1 text-xs border border-slate-300 rounded font-mono"
              />
            </div>

            <div>
              <label className="block text-[10px] font-medium text-slate-500">Profile Camber</label>
              <select
                value={input.wingCamber}
                onChange={(e) =>
                  onChange({
                    ...input,
                    wingCamber: e.target.value as typeof input.wingCamber,
                  })
                }
                className="w-full px-2 py-1 text-xs border border-slate-300 rounded bg-white"
              >
                <option value="low-drag-reflex">Low Drag (Reflex/Spoon)</option>
                <option value="medium-camber">Medium Camber (Touring)</option>
                <option value="high-downforce-gt">High Downforce GT</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-[10px] font-medium text-slate-500">Overhang Behind Rear Axle ({unit})</label>
            <input
              type="number"
              step={unit === 'in' ? '1' : '20'}
              value={unit === 'in' ? Number((input.wingOverhangPastAxleMm / 25.4).toFixed(1)) : input.wingOverhangPastAxleMm}
              onChange={(e) => {
                const val = parseFloat(e.target.value) || 0;
                onChange({ ...input, wingOverhangPastAxleMm: unit === 'in' ? val * 25.4 : val });
              }}
              className="w-full px-2 py-1 text-xs border border-slate-300 rounded font-mono"
            />
          </div>
        </div>
      </aside>

      {/* Right Column: Visual Diagram, CoP Indicator & Downforce Curves */}
      <div className="lg:col-span-8 xl:col-span-8 space-y-4">
        {/* KPI Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-white border border-slate-200 rounded-lg p-3.5">
          <div>
            <div className="text-[10.5px] uppercase font-bold tracking-wider text-slate-500">
              Total Downforce
            </div>
            <div className="text-base sm:text-lg font-bold text-blue-700 mt-0.5 font-mono">
              {fmtMass(result.totalDownforceKg, unit, 1)}
            </div>
            <div className="text-[11px] text-slate-600">
              {result.totalDownforceN} N @ {fmtSpeed(input.speedKmh, unit, 0)}
            </div>
          </div>

          <div>
            <div className="text-[10.5px] uppercase font-bold tracking-wider text-slate-500">
              Aero Balance (Front)
            </div>
            <div className="text-base sm:text-lg font-bold text-slate-900 mt-0.5 font-mono">
              {result.frontAeroBalancePct.toFixed(1)}%
            </div>
            <div className="text-[11px] text-slate-600">
              F: {fmtMass(result.frontDownforceKg, unit, 1)} · R: {fmtMass(result.rearDownforceKg, unit, 1)}
            </div>
          </div>

          <div>
            <div className="text-[10.5px] uppercase font-bold tracking-wider text-slate-500">
              Center of Pressure (CoP)
            </div>
            <div className="text-base sm:text-lg font-bold text-slate-900 mt-0.5 font-mono">
              {fmtLen(result.copFromFrontAxleMm, unit, 0, 1)}
            </div>
            <div className="text-[11px] text-slate-600">
              behind front axle (WB: {fmtLen(input.wheelbaseMm, unit, 0, 1)})
            </div>
          </div>

          <div>
            <div className="text-[10.5px] uppercase font-bold tracking-wider text-slate-500">
              Drag Force &amp; Power
            </div>
            <div className="text-base sm:text-lg font-bold text-red-600 mt-0.5 font-mono">
              {result.hpRequiredToOvercomeAeroDrag} HP
            </div>
            <div className="text-[11px] text-slate-600">
              Drag: {Math.round(result.totalAeroDragN)} N · L/D: {result.aeroEfficiencyLOverD}
            </div>
          </div>
        </div>

        {/* Visual Car Silhouette with Aerodynamic Force Vectors & CoP */}
        <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-600">
              Aerodynamic Downforce Vectors &amp; Center of Pressure
            </span>
            <span className="text-xs font-semibold text-blue-700">{result.balanceVerdict}</span>
          </div>

          <div className="w-full flex items-center justify-center p-3 bg-slate-900 border border-slate-800 rounded">
            <svg viewBox="0 0 540 210" className="w-full h-52">
              {/* Ground Plane */}
              <line x1="20" y1="180" x2="520" y2="180" stroke="#475569" strokeWidth="2" />
              <text x="30" y="196" className="text-[9px] fill-slate-400 font-mono">
                GROUND
              </text>

              {/* Wheels */}
              {/* Front Wheel (x = 140, r = 24) */}
              <circle cx="140" cy="156" r="24" fill="#1e293b" stroke="#64748b" strokeWidth="2" />
              <circle cx="140" cy="156" r="14" fill="#334155" />
              {/* Rear Wheel (x = 380, r = 24) */}
              <circle cx="380" cy="156" r="24" fill="#1e293b" stroke="#64748b" strokeWidth="2" />
              <circle cx="380" cy="156" r="14" fill="#334155" />

              {/* Simplified Rally / GT Car Body Silhouette */}
              <path
                d="M 60 170 L 60 145 Q 80 120 120 120 L 190 120 L 260 85 L 360 85 L 430 130 L 470 140 L 470 170 Z"
                fill="none"
                stroke="#64748b"
                strokeWidth="2"
              />

              {/* Front Splitter Geometry */}
              <rect x="40" y="168" width="60" height="4" fill="#38bdf8" />
              {/* Front Downforce Arrow */}
              <line x1="70" y1="110" x2="70" y2="162" stroke="#38bdf8" strokeWidth="3" markerEnd="url(#arrow)" />
              <polygon points="70,166 65,154 75,154" fill="#38bdf8" />
              <text x="70" y="104" textAnchor="middle" className="text-[10px] fill-sky-400 font-mono font-bold">
                {fmtMass(result.frontDownforceKg, unit, 1)}
              </text>

              {/* Rear Wing Geometry */}
              <line x1="430" y1="80" x2="480" y2="80" stroke="#f59e0b" strokeWidth="4" />
              <line x1="450" y1="80" x2="450" y2="130" stroke="#94a3b8" strokeWidth="2" />
              {/* Rear Downforce Arrow */}
              <line x1="455" y1="30" x2="455" y2="76" stroke="#f59e0b" strokeWidth="3" />
              <polygon points="455,80 450,68 460,68" fill="#f59e0b" />
              <text x="455" y="24" textAnchor="middle" className="text-[10px] fill-amber-400 font-mono font-bold">
                {fmtMass(result.rearDownforceKg, unit, 1)}
              </text>

              {/* Wheelbase Indicator Line */}
              <line x1="140" y1="168" x2="380" y2="168" stroke="#64748b" strokeWidth="1" strokeDasharray="3 3" />
              <text x="260" y="163" textAnchor="middle" className="text-[9px] fill-slate-400 font-mono">
                WB: {fmtLen(input.wheelbaseMm, unit, 0, 1)}
              </text>

              {/* Center of Pressure (CoP) Marker */}
              {(() => {
                const wbMm = input.wheelbaseMm || 2400;
                const copFrac = result.copFromFrontAxleMm / wbMm;
                const copX = Math.max(90, Math.min(460, 140 + copFrac * 240));

                return (
                  <>
                    <line x1={copX} y1="70" x2={copX} y2="180" stroke="#ef4444" strokeWidth="2" strokeDasharray="4 2" />
                    <circle cx={copX} cy="180" r="5" fill="#ef4444" />
                    <text x={copX} y="62" textAnchor="middle" className="text-[10px] fill-red-400 font-mono font-bold">
                      CoP ({result.frontAeroBalancePct.toFixed(0)}% F)
                    </text>
                  </>
                );
              })()}
            </svg>
          </div>
        </div>

        {/* Downforce & Drag vs Speed Graph */}
        <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-600">
              Downforce &amp; Drag Growth Curve (60 to 240 km/h)
            </span>
            <span className="text-[11px] font-mono text-slate-500">Force scales quadratically (V²)</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-[11px] text-slate-600 font-semibold">
                  <th className="py-1.5 px-3">Speed</th>
                  <th className="py-1.5 px-3">Front DF</th>
                  <th className="py-1.5 px-3">Rear DF</th>
                  <th className="py-1.5 px-3">Total Downforce</th>
                  <th className="py-1.5 px-3">Drag Force</th>
                  <th className="py-1.5 px-3">Aero Drag Power</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-mono">
                {curvePoints.map((p) => {
                  const hp = ((p.dragN * (p.spd / 3.6)) / 745.7).toFixed(1);
                  const isCurrent = Math.abs(p.spd - input.speedKmh) < 10;
                  return (
                    <tr
                      key={p.spd}
                      className={isCurrent ? 'bg-blue-50 font-bold text-blue-900' : 'hover:bg-slate-50 text-slate-700'}
                    >
                      <td className="py-1.5 px-3">{fmtSpeed(p.spd, unit, 0)}</td>
                      <td className="py-1.5 px-3">{fmtMass(p.dfKg * (result.frontAeroBalancePct / 100), unit, 1)}</td>
                      <td className="py-1.5 px-3">{fmtMass(p.dfKg * ((100 - result.frontAeroBalancePct) / 100), unit, 1)}</td>
                      <td className="py-1.5 px-3 font-semibold text-blue-700">{fmtMass(p.dfKg, unit, 1)}</td>
                      <td className="py-1.5 px-3 text-slate-600">{Math.round(p.dragN)} N</td>
                      <td className="py-1.5 px-3 text-red-600">{hp} HP</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
