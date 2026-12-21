import React, { useMemo } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Compass,
  Download,
  RotateCcw,
} from 'lucide-react';
import { UnitSystem } from '../types/engineering';
import {
  applyTaperPreset,
  buildTaperSetupSheetHtml,
  calculateTaperTurning,
  TAPER_PRESETS,
  TaperPresetId,
  TaperTurningInput,
  TaperTurningResult,
} from '../utils/taperTurningMath';
import { EquationsVerifierDrawer } from './EquationsVerifierDrawer';

interface TaperTurningPanelProps {
  unit: UnitSystem;
  input: TaperTurningInput;
  onChange: (next: TaperTurningInput) => void;
  onReset: () => void;
}

const MM_PER_IN = 25.4;

function toDisp(mm: number, unit: UnitSystem, decMm = 2): number {
  return unit === 'in'
    ? Number((mm / MM_PER_IN).toFixed(decMm + 1))
    : Number(mm.toFixed(decMm));
}

function fromDisp(val: number, unit: UnitSystem): number {
  if (!Number.isFinite(val)) return 0;
  return unit === 'in' ? val * MM_PER_IN : val;
}

function fmtLen(mm: number, unit: UnitSystem, decMm = 2): string {
  return unit === 'in'
    ? `${(mm / MM_PER_IN).toFixed(decMm + 1)} in`
    : `${mm.toFixed(decMm)} mm`;
}

