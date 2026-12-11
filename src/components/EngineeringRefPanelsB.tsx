import React, { useMemo, useState } from 'react';
import { AlertTriangle, FileCode2, Maximize2, Printer, Search } from 'lucide-react';
import { UnitSystem } from '../types/engineering';
import {
  calculateMillingTurning,
  calculatePcdAndTapers,
  CutterMaterialId,
  fmtLen,
  MACHINABILITY_MATERIALS,
  MillingTurningInput,
  PcdInput,
  STANDARD_MACHINE_TAPERS,
} from '../utils/engineeringRefMath';
import { exportPcdPatternDXF } from '../utils/engineeringRefExporters';
import { exportPcdPatternPDF } from '../utils/refPdfExporters';

// ============================================================================
// PANEL 3: BOLT CIRCLE (PCD), SINE BAR & STANDARD MACHINE TAPERS
// ============================================================================

interface PcdTapersPanelProps {
  unit: UnitSystem;
  input: PcdInput;
  onChange: (next: PcdInput) => void;
}

export const PcdTapersPanel: React.FC<PcdTapersPanelProps> = ({
  unit,
  input,
  onChange,
}) => {
  const [taperSearch, setTaperSearch] = useState('');
  const result = useMemo(() => calculatePcdAndTapers(input), [input]);

  const scale = unit === 'in' ? 1 / 25.4 : 1;
  const dec = unit === 'in' ? 4 : 3;
  const toDisp = (mm: number, d = unit === 'in' ? 4 : 2) =>
    Number((mm * scale).toFixed(d));
  const fromDisp = (raw: string, fallbackMm: number) => {
    const v = parseFloat(raw);
    if (!Number.isFinite(v)) return fallbackMm;
    return unit === 'in' ? v * 25.4 : v;
  };

  const filteredTapers = useMemo(() => {
    const q = taperSearch.trim().toLowerCase();
    if (!q) return STANDARD_MACHINE_TAPERS;
    return STANDARD_MACHINE_TAPERS.filter(
      (t) =>
        t.designation.toLowerCase().includes(q) ||
        t.family.toLowerCase().includes(q) ||
        t.notes.toLowerCase().includes(q)
    );
  }, [taperSearch]);

  // SVG PCD Plot coordinates
  const cxSvg = 145;
  const cySvg = 135;
  const plotR = 88;
  const holeDrawR = Math.max(
    4.5,
    Math.min(14, (input.holeDiaMm / Math.max(10, input.pcdMm)) * plotR)
  );

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      {/* Left Controls */}
      <aside className="lg:col-span-4 xl:col-span-3 space-y-4">
        <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Bolt Circle (PCD) Setup
          </h2>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                PCD Diameter ({unit})
              </label>
              <input
                type="number"
                step={unit === 'in' ? 0.125 : 2}
                value={toDisp(input.pcdMm, unit === 'in' ? 3 : 1)}
                onChange={(e) =>
                  onChange({ ...input, pcdMm: Math.max(5, fromDisp(e.target.value, 100)) })
                }
                className="w-full px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                Hole Count (N)
              </label>
              <input
                type="number"
                min={2}
                max={36}
                step={1}
                value={input.holeCount}
                onChange={(e) =>
                  onChange({
                    ...input,
                    holeCount: Math.max(2, Math.min(36, parseInt(e.target.value, 10) || 4)),
                  })
                }
                className="w-full px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                Start Angle (°)
              </label>
              <input
                type="number"
                step={5}
                value={input.startAngleDeg}
                onChange={(e) =>
                  onChange({ ...input, startAngleDeg: parseFloat(e.target.value) || 0 })
                }
                className="w-full px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                Arc Span (°)
              </label>
              <input
                type="number"
                min={15}
                max={360}
                step={15}
                value={input.arcSpanDeg}
                onChange={(e) =>
                  onChange({
                    ...input,
                    arcSpanDeg: Math.max(15, Math.min(360, parseFloat(e.target.value) || 360)),
                  })
                }
                className="w-full px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                Hole Ø ({unit})
              </label>
              <input
                type="number"
                step={unit === 'in' ? 0.0625 : 0.5}
                value={toDisp(input.holeDiaMm, unit === 'in' ? 3 : 1)}
                onChange={(e) =>
                  onChange({ ...input, holeDiaMm: Math.max(1, fromDisp(e.target.value, 10)) })
                }
                className="w-full px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                Quick Wheel PCD
              </label>
              <select
                value=""
                onChange={(e) => {
                  const map: Record<string, [number, number, number]> = {
                    'ford-4x108': [108, 4, 45],
                    'jdm-4x100': [100, 4, 45],
                    '5x114.3': [114.3, 5, 90],
                    '6x139.7': [139.7, 6, 0],
                    'flange-8x150': [150, 8, 22.5],
                  };
                  const p = map[e.target.value];
                  if (p) {
                    onChange({
                      ...input,
                      pcdMm: p[0],
                      holeCount: p[1],
                      startAngleDeg: p[2],
                      arcSpanDeg: 360,
                    });
                  }
                }}
                className="w-full px-1.5 py-1 text-xs bg-white border border-slate-300 rounded"
              >
                <option value="">Presets…</option>
                <option value="ford-4x108">4×108 (Ford/Escort)</option>
                <option value="jdm-4x100">4×100</option>
                <option value="5x114.3">5×114.3 (4.5&quot;)</option>
                <option value="6x139.7">6×139.7 (5.5&quot;)</option>
                <option value="flange-8x150">8×150 Flange</option>
              </select>
            </div>
          </div>

          <button
            type="button"
            onClick={() => exportPcdPatternDXF(input, result, unit)}
            className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 rounded-md cursor-pointer"
          >
            <FileCode2 className="w-3.5 h-3.5" />
            Export Bolt Pattern 2D DXF
          </button>
          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() => exportPcdPatternPDF(input, result, unit, '1to1')}
              className="inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 rounded-md cursor-pointer"
              title="Export exact 1:1 actual-size printable PDF bolt circle drilling template"
            >
              <Printer className="w-3.5 h-3.5 text-slate-700" />
              1:1 PDF
            </button>
            <button
              type="button"
              onClick={() => exportPcdPatternPDF(input, result, unit, 'fit-page')}
              className="inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 rounded-md cursor-pointer"
              title="Export scaled Fit-to-Page single-sheet PDF bolt circle drawing"
            >
              <Maximize2 className="w-3.5 h-3.5 text-amber-600" />
              Fit PDF
            </button>
          </div>
        </div>

        {/* Sine Bar Calculator */}
        <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-2.5">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Sine Bar Gauge Stack
          </h2>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                Bar Length ({unit})
              </label>
              <input
                type="number"
                step={unit === 'in' ? 0.5 : 5}
                value={toDisp(input.sineBarLengthMm, unit === 'in' ? 3 : 1)}
                onChange={(e) =>
                  onChange({
                    ...input,
                    sineBarLengthMm: Math.max(25, fromDisp(e.target.value, 125)),
                  })
                }
                className="w-full px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                Target Angle (°)
              </label>
              <input
                type="number"
                step={0.5}
                min={0}
                max={60}
                value={input.sineAngleDeg}
                onChange={(e) =>
                  onChange({
                    ...input,
                    sineAngleDeg: Math.max(0, Math.min(60, parseFloat(e.target.value) || 0)),
                  })
                }
                className="w-full px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded"
              />
            </div>
          </div>
          <div className="flex flex-wrap gap-1">
            {[
              { label: '100 mm', mm: 100 },
              { label: '125 mm', mm: 125 },
              { label: '5"', mm: 127 },
              { label: '10"', mm: 254 },
            ].map((b) => (
              <button
                key={b.label}
                type="button"
                onClick={() => onChange({ ...input, sineBarLengthMm: b.mm })}
                className="px-2 py-0.5 text-[10px] font-mono bg-slate-100 hover:bg-blue-50 hover:text-blue-700 border border-slate-200 rounded cursor-pointer"
              >
                {b.label}
              </button>
            ))}
          </div>
        </div>

        {/* Custom Taper Solver */}
        <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-2.5">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Lathe Taper &amp; Setover Solver
          </h2>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                Big Ø ({unit})
              </label>
              <input
                type="number"
                step={unit === 'in' ? 0.05 : 0.5}
                value={toDisp(input.taperBigDiaMm, unit === 'in' ? 4 : 3)}
                onChange={(e) =>
                  onChange({ ...input, taperBigDiaMm: Math.max(2, fromDisp(e.target.value, 24)) })
                }
                className="w-full px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                Small Ø ({unit})
              </label>
              <input
                type="number"
                step={unit === 'in' ? 0.05 : 0.5}
                value={toDisp(input.taperSmallDiaMm, unit === 'in' ? 4 : 3)}
                onChange={(e) =>
                  onChange({ ...input, taperSmallDiaMm: Math.max(1, fromDisp(e.target.value, 18)) })
                }
                className="w-full px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                Taper Length ({unit})
              </label>
              <input
                type="number"
                step={unit === 'in' ? 0.1 : 2}
                value={toDisp(input.taperLengthMm, unit === 'in' ? 3 : 2)}
                onChange={(e) =>
                  onChange({ ...input, taperLengthMm: Math.max(2, fromDisp(e.target.value, 80)) })
                }
                className="w-full px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                Total Part L ({unit})
              </label>
              <input
                type="number"
                step={unit === 'in' ? 0.25 : 5}
                value={toDisp(input.partTotalLengthMm, unit === 'in' ? 3 : 1)}
                onChange={(e) =>
                  onChange({
                    ...input,
                    partTotalLengthMm: Math.max(5, fromDisp(e.target.value, 150)),
                  })
                }
                className="w-full px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded"
              />
            </div>
          </div>
        </div>
      </aside>

      {/* Right Visuals & Tables */}
      <section className="lg:col-span-8 xl:col-span-9 space-y-4">
        {/* 4-Tile KPI Strip */}
        <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
          <div className="bg-white border border-slate-200 rounded-lg p-3.5">
            <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wide">
              Adjacent Chord Check
            </div>
            <div className="mt-1 text-lg font-bold font-mono tabular-nums text-blue-600">
              {fmtLen(result.chordMm, unit, 3, 4)}
            </div>
            <div className="mt-0.5 text-xs text-slate-500 font-mono">
              Step {result.stepAngleDeg.toFixed(2)}° · Web {fmtLen(result.edgeLigamentMm, unit, 2, 3)}
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-3.5">
            <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wide">
              Sine Bar Stack (H)
            </div>
            <div className="mt-1 text-lg font-bold font-mono tabular-nums text-emerald-700">
              {fmtLen(result.sineStackHeightMm, unit, 3, 4)}
            </div>
            <div className="mt-0.5 text-xs text-slate-500 font-mono">
              @ {input.sineAngleDeg}° · ±{result.sineDegPer01Mm.toFixed(3)}°/0.01mm
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-3.5">
            <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wide">
              Compound Half-Angle
            </div>
            <div className="mt-1 text-lg font-bold font-mono tabular-nums text-slate-900">
              {result.taperHalfAngleDeg.toFixed(3)}°
            </div>
            <div className="mt-0.5 text-xs text-slate-500 font-mono">
              Incl {result.taperIncludedDeg.toFixed(2)}° · 1 : {result.taperRatio1ToX.toFixed(2)}
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-3.5">
            <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wide">
              Tailstock Setover
            </div>
            <div className="mt-1 text-lg font-bold font-mono tabular-nums text-slate-900">
              {fmtLen(result.tailstockSetoverMm, unit, 3, 4)}
            </div>
            <div className="mt-0.5 text-xs text-slate-500 font-mono">
              {result.taperPerFootIn.toFixed(3)}&quot;/ft (TPF)
            </div>
          </div>
        </div>

        {/* PCD Plot + DRO Table */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
          <div className="xl:col-span-5 bg-white border border-slate-200 rounded-lg p-4">
            <h3 className="text-sm font-semibold text-slate-900 mb-2">
              Bolt Circle Polar Plot ({result.holes.length}× Ø{fmtLen(input.holeDiaMm, unit, 1, 3)})
            </h3>
            <svg
              viewBox="0 0 290 270"
              className="w-full h-auto border border-slate-200 rounded bg-slate-50"
              role="img"
              aria-label="Bolt Circle Polar Plot"
            >
              {/* Axes */}
              <line x1={25} y1={cySvg} x2={265} y2={cySvg} stroke="#94a3b8" strokeDasharray="4,3" />
              <line x1={cxSvg} y1={20} x2={cxSvg} y2={250} stroke="#94a3b8" strokeDasharray="4,3" />
              <text x={256} y={cySvg - 4} fontSize={10} fontFamily="monospace" fill="#475569">+X</text>
              <text x={cxSvg + 5} y={30} fontSize={10} fontFamily="monospace" fill="#475569">+Y</text>

              {/* PCD Circle */}
              <circle
                cx={cxSvg}
                cy={cySvg}
                r={plotR}
                fill="none"
                stroke="#2563eb"
                strokeWidth={1.4}
                strokeDasharray="5,3"
              />

              {/* Holes */}
              {result.holes.map((h) => {
                const rad = (h.angleDeg * Math.PI) / 180;
                const hx = cxSvg + Math.cos(rad) * plotR;
                const hy = cySvg - Math.sin(rad) * plotR;
                return (
                  <g key={h.index}>
                    <circle
                      cx={hx}
                      cy={hy}
                      r={holeDrawR}
                      fill="#dbeafe"
                      stroke="#1d4ed8"
                      strokeWidth={1.6}
                    />
                    {result.holes.length <= 16 && (
                      <text
                        x={cxSvg + Math.cos(rad) * (plotR + holeDrawR + 11)}
                        y={cySvg - Math.sin(rad) * (plotR + holeDrawR + 11) + 3}
                        textAnchor="middle"
                        fontSize={9}
                        fontFamily="monospace"
                        fontWeight="bold"
                        fill="#0f172a"
                      >
                        {h.index}
                      </text>
                    )}
                  </g>
                );
              })}
              <text x={12} y={260} fontSize={9.5} fontFamily="monospace" fill="#475569">
                PCD {fmtLen(input.pcdMm, unit, 2, 3)} | Chord {fmtLen(result.chordMm, unit, 3, 4)}
              </text>
            </svg>
          </div>

          <div className="xl:col-span-7 bg-white border border-slate-200 rounded-lg p-4">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-sm font-semibold text-slate-900">
                Mill DRO X/Y Coordinate Table ({unit})
              </h3>
              <span className="text-xs font-mono text-slate-500">
                Origin ({toDisp(input.centerXMm, 2)}, {toDisp(input.centerYMm, 2)})
              </span>
            </div>
            <div className="overflow-y-auto max-h-64">
              <table className="w-full text-xs border-collapse">
                <thead className="sticky top-0 bg-slate-50 border-b border-slate-200">
                  <tr className="text-left text-slate-600">
                    <th className="py-1.5 px-2.5 font-semibold">Hole #</th>
                    <th className="py-1.5 px-2.5 font-semibold">Angle (°)</th>
                    <th className="py-1.5 px-2.5 font-semibold">X ({unit})</th>
                    <th className="py-1.5 px-2.5 font-semibold">Y ({unit})</th>
                  </tr>
                </thead>
                <tbody>
                  {result.holes.map((h) => (
                    <tr key={h.index} className="border-b border-slate-100 hover:bg-slate-50">
                      <td className="py-1.5 px-2.5 font-mono font-bold text-blue-700">#{h.index}</td>
                      <td className="py-1.5 px-2.5 font-mono tabular-nums text-slate-600">
                        {h.angleDeg.toFixed(2)}°
                      </td>
                      <td className="py-1.5 px-2.5 font-mono tabular-nums font-semibold text-slate-900">
                        {(h.xMm * scale).toFixed(dec)}
                      </td>
                      <td className="py-1.5 px-2.5 font-mono tabular-nums font-semibold text-slate-900">
                        {(h.yMm * scale).toFixed(dec)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Standard Machine Tapers Table */}
        <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-slate-900">
              Standard Machine Tapers (Click Any Taper to Load into Lathe Solver)
            </h3>
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2" />
              <input
                type="text"
                placeholder="Filter (MT2, R8, JT33, CAT40, ER32)..."
                value={taperSearch}
                onChange={(e) => setTaperSearch(e.target.value)}
                className="pl-8 pr-3 py-1 text-xs border border-slate-300 rounded-md w-60"
              />
            </div>
          </div>
          <div className="overflow-x-auto max-h-72">
            <table className="w-full text-xs border-collapse">
              <thead className="sticky top-0 bg-slate-50 border-b border-slate-200">
                <tr className="text-left text-slate-600">
                  <th className="py-2 px-2.5 font-semibold">Designation</th>
                  <th className="py-2 px-2.5 font-semibold">Big Ø</th>
                  <th className="py-2 px-2.5 font-semibold">Small Ø</th>
                  <th className="py-2 px-2.5 font-semibold">Length</th>
                  <th className="py-2 px-2.5 font-semibold">Ratio / TPF</th>
                  <th className="py-2 px-2.5 font-semibold">Half-Angle</th>
                  <th className="py-2 px-2.5 font-semibold">Shop Notes</th>
                </tr>
              </thead>
              <tbody>
                {filteredTapers.map((t) => (
                  <tr
                    key={t.id}
                    onClick={() =>
                      onChange({
                        ...input,
                        taperBigDiaMm: t.bigDiaMm,
                        taperSmallDiaMm: t.smallDiaMm,
                        taperLengthMm: t.lengthMm,
                        partTotalLengthMm: Math.max(t.lengthMm, Math.round(t.lengthMm * 1.4)),
                        sineAngleDeg: Number(t.halfAngleDeg.toFixed(3)),
                      })
                    }
                    className="border-b border-slate-100 hover:bg-blue-50/60 cursor-pointer"
                  >
                    <td className="py-1.5 px-2.5 font-mono font-semibold text-slate-900">{t.designation}</td>
                    <td className="py-1.5 px-2.5 font-mono tabular-nums">{fmtLen(t.bigDiaMm, unit, 3, 4)}</td>
                    <td className="py-1.5 px-2.5 font-mono tabular-nums">{fmtLen(t.smallDiaMm, unit, 3, 4)}</td>
                    <td className="py-1.5 px-2.5 font-mono tabular-nums">{fmtLen(t.lengthMm, unit, 2, 3)}</td>
                    <td className="py-1.5 px-2.5 font-mono text-slate-700">
                      {t.ratioLabel} ({t.tpfIn.toFixed(3)}&quot;/ft)
                    </td>
                    <td className="py-1.5 px-2.5 font-mono font-semibold text-blue-700">
                      {t.halfAngleDeg.toFixed(3)}°
                    </td>
                    <td className="py-1.5 px-2.5 text-slate-600">{t.notes}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
  );
};

// ============================================================================
// PANEL 4: MILLING & TURNING FEEDS, SPEEDS & POWER
// ============================================================================

interface MillingTurningPanelProps {
  unit: UnitSystem;
  input: MillingTurningInput;
  onChange: (next: MillingTurningInput) => void;
}

export const MillingTurningPanel: React.FC<MillingTurningPanelProps> = ({
  unit,
  input,
  onChange,
}) => {
  const result = useMemo(() => calculateMillingTurning(input), [input]);
  const scale = unit === 'in' ? 1 / 25.4 : 1;
  const toDisp = (mm: number, d = unit === 'in' ? 4 : 2) =>
    Number((mm * scale).toFixed(d));
  const fromDisp = (raw: string, fallbackMm: number) => {
    const v = parseFloat(raw);
    if (!Number.isFinite(v)) return fallbackMm;
    return unit === 'in' ? v * 25.4 : v;
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      {/* Left Controls */}
      <aside className="lg:col-span-4 xl:col-span-3 space-y-4">
        <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Operation &amp; Material
          </h2>

          <div className="grid grid-cols-2 gap-1.5">
            {(['milling', 'turning'] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => onChange({ ...input, mode: m })}
                className={`px-2.5 py-1.5 text-xs font-semibold rounded-md border cursor-pointer ${
                  input.mode === m
                    ? 'bg-blue-600 border-blue-600 text-white'
                    : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                }`}
              >
                {m === 'milling' ? 'End Milling' : 'Lathe Turning'}
              </button>
            ))}
          </div>

          <div>
            <label className="block text-[11px] font-medium text-slate-600 mb-1">
              Workpiece Alloy
            </label>
            <select
              value={input.materialId}
              onChange={(e) => {
                const mat = MACHINABILITY_MATERIALS.find((x) => x.id === e.target.value);
                onChange({
                  ...input,
                  materialId: e.target.value,
                  chipLoadMm: mat ? mat.baseChipLoadMm : input.chipLoadMm,
                  turnFeedMmRev: mat ? mat.turnFeedMmRev : input.turnFeedMmRev,
                });
              }}
              className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md"
            >
              {MACHINABILITY_MATERIALS.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-medium text-slate-600 mb-1">
              Cutter / Insert Grade
            </label>
            <select
              value={input.cutterMat}
              onChange={(e) =>
                onChange({ ...input, cutterMat: e.target.value as CutterMaterialId })
              }
              className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md"
            >
              <option value="carbide-coated">Coated Carbide (TiAlN / AlTiN / ZrN)</option>
              <option value="carbide-uncoated">Uncoated Solid Carbide</option>
              <option value="hss">HSS / M42 Cobalt</option>
            </select>
          </div>

          {input.mode === 'milling' ? (
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  Cutter Ø ({unit})
                </label>
                <input
                  type="number"
                  step={unit === 'in' ? 0.0625 : 1}
                  value={toDisp(input.cutterDiaMm, unit === 'in' ? 3 : 1)}
                  onChange={(e) =>
                    onChange({ ...input, cutterDiaMm: Math.max(1, fromDisp(e.target.value, 10)) })
                  }
                  className="w-full px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  Flutes (Z)
                </label>
                <input
                  type="number"
                  min={1}
                  max={12}
                  value={input.flutes}
                  onChange={(e) =>
                    onChange({
                      ...input,
                      flutes: Math.max(1, Math.min(12, parseInt(e.target.value, 10) || 4)),
                    })
                  }
                  className="w-full px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  Axial DOC ap ({unit})
                </label>
                <input
                  type="number"
                  step={unit === 'in' ? 0.025 : 0.5}
                  value={toDisp(input.axialDepthMm, unit === 'in' ? 3 : 2)}
                  onChange={(e) =>
                    onChange({ ...input, axialDepthMm: Math.max(0.1, fromDisp(e.target.value, 4)) })
                  }
                  className="w-full px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  Radial WOC ae ({unit})
                </label>
                <input
                  type="number"
                  step={unit === 'in' ? 0.025 : 0.5}
                  value={toDisp(input.radialWidthMm, unit === 'in' ? 3 : 2)}
                  onChange={(e) =>
                    onChange({ ...input, radialWidthMm: Math.max(0.1, fromDisp(e.target.value, 2)) })
                  }
                  className="w-full px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded"
                />
              </div>
              <div className="col-span-2">
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  Base Chip Load fz ({unit}/tooth)
                </label>
                <input
                  type="number"
                  step={unit === 'in' ? 0.0005 : 0.005}
                  value={toDisp(input.chipLoadMm, unit === 'in' ? 4 : 3)}
                  onChange={(e) =>
                    onChange({ ...input, chipLoadMm: Math.max(0.005, fromDisp(e.target.value, 0.05)) })
                  }
                  className="w-full px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded"
                />
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  Work OD ({unit})
                </label>
                <input
                  type="number"
                  step={unit === 'in' ? 0.125 : 2}
                  value={toDisp(input.workDiaMm, unit === 'in' ? 3 : 1)}
                  onChange={(e) =>
                    onChange({ ...input, workDiaMm: Math.max(2, fromDisp(e.target.value, 40)) })
                  }
                  className="w-full px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  Radial DOC ({unit})
                </label>
                <input
                  type="number"
                  step={unit === 'in' ? 0.01 : 0.25}
                  value={toDisp(input.turnDocMm, unit === 'in' ? 3 : 2)}
                  onChange={(e) =>
                    onChange({ ...input, turnDocMm: Math.max(0.05, fromDisp(e.target.value, 1.5)) })
                  }
                  className="w-full px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  Feed ({unit}/rev)
                </label>
                <input
                  type="number"
                  step={unit === 'in' ? 0.001 : 0.02}
                  value={toDisp(input.turnFeedMmRev, unit === 'in' ? 4 : 3)}
                  onChange={(e) =>
                    onChange({ ...input, turnFeedMmRev: Math.max(0.02, fromDisp(e.target.value, 0.16)) })
                  }
                  className="w-full px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  Nose Radius ({unit})
                </label>
                <input
                  type="number"
                  step={unit === 'in' ? 0.008 : 0.2}
                  value={toDisp(input.noseRadiusMm, unit === 'in' ? 4 : 2)}
                  onChange={(e) =>
                    onChange({ ...input, noseRadiusMm: Math.max(0.1, fromDisp(e.target.value, 0.8)) })
                  }
                  className="w-full px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded"
                />
              </div>
            </div>
          )}

          <div className="pt-2 border-t border-slate-200 grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                Max Machine RPM
              </label>
              <input
                type="number"
                step={250}
                value={input.maxSpindleRpm}
                onChange={(e) =>
                  onChange({ ...input, maxSpindleRpm: Math.max(100, parseInt(e.target.value, 10) || 3000) })
                }
                className="w-full px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                Spindle Power (kW)
              </label>
              <input
                type="number"
                step={0.5}
                value={input.spindlePowerKw}
                onChange={(e) =>
                  onChange({ ...input, spindlePowerKw: Math.max(0.25, parseFloat(e.target.value) || 2.2) })
                }
                className="w-full px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded"
              />
            </div>
          </div>
        </div>
      </aside>

      {/* Right Results & Reference Table */}
      <section className="lg:col-span-8 xl:col-span-9 space-y-4">
        <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
          <div className="bg-white border border-slate-200 rounded-lg p-3.5">
            <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wide">
              Spindle Speed
            </div>
            <div className="mt-1 text-lg font-bold font-mono tabular-nums text-blue-600">
              {result.actualRpm.toLocaleString()} RPM
            </div>
            <div className="mt-0.5 text-xs text-slate-500 font-mono">
              Vc {result.recommendedVcMMin} m/min ({result.recommendedSfm} SFM)
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-3.5">
            <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wide">
              Table / Carriage Feed
            </div>
            <div className="mt-1 text-lg font-bold font-mono tabular-nums text-emerald-700">
              {unit === 'in'
                ? `${result.feedRateIpm.toFixed(1)} IPM`
                : `${Math.round(result.feedRateMmMin)} mm/min`}
            </div>
            <div className="mt-0.5 text-xs text-slate-500 font-mono">
              {input.mode === 'milling'
                ? `RCTF ${result.rctfMultiplier.toFixed(2)}× · Adj ${fmtLen(result.adjustedChipLoadMm, unit, 3, 4)}/t`
                : `Theo Ra ${result.theoreticalRaUm.toFixed(2)} µm (${Math.round(result.theoreticalRaUin)} µin)`}
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-3.5">
            <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wide">
              Removal Rate (MRR)
            </div>
            <div className="mt-1 text-lg font-bold font-mono tabular-nums text-slate-900">
              {unit === 'in'
                ? `${result.mrrIn3Min.toFixed(2)} in³/min`
                : `${result.mrrCm3Min.toFixed(1)} cm³/min`}
            </div>
            <div className="mt-0.5 text-xs text-slate-500 font-mono">
              Cut Force ~{Math.round(result.tangentialForceN)} N · Kc {result.material.kcNmm2}
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-3.5">
            <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wide">
              Spindle Power &amp; Torque
            </div>
            <div
              className={`mt-1 text-lg font-bold font-mono tabular-nums ${
                result.powerLoadPct > 85 ? 'text-rose-600' : 'text-slate-900'
              }`}
            >
              {result.requiredPowerKw.toFixed(2)} kW ({result.requiredPowerHp.toFixed(2)} HP)
            </div>
            <div className="mt-0.5 text-xs text-slate-500 font-mono">
              {result.powerLoadPct.toFixed(0)}% load · {result.requiredTorqueNm.toFixed(1)} Nm
            </div>
          </div>
        </div>

        {result.warnings.length > 0 && (
          <div className="bg-amber-50 border border-amber-300 rounded-lg p-3 space-y-1">
            {result.warnings.map((w, i) => (
              <div key={i} className="flex items-start gap-2 text-xs text-amber-900">
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <span>{w}</span>
              </div>
            ))}
          </div>
        )}

        {/* Engagement / Surface Finish SVG + Power Meter */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
          <div className="xl:col-span-6 bg-white border border-slate-200 rounded-lg p-4">
            <h3 className="text-sm font-semibold text-slate-900 mb-2">
              {input.mode === 'milling'
                ? `Radial Engagement (${result.radialEngagementPct.toFixed(0)}% WOC) & Chip Thinning`
                : `Insert Nose Radius (${fmtLen(input.noseRadiusMm, unit, 2, 3)}) & Theoretical Finish`}
            </h3>
            {input.mode === 'milling' ? (
              <svg viewBox="0 0 380 185" className="w-full h-auto border border-slate-200 rounded bg-slate-50">
                {/* Stock block */}
                <rect x={30} y={28} width={160} height={130} fill="#cbd5e1" stroke="#0f172a" strokeWidth={1.4} />
                {/* Cutter circle overlapping right edge by radialEngagementPct */}
                {(() => {
                  const r = 52;
                  const overlap = Math.min(2 * r, (result.radialEngagementPct / 100) * 2 * r);
                  const cx = 190 + r - overlap;
                  return (
                    <>
                      <circle cx={cx} cy={93} r={r} fill="#bfdbfe" fillOpacity={0.75} stroke="#1d4ed8" strokeWidth={2} />
                      <line x1={190 - overlap} y1={164} x2={190} y2={164} stroke="#dc2626" strokeWidth={2} />
                      <text x={190 - overlap / 2} y={177} textAnchor="middle" fontSize={10} fontFamily="monospace" fill="#dc2626">
                        ae={result.radialEngagementPct.toFixed(0)}%
                      </text>
                      <text x={cx} y={96} textAnchor="middle" fontSize={10} fontWeight="bold" fontFamily="monospace" fill="#1e3a8a">
                        Ø{fmtLen(input.cutterDiaMm, unit, 1, 3)}
                      </text>
                    </>
                  );
                })()}
                <text x={252} y={54} fontSize={10} fontFamily="monospace" fill="#0f172a">Arc φ = {result.engagementAngleDeg.toFixed(1)}°</text>
                <text x={252} y={72} fontSize={10} fontFamily="monospace" fill="#059669">RCTF = {result.rctfMultiplier.toFixed(2)}×</text>
                <text x={252} y={90} fontSize={10} fontFamily="monospace" fill="#475569">Base fz: {input.chipLoadMm.toFixed(3)} mm</text>
                <text x={252} y={108} fontSize={10} fontFamily="monospace" fill="#1d4ed8">Prog fz: {result.adjustedChipLoadMm.toFixed(3)} mm</text>
              </svg>
            ) : (
              <svg viewBox="0 0 380 185" className="w-full h-auto border border-slate-200 rounded bg-slate-50">
                <rect x={28} y={32} width={150} height={116} fill="#cbd5e1" stroke="#0f172a" strokeWidth={1.5} />
                <rect x={178} y={48} width={110} height={84} fill="#e2e8f0" stroke="#0f172a" strokeWidth={1.4} />
                <line x1={18} y1={90} x2={302} y2={90} stroke="#dc2626" strokeDasharray="5,3" />
                {/* Carbide insert */}
                <polygon points="178,132 206,144 198,168 172,158" fill="#fde047" stroke="#a16207" strokeWidth={1.6} />
                <text x={214} y={148} fontSize={10} fontFamily="monospace" fill="#0f172a">
                  rε = {fmtLen(input.noseRadiusMm, unit, 2, 3)}
                </text>
                <text x={214} y={164} fontSize={10} fontFamily="monospace" fill="#059669">
                  Theo Ra = {result.theoreticalRaUm.toFixed(2)} µm
                </text>
                <text x={32} y={172} fontSize={10} fontFamily="monospace" fill="#475569">
                  Work Ø{fmtLen(input.workDiaMm, unit, 1, 3)} · DOC {fmtLen(input.turnDocMm, unit, 2, 3)} · f={input.turnFeedMmRev.toFixed(2)} mm/r
                </text>
              </svg>
            )}
          </div>

          <div className="xl:col-span-6 bg-white border border-slate-200 rounded-lg p-4 space-y-3">
            <h3 className="text-sm font-semibold text-slate-900">
              Spindle Power Envelope &amp; Shop Coolant Note
            </h3>
            <div>
              <div className="flex justify-between text-xs font-mono mb-1">
                <span className="text-slate-600">Spindle Load Utilization</span>
                <span className={result.powerLoadPct > 85 ? 'text-rose-600 font-bold' : 'text-emerald-700 font-bold'}>
                  {result.powerLoadPct.toFixed(0)}% ({result.requiredPowerKw.toFixed(2)} / {input.spindlePowerKw.toFixed(1)} kW)
                </span>
              </div>
              <svg
                viewBox="0 0 300 14"
                className="w-full h-3.5 rounded overflow-hidden border border-slate-200 bg-slate-100"
                role="img"
                aria-label={`Spindle load ${result.powerLoadPct.toFixed(0)} percent`}
              >
                <rect
                  x={0}
                  y={0}
                  width={Math.min(300, Math.max(2, (result.powerLoadPct / 100) * 300))}
                  height={14}
                  fill={
                    result.powerLoadPct > 85
                      ? '#f43f5e'
                      : result.powerLoadPct > 60
                        ? '#f59e0b'
                        : '#10b981'
                  }
                />
              </svg>
            </div>
            <div className="p-2.5 bg-slate-50 border border-slate-200 rounded text-xs text-slate-700">
              <strong>Coolant &amp; Tooling Tip ({result.material.name}):</strong>{' '}
              {result.material.coolantNote}.
            </div>
            <div className="text-[11px] font-mono text-slate-500">
              Formulae: RPM = 1000·Vc / (π·D) · P = (MRR·Kc) / (60000·0.82) · Turning Ra = f² / (32·rε)
            </div>
          </div>
        </div>

        {/* Machinability Reference Table */}
        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <h3 className="text-sm font-semibold text-slate-900 mb-2">
            Machinability Cutting Speeds &amp; Specific Energy Reference (Click Row to Select Alloy)
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-left text-slate-600">
                  <th className="py-2 px-2.5 font-semibold">Material</th>
                  <th className="py-2 px-2.5 font-semibold">Kc (N/mm²)</th>
                  <th className="py-2 px-2.5 font-semibold">Mill HSS</th>
                  <th className="py-2 px-2.5 font-semibold">Mill Carbide</th>
                  <th className="py-2 px-2.5 font-semibold">Turn HSS</th>
                  <th className="py-2 px-2.5 font-semibold">Turn Carbide</th>
                  <th className="py-2 px-2.5 font-semibold">Base fz / f</th>
                </tr>
              </thead>
              <tbody>
                {MACHINABILITY_MATERIALS.map((m) => {
                  const active = m.id === input.materialId;
                  const fmtV = (v: number) =>
                    unit === 'in' ? `${Math.round(v * 3.28084)} SFM` : `${v} m/min`;
                  return (
                    <tr
                      key={m.id}
                      onClick={() =>
                        onChange({
                          ...input,
                          materialId: m.id,
                          chipLoadMm: m.baseChipLoadMm,
                          turnFeedMmRev: m.turnFeedMmRev,
                        })
                      }
                      className={`border-b border-slate-100 cursor-pointer ${
                        active ? 'bg-blue-50/80' : 'hover:bg-slate-50'
                      }`}
                    >
                      <td className="py-1.5 px-2.5 font-semibold text-slate-900">{m.name}</td>
                      <td className="py-1.5 px-2.5 font-mono tabular-nums text-slate-700">{m.kcNmm2}</td>
                      <td className="py-1.5 px-2.5 font-mono tabular-nums">{fmtV(m.millVcHss)}</td>
                      <td className="py-1.5 px-2.5 font-mono tabular-nums font-semibold text-blue-700">{fmtV(m.millVcCarbide)}</td>
                      <td className="py-1.5 px-2.5 font-mono tabular-nums">{fmtV(m.turnVcHss)}</td>
                      <td className="py-1.5 px-2.5 font-mono tabular-nums font-semibold text-emerald-700">{fmtV(m.turnVcCarbide)}</td>
                      <td className="py-1.5 px-2.5 font-mono tabular-nums text-slate-600">
                        {m.baseChipLoadMm} / {m.turnFeedMmRev} mm
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
  );
};
