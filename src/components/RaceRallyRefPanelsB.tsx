import React, { useMemo } from 'react';
import { AlertTriangle, CheckCircle2 } from 'lucide-react';
import { UnitSystem } from '../types/engineering';
import { fmtLen } from '../utils/engineeringRefMath';
import {
  AN_FITTING_TABLE,
  calculateCgHeight,
  calculateFiaHarness,
  calculateFuelAndExhaust,
  calculateTubeSection,
  CgHeightInput,
  CHASSIS_TUBE_LIBRARY,
  FIA_CAGE_TUBE_RULES,
  FiaHarnessInput,
  fmtMass,
  FuelExhaustInput,
  FuelTypeId,
  MOTORSPORT_BOLT_SHEAR_TABLE,
  TubeCompareSpec,
} from '../utils/raceRallyRefMath';

// ============================================================================
// 9. WORKSHOP CG HEIGHT & WEIGHT TRANSFER CALCULATOR
// ============================================================================

export const CgHeightPanel: React.FC<{
  unit: UnitSystem;
  input: CgHeightInput;
  onChange: (next: CgHeightInput) => void;
}> = ({ unit, input, onChange }) => {
  const result = useMemo(() => calculateCgHeight(input), [input]);
  const massFactor = unit === 'in' ? 2.20462 : 1;
  const parseMass = (raw: string, fallbackKg: number) => {
    const v = parseFloat(raw);
    if (!Number.isFinite(v)) return fallbackKg;
    return unit === 'in' ? v / 2.20462 : v;
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      <aside className="lg:col-span-4 xl:col-span-3 space-y-4">
        <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Workshop Raised-Axle Scale Test
          </h2>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-0.5">
                Wheelbase (mm)
              </label>
              <input
                type="number"
                step={20}
                value={input.wheelbaseMm}
                onChange={(e) => onChange({ ...input, wheelbaseMm: parseFloat(e.target.value) || 2408 })}
                className="w-full px-2 py-1 text-xs font-mono border border-slate-300 rounded"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-0.5">
                Tire Radius (mm)
              </label>
              <input
                type="number"
                step={5}
                value={input.tireRadiusMm}
                onChange={(e) => onChange({ ...input, tireRadiusMm: parseFloat(e.target.value) || 295 })}
                className="w-full px-2 py-1 text-xs font-mono border border-slate-300 rounded"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-0.5">
                Level Front ({unit === 'in' ? 'lb' : 'kg'})
              </label>
              <input
                type="number"
                step={2}
                value={Math.round(input.levelFrontWeightKg * massFactor)}
                onChange={(e) =>
                  onChange({ ...input, levelFrontWeightKg: parseMass(e.target.value, 504) })
                }
                className="w-full px-2 py-1 text-xs font-mono border border-slate-300 rounded"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-0.5">
                Level Rear ({unit === 'in' ? 'lb' : 'kg'})
              </label>
              <input
                type="number"
                step={2}
                value={Math.round(input.levelRearWeightKg * massFactor)}
                onChange={(e) =>
                  onChange({ ...input, levelRearWeightKg: parseMass(e.target.value, 446) })
                }
                className="w-full px-2 py-1 text-xs font-mono border border-slate-300 rounded"
              />
            </div>
          </div>

          <div className="pt-2 border-t border-slate-100 space-y-2">
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                Which Axle Was Lifted?
              </label>
              <div className="grid grid-cols-2 gap-1.5">
                {(['rear', 'front'] as const).map((a) => (
                  <button
                    key={a}
                    type="button"
                    onClick={() => onChange({ ...input, raisedAxle: a })}
                    className={`px-2 py-1 text-xs font-semibold rounded border cursor-pointer ${
                      input.raisedAxle === a
                        ? 'bg-blue-600 text-white border-blue-600'
                        : 'bg-slate-50 text-slate-700 border-slate-200'
                    }`}
                  >
                    Lifted {a === 'rear' ? 'Rear' : 'Front'}
                  </button>
                ))}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-0.5">
                  Lift Height h (mm)
                </label>
                <input
                  type="number"
                  step={10}
                  value={input.raiseHeightMm}
                  onChange={(e) => onChange({ ...input, raiseHeightMm: parseFloat(e.target.value) || 300 })}
                  className="w-full px-2 py-1 text-xs font-mono border border-slate-300 rounded"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-0.5">
                  New {input.raisedAxle === 'rear' ? 'Front' : 'Rear'} Scale ({unit === 'in' ? 'lb' : 'kg'})
                </label>
                <input
                  type="number"
                  step={1}
                  value={Math.round(input.raisedLevelAxleWeightKg * massFactor)}
                  onChange={(e) =>
                    onChange({ ...input, raisedLevelAxleWeightKg: parseMass(e.target.value, 519) })
                  }
                  className="w-full px-2 py-1 text-xs font-mono border border-slate-300 rounded"
                />
              </div>
            </div>
          </div>
        </div>
      </aside>

      <section className="lg:col-span-8 xl:col-span-9 space-y-4">
        <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
          <div className="bg-white border border-slate-200 rounded-lg p-3.5">
            <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wide">
              Calculated CG Height
            </div>
            <div className="mt-1 text-lg font-bold font-mono tabular-nums text-blue-600">
              {result.validMeasurement ? fmtLen(result.cgHeightMm, unit, 1, 2) : 'Invalid'}
            </div>
            <div className="mt-0.5 text-xs text-slate-500 font-mono">
              Tilt {result.tiltAngleDeg.toFixed(1)}° · ΔW +{fmtMass(result.weightDeltaKg, unit, 1)}
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-3.5">
            <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wide">
              CG From Front Axle
            </div>
            <div className="mt-1 text-lg font-bold font-mono tabular-nums text-slate-900">
              {fmtLen(result.cgFromFrontMm, unit, 0, 1)}
            </div>
            <div className="mt-0.5 text-xs text-slate-500 font-mono">
              {result.frontStaticPct.toFixed(1)}% F / {(100 - result.frontStaticPct).toFixed(1)}% R
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-3.5">
            <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wide">
              Braking Transfer ({input.testBrakeG}g)
            </div>
            <div className="mt-1 text-lg font-bold font-mono tabular-nums text-amber-700">
              +{fmtMass(result.brakeTransferKg, unit, 0)} Front
            </div>
            <div className="mt-0.5 text-xs text-slate-500 font-mono">
              Total {fmtMass(result.totalMassKg, unit, 0)}
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-3.5">
            <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wide">
              Launch Transfer ({input.testAccelG}g)
            </div>
            <div className="mt-1 text-lg font-bold font-mono tabular-nums text-emerald-700">
              +{fmtMass(result.accelTransferKg, unit, 0)} Rear
            </div>
            <div className="mt-0.5 text-xs text-slate-500 font-mono">
              H/L Ratio {(result.cgHeightMm / Math.max(1, input.wheelbaseMm)).toFixed(3)}
            </div>
          </div>
        </div>

        {result.warning && (
          <div className="bg-amber-50 border border-amber-300 rounded-lg p-3 flex items-start gap-2 text-xs text-amber-900">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <span>{result.warning}</span>
          </div>
        )}

        {/* Workshop Raised-Axle Schematic */}
        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <h3 className="text-sm font-semibold text-slate-900 mb-2">
            Staniforth Shop Method — Raised-Axle CG Measurement Geometry
          </h3>
          <svg viewBox="0 0 540 205" className="w-full h-auto border border-slate-200 rounded bg-slate-50">
            {/* Floor */}
            <line x1={24} y1={178} x2={516} y2={178} stroke="#0f172a" strokeWidth={1.6} />
            {/* Scale pad under grounded axle */}
            <rect x={112} y={170} width={66} height={8} fill="#93c5fd" stroke="#1d4ed8" strokeWidth={1.2} />
            {/* Lift block under raised axle */}
            <rect x={368} y={128} width={64} height={50} fill="#cbd5e1" stroke="#475569" strokeWidth={1.4} />
            {/* Wheels */}
            <circle cx={145} cy={144} r={26} fill="#334155" stroke="#0f172a" strokeWidth={2} />
            <circle cx={400} cy={102} r={26} fill="#334155" stroke="#0f172a" strokeWidth={2} />
            {/* Tilted chassis line */}
            <line x1={145} y1={144} x2={400} y2={102} stroke="#2563eb" strokeWidth={3} />
            <polygon points="120,132 200,82 340,60 422,88 400,104 145,146" fill="#e2e8f0" fillOpacity={0.75} stroke="#0f172a" strokeWidth={1.5} />
            {/* CG Marker */}
            <circle cx={268} cy={96} r={8} fill="#ea580c" stroke="#0f172a" strokeWidth={1.5} />
            <text x={282} y={92} fontSize={10.5} fontWeight="bold" fontFamily="monospace" fill="#c2410c">
              CG = {fmtLen(result.cgHeightMm, unit, 0, 1)}
            </text>
            {/* Height h callout */}
            <line x1={448} y1={128} x2={448} y2={178} stroke="#059669" strokeWidth={1.6} />
            <text x={455} y={156} fontSize={10} fontWeight="bold" fontFamily="monospace" fill="#059669">
              h={fmtLen(input.raiseHeightMm, unit, 0, 1)}
            </text>
            <text x={145} y={194} textAnchor="middle" fontSize={10} fontFamily="monospace" fill="#1d4ed8">
              SCALES ({input.raisedAxle === 'rear' ? 'FRONT' : 'REAR'})
            </text>
            <text x={400} y={194} textAnchor="middle" fontSize={10} fontFamily="monospace" fill="#475569">
              LIFTED {input.raisedAxle.toUpperCase()} ({result.tiltAngleDeg.toFixed(1)}°)
            </text>
          </svg>
          <p className="text-[11px] text-slate-500 mt-2">
            Tip: Replace shocks with solid struts (or wood blocks) before lifting so suspension travel cannot shift the chassis CG. Measure with driver ballast, half tank of fuel, and tire pressures set.
          </p>
        </div>
      </section>
    </div>
  );
};

