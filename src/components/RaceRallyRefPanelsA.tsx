import React, { useMemo, useState } from 'react';
import { AlertTriangle, Search } from 'lucide-react';
import { UnitSystem } from '../types/engineering';
import { fmtLen } from '../utils/engineeringRefMath';
import {
  BrakeBiasInput,
  calculateBrakeBias,
  calculateGearbox,
  calculateRideArbCorners,
  calculateSteeringAckermann,
  fmtMass,
  fmtSpeed,
  fmtSpringRate,
  GEARBOX_PRESETS,
  GearboxInput,
  RideArbInput,
  ROSE_JOINT_TABLE,
  SteeringInput,
} from '../utils/raceRallyRefMath';

// ============================================================================
// 5. GEARBOX RATIOS, DIFF & SPEED-IN-GEAR PANEL
// ============================================================================

export const GearboxRatiosPanel: React.FC<{
  unit: UnitSystem;
  input: GearboxInput;
  onChange: (next: GearboxInput) => void;
}> = ({ unit, input, onChange }) => {
  const result = useMemo(() => calculateGearbox(input), [input]);
  const maxSpd = Math.max(120, result.topSpeedKmh * 1.08);
  const maxRpm = Math.max(6000, input.redlineRpm * 1.06);

  const xOfSpd = (kmh: number) => 52 + (kmh / maxSpd) * 468;
  const yOfRpm = (rpm: number) => 194 - (rpm / maxRpm) * 164;

  const updateRatio = (idx: number, val: number) => {
    const next = [...input.ratios];
    next[idx] = val;
    onChange({ ...input, ratios: next });
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      <aside className="lg:col-span-4 xl:col-span-3 space-y-4">
        <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Gearbox &amp; Final Drive
          </h2>

          <div>
            <label className="block text-[11px] font-medium text-slate-600 mb-1">
              Classic Motorsport Presets
            </label>
            <select
              value={input.presetId}
              onChange={(e) => {
                const p = GEARBOX_PRESETS.find((x) => x.id === e.target.value);
                if (p) {
                  onChange({
                    ...input,
                    presetId: p.id,
                    ratios: [...p.ratios],
                    finalDrive: p.defaultDiff,
                  });
                }
              }}
              className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md"
            >
              {GEARBOX_PRESETS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-2">
            {input.ratios.map((r, i) => (
              <div key={i}>
                <label className="block text-[11px] font-medium text-slate-600 mb-0.5">
                  {i + 1}{i === 0 ? 'st' : i === 1 ? 'nd' : i === 2 ? 'rd' : 'th'} Gear
                </label>
                <input
                  type="number"
                  step={0.01}
                  value={r}
                  onChange={(e) => updateRatio(i, Math.max(0.4, parseFloat(e.target.value) || 1))}
                  className="w-full px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded"
                />
              </div>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-2 pt-1 border-t border-slate-100">
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                Final Drive (Diff)
              </label>
              <input
                type="number"
                step={0.05}
                value={input.finalDrive}
                onChange={(e) =>
                  onChange({ ...input, finalDrive: Math.max(2.0, parseFloat(e.target.value) || 4.11) })
                }
                className="w-full px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                Redline RPM
              </label>
              <input
                type="number"
                step={100}
                value={input.redlineRpm}
                onChange={(e) =>
                  onChange({ ...input, redlineRpm: Math.max(4000, parseInt(e.target.value, 10) || 7500) })
                }
                className="w-full px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                Shift Point RPM
              </label>
              <input
                type="number"
                step={100}
                value={input.shiftRpm}
                onChange={(e) =>
                  onChange({ ...input, shiftRpm: Math.max(3000, parseInt(e.target.value, 10) || 7200) })
                }
                className="w-full px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                Engine Torque (Nm)
              </label>
              <input
                type="number"
                step={10}
                value={input.engineTorqueNm}
                onChange={(e) =>
                  onChange({ ...input, engineTorqueNm: Math.max(60, parseFloat(e.target.value) || 210) })
                }
                className="w-full px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded"
              />
            </div>
          </div>

          <div className="pt-1 border-t border-slate-100">
            <label className="block text-[11px] font-medium text-slate-600 mb-1">
              Tire Size (Width / Aspect / Rim&quot;)
            </label>
            <div className="grid grid-cols-3 gap-1.5">
              <input
                type="number"
                step={5}
                value={input.tireWidthMm}
                onChange={(e) => onChange({ ...input, tireWidthMm: parseInt(e.target.value, 10) || 205 })}
                className="px-2 py-1 text-xs font-mono border border-slate-300 rounded"
              />
              <input
                type="number"
                step={5}
                value={input.tireAspectPct}
                onChange={(e) => onChange({ ...input, tireAspectPct: parseInt(e.target.value, 10) || 60 })}
                className="px-2 py-1 text-xs font-mono border border-slate-300 rounded"
              />
              <input
                type="number"
                step={1}
                value={input.rimDiaIn}
                onChange={(e) => onChange({ ...input, rimDiaIn: parseInt(e.target.value, 10) || 13 })}
                className="px-2 py-1 text-xs font-mono border border-slate-300 rounded"
              />
            </div>
            <div className="flex flex-wrap gap-1 mt-1.5">
              {[
                { label: '205/60R13', w: 205, a: 60, r: 13 },
                { label: '195/50R15', w: 195, a: 50, r: 15 },
                { label: '225/45R17', w: 225, a: 45, r: 17 },
              ].map((t) => (
                <button
                  key={t.label}
                  type="button"
                  onClick={() =>
                    onChange({ ...input, tireWidthMm: t.w, tireAspectPct: t.a, rimDiaIn: t.r })
                  }
                  className="px-1.5 py-0.5 text-[10px] font-mono bg-slate-100 hover:bg-blue-50 hover:text-blue-700 border border-slate-200 rounded cursor-pointer"
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </aside>

      <section className="lg:col-span-8 xl:col-span-9 space-y-4">
        <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
          <div className="bg-white border border-slate-200 rounded-lg p-3.5">
            <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wide">
              Vmax @ Redline
            </div>
            <div className="mt-1 text-lg font-bold font-mono tabular-nums text-blue-600">
              {fmtSpeed(result.topSpeedKmh, unit, 1)}
            </div>
            <div className="mt-0.5 text-xs text-slate-500 font-mono">
              {result.topSpeedKmh.toFixed(0)} km/h · {result.topSpeedMph.toFixed(0)} mph
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-3.5">
            <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wide">
              1st Gear @ Redline
            </div>
            <div className="mt-1 text-lg font-bold font-mono tabular-nums text-slate-900">
              {result.rows[0] ? fmtSpeed(result.rows[0].speedAtRedlineKmh, unit, 1) : '—'}
            </div>
            <div className="mt-0.5 text-xs text-slate-500 font-mono">
              Overall {result.rows[0]?.overallRatio.toFixed(2)}:1
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-3.5">
            <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wide">
              Cruise RPM (Top Gear)
            </div>
            <div className="mt-1 text-lg font-bold font-mono tabular-nums text-slate-900">
              {unit === 'in'
                ? `${result.rpmAt70MphTopGear} @ 70 mph`
                : `${result.rpmAt100KmhTopGear} @ 100 km/h`}
            </div>
            <div className="mt-0.5 text-xs text-slate-500 font-mono">
              Diff {input.finalDrive.toFixed(2)}:1
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-3.5">
            <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wide">
              Tire Rolling Diameter
            </div>
            <div className="mt-1 text-lg font-bold font-mono tabular-nums text-slate-900">
              {fmtLen(result.tireDiaMm, unit, 1, 2)}
            </div>
            <div className="mt-0.5 text-xs text-slate-500 font-mono">
              {input.tireWidthMm}/{input.tireAspectPct}R{input.rimDiaIn} · Circ {(result.tireCircMm / 1000).toFixed(2)} m
            </div>
          </div>
        </div>

        {/* Sawtooth Speed vs RPM Chart */}
        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-sm font-semibold text-slate-900">
              Speed-in-Gear Sawtooth Chart &amp; Shift Drop Envelope
            </h3>
            <span className="text-xs font-mono text-slate-500">
              Shift @ {input.shiftRpm} RPM · Redline {input.redlineRpm} RPM
            </span>
          </div>
          <svg
            viewBox="0 0 540 225"
            className="w-full h-auto border border-slate-200 rounded bg-slate-50"
            role="img"
            aria-label="Speed vs RPM Sawtooth Chart"
          >
            {/* Grid */}
            <line x1={52} y1={194} x2={520} y2={194} stroke="#64748b" strokeWidth={1.2} />
            <line x1={52} y1={22} x2={52} y2={194} stroke="#64748b" strokeWidth={1.2} />
            {/* Redline & shift horizontal dashed */}
            <line
              x1={52}
              y1={yOfRpm(input.redlineRpm)}
              x2={520}
              y2={yOfRpm(input.redlineRpm)}
              stroke="#dc2626"
              strokeDasharray="5,3"
            />
            <text x={56} y={yOfRpm(input.redlineRpm) - 4} fontSize={9.5} fontFamily="monospace" fill="#dc2626">
              REDLINE {input.redlineRpm} RPM
            </text>

            {/* Gear rays */}
            {result.rows.map((row, idx) => {
              const xEnd = xOfSpd(row.speedAtRedlineKmh);
              const yEnd = yOfRpm(input.redlineRpm);
              const xShift = xOfSpd(row.speedAtShiftKmh);
              const yShift = yOfRpm(input.shiftRpm);
              return (
                <g key={row.gear}>
                  <line
                    x1={52}
                    y1={194}
                    x2={xEnd}
                    y2={yEnd}
                    stroke="#94a3b8"
                    strokeWidth={1}
                    strokeDasharray="3,3"
                  />
                  {/* Active shift sawtooth trace */}
                  {idx === 0 ? (
                    <line
                      x1={xOfSpd(row.speedAtShiftKmh * 0.35)}
                      y1={yOfRpm(input.shiftRpm * 0.35)}
                      x2={xShift}
                      y2={yShift}
                      stroke="#2563eb"
                      strokeWidth={2.4}
                    />
                  ) : (
                    <line
                      x1={xOfSpd(result.rows[idx - 1].speedAtShiftKmh)}
                      y1={yOfRpm(result.rows[idx - 1].rpmAfterUpshift ?? 4500)}
                      x2={xShift}
                      y2={yShift}
                      stroke="#2563eb"
                      strokeWidth={2.4}
                    />
                  )}
                  {row.rpmAfterUpshift !== null && (
                    <line
                      x1={xShift}
                      y1={yShift}
                      x2={xShift}
                      y2={yOfRpm(row.rpmAfterUpshift)}
                      stroke="#ea580c"
                      strokeWidth={1.6}
                      strokeDasharray="3,2"
                    />
                  )}
                  <text
                    x={xEnd}
                    y={yEnd - 6}
                    textAnchor="middle"
                    fontSize={9.5}
                    fontWeight="bold"
                    fontFamily="monospace"
                    fill="#1d4ed8"
                  >
                    G{row.gear}
                  </text>
                </g>
              );
            })}

            <text x={285} y={214} textAnchor="middle" fontSize={10} fontFamily="monospace" fill="#475569">
              Road Speed ({unit === 'in' ? 'mph' : 'km/h'}) — Max {fmtSpeed(result.topSpeedKmh, unit, 0)}
            </text>
          </svg>
        </div>

        {/* Gear Speed Table */}
        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <div className="overflow-x-auto">
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-left text-slate-600">
                  <th className="py-2 px-2.5 font-semibold">Gear</th>
                  <th className="py-2 px-2.5 font-semibold">Ratio</th>
                  <th className="py-2 px-2.5 font-semibold">Overall</th>
                  <th className="py-2 px-2.5 font-semibold">Speed @ Shift</th>
                  <th className="py-2 px-2.5 font-semibold">Speed @ Redline</th>
                  <th className="py-2 px-2.5 font-semibold">RPM After Upshift</th>
                  <th className="py-2 px-2.5 font-semibold">Rear-Wheel Torque</th>
                </tr>
              </thead>
              <tbody>
                {result.rows.map((r) => (
                  <tr key={r.gear} className="border-b border-slate-100">
                    <td className="py-1.5 px-2.5 font-mono font-bold text-blue-700">Gear {r.gear}</td>
                    <td className="py-1.5 px-2.5 font-mono tabular-nums">{r.ratio.toFixed(3)}:1</td>
                    <td className="py-1.5 px-2.5 font-mono tabular-nums text-slate-600">{r.overallRatio.toFixed(2)}:1</td>
                    <td className="py-1.5 px-2.5 font-mono tabular-nums">{fmtSpeed(r.speedAtShiftKmh, unit, 1)}</td>
                    <td className="py-1.5 px-2.5 font-mono tabular-nums font-semibold text-slate-900">
                      {fmtSpeed(r.speedAtRedlineKmh, unit, 1)}
                    </td>
                    <td className="py-1.5 px-2.5 font-mono tabular-nums text-slate-700">
                      {r.rpmAfterUpshift !== null
                        ? `${r.rpmAfterUpshift} RPM (-${r.rpmDrop})`
                        : 'Top Gear'}
                    </td>
                    <td className="py-1.5 px-2.5 font-mono tabular-nums text-emerald-700 font-semibold">
                      {Math.round(r.wheelTorqueNm)} Nm
                    </td>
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
// 6. BRAKE BIAS, DUAL MASTER CYLINDER & PEDAL BOX PANEL
// ============================================================================

const MC_SIZES_IN = [0.625, 0.7, 0.75, 0.812, 0.875, 1.0];

interface EscortBrakePreset {
  id: string;
  label: string;
  detail: string;
  patch: Partial<BrakeBiasInput>;
}

const ESCORT_15IN_BRAKE_PRESETS: EscortBrakePreset[] = [
  {
    id: '285-247-fast-road',
    label: '285mm 4-Pot + 247mm 2-Pot',
    detail: '0.700" F / 0.750" R · 38mm F/R pistons · 5.5:1 pedal',
    patch: {
      frontDiscDiaMm: 285,
      frontPistonsPerSide: 2,
      frontPistonDiaMm: 38,
      frontPadMu: 0.46,
      rearDiscDiaMm: 247,
      rearPistonsPerSide: 1,
      rearPistonDiaMm: 38,
      rearPadMu: 0.42,
      frontMcDiaIn: 0.7,
      rearMcDiaIn: 0.75,
      pedalRatio: 5.5,
      balanceBarFrontPct: 50,
      tireRadiusMm: 279,
      targetDecelG: 1.1,
    },
  },
  {
    id: '285-260-track',
    label: '285mm 4-Pot + 260mm 2-Pot',
    detail: '0.700" F / 0.750" R · 38mm F/R pistons · 52% bar',
    patch: {
      frontDiscDiaMm: 285,
      frontPistonsPerSide: 2,
      frontPistonDiaMm: 38,
      frontPadMu: 0.46,
      rearDiscDiaMm: 260,
      rearPistonsPerSide: 1,
      rearPistonDiaMm: 38,
      rearPadMu: 0.42,
      frontMcDiaIn: 0.7,
      rearMcDiaIn: 0.75,
      pedalRatio: 5.5,
      balanceBarFrontPct: 52,
      tireRadiusMm: 279,
      targetDecelG: 1.1,
    },
  },
  {
    id: '300-260-dry-track',
    label: '300mm 4-Pot + 260mm 2-Pot',
    detail: '0.750" F / 0.812" R · 40mm F / 38mm R · 5.5:1 pedal',
    patch: {
      frontDiscDiaMm: 300,
      frontPistonsPerSide: 2,
      frontPistonDiaMm: 40,
      frontPadMu: 0.48,
      rearDiscDiaMm: 260,
      rearPistonsPerSide: 1,
      rearPistonDiaMm: 38,
      rearPadMu: 0.44,
      frontMcDiaIn: 0.75,
      rearMcDiaIn: 0.812,
      pedalRatio: 5.5,
      balanceBarFrontPct: 50,
      tireRadiusMm: 279,
      targetDecelG: 1.1,
    },
  },
];

export const BrakeBiasPanel: React.FC<{
  unit: UnitSystem;
  input: BrakeBiasInput;
  onChange: (next: BrakeBiasInput) => void;
}> = ({ unit, input, onChange }) => {
  const result = useMemo(() => calculateBrakeBias(input), [input]);

  const xOfG = (g: number) => 52 + ((g - 0.2) / 1.2) * 456;
  const yOfPct = (pct: number) => 188 - ((pct - 45) / 45) * 155;

  const idealPath = result.curve
    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${xOfG(pt.decelG)} ${yOfPct(pt.idealFrontPct)}`)
    .join(' ');
  const actualY = yOfPct(Math.max(45, Math.min(90, result.actualFrontBiasPct)));

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      <aside className="lg:col-span-4 xl:col-span-3 space-y-4">
        <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
          <div className="space-y-1.5 pb-2.5 border-b border-slate-100">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Escort 15&quot; Brake Options (195/50R15)
            </h2>
            <div className="space-y-1">
              {ESCORT_15IN_BRAKE_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => onChange({ ...input, ...preset.patch })}
                  className="w-full text-left px-2 py-1.5 rounded border border-slate-200 hover:border-blue-300 hover:bg-blue-50/50 transition-colors cursor-pointer"
                >
                  <div className="text-[11px] font-semibold text-slate-800">{preset.label}</div>
                  <div className="text-[10px] font-mono text-slate-500">{preset.detail}</div>
                </button>
              ))}
            </div>
            <p className="text-[10px] text-slate-500 leading-snug">
              Typical caliper piston Ø loaded — edit piston Ø &amp; pad μ below to match your exact caliper spec.
            </p>
          </div>

          <div className="space-y-2 pb-2.5 border-b border-slate-100">
            <div className="flex items-center justify-between gap-1">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Vehicle &amp; Tyre Load
              </h2>
              <button
                type="button"
                onClick={() => onChange({ ...input, tireRadiusMm: 279 })}
                className={`px-1.5 py-0.5 text-[10px] font-mono rounded border cursor-pointer ${
                  input.tireRadiusMm === 279
                    ? 'bg-emerald-600 text-white border-emerald-600'
                    : 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                }`}
                title="Set exact 97% static loaded rolling radius for 195/50R15 (279 mm)"
              >
                195/50R15
              </button>
            </div>
            <div className="flex flex-wrap items-center gap-1">
              {[860, 900, 940].map((kg) => (
                <button
                  key={kg}
                  type="button"
                  onClick={() => onChange({ ...input, vehicleMassKg: kg, staticFrontPct: 52, wheelbaseMm: 2400 })}
                  className={`px-1.5 py-0.5 text-[10px] font-mono rounded border cursor-pointer ${
                    input.vehicleMassKg === kg
                      ? 'bg-blue-600 text-white border-blue-600'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {kg} kg
                </button>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-0.5">
                  Wet Mass (kg)
                </label>
                <input
                  type="number"
                  step={10}
                  value={input.vehicleMassKg}
                  onChange={(e) => onChange({ ...input, vehicleMassKg: parseFloat(e.target.value) || 900 })}
                  className="w-full px-2 py-1 text-xs font-mono border border-slate-300 rounded"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-0.5">
                  Static Front (%)
                </label>
                <input
                  type="number"
                  step={0.5}
                  value={input.staticFrontPct}
                  onChange={(e) => onChange({ ...input, staticFrontPct: parseFloat(e.target.value) || 52 })}
                  className="w-full px-2 py-1 text-xs font-mono border border-slate-300 rounded"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-0.5">
                  Tyre Radius (mm)
                </label>
                <input
                  type="number"
                  step={1}
                  value={input.tireRadiusMm}
                  onChange={(e) => onChange({ ...input, tireRadiusMm: parseFloat(e.target.value) || 279 })}
                  className="w-full px-2 py-1 text-xs font-mono border border-slate-300 rounded"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-0.5">
                  CG H / WB (mm)
                </label>
                <div className="flex gap-1">
                  <input
                    type="number"
                    step={5}
                    value={input.cgHeightMm}
                    onChange={(e) => onChange({ ...input, cgHeightMm: parseFloat(e.target.value) || 455 })}
                    className="w-1/2 px-1 py-1 text-xs font-mono border border-slate-300 rounded"
                    title="CG Height (mm)"
                  />
                  <input
                    type="number"
                    step={10}
                    value={input.wheelbaseMm}
                    onChange={(e) => onChange({ ...input, wheelbaseMm: parseFloat(e.target.value) || 2400 })}
                    className="w-1/2 px-1 py-1 text-xs font-mono border border-slate-300 rounded"
                    title="Wheelbase (mm)"
                  />
                </div>
              </div>
            </div>
          </div>

          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Pedal Box &amp; Master Cylinders
          </h2>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                Front MC Bore
              </label>
              <select
                value={input.frontMcDiaIn}
                onChange={(e) => onChange({ ...input, frontMcDiaIn: parseFloat(e.target.value) })}
                className="w-full px-2 py-1.5 text-xs font-mono bg-white border border-slate-300 rounded"
              >
                {MC_SIZES_IN.map((s) => (
                  <option key={s} value={s}>
                    {s.toFixed(3)}&quot; ({(s * 25.4).toFixed(1)}mm)
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                Rear MC Bore
              </label>
              <select
                value={input.rearMcDiaIn}
                onChange={(e) => onChange({ ...input, rearMcDiaIn: parseFloat(e.target.value) })}
                className="w-full px-2 py-1.5 text-xs font-mono bg-white border border-slate-300 rounded"
              >
                {MC_SIZES_IN.map((s) => (
                  <option key={s} value={s}>
                    {s.toFixed(3)}&quot; ({(s * 25.4).toFixed(1)}mm)
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                Pedal Ratio (:1)
              </label>
              <input
                type="number"
                step={0.25}
                value={input.pedalRatio}
                onChange={(e) => onChange({ ...input, pedalRatio: parseFloat(e.target.value) || 5.5 })}
                className="w-full px-2 py-1 text-xs font-mono border border-slate-300 rounded"
              />
              <div className="mt-1 flex gap-1">
                {[5.5, 6.0, 6.25].map((pr) => (
                  <button
                    key={pr}
                    type="button"
                    onClick={() => onChange({ ...input, pedalRatio: pr })}
                    className={`px-1 py-0.5 text-[10px] font-mono rounded border cursor-pointer ${
                      Math.abs(input.pedalRatio - pr) < 0.05
                        ? 'bg-blue-600 text-white border-blue-600'
                        : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {pr}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                Target Decel (g)
              </label>
              <input
                type="number"
                step={0.1}
                min={0.4}
                max={1.6}
                value={input.targetDecelG}
                onChange={(e) => onChange({ ...input, targetDecelG: parseFloat(e.target.value) || 1.1 })}
                className="w-full px-2 py-1 text-xs font-mono border border-slate-300 rounded"
              />
            </div>
          </div>

          <div>
            <div className="flex justify-between text-[11px] font-medium text-slate-600 mb-1">
              <span>Balance Bar Bias (Front)</span>
              <span className="font-mono font-bold text-blue-700">{input.balanceBarFrontPct}% F</span>
            </div>
            <input
              type="range"
              min={38}
              max={64}
              step={1}
              value={input.balanceBarFrontPct}
              onChange={(e) => onChange({ ...input, balanceBarFrontPct: Number(e.target.value) })}
              className="w-full accent-blue-600 cursor-pointer"
            />
          </div>

          <div className="pt-2 border-t border-slate-100 grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                Front Caliper
              </label>
              <select
                value={input.frontPistonsPerSide}
                onChange={(e) =>
                  onChange({ ...input, frontPistonsPerSide: parseInt(e.target.value, 10) })
                }
                className="w-full px-2 py-1 text-xs bg-white border border-slate-300 rounded"
              >
                <option value={1}>2-Pot / Single Slider</option>
                <option value={2}>4-Pot Fixed (2/side)</option>
                <option value={3}>6-Pot Fixed (3/side)</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                F Piston Ø (mm)
              </label>
              <input
                type="number"
                step={1}
                value={input.frontPistonDiaMm}
                onChange={(e) =>
                  onChange({ ...input, frontPistonDiaMm: parseFloat(e.target.value) || 38 })
                }
                className="w-full px-2 py-1 text-xs font-mono border border-slate-300 rounded"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                F Disc Ø (mm)
              </label>
              <input
                type="number"
                step={5}
                value={input.frontDiscDiaMm}
                onChange={(e) =>
                  onChange({ ...input, frontDiscDiaMm: parseFloat(e.target.value) || 285 })
                }
                className="w-full px-2 py-1 text-xs font-mono border border-slate-300 rounded"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                F Pad μ
              </label>
              <input
                type="number"
                step={0.02}
                value={input.frontPadMu}
                onChange={(e) => onChange({ ...input, frontPadMu: parseFloat(e.target.value) || 0.48 })}
                className="w-full px-2 py-1 text-xs font-mono border border-slate-300 rounded"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                Rear Caliper
              </label>
              <select
                value={input.rearPistonsPerSide}
                onChange={(e) =>
                  onChange({ ...input, rearPistonsPerSide: parseInt(e.target.value, 10) })
                }
                className="w-full px-2 py-1 text-xs bg-white border border-slate-300 rounded"
              >
                <option value={1}>2-Pot / Single Slider</option>
                <option value={2}>4-Pot Fixed (2/side)</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                R Piston Ø (mm)
              </label>
              <input
                type="number"
                step={1}
                value={input.rearPistonDiaMm}
                onChange={(e) =>
                  onChange({ ...input, rearPistonDiaMm: parseFloat(e.target.value) || 38 })
                }
                className="w-full px-2 py-1 text-xs font-mono border border-slate-300 rounded"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                R Disc Ø (mm)
              </label>
              <input
                type="number"
                step={5}
                value={input.rearDiscDiaMm}
                onChange={(e) =>
                  onChange({ ...input, rearDiscDiaMm: parseFloat(e.target.value) || 260 })
                }
                className="w-full px-2 py-1 text-xs font-mono border border-slate-300 rounded"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                R Pad μ
              </label>
              <input
                type="number"
                step={0.02}
                value={input.rearPadMu}
                onChange={(e) => onChange({ ...input, rearPadMu: parseFloat(e.target.value) || 0.44 })}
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
              Actual Brake Bias
            </div>
            <div className="mt-1 text-lg font-bold font-mono tabular-nums text-blue-600">
              {result.actualFrontBiasPct.toFixed(1)}% F / {(100 - result.actualFrontBiasPct).toFixed(1)}% R
            </div>
            <div className="mt-0.5 text-xs text-slate-500 font-mono">
              Ideal @ {input.targetDecelG}g: {result.idealFrontBiasAtTargetG.toFixed(1)}% F
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-3.5">
            <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wide">
              Lock-Up Order Verdict
            </div>
            <div
              className={`mt-1 text-sm font-bold ${
                result.lockupOrder.includes('Unstable')
                  ? 'text-rose-600'
                  : result.lockupOrder.includes('Balanced')
                    ? 'text-emerald-700'
                    : 'text-blue-700'
              }`}
            >
              {result.lockupOrder}
            </div>
            <div className="mt-0.5 text-xs text-slate-500 font-mono">
              Margin {(result.actualFrontBiasPct - result.idealFrontBiasAtTargetG).toFixed(1)}%
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-3.5">
            <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wide">
              Pedal Effort for 1.0g
            </div>
            <div className="mt-1 text-lg font-bold font-mono tabular-nums text-slate-900">
              {unit === 'in'
                ? `${Math.round(result.pedalForceFor1G_N * 0.2248)} lbf`
                : `${Math.round(result.pedalForceFor1G_N)} N`}
            </div>
            <div className="mt-0.5 text-xs text-slate-500 font-mono">
              Target race feel: 280–450 N (65–100 lb)
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-3.5">
            <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wide">
              Line Pressure (F / R)
            </div>
            <div className="mt-1 text-base font-bold font-mono tabular-nums text-slate-900">
              {unit === 'in'
                ? `${Math.round(result.frontLinePsi)} / ${Math.round(result.rearLinePsi)} psi`
                : `${Math.round(result.frontLineBar)} / ${Math.round(result.rearLineBar)} bar`}
            </div>
            <div className="mt-0.5 text-xs text-slate-500 font-mono">
              @ {input.pedalForceN} N foot load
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

        {/* Ideal vs Actual Brake Bias Curve SVG */}
        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-sm font-semibold text-slate-900">
              Actual Brake Bias vs. Ideal Dynamic Front Weight Transfer Curve
            </h3>
            <span className="text-xs font-mono text-slate-500">
              Stay ABOVE ideal curve for stable front-first threshold braking
            </span>
          </div>
          <svg viewBox="0 0 540 218" className="w-full h-auto border border-slate-200 rounded bg-slate-50">
            <line x1={52} y1={188} x2={514} y2={188} stroke="#64748b" strokeWidth={1.2} />
            <line x1={52} y1={24} x2={52} y2={188} stroke="#64748b" strokeWidth={1.2} />
            {[50, 60, 70, 80].map((p) => (
              <g key={p}>
                <line x1={52} y1={yOfPct(p)} x2={514} y2={yOfPct(p)} stroke="#e2e8f0" />
                <text x={46} y={yOfPct(p) + 3} textAnchor="end" fontSize={9.5} fontFamily="monospace" fill="#64748b">
                  {p}%
                </text>
              </g>
            ))}
            {/* Ideal dynamic transfer line */}
            <path d={idealPath} fill="none" stroke="#0f172a" strokeWidth={2.2} strokeDasharray="6,3" />
            {/* Actual constant bias line */}
            <line x1={52} y1={actualY} x2={514} y2={actualY} stroke="#2563eb" strokeWidth={2.6} />
            {/* Target G vertical marker */}
            <line
              x1={xOfG(Math.max(0.2, Math.min(1.4, input.targetDecelG)))}
              y1={24}
              x2={xOfG(Math.max(0.2, Math.min(1.4, input.targetDecelG)))}
              y2={188}
              stroke="#059669"
              strokeDasharray="4,3"
            />
            <text x={60} y={actualY - 6} fontSize={10} fontWeight="bold" fontFamily="monospace" fill="#1d4ed8">
              ACTUAL BIAS ({result.actualFrontBiasPct.toFixed(1)}% FRONT)
            </text>
            <text x={320} y={yOfPct(result.curve[result.curve.length - 1].idealFrontPct) + 14} fontSize={9.5} fontFamily="monospace" fill="#0f172a">
              IDEAL DYNAMIC LOAD LINE
            </text>
            {result.curve.map((pt) => (
              <text
                key={pt.decelG}
                x={xOfG(pt.decelG)}
                y={204}
                textAnchor="middle"
                fontSize={9.5}
                fontFamily="monospace"
                fill="#475569"
              >
                {pt.decelG.toFixed(1)}g
              </text>
            ))}
          </svg>
        </div>

        {/* Axle Torque & Balance-Bar Window Summary */}
        <div className="bg-white border border-slate-200 rounded-lg p-3.5 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <div className="bg-slate-50 border border-slate-200 rounded p-2.5">
            <div className="text-[10px] font-bold uppercase text-slate-500">Axle Torque @ {input.pedalForceN} N</div>
            <div className="mt-0.5 font-mono font-bold text-slate-900">
              F {Math.round(result.frontTorqueNm)} Nm · R {Math.round(result.rearTorqueNm)} Nm
            </div>
            <div className="text-[10.5px] text-slate-500">
              Achieved decel: {result.achievedDecelG.toFixed(2)}g on R={input.tireRadiusMm} mm tyre
            </div>
          </div>
          <div className="bg-slate-50 border border-slate-200 rounded p-2.5">
            <div className="text-[10px] font-bold uppercase text-slate-500">Effective Disc Radii</div>
            <div className="mt-0.5 font-mono font-bold text-slate-900">
              F {(input.frontDiscDiaMm / 2 - 22).toFixed(1)} mm · R {(input.rearDiscDiaMm / 2 - 20).toFixed(1)} mm
            </div>
            <div className="text-[10.5px] text-slate-500">
              15&quot; rim barrel clearance: verify caliper radial height
            </div>
          </div>
          <div className="bg-slate-50 border border-slate-200 rounded p-2.5">
            <div className="text-[10px] font-bold uppercase text-slate-500">Balance Bar Geometry</div>
            <div className="mt-0.5 font-mono font-bold text-slate-900">
              Bar {input.balanceBarFrontPct}% F ({Math.abs(input.balanceBarFrontPct - 50) <= 4 ? 'Centered OK' : 'Re-size MC'})
            </div>
            <div className="text-[10.5px] text-slate-500">
              Keep bar within 46–54% so pushrods stay parallel
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

// ============================================================================
// 7. RIDE FREQUENCY, ANTI-ROLL BAR (ARB) & CORNER-WEIGHT BALANCE
// ============================================================================

const LB_IN_TO_N_MM = 0.175126835;
const N_MM_TO_LB_IN = 1 / LB_IN_TO_N_MM;

interface EscortSpringPreset {
  id: string;
  label: string;
  detail: string;
  frontLbIn: number;
  rearLbIn: number;
  frontMr: number;
  rearMr: number;
}

const ESCORT_SPRING_PRESETS: EscortSpringPreset[] = [
  {
    id: 'fast-road',
    label: 'Fast Road (200F / 175R lb/in)',
    detail: '35.0 / 30.6 N/mm · Compliant B-road grip',
    frontLbIn: 200,
    rearLbIn: 175,
    frontMr: 0.92,
    rearMr: 0.9,
  },
  {
    id: 'fast-road-track',
    label: 'Fast Road & Track (250F / 225R lb/in)',
    detail: '43.8 / 39.4 N/mm · Dual-use tarmac balance',
    frontLbIn: 250,
    rearLbIn: 225,
    frontMr: 0.92,
    rearMr: 0.9,
  },
  {
    id: 'dry-track',
    label: 'Dry Track Day (325F / 275R lb/in)',
    detail: '56.9 / 48.2 N/mm · Firm semi-slick control',
    frontLbIn: 325,
    rearLbIn: 275,
    frontMr: 0.92,
    rearMr: 0.9,
  },
];

export const RideArbCornersPanel: React.FC<{
  unit: UnitSystem;
  input: RideArbInput;
  onChange: (next: RideArbInput) => void;
}> = ({ unit, input, onChange }) => {
  const result = useMemo(() => calculateRideArbCorners(input), [input]);
  const massFactor = unit === 'in' ? 2.20462 : 1;
  const parseMass = (raw: string, fallbackKg: number) => {
    const v = parseFloat(raw);
    if (!Number.isFinite(v)) return fallbackKg;
    return unit === 'in' ? v / 2.20462 : v;
  };

  const applyWetWeight52 = (totalKg: number) => {
    const frontEach = Number(((totalKg * 0.52) / 2).toFixed(1));
    const rearEach = Number(((totalKg * 0.48) / 2).toFixed(1));
    onChange({
      ...input,
      flWeightKg: frontEach,
      frWeightKg: frontEach,
      rlWeightKg: rearEach,
      rrWeightKg: rearEach,
    });
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      <aside className="lg:col-span-4 xl:col-span-3 space-y-4">
        <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
          <div className="space-y-1.5 pb-2.5 border-b border-slate-100">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Escort Mk2 Spring &amp; Mass Options
            </h2>
            <div className="flex flex-wrap items-center gap-1">
              <span className="text-[10px] text-slate-500 mr-0.5">52% F Wet:</span>
              {[860, 900, 940].map((kg) => (
                <button
                  key={kg}
                  type="button"
                  onClick={() => applyWetWeight52(kg)}
                  className={`px-1.5 py-0.5 text-[10px] font-mono rounded border cursor-pointer ${
                    Math.abs(result.totalWeightKg - kg) < 2
                      ? 'bg-blue-600 text-white border-blue-600'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {kg} kg
                </button>
              ))}
            </div>
            <div className="space-y-1">
              {ESCORT_SPRING_PRESETS.map((sp) => (
                <button
                  key={sp.id}
                  type="button"
                  onClick={() =>
                    onChange({
                      ...input,
                      frontSpringNmm: Number((sp.frontLbIn * LB_IN_TO_N_MM).toFixed(1)),
                      rearSpringNmm: Number((sp.rearLbIn * LB_IN_TO_N_MM).toFixed(1)),
                      frontMotionRatio: sp.frontMr,
                      rearMotionRatio: sp.rearMr,
                    })
                  }
                  className="w-full text-left px-2 py-1.5 rounded border border-slate-200 hover:border-blue-300 hover:bg-blue-50/50 transition-colors cursor-pointer"
                >
                  <div className="text-[11px] font-semibold text-slate-800">{sp.label}</div>
                  <div className="text-[10px] font-mono text-slate-500">{sp.detail}</div>
                </button>
              ))}
            </div>
          </div>

          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Corner Weights ({unit === 'in' ? 'lb' : 'kg'})
          </h2>
          <div className="grid grid-cols-2 gap-2">
            {(
              [
                ['flWeightKg', 'Front Left'],
                ['frWeightKg', 'Front Right'],
                ['rlWeightKg', 'Rear Left'],
                ['rrWeightKg', 'Rear Right'],
              ] as const
            ).map(([key, lbl]) => (
              <div key={key}>
                <label className="block text-[11px] font-medium text-slate-600 mb-0.5">{lbl}</label>
                <input
                  type="number"
                  step={1}
                  value={Math.round(input[key] * massFactor)}
                  onChange={(e) => onChange({ ...input, [key]: Math.max(40, parseMass(e.target.value, 240)) })}
                  className="w-full px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded"
                />
              </div>
            ))}
          </div>

          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 pt-2 border-t border-slate-100">
            Springs &amp; Motion Ratios
          </h2>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-0.5">
                F Spring (N/mm)
              </label>
              <input
                type="number"
                step={0.5}
                value={input.frontSpringNmm}
                onChange={(e) => onChange({ ...input, frontSpringNmm: parseFloat(e.target.value) || 43.8 })}
                className="w-full px-2 py-1 text-xs font-mono border border-slate-300 rounded"
              />
              <div className="mt-0.5 text-[10px] font-mono text-blue-700">
                = {Math.round(input.frontSpringNmm * N_MM_TO_LB_IN)} lb/in
              </div>
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-0.5">
                F Motion Ratio
              </label>
              <input
                type="number"
                step={0.02}
                value={input.frontMotionRatio}
                onChange={(e) => onChange({ ...input, frontMotionRatio: parseFloat(e.target.value) || 0.92 })}
                className="w-full px-2 py-1 text-xs font-mono border border-slate-300 rounded"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-0.5">
                R Spring (N/mm)
              </label>
              <input
                type="number"
                step={0.5}
                value={input.rearSpringNmm}
                onChange={(e) => onChange({ ...input, rearSpringNmm: parseFloat(e.target.value) || 39.4 })}
                className="w-full px-2 py-1 text-xs font-mono border border-slate-300 rounded"
              />
              <div className="mt-0.5 text-[10px] font-mono text-blue-700">
                = {Math.round(input.rearSpringNmm * N_MM_TO_LB_IN)} lb/in
              </div>
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-0.5">
                R Motion Ratio
              </label>
              <input
                type="number"
                step={0.02}
                value={input.rearMotionRatio}
                onChange={(e) => onChange({ ...input, rearMotionRatio: parseFloat(e.target.value) || 0.9 })}
                className="w-full px-2 py-1 text-xs font-mono border border-slate-300 rounded"
              />
            </div>
          </div>

          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 pt-2 border-t border-slate-100">
            Anti-Roll Bars (mm, ID=0 Solid)
          </h2>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-0.5">F ARB OD / ID</label>
              <div className="flex gap-1">
                <input
                  type="number"
                  step={1}
                  value={input.frontArbOdMm}
                  onChange={(e) => onChange({ ...input, frontArbOdMm: parseFloat(e.target.value) || 0 })}
                  className="w-1/2 px-1.5 py-1 text-xs font-mono border border-slate-300 rounded"
                />
                <input
                  type="number"
                  step={1}
                  value={input.frontArbIdMm}
                  onChange={(e) => onChange({ ...input, frontArbIdMm: parseFloat(e.target.value) || 0 })}
                  className="w-1/2 px-1.5 py-1 text-xs font-mono border border-slate-300 rounded"
                />
              </div>
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-0.5">F Arm L (mm)</label>
              <input
                type="number"
                step={10}
                value={input.frontArbArmMm}
                onChange={(e) => onChange({ ...input, frontArbArmMm: parseFloat(e.target.value) || 250 })}
                className="w-full px-2 py-1 text-xs font-mono border border-slate-300 rounded"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-0.5">R ARB OD / ID</label>
              <div className="flex gap-1">
                <input
                  type="number"
                  step={1}
                  value={input.rearArbOdMm}
                  onChange={(e) => onChange({ ...input, rearArbOdMm: parseFloat(e.target.value) || 0 })}
                  className="w-1/2 px-1.5 py-1 text-xs font-mono border border-slate-300 rounded"
                />
                <input
                  type="number"
                  step={1}
                  value={input.rearArbIdMm}
                  onChange={(e) => onChange({ ...input, rearArbIdMm: parseFloat(e.target.value) || 0 })}
                  className="w-1/2 px-1.5 py-1 text-xs font-mono border border-slate-300 rounded"
                />
              </div>
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-0.5">R Arm L (mm)</label>
              <input
                type="number"
                step={10}
                value={input.rearArbArmMm}
                onChange={(e) => onChange({ ...input, rearArbArmMm: parseFloat(e.target.value) || 220 })}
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
              Ride Frequency (F / R)
            </div>
            <div className="mt-1 text-lg font-bold font-mono tabular-nums text-blue-600">
              {result.frontRideFreqHz.toFixed(2)} / {result.rearRideFreqHz.toFixed(2)} Hz
            </div>
            <div className="mt-0.5 text-xs text-slate-500 font-mono">
              R/F Ratio {result.freqRatioRearToFront.toFixed(2)}× (ideal 1.05–1.15)
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-3.5">
            <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wide">
              Wheel Rates (F / R)
            </div>
            <div className="mt-1 text-base font-bold font-mono tabular-nums text-slate-900">
              {fmtSpringRate(result.frontWheelRateNmm, unit)} / {fmtSpringRate(result.rearWheelRateNmm, unit)}
            </div>
            <div className="mt-0.5 text-xs text-slate-500 font-mono">
              ARB Wheel +F {result.frontArbWheelRateNmm.toFixed(1)} / +R {result.rearArbWheelRateNmm.toFixed(1)} N/mm
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-3.5">
            <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wide">
              Roll Stiffness Dist.
            </div>
            <div className="mt-1 text-lg font-bold font-mono tabular-nums text-emerald-700">
              {result.frontRollStiffPct.toFixed(1)}% F / {(100 - result.frontRollStiffPct).toFixed(1)}% R
            </div>
            <div className="mt-0.5 text-xs text-slate-500 font-mono">
              {Math.round(result.frontRollStiffNmDeg)} / {Math.round(result.rearRollStiffNmDeg)} Nm/deg
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-3.5">
            <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wide">
              Cross-Weight (FR + RL)
            </div>
            <div
              className={`mt-1 text-lg font-bold font-mono tabular-nums ${
                Math.abs(result.crossWeightPct - 50) <= 0.8 ? 'text-emerald-700' : 'text-amber-700'
              }`}
            >
              {result.crossWeightPct.toFixed(2)}%
            </div>
            <div className="mt-0.5 text-xs text-slate-500 font-mono">
              Total {fmtMass(result.totalWeightKg, unit, 0)} · {result.frontPct.toFixed(1)}% Front
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
          {/* Corner Weight Top-Down Diagram */}
          <div className="xl:col-span-6 bg-white border border-slate-200 rounded-lg p-4">
            <h3 className="text-sm font-semibold text-slate-900 mb-2">
              Corner Weight &amp; Diagonal Balance (Target 50.0% Cross-Weight)
            </h3>
            <svg viewBox="0 0 380 200" className="w-full h-auto border border-slate-200 rounded bg-slate-50">
              {/* Car body outline */}
              <rect x={115} y={32} width={150} height={136} rx={16} fill="#e2e8f0" stroke="#0f172a" strokeWidth={1.6} />
              {/* Diagonal cross-weight lines */}
              <line x1={125} y1={48} x2={255} y2={152} stroke="#94a3b8" strokeDasharray="4,3" />
              <line x1={255} y1={48} x2={125} y2={152} stroke="#2563eb" strokeWidth={1.8} strokeDasharray="5,3" />
              {/* 4 wheels */}
              <rect x={92} y={40} width={22} height={42} rx={4} fill="#1e293b" />
              <rect x={266} y={40} width={22} height={42} rx={4} fill="#1e293b" />
              <rect x={92} y={118} width={22} height={42} rx={4} fill="#1e293b" />
              <rect x={266} y={118} width={22} height={42} rx={4} fill="#1e293b" />
              {/* Corner readouts */}
              <text x={84} y={64} textAnchor="end" fontSize={11} fontWeight="bold" fontFamily="monospace" fill="#0f172a">
                FL {fmtMass(input.flWeightKg, unit, 0)}
              </text>
              <text x={296} y={64} fontSize={11} fontWeight="bold" fontFamily="monospace" fill="#1d4ed8">
                FR {fmtMass(input.frWeightKg, unit, 0)}
              </text>
              <text x={84} y={142} textAnchor="end" fontSize={11} fontWeight="bold" fontFamily="monospace" fill="#1d4ed8">
                RL {fmtMass(input.rlWeightKg, unit, 0)}
              </text>
              <text x={296} y={142} fontSize={11} fontWeight="bold" fontFamily="monospace" fill="#0f172a">
                RR {fmtMass(input.rrWeightKg, unit, 0)}
              </text>
              <text x={190} y={103} textAnchor="middle" fontSize={11} fontWeight="bold" fontFamily="monospace" fill="#1e3a8a">
                CROSS {result.crossWeightPct.toFixed(1)}%
              </text>
              <text x={190} y={22} textAnchor="middle" fontSize={10} fontFamily="monospace" fill="#475569">
                FRONT ({result.frontPct.toFixed(1)}%)
              </text>
              <text x={190} y={188} textAnchor="middle" fontSize={10} fontFamily="monospace" fill="#475569">
                LEFT {result.leftPct.toFixed(1)}% | RIGHT {(100 - result.leftPct).toFixed(1)}%
              </text>
            </svg>
          </div>

          {/* Handling Balance & Target Band Summary */}
          <div className="xl:col-span-6 bg-white border border-slate-200 rounded-lg p-4 space-y-3">
            <h3 className="text-sm font-semibold text-slate-900">
              Staniforth Handling Balance &amp; Spring Frequency Audit
            </h3>
            <div className="p-2.5 bg-blue-50/70 border border-blue-200 rounded text-xs text-slate-800">
              <strong>Handling Balance:</strong> {result.balanceVerdict} (Front Roll Stiffness {result.frontRollStiffPct.toFixed(1)}% vs Static Front Weight {result.frontPct.toFixed(1)}%).
            </div>
            <div className="p-2.5 bg-slate-50 border border-slate-200 rounded text-xs text-slate-700">
              <strong>Frequency Class:</strong> {result.targetBandNote}
            </div>
            <div className="text-[11px] text-slate-600 space-y-1">
              <div>• <strong>Forest Gravel Rally:</strong> 1.4–1.8 Hz · Softer ARB for maximum wheel articulation.</div>
              <div>• <strong>Tarmac Rally / Clubman Race:</strong> 2.0–2.6 Hz · Flat ride with rear freq ~10% higher than front.</div>
              <div>• <strong>Slick-Tire Circuit Race:</strong> 2.8–3.5 Hz · Front roll stiffness typically +3% to +6% above static front weight %.</div>
            </div>
          </div>
        </div>

        {/* Escort Mk2 Fast Road vs Dry Track Alignment Starting Targets */}
        <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-slate-900">
              Escort Mk2 Alignment Starting Targets (MacPherson Strut + 4-Link / Watts · 195/50R15)
            </h3>
            <span className="text-[11px] font-mono text-slate-500">
              Starting baselines — verify with corner weights &amp; tyre pyrometer
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left border border-slate-200 rounded">
              <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                <tr>
                  <th className="px-2.5 py-2 font-semibold">Parameter</th>
                  <th className="px-2.5 py-2 font-semibold">Fast Road</th>
                  <th className="px-2.5 py-2 font-semibold">Dry Track Day</th>
                  <th className="px-2.5 py-2 font-semibold">Escort Hardware / Check</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-slate-700">
                <tr>
                  <td className="px-2.5 py-1.5 font-semibold text-slate-900">Front Camber</td>
                  <td className="px-2.5 py-1.5 font-mono">-1.25° to -1.75°</td>
                  <td className="px-2.5 py-1.5 font-mono text-blue-700 font-semibold">-2.25° to -3.00°</td>
                  <td className="px-2.5 py-1.5">Adjustable TCA + eccentric top mount; check tyre inner-outer ΔT ≤ 8–10°C</td>
                </tr>
                <tr>
                  <td className="px-2.5 py-1.5 font-semibold text-slate-900">Front Caster</td>
                  <td className="px-2.5 py-1.5 font-mono">+3.0° to +4.0°</td>
                  <td className="px-2.5 py-1.5 font-mono text-blue-700 font-semibold">+4.0° to +5.0°</td>
                  <td className="px-2.5 py-1.5">Compression strut / adjustable tie-bar; builds dynamic camber in cornering</td>
                </tr>
                <tr>
                  <td className="px-2.5 py-1.5 font-semibold text-slate-900">Front Total Toe</td>
                  <td className="px-2.5 py-1.5 font-mono">0 to +1.0 mm (in)</td>
                  <td className="px-2.5 py-1.5 font-mono text-blue-700 font-semibold">0 to -1.5 mm (out)</td>
                  <td className="px-2.5 py-1.5">Check bump-steer curve at ride height after lowering TCA angle</td>
                </tr>
                <tr>
                  <td className="px-2.5 py-1.5 font-semibold text-slate-900">Rear Live Axle</td>
                  <td className="px-2.5 py-1.5 font-mono">0° camber · 0 mm toe</td>
                  <td className="px-2.5 py-1.5 font-mono">0° camber · 0 mm toe</td>
                  <td className="px-2.5 py-1.5">Verify 4-link bar parallelism, Watts bellcrank level &amp; 1°–2° nose-down pinion</td>
                </tr>
                <tr>
                  <td className="px-2.5 py-1.5 font-semibold text-slate-900">2.25&quot; Springs (900 kg)</td>
                  <td className="px-2.5 py-1.5 font-mono">200–250 F / 175–225 R lb/in</td>
                  <td className="px-2.5 py-1.5 font-mono text-blue-700 font-semibold">275–325 F / 225–275 R lb/in</td>
                  <td className="px-2.5 py-1.5">1 lb/in = 0.1751 N/mm · Keep TCA level or slightly down at static ride height</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
  );
};

// ============================================================================
// 8. STEERING ACKERMANN & ROSE JOINT (ROD END) REFERENCE
// ============================================================================

export const SteeringRoseJointsPanel: React.FC<{
  unit: UnitSystem;
  input: SteeringInput;
  onChange: (next: SteeringInput) => void;
}> = ({ unit, input, onChange }) => {
  const [search, setSearch] = useState('');
  const result = useMemo(() => calculateSteeringAckermann(input), [input]);

  const filteredJoints = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return ROSE_JOINT_TABLE;
    return ROSE_JOINT_TABLE.filter(
      (j) =>
        j.designation.toLowerCase().includes(q) ||
        j.series.toLowerCase().includes(q) ||
        j.typicalUse.toLowerCase().includes(q)
    );
  }, [search]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      <aside className="lg:col-span-4 xl:col-span-3 space-y-4">
        <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Steering &amp; Ackermann Geometry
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
                onChange={(e) => onChange({ ...input, wheelbaseMm: parseFloat(e.target.value) || 2400 })}
                className="w-full px-2 py-1 text-xs font-mono border border-slate-300 rounded"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-0.5">
                Kingpin Track (mm)
              </label>
              <input
                type="number"
                step={10}
                value={input.kingpinTrackMm}
                onChange={(e) => onChange({ ...input, kingpinTrackMm: parseFloat(e.target.value) || 1290 })}
                className="w-full px-2 py-1 text-xs font-mono border border-slate-300 rounded"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-0.5">
                Inner Lock (°)
              </label>
              <input
                type="number"
                step={1}
                value={input.innerLockAngleDeg}
                onChange={(e) => onChange({ ...input, innerLockAngleDeg: parseFloat(e.target.value) || 32 })}
                className="w-full px-2 py-1 text-xs font-mono border border-slate-300 rounded"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-0.5">
                Ackermann (%)
              </label>
              <input
                type="number"
                step={5}
                value={input.ackermannPct}
                onChange={(e) => onChange({ ...input, ackermannPct: parseFloat(e.target.value) || 85 })}
                className="w-full px-2 py-1 text-xs font-mono border border-slate-300 rounded"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-0.5">
                Rack mm/rev
              </label>
              <input
                type="number"
                step={2}
                value={input.rackTravelMmPerRev}
                onChange={(e) => onChange({ ...input, rackTravelMmPerRev: parseFloat(e.target.value) || 54 })}
                className="w-full px-2 py-1 text-xs font-mono border border-slate-300 rounded"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-0.5">
                Steer Arm (mm)
              </label>
              <input
                type="number"
                step={2}
                value={input.steeringArmLenMm}
                onChange={(e) => onChange({ ...input, steeringArmLenMm: parseFloat(e.target.value) || 122 })}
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
              Outer Wheel Turn Angle
            </div>
            <div className="mt-1 text-lg font-bold font-mono tabular-nums text-blue-600">
              {result.outerWheelAngleDeg.toFixed(1)}°
            </div>
            <div className="mt-0.5 text-xs text-slate-500 font-mono">
              Toe-out on turn: +{result.toeOutOnTurnsDeg.toFixed(1)}°
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-3.5">
            <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wide">
              100% Ackermann Arm Angle
            </div>
            <div className="mt-1 text-lg font-bold font-mono tabular-nums text-slate-900">
              {result.idealAckermannArmDeg.toFixed(1)}°
            </div>
            <div className="mt-0.5 text-xs text-slate-500 font-mono">
              Pointing at rear axle center
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-3.5">
            <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wide">
              Turns Lock-to-Lock
            </div>
            <div className="mt-1 text-lg font-bold font-mono tabular-nums text-emerald-700">
              {result.turnsLockToLock.toFixed(2)} turns
            </div>
            <div className="mt-0.5 text-xs text-slate-500 font-mono">
              Overall Ratio {result.steeringRatioOverall.toFixed(1)}:1
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-3.5">
            <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wide">
              Est. Turning Circle
            </div>
            <div className="mt-1 text-lg font-bold font-mono tabular-nums text-slate-900">
              {unit === 'in'
                ? `${(result.turningCircleM * 3.28084).toFixed(1)} ft`
                : `${result.turningCircleM.toFixed(1)} m`}
            </div>
            <div className="mt-0.5 text-xs text-slate-500 font-mono">
              At {input.innerLockAngleDeg}° inner lock
            </div>
          </div>
        </div>

        {/* Motorsport Rose Joint / Spherical Bearing Reference Table */}
        <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">
                Motorsport Rose Joint (Rod End) Load &amp; Misalignment Reference
              </h3>
              <p className="text-xs text-slate-500">
                PTFE-lined 3-piece chromoly motorsport joints (always mount in double-shear clevises with safety washers).
              </p>
            </div>
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2" />
              <input
                type="text"
                placeholder="Search (M12, 1/2, 4-link, Panhard)..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-8 pr-3 py-1 text-xs border border-slate-300 rounded-md w-56"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-left text-slate-600">
                  <th className="py-2 px-2 font-semibold">Designation</th>
                  <th className="py-2 px-2 font-semibold">Bore Ø</th>
                  <th className="py-2 px-2 font-semibold">Static Radial Load</th>
                  <th className="py-2 px-2 font-semibold">Ball Width</th>
                  <th className="py-2 px-2 font-semibold">Std / Hi-Misalign</th>
                  <th className="py-2 px-2 font-semibold">Bolt Spec</th>
                  <th className="py-2 px-2 font-semibold">Typical Suspension Use</th>
                </tr>
              </thead>
              <tbody>
                {filteredJoints.map((j) => (
                  <tr key={j.id} className="border-b border-slate-100 hover:bg-slate-50">
                    <td className="py-1.5 px-2 font-mono font-semibold text-slate-900">{j.designation}</td>
                    <td className="py-1.5 px-2 font-mono tabular-nums">{fmtLen(j.boreMm, unit, 2, 3)}</td>
                    <td className="py-1.5 px-2 font-mono tabular-nums font-semibold text-blue-700">
                      {j.staticRadialLoadKN.toFixed(1)} kN ({Math.round(j.staticRadialLoadKN * 224.8)} lbf)
                    </td>
                    <td className="py-1.5 px-2 font-mono tabular-nums">{fmtLen(j.ballWidthMm, unit, 1, 3)}</td>
                    <td className="py-1.5 px-2 font-mono tabular-nums text-emerald-700">
                      ±{j.stdMisalignDeg}° / ±{j.hiMisalignDeg}°
                    </td>
                    <td className="py-1.5 px-2 font-mono text-slate-700">{j.recBoltGrade}</td>
                    <td className="py-1.5 px-2 text-slate-600">{j.typicalUse}</td>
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
