import React from 'react';
import { AlertTriangle, CheckCircle2, Download, Plus, Trash2 } from 'lucide-react';
import { UnitSystem } from '../types/engineering';
import { fmtLen } from '../utils/engineeringRefMath';
import { fmtMass } from '../utils/raceRallyRefMath';
import {
  BellhousingAdapterInput,
  calculateBellhousingAdapter,
  calculateCamValveShim,
  calculateCompressionQuench,
  calculateInjectorFuelPump,
  calculatePulleyBeltDrive,
  CAM_SHIM_PRESETS,
  CamValveShimInput,
  COMPRESSION_PRESETS,
  CompressionQuenchInput,
  ENGINE_BELLHOUSING_PATTERNS,
  FuelChemistry,
  GEARBOX_BELLHOUSING_PATTERNS,
  INJECTOR_PRESETS,
  InjectorFuelPumpInput,
  PULLEY_BELT_PRESETS,
  PulleyBeltDriveInput,
} from '../utils/engineSwapMath';
import { exportBellhousingAdapterDXF } from '../utils/engineChassisExporters';
import {
  generateBellhousingCadQueryScript,
  generateBellhousingOpenScadScript,
} from '../utils/hardwareCadScriptExporter';
import { downloadCadScriptArtifact } from '../utils/hardwareCadDownloads';

// ============================================================================
// REF 44: COMPRESSION RATIO, QUENCH & DYNAMIC CR CALCULATOR
// ============================================================================