// ============================================================================
// 10. CHASSIS TUBE STIFFNESS-TO-WEIGHT COMPARATOR
// ============================================================================

export const TubeStiffnessPanel: React.FC<{
  unit: UnitSystem;
  tubeA: TubeCompareSpec;
  tubeB: TubeCompareSpec;
  onChangeA: (next: TubeCompareSpec) => void;
  onChangeB: (next: TubeCompareSpec) => void;
}> = ({ unit, tubeA, tubeB, onChangeA, onChangeB }) => {
  const mA = useMemo(() => calculateTubeSection(tubeA), [tubeA]);
  const mB = useMemo(() => calculateTubeSection(tubeB), [tubeB]);

  const renderTubeEditor = (
    title: string,
    spec: TubeCompareSpec,
    onChange: (n: TubeCompareSpec) => void
  ) => (
    <div className="bg-white border border-slate-200 rounded-lg p-3.5 space-y-2.5">
      <div className="text-xs font-bold uppercase tracking-wider text-slate-500">{title}</div>
      <div className="grid grid-cols-2 gap-2">
        <select
          value={spec.shape}
          onChange={(e) => onChange({ ...spec, shape: e.target.value as 'round' | 'square-rhs' })}
          className="px-2 py-1 text-xs bg-white border border-slate-300 rounded"
        >
          <option value="round">Round Tube</option>
          <option value="square-rhs">Square / Rect RHS</option>
        </select>
        <select
          value={spec.material}
          onChange={(e) => onChange({ ...spec, material: e.target.value as 'steel' | 'aluminum' })}
          className="px-2 py-1 text-xs bg-white border border-slate-300 rounded"
        >
          <option value="steel">Steel (CDS/T45/4130)</option>
          <option value="aluminum">6061-T6 Aluminum</option>
        </select>
        <div>
          <label className="block text-[10px] text-slate-500">
            {spec.shape === 'round' ? 'OD (mm)' : 'Width B (mm)'}
          </label>
          <input
            type="number"
            step={1}
            value={spec.outerMm}
            onChange={(e) =>
              onChange({
                ...spec,
                outerMm: parseFloat(e.target.value) || 25,
                heightMm: spec.shape === 'round' ? parseFloat(e.target.value) || 25 : spec.heightMm,
                label: 'Custom Tube',
              })
            }
            className="w-full px-2 py-1 text-xs font-mono border border-slate-300 rounded"
          />
        </div>
        {spec.shape === 'square-rhs' ? (
          <div>
            <label className="block text-[10px] text-slate-500">Height H (mm)</label>
            <input
              type="number"
              step={1}
              value={spec.heightMm}
              onChange={(e) =>
                onChange({ ...spec, heightMm: parseFloat(e.target.value) || 25, label: 'Custom RHS' })
              }
              className="w-full px-2 py-1 text-xs font-mono border border-slate-300 rounded"
            />
          </div>
        ) : (
          <div>
            <label className="block text-[10px] text-slate-500">Wall t (mm)</label>
            <input
              type="number"
              step={0.1}
              value={spec.wallMm}
              onChange={(e) =>
                onChange({ ...spec, wallMm: parseFloat(e.target.value) || 2.0, label: 'Custom Tube' })
              }
              className="w-full px-2 py-1 text-xs font-mono border border-slate-300 rounded"
            />
          </div>
        )}
        {spec.shape === 'square-rhs' && (
          <div className="col-span-2">
            <label className="block text-[10px] text-slate-500">Wall t (mm)</label>
            <input
              type="number"
              step={0.1}
              value={spec.wallMm}
              onChange={(e) =>
                onChange({ ...spec, wallMm: parseFloat(e.target.value) || 2.0, label: 'Custom RHS' })
              }
              className="w-full px-2 py-1 text-xs font-mono border border-slate-300 rounded"
            />
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      <aside className="lg:col-span-4 xl:col-span-3 space-y-3">
        {renderTubeEditor('Tube A (Blue)', tubeA, onChangeA)}
        {renderTubeEditor('Tube B (Amber)', tubeB, onChangeB)}
      </aside>

      <section className="lg:col-span-8 xl:col-span-9 space-y-4">
        <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
          <div className="bg-white border border-slate-200 rounded-lg p-3.5">
            <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wide">
              Mass / Length (A vs B)
            </div>
            <div className="mt-1 text-base font-bold font-mono tabular-nums text-slate-900">
              {mA.massKgPerM.toFixed(2)} vs {mB.massKgPerM.toFixed(2)} kg/m
            </div>
            <div className="mt-0.5 text-xs text-slate-500 font-mono">
              B is {(((mB.massKgPerM - mA.massKgPerM) / mA.massKgPerM) * 100).toFixed(0)}% mass vs A
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-3.5">
            <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wide">
              Bending Stiffness (EI / kg)
            </div>
            <div className="mt-1 text-base font-bold font-mono tabular-nums text-blue-600">
              {mA.bendStiffPerKg.toFixed(1)} vs {mB.bendStiffPerKg.toFixed(1)}
            </div>
            <div className="mt-0.5 text-xs text-slate-500 font-mono">
              Winner: {mA.bendStiffPerKg >= mB.bendStiffPerKg ? 'Tube A' : 'Tube B'} (+
              {Math.abs(((mA.bendStiffPerKg - mB.bendStiffPerKg) / Math.min(mA.bendStiffPerKg, mB.bendStiffPerKg)) * 100).toFixed(0)}%)
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-3.5">
            <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wide">
              Torsion Stiffness (GJ / kg)
            </div>
            <div className="mt-1 text-base font-bold font-mono tabular-nums text-emerald-700">
              {mA.torsionStiffPerKg.toFixed(1)} vs {mB.torsionStiffPerKg.toFixed(1)}
            </div>
            <div className="mt-0.5 text-xs text-slate-500 font-mono">
              Winner: {mA.torsionStiffPerKg >= mB.torsionStiffPerKg ? 'Tube A' : 'Tube B'}
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-3.5">
            <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wide">
              Section Modulus Z (mm³)
            </div>
            <div className="mt-1 text-base font-bold font-mono tabular-nums text-slate-900">
              {Math.round(mA.zMm3)} vs {Math.round(mB.zMm3)}
            </div>
            <div className="mt-0.5 text-xs text-slate-500 font-mono">
              Higher Z = higher yield moment
            </div>
          </div>
        </div>

        {/* Full Staniforth Tube Rigidity Table */}
        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <h3 className="text-sm font-semibold text-slate-900 mb-2">
            Motorsport Spaceframe &amp; Rollcage Tube Rigidity Table (Click to Load into Tube A, Shift-Click for Tube B)
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-left text-slate-600">
                  <th className="py-2 px-2 font-semibold">Tube Section</th>
                  <th className="py-2 px-2 font-semibold">Mass ({unit === 'in' ? 'lb/ft' : 'kg/m'})</th>
                  <th className="py-2 px-2 font-semibold">Area (mm²)</th>
                  <th className="py-2 px-2 font-semibold">I_x (mm⁴)</th>
                  <th className="py-2 px-2 font-semibold">Torsion J (mm⁴)</th>
                  <th className="py-2 px-2 font-semibold">Bend EI/kg</th>
                  <th className="py-2 px-2 font-semibold">Torsion GJ/kg</th>
                </tr>
              </thead>
              <tbody>
                {CHASSIS_TUBE_LIBRARY.map((t) => {
                  const m = calculateTubeSection(t);
                  return (
                    <tr
                      key={t.label}
                      onClick={(e) => (e.shiftKey ? onChangeB(t) : onChangeA(t))}
                      className="border-b border-slate-100 hover:bg-blue-50/60 cursor-pointer"
                    >
                      <td className="py-1.5 px-2 font-mono font-semibold text-slate-900">{t.label}</td>
                      <td className="py-1.5 px-2 font-mono tabular-nums">
                        {unit === 'in' ? (m.massKgPerM * 0.67197).toFixed(2) : m.massKgPerM.toFixed(2)}
                      </td>
                      <td className="py-1.5 px-2 font-mono tabular-nums text-slate-600">{Math.round(m.areaMm2)}</td>
                      <td className="py-1.5 px-2 font-mono tabular-nums">{Math.round(m.ixMm4).toLocaleString()}</td>
                      <td className="py-1.5 px-2 font-mono tabular-nums">{Math.round(m.jMm4).toLocaleString()}</td>
                      <td className="py-1.5 px-2 font-mono tabular-nums font-semibold text-blue-700">
                        {m.bendStiffPerKg.toFixed(1)}
                      </td>
                      <td className="py-1.5 px-2 font-mono tabular-nums font-semibold text-emerald-700">
                        {m.torsionStiffPerKg.toFixed(1)}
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

// ============================================================================
// 11. AN FITTINGS, FUEL SYSTEM & EXHAUST HEADER SIZER
// ============================================================================

export const AnFuelExhaustPanel: React.FC<{
  unit: UnitSystem;
  input: FuelExhaustInput;
  onChange: (next: FuelExhaustInput) => void;
}> = ({ unit, input, onChange }) => {
  const result = useMemo(() => calculateFuelAndExhaust(input), [input]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      <aside className="lg:col-span-4 xl:col-span-3 space-y-4">
        <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Fuel System &amp; Header Sizing
          </h2>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-0.5">Target Flywheel HP</label>
              <input
                type="number"
                step={10}
                value={input.targetHp}
                onChange={(e) => onChange({ ...input, targetHp: parseFloat(e.target.value) || 220 })}
                className="w-full px-2 py-1 text-xs font-mono border border-slate-300 rounded"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-0.5">Cylinders</label>
              <input
                type="number"
                min={1}
                max={12}
                value={input.cylinders}
                onChange={(e) => onChange({ ...input, cylinders: parseInt(e.target.value, 10) || 4 })}
                className="w-full px-2 py-1 text-xs font-mono border border-slate-300 rounded"
              />
            </div>
            <div className="col-span-2">
              <label className="block text-[11px] font-medium text-slate-600 mb-0.5">Fuel &amp; Induction</label>
              <select
                value={input.fuelType}
                onChange={(e) => onChange({ ...input, fuelType: e.target.value as FuelTypeId })}
                className="w-full px-2 py-1.5 text-xs bg-white border border-slate-300 rounded"
              >
                <option value="petrol-na">Pump / Race Petrol (NA · BSFC 0.50)</option>
                <option value="petrol-turbo">Petrol Turbo / Supercharged (BSFC 0.62)</option>
                <option value="e85-na">E85 Ethanol (NA · BSFC 0.68)</option>
                <option value="e85-turbo">E85 Ethanol Turbo (BSFC 0.82)</option>
                <option value="methanol">Methanol Race (BSFC 1.05)</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-0.5">Displacement (cc)</label>
              <input
                type="number"
                step={50}
                value={input.displacementCc}
                onChange={(e) => onChange({ ...input, displacementCc: parseFloat(e.target.value) || 1998 })}
                className="w-full px-2 py-1 text-xs font-mono border border-slate-300 rounded"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-0.5">Peak Power RPM</label>
              <input
                type="number"
                step={200}
                value={input.peakRpm}
                onChange={(e) => onChange({ ...input, peakRpm: parseInt(e.target.value, 10) || 7400 })}
                className="w-full px-2 py-1 text-xs font-mono border border-slate-300 rounded"
              />
            </div>
          </div>
        </div>
      </aside>

      <section className="lg:col-span-8 xl:col-span-9 space-y-4">
        <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
          <div className="bg-white border border-slate-200 rounded-lg p-3.5">
            <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wide">
              Min Injector Size ({input.maxDutyPct}% DC)
            </div>
            <div className="mt-1 text-lg font-bold font-mono tabular-nums text-blue-600">
              {Math.ceil(result.injectorCcMin)} cc/min
            </div>
            <div className="mt-0.5 text-xs text-slate-500 font-mono">
              {result.injectorLbHr.toFixed(1)} lb/hr per cylinder
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-3.5">
            <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wide">
              Fuel Pump &amp; AN Lines
            </div>
            <div className="mt-1 text-lg font-bold font-mono tabular-nums text-emerald-700">
              {Math.ceil(result.pumpLphAtPressure)} LPH
            </div>
            <div className="mt-0.5 text-xs text-slate-500 font-mono">
              Feed {result.recFeedAn} · Return {result.recReturnAn}
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-3.5">
            <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wide">
              Header Primary Tube
            </div>
            <div className="mt-1 text-lg font-bold font-mono tabular-nums text-slate-900">
              OD {fmtLen(result.primaryOdMm, unit, 1, 2)}
            </div>
            <div className="mt-0.5 text-xs text-slate-500 font-mono">
              ID {fmtLen(result.primaryIdMm, unit, 1, 2)} · L {fmtLen(result.primaryLengthMm, unit, 0, 1)}
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-3.5">
            <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wide">
              Collector &amp; Tailpipe
            </div>
            <div className="mt-1 text-lg font-bold font-mono tabular-nums text-slate-900">
              Ø{fmtLen(result.tailpipeOdMm, unit, 1, 2)}
            </div>
            <div className="mt-0.5 text-xs text-slate-500 font-mono">
              Collector ID {fmtLen(result.collectorIdMm, unit, 1, 2)}
            </div>
          </div>
        </div>

        {/* AN Dash / JIC 37° Reference Table */}
        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <h3 className="text-sm font-semibold text-slate-900 mb-2">
            AN Hose Dash Size &amp; JIC 37° Flare Thread Reference Table
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-left text-slate-600">
                  <th className="py-2 px-2.5 font-semibold">Dash Size</th>
                  <th className="py-2 px-2.5 font-semibold">Hose ID</th>
                  <th className="py-2 px-2.5 font-semibold">JIC 37° Thread</th>
                  <th className="py-2 px-2.5 font-semibold">Wrench Hex</th>
                  <th className="py-2 px-2.5 font-semibold">Max Flow</th>
                  <th className="py-2 px-2.5 font-semibold">Typical Motorsport Plumbing Use</th>
                </tr>
              </thead>
              <tbody>
                {AN_FITTING_TABLE.map((a) => (
                  <tr key={a.dash} className="border-b border-slate-100 hover:bg-slate-50">
                    <td className="py-1.5 px-2.5 font-mono font-bold text-blue-700">{a.dash}</td>
                    <td className="py-1.5 px-2.5 font-mono tabular-nums">
                      {a.hoseIdIn} ({a.hoseIdMm} mm)
                    </td>
                    <td className="py-1.5 px-2.5 font-mono font-semibold text-slate-900">{a.jicThread}</td>
                    <td className="py-1.5 px-2.5 font-mono text-slate-700">{a.wrenchHexIn}</td>
                    <td className="py-1.5 px-2.5 font-mono text-slate-700">{a.maxFlowLph} LPH</td>
                    <td className="py-1.5 px-2.5 text-slate-600">{a.typicalUse}</td>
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
// 12. FIA HARNESS ANGLES, ROLL CAGE & FASTENER SHEAR REFERENCE
// ============================================================================

export const FiaHarnessCagePanel: React.FC<{
  unit: UnitSystem;
  input: FiaHarnessInput;
  onChange: (next: FiaHarnessInput) => void;
}> = ({ unit, input, onChange }) => {
  const result = useMemo(() => calculateFiaHarness(input), [input]);
  const shoulderPass = !result.shoulderStatus.startsWith('FAIL');

  // Seat & Harness bar diagram points
  const slotX = 215;
  const slotY = 74;
  const barX = Math.min(460, slotX + Math.max(55, input.harnessBarBackMm * 0.45));
  const barY = Math.max(36, Math.min(165, slotY + input.harnessBarDropMm * 0.55));

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      <aside className="lg:col-span-4 xl:col-span-3 space-y-4">
        <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
            FIA Appendix J Harness Audit
          </h2>

          <div>
            <label className="block text-[11px] font-medium text-slate-600 mb-0.5">
              Harness Bar Distance Behind Seat (mm)
            </label>
            <input
              type="number"
              step={10}
              value={input.harnessBarBackMm}
              onChange={(e) =>
                onChange({ ...input, harnessBarBackMm: Math.max(80, parseFloat(e.target.value) || 280) })
              }
              className="w-full px-2 py-1 text-xs font-mono border border-slate-300 rounded"
            />
          </div>

          <div>
            <label className="block text-[11px] font-medium text-slate-600 mb-0.5">
              Drop Below Shoulder Slot (mm, + = below)
            </label>
            <input
              type="number"
              step={5}
              value={input.harnessBarDropMm}
              onChange={(e) =>
                onChange({ ...input, harnessBarDropMm: parseFloat(e.target.value) || 0 })
              }
              className="w-full px-2 py-1 text-xs font-mono border border-slate-300 rounded"
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-0.5">
                Lap Belt (°)
              </label>
              <input
                type="number"
                step={1}
                value={input.lapBeltAngleDeg}
                onChange={(e) =>
                  onChange({ ...input, lapBeltAngleDeg: parseFloat(e.target.value) || 50 })
                }
                className="w-full px-2 py-1 text-xs font-mono border border-slate-300 rounded"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-0.5">
                Anti-Sub (°)
              </label>
              <input
                type="number"
                step={1}
                value={input.crotchStrapAngleDeg}
                onChange={(e) =>
                  onChange({ ...input, crotchStrapAngleDeg: parseFloat(e.target.value) || 15 })
                }
                className="w-full px-2 py-1 text-xs font-mono border border-slate-300 rounded"
              />
            </div>
          </div>
        </div>
      </aside>

      <section className="lg:col-span-8 xl:col-span-9 space-y-4">
        <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
          <div className="bg-white border border-slate-200 rounded-lg p-3.5">
            <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wide">
              Shoulder Strap Angle
            </div>
            <div
              className={`mt-1 text-lg font-bold font-mono tabular-nums ${
                shoulderPass ? 'text-emerald-700' : 'text-rose-600'
              }`}
            >
              {result.shoulderAngleDeg.toFixed(1)}°
            </div>
            <div className="mt-0.5 text-xs text-slate-600 font-medium">{result.shoulderStatus}</div>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-3.5">
            <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wide">
              Free Strap Length
            </div>
            <div className="mt-1 text-lg font-bold font-mono tabular-nums text-slate-900">
              {fmtLen(result.strapLengthMm, unit, 0, 1)}
            </div>
            <div className="mt-0.5 text-xs text-slate-500 font-mono">
              Shorter = less webbing stretch (HANS)
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-3.5">
            <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wide">
              Lap Belt Zone
            </div>
            <div className="mt-1 text-sm font-bold text-slate-900 flex items-center gap-1">
              {result.lapStatus.includes('Compliant') ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              ) : (
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
              )}
              <span>{input.lapBeltAngleDeg}°</span>
            </div>
            <div className="mt-0.5 text-xs text-slate-500">{result.lapStatus}</div>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-3.5">
            <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wide">
              Anti-Submarine Strap
            </div>
            <div className="mt-1 text-sm font-bold text-slate-900">{input.crotchStrapAngleDeg}°</div>
            <div className="mt-0.5 text-xs text-slate-500">{result.crotchStatus}</div>
          </div>
        </div>

        {/* Live Side-View Harness Geometry SVG */}
        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <h3 className="text-sm font-semibold text-slate-900 mb-2">
            FIA Shoulder Harness Safe Corridor (0° to 20° Downward · 0°–10° Ideal for HANS)
          </h3>
          <svg viewBox="0 0 540 190" className="w-full h-auto border border-slate-200 rounded bg-slate-50">
            {/* Green safe 0°-20° wedge */}
            <polygon
              points={`${slotX},${slotY} 480,${slotY} 480,${slotY + Math.tan((20 * Math.PI) / 180) * (480 - slotX)}`}
              fill="#dcfce7"
              stroke="#16a34a"
              strokeDasharray="4,3"
            />
            {/* Bucket seat silhouette */}
            <path
              d="M 110 164 L 195 164 L 222 50 L 204 46 L 180 144 L 110 144 Z"
              fill="#cbd5e1"
              stroke="#0f172a"
              strokeWidth={1.6}
            />
            {/* Harness bar circle */}
            <circle cx={barX} cy={barY} r={10} fill="#94a3b8" stroke="#0f172a" strokeWidth={1.8} />
            {/* Actual shoulder belt */}
            <line
              x1={slotX}
              y1={slotY}
              x2={barX}
              y2={barY}
              stroke={shoulderPass ? '#1d4ed8' : '#dc2626'}
              strokeWidth={4}
            />
            <text x={355} y={slotY - 8} fontSize={10} fontFamily="monospace" fill="#15803d">
              0° HORIZONTAL (HANS IDEAL)
            </text>
            <text x={355} y={175} fontSize={10} fontFamily="monospace" fill="#15803d">
              20° MAX DOWNWARD FIA LIMIT
            </text>
            <text x={barX + 14} y={barY + 4} fontSize={10} fontWeight="bold" fontFamily="monospace" fill="#0f172a">
              BAR ({result.shoulderAngleDeg.toFixed(1)}°)
            </text>
          </svg>
        </div>

        {/* FIA Cage Tubes + AN/12.9 Fastener Shear Tables */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
          <div className="xl:col-span-7 bg-white border border-slate-200 rounded-lg p-4">
            <h3 className="text-sm font-semibold text-slate-900 mb-2">
              FIA Appendix J / Motorsport UK Roll Cage Tube Minimums
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-left text-slate-600">
                    <th className="py-1.5 px-2 font-semibold">Cage Member</th>
                    <th className="py-1.5 px-2 font-semibold">CDS Min</th>
                    <th className="py-1.5 px-2 font-semibold">T45 / 4130</th>
                    <th className="py-1.5 px-2 font-semibold">Key Rule</th>
                  </tr>
                </thead>
                <tbody>
                  {FIA_CAGE_TUBE_RULES.map((r) => (
                    <tr key={r.member} className="border-b border-slate-100">
                      <td className="py-1.5 px-2 font-semibold text-slate-900">{r.member}</td>
                      <td className="py-1.5 px-2 font-mono text-blue-700">{r.cdsMinSpec}</td>
                      <td className="py-1.5 px-2 font-mono text-emerald-700">{r.t45Or4130Spec}</td>
                      <td className="py-1.5 px-2 text-slate-600">{r.ruleNote}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="xl:col-span-5 bg-white border border-slate-200 rounded-lg p-4">
            <h3 className="text-sm font-semibold text-slate-900 mb-2">
              AN &amp; Grade 12.9 Bolt Shear Ratings
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-left text-slate-600">
                    <th className="py-1.5 px-2 font-semibold">Bolt</th>
                    <th className="py-1.5 px-2 font-semibold">1× Shear</th>
                    <th className="py-1.5 px-2 font-semibold">2× Shear</th>
                  </tr>
                </thead>
                <tbody>
                  {MOTORSPORT_BOLT_SHEAR_TABLE.map((b) => (
                    <tr key={b.size} className="border-b border-slate-100">
                      <td className="py-1.5 px-2 font-mono font-semibold text-slate-900">{b.size}</td>
                      <td className="py-1.5 px-2 font-mono tabular-nums text-slate-700">{b.singleShearKN} kN</td>
                      <td className="py-1.5 px-2 font-mono tabular-nums font-semibold text-blue-700">
                        {b.doubleShearKN} kN
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
