import React, { useMemo, useState } from 'react';
import { AlertTriangle, Flame, Search } from 'lucide-react';
import { UnitSystem } from '../types/engineering';
import {
  calculateLimitsFits,
  calculateThreadData,
  fmtLen,
  fmtTolUm,
  HOLE_ZONES,
  LimitsFitsInput,
  PREFERRED_ISO_FITS,
  SHAFT_ZONES,
  SHRINK_MATERIALS,
  STANDARD_THREADS,
  ThreadCalcInput,
  ThreadSeriesId,
} from '../utils/engineeringRefMath';

// ============================================================================
// PANEL 1: ISO 286 / ANSI B4.1 LIMITS & FITS
// ============================================================================

interface LimitsFitsPanelProps {
  unit: UnitSystem;
  input: LimitsFitsInput;
  onChange: (next: LimitsFitsInput) => void;
}

export const LimitsFitsPanel: React.FC<LimitsFitsPanelProps> = ({
  unit,
  input,
  onChange,
}) => {
  const result = useMemo(() => calculateLimitsFits(input), [input]);
  const toDisp = (mm: number, dec = unit === 'in' ? 4 : 3) =>
    Number((unit === 'in' ? mm / 25.4 : mm).toFixed(dec));
  const fromDisp = (raw: string, fallbackMm: number) => {
    const v = parseFloat(raw);
    if (!Number.isFinite(v)) return fallbackMm;
    return unit === 'in' ? v * 25.4 : v;
  };

  // Tolerance zone diagram coordinates
  const minVal = Math.min(0, result.holeLowerUm, result.shaftLowerUm) - 18;
  const maxVal = Math.max(0, result.holeUpperUm, result.shaftUpperUm) + 18;
  const span = Math.max(40, maxVal - minVal);
  const yOf = (um: number) => 205 - ((um - minVal) / span) * 165;
  const zeroY = yOf(0);
  const holeTop = yOf(result.holeUpperUm);
  const holeBot = yOf(result.holeLowerUm);
  const shaftTop = yOf(result.shaftUpperUm);
  const shaftBot = yOf(result.shaftLowerUm);

  const badgeTone =
    result.fitClass === 'Clearance'
      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
      : result.fitClass === 'Interference'
        ? 'bg-rose-50 text-rose-700 border-rose-200'
        : 'bg-amber-50 text-amber-800 border-amber-200';

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      {/* Left Controls */}
      <aside className="lg:col-span-4 xl:col-span-3 space-y-4">
        <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Nominal Size &amp; Fit Classes
          </h2>

          <div>
            <label className="block text-[11px] font-medium text-slate-600 mb-1">
              Basic Nominal Diameter ({unit})
            </label>
            <input
              type="number"
              step={unit === 'in' ? 0.0625 : 1}
              min={unit === 'in' ? 0.05 : 1}
              max={unit === 'in' ? 19.6 : 500}
              value={toDisp(input.nominalMm, unit === 'in' ? 4 : 2)}
              onChange={(e) =>
                onChange({ ...input, nominalMm: Math.max(1, Math.min(500, fromDisp(e.target.value, 25))) })
              }
              className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums border border-slate-300 rounded-md"
            />
            <div className="flex flex-wrap gap-1 mt-1.5">
              {[10, 16, 20, 25, 35, 50].map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => onChange({ ...input, nominalMm: d })}
                  className="px-2 py-0.5 text-[10px] font-mono bg-slate-100 hover:bg-blue-50 hover:text-blue-700 border border-slate-200 rounded cursor-pointer"
                >
                  Ø{d}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                Hole Tolerance
              </label>
              <select
                value={input.holeZone}
                onChange={(e) => onChange({ ...input, holeZone: e.target.value })}
                className="w-full px-2 py-1.5 text-xs font-mono bg-white border border-slate-300 rounded-md"
              >
                {HOLE_ZONES.map((z) => (
                  <option key={z} value={z}>
                    {z}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                Shaft Tolerance
              </label>
              <select
                value={input.shaftZone}
                onChange={(e) => onChange({ ...input, shaftZone: e.target.value })}
                className="w-full px-2 py-1.5 text-xs font-mono bg-white border border-slate-300 rounded-md"
              >
                {SHAFT_ZONES.map((z) => (
                  <option key={z} value={z}>
                    {z}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-medium text-slate-600 mb-1">
              Quick Preferred Fit Presets
            </label>
            <div className="grid grid-cols-2 gap-1.5">
              {PREFERRED_ISO_FITS.filter((f) =>
                ['H8-f7', 'H7-g6', 'H7-h6', 'H7-k6', 'H7-p6', 'H7-s6'].includes(f.id)
              ).map((f) => {
                const active =
                  input.holeZone === f.holeZone && input.shaftZone === f.shaftZone;
                return (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() =>
                      onChange({ ...input, holeZone: f.holeZone, shaftZone: f.shaftZone })
                    }
                    className={`px-2 py-1 text-left text-[11px] rounded border cursor-pointer ${
                      active
                        ? 'bg-blue-50 border-blue-500 text-blue-700 font-semibold'
                        : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <div className="font-mono">{f.isoCode}</div>
                    <div className="text-[10px] text-slate-500 truncate">{f.name}</div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Shrink & Press Fit Inputs */}
        <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
          <div className="flex items-center gap-1.5">
            <Flame className="w-3.5 h-3.5 text-amber-600" />
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Shrink-Fit &amp; Press-Fit Setup
            </h2>
          </div>

          <div>
            <label className="block text-[11px] font-medium text-slate-600 mb-1">
              Housing / Hub Material
            </label>
            <select
              value={input.housingMaterialId}
              onChange={(e) => onChange({ ...input, housingMaterialId: e.target.value })}
              className="w-full px-2 py-1.5 text-xs bg-white border border-slate-300 rounded-md"
            >
              {SHRINK_MATERIALS.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.label}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                Engagement L ({unit})
              </label>
              <input
                type="number"
                step={unit === 'in' ? 0.1 : 2}
                value={toDisp(input.engagementLengthMm, unit === 'in' ? 3 : 1)}
                onChange={(e) =>
                  onChange({
                    ...input,
                    engagementLengthMm: Math.max(4, fromDisp(e.target.value, 25)),
                  })
                }
                className="w-full px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                Shop Temp (°C)
              </label>
              <input
                type="number"
                step={1}
                value={input.ambientTempC}
                onChange={(e) =>
                  onChange({ ...input, ambientTempC: parseFloat(e.target.value) || 20 })
                }
                className="w-full px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded"
              />
            </div>
          </div>
        </div>
      </aside>

      {/* Right Visuals & Reference Table */}
      <section className="lg:col-span-8 xl:col-span-9 space-y-4">
        {/* 4-Tile KPI Strip */}
        <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
          <div className="bg-white border border-slate-200 rounded-lg p-3.5">
            <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wide">
              Hole Limits ({input.holeZone})
            </div>
            <div className="mt-1 text-base font-bold font-mono tabular-nums text-blue-600">
              {fmtLen(result.holeMinMm, unit, 3, 4)} – {fmtLen(result.holeMaxMm, unit, 3, 4)}
            </div>
            <div className="mt-0.5 text-xs text-slate-500 font-mono tabular-nums">
              {fmtTolUm(result.holeLowerUm, unit)} / {fmtTolUm(result.holeUpperUm, unit)}
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-3.5">
            <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wide">
              Shaft Limits ({input.shaftZone})
            </div>
            <div className="mt-1 text-base font-bold font-mono tabular-nums text-slate-900">
              {fmtLen(result.shaftMinMm, unit, 3, 4)} – {fmtLen(result.shaftMaxMm, unit, 3, 4)}
            </div>
            <div className="mt-0.5 text-xs text-slate-500 font-mono tabular-nums">
              {fmtTolUm(result.shaftLowerUm, unit)} / {fmtTolUm(result.shaftUpperUm, unit)}
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-3.5">
            <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wide">
              Fit Class &amp; Extremes
            </div>
            <div className="mt-1 flex items-center gap-2">
              <span className={`px-2 py-0.5 text-xs font-semibold border rounded ${badgeTone}`}>
                {result.fitClass}
              </span>
            </div>
            <div className="mt-1 text-xs text-slate-600 font-mono tabular-nums">
              {result.minClearanceUm >= 0 ? 'Min Clr' : 'Max Int'}:{' '}
              {fmtTolUm(result.minClearanceUm, unit)}
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-3.5">
            <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wide">
              Thermal / Press Assembly
            </div>
            <div className="mt-1 text-base font-bold font-mono tabular-nums text-slate-900">
              {result.maxInterferenceUm > 0
                ? `${Math.round(result.requiredHeatTempC)}°C Heat`
                : 'Slip / Hand Fit'}
            </div>
            <div className="mt-0.5 text-xs text-slate-500 font-mono tabular-nums">
              {result.maxInterferenceUm > 0
                ? `Press ~${result.estPressForceKN.toFixed(1)} kN · Dry Ice -${result.dryIceShrinkUm} µm`
                : `Max Clr ${fmtTolUm(result.maxClearanceUm, unit)}`}
            </div>
          </div>
        </div>

        {result.heatWarning && (
          <div className="bg-amber-50 border border-amber-300 rounded-lg p-3 flex items-start gap-2 text-xs text-amber-900">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <span>{result.heatWarning}</span>
          </div>
        )}

        {/* Tolerance Zone SVG Diagram + Thermal/Press Summary */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
          <div className="xl:col-span-7 bg-white border border-slate-200 rounded-lg p-4">
            <div className="flex items-center justify-between mb-2">
              <div>
                <h3 className="text-sm font-semibold text-slate-900">
                  ISO 286 Tolerance Zone Diagram — Ø{fmtLen(result.nominalMm, unit, 2, 4)} {input.holeZone}/{input.shaftZone}
                </h3>
                <p className="text-xs text-slate-500">
                  Diameter Band: {result.bandLabel} · {result.fitBadgeNote}
                </p>
              </div>
            </div>
            <svg
              viewBox="0 0 540 240"
              className="w-full h-auto border border-slate-200 rounded bg-slate-50"
              role="img"
              aria-label="ISO 286 Tolerance Zone Chart"
            >
              {/* Zero basic size reference line */}
              <line
                x1={48}
                y1={zeroY}
                x2={516}
                y2={zeroY}
                stroke="#0f172a"
                strokeWidth={1.5}
                strokeDasharray="6,4"
              />
              <text x={54} y={zeroY - 5} fontSize={10} fontFamily="monospace" fill="#0f172a">
                0.000 (Basic Ø{result.nominalMm.toFixed(2)} mm)
              </text>

              {/* Hole bar */}
              <rect
                x={140}
                y={Math.min(holeTop, holeBot)}
                width={100}
                height={Math.max(4, Math.abs(holeBot - holeTop))}
                fill="#bfdbfe"
                stroke="#1d4ed8"
                strokeWidth={1.8}
              />
              <text
                x={190}
                y={Math.min(holeTop, holeBot) - 6}
                textAnchor="middle"
                fontSize={11}
                fontWeight="bold"
                fontFamily="monospace"
                fill="#1d4ed8"
              >
                HOLE {input.holeZone} ({result.holeUpperUm >= 0 ? '+' : ''}
                {result.holeUpperUm} / {result.holeLowerUm >= 0 ? '+' : ''}
                {result.holeLowerUm} µm)
              </text>

              {/* Shaft bar */}
              <rect
                x={300}
                y={Math.min(shaftTop, shaftBot)}
                width={100}
                height={Math.max(4, Math.abs(shaftBot - shaftTop))}
                fill={result.fitClass === 'Interference' ? '#fecdd3' : '#fed7aa'}
                stroke={result.fitClass === 'Interference' ? '#be123c' : '#c2410c'}
                strokeWidth={1.8}
              />
              <text
                x={350}
                y={Math.max(shaftTop, shaftBot) + 14}
                textAnchor="middle"
                fontSize={11}
                fontWeight="bold"
                fontFamily="monospace"
                fill={result.fitClass === 'Interference' ? '#be123c' : '#c2410c'}
              >
                SHAFT {input.shaftZone} ({result.shaftUpperUm >= 0 ? '+' : ''}
                {result.shaftUpperUm} / {result.shaftLowerUm >= 0 ? '+' : ''}
                {result.shaftLowerUm} µm)
              </text>

              {/* Bottom legend */}
              <text x={24} y={214} fontSize={9.5} fontFamily="monospace" fill="#475569">
                Min Clr/Int: {result.minClearanceUm >= 0 ? '+' : ''}
                {result.minClearanceUm} µm · Max Clr/Int: {result.maxClearanceUm >= 0 ? '+' : ''}
                {result.maxClearanceUm} µm
              </text>
              <text x={24} y={230} fontSize={9.5} fontFamily="monospace" fill="#475569">
                Hole IT = {result.holeTolUm} µm · Shaft IT = {result.shaftTolUm} µm
              </text>
            </svg>
          </div>

          <div className="xl:col-span-5 bg-white border border-slate-200 rounded-lg p-4 space-y-2.5">
            <h3 className="text-sm font-semibold text-slate-900">
              Thermal Shrink-Fit &amp; Hydraulic Press Audit
            </h3>
            <dl className="grid grid-cols-2 gap-2.5 text-xs">
              <div className="p-2 bg-slate-50 border border-slate-200 rounded">
                <dt className="text-slate-500">Max Interference</dt>
                <dd className="font-mono font-semibold text-slate-900">
                  {result.maxInterferenceUm > 0 ? `${result.maxInterferenceUm} µm (${fmtLen(result.maxInterferenceUm / 1000, unit, 3, 4)})` : '0 (Clearance)'}
                </dd>
              </div>
              <div className="p-2 bg-slate-50 border border-slate-200 rounded">
                <dt className="text-slate-500">Required Hub Temp</dt>
                <dd className="font-mono font-semibold text-blue-700">
                  {result.maxInterferenceUm > 0
                    ? `${Math.round(result.requiredHeatTempC)}°C (ΔT +${Math.round(result.heatDeltaC)}°C)`
                    : 'Ambient'}
                </dd>
              </div>
              <div className="p-2 bg-slate-50 border border-slate-200 rounded">
                <dt className="text-slate-500">Dry-Ice Shaft Shrink (-78°C)</dt>
                <dd className="font-mono font-semibold text-slate-900">
                  -{result.dryIceShrinkUm} µm ({fmtLen(result.dryIceShrinkUm / 1000, unit, 3, 4)})
                </dd>
              </div>
              <div className="p-2 bg-slate-50 border border-slate-200 rounded">
                <dt className="text-slate-500">LN2 Shaft Shrink (-196°C)</dt>
                <dd className="font-mono font-semibold text-slate-900">
                  -{result.ln2ShrinkUm} µm ({fmtLen(result.ln2ShrinkUm / 1000, unit, 3, 4)})
                </dd>
              </div>
              <div className="p-2 bg-slate-50 border border-slate-200 rounded">
                <dt className="text-slate-500">Est. Press Force (μ=0.14)</dt>
                <dd className="font-mono font-semibold text-slate-900">
                  {result.estPressForceKN > 0
                    ? `${result.estPressForceKN.toFixed(1)} kN (${(result.estPressForceKN * 0.1124).toFixed(1)} US T)`
                    : '0 kN'}
                </dd>
              </div>
              <div className="p-2 bg-slate-50 border border-slate-200 rounded">
                <dt className="text-slate-500">Radial Contact Stress</dt>
                <dd className="font-mono font-semibold text-slate-900">
                  {result.estRadialPressureMPa > 0 ? `${result.estRadialPressureMPa.toFixed(1)} MPa` : '0 MPa'}
                </dd>
              </div>
            </dl>
            <p className="text-[11px] text-slate-500">
              Shrink temp includes +{fmtLen(input.assemblyClearanceMm, unit, 3, 4)} drop-in slip clearance so the hub slides home without seizing mid-bore.
            </p>
          </div>
        </div>

        {/* Preferred ISO Fits Reference Table */}
        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-sm font-semibold text-slate-900">
              Preferred Hole-Basis ISO Fits @ Ø{fmtLen(result.nominalMm, unit, 2, 4)} (Click Any Row to Apply)
            </h3>
            <span className="text-xs text-slate-500 font-mono">ISO 286-2 / ANSI B4.1</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-slate-600 text-left">
                  <th className="py-2 px-2.5 font-semibold">ISO Fit</th>
                  <th className="py-2 px-2.5 font-semibold">ANSI</th>
                  <th className="py-2 px-2.5 font-semibold">Class</th>
                  <th className="py-2 px-2.5 font-semibold">Hole Limits</th>
                  <th className="py-2 px-2.5 font-semibold">Shaft Limits</th>
                  <th className="py-2 px-2.5 font-semibold">Min / Max Fit</th>
                  <th className="py-2 px-2.5 font-semibold">Typical Shop Application</th>
                </tr>
              </thead>
              <tbody>
                {PREFERRED_ISO_FITS.map((fit) => {
                  const row = calculateLimitsFits({
                    ...input,
                    holeZone: fit.holeZone,
                    shaftZone: fit.shaftZone,
                  });
                  const selected =
                    input.holeZone === fit.holeZone && input.shaftZone === fit.shaftZone;
                  return (
                    <tr
                      key={fit.id}
                      onClick={() =>
                        onChange({ ...input, holeZone: fit.holeZone, shaftZone: fit.shaftZone })
                      }
                      className={`border-b border-slate-100 cursor-pointer transition-colors ${
                        selected ? 'bg-blue-50/80' : 'hover:bg-slate-50'
                      }`}
                    >
                      <td className="py-2 px-2.5 font-mono font-bold text-slate-900">{fit.isoCode}</td>
                      <td className="py-2 px-2.5 font-mono text-slate-600">{fit.ansiEquiv}</td>
                      <td className="py-2 px-2.5">
                        <span
                          className={`font-semibold ${
                            fit.category === 'Clearance'
                              ? 'text-emerald-700'
                              : fit.category === 'Interference'
                                ? 'text-rose-700'
                                : 'text-amber-700'
                          }`}
                        >
                          {fit.category}
                        </span>
                      </td>
                      <td className="py-2 px-2.5 font-mono tabular-nums text-slate-800">
                        {fmtLen(row.holeMinMm, unit, 3, 4)}–{fmtLen(row.holeMaxMm, unit, 3, 4)}
                      </td>
                      <td className="py-2 px-2.5 font-mono tabular-nums text-slate-800">
                        {fmtLen(row.shaftMinMm, unit, 3, 4)}–{fmtLen(row.shaftMaxMm, unit, 3, 4)}
                      </td>
                      <td className="py-2 px-2.5 font-mono tabular-nums text-slate-700">
                        {row.minClearanceUm >= 0 ? '+' : ''}
                        {row.minClearanceUm} / {row.maxClearanceUm >= 0 ? '+' : ''}
                        {row.maxClearanceUm} µm
                      </td>
                      <td className="py-2 px-2.5 text-slate-600">{fit.application}</td>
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
// PANEL 2: THREAD DATA, TAP/CLEARANCE DRILLS & 3-WIRE MEASUREMENT
// ============================================================================

interface ThreadsPanelProps {
  unit: UnitSystem;
  input: ThreadCalcInput;
  onChange: (next: ThreadCalcInput) => void;
}

const SERIES_TABS: Array<{ id: ThreadSeriesId; label: string }> = [
  { id: 'metric-coarse', label: 'Metric Coarse' },
  { id: 'metric-fine', label: 'Metric Fine' },
  { id: 'unc', label: 'UNC' },
  { id: 'unf', label: 'UNF' },
  { id: 'npt', label: 'NPT Pipe' },
  { id: 'bspp', label: 'BSPP (G)' },
  { id: 'acme', label: 'ACME 29°' },
  { id: 'trapezoidal', label: 'Tr 30°' },
];

export const ThreadsThreeWirePanel: React.FC<ThreadsPanelProps> = ({
  unit,
  input,
  onChange,
}) => {
  const [search, setSearch] = useState('');
  const result = useMemo(() => calculateThreadData(input), [input]);

  const seriesThreads = useMemo(() => {
    const q = search.trim().toLowerCase();
    return STANDARD_THREADS.filter((t) => {
      if (q) {
        return (
          t.designation.toLowerCase().includes(q) ||
          t.series.toLowerCase().includes(q) ||
          (t.notes ?? '').toLowerCase().includes(q)
        );
      }
      return t.series === input.series;
    });
  }, [input.series, search]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      {/* Left Sidebar Controls */}
      <aside className="lg:col-span-4 xl:col-span-3 space-y-4">
        <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Thread Series &amp; Sizing
          </h2>

          <div className="grid grid-cols-2 gap-1.5">
            {SERIES_TABS.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => {
                  const first = STANDARD_THREADS.find((t) => t.series === s.id);
                  onChange({
                    ...input,
                    series: s.id,
                    threadId: first ? first.id : input.threadId,
                    customWireDiaMm: 0,
                  });
                }}
                className={`px-2 py-1.5 text-xs font-medium rounded border cursor-pointer ${
                  input.series === s.id
                    ? 'bg-blue-50 border-blue-500 text-blue-700 font-semibold'
                    : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>

          <div>
            <label className="block text-[11px] font-medium text-slate-600 mb-1">
              Select Thread Size
            </label>
            <select
              value={result.spec.id}
              onChange={(e) =>
                onChange({ ...input, threadId: e.target.value, customWireDiaMm: 0 })
              }
              className="w-full px-2.5 py-1.5 text-xs font-mono bg-white border border-slate-300 rounded-md"
            >
              {STANDARD_THREADS.filter((t) => t.series === input.series).map((t) => (
                <option key={t.id} value={t.id}>
                  {t.designation}
                </option>
              ))}
            </select>
          </div>

          <div>
            <div className="flex items-center justify-between text-[11px] font-medium text-slate-600 mb-1">
              <span>Thread Engagement (%)</span>
              <span className="font-mono font-bold text-blue-700">{input.engagementPct}%</span>
            </div>
            <input
              type="range"
              min={55}
              max={85}
              step={5}
              value={input.engagementPct}
              onChange={(e) =>
                onChange({ ...input, engagementPct: Number(e.target.value) })
              }
              className="w-full accent-blue-600 cursor-pointer"
            />
            <div className="flex justify-between text-[10px] text-slate-500 font-mono">
              <span>60% Tough Alloys</span>
              <span>75% Std Steel</span>
              <span>85% Soft Alu</span>
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-medium text-slate-600 mb-1">
              3-Wire Micrometer Wire Ø (mm — 0 = Auto Best Wire)
            </label>
            <input
              type="number"
              step={0.05}
              min={0}
              value={input.customWireDiaMm}
              onChange={(e) =>
                onChange({
                  ...input,
                  customWireDiaMm: Math.max(0, parseFloat(e.target.value) || 0),
                })
              }
              className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums border border-slate-300 rounded-md"
            />
            <p className="text-[10px] text-slate-500 mt-1 font-mono">
              Best G = {result.bestWireMm.toFixed(3)} mm (Valid: {result.minWireMm.toFixed(3)}–{result.maxWireMm.toFixed(3)} mm)
            </p>
          </div>
        </div>
      </aside>

      {/* Right Visuals & Table */}
      <section className="lg:col-span-8 xl:col-span-9 space-y-4">
        {/* 4-Tile KPI Strip */}
        <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
          <div className="bg-white border border-slate-200 rounded-lg p-3.5">
            <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wide">
              Cut Tap Drill ({input.engagementPct}%)
            </div>
            <div className="mt-1 text-lg font-bold font-mono tabular-nums text-blue-600">
              {fmtLen(result.cutTapDrillMm, unit, 2, 4)}
            </div>
            <div className="mt-0.5 text-xs text-slate-500 font-mono">
              {result.nearestMetricDrill} · {result.nearestImperialDrill}
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-3.5">
            <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wide">
              Pitch Diameter (6g / 2A)
            </div>
            <div className="mt-1 text-base font-bold font-mono tabular-nums text-slate-900">
              {fmtLen(result.pitchDiaMinMm, unit, 3, 4)} – {fmtLen(result.pitchDiaMaxMm, unit, 3, 4)}
            </div>
            <div className="mt-0.5 text-xs text-slate-500 font-mono">
              Form/Roll Tap: {fmtLen(result.formTapDrillMm, unit, 2, 4)}
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-3.5">
            <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wide">
              3-Wire Measurement (M)
            </div>
            <div className="mt-1 text-base font-bold font-mono tabular-nums text-emerald-700">
              {fmtLen(result.mOverWiresMinMm, unit, 3, 4)} – {fmtLen(result.mOverWiresMaxMm, unit, 3, 4)}
            </div>
            <div className="mt-0.5 text-xs text-slate-500 font-mono">
              Wire G = {fmtLen(result.activeWireMm, unit, 3, 4)}
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-3.5">
            <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wide">
              Clearance &amp; SHCS C&apos;bore
            </div>
            <div className="mt-1 text-base font-bold font-mono tabular-nums text-slate-900">
              Ø{fmtLen(result.clearanceNormalMm, unit, 2, 3)}
            </div>
            <div className="mt-0.5 text-xs text-slate-500 font-mono">
              C&apos;bore Ø{fmtLen(result.cboreDiaMm, unit, 1, 3)} × {fmtLen(result.cboreDepthMm, unit, 1, 3)}
            </div>
          </div>
        </div>

        {!result.wireInRange && (
          <div className="bg-amber-50 border border-amber-300 rounded-lg p-3 flex items-start gap-2 text-xs text-amber-900">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <span>
              Custom wire diameter ({result.activeWireMm.toFixed(3)} mm) is outside the valid flank contact window ({result.minWireMm.toFixed(3)}–{result.maxWireMm.toFixed(3)} mm). Use wires near the best wire size ({result.bestWireMm.toFixed(3)} mm).
            </span>
          </div>
        )}

        {/* Thread Geometry & 3-Wire Blueprint SVG */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
          <div className="xl:col-span-7 bg-white border border-slate-200 rounded-lg p-4">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-sm font-semibold text-slate-900">
                {result.spec.designation} — {result.spec.flankAngleDeg}° Flank Profile &amp; 3-Wire Setup
              </h3>
              <span className="text-xs font-mono text-slate-500">
                P = {result.pitchMm.toFixed(3)} mm ({result.tpi.toFixed(1)} TPI)
              </span>
            </div>
            <svg
              viewBox="0 0 540 220"
              className="w-full h-auto border border-slate-200 rounded bg-slate-50"
              role="img"
              aria-label="Thread 3-Wire Measurement Diagram"
            >
              {/* Micrometer anvils */}
              <rect x={85} y={14} width={370} height={18} fill="#cbd5e1" stroke="#0f172a" strokeWidth={1.3} />
              <rect x={85} y={188} width={370} height={18} fill="#cbd5e1" stroke="#0f172a" strokeWidth={1.3} />
              <text x={270} y={26} textAnchor="middle" fontSize={10} fontFamily="monospace" fill="#0f172a">
                MICROMETER ANVIL (MEASUREMENT OVER WIRES M)
              </text>

              {/* Thread sawtooth body */}
              <polygon
                points="110,64 132,64 150,96 170,96 188,64 210,64 228,96 248,96 266,64 288,64 306,96 326,96 344,64 366,64 384,96 404,96 422,64 435,64 435,156 422,156 404,124 384,124 366,156 344,156 326,124 306,124 288,156 266,156 248,124 228,124 210,156 188,156 170,124 150,124 132,156 110,156"
                fill="#e2e8f0"
                stroke="#0f172a"
                strokeWidth={1.5}
              />

              {/* Centerline */}
              <line x1={96} y1={110} x2={446} y2={110} stroke="#dc2626" strokeDasharray="6,4" strokeWidth={1.2} />

              {/* 3 Measuring Wires (2 top, 1 bottom) */}
              <circle cx={238} cy={52} r={20} fill="#93c5fd" stroke="#1d4ed8" strokeWidth={1.8} />
              <circle cx={316} cy={52} r={20} fill="#93c5fd" stroke="#1d4ed8" strokeWidth={1.8} />
              <circle cx={277} cy={168} r={20} fill="#93c5fd" stroke="#1d4ed8" strokeWidth={1.8} />
              <text x={238} y={56} textAnchor="middle" fontSize={10} fontWeight="bold" fill="#1e3a8a">G</text>
              <text x={316} y={56} textAnchor="middle" fontSize={10} fontWeight="bold" fill="#1e3a8a">G</text>
              <text x={277} y={172} textAnchor="middle" fontSize={10} fontWeight="bold" fill="#1e3a8a">G</text>

              {/* M dimension bracket */}
              <line x1={470} y1={32} x2={470} y2={188} stroke="#059669" strokeWidth={1.8} />
              <line x1={460} y1={32} x2={480} y2={32} stroke="#059669" strokeWidth={1.5} />
              <line x1={460} y1={188} x2={480} y2={188} stroke="#059669" strokeWidth={1.5} />
              <text x={476} y={108} fontSize={11} fontWeight="bold" fontFamily="monospace" fill="#059669">
                M
              </text>
              <text x={476} y={122} fontSize={9.5} fontFamily="monospace" fill="#059669">
                {result.mOverWiresMaxMm.toFixed(3)}
              </text>
            </svg>
          </div>

          <div className="xl:col-span-5 bg-white border border-slate-200 rounded-lg p-4 space-y-2">
            <h3 className="text-sm font-semibold text-slate-900">
              Complete Thread &amp; Bolt Geometry
            </h3>
            <dl className="grid grid-cols-2 gap-2 text-xs">
              <div className="p-2 bg-slate-50 border border-slate-200 rounded">
                <dt className="text-slate-500">Basic Major Ø (D)</dt>
                <dd className="font-mono font-semibold text-slate-900">{fmtLen(result.majorMm, unit, 3, 4)}</dd>
              </div>
              <div className="p-2 bg-slate-50 border border-slate-200 rounded">
                <dt className="text-slate-500">Minor Ø (Int / Ext)</dt>
                <dd className="font-mono font-semibold text-slate-900">
                  {fmtLen(result.minorDiaInternalMm, unit, 2, 4)} / {fmtLen(result.minorDiaExternalMm, unit, 2, 4)}
                </dd>
              </div>
              <div className="p-2 bg-slate-50 border border-slate-200 rounded">
                <dt className="text-slate-500">Single Thread Depth</dt>
                <dd className="font-mono font-semibold text-slate-900">{fmtLen(result.threadDepthMm, unit, 3, 4)}</dd>
              </div>
              <div className="p-2 bg-slate-50 border border-slate-200 rounded">
                <dt className="text-slate-500">Tensile Stress Area</dt>
                <dd className="font-mono font-semibold text-slate-900">
                  {result.tensileStressAreaMm2.toFixed(1)} mm² ({(result.tensileStressAreaMm2 / 645.16).toFixed(3)} in²)
                </dd>
              </div>
              <div className="p-2 bg-slate-50 border border-slate-200 rounded">
                <dt className="text-slate-500">Helix Lead Angle</dt>
                <dd className="font-mono font-semibold text-slate-900">{result.leadAngleDeg.toFixed(2)}°</dd>
              </div>
              <div className="p-2 bg-slate-50 border border-slate-200 rounded">
                <dt className="text-slate-500">Clearance (Close / Loose)</dt>
                <dd className="font-mono font-semibold text-slate-900">
                  {fmtLen(result.clearanceCloseMm, unit, 2, 3)} / {fmtLen(result.clearanceLooseMm, unit, 2, 3)}
                </dd>
              </div>
            </dl>
            {result.spec.notes && (
              <div className="text-[11px] text-slate-600 bg-blue-50/70 border border-blue-200 rounded p-2">
                {result.spec.notes}
              </div>
            )}
          </div>
        </div>

        {/* Searchable Thread Series Table */}
        <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-slate-900">
              Thread Reference Table (Click Any Row to Inspect)
            </h3>
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2" />
              <input
                type="text"
                placeholder="Search all series (e.g. M12, 3/8, NPT)..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-8 pr-3 py-1 text-xs border border-slate-300 rounded-md w-64"
              />
            </div>
          </div>

          <div className="overflow-x-auto max-h-80">
            <table className="w-full text-xs border-collapse">
              <thead className="sticky top-0 bg-slate-50 border-b border-slate-200">
                <tr className="text-slate-600 text-left">
                  <th className="py-2 px-2.5 font-semibold">Designation</th>
                  <th className="py-2 px-2.5 font-semibold">Major Ø</th>
                  <th className="py-2 px-2.5 font-semibold">Pitch / TPI</th>
                  <th className="py-2 px-2.5 font-semibold">Pitch Ø (Max)</th>
                  <th className="py-2 px-2.5 font-semibold">Cut Tap ({input.engagementPct}%)</th>
                  <th className="py-2 px-2.5 font-semibold">Form Tap</th>
                  <th className="py-2 px-2.5 font-semibold">Best Wire (G)</th>
                  <th className="py-2 px-2.5 font-semibold">M Over Wires</th>
                </tr>
              </thead>
              <tbody>
                {seriesThreads.map((t) => {
                  const row = calculateThreadData({
                    ...input,
                    threadId: t.id,
                    customWireDiaMm: 0,
                  });
                  const active = t.id === result.spec.id;
                  return (
                    <tr
                      key={t.id}
                      onClick={() =>
                        onChange({
                          ...input,
                          series: t.series,
                          threadId: t.id,
                          customWireDiaMm: 0,
                        })
                      }
                      className={`border-b border-slate-100 cursor-pointer ${
                        active ? 'bg-blue-50/80' : 'hover:bg-slate-50'
                      }`}
                    >
                      <td className="py-1.5 px-2.5 font-mono font-semibold text-slate-900">
                        {t.designation}
                      </td>
                      <td className="py-1.5 px-2.5 font-mono tabular-nums">
                        {fmtLen(row.majorMm, unit, 3, 4)}
                      </td>
                      <td className="py-1.5 px-2.5 font-mono tabular-nums text-slate-600">
                        {row.pitchMm.toFixed(3)} mm ({row.tpi.toFixed(1)})
                      </td>
                      <td className="py-1.5 px-2.5 font-mono tabular-nums">
                        {fmtLen(row.pitchDiaMaxMm, unit, 3, 4)}
                      </td>
                      <td className="py-1.5 px-2.5 font-mono tabular-nums font-semibold text-blue-700">
                        {fmtLen(row.cutTapDrillMm, unit, 2, 4)}
                      </td>
                      <td className="py-1.5 px-2.5 font-mono tabular-nums text-slate-700">
                        {fmtLen(row.formTapDrillMm, unit, 2, 4)}
                      </td>
                      <td className="py-1.5 px-2.5 font-mono tabular-nums text-slate-700">
                        {fmtLen(row.bestWireMm, unit, 3, 4)}
                      </td>
                      <td className="py-1.5 px-2.5 font-mono tabular-nums font-semibold text-emerald-700">
                        {fmtLen(row.mOverWiresMaxMm, unit, 3, 4)}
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
