import React, { useMemo } from 'react';
import {
  AlertTriangle,
  Box,
  CheckCircle2,
  Download,
  Flame,
  Layers,
  MoveHorizontal,
  Wrench,
} from 'lucide-react';
import { UnitSystem } from '../types/engineering';
import { fmtLen } from '../utils/engineeringRefMath';
import { fmtMass } from '../utils/raceRallyRefMath';
import {
  calculateCustomFuelTank,
  calculateHardlineFlare,
  calculateLouvreLayout,
  calculatePlasmaOxyCutting,
  calculateWheelTubSweeper,
  CustomFuelTankInput,
  FuelFluidType,
  FuelTankShape,
  HardlineFlareInput,
  HardlineFlareType,
  HardlineMaterialId,
  HardlineTubeSizeId,
  LouvreLayoutInput,
  LouvreSheetAlloy,
  PlasmaOxyInput,
  ThermalCutMaterial,
  ThermalCutProcess,
  ThermalCutQuality,
  WheelTubSweeperInput,
} from '../utils/customWorkshopMathB';
import {
  exportFuelTankPanelsDXF,
  exportLouvreLayoutDXF,
} from '../utils/customWorkshopExporters';

// ============================================================================
// REF 39: BONNET / FENDER LOUVRE LAYOUT & PUNCH GUIDE
// ============================================================================