export const CompressionQuenchPanel: React.FC<{
  input: CompressionQuenchInput;
  onChange: (next: CompressionQuenchInput) => void;
  unit: UnitSystem;
}> = ({ input, onChange, unit }) => {
  const res = calculateCompressionQuench(input);
  const up = <K extends keyof CompressionQuenchInput>(k: K, v: CompressionQuenchInput[K]) =>
    onChange({ ...input, [k]: v });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 mr-1">
          Engine Preset:
        </span>
        {Object.entries(COMPRESSION_PRESETS).map(([key, p]) => (
          <button
            key={key}
            type="button"
            onClick={() => onChange({ ...p })}
            className={`px-2.5 py-1 text-[11px] font-medium rounded border cursor-pointer transition ${
              input.presetName === p.presetName
                ? 'bg-blue-600 text-white border-blue-600'
                : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
            }`}
          >
            {p.presetName.split('(')[0].trim()}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-5 bg-slate-50 border border-slate-200 rounded-md p-3 space-y-2.5">
          <div className="text-xs font-bold text-slate-800 uppercase tracking-wide">
            Cylinder &amp; Chamber Geometry
          </div>
          <div className="grid grid-cols-2 gap-2">
            <label className="text-[11px] text-slate-600">
              Cylinders
              <input
                type="number"
                min={1}
                max={12}
                value={input.cylinders}
                onChange={(e) => up('cylinders', Math.max(1, Number(e.target.value) || 4))}
                className="mt-0.5 w-full px-2 py-1 text-xs font-mono bg-white border border-slate-300 rounded"
              />
            </label>
            <label className="text-[11px] text-slate-600">
              Fuel Grade
              <select
                value={input.fuelType}
                onChange={(e) => up('fuelType', e.target.value as CompressionQuenchInput['fuelType'])}
                className="mt-0.5 w-full px-2 py-1 text-xs bg-white border border-slate-300 rounded"
              >
                <option value="pump-95ron">95 RON / 91 AKI Pump</option>
                <option value="pump-98ron">98-99 RON / 93 AKI Super</option>
                <option value="e85">E85 Ethanol Blend</option>
                <option value="race-102">102+ RON Race Fuel</option>
              </select>
            </label>
            <label className="text-[11px] text-slate-600">
              Bore (mm)
              <input
                type="number"
                step={0.1}
                value={input.boreMm}
                onChange={(e) => up('boreMm', Number(e.target.value) || 86)}
                className="mt-0.5 w-full px-2 py-1 text-xs font-mono bg-white border border-slate-300 rounded"
              />
            </label>
            <label className="text-[11px] text-slate-600">
              Stroke (mm)
              <input
                type="number"
                step={0.1}
                value={input.strokeMm}
                onChange={(e) => up('strokeMm', Number(e.target.value) || 86)}
                className="mt-0.5 w-full px-2 py-1 text-xs font-mono bg-white border border-slate-300 rounded"
              />
            </label>
            <label className="text-[11px] text-slate-600">
              Con-Rod C-to-C (mm)
              <input
                type="number"
                step={0.5}
                value={input.rodLengthMm}
                onChange={(e) => up('rodLengthMm', Number(e.target.value) || 145)}
                className="mt-0.5 w-full px-2 py-1 text-xs font-mono bg-white border border-slate-300 rounded"
              />
            </label>
            <label className="text-[11px] text-slate-600">
              Head Chamber (cc)
              <input
                type="number"
                step={0.5}
                value={input.headChamberCc}
                onChange={(e) => up('headChamberCc', Number(e.target.value) || 48)}
                className="mt-0.5 w-full px-2 py-1 text-xs font-mono bg-white border border-slate-300 rounded"
              />
            </label>
            <label className="text-[11px] text-slate-600">
              Piston Dish (+) / Dome (−) cc
              <input
                type="number"
                step={0.5}
                value={input.pistonDomeOrDishCc}
                onChange={(e) => up('pistonDomeOrDishCc', Number(e.target.value) || 0)}
                className="mt-0.5 w-full px-2 py-1 text-xs font-mono bg-white border border-slate-300 rounded"
              />
            </label>
            <label className="text-[11px] text-slate-600">
              Deck Clearance (+below / −above mm)
              <input
                type="number"
                step={0.05}
                value={input.deckClearanceMm}
                onChange={(e) => up('deckClearanceMm', Number(e.target.value) || 0)}
                className="mt-0.5 w-full px-2 py-1 text-xs font-mono bg-white border border-slate-300 rounded"
              />
            </label>
            <label className="text-[11px] text-slate-600">
              Gasket Bore (mm)
              <input
                type="number"
                step={0.1}
                value={input.gasketBoreMm}
                onChange={(e) => up('gasketBoreMm', Number(e.target.value) || 87)}
                className="mt-0.5 w-full px-2 py-1 text-xs font-mono bg-white border border-slate-300 rounded"
              />
            </label>
            <label className="text-[11px] text-slate-600">
              Compressed Gasket (mm)
              <input
                type="number"
                step={0.05}
                value={input.gasketThicknessMm}
                onChange={(e) => up('gasketThicknessMm', Number(e.target.value) || 1.0)}
                className="mt-0.5 w-full px-2 py-1 text-xs font-mono bg-white border border-slate-300 rounded"
              />
            </label>
            <label className="text-[11px] text-slate-600">
              Intake Valve Close (° ABDC)
              <input
                type="number"
                step={1}
                value={input.ivcAngleAbdcDeg}
                onChange={(e) => up('ivcAngleAbdcDeg', Number(e.target.value) || 60)}
                className="mt-0.5 w-full px-2 py-1 text-xs font-mono bg-white border border-slate-300 rounded"
              />
            </label>
            <label className="text-[11px] text-slate-600">
              Boost Pressure (bar, 0=NA)
              <input
                type="number"
                step={0.1}
                min={0}
                value={input.boostBar}
                onChange={(e) => up('boostBar', Math.max(0, Number(e.target.value) || 0))}
                className="mt-0.5 w-full px-2 py-1 text-xs font-mono bg-white border border-slate-300 rounded"
              />
            </label>
          </div>
        </div>

        <div className="lg:col-span-7 space-y-3">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            <div className="bg-blue-50 border border-blue-200 rounded p-2.5">
              <div className="text-[10px] font-semibold text-blue-700 uppercase">Static CR</div>
              <div className="text-lg font-bold font-mono text-blue-950">
                {res.staticCr.toFixed(2)}:1
              </div>
              <div className="text-[10px] text-blue-700">
                Clearance {res.totalClearanceVolumeCc.toFixed(1)} cc
              </div>
            </div>
            <div className="bg-emerald-50 border border-emerald-200 rounded p-2.5">
              <div className="text-[10px] font-semibold text-emerald-700 uppercase">Dynamic CR</div>
              <div className="text-lg font-bold font-mono text-emerald-950">
                {res.dynamicCr.toFixed(2)}:1
              </div>
              <div className="text-[10px] text-emerald-700">
                IVC {input.ivcAngleAbdcDeg}° ABDC
              </div>
            </div>
            <div className="bg-slate-50 border border-slate-200 rounded p-2.5">
              <div className="text-[10px] font-semibold text-slate-600 uppercase">Quench Pad</div>
              <div className="text-lg font-bold font-mono text-slate-900">
                {fmtLen(res.quenchClearanceMm, unit, 2, 3)}
              </div>
              <div className="text-[10px] text-slate-600">{res.quenchStatus}</div>
            </div>
            <div className="bg-slate-50 border border-slate-200 rounded p-2.5">
              <div className="text-[10px] font-semibold text-slate-600 uppercase">Displacement</div>
              <div className="text-lg font-bold font-mono text-slate-900">
                {Math.round(res.totalDisplacementCc)} cc
              </div>
              <div className="text-[10px] text-slate-600">
                {res.totalDisplacementL.toFixed(2)} L · R/S {res.rodToStrokeRatio.toFixed(2)}
              </div>
            </div>
          </div>

          {/* TDC Quench & Combustion Chamber Cross-Section Schematic */}
          <div className="bg-white border border-slate-200 rounded-md p-3">
            <div className="text-[11px] font-semibold text-slate-700 mb-1.5">
              TDC Quench &amp; Clearance Stack-Up Schematic
            </div>
            <svg viewBox="0 0 420 140" className="w-full h-36 bg-slate-50 rounded border border-slate-200">
              {/* Cylinder head block */}
              <path
                d="M 40 16 L 380 16 L 380 54 L 275 54 Q 210 24 145 54 L 40 54 Z"
                fill="#cbd5e1"
                stroke="#334155"
                strokeWidth="1.5"
              />
              {/* Head gasket band */}
              <rect x="40" y="54" width="60" height="10" fill="#f59e0b" stroke="#92400e" strokeWidth="1" />
              <rect x="320" y="54" width="60" height="10" fill="#f59e0b" stroke="#92400e" strokeWidth="1" />
              {/* Block walls */}
              <rect x="40" y="64" width="64" height="66" fill="#94a3b8" stroke="#334155" strokeWidth="1.5" />
              <rect x="316" y="64" width="64" height="66" fill="#94a3b8" stroke="#334155" strokeWidth="1.5" />
              {/* Piston at TDC */}
              <path
                d={
                  input.pistonDomeOrDishCc > 1
                    ? 'M 106 72 L 146 72 L 156 84 L 264 84 L 274 72 L 314 72 L 314 128 L 106 128 Z'
                    : input.pistonDomeOrDishCc < -1
                      ? 'M 106 72 L 152 72 L 166 58 L 254 58 L 268 72 L 314 72 L 314 128 L 106 128 Z'
                      : 'M 106 72 L 314 72 L 314 128 L 106 128 Z'
                }
                fill="#e2e8f0"
                stroke="#0f172a"
                strokeWidth="1.5"
              />
              {/* Quench callout arrows */}
              <line x1="125" y1="54" x2="125" y2="72" stroke="#dc2626" strokeWidth="1.5" />
              <text x="132" y="66" fontSize="9.5" fontWeight="bold" fill="#b91c1c">
                Quench {res.quenchClearanceMm.toFixed(2)} mm
              </text>
              <text x="210" y="42" textAnchor="middle" fontSize="9.5" fill="#1e293b" fontWeight="bold">
                Chamber {input.headChamberCc.toFixed(1)} cc
              </text>
              <text x="210" y="108" textAnchor="middle" fontSize="10" fill="#0f172a" fontWeight="bold">
                PISTON AT TDC ({input.pistonDomeOrDishCc >= 0 ? `Dish +${input.pistonDomeOrDishCc}` : `Dome ${input.pistonDomeOrDishCc}`} cc)
              </text>
            </svg>
          </div>

          {res.warnings.length > 0 && (
            <div className="bg-amber-50 border border-amber-300 rounded-md p-2.5 space-y-1">
              {res.warnings.map((w, i) => (
                <div key={i} className="flex items-start gap-1.5 text-[11px] text-amber-900">
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                  <span>{w}</span>
                </div>
              ))}
            </div>
          )}
          <div className="bg-slate-50 border border-slate-200 rounded-md p-2.5 space-y-1 text-[11px] text-slate-600">
            {res.notes.map((n, i) => (
              <div key={i}>• {n}</div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// REF 45: FUEL INJECTOR & PUMP SIZING (PETROL / E85 / METHANOL)
// ============================================================================

export const InjectorFuelPumpPanel: React.FC<{
  input: InjectorFuelPumpInput;
  onChange: (next: InjectorFuelPumpInput) => void;
}> = ({ input, onChange }) => {
  const res = calculateInjectorFuelPump(input);
  const up = <K extends keyof InjectorFuelPumpInput>(k: K, v: InjectorFuelPumpInput[K]) =>
    onChange({ ...input, [k]: v });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 mr-1">
          Build Preset:
        </span>
        {Object.entries(INJECTOR_PRESETS).map(([key, p]) => (
          <button
            key={key}
            type="button"
            onClick={() => onChange({ ...p })}
            className={`px-2.5 py-1 text-[11px] font-medium rounded border cursor-pointer transition ${
              input.presetName === p.presetName
                ? 'bg-blue-600 text-white border-blue-600'
                : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
            }`}
          >
            {p.presetName.split('(')[0].trim()}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-5 bg-slate-50 border border-slate-200 rounded-md p-3 space-y-2.5">
          <div className="text-xs font-bold text-slate-800 uppercase tracking-wide">
            Power, Fuel &amp; Hardware Inputs
          </div>
          <div className="grid grid-cols-2 gap-2">
            <label className="text-[11px] text-slate-600">
              Target Flywheel HP
              <input
                type="number"
                step={10}
                value={input.targetFlywheelHp}
                onChange={(e) => up('targetFlywheelHp', Math.max(30, Number(e.target.value) || 200))}
                className="mt-0.5 w-full px-2 py-1 text-xs font-mono bg-white border border-slate-300 rounded"
              />
            </label>
            <label className="text-[11px] text-slate-600">
              Cylinders
              <input
                type="number"
                min={1}
                max={12}
                value={input.cylinders}
                onChange={(e) => up('cylinders', Math.max(1, Number(e.target.value) || 4))}
                className="mt-0.5 w-full px-2 py-1 text-xs font-mono bg-white border border-slate-300 rounded"
              />
            </label>
            <label className="text-[11px] text-slate-600">
              Induction
              <select
                value={input.induction}
                onChange={(e) => up('induction', e.target.value as InjectorFuelPumpInput['induction'])}
                className="mt-0.5 w-full px-2 py-1 text-xs bg-white border border-slate-300 rounded"
              >
                <option value="na">Naturally Aspirated</option>
                <option value="turbo">Turbocharged</option>
                <option value="supercharged">Supercharged</option>
              </select>
            </label>
            <label className="text-[11px] text-slate-600">
              Fuel Chemistry
              <select
                value={input.fuelType}
                onChange={(e) => up('fuelType', e.target.value as FuelChemistry)}
                className="mt-0.5 w-full px-2 py-1 text-xs bg-white border border-slate-300 rounded"
              >
                <option value="petrol">Pump Petrol / Race Gas</option>
                <option value="e85">E85 Ethanol</option>
                <option value="methanol">M1 Methanol</option>
              </select>
            </label>
            <label className="text-[11px] text-slate-600">
              Base Rail Pressure (bar)
              <input
                type="number"
                step={0.1}
                value={input.baseFuelPressureBar}
                onChange={(e) => up('baseFuelPressureBar', Number(e.target.value) || 3.0)}
                className="mt-0.5 w-full px-2 py-1 text-xs font-mono bg-white border border-slate-300 rounded"
              />
            </label>
            <label className="text-[11px] text-slate-600">
              Peak Boost (bar)
              <input
                type="number"
                step={0.1}
                min={0}
                value={input.boostPressureBar}
                onChange={(e) => up('boostPressureBar', Math.max(0, Number(e.target.value) || 0))}
                className="mt-0.5 w-full px-2 py-1 text-xs font-mono bg-white border border-slate-300 rounded"
              />
            </label>
            <label className="text-[11px] text-slate-600">
              FPR Type
              <select
                value={input.regulatorType}
                onChange={(e) =>
                  up('regulatorType', e.target.value as InjectorFuelPumpInput['regulatorType'])
                }
                className="mt-0.5 w-full px-2 py-1 text-xs bg-white border border-slate-300 rounded"
              >
                <option value="rising-rate-1to1">1:1 Boost-Referenced Return</option>
                <option value="fixed-returnless">Fixed Returnless Rail</option>
              </select>
            </label>
            <label className="text-[11px] text-slate-600">
              Max Duty Cycle (%)
              <input
                type="number"
                min={55}
                max={95}
                value={input.maxDutyCyclePct}
                onChange={(e) => up('maxDutyCyclePct', Number(e.target.value) || 80)}
                className="mt-0.5 w-full px-2 py-1 text-xs font-mono bg-white border border-slate-300 rounded"
              />
            </label>
            <label className="text-[11px] text-slate-600">
              Selected Injector (cc/min @ 3 bar)
              <input
                type="number"
                step={50}
                value={input.selectedInjectorCcMin}
                onChange={(e) => up('selectedInjectorCcMin', Number(e.target.value) || 550)}
                className="mt-0.5 w-full px-2 py-1 text-xs font-mono bg-white border border-slate-300 rounded"
              />
            </label>
            <label className="text-[11px] text-slate-600">
              Fuel Pump Rating (LPH @ 3 bar)
              <input
                type="number"
                step={10}
                value={input.selectedPumpLphAt3Bar}
                onChange={(e) => up('selectedPumpLphAt3Bar', Number(e.target.value) || 340)}
                className="mt-0.5 w-full px-2 py-1 text-xs font-mono bg-white border border-slate-300 rounded"
              />
            </label>
          </div>
        </div>

        <div className="lg:col-span-7 space-y-3">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            <div className="bg-blue-50 border border-blue-200 rounded p-2.5">
              <div className="text-[10px] font-semibold text-blue-700 uppercase">Min Injector</div>
              <div className="text-lg font-bold font-mono text-blue-950">
                {Math.ceil(res.requiredFlowPerInjectorCcMin)} cc
              </div>
              <div className="text-[10px] text-blue-700">
                {res.requiredFlowPerInjectorLbHr.toFixed(1)} lb/hr
              </div>
            </div>
            <div
              className={`border rounded p-2.5 ${
                res.projectedDutyCyclePct > input.maxDutyCyclePct
                  ? 'bg-red-50 border-red-300'
                  : 'bg-emerald-50 border-emerald-200'
              }`}
            >
              <div className="text-[10px] font-semibold uppercase text-slate-700">Duty Cycle</div>
              <div className="text-lg font-bold font-mono text-slate-950">
                {res.projectedDutyCyclePct.toFixed(1)}%
              </div>
              <div className="text-[10px] text-slate-600">
                Max ~{Math.round(res.maxHpOnSelectedInjectors)} HP
              </div>
            </div>
            <div
              className={`border rounded p-2.5 ${
                res.pumpHeadroomPct < 0
                  ? 'bg-red-50 border-red-300'
                  : 'bg-slate-50 border-slate-200'
              }`}
            >
              <div className="text-[10px] font-semibold uppercase text-slate-600">Pump Req</div>
              <div className="text-lg font-bold font-mono text-slate-900">
                {Math.round(res.requiredPumpFlowLph)} LPH
              </div>
              <div className="text-[10px] text-slate-600">
                Est {Math.round(res.estimatedPumpFlowAtPeakPressureLph)} @ {res.peakFuelPressureBar.toFixed(1)} bar
              </div>
            </div>
            <div className="bg-slate-50 border border-slate-200 rounded p-2.5">
              <div className="text-[10px] font-semibold uppercase text-slate-600">AN Lines</div>
              <div className="text-lg font-bold font-mono text-slate-900">
                {res.recommendedFeedAn}
              </div>
              <div className="text-[10px] text-slate-600">
                Return {res.recommendedReturnAn} · BSFC {res.bsfcLbHpHr.toFixed(2)}
              </div>
            </div>
          </div>

          {/* Duty cycle & pump headroom visual bars */}
          <div className="bg-white border border-slate-200 rounded-md p-3 space-y-2.5">
            <div>
              <div className="flex justify-between text-[11px] font-semibold text-slate-700 mb-1">
                <span>Injector Duty Cycle ({input.selectedInjectorCcMin} cc/min @ {res.effectiveRailDiffPressureBar.toFixed(1)} bar ΔP)</span>
                <span className="font-mono">{res.projectedDutyCyclePct.toFixed(1)}% / {input.maxDutyCyclePct}% target</span>
              </div>
              <div className="w-full h-3 bg-slate-100 rounded overflow-hidden border border-slate-200">
                <div
                  className={`h-full ${
                    res.projectedDutyCyclePct > input.maxDutyCyclePct ? 'bg-red-500' : 'bg-emerald-500'
                  }`}
                  style={{ width: `${Math.min(100, res.projectedDutyCyclePct)}%` }}
                />
              </div>
            </div>
            <div>
              <div className="flex justify-between text-[11px] font-semibold text-slate-700 mb-1">
                <span>Pump Utilization at {res.peakFuelPressureBar.toFixed(1)} bar Rail Pressure</span>
                <span className="font-mono">
                  {Math.round(res.requiredPumpFlowLph)} / {Math.round(res.estimatedPumpFlowAtPeakPressureLph)} LPH ({res.pumpHeadroomPct >= 0 ? `+${res.pumpHeadroomPct.toFixed(0)}%` : `${res.pumpHeadroomPct.toFixed(0)}%`})
                </span>
              </div>
              <div className="w-full h-3 bg-slate-100 rounded overflow-hidden border border-slate-200">
                <div
                  className={`h-full ${res.pumpHeadroomPct < 0 ? 'bg-red-500' : 'bg-blue-600'}`}
                  style={{
                    width: `${Math.min(100, (res.requiredPumpFlowLph / Math.max(1, res.estimatedPumpFlowAtPeakPressureLph)) * 100)}%`,
                  }}
                />
              </div>
            </div>
          </div>

          {res.warnings.length > 0 && (
            <div className="bg-amber-50 border border-amber-300 rounded-md p-2.5 space-y-1">
              {res.warnings.map((w, i) => (
                <div key={i} className="flex items-start gap-1.5 text-[11px] text-amber-900">
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                  <span>{w}</span>
                </div>
              ))}
            </div>
          )}
          <div className="bg-slate-50 border border-slate-200 rounded-md p-2.5 space-y-1 text-[11px] text-slate-600">
            {res.notes.map((n, i) => (
              <div key={i}>• {n}</div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// REF 46: PULLEY RATIO, ACCESSORY RPM & SERPENTINE / V-BELT LENGTH SOLVER
// ============================================================================

export const PulleyBeltDrivePanel: React.FC<{
  input: PulleyBeltDriveInput;
  onChange: (next: PulleyBeltDriveInput) => void;
  unit: UnitSystem;
}> = ({ input, onChange, unit }) => {
  const res = calculatePulleyBeltDrive(input);

  const updatePulley = (idx: number, patch: Partial<PulleyBeltDriveInput['pulleys'][number]>) => {
    const next = input.pulleys.map((p, i) => (i === idx ? { ...p, ...patch } : p));
    onChange({ ...input, pulleys: next });
  };

  // Compute SVG viewport framing
  const xs = input.pulleys.flatMap((p) => [p.xMm - p.diaMm / 2, p.xMm + p.diaMm / 2]);
  const ys = input.pulleys.flatMap((p) => [p.yMm - p.diaMm / 2, p.yMm + p.diaMm / 2]);
  const minX = Math.min(...xs) - 35;
  const maxX = Math.max(...xs) + 35;
  const minY = Math.min(...ys) - 35;
  const maxY = Math.max(...ys) + 35;
  const spanX = Math.max(200, maxX - minX);
  const spanY = Math.max(160, maxY - minY);
  const mapX = (x: number) => 20 + ((x - minX) / spanX) * 380;
  const mapY = (y: number) => 170 - ((y - minY) / spanY) * 150;
  const scaleR = Math.min(380 / spanX, 150 / spanY);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 mr-1">
          Drive Layout:
        </span>
        {Object.entries(PULLEY_BELT_PRESETS).map(([key, p]) => (
          <button
            key={key}
            type="button"
            onClick={() =>
              onChange({ ...p, pulleys: p.pulleys.map((n) => ({ ...n })) })
            }
            className={`px-2.5 py-1 text-[11px] font-medium rounded border cursor-pointer transition ${
              input.presetName === p.presetName
                ? 'bg-blue-600 text-white border-blue-600'
                : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
            }`}
          >
            {p.presetName.split('(')[0].trim()}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-6 bg-slate-50 border border-slate-200 rounded-md p-3 space-y-2.5">
          <div className="grid grid-cols-3 gap-2">
            <label className="text-[11px] text-slate-600">
              Redline RPM
              <input
                type="number"
                step={200}
                value={input.engineRedlineRpm}
                onChange={(e) => onChange({ ...input, engineRedlineRpm: Number(e.target.value) || 7000 })}
                className="mt-0.5 w-full px-2 py-1 text-xs font-mono bg-white border border-slate-300 rounded"
              />
            </label>
            <label className="text-[11px] text-slate-600">
              Belt Profile
              <select
                value={input.beltType}
                onChange={(e) =>
                  onChange({ ...input, beltType: e.target.value as PulleyBeltDriveInput['beltType'] })
                }
                className="mt-0.5 w-full px-2 py-1 text-xs bg-white border border-slate-300 rounded"
              >
                <option value="6pk-serpentine">6PK Serpentine</option>
                <option value="8pk-serpentine">8PK Heavy Serp</option>
                <option value="v-belt-13mm">13 mm V-Belt</option>
                <option value="toothed-gilmer">Toothed Gilmer</option>
              </select>
            </label>
            <label className="text-[11px] text-slate-600">
              Tensioner Travel (mm)
              <input
                type="number"
                value={input.tensionerTakeupMm}
                onChange={(e) => onChange({ ...input, tensionerTakeupMm: Number(e.target.value) || 20 })}
                className="mt-0.5 w-full px-2 py-1 text-xs font-mono bg-white border border-slate-300 rounded"
              />
            </label>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-[11px] border-collapse">
              <thead>
                <tr className="bg-slate-200/70 text-slate-700 text-left">
                  <th className="p-1.5">Pulley</th>
                  <th className="p-1.5">X (mm)</th>
                  <th className="p-1.5">Y (mm)</th>
                  <th className="p-1.5">Dia (mm)</th>
                  <th className="p-1.5">Max RPM</th>
                </tr>
              </thead>
              <tbody>
                {input.pulleys.map((p, idx) => (
                  <tr key={p.id} className="border-t border-slate-200">
                    <td className="p-1 font-medium text-slate-800">{p.label}</td>
                    <td className="p-1">
                      <input
                        type="number"
                        value={p.xMm}
                        onChange={(e) => updatePulley(idx, { xMm: Number(e.target.value) || 0 })}
                        className="w-16 px-1.5 py-0.5 font-mono bg-white border border-slate-300 rounded"
                      />
                    </td>
                    <td className="p-1">
                      <input
                        type="number"
                        value={p.yMm}
                        onChange={(e) => updatePulley(idx, { yMm: Number(e.target.value) || 0 })}
                        className="w-16 px-1.5 py-0.5 font-mono bg-white border border-slate-300 rounded"
                      />
                    </td>
                    <td className="p-1">
                      <input
                        type="number"
                        value={p.diaMm}
                        onChange={(e) => updatePulley(idx, { diaMm: Math.max(25, Number(e.target.value) || 60) })}
                        className="w-16 px-1.5 py-0.5 font-mono bg-white border border-slate-300 rounded"
                      />
                    </td>
                    <td className="p-1">
                      <input
                        type="number"
                        step={500}
                        value={p.maxSafeRpm}
                        onChange={(e) => updatePulley(idx, { maxSafeRpm: Number(e.target.value) || 15000 })}
                        className="w-18 px-1.5 py-0.5 font-mono bg-white border border-slate-300 rounded"
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="lg:col-span-6 space-y-3">
          <div className="grid grid-cols-3 gap-2">
            <div className="bg-blue-50 border border-blue-200 rounded p-2.5">
              <div className="text-[10px] font-semibold text-blue-700 uppercase">Belt Pitch Len</div>
              <div className="text-base font-bold font-mono text-blue-950">
                {fmtLen(res.nominalBeltLengthMm, unit, 0, 2)}
              </div>
              <div className="text-[10px] text-blue-700">
                {Math.round(res.nominalBeltLengthMm)} mm ({res.nominalBeltLengthIn.toFixed(1)}")
              </div>
            </div>
            <div className="bg-emerald-50 border border-emerald-200 rounded p-2.5">
              <div className="text-[10px] font-semibold text-emerald-700 uppercase">Order Code</div>
              <div className="text-base font-bold font-mono text-emerald-950">
                {res.recommendedOrderCode}
              </div>
              <div className="text-[10px] text-emerald-700">
                Window {Math.round(res.minLengthWithTensionerMm)}–{Math.round(res.maxLengthWithTensionerMm)} mm
              </div>
            </div>
            <div className="bg-slate-50 border border-slate-200 rounded p-2.5">
              <div className="text-[10px] font-semibold text-slate-600 uppercase">Belt Speed</div>
              <div className="text-base font-bold font-mono text-slate-900">
                {res.beltLinearSpeedMs.toFixed(1)} m/s
              </div>
              <div className="text-[10px] text-slate-600">at {input.engineRedlineRpm} RPM</div>
            </div>
          </div>

          <svg viewBox="0 0 420 190" className="w-full h-44 bg-white rounded border border-slate-200">
            {/* Belt loop polygon */}
            <polygon
              points={input.pulleys.map((p) => `${mapX(p.xMm)},${mapY(p.yMm)}`).join(' ')}
              fill="none"
              stroke="#2563eb"
              strokeWidth="2.5"
              strokeDasharray="5 3"
            />
            {input.pulleys.map((p, idx) => {
              const cx = mapX(p.xMm);
              const cy = mapY(p.yMm);
              const r = Math.max(8, (p.diaMm / 2) * scaleR);
              const run = res.pulleyResults[idx];
              return (
                <g key={p.id}>
                  <circle
                    cx={cx}
                    cy={cy}
                    r={r}
                    fill={p.isCrank ? '#dbeafe' : run?.overSpeed ? '#fee2e2' : '#f1f5f9'}
                    stroke={p.isCrank ? '#1d4ed8' : run?.overSpeed ? '#dc2626' : '#334155'}
                    strokeWidth="2"
                  />
                  <circle cx={cx} cy={cy} r={2.5} fill="#0f172a" />
                  <text x={cx} y={cy - r - 4} textAnchor="middle" fontSize="9.5" fontWeight="bold" fill="#0f172a">
                    {p.label} (Ø{p.diaMm})
                  </text>
                  <text x={cx} y={cy + 3} textAnchor="middle" fontSize="8.5" fontFamily="monospace" fill="#334155">
                    {Math.round(run?.rpmAtRedline ?? 0)}
                  </text>
                </g>
              );
            })}
          </svg>

          {res.warnings.length > 0 && (
            <div className="bg-amber-50 border border-amber-300 rounded-md p-2.5 space-y-1">
              {res.warnings.map((w, i) => (
                <div key={i} className="flex items-start gap-1.5 text-[11px] text-amber-900">
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                  <span>{w}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// REF 47: CAM DEGREEING & VALVE-LASH SHIM SWAP HELPER
// ============================================================================

export const CamValveShimPanel: React.FC<{
  input: CamValveShimInput;
  onChange: (next: CamValveShimInput) => void;
}> = ({ input, onChange }) => {
  const res = calculateCamValveShim(input);
  const up = <K extends keyof CamValveShimInput>(k: K, v: CamValveShimInput[K]) =>
    onChange({ ...input, [k]: v });

  const updateRow = (idx: number, patch: Partial<CamValveShimInput['shimRows'][number]>) => {
    const next = input.shimRows.map((r, i) => (i === idx ? { ...r, ...patch } : r));
    onChange({ ...input, shimRows: next });
  };

  const addValveRow = () => {
    const nextCyl = Math.max(1, Math.ceil((input.shimRows.length + 1) / 2));
    const isInt = input.shimRows.length % 2 === 0;
    onChange({
      ...input,
      shimRows: [
        ...input.shimRows,
        {
          cylinder: nextCyl,
          valveLabel: `${isInt ? 'Int' : 'Exh'} ${nextCyl}`,
          currentShimMm: 2.65,
          measuredClearanceMm: isInt ? input.targetIntakeLashMm : input.targetExhaustLashMm,
        },
      ],
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 mr-1">
          Cam Preset:
        </span>
        {Object.entries(CAM_SHIM_PRESETS).map(([key, p]) => (
          <button
            key={key}
            type="button"
            onClick={() => onChange({ ...p, shimRows: p.shimRows.map((r) => ({ ...r })) })}
            className={`px-2.5 py-1 text-[11px] font-medium rounded border cursor-pointer transition ${
              input.presetName === p.presetName
                ? 'bg-blue-600 text-white border-blue-600'
                : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
            }`}
          >
            {p.presetName.split('(')[0].trim()}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-5 bg-slate-50 border border-slate-200 rounded-md p-3 space-y-2.5">
          <div className="text-xs font-bold text-slate-800 uppercase tracking-wide">
            Cam Card (@ 0.050") &amp; Lash Targets
          </div>
          <div className="grid grid-cols-2 gap-2">
            <label className="text-[11px] text-slate-600">
              Int Dur @0.050" (°)
              <input
                type="number"
                value={input.intakeDuration050Deg}
                onChange={(e) => up('intakeDuration050Deg', Number(e.target.value) || 220)}
                className="mt-0.5 w-full px-2 py-1 text-xs font-mono bg-white border border-slate-300 rounded"
              />
            </label>
            <label className="text-[11px] text-slate-600">
              Exh Dur @0.050" (°)
              <input
                type="number"
                value={input.exhaustDuration050Deg}
                onChange={(e) => up('exhaustDuration050Deg', Number(e.target.value) || 220)}
                className="mt-0.5 w-full px-2 py-1 text-xs font-mono bg-white border border-slate-300 rounded"
              />
            </label>
            <label className="text-[11px] text-slate-600">
              Lobe Sep Angle (LSA °)
              <input
                type="number"
                step={0.5}
                value={input.lsaDeg}
                onChange={(e) => up('lsaDeg', Number(e.target.value) || 110)}
                className="mt-0.5 w-full px-2 py-1 text-xs font-mono bg-white border border-slate-300 rounded"
              />
            </label>
            <label className="text-[11px] text-slate-600">
              Intake Centerline (° ATDC)
              <input
                type="number"
                step={0.5}
                value={input.intakeCenterlineAtdcDeg}
                onChange={(e) => up('intakeCenterlineAtdcDeg', Number(e.target.value) || 106)}
                className="mt-0.5 w-full px-2 py-1 text-xs font-mono bg-white border border-slate-300 rounded"
              />
            </label>
            <label className="text-[11px] text-slate-600">
              Int / Exh Lobe Lift (mm)
              <div className="flex gap-1 mt-0.5">
                <input
                  type="number"
                  step={0.1}
                  value={input.intakeLobeLiftMm}
                  onChange={(e) => up('intakeLobeLiftMm', Number(e.target.value) || 10)}
                  className="w-1/2 px-1.5 py-1 text-xs font-mono bg-white border border-slate-300 rounded"
                />
                <input
                  type="number"
                  step={0.1}
                  value={input.exhaustLobeLiftMm}
                  onChange={(e) => up('exhaustLobeLiftMm', Number(e.target.value) || 10)}
                  className="w-1/2 px-1.5 py-1 text-xs font-mono bg-white border border-slate-300 rounded"
                />
              </div>
            </label>
            <label className="text-[11px] text-slate-600">
              Rocker Ratio (1.0=Bucket)
              <input
                type="number"
                step={0.05}
                value={input.rockerRatio}
                onChange={(e) => up('rockerRatio', Number(e.target.value) || 1.0)}
                className="mt-0.5 w-full px-2 py-1 text-xs font-mono bg-white border border-slate-300 rounded"
              />
            </label>
            <label className="text-[11px] text-slate-600">
              Target Int / Exh Lash (mm)
              <div className="flex gap-1 mt-0.5">
                <input
                  type="number"
                  step={0.01}
                  value={input.targetIntakeLashMm}
                  onChange={(e) => up('targetIntakeLashMm', Number(e.target.value) || 0.2)}
                  className="w-1/2 px-1.5 py-1 text-xs font-mono bg-white border border-slate-300 rounded"
                />
                <input
                  type="number"
                  step={0.01}
                  value={input.targetExhaustLashMm}
                  onChange={(e) => up('targetExhaustLashMm', Number(e.target.value) || 0.25)}
                  className="w-1/2 px-1.5 py-1 text-xs font-mono bg-white border border-slate-300 rounded"
                />
              </div>
            </label>
            <label className="text-[11px] text-slate-600">
              Shim Increment (mm)
              <select
                value={input.shimStepMm}
                onChange={(e) => up('shimStepMm', Number(e.target.value) || 0.025)}
                className="mt-0.5 w-full px-2 py-1 text-xs font-mono bg-white border border-slate-300 rounded"
              >
                <option value={0.02}>0.020 mm</option>
                <option value={0.025}>0.025 mm</option>
                <option value={0.05}>0.050 mm</option>
              </select>
            </label>
          </div>

          {/* Computed Timing Events Summary */}
          <div className="grid grid-cols-2 gap-1.5 pt-1 text-[11px] font-mono">
            <div className="bg-white border border-slate-200 rounded p-2">
              <div className="text-[10px] text-slate-500">IVO / IVC (@0.050")</div>
              <div className="font-bold text-slate-900">
                {res.ivoBtdcDeg.toFixed(1)}° BTDC / {res.ivcAbdcDeg.toFixed(1)}° ABDC
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded p-2">
              <div className="text-[10px] text-slate-500">EVO / EVC (@0.050")</div>
              <div className="font-bold text-slate-900">
                {res.evoBbdcDeg.toFixed(1)}° BBDC / {res.evcAtdcDeg.toFixed(1)}° ATDC
              </div>
            </div>
            <div className="bg-blue-50 border border-blue-200 rounded p-2">
              <div className="text-[10px] text-blue-700">Overlap / Advance</div>
              <div className="font-bold text-blue-950">
                {res.overlap050Deg.toFixed(1)}° / {res.advanceDeg >= 0 ? `+${res.advanceDeg.toFixed(1)}°` : `${res.advanceDeg.toFixed(1)}°`}
              </div>
            </div>
            <div className="bg-emerald-50 border border-emerald-200 rounded p-2">
              <div className="text-[10px] text-emerald-700">Net Valve Lift</div>
              <div className="font-bold text-emerald-950">
                {res.intakeNetValveLiftMm.toFixed(2)} / {res.exhaustNetValveLiftMm.toFixed(2)} mm
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 space-y-3">
          <div className="bg-white border border-slate-200 rounded-md p-3">
            <div className="flex items-center justify-between mb-2">
              <div className="text-xs font-bold text-slate-800">
                DOHC Bucket / Shim Replacement Table ({res.swapsNeededCount} Swaps Needed)
              </div>
              <button
                type="button"
                onClick={addValveRow}
                className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium bg-slate-100 hover:bg-slate-200 text-slate-800 rounded cursor-pointer"
              >
                <Plus className="w-3 h-3" /> Add Valve
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-[11px] border-collapse">
                <thead>
                  <tr className="bg-slate-100 text-slate-700 text-left">
                    <th className="p-1.5">Valve</th>
                    <th className="p-1.5">Curr Shim</th>
                    <th className="p-1.5">Measured</th>
                    <th className="p-1.5">Target</th>
                    <th className="p-1.5">Fit Shim</th>
                    <th className="p-1.5">Result</th>
                    <th className="p-1.5"></th>
                  </tr>
                </thead>
                <tbody>
                  {res.shimResults.map((row, idx) => (
                    <tr key={idx} className="border-t border-slate-200">
                      <td className="p-1 font-semibold text-slate-800">{row.valveLabel}</td>
                      <td className="p-1">
                        <input
                          type="number"
                          step={0.01}
                          value={row.currentShimMm}
                          onChange={(e) => updateRow(idx, { currentShimMm: Number(e.target.value) || 2.5 })}
                          className="w-16 px-1.5 py-0.5 font-mono bg-white border border-slate-300 rounded"
                        />
                      </td>
                      <td className="p-1">
                        <input
                          type="number"
                          step={0.01}
                          value={row.measuredClearanceMm}
                          onChange={(e) =>
                            updateRow(idx, { measuredClearanceMm: Number(e.target.value) || 0.2 })
                          }
                          className="w-16 px-1.5 py-0.5 font-mono bg-white border border-slate-300 rounded"
                        />
                      </td>
                      <td className="p-1 font-mono text-slate-600">{row.targetClearanceMm.toFixed(2)}</td>
                      <td className="p-1 font-mono font-bold text-blue-700">
                        {row.recommendedShimMm.toFixed(3)} mm
                      </td>
                      <td className="p-1">
                        <span
                          className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-semibold ${
                            row.status === 'In Spec'
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-amber-100 text-amber-900'
                          }`}
                        >
                          {row.status === 'In Spec' ? <CheckCircle2 className="w-3 h-3" /> : null}
                          {row.resultingClearanceMm.toFixed(2)} mm
                        </span>
                      </td>
                      <td className="p-1">
                        {input.shimRows.length > 2 && (
                          <button
                            type="button"
                            onClick={() =>
                              onChange({
                                ...input,
                                shimRows: input.shimRows.filter((_, i) => i !== idx),
                              })
                            }
                            className="text-slate-400 hover:text-red-600 cursor-pointer"
                            title="Remove valve row"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          {res.warnings.length > 0 && (
            <div className="bg-amber-50 border border-amber-300 rounded-md p-2.5 space-y-1">
              {res.warnings.map((w, i) => (
                <div key={i} className="flex items-start gap-1.5 text-[11px] text-amber-900">
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                  <span>{w}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// REF 48: BELLHOUSING ADAPTER PLATE & FLYWHEEL SPACER DESIGNER (1:1 DXF)
// ============================================================================

export const BellhousingAdapterPanel: React.FC<{
  input: BellhousingAdapterInput;
  onChange: (next: BellhousingAdapterInput) => void;
  unit: UnitSystem;
}> = ({ input, onChange, unit }) => {
  const res = calculateBellhousingAdapter(input);
  const up = <K extends keyof BellhousingAdapterInput>(k: K, v: BellhousingAdapterInput[K]) =>
    onChange({ ...input, [k]: v });

  const viewR = res.outerPlateRadiusMm + 24;
  const cx = 180;
  const cy = 150;
  const sc = 132 / viewR;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-5 bg-slate-50 border border-slate-200 rounded-md p-3 space-y-2.5">
          <div className="text-xs font-bold text-slate-800 uppercase tracking-wide">
            Swap Bolt Patterns &amp; Axial Stack-Up
          </div>
          <div className="space-y-2">
            <label className="block text-[11px] text-slate-600">
              Engine Block Pattern (Blue)
              <select
                value={input.enginePatternId}
                onChange={(e) => up('enginePatternId', e.target.value)}
                className="mt-0.5 w-full px-2 py-1 text-xs bg-white border border-slate-300 rounded"
              >
                {Object.values(ENGINE_BELLHOUSING_PATTERNS).map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="block text-[11px] text-slate-600">
              Gearbox Bellhousing Pattern (Orange)
              <select
                value={input.gearboxPatternId}
                onChange={(e) => up('gearboxPatternId', e.target.value)}
                className="mt-0.5 w-full px-2 py-1 text-xs bg-white border border-slate-300 rounded"
              >
                {Object.values(GEARBOX_BELLHOUSING_PATTERNS).map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <label className="text-[11px] text-slate-600">
              Plate Alloy
              <select
                value={input.plateMaterial}
                onChange={(e) =>
                  up('plateMaterial', e.target.value as BellhousingAdapterInput['plateMaterial'])
                }
                className="mt-0.5 w-full px-2 py-1 text-xs bg-white border border-slate-300 rounded"
              >
                <option value="6061-t6-alloy">6061-T6 Billet Alloy</option>
                <option value="7075-t6-alloy">7075-T6 High-Strength</option>
                <option value="mild-steel-s355">S355 / 1018 Steel</option>
              </select>
            </label>
            <label className="text-[11px] text-slate-600">
              Plate Thickness (mm)
              <input
                type="number"
                step={1}
                min={10}
                max={35}
                value={input.plateThicknessMm}
                onChange={(e) => up('plateThicknessMm', Number(e.target.value) || 19)}
                className="mt-0.5 w-full px-2 py-1 text-xs font-mono bg-white border border-slate-300 rounded"
              />
            </label>
            <label className="text-[11px] text-slate-600">
              Gearbox Clock Angle (°)
              <input
                type="number"
                step={1}
                min={-30}
                max={30}
                value={input.gearboxClockDeg}
                onChange={(e) => up('gearboxClockDeg', Number(e.target.value) || 0)}
                className="mt-0.5 w-full px-2 py-1 text-xs font-mono bg-white border border-slate-300 rounded"
              />
            </label>
            <label className="text-[11px] text-slate-600">
              Crank Flange Stick-Out (mm)
              <input
                type="number"
                step={1}
                value={input.crankFlangeToBlockFaceMm}
                onChange={(e) => up('crankFlangeToBlockFaceMm', Number(e.target.value) || 12)}
                className="mt-0.5 w-full px-2 py-1 text-xs font-mono bg-white border border-slate-300 rounded"
              />
            </label>
            <label className="text-[11px] text-slate-600">
              Input Tip vs Bell Face (mm)
              <input
                type="number"
                step={1}
                value={input.gearboxInputTipToBellFaceMm}
                onChange={(e) => up('gearboxInputTipToBellFaceMm', Number(e.target.value) || 0)}
                className="mt-0.5 w-full px-2 py-1 text-xs font-mono bg-white border border-slate-300 rounded"
              />
            </label>
            <label className="text-[11px] text-slate-600">
              Target Pilot Engage (mm)
              <input
                type="number"
                step={1}
                value={input.targetSpigotEngagementMm}
                onChange={(e) => up('targetSpigotEngagementMm', Number(e.target.value) || 15)}
                className="mt-0.5 w-full px-2 py-1 text-xs font-mono bg-white border border-slate-300 rounded"
              />
            </label>
          </div>

          <button
            type="button"
            onClick={() => exportBellhousingAdapterDXF(input, unit)}
            className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white rounded-md cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" /> Export 1:1 Bellhousing Adapter DXF
          </button>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() =>
                downloadCadScriptArtifact(
                  generateBellhousingCadQueryScript({
                    swapLabel: `${res.enginePattern.name} to ${res.gearboxPattern.name}`,
                    materialGrade:
                      input.plateMaterial === '7075-t6-alloy'
                        ? 'EN AW-7075-T651'
                        : input.plateMaterial === 'mild-steel-s355'
                          ? 'EN 10025-2 S355J2'
                          : 'EN AW-6082-T651',
                    plateThicknessMm: input.plateThicknessMm,
                    outerDiaMm: res.outerPlateRadiusMm * 2,
                    centerPilotBoreDiaMm: 110,
                    engineBoltCount: res.enginePattern.bolts.length,
                    engineBoltPcdMm: res.outerPlateRadiusMm * 1.62,
                    gearboxBoltCount: res.gearboxPattern.bolts.length,
                    gearboxBoltPcdMm: res.outerPlateRadiusMm * 1.48,
                    dowelDiaMm: 14,
                    dowelSpanMm: res.outerPlateRadiusMm * 1.32,
                  })
                )
              }
              className="inline-flex items-center justify-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-indigo-800 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 rounded-md cursor-pointer"
            >
              CadQuery .py
            </button>
            <button
              type="button"
              onClick={() =>
                downloadCadScriptArtifact(
                  generateBellhousingOpenScadScript({
                    swapLabel: `${res.enginePattern.name} to ${res.gearboxPattern.name}`,
                    materialGrade:
                      input.plateMaterial === '7075-t6-alloy'
                        ? 'EN AW-7075-T651'
                        : input.plateMaterial === 'mild-steel-s355'
                          ? 'EN 10025-2 S355J2'
                          : 'EN AW-6082-T651',
                    plateThicknessMm: input.plateThicknessMm,
                    outerDiaMm: res.outerPlateRadiusMm * 2,
                    centerPilotBoreDiaMm: 110,
                    engineBoltCount: res.enginePattern.bolts.length,
                    engineBoltPcdMm: res.outerPlateRadiusMm * 1.62,
                    gearboxBoltCount: res.gearboxPattern.bolts.length,
                    gearboxBoltPcdMm: res.outerPlateRadiusMm * 1.48,
                    dowelDiaMm: 14,
                    dowelSpanMm: res.outerPlateRadiusMm * 1.32,
                  })
                )
              }
              className="inline-flex items-center justify-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-teal-800 bg-teal-50 hover:bg-teal-100 border border-teal-200 rounded-md cursor-pointer"
            >
              OpenSCAD .scad
            </button>
          </div>
        </div>

        <div className="lg:col-span-7 space-y-3">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            <div className="bg-blue-50 border border-blue-200 rounded p-2">
              <div className="text-[10px] font-semibold text-blue-700 uppercase">Flywheel Spacer</div>
              <div className="text-base font-bold font-mono text-blue-950">
                {fmtLen(res.requiredFlywheelSpacerMm, unit, 1, 2)}
              </div>
              <div className="text-[10px] text-blue-700">Matches plate thick</div>
            </div>
            <div className="bg-emerald-50 border border-emerald-200 rounded p-2">
              <div className="text-[10px] font-semibold text-emerald-700 uppercase">Pilot Extension</div>
              <div className="text-base font-bold font-mono text-emerald-950">
                {fmtLen(res.spigotExtensionNeededMm, unit, 1, 2)}
              </div>
              <div className="text-[10px] text-emerald-700">Spigot bush reach</div>
            </div>
            <div
              className={`border rounded p-2 ${
                res.interferenceCount > 0 ? 'bg-red-50 border-red-300' : 'bg-slate-50 border-slate-200'
              }`}
            >
              <div className="text-[10px] font-semibold uppercase text-slate-600">Bolt Conflicts</div>
              <div className="text-base font-bold font-mono text-slate-900">
                {res.interferenceCount}
              </div>
              <div className="text-[10px] text-slate-600">
                Min wall {res.closestBoltPairs[0]?.edgeWallMm.toFixed(1)} mm
              </div>
            </div>
            <div className="bg-slate-50 border border-slate-200 rounded p-2">
              <div className="text-[10px] font-semibold uppercase text-slate-600">Plate Mass</div>
              <div className="text-base font-bold font-mono text-slate-900">
                {fmtMass(res.plateMassKg, unit, 1)}
              </div>
              <div className="text-[10px] text-slate-600">OD Ø{Math.round(res.outerPlateRadiusMm * 2)} mm</div>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-md p-2">
            <svg viewBox="0 0 360 280" className="w-full h-60 bg-slate-50 rounded border border-slate-200">
              {/* Outer plate silhouette */}
              <circle
                cx={cx}
                cy={cy}
                r={res.outerPlateRadiusMm * sc}
                fill="#e2e8f0"
                stroke="#334155"
                strokeWidth="1.5"
              />
              {/* Crank center bore */}
              <circle
                cx={cx}
                cy={cy}
                r={(Math.min(res.enginePattern.centerBoreMm, res.gearboxPattern.centerBoreMm) / 2) * sc}
                fill="#ffffff"
                stroke="#475569"
                strokeWidth="1.2"
              />
              {/* Crosshairs */}
              <line x1={cx - 140} y1={cy} x2={cx + 140} y2={cy} stroke="#94a3b8" strokeDasharray="4 3" />
              <line x1={cx} y1={cy - 135} x2={cx} y2={cy + 135} stroke="#94a3b8" strokeDasharray="4 3" />

              {/* Engine block holes (Blue) */}
              {res.enginePattern.bolts.map((b) => (
                <g key={b.label}>
                  <circle
                    cx={cx + b.xMm * sc}
                    cy={cy - b.yMm * sc}
                    r={Math.max(3.5, (b.diaMm / 2) * sc)}
                    fill={b.isDowel ? '#1d4ed8' : '#ffffff'}
                    stroke="#1d4ed8"
                    strokeWidth="1.8"
                  />
                  <text
                    x={cx + b.xMm * sc}
                    y={cy - b.yMm * sc - 7}
                    textAnchor="middle"
                    fontSize="8"
                    fill="#1e40af"
                    fontWeight="bold"
                  >
                    {b.label}
                  </text>
                </g>
              ))}

              {/* Gearbox holes (Orange) */}
              {res.rotatedGearboxBolts.map((b) => (
                <g key={b.label}>
                  <circle
                    cx={cx + b.xMm * sc}
                    cy={cy - b.yMm * sc}
                    r={Math.max(3.5, (b.diaMm / 2) * sc)}
                    fill={b.isDowel ? '#ea580c' : '#fff7ed'}
                    stroke="#ea580c"
                    strokeWidth="1.8"
                  />
                  <text
                    x={cx + b.xMm * sc}
                    y={cy - b.yMm * sc + 12}
                    textAnchor="middle"
                    fontSize="8"
                    fill="#c2410c"
                    fontWeight="bold"
                  >
                    {b.label}
                  </text>
                </g>
              ))}
              <text x="10" y="270" fontSize="9" fill="#1e40af" fontWeight="bold">
                ● Blue = Engine Block ({res.enginePattern.bolts.length} holes)
              </text>
              <text x="185" y="270" fontSize="9" fill="#c2410c" fontWeight="bold">
                ● Orange = Gearbox ({res.rotatedGearboxBolts.length} holes)
              </text>
            </svg>
          </div>

          {res.warnings.length > 0 && (
            <div className="bg-amber-50 border border-amber-300 rounded-md p-2.5 space-y-1">
              {res.warnings.map((w, i) => (
                <div key={i} className="flex items-start gap-1.5 text-[11px] text-amber-900">
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                  <span>{w}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
