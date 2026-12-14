import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckSquare,
  Compass,
  Flame,
  Gauge,
  ShieldCheck,
  Sliders,
} from 'lucide-react';
import { UnitSystem } from '../types/engineering';
import {
  calculateShopAlignment,
  calculateTurboSizing,
  ChargePipeMaterialId,
  COATING_ALLOWANCE_DATABASE,
  ISO_2533_STD_PRESSURE_KPA,
  METAL_FINISHING_GUIDES,
  ShopAlignmentInput,
  TurboSizingInput,
  UK_IVA_COMPLIANCE_RULES,
} from '../utils/workshopProToolsMath';
import { EngineeringAssumptionTable } from './EngineeringAssumptionTable';

export const ShopAlignmentStringBoxPanel: React.FC<{
  input: ShopAlignmentInput;
  onChange: (next: ShopAlignmentInput) => void;
  unit: UnitSystem;
}> = ({ input, onChange, unit }) => {
  const res = useMemo(() => calculateShopAlignment(input), [input]);
  const fmt = (mm: number, dec = 1) =>
    unit === 'in' ? `${(mm / 25.4).toFixed(dec + 1)}"` : `${mm.toFixed(dec)} mm`;

  return (
    <div className="space-y-5">
      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="bg-white border border-slate-200 rounded-lg p-3.5">
          <div className="text-xs text-slate-500">Measured Total Toe</div>
          <div className="text-lg font-mono font-semibold text-slate-900 tabular-nums mt-1">
            {res.totalToeDeg > 0 ? `+${res.totalToeDeg}°` : `${res.totalToeDeg}°`}
          </div>
          <div className="text-xs text-blue-700 font-medium mt-0.5">{res.toeLabel}</div>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg p-3.5">
          <div className="text-xs text-slate-500">Tie-Rod Adj. / Side</div>
          <div className="text-lg font-mono font-semibold text-slate-900 tabular-nums mt-1">
            {res.tieRodTurnsPerSide > 0 ? `+${res.tieRodTurnsPerSide}` : res.tieRodTurnsPerSide} turns
          </div>
          <div className="text-xs text-slate-500 mt-0.5">
            {res.tieRodHexFlatsPerSide} hex flats ({res.tieRodDeltaMmPerSide} mm)
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg p-3.5">
          <div className="text-xs text-slate-500">±{input.sweepAngleDeg}° Sweep Caster</div>
          <div className="text-lg font-mono font-semibold text-slate-900 tabular-nums mt-1">
            +{res.casterAngleDeg}°
          </div>
          <div className="text-xs text-slate-500 mt-0.5">
            ΔCamber {(input.camberTurnedOutDeg - input.camberTurnedInDeg).toFixed(2)}°
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg p-3.5">
          <div className="text-xs text-slate-500">Measured Ackermann</div>
          <div className="text-lg font-mono font-semibold text-slate-900 tabular-nums mt-1">
            {res.ackermannPct}%
          </div>
          <div className="text-xs text-slate-500 mt-0.5">
            Ideal outer: {res.idealOuterAngleDeg}° @ {input.innerLockAngleDeg}° in
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg p-3.5">
          <div className="text-xs text-slate-500">Camber Shim Stack</div>
          <div className="text-lg font-mono font-semibold text-slate-900 tabular-nums mt-1">
            {fmt(res.camberShimThicknessMm, 2)}
          </div>
          <div className="text-xs text-slate-500 mt-0.5">
            For {input.targetCamberChangeDeg}° Δ @ {fmt(input.uprightBalljointSpanMm, 0)} span
          </div>
        </div>
      </div>

      {res.warnings.length > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-lg p-3.5 space-y-1.5">
          {res.warnings.map((w, i) => (
            <div key={i} className="flex items-start gap-2 text-xs text-amber-900">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <span>{w}</span>
            </div>
          ))}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Inputs */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-lg p-4 space-y-4">
          <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-1.5">
            <Compass className="w-4 h-4 text-blue-600" />
            Rim-Edge Toe, String-Box Offsets &amp; Caster Sweep Inputs
          </h3>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Wheel Rim (in)</label>
              <input
                type="number"
                step={1}
                min={10}
                max={22}
                value={input.rimDiameterIn}
                onChange={(e) => onChange({ ...input, rimDiameterIn: Number(e.target.value) || 15 })}
                className="w-full px-2.5 py-1.5 text-sm font-mono tabular-nums border border-slate-300 rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                String → Front Lip (mm)
              </label>
              <input
                type="number"
                step={0.2}
                value={input.frontLipDistanceMm}
                onChange={(e) =>
                  onChange({ ...input, frontLipDistanceMm: Number(e.target.value) || 0 })
                }
                className="w-full px-2.5 py-1.5 text-sm font-mono tabular-nums border border-slate-300 rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                String → Rear Lip (mm)
              </label>
              <input
                type="number"
                step={0.2}
                value={input.rearLipDistanceMm}
                onChange={(e) =>
                  onChange({ ...input, rearLipDistanceMm: Number(e.target.value) || 0 })
                }
                className="w-full px-2.5 py-1.5 text-sm font-mono tabular-nums border border-slate-300 rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Target Total Toe (°)
              </label>
              <input
                type="number"
                step={0.05}
                value={input.targetTotalToeDeg}
                onChange={(e) =>
                  onChange({ ...input, targetTotalToeDeg: Number(e.target.value) || 0 })
                }
                className="w-full px-2.5 py-1.5 text-sm font-mono tabular-nums border border-slate-300 rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Tie-Rod Pitch (mm)
              </label>
              <select
                value={input.tieRodPitchMm}
                onChange={(e) => onChange({ ...input, tieRodPitchMm: Number(e.target.value) })}
                className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded-md bg-white"
              >
                <option value={1.5}>M14/M12 × 1.5 mm</option>
                <option value={1.25}>M10/M12 × 1.25 mm</option>
                <option value={1.27}>1/2&quot;-20 UNF (1.27 mm)</option>
                <option value={1.41}>5/8&quot;-18 UNF (1.41 mm)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Steering Arm Len (mm)
              </label>
              <input
                type="number"
                step={5}
                value={input.steeringArmLengthMm}
                onChange={(e) =>
                  onChange({ ...input, steeringArmLengthMm: Number(e.target.value) || 125 })
                }
                className="w-full px-2.5 py-1.5 text-sm font-mono tabular-nums border border-slate-300 rounded-md"
              />
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100 grid grid-cols-2 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Sweep Angle (±°)
              </label>
              <input
                type="number"
                step={5}
                min={10}
                max={30}
                value={input.sweepAngleDeg}
                onChange={(e) => onChange({ ...input, sweepAngleDeg: Number(e.target.value) || 20 })}
                className="w-full px-2.5 py-1.5 text-sm font-mono tabular-nums border border-slate-300 rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Camber @ Turned In (°)
              </label>
              <input
                type="number"
                step={0.1}
                value={input.camberTurnedInDeg}
                onChange={(e) =>
                  onChange({ ...input, camberTurnedInDeg: Number(e.target.value) || 0 })
                }
                className="w-full px-2.5 py-1.5 text-sm font-mono tabular-nums border border-slate-300 rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Camber @ Turned Out (°)
              </label>
              <input
                type="number"
                step={0.1}
                value={input.camberTurnedOutDeg}
                onChange={(e) =>
                  onChange({ ...input, camberTurnedOutDeg: Number(e.target.value) || 0 })
                }
                className="w-full px-2.5 py-1.5 text-sm font-mono tabular-nums border border-slate-300 rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Front Track (mm)
              </label>
              <input
                type="number"
                step={5}
                value={input.frontTrackMm}
                onChange={(e) => onChange({ ...input, frontTrackMm: Number(e.target.value) || 1380 })}
                className="w-full px-2.5 py-1.5 text-sm font-mono tabular-nums border border-slate-300 rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Rear Track (mm)
              </label>
              <input
                type="number"
                step={5}
                value={input.rearTrackMm}
                onChange={(e) => onChange({ ...input, rearTrackMm: Number(e.target.value) || 1350 })}
                className="w-full px-2.5 py-1.5 text-sm font-mono tabular-nums border border-slate-300 rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                String Pole Width (mm)
              </label>
              <input
                type="number"
                step={10}
                value={input.stringBarWidthMm}
                onChange={(e) =>
                  onChange({ ...input, stringBarWidthMm: Number(e.target.value) || 1520 })
                }
                className="w-full px-2.5 py-1.5 text-sm font-mono tabular-nums border border-slate-300 rounded-md"
              />
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100 grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Wheelbase (mm)</label>
              <input
                type="number"
                step={10}
                value={input.wheelbaseMm}
                onChange={(e) => onChange({ ...input, wheelbaseMm: Number(e.target.value) || 2408 })}
                className="w-full px-2.5 py-1.5 text-sm font-mono tabular-nums border border-slate-300 rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Inner Lock (°)</label>
              <input
                type="number"
                step={0.5}
                value={input.innerLockAngleDeg}
                onChange={(e) =>
                  onChange({ ...input, innerLockAngleDeg: Number(e.target.value) || 30 })
                }
                className="w-full px-2.5 py-1.5 text-sm font-mono tabular-nums border border-slate-300 rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Outer Lock (°)</label>
              <input
                type="number"
                step={0.5}
                value={input.outerLockAngleDeg}
                onChange={(e) =>
                  onChange({ ...input, outerLockAngleDeg: Number(e.target.value) || 26 })
                }
                className="w-full px-2.5 py-1.5 text-sm font-mono tabular-nums border border-slate-300 rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Upright Span / Δ°
              </label>
              <div className="flex gap-1.5">
                <input
                  type="number"
                  step={5}
                  title="Balljoint vertical span (mm)"
                  value={input.uprightBalljointSpanMm}
                  onChange={(e) =>
                    onChange({ ...input, uprightBalljointSpanMm: Number(e.target.value) || 245 })
                  }
                  className="w-1/2 px-2 py-1.5 text-xs font-mono tabular-nums border border-slate-300 rounded-md"
                />
                <input
                  type="number"
                  step={0.25}
                  title="Desired camber change (deg)"
                  value={input.targetCamberChangeDeg}
                  onChange={(e) =>
                    onChange({ ...input, targetCamberChangeDeg: Number(e.target.value) || 0.5 })
                  }
                  className="w-1/2 px-2 py-1.5 text-xs font-mono tabular-nums border border-slate-300 rounded-md"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Right SVG String-Box Alignment Schematic */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-lg p-4 space-y-3">
          <h3 className="text-sm font-semibold text-slate-900">
            String-Box Parallel Centerline &amp; Hub Offset Diagram
          </h3>
          <svg
            viewBox="0 0 420 270"
            className="w-full h-auto bg-slate-50 border border-slate-200 rounded-md"
            role="img"
            aria-label="Top-down string box alignment diagram showing front and rear hub string clearances"
          >
            {/* Front & Rear String Poles */}
            <line x1="62" y1="24" x2="358" y2="24" stroke="#334155" strokeWidth="4" />
            <line x1="62" y1="246" x2="358" y2="246" stroke="#334155" strokeWidth="4" />
            <text x="210" y="16" textAnchor="middle" fontSize="9.5" fontFamily="monospace" fill="#475569">
              FRONT STRING BAR ({input.stringBarWidthMm} mm)
            </text>

            {/* Parallel LH & RH Strings */}
            <line x1="74" y1="24" x2="74" y2="246" stroke="#2563eb" strokeWidth="1.6" strokeDasharray="5 3" />
            <line x1="346" y1="24" x2="346" y2="246" stroke="#2563eb" strokeWidth="1.6" strokeDasharray="5 3" />

            {/* Vehicle Centerline */}
            <line x1="210" y1="32" x2="210" y2="238" stroke="#94a3b8" strokeWidth="1" strokeDasharray="3 3" />

            {/* Chassis Outline */}
            <rect x="132" y="54" width="156" height="162" rx="14" fill="#e2e8f0" stroke="#64748b" strokeWidth="1.3" />
            <text x="210" y="138" textAnchor="middle" fontSize="10" fontWeight="700" fill="#334155">
              CHASSIS CENTER
            </text>
            <text x="210" y="152" textAnchor="middle" fontSize="9" fontFamily="monospace" fill="#475569">
              {res.toeLabel}
            </text>

            {/* Front Wheels */}
            <rect x="108" y="64" width="22" height="50" rx="4" fill="#0f172a" />
            <rect x="290" y="64" width="22" height="50" rx="4" fill="#0f172a" />
            {/* Rear Wheels */}
            <rect x="114" y="156" width="22" height="50" rx="4" fill="#1e293b" />
            <rect x="284" y="156" width="22" height="50" rx="4" fill="#1e293b" />

            {/* Hub Clearance Callouts */}
            <line x1="74" y1="89" x2="108" y2="89" stroke="#d97706" strokeWidth="1.8" />
            <text x="42" y="92" textAnchor="middle" fontSize="9.5" fontFamily="monospace" fontWeight="700" fill="#b45309">
              {res.frontHubStringClearanceMm}
            </text>
            <line x1="74" y1="181" x2="114" y2="181" stroke="#059669" strokeWidth="1.8" />
            <text x="42" y="184" textAnchor="middle" fontSize="9.5" fontFamily="monospace" fontWeight="700" fill="#047857">
              {res.rearHubStringClearanceMm}
            </text>
            <text x="210" y="263" textAnchor="middle" fontSize="9.5" fontFamily="monospace" fill="#475569">
              Δ Hub Offset (F vs R): {res.hubCenterOffsetDiffMm >= 0 ? `+${res.hubCenterOffsetDiffMm}` : res.hubCenterOffsetDiffMm} mm / side
            </text>
          </svg>
          <p className="text-xs text-slate-600 leading-relaxed">
            Set both strings equally spaced from the front hub centers (<strong>{res.frontHubStringClearanceMm} mm</strong>) and rear hub centers (<strong>{res.rearHubStringClearanceMm} mm</strong>). When front track ≠ rear track, matching these two numbers guarantees the strings are dead parallel to the car&apos;s thrust centerline.
          </p>
        </div>
      </div>
    </div>
  );
};

export const TurboForcedInductionPanel: React.FC<{
  input: TurboSizingInput;
  onChange: (next: TurboSizingInput) => void;
  unit: UnitSystem;
}> = ({ input, onChange, unit }) => {
  const res = useMemo(() => calculateTurboSizing(input), [input]);
  const boostBarNum = Number((input.targetBoostPsi * 0.06894757293).toFixed(2));
  const boostBar = boostBarNum.toFixed(2);

  return (
    <div className="space-y-5">
      {/* KPI Strip (Strict SI Primary + Workshop Secondary) */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="bg-white border border-slate-200 rounded-lg p-3.5">
          <div className="text-xs text-slate-500">Est. Crank Output</div>
          <div className="text-lg font-mono font-semibold text-slate-900 tabular-nums mt-1">
            {res.estimatedCrankKw} kW{' '}
            <span className="text-xs font-normal text-slate-500">({res.estimatedCrankHp} hp)</span>
          </div>
          <div className="text-xs text-slate-500 mt-0.5">
            {res.totalAirflowKgS.toFixed(3)} kg/s ({res.totalAirflowLbMin} lb/min)
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg p-3.5">
          <div className="text-xs text-slate-500">Pressure Ratio (PR)</div>
          <div className="text-lg font-mono font-semibold text-slate-900 tabular-nums mt-1">
            {res.pressureRatio.toFixed(2)} : 1
          </div>
          <div className="text-xs text-slate-500 mt-0.5">
            {res.targetBoostKpa.toFixed(0)} kPa ({boostBar} bar) · P_amb {res.ambientPressureKpa.toFixed(1)} kPa
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg p-3.5">
          <div className="text-xs text-slate-500">Charge Air Temps</div>
          <div className="text-lg font-mono font-semibold text-slate-900 tabular-nums mt-1">
            {res.compressorOutletTempC}°C → {res.postIntercoolerTempC}°C
          </div>
          <div className="text-xs text-slate-500 mt-0.5">
            {res.postIntercoolerTempK.toFixed(1)} K · ρ {res.chargeAirDensityKgM3} kg/m³
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg p-3.5">
          <div className="text-xs text-slate-500">Charge-Pipe Velocity</div>
          <div
            className={`text-lg font-mono font-semibold tabular-nums mt-1 ${
              res.chargeAirVelocityMs > 105
                ? 'text-red-600'
                : res.chargeAirVelocityMs < 35
                  ? 'text-amber-600'
                  : 'text-emerald-700'
            }`}
          >
            {res.chargeAirVelocityMs} m/s
          </div>
          <div className="text-xs text-slate-500 mt-0.5">
            ID {res.chargePipeIdMm} mm · CLR {res.chargePipeClrMm} mm · Rec Ø{res.recommendedChargePipeOdMm}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg p-3.5">
          <div className="text-xs text-slate-500">External Wastegate</div>
          <div className="text-lg font-mono font-semibold text-slate-900 tabular-nums mt-1">
            Ø{res.wastegateDiaMm} mm
          </div>
          <div className="text-xs text-slate-500 mt-0.5">
            {input.turboCount === 2 ? 'Per turbo (×2)' : 'Single gate / twin 38 mm'}
          </div>
        </div>
      </div>

      {res.warnings.length > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-lg p-3.5 space-y-1.5">
          {res.warnings.map((w, i) => (
            <div key={i} className="flex items-start gap-2 text-xs text-amber-900">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <span>{w}</span>
            </div>
          ))}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-lg p-4 space-y-4">
          <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-1.5">
            <Flame className="w-4 h-4 text-blue-600" />
            Engine, Boost &amp; Charge-Piping Parameters
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Displacement (L)
              </label>
              <input
                type="number"
                step={0.1}
                min={0.6}
                max={8.0}
                value={input.displacementL}
                onChange={(e) =>
                  onChange({ ...input, displacementL: Math.max(0.6, Number(e.target.value) || 2.0) })
                }
                className="w-full px-2.5 py-1.5 text-sm font-mono tabular-nums border border-slate-300 rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Redline RPM</label>
              <input
                type="number"
                step={200}
                min={4000}
                max={11000}
                value={input.maxRpm}
                onChange={(e) =>
                  onChange({ ...input, maxRpm: Math.max(4000, Number(e.target.value) || 7000) })
                }
                className="w-full px-2.5 py-1.5 text-sm font-mono tabular-nums border border-slate-300 rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Target Boost (bar)
              </label>
              <input
                type="number"
                step={0.1}
                min={0.2}
                max={3.5}
                value={boostBarNum}
                onChange={(e) => {
                  const barVal = Math.max(0.1, Number(e.target.value) || 1.0);
                  onChange({
                    ...input,
                    targetBoostPsi: Number((barVal / 0.06894757293).toFixed(4)),
                  });
                }}
                className="w-full px-2.5 py-1.5 text-sm font-mono tabular-nums border border-slate-300 rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Engine VE (%)</label>
              <input
                type="number"
                step={2}
                min={70}
                max={110}
                value={input.volumetricEfficiencyPct}
                onChange={(e) =>
                  onChange({ ...input, volumetricEfficiencyPct: Number(e.target.value) || 92 })
                }
                className="w-full px-2.5 py-1.5 text-sm font-mono tabular-nums border border-slate-300 rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">IC Eff. (%)</label>
              <input
                type="number"
                step={2}
                min={50}
                max={90}
                value={input.intercoolerEfficiencyPct}
                onChange={(e) =>
                  onChange({ ...input, intercoolerEfficiencyPct: Number(e.target.value) || 78 })
                }
                className="w-full px-2.5 py-1.5 text-sm font-mono tabular-nums border border-slate-300 rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Charge Pipe OD ({unit})
              </label>
              <select
                value={input.targetChargePipeOdMm}
                onChange={(e) =>
                  onChange({ ...input, targetChargePipeOdMm: Number(e.target.value) })
                }
                className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded-md bg-white"
              >
                <option value={50.8}>2.00&quot; (50.8 mm)</option>
                <option value={57.15}>2.25&quot; (57.2 mm)</option>
                <option value={63.5}>2.50&quot; (63.5 mm)</option>
                <option value={70.0}>2.75&quot; (70.0 mm)</option>
                <option value={76.2}>3.00&quot; (76.2 mm)</option>
                <option value={88.9}>3.50&quot; (88.9 mm)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Fuel Grade</label>
              <select
                value={input.fuelType}
                onChange={(e) =>
                  onChange({ ...input, fuelType: e.target.value as TurboSizingInput['fuelType'] })
                }
                className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-md bg-white"
              >
                <option value="pump-98">98 RON / 93 AKI Pump</option>
                <option value="e85">E85 Ethanol Blend</option>
                <option value="race-102">102+ Race Fuel</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">CHRA Bearing</label>
              <select
                value={input.bearingType}
                onChange={(e) =>
                  onChange({
                    ...input,
                    bearingType: e.target.value as TurboSizingInput['bearingType'],
                  })
                }
                className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-md bg-white"
              >
                <option value="ball-bearing">Ceramic Ball-Bearing</option>
                <option value="journal-bearing">Hydrodynamic Journal</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Configuration</label>
              <select
                value={input.turboCount}
                onChange={(e) =>
                  onChange({ ...input, turboCount: Number(e.target.value) === 2 ? 2 : 1 })
                }
                className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-md bg-white"
              >
                <option value={1}>Single Turbo</option>
                <option value={2}>Twin Turbo (Parallel)</option>
              </select>
            </div>
          </div>

          {/* Explicit SI Boundary Conditions, Material Grade, Wall Thickness & Bend CLR */}
          <div className="pt-3 border-t border-slate-100 space-y-2">
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-600">
              Ambient Conditions, Losses &amp; Charge-Pipe Fabrication (ISO 2533 / SAE J1723)
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <div>
                <label className="block text-[11px] font-medium text-slate-700 mb-1">
                  Ambient P (kPa)
                </label>
                <input
                  type="number"
                  step={0.5}
                  min={65}
                  max={108}
                  value={input.ambientPressureKpa ?? ISO_2533_STD_PRESSURE_KPA}
                  onChange={(e) =>
                    onChange({
                      ...input,
                      ambientPressureKpa: Number(e.target.value) || ISO_2533_STD_PRESSURE_KPA,
                    })
                  }
                  className="w-full px-2 py-1.5 text-xs font-mono tabular-nums border border-slate-300 rounded-md"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-700 mb-1">
                  Ambient T (°C)
                </label>
                <input
                  type="number"
                  step={1}
                  min={-15}
                  max={55}
                  value={input.ambientTempC}
                  onChange={(e) =>
                    onChange({ ...input, ambientTempC: Number(e.target.value) || 25 })
                  }
                  className="w-full px-2 py-1.5 text-xs font-mono tabular-nums border border-slate-300 rounded-md"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-700 mb-1">
                  Comp. Eff. η (%)
                </label>
                <input
                  type="number"
                  step={1}
                  min={55}
                  max={84}
                  value={input.compressorEfficiencyPct ?? 72}
                  onChange={(e) =>
                    onChange({ ...input, compressorEfficiencyPct: Number(e.target.value) || 72 })
                  }
                  className="w-full px-2 py-1.5 text-xs font-mono tabular-nums border border-slate-300 rounded-md"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-700 mb-1">
                  Intake / IC ΔP (kPa)
                </label>
                <div className="flex gap-1">
                  <input
                    type="number"
                    step={0.5}
                    min={0}
                    max={15}
                    title="Intake filter/duct ΔP (kPa)"
                    value={input.intakeDropKpa ?? 3.45}
                    onChange={(e) =>
                      onChange({ ...input, intakeDropKpa: Math.max(0, Number(e.target.value) || 0) })
                    }
                    className="w-1/2 px-1.5 py-1.5 text-xs font-mono tabular-nums border border-slate-300 rounded-md"
                  />
                  <input
                    type="number"
                    step={0.5}
                    min={0}
                    max={25}
                    title="Intercooler core ΔP (kPa)"
                    value={input.icDropKpa ?? 8.27}
                    onChange={(e) =>
                      onChange({ ...input, icDropKpa: Math.max(0, Number(e.target.value) || 0) })
                    }
                    className="w-1/2 px-1.5 py-1.5 text-xs font-mono tabular-nums border border-slate-300 rounded-md"
                  />
                </div>
              </div>
              <div className="col-span-2">
                <label className="block text-[11px] font-medium text-slate-700 mb-1">
                  Charge-Pipe Alloy
                </label>
                <select
                  value={input.chargePipeMaterial ?? '6061-t6'}
                  onChange={(e) =>
                    onChange({
                      ...input,
                      chargePipeMaterial: e.target.value as ChargePipeMaterialId,
                    })
                  }
                  className="w-full px-2 py-1.5 text-xs border border-slate-300 rounded-md bg-white"
                >
                  <option value="6061-t6">EN AW-6061-T6 Aluminum</option>
                  <option value="304-ss">EN 1.4301 / AISI 304 Stainless</option>
                  <option value="ti-gr2">ASTM B338 Titanium Gr.2</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-700 mb-1">
                  Wall t (mm)
                </label>
                <input
                  type="number"
                  step={0.1}
                  min={0.9}
                  max={3.0}
                  value={input.chargePipeWallMm ?? 1.6}
                  onChange={(e) =>
                    onChange({ ...input, chargePipeWallMm: Number(e.target.value) || 1.6 })
                  }
                  className="w-full px-2 py-1.5 text-xs font-mono tabular-nums border border-slate-300 rounded-md"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-700 mb-1">
                  Bend CLR (×D)
                </label>
                <input
                  type="number"
                  step={0.25}
                  min={1.0}
                  max={2.5}
                  value={input.chargePipeClrRatio ?? 1.5}
                  onChange={(e) =>
                    onChange({ ...input, chargePipeClrRatio: Number(e.target.value) || 1.5 })
                  }
                  className="w-full px-2 py-1.5 text-xs font-mono tabular-nums border border-slate-300 rounded-md"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Right Turbo Match & Plumbing Fabrication Spec Card */}
        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-lg p-4 space-y-3">
          <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-1.5">
            <Gauge className="w-4 h-4 text-blue-600" />
            Compressor Match &amp; Workshop Plumbing Specification
          </h3>
          <dl className="divide-y divide-slate-100 text-xs">
            <div className="py-2 flex justify-between gap-4">
              <dt className="text-slate-500">Recommended Frame Class</dt>
              <dd className="font-semibold text-slate-900 text-right">{res.recommendedFrameClass}</dd>
            </div>
            <div className="py-2 flex justify-between gap-4">
              <dt className="text-slate-500">Turbine Housing A/R</dt>
              <dd className="font-mono font-semibold text-blue-700 text-right">{res.recommendedTurbineAR}</dd>
            </div>
            <div className="py-2 flex justify-between gap-4">
              <dt className="text-slate-500">Oil Feed Line &amp; Restrictor</dt>
              <dd className="font-medium text-slate-900 text-right">{res.oilFeedSpec}</dd>
            </div>
            <div className="py-2 flex justify-between gap-4">
              <dt className="text-slate-500">Gravity Oil Drain Line</dt>
              <dd className="font-medium text-slate-900 text-right">{res.oilDrainSpec}</dd>
            </div>
            <div className="py-2 flex justify-between gap-4">
              <dt className="text-slate-500">Manifold / Downpipe Alloy</dt>
              <dd className="font-medium text-slate-900 text-right">
                321 Stainless Sch 10 (2.8 mm) manifold · 304 SS 1.5 mm downpipe (back-purged)
              </dd>
            </div>
            <div className="py-2 flex justify-between gap-4">
              <dt className="text-slate-500">Charge Pipe Spec &amp; Bend CLR</dt>
              <dd className="font-medium text-slate-900 text-right">
                Ø{input.targetChargePipeOdMm}×{res.chargePipeWallMm.toFixed(1)} mm (ID {res.chargePipeIdMm} mm) · {res.chargePipeClrMm} mm CLR · Roll 2.5 mm bead
              </dd>
            </div>
          </dl>
        </div>
      </div>

      {/* Live SI Parameter & Assumption Audit Table */}
      <EngineeringAssumptionTable
        title="Forced Induction SI Parameter & Assumption Table (ISO 2533 / SAE J1723)"
        rows={res.parameterAssumptions}
        verified={Boolean(input.verifiedParameters)}
        onToggleVerified={(verifiedParameters) => onChange({ ...input, verifiedParameters })}
      />
    </div>
  );
};

export const IvaCoatingsGuidePanel: React.FC = () => {
  const [subTab, setSubTab] = useState<'iva' | 'coatings' | 'metal-finishing'>('iva');
  const [checkedIds, setCheckedIds] = useState<string[]>([]);
  const [nominalBoreMm, setNominalBoreMm] = useState<number>(35.0);
  const [selectedCoatingId, setSelectedCoatingId] = useState<string>('anodize-type3');

  const toggleRule = (id: string) =>
    setCheckedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

  const selectedCoating =
    COATING_ALLOWANCE_DATABASE.find((c) => c.id === selectedCoatingId) ??
    COATING_ALLOWANCE_DATABASE[0];

  return (
    <div className="space-y-5">
      {/* Sub-tab switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Compliance and coatings handbook tabs"
          className="inline-flex items-center bg-slate-100 p-1 rounded-lg border border-slate-200"
        >
          {(
            [
              { id: 'iva', label: 'UK IVA / MOT Compliance' },
              { id: 'coatings', label: 'Coatings & Machined Fit Allowances' },
              { id: 'metal-finishing', label: 'Metal-Finishing & Post-Weld Heat Treat' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={subTab === t.id}
              onClick={() => setSubTab(t.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                subTab === t.id
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
        {subTab === 'iva' && (
          <div className="text-xs font-mono text-slate-600">
            Audit progress: {checkedIds.length} / {UK_IVA_COMPLIANCE_RULES.length} verified
          </div>
        )}
      </div>

      {subTab === 'iva' && (
        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-blue-600" />
              UK IVA / MOT &amp; Custom Car Road-Legal Build Checklist
            </h3>
            <span className="text-xs text-slate-500">DVSA IVA M1 Inspection Manual Reference</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 text-left">
                  <th className="py-2 px-3 w-10">Pass</th>
                  <th className="py-2 px-3">Section &amp; Standard</th>
                  <th className="py-2 px-3">Requirement</th>
                  <th className="py-2 px-3">Workshop Fabrication Spec</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {UK_IVA_COMPLIANCE_RULES.map((rule) => {
                  const done = checkedIds.includes(rule.id);
                  return (
                    <tr
                      key={rule.id}
                      onClick={() => toggleRule(rule.id)}
                      className={`cursor-pointer transition-colors ${
                        done ? 'bg-emerald-50/50' : 'hover:bg-slate-50'
                      }`}
                    >
                      <td className="py-2.5 px-3">
                        <input
                          type="checkbox"
                          checked={done}
                          onChange={() => {}}
                          className="rounded border-slate-300 text-emerald-600"
                        />
                      </td>
                      <td className="py-2.5 px-3 whitespace-nowrap">
                        <div className="font-semibold text-slate-900">{rule.standard}</div>
                        <div className="text-[11px] text-slate-500">{rule.section}</div>
                      </td>
                      <td className="py-2.5 px-3 font-medium text-slate-800">{rule.requirement}</td>
                      <td className="py-2.5 px-3 text-slate-600 leading-relaxed">{rule.workshopSpec}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {subTab === 'coatings' && (
        <div className="space-y-4">
          {/* Interactive Pre-Coating Machining Calculator */}
          <div className="bg-white border border-slate-200 rounded-lg p-4 grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
            <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Surface Process
                </label>
                <select
                  value={selectedCoatingId}
                  onChange={(e) => setSelectedCoatingId(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-md bg-white"
                >
                  {COATING_ALLOWANCE_DATABASE.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.process}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Finished Target Dia (mm)
                </label>
                <input
                  type="number"
                  step={0.1}
                  min={2}
                  max={300}
                  value={nominalBoreMm}
                  onChange={(e) => setNominalBoreMm(Math.max(2, Number(e.target.value) || 35))}
                  className="w-full px-2.5 py-1.5 text-sm font-mono tabular-nums border border-slate-300 rounded-md"
                />
              </div>
            </div>
            <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-3 gap-3">
              <div className="bg-slate-50 border border-slate-200 rounded-md p-2.5">
                <div className="text-[11px] text-slate-500">Machine Bore BEFORE Coat</div>
                <div className="text-base font-mono font-semibold text-blue-700 tabular-nums mt-0.5">
                  Ø{(nominalBoreMm + selectedCoating.boreShrinkMm).toFixed(3)} mm
                </div>
                <div className="text-[11px] text-slate-500">
                  (+{selectedCoating.boreShrinkMm.toFixed(3)} mm oversize)
                </div>
              </div>
              <div className="bg-slate-50 border border-slate-200 rounded-md p-2.5">
                <div className="text-[11px] text-slate-500">Machine Shaft BEFORE Coat</div>
                <div className="text-base font-mono font-semibold text-blue-700 tabular-nums mt-0.5">
                  Ø{(nominalBoreMm - selectedCoating.shaftGrowthMm).toFixed(3)} mm
                </div>
                <div className="text-[11px] text-slate-500">
                  (−{selectedCoating.shaftGrowthMm.toFixed(3)} mm undersize)
                </div>
              </div>
              <div className="bg-slate-50 border border-slate-200 rounded-md p-2.5">
                <div className="text-[11px] text-slate-500">Cure / Bath Temp</div>
                <div className="text-xs font-semibold text-slate-900 mt-1">
                  {selectedCoating.bakeTempC}
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 text-left">
                    <th className="py-2 px-3">Coating / Plating</th>
                    <th className="py-2 px-2.5 text-right">Build / Face</th>
                    <th className="py-2 px-2.5 text-right">Bore Shrink</th>
                    <th className="py-2 px-3">Thread &amp; Masking Rule</th>
                    <th className="py-2 px-3">Metallurgy Caution</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {COATING_ALLOWANCE_DATABASE.map((c) => (
                    <tr
                      key={c.id}
                      onClick={() => setSelectedCoatingId(c.id)}
                      className={`cursor-pointer ${
                        c.id === selectedCoatingId ? 'bg-blue-50/60' : 'hover:bg-slate-50'
                      }`}
                    >
                      <td className="py-2.5 px-3 font-semibold text-slate-900">{c.process}</td>
                      <td className="py-2.5 px-2.5 font-mono text-right tabular-nums whitespace-nowrap">
                        {c.thicknessPerFaceUm[0]}–{c.thicknessPerFaceUm[1]} µm
                      </td>
                      <td className="py-2.5 px-2.5 font-mono text-right tabular-nums text-blue-700 font-semibold whitespace-nowrap">
                        −{c.boreShrinkMm.toFixed(3)} mm
                      </td>
                      <td className="py-2.5 px-3 text-slate-600">{c.threadAndFitRule}</td>
                      <td className="py-2.5 px-3 text-amber-900">{c.alloyCaution}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {subTab === 'metal-finishing' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {METAL_FINISHING_GUIDES.map((g) => (
            <div key={g.topic} className="bg-white border border-slate-200 rounded-lg p-4 space-y-2">
              <div className="flex items-start justify-between gap-2">
                <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-1.5">
                  <Sliders className="w-4 h-4 text-blue-600 shrink-0" />
                  {g.topic}
                </h3>
                <CheckSquare className="w-4 h-4 text-emerald-600 shrink-0" />
              </div>
              <div className="text-xs font-mono font-semibold text-blue-800 bg-blue-50/70 border border-blue-100 rounded px-2.5 py-1.5">
                {g.spec}
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">{g.detail}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
