import React, { useMemo, useState } from 'react';
import { AlertTriangle, Layers, RotateCcw, Scale } from 'lucide-react';
import { UnitSystem } from '../types/engineering';
import {
  calculateStockWeight,
  createDefaultStockWeightInput,
  STOCK_ALLOYS,
  STOCK_QUICK_PRESETS,
  StockAlloyId,
  StockProfileShape,
  StockWeightInput,
  StockWeightResult,
} from '../utils/stockWeightMath';
import { EquationsVerifierDrawer } from './EquationsVerifierDrawer';

interface StockWeightPanelProps {
  unit: UnitSystem;
}

const MM_PER_IN = 25.4;

function toDisp(mm: number, unit: UnitSystem, decMm = 1): number {
  return unit === 'in'
    ? Number((mm / MM_PER_IN).toFixed(decMm + 2))
    : Number(mm.toFixed(decMm));
}

function fromDisp(val: number, unit: UnitSystem): number {
  if (!Number.isFinite(val)) return 0;
  return unit === 'in' ? val * MM_PER_IN : val;
}

function fmtLen(mm: number, unit: UnitSystem, decMm = 1): string {
  return unit === 'in' ? `${(mm / MM_PER_IN).toFixed(decMm + 1)} in` : `${mm.toFixed(decMm)} mm`;
}

function fmtMass(kg: number, lb: number, unit: UnitSystem): string {
  return unit === 'in' ? `${lb.toFixed(2)} lb` : `${kg.toFixed(2)} kg`;
}

