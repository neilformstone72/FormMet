import React, { useMemo } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Flame,
  Gauge,
  Sliders,
  Wind,
  Zap,
} from 'lucide-react';
import { UnitSystem } from '../types/engineering';
import { fmtLen } from '../utils/engineeringRefMath';
import { fmtMass } from '../utils/raceRallyRefMath';
import {
  calculateCoolingSizing,
  calculateIntakePlenum,
  calculatePedalBoxClutch,
  calculatePropshaftSwap,
  CoolingDutyCycle,
  CoolingSizingInput,
  ClutchSlaveArchitecture,
  InductionFuelType,
  IntakeArchitecture,
  IntakePlenumInput,
  IntercoolerCoreType,
  PedalBoxClutchInput,
  PROPSHAFT_MATERIALS,
  PROPSHAFT_SWAP_PRESETS,
  PropshaftSwapInput,
  PropshaftTubeMaterialId,
  STANDARD_CLUTCH_MASTER_BORES_IN,
  UJOINT_SERIES_SPECS,
  UJointSeriesId,
} from '../utils/customWorkshopMathA';
import { EngineeringAssumptionTable } from './EngineeringAssumptionTable';

// ============================================================================
// REF 35: UNIVERSAL PROPSHAFT & DRIVELINE SWAP CALCULATOR
// ============================================================================

