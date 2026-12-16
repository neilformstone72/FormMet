import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Calculator,
  CheckCircle2,
  Download,
  FileCode2,
  FilePlus2,
  FileSpreadsheet,
  HeartHandshake,
  Layers,
  Plus,
  Printer,
  Trash2,
} from 'lucide-react';
import { UnitSystem } from '../types/engineering';
import { fmtLen } from '../utils/engineeringRefMath';
import { fmtMass } from '../utils/raceRallyRefMath';
import {
  calculateChassisGusset,
  calculateJobQuote,
  calculateSquareToRound,
  ChassisGussetInput,
  createDefaultWorkshopFabState,
  JobQuoteInput,
  QuoteCategory,
  SquareToRoundInput,
} from '../utils/workshopFabMath';
import {
  exportChassisGussetDXF,
  exportChassisGussetPDF,
  exportJobQuotePDF,
  exportSquareToRoundDXF,
  exportSquareToRoundPDF,
  exportWorkshopFabCSV,
} from '../utils/workshopFabExporters';
import {
  exportChassisGussetStepIges,
  exportSquareToRoundStepIges,
} from '../utils/stepIgesExporter';
import {
  pushFlatPartToSheetNest,
  pushQuoteItemsToEstimator,
} from '../utils/workshopBridge';

// ============================================================================
// REF 28: SQUARE-TO-ROUND TRANSITION FLAT PATTERN GENERATOR
// ============================================================================

interface SquareToRoundPanelProps {
  unit: UnitSystem;
  input: SquareToRoundInput;
  onChange: (next: SquareToRoundInput) => void;
}

const S2R_PRESETS: Array<{ label: string; patch: Partial<SquareToRoundInput> }> = [
  {
    label: 'Radiator Shroud (420×320 → Ø355 Fan)',
    patch: { rectLengthMm: 420, rectWidthMm: 320, roundDiaMm: 355, heightMm: 75, offsetXMm: 0, offsetYMm: 0, seamAllowanceMm: 10, splitTwoHalves: true },
  },
  {
    label: 'Intercooler Shroud (220×130 → Ø89)',
    patch: { rectLengthMm: 220, rectWidthMm: 130, roundDiaMm: 89, heightMm: 140, offsetXMm: 0, offsetYMm: 0, seamAllowanceMm: 0, splitTwoHalves: true },
  },
  {
    label: 'Brake Duct Scoop (140×70 → Ø63.5)',
    patch: { rectLengthMm: 140, rectWidthMm: 70, roundDiaMm: 63.5, heightMm: 110, offsetXMm: 0, offsetYMm: 0, seamAllowanceMm: 0, splitTwoHalves: true },
  },
  {
    label: 'Airbox Plenum Entry (180×110 → Ø100)',
    patch: { rectLengthMm: 180, rectWidthMm: 110, roundDiaMm: 100, heightMm: 120, offsetXMm: 20, offsetYMm: 0, seamAllowanceMm: 8, splitTwoHalves: false },
  },
];