const StockVisualSvg: React.FC<{
  input: StockWeightInput;
  result: StockWeightResult;
  unit: UnitSystem;
}> = ({ input, result, unit }) => {
  // Left box: exact cross section; Right box: stick cutting bar or sheet nesting preview
  const cx = 105;
  const cy = 92;

  const renderSection = () => {
    if (input.profile === 'round-bar') {
      return (
        <g>
          <circle cx={cx} cy={cy} r="52" fill="#cbd5e1" stroke="#0f172a" strokeWidth="2" />
          <line x1={cx - 58} y1={cy} x2={cx + 58} y2={cy} stroke="#64748b" strokeDasharray="3 3" strokeWidth="0.9" />
          <text x={cx} y="164" textAnchor="middle" fontSize="10" fontFamily="monospace" fill="#1e293b">
            Ø{fmtLen(input.odMm, unit, 1)} Solid
          </text>
        </g>
      );
    }
    if (input.profile === 'round-tube') {
      const ratio = Math.max(0.25, Math.min(0.92, (input.odMm - 2 * input.wallMm) / Math.max(1, input.odMm)));
      return (
        <g>
          <circle cx={cx} cy={cy} r="52" fill="#cbd5e1" stroke="#0f172a" strokeWidth="2" />
          <circle cx={cx} cy={cy} r={52 * ratio} fill="#f8fafc" stroke="#0f172a" strokeWidth="1.6" />
          <text x={cx} y="164" textAnchor="middle" fontSize="10" fontFamily="monospace" fill="#1e293b">
            Ø{fmtLen(input.odMm, unit, 1)} × {fmtLen(input.wallMm, unit, 1)}
          </text>
        </g>
      );
    }
    if (input.profile === 'hex-bar') {
      const r = 52;
      const pts = Array.from({ length: 6 }, (_, i) => {
        const a = (i * 60 * Math.PI) / 180;
        return `${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}`;
      }).join(' ');
      return (
        <g>
          <polygon points={pts} fill="#cbd5e1" stroke="#0f172a" strokeWidth="2" />
          <text x={cx} y="164" textAnchor="middle" fontSize="10" fontFamily="monospace" fill="#1e293b">
            {fmtLen(input.hexAfMm, unit, 1)} A/F Hex
          </text>
        </g>
      );
    }
    if (input.profile === 'angle-iron') {
      const maxLeg = Math.max(input.widthMm, input.heightMm, 1);
      const wPx = Math.max(24, (input.widthMm / maxLeg) * 90);
      const hPx = Math.max(24, (input.heightMm / maxLeg) * 90);
      const tPx = Math.max(6, Math.min(18, (input.wallMm / maxLeg) * 90));
      const x0 = cx - wPx / 2;
      const y0 = cy - hPx / 2;
      const pts = `${x0},${y0} ${x0 + tPx},${y0} ${x0 + tPx},${y0 + hPx - tPx} ${x0 + wPx},${y0 + hPx - tPx} ${x0 + wPx},${y0 + hPx} ${x0},${y0 + hPx}`;
      return (
        <g>
          <polygon points={pts} fill="#cbd5e1" stroke="#0f172a" strokeWidth="2" />
          <text x={cx} y="164" textAnchor="middle" fontSize="10" fontFamily="monospace" fill="#1e293b">
            {fmtLen(input.widthMm, unit, 0)}×{fmtLen(input.heightMm, unit, 0)}×{fmtLen(input.wallMm, unit, 1)}
          </text>
        </g>
      );
    }
    if (input.profile === 'flat-sheet') {
      return (
        <g>
          <rect x={cx - 56} y={cy - 10} width="112" height="20" fill="#cbd5e1" stroke="#0f172a" strokeWidth="2" />
          <text x={cx} y="164" textAnchor="middle" fontSize="10" fontFamily="monospace" fill="#1e293b">
            {fmtLen(input.widthMm, unit, 0)} × {fmtLen(input.thicknessMm, unit, 1)} t
          </text>
        </g>
      );
    }
    // rhs-box
    const maxDim = Math.max(input.widthMm, input.heightMm, 1);
    const wPx = Math.max(28, (input.widthMm / maxDim) * 100);
    const hPx = Math.max(24, (input.heightMm / maxDim) * 100);
    const tPx = Math.max(4, Math.min(Math.min(wPx, hPx) * 0.35, (input.wallMm / maxDim) * 100));
    return (
      <g>
        <rect
          x={cx - wPx / 2}
          y={cy - hPx / 2}
          width={wPx}
          height={hPx}
          rx={Math.min(10, tPx * 1.4)}
          fill="#cbd5e1"
          stroke="#0f172a"
          strokeWidth="2"
        />
        <rect
          x={cx - wPx / 2 + tPx}
          y={cy - hPx / 2 + tPx}
          width={Math.max(4, wPx - 2 * tPx)}
          height={Math.max(4, hPx - 2 * tPx)}
          rx={Math.max(1, tPx * 0.6)}
          fill="#f8fafc"
          stroke="#0f172a"
          strokeWidth="1.4"
        />
        <text x={cx} y="164" textAnchor="middle" fontSize="10" fontFamily="monospace" fill="#1e293b">
          {fmtLen(input.widthMm, unit, 0)}×{fmtLen(input.heightMm, unit, 0)}×{fmtLen(input.wallMm, unit, 1)}
        </text>
      </g>
    );
  };

  // Right side: offcut bar OR sheet grid
  const renderYield = () => {
    if (result.isSheetMode) {
      const boxX = 250;
      const boxY = 34;
      const maxW = 410;
      const maxH = 115;
      const sw = Math.max(1, input.sheetStockWidthMm);
      const sl = Math.max(1, input.sheetStockLengthMm);
      const scale = Math.min(maxW / sl, maxH / sw);
      const drawW = sl * scale;
      const drawH = sw * scale;
      const x0 = boxX + (maxW - drawW) / 2;
      const y0 = boxY + (maxH - drawH) / 2;

      const partAlongL = result.sheetGridRotated ? input.widthMm : input.partLengthMm;
      const partAlongW = result.sheetGridRotated ? input.partLengthMm : input.widthMm;
      const maxDraw = Math.min(result.partsPerStockUnit, 48);
      const rects: React.ReactElement[] = [];
      let drawn = 0;
      for (let r = 0; r < result.sheetGridCols && drawn < maxDraw; r++) {
        for (let c = 0; c < result.sheetGridRows && drawn < maxDraw; c++) {
          const rx = x0 + c * (partAlongL + input.kerfMm) * scale;
          const ry = y0 + r * (partAlongW + input.kerfMm) * scale;
          const isUsed = drawn < input.quantity;
          rects.push(
            <rect
              key={`${r}-${c}`}
              x={rx}
              y={ry}
              width={Math.max(2, partAlongL * scale)}
              height={Math.max(2, partAlongW * scale)}
              fill={isUsed ? '#3b82f6' : '#bfdbfe'}
              fillOpacity={isUsed ? 0.75 : 0.45}
              stroke="#1d4ed8"
              strokeWidth="0.9"
            />
          );
          drawn++;
        }
      }

      return (
        <g>
          <text x="455" y="22" textAnchor="middle" fontSize="11" fontWeight="700" fill="#0f172a">
            Sheet Nesting Preview ({result.sheetGridRows} × {result.sheetGridCols} = {result.partsPerStockUnit} blanks / sheet)
          </text>
          <rect x={x0} y={y0} width={drawW} height={drawH} fill="#e2e8f0" stroke="#475569" strokeWidth="1.5" />
          {rects}
          <text x="455" y="168" textAnchor="middle" fontSize="10" fontFamily="monospace" fill="#047857" fontWeight="700">
            Raw Sheet: {fmtLen(input.sheetStockLengthMm, unit, 0)} × {fmtLen(input.sheetStockWidthMm, unit, 0)} · Need {result.stockUnitsRequired} sheet(s) · {result.materialUtilizationPct}% used
          </text>
        </g>
      );
    }

    // Linear stock stick bar (last stick showing parts + remaining usable offcut)
    const barX = 250;
    const barY = 74;
    const barW = 420;
    const barH = 38;
    const stockLen = Math.max(1, input.stockLengthMm);
    const partsOnLastStick =
      result.partsPerStockUnit > 0
        ? input.quantity - (result.stockUnitsRequired - 1) * result.partsPerStockUnit
        : 0;
    const segScale = barW / stockLen;

    return (
      <g>
        <text x="460" y="24" textAnchor="middle" fontSize="11" fontWeight="700" fill="#0f172a">
          Final Raw Stock Stick Layout ({result.partsPerStockUnit} pcs / stick · {result.stockUnitsRequired} stick{result.stockUnitsRequired === 1 ? '' : 's'} total)
        </text>
        {/* Full raw stick background (offcut) */}
        <rect x={barX} y={barY} width={barW} height={barH} rx="3" fill="#fef3c7" stroke="#b45309" strokeWidth="1.5" />
        {/* Cut pieces on the final stick */}
        {Array.from({ length: Math.min(partsOnLastStick, 40) }, (_, i) => {
          const px = barX + i * (input.partLengthMm + input.kerfMm) * segScale;
          const pw = Math.max(2, input.partLengthMm * segScale);
          return (
            <rect
              key={i}
              x={px}
              y={barY}
              width={Math.min(barX + barW - px, pw)}
              height={barH}
              fill="#3b82f6"
              fillOpacity="0.8"
              stroke="#1e3a8a"
              strokeWidth="1"
            />
          );
        })}
        <text x={barX} y={barY + barH + 18} fontSize="9.5" fontFamily="monospace" fill="#1e40af" fontWeight="700">
          Used on final stick: {partsOnLastStick} pc(s) × {fmtLen(input.partLengthMm, unit, 1)}
        </text>
        <text
          x={barX + barW}
          y={barY + barH + 18}
          textAnchor="end"
          fontSize="9.5"
          fontFamily="monospace"
          fill="#b45309"
          fontWeight="700"
        >
          Leftover Offcut: {fmtLen(result.remainingOffcutLengthMm, unit, 1)}
        </text>
        <text x="460" y="164" textAnchor="middle" fontSize="10" fontFamily="monospace" fill="#047857" fontWeight="700">
          Material Utilization: {result.materialUtilizationPct}% · Scrap &amp; Offcut Mass: {fmtMass(result.scrapMassKg, result.scrapMassKg * 2.20462, unit)}
        </text>
      </g>
    );
  };

  return (
    <svg
      viewBox="0 0 700 182"
      className="w-full h-auto block"
      role="img"
      aria-label="Stock profile cross section and offcut utilization diagram"
    >
      <rect width="700" height="182" rx="8" fill="#f8fafc" stroke="#e2e8f0" />
      <line x1="215" y1="14" x2="215" y2="168" stroke="#e2e8f0" strokeDasharray="4 4" />
      <text x={cx} y="22" textAnchor="middle" fontSize="11" fontWeight="700" fill="#0f172a">
        Section Profile
      </text>
      {renderSection()}
      {renderYield()}
    </svg>
  );
};