function downloadHtml(content: string, filename: string) {
  const blob = new Blob([content], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const TaperLatheDiagram: React.FC<{
  input: TaperTurningInput;
  res: TaperTurningResult;
  unit: UnitSystem;
}> = ({ res, unit }) => {
  // Left panel (0..380): Taper cone cross-section + compound top-slide angle alpha
  // Right panel (395..740): Between-centers tailstock setover schematic S = L_total * sin(alpha)
  const cyL = 128;
  const xStart = 76;
  const drawLen = 195;
  const maxR = 54;
  const bigR = Math.max(24, Math.min(maxR, maxR));
  const ratio = Math.max(0.18, Math.min(0.92, res.smallDiaMm / Math.max(1, res.largeDiaMm)));
  const smallR = bigR * ratio;

  // Tailstock schematic (exaggerated visual offset so operator clearly sees direction)
  const tsX0 = 435;
  const tsX1 = 685;
  const tsCy = 122;
  const visualOffset = Math.max(12, Math.min(34, res.halfAngleDeg * 4.5));

  return (
    <svg
      viewBox="0 0 740 250"
      className="w-full h-auto block"
      role="img"
      aria-label="Lathe taper cone geometry, compound top-slide angle, and tailstock setover schematic"
    >
      <rect x={0} y={0} width={740} height={250} rx={8} fill="#ffffff" />

      <text x={18} y={20} fontSize={11} fontWeight={700} fill="#0f172a">
        1. Taper Profile &amp; Compound Slide Angle (α)
      </text>
      <text x={408} y={20} fontSize={11} fontWeight={700} fill="#0f172a">
        2. Tailstock Setover Between Centers (S)
      </text>
      <line x1={392} y1={14} x2={392} y2={236} stroke="#e2e8f0" strokeWidth={1} />

      {/* LEFT PANEL: Taper cone + compound tool vector */}
      <g>
        {/* Spindle centerline */}
        <line
          x1={32}
          y1={cyL}
          x2={345}
          y2={cyL}
          stroke="#64748b"
          strokeWidth={1}
          strokeDasharray="6,3,1.5,3"
        />
        {/* Chuck jaws stub on left */}
        <rect x={36} y={cyL - bigR - 10} width={40} height={(bigR + 10) * 2} rx={2} fill="#e2e8f0" stroke="#94a3b8" strokeWidth={1.2} />
        <text x={56} y={cyL + 3} textAnchor="middle" fontSize={8.5} fontWeight={700} fill="#475569">
          CHUCK
        </text>

        {/* Tapered workpiece body */}
        <polygon
          points={`${xStart},${cyL - bigR} ${xStart + drawLen},${cyL - smallR} ${xStart + drawLen},${cyL + smallR} ${xStart},${cyL + bigR}`}
          fill="#dbeafe"
          stroke="#1e3a8a"
          strokeWidth={1.8}
        />

        {/* Parallel reference line from small end top to illustrate half-angle alpha */}
        <line
          x1={xStart - 10}
          y1={cyL - smallR}
          x2={xStart + drawLen + 20}
          y2={cyL - smallR}
          stroke="#94a3b8"
          strokeWidth={0.9}
          strokeDasharray="3,3"
        />

        {/* Toolpath compound arrow along bottom flank */}
        <line
          x1={xStart + drawLen + 14}
          y1={cyL + smallR + 14}
          x2={xStart + 6}
          y2={cyL + bigR + 14}
          stroke="#dc2626"
          strokeWidth={2}
        />
        <polygon
          points={`${xStart + 6},${cyL + bigR + 14} ${xStart + 15},${cyL + bigR + 10} ${xStart + 14},${cyL + bigR + 18}`}
          fill="#dc2626"
        />
        <text
          x={xStart + drawLen * 0.52}
          y={cyL + bigR + 28}
          textAnchor="middle"
          fontSize={9.5}
          fontFamily="monospace"
          fontWeight={700}
          fill="#dc2626"
        >
          Compound Slide α = {res.halfAngleDeg.toFixed(2)}° (2α = {res.includedAngleDeg.toFixed(2)}°)
        </text>

        {/* Large D dimension */}
        <line x1={xStart - 6} y1={cyL - bigR} x2={xStart - 6} y2={cyL + bigR} stroke="#0f172a" strokeWidth={1} />
        <text x={xStart + 8} y={cyL - bigR - 6} fontSize={9} fontFamily="monospace" fontWeight={700} fill="#0f172a">
          D = {fmtLen(res.largeDiaMm, unit, 2)}
        </text>

        {/* Small d dimension */}
        <line x1={xStart + drawLen + 8} y1={cyL - smallR} x2={xStart + drawLen + 8} y2={cyL + smallR} stroke="#0f172a" strokeWidth={1} />
        <text x={xStart + drawLen + 13} y={cyL + 3} fontSize={9} fontFamily="monospace" fontWeight={700} fill="#0f172a">
          d = {fmtLen(res.smallDiaMm, unit, 2)}
        </text>

        {/* Taper length L dimension */}
        <line x1={xStart} y1={52} x2={xStart + drawLen} y2={52} stroke="#1d4ed8" strokeWidth={1.1} />
        <line x1={xStart} y1={48} x2={xStart} y2={56} stroke="#1d4ed8" strokeWidth={1.1} />
        <line x1={xStart + drawLen} y1={48} x2={xStart + drawLen} y2={56} stroke="#1d4ed8" strokeWidth={1.1} />
        <text x={xStart + drawLen / 2} y={46} textAnchor="middle" fontSize={9} fontFamily="monospace" fontWeight={700} fill="#1d4ed8">
          L = {fmtLen(res.taperLengthMm, unit, 1)} · 1:{res.taperRatioK.toFixed(2)}
        </text>
      </g>

      {/* RIGHT PANEL: Tailstock setover top-down view */}
      <g>
        {/* True bed ways axis */}
        <line x1={415} y1={tsCy} x2={715} y2={tsCy} stroke="#64748b" strokeWidth={1} strokeDasharray="5,3" />
        <text x={560} y={tsCy - 36} textAnchor="middle" fontSize={8.5} fill="#64748b">
          Lathe Bed Ways Axis (Tool Travels Parallel)
        </text>

        {/* Headstock live center */}
        <polygon points={`${tsX0 - 20},${tsCy - 10} ${tsX0},${tsCy} ${tsX0 - 20},${tsCy + 10}`} fill="#475569" />
        <text x={tsX0 - 12} y={tsCy + 24} textAnchor="middle" fontSize={8} fill="#475569">
          HS
        </text>

        {/* Offset Tailstock dead center (shifted TOWARD operator / +Y) */}
        <polygon
          points={`${tsX1 + 22},${tsCy + visualOffset - 10} ${tsX1},${tsCy + visualOffset} ${tsX1 + 22},${tsCy + visualOffset + 10}`}
          fill={res.recommendedMethod === 'compound-slide-only' ? '#d97706' : '#1d4ed8'}
        />
        <text x={tsX1 + 14} y={tsCy + visualOffset + 22} textAnchor="middle" fontSize={8} fontWeight={700} fill="#1d4ed8">
          TS
        </text>

        {/* Tilted workpiece centerline between centers */}
        <line
          x1={tsX0}
          y1={tsCy}
          x2={tsX1}
          y2={tsCy + visualOffset}
          stroke="#1e3a8a"
          strokeWidth={2.2}
        />
        <line
          x1={tsX0 + 18}
          y1={tsCy - 13}
          x2={tsX1 - 18}
          y2={tsCy + visualOffset - 13}
          stroke="#93c5fd"
          strokeWidth={1.2}
        />
        <line
          x1={tsX0 + 18}
          y1={tsCy + 13}
          x2={tsX1 - 18}
          y2={tsCy + visualOffset + 13}
          stroke="#93c5fd"
          strokeWidth={1.2}
        />

        {/* Setover S dimension arrow */}
        <line x1={tsX1 - 4} y1={tsCy} x2={tsX1 - 4} y2={tsCy + visualOffset} stroke="#dc2626" strokeWidth={1.8} />
        <line x1={tsX1 - 9} y1={tsCy} x2={tsX1 + 1} y2={tsCy} stroke="#dc2626" strokeWidth={1.2} />
        <line x1={tsX1 - 9} y1={tsCy + visualOffset} x2={tsX1 + 1} y2={tsCy + visualOffset} stroke="#dc2626" strokeWidth={1.2} />
        <text
          x={tsX1 - 14}
          y={tsCy + visualOffset / 2 + 3}
          textAnchor="end"
          fontSize={9.5}
          fontFamily="monospace"
          fontWeight={700}
          fill="#dc2626"
        >
          S = {fmtLen(res.tailstockSetoverExactMm, unit, 3)}
        </text>

        {/* Total length callout */}
        <text x={560} y={208} textAnchor="middle" fontSize={9} fontFamily="monospace" fill="#334155">
          L_total = {fmtLen(res.totalWorkpieceLengthMm, unit, 1)} · Shift Tailstock TOWARD Operator
        </text>
        <text
          x={560}
          y={224}
          textAnchor="middle"
          fontSize={8.5}
          fontWeight={700}
          fill={res.recommendedMethod === 'compound-slide-only' ? '#b45309' : '#059669'}
        >
          {res.recommendedMethod === 'compound-slide-only'
            ? 'Advisory: Steep angle — prefer Compound Slide'
            : 'Safe for Tailstock Setover OR Compound Slide'}
        </text>
      </g>
    </svg>
  );
};

export const TaperTurningPanel: React.FC<TaperTurningPanelProps> = ({
  unit,
  input,
  onChange,
  onReset,
}) => {
  const res = useMemo(() => calculateTaperTurning(input, unit), [input, unit]);
  const linearStep = unit === 'in' ? 0.005 : 0.1;
  const activePreset = TAPER_PRESETS.find((p) => p.id === input.presetId);

  return (
    <div className="space-y-4">
      {/* Sub-bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-50 border border-slate-200 rounded-lg px-4 py-2.5">
        <div className="text-xs text-slate-600">
          <span className="font-semibold text-slate-900">Taper Turning &amp; Tailstock Setover</span>
          <span className="mx-2 text-slate-300">·</span>
          <span>Exact compound-slide half-angle, between-centers tailstock offset, Morse &amp; automotive steering/ball-joint tapers</span>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() =>
              downloadHtml(
                buildTaperSetupSheetHtml(input, res, unit),
                `FormMetal-Taper-Setup-${input.presetId}.html`
              )
            }
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-md cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Taper Setup Sheet (HTML)
          </button>
          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-600 bg-white border border-slate-200 hover:bg-slate-50 rounded-md cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset
          </button>
        </div>
      </div>

      {/* Standard Taper Preset Strip */}
      <div className="bg-white border border-slate-200 rounded-lg p-3.5 space-y-2">
        <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
          <Compass className="w-3.5 h-3.5 text-blue-600" />
          Verified Standard Taper Presets (ISO / DIN / SAE / Ford Motorsport)
        </div>
        <div className="flex flex-wrap gap-1.5">
          {TAPER_PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => onChange(applyTaperPreset(input, p.id))}
              title={p.standard}
              className={`px-2.5 py-1 text-xs font-medium rounded border cursor-pointer transition-colors ${
                input.presetId === p.id
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-blue-50 hover:text-blue-700 hover:border-blue-200'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
        {activePreset && (
          <p className="text-[11px] text-slate-600">
            <span className="font-mono font-semibold text-slate-800">{activePreset.standard}</span> —{' '}
            {activePreset.shopNote}
          </p>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Left Inputs */}
        <aside className="lg:col-span-4 space-y-4">
          <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-3.5">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-700">
              1. Taper Dimensions
            </h3>

            {/* Input Definition Mode */}
            <div className="grid grid-cols-2 gap-1.5">
              {(
                [
                  { id: 'ratio', label: 'Large Ø + Ratio (1:K)' },
                  { id: 'diameters', label: 'Large Ø + Small Ø' },
                ] as const
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => onChange({ ...input, inputMode: m.id })}
                  className={`py-1.5 px-2 text-[11px] font-semibold rounded border cursor-pointer ${
                    input.inputMode === m.id
                      ? 'bg-blue-50 border-blue-500 text-blue-800'
                      : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  Large Dia D ({unit})
                </label>
                <input
                  type="number"
                  step={linearStep}
                  min={unit === 'in' ? 0.1 : 2}
                  value={toDisp(input.largeDiaMm, unit, 2)}
                  onChange={(e) => {
                    const v = parseFloat(e.target.value);
                    if (!Number.isNaN(v) && v > 0)
                      onChange({ ...input, largeDiaMm: fromDisp(v, unit) });
                  }}
                  className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums border border-slate-300 rounded-md"
                />
              </div>

              {input.inputMode === 'ratio' ? (
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Taper Ratio (1 : K)
                  </label>
                  <input
                    type="number"
                    step={0.1}
                    min={0.5}
                    value={Number(input.taperRatioK.toFixed(3))}
                    onChange={(e) => {
                      const v = parseFloat(e.target.value);
                      if (!Number.isNaN(v) && v >= 0.5)
                        onChange({ ...input, presetId: 'custom' as TaperPresetId, taperRatioK: v });
                    }}
                    className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums border border-slate-300 rounded-md"
                  />
                </div>
              ) : (
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Small Dia d ({unit})
                  </label>
                  <input
                    type="number"
                    step={linearStep}
                    min={unit === 'in' ? 0.05 : 1}
                    value={toDisp(input.smallDiaMm, unit, 2)}
                    onChange={(e) => {
                      const v = parseFloat(e.target.value);
                      if (!Number.isNaN(v) && v > 0)
                        onChange({
                          ...input,
                          presetId: 'custom' as TaperPresetId,
                          smallDiaMm: fromDisp(v, unit),
                        });
                    }}
                    className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums border border-slate-300 rounded-md"
                  />
                </div>
              )}

              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  Taper Length L ({unit})
                </label>
                <input
                  type="number"
                  step={linearStep}
                  min={unit === 'in' ? 0.1 : 2}
                  value={toDisp(input.taperLengthMm, unit, 1)}
                  onChange={(e) => {
                    const v = parseFloat(e.target.value);
                    if (!Number.isNaN(v) && v > 0)
                      onChange({ ...input, taperLengthMm: fromDisp(v, unit) });
                  }}
                  className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums border border-slate-300 rounded-md"
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  Between Centers L_tot ({unit})
                </label>
                <input
                  type="number"
                  step={linearStep}
                  min={unit === 'in' ? 0.5 : 10}
                  value={toDisp(input.totalWorkpieceLengthMm, unit, 1)}
                  onChange={(e) => {
                    const v = parseFloat(e.target.value);
                    if (!Number.isNaN(v) && v > 0)
                      onChange({ ...input, totalWorkpieceLengthMm: fromDisp(v, unit) });
                  }}
                  className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums border border-slate-300 rounded-md"
                />
              </div>
            </div>

            <div className="pt-2 border-t border-slate-100 grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  Dial Check Travel ({unit})
                </label>
                <input
                  type="number"
                  step={linearStep}
                  min={unit === 'in' ? 0.25 : 5}
                  value={toDisp(input.dialCheckTravelMm, unit, 1)}
                  onChange={(e) => {
                    const v = parseFloat(e.target.value);
                    if (!Number.isNaN(v) && v > 0)
                      onChange({ ...input, dialCheckTravelMm: fromDisp(v, unit) });
                  }}
                  className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums border border-slate-300 rounded-md"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  Sine Bar Length
                </label>
                <select
                  value={input.sineBarLengthMm}
                  onChange={(e) =>
                    onChange({ ...input, sineBarLengthMm: Number(e.target.value) })
                  }
                  className="w-full px-2 py-1.5 text-xs border border-slate-300 rounded-md bg-white"
                >
                  <option value={100}>100 mm Metric</option>
                  <option value={127}>5.000&quot; (127 mm)</option>
                  <option value={200}>200 mm Metric</option>
                </select>
              </div>
            </div>
          </div>

          {/* Shop Setup Tips */}
          <div className="bg-slate-50 border border-slate-200 rounded-lg p-3.5 text-xs text-slate-700 space-y-1.5">
            <div className="font-semibold text-slate-900">Tool-Height &amp; Blue-Check Rule</div>
            <p>
              Set the cutting tool tip dead on spindle center height (within ±0.05 mm). Cutting above
              or below center generates a curved hyperboloid instead of a straight cone.
            </p>
            <p>
              Verify fit with three thin chalk or Engineer&apos;s Blue stripes along the taper and
              rotate 20° inside the mating socket—aim for &gt;80% full-length contact transfer.
            </p>
          </div>
        </aside>

        {/* Right Outputs */}
        <div className="lg:col-span-8 space-y-4">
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

          {/* Primary KPI Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="bg-white border border-slate-200 rounded-lg p-3">
              <div className="text-[11px] text-slate-500 font-medium">Compound Slide (α)</div>
              <div className="text-xl font-mono font-bold tabular-nums text-blue-700 mt-0.5">
                {res.halfAngleDeg.toFixed(2)}°
              </div>
              <div className="text-[11px] font-mono text-slate-500 mt-0.5">
                2α = {res.includedAngleDeg.toFixed(2)}° · 90−α = {res.compoundFromCrossSlideDeg.toFixed(2)}°
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-lg p-3">
              <div className="text-[11px] text-slate-500 font-medium">Tailstock Setover (S)</div>
              <div className="text-xl font-mono font-bold tabular-nums text-slate-900 mt-0.5">
                {fmtLen(res.tailstockSetoverExactMm, unit, 3)}
              </div>
              <div className="text-[11px] font-mono text-slate-500 mt-0.5">
                Exact L·sin(α) toward operator
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-lg p-3">
              <div className="text-[11px] text-slate-500 font-medium">Taper Ratio / TPF</div>
              <div className="text-xl font-mono font-bold tabular-nums text-slate-900 mt-0.5">
                1:{res.taperRatioK.toFixed(2)}
              </div>
              <div className="text-[11px] font-mono text-slate-500 mt-0.5">
                {res.taperPerFootIn.toFixed(3)}&quot;/ft · d = {fmtLen(res.smallDiaMm, unit, 2)}
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-lg p-3">
              <div className="text-[11px] text-slate-500 font-medium">Dial Indicator Check</div>
              <div className="text-xl font-mono font-bold tabular-nums text-emerald-700 mt-0.5">
                {fmtLen(res.dialRunoutOverCheckMm, unit, 3)}
              </div>
              <div className="text-[11px] font-mono text-slate-500 mt-0.5">
                over {fmtLen(input.dialCheckTravelMm, unit, 1)} · Sine {fmtLen(res.sineBarStackHalfMm, unit, 3)}
              </div>
            </div>
          </div>

          {/* Method Recommendation */}
          <div
            className={`border rounded-lg px-4 py-2.5 flex items-center gap-2.5 text-xs ${
              res.recommendedMethod === 'compound-slide-only'
                ? 'bg-amber-50 border-amber-200 text-amber-900'
                : 'bg-emerald-50 border-emerald-200 text-emerald-900'
            }`}
          >
            {res.recommendedMethod === 'compound-slide-only' ? (
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
            ) : (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            )}
            <span>
              <strong>Recommended Turning Method:</strong> {res.recommendedMethodTitle}
            </span>
          </div>

          {/* Interactive SVG Blueprint */}
          <div className="bg-white border border-slate-200 rounded-lg p-4">
            <TaperLatheDiagram input={input} res={res} unit={unit} />
          </div>

          <EquationsVerifierDrawer
            title="Taper Turning & Tailstock Equations Verifier"
            subtitle="Exact compound half-angle, ISO/TPF taper ratio, exact hypotenuse tailstock offset, and inspection metrology"
            equations={res.equations}
          />
        </div>
      </div>
    </div>
  );
};