export const SquareToRoundPanel: React.FC<SquareToRoundPanelProps> = ({
  unit,
  input,
  onChange,
}) => {
  const result = useMemo(() => calculateSquareToRound(input), [input]);
  const [s2rBridge, setS2rBridge] = useState<'idle' | 'nest' | 'quote'>('idle');
  const setField = <K extends keyof SquareToRoundInput>(
    key: K,
    val: SquareToRoundInput[K]
  ) => onChange({ ...input, [key]: val });

  // SVG viewport for flat pattern
  const svgW = 540;
  const svgH = 310;
  const pad = 28;
  const scale = Math.min(
    (svgW - pad * 2) / Math.max(40, result.blankWidthMm),
    (svgH - pad * 2) / Math.max(40, result.blankHeightMm)
  );
  const drawW = result.blankWidthMm * scale;
  const drawH = result.blankHeightMm * scale;
  const ox = (svgW - drawW) / 2;
  const oy = (svgH - drawH) / 2;
  const mx = (x: number) => ox + x * scale;
  const my = (y: number) => oy + (result.blankHeightMm - y) * scale;

  const polyPoints = result.outerOutline.map((p) => `${mx(p.x).toFixed(1)},${my(p.y).toFixed(1)}`).join(' ');

  return (
    <div className="space-y-4">
      <div className="bg-white border border-slate-200 rounded-lg p-3 flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex rounded-md border border-slate-300 bg-slate-50 p-0.5">
          <button
            type="button"
            onClick={() => setField('splitTwoHalves', true)}
            className={`px-3 py-1.5 text-xs font-semibold rounded cursor-pointer ${
              input.splitTwoHalves ? 'bg-blue-600 text-white' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            2× Half-Shells (Easy Press-Brake Fold)
          </button>
          <button
            type="button"
            onClick={() => setField('splitTwoHalves', false)}
            className={`px-3 py-1.5 text-xs font-semibold rounded cursor-pointer ${
              !input.splitTwoHalves ? 'bg-blue-600 text-white' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            1× Single Full Wrap (1 Seam Weld)
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {S2R_PRESETS.map((p) => (
            <button
              key={p.label}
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
        <div className="lg:col-span-4 bg-white border border-slate-200 rounded-lg p-4 space-y-3">
          <h2 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-2">
            Square-to-Round Dimensions
          </h2>
          <div className="grid grid-cols-2 gap-2.5">
            <label className="block">
              <span className="text-[11px] font-semibold text-slate-600">Rect Length X (mm)</span>
              <input
                type="number"
                min={30}
                max={1200}
                step={5}
                value={input.rectLengthMm}
                onChange={(e) => setField('rectLengthMm', Number(e.target.value) || 200)}
                className="mt-1 w-full rounded border border-slate-300 px-2 py-1.5 text-xs font-mono"
              />
            </label>
            <label className="block">
              <span className="text-[11px] font-semibold text-slate-600">Rect Width Y (mm)</span>
              <input
                type="number"
                min={30}
                max={1200}
                step={5}
                value={input.rectWidthMm}
                onChange={(e) => setField('rectWidthMm', Number(e.target.value) || 130)}
                className="mt-1 w-full rounded border border-slate-300 px-2 py-1.5 text-xs font-mono"
              />
            </label>
            <label className="block">
              <span className="text-[11px] font-semibold text-slate-600">Round Dia Ø (mm)</span>
              <input
                type="number"
                min={20}
                max={800}
                step={1}
                value={input.roundDiaMm}
                onChange={(e) => setField('roundDiaMm', Number(e.target.value) || 89)}
                className="mt-1 w-full rounded border border-slate-300 px-2 py-1.5 text-xs font-mono"
              />
            </label>
            <label className="block">
              <span className="text-[11px] font-semibold text-slate-600">Height Z (mm)</span>
              <input
                type="number"
                min={25}
                max={1000}
                step={5}
                value={input.heightMm}
                onChange={(e) => setField('heightMm', Number(e.target.value) || 140)}
                className="mt-1 w-full rounded border border-slate-300 px-2 py-1.5 text-xs font-mono"
              />
            </label>
            <label className="block">
              <span className="text-[11px] font-semibold text-slate-600">Offset X (mm)</span>
              <input
                type="number"
                min={-300}
                max={300}
                step={5}
                value={input.offsetXMm}
                onChange={(e) => setField('offsetXMm', Number(e.target.value) || 0)}
                className="mt-1 w-full rounded border border-slate-300 px-2 py-1.5 text-xs font-mono"
              />
            </label>
            <label className="block">
              <span className="text-[11px] font-semibold text-slate-600">Offset Y (mm)</span>
              <input
                type="number"
                min={-300}
                max={300}
                step={5}
                value={input.offsetYMm}
                onChange={(e) => setField('offsetYMm', Number(e.target.value) || 0)}
                className="mt-1 w-full rounded border border-slate-300 px-2 py-1.5 text-xs font-mono"
              />
            </label>
            <label className="block">
              <span className="text-[11px] font-semibold text-slate-600">Gauge (mm)</span>
              <input
                type="number"
                min={0.6}
                max={6}
                step={0.1}
                value={input.thicknessMm}
                onChange={(e) => setField('thicknessMm', Number(e.target.value) || 1.5)}
                className="mt-1 w-full rounded border border-slate-300 px-2 py-1.5 text-xs font-mono"
              />
            </label>
            <label className="block">
              <span className="text-[11px] font-semibold text-slate-600">Bends / Corner</span>
              <select
                value={input.divisionsPerQuarter}
                onChange={(e) => setField('divisionsPerQuarter', Number(e.target.value))}
                className="mt-1 w-full rounded border border-slate-300 px-2 py-1.5 text-xs bg-white"
              >
                {[3, 4, 5, 6, 8].map((n) => (
                  <option key={n} value={n}>
                    {n} facets (~{(90 / n).toFixed(1)}° ea)
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="text-[11px] font-semibold text-slate-600">Seam Tab (mm)</span>
              <input
                type="number"
                min={0}
                max={30}
                step={1}
                value={input.seamAllowanceMm ?? 0}
                onChange={(e) => setField('seamAllowanceMm', Number(e.target.value) || 0)}
                className="mt-1 w-full rounded border border-slate-300 px-2 py-1.5 text-xs font-mono tabular-nums"
                title="Optional lap/rivet or weld seam flange along join edges (0 = butt TIG weld)"
              />
            </label>
            <label className="block">
              <span className="text-[11px] font-semibold text-slate-600">Sheet Material</span>
              <select
                value={input.material}
                onChange={(e) =>
                  setField('material', e.target.value as SquareToRoundInput['material'])
                }
                className="mt-1 w-full rounded border border-slate-300 px-2 py-1.5 text-xs bg-white"
              >
                <option value="alu-5052">5052-H32 Alu</option>
                <option value="mild-steel">Mild Steel</option>
                <option value="ss-304">304 Stainless</option>
              </select>
            </label>
          </div>

          <div className="pt-2 border-t border-slate-100 space-y-2">
            <button
              type="button"
              onClick={() => exportSquareToRoundDXF(input, result, unit)}
              className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-md cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Download Flat Pattern DXF (Cut + Bend Layers)
            </button>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => exportSquareToRoundPDF(input, result, unit, '1to1')}
                className="inline-flex items-center justify-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-300 rounded-md cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5 text-blue-600" />
                1:1 Pattern PDF
              </button>
              <button
                type="button"
                onClick={() => exportSquareToRoundPDF(input, result, unit, 'fit-page')}
                className="inline-flex items-center justify-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-300 rounded-md cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5 text-emerald-600" />
                Fit Page PDF
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => exportSquareToRoundStepIges(input, result, unit, 'step')}
                className="inline-flex items-center justify-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-teal-800 bg-teal-50 hover:bg-teal-100 border border-teal-200 rounded-md cursor-pointer"
                title="Export ISO 10303-21 STEP AP214 3D faceted transition shell (.step)"
              >
                <FileCode2 className="w-3.5 h-3.5 text-teal-700" />
                3D STEP
              </button>
              <button
                type="button"
                onClick={() => exportSquareToRoundStepIges(input, result, unit, 'iges')}
                className="inline-flex items-center justify-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-cyan-800 bg-cyan-50 hover:bg-cyan-100 border border-cyan-200 rounded-md cursor-pointer"
                title="Export IGES 5.3 3D faceted transition shell (.igs)"
              >
                <FileCode2 className="w-3.5 h-3.5 text-cyan-700" />
                3D IGES
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  pushFlatPartToSheetNest({
                    sourceTool: 'Square-to-Round',
                    name: `${input.rectLengthMm}×${input.rectWidthMm}→Ø${input.roundDiaMm} ${input.splitTwoHalves ? 'Half-Shell' : 'Wrap'}`,
                    qty: result.piecesToCut,
                    widthMm: result.blankWidthMm,
                    heightMm: result.blankHeightMm,
                    thicknessMm: input.thicknessMm,
                    materialLabel: `${input.thicknessMm}mm ${input.material}`,
                    outerOutline: result.outerOutline,
                    holes: [],
                    bendLines: result.bendLines.map((b) => ({ from: b.from, to: b.to })),
                  });
                  setS2rBridge('nest');
                  setTimeout(() => setS2rBridge('idle'), 2200);
                }}
                className="inline-flex items-center justify-center gap-1 px-2 py-1.5 text-[11px] font-semibold text-blue-800 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-md cursor-pointer"
              >
                <Layers className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                {s2rBridge === 'nest' ? 'Added to Nest!' : 'Add to Sheet Nest'}
              </button>
              <button
                type="button"
                onClick={() => {
                  pushQuoteItemsToEstimator([
                    {
                      category: 'sheet-plate',
                      description: `${input.thicknessMm}mm ${input.material} Shroud/Transition (${input.rectLengthMm}×${input.rectWidthMm}→Ø${input.roundDiaMm}, ${result.piecesToCut}× blank)`,
                      qty: 1,
                      unitLabel: 'lot',
                      unitCost: Math.max(25, Math.round(result.totalMassKg * 18 + 20)),
                      unitWeightKg: result.totalMassKg,
                    },
                  ]);
                  setS2rBridge('quote');
                  setTimeout(() => setS2rBridge('idle'), 2200);
                }}
                className="inline-flex items-center justify-center gap-1 px-2 py-1.5 text-[11px] font-semibold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-md cursor-pointer"
              >
                <FilePlus2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                {s2rBridge === 'quote' ? 'Added to Quote!' : 'Add to Quote'}
              </button>
            </div>
          </div>
        </div>

        <div className="lg:col-span-8 space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="bg-white border border-slate-200 rounded-lg p-3">
              <div className="text-[10.5px] font-bold uppercase text-slate-500">Blank Envelope</div>
              <div className="text-sm font-bold font-mono text-slate-900 mt-1">
                {fmtLen(result.blankWidthMm, unit, 1, 2)} × {fmtLen(result.blankHeightMm, unit, 1, 2)}
              </div>
              <div className="text-[11px] text-slate-500">
                Cut {result.piecesToCut}× piece{result.piecesToCut > 1 ? 's' : ''}
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-lg p-3">
              <div className="text-[10.5px] font-bold uppercase text-slate-500">Brake Bend Step</div>
              <div className="text-lg font-bold font-mono text-blue-700 mt-0.5">
                ~{result.maxFoldAngleDeg}°
              </div>
              <div className="text-[11px] text-slate-500">
                {input.divisionsPerQuarter} hits per 90° corner
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-lg p-3">
              <div className="text-[10.5px] font-bold uppercase text-slate-500">Flow Area Ratio</div>
              <div className="text-lg font-bold font-mono text-slate-900 mt-0.5">
                {result.areaRatio}:1
              </div>
              <div className="text-[11px] text-slate-500">
                {result.rectAreaCm2} → {result.roundAreaCm2} cm²
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-lg p-3">
              <div className="text-[10.5px] font-bold uppercase text-slate-500">Finished Mass</div>
              <div className="text-lg font-bold font-mono text-slate-900 mt-0.5">
                {fmtMass(result.totalMassKg, unit, 2)}
              </div>
              <div className="text-[11px] text-slate-500">
                Area: {result.surfaceAreaCm2} cm²
              </div>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-3">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold text-slate-800">
                Triangulated 2D Flat Pattern (Solid = Laser Cut · Dashed = Press-Brake Fold Lines)
              </span>
              <span className="text-[11px] font-mono text-slate-500">
                {result.piecesToCut}× {input.splitTwoHalves ? 'Half-Shell' : 'Full Wrap'}
              </span>
            </div>
            <svg
              viewBox={`0 0 ${svgW} ${svgH}`}
              className="w-full h-auto bg-slate-50 rounded border border-slate-200"
            >
              <polygon
                points={polyPoints}
                fill="#eff6ff"
                stroke="#0f172a"
                strokeWidth="2"
              />
              {result.bendLines.map((b, idx) => (
                <line
                  key={idx}
                  x1={mx(b.from.x)}
                  y1={my(b.from.y)}
                  x2={mx(b.to.x)}
                  y2={my(b.to.y)}
                  stroke={b.isCornerSeam ? '#2563eb' : '#d97706'}
                  strokeWidth={b.isCornerSeam ? '1.3' : '0.9'}
                  strokeDasharray="4 3"
                />
              ))}
            </svg>
          </div>

          <div className="bg-blue-50/70 border border-blue-200 rounded-lg p-3 text-xs text-blue-950 space-y-1">
            {result.notes.map((n, i) => (
              <p key={i}>• {n}</p>
            ))}
          </div>

          {/* True-Length Triangulation Bend Line Check */}
          <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="px-3.5 py-2 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
              <span className="text-xs font-bold text-slate-800">
                Triangulated Bend-Line True Lengths (Layout Check)
              </span>
              <span className="text-[11px] font-mono tabular-nums text-slate-500">
                {result.bendLines.length} lines · ~{result.maxFoldAngleDeg}°/step
              </span>
            </div>
            <div className="max-h-44 overflow-y-auto">
              <table className="w-full text-xs">
                <thead className="bg-slate-50 text-[11px] text-slate-600 sticky top-0">
                  <tr>
                    <th className="px-3 py-1.5 text-left">Line #</th>
                    <th className="px-3 py-1.5 text-left">Type</th>
                    <th className="px-3 py-1.5 text-right">True Length</th>
                    <th className="px-3 py-1.5 text-right">Start (X, Y)</th>
                    <th className="px-3 py-1.5 text-right">End (X, Y)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-mono tabular-nums">
                  {result.bendLines.map((b, idx) => (
                    <tr key={idx}>
                      <td className="px-3 py-1 text-slate-700">L{idx + 1}</td>
                      <td className="px-3 py-1 font-sans text-[11px]">
                        {b.isCornerSeam ? (
                          <span className="font-semibold text-blue-700">Corner / Seam</span>
                        ) : (
                          <span className="text-amber-700">Radial Cone Fold</span>
                        )}
                      </td>
                      <td className="px-3 py-1 text-right font-semibold text-slate-900">
                        {fmtLen(b.trueLengthMm, unit, 1, 2)}
                      </td>
                      <td className="px-3 py-1 text-right text-slate-500">
                        {b.from.x}, {b.from.y}
                      </td>
                      <td className="px-3 py-1 text-right text-slate-500">
                        {b.to.x}, {b.to.y}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// REF 29: CHASSIS GUSSET & DIMPLE-DIE DESIGNER
// ============================================================================

interface ChassisGussetPanelProps {
  unit: UnitSystem;
  input: ChassisGussetInput;
  onChange: (next: ChassisGussetInput) => void;
}

const GUSSET_PRESETS: Array<{ label: string; patch: Partial<ChassisGussetInput> }> = [
  {
    label: '90° Cage / Chassis Box (125×125)',
    patch: { legAMm: 125, legBMm: 125, includedAngleDeg: 90, cornerReliefMm: 14, dimpleHoleDiaMm: 25.4, dimpleCount: 3, addStiffeningFlange: false },
  },
  {
    label: '45° Diagonal / Harness Gusset',
    patch: { legAMm: 110, legBMm: 110, includedAngleDeg: 45, cornerReliefMm: 12, dimpleHoleDiaMm: 22.0, dimpleCount: 2, addStiffeningFlange: false },
  },
  {
    label: '90° Flanged Strut Tower Gusset',
    patch: { legAMm: 150, legBMm: 150, includedAngleDeg: 90, cornerReliefMm: 15, dimpleHoleDiaMm: 31.8, dimpleCount: 3, addStiffeningFlange: true, flangeWidthMm: 16 },
  },
  {
    label: 'Compact Footwell Gusset (85×85)',
    patch: { legAMm: 85, legBMm: 85, includedAngleDeg: 90, cornerReliefMm: 10, dimpleHoleDiaMm: 31.8, dimpleCount: 1, addStiffeningFlange: false },
  },
];

export const ChassisGussetPanel: React.FC<ChassisGussetPanelProps> = ({
  unit,
  input,
  onChange,
}) => {
  const result = useMemo(() => calculateChassisGusset(input), [input]);
  const [gussetBridge, setGussetBridge] = useState<'idle' | 'nest' | 'quote'>('idle');
  const setField = <K extends keyof ChassisGussetInput>(
    key: K,
    val: ChassisGussetInput[K]
  ) => onChange({ ...input, [key]: val });

  const spacingMode = input.dimpleSpacingMode ?? 'auto';
  const customSpacingMm = input.dimpleSpacingMm ?? 42;
  const minReqEdgeMm = input.minRequiredEdgeDistanceMm ?? 6.0;
  const clearancesOk = result.edgeClearanceOk && result.webClearanceOk;

  const svgW = 500;
  const svgH = 300;
  const pad = 32;
  const sc = Math.min(
    (svgW - pad * 2) / Math.max(40, result.blankWidthMm),
    (svgH - pad * 2) / Math.max(40, result.blankHeightMm)
  );
  const ox = (svgW - result.blankWidthMm * sc) / 2;
  const oy = (svgH - result.blankHeightMm * sc) / 2;
  const mx = (x: number) => ox + x * sc;
  const my = (y: number) => oy + (result.blankHeightMm - y) * sc;
  const polyPoints = result.outline.map((p) => `${mx(p.x).toFixed(1)},${my(p.y).toFixed(1)}`).join(' ');

  return (
    <div className="space-y-4">
      <div className="bg-white border border-slate-200 rounded-lg p-3 flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-bold text-slate-800">
          Motorsport Gusset Presets:
        </span>
        <div className="flex flex-wrap items-center gap-1.5">
          {GUSSET_PRESETS.map((p) => (
            <button
              key={p.label}
              type="button"
              onClick={() => onChange({ ...input, ...p.patch })}
              className="px-2.5 py-1 text-[11px] font-medium bg-slate-100 hover:bg-blue-50 hover:text-blue-700 text-slate-700 border border-slate-200 rounded cursor-pointer"
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-4 bg-white border border-slate-200 rounded-lg p-4 space-y-3">
          <h2 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-2">
            Gusset &amp; Dimple-Die Parameters
          </h2>
          <div className="grid grid-cols-2 gap-2.5">
            <label className="block">
              <span className="text-[11px] font-semibold text-slate-600">Leg A (mm)</span>
              <input
                type="number"
                min={40}
                max={350}
                step={5}
                value={input.legAMm}
                onChange={(e) => setField('legAMm', Number(e.target.value) || 120)}
                className="mt-1 w-full rounded border border-slate-300 px-2 py-1.5 text-xs font-mono tabular-nums"
              />
            </label>
            <label className="block">
              <span className="text-[11px] font-semibold text-slate-600">Leg B (mm)</span>
              <input
                type="number"
                min={40}
                max={350}
                step={5}
                value={input.legBMm}
                onChange={(e) => setField('legBMm', Number(e.target.value) || 120)}
                className="mt-1 w-full rounded border border-slate-300 px-2 py-1.5 text-xs font-mono tabular-nums"
              />
            </label>
            <label className="block">
              <span className="text-[11px] font-semibold text-slate-600">Corner Angle (°)</span>
              <input
                type="number"
                min={45}
                max={135}
                step={1}
                value={input.includedAngleDeg}
                onChange={(e) => setField('includedAngleDeg', Number(e.target.value) || 90)}
                className="mt-1 w-full rounded border border-slate-300 px-2 py-1.5 text-xs font-mono tabular-nums"
              />
            </label>
            <label className="block">
              <span className="text-[11px] font-semibold text-slate-600">Weld Relief (mm)</span>
              <input
                type="number"
                min={0}
                max={40}
                step={1}
                value={input.cornerReliefMm}
                onChange={(e) => setField('cornerReliefMm', Number(e.target.value) || 0)}
                className="mt-1 w-full rounded border border-slate-300 px-2 py-1.5 text-xs font-mono tabular-nums"
              />
            </label>
            <label className="block">
              <span className="text-[11px] font-semibold text-slate-600">Plate Gauge (mm)</span>
              <input
                type="number"
                min={1.0}
                max={6.0}
                step={0.1}
                value={input.thicknessMm}
                onChange={(e) => setField('thicknessMm', Number(e.target.value) || 2.0)}
                className="mt-1 w-full rounded border border-slate-300 px-2 py-1.5 text-xs font-mono tabular-nums"
              />
            </label>
            <label className="block">
              <span className="text-[11px] font-semibold text-slate-600">Dimple Die Ø (mm)</span>
              <input
                type="number"
                min={12}
                max={60}
                step={0.5}
                value={input.dimpleHoleDiaMm}
                onChange={(e) => setField('dimpleHoleDiaMm', Number(e.target.value) || 25.4)}
                className="mt-1 w-full rounded border border-slate-300 px-2 py-1.5 text-xs font-mono tabular-nums"
              />
            </label>
            <label className="block">
              <span className="text-[11px] font-semibold text-slate-600">Dimple Count</span>
              <select
                value={input.dimpleCount}
                onChange={(e) => setField('dimpleCount', Number(e.target.value))}
                className="mt-1 w-full rounded border border-slate-300 px-2 py-1.5 text-xs bg-white"
              >
                {[0, 1, 2, 3, 4].map((n) => (
                  <option key={n} value={n}>
                    {n} {n === 1 ? 'Hole' : 'Holes'}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="text-[11px] font-semibold text-slate-600">Alloy</span>
              <select
                value={input.material}
                onChange={(e) =>
                  setField('material', e.target.value as ChassisGussetInput['material'])
                }
                className="mt-1 w-full rounded border border-slate-300 px-2 py-1.5 text-xs bg-white"
              >
                <option value="mild-steel">Mild Steel</option>
                <option value="4130-chromoly">4130 Chromoly</option>
                <option value="alu-5052">5052 Aluminium</option>
              </select>
            </label>
          </div>

          {/* Hole Spacing & Min Edge Distance Controls */}
          <div className="pt-2 border-t border-slate-200 space-y-2">
            <div className="text-[11px] font-bold uppercase tracking-wide text-slate-700">
              Dimple Spacing &amp; Edge Margin
            </div>
            <div className="grid grid-cols-2 gap-2">
              <label className="block">
                <span className="text-[10.5px] font-semibold text-slate-600">Hole Pitch Mode</span>
                <select
                  value={spacingMode}
                  onChange={(e) =>
                    setField('dimpleSpacingMode', e.target.value as 'auto' | 'custom')
                  }
                  className="mt-0.5 w-full rounded border border-slate-300 px-2 py-1 text-xs bg-white"
                >
                  <option value="auto">Auto-Balanced</option>
                  <option value="custom">Custom Pitch</option>
                </select>
              </label>
              <label className="block">
                <span className="text-[10.5px] font-semibold text-slate-600">
                  {spacingMode === 'custom' ? 'Hole Pitch (mm)' : 'Min Edge Dist (mm)'}
                </span>
                {spacingMode === 'custom' ? (
                  <input
                    type="number"
                    min={18}
                    max={150}
                    step={1}
                    value={customSpacingMm}
                    onChange={(e) => setField('dimpleSpacingMm', Number(e.target.value) || 40)}
                    className="mt-0.5 w-full rounded border border-slate-300 px-2 py-1 text-xs font-mono tabular-nums"
                  />
                ) : (
                  <input
                    type="number"
                    min={4}
                    max={25}
                    step={0.5}
                    value={minReqEdgeMm}
                    onChange={(e) =>
                      setField('minRequiredEdgeDistanceMm', Number(e.target.value) || 6)
                    }
                    className="mt-0.5 w-full rounded border border-slate-300 px-2 py-1 text-xs font-mono tabular-nums"
                  />
                )}
              </label>
            </div>
            {spacingMode === 'custom' && (
              <label className="block">
                <span className="text-[10.5px] font-semibold text-slate-600">Min Edge Distance Target (mm)</span>
                <input
                  type="number"
                  min={4}
                  max={25}
                  step={0.5}
                  value={minReqEdgeMm}
                  onChange={(e) =>
                    setField('minRequiredEdgeDistanceMm', Number(e.target.value) || 6)
                  }
                  className="mt-0.5 w-full rounded border border-slate-300 px-2 py-1 text-xs font-mono tabular-nums"
                />
              </label>
            )}
          </div>

          <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={input.addStiffeningFlange}
                onChange={(e) => setField('addStiffeningFlange', e.target.checked)}
                className="rounded border-slate-300"
              />
              90° Hypotenuse Stiffening Flange
            </label>
            {input.addStiffeningFlange && (
              <input
                type="number"
                min={8}
                max={35}
                value={input.flangeWidthMm}
                onChange={(e) => setField('flangeWidthMm', Number(e.target.value) || 14)}
                className="w-16 rounded border border-slate-300 px-1.5 py-1 text-xs font-mono tabular-nums"
                title="Target folded flange height (mm)"
              />
            )}
          </div>

          <div className="pt-2 border-t border-slate-100 space-y-2">
            <button
              type="button"
              onClick={() => exportChassisGussetDXF(input, result, unit)}
              className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-md cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Download Laser / Plasma DXF
            </button>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => exportChassisGussetPDF(input, result, unit, '1to1')}
                className="inline-flex items-center justify-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-300 rounded-md cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5 text-blue-600" />
                1:1 Pattern PDF
              </button>
              <button
                type="button"
                onClick={() => exportChassisGussetPDF(input, result, unit, 'fit-page')}
                className="inline-flex items-center justify-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-300 rounded-md cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5 text-emerald-600" />
                Fit Page PDF
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => exportChassisGussetStepIges(input, result, unit, 'step')}
                className="inline-flex items-center justify-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-teal-800 bg-teal-50 hover:bg-teal-100 border border-teal-200 rounded-md cursor-pointer"
                title="Export ISO 10303-21 STEP AP214 3D gusset solid with dimple holes and flange (.step)"
              >
                <FileCode2 className="w-3.5 h-3.5 text-teal-700" />
                3D STEP
              </button>
              <button
                type="button"
                onClick={() => exportChassisGussetStepIges(input, result, unit, 'iges')}
                className="inline-flex items-center justify-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-cyan-800 bg-cyan-50 hover:bg-cyan-100 border border-cyan-200 rounded-md cursor-pointer"
                title="Export IGES 5.3 3D gusset solid (.igs)"
              >
                <FileCode2 className="w-3.5 h-3.5 text-cyan-700" />
                3D IGES
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  pushFlatPartToSheetNest({
                    sourceTool: 'Chassis Gusset',
                    name: `${input.legAMm}×${input.legBMm}×${input.includedAngleDeg}° Gusset (${result.holes.length} holes)`,
                    qty: 4,
                    widthMm: result.blankWidthMm,
                    heightMm: result.blankHeightMm,
                    thicknessMm: input.thicknessMm,
                    materialLabel: `${input.thicknessMm}mm ${input.material}`,
                    outerOutline: result.outline,
                    holes: result.holes.map((h) => ({ x: h.x, y: h.y, diaMm: h.diaMm })),
                    bendLines: result.bendLine ? [result.bendLine] : [],
                  });
                  setGussetBridge('nest');
                  setTimeout(() => setGussetBridge('idle'), 2200);
                }}
                className="inline-flex items-center justify-center gap-1 px-2 py-1.5 text-[11px] font-semibold text-blue-800 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-md cursor-pointer"
              >
                <Layers className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                {gussetBridge === 'nest' ? 'Added 4× to Nest!' : 'Add 4× to Sheet Nest'}
              </button>
              <button
                type="button"
                onClick={() => {
                  const qty = 8;
                  const totalKg = Number(((result.solidMassGrams * qty) / 1000).toFixed(2));
                  pushQuoteItemsToEstimator([
                    {
                      category: 'sheet-plate',
                      description: `${input.thicknessMm}mm ${input.material} Dimple-Die Chassis Gussets (${input.legAMm}×${input.legBMm}mm)`,
                      qty,
                      unitLabel: 'pcs',
                      unitCost: Math.max(5, Math.round((result.solidMassGrams / 1000) * 14 + 4.5)),
                      unitWeightKg: Number((totalKg / qty).toFixed(3)),
                    },
                  ]);
                  setGussetBridge('quote');
                  setTimeout(() => setGussetBridge('idle'), 2200);
                }}
                className="inline-flex items-center justify-center gap-1 px-2 py-1.5 text-[11px] font-semibold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-md cursor-pointer"
              >
                <FilePlus2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                {gussetBridge === 'quote' ? 'Added 8× to Quote!' : 'Add 8× to Quote'}
              </button>
            </div>
          </div>
        </div>

        <div className="lg:col-span-8 space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="bg-white border border-slate-200 rounded-lg p-3">
              <div className="text-[10.5px] font-bold uppercase text-slate-500">Net Mass</div>
              <div className="text-lg font-bold font-mono tabular-nums text-slate-900 mt-0.5">
                {result.finalMassGrams} g
              </div>
              <div className="text-[11px] text-emerald-700">
                Saved {result.weightSavedPct}% vs solid
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-lg p-3">
              <div className="text-[10.5px] font-bold uppercase text-slate-500">Min Edge Margin</div>
              <div
                className={`text-lg font-bold font-mono tabular-nums mt-0.5 ${
                  result.edgeClearanceOk ? 'text-emerald-700' : 'text-red-600'
                }`}
              >
                {fmtLen(result.minEdgeClearanceMm, unit, 1, 2)}
              </div>
              <div className="text-[11px] font-mono tabular-nums text-slate-500">
                Target ≥ {fmtLen(result.recommendedEdgeClearanceMm, unit, 1, 2)}
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-lg p-3">
              <div className="text-[10.5px] font-bold uppercase text-slate-500">
                Dimple Pitch &amp; Web
              </div>
              <div
                className={`text-lg font-bold font-mono tabular-nums mt-0.5 ${
                  result.webClearanceOk ? 'text-slate-900' : 'text-red-600'
                }`}
              >
                {result.holes.length > 1 ? fmtLen(result.holePitchMm, unit, 1, 2) : 'Single'}
              </div>
              <div className="text-[11px] font-mono tabular-nums text-slate-500">
                {result.holes.length > 1
                  ? `Web gap: ${fmtLen(result.minHoleWebClearanceMm, unit, 1, 2)}`
                  : `Hyp ${fmtLen(result.hypotenuseLengthMm, unit, 1, 2)}`}
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-lg p-3">
              <div className="text-[10.5px] font-bold uppercase text-slate-500">Blank Envelope</div>
              <div className="text-sm font-bold font-mono tabular-nums text-slate-900 mt-1">
                {fmtLen(result.blankWidthMm, unit, 0, 1)} × {fmtLen(result.blankHeightMm, unit, 0, 1)}
              </div>
              <div className="text-[11px] font-mono tabular-nums text-slate-500">
                {input.addStiffeningFlange
                  ? `Lip flat +${fmtLen(result.flangeFlatExtensionMm, unit, 1, 2)}`
                  : `Gauge ${fmtLen(input.thicknessMm, unit, 1, 2)}`}
              </div>
            </div>
          </div>

          <div
            className={`rounded-lg border p-3 flex items-start gap-2.5 text-xs ${
              clearancesOk
                ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                : 'bg-amber-50 border-amber-300 text-amber-950'
            }`}
          >
            {clearancesOk ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            ) : (
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            )}
            <div className="space-y-0.5">
              {result.notes.map((n, i) => (
                <p key={i}>{n}</p>
              ))}
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-3 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
              <span className="font-bold text-slate-800">
                Flat Blank &amp; Dimple-Die Layout (Red = Pilot Hole · Dashed = Die Flare OD · Amber = 90° Bend Line)
              </span>
              <span className="font-mono tabular-nums">
                Hypotenuse: {fmtLen(result.hypotenuseLengthMm, unit, 1, 2)}
              </span>
            </div>
            <svg
              viewBox={`0 0 ${svgW} ${svgH}`}
              className="w-full h-auto bg-slate-50 rounded border border-slate-200"
            >
              <polygon points={polyPoints} fill="#e2e8f0" stroke="#0f172a" strokeWidth="2" />
              {result.bendLine && (
                <line
                  x1={mx(result.bendLine.from.x)}
                  y1={my(result.bendLine.from.y)}
                  x2={mx(result.bendLine.to.x)}
                  y2={my(result.bendLine.to.y)}
                  stroke="#d97706"
                  strokeWidth="1.6"
                  strokeDasharray="5 3"
                />
              )}
              {result.holes.map((h, i) => (
                <g key={i}>
                  <circle
                    cx={mx(h.x)}
                    cy={my(h.y)}
                    r={(h.flareOdMm / 2) * sc}
                    fill="none"
                    stroke="#64748b"
                    strokeWidth="1.2"
                    strokeDasharray="3 2"
                  />
                  <circle
                    cx={mx(h.x)}
                    cy={my(h.y)}
                    r={(h.diaMm / 2) * sc}
                    fill="#ffffff"
                    stroke="#dc2626"
                    strokeWidth="1.8"
                  />
                </g>
              ))}
            </svg>
          </div>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// REF 30: MATERIAL ORDER & JOB QUOTE ESTIMATOR
// ============================================================================

interface JobQuoteEstimatorPanelProps {
  unit: UnitSystem;
  input: JobQuoteInput;
  onChange: (next: JobQuoteInput) => void;
  activeCarName?: string;
}

const QUOTE_CATEGORIES: Array<{ id: QuoteCategory; label: string }> = [
  { id: 'tube-stock', label: 'Tube Stock' },
  { id: 'sheet-plate', label: 'Sheet / Plate' },
  { id: 'billet-bar', label: 'Billet / Bar' },
  { id: 'hardware-an', label: 'Hardware / AN' },
  { id: 'consumables', label: 'Consumables' },
  { id: 'labour', label: 'Shop Labour' },
];

export const JobQuoteEstimatorPanel: React.FC<JobQuoteEstimatorPanelProps> = ({
  unit,
  input,
  onChange,
  activeCarName,
}) => {
  const result = useMemo(() => calculateJobQuote(input), [input]);
  const cur = input.currency;

  const setField = <K extends keyof JobQuoteInput>(key: K, val: JobQuoteInput[K]) =>
    onChange({ ...input, [key]: val });

  const addItem = (category: QuoteCategory = 'tube-stock') => {
    const isLabour = category === 'labour';
    const id = `q_${Date.now().toString(36)}`;
    setField('items', [
      ...input.items,
      {
        id,
        category,
        description: isLabour ? 'Fabrication & TIG Welding' : 'New Material / Component',
        qty: isLabour ? 4 : 1,
        unitLabel: isLabour ? 'hrs' : 'pcs',
        unitCost: isLabour ? input.shopHourlyRate : 25,
        unitWeightKg: isLabour ? 0 : 1.0,
      },
    ]);
  };

  const updateItem = (id: string, patch: Partial<JobQuoteInput['items'][number]>) => {
    setField(
      'items',
      input.items.map((it) => (it.id === id ? { ...it, ...patch } : it))
    );
  };

  const removeItem = (id: string) => {
    setField(
      'items',
      input.items.filter((it) => it.id !== id)
    );
  };

  return (
    <div className="space-y-4">
      {/* Header Metadata & Rates */}
      <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2">
          <div className="flex items-center gap-2">
            <Calculator className="w-4 h-4 text-blue-600" />
            <h2 className="text-sm font-bold text-slate-900">
              Workshop Material Order &amp; Customer Job Quote
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {activeCarName && (
              <button
                type="button"
                onClick={() =>
                  onChange({
                    ...input,
                    jobTitle: `${activeCarName} — Custom Fabrication`,
                  })
                }
                className="px-2.5 py-1 text-xs font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded cursor-pointer"
              >
                Use Active Car Title
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                const fullState = createDefaultWorkshopFabState();
                exportWorkshopFabCSV('job-quote-estimator', { ...fullState, jobQuote: input }, unit);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 rounded-md cursor-pointer"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
              Download Quote CSV
            </button>
            <button
              type="button"
              onClick={() => exportJobQuotePDF(input, result, unit)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-md cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              Export Customer Quote PDF
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5">
          <label className="block sm:col-span-2">
            <span className="text-[11px] font-semibold text-slate-600">Job Title</span>
            <input
              type="text"
              value={input.jobTitle}
              onChange={(e) => setField('jobTitle', e.target.value)}
              className="mt-1 w-full rounded border border-slate-300 px-2 py-1.5 text-xs font-semibold"
            />
          </label>
          <label className="block">
            <span className="text-[11px] font-semibold text-slate-600">Customer</span>
            <input
              type="text"
              value={input.customerName}
              onChange={(e) => setField('customerName', e.target.value)}
              className="mt-1 w-full rounded border border-slate-300 px-2 py-1.5 text-xs"
            />
          </label>
          <label className="block">
            <span className="text-[11px] font-semibold text-slate-600">Quote Ref</span>
            <input
              type="text"
              value={input.quoteRef}
              onChange={(e) => setField('quoteRef', e.target.value)}
              className="mt-1 w-full rounded border border-slate-300 px-2 py-1.5 text-xs font-mono"
            />
          </label>
          <label className="block">
            <span className="text-[11px] font-semibold text-slate-600">Currency</span>
            <select
              value={input.currency}
              onChange={(e) => setField('currency', e.target.value as JobQuoteInput['currency'])}
              className="mt-1 w-full rounded border border-slate-300 px-2 py-1.5 text-xs bg-white"
            >
              <option value="£">£ GBP</option>
              <option value="$">$ USD</option>
              <option value="€">€ EUR</option>
            </select>
          </label>
          <label className="block">
            <span className="text-[11px] font-semibold text-slate-600">Mat. Markup (%)</span>
            <input
              type="number"
              min={0}
              max={100}
              step={1}
              value={input.materialMarkupPct}
              onChange={(e) => setField('materialMarkupPct', Number(e.target.value) || 0)}
              className="mt-1 w-full rounded border border-slate-300 px-2 py-1.5 text-xs font-mono"
            />
          </label>
          <label className="block">
            <span className="text-[11px] font-semibold text-slate-600">VAT / Tax (%)</span>
            <input
              type="number"
              min={0}
              max={30}
              step={0.5}
              value={input.taxPct}
              onChange={(e) => setField('taxPct', Number(e.target.value) || 0)}
              className="mt-1 w-full rounded border border-slate-300 px-2 py-1.5 text-xs font-mono"
            />
          </label>
        </div>

        {/* Charity / Sponsorship Contribution Mode */}
        <div className="pt-2.5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
          <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-800 cursor-pointer">
            <input
              type="checkbox"
              checked={Boolean(input.charityMode)}
              onChange={(e) => setField('charityMode', e.target.checked)}
              className="rounded border-slate-300 accent-emerald-600"
            />
            <HeartHandshake className="w-4 h-4 text-emerald-600" />
            Charity / Sponsorship Contribution Mode
          </label>

          {input.charityMode && (
            <div className="flex flex-wrap items-center gap-2.5">
              <label className="inline-flex items-center gap-1.5 text-xs text-slate-700">
                <span className="font-medium">Donated Labour %</span>
                <input
                  type="number"
                  min={0}
                  max={100}
                  step={5}
                  value={input.donatedLabourPct ?? 100}
                  onChange={(e) =>
                    setField('donatedLabourPct', Math.max(0, Math.min(100, Number(e.target.value) || 0)))
                  }
                  className="w-16 rounded border border-slate-300 px-2 py-1 text-xs font-mono text-right"
                />
              </label>
              <label className="inline-flex items-center gap-1.5 text-xs text-slate-700">
                <span className="font-medium">Recipient / Fund</span>
                <input
                  type="text"
                  value={input.charityName ?? 'Motorsport Charity Build Fund'}
                  onChange={(e) => setField('charityName', e.target.value)}
                  className="w-56 rounded border border-slate-300 px-2 py-1 text-xs"
                />
              </label>
            </div>
          )}
        </div>
      </div>

      {/* KPI Totals Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-white border border-slate-200 rounded-lg p-3">
          <div className="text-[10.5px] font-bold uppercase text-slate-500">Materials (+Markup)</div>
          <div className="text-lg font-bold font-mono text-slate-900 mt-0.5">
            {cur}{result.materialsWithMarkup.toFixed(2)}
          </div>
          <div className="text-[11px] text-slate-500">
            Raw: {cur}{result.materialsCostRaw.toFixed(2)} (+{input.materialMarkupPct}%)
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg p-3">
          <div className="text-[10.5px] font-bold uppercase text-slate-500">
            {input.charityMode ? 'Donated Labour Value' : 'Shop Labour'}
          </div>
          <div
            className={`text-lg font-bold font-mono mt-0.5 ${
              input.charityMode ? 'text-emerald-700' : 'text-slate-900'
            }`}
          >
            {input.charityMode
              ? `-${cur}${result.donatedLabourAmount.toFixed(2)}`
              : `${cur}${result.labourSubtotal.toFixed(2)}`}
          </div>
          <div className="text-[11px] text-slate-500">
            {input.charityMode
              ? `Commercial ${cur}${result.labourSubtotal.toFixed(2)} (${result.totalLabourHours} hrs)`
              : `${result.totalLabourHours} total hrs`}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg p-3">
          <div className="text-[10.5px] font-bold uppercase text-slate-500">
            {input.charityMode ? 'Net Payable / Charity Proceeds' : 'Grand Total (Inc. Tax)'}
          </div>
          <div className="text-xl font-bold font-mono text-blue-700 mt-0.5">
            {cur}{(input.charityMode ? result.netGrandTotal : result.grandTotal).toFixed(2)}
          </div>
          <div className="text-[11px] text-slate-500">
            {input.charityMode
              ? `Commercial ${cur}${result.grandTotal.toFixed(2)} · Tax ${cur}${result.netTaxAmount.toFixed(2)}`
              : `Ex-tax ${cur}${result.subtotalExTax.toFixed(2)} · Tax ${cur}${result.taxAmount.toFixed(2)}`}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg p-3">
          <div className="text-[10.5px] font-bold uppercase text-slate-500">Est. Material Mass</div>
          <div className="text-lg font-bold font-mono text-slate-900 mt-0.5">
            {fmtMass(result.totalWeightKg, unit, 1)}
          </div>
          <div className="text-[11px] text-slate-500">{input.items.length} line items</div>
        </div>
      </div>

      {/* Line Items Table */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-bold text-slate-800">BOM &amp; Labour Schedule</span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => addItem('tube-stock')}
              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Add Material
            </button>
            <button
              type="button"
              onClick={() => addItem('labour')}
              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-100 border border-slate-300 rounded cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Add Labour Line
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-slate-50 text-slate-600 text-[11px]">
              <tr>
                <th className="px-3 py-2 text-left">Category</th>
                <th className="px-3 py-2 text-left">Description</th>
                <th className="px-2 py-2 text-right">Qty</th>
                <th className="px-2 py-2 text-left">Unit</th>
                <th className="px-2 py-2 text-right">Unit Cost ({cur})</th>
                <th className="px-2 py-2 text-right">Unit kg</th>
                <th className="px-3 py-2 text-right">Line Total</th>
                <th className="px-2 py-2"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {input.items.map((it) => (
                <tr key={it.id}>
                  <td className="px-3 py-1.5">
                    <select
                      value={it.category}
                      onChange={(e) =>
                        updateItem(it.id, { category: e.target.value as QuoteCategory })
                      }
                      className="rounded border border-slate-300 px-1.5 py-1 text-xs bg-white"
                    >
                      {QUOTE_CATEGORIES.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.label}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="px-3 py-1.5 min-w-[200px]">
                    <input
                      type="text"
                      value={it.description}
                      onChange={(e) => updateItem(it.id, { description: e.target.value })}
                      className="w-full rounded border border-slate-300 px-2 py-1 text-xs"
                    />
                  </td>
                  <td className="px-2 py-1.5 w-16">
                    <input
                      type="number"
                      min={0}
                      step={0.5}
                      value={it.qty}
                      onChange={(e) => updateItem(it.id, { qty: Number(e.target.value) || 0 })}
                      className="w-full rounded border border-slate-300 px-1.5 py-1 text-xs font-mono text-right"
                    />
                  </td>
                  <td className="px-2 py-1.5 w-20">
                    <input
                      type="text"
                      value={it.unitLabel}
                      onChange={(e) => updateItem(it.id, { unitLabel: e.target.value })}
                      className="w-full rounded border border-slate-300 px-1.5 py-1 text-xs"
                    />
                  </td>
                  <td className="px-2 py-1.5 w-24">
                    <input
                      type="number"
                      min={0}
                      step={1}
                      value={it.unitCost}
                      onChange={(e) => updateItem(it.id, { unitCost: Number(e.target.value) || 0 })}
                      className="w-full rounded border border-slate-300 px-1.5 py-1 text-xs font-mono text-right"
                    />
                  </td>
                  <td className="px-2 py-1.5 w-20">
                    <input
                      type="number"
                      min={0}
                      step={0.1}
                      value={it.unitWeightKg}
                      onChange={(e) =>
                        updateItem(it.id, { unitWeightKg: Number(e.target.value) || 0 })
                      }
                      className="w-full rounded border border-slate-300 px-1.5 py-1 text-xs font-mono text-right"
                    />
                  </td>
                  <td className="px-3 py-1.5 text-right font-mono font-semibold text-slate-900 whitespace-nowrap">
                    {cur}{(it.qty * it.unitCost).toFixed(2)}
                  </td>
                  <td className="px-2 py-1.5">
                    <button
                      type="button"
                      onClick={() => removeItem(it.id)}
                      className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="p-3 bg-slate-50 border-t border-slate-200">
          <label className="block">
            <span className="text-[11px] font-semibold text-slate-600">Quote Notes &amp; Terms</span>
            <input
              type="text"
              value={input.notes}
              onChange={(e) => setField('notes', e.target.value)}
              className="mt-1 w-full rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
            />
          </label>
        </div>
      </div>
    </div>
  );
};