export const StockWeightPanel: React.FC<StockWeightPanelProps> = ({ unit }) => {
  const [input, setInput] = useState<StockWeightInput>(() => createDefaultStockWeightInput());
  const result = useMemo(() => calculateStockWeight(input, unit), [input, unit]);

  const patch = (next: Partial<StockWeightInput>) => setInput((prev) => ({ ...prev, ...next }));
  const linearStep = unit === 'in' ? 0.005 : 0.1;
  const uLbl = unit === 'in' ? 'in' : 'mm';

  const profiles: Array<{ id: StockProfileShape; label: string }> = [
    { id: 'rhs-box', label: 'RHS / Box' },
    { id: 'round-tube', label: 'Round Tube' },
    { id: 'round-bar', label: 'Round Bar' },
    { id: 'flat-sheet', label: 'Flat / Plate / Sheet' },
    { id: 'hex-bar', label: 'Hex Bar' },
    { id: 'angle-iron', label: 'Angle Iron' },
  ];

  return (
    <div className="space-y-4">
      {/* Top Quick Presets & Profile Bar */}
      <div className="bg-white border border-slate-200 rounded-lg p-3.5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex flex-wrap rounded-md border border-slate-200 bg-slate-50 p-0.5 text-xs">
            {profiles.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => patch({ profile: p.id })}
                className={`px-3 py-1.5 rounded font-medium transition-colors cursor-pointer ${
                  input.profile === p.id
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setInput(createDefaultStockWeightInput())}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-600 bg-white border border-slate-200 hover:bg-slate-50 rounded-md cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-100">
          <span className="text-[11px] font-medium text-slate-500 mr-1">Common Stock:</span>
          {STOCK_QUICK_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => patch(preset.patch)}
              className="px-2.5 py-1 text-[11px] font-medium text-slate-700 bg-slate-50 hover:bg-blue-50 hover:text-blue-700 border border-slate-200 hover:border-blue-200 rounded transition-colors cursor-pointer"
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>

      {/* Main Split Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Left Inputs */}
        <div className="lg:col-span-4 space-y-4">
          <section className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
              <Scale className="w-3.5 h-3.5 text-slate-500" />
              Alloy &amp; Cross-Section
            </h2>

            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                Material / Alloy (Published Density)
              </label>
              <select
                value={input.alloyId}
                onChange={(e) => patch({ alloyId: e.target.value as StockAlloyId })}
                className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-md"
              >
                {Object.values(STOCK_ALLOYS).map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name} ({a.densityKgM3} kg/m³)
                  </option>
                ))}
              </select>
              <div className="text-[10px] text-slate-500 mt-0.5">
                {result.alloy.standardRef} · {result.alloy.typicalUse}
              </div>
            </div>

            {/* Dynamic Section Dimensions */}
            {(input.profile === 'round-bar' || input.profile === 'round-tube') && (
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Outer Ø ({uLbl})
                  </label>
                  <input
                    type="number"
                    step={linearStep}
                    min={unit === 'in' ? 0.05 : 1}
                    value={toDisp(input.odMm, unit, 1)}
                    onChange={(e) => patch({ odMm: fromDisp(parseFloat(e.target.value) || 0, unit) })}
                    className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-200 rounded-md"
                  />
                </div>
                {input.profile === 'round-tube' && (
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">
                      Wall t ({uLbl})
                    </label>
                    <input
                      type="number"
                      step={linearStep}
                      min={unit === 'in' ? 0.01 : 0.2}
                      value={toDisp(input.wallMm, unit, 1)}
                      onChange={(e) =>
                        patch({ wallMm: fromDisp(parseFloat(e.target.value) || 0, unit) })
                      }
                      className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-200 rounded-md"
                    />
                  </div>
                )}
              </div>
            )}

            {(input.profile === 'rhs-box' || input.profile === 'angle-iron') && (
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    {input.profile === 'angle-iron' ? `Leg A (${uLbl})` : `Width (${uLbl})`}
                  </label>
                  <input
                    type="number"
                    step={linearStep}
                    min={unit === 'in' ? 0.2 : 5}
                    value={toDisp(input.widthMm, unit, 1)}
                    onChange={(e) => patch({ widthMm: fromDisp(parseFloat(e.target.value) || 0, unit) })}
                    className="w-full px-2 py-1.5 text-xs font-mono border border-slate-200 rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    {input.profile === 'angle-iron' ? `Leg B (${uLbl})` : `Height (${uLbl})`}
                  </label>
                  <input
                    type="number"
                    step={linearStep}
                    min={unit === 'in' ? 0.2 : 5}
                    value={toDisp(input.heightMm, unit, 1)}
                    onChange={(e) =>
                      patch({ heightMm: fromDisp(parseFloat(e.target.value) || 0, unit) })
                    }
                    className="w-full px-2 py-1.5 text-xs font-mono border border-slate-200 rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Wall t ({uLbl})
                  </label>
                  <input
                    type="number"
                    step={linearStep}
                    min={unit === 'in' ? 0.02 : 0.4}
                    value={toDisp(input.wallMm, unit, 1)}
                    onChange={(e) => patch({ wallMm: fromDisp(parseFloat(e.target.value) || 0, unit) })}
                    className="w-full px-2 py-1.5 text-xs font-mono border border-slate-200 rounded-md"
                  />
                </div>
              </div>
            )}

            {input.profile === 'hex-bar' && (
              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  Across Flats A/F ({uLbl})
                </label>
                <input
                  type="number"
                  step={linearStep}
                  min={unit === 'in' ? 0.1 : 2}
                  value={toDisp(input.hexAfMm, unit, 1)}
                  onChange={(e) => patch({ hexAfMm: fromDisp(parseFloat(e.target.value) || 0, unit) })}
                  className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-200 rounded-md"
                />
              </div>
            )}

            {input.profile === 'flat-sheet' && (
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Blank Width ({uLbl})
                  </label>
                  <input
                    type="number"
                    step={linearStep}
                    min={unit === 'in' ? 0.1 : 5}
                    value={toDisp(input.widthMm, unit, 1)}
                    onChange={(e) => patch({ widthMm: fromDisp(parseFloat(e.target.value) || 0, unit) })}
                    className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-200 rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Thickness t ({uLbl})
                  </label>
                  <input
                    type="number"
                    step={linearStep}
                    min={unit === 'in' ? 0.01 : 0.2}
                    value={toDisp(input.thicknessMm, unit, 2)}
                    onChange={(e) =>
                      patch({ thicknessMm: fromDisp(parseFloat(e.target.value) || 0, unit) })
                    }
                    className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-200 rounded-md"
                  />
                </div>
              </div>
            )}

            {/* Part Cut Length & Quantity */}
            <div className="pt-2 border-t border-slate-100 grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  {input.profile === 'flat-sheet' ? `Blank Length (${uLbl})` : `Part Length (${uLbl})`}
                </label>
                <input
                  type="number"
                  step={linearStep}
                  min={unit === 'in' ? 0.1 : 1}
                  value={toDisp(input.partLengthMm, unit, 1)}
                  onChange={(e) =>
                    patch({ partLengthMm: fromDisp(parseFloat(e.target.value) || 0, unit) })
                  }
                  className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-200 rounded-md"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  Quantity (pcs)
                </label>
                <input
                  type="number"
                  step="1"
                  min="1"
                  max="10000"
                  value={input.quantity}
                  onChange={(e) => patch({ quantity: Math.max(1, parseInt(e.target.value, 10) || 1) })}
                  className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-200 rounded-md"
                />
              </div>
            </div>

            {/* Raw Stock / Offcut Planning */}
            <div className="pt-2 border-t border-slate-100 space-y-2">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 flex items-center gap-1">
                <Layers className="w-3 h-3" />
                Raw Stock &amp; Offcut Planning
              </div>

              {input.profile === 'flat-sheet' ? (
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="block text-[10.5px] text-slate-600 mb-1">Sheet W ({uLbl})</label>
                    <input
                      type="number"
                      step={unit === 'in' ? 0.5 : 10}
                      value={toDisp(input.sheetStockWidthMm, unit, 0)}
                      onChange={(e) =>
                        patch({ sheetStockWidthMm: fromDisp(parseFloat(e.target.value) || 0, unit) })
                      }
                      className="w-full px-2 py-1 text-xs font-mono border border-slate-200 rounded-md"
                    />
                  </div>
                  <div>
                    <label className="block text-[10.5px] text-slate-600 mb-1">Sheet L ({uLbl})</label>
                    <input
                      type="number"
                      step={unit === 'in' ? 0.5 : 10}
                      value={toDisp(input.sheetStockLengthMm, unit, 0)}
                      onChange={(e) =>
                        patch({ sheetStockLengthMm: fromDisp(parseFloat(e.target.value) || 0, unit) })
                      }
                      className="w-full px-2 py-1 text-xs font-mono border border-slate-200 rounded-md"
                    />
                  </div>
                  <div>
                    <label className="block text-[10.5px] text-slate-600 mb-1">Kerf ({uLbl})</label>
                    <input
                      type="number"
                      step={linearStep}
                      min="0"
                      value={toDisp(input.kerfMm, unit, 1)}
                      onChange={(e) => patch({ kerfMm: fromDisp(parseFloat(e.target.value) || 0, unit) })}
                      className="w-full px-2 py-1 text-xs font-mono border border-slate-200 rounded-md"
                    />
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[10.5px] text-slate-600 mb-1">
                      Raw Stick Length ({uLbl})
                    </label>
                    <input
                      type="number"
                      step={unit === 'in' ? 1 : 50}
                      min={unit === 'in' ? 6 : 100}
                      value={toDisp(input.stockLengthMm, unit, 0)}
                      onChange={(e) =>
                        patch({ stockLengthMm: fromDisp(parseFloat(e.target.value) || 0, unit) })
                      }
                      className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-200 rounded-md"
                    />
                    <div className="flex gap-1 mt-1">
                      {[1000, 2000, 3000, 6000].map((len) => (
                        <button
                          key={len}
                          type="button"
                          onClick={() => patch({ stockLengthMm: len })}
                          className="px-1.5 py-0.5 text-[10px] font-mono bg-slate-100 hover:bg-blue-50 text-slate-600 hover:text-blue-700 rounded cursor-pointer"
                        >
                          {len / 1000}m
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <label className="block text-[10.5px] text-slate-600 mb-1">
                      Saw Kerf ({uLbl})
                    </label>
                    <input
                      type="number"
                      step={linearStep}
                      min="0"
                      max={unit === 'in' ? 0.5 : 15}
                      value={toDisp(input.kerfMm, unit, 1)}
                      onChange={(e) => patch({ kerfMm: fromDisp(parseFloat(e.target.value) || 0, unit) })}
                      className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-200 rounded-md"
                    />
                    <div className="text-[10px] text-slate-400 mt-1">Bandsaw ≈ 1.5–2.0 mm</div>
                  </div>
                </div>
              )}
            </div>
          </section>
        </div>

        {/* Right Outputs */}
        <div className="lg:col-span-8 space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
              <div className="text-[10px] uppercase font-semibold text-blue-700">
                {result.isSheetMode ? 'Areal Weight' : 'Weight / Length'}
              </div>
              <div className="text-lg font-mono font-bold text-blue-950 mt-0.5">
                {result.isSheetMode && result.weightPerSqmKg !== null
                  ? unit === 'in'
                    ? `${(result.weightPerSqmKg * 0.204816).toFixed(2)} lb/ft²`
                    : `${result.weightPerSqmKg.toFixed(2)} kg/m²`
                  : unit === 'in'
                    ? `${result.weightPerFootLb.toFixed(2)} lb/ft`
                    : `${result.weightPerMeterKg.toFixed(2)} kg/m`}
              </div>
              <div className="text-[10px] text-blue-800">
                Area: {result.crossSectionAreaMm2.toFixed(1)} mm²
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-lg p-3">
              <div className="text-[10px] uppercase font-semibold text-slate-500">
                Single Part Mass
              </div>
              <div className="text-lg font-mono font-bold text-slate-900 mt-0.5">
                {fmtMass(result.singlePartMassKg, result.singlePartMassLb, unit)}
              </div>
              <div className="text-[10px] text-slate-500">
                {unit === 'in'
                  ? `${result.singlePartMassKg.toFixed(3)} kg`
                  : `${result.singlePartMassLb.toFixed(2)} lb`}
              </div>
            </div>

            <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-3">
              <div className="text-[10px] uppercase font-semibold text-emerald-800">
                Batch Net Mass ({input.quantity} pcs)
              </div>
              <div className="text-lg font-mono font-bold text-emerald-950 mt-0.5">
                {fmtMass(result.batchNetMassKg, result.batchNetMassLb, unit)}
              </div>
              <div className="text-[10px] text-emerald-800">
                Order: {fmtMass(result.totalPurchasedMassKg, result.totalPurchasedMassLb, unit)} gross
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-lg p-3">
              <div className="text-[10px] uppercase font-semibold text-slate-500">
                {result.isSheetMode ? 'Sheets Needed' : 'Sticks Needed'}
              </div>
              <div className="text-lg font-mono font-bold text-slate-900 mt-0.5">
                {result.stockUnitsRequired} {result.isSheetMode ? 'sheet' : 'bar'}
                {result.stockUnitsRequired === 1 ? '' : 's'}
              </div>
              <div className="text-[10px] text-slate-500">
                {result.partsPerStockUnit} pcs/unit · {result.materialUtilizationPct}% yield
              </div>
            </div>
          </div>

          {result.warnings.length > 0 && (
            <div className="space-y-2">
              {result.warnings.map((w, i) => (
                <div
                  key={i}
                  className="bg-amber-50 border border-amber-200 rounded-lg p-3 text-xs text-amber-900 flex items-start gap-2"
                >
                  <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  <span>{w}</span>
                </div>
              ))}
            </div>
          )}

          {/* Cross-section + Offcut Bar/Sheet SVG */}
          <div className="bg-white border border-slate-200 rounded-lg p-3">
            <StockVisualSvg input={input} result={result} unit={unit} />
          </div>

          {/* Alloy Comparison Quick Strip for the exact same dimensions */}
          <div className="bg-white border border-slate-200 rounded-lg p-3.5 space-y-2">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-700">
              Same-Dimension Alloy Weight Comparison ({input.quantity} pcs Net)
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              {(['mild-steel', 'ss-304', 'alu-6061', 'ti-6al4v', 'brass-c360'] as StockAlloyId[]).map(
                (aid) => {
                  const a = STOCK_ALLOYS[aid];
                  const massKg = result.batchNetMassKg * (a.densityKgM3 / result.alloy.densityKgM3);
                  const massLb = massKg * 2.2046226218;
                  const active = aid === input.alloyId;
                  return (
                    <button
                      key={aid}
                      type="button"
                      onClick={() => patch({ alloyId: aid })}
                      className={`text-left p-2 rounded border transition-colors cursor-pointer ${
                        active
                          ? 'bg-blue-50 border-blue-300'
                          : 'bg-slate-50 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      <div className="text-[10px] font-semibold text-slate-600">{a.shortName}</div>
                      <div className="text-xs font-mono font-bold text-slate-900 mt-0.5">
                        {fmtMass(massKg, massLb, unit)}
                      </div>
                      <div className="text-[9.5px] text-slate-400">{a.densityKgM3} kg/m³</div>
                    </button>
                  );
                }
              )}
            </div>
          </div>

          <EquationsVerifierDrawer
            title="Stock Weight & Offcut Equations Verifier"
            subtitle="Exact cross-sectional geometry, EN 10219 corner deductions & kerf-compensated yield"
            equations={result.equations}
          />
        </div>
      </div>
    </div>
  );
};
