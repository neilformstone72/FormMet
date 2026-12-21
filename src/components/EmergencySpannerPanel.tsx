import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileCode,
  Printer,
  RotateCcw,
  Wrench,
} from 'lucide-react';
import { UnitSystem } from '../types/engineering';
import {
  buildEmergencySpannerDxf,
  buildEmergencySpannerTemplateHtml,
  calculateEmergencySpanner,
  COMMON_DECIMAL_AF_PRESETS_MM,
  COMMON_METRIC_AF_SIZES_MM,
  createDefaultEmergencySpannerInput,
  EmergencySpannerInput,
  EmergencySpannerResult,
  EmergencySpannerStyle,
  Point2D,
  SPANNER_PLATE_MATERIALS,
  SpannerDutyProfile,
  SpannerFitClass,
  SpannerPlateMaterialId,
} from '../utils/emergencySpannerMath';
import { EquationsVerifierDrawer } from './EquationsVerifierDrawer';

interface EmergencySpannerPanelProps {
  unit: UnitSystem;
}

const MM_PER_IN = 25.4;

function fmtLength(mm: number, unit: UnitSystem, decMm = 1): string {
  if (unit === 'in') {
    return `${(mm / MM_PER_IN).toFixed(decMm === 2 ? 4 : 3)} in (${mm.toFixed(decMm)} mm)`;
  }
  return `${mm.toFixed(decMm)} mm`;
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

function ptsToSvg(pts: Point2D[], ox: number, oy: number, scale: number): string {
  if (pts.length === 0) return '';
  return (
    pts
      .map(
        (p, idx) =>
          `${idx === 0 ? 'M' : 'L'}${((p.x + ox) * scale).toFixed(2)},${((p.y + oy) * scale).toFixed(2)}`
      )
      .join(' ') + ' Z'
  );
}

const SpannerBlueprintSvg: React.FC<{
  input: EmergencySpannerInput;
  res: EmergencySpannerResult;
  unit: UnitSystem;
}> = ({ input, res, unit }) => {
  const vbW = 760;
  const vbH = 300;
  const marginX = 64;
  const marginY = 58;
  const availW = vbW - 2 * marginX;
  const availH = vbH - 2 * marginY;

  const spanX = Math.max(20, res.overallLengthMm);
  const spanY = Math.max(10, res.overallWidthMm);
  const scale = Math.min(availW / spanX, availH / spanY);

  const drawnW = spanX * scale;
  const drawnH = spanY * scale;
  // Center drawing in SVG
  const ox = -res.bbox.minX + (vbW / scale - spanX) / 2;
  const oy = -res.bbox.minY + (vbH / scale - spanY) / 2;

  const outerPath = ptsToSvg(res.outerContour, ox, oy, scale);
  const innerPath = res.innerCutout.length > 0 ? ptsToSvg(res.innerCutout, ox, oy, scale) : '';
  const hex1Path = ptsToSvg(res.hexGhost1, ox, oy, scale);
  const hex2Path = res.hexGhost2.length > 0 ? ptsToSvg(res.hexGhost2, ox, oy, scale) : '';

  const leftPx = (res.bbox.minX + ox) * scale;
  const rightPx = (res.bbox.maxX + ox) * scale;
  const topPx = (res.bbox.minY + oy) * scale;
  const botPx = (res.bbox.maxY + oy) * scale;
  const centerYpx = oy * scale;
  const head1CxPx = (res.head1.centerX + ox) * scale;

  const overallDimY = Math.min(vbH - 18, botPx + 28);
  const headWidthDimX = Math.max(22, leftPx - 22);

  return (
    <svg
      viewBox={`0 0 ${vbW} ${vbH}`}
      className="w-full h-auto block"
      role="img"
      aria-label={`Emergency Spanner 2D blueprint for ${res.head1.nominalAfMm.toFixed(1)} mm AF`}
    >
      <rect x={0} y={0} width={vbW} height={vbH} rx={8} fill="#ffffff" />

      {/* Faint engineering grid */}
      <defs>
        <pattern id="espGrid" width="20" height="20" patternUnits="userSpaceOnUse">
          <path d="M 20 0 L 0 0 0 20" fill="none" stroke="#f1f5f9" strokeWidth="1" />
        </pattern>
      </defs>
      <rect x={0} y={0} width={vbW} height={vbH} fill="url(#espGrid)" />

      {/* Header bar inside drawing */}
      <text x={18} y={20} fontSize={11} fontWeight={700} fill="#0f172a">
        1:1 FLAT PLATE CUTTING PROFILE · {res.head1.nominalAfMm.toFixed(1)} MM AF
        {res.head2 ? ` × ${res.head2.nominalAfMm.toFixed(1)} MM AF` : ''} ({res.material.shortName},{' '}
        {res.plateThicknessMm.toFixed(1)} mm)
      </text>
      <text x={vbW - 18} y={20} textAnchor="end" fontSize={10} fontWeight={600} fill="#475569">
        Cut Jaw: {res.head1.cutJawOpeningMm.toFixed(2)} mm · DrawnW×H: {drawnW.toFixed(0)}×{drawnH.toFixed(0)}px
      </text>

      {/* Main spanner body */}
      <path d={outerPath} fill="#e2e8f0" stroke="#0f172a" strokeWidth={2} strokeLinejoin="round" />

      {/* Ring internal hex cutout */}
      {innerPath && (
        <path d={innerPath} fill="#ffffff" stroke="#0f172a" strokeWidth={1.8} strokeLinejoin="round" />
      )}

      {/* Dashed nominal hex fastener ghost */}
      <path d={hex1Path} fill="rgba(37, 99, 235, 0.10)" stroke="#2563eb" strokeWidth={1.2} strokeDasharray="4,3" />
      {hex2Path && (
        <path d={hex2Path} fill="rgba(37, 99, 235, 0.10)" stroke="#2563eb" strokeWidth={1.2} strokeDasharray="4,3" />
      )}

      {/* Axis centerline */}
      <line
        x1={Math.max(12, leftPx - 14)}
        y1={centerYpx}
        x2={Math.min(vbW - 12, rightPx + 14)}
        y2={centerYpx}
        stroke="#64748b"
        strokeWidth={1}
        strokeDasharray="8,4,2,4"
      />

      {/* Relief, starter & hanging drill targets */}
      {res.drillHoles.map((h) => {
        const cx = (h.x + ox) * scale;
        const cy = (h.y + oy) * scale;
        const r = Math.max(2.2, (h.diaMm / 2) * scale);
        const color =
          h.kind === 'relief' ? '#dc2626' : h.kind === 'center-starter' ? '#2563eb' : '#0f172a';
        return (
          <g key={h.id}>
            <circle cx={cx} cy={cy} r={r} fill="#ffffff" stroke={color} strokeWidth={1.4} />
            <line x1={cx - r - 3} y1={cy} x2={cx + r + 3} y2={cy} stroke={color} strokeWidth={0.8} />
            <line x1={cx} y1={cy - r - 3} x2={cx} y2={cy + r + 3} stroke={color} strokeWidth={0.8} />
          </g>
        );
      })}

      {/* Overall length dimension */}
      <g stroke="#334155" strokeWidth={1}>
        <line x1={leftPx} y1={botPx + 4} x2={leftPx} y2={overallDimY + 5} />
        <line x1={rightPx} y1={botPx + 4} x2={rightPx} y2={overallDimY + 5} />
        <line x1={leftPx} y1={overallDimY} x2={rightPx} y2={overallDimY} />
      </g>
      <rect x={(leftPx + rightPx) / 2 - 58} y={overallDimY - 9} width={116} height={16} rx={3} fill="#ffffff" />
      <text x={(leftPx + rightPx) / 2} y={overallDimY + 3} textAnchor="middle" fontSize={10} fontWeight={700} fill="#0f172a">
        L = {fmtLength(res.overallLengthMm, unit, 1)}
      </text>

      {/* Head OD dimension on left */}
      <g stroke="#334155" strokeWidth={1}>
        <line x1={headWidthDimX - 4} y1={topPx} x2={leftPx + 14} y2={topPx} />
        <line x1={headWidthDimX - 4} y1={botPx} x2={leftPx + 14} y2={botPx} />
        <line x1={headWidthDimX} y1={topPx} x2={headWidthDimX} y2={botPx} />
      </g>
      <text
        x={headWidthDimX - 6}
        y={(topPx + botPx) / 2}
        textAnchor="middle"
        fontSize={9.5}
        fontWeight={700}
        fill="#0f172a"
        transform={`rotate(-90 ${headWidthDimX - 6} ${(topPx + botPx) / 2})`}
      >
        W = {res.overallWidthMm.toFixed(1)} mm
      </text>

      {/* Callout badge above head 1 */}
      <text x={head1CxPx} y={Math.max(36, topPx - 10)} textAnchor="middle" fontSize={9.5} fontWeight={700} fill="#1d4ed8">
        Jaw: {res.head1.cutJawOpeningMm.toFixed(2)} mm · {res.head1.jawOffsetAngleDeg}°
      </text>

      {/* Legend footer */}
      <text x={18} y={vbH - 8} fontSize={9.5} fill="#475569">
        Blue dashed = Nominal {res.head1.nominalAfMm.toFixed(1)} mm Hex Fastener · Red circles = Relief Drills (Ø
        {res.head1.reliefDrillDiaMm.toFixed(1)} mm) · Cheek = {res.head1.cheekWidthMm.toFixed(1)} mm · Neck ={' '}
        {res.handleNeckWidthMm.toFixed(1)} mm · Style: {input.headStyle}
      </text>
    </svg>
  );
};

export const EmergencySpannerPanel: React.FC<EmergencySpannerPanelProps> = ({ unit }) => {
  const [input, setInput] = useState<EmergencySpannerInput>(() =>
    createDefaultEmergencySpannerInput()
  );

  const res = useMemo(() => calculateEmergencySpanner(input, unit), [input, unit]);

  const update = (patch: Partial<EmergencySpannerInput>) => {
    setInput((prev) => ({ ...prev, ...patch }));
  };

  const stepAf = (field: 'afSizeMm' | 'afSize2Mm', delta: number) => {
    const next = Math.max(6.0, Math.min(120.0, Math.round((input[field] + delta) * 10) / 10));
    update({ [field]: next });
  };

  const styles: Array<{ id: EmergencySpannerStyle; label: string; sub: string }> = [
    { id: 'open-15deg', label: 'Open-End 15°', sub: 'Standard ISO offset' },
    { id: 'open-straight', label: 'Open-End 0° Straight', sub: 'Easiest to hacksaw' },
    { id: 'ring-6pt', label: '6-Point Ring / Box', sub: 'Max strength, thin plate' },
    { id: 'double-open', label: 'Double Open-End', sub: 'Two independent AF sizes' },
  ];

  const fitOptions: Array<{ id: SpannerFitClass; label: string; hint: string }> = [
    { id: 'iso-691', label: 'ISO 691 Standard Clearance', hint: 'Balanced workshop fit' },
    { id: 'tight-filed', label: 'Tight Precision Fit', hint: 'Minimal jaw play' },
    { id: 'loose-corroded', label: 'Loose / Painted / Rusty Nut', hint: 'Extra slip clearance' },
  ];

  const dutyOptions: Array<{ id: SpannerDutyProfile; label: string }> = [
    { id: 'slim-cone', label: 'Slim / Cone (1.85×AF)' },
    { id: 'standard', label: 'Standard DIN (2.15×AF)' },
    { id: 'heavy-mild-steel', label: 'Heavy Mild-Steel Plate (2.40×AF)' },
  ];

  return (
    <div className="space-y-4">
      {/* Header & Material Safety Warning Banner */}
      <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Wrench className="w-4 h-4 text-blue-600" />
              Emergency Spanner Maker — Scalable 1:1 Flat-Plate Cutting Template (0.1 mm Increments)
            </h2>
            <p className="text-xs text-slate-600 mt-0.5">
              Design an instant custom open-end or 6-point ring spanner at any Across-Flats size from 6.0 to 120.0 mm in 0.1 mm steps, with exact ISO 691 jaw clearance, throat relief drills, and structural beam-bending safe-torque verification.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                const html = buildEmergencySpannerTemplateHtml(input, res, unit);
                downloadFile(
                  html,
                  `emergency-spanner-${res.head1.nominalAfMm.toFixed(1)}mm-1to1-template.html`,
                  'text/html;charset=utf-8'
                );
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-md cursor-pointer shadow-xs"
            >
              <Printer className="w-3.5 h-3.5" />
              1:1 Printable Template (HTML)
            </button>
            <button
              type="button"
              onClick={() => {
                const dxf = buildEmergencySpannerDxf(input, res);
                downloadFile(
                  dxf,
                  `emergency-spanner-${res.head1.nominalAfMm.toFixed(1)}mm-1to1.dxf`,
                  'application/dxf'
                );
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-800 bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded-md cursor-pointer"
            >
              <FileCode className="w-3.5 h-3.5" />
              Export 1:1 DXF (Laser/Plasma)
            </button>
            <button
              type="button"
              onClick={() => setInput(createDefaultEmergencySpannerInput())}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 rounded-md cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset
            </button>
          </div>
        </div>

        {/* Explicit Wood/Cardboard Warning Callout */}
        <div className="bg-amber-50 border border-amber-300 rounded-md px-3 py-2 flex items-start gap-2 text-xs text-amber-950">
          <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <div>
            <span className="font-bold">*Wood / cardboard / MDF / plastic NOT recommended for applying torque:</span>{' '}
            Print the 1:1 template onto paper or light card strictly as a glue-on cutting &amp; drilling guide for flat steel or metal plate (mild steel, 4130/S355, stainless, or 6061-T6 alloy for soft AN fittings).
          </div>
        </div>
      </div>

      {/* Main Two-Column Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Control Column */}
        <aside className="lg:col-span-4 xl:col-span-4 space-y-4">
          {/* Style Selector */}
          <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              1. Spanner Head Style
            </h3>
            <div className="grid grid-cols-2 gap-1.5">
              {styles.map((s) => {
                const active = input.headStyle === s.id;
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => update({ headStyle: s.id })}
                    className={`p-2 text-left rounded-md border transition-colors cursor-pointer ${
                      active
                        ? 'bg-blue-600 text-white border-blue-600'
                        : 'bg-slate-50 text-slate-800 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    <div className="text-xs font-bold">{s.label}</div>
                    <div className={`text-[11px] ${active ? 'text-blue-100' : 'text-slate-500'}`}>
                      {s.sub}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 0.1 mm Increment Size Selector */}
          <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                2. Wrench AF Size (0.1 mm Steps)
              </h3>
              <span className="text-[11px] font-semibold text-blue-700 bg-blue-50 px-2 py-0.5 rounded">
                6.0 – 120.0 mm
              </span>
            </div>

            {/* Primary Head AF */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs font-medium text-slate-700">
                <span>{input.headStyle === 'double-open' ? 'Primary End AF (mm)' : 'Across-Flats Nominal Size (mm)'}</span>
                <span className="font-mono font-bold text-slate-900">
                  {res.head1.nominalAfMm.toFixed(1)} mm ({(res.head1.nominalAfMm / MM_PER_IN).toFixed(3)}&quot;)
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => stepAf('afSizeMm', -1.0)}
                  className="px-2 py-1.5 text-xs font-mono font-semibold bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded cursor-pointer"
                  title="Decrease 1.0 mm"
                >
                  −1
                </button>
                <button
                  type="button"
                  onClick={() => stepAf('afSizeMm', -0.1)}
                  className="px-2 py-1.5 text-xs font-mono font-semibold bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded cursor-pointer"
                  title="Decrease 0.1 mm"
                >
                  −0.1
                </button>
                <input
                  type="number"
                  min={6.0}
                  max={120.0}
                  step={0.1}
                  value={input.afSizeMm}
                  onChange={(e) => {
                    const v = parseFloat(e.target.value);
                    if (Number.isFinite(v)) update({ afSizeMm: Math.round(v * 10) / 10 });
                  }}
                  className="w-full px-2.5 py-1.5 text-sm font-mono font-bold text-center border border-slate-300 rounded bg-white"
                  aria-label="Primary Across-Flats Size (mm)"
                />
                <button
                  type="button"
                  onClick={() => stepAf('afSizeMm', 0.1)}
                  className="px-2 py-1.5 text-xs font-mono font-semibold bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded cursor-pointer"
                  title="Increase 0.1 mm"
                >
                  +0.1
                </button>
                <button
                  type="button"
                  onClick={() => stepAf('afSizeMm', 1.0)}
                  className="px-2 py-1.5 text-xs font-mono font-semibold bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded cursor-pointer"
                  title="Increase 1.0 mm"
                >
                  +1
                </button>
              </div>
              <input
                type="range"
                min={6.0}
                max={120.0}
                step={0.1}
                value={input.afSizeMm}
                onChange={(e) => update({ afSizeMm: Number(e.target.value) })}
                className="w-full accent-blue-600 cursor-pointer"
                aria-label="Primary AF Slider"
              />
            </div>

            {/* Secondary Head AF if double-open */}
            {input.headStyle === 'double-open' && (
              <div className="pt-2 border-t border-slate-200 space-y-1.5">
                <div className="flex items-center justify-between text-xs font-medium text-slate-700">
                  <span>Opposite End AF (mm)</span>
                  <span className="font-mono font-bold text-slate-900">
                    {res.head2?.nominalAfMm.toFixed(1)} mm
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => stepAf('afSize2Mm', -0.1)}
                    className="px-2 py-1 text-xs font-mono font-semibold bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded cursor-pointer"
                  >
                    −0.1
                  </button>
                  <input
                    type="number"
                    min={6.0}
                    max={120.0}
                    step={0.1}
                    value={input.afSize2Mm}
                    onChange={(e) => {
                      const v = parseFloat(e.target.value);
                      if (Number.isFinite(v)) update({ afSize2Mm: Math.round(v * 10) / 10 });
                    }}
                    className="w-full px-2 py-1 text-sm font-mono font-bold text-center border border-slate-300 rounded bg-white"
                    aria-label="Secondary Across-Flats Size (mm)"
                  />
                  <button
                    type="button"
                    onClick={() => stepAf('afSize2Mm', 0.1)}
                    className="px-2 py-1 text-xs font-mono font-semibold bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded cursor-pointer"
                  >
                    +0.1
                  </button>
                </div>
                <input
                  type="range"
                  min={6.0}
                  max={120.0}
                  step={0.1}
                  value={input.afSize2Mm}
                  onChange={(e) => update({ afSize2Mm: Number(e.target.value) })}
                  className="w-full accent-blue-600 cursor-pointer"
                />
              </div>
            )}

            {/* Quick Metric & Decimal/SAE AF Presets */}
            <div className="space-y-1.5 pt-1">
              <div className="text-[11px] font-semibold text-slate-500">Quick Metric AF (mm)</div>
              <div className="flex flex-wrap gap-1">
                {COMMON_METRIC_AF_SIZES_MM.map((sz) => (
                  <button
                    key={sz}
                    type="button"
                    onClick={() => update({ afSizeMm: sz })}
                    className={`px-1.5 py-0.5 text-[11px] font-mono rounded border cursor-pointer ${
                      Math.abs(input.afSizeMm - sz) < 0.05
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {sz}
                  </button>
                ))}
              </div>
              <div className="text-[11px] font-semibold text-slate-500 pt-1">
                Quick SAE / AN / Fractional (0.1 mm precision)
              </div>
              <div className="flex flex-wrap gap-1">
                {COMMON_DECIMAL_AF_PRESETS_MM.map((p) => (
                  <button
                    key={p.label}
                    type="button"
                    onClick={() => update({ afSizeMm: p.mm })}
                    className={`px-1.5 py-0.5 text-[11px] font-mono rounded border cursor-pointer ${
                      Math.abs(input.afSizeMm - p.mm) < 0.05
                        ? 'bg-blue-700 text-white border-blue-700'
                        : 'bg-blue-50/60 text-blue-800 border-blue-200 hover:bg-blue-100'
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Plate Material, Thickness & Proportions */}
          <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              3. Flat Metal Plate &amp; Jaw Proportions
            </h3>

            <label className="block space-y-1">
              <span className="text-xs font-medium text-slate-700">Plate Alloy</span>
              <select
                value={input.materialId}
                onChange={(e) => update({ materialId: e.target.value as SpannerPlateMaterialId })}
                className="w-full px-2.5 py-1.5 text-xs font-medium bg-white border border-slate-300 rounded-md"
              >
                {Object.values(SPANNER_PLATE_MATERIALS).map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
              </select>
              <span className="block text-[11px] text-slate-500">{res.material.shopNote}</span>
            </label>

            <div className="grid grid-cols-2 gap-2.5">
              <label className="block space-y-1">
                <span className="text-xs font-medium text-slate-700">Plate Thickness (mm)</span>
                <input
                  type="number"
                  min={2.0}
                  max={25.0}
                  step={0.5}
                  value={input.plateThicknessMm}
                  onChange={(e) => {
                    const v = parseFloat(e.target.value);
                    if (Number.isFinite(v)) update({ plateThicknessMm: v });
                  }}
                  className="w-full px-2.5 py-1.5 text-xs font-mono font-semibold border border-slate-300 rounded-md"
                />
              </label>

              <label className="block space-y-1">
                <span className="text-xs font-medium text-slate-700">Handle Span (0 = Auto)</span>
                <input
                  type="number"
                  min={0}
                  max={650}
                  step={5}
                  value={input.handleLengthOverrideMm}
                  onChange={(e) => {
                    const v = parseFloat(e.target.value);
                    if (Number.isFinite(v)) update({ handleLengthOverrideMm: Math.max(0, v) });
                  }}
                  className="w-full px-2.5 py-1.5 text-xs font-mono font-semibold border border-slate-300 rounded-md"
                />
              </label>
            </div>

            <label className="block space-y-1">
              <span className="text-xs font-medium text-slate-700">Jaw Clearance Standard</span>
              <select
                value={input.fitClass}
                onChange={(e) => update({ fitClass: e.target.value as SpannerFitClass })}
                className="w-full px-2.5 py-1.5 text-xs font-medium bg-white border border-slate-300 rounded-md"
              >
                {fitOptions.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.label} ({f.hint})
                  </option>
                ))}
              </select>
            </label>

            <label className="block space-y-1">
              <span className="text-xs font-medium text-slate-700">Head / Cheek Duty Profile</span>
              <select
                value={input.dutyProfile}
                onChange={(e) => update({ dutyProfile: e.target.value as SpannerDutyProfile })}
                className="w-full px-2.5 py-1.5 text-xs font-medium bg-white border border-slate-300 rounded-md"
              >
                {dutyOptions.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.label}
                  </option>
                ))}
              </select>
            </label>

            <div className="pt-1 space-y-1.5">
              <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={input.includeCornerReliefDrills}
                  onChange={(e) => update({ includeCornerReliefDrills: e.target.checked })}
                  className="rounded border-slate-300 text-blue-600"
                />
                <span>Include Throat / Hex Corner-Relief Drills (recommended)</span>
              </label>
              {input.headStyle !== 'double-open' && (
                <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={input.includeHangingHole}
                    onChange={(e) => update({ includeHangingHole: e.target.checked })}
                    className="rounded border-slate-300 text-blue-600"
                  />
                  <span>Include Tail Hanging / Lanyard Hole</span>
                </label>
              )}
            </div>
          </div>
        </aside>

        {/* Right Engineering Output & Blueprint Column */}
        <section className="lg:col-span-8 xl:col-span-8 space-y-4">
          {/* 4-Card KPI Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
            <div className="bg-white border border-slate-200 rounded-lg p-3.5">
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Cut Jaw Opening
              </div>
              <div className="text-xl font-bold font-mono text-slate-900 mt-0.5">
                {res.head1.cutJawOpeningMm.toFixed(2)} mm
              </div>
              <div className="text-[11px] text-slate-600 mt-0.5">
                ISO 691 band: {(res.head1.nominalAfMm + res.head1.isoMinClearanceMm).toFixed(2)}–
                {(res.head1.nominalAfMm + res.head1.isoMaxClearanceMm).toFixed(2)} mm
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-lg p-3.5">
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Safe Torque (SF 1.5)
              </div>
              <div className="text-xl font-bold font-mono text-blue-700 mt-0.5">
                {res.safeWorkingTorqueNm.toFixed(1)} N·m
              </div>
              <div className="text-[11px] text-slate-600 mt-0.5">
                {res.safeWorkingTorqueLbFt.toFixed(1)} lb·ft · Limit: {res.governingFailureMode}
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-lg p-3.5">
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Min Flat Bar Blank
              </div>
              <div className="text-xl font-bold font-mono text-slate-900 mt-0.5">
                {res.minBlankLengthMm} × {res.minBlankWidthMm}
              </div>
              <div className="text-[11px] text-slate-600 mt-0.5">
                mm × {res.plateThicknessMm.toFixed(1)} mm ({res.rawBlankMassKg.toFixed(2)} kg blank)
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-lg p-3.5">
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Relief Drill &amp; Hex Corners
              </div>
              <div className="text-xl font-bold font-mono text-slate-900 mt-0.5">
                Ø{res.head1.reliefDrillDiaMm.toFixed(1)} mm
              </div>
              <div className="text-[11px] text-slate-600 mt-0.5">
                Hex corners: {res.head1.hexAcrossCornersMm.toFixed(2)} mm · Part {res.finishedPartMassKg.toFixed(2)} kg
              </div>
            </div>
          </div>

          {/* Warnings */}
          {res.warnings.length > 0 && (
            <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 space-y-1.5">
              {res.warnings.map((w, i) => (
                <div key={i} className="flex items-start gap-2 text-xs text-amber-900">
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                  <span>{w}</span>
                </div>
              ))}
            </div>
          )}

          {/* Live 2D Blueprint */}
          <div className="bg-white border border-slate-200 rounded-lg p-3">
            <SpannerBlueprintSvg input={input} res={res} unit={unit} />
          </div>

          {/* Dimension Summary & Drill Hole Coordinates Table */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-2.5">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Structural &amp; Geometric Summary
              </h3>
              <dl className="grid grid-cols-2 gap-y-1.5 gap-x-3 text-xs">
                <dt className="text-slate-500">Finished Envelope</dt>
                <dd className="font-mono font-semibold text-slate-900 text-right">
                  {res.overallLengthMm.toFixed(1)} × {res.overallWidthMm.toFixed(1)} mm
                </dd>
                <dt className="text-slate-500">Head Outer Diameter</dt>
                <dd className="font-mono font-semibold text-slate-900 text-right">
                  Ø{res.head1.headDiaMm.toFixed(1)} mm
                </dd>
                <dt className="text-slate-500">
                  {res.head1.isRing ? 'Min Ring Wall' : 'Jaw Cheek Width'}
                </dt>
                <dd className="font-mono font-semibold text-slate-900 text-right">
                  {(res.head1.isRing ? res.head1.ringMinWallMm : res.head1.cheekWidthMm).toFixed(1)} mm
                </dd>
                <dt className="text-slate-500">Handle Neck / Tail</dt>
                <dd className="font-mono font-semibold text-slate-900 text-right">
                  {res.handleNeckWidthMm.toFixed(1)} / {res.handleTailWidthMm.toFixed(1)} mm
                </dd>
                <dt className="text-slate-500">Head Yield Torque</dt>
                <dd className="font-mono font-semibold text-slate-900 text-right">
                  {res.headYieldTorqueNm.toFixed(1)} N·m
                </dd>
                <dt className="text-slate-500">Handle Neck Yield Torque</dt>
                <dd className="font-mono font-semibold text-slate-900 text-right">
                  {res.shankYieldTorqueNm.toFixed(1)} N·m
                </dd>
                <dt className="text-slate-500">Hand Pull at Safe Torque</dt>
                <dd className="font-mono font-semibold text-blue-700 text-right">
                  {res.handPullAtSafeTorqueN} N ({(res.handPullAtSafeTorqueN / 9.80665).toFixed(1)} kgf)
                </dd>
                <dt className="text-slate-500">Single-Sheet A4 Fit</dt>
                <dd className="font-semibold text-right flex items-center justify-end gap-1">
                  {res.fitsSingleA4Landscape ? (
                    <span className="text-emerald-700 inline-flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Yes (A4 Landscape)
                    </span>
                  ) : (
                    <span className="text-amber-700">Tile / Poster 100%</span>
                  )}
                </dd>
              </dl>
            </div>

            <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Drill Targets (Datum: Head 1 Center 0,0)
                </h3>
                <button
                  type="button"
                  onClick={() => {
                    const html = buildEmergencySpannerTemplateHtml(input, res, unit);
                    downloadFile(
                      html,
                      `emergency-spanner-${res.head1.nominalAfMm.toFixed(1)}mm-1to1-template.html`,
                      'text/html;charset=utf-8'
                    );
                  }}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-600 hover:underline cursor-pointer"
                >
                  <Download className="w-3 h-3" />
                  1:1 Template
                </button>
              </div>
              <div className="max-h-44 overflow-y-auto border border-slate-200 rounded">
                <table className="w-full text-xs">
                  <thead className="bg-slate-50 text-slate-500 sticky top-0">
                    <tr>
                      <th className="text-left px-2 py-1 font-semibold">ID</th>
                      <th className="text-left px-2 py-1 font-semibold">Role</th>
                      <th className="text-right px-2 py-1 font-semibold">X (mm)</th>
                      <th className="text-right px-2 py-1 font-semibold">Y (mm)</th>
                      <th className="text-right px-2 py-1 font-semibold">Drill Ø</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-mono">
                    {res.drillHoles.map((h) => (
                      <tr key={h.id}>
                        <td className="px-2 py-1 font-bold text-slate-900">{h.label}</td>
                        <td className="px-2 py-1 font-sans text-slate-600 capitalize">
                          {h.kind.replace('-', ' ')}
                        </td>
                        <td className="px-2 py-1 text-right">{h.x.toFixed(2)}</td>
                        <td className="px-2 py-1 text-right">{h.y.toFixed(2)}</td>
                        <td className="px-2 py-1 text-right font-semibold text-blue-700">
                          {h.diaMm.toFixed(1)} mm
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* DIY Cutting & Filing Sequence */}
          <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Workshop Cut &amp; File Procedure
            </h3>
            <ol className="list-decimal list-inside space-y-1.5 text-xs text-slate-700">
              {res.fabricationSteps.map((step, idx) => (
                <li key={idx}>{step}</li>
              ))}
            </ol>
          </div>

          {/* Verified Equations Audit Drawer */}
          <EquationsVerifierDrawer equations={res.equations} />
        </section>
      </div>
    </div>
  );
};
