import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileCode,
  Printer,
  RotateCcw,
  Zap,
} from 'lucide-react';
import { UnitSystem } from '../types/engineering';
import {
  BELT_DRIVE_SPECS,
  BeltDriveSpecId,
  buildCncPlasmaPartDxf,
  buildCncPlasmaPartHtml,
  calculateCncPlasmaTable,
  CNC_CONTROLLER_SPECS,
  CncControllerArchId,
  CncPlasmaTableInput,
  CncPlasmaTableResult,
  createDefaultCncPlasmaTableInput,
  FIXTURE_GRIDS,
  FixtureTableGridId,
  GANTRY_BEAM_SECTIONS,
  GantryBeamSectionId,
  PLASMA_UNIT_PRESETS,
  PlasmaTrayMaterialId,
  PlasmaUnitPresetId,
} from '../utils/cncPlasmaTableMath';
import { EquationsVerifierDrawer } from './EquationsVerifierDrawer';

interface CncPlasmaTablePanelProps {
  unit: UnitSystem;
}

const MM_PER_IN = 25.4;

function fmtLen(mm: number, unit: UnitSystem, decMm = 0): string {
  return unit === 'in'
    ? `${(mm / MM_PER_IN).toFixed(decMm >= 2 ? 3 : 2)} in (${mm.toFixed(decMm)} mm)`
    : `${mm.toFixed(decMm)} mm`;
}