export const PropshaftSwapPanel: React.FC<{
  unit: UnitSystem;
  input: PropshaftSwapInput;
  onChange: (next: PropshaftSwapInput) => void;
}> = ({ unit, input, onChange }) => {
  const res = useMemo(() => calculatePropshaftSwap(input), [input]);
  const set = <K extends keyof PropshaftSwapInput>(k: K, v: PropshaftSwapInput[K]) =>
    onChange({ ...input, [k]: v });

  // Schematic geometry (side profile of gearbox -> propshaft -> diff)
  const gbxY = 74;
  const diffY = 74 + Math.max(-28, Math.min(36, input.verticalDropMm * 0.45));
  const gbxRad = (input.gearboxSlopeDeg * Math.PI) / 180;
  const pinRad = (input.pinionSlopeDeg * Math.PI) / 180;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
      <div className="lg:col-span-5 bg-white border border-slate-200 rounded-lg p-4 space-y-3.5">
        <div className="flex items-center justify-between border-b border-slate-100 pb-2">
          <div className="flex items-center gap-2">
            <Zap className="w-4 h-4 text-blue-600" />
            <h2 className="text-sm font-bold text-slate-900">Propshaft &amp; Driveline Swap Inputs</h2>
          </div>
          <span
            className={`px-2 py-0.5 text-[11px] font-bold rounded ${
              res.status === 'safe'
                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                : res.status === 'caution'
                ? 'bg-amber-50 text-amber-800 border border-amber-200'
                : 'bg-rose-50 text-rose-700 border border-rose-200'
            }`}
          >
            {res.status === 'safe' ? 'PHASING & SPEED OK' : res.status === 'caution' ? 'CHECK ANGLES' : 'CRITICAL FIX'}
          </span>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {PROPSHAFT_SWAP_PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => onChange({ ...p.input })}
              className="px-2 py-1 text-[11px] font-medium bg-slate-100 hover:bg-blue-50 hover:text-blue-700 text-slate-700 border border-slate-200 rounded cursor-pointer"
            >
              {p.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <label className="block">
            <span className="text-[11px] font-semibold text-slate-600">Flange-to-Flange Length (mm)</span>
            <input
              type="number"
              value={input.flangeToFlangeMm}
              onChange={(e) => set('flangeToFlangeMm', Number(e.target.value) || 0)}
              className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5 text-xs font-mono"
            />
          </label>
          <label className="block">
            <span className="text-[11px] font-semibold text-slate-600">Vertical Drop (mm)</span>
            <input
              type="number"
              value={input.verticalDropMm}
              onChange={(e) => set('verticalDropMm', Number(e.target.value) || 0)}
              className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5 text-xs font-mono"
            />
          </label>
          <label className="block">
            <span className="text-[11px] font-semibold text-slate-600">Lateral Offset (mm)</span>
            <input
              type="number"
              value={input.lateralOffsetMm}
              onChange={(e) => set('lateralOffsetMm', Number(e.target.value) || 0)}
              className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5 text-xs font-mono"
            />
          </label>
          <label className="block">
            <span className="text-[11px] font-semibold text-slate-600">Yoke Stack Deduction (mm)</span>
            <input
              type="number"
              value={input.slipYokeAllowanceMm}
              onChange={(e) => set('slipYokeAllowanceMm', Number(e.target.value) || 0)}
              className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5 text-xs font-mono"
            />
          </label>
          <label className="block">
            <span className="text-[11px] font-semibold text-slate-600">Gearbox Tail Down (°)</span>
            <input
              type="number"
              step={0.1}
              value={input.gearboxSlopeDeg}
              onChange={(e) => set('gearboxSlopeDeg', Number(e.target.value) || 0)}
              className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5 text-xs font-mono"
            />
          </label>
          <label className="block">
            <span className="text-[11px] font-semibold text-slate-600">Diff Pinion Nose Up (°)</span>
            <input
              type="number"
              step={0.1}
              value={input.pinionSlopeDeg}
              onChange={(e) => set('pinionSlopeDeg', Number(e.target.value) || 0)}
              className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5 text-xs font-mono"
            />
          </label>
          <label className="block">
            <span className="text-[11px] font-semibold text-slate-600">Axle Squat / Wrap-Up (°)</span>
            <input
              type="number"
              step={0.1}
              value={input.suspensionSquatDeg}
              onChange={(e) => set('suspensionSquatDeg', Number(e.target.value) || 0)}
              className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5 text-xs font-mono"
            />
          </label>
          <label className="block">
            <span className="text-[11px] font-semibold text-slate-600">U-Joint Series</span>
            <select
              value={input.uJointSeries}
              onChange={(e) => {
                const next = e.target.value as UJointSeriesId;
                onChange({
                  ...input,
                  uJointSeries: next,
                  slipYokeAllowanceMm: UJOINT_SERIES_SPECS[next].yokeDeductionMm,
                });
              }}
              className="mt-1 w-full rounded border border-slate-300 px-2 py-1.5 text-xs bg-white"
            >
              {(Object.keys(UJOINT_SERIES_SPECS) as UJointSeriesId[]).map((id) => (
                <option key={id} value={id}>
                  {UJOINT_SERIES_SPECS[id].name}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="text-[11px] font-semibold text-slate-600">Tube Material</span>
            <select
              value={input.materialId}
              onChange={(e) => set('materialId', e.target.value as PropshaftTubeMaterialId)}
              className="mt-1 w-full rounded border border-slate-300 px-2 py-1.5 text-xs bg-white"
            >
              {(Object.keys(PROPSHAFT_MATERIALS) as PropshaftTubeMaterialId[]).map((id) => (
                <option key={id} value={id}>
                  {PROPSHAFT_MATERIALS[id].name}
                </option>
              ))}
            </select>
          </label>
          <div className="grid grid-cols-2 gap-1.5">
            <label className="block">
              <span className="text-[11px] font-semibold text-slate-600">Tube OD (mm)</span>
              <input
                type="number"
                step={0.5}
                value={input.tubeOdMm}
                onChange={(e) => set('tubeOdMm', Number(e.target.value) || 50)}
                className="mt-1 w-full rounded border border-slate-300 px-2 py-1.5 text-xs font-mono"
              />
            </label>
            <label className="block">
              <span className="text-[11px] font-semibold text-slate-600">Wall (mm)</span>
              <input
                type="number"
                step={0.1}
                value={input.tubeWallMm}
                onChange={(e) => set('tubeWallMm', Number(e.target.value) || 1.6)}
                className="mt-1 w-full rounded border border-slate-300 px-2 py-1.5 text-xs font-mono"
              />
            </label>
          </div>
          <label className="block">
            <span className="text-[11px] font-semibold text-slate-600">Max Engine RPM</span>
            <input
              type="number"
              step={100}
              value={input.maxEngineRpm}
              onChange={(e) => set('maxEngineRpm', Number(e.target.value) || 6500)}
              className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5 text-xs font-mono"
            />
          </label>
          <label className="block">
            <span className="text-[11px] font-semibold text-slate-600">Top Gear (Overdrive) Ratio</span>
            <input
              type="number"
              step={0.01}
              value={input.topGearRatio}
              onChange={(e) => set('topGearRatio', Number(e.target.value) || 0.8)}
              className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5 text-xs font-mono"
            />
          </label>
          <label className="block">
            <span className="text-[11px] font-semibold text-slate-600">1st Gear Ratio</span>
            <input
              type="number"
              step={0.05}
              value={input.firstGearRatio}
              onChange={(e) => set('firstGearRatio', Number(e.target.value) || 2.9)}
              className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5 text-xs font-mono"
            />
          </label>
          <label className="block">
            <span className="text-[11px] font-semibold text-slate-600">Peak Engine Torque (Nm)</span>
            <input
              type="number"
              step={10}
              value={input.peakEngineTorqueNm}
              onChange={(e) => set('peakEngineTorqueNm', Number(e.target.value) || 250)}
              className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5 text-xs font-mono"
            />
          </label>
        </div>
      </div>

      {/* Right Results & Side Profile Phasing Diagram */}
      <div className="lg:col-span-7 space-y-4">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          <div className="bg-white border border-slate-200 rounded-lg p-3">
            <div className="text-[10.5px] font-bold uppercase text-slate-500">Tube Cut Length</div>
            <div className="text-lg font-bold font-mono text-blue-700 mt-0.5">
              {fmtLen(res.tubeCutLengthMm, unit, 1, 2)}
            </div>
            <div className="text-[11px] text-slate-500">C-C {fmtLen(res.centerToCenterLengthMm, unit, 1, 2)}</div>
          </div>
          <div className="bg-white border border-slate-200 rounded-lg p-3">
            <div className="text-[10.5px] font-bold uppercase text-slate-500">Loaded Mismatch</div>
            <div className={`text-lg font-bold font-mono mt-0.5 ${res.loadedCancellationErrorDeg <= 1.0 ? 'text-emerald-700' : 'text-rose-700'}`}>
              {res.loadedCancellationErrorDeg.toFixed(2)}°
            </div>
            <div className="text-[11px] text-slate-500">
              F {res.frontJointAngleDeg.toFixed(1)}° · R {res.rearJointUnderLoadDeg.toFixed(1)}°
            </div>
          </div>
          <div className="bg-white border border-slate-200 rounded-lg p-3">
            <div className="text-[10.5px] font-bold uppercase text-slate-500">Whirl Critical RPM</div>
            <div className={`text-lg font-bold font-mono mt-0.5 ${res.whirlSafetyFactor >= 1.25 ? 'text-slate-900' : 'text-rose-700'}`}>
              {Math.round(res.criticalWhirlRpm)}
            </div>
            <div className="text-[11px] text-slate-500">
              Peak {Math.round(res.peakPropshaftRpm)} ({res.whirlSafetyFactor.toFixed(2)}×)
            </div>
          </div>
          <div className="bg-white border border-slate-200 rounded-lg p-3">
            <div className="text-[10.5px] font-bold uppercase text-slate-500">Pinion Shim Fix</div>
            <div className="text-lg font-bold font-mono text-amber-700 mt-0.5">
              {res.pinionShimCorrectionDeg >= 0 ? '+' : ''}
              {res.pinionShimCorrectionDeg.toFixed(1)}°
            </div>
            <div className="text-[11px] text-slate-500">
              Target static {res.recommendedPinionSlopeDeg.toFixed(1)}°
            </div>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-xs font-bold uppercase tracking-wide text-slate-700">
              Driveline Side-Profile &amp; U-Joint Phasing Schematic
            </h3>
            <span className="text-[11px] font-mono text-slate-500">
              Torque FOS {res.tubeTorqueSafetyFactor.toFixed(2)}× · Mass {fmtMass(res.shaftMassKg, unit, 2)}
            </span>
          </div>
          <svg viewBox="0 0 640 185" className="w-full h-44 bg-slate-50 rounded border border-slate-200">
            {/* Datum horizontal line */}
            <line x1={30} y1={gbxY} x2={610} y2={gbxY} stroke="#cbd5e1" strokeDasharray="4,4" />
            {/* Gearbox Tailhousing */}
            <g transform={`translate(115, ${gbxY}) rotate(${input.gearboxSlopeDeg * 2.2})`}>
              <rect x={-78} y={-24} width={78} height={48} rx={4} fill="#cbd5e1" stroke="#334155" strokeWidth={1.6} />
              <text x={-64} y={4} fontSize={10} fontWeight={700} fill="#0f172a">GEARBOX</text>
              <line x1={0} y1={0} x2={34} y2={0} stroke="#2563eb" strokeWidth={2} strokeDasharray="3,2" />
            </g>
            {/* Diff / Axle Housing */}
            <g transform={`translate(520, ${diffY}) rotate(${-input.pinionSlopeDeg * 2.2})`}>
              <circle cx={42} cy={0} r={26} fill="#cbd5e1" stroke="#334155" strokeWidth={1.6} />
              <rect x={0} y={-12} width={28} height={24} fill="#94a3b8" stroke="#334155" strokeWidth={1.4} />
              <text x={28} y={4} fontSize={10} fontWeight={700} fill="#0f172a">DIFF</text>
              <line x1={-34} y1={0} x2={0} y2={0} stroke="#059669" strokeWidth={2} strokeDasharray="3,2" />
            </g>
            {/* Propshaft Tube */}
            <line x1={122} y1={gbxY + Math.sin(gbxRad) * 6} x2={514} y2={diffY - Math.sin(pinRad) * 6} stroke="#1d4ed8" strokeWidth={10} strokeLinecap="round" />
            <line x1={122} y1={gbxY + Math.sin(gbxRad) * 6} x2={514} y2={diffY - Math.sin(pinRad) * 6} stroke="#93c5fd" strokeWidth={3} />
            {/* U-Joint hubs */}
            <circle cx={122} cy={gbxY} r={7} fill="#f59e0b" stroke="#0f172a" strokeWidth={1.4} />
            <circle cx={514} cy={diffY} r={7} fill="#f59e0b" stroke="#0f172a" strokeWidth={1.4} />
            {/* Labels */}
            <text x={110} y={145} fontSize={10} fontFamily="monospace" fill="#1e293b">
              Front θ₁ = {res.frontJointAngleDeg.toFixed(1)}°
            </text>
            <text x={255} y={145} fontSize={10} fontFamily="monospace" fill="#1d4ed8" fontWeight={700}>
              Tube Cut: {fmtLen(res.tubeCutLengthMm, unit, 1, 2)} ({input.tubeOdMm}×{input.tubeWallMm})
            </text>
            <text x={470} y={145} fontSize={10} fontFamily="monospace" fill="#1e293b">
              Rear θ₂ = {res.rearJointUnderLoadDeg.toFixed(1)}° (load)
            </text>
            <text x={24} y={170} fontSize={10} fontFamily="monospace" fill="#475569">
              Target Z-Parallel Layout: Gearbox Down ({input.gearboxSlopeDeg}°) = Pinion Static ({res.recommendedPinionSlopeDeg.toFixed(1)}°) + Squat ({input.suspensionSquatDeg}°)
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
// REF 36: RADIATOR, INTERCOOLER & OIL COOLER SIZING
// ============================================================================

export const CoolingSizingPanel: React.FC<{
  unit: UnitSystem;
  input: CoolingSizingInput;
  onChange: (next: CoolingSizingInput) => void;
}> = ({ unit, input, onChange }) => {
  const res = useMemo(() => calculateCoolingSizing(input), [input]);
  const set = <K extends keyof CoolingSizingInput>(k: K, v: CoolingSizingInput[K]) =>
    onChange({ ...input, [k]: v });

  const barPct = (marginPct: number) => Math.max(8, Math.min(100, 68 + marginPct * 0.65));

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
      <div className="lg:col-span-5 bg-white border border-slate-200 rounded-lg p-4 space-y-3.5">
        <div className="flex items-center gap-2 border-b border-slate-100 pb-2">
          <Flame className="w-4 h-4 text-orange-600" />
          <h2 className="text-sm font-bold text-slate-900">Heat Rejection &amp; Cooler Core Inputs</h2>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <label className="block">
            <span className="text-[11px] font-semibold text-slate-600">Target Flywheel HP</span>
            <input
              type="number"
              step={10}
              value={input.targetHp}
              onChange={(e) => set('targetHp', Number(e.target.value) || 100)}
              className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5 text-xs font-mono"
            />
          </label>
          <label className="block">
            <span className="text-[11px] font-semibold text-slate-600">Ambient Air (°C)</span>
            <input
              type="number"
              value={input.ambientTempC}
              onChange={(e) => set('ambientTempC', Number(e.target.value) || 25)}
              className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5 text-xs font-mono"
            />
          </label>
          <label className="block">
            <span className="text-[11px] font-semibold text-slate-600">Ambient Pressure (kPa)</span>
            <input
              type="number"
              step={0.5}
              min={65}
              max={108}
              value={input.ambientPressureKpa ?? 101.325}
              onChange={(e) => set('ambientPressureKpa', Number(e.target.value) || 101.325)}
              className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5 text-xs font-mono"
            />
          </label>
          <label className="block">
            <span className="text-[11px] font-semibold text-slate-600">Radiator Target ΔT (K)</span>
            <input
              type="number"
              step={0.5}
              min={4}
              max={14}
              value={input.coolantDeltaTK ?? 7.5}
              onChange={(e) => set('coolantDeltaTK', Number(e.target.value) || 7.5)}
              className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5 text-xs font-mono"
            />
          </label>
          <label className="block">
            <span className="text-[11px] font-semibold text-slate-600">Induction / Fuel</span>
            <select
              value={input.inductionType}
              onChange={(e) => set('inductionType', e.target.value as InductionFuelType)}
              className="mt-1 w-full rounded border border-slate-300 px-2 py-1.5 text-xs bg-white"
            >
              <option value="na-gas">Naturally Aspirated (Petrol)</option>
              <option value="turbo-gas">Turbocharged (Petrol)</option>
              <option value="supercharged-gas">Supercharged (Petrol)</option>
              <option value="e85-turbo">Turbocharged (E85 Ethanol)</option>
            </select>
          </label>
          <label className="block">
            <span className="text-[11px] font-semibold text-slate-600">Duty Cycle</span>
            <select
              value={input.dutyCycle}
              onChange={(e) => set('dutyCycle', e.target.value as CoolingDutyCycle)}
              className="mt-1 w-full rounded border border-slate-300 px-2 py-1.5 text-xs bg-white"
            >
              <option value="fast-road">Fast Road / Street</option>
              <option value="track-day">Circuit Track Day</option>
              <option value="endurance-race">Endurance Race</option>
              <option value="rally-drift">Rally Stage / Drift (Low Speed)</option>
            </select>
          </label>
        </div>

        <div className="border-t border-slate-100 pt-2.5 space-y-2">
          <div className="text-[11px] font-bold uppercase tracking-wider text-blue-700">Radiator Core &amp; Fan</div>
          <div className="grid grid-cols-3 gap-2">
            <label className="block">
              <span className="text-[11px] text-slate-600">Width (mm)</span>
              <input type="number" value={input.radCoreWidthMm} onChange={(e) => set('radCoreWidthMm', Number(e.target.value) || 400)} className="mt-0.5 w-full rounded border border-slate-300 px-2 py-1 text-xs font-mono" />
            </label>
            <label className="block">
              <span className="text-[11px] text-slate-600">Height (mm)</span>
              <input type="number" value={input.radCoreHeightMm} onChange={(e) => set('radCoreHeightMm', Number(e.target.value) || 300)} className="mt-0.5 w-full rounded border border-slate-300 px-2 py-1 text-xs font-mono" />
            </label>
            <label className="block">
              <span className="text-[11px] text-slate-600">Thick (mm)</span>
              <input type="number" value={input.radCoreThickMm} onChange={(e) => set('radCoreThickMm', Number(e.target.value) || 42)} className="mt-0.5 w-full rounded border border-slate-300 px-2 py-1 text-xs font-mono" />
            </label>
            <label className="block">
              <span className="text-[11px] text-slate-600">Core Rows</span>
              <select value={input.radRows} onChange={(e) => set('radRows', Number(e.target.value) as 1 | 2 | 3)} className="mt-0.5 w-full rounded border border-slate-300 px-2 py-1 text-xs bg-white">
                <option value={1}>1-Row Wide</option>
                <option value={2}>2-Row Alloy</option>
                <option value={3}>3-Row Heavy</option>
              </select>
            </label>
            <label className="block col-span-2">
              <span className="text-[11px] text-slate-600">Electric Fan Rating (CFM)</span>
              <input type="number" step={100} value={input.fanCfm} onChange={(e) => set('fanCfm', Number(e.target.value) || 1200)} className="mt-0.5 w-full rounded border border-slate-300 px-2 py-1 text-xs font-mono" />
            </label>
          </div>
        </div>

        {res.isBoosted && (
          <div className="border-t border-slate-100 pt-2.5 space-y-2">
            <div className="text-[11px] font-bold uppercase tracking-wider text-teal-700">Charge Air Intercooler</div>
            <div className="grid grid-cols-3 gap-2">
              <label className="block">
                <span className="text-[11px] text-slate-600">Boost (bar)</span>
                <input type="number" step={0.1} value={input.boostBar} onChange={(e) => set('boostBar', Number(e.target.value) || 0.5)} className="mt-0.5 w-full rounded border border-slate-300 px-2 py-1 text-xs font-mono" />
              </label>
              <label className="block col-span-2">
                <span className="text-[11px] text-slate-600">Core Style</span>
                <select value={input.icCoreType} onChange={(e) => set('icCoreType', e.target.value as IntercoolerCoreType)} className="mt-0.5 w-full rounded border border-slate-300 px-2 py-1 text-xs bg-white">
                  <option value="bar-plate">Air-to-Air Bar &amp; Plate</option>
                  <option value="tube-fin">Air-to-Air Tube &amp; Fin</option>
                  <option value="water-to-air">Water-to-Air Charge Cooler</option>
                </select>
              </label>
              <label className="block">
                <span className="text-[11px] text-slate-600">W (mm)</span>
                <input type="number" value={input.icCoreWidthMm} onChange={(e) => set('icCoreWidthMm', Number(e.target.value) || 500)} className="mt-0.5 w-full rounded border border-slate-300 px-2 py-1 text-xs font-mono" />
              </label>
              <label className="block">
                <span className="text-[11px] text-slate-600">H (mm)</span>
                <input type="number" value={input.icCoreHeightMm} onChange={(e) => set('icCoreHeightMm', Number(e.target.value) || 260)} className="mt-0.5 w-full rounded border border-slate-300 px-2 py-1 text-xs font-mono" />
              </label>
              <label className="block">
                <span className="text-[11px] text-slate-600">Thick (mm)</span>
                <input type="number" value={input.icCoreThickMm} onChange={(e) => set('icCoreThickMm', Number(e.target.value) || 76)} className="mt-0.5 w-full rounded border border-slate-300 px-2 py-1 text-xs font-mono" />
              </label>
            </div>
          </div>
        )}

        <div className="border-t border-slate-100 pt-2.5 space-y-2">
          <div className="text-[11px] font-bold uppercase tracking-wider text-amber-700">Engine Oil Cooler</div>
          <div className="grid grid-cols-2 gap-2">
            <label className="block">
              <span className="text-[11px] text-slate-600">Matrix Width (mm)</span>
              <input type="number" value={input.oilCoolerWidthMm} onChange={(e) => set('oilCoolerWidthMm', Number(e.target.value) || 235)} className="mt-0.5 w-full rounded border border-slate-300 px-2 py-1 text-xs font-mono" />
            </label>
            <label className="block">
              <span className="text-[11px] text-slate-600">Cooler Rows (Setrab/Mocal)</span>
              <input type="number" value={input.oilCoolerRows} onChange={(e) => set('oilCoolerRows', Number(e.target.value) || 16)} className="mt-0.5 w-full rounded border border-slate-300 px-2 py-1 text-xs font-mono" />
            </label>
          </div>
        </div>
      </div>

      {/* Right Thermal Capacity Dashboard */}
      <div className="lg:col-span-7 space-y-4">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          <div className="bg-white border border-slate-200 rounded-lg p-3">
            <div className="text-[10.5px] font-bold uppercase text-slate-500">Coolant Heat Load</div>
            <div className="text-lg font-bold font-mono text-slate-900 mt-0.5">{res.coolantHeatRejectKw.toFixed(0)} kW</div>
            <div className="text-[11px] text-slate-500">{Math.round(res.coolantHeatRejectBtuHr / 1000)}k BTU/hr</div>
          </div>
          <div className="bg-white border border-slate-200 rounded-lg p-3">
            <div className="text-[10.5px] font-bold uppercase text-slate-500">Pump / Hose Target</div>
            <div className="text-lg font-bold font-mono text-blue-700 mt-0.5">{res.recommendedPumpLpm.toFixed(0)} L/m</div>
            <div className="text-[11px] text-slate-500">Header Ø{fmtLen(res.radHeaderInletMm, unit, 0, 2)}</div>
          </div>
          <div className="bg-white border border-slate-200 rounded-lg p-3">
            <div className="text-[10.5px] font-bold uppercase text-slate-500">Charge Air Drop</div>
            <div className="text-lg font-bold font-mono text-teal-700 mt-0.5">
              {res.isBoosted ? `${res.icOutletTempC.toFixed(0)}°C` : 'N/A'}
            </div>
            <div className="text-[11px] text-slate-500">
              {res.isBoosted ? `From ${res.compressorOutletTempC.toFixed(0)}°C (${res.icThermalEfficiencyPct.toFixed(0)}%)` : 'Naturally Aspirated'}
            </div>
          </div>
          <div className="bg-white border border-slate-200 rounded-lg p-3">
            <div className="text-[10.5px] font-bold uppercase text-slate-500">Oil Cooler Spec</div>
            <div className="text-lg font-bold font-mono text-amber-700 mt-0.5">≥ {res.oilRequiredRows} Rows</div>
            <div className="text-[11px] text-slate-500">{res.oilHeatRejectKw.toFixed(1)} kW · {res.recommendedOilAnSize}</div>
          </div>
        </div>

        {/* Visual Capacity Margin Bars */}
        <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
          <h3 className="text-xs font-bold uppercase tracking-wide text-slate-700">
            Thermal Packaging &amp; Capacity Margins
          </h3>
          {[
            {
              label: `Radiator Core Area (${Math.round(res.radFrontalAreaCm2)} cm² vs ${Math.round(res.radRequiredAreaCm2)} cm² req)`,
              margin: res.radCapacityMarginPct,
            },
            {
              label: `Electric Fan Airflow (${input.fanCfm} CFM vs ${res.recommendedFanCfm} CFM req)`,
              margin: res.fanMarginPct,
            },
            ...(res.isBoosted
              ? [
                  {
                    label: `Intercooler Core Volume (${res.icCoreVolumeL.toFixed(1)} L vs ${res.icRequiredVolumeL.toFixed(1)} L req · ΔP ${res.icPressureDropBar.toFixed(2)} bar)`,
                    margin: res.icMarginPct,
                  },
                ]
              : []),
            {
              label: `Oil Cooler Matrix (${input.oilCoolerRows} rows vs ${res.oilRequiredRows} rows req)`,
              margin: res.oilMarginPct,
            },
          ].map((row, idx) => (
            <div key={idx} className="space-y-1">
              <div className="flex justify-between text-xs">
                <span className="font-medium text-slate-700">{row.label}</span>
                <span className={`font-mono font-bold ${row.margin >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}>
                  {row.margin >= 0 ? '+' : ''}
                  {row.margin.toFixed(0)}%
                </span>
              </div>
              <div className="h-2.5 bg-slate-100 rounded overflow-hidden">
                <div
                  className={`h-full rounded ${row.margin >= 10 ? 'bg-emerald-500' : row.margin >= 0 ? 'bg-blue-500' : 'bg-rose-500'}`}
                  style={{ width: `${barPct(row.margin)}%` }}
                />
              </div>
            </div>
          ))}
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
          {res.recommendations.map((n, idx) => (
            <div key={idx} className="flex items-start gap-2 text-xs text-slate-700">
              <CheckCircle2 className="w-3.5 h-3.5 text-blue-600 shrink-0 mt-0.5" />
              <span>{n}</span>
            </div>
          ))}
        </div>

        <EngineeringAssumptionTable
          title="Cooling & Intercooler SI Parameter & Assumption Table (ISO 2533 / SAE J1393)"
          rows={res.parameterAssumptions}
          verified={Boolean(input.verifiedParameters)}
          onToggleVerified={(v) => set('verifiedParameters', v)}
        />
      </div>
    </div>
  );
};

// ============================================================================
// REF 37: INTAKE PLENUM, VELOCITY STACK & RUNNER LENGTH
// ============================================================================

export const IntakePlenumPanel: React.FC<{
  unit: UnitSystem;
  input: IntakePlenumInput;
  onChange: (next: IntakePlenumInput) => void;
}> = ({ unit, input, onChange }) => {
  const res = useMemo(() => calculateIntakePlenum(input), [input]);
  const set = <K extends keyof IntakePlenumInput>(k: K, v: IntakePlenumInput[K]) =>
    onChange({ ...input, [k]: v });

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
      <div className="lg:col-span-5 bg-white border border-slate-200 rounded-lg p-4 space-y-3.5">
        <div className="flex items-center gap-2 border-b border-slate-100 pb-2">
          <Wind className="w-4 h-4 text-blue-600" />
          <h2 className="text-sm font-bold text-slate-900">Engine &amp; Acoustic Tuning Inputs</h2>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <label className="block col-span-2">
            <span className="text-[11px] font-semibold text-slate-600">Induction Architecture</span>
            <select
              value={input.architecture}
              onChange={(e) => set('architecture', e.target.value as IntakeArchitecture)}
              className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5 text-xs bg-white"
            >
              <option value="na-itb">Naturally Aspirated — Individual Throttle Bodies (ITBs)</option>
              <option value="na-plenum">Naturally Aspirated — Single Throttle Plenum</option>
              <option value="turbo-plenum">Turbocharged — Pressure Plenum</option>
              <option value="supercharged-plenum">Supercharged — Pressure Plenum</option>
            </select>
          </label>
          <label className="block">
            <span className="text-[11px] font-semibold text-slate-600">Cylinders</span>
            <input type="number" min={1} max={12} value={input.cylinders} onChange={(e) => set('cylinders', Number(e.target.value) || 4)} className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5 text-xs font-mono" />
          </label>
          <label className="block">
            <span className="text-[11px] font-semibold text-slate-600">Displacement (cc)</span>
            <input type="number" step={50} value={input.displacementCc} onChange={(e) => set('displacementCc', Number(e.target.value) || 2000)} className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5 text-xs font-mono" />
          </label>
          <label className="block">
            <span className="text-[11px] font-semibold text-slate-600">Peak Power Target RPM</span>
            <input type="number" step={100} value={input.targetPeakPowerRpm} onChange={(e) => set('targetPeakPowerRpm', Number(e.target.value) || 7000)} className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5 text-xs font-mono" />
          </label>
          <label className="block">
            <span className="text-[11px] font-semibold text-slate-600">Reflective Harmonic</span>
            <select value={input.harmonicOrder} onChange={(e) => set('harmonicOrder', Number(e.target.value) as 2 | 3 | 4)} className="mt-1 w-full rounded border border-slate-300 px-2 py-1.5 text-xs bg-white">
              <option value={2}>2nd Harmonic (Long / Max Ram)</option>
              <option value={3}>3rd Harmonic (All-Round Race)</option>
              <option value={4}>4th Harmonic (Short / Compact)</option>
            </select>
          </label>
          <label className="block">
            <span className="text-[11px] font-semibold text-slate-600">Intake Valves / Cyl</span>
            <select value={input.intakeValvesPerCyl} onChange={(e) => set('intakeValvesPerCyl', Number(e.target.value) as 1 | 2)} className="mt-1 w-full rounded border border-slate-300 px-2 py-1.5 text-xs bg-white">
              <option value={2}>2 Valves (4V/cyl DOHC)</option>
              <option value={1}>1 Valve (2V/cyl SOHC/OHV)</option>
            </select>
          </label>
          <label className="block">
            <span className="text-[11px] font-semibold text-slate-600">Intake Valve OD (mm)</span>
            <input type="number" step={0.5} value={input.intakeValveDiaMm} onChange={(e) => set('intakeValveDiaMm', Number(e.target.value) || 34)} className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5 text-xs font-mono" />
          </label>
          <label className="block">
            <span className="text-[11px] font-semibold text-slate-600">Head Port Length (mm)</span>
            <input type="number" value={input.headPortLengthMm} onChange={(e) => set('headPortLengthMm', Number(e.target.value) || 105)} className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5 text-xs font-mono" />
          </label>
          <label className="block">
            <span className="text-[11px] font-semibold text-slate-600">Cam Duration (Adv. °)</span>
            <input type="number" step={2} value={input.camAdvertisedDurationDeg} onChange={(e) => set('camAdvertisedDurationDeg', Number(e.target.value) || 276)} className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5 text-xs font-mono" />
          </label>
          <label className="block">
            <span className="text-[11px] font-semibold text-slate-600">Intake Air Temp (°C)</span>
            <input type="number" value={input.intakeAirTempC} onChange={(e) => set('intakeAirTempC', Number(e.target.value) || 30)} className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5 text-xs font-mono" />
          </label>
          <label className="block">
            <span className="text-[11px] font-semibold text-slate-600">Plenum Vol Ratio (×Disp)</span>
            <input type="number" step={0.05} value={input.plenumVolumeRatio} onChange={(e) => set('plenumVolumeRatio', Number(e.target.value) || 1.2)} className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5 text-xs font-mono" />
          </label>
        </div>
      </div>

      <div className="lg:col-span-7 space-y-4">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          <div className="bg-white border border-slate-200 rounded-lg p-3">
            <div className="text-[10.5px] font-bold uppercase text-slate-500">External Runner</div>
            <div className="text-lg font-bold font-mono text-blue-700 mt-0.5">
              {fmtLen(res.externalRunnerLengthMm, unit, 0, 2)}
            </div>
            <div className="text-[11px] text-slate-500">Total {fmtLen(res.totalTunedLengthMm, unit, 0, 2)}</div>
          </div>
          <div className="bg-white border border-slate-200 rounded-lg p-3">
            <div className="text-[10.5px] font-bold uppercase text-slate-500">Runner ID</div>
            <div className="text-lg font-bold font-mono text-slate-900 mt-0.5">
              {fmtLen(res.recommendedRunnerIdMm, unit, 1, 2)}
            </div>
            <div className="text-[11px] text-slate-500">Vel {res.meanGasVelocityMs.toFixed(0)} m/s</div>
          </div>
          <div className="bg-white border border-slate-200 rounded-lg p-3">
            <div className="text-[10.5px] font-bold uppercase text-slate-500">Bellmouth Lip OD</div>
            <div className="text-lg font-bold font-mono text-teal-700 mt-0.5">
              {fmtLen(res.velocityStackLipOdMm, unit, 1, 2)}
            </div>
            <div className="text-[11px] text-slate-500">R{fmtLen(res.velocityStackFlareRadiusMm, unit, 1, 2)} · Clear ≥ {res.velocityStackClearanceToWallMm}mm</div>
          </div>
          <div className="bg-white border border-slate-200 rounded-lg p-3">
            <div className="text-[10.5px] font-bold uppercase text-slate-500">Plenum &amp; TB</div>
            <div className="text-lg font-bold font-mono text-amber-700 mt-0.5">
              {res.recommendedPlenumVolumeL.toFixed(2)} L
            </div>
            <div className="text-[11px] text-slate-500">
              {input.architecture === 'na-itb' ? `ITB Ø${res.recommendedThrottleBodyMm}mm` : `Single TB Ø${res.recommendedThrottleBodyMm}mm`}
            </div>
          </div>
        </div>

        {/* Velocity Stack & Runner Cross-Section SVG */}
        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <h3 className="text-xs font-bold uppercase tracking-wide text-slate-700 mb-2">
            Bellmouth Velocity Stack &amp; Tuned Runner Section
          </h3>
          <svg viewBox="0 0 640 165" className="w-full h-40 bg-slate-50 rounded border border-slate-200">
            {/* Airbox / Plenum enclosure */}
            <rect x={28} y={22} width={165} height={116} rx={10} fill="#e0f2fe" stroke="#0284c7" strokeWidth={1.5} strokeDasharray="5,3" />
            <text x={38} y={39} fontSize={9.5} fontWeight={700} fill="#0369a1">PLENUM / AIRBOX ({res.recommendedPlenumVolumeL.toFixed(1)} L)</text>
            {/* Clearance dimension */}
            <line x1={32} y1={80} x2={112} y2={80} stroke="#dc2626" strokeWidth={1.2} />
            <text x={38} y={74} fontSize={9} fontFamily="monospace" fill="#dc2626">≥ {res.velocityStackClearanceToWallMm}mm</text>
            {/* Bellmouth flare */}
            <path d="M 114 48 Q 134 50 144 62 L 385 65 L 385 95 L 144 98 Q 134 110 114 112" fill="#cbd5e1" stroke="#0f172a" strokeWidth={1.8} />
            {/* Head flange & internal port */}
            <rect x={385} y={42} width={14} height={76} fill="#94a3b8" stroke="#0f172a" strokeWidth={1.4} />
            <path d="M 399 65 L 545 68 L 570 98 L 545 98 L 399 95 Z" fill="#e2e8f0" stroke="#475569" strokeWidth={1.4} />
            {/* Intake Valve */}
            <line x1={554} y1={42} x2={554} y2={108} stroke="#ea580c" strokeWidth={3} />
            <line x1={536} y1={108} x2={572} y2={108} stroke="#ea580c" strokeWidth={4} />
            {/* Dimension arrows */}
            <line x1={114} y1={146} x2={385} y2={146} stroke="#2563eb" strokeWidth={1.6} />
            <text x={180} y={158} fontSize={10} fontFamily="monospace" fontWeight={700} fill="#1d4ed8">
              Fab Runner: {fmtLen(res.externalRunnerLengthMm, unit, 0, 2)}
            </text>
            <line x1={399} y1={146} x2={554} y2={146} stroke="#475569" strokeWidth={1.6} />
            <text x={425} y={158} fontSize={10} fontFamily="monospace" fill="#334155">
              Head Port: {fmtLen(input.headPortLengthMm, unit, 0, 2)}
            </text>
          </svg>
        </div>

        {/* Harmonic Order Comparison Table */}
        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <table className="w-full text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
              <tr>
                <th className="text-left px-3 py-2 font-semibold">Harmonic</th>
                <th className="text-right px-3 py-2 font-semibold">Total Length</th>
                <th className="text-right px-3 py-2 font-semibold">External Runner</th>
                <th className="text-left px-3 py-2 font-semibold">Packaging Characteristic</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {res.harmonicTable.map((row) => (
                <tr
                  key={row.harmonic}
                  className={row.harmonic === input.harmonicOrder ? 'bg-blue-50/70 font-semibold' : ''}
                >
                  <td className="px-3 py-2 font-mono">{row.harmonic}th Order</td>
                  <td className="px-3 py-2 text-right font-mono">{fmtLen(row.totalLengthMm, unit, 0, 2)}</td>
                  <td className="px-3 py-2 text-right font-mono text-blue-700">{fmtLen(row.externalRunnerMm, unit, 0, 2)}</td>
                  <td className="px-3 py-2 text-slate-600">{row.note}</td>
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
// REF 38: PEDAL BOX & HYDRAULIC CLUTCH SIZING
// ============================================================================

export const PedalBoxClutchPanel: React.FC<{
  unit: UnitSystem;
  input: PedalBoxClutchInput;
  onChange: (next: PedalBoxClutchInput) => void;
}> = ({ unit, input, onChange }) => {
  const res = useMemo(() => calculatePedalBoxClutch(input), [input]);
  const set = <K extends keyof PedalBoxClutchInput>(k: K, v: PedalBoxClutchInput[K]) =>
    onChange({ ...input, [k]: v });

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
      <div className="lg:col-span-5 bg-white border border-slate-200 rounded-lg p-4 space-y-3.5">
        <div className="flex items-center justify-between border-b border-slate-100 pb-2">
          <div className="flex items-center gap-2">
            <Sliders className="w-4 h-4 text-blue-600" />
            <h2 className="text-sm font-bold text-slate-900">Pedal Box &amp; Clutch Hydraulics</h2>
          </div>
          <span
            className={`px-2 py-0.5 text-[11px] font-bold rounded ${
              res.disengagesCleanly && !res.overstrokesClutch
                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                : 'bg-amber-50 text-amber-800 border border-amber-200'
            }`}
          >
            {!res.disengagesCleanly
              ? 'DRAG RISK'
              : res.overstrokesClutch
              ? 'FIT PEDAL STOP'
              : 'RELEASE OK'}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <label className="block">
            <span className="text-[11px] font-semibold text-slate-600">Pedal Ratio (e.g. 6.0:1)</span>
            <input type="number" step={0.1} value={input.pedalRatio} onChange={(e) => set('pedalRatio', Number(e.target.value) || 5.5)} className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5 text-xs font-mono" />
          </label>
          <label className="block">
            <span className="text-[11px] font-semibold text-slate-600">Max Pedal Travel (mm)</span>
            <input type="number" value={input.maxPedalTravelMm} onChange={(e) => set('maxPedalTravelMm', Number(e.target.value) || 130)} className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5 text-xs font-mono" />
          </label>
          <label className="block">
            <span className="text-[11px] font-semibold text-slate-600">Master Cylinder Bore</span>
            <select value={input.masterBoreIn} onChange={(e) => set('masterBoreIn', Number(e.target.value))} className="mt-1 w-full rounded border border-slate-300 px-2 py-1.5 text-xs bg-white font-mono">
              {STANDARD_CLUTCH_MASTER_BORES_IN.map((b) => (
                <option key={b} value={b}>
                  {b.toFixed(3)}&quot; ({(b * 25.4).toFixed(1)} mm)
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="text-[11px] font-semibold text-slate-600">Slave Cylinder Type</span>
            <select value={input.slaveType} onChange={(e) => set('slaveType', e.target.value as ClutchSlaveArchitecture)} className="mt-1 w-full rounded border border-slate-300 px-2 py-1.5 text-xs bg-white">
              <option value="concentric-csc">Concentric Hydraulic (CSC / Tilton / AP)</option>
              <option value="external-fork">External Pushrod Slave + Fork</option>
            </select>
          </label>

          {input.slaveType === 'concentric-csc' ? (
            <label className="block col-span-2">
              <span className="text-[11px] font-semibold text-slate-600">CSC Effective Annular Area (mm²)</span>
              <input type="number" step={10} value={input.cscAnnularAreaMm2} onChange={(e) => set('cscAnnularAreaMm2', Number(e.target.value) || 645)} className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5 text-xs font-mono" />
            </label>
          ) : (
            <>
              <label className="block">
                <span className="text-[11px] font-semibold text-slate-600">Slave Bore (mm)</span>
                <input type="number" step={0.5} value={input.slaveBoreMm} onChange={(e) => set('slaveBoreMm', Number(e.target.value) || 22.2)} className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5 text-xs font-mono" />
              </label>
              <label className="block">
                <span className="text-[11px] font-semibold text-slate-600">Fork Lever Ratio</span>
                <input type="number" step={0.05} value={input.forkLeverRatio} onChange={(e) => set('forkLeverRatio', Number(e.target.value) || 1.45)} className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5 text-xs font-mono" />
              </label>
            </>
          )}

          <label className="block">
            <span className="text-[11px] font-semibold text-slate-600">Bearing Release Load (N)</span>
            <input type="number" step={100} value={input.bearingLoadN} onChange={(e) => set('bearingLoadN', Number(e.target.value) || 2400)} className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5 text-xs font-mono" />
          </label>
          <label className="block">
            <span className="text-[11px] font-semibold text-slate-600">Req. Release Stroke (mm)</span>
            <input type="number" step={0.5} value={input.requiredBearingTravelMm} onChange={(e) => set('requiredBearingTravelMm', Number(e.target.value) || 9.5)} className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5 text-xs font-mono" />
          </label>
          <label className="block">
            <span className="text-[11px] font-semibold text-slate-600">Air Gap / Free Play (mm)</span>
            <input type="number" step={0.2} value={input.freePlayMm} onChange={(e) => set('freePlayMm', Number(e.target.value) || 1.5)} className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5 text-xs font-mono" />
          </label>
          <label className="block">
            <span className="text-[11px] font-semibold text-slate-600">Over-Stroke Limit (mm)</span>
            <input type="number" step={0.5} value={input.maxOverstrokeMm} onChange={(e) => set('maxOverstrokeMm', Number(e.target.value) || 13)} className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5 text-xs font-mono" />
          </label>
        </div>
      </div>

      <div className="lg:col-span-7 space-y-4">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          <div className="bg-white border border-slate-200 rounded-lg p-3">
            <div className="text-[10.5px] font-bold uppercase text-slate-500">Effective Release</div>
            <div className={`text-lg font-bold font-mono mt-0.5 ${res.disengagesCleanly ? 'text-emerald-700' : 'text-rose-700'}`}>
              {fmtLen(res.effectiveReleaseTravelMm, unit, 1, 2)}
            </div>
            <div className="text-[11px] text-slate-500">Req ≥ {fmtLen(input.requiredBearingTravelMm, unit, 1, 2)}</div>
          </div>
          <div className="bg-white border border-slate-200 rounded-lg p-3">
            <div className="text-[10.5px] font-bold uppercase text-slate-500">Pedal Effort</div>
            <div className="text-lg font-bold font-mono text-slate-900 mt-0.5">
              {Math.round(res.pedalForceN)} N
            </div>
            <div className="text-[11px] text-slate-500">{Math.round(res.pedalForceLbf)} lbf foot force</div>
          </div>
          <div className="bg-white border border-slate-200 rounded-lg p-3">
            <div className="text-[10.5px] font-bold uppercase text-slate-500">Pedal Stop Bolt</div>
            <div className="text-lg font-bold font-mono text-amber-700 mt-0.5">
              {fmtLen(res.pedalStopTravelMm, unit, 0, 2)}
            </div>
            <div className="text-[11px] text-slate-500">Set stop @ footpad</div>
          </div>
          <div className="bg-white border border-slate-200 rounded-lg p-3">
            <div className="text-[10.5px] font-bold uppercase text-slate-500">Line Pressure</div>
            <div className="text-lg font-bold font-mono text-blue-700 mt-0.5">
              {res.linePressureBar.toFixed(0)} bar
            </div>
            <div className="text-[11px] text-slate-500">{Math.round(res.linePressurePsi)} PSI · {res.fluidDisplacedCc.toFixed(1)} cc</div>
          </div>
        </div>

        {/* Standard Master Bore Trade-Off Matrix */}
        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-3 py-2 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
            <span className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
              <Gauge className="w-3.5 h-3.5 text-blue-600" />
              Master Cylinder Bore Comparison (Click Row to Apply)
            </span>
            <span className="text-[11px] font-semibold text-emerald-700">
              Recommended: {res.recommendedBoreIn.toFixed(3)}&quot;
            </span>
          </div>
          <table className="w-full text-xs">
            <thead className="bg-slate-50/70 border-b border-slate-200 text-slate-600">
              <tr>
                <th className="text-left px-3 py-2">Bore</th>
                <th className="text-right px-3 py-2">Total Bearing Stroke</th>
                <th className="text-right px-3 py-2">Pedal Force</th>
                <th className="text-right px-3 py-2">Line Pressure</th>
                <th className="text-left px-3 py-2">Assessment</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {res.boreComparison.map((row) => (
                <tr
                  key={row.boreIn}
                  onClick={() => set('masterBoreIn', row.boreIn)}
                  className={`cursor-pointer hover:bg-blue-50/50 ${
                    Math.abs(row.boreIn - input.masterBoreIn) < 0.001 ? 'bg-blue-50 font-semibold' : ''
                  }`}
                >
                  <td className="px-3 py-2 font-mono">{row.boreIn.toFixed(3)}&quot; ({row.boreMm.toFixed(1)} mm)</td>
                  <td className="px-3 py-2 text-right font-mono">{row.bearingStrokeMm.toFixed(1)} mm</td>
                  <td className="px-3 py-2 text-right font-mono">{Math.round(row.pedalForceN)} N</td>
                  <td className="px-3 py-2 text-right font-mono">{row.linePressureBar.toFixed(0)} bar</td>
                  <td className="px-3 py-2">
                    <span
                      className={`px-1.5 py-0.5 rounded text-[10.5px] font-semibold ${
                        row.verdict === 'Optimal Match'
                          ? 'bg-emerald-50 text-emerald-700'
                          : row.verdict.includes('Short')
                          ? 'bg-rose-50 text-rose-700'
                          : 'bg-amber-50 text-amber-800'
                      }`}
                    >
                      {row.verdict}
                    </span>
                  </td>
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
