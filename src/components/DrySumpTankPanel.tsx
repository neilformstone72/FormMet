import React, { useMemo } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  Droplets,
  Printer,
} from 'lucide-react';
import { UnitSystem } from '../types/engineering';
import { fmtLen } from '../utils/engineeringRefMath';
import { fmtMass } from '../utils/raceRallyRefMath';
import {
  calculateDrySumpTank,
  DrySumpTankInput,
  OilAnSize,
  OilTankMode,
} from '../utils/raceRallyExtendedMath2';
import { exportDrySumpTankDXF } from '../utils/engineeringRefExporters2';
import { exportDrySumpTankPDF } from '../utils/refPdfExporters';

interface DrySumpTankPanelProps {
  unit: UnitSystem;
  input: DrySumpTankInput;
  onChange: (next: DrySumpTankInput) => void;
}

const AN_OPTIONS: OilAnSize[] = ['AN-8', 'AN-10', 'AN-12', 'AN-16'];

interface TankPreset {
  id: string;
  label: string;
  patch: Partial<DrySumpTankInput>;
}

const TANK_PRESETS: TankPreset[] = [
  {
    id: 'rally-20l',
    label: '2.0L Rally Dry Sump (~7L)',
    patch: {
      mode: 'dry-sump-tank',
      engineDisplacementCc: 2000,
      maxRpm: 8500,
      tankDiaMm: 165,
      tankHeightMm: 460,
      wallThicknessMm: 2.0,
      headspacePct: 28,
      scavengeStages: 3,
      scavengeInletAn: 'AN-12',
      feedOutletAn: 'AN-12',
      breatherVentAn: 'AN-10',
      numBaffles: 3,
      material: 'alu-5052',
    },
  },
  {
    id: 'endurance-gt',
    label: '3.0L+ Endurance Tank (~10.5L)',
    patch: {
      mode: 'dry-sump-tank',
      engineDisplacementCc: 3500,
      maxRpm: 8200,
      tankDiaMm: 190,
      tankHeightMm: 540,
      wallThicknessMm: 2.5,
      headspacePct: 28,
      scavengeStages: 4,
      scavengeInletAn: 'AN-16',
      feedOutletAn: 'AN-12',
      breatherVentAn: 'AN-12',
      numBaffles: 4,
      material: 'alu-5052',
    },
  },
  {
    id: 'fia-catch-2l',
    label: 'FIA ≤2.0L Catch Can (2.2L)',
    patch: {
      mode: 'breather-catch-can',
      engineDisplacementCc: 2000,
      maxRpm: 8000,
      tankDiaMm: 115,
      tankHeightMm: 230,
      wallThicknessMm: 2.0,
      headspacePct: 35,
      scavengeStages: 2,
      scavengeInletAn: 'AN-10',
      feedOutletAn: 'AN-8',
      breatherVentAn: 'AN-10',
      numBaffles: 2,
      material: 'alu-5052',
    },
  },
  {
    id: 'fia-catch-3l',
    label: 'FIA >2.0L Catch Can (3.2L)',
    patch: {
      mode: 'breather-catch-can',
      engineDisplacementCc: 3000,
      maxRpm: 7800,
      tankDiaMm: 130,
      tankHeightMm: 265,
      wallThicknessMm: 2.0,
      headspacePct: 35,
      scavengeStages: 2,
      scavengeInletAn: 'AN-12',
      feedOutletAn: 'AN-8',
      breatherVentAn: 'AN-12',
      numBaffles: 2,
      material: 'alu-5052',
    },
  },
];

