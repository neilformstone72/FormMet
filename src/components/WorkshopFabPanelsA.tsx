import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Download,
  FileCode2,
  FilePlus2,
  Plus,
  Printer,
  Scissors,
  Trash2,
} from 'lucide-react';
import { UnitSystem } from '../types/engineering';
import { fmtLen } from '../utils/engineeringRefMath';
import { fmtMass } from '../utils/raceRallyRefMath';
import {
  calculateStockCutOptimizer,
  calculateWishboneJig,
  StockCutOptimizerInput,
  WISHBONE_HARDWARE_PRESETS,
  WishboneHardwarePresetId,
  WishboneJigInput,
  WishboneMode,
  WishboneOuterEndType,
} from '../utils/workshopFabMath';
import {
  exportStockCutLraPDF,
  exportWishboneJigDXF,
  exportWishboneJigPDF,
  exportWishboneShopTicketPDF,
} from '../utils/workshopFabExporters';
import { exportWishboneJigStepIges } from '../utils/stepIgesExporter';
import {
  generateWishboneJigCadQueryScript,
  generateWishboneJigOpenScadScript,
} from '../utils/hardwareCadScriptExporter';
import { downloadCadScriptArtifact } from '../utils/hardwareCadDownloads';
import {
  pushQuoteItemsToEstimator,
  pushTubeCutsToStockOptimizer,
} from '../utils/workshopBridge';

// ============================================================================
// REF 26: 1D TUBE STOCK CUT-LIST & LRA BENDER SHEET OPTIMIZER
// ============================================================================

interface StockCutOptimizerPanelProps {
  unit: UnitSystem;
  input: StockCutOptimizerInput;
  onChange: (next: StockCutOptimizerInput) => void;
  onPullCageCuts?: () => void;
}

const STICK_BAR_COLORS = [
  '#2563eb',
  '#0d9488',
  '#d97706',
  '#7c3aed',
  '#e11d48',
  '#0284c7',
  '#059669',
];