export const LouvreLayoutPanel: React.FC<{
  unit: UnitSystem;
  input: LouvreLayoutInput;
  onChange: (next: LouvreLayoutInput) => void;
}> = ({ unit, input, onChange }) => {
  const res = useMemo(() => calculateLouvreLayout(input), [input]);
  const set = <K extends keyof LouvreLayoutInput>(k: K, v: LouvreLayoutInput[K]) =>
    onChange({ ...input, [k]: v });

  // Scale SVG panel preview cleanly inside 560×260
  const pad = 22;
  const maxW = 516;
  const maxH = 216;
  const scale = Math.min(
    maxW / Math.max(100, input.panelZoneWidthMm),
    maxH / Math.max(100, input.panelZoneLengthMm)
  );
  const drawW = input.panelZoneWidthMm * scale;
  const drawH = input.panelZoneLengthMm * scale;
  const ox = (560 - drawW) / 2;
  const oy = (260 - drawH) / 2;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
      <div className="lg:col-span-5 bg-white border border-slate-200 rounded-lg p-4 space-y-3.5">
        <div className="flex items-center justify-between border-b border-slate-100 pb-2">
          <div className="flex items-center gap-2">
            <Layers className="w-4 h-4 text-blue-600" />
            <h2 className="text-sm font-bold text-slate-900">Bonnet / Fender Louvre Pattern</h2>
          </div>
          <button
            type="button"
            onClick={() => exportLouvreLayoutDXF(input, unit)}
            className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded cursor-pointer"
          >
            <Download className="w-3 h-3" />
            1:1 Punch DXF
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <label className="block">
            <span className="text-[11px] font-semibold text-slate-600">Panel Zone Width (mm)</span>
            <input type="number" value={input.panelZoneWidthMm} onChange={(e) => set('panelZoneWidthMm', Number(e.target.value) || 300)} className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5 text-xs font-mono" />
          </label>
          <label className="block">
            <span className="text-[11px] font-semibold text-slate-600">Panel Zone Length (mm)</span>
            <input type="number" value={input.panelZoneLengthMm} onChange={(e) => set('panelZoneLengthMm', Number(e.target.value) || 350)} className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5 text-xs font-mono" />
          </label>
          <label className="block">
            <span className="text-[11px] font-semibold text-slate-600">Louvre Die Width (mm)</span>
            <input type="number" step={0.2} value={input.louvreWidthMm} onChange={(e) => set('louvreWidthMm', Number(e.target.value) || 76.2)} className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5 text-xs font-mono" />
          </label>
          <label className="block">
            <span className="text-[11px] font-semibold text-slate-600">Dome Depth / Rise (mm)</span>
            <div className="grid grid-cols-2 gap-1 mt-1">
              <input type="number" value={input.louvreDepthMm} onChange={(e) => set('louvreDepthMm', Number(e.target.value) || 22)} className="w-full rounded border border-slate-300 px-2 py-1.5 text-xs font-mono" title="Dome depth (mm)" />
              <input type="number" step={0.5} value={input.louvreMouthHeightMm} onChange={(e) => set('louvreMouthHeightMm', Number(e.target.value) || 8.5)} className="w-full rounded border border-slate-300 px-2 py-1.5 text-xs font-mono" title="Open mouth height (mm)" />
            </div>
          </label>
          <label className="block">
            <span className="text-[11px] font-semibold text-slate-600">Columns</span>
            <input type="number" min={1} max={10} value={input.columns} onChange={(e) => set('columns', Number(e.target.value) || 1)} className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5 text-xs font-mono" />
          </label>
          <label className="block">
            <span className="text-[11px] font-semibold text-slate-600">Rows per Column</span>
            <input type="number" min={1} max={30} value={input.rowsPerColumn} onChange={(e) => set('rowsPerColumn', Number(e.target.value) || 1)} className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5 text-xs font-mono" />
          </label>
          <label className="block">
            <span className="text-[11px] font-semibold text-slate-600">Row Pitch (mm)</span>
            <input type="number" value={input.rowPitchMm} onChange={(e) => set('rowPitchMm', Number(e.target.value) || 38)} className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5 text-xs font-mono" />
          </label>
          <label className="block">
            <span className="text-[11px] font-semibold text-slate-600">Column Gap (mm)</span>
            <input type="number" value={input.columnGapMm} onChange={(e) => set('columnGapMm', Number(e.target.value) || 30)} className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5 text-xs font-mono" />
          </label>
          <label className="block">
            <span className="text-[11px] font-semibold text-slate-600">Brick Stagger (%)</span>
            <input type="number" min={0} max={50} step={10} value={input.staggerPct} onChange={(e) => set('staggerPct', Number(e.target.value) || 0)} className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5 text-xs font-mono" />
          </label>
          <label className="block">
            <span className="text-[11px] font-semibold text-slate-600">Bonnet Taper Fan (°)</span>
            <input type="number" min={-12} max={12} step={0.5} value={input.taperAngleDeg} onChange={(e) => set('taperAngleDeg', Number(e.target.value) || 0)} className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5 text-xs font-mono" />
          </label>
          <label className="block">
            <span className="text-[11px] font-semibold text-slate-600">Sheet Thickness (mm)</span>
            <input type="number" step={0.1} value={input.sheetThicknessMm} onChange={(e) => set('sheetThicknessMm', Number(e.target.value) || 1.2)} className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5 text-xs font-mono" />
          </label>
          <label className="block">
            <span className="text-[11px] font-semibold text-slate-600">Sheet Alloy</span>
            <select value={input.sheetAlloy} onChange={(e) => set('sheetAlloy', e.target.value as LouvreSheetAlloy)} className="mt-1 w-full rounded border border-slate-300 px-2 py-1.5 text-xs bg-white">
              <option value="mild-steel">Mild Steel (CR4 / 1008)</option>
              <option value="aluminum-3003">Aluminum 3003-H14</option>
              <option value="aluminum-5052">Aluminum 5052-H32</option>
              <option value="stainless-304">304 Stainless Steel</option>
            </select>
          </label>
        </div>
      </div>

      <div className="lg:col-span-7 space-y-4">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          <div className="bg-white border border-slate-200 rounded-lg p-3">
            <div className="text-[10.5px] font-bold uppercase text-slate-500">Total Louvres</div>
            <div className="text-lg font-bold font-mono text-blue-700 mt-0.5">{res.totalLouvres}</div>
            <div className="text-[11px] text-slate-500">{input.columns} cols × {input.rowsPerColumn} rows</div>
          </div>
          <div className="bg-white border border-slate-200 rounded-lg p-3">
            <div className="text-[10.5px] font-bold uppercase text-slate-500">Free Vent Area</div>
            <div className="text-lg font-bold font-mono text-emerald-700 mt-0.5">{res.totalVentAreaCm2.toFixed(0)} cm²</div>
            <div className="text-[11px] text-slate-500">{res.totalVentAreaIn2.toFixed(1)} in² ({res.openAreaPct.toFixed(1)}%)</div>
          </div>
          <div className="bg-white border border-slate-200 rounded-lg p-3">
            <div className="text-[10.5px] font-bold uppercase text-slate-500">Flat Web / Margins</div>
            <div className={`text-lg font-bold font-mono mt-0.5 ${res.flatWebBetweenRowsMm >= 12 && res.fitsPanel ? 'text-slate-900' : 'text-rose-700'}`}>
              {fmtLen(res.flatWebBetweenRowsMm, unit, 1, 2)}
            </div>
            <div className="text-[11px] text-slate-500">Side {fmtLen(res.sideMarginMm, unit, 0, 1)} · End {fmtLen(res.endMarginMm, unit, 0, 1)}</div>
          </div>
          <div className="bg-white border border-slate-200 rounded-lg p-3">
            <div className="text-[10.5px] font-bold uppercase text-slate-500">Punch Force</div>
            <div className="text-lg font-bold font-mono text-amber-700 mt-0.5">{res.pressForceUsTons.toFixed(1)} T</div>
            <div className="text-[11px] text-slate-500">{res.pressForceKn.toFixed(1)} kN / stroke</div>
          </div>
        </div>

        {/* Visual Bonnet Louvre Punch Template Preview */}
        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-xs font-bold uppercase tracking-wide text-slate-700">
              Bonnet / Panel Punch Center-Mark Layout
            </h3>
            <span className="text-[11px] font-mono text-slate-500">
              Zone {fmtLen(input.panelZoneWidthMm, unit, 0, 1)} × {fmtLen(input.panelZoneLengthMm, unit, 0, 1)}
            </span>
          </div>
          <svg viewBox="0 0 560 260" className="w-full h-56 bg-slate-50 rounded border border-slate-200">
            <rect x={ox} y={oy} width={drawW} height={drawH} fill="#ffffff" stroke="#334155" strokeWidth={1.6} />
            {res.points.map((pt) => {
              const px = ox + pt.cxMm * scale;
              const py = oy + pt.cyMm * scale;
              const rw = input.louvreWidthMm * scale;
              const rh = input.louvreDepthMm * scale;
              return (
                <g key={pt.index} transform={`translate(${px}, ${py}) rotate(${pt.angleDeg})`}>
                  <rect
                    x={-rw / 2}
                    y={-rh / 2}
                    width={rw}
                    height={rh}
                    rx={Math.min(4, rh * 0.35)}
                    fill="#dbeafe"
                    stroke="#1d4ed8"
                    strokeWidth={1.1}
                  />
                  <line x1={-rw * 0.42} y1={rh * 0.48} x2={rw * 0.42} y2={rh * 0.48} stroke="#0f172a" strokeWidth={1.6} />
                  <circle cx={0} cy={0} r={1.3} fill="#dc2626" />
                </g>
              );
            })}
            <text x={pad} y={15} fontSize={9.5} fontFamily="monospace" fill="#475569">
              FRONT OF PANEL ↑ · Dark line = sheared open exhaust mouth · Red dot = center-punch mark
            </text>
          </svg>
        </div>

        {res.warnings.length > 0 && (
          <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 space-y-1.5">
            {res.warnings.map((w, idx) => (
              <div key={idx} className="flex items-start gap-2 text-xs text-amber-900">
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <span>{w}</span>
              </div>
            ))}
          </div>
        )}

        <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 space-y-1">
          {res.notes.map((n, idx) => (
            <div key={idx} className="flex items-start gap-2 text-xs text-slate-700">
              <CheckCircle2 className="w-3.5 h-3.5 text-blue-600 shrink-0 mt-0.5" />
              <span>{n}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// REF 40: CUSTOM ALLOY FUEL TANK / BOOT-FLOOR CELL DESIGNER
// ============================================================================

export const CustomFuelTankPanel: React.FC<{
  unit: UnitSystem;
  input: CustomFuelTankInput;
  onChange: (next: CustomFuelTankInput) => void;
}> = ({ unit, input, onChange }) => {
  const res = useMemo(() => calculateCustomFuelTank(input), [input]);
  const set = <K extends keyof CustomFuelTankInput>(k: K, v: CustomFuelTankInput[K]) =>
    onChange({ ...input, [k]: v });

  const hMax = Math.max(input.frontHeightMm, input.shape === 'sloped-boot' ? input.rearHeightMm : input.frontHeightMm);
  const fH = (input.frontHeightMm / Math.max(100, hMax)) * 96;
  const rH = ((input.shape === 'sloped-boot' ? input.rearHeightMm : input.frontHeightMm) / Math.max(100, hMax)) * 96;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
      <div className="lg:col-span-5 bg-white border border-slate-200 rounded-lg p-4 space-y-3.5">
        <div className="flex items-center justify-between border-b border-slate-100 pb-2">
          <div className="flex items-center gap-2">
            <Box className="w-4 h-4 text-blue-600" />
            <h2 className="text-sm font-bold text-slate-900">Alloy Fuel Tank / Boot Cell Inputs</h2>
          </div>
          <button
            type="button"
            onClick={() => exportFuelTankPanelsDXF(input, unit)}
            className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded cursor-pointer"
          >
            <Download className="w-3 h-3" />
            Flat Panels DXF
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <label className="block">
            <span className="text-[11px] font-semibold text-slate-600">Tank Geometry</span>
            <select value={input.shape} onChange={(e) => set('shape', e.target.value as FuelTankShape)} className="mt-1 w-full rounded border border-slate-300 px-2 py-1.5 text-xs bg-white">
              <option value="sloped-boot">Sloped Boot / Trunk Profile</option>
              <option value="rectangular">Rectangular FIA Cell Box</option>
            </select>
          </label>
          <label className="block">
            <span className="text-[11px] font-semibold text-slate-600">Fuel Type</span>
            <select value={input.fuelType} onChange={(e) => set('fuelType', e.target.value as FuelFluidType)} className="mt-1 w-full rounded border border-slate-300 px-2 py-1.5 text-xs bg-white">
              <option value="gasoline">Petrol / Race Gas (0.745 kg/L)</option>
              <option value="e85">E85 Ethanol (0.785 kg/L)</option>
              <option value="diesel">Diesel (0.835 kg/L)</option>
            </select>
          </label>
          <label className="block">
            <span className="text-[11px] font-semibold text-slate-600">Width L–R (mm)</span>
            <input type="number" value={input.widthMm} onChange={(e) => set('widthMm', Number(e.target.value) || 500)} className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5 text-xs font-mono" />
          </label>
          <label className="block">
            <span className="text-[11px] font-semibold text-slate-600">Depth F–R (mm)</span>
            <input type="number" value={input.depthMm} onChange={(e) => set('depthMm', Number(e.target.value) || 300)} className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5 text-xs font-mono" />
          </label>
          <label className="block">
            <span className="text-[11px] font-semibold text-slate-600">Front Height (mm)</span>
            <input type="number" value={input.frontHeightMm} onChange={(e) => set('frontHeightMm', Number(e.target.value) || 240)} className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5 text-xs font-mono" />
          </label>
          <label className="block">
            <span className="text-[11px] font-semibold text-slate-600">Rear Height (mm)</span>
            <input
              type="number"
              disabled={input.shape === 'rectangular'}
              value={input.shape === 'rectangular' ? input.frontHeightMm : input.rearHeightMm}
              onChange={(e) => set('rearHeightMm', Number(e.target.value) || 200)}
              className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5 text-xs font-mono disabled:bg-slate-100"
            />
          </label>
          <label className="block">
            <span className="text-[11px] font-semibold text-slate-600">5052 Alloy Wall (mm)</span>
            <input type="number" step={0.5} value={input.wallThicknessMm} onChange={(e) => set('wallThicknessMm', Number(e.target.value) || 2.5)} className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5 text-xs font-mono" />
          </label>
          <label className="block">
            <span className="text-[11px] font-semibold text-slate-600">Usable Fill (%)</span>
            <input type="number" min={75} max={98} value={input.usablePct} onChange={(e) => set('usablePct', Number(e.target.value) || 94)} className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5 text-xs font-mono" />
          </label>
          <label className="block">
            <span className="text-[11px] font-semibold text-slate-600">Widthwise Baffles</span>
            <input type="number" min={0} max={6} value={input.bafflesWidthwise} onChange={(e) => set('bafflesWidthwise', Number(e.target.value) || 0)} className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5 text-xs font-mono" />
          </label>
          <label className="block">
            <span className="text-[11px] font-semibold text-slate-600">Depthwise Baffles</span>
            <input type="number" min={0} max={4} value={input.bafflesDepthwise} onChange={(e) => set('bafflesDepthwise', Number(e.target.value) || 0)} className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5 text-xs font-mono" />
          </label>
        </div>

        <div className="flex flex-wrap gap-4 pt-1">
          <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
            <input type="checkbox" checked={input.hasSumpCollector} onChange={(e) => set('hasSumpCollector', e.target.checked)} className="rounded" />
            Internal Trap-Door Sump Box
          </label>
          <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
            <input type="checkbox" checked={input.hasAntiSloshFoam} onChange={(e) => set('hasAntiSloshFoam', e.target.checked)} className="rounded" />
            FIA Anti-Slosh Foam (-3% vol)
          </label>
        </div>
      </div>

      <div className="lg:col-span-7 space-y-4">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          <div className="bg-white border border-slate-200 rounded-lg p-3">
            <div className="text-[10.5px] font-bold uppercase text-slate-500">Usable Capacity</div>
            <div className="text-lg font-bold font-mono text-blue-700 mt-0.5">{res.netUsableVolumeL.toFixed(1)} L</div>
            <div className="text-[11px] text-slate-500">{res.netUsableUkGal.toFixed(1)} UK / {res.netUsableUsGal.toFixed(1)} US gal</div>
          </div>
          <div className="bg-white border border-slate-200 rounded-lg p-3">
            <div className="text-[10.5px] font-bold uppercase text-slate-500">Dry / Wet Mass</div>
            <div className="text-lg font-bold font-mono text-slate-900 mt-0.5">{fmtMass(res.wetTotalMassKg, unit, 1)}</div>
            <div className="text-[11px] text-slate-500">Empty {fmtMass(res.dryTankMassKg, unit, 1)}</div>
          </div>
          <div className="bg-white border border-slate-200 rounded-lg p-3">
            <div className="text-[10.5px] font-bold uppercase text-slate-500">Max Panel Span</div>
            <div className={`text-lg font-bold font-mono mt-0.5 ${res.maxUnsupportedSpanMm <= 320 ? 'text-emerald-700' : 'text-amber-700'}`}>
              {fmtLen(res.maxUnsupportedSpanMm, unit, 0, 1)}
            </div>
            <div className="text-[11px] text-slate-500">Limit ≤ 320 mm @ 2.5 mm</div>
          </div>
          <div className="bg-white border border-slate-200 rounded-lg p-3">
            <div className="text-[10.5px] font-bold uppercase text-slate-500">Total TIG Seam</div>
            <div className="text-lg font-bold font-mono text-amber-700 mt-0.5">{res.totalWeldSeamM.toFixed(1)} m</div>
            <div className="text-[11px] text-slate-500">Sheet {res.totalSheetAreaM2.toFixed(2)} m²</div>
          </div>
        </div>

        {/* Side & Plan Baffle Schematic */}
        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <h3 className="text-xs font-bold uppercase tracking-wide text-slate-700 mb-2">
            Tank Side Profile &amp; Internal Baffle Grid
          </h3>
          <svg viewBox="0 0 600 150" className="w-full h-36 bg-slate-50 rounded border border-slate-200">
            {/* Left: Side elevation */}
            <text x={24} y={18} fontSize={9.5} fontWeight={700} fill="#334155">SIDE PROFILE</text>
            <polygon
              points={`36,${126 - fH} 196,${126 - rH} 196,126 36,126`}
              fill="#dbeafe"
              stroke="#1d4ed8"
              strokeWidth={1.8}
            />
            {input.hasSumpCollector && (
              <rect x={92} y={102} width={48} height={24} fill="#fed7aa" stroke="#ea580c" strokeWidth={1.3} strokeDasharray="3,2" />
            )}
            <text x={40} y={142} fontSize={9} fontFamily="monospace" fill="#475569">
              Hf {input.frontHeightMm} → Hr {input.shape === 'sloped-boot' ? input.rearHeightMm : input.frontHeightMm} mm
            </text>

            {/* Right: Top Plan View with baffles */}
            <text x={256} y={18} fontSize={9.5} fontWeight={700} fill="#334155">TOP PLAN &amp; SLOSH BAFFLES</text>
            <rect x={256} y={28} width={310} height={98} fill="#f1f5f9" stroke="#0f172a" strokeWidth={1.8} />
            {Array.from({ length: input.bafflesWidthwise }).map((_, idx) => {
              const bx = 256 + ((idx + 1) / (input.bafflesWidthwise + 1)) * 310;
              return (
                <line key={`bw-${idx}`} x1={bx} y1={28} x2={bx} y2={126} stroke="#2563eb" strokeWidth={2} strokeDasharray="6,3" />
              );
            })}
            {Array.from({ length: input.bafflesDepthwise }).map((_, idx) => {
              const by = 28 + ((idx + 1) / (input.bafflesDepthwise + 1)) * 98;
              return (
                <line key={`bd-${idx}`} x1={256} y1={by} x2={566} y2={by} stroke="#0d9488" strokeWidth={2} strokeDasharray="6,3" />
              );
            })}
            {input.hasSumpCollector && (
              <rect x={392} y={62} width={38} height={30} fill="#fed7aa" stroke="#ea580c" strokeWidth={1.4} />
            )}
            <text x={256} y={142} fontSize={9} fontFamily="monospace" fill="#475569">
              {input.widthMm} × {input.depthMm} mm · {input.feedAnSize} Feed · {input.returnAnSize} Return · {input.ventAnSize}
            </text>
          </svg>
        </div>

        {/* Panel Cut List Table */}
        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <table className="w-full text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
              <tr>
                <th className="text-left px-3 py-2">Panel / Baffle</th>
                <th className="text-center px-2 py-2">Qty</th>
                <th className="text-right px-3 py-2">Flat Size</th>
                <th className="text-left px-3 py-2">Notes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {res.cutList.map((row, idx) => (
                <tr key={idx}>
                  <td className="px-3 py-1.5 font-semibold text-slate-800">{row.part}</td>
                  <td className="px-2 py-1.5 text-center font-mono">{row.qty}</td>
                  <td className="px-3 py-1.5 text-right font-mono text-blue-700">
                    {fmtLen(row.widthMm, unit, 0, 2)} × {fmtLen(row.heightMm, unit, 0, 2)}
                  </td>
                  <td className="px-3 py-1.5 text-slate-600">{row.notes}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {res.warnings.length > 0 && (
          <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 space-y-1.5">
            {res.warnings.map((w, idx) => (
              <div key={idx} className="flex items-start gap-2 text-xs text-amber-900">
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <span>{w}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

// ============================================================================
// REF 41: WHEEL-TUB & ARCH CLEARANCE SWEEPER
// ============================================================================

export const WheelTubSweeperPanel: React.FC<{
  unit: UnitSystem;
  input: WheelTubSweeperInput;
  onChange: (next: WheelTubSweeperInput) => void;
}> = ({ unit, input, onChange }) => {
  const res = useMemo(() => calculateWheelTubSweeper(input), [input]);
  const set = <K extends keyof WheelTubSweeperInput>(k: K, v: WheelTubSweeperInput[K]) =>
    onChange({ ...input, [k]: v });

  // Top-down steering sweep SVG geometry
  const cx = 300;
  const cy = 105;
  const sc = 0.24;
  const tw = res.effectiveSectionWidthMm * sc;
  const td = res.tireOuterDiaMm * sc;
  const railY = cy - input.currentInnerRailFromHubMm * sc;
  const archY = cy + input.currentOuterArchFromHubMm * sc;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
      <div className="lg:col-span-5 bg-white border border-slate-200 rounded-lg p-4 space-y-3.5">
        <div className="flex items-center justify-between border-b border-slate-100 pb-2">
          <div className="flex items-center gap-2">
            <MoveHorizontal className="w-4 h-4 text-blue-600" />
            <h2 className="text-sm font-bold text-slate-900">Tire, Lock &amp; Arch Geometry</h2>
          </div>
          <span
            className={`px-2 py-0.5 text-[11px] font-bold rounded ${
              res.innerNotchNeededMm === 0 && res.archFlareNeededMm === 0
                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                : 'bg-rose-50 text-rose-700 border border-rose-200'
            }`}
          >
            {res.innerNotchNeededMm === 0 && res.archFlareNeededMm === 0 ? 'CLEARS ARCH & TUB' : 'INTERFERENCE'}
          </span>
        </div>

        <div className="grid grid-cols-3 gap-2">
          <label className="block">
            <span className="text-[11px] font-semibold text-slate-600">Tire Width</span>
            <input type="number" step={5} value={input.tireWidthMm} onChange={(e) => set('tireWidthMm', Number(e.target.value) || 205)} className="mt-1 w-full rounded border border-slate-300 px-2 py-1.5 text-xs font-mono" />
          </label>
          <label className="block">
            <span className="text-[11px] font-semibold text-slate-600">Profile (%)</span>
            <input type="number" step={5} value={input.aspectRatioPct} onChange={(e) => set('aspectRatioPct', Number(e.target.value) || 45)} className="mt-1 w-full rounded border border-slate-300 px-2 py-1.5 text-xs font-mono" />
          </label>
          <label className="block">
            <span className="text-[11px] font-semibold text-slate-600">Rim (in)</span>
            <input type="number" value={input.rimDiaIn} onChange={(e) => set('rimDiaIn', Number(e.target.value) || 15)} className="mt-1 w-full rounded border border-slate-300 px-2 py-1.5 text-xs font-mono" />
          </label>
          <label className="block">
            <span className="text-[11px] font-semibold text-slate-600">Wheel W (in)</span>
            <input type="number" step={0.5} value={input.wheelWidthIn} onChange={(e) => set('wheelWidthIn', Number(e.target.value) || 8)} className="mt-1 w-full rounded border border-slate-300 px-2 py-1.5 text-xs font-mono" />
          </label>
          <label className="block">
            <span className="text-[11px] font-semibold text-slate-600">Offset ET (mm)</span>
            <input type="number" value={input.wheelOffsetEtMm} onChange={(e) => set('wheelOffsetEtMm', Number(e.target.value) || 0)} className="mt-1 w-full rounded border border-slate-300 px-2 py-1.5 text-xs font-mono" />
          </label>
          <label className="block">
            <span className="text-[11px] font-semibold text-slate-600">Max Lock (°)</span>
            <input type="number" min={0} max={62} value={input.maxSteerAngleDeg} onChange={(e) => set('maxSteerAngleDeg', Number(e.target.value) || 0)} className="mt-1 w-full rounded border border-slate-300 px-2 py-1.5 text-xs font-mono" />
          </label>
          <label className="block">
            <span className="text-[11px] font-semibold text-slate-600">Scrub (mm)</span>
            <input type="number" value={input.scrubRadiusMm} onChange={(e) => set('scrubRadiusMm', Number(e.target.value) || 0)} className="mt-1 w-full rounded border border-slate-300 px-2 py-1.5 text-xs font-mono" />
          </label>
          <label className="block">
            <span className="text-[11px] font-semibold text-slate-600">Bump (mm)</span>
            <input type="number" value={input.bumpTravelMm} onChange={(e) => set('bumpTravelMm', Number(e.target.value) || 75)} className="mt-1 w-full rounded border border-slate-300 px-2 py-1.5 text-xs font-mono" />
          </label>
          <label className="block">
            <span className="text-[11px] font-semibold text-slate-600">Safety Gap</span>
            <input type="number" value={input.safetyClearanceMm} onChange={(e) => set('safetyClearanceMm', Number(e.target.value) || 15)} className="mt-1 w-full rounded border border-slate-300 px-2 py-1.5 text-xs font-mono" />
          </label>
          <label className="block">
            <span className="text-[11px] font-semibold text-slate-600">Static Camber</span>
            <input type="number" step={0.2} value={input.staticCamberDeg} onChange={(e) => set('staticCamberDeg', Number(e.target.value) || -1.5)} className="mt-1 w-full rounded border border-slate-300 px-2 py-1.5 text-xs font-mono" />
          </label>
          <label className="block">
            <span className="text-[11px] font-semibold text-slate-600">Inner Rail Dist</span>
            <input type="number" value={input.currentInnerRailFromHubMm} onChange={(e) => set('currentInnerRailFromHubMm', Number(e.target.value) || 150)} className="mt-1 w-full rounded border border-slate-300 px-2 py-1.5 text-xs font-mono" />
          </label>
          <label className="block">
            <span className="text-[11px] font-semibold text-slate-600">Outer Arch Dist</span>
            <input type="number" value={input.currentOuterArchFromHubMm} onChange={(e) => set('currentOuterArchFromHubMm', Number(e.target.value) || 120)} className="mt-1 w-full rounded border border-slate-300 px-2 py-1.5 text-xs font-mono" />
          </label>
        </div>
      </div>

      <div className="lg:col-span-7 space-y-4">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          <div className="bg-white border border-slate-200 rounded-lg p-3">
            <div className="text-[10.5px] font-bold uppercase text-slate-500">Tire Outer Ø</div>
            <div className="text-lg font-bold font-mono text-slate-900 mt-0.5">{fmtLen(res.tireOuterDiaMm, unit, 0, 2)}</div>
            <div className="text-[11px] text-slate-500">Backspacing {fmtLen(res.backspacingMm, unit, 0, 2)}</div>
          </div>
          <div className="bg-white border border-slate-200 rounded-lg p-3">
            <div className="text-[10.5px] font-bold uppercase text-slate-500">Inner Rail Margin</div>
            <div className={`text-lg font-bold font-mono mt-0.5 ${res.innerClearanceMarginMm >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}>
              {res.innerClearanceMarginMm >= 0 ? '+' : ''}
              {fmtLen(res.innerClearanceMarginMm, unit, 0, 2)}
            </div>
            <div className="text-[11px] text-slate-500">Swept {fmtLen(res.sweptInnerMaxFromHubMm, unit, 0, 1)}</div>
          </div>
          <div className="bg-white border border-slate-200 rounded-lg p-3">
            <div className="text-[10.5px] font-bold uppercase text-slate-500">Outer Arch Margin</div>
            <div className={`text-lg font-bold font-mono mt-0.5 ${res.outerArchMarginMm >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}>
              {res.outerArchMarginMm >= 0 ? '+' : ''}
              {fmtLen(res.outerArchMarginMm, unit, 0, 2)}
            </div>
            <div className="text-[11px] text-slate-500">Flare req: {fmtLen(res.archFlareNeededMm, unit, 0, 2)}</div>
          </div>
          <div className="bg-white border border-slate-200 rounded-lg p-3">
            <div className="text-[10.5px] font-bold uppercase text-slate-500">New Tub Radius</div>
            <div className="text-lg font-bold font-mono text-blue-700 mt-0.5">{fmtLen(res.requiredTubRadiusMm, unit, 0, 2)}</div>
            <div className="text-[11px] text-slate-500">Arc blank {fmtLen(res.requiredTubBlankArcLenMm, unit, 0, 1)}</div>
          </div>
        </div>

        {/* Plan-View Steering Lock Sweep Diagram */}
        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <h3 className="text-xs font-bold uppercase tracking-wide text-slate-700 mb-2">
            Plan-View Tire Steering Envelope vs Chassis Rail &amp; Outer Fender Lip
          </h3>
          <svg viewBox="0 0 600 210" className="w-full h-48 bg-slate-50 rounded border border-slate-200">
            {/* Inner chassis rail */}
            <line x1={30} y1={Math.max(24, railY)} x2={570} y2={Math.max(24, railY)} stroke="#dc2626" strokeWidth={2.2} strokeDasharray="6,3" />
            <text x={36} y={Math.max(18, railY - 5)} fontSize={9.5} fontFamily="monospace" fill="#dc2626">
              INNER CHASSIS RAIL / TUB WALL ({input.currentInnerRailFromHubMm} mm from hub)
            </text>
            {/* Outer fender arch */}
            <line x1={30} y1={Math.min(186, archY)} x2={570} y2={Math.min(186, archY)} stroke="#0284c7" strokeWidth={2.2} strokeDasharray="6,3" />
            <text x={36} y={Math.min(198, archY + 13)} fontSize={9.5} fontFamily="monospace" fill="#0369a1">
              OUTER FENDER ARCH LIP ({input.currentOuterArchFromHubMm} mm from hub)
            </text>
            {/* Swept left & right lock tire ghosts */}
            {input.maxSteerAngleDeg > 0 && (
              <>
                <g transform={`translate(${cx}, ${cy}) rotate(${input.maxSteerAngleDeg})`}>
                  <rect x={-td / 2} y={-tw / 2} width={td} height={tw} rx={6} fill="#93c5fd" fillOpacity={0.28} stroke="#2563eb" strokeDasharray="4,2" />
                </g>
                <g transform={`translate(${cx}, ${cy}) rotate(${-input.maxSteerAngleDeg})`}>
                  <rect x={-td / 2} y={-tw / 2} width={td} height={tw} rx={6} fill="#93c5fd" fillOpacity={0.28} stroke="#2563eb" strokeDasharray="4,2" />
                </g>
              </>
            )}
            {/* Straight ahead tire */}
            <rect x={cx - td / 2} y={cy - tw / 2} width={td} height={tw} rx={6} fill="#334155" fillOpacity={0.78} stroke="#0f172a" strokeWidth={1.6} />
            <circle cx={cx} cy={cy} r={4} fill="#f59e0b" />
            <text x={cx + td / 2 + 12} y={cy + 4} fontSize={9.5} fontFamily="monospace" fill="#334155">
              ±{input.maxSteerAngleDeg}° Lock Sweep
            </text>
          </svg>
        </div>

        {res.warnings.length > 0 && (
          <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 space-y-1.5">
            {res.warnings.map((w, idx) => (
              <div key={idx} className="flex items-start gap-2 text-xs text-amber-900">
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <span>{w}</span>
              </div>
            ))}
          </div>
        )}

        <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 space-y-1">
          {res.notes.map((n, idx) => (
            <div key={idx} className="flex items-start gap-2 text-xs text-slate-700">
              <CheckCircle2 className="w-3.5 h-3.5 text-blue-600 shrink-0 mt-0.5" />
              <span>{n}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// REF 42: BRAKE & FUEL HARDLINE FLARE & FITTING REFERENCE
// ============================================================================

export const HardlineFlarePanel: React.FC<{
  unit: UnitSystem;
  input: HardlineFlareInput;
  onChange: (next: HardlineFlareInput) => void;
}> = ({ unit, input, onChange }) => {
  const res = useMemo(() => calculateHardlineFlare(input), [input]);
  const set = <K extends keyof HardlineFlareInput>(k: K, v: HardlineFlareInput[K]) =>
    onChange({ ...input, [k]: v });

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
      <div className="lg:col-span-4 bg-white border border-slate-200 rounded-lg p-4 space-y-3">
        <div className="flex items-center justify-between border-b border-slate-100 pb-2">
          <div className="flex items-center gap-2">
            <Wrench className="w-4 h-4 text-blue-600" />
            <h2 className="text-sm font-bold text-slate-900">Hardline &amp; Flare Audit</h2>
          </div>
          <span
            className={`px-2 py-0.5 text-[11px] font-bold rounded ${
              res.compatibilityStatus === 'safe'
                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                : res.compatibilityStatus === 'caution'
                ? 'bg-amber-50 text-amber-800 border border-amber-200'
                : 'bg-rose-50 text-rose-700 border border-rose-200'
            }`}
          >
            {res.compatibilityStatus.toUpperCase()}
          </span>
        </div>

        <div className="space-y-2.5">
          <label className="block">
            <span className="text-[11px] font-semibold text-slate-600">System Application</span>
            <select value={input.systemApplication} onChange={(e) => set('systemApplication', e.target.value as HardlineFlareInput['systemApplication'])} className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5 text-xs bg-white">
              <option value="hydraulic-brake">Hydraulic Brake / Clutch (High Pressure)</option>
              <option value="efi-fuel">EFI Fuel Feed / Return (3–6 bar)</option>
              <option value="carb-fuel">Carburettor Low-Pressure Fuel</option>
              <option value="oil-cooler">Engine Oil / Transmission Cooler</option>
            </select>
          </label>
          <label className="block">
            <span className="text-[11px] font-semibold text-slate-600">Tube Outer Diameter</span>
            <select value={input.tubeSizeId} onChange={(e) => set('tubeSizeId', e.target.value as HardlineTubeSizeId)} className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5 text-xs bg-white">
              <option value="3/16-in">3/16&quot; (4.76 mm) — Standard Brake</option>
              <option value="1/4-in">1/4&quot; (6.35 mm) — Rear Brake / Clutch</option>
              <option value="5/16-in">5/16&quot; (7.94 mm) — OEM Fuel</option>
              <option value="3/8-in">3/8&quot; (9.52 mm) — AN-6 EFI Fuel</option>
              <option value="1/2-in">1/2&quot; (12.70 mm) — AN-8 High-HP Fuel</option>
              <option value="6mm">6 mm Metric</option>
              <option value="8mm">8 mm Metric</option>
              <option value="10mm">10 mm Metric</option>
            </select>
          </label>
          <label className="block">
            <span className="text-[11px] font-semibold text-slate-600">Tube Material</span>
            <select value={input.materialId} onChange={(e) => set('materialId', e.target.value as HardlineMaterialId)} className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5 text-xs bg-white">
              <option value="cunifer-90-10">CuNiFer 90/10 Copper-Nickel</option>
              <option value="bundy-steel">PVF-Coated Bundy Steel</option>
              <option value="stainless-304-seamless">304 Annealed Seamless Stainless</option>
              <option value="alloy-3003-fuel">3003 Seamless Aluminum (Fuel Only)</option>
            </select>
          </label>
          <label className="block">
            <span className="text-[11px] font-semibold text-slate-600">Flare Standard</span>
            <select value={input.flareType} onChange={(e) => set('flareType', e.target.value as HardlineFlareType)} className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5 text-xs bg-white">
              <option value="sae-45-double">SAE 45° Inverted Double Flare</option>
              <option value="din-iso-bubble">DIN / ISO 45° Bubble Flare (Euro)</option>
              <option value="an-jic-37-single">AN / JIC 37° Flare (Tube Nut + Sleeve)</option>
            </select>
          </label>
          <div className="grid grid-cols-3 gap-2">
            <label className="block">
              <span className="text-[11px] font-semibold text-slate-600">Press. (bar)</span>
              <input type="number" value={input.operatingPressureBar} onChange={(e) => set('operatingPressureBar', Number(e.target.value) || 5)} className="mt-1 w-full rounded border border-slate-300 px-2 py-1.5 text-xs font-mono" />
            </label>
            <label className="block">
              <span className="text-[11px] font-semibold text-slate-600">Run (mm)</span>
              <input type="number" value={input.runLengthMm} onChange={(e) => set('runLengthMm', Number(e.target.value) || 500)} className="mt-1 w-full rounded border border-slate-300 px-2 py-1.5 text-xs font-mono" />
            </label>
            <label className="block">
              <span className="text-[11px] font-semibold text-slate-600">90° Bends</span>
              <input type="number" min={0} max={20} value={input.num90Bends} onChange={(e) => set('num90Bends', Number(e.target.value) || 0)} className="mt-1 w-full rounded border border-slate-300 px-2 py-1.5 text-xs font-mono" />
            </label>
          </div>
        </div>
      </div>

      <div className="lg:col-span-8 space-y-4">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          <div className="bg-white border border-slate-200 rounded-lg p-3">
            <div className="text-[10.5px] font-bold uppercase text-slate-500">Matching Nut Thread</div>
            <div className="text-sm font-bold font-mono text-blue-700 mt-1">{res.matchingNutThreads}</div>
            <div className="text-[11px] text-slate-500">{res.seatConeAngleDeg}° cone seat</div>
          </div>
          <div className="bg-white border border-slate-200 rounded-lg p-3">
            <div className="text-[10.5px] font-bold uppercase text-slate-500">Safe Working Press.</div>
            <div className="text-lg font-bold font-mono text-slate-900 mt-0.5">{Math.round(res.safeWorkingPressureBar)} bar</div>
            <div className="text-[11px] text-slate-500">Burst {Math.round(res.burstPressureBar)} bar ({res.pressureSafetyFactor.toFixed(1)}×)</div>
          </div>
          <div className="bg-white border border-slate-200 rounded-lg p-3">
            <div className="text-[10.5px] font-bold uppercase text-slate-500">Tube Cut Length</div>
            <div className="text-lg font-bold font-mono text-teal-700 mt-0.5">{fmtLen(res.recommendedCutLengthMm, unit, 0, 2)}</div>
            <div className="text-[11px] text-slate-500">+{res.flareAllowancePerEndMm} mm/end flare</div>
          </div>
          <div className="bg-white border border-slate-200 rounded-lg p-3">
            <div className="text-[10.5px] font-bold uppercase text-slate-500">Min Bend Radius</div>
            <div className="text-lg font-bold font-mono text-amber-700 mt-0.5">{fmtLen(res.minBendRadiusMm, unit, 1, 2)}</div>
            <div className="text-[11px] text-slate-500">ID {res.idMm.toFixed(2)} mm</div>
          </div>
        </div>

        {res.warnings.length > 0 && (
          <div className="bg-rose-50 border border-rose-200 rounded-lg p-3 space-y-1.5">
            {res.warnings.map((w, idx) => (
              <div key={idx} className="flex items-start gap-2 text-xs text-rose-900 font-medium">
                <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                <span>{w}</span>
              </div>
            ))}
          </div>
        )}

        {/* Complete Workshop Thread & Flare Cross-Reference Chart */}
        <div className="bg-white border border-slate-200 rounded-lg overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
              <tr>
                <th className="text-left px-2.5 py-2">Tube OD</th>
                <th className="text-left px-2 py-2">AN</th>
                <th className="text-left px-2 py-2">SAE 45° Double</th>
                <th className="text-left px-2 py-2">DIN Bubble</th>
                <th className="text-left px-2 py-2">AN / JIC 37°</th>
                <th className="text-left px-2 py-2">Hex</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {res.referenceMatrix.map((row) => (
                <tr key={row.tubeSize} className={Math.abs(row.odMm - res.odMm) < 0.1 ? 'bg-blue-50/70 font-semibold' : ''}>
                  <td className="px-2.5 py-1.5 font-mono">{row.tubeSize}</td>
                  <td className="px-2 py-1.5 font-mono text-blue-700">{row.anDash}</td>
                  <td className="px-2 py-1.5 font-mono">{row.sae45Thread}</td>
                  <td className="px-2 py-1.5 font-mono">{row.dinBubbleThread}</td>
                  <td className="px-2 py-1.5 font-mono">{row.an37Thread}</td>
                  <td className="px-2 py-1.5 text-slate-600">{row.wrenchHex}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 space-y-1">
          {res.notes.map((n, idx) => (
            <div key={idx} className="flex items-start gap-2 text-xs text-slate-700">
              <CheckCircle2 className="w-3.5 h-3.5 text-blue-600 shrink-0 mt-0.5" />
              <span>{n}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// REF 43: PLASMA / OXY-FUEL CUTTING PARAMETERS & KERF GUIDE
// ============================================================================

export const PlasmaOxyCuttingPanel: React.FC<{
  unit: UnitSystem;
  input: PlasmaOxyInput;
  onChange: (next: PlasmaOxyInput) => void;
}> = ({ unit, input, onChange }) => {
  const res = useMemo(() => calculatePlasmaOxyCutting(input), [input]);
  const set = <K extends keyof PlasmaOxyInput>(k: K, v: PlasmaOxyInput[K]) =>
    onChange({ ...input, [k]: v });

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
      <div className="lg:col-span-4 bg-white border border-slate-200 rounded-lg p-4 space-y-3">
        <div className="flex items-center gap-2 border-b border-slate-100 pb-2">
          <Flame className="w-4 h-4 text-orange-600" />
          <h2 className="text-sm font-bold text-slate-900">Thermal Cutting Setup</h2>
        </div>

        <div className="space-y-2.5">
          <label className="block">
            <span className="text-[11px] font-semibold text-slate-600">Cutting Process</span>
            <select value={input.process} onChange={(e) => set('process', e.target.value as ThermalCutProcess)} className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5 text-xs bg-white">
              <option value="air-plasma">Air Plasma (Handheld / CNC Table)</option>
              <option value="oxy-acetylene">Oxy-Acetylene Gas Torch</option>
              <option value="oxy-propane">Oxy-Propane Gas Torch</option>
            </select>
          </label>
          <label className="block">
            <span className="text-[11px] font-semibold text-slate-600">Plate Material</span>
            <select value={input.material} onChange={(e) => set('material', e.target.value as ThermalCutMaterial)} className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5 text-xs bg-white">
              <option value="mild-steel">Mild Steel (S275 / A36)</option>
              <option value="stainless-304">304 / 316 Stainless Steel</option>
              <option value="aluminum-5052">5052 / 6061 Aluminum</option>
            </select>
          </label>
          <div className="grid grid-cols-2 gap-2">
            <label className="block">
              <span className="text-[11px] font-semibold text-slate-600">Plate Thick (mm)</span>
              <input type="number" step={0.5} value={input.thicknessMm} onChange={(e) => set('thicknessMm', Number(e.target.value) || 3)} className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5 text-xs font-mono" />
            </label>
            {input.process === 'air-plasma' && (
              <label className="block">
                <span className="text-[11px] font-semibold text-slate-600">Machine Amps</span>
                <select value={input.plasmaAmpsCap} onChange={(e) => set('plasmaAmpsCap', Number(e.target.value) as PlasmaOxyInput['plasmaAmpsCap'])} className="mt-1 w-full rounded border border-slate-300 px-2 py-1.5 text-xs bg-white font-mono">
                  {[30, 45, 65, 85, 105].map((a) => (
                    <option key={a} value={a}>{a} A Max</option>
                  ))}
                </select>
              </label>
            )}
          </div>
          {input.process === 'air-plasma' && (
            <label className="block">
              <span className="text-[11px] font-semibold text-slate-600">Cut Quality Mode</span>
              <select value={input.quality} onChange={(e) => set('quality', e.target.value as ThermalCutQuality)} className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5 text-xs bg-white">
                <option value="fine-cut">FineCut (Sheet ≤ 4 mm, Narrow Kerf)</option>
                <option value="standard">Standard CNC / Precision Edge</option>
                <option value="production">Production Fast Travel</option>
              </select>
            </label>
          )}
          <div className="grid grid-cols-2 gap-2">
            <label className="block">
              <span className="text-[11px] font-semibold text-slate-600">Total Cut (m)</span>
              <input type="number" step={0.5} value={input.totalCutLengthM} onChange={(e) => set('totalCutLengthM', Number(e.target.value) || 1)} className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5 text-xs font-mono" />
            </label>
            <label className="block">
              <span className="text-[11px] font-semibold text-slate-600">Pierces</span>
              <input type="number" min={1} value={input.pierceCount} onChange={(e) => set('pierceCount', Number(e.target.value) || 1)} className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5 text-xs font-mono" />
            </label>
          </div>
        </div>
      </div>

      <div className="lg:col-span-8 space-y-4">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          <div className="bg-white border border-slate-200 rounded-lg p-3">
            <div className="text-[10.5px] font-bold uppercase text-slate-500">Kerf / CAD Offset</div>
            <div className="text-lg font-bold font-mono text-blue-700 mt-0.5">{fmtLen(res.kerfWidthMm, unit, 2, 3)}</div>
            <div className="text-[11px] text-slate-500">Offset {fmtLen(res.cadOffsetMm, unit, 2, 3)}</div>
          </div>
          <div className="bg-white border border-slate-200 rounded-lg p-3">
            <div className="text-[10.5px] font-bold uppercase text-slate-500">Travel Speed</div>
            <div className="text-lg font-bold font-mono text-slate-900 mt-0.5">{res.travelSpeedMmMin} mm/m</div>
            <div className="text-[11px] text-slate-500">{res.travelSpeedIpm} IPM · ~{res.estimatedCutTimeMin.toFixed(1)} min</div>
          </div>
          <div className="bg-white border border-slate-200 rounded-lg p-3">
            <div className="text-[10.5px] font-bold uppercase text-slate-500">Cut / Pierce Ht</div>
            <div className="text-lg font-bold font-mono text-teal-700 mt-0.5">{res.cutHeightMm} / {res.pierceHeightMm} mm</div>
            <div className="text-[11px] text-slate-500">Delay {res.pierceDelaySec} s</div>
          </div>
          <div className="bg-white border border-slate-200 rounded-lg p-3">
            <div className="text-[10.5px] font-bold uppercase text-slate-500">Nozzle / Amps</div>
            <div className="text-sm font-bold font-mono text-amber-700 mt-1">{res.recommendedAmpsOrTip}</div>
            <div className="text-[11px] text-slate-500">HAZ ~{res.hazWidthMm} mm</div>
          </div>
        </div>

        <div className="bg-blue-50/70 border border-blue-200 rounded-lg px-3.5 py-2 text-xs font-mono text-blue-950">
          Gas / Air Supply: <strong>{res.gasPressureSummary}</strong>
        </div>

        {res.warnings.length > 0 && (
          <div className="bg-rose-50 border border-rose-200 rounded-lg p-3 space-y-1.5">
            {res.warnings.map((w, idx) => (
              <div key={idx} className="flex items-start gap-2 text-xs text-rose-900 font-medium">
                <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                <span>{w}</span>
              </div>
            ))}
          </div>
        )}

        <div className="bg-white border border-slate-200 rounded-lg overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
              <tr>
                <th className="text-left px-3 py-2">Thickness</th>
                <th className="text-left px-3 py-2">Amps / Tip</th>
                <th className="text-right px-3 py-2">Kerf</th>
                <th className="text-right px-3 py-2">CAD Offset</th>
                <th className="text-right px-3 py-2">Speed</th>
                <th className="text-right px-3 py-2">Pierce Delay</th>
                <th className="text-left px-3 py-2">Gas / Air</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {res.chartRows.map((row) => (
                <tr key={row.thicknessMm} className={Math.abs(row.thicknessMm - input.thicknessMm) < 0.6 ? 'bg-blue-50/70 font-semibold' : ''}>
                  <td className="px-3 py-1.5 font-mono">{fmtLen(row.thicknessMm, unit, 1, 3)}</td>
                  <td className="px-3 py-1.5 font-mono">{row.ampsOrTip}</td>
                  <td className="px-3 py-1.5 text-right font-mono text-blue-700">{row.kerfMm.toFixed(2)} mm</td>
                  <td className="px-3 py-1.5 text-right font-mono">{(row.kerfMm / 2).toFixed(2)} mm</td>
                  <td className="px-3 py-1.5 text-right font-mono">{row.speedMmMin} mm/min</td>
                  <td className="px-3 py-1.5 text-right font-mono">{row.pierceDelaySec} s</td>
                  <td className="px-3 py-1.5 text-slate-600">{row.pressureBar}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 space-y-1">
          {res.notes.map((n, idx) => (
            <div key={idx} className="flex items-start gap-2 text-xs text-slate-700">
              <CheckCircle2 className="w-3.5 h-3.5 text-blue-600 shrink-0 mt-0.5" />
              <span>{n}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