export const DrySumpTankPanel: React.FC<DrySumpTankPanelProps> = ({
  unit,
  input,
  onChange,
}) => {
  const result = useMemo(() => calculateDrySumpTank(input), [input]);
  const isDrySump = input.mode === 'dry-sump-tank';

  const setField = <K extends keyof DrySumpTankInput>(key: K, val: DrySumpTankInput[K]) => {
    onChange({ ...input, [key]: val });
  };

  const handleModeSwitch = (nextMode: OilTankMode) => {
    if (nextMode === input.mode) return;
    if (nextMode === 'breather-catch-can') {
      const minCC = input.engineDisplacementCc > 2000 ? 3.2 : 2.2;
      onChange({
        ...input,
        mode: 'breather-catch-can',
        tankDiaMm: minCC > 2.5 ? 130 : 115,
        tankHeightMm: minCC > 2.5 ? 265 : 230,
        headspacePct: 35,
        numBaffles: 2,
        scavengeInletAn: 'AN-10',
        feedOutletAn: 'AN-8',
        breatherVentAn: 'AN-10',
      });
    } else {
      onChange({
        ...input,
        mode: 'dry-sump-tank',
        tankDiaMm: 165,
        tankHeightMm: 460,
        headspacePct: 28,
        numBaffles: 3,
        scavengeInletAn: 'AN-12',
        feedOutletAn: 'AN-12',
        breatherVentAn: 'AN-10',
      });
    }
  };

  // Interactive 2D Cutaway SVG geometry
  const svgW = 540;
  const svgH = 340;
  const maxDrawH = 236;
  const maxDrawW = 165;
  const pxScale = Math.min(
    maxDrawH / Math.max(120, input.tankHeightMm),
    maxDrawW / Math.max(70, input.tankDiaMm)
  );
  const drawW = Math.max(66, input.tankDiaMm * pxScale);
  const drawH = Math.max(120, input.tankHeightMm * pxScale);
  const tankX = 165 - drawW / 2;
  const tankY = 50 + (maxDrawH - drawH) / 2;
  const wallPx = Math.max(3, Math.min(7, input.wallThicknessMm * pxScale * 1.4));
  const oilFrac = Math.max(0.2, Math.min(0.85, 1 - input.headspacePct / 100));
  const oilPxH = (drawH - wallPx * 2) * oilFrac;
  const oilTopY = tankY + drawH - wallPx - oilPxH;
  const chimneyPxW = Math.max(12, result.baffleCenterChimneyDiaMm * pxScale);
  const baffleCount = Math.max(1, Math.min(5, input.numBaffles));

  return (
    <div className="space-y-4">
      {/* Mode switcher & Quick Presets */}
      <div className="bg-white border border-slate-200 rounded-lg p-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-md border border-slate-300 bg-slate-50 p-0.5">
          {(
            [
              { id: 'dry-sump-tank', label: 'Dry-Sump Oil Tank (De-Aeration Swirl)' },
              { id: 'breather-catch-can', label: 'FIA / Motorsport UK Crankcase Catch Can' },
            ] as { id: OilTankMode; label: string }[]
          ).map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => handleModeSwitch(m.id)}
              className={`px-3 py-1.5 text-xs font-semibold rounded cursor-pointer transition-colors ${
                input.mode === m.id
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 mr-1">
            Presets:
          </span>
          {TANK_PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => onChange({ ...input, ...p.patch })}
              className="px-2 py-1 text-[11px] font-medium bg-slate-100 hover:bg-blue-50 hover:text-blue-700 text-slate-700 border border-slate-200 rounded cursor-pointer"
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left Sidebar Controls */}
        <div className="lg:col-span-4 bg-white border border-slate-200 rounded-lg p-4 space-y-4">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-2">
            <Droplets className="w-4 h-4 text-amber-600" />
            <h2 className="text-sm font-bold text-slate-900">
              {isDrySump ? 'Dry-Sump Tank Parameters' : 'Crankcase Catch Can Parameters'}
            </h2>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="text-[11px] font-semibold text-slate-600">Engine Disp. (cc)</span>
              <input
                type="number"
                min={600}
                max={8000}
                step={50}
                value={input.engineDisplacementCc}
                onChange={(e) => setField('engineDisplacementCc', Number(e.target.value) || 2000)}
                className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5 text-xs font-mono text-slate-900"
              />
            </label>

            <label className="block">
              <span className="text-[11px] font-semibold text-slate-600">Max Engine RPM</span>
              <input
                type="number"
                min={4500}
                max={13000}
                step={100}
                value={input.maxRpm}
                onChange={(e) => setField('maxRpm', Number(e.target.value) || 8000)}
                className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5 text-xs font-mono text-slate-900"
              />
            </label>

            <label className="block">
              <span className="text-[11px] font-semibold text-slate-600">Shell OD (mm)</span>
              <input
                type="number"
                min={70}
                max={320}
                step={5}
                value={input.tankDiaMm}
                onChange={(e) => setField('tankDiaMm', Number(e.target.value) || 150)}
                className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5 text-xs font-mono text-slate-900"
              />
            </label>

            <label className="block">
              <span className="text-[11px] font-semibold text-slate-600">Shell Height (mm)</span>
              <input
                type="number"
                min={120}
                max={800}
                step={10}
                value={input.tankHeightMm}
                onChange={(e) => setField('tankHeightMm', Number(e.target.value) || 400)}
                className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5 text-xs font-mono text-slate-900"
              />
            </label>

            <label className="block">
              <span className="text-[11px] font-semibold text-slate-600">Wall Gauge (mm)</span>
              <input
                type="number"
                min={1.2}
                max={5.0}
                step={0.1}
                value={input.wallThicknessMm}
                onChange={(e) => setField('wallThicknessMm', Number(e.target.value) || 2.0)}
                className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5 text-xs font-mono text-slate-900"
              />
            </label>

            <label className="block">
              <span className="text-[11px] font-semibold text-slate-600">Air Headspace (%)</span>
              <input
                type="number"
                min={15}
                max={50}
                step={1}
                value={input.headspacePct}
                onChange={(e) => setField('headspacePct', Number(e.target.value) || 28)}
                className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5 text-xs font-mono text-slate-900"
              />
            </label>

            <label className="block">
              <span className="text-[11px] font-semibold text-slate-600">Swirl Baffles</span>
              <select
                value={input.numBaffles}
                onChange={(e) => setField('numBaffles', Number(e.target.value))}
                className="mt-1 w-full rounded border border-slate-300 px-2 py-1.5 text-xs text-slate-900 bg-white"
              >
                {[1, 2, 3, 4, 5].map((n) => (
                  <option key={n} value={n}>
                    {n} Perforated Plates
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="text-[11px] font-semibold text-slate-600">
                {isDrySump ? 'Scavenge Stages' : 'Breather Feeds'}
              </span>
              <select
                value={input.scavengeStages}
                onChange={(e) => setField('scavengeStages', Number(e.target.value))}
                className="mt-1 w-full rounded border border-slate-300 px-2 py-1.5 text-xs text-slate-900 bg-white"
              >
                {[1, 2, 3, 4].map((n) => (
                  <option key={n} value={n}>
                    {n} {isDrySump ? 'Stages' : 'Inlets'}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="grid grid-cols-3 gap-2 pt-1 border-t border-slate-100">
            <label className="block">
              <span className="text-[10.5px] font-semibold text-slate-600">
                {isDrySump ? 'Scavenge In' : 'Crank In'}
              </span>
              <select
                value={input.scavengeInletAn}
                onChange={(e) => setField('scavengeInletAn', e.target.value as OilAnSize)}
                className="mt-1 w-full rounded border border-slate-300 px-1.5 py-1.5 text-xs text-slate-900 bg-white"
              >
                {AN_OPTIONS.map((an) => (
                  <option key={an} value={an}>
                    {an}
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="text-[10.5px] font-semibold text-slate-600">
                {isDrySump ? 'Feed Out' : 'Drain Boss'}
              </span>
              <select
                value={input.feedOutletAn}
                onChange={(e) => setField('feedOutletAn', e.target.value as OilAnSize)}
                className="mt-1 w-full rounded border border-slate-300 px-1.5 py-1.5 text-xs text-slate-900 bg-white"
              >
                {AN_OPTIONS.map((an) => (
                  <option key={an} value={an}>
                    {an}
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="text-[10.5px] font-semibold text-slate-600">Top Vent</span>
              <select
                value={input.breatherVentAn}
                onChange={(e) => setField('breatherVentAn', e.target.value as OilAnSize)}
                className="mt-1 w-full rounded border border-slate-300 px-1.5 py-1.5 text-xs text-slate-900 bg-white"
              >
                {AN_OPTIONS.map((an) => (
                  <option key={an} value={an}>
                    {an}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <label className="block">
            <span className="text-[11px] font-semibold text-slate-600">Sheet Alloy</span>
            <select
              value={input.material}
              onChange={(e) =>
                setField('material', e.target.value as DrySumpTankInput['material'])
              }
              className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5 text-xs text-slate-900 bg-white"
            >
              <option value="alu-5052">5052-H32 Aluminium (Best for TIG &amp; Rolling)</option>
              <option value="alu-6061">6061-T6 Aluminium (Rigid Bracketry)</option>
              <option value="ss-304">304 Stainless Steel (High-Heat Engine Bay)</option>
            </select>
          </label>

          {/* Fabrication Export Buttons */}
          <div className="pt-2 border-t border-slate-100 space-y-2">
            <button
              type="button"
              onClick={() => exportDrySumpTankDXF(input, result, unit)}
              className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-md cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Download Flat Wrapper &amp; Baffles DXF
            </button>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => void exportDrySumpTankPDF(input, result, unit, '1to1')}
                className="inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-300 rounded-md cursor-pointer"
                title="True 1:1 physical scale PDF template for flat wrapper and baffle discs"
              >
                <Printer className="w-3.5 h-3.5 text-blue-600" />
                1:1 Pattern PDF
              </button>
              <button
                type="button"
                onClick={() => void exportDrySumpTankPDF(input, result, unit, 'fit-page')}
                className="inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-300 rounded-md cursor-pointer"
                title="Scaled-to-fit single-page fabrication blueprint PDF"
              >
                <Printer className="w-3.5 h-3.5 text-emerald-600" />
                Fit Page PDF
              </button>
            </div>
          </div>
        </div>

        {/* Right Workspace: KPIs, Compliance Banner, Cutaway Diagram, Spec Table */}
        <div className="lg:col-span-8 space-y-4">
          {/* 4-Card KPI Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="bg-white border border-slate-200 rounded-lg p-3">
              <div className="text-[10.5px] font-bold uppercase tracking-wide text-slate-500">
                {isDrySump ? 'Usable Oil / Gross' : 'Catch Volume / Min'}
              </div>
              <div className="text-lg font-bold font-mono text-slate-900 mt-0.5">
                {isDrySump
                  ? `${result.usableOilVolumeLiters} L`
                  : `${result.grossVolumeLiters} L`}
              </div>
              <div className="text-[11px] text-slate-500">
                {isDrySump
                  ? `Gross ${result.grossVolumeLiters}L · Min ${result.recommendedMinLiters}L`
                  : `FIA Min ≥ ${result.recommendedMinLiters}L (${result.grossVolumeUsGal} gal)`}
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-lg p-3">
              <div className="text-[10.5px] font-bold uppercase tracking-wide text-slate-500">
                Aspect Ratio &amp; Hold
              </div>
              <div className="text-lg font-bold font-mono text-blue-700 mt-0.5">
                {result.aspectRatioHD.toFixed(2)}:1
              </div>
              <div className="text-[11px] text-slate-500">
                H/D ratio · {result.deaerationResidenceSec}s dwell
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-lg p-3">
              <div className="text-[10.5px] font-bold uppercase tracking-wide text-slate-500">
                Swirl Entry Vel.
              </div>
              <div className="text-lg font-bold font-mono text-amber-700 mt-0.5">
                {result.scavengeEntryVelocityMps} m/s
              </div>
              <div className="text-[11px] text-slate-500">
                {result.scavengeFlowLpm} L/min via {input.scavengeInletAn}
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-lg p-3">
              <div className="text-[10.5px] font-bold uppercase tracking-wide text-slate-500">
                Wrapper Blank &amp; Mass
              </div>
              <div className="text-sm font-bold font-mono text-slate-900 mt-1">
                {fmtLen(result.blankSheetWidthMm, unit, 0, 1)} ×{' '}
                {fmtLen(result.blankSheetHeightMm, unit, 0, 1)}
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5">
                Dry {fmtMass(result.dryMassKg, unit, 2)} · Wet {fmtMass(result.wetMassKg, unit, 2)}
              </div>
            </div>
          </div>

          {/* Compliance / Engineering Verdict Banner */}
          <div
            className={`rounded-lg border p-3 flex items-start gap-2.5 text-xs ${
              result.compliant
                ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                : 'bg-amber-50 border-amber-300 text-amber-950'
            }`}
          >
            {result.compliant ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            ) : (
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            )}
            <div className="space-y-1">
              <div className="font-bold">
                {result.statusLabel} — {result.verdict}
              </div>
              {result.notes.map((n, idx) => (
                <p key={idx} className="text-[11.5px] opacity-90">
                  • {n}
                </p>
              ))}
            </div>
          </div>

          {/* Interactive 2D Section Cutaway & Baffle Plan SVG */}
          <div className="bg-white border border-slate-200 rounded-lg p-3">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold text-slate-800">
                Sectional Cutaway &amp; Perforated De-Aeration Baffle Layout
              </span>
              <span className="text-[11px] font-mono text-slate-500">
                OD {fmtLen(input.tankDiaMm, unit, 0, 1)} × H {fmtLen(input.tankHeightMm, unit, 0, 1)}
              </span>
            </div>

            <svg
              viewBox={`0 0 ${svgW} ${svgH}`}
              className="w-full h-auto bg-slate-50 rounded border border-slate-200"
            >
              <defs>
                <linearGradient id="oilGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#f59e0b" stopOpacity="0.45" />
                  <stop offset="100%" stopColor="#d97706" stopOpacity="0.72" />
                </linearGradient>
                <marker
                  id="swirlArrow"
                  viewBox="0 0 10 10"
                  refX="8"
                  refY="5"
                  markerWidth="6"
                  markerHeight="6"
                  orient="auto-start-reverse"
                >
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="#b45309" />
                </marker>
              </defs>

              {/* Left View Label */}
              <text x={165} y={24} textAnchor="middle" className="fill-slate-700 text-[11px] font-bold">
                VERTICAL SECTION CUTAWAY
              </text>

              {/* Air Headspace Fill */}
              <rect
                x={tankX + wallPx}
                y={tankY + wallPx}
                width={drawW - wallPx * 2}
                height={drawH - wallPx * 2}
                fill="#e2e8f0"
                fillOpacity="0.45"
              />

              {/* Oil Column Fill */}
              <rect
                x={tankX + wallPx}
                y={oilTopY}
                width={drawW - wallPx * 2}
                height={oilPxH}
                fill="url(#oilGrad)"
              />

              {/* Oil Level Dashed Line */}
              <line
                x1={tankX + wallPx}
                y1={oilTopY}
                x2={tankX + drawW - wallPx}
                y2={oilTopY}
                stroke="#b45309"
                strokeWidth="1.5"
                strokeDasharray="4 3"
              />

              {/* Center Vent Chimney Tube */}
              <rect
                x={165 - chimneyPxW / 2}
                y={tankY + wallPx + 14}
                width={chimneyPxW}
                height={drawH - wallPx * 2 - 42}
                fill="#f8fafc"
                fillOpacity="0.85"
                stroke="#475569"
                strokeWidth="1.2"
                strokeDasharray="3 2"
              />

              {/* Perforated Horizontal De-Aeration Baffle Stack */}
              {Array.from({ length: baffleCount }).map((_, i) => {
                const by =
                  tankY +
                  drawH -
                  wallPx -
                  oilPxH * (0.28 + (i / Math.max(1, baffleCount)) * 0.56);
                return (
                  <g key={i}>
                    <line
                      x1={tankX + wallPx + 1}
                      y1={by}
                      x2={165 - chimneyPxW / 2}
                      y2={by}
                      stroke="#1e293b"
                      strokeWidth="2.2"
                      strokeDasharray="6 3"
                    />
                    <line
                      x1={165 + chimneyPxW / 2}
                      y1={by}
                      x2={tankX + drawW - wallPx - 1}
                      y2={by}
                      stroke="#1e293b"
                      strokeWidth="2.2"
                      strokeDasharray="6 3"
                    />
                  </g>
                );
              })}

              {/* Anti-Vortex Cone Above Bottom Feed */}
              {isDrySump && (
                <polygon
                  points={`${165 - drawW * 0.22},${tankY + drawH - wallPx - 12} ${165},${tankY + drawH - wallPx - 26} ${165 + drawW * 0.22},${tankY + drawH - wallPx - 12}`}
                  fill="#64748b"
                  fillOpacity="0.65"
                  stroke="#0f172a"
                  strokeWidth="1.2"
                />
              )}

              {/* Outer Tank Shell Wall */}
              <rect
                x={tankX}
                y={tankY}
                width={drawW}
                height={drawH}
                rx={6}
                fill="none"
                stroke="#0f172a"
                strokeWidth={wallPx}
              />

              {/* Top Breather Vent Fitting */}
              <rect
                x={165 - 7}
                y={tankY - 14}
                width={14}
                height={14}
                fill="#cbd5e1"
                stroke="#0f172a"
                strokeWidth="1.2"
              />
              <text x={165} y={tankY - 19} textAnchor="middle" className="fill-slate-700 text-[9.5px] font-mono">
                VENT {input.breatherVentAn}
              </text>

              {/* Tangential Scavenge Inlet Boss (Upper Left) */}
              <rect
                x={tankX - 18}
                y={tankY + drawH * 0.16}
                width={18}
                height={12}
                fill="#fde68a"
                stroke="#92400e"
                strokeWidth="1.2"
              />
              <path
                d={`M ${tankX - 2} ${tankY + drawH * 0.16 + 6} Q ${165} ${tankY + drawH * 0.16 + 22}, ${tankX + drawW - wallPx - 8} ${tankY + drawH * 0.16 + 12}`}
                fill="none"
                stroke="#b45309"
                strokeWidth="1.5"
                markerEnd="url(#swirlArrow)"
              />
              <text
                x={tankX - 22}
                y={tankY + drawH * 0.16 + 9}
                textAnchor="end"
                className="fill-amber-900 text-[9.5px] font-mono font-semibold"
              >
                {isDrySump ? 'SCAV' : 'IN'} {input.scavengeInletAn}
              </text>

              {/* Bottom Feed / Drain Boss */}
              <rect
                x={165 - 8}
                y={tankY + drawH}
                width={16}
                height={14}
                fill="#93c5fd"
                stroke="#1e3a8a"
                strokeWidth="1.2"
              />
              <text
                x={165}
                y={tankY + drawH + 26}
                textAnchor="middle"
                className="fill-blue-900 text-[9.5px] font-mono font-semibold"
              >
                {isDrySump ? 'FEED TO PUMP' : 'DRAIN'} {input.feedOutletAn}
              </text>

              {/* External Sight Tube (Right Side of Tank) */}
              <line
                x1={tankX + drawW}
                y1={oilTopY + 6}
                x2={tankX + drawW + 14}
                y2={oilTopY + 6}
                stroke="#334155"
                strokeWidth="2"
              />
              <line
                x1={tankX + drawW}
                y1={tankY + drawH - 22}
                x2={tankX + drawW + 14}
                y2={tankY + drawH - 22}
                stroke="#334155"
                strokeWidth="2"
              />
              <line
                x1={tankX + drawW + 14}
                y1={oilTopY + 6}
                x2={tankX + drawW + 14}
                y2={tankY + drawH - 22}
                stroke="#f59e0b"
                strokeWidth="3.5"
              />
              <text
                x={tankX + drawW + 20}
                y={(oilTopY + tankY + drawH - 16) / 2}
                className="fill-slate-600 text-[9px] font-mono"
              >
                Sight
              </text>

              {/* Right Side: Top Plan View of Perforated Swirl Baffle Disc */}
              <g transform="translate(415, 165)">
                <text x={0} y={-141} textAnchor="middle" className="fill-slate-700 text-[11px] font-bold">
                  BAFFLE DISC PLAN ({input.numBaffles}×)
                </text>
                {/* Outer Disc */}
                <circle cx={0} cy={0} r={82} fill="#e2e8f0" stroke="#0f172a" strokeWidth="2" />
                {/* Tangential entry swirl arc */}
                <path
                  d="M -68 -48 A 78 78 0 0 1 68 -36"
                  fill="none"
                  stroke="#b45309"
                  strokeWidth="1.8"
                  strokeDasharray="4 2"
                  markerEnd="url(#swirlArrow)"
                />
                {/* Center Chimney Hole */}
                <circle
                  cx={0}
                  cy={0}
                  r={Math.max(16, (result.baffleCenterChimneyDiaMm / result.bafflePlateOdMm) * 82)}
                  fill="#ffffff"
                  stroke="#334155"
                  strokeWidth="1.5"
                />
                {/* Drainage Perforation Ring */}
                {Array.from({ length: Math.min(20, result.bafflePerfHoleCount) }).map((_, idx, arr) => {
                  const a = (idx / arr.length) * Math.PI * 2;
                  const ringR = 54;
                  return (
                    <circle
                      key={idx}
                      cx={Math.cos(a) * ringR}
                      cy={Math.sin(a) * ringR}
                      r={5.5}
                      fill="#ffffff"
                      stroke="#475569"
                      strokeWidth="1.2"
                    />
                  );
                })}
                <text x={0} y={104} textAnchor="middle" className="fill-slate-700 text-[10px] font-mono">
                  Disc Ø{fmtLen(result.bafflePlateOdMm, unit, 1, 2)} · Chimney Ø
                  {fmtLen(result.baffleCenterChimneyDiaMm, unit, 1, 2)}
                </text>
                <text x={0} y={118} textAnchor="middle" className="fill-slate-500 text-[9.5px] font-mono">
                  {result.bafflePerfHoleCount}× Ø{fmtLen(result.bafflePerfHoleDiaMm, unit, 1, 2)} de-aeration holes
                </text>
              </g>
            </svg>
          </div>

          {/* Fabrication & Plumbing Specification Sheet */}
          <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="px-3.5 py-2 bg-slate-50 border-b border-slate-200 text-xs font-bold text-slate-800">
              Fabrication Cut-List &amp; Plumbing Specification
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <tbody className="divide-y divide-slate-100">
                  <tr>
                    <td className="px-3.5 py-2 font-medium text-slate-600">Flat Rolled Shell Blank</td>
                    <td className="px-3.5 py-2 font-mono font-semibold text-slate-900">
                      {fmtLen(result.blankSheetWidthMm, unit, 1, 2)} ×{' '}
                      {fmtLen(result.blankSheetHeightMm, unit, 1, 2)} (Wall{' '}
                      {fmtLen(input.wallThicknessMm, unit, 2, 3)})
                    </td>
                    <td className="px-3.5 py-2 font-medium text-slate-600">End Caps (×2)</td>
                    <td className="px-3.5 py-2 font-mono text-slate-900">
                      Ø{fmtLen(result.endCapDiaMm, unit, 1, 2)}
                    </td>
                  </tr>
                  <tr>
                    <td className="px-3.5 py-2 font-medium text-slate-600">
                      Perforated Baffles (×{input.numBaffles})
                    </td>
                    <td className="px-3.5 py-2 font-mono text-slate-900">
                      Ø{fmtLen(result.bafflePlateOdMm, unit, 1, 2)} · Chimney Ø
                      {fmtLen(result.baffleCenterChimneyDiaMm, unit, 1, 2)}
                    </td>
                    <td className="px-3.5 py-2 font-medium text-slate-600">Perforation Pattern</td>
                    <td className="px-3.5 py-2 font-mono text-slate-900">
                      {result.bafflePerfHoleCount}× Ø{fmtLen(result.bafflePerfHoleDiaMm, unit, 1, 2)}
                    </td>
                  </tr>
                  <tr>
                    <td className="px-3.5 py-2 font-medium text-slate-600">Oil Column / Headspace</td>
                    <td className="px-3.5 py-2 font-mono text-slate-900">
                      {fmtLen(result.oilColumnHeightMm, unit, 0, 1)} oil · {input.headspacePct}% air dome
                    </td>
                    <td className="px-3.5 py-2 font-medium text-slate-600">Pump / Scavenge Flow</td>
                    <td className="px-3.5 py-2 font-mono text-slate-900">
                      {result.pressureFlowLpm} / {result.scavengeFlowLpm} L/min
                    </td>
                  </tr>
                  <tr>
                    <td className="px-3.5 py-2 font-medium text-slate-600">AN Boss Schedule</td>
                    <td className="px-3.5 py-2 font-mono text-slate-900" colSpan={3}>
                      Inlet: {input.scavengeInletAn} (tangential weld) · Outlet: {input.feedOutletAn}{' '}
                      (bottom sump) · Breather: {input.breatherVentAn} (top dome) + 1/8&quot; NPT sight glass
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