export const StockCutOptimizerPanel: React.FC<StockCutOptimizerPanelProps> = ({
  unit,
  input,
  onChange,
  onPullCageCuts,
}) => {
  const result = useMemo(() => calculateStockCutOptimizer(input), [input]);
  const [quoteSentFlash, setQuoteSentFlash] = useState(false);

  const setField = <K extends keyof StockCutOptimizerInput>(
    key: K,
    val: StockCutOptimizerInput[K]
  ) => onChange({ ...input, [key]: val });

  const addCut = () => {
    const id = `c_${Date.now().toString(36)}`;
    setField('cuts', [
      ...input.cuts,
      { id, label: `Tube Piece ${input.cuts.length + 1}`, lengthMm: 850, qty: 1 },
    ]);
  };

  const updateCut = (id: string, patch: Partial<StockCutOptimizerInput['cuts'][number]>) => {
    setField(
      'cuts',
      input.cuts.map((c) => (c.id === id ? { ...c, ...patch } : c))
    );
  };

  const removeCut = (id: string) => {
    setField(
      'cuts',
      input.cuts.filter((c) => c.id !== id)
    );
  };

  const addBend = () => {
    const id = `b_${Date.now().toString(36)}`;
    setField('lraBends', [
      ...input.lraBends,
      { id, straightBeforeMm: 250, bendAngleDeg: 45, rotationDeg: 0 },
    ]);
  };

  const updateBend = (id: string, patch: Partial<StockCutOptimizerInput['lraBends'][number]>) => {
    setField(
      'lraBends',
      input.lraBends.map((b) => (b.id === id ? { ...b, ...patch } : b))
    );
  };

  const removeBend = (id: string) => {
    setField(
      'lraBends',
      input.lraBends.filter((b) => b.id !== id)
    );
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
      {/* Left Sidebar: Stock & Cut List Inputs */}
      <div className="lg:col-span-5 bg-white border border-slate-200 rounded-lg p-4 space-y-4">
        <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-2">
          <div className="flex items-center gap-2">
            <Scissors className="w-4 h-4 text-blue-600" />
            <h2 className="text-sm font-bold text-slate-900">Stock &amp; Saw Parameters</h2>
          </div>
          {onPullCageCuts && (
            <button
              type="button"
              onClick={onPullCageCuts}
              className="px-2 py-1 text-[11px] font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded cursor-pointer"
              title="Import cut lengths directly from your current 3D Rollcage Assembly"
            >
              Pull Current Rollcage Cuts
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
          <label className="block col-span-2 sm:col-span-3">
            <span className="text-[11px] font-semibold text-slate-600">Tube Alloy / Spec</span>
            <input
              type="text"
              value={input.materialName}
              onChange={(e) => setField('materialName', e.target.value)}
              className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5 text-xs text-slate-900"
            />
          </label>
          <label className="block">
            <span className="text-[11px] font-semibold text-slate-600">Stock Stick (mm)</span>
            <input
              type="number"
              min={500}
              max={12000}
              step={100}
              value={input.stockLengthMm}
              onChange={(e) => setField('stockLengthMm', Number(e.target.value) || 6000)}
              className="mt-1 w-full rounded border border-slate-300 px-2 py-1.5 text-xs font-mono"
            />
          </label>
          <label className="block">
            <span className="text-[11px] font-semibold text-slate-600">Saw Kerf (mm)</span>
            <input
              type="number"
              min={0}
              max={10}
              step={0.1}
              value={input.sawKerfMm}
              onChange={(e) => setField('sawKerfMm', Number(e.target.value) || 0)}
              className="mt-1 w-full rounded border border-slate-300 px-2 py-1.5 text-xs font-mono"
            />
          </label>
          <label className="block">
            <span className="text-[11px] font-semibold text-slate-600">End Trim (mm)</span>
            <input
              type="number"
              min={0}
              max={100}
              step={5}
              value={input.endTrimMm}
              onChange={(e) => setField('endTrimMm', Number(e.target.value) || 0)}
              className="mt-1 w-full rounded border border-slate-300 px-2 py-1.5 text-xs font-mono"
            />
          </label>
          <label className="block">
            <span className="text-[11px] font-semibold text-slate-600">Tube OD (mm)</span>
            <input
              type="number"
              min={10}
              max={150}
              step={0.5}
              value={input.tubeOdMm}
              onChange={(e) => setField('tubeOdMm', Number(e.target.value) || 45)}
              className="mt-1 w-full rounded border border-slate-300 px-2 py-1.5 text-xs font-mono"
            />
          </label>
          <label className="block">
            <span className="text-[11px] font-semibold text-slate-600">Wall (mm)</span>
            <input
              type="number"
              min={0.8}
              max={10}
              step={0.1}
              value={input.tubeWallMm}
              onChange={(e) => setField('tubeWallMm', Number(e.target.value) || 2.5)}
              className="mt-1 w-full rounded border border-slate-300 px-2 py-1.5 text-xs font-mono"
            />
          </label>
          <label className="block">
            <span className="text-[11px] font-semibold text-slate-600">Preset Stick</span>
            <select
              value={input.stockLengthMm}
              onChange={(e) => setField('stockLengthMm', Number(e.target.value))}
              className="mt-1 w-full rounded border border-slate-300 px-1.5 py-1.5 text-xs bg-white"
            >
              <option value={3000}>3.0 m UK/EU</option>
              <option value={6000}>6.0 m UK/EU</option>
              <option value={6096}>20 ft (6096 mm)</option>
              <option value={7315}>24 ft (7315 mm)</option>
            </select>
          </label>
        </div>

        {/* Editable Cut List */}
        <div className="space-y-2 pt-2 border-t border-slate-100">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-800">Required Tube Cuts</span>
            <button
              type="button"
              onClick={addCut}
              className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded cursor-pointer"
            >
              <Plus className="w-3 h-3" /> Add Cut
            </button>
          </div>
          <div className="space-y-1.5 max-h-[240px] overflow-y-auto pr-1">
            {input.cuts.map((c) => (
              <div key={c.id} className="grid grid-cols-12 gap-1.5 items-center">
                <input
                  type="text"
                  value={c.label}
                  onChange={(e) => updateCut(c.id, { label: e.target.value })}
                  className="col-span-6 rounded border border-slate-300 px-2 py-1 text-xs"
                  placeholder="Part label"
                />
                <input
                  type="number"
                  min={10}
                  step={10}
                  value={c.lengthMm}
                  onChange={(e) => updateCut(c.id, { lengthMm: Number(e.target.value) || 0 })}
                  className="col-span-3 rounded border border-slate-300 px-1.5 py-1 text-xs font-mono"
                  title="Length (mm)"
                />
                <input
                  type="number"
                  min={1}
                  max={50}
                  value={c.qty}
                  onChange={(e) => updateCut(c.id, { qty: Number(e.target.value) || 1 })}
                  className="col-span-2 rounded border border-slate-300 px-1.5 py-1 text-xs font-mono"
                  title="Quantity"
                />
                <button
                  type="button"
                  onClick={() => removeCut(c.id)}
                  className="col-span-1 p-1 text-slate-400 hover:text-red-600 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* LRA Bender Inputs */}
        <div className="space-y-2 pt-2 border-t border-slate-100">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-800">
              LRA Bender Schedule (Length · Rotation · Angle)
            </span>
            <button
              type="button"
              onClick={addBend}
              className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded cursor-pointer"
            >
              <Plus className="w-3 h-3" /> Add Bend
            </button>
          </div>
          <div className="grid grid-cols-3 gap-2">
            <label className="block">
              <span className="text-[10.5px] font-semibold text-slate-600">Die CLR (mm)</span>
              <input
                type="number"
                min={30}
                step={5}
                value={input.clrMm}
                onChange={(e) => setField('clrMm', Number(e.target.value) || 135)}
                className="mt-0.5 w-full rounded border border-slate-300 px-2 py-1 text-xs font-mono"
              />
            </label>
            <label className="block">
              <span className="text-[10.5px] font-semibold text-slate-600">Springback (%)</span>
              <input
                type="number"
                min={0}
                max={15}
                step={0.5}
                value={input.springbackPct}
                onChange={(e) => setField('springbackPct', Number(e.target.value) || 0)}
                className="mt-0.5 w-full rounded border border-slate-300 px-2 py-1 text-xs font-mono"
              />
            </label>
            <label className="block">
              <span className="text-[10.5px] font-semibold text-slate-600">End Tail (mm)</span>
              <input
                type="number"
                min={0}
                step={10}
                value={input.lraTrailingMm}
                onChange={(e) => setField('lraTrailingMm', Number(e.target.value) || 0)}
                className="mt-0.5 w-full rounded border border-slate-300 px-2 py-1 text-xs font-mono"
              />
            </label>
          </div>
          <div className="space-y-1.5">
            {input.lraBends.map((b, idx) => (
              <div key={b.id} className="grid grid-cols-12 gap-1.5 items-center text-xs">
                <span className="col-span-2 font-mono font-semibold text-slate-500">B{idx + 1}</span>
                <input
                  type="number"
                  min={0}
                  step={10}
                  value={b.straightBeforeMm}
                  onChange={(e) => updateBend(b.id, { straightBeforeMm: Number(e.target.value) || 0 })}
                  className="col-span-3 rounded border border-slate-300 px-1.5 py-1 text-xs font-mono"
                  title="Straight length before bend (mm)"
                />
                <input
                  type="number"
                  min={1}
                  max={180}
                  step={1}
                  value={b.bendAngleDeg}
                  onChange={(e) => updateBend(b.id, { bendAngleDeg: Number(e.target.value) || 0 })}
                  className="col-span-3 rounded border border-slate-300 px-1.5 py-1 text-xs font-mono"
                  title="Target bend angle (deg)"
                />
                <input
                  type="number"
                  min={-180}
                  max={360}
                  step={5}
                  value={b.rotationDeg}
                  onChange={(e) => updateBend(b.id, { rotationDeg: Number(e.target.value) || 0 })}
                  className="col-span-3 rounded border border-slate-300 px-1.5 py-1 text-xs font-mono"
                  title="Tube clocking rotation (deg)"
                />
                <button
                  type="button"
                  onClick={() => removeBend(b.id)}
                  className="col-span-1 p-1 text-slate-400 hover:text-red-600 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <button
            type="button"
            onClick={() => exportStockCutLraPDF(input, result, unit)}
            className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-md cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            Print Nesting Cut-List &amp; LRA Sheet PDF
          </button>
          <button
            type="button"
            onClick={() => {
              const sticks = Math.max(1, result.sticksNeeded);
              const stickLenM = (input.stockLengthMm / 1000).toFixed(1);
              const unitKg = Number(((input.stockLengthMm / 1000) * result.massPerMeterKg).toFixed(2));
              pushQuoteItemsToEstimator([
                {
                  category: 'tube-stock',
                  description: `${input.tubeOdMm}×${input.tubeWallMm}mm ${input.materialName} (${stickLenM}m sticks)`,
                  qty: sticks,
                  unitLabel: 'sticks',
                  unitCost: Math.max(45, Math.round(unitKg * 9.5)),
                  unitWeightKg: unitKg,
                },
              ]);
              setQuoteSentFlash(true);
              setTimeout(() => setQuoteSentFlash(false), 2200);
            }}
            className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-300 rounded-md cursor-pointer"
          >
            {quoteSentFlash ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-600" />
                Added {Math.max(1, result.sticksNeeded)} Stick(s) to Job Quote!
              </>
            ) : (
              <>
                <FilePlus2 className="w-3.5 h-3.5 text-emerald-600" />
                Add Required Sticks ({result.sticksNeeded}) to Quote BOM
              </>
            )}
          </button>
        </div>
      </div>

      {/* Right Column: KPIs, Visual Stick Packing Bars, LRA Table */}
      <div className="lg:col-span-7 space-y-4">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="bg-white border border-slate-200 rounded-lg p-3">
            <div className="text-[10.5px] font-bold uppercase text-slate-500">Sticks to Order</div>
            <div className="text-xl font-bold font-mono text-blue-700 mt-0.5">
              {result.sticksNeeded}
            </div>
            <div className="text-[11px] text-slate-500">
              × {fmtLen(input.stockLengthMm, unit, 0, 1)} sticks
            </div>
          </div>
          <div className="bg-white border border-slate-200 rounded-lg p-3">
            <div className="text-[10.5px] font-bold uppercase text-slate-500">Material Yield</div>
            <div className="text-xl font-bold font-mono text-emerald-700 mt-0.5">
              {result.overallUtilizationPct}%
            </div>
            <div className="text-[11px] text-slate-500">
              Waste: {fmtLen(result.totalWasteMm, unit, 0, 1)}
            </div>
          </div>
          <div className="bg-white border border-slate-200 rounded-lg p-3">
            <div className="text-[10.5px] font-bold uppercase text-slate-500">Net / Order Mass</div>
            <div className="text-sm font-bold font-mono text-slate-900 mt-1">
              {fmtMass(result.requiredMassKg, unit, 1)} / {fmtMass(result.purchasedMassKg, unit, 1)}
            </div>
            <div className="text-[11px] text-slate-500">
              {result.massPerMeterKg} kg/m · {result.totalPieces} cuts
            </div>
          </div>
          <div className="bg-white border border-slate-200 rounded-lg p-3">
            <div className="text-[10.5px] font-bold uppercase text-slate-500">LRA Cut Blank</div>
            <div className="text-lg font-bold font-mono text-slate-900 mt-0.5">
              {fmtLen(result.lraTotalCutLengthMm, unit, 0, 1)}
            </div>
            <div className="text-[11px] text-slate-500">
              {result.lraRows.length} bends · CLR {fmtLen(input.clrMm, unit, 0, 1)}
            </div>
          </div>
        </div>

        {result.oversizedCuts.length > 0 && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-3 flex items-start gap-2 text-xs text-red-900">
            <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
            <div>
              <strong>Oversized Cuts Exceed Stick Length:</strong>{' '}
              {result.oversizedCuts.map((o) => `${o.label} (${o.lengthMm} mm)`).join(', ')}
            </div>
          </div>
        )}

        {/* Visual 1D Stick Packing Diagram */}
        <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-900">
              Optimized 1D Stock Nesting Map (First-Fit Decreasing)
            </span>
            <span className="text-[11px] font-mono text-slate-500">
              100% = {fmtLen(input.stockLengthMm, unit, 0, 1)}
            </span>
          </div>
          <div className="space-y-3">
            {result.sticks.map((stick) => (
              <div key={stick.stickIndex} className="space-y-1">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-bold text-slate-800">
                    Stick #{stick.stickIndex} ({stick.utilizationPct}% used)
                  </span>
                  <span className="font-mono text-slate-500">
                    Used {fmtLen(stick.usedMm, unit, 0, 1)} · Offcut {fmtLen(stick.offcutMm, unit, 0, 1)}
                  </span>
                </div>
                <div className="w-full h-7 bg-slate-100 border border-slate-300 rounded overflow-hidden flex">
                  {stick.pieces.map((p, idx) => {
                    const widthPct = (p.lengthMm / Math.max(1, input.stockLengthMm)) * 100;
                    const bg = STICK_BAR_COLORS[idx % STICK_BAR_COLORS.length];
                    return (
                      <div
                        key={idx}
                        style={{ width: `${widthPct}%`, backgroundColor: bg }}
                        className="h-full border-r border-white/70 flex items-center justify-center px-1 text-[10px] font-semibold text-white truncate"
                        title={`${p.label}: ${fmtLen(p.lengthMm, unit, 0, 1)}`}
                      >
                        {widthPct > 10 ? `${p.label} (${Math.round(p.lengthMm)})` : Math.round(p.lengthMm)}
                      </div>
                    );
                  })}
                  {stick.offcutMm > 0 && (
                    <div className="flex-1 h-full flex items-center justify-center text-[10px] font-mono text-slate-400">
                      Offcut {Math.round(stick.offcutMm)}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* LRA Bender Setup Sheet */}
        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-3.5 py-2 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
            <span className="text-xs font-bold text-slate-800">
              Manual Rotary-Draw Bender LRA Chart (Tape Marks from Start End)
            </span>
            <span className="text-[11px] font-mono text-slate-500">
              Total Blank: {fmtLen(result.lraTotalCutLengthMm, unit, 1, 2)}
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-slate-50 text-slate-600 text-[11px]">
                <tr>
                  <th className="px-3 py-2 text-left">Bend</th>
                  <th className="px-3 py-2 text-right">Straight</th>
                  <th className="px-3 py-2 text-right">Start Mark</th>
                  <th className="px-3 py-2 text-right">Center Mark</th>
                  <th className="px-3 py-2 text-right">Target °</th>
                  <th className="px-3 py-2 text-right">Pull (+SB)</th>
                  <th className="px-3 py-2 text-right">Clock Rot.</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-mono">
                {result.lraRows.map((row) => (
                  <tr key={row.bendNo}>
                    <td className="px-3 py-1.5 font-bold text-slate-900">#{row.bendNo}</td>
                    <td className="px-3 py-1.5 text-right">{fmtLen(row.straightBeforeMm, unit, 1, 2)}</td>
                    <td className="px-3 py-1.5 text-right font-semibold text-blue-700">
                      {fmtLen(row.bendStartMarkMm, unit, 1, 2)}
                    </td>
                    <td className="px-3 py-1.5 text-right">{fmtLen(row.bendCenterMarkMm, unit, 1, 2)}</td>
                    <td className="px-3 py-1.5 text-right">{row.targetAngleDeg}°</td>
                    <td className="px-3 py-1.5 text-right font-semibold text-amber-700">
                      {row.overbendAngleDeg}°
                    </td>
                    <td className="px-3 py-1.5 text-right">{row.rotationDeg}°</td>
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
// REF 27: WISHBONE / A-ARM & 4-LINK JIG DESIGNER
// ============================================================================

interface WishboneJigPanelProps {
  unit: UnitSystem;
  input: WishboneJigInput;
  onChange: (next: WishboneJigInput) => void;
}

export const WishboneJigPanel: React.FC<WishboneJigPanelProps> = ({
  unit,
  input,
  onChange,
}) => {
  const result = useMemo(() => calculateWishboneJig(input), [input]);
  const [bridgeStatus, setBridgeStatus] = useState<'idle' | 'stock' | 'quote'>('idle');
  const isAArm = input.mode === 'a-arm-wishbone';
  const outerType: WishboneOuterEndType = input.outerEndType ?? 'spherical-cup';

  const setField = <K extends keyof WishboneJigInput>(
    key: K,
    val: WishboneJigInput[K]
  ) => onChange({ ...input, [key]: val });

  const innerRose = input.innerRoseJointCenterMm ?? 28;
  const innerLock = input.innerLocknutMm ?? 7.9;
  const innerAdj = input.innerThreadAdjustMm ?? 3.0;
  const innerBung = input.innerWeldBungCollarMm ?? 9.5;

  const outerCenter = input.outerJointCenterMm ?? input.outerJointCenterToTubeMm ?? 32;
  const outerLock = input.outerLocknutMm ?? 0;
  const outerAdj = input.outerThreadAdjustMm ?? 0;
  const outerBung = input.outerWeldBungCollarMm ?? 0;

  const applyHardwarePreset = (presetId: WishboneHardwarePresetId) => {
    const p = WISHBONE_HARDWARE_PRESETS.find((item) => item.id === presetId);
    if (!p) return;
    const innerSum =
      p.roseJointCenterToShoulderMm +
      p.locknutThicknessMm +
      p.threadAdjustGapMm +
      p.weldBungCollarMm;
    const outerSum =
      outerType === 'rose-joint'
        ? innerSum
        : outerCenter;
    onChange({
      ...input,
      hardwarePresetId: presetId,
      boltDiaMm: p.boltDiaMm,
      threadEngagementMm: p.recommendedThreadEngMm,
      innerRoseJointCenterMm: p.roseJointCenterToShoulderMm,
      innerLocknutMm: p.locknutThicknessMm,
      innerThreadAdjustMm: p.threadAdjustGapMm,
      innerWeldBungCollarMm: p.weldBungCollarMm,
      innerJointCenterToTubeMm: Number(innerSum.toFixed(1)),
      ...(outerType === 'rose-joint'
        ? {
            outerJointCenterMm: p.roseJointCenterToShoulderMm,
            outerLocknutMm: p.locknutThicknessMm,
            outerThreadAdjustMm: p.threadAdjustGapMm,
            outerWeldBungCollarMm: p.weldBungCollarMm,
            outerJointCenterToTubeMm: Number(outerSum.toFixed(1)),
          }
        : {}),
    });
  };

  const updateInnerPart = (
    patch: Partial<
      Pick<
        WishboneJigInput,
        | 'innerRoseJointCenterMm'
        | 'innerLocknutMm'
        | 'innerThreadAdjustMm'
        | 'innerWeldBungCollarMm'
      >
    >
  ) => {
    const nextRose = patch.innerRoseJointCenterMm ?? innerRose;
    const nextLock = patch.innerLocknutMm ?? innerLock;
    const nextAdj = patch.innerThreadAdjustMm ?? innerAdj;
    const nextBung = patch.innerWeldBungCollarMm ?? innerBung;
    onChange({
      ...input,
      hardwarePresetId: 'custom',
      ...patch,
      innerRoseJointCenterMm: nextRose,
      innerLocknutMm: nextLock,
      innerThreadAdjustMm: nextAdj,
      innerWeldBungCollarMm: nextBung,
      innerJointCenterToTubeMm: Number((nextRose + nextLock + nextAdj + nextBung).toFixed(1)),
    });
  };

  const updateOuterType = (nextType: WishboneOuterEndType) => {
    if (nextType === 'rose-joint') {
      const nextSum = innerRose + innerLock + innerAdj + innerBung;
      onChange({
        ...input,
        outerEndType: nextType,
        outerJointCenterMm: innerRose,
        outerLocknutMm: innerLock,
        outerThreadAdjustMm: innerAdj,
        outerWeldBungCollarMm: innerBung,
        outerJointCenterToTubeMm: Number(nextSum.toFixed(1)),
      });
    } else {
      const cupRadius = nextType === 'spherical-cup' ? 32 : 24;
      onChange({
        ...input,
        outerEndType: nextType,
        outerJointCenterMm: cupRadius,
        outerLocknutMm: 0,
        outerThreadAdjustMm: 0,
        outerWeldBungCollarMm: 0,
        outerJointCenterToTubeMm: cupRadius,
      });
    }
  };

  const updateOuterPart = (
    patch: Partial<
      Pick<
        WishboneJigInput,
        | 'outerJointCenterMm'
        | 'outerLocknutMm'
        | 'outerThreadAdjustMm'
        | 'outerWeldBungCollarMm'
      >
    >
  ) => {
    const nextCenter = patch.outerJointCenterMm ?? outerCenter;
    const nextLock = patch.outerLocknutMm ?? outerLock;
    const nextAdj = patch.outerThreadAdjustMm ?? outerAdj;
    const nextBung = patch.outerWeldBungCollarMm ?? outerBung;
    const sum =
      outerType === 'rose-joint'
        ? nextCenter + nextLock + nextAdj + nextBung
        : nextCenter;
    onChange({
      ...input,
      ...patch,
      outerJointCenterMm: nextCenter,
      outerLocknutMm: nextLock,
      outerThreadAdjustMm: nextAdj,
      outerWeldBungCollarMm: nextBung,
      outerJointCenterToTubeMm: Number(sum.toFixed(1)),
    });
  };

  // SVG Layout
  const svgW = 540;
  const svgH = 310;
  const minX = Math.min(result.pinA.x, result.pinB.x, result.pinApex.x) - 55;
  const maxX = Math.max(result.pinA.x, result.pinB.x, result.pinApex.x) + 55;
  const maxY = Math.max(120, result.pinApex.y + 55);
  const spanX = Math.max(180, maxX - minX);
  const spanY = maxY + 45;
  const sc = Math.min((svgW - 60) / spanX, (svgH - 50) / spanY);
  const tx = (x: number) => svgW / 2 + (x - (minX + maxX) / 2) * sc;
  const ty = (y: number) => svgH - 40 - y * sc;

  return (
    <div className="space-y-4">
      <div className="bg-white border border-slate-200 rounded-lg p-3 flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex rounded-md border border-slate-300 bg-slate-50 p-0.5">
          {(
            [
              { id: 'a-arm-wishbone', label: 'A-Arm / Double Wishbone' },
              { id: 'straight-link', label: 'Straight 4-Link / Panhard Rod' },
            ] as { id: WishboneMode; label: string }[]
          ).map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setField('mode', m.id)}
              className={`px-3 py-1.5 text-xs font-semibold rounded cursor-pointer ${
                input.mode === m.id ? 'bg-blue-600 text-white' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>
        <div className="text-xs text-slate-500">
          Itemizes rose-joint centers, locknuts, adjust gap &amp; weld-in bungs for exact saw cut lengths + 1:1 jig-pin DXF/PDF.
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-4 bg-white border border-slate-200 rounded-lg p-4 space-y-3.5">
          <h2 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-2">
            Arm &amp; Tube Geometry
          </h2>
          <div className="grid grid-cols-2 gap-2.5">
            {isAArm && (
              <label className="block">
                <span className="text-[11px] font-semibold text-slate-600">Inner Spread (mm)</span>
                <input
                  type="number"
                  min={80}
                  max={700}
                  step={5}
                  value={input.innerPivotSpreadMm}
                  onChange={(e) => setField('innerPivotSpreadMm', Number(e.target.value) || 300)}
                  className="mt-1 w-full rounded border border-slate-300 px-2 py-1.5 text-xs font-mono tabular-nums"
                />
              </label>
            )}
            <label className="block">
              <span className="text-[11px] font-semibold text-slate-600">
                {isAArm ? 'Arm Reach (mm)' : 'Pin-to-Pin Len (mm)'}
              </span>
              <input
                type="number"
                min={100}
                max={1200}
                step={5}
                value={input.armReachLengthMm}
                onChange={(e) => setField('armReachLengthMm', Number(e.target.value) || 340)}
                className="mt-1 w-full rounded border border-slate-300 px-2 py-1.5 text-xs font-mono tabular-nums"
              />
            </label>
            {isAArm && (
              <label className="block">
                <span className="text-[11px] font-semibold text-slate-600">Apex Offset (mm)</span>
                <input
                  type="number"
                  min={-250}
                  max={250}
                  step={2}
                  value={input.apexOffsetMm}
                  onChange={(e) => setField('apexOffsetMm', Number(e.target.value) || 0)}
                  className="mt-1 w-full rounded border border-slate-300 px-2 py-1.5 text-xs font-mono tabular-nums"
                />
              </label>
            )}
            <label className="block">
              <span className="text-[11px] font-semibold text-slate-600">Tube OD (mm)</span>
              <input
                type="number"
                min={16}
                max={60}
                step={0.5}
                value={input.tubeOdMm}
                onChange={(e) => setField('tubeOdMm', Number(e.target.value) || 25.4)}
                className="mt-1 w-full rounded border border-slate-300 px-2 py-1.5 text-xs font-mono tabular-nums"
              />
            </label>
            <label className="block">
              <span className="text-[11px] font-semibold text-slate-600">Tube Wall (mm)</span>
              <input
                type="number"
                min={1.2}
                max={5}
                step={0.1}
                value={input.tubeWallMm}
                onChange={(e) => setField('tubeWallMm', Number(e.target.value) || 2.0)}
                className="mt-1 w-full rounded border border-slate-300 px-2 py-1.5 text-xs font-mono tabular-nums"
              />
            </label>
            <label className="block">
              <span className="text-[11px] font-semibold text-slate-600">Pivot Pin Ø (mm)</span>
              <input
                type="number"
                min={8}
                max={24}
                step={0.5}
                value={input.boltDiaMm}
                onChange={(e) => setField('boltDiaMm', Number(e.target.value) || 12.7)}
                className="mt-1 w-full rounded border border-slate-300 px-2 py-1.5 text-xs font-mono tabular-nums"
              />
            </label>
            <label className="block">
              <span className="text-[11px] font-semibold text-slate-600">Thread Engage (mm)</span>
              <input
                type="number"
                min={6}
                max={60}
                step={1}
                value={input.threadEngagementMm}
                onChange={(e) => setField('threadEngagementMm', Number(e.target.value) || 20)}
                className="mt-1 w-full rounded border border-slate-300 px-2 py-1.5 text-xs font-mono tabular-nums"
              />
            </label>
            <label className="block">
              <span className="text-[11px] font-semibold text-slate-600">Tube Alloy</span>
              <select
                value={input.material}
                onChange={(e) =>
                  setField('material', e.target.value as WishboneJigInput['material'])
                }
                className="mt-1 w-full rounded border border-slate-300 px-2 py-1.5 text-xs bg-white"
              >
                <option value="4130-chromoly">4130 Chromoly</option>
                <option value="t45-steel">T45 Carbon-Mn</option>
                <option value="cds-mild">CDS Mild Steel</option>
              </select>
            </label>
            <label className="block">
              <span className="text-[11px] font-semibold text-slate-600">Inner Clocking (°)</span>
              <input
                type="number"
                min={0}
                max={180}
                step={5}
                value={input.innerClockingDeg ?? 0}
                onChange={(e) => setField('innerClockingDeg', Number(e.target.value) || 0)}
                className="mt-1 w-full rounded border border-slate-300 px-2 py-1.5 text-xs font-mono tabular-nums"
                title="Inner chassis pivot axis clocking angle (0° horizontal)"
              />
            </label>
            <label className="block">
              <span className="text-[11px] font-semibold text-slate-600">Outer Cup Clocking (°)</span>
              <input
                type="number"
                min={0}
                max={180}
                step={5}
                value={input.outerEndClockingDeg ?? (outerType === 'rose-joint' ? 0 : 90)}
                onChange={(e) => setField('outerEndClockingDeg', Number(e.target.value) || 0)}
                className="mt-1 w-full rounded border border-slate-300 px-2 py-1.5 text-xs font-mono tabular-nums"
                title="Outer ball-joint cup or rod-end axis clocking angle relative to datum"
              />
            </label>
          </div>

          {/* Itemized Inner Hardware Deduction */}
          <div className="pt-2 border-t border-slate-200 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wide text-slate-700">
                Inner End Deductions
              </span>
              <span className="text-[11px] font-mono tabular-nums font-bold text-blue-700">
                -{fmtLen(result.innerTotalDeductMm, unit, 1, 2)}
              </span>
            </div>

            <label className="block">
              <span className="text-[11px] font-semibold text-slate-600">Rose-Joint / Bung Preset</span>
              <select
                value={input.hardwarePresetId ?? 'half-20'}
                onChange={(e) =>
                  applyHardwarePreset(e.target.value as WishboneHardwarePresetId)
                }
                className="mt-1 w-full rounded border border-slate-300 px-2 py-1.5 text-xs bg-white"
              >
                {WISHBONE_HARDWARE_PRESETS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.label}
                  </option>
                ))}
              </select>
            </label>

            <div className="grid grid-cols-2 gap-2">
              <label className="block">
                <span className="text-[10.5px] font-semibold text-slate-600">Rod-End Center (mm)</span>
                <input
                  type="number"
                  min={0}
                  max={80}
                  step={0.5}
                  value={innerRose}
                  onChange={(e) =>
                    updateInnerPart({ innerRoseJointCenterMm: Number(e.target.value) || 0 })
                  }
                  className="mt-0.5 w-full rounded border border-slate-300 px-2 py-1 text-xs font-mono tabular-nums"
                  title="Center of spherical eye to shank thread shoulder"
                />
              </label>
              <label className="block">
                <span className="text-[10.5px] font-semibold text-slate-600">Locknut / Jam Nut</span>
                <input
                  type="number"
                  min={0}
                  max={30}
                  step={0.5}
                  value={innerLock}
                  onChange={(e) =>
                    updateInnerPart({ innerLocknutMm: Number(e.target.value) || 0 })
                  }
                  className="mt-0.5 w-full rounded border border-slate-300 px-2 py-1 text-xs font-mono tabular-nums"
                />
              </label>
              <label className="block">
                <span className="text-[10.5px] font-semibold text-slate-600">Weld Bung Collar</span>
                <input
                  type="number"
                  min={0}
                  max={35}
                  step={0.5}
                  value={innerBung}
                  onChange={(e) =>
                    updateInnerPart({ innerWeldBungCollarMm: Number(e.target.value) || 0 })
                  }
                  className="mt-0.5 w-full rounded border border-slate-300 px-2 py-1 text-xs font-mono tabular-nums"
                />
              </label>
              <label className="block">
                <span className="text-[10.5px] font-semibold text-slate-600">Adjust Thread Gap</span>
                <input
                  type="number"
                  min={0}
                  max={25}
                  step={0.5}
                  value={innerAdj}
                  onChange={(e) =>
                    updateInnerPart({ innerThreadAdjustMm: Number(e.target.value) || 0 })
                  }
                  className="mt-0.5 w-full rounded border border-slate-300 px-2 py-1 text-xs font-mono tabular-nums"
                />
              </label>
            </div>
          </div>

          {/* Itemized Outer Hardware Deduction */}
          <div className="pt-2 border-t border-slate-200 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wide text-slate-700">
                Outer Joint Deduction
              </span>
              <span className="text-[11px] font-mono tabular-nums font-bold text-blue-700">
                -{fmtLen(result.outerTotalDeductMm, unit, 1, 2)}
              </span>
            </div>
            <select
              value={outerType}
              onChange={(e) => updateOuterType(e.target.value as WishboneOuterEndType)}
              className="w-full rounded border border-slate-300 px-2 py-1.5 text-xs bg-white"
            >
              <option value="spherical-cup">Welded Spherical Bearing Cup / Boss</option>
              <option value="rose-joint">Threaded Rose-Joint + Weld Bung</option>
              <option value="clevis-eye">Machined Ball-Joint / Clevis Housing</option>
            </select>
            {outerType === 'rose-joint' ? (
              <div className="grid grid-cols-2 gap-2">
                <label className="block">
                  <span className="text-[10.5px] font-semibold text-slate-600">Rod-End Center</span>
                  <input
                    type="number"
                    min={0}
                    max={80}
                    step={0.5}
                    value={outerCenter}
                    onChange={(e) =>
                      updateOuterPart({ outerJointCenterMm: Number(e.target.value) || 0 })
                    }
                    className="mt-0.5 w-full rounded border border-slate-300 px-2 py-1 text-xs font-mono tabular-nums"
                  />
                </label>
                <label className="block">
                  <span className="text-[10.5px] font-semibold text-slate-600">Locknut</span>
                  <input
                    type="number"
                    min={0}
                    max={30}
                    step={0.5}
                    value={outerLock}
                    onChange={(e) =>
                      updateOuterPart({ outerLocknutMm: Number(e.target.value) || 0 })
                    }
                    className="mt-0.5 w-full rounded border border-slate-300 px-2 py-1 text-xs font-mono tabular-nums"
                  />
                </label>
                <label className="block">
                  <span className="text-[10.5px] font-semibold text-slate-600">Weld Bung Collar</span>
                  <input
                    type="number"
                    min={0}
                    max={35}
                    step={0.5}
                    value={outerBung}
                    onChange={(e) =>
                      updateOuterPart({ outerWeldBungCollarMm: Number(e.target.value) || 0 })
                    }
                    className="mt-0.5 w-full rounded border border-slate-300 px-2 py-1 text-xs font-mono tabular-nums"
                  />
                </label>
                <label className="block">
                  <span className="text-[10.5px] font-semibold text-slate-600">Adjust Gap</span>
                  <input
                    type="number"
                    min={0}
                    max={25}
                    step={0.5}
                    value={outerAdj}
                    onChange={(e) =>
                      updateOuterPart({ outerThreadAdjustMm: Number(e.target.value) || 0 })
                    }
                    className="mt-0.5 w-full rounded border border-slate-300 px-2 py-1 text-xs font-mono tabular-nums"
                  />
                </label>
              </div>
            ) : (
              <label className="block">
                <span className="text-[10.5px] font-semibold text-slate-600">
                  Cup Center-to-Weld-Face Radius (mm)
                </span>
                <input
                  type="number"
                  min={0}
                  max={90}
                  step={0.5}
                  value={outerCenter}
                  onChange={(e) =>
                    updateOuterPart({ outerJointCenterMm: Number(e.target.value) || 0 })
                  }
                  className="mt-0.5 w-full rounded border border-slate-300 px-2 py-1 text-xs font-mono tabular-nums"
                />
              </label>
            )}
          </div>

          <div className="pt-2 border-t border-slate-100 space-y-2">
            <button
              type="button"
              onClick={() => exportWishboneJigDXF(input, result, unit)}
              className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-md cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Download 1:1 Jig Board DXF
            </button>
            <div className="grid grid-cols-3 gap-1.5">
              <button
                type="button"
                onClick={() => exportWishboneJigPDF(input, result, unit, '1to1')}
                className="inline-flex items-center justify-center gap-1 px-2 py-1.5 text-[11px] font-semibold text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-300 rounded-md cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                1:1 Jig PDF
              </button>
              <button
                type="button"
                onClick={() => exportWishboneJigPDF(input, result, unit, 'fit-page')}
                className="inline-flex items-center justify-center gap-1 px-2 py-1.5 text-[11px] font-semibold text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-300 rounded-md cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                Fit Page PDF
              </button>
              <button
                type="button"
                onClick={() => exportWishboneShopTicketPDF(input, result, unit)}
                className="inline-flex items-center justify-center gap-1 px-2 py-1.5 text-[11px] font-semibold text-amber-800 bg-amber-50 hover:bg-amber-100 border border-amber-300 rounded-md cursor-pointer"
                title="Download 1-page Shop Cut Ticket PDF with saw cuts, deductions & notcher angles"
              >
                <Printer className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                Cut Ticket PDF
              </button>
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() =>
                  downloadCadScriptArtifact(
                    generateWishboneJigCadQueryScript({
                      jigName: input.mode,
                      materialGrade: 'EN 10025-2 S275JR',
                      boardThicknessMm: 10.0,
                      innerPivotSpanMm: input.innerPivotSpreadMm,
                      armReachMm: input.armReachLengthMm,
                      ballJointOffsetXMm: input.apexOffsetMm,
                      pivotBoltDiaMm: input.boltDiaMm,
                      outerPinDiaMm: input.boltDiaMm,
                    })
                  )
                }
                className="inline-flex items-center justify-center gap-1 px-2 py-1.5 text-[11px] font-semibold text-indigo-800 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 rounded-md cursor-pointer"
              >
                CadQuery .py
              </button>
              <button
                type="button"
                onClick={() =>
                  downloadCadScriptArtifact(
                    generateWishboneJigOpenScadScript({
                      jigName: input.mode,
                      materialGrade: 'EN 10025-2 S275JR',
                      boardThicknessMm: 10.0,
                      innerPivotSpanMm: input.innerPivotSpreadMm,
                      armReachMm: input.armReachLengthMm,
                      ballJointOffsetXMm: input.apexOffsetMm,
                      pivotBoltDiaMm: input.boltDiaMm,
                      outerPinDiaMm: input.boltDiaMm,
                    })
                  )
                }
                className="inline-flex items-center justify-center gap-1 px-2 py-1.5 text-[11px] font-semibold text-teal-800 bg-teal-50 hover:bg-teal-100 border border-teal-200 rounded-md cursor-pointer"
              >
                OpenSCAD .scad
              </button>
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => exportWishboneJigStepIges(input, result, unit, 'step')}
                className="inline-flex items-center justify-center gap-1 px-2 py-1.5 text-[11px] font-semibold text-teal-800 bg-teal-50 hover:bg-teal-100 border border-teal-200 rounded-md cursor-pointer"
                title="Export ISO 10303-21 STEP AP214 3D jig assembly (baseplate, pins & cut tubes)"
              >
                <FileCode2 className="w-3.5 h-3.5 text-teal-700 shrink-0" />
                3D Jig STEP
              </button>
              <button
                type="button"
                onClick={() => exportWishboneJigStepIges(input, result, unit, 'iges')}
                className="inline-flex items-center justify-center gap-1 px-2 py-1.5 text-[11px] font-semibold text-cyan-800 bg-cyan-50 hover:bg-cyan-100 border border-cyan-200 rounded-md cursor-pointer"
                title="Export IGES 5.3 3D jig assembly (.igs)"
              >
                <FileCode2 className="w-3.5 h-3.5 text-cyan-700 shrink-0" />
                3D Jig IGES
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  const cuts = isAArm
                    ? [
                        { label: 'Wishbone Front Leg', lengthMm: result.frontLegCutLenMm, qty: 2 },
                        { label: 'Wishbone Rear Leg', lengthMm: result.rearLegCutLenMm, qty: 2 },
                      ]
                    : [{ label: '4-Link / Panhard Tube', lengthMm: result.frontLegCutLenMm, qty: 2 }];
                  pushTubeCutsToStockOptimizer(cuts, {
                    tubeOdMm: input.tubeOdMm,
                    tubeWallMm: input.tubeWallMm,
                    materialName:
                      input.material === '4130-chromoly'
                        ? '4130 Chromoly Round Tube'
                        : input.material === 't45-steel'
                        ? 'T45 Carbon-Mn Tube'
                        : 'CDS Seamless Steel Tube',
                  });
                  setBridgeStatus('stock');
                  setTimeout(() => setBridgeStatus('idle'), 2200);
                }}
                className="inline-flex items-center justify-center gap-1 px-2 py-1.5 text-[11px] font-semibold text-blue-800 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-md cursor-pointer"
                title="Push pair of arm/link cut lengths directly to Ref 26 1D Tube Stock Optimizer"
              >
                <Scissors className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                {bridgeStatus === 'stock' ? 'Pushed to Stock!' : 'Push to Stock Cuts'}
              </button>
              <button
                type="button"
                onClick={() => {
                  const bungQty = isAArm ? 4 : 4;
                  const outerCupQty = outerType === 'rose-joint' ? 0 : 2;
                  const totalLenM = Number(((result.totalTubeLengthMm * 2) / 1000).toFixed(2));
                  pushQuoteItemsToEstimator([
                    {
                      category: 'tube-stock',
                      description: `${input.tubeOdMm}×${input.tubeWallMm}mm ${input.material} (Pair ${isAArm ? 'A-Arms' : 'Links'}, ${totalLenM}m net)`,
                      qty: 1,
                      unitLabel: 'lot',
                      unitCost: Math.max(35, Math.round(totalLenM * 26)),
                      unitWeightKg: Number((result.estimatedArmMassKg * 2).toFixed(2)),
                    },
                    {
                      category: 'hardware-an',
                      description: `Pair ${isAArm ? 'Wishbone' : 'Link'} Rod Ends, Jam Nuts & Weld Bungs (${input.boltDiaMm}mm bore)`,
                      qty: bungQty + outerCupQty,
                      unitLabel: 'sets',
                      unitCost: 28,
                      unitWeightKg: 0.22,
                    },
                  ]);
                  setBridgeStatus('quote');
                  setTimeout(() => setBridgeStatus('idle'), 2200);
                }}
                className="inline-flex items-center justify-center gap-1 px-2 py-1.5 text-[11px] font-semibold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-md cursor-pointer"
                title="Add pair of arms + rod-end/bung hardware to Ref 30 Job Quote BOM"
              >
                <FilePlus2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                {bridgeStatus === 'quote' ? 'Added to Quote!' : 'Add Pair to Quote'}
              </button>
            </div>
          </div>
        </div>

        <div className="lg:col-span-8 space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="bg-white border border-slate-200 rounded-lg p-3">
              <div className="text-[10.5px] font-bold uppercase text-slate-500">
                {isAArm ? 'Front Leg Tube Cut' : 'Tube Cut Length'}
              </div>
              <div className="text-lg font-bold font-mono tabular-nums text-blue-700 mt-0.5">
                {fmtLen(result.frontLegCutLenMm, unit, 1, 2)}
              </div>
              <div className="text-[11px] font-mono tabular-nums text-slate-500">
                Pin C-to-C: {fmtLen(result.frontLegCenterLenMm, unit, 1, 2)}
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-lg p-3">
              <div className="text-[10.5px] font-bold uppercase text-slate-500">
                {isAArm ? 'Rear Leg Tube Cut' : 'Total Hardware Deduct'}
              </div>
              <div className="text-lg font-bold font-mono tabular-nums text-slate-900 mt-0.5">
                {isAArm
                  ? fmtLen(result.rearLegCutLenMm, unit, 1, 2)
                  : fmtLen(result.innerTotalDeductMm + result.outerTotalDeductMm, unit, 1, 2)}
              </div>
              <div className="text-[11px] font-mono tabular-nums text-slate-500">
                {isAArm
                  ? `Pin C-to-C: ${fmtLen(result.rearLegCenterLenMm, unit, 1, 2)}`
                  : `${fmtLen(result.innerTotalDeductMm, unit, 1, 2)} + ${fmtLen(result.outerTotalDeductMm, unit, 1, 2)}`}
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-lg p-3">
              <div className="text-[10.5px] font-bold uppercase text-slate-500">
                {isAArm ? 'Apex Angle & Miter' : 'Thread Engagement'}
              </div>
              <div className="text-lg font-bold font-mono tabular-nums text-slate-900 mt-0.5">
                {isAArm ? `${result.apexIncludedAngleDeg}°` : `${input.threadEngagementMm} mm`}
              </div>
              <div className="text-[11px] font-mono tabular-nums text-slate-500">
                {isAArm
                  ? `Apex miter: ${result.apexMiterCutDeg}° · In ${result.frontInnerAngleDeg}°/${result.rearInnerAngleDeg}°`
                  : `Min ≥ ${result.recommendedMinThreadEngagementMm} mm`}
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-lg p-3">
              <div className="text-[10.5px] font-bold uppercase text-slate-500">
                Clocking &amp; Notcher
              </div>
              <div className="text-lg font-bold font-mono tabular-nums text-amber-700 mt-0.5">
                {result.outerCupMiterDeg}° / {result.endToEndTwistDeg}°
              </div>
              <div className="text-[11px] font-mono tabular-nums text-slate-500">
                Wt {fmtMass(result.estimatedArmMassKg, unit, 2)} · Net {fmtLen(result.totalTubeLengthMm, unit, 0, 1)}
              </div>
            </div>
          </div>

          <div
            className={`rounded-lg border p-3 flex items-start gap-2.5 text-xs ${
              result.threadEngagementOk
                ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                : 'bg-amber-50 border-amber-300 text-amber-950'
            }`}
          >
            {result.threadEngagementOk ? (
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

          {/* 2D Jig Board SVG showing pin coordinates, hardware gap zones & cut tube */}
          <div className="bg-white border border-slate-200 rounded-lg p-3 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
              <span className="font-bold text-slate-800">
                1:1 Jig Board Pin Coordinates &amp; Cut-Tube Fitment Preview
              </span>
              <span className="font-mono tabular-nums">
                Solid Blue = Cut Tube · Dashed = Rod-End / Bung / Cup Gap · Red = Jig Pins
              </span>
            </div>
            <svg
              viewBox={`0 0 ${svgW} ${svgH}`}
              className="w-full h-auto bg-slate-50 rounded border border-slate-200"
            >
              {/* Inner axis datum */}
              {isAArm && (
                <line
                  x1={tx(result.pinA.x)}
                  y1={ty(result.pinA.y)}
                  x2={tx(result.pinB.x)}
                  y2={ty(result.pinB.y)}
                  stroke="#94a3b8"
                  strokeWidth="1.5"
                  strokeDasharray="5 3"
                />
              )}

              {/* Full pin-to-pin centerlines (hardware deduction zones visible beyond cut tube) */}
              <line
                x1={tx(result.pinA.x)}
                y1={ty(result.pinA.y)}
                x2={tx(result.pinApex.x)}
                y2={ty(result.pinApex.y)}
                stroke="#64748b"
                strokeWidth="1.4"
                strokeDasharray="4 3"
              />
              {isAArm && (
                <line
                  x1={tx(result.pinB.x)}
                  y1={ty(result.pinB.y)}
                  x2={tx(result.pinApex.x)}
                  y2={ty(result.pinApex.y)}
                  stroke="#64748b"
                  strokeWidth="1.4"
                  strokeDasharray="4 3"
                />
              )}

              {/* Actual cut tube bodies between deducted weld faces */}
              <line
                x1={tx(result.frontTubeStart.x)}
                y1={ty(result.frontTubeStart.y)}
                x2={tx(result.frontTubeEnd.x)}
                y2={ty(result.frontTubeEnd.y)}
                stroke="#2563eb"
                strokeWidth={Math.max(7, input.tubeOdMm * sc)}
                strokeLinecap="butt"
                opacity="0.35"
              />
              <line
                x1={tx(result.frontTubeStart.x)}
                y1={ty(result.frontTubeStart.y)}
                x2={tx(result.frontTubeEnd.x)}
                y2={ty(result.frontTubeEnd.y)}
                stroke="#1e3a8a"
                strokeWidth="1.8"
              />
              {isAArm && (
                <>
                  <line
                    x1={tx(result.rearTubeStart.x)}
                    y1={ty(result.rearTubeStart.y)}
                    x2={tx(result.rearTubeEnd.x)}
                    y2={ty(result.rearTubeEnd.y)}
                    stroke="#2563eb"
                    strokeWidth={Math.max(7, input.tubeOdMm * sc)}
                    strokeLinecap="butt"
                    opacity="0.35"
                  />
                  <line
                    x1={tx(result.rearTubeStart.x)}
                    y1={ty(result.rearTubeStart.y)}
                    x2={tx(result.rearTubeEnd.x)}
                    y2={ty(result.rearTubeEnd.y)}
                    stroke="#1e3a8a"
                    strokeWidth="1.8"
                  />
                </>
              )}

              {/* Weld-face cut markers */}
              {[
                result.frontTubeStart,
                result.frontTubeEnd,
                ...(isAArm ? [result.rearTubeStart, result.rearTubeEnd] : []),
              ].map((pt, idx) => (
                <circle key={`wf_${idx}`} cx={tx(pt.x)} cy={ty(pt.y)} r={3} fill="#1d4ed8" />
              ))}

              {/* Jig Pin Targets */}
              {[
                { label: `PIN A (${result.pinA.x}, 0)`, p: result.pinA },
                ...(isAArm ? [{ label: `PIN B (${result.pinB.x}, 0)`, p: result.pinB }] : []),
                {
                  label: `${isAArm ? 'APEX' : 'OUTER'} (${result.pinApex.x}, ${result.pinApex.y})`,
                  p: result.pinApex,
                },
              ].map((item, idx) => (
                <g key={idx}>
                  <circle
                    cx={tx(item.p.x)}
                    cy={ty(item.p.y)}
                    r={7}
                    fill="#ffffff"
                    stroke="#dc2626"
                    strokeWidth="2"
                  />
                  <circle cx={tx(item.p.x)} cy={ty(item.p.y)} r={2} fill="#dc2626" />
                  <text
                    x={tx(item.p.x)}
                    y={ty(item.p.y) + (item.p.y === 0 ? 22 : -14)}
                    textAnchor="middle"
                    className="fill-slate-800 text-[10.5px] font-mono font-bold"
                  >
                    {item.label}
                  </text>
                </g>
              ))}
            </svg>
          </div>
        </div>
      </div>
    </div>
  );
};
