import React from 'react';
import { AlertTriangle, CheckCircle2 } from 'lucide-react';
import { UnitSystem } from '../types/engineering';
import { fmtLen } from '../utils/engineeringRefMath';
import {
  calculateCoiloverShockMount,
  calculateExhaustHelmholtz,
  calculateHingeSwingClearance,
  calculateSteeringColumnUJoint,
  COILOVER_PRESETS,
  CoiloverShockMountInput,
  EXHAUST_HELMHOLTZ_PRESETS,
  ExhaustHelmholtzInput,
  HINGE_SWING_PRESETS,
  HingeSwingClearanceInput,
  STEERING_COLUMN_PRESETS,
  SteeringColumnUJointInput,
} from '../utils/chassisHardwareMath';

// ============================================================================
// REF 49: COILOVER / SHOCK MOUNT & BUMP-STOP TRAVEL CHECKER
// ============================================================================

export const CoiloverShockMountPanel: React.FC<{
  input: CoiloverShockMountInput;
  onChange: (next: CoiloverShockMountInput) => void;
  unit: UnitSystem;
}> = ({ input, onChange, unit }) => {
  const res = calculateCoiloverShockMount(input);
  const up = <K extends keyof CoiloverShockMountInput>(k: K, v: CoiloverShockMountInput[K]) =>
    onChange({ ...input, [k]: v });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 mr-1">
          Suspension Preset:
        </span>
        {Object.entries(COILOVER_PRESETS).map(([key, p]) => (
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
            Damper, Spring &amp; Travel Inputs
          </div>
          <div className="grid grid-cols-2 gap-2">
            <label className="text-[11px] text-slate-600">
              Wheel Bump Travel (mm)
              <input
                type="number"
                value={input.wheelBumpTravelMm}
                onChange={(e) => up('wheelBumpTravelMm', Number(e.target.value) || 70)}
                className="mt-0.5 w-full px-2 py-1 text-xs font-mono bg-white border border-slate-300 rounded"
              />
            </label>
            <label className="text-[11px] text-slate-600">
              Wheel Droop Travel (mm)
              <input
                type="number"
                value={input.wheelDroopTravelMm}
                onChange={(e) => up('wheelDroopTravelMm', Number(e.target.value) || 60)}
                className="mt-0.5 w-full px-2 py-1 text-xs font-mono bg-white border border-slate-300 rounded"
              />
            </label>
            <label className="text-[11px] text-slate-600">
              Motion Ratio (0.4–1.0)
              <input
                type="number"
                step={0.02}
                value={input.motionRatio}
                onChange={(e) => up('motionRatio', Number(e.target.value) || 0.75)}
                className="mt-0.5 w-full px-2 py-1 text-xs font-mono bg-white border border-slate-300 rounded"
              />
            </label>
            <label className="text-[11px] text-slate-600">
              Shock Angle from Vert (°)
              <input
                type="number"
                value={input.shockAngleFromVertDeg}
                onChange={(e) => up('shockAngleFromVertDeg', Number(e.target.value) || 15)}
                className="mt-0.5 w-full px-2 py-1 text-xs font-mono bg-white border border-slate-300 rounded"
              />
            </label>
            <label className="text-[11px] text-slate-600">
              Shock Extended Eye (mm)
              <input
                type="number"
                value={input.shockExtendedEyeMm}
                onChange={(e) => up('shockExtendedEyeMm', Number(e.target.value) || 380)}
                className="mt-0.5 w-full px-2 py-1 text-xs font-mono bg-white border border-slate-300 rounded"
              />
            </label>
            <label className="text-[11px] text-slate-600">
              Shock Compressed Eye (mm)
              <input
                type="number"
                value={input.shockCompressedEyeMm}
                onChange={(e) => up('shockCompressedEyeMm', Number(e.target.value) || 270)}
                className="mt-0.5 w-full px-2 py-1 text-xs font-mono bg-white border border-slate-300 rounded"
              />
            </label>
            <label className="text-[11px] text-slate-600">
              Bump Stop Free / Comp (mm)
              <div className="flex gap-1 mt-0.5">
                <input
                  type="number"
                  value={input.bumpStopFreeHeightMm}
                  onChange={(e) => up('bumpStopFreeHeightMm', Number(e.target.value) || 30)}
                  className="w-1/2 px-1.5 py-1 text-xs font-mono bg-white border border-slate-300 rounded"
                />
                <input
                  type="number"
                  value={input.bumpStopCompressedHeightMm}
                  onChange={(e) => up('bumpStopCompressedHeightMm', Number(e.target.value) || 14)}
                  className="w-1/2 px-1.5 py-1 text-xs font-mono bg-white border border-slate-300 rounded"
                />
              </div>
            </label>
            <label className="text-[11px] text-slate-600">
              Spring Free Length (mm)
              <input
                type="number"
                value={input.springFreeLengthMm}
                onChange={(e) => up('springFreeLengthMm', Number(e.target.value) || 203)}
                className="mt-0.5 w-full px-2 py-1 text-xs font-mono bg-white border border-slate-300 rounded"
              />
            </label>
            <label className="text-[11px] text-slate-600">
              Spring Wire / Active Coils
              <div className="flex gap-1 mt-0.5">
                <input
                  type="number"
                  step={0.5}
                  value={input.springWireDiaMm}
                  onChange={(e) => up('springWireDiaMm', Number(e.target.value) || 11)}
                  className="w-1/2 px-1.5 py-1 text-xs font-mono bg-white border border-slate-300 rounded"
                />
                <input
                  type="number"
                  step={0.5}
                  value={input.springActiveCoils}
                  onChange={(e) => up('springActiveCoils', Number(e.target.value) || 6.5)}
                  className="w-1/2 px-1.5 py-1 text-xs font-mono bg-white border border-slate-300 rounded"
                />
              </div>
            </label>
            <label className="text-[11px] text-slate-600">
              Spring Rate (N/mm) / Preload
              <div className="flex gap-1 mt-0.5">
                <input
                  type="number"
                  value={input.springRateNmm}
                  onChange={(e) => up('springRateNmm', Number(e.target.value) || 60)}
                  className="w-1/2 px-1.5 py-1 text-xs font-mono bg-white border border-slate-300 rounded"
                />
                <input
                  type="number"
                  value={input.springPreloadMm}
                  onChange={(e) => up('springPreloadMm', Number(e.target.value) || 8)}
                  className="w-1/2 px-1.5 py-1 text-xs font-mono bg-white border border-slate-300 rounded"
                />
              </div>
            </label>
          </div>
        </div>

        <div className="lg:col-span-7 space-y-3">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            <div className="bg-blue-50 border border-blue-200 rounded p-2.5">
              <div className="text-[10px] font-semibold text-blue-700 uppercase">Weld Tabs At</div>
              <div className="text-lg font-bold font-mono text-blue-950">
                {fmtLen(res.targetRideEyeToEyeMm, unit, 1, 2)}
              </div>
              <div className="text-[10px] text-blue-700">Ride Eye-to-Eye</div>
            </div>
            <div className="bg-slate-50 border border-slate-200 rounded p-2.5">
              <div className="text-[10px] font-semibold text-slate-600 uppercase">Bump / Droop</div>
              <div className="text-lg font-bold font-mono text-slate-900">
                {res.bumpStrokePct.toFixed(0)}/{res.droopStrokePct.toFixed(0)}%
              </div>
              <div className="text-[10px] text-slate-600">
                Usable {Math.round(res.usableStrokeAboveBumpStopMm)} mm
              </div>
            </div>
            <div
              className={`border rounded p-2.5 ${
                res.bumpClearanceMarginMm < 0
                  ? 'bg-red-50 border-red-300'
                  : 'bg-emerald-50 border-emerald-200'
              }`}
            >
              <div className="text-[10px] font-semibold uppercase text-slate-700">Bump Margin</div>
              <div className="text-lg font-bold font-mono text-slate-950">
                {res.bumpClearanceMarginMm >= 0 ? '+' : ''}
                {res.bumpClearanceMarginMm.toFixed(1)} mm
              </div>
              <div className="text-[10px] text-slate-600">Above compressed stop</div>
            </div>
            <div
              className={`border rounded p-2.5 ${
                res.coilBindMarginMm < 8
                  ? 'bg-red-50 border-red-300'
                  : 'bg-emerald-50 border-emerald-200'
              }`}
            >
              <div className="text-[10px] font-semibold uppercase text-slate-700">Coil Bind</div>
              <div className="text-lg font-bold font-mono text-slate-950">
                +{res.coilBindMarginMm.toFixed(1)} mm
              </div>
              <div className="text-[10px] text-slate-600">
                Wheel Rate {res.effectiveWheelRateNmm.toFixed(1)} N/mm
              </div>
            </div>
          </div>

          {/* 3-state coilover length diagram (Full Droop / Ride Height / Full Bump) */}
          <div className="bg-white border border-slate-200 rounded-md p-3">
            <div className="text-[11px] font-semibold text-slate-700 mb-1.5">
              Coilover Eye-to-Eye Stroke Envelope (Droop · Static Ride · Full Bump)
            </div>
            <svg viewBox="0 0 420 130" className="w-full h-32 bg-slate-50 rounded border border-slate-200">
              {[
                { label: 'FULL DROOP', len: res.fullDroopEyeToEyeMm, x: 75, color: '#0284c7' },
                { label: 'STATIC RIDE', len: res.targetRideEyeToEyeMm, x: 210, color: '#16a34a' },
                {
                  label: 'FULL BUMP',
                  len: res.fullBumpEyeToEyeMm,
                  x: 345,
                  color: res.bumpClearanceMarginMm < 0 ? '#dc2626' : '#ea580c',
                },
              ].map((st) => {
                const maxL = Math.max(input.shockExtendedEyeMm, res.fullDroopEyeToEyeMm, 300);
                const h = Math.max(36, (st.len / maxL) * 86);
                const yBot = 108;
                const yTop = yBot - h;
                return (
                  <g key={st.label}>
                    <circle cx={st.x} cy={yTop} r={5} fill="#fff" stroke={st.color} strokeWidth="2.5" />
                    <circle cx={st.x} cy={yBot} r={5} fill="#fff" stroke={st.color} strokeWidth="2.5" />
                    <rect x={st.x - 10} y={yBot - 38} width="20" height="33" rx="2" fill="#334155" />
                    <line x1={st.x} y1={yTop + 5} x2={st.x} y2={yBot - 38} stroke="#94a3b8" strokeWidth="4" />
                    <rect
                      x={st.x - 16}
                      y={yTop + 8}
                      width="32"
                      height={Math.max(18, h - 22)}
                      fill="none"
                      stroke={st.color}
                      strokeWidth="2"
                      strokeDasharray="4 3"
                    />
                    <text x={st.x} y="16" textAnchor="middle" fontSize="9" fontWeight="bold" fill={st.color}>
                      {st.label}
                    </text>
                    <text x={st.x} y="124" textAnchor="middle" fontSize="9.5" fontFamily="monospace" fontWeight="bold" fill="#0f172a">
                      {Math.round(st.len)} mm
                    </text>
                  </g>
                );
              })}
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
// REF 50: EXHAUST HELMHOLTZ ANTI-DRONE J-PIPE & SILENCER BUILDER
// ============================================================================

export const ExhaustHelmholtzPanel: React.FC<{
  input: ExhaustHelmholtzInput;
  onChange: (next: ExhaustHelmholtzInput) => void;
  unit: UnitSystem;
}> = ({ input, onChange, unit }) => {
  const res = calculateExhaustHelmholtz(input);
  const up = <K extends keyof ExhaustHelmholtzInput>(k: K, v: ExhaustHelmholtzInput[K]) =>
    onChange({ ...input, [k]: v });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 mr-1">
          Exhaust Preset:
        </span>
        {Object.entries(EXHAUST_HELMHOLTZ_PRESETS).map(([key, p]) => (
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
            Drone Target &amp; Silencer Box Specs
          </div>
          <div className="grid grid-cols-2 gap-2">
            <label className="text-[11px] text-slate-600">
              Cylinders
              <input
                type="number"
                min={2}
                max={12}
                value={input.cylinders}
                onChange={(e) => up('cylinders', Number(e.target.value) || 8)}
                className="mt-0.5 w-full px-2 py-1 text-xs font-mono bg-white border border-slate-300 rounded"
              />
            </label>
            <label className="text-[11px] text-slate-600">
              System Topology
              <select
                value={input.exhaustBankType}
                onChange={(e) =>
                  up('exhaustBankType', e.target.value as ExhaustHelmholtzInput['exhaustBankType'])
                }
                className="mt-0.5 w-full px-2 py-1 text-xs bg-white border border-slate-300 rounded"
              >
                <option value="single-combined">Single Combined / X-Pipe</option>
                <option value="dual-split-banks">True Dual (Per Bank)</option>
              </select>
            </label>
            <label className="text-[11px] text-slate-600">
              Target Drone RPM
              <input
                type="number"
                step={50}
                value={input.droneRpm}
                onChange={(e) => up('droneRpm', Number(e.target.value) || 2100)}
                className="mt-0.5 w-full px-2 py-1 text-xs font-mono bg-white border border-slate-300 rounded"
              />
            </label>
            <label className="text-[11px] text-slate-600">
              Gas Temp at Branch (°C)
              <input
                type="number"
                step={20}
                value={input.exhaustGasTempC}
                onChange={(e) => up('exhaustGasTempC', Number(e.target.value) || 350)}
                className="mt-0.5 w-full px-2 py-1 text-xs font-mono bg-white border border-slate-300 rounded"
              />
            </label>
            <label className="text-[11px] text-slate-600">
              Main Pipe ID (mm)
              <input
                type="number"
                step={1}
                value={input.mainPipeIdMm}
                onChange={(e) => up('mainPipeIdMm', Number(e.target.value) || 63.5)}
                className="mt-0.5 w-full px-2 py-1 text-xs font-mono bg-white border border-slate-300 rounded"
              />
            </label>
            <label className="text-[11px] text-slate-600">
              J-Pipe Branch ID (mm)
              <input
                type="number"
                step={1}
                value={input.jPipeIdMm}
                onChange={(e) => up('jPipeIdMm', Number(e.target.value) || 50)}
                className="mt-0.5 w-full px-2 py-1 text-xs font-mono bg-white border border-slate-300 rounded"
              />
            </label>
            <label className="text-[11px] text-slate-600">
              Silencer Body Length (mm)
              <input
                type="number"
                step={10}
                value={input.silencerBodyLengthMm}
                onChange={(e) => up('silencerBodyLengthMm', Number(e.target.value) || 450)}
                className="mt-0.5 w-full px-2 py-1 text-xs font-mono bg-white border border-slate-300 rounded"
              />
            </label>
            <label className="text-[11px] text-slate-600">
              Shell W × H (mm)
              <div className="flex gap-1 mt-0.5">
                <input
                  type="number"
                  step={5}
                  value={input.silencerShellWidthMm}
                  onChange={(e) => up('silencerShellWidthMm', Number(e.target.value) || 180)}
                  className="w-1/2 px-1.5 py-1 text-xs font-mono bg-white border border-slate-300 rounded"
                />
                <input
                  type="number"
                  step={5}
                  value={input.silencerShellHeightMm}
                  onChange={(e) => up('silencerShellHeightMm', Number(e.target.value) || 120)}
                  className="w-1/2 px-1.5 py-1 text-xs font-mono bg-white border border-slate-300 rounded"
                />
              </div>
            </label>
            <label className="col-span-2 text-[11px] text-slate-600">
              Acoustic Packing Material
              <select
                value={input.packingType}
                onChange={(e) =>
                  up('packingType', e.target.value as ExhaustHelmholtzInput['packingType'])
                }
                className="mt-0.5 w-full px-2 py-1 text-xs bg-white border border-slate-300 rounded"
              >
                <option value="basalt-wool">Basalt Continuous Fiber Wool (High-Temp)</option>
                <option value="e-glass-mat">Needled E-Glass Silent Mat</option>
                <option value="stainless-wire-plus-wool">Stainless Steel Wire Mesh + Wool</option>
              </select>
            </label>
          </div>
        </div>

        <div className="lg:col-span-7 space-y-3">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            <div className="bg-blue-50 border border-blue-200 rounded p-2.5">
              <div className="text-[10px] font-semibold text-blue-700 uppercase">J-Pipe Length</div>
              <div className="text-lg font-bold font-mono text-blue-950">
                {fmtLen(res.endCorrectedJPipeMm, unit, 0, 1)}
              </div>
              <div className="text-[10px] text-blue-700">Centerline to cap</div>
            </div>
            <div className="bg-slate-50 border border-slate-200 rounded p-2.5">
              <div className="text-[10px] font-semibold text-slate-600 uppercase">Drone Freq</div>
              <div className="text-lg font-bold font-mono text-slate-900">
                {res.firingFrequencyHz.toFixed(1)} Hz
              </div>
              <div className="text-[10px] text-slate-600">c = {Math.round(res.speedOfSoundMs)} m/s</div>
            </div>
            <div className="bg-emerald-50 border border-emerald-200 rounded p-2.5">
              <div className="text-[10px] font-semibold text-emerald-700 uppercase">Wool Weight</div>
              <div className="text-lg font-bold font-mono text-emerald-950">
                {Math.round(res.packingWeightGrams)} g
              </div>
              <div className="text-[10px] text-emerald-700">Vol {res.packingVolumeL.toFixed(1)} L</div>
            </div>
            <div className="bg-slate-50 border border-slate-200 rounded p-2.5">
              <div className="text-[10px] font-semibold text-slate-600 uppercase">Est Silencing</div>
              <div className="text-lg font-bold font-mono text-slate-900">
                −{res.estimatedDbDrop.toFixed(0)} dB
              </div>
              <div className="text-[10px] text-slate-600">Straight-through core</div>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-md p-3">
            <div className="text-[11px] font-semibold text-slate-700 mb-1.5">
              Quarter-Wave J-Pipe Branch &amp; Straight-Through Silencer Layout
            </div>
            <svg viewBox="0 0 420 130" className="w-full h-32 bg-slate-50 rounded border border-slate-200">
              {/* Main exhaust run */}
              <rect x="20" y="34" width="380" height="22" fill="#cbd5e1" stroke="#334155" strokeWidth="1.5" />
              {/* Silencer canister */}
              <rect x="240" y="14" width="130" height="62" rx="8" fill="#fef3c7" stroke="#92400e" strokeWidth="1.5" />
              <line x1="240" y1="34" x2="370" y2="34" stroke="#64748b" strokeDasharray="3 3" strokeWidth="1.5" />
              <line x1="240" y1="56" x2="370" y2="56" stroke="#64748b" strokeDasharray="3 3" strokeWidth="1.5" />
              <text x="305" y="28" textAnchor="middle" fontSize="8.5" fontWeight="bold" fill="#92400e">
                {Math.round(res.packingWeightGrams)}g Packing
              </text>
              <text x="305" y="70" textAnchor="middle" fontSize="8" fill="#78350f">
                {input.silencerBodyLengthMm}×{input.silencerShellWidthMm} mm
              </text>

              {/* Quarter-wave J-pipe branch */}
              <path
                d="M 110 56 L 110 96 Q 110 112 126 112 L 210 112"
                fill="none"
                stroke="#2563eb"
                strokeWidth="14"
                strokeLinecap="butt"
              />
              <path
                d="M 110 56 L 110 96 Q 110 112 126 112 L 210 112"
                fill="none"
                stroke="#dbeafe"
                strokeWidth="10"
              />
              {/* Welded Dead-End Cap */}
              <rect x="208" y="103" width="6" height="18" fill="#1e3a8a" />
              <text x="160" y="96" textAnchor="middle" fontSize="9.5" fontWeight="bold" fill="#1d4ed8">
                J-Pipe CL = {Math.round(res.endCorrectedJPipeMm)} mm
              </text>
              <text x="58" y="48" textAnchor="middle" fontSize="9" fontWeight="bold" fill="#0f172a">
                FLOW →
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
// REF 51: STEERING COLUMN U-JOINT PHASING & ROUTING SOLVER
// ============================================================================

export const SteeringColumnUJointPanel: React.FC<{
  input: SteeringColumnUJointInput;
  onChange: (next: SteeringColumnUJointInput) => void;
  unit: UnitSystem;
}> = ({ input, onChange, unit }) => {
  const res = calculateSteeringColumnUJoint(input);
  const up = <K extends keyof SteeringColumnUJointInput>(k: K, v: SteeringColumnUJointInput[K]) =>
    onChange({ ...input, [k]: v });

  // Side view SVG coordinates
  const maxX = Math.max(460, input.rackPinionXMm + 40);
  const maxY = Math.max(280, input.firewallExitYMm + 40);
  const sx = (x: number) => 45 + (x / maxX) * 330;
  const sy = (y: number) => 122 - (y / maxY) * 95;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 mr-1">
          Shaft Layout:
        </span>
        {Object.entries(STEERING_COLUMN_PRESETS).map(([key, p]) => (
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
            3D Routing Coordinates (mm from Rack Datum)
          </div>
          <div className="grid grid-cols-2 gap-2">
            <label className="col-span-2 text-[11px] text-slate-600">
              Joint Configuration
              <select
                value={input.jointConfig}
                onChange={(e) =>
                  up('jointConfig', e.target.value as SteeringColumnUJointInput['jointConfig'])
                }
                className="mt-0.5 w-full px-2 py-1 text-xs bg-white border border-slate-300 rounded"
              >
                <option value="2-joint-direct">2-Joint Direct Intermediate Shaft</option>
                <option value="3-joint-heim-support">3-Joint + Chassis Support Heim Bearing</option>
              </select>
            </label>
            <label className="text-[11px] text-slate-600">
              Firewall Height Y (mm)
              <input
                type="number"
                value={input.firewallExitYMm}
                onChange={(e) => up('firewallExitYMm', Number(e.target.value) || 240)}
                className="mt-0.5 w-full px-2 py-1 text-xs font-mono bg-white border border-slate-300 rounded"
              />
            </label>
            <label className="text-[11px] text-slate-600">
              Column Slope Down (°)
              <input
                type="number"
                value={input.columnSlopeDownDeg}
                onChange={(e) => up('columnSlopeDownDeg', Number(e.target.value) || 20)}
                className="mt-0.5 w-full px-2 py-1 text-xs font-mono bg-white border border-slate-300 rounded"
              />
            </label>
            <label className="text-[11px] text-slate-600">
              Rack Pinion X / Z (mm)
              <div className="flex gap-1 mt-0.5">
                <input
                  type="number"
                  value={input.rackPinionXMm}
                  onChange={(e) => up('rackPinionXMm', Number(e.target.value) || 450)}
                  className="w-1/2 px-1.5 py-1 text-xs font-mono bg-white border border-slate-300 rounded"
                />
                <input
                  type="number"
                  value={input.rackPinionZMm}
                  onChange={(e) => up('rackPinionZMm', Number(e.target.value) || 45)}
                  className="w-1/2 px-1.5 py-1 text-xs font-mono bg-white border border-slate-300 rounded"
                />
              </div>
            </label>
            <label className="text-[11px] text-slate-600">
              Rack Pinion Up Angle (°)
              <input
                type="number"
                value={input.rackPinionUpDeg}
                onChange={(e) => up('rackPinionUpDeg', Number(e.target.value) || 28)}
                className="mt-0.5 w-full px-2 py-1 text-xs font-mono bg-white border border-slate-300 rounded"
              />
            </label>
            {input.jointConfig === '3-joint-heim-support' && (
              <>
                <label className="text-[11px] text-slate-600">
                  Support Heim X / Y (mm)
                  <div className="flex gap-1 mt-0.5">
                    <input
                      type="number"
                      value={input.supportHeimXMm}
                      onChange={(e) => up('supportHeimXMm', Number(e.target.value) || 230)}
                      className="w-1/2 px-1.5 py-1 text-xs font-mono bg-white border border-slate-300 rounded"
                    />
                    <input
                      type="number"
                      value={input.supportHeimYMm}
                      onChange={(e) => up('supportHeimYMm', Number(e.target.value) || 150)}
                      className="w-1/2 px-1.5 py-1 text-xs font-mono bg-white border border-slate-300 rounded"
                    />
                  </div>
                </label>
                <label className="text-[11px] text-slate-600">
                  Heim Lateral Dodge Z (mm)
                  <input
                    type="number"
                    value={input.supportHeimZMm}
                    onChange={(e) => up('supportHeimZMm', Number(e.target.value) || 95)}
                    className="mt-0.5 w-full px-2 py-1 text-xs font-mono bg-white border border-slate-300 rounded"
                  />
                </label>
              </>
            )}
          </div>
        </div>

        <div className="lg:col-span-7 space-y-3">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            <div
              className={`border rounded p-2.5 ${
                res.maxJointAngleDeg > 32 ? 'bg-red-50 border-red-300' : 'bg-emerald-50 border-emerald-200'
              }`}
            >
              <div className="text-[10px] font-semibold uppercase text-slate-700">Max Joint ∠</div>
              <div className="text-lg font-bold font-mono text-slate-950">
                {res.maxJointAngleDeg.toFixed(1)}°
              </div>
              <div className="text-[10px] text-slate-600">{res.steeringFeelRating}</div>
            </div>
            <div className="bg-blue-50 border border-blue-200 rounded p-2.5">
              <div className="text-[10px] font-semibold text-blue-700 uppercase">Upper Shaft Cut</div>
              <div className="text-lg font-bold font-mono text-blue-950">
                {fmtLen(res.upperShaftCutLenMm, unit, 0, 1)}
              </div>
              <div className="text-[10px] text-blue-700">C2C {Math.round(res.upperShaftC2CMm)} mm</div>
            </div>
            <div className="bg-slate-50 border border-slate-200 rounded p-2.5">
              <div className="text-[10px] font-semibold text-slate-600 uppercase">Lower Shaft Cut</div>
              <div className="text-lg font-bold font-mono text-slate-900">
                {input.jointConfig === '3-joint-heim-support'
                  ? fmtLen(res.lowerShaftCutLenMm, unit, 0, 1)
                  : 'N/A'}
              </div>
              <div className="text-[10px] text-slate-600">
                {input.jointConfig === '3-joint-heim-support'
                  ? `C2C ${Math.round(res.lowerShaftC2CMm)} mm`
                  : 'Single intermediate'}
              </div>
            </div>
            <div className="bg-slate-50 border border-slate-200 rounded p-2.5">
              <div className="text-[10px] font-semibold text-slate-600 uppercase">Joint Angles</div>
              <div className="text-xs font-bold font-mono text-slate-900 mt-1">
                J1: {res.joint1AngleDeg.toFixed(1)}° · J2: {res.joint2AngleDeg.toFixed(1)}°
                {input.jointConfig === '3-joint-heim-support' ? ` · J3: ${res.joint3AngleDeg.toFixed(1)}°` : ''}
              </div>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-md p-3">
            <div className="text-[11px] font-semibold text-slate-700 mb-1.5">
              Side-Elevation Steering Shaft Geometry (Firewall → Rack Pinion)
            </div>
            <svg viewBox="0 0 420 140" className="w-full h-32 bg-slate-50 rounded border border-slate-200">
              {/* Firewall line */}
              <line x1={sx(0)} y1="12" x2={sx(0)} y2="128" stroke="#64748b" strokeWidth="3" />
              <text x={sx(0) - 4} y="22" textAnchor="end" fontSize="8.5" fill="#475569" fontWeight="bold">
                FW
              </text>
              {input.jointConfig === '2-joint-direct' ? (
                <>
                  <line
                    x1={sx(input.firewallExitXMm)}
                    y1={sy(input.firewallExitYMm)}
                    x2={sx(input.rackPinionXMm)}
                    y2={sy(input.rackPinionYMm)}
                    stroke="#2563eb"
                    strokeWidth="4"
                  />
                  <circle cx={sx(input.firewallExitXMm)} cy={sy(input.firewallExitYMm)} r="5" fill="#ea580c" />
                  <circle cx={sx(input.rackPinionXMm)} cy={sy(input.rackPinionYMm)} r="5" fill="#ea580c" />
                </>
              ) : (
                <>
                  <line
                    x1={sx(input.firewallExitXMm)}
                    y1={sy(input.firewallExitYMm)}
                    x2={sx(input.supportHeimXMm)}
                    y2={sy(input.supportHeimYMm)}
                    stroke="#2563eb"
                    strokeWidth="4"
                  />
                  <line
                    x1={sx(input.supportHeimXMm)}
                    y1={sy(input.supportHeimYMm)}
                    x2={sx(input.rackPinionXMm)}
                    y2={sy(input.rackPinionYMm)}
                    stroke="#0284c7"
                    strokeWidth="4"
                  />
                  <circle cx={sx(input.firewallExitXMm)} cy={sy(input.firewallExitYMm)} r="5" fill="#ea580c" />
                  <circle cx={sx(input.supportHeimXMm)} cy={sy(input.supportHeimYMm)} r="6" fill="#16a34a" />
                  <circle cx={sx(input.rackPinionXMm)} cy={sy(input.rackPinionYMm)} r="5" fill="#ea580c" />
                  <text
                    x={sx(input.supportHeimXMm)}
                    y={sy(input.supportHeimYMm) - 10}
                    textAnchor="middle"
                    fontSize="8.5"
                    fontWeight="bold"
                    fill="#15803d"
                  >
                    Heim Support ({res.joint2AngleDeg.toFixed(1)}°)
                  </text>
                </>
              )}
              <text
                x={sx(input.rackPinionXMm)}
                y={sy(input.rackPinionYMm) - 10}
                textAnchor="middle"
                fontSize="8.5"
                fontWeight="bold"
                fill="#0f172a"
              >
                Rack Pinion
              </text>
            </svg>
          </div>

          <div className="bg-blue-50 border border-blue-200 rounded-md p-2.5 text-[11px] text-blue-950">
            <strong>Phasing Rule:</strong> {res.phasingClockAdvice}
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
// REF 52: DOOR / BONNET HINGE SWING-ARC CLEARANCE CHECKER
// ============================================================================

export const HingeSwingClearancePanel: React.FC<{
  input: HingeSwingClearanceInput;
  onChange: (next: HingeSwingClearanceInput) => void;
  unit: UnitSystem;
}> = ({ input, onChange, unit }) => {
  const res = calculateHingeSwingClearance(input);
  const up = <K extends keyof HingeSwingClearanceInput>(k: K, v: HingeSwingClearanceInput[K]) =>
    onChange({ ...input, [k]: v });

  // Plan-view SVG centered around shut line (0,0) -> (180, 95)
  const ox = 165;
  const oy = 95;
  const sc = 2.0;
  const mx = (x: number) => ox + x * sc;
  const my = (y: number) => oy - y * sc;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 mr-1">
          Hinge Style:
        </span>
        {Object.entries(HINGE_SWING_PRESETS).map(([key, p]) => (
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
            Pivot Placement &amp; Shut-Gap Geometry
          </div>
          <div className="grid grid-cols-2 gap-2">
            <label className="text-[11px] text-slate-600">
              Static Shut Gap (mm)
              <input
                type="number"
                step={0.5}
                value={input.staticShutGapMm}
                onChange={(e) => up('staticShutGapMm', Number(e.target.value) || 4.5)}
                className="mt-0.5 w-full px-2 py-1 text-xs font-mono bg-white border border-slate-300 rounded"
              />
            </label>
            <label className="text-[11px] text-slate-600">
              Max Open Angle (°)
              <input
                type="number"
                step={5}
                value={input.maxOpenAngleDeg}
                onChange={(e) => up('maxOpenAngleDeg', Number(e.target.value) || 70)}
                className="mt-0.5 w-full px-2 py-1 text-xs font-mono bg-white border border-slate-300 rounded"
              />
            </label>
            <label className="text-[11px] text-slate-600">
              Pivot Inward Depth (mm)
              <input
                type="number"
                step={2}
                value={input.pivotInwardDepthMm}
                onChange={(e) => up('pivotInwardDepthMm', Number(e.target.value) || 28)}
                className="mt-0.5 w-full px-2 py-1 text-xs font-mono bg-white border border-slate-300 rounded"
              />
            </label>
            <label className="text-[11px] text-slate-600">
              Pivot Rearward (+door / −fender)
              <input
                type="number"
                step={2}
                value={input.pivotRearwardOffsetMm}
                onChange={(e) => up('pivotRearwardOffsetMm', Number(e.target.value) || 0)}
                className="mt-0.5 w-full px-2 py-1 text-xs font-mono bg-white border border-slate-300 rounded"
              />
            </label>
            <label className="text-[11px] text-slate-600">
              Panel Hem Return (mm)
              <input
                type="number"
                step={1}
                value={input.panelReturnFlangeMm}
                onChange={(e) => up('panelReturnFlangeMm', Number(e.target.value) || 14)}
                className="mt-0.5 w-full px-2 py-1 text-xs font-mono bg-white border border-slate-300 rounded"
              />
            </label>
            <label className="text-[11px] text-slate-600">
              Fender Lip Depth (mm)
              <input
                type="number"
                step={1}
                value={input.adjacentFenderLipDepthMm}
                onChange={(e) => up('adjacentFenderLipDepthMm', Number(e.target.value) || 16)}
                className="mt-0.5 w-full px-2 py-1 text-xs font-mono bg-white border border-slate-300 rounded"
              />
            </label>
          </div>
        </div>

        <div className="lg:col-span-7 space-y-3">
          <div className="grid grid-cols-3 gap-2">
            <div
              className={`border rounded p-2.5 ${
                res.collisionDetected
                  ? 'bg-red-50 border-red-300'
                  : 'bg-emerald-50 border-emerald-200'
              }`}
            >
              <div className="text-[10px] font-semibold uppercase text-slate-700">Min Clearance</div>
              <div className="text-lg font-bold font-mono text-slate-950 flex items-center gap-1">
                {!res.collisionDetected && <CheckCircle2 className="w-4 h-4 text-emerald-600" />}
                {fmtLen(res.minClearanceMm, unit, 1, 2)}
              </div>
              <div className="text-[10px] text-slate-600">Worst at {res.worstAngleDeg}° open</div>
            </div>
            <div className="bg-blue-50 border border-blue-200 rounded p-2.5">
              <div className="text-[10px] font-semibold text-blue-700 uppercase">Max Nose-Dive</div>
              <div className="text-lg font-bold font-mono text-blue-950">
                {fmtLen(res.maxNoseDiveForwardMm, unit, 1, 2)}
              </div>
              <div className="text-[10px] text-blue-700">Forward swing into gap</div>
            </div>
            <div className="bg-slate-50 border border-slate-200 rounded p-2.5">
              <div className="text-[10px] font-semibold text-slate-600 uppercase">Safe Shut Gap</div>
              <div className="text-lg font-bold font-mono text-slate-900">
                ≥ {fmtLen(res.recommendedMinShutGapMm, unit, 1, 2)}
              </div>
              <div className="text-[10px] text-slate-600">Or shift pivot forward</div>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-md p-3">
            <div className="text-[11px] font-semibold text-slate-700 mb-1.5">
              Top-Down Leading-Edge Swing Arc vs Adjacent Fender / Pillar Lip
            </div>
            <svg viewBox="0 0 400 165" className="w-full h-36 bg-slate-50 rounded border border-slate-200">
              {/* Adjacent fixed fender skin + lip */}
              <path
                d={`M 20 ${my(0)} L ${mx(-input.staticShutGapMm)} ${my(0)} L ${mx(-input.staticShutGapMm)} ${my(-input.adjacentFenderLipDepthMm)}`}
                fill="none"
                stroke="#334155"
                strokeWidth="3"
              />
              {/* Closed door skin + hem */}
              <path
                d={`M ${mx(0)} ${my(-input.panelReturnFlangeMm)} L ${mx(0)} ${my(0)} L ${mx(105)} ${my(0)}`}
                fill="none"
                stroke="#94a3b8"
                strokeWidth="2.5"
                strokeDasharray="4 3"
              />
              {/* Swept leading edge arc */}
              <polyline
                points={res.samples.map((pt) => `${mx(pt.leadingEdgeXMm)},${my(pt.leadingEdgeYMm)}`).join(' ')}
                fill="none"
                stroke={res.collisionDetected ? '#dc2626' : '#16a34a'}
                strokeWidth="2.5"
              />
              {/* Hinge pivot pin */}
              <circle
                cx={mx(input.pivotRearwardOffsetMm)}
                cy={my(-input.pivotInwardDepthMm)}
                r="4.5"
                fill="#2563eb"
              />
              <text
                x={mx(input.pivotRearwardOffsetMm) + 8}
                y={my(-input.pivotInwardDepthMm) + 3}
                fontSize="9"
                fill="#1d4ed8"
                fontWeight="bold"
              >
                Hinge Pin
              </text>
              <text x="26" y={my(0) - 8} fontSize="9" fill="#334155" fontWeight="bold">
                FIXED FENDER / PILLAR
              </text>
              <text x={mx(48)} y={my(0) - 8} fontSize="9" fill="#64748b" fontWeight="bold">
                DOOR / BONNET (CLOSED)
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