function downloadFile(content: string, filename: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// ============================================================================
// DUAL-VIEW SVG BLUEPRINT (SIDE ELEVATION + TOP PLAN ON WELDING FIXTURE TABLE)
// ============================================================================

const CncPlasmaBlueprintSvg: React.FC<{
  input: CncPlasmaTableInput;
  res: CncPlasmaTableResult;
  unit: UnitSystem;
}> = ({ input, res, unit }) => {
  // Left pane: Side elevation (x: 15..315, y: 20..310)
  const tableTopY = 236;
  const maxSpan = Math.max(res.gantryOuterFootprintXMm, 900);
  const elevScale = 235 / maxSpan;
  const cx = 165;

  const trayWpx = res.waterTrayOuterWidthMm * elevScale;
  const trayHpx = Math.max(20, res.waterTrayHeightMm * elevScale * 1.4);
  const waterHpx = Math.max(10, (input.waterFillDepthMm / res.waterTrayHeightMm) * trayHpx);
  const gantryWpx = res.gantryOuterFootprintXMm * elevScale;
  const pinHalfPx = (res.locatorPinSpanXMm / 2) * elevScale;
  const beamY = tableTopY - trayHpx - 44;

  // Right pane: Top plan overlay (center at 495, 148)
  const planCx = 495;
  const planCy = 148;
  const maxTablePlan = Math.max(
    input.fixtureTableLengthMm,
    input.fixtureTableWidthMm,
    res.gantryOuterFootprintXMm,
    res.gantryOuterFootprintYMm,
    1100
  );
  const planScale = 240 / maxTablePlan;
  const tblWpx = Math.max(input.fixtureTableLengthMm, input.fixtureTableWidthMm) * planScale;
  const tblHpx = Math.min(input.fixtureTableLengthMm, input.fixtureTableWidthMm) * planScale;
  const gPlanW = res.gantryOuterFootprintXMm * planScale;
  const gPlanH = res.gantryOuterFootprintYMm * planScale;
  const trayPlanW = res.waterTrayInnerWidthMm * planScale;
  const trayPlanH = res.waterTrayInnerDepthMm * planScale;
  const cutPlanW = input.cutWidthMm * planScale;
  const cutPlanH = input.cutDepthMm * planScale;
  const pinPxX = (res.locatorPinSpanXMm / 2) * planScale;
  const pinPxY = (res.locatorPinSpanYMm / 2) * planScale;

  return (
    <svg
      viewBox="0 0 660 354"
      className="w-full h-auto block"
      role="img"
      aria-label="Drop-On 600x600 CNC Plasma Table Side Elevation and Welding Table Plan"
    >
      <rect x={0} y={0} width={660} height={354} rx={8} fill="#ffffff" />
      <line x1={325} y1={14} x2={325} y2={338} stroke="#e2e8f0" strokeWidth={1} />

      {/* LEFT: SIDE ELEVATION */}
      <text x={16} y={22} fontSize={10} fontWeight={700} fill="#0f172a">
        SIDE ELEVATION (WATER TRAY + OVERHEAD TORCH)
      </text>

      {/* Welding Fixture Table Top */}
      <rect x={28} y={tableTopY} width={274} height={18} fill="#cbd5e1" stroke="#475569" strokeWidth={1.3} />

      {/* Drop-On Locator Pins */}
      {input.fixtureGridId !== 'flat-clamp' &&
        [-1, 1].map((side) => (
          <g key={side}>
            <rect
              x={cx + side * pinHalfPx - 2.5}
              y={tableTopY - 4}
              width={5}
              height={16}
              fill="#dc2626"
              stroke="#7f1d1d"
              strokeWidth={0.7}
            />
          </g>
        ))}

      {/* Shallow Water Tray */}
      <rect
        x={cx - trayWpx / 2}
        y={tableTopY - trayHpx}
        width={trayWpx}
        height={trayHpx}
        fill="#f1f5f9"
        stroke="#0f172a"
        strokeWidth={1.3}
      />
      {/* Water fill */}
      <rect
        x={cx - trayWpx / 2 + 2}
        y={tableTopY - waterHpx}
        width={trayWpx - 4}
        height={waterHpx - 1}
        fill="rgba(14, 165, 233, 0.25)"
      />
      {/* Steel Slats */}
      {Array.from({ length: 7 }).map((_, i) => {
        const sx = cx - trayWpx / 2 + 12 + (i * (trayWpx - 24)) / 6;
        return (
          <line
            key={i}
            x1={sx}
            y1={tableTopY - trayHpx + 4}
            x2={sx}
            y2={tableTopY - 2}
            stroke="#64748b"
            strokeWidth={1.5}
          />
        );
      })}

      {/* Gantry Upright Side Plates */}
      <rect
        x={cx - gantryWpx / 2}
        y={beamY}
        width={10}
        height={tableTopY - beamY}
        fill="#94a3b8"
        stroke="#0f172a"
        strokeWidth={1.2}
      />
      <rect
        x={cx + gantryWpx / 2 - 10}
        y={beamY}
        width={10}
        height={tableTopY - beamY}
        fill="#94a3b8"
        stroke="#0f172a"
        strokeWidth={1.2}
      />

      {/* X-Bridge Beam */}
      <rect
        x={cx - gantryWpx / 2}
        y={beamY}
        width={gantryWpx}
        height={16}
        fill="#e2e8f0"
        stroke="#0f172a"
        strokeWidth={1.4}
      />

      {/* Z-Carriage & Machine Torch */}
      <rect
        x={cx - 13}
        y={beamY - 12}
        width={26}
        height={38}
        rx={2}
        fill="#dbeafe"
        stroke="#2563eb"
        strokeWidth={1.3}
      />
      {/* Straight machine torch */}
      <rect x={cx - 4} y={beamY + 2} width={8} height={38} fill="#1e293b" />
      <polygon points={`${cx - 3},${beamY + 40} ${cx + 3},${beamY + 40} ${cx},${beamY + 48}`} fill="#f59e0b" />

      {/* Overhead Torch Cable Boom (separate from stepper drag chain!) */}
      <path
        d={`M ${cx - gantryWpx / 2 + 4},${beamY} L ${cx - gantryWpx / 2 + 4},${beamY - 62} Q ${cx - 40},${beamY - 72} ${cx},${beamY - 22}`}
        fill="none"
        stroke="#ea580c"
        strokeWidth={2}
        strokeDasharray="5,2"
      />
      <text x={cx + 8} y={beamY - 62} fontSize={8.5} fontWeight={700} fill="#c2410c">
        Overhead Torch Lead Boom
      </text>
      <text x={cx + 8} y={beamY - 51} fontSize={8.2} fontWeight={600} fill="#c2410c">
        (Isolated from Steppers)
      </text>

      {/* Drain valve */}
      <rect x={cx + trayWpx / 2} y={tableTopY - 9} width={10} height={6} fill="#0284c7" />
      <text x={cx + trayWpx / 2 + 2} y={tableTopY - 13} fontSize={8} fill="#0369a1">
        Drain
      </text>

      {/* Span dimension & Welding Table Caption in Clear White Space */}
      <line x1={cx - pinHalfPx} y1={tableTopY + 28} x2={cx + pinHalfPx} y2={tableTopY + 28} stroke="#059669" strokeWidth={1.2} />
      <text x={cx} y={tableTopY + 41} textAnchor="middle" fontSize={9} fontWeight={700} fill="#047857">
        Pin Span X: {fmtLen(res.locatorPinSpanXMm, unit, 0)} ({res.gridSpec.holeDiaMm} mm grid)
      </text>
      <text x={cx} y={tableTopY + 58} textAnchor="middle" fontSize={9} fontWeight={600} fill="#334155">
        Welding Fixture Table ({input.fixtureTableLengthMm}×{input.fixtureTableWidthMm} mm)
      </text>

      {/* RIGHT: TOP PLAN */}
      <text x={338} y={22} fontSize={9.8} fontWeight={700} fill="#0f172a">
        TOP PLAN (TABLE FOOTPRINT &amp; {input.cutWidthMm}×{input.cutDepthMm} CUT ZONE)
      </text>

      {/* Welding Fixture Table */}
      <rect
        x={planCx - tblWpx / 2}
        y={planCy - tblHpx / 2}
        width={tblWpx}
        height={tblHpx}
        fill="#f8fafc"
        stroke={res.fitsOnWeldingTable ? '#64748b' : '#dc2626'}
        strokeWidth={1.4}
        strokeDasharray="4,2"
      />

      {/* Gantry Outer Footprint */}
      <rect
        x={planCx - gPlanW / 2}
        y={planCy - gPlanH / 2}
        width={gPlanW}
        height={gPlanH}
        fill="rgba(148, 163, 184, 0.16)"
        stroke="#0f172a"
        strokeWidth={1.5}
      />

      {/* Water Tray */}
      <rect
        x={planCx - trayPlanW / 2}
        y={planCy - trayPlanH / 2}
        width={trayPlanW}
        height={trayPlanH}
        fill="rgba(14, 165, 233, 0.12)"
        stroke="#0284c7"
        strokeWidth={1.2}
      />

      {/* Active Cut Zone */}
      <rect
        x={planCx - cutPlanW / 2}
        y={planCy - cutPlanH / 2}
        width={cutPlanW}
        height={cutPlanH}
        fill="rgba(37, 99, 235, 0.12)"
        stroke="#2563eb"
        strokeWidth={1.6}
      />
      <text x={planCx} y={planCy - 3} textAnchor="middle" fontSize={10} fontWeight={700} fill="#1e3a8a">
        {input.cutWidthMm} × {input.cutDepthMm} mm
      </text>
      <text x={planCx} y={planCy + 10} textAnchor="middle" fontSize={8.5} fill="#1e40af">
        Active Cut Travel
      </text>

      {/* 4x Locator Pins */}
      {[
        [planCx - pinPxX, planCy - pinPxY],
        [planCx + pinPxX, planCy - pinPxY],
        [planCx + pinPxX, planCy + pinPxY],
        [planCx - pinPxX, planCy + pinPxY],
      ].map(([px, py], i) => (
        <circle key={i} cx={px} cy={py} r={4} fill="#dc2626" stroke="#ffffff" strokeWidth={1} />
      ))}

      <text x={338} y={276} fontSize={9.2} fontWeight={600} fill="#1e40af">
        Blue: {input.cutWidthMm}×{input.cutDepthMm} mm active cut zone
      </text>
      <text x={338} y={292} fontSize={9.2} fill="#0369a1">
        Cyan tray: {res.waterTrayInnerWidthMm}×{res.waterTrayInnerDepthMm} mm · Outer: {res.gantryOuterFootprintXMm}×{res.gantryOuterFootprintYMm} mm
      </text>
      <text x={338} y={308} fontSize={9.2} fill="#dc2626">
        Red dots: 4× locator pins ({res.locatorPinSpanXMm}×{res.locatorPinSpanYMm} mm span)
      </text>
      <text x={338} y={324} fontSize={9.2} fill="#475569">
        Grid pitch: {res.gridSpec.pitchMm} mm (Ø{res.gridSpec.holeDiaMm} mm pin fit)
      </text>
    </svg>
  );
};

// ============================================================================
// MAIN PANEL COMPONENT
// ============================================================================

export const CncPlasmaTablePanel: React.FC<CncPlasmaTablePanelProps> = ({ unit }) => {
  const [input, setInput] = useState<CncPlasmaTableInput>(createDefaultCncPlasmaTableInput);
  const res = useMemo(() => calculateCncPlasmaTable(input, unit), [input, unit]);

  const handleSelectPlasma = (plasmaUnitId: PlasmaUnitPresetId) => {
    const spec = PLASMA_UNIT_PRESETS[plasmaUnitId];
    setInput((prev) => ({
      ...prev,
      plasmaUnitId,
      torchBarrelDiaMm: spec.torchBarrelDiaMm,
    }));
  };

  return (
    <div className="space-y-4">
      {/* Header + Power Source Presets + 1:1 Exports */}
      <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Zap className="w-4 h-4 text-blue-600" />
              Drop-On 600×600 CNC Plasma Table (Welding Fixture Top)
            </h2>
            <p className="text-xs text-slate-600 mt-0.5">
              Two-piece lift-off water tray + pinned gantry sized for UK non-HF blowback machines (GYS Cutter 45 CT &amp; R-Tech P50CNC), FormMet DXFs, and System-16 welding tables.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() =>
                downloadFile(
                  buildCncPlasmaPartHtml(input, res, 'torch-breakaway-plate'),
                  `cnc-torch-breakaway-${input.plasmaUnitId}-1to1.html`,
                  'text/html;charset=utf-8'
                )
              }
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-md cursor-pointer whitespace-nowrap shrink-0"
            >
              <Printer className="w-3.5 h-3.5" />
              1:1 Breakaway Plate
            </button>
            <button
              type="button"
              onClick={() =>
                downloadFile(
                  buildCncPlasmaPartDxf(input, res, 'torch-breakaway-plate'),
                  `cnc-torch-breakaway-${input.plasmaUnitId}.dxf`,
                  'application/dxf'
                )
              }
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-800 bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded-md cursor-pointer whitespace-nowrap shrink-0"
            >
              <FileCode className="w-3.5 h-3.5" />
              Torch Mount DXF
            </button>
            <button
              type="button"
              onClick={() =>
                downloadFile(
                  buildCncPlasmaPartDxf(input, res, 'locator-foot'),
                  `cnc-drop-on-foot-${input.fixtureGridId}.dxf`,
                  'application/dxf'
                )
              }
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-800 bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded-md cursor-pointer whitespace-nowrap shrink-0"
            >
              <FileCode className="w-3.5 h-3.5" />
              Pin Foot DXF
            </button>
            <button
              type="button"
              onClick={() =>
                downloadFile(
                  buildCncPlasmaPartDxf(input, res, 'slat-comb'),
                  `cnc-slat-comb-${res.waterTrayInnerDepthMm}mm.dxf`,
                  'application/dxf'
                )
              }
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-800 bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded-md cursor-pointer whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              Slat Comb DXF
            </button>
            <button
              type="button"
              onClick={() => setInput(createDefaultCncPlasmaTableInput())}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 rounded-md cursor-pointer whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset
            </button>
          </div>
        </div>

        {/* Plasma Cutter Selector */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          {(Object.values(PLASMA_UNIT_PRESETS)).map((spec) => {
            const active = input.plasmaUnitId === spec.id;
            return (
              <button
                key={spec.id}
                type="button"
                onClick={() => handleSelectPlasma(spec.id)}
                className={`p-2.5 text-left rounded-md border transition-colors cursor-pointer ${
                  active
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-slate-50 text-slate-800 border-slate-200 hover:bg-slate-100'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold">{spec.shortName}</span>
                  <span className={`text-[10px] font-mono ${active ? 'text-emerald-300' : 'text-emerald-700'}`}>
                    Non-HF Blowback
                  </span>
                </div>
                <div className={`text-[11px] mt-0.5 ${active ? 'text-slate-300' : 'text-slate-600'}`}>
                  {spec.ampsMin}–{spec.ampsMax} A · {spec.airFlowMinLpm}–{spec.airFlowMaxLpm} L/min @ {spec.airPressureMinBar}–{spec.airPressureMaxBar} bar
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Split Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Controls */}
        <aside className="lg:col-span-4 space-y-4">
          {/* 01. Drop-On Envelope & Fixture Table */}
          <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              01. Cut Envelope &amp; Welding Table Fit
            </h3>
            <div className="grid grid-cols-2 gap-2.5">
              <label className="block space-y-1">
                <span className="text-xs font-medium text-slate-700">Cut Width X (mm)</span>
                <input
                  type="number"
                  min={350}
                  max={1000}
                  step={25}
                  value={input.cutWidthMm}
                  onChange={(e) => setInput({ ...input, cutWidthMm: Number(e.target.value) || 600 })}
                  className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums border border-slate-300 rounded"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-xs font-medium text-slate-700">Cut Depth Y (mm)</span>
                <input
                  type="number"
                  min={350}
                  max={1000}
                  step={25}
                  value={input.cutDepthMm}
                  onChange={(e) => setInput({ ...input, cutDepthMm: Number(e.target.value) || 600 })}
                  className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums border border-slate-300 rounded"
                />
              </label>
            </div>
            <label className="block space-y-1">
              <span className="text-xs font-medium text-slate-700">Fixture Table Hole Grid</span>
              <select
                value={input.fixtureGridId}
                onChange={(e) =>
                  setInput({ ...input, fixtureGridId: e.target.value as FixtureTableGridId })
                }
                className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded bg-white"
              >
                {Object.values(FIXTURE_GRIDS).map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.label}
                  </option>
                ))}
              </select>
            </label>
            <div className="grid grid-cols-2 gap-2.5">
              <label className="block space-y-1">
                <span className="text-xs font-medium text-slate-700">Table Length (mm)</span>
                <input
                  type="number"
                  min={600}
                  max={2400}
                  step={50}
                  value={input.fixtureTableLengthMm}
                  onChange={(e) =>
                    setInput({ ...input, fixtureTableLengthMm: Number(e.target.value) || 1200 })
                  }
                  className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums border border-slate-300 rounded"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-xs font-medium text-slate-700">Table Width (mm)</span>
                <input
                  type="number"
                  min={500}
                  max={1500}
                  step={50}
                  value={input.fixtureTableWidthMm}
                  onChange={(e) =>
                    setInput({ ...input, fixtureTableWidthMm: Number(e.target.value) || 800 })
                  }
                  className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums border border-slate-300 rounded"
                />
              </label>
            </div>
          </div>

          {/* 02. Gantry Bridge, Belts & Controller */}
          <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              02. Gantry Bridge, Belts &amp; CNC Control
            </h3>
            <label className="block space-y-1">
              <span className="text-xs font-medium text-slate-700">X-Bridge Beam Section</span>
              <select
                value={input.beamSectionId}
                onChange={(e) =>
                  setInput({ ...input, beamSectionId: e.target.value as GantryBeamSectionId })
                }
                className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded bg-white"
              >
                {Object.values(GANTRY_BEAM_SECTIONS).map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="block space-y-1">
              <span className="text-xs font-medium text-slate-700">Belt Drive Spec</span>
              <select
                value={input.beltDriveId}
                onChange={(e) =>
                  setInput({ ...input, beltDriveId: e.target.value as BeltDriveSpecId })
                }
                className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded bg-white"
              >
                {Object.values(BELT_DRIVE_SPECS).map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="block space-y-1">
              <span className="text-xs font-medium text-slate-700">CNC Controller Architecture</span>
              <select
                value={input.controllerId}
                onChange={(e) =>
                  setInput({ ...input, controllerId: e.target.value as CncControllerArchId })
                }
                className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded bg-white"
              >
                {Object.values(CNC_CONTROLLER_SPECS).map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
            </label>
            <div className="grid grid-cols-2 gap-2.5">
              <label className="block space-y-1">
                <span className="text-xs font-medium text-slate-700">Torch Ø (mm)</span>
                <input
                  type="number"
                  min={24}
                  max={48}
                  step={0.5}
                  value={input.torchBarrelDiaMm}
                  onChange={(e) =>
                    setInput({ ...input, torchBarrelDiaMm: Number(e.target.value) || 35 })
                  }
                  className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums border border-slate-300 rounded"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-xs font-medium text-slate-700">Rapid (mm/min)</span>
                <input
                  type="number"
                  min={2000}
                  max={12000}
                  step={500}
                  value={input.rapidSpeedMmMin}
                  onChange={(e) =>
                    setInput({ ...input, rapidSpeedMmMin: Number(e.target.value) || 6000 })
                  }
                  className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums border border-slate-300 rounded"
                />
              </label>
            </div>
          </div>

          {/* 03. Water Tray & Garage Compressor */}
          <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              03. Shallow Water Tray &amp; Air Supply
            </h3>
            <label className="block space-y-1">
              <span className="text-xs font-medium text-slate-700">Water Tray Sheet Material</span>
              <select
                value={input.trayMaterialId}
                onChange={(e) =>
                  setInput({ ...input, trayMaterialId: e.target.value as PlasmaTrayMaterialId })
                }
                className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded bg-white"
              >
                <option value="ss304-1.5mm">1.5 mm Stainless 304 (No Rust)</option>
                <option value="galv-1.6mm">1.6 mm Galvanised / Zintec</option>
                <option value="mild-2.0mm">2.0 mm Mild Steel (Painted + Inhibitor)</option>
              </select>
            </label>
            <div className="grid grid-cols-2 gap-2.5">
              <label className="block space-y-1">
                <span className="text-xs font-medium text-slate-700">Water Fill (mm)</span>
                <input
                  type="number"
                  min={20}
                  max={60}
                  step={5}
                  value={input.waterFillDepthMm}
                  onChange={(e) =>
                    setInput({ ...input, waterFillDepthMm: Number(e.target.value) || 35 })
                  }
                  className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums border border-slate-300 rounded"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-xs font-medium text-slate-700">Slat Pitch (mm)</span>
                <input
                  type="number"
                  min={35}
                  max={100}
                  step={5}
                  value={input.slatPitchMm}
                  onChange={(e) =>
                    setInput({ ...input, slatPitchMm: Number(e.target.value) || 50 })
                  }
                  className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums border border-slate-300 rounded"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-xs font-medium text-slate-700">Comp. FAD (L/min)</span>
                <input
                  type="number"
                  min={80}
                  max={600}
                  step={10}
                  value={input.compressorFadLpm}
                  onChange={(e) =>
                    setInput({ ...input, compressorFadLpm: Number(e.target.value) || 240 })
                  }
                  className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums border border-slate-300 rounded"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-xs font-medium text-slate-700">Tank Receiver (L)</span>
                <input
                  type="number"
                  min={24}
                  max={300}
                  step={10}
                  value={input.compressorTankL}
                  onChange={(e) =>
                    setInput({ ...input, compressorTankL: Number(e.target.value) || 100 })
                  }
                  className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums border border-slate-300 rounded"
                />
              </label>
            </div>
          </div>
        </aside>

        {/* Right Engineering Output */}
        <section className="lg:col-span-8 space-y-4">
          {/* 4-Metric KPI Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="bg-white border border-slate-200 rounded-lg p-3">
              <div className="text-[11px] font-medium text-slate-500">Drop-On Pin Span</div>
              <div className="text-base font-bold font-mono tabular-nums text-slate-900 mt-0.5">
                {res.locatorPinSpanXMm}×{res.locatorPinSpanYMm}
              </div>
              <div
                className={`text-[11px] font-semibold mt-0.5 ${
                  res.fitsOnWeldingTable ? 'text-emerald-700' : 'text-rose-700'
                }`}
              >
                {res.fitsOnWeldingTable
                  ? `Fits ${input.fixtureTableLengthMm}×${input.fixtureTableWidthMm} table`
                  : 'Exceeds table width'}
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-lg p-3">
              <div className="text-[11px] font-medium text-slate-500">1-Person Lift Weights</div>
              <div className="text-base font-bold font-mono tabular-nums text-slate-900 mt-0.5">
                {res.gantryLiftMassKg} / {res.trayDryMassKg} kg
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5">
                Gantry / Drained Tray ({res.waterVolumeLitres} L water)
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-lg p-3">
              <div className="text-[11px] font-medium text-slate-500">Bridge Flex &amp; Res</div>
              <div className="text-base font-bold font-mono tabular-nums text-slate-900 mt-0.5">
                {res.bridgeDeflectionMm.toFixed(3)} mm
              </div>
              <div className="text-[11px] text-slate-500 font-mono tabular-nums mt-0.5">
                {res.stepResolutionMm.toFixed(4)} mm/step · {res.stepperRpmAtRapid} RPM
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-lg p-3">
              <div className="text-[11px] font-medium text-slate-500">Compressor Air Margin</div>
              <div
                className={`text-base font-bold font-mono tabular-nums mt-0.5 ${
                  res.airHeadroomPct >= 15
                    ? 'text-emerald-700'
                    : res.airHeadroomPct >= 0
                      ? 'text-amber-700'
                      : 'text-rose-700'
                }`}
              >
                {res.airHeadroomPct >= 0 ? '+' : ''}
                {res.airHeadroomPct}% FAD
              </div>
              <div className="text-[11px] text-slate-500 font-mono tabular-nums mt-0.5">
                Needs {res.plasmaSpec.airFlowMinLpm}–{res.plasmaSpec.airFlowMaxLpm} L/min
              </div>
            </div>
          </div>

          {res.warnings.length > 0 && (
            <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 space-y-1.5">
              {res.warnings.map((w, idx) => (
                <div key={idx} className="flex items-start gap-2 text-xs text-amber-900">
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                  <span>{w}</span>
                </div>
              ))}
            </div>
          )}

          {/* Dual-View Blueprint */}
          <div className="bg-white border border-slate-200 rounded-lg p-3">
            <CncPlasmaBlueprintSvg input={input} res={res} unit={unit} />
          </div>

          {/* Selected Plasma Unit CNC Integration Card */}
          <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-700">
                {res.plasmaSpec.model} — UK Integration Spec
              </span>
              <span className="text-[11px] font-semibold text-emerald-700 inline-flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" />
                {res.plasmaSpec.ignitionType}
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-slate-700">
              <div>
                <span className="font-semibold text-slate-900">Supply &amp; Duty:</span>{' '}
                {res.plasmaSpec.supplySpec} · {res.plasmaSpec.dutyCycleNote}
              </div>
              <div>
                <span className="font-semibold text-slate-900">Rated Capacity:</span> Clean cut up to{' '}
                {res.plasmaSpec.cleanCutMildMm} mm · Pierce up to {res.plasmaSpec.pierceMaxMildMm} mm mild steel
              </div>
              <div className="sm:col-span-2">
                <span className="font-semibold text-slate-900">CNC Port Wiring:</span>{' '}
                {res.plasmaSpec.cncInterfaceNote}
              </div>
              <div className="sm:col-span-2">
                <span className="font-semibold text-slate-900">Controller Isolation:</span>{' '}
                {res.controllerSpec.isolationNote}
              </div>
            </div>
          </div>

          {/* Cut List & Hardware BOM */}
          <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-600">
                Drop-On CNC Plasma Table Cut List &amp; Hardware BOM
              </span>
              <span className="text-[11px] font-mono text-slate-500">
                {res.slatCount} slats · {res.waterTrayOuterWidthMm}×{res.waterTrayOuterDepthMm} mm tray
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-slate-50 text-slate-500">
                  <tr>
                    <th className="text-left px-3 py-2 font-semibold">#</th>
                    <th className="text-left px-3 py-2 font-semibold">Part</th>
                    <th className="text-right px-3 py-2 font-semibold">Qty</th>
                    <th className="text-left px-3 py-2 font-semibold">Material / Spec</th>
                    <th className="text-left px-3 py-2 font-semibold">Dimensions</th>
                    <th className="text-left px-3 py-2 font-semibold">Notes</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {res.cutList.map((row) => (
                    <tr key={row.itemNo}>
                      <td className="px-3 py-2 font-mono text-slate-500">{row.itemNo}</td>
                      <td className="px-3 py-2 font-semibold text-slate-900">{row.partName}</td>
                      <td className="px-3 py-2 text-right font-mono tabular-nums text-slate-700">{row.qty}</td>
                      <td className="px-3 py-2 text-slate-700">{row.material}</td>
                      <td className="px-3 py-2 font-mono tabular-nums text-slate-700">{row.dimensionsMm}</td>
                      <td className="px-3 py-2 text-slate-600">{row.notes}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Build Sequence */}
          <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-2.5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Fabrication, Electrical Isolation &amp; Commissioning Steps
            </h3>
            <ol className="space-y-1.5 list-decimal list-inside text-xs text-slate-700">
              {res.buildSteps.map((step, i) => (
                <li key={i} className="leading-relaxed">
                  {step}
                </li>
              ))}
            </ol>
          </div>

          <EquationsVerifierDrawer equations={res.equations} />
        </section>
      </div>
    </div>
  );
};
