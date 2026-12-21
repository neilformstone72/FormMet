import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  RotateCcw,
  Search,
  ShieldAlert,
  Wrench,
} from 'lucide-react';
import { UnitSystem } from '../types/engineering';
import {
  BrokenBoltExtractionInput,
  BrokenBoltExtractionResult,
  calculateThreadRepairAndExtraction,
  createDefaultBrokenBoltInput,
  InsertLengthFactor,
  SCREW_EXTRACTOR_TABLE,
  STI_INSERT_TABLE,
  ThreadRepairSubTab,
  ThreadStandardFilter,
  TIME_SERT_METRIC_TABLE,
} from '../utils/threadRepairMath';
import { EquationsVerifierDrawer } from './EquationsVerifierDrawer';

interface ThreadRepairPanelProps {
  unit: UnitSystem;
}

const MM_PER_IN = 25.4;

function fmtLen(mm: number, unit: UnitSystem, decMm = 2): string {
  if (unit === 'in') {
    return `${(mm / MM_PER_IN).toFixed(decMm + 2)} in`;
  }
  return `${mm.toFixed(decMm)} mm`;
}

function toDisp(mm: number, unit: UnitSystem, decMm = 2): number {
  return unit === 'in'
    ? Number((mm / MM_PER_IN).toFixed(decMm + 1))
    : Number(mm.toFixed(decMm));
}

function fromDisp(val: number, unit: UnitSystem): number {
  if (!Number.isFinite(val)) return 0;
  return unit === 'in' ? val * MM_PER_IN : val;
}

const ExtractionCrossSectionSvg: React.FC<{
  result: BrokenBoltExtractionResult;
  centringErrorMm: number;
  unit: UnitSystem;
}> = ({ result, centringErrorMm, unit }) => {
  const cx = 140;
  const cy = 122;
  const outerR = 82;
  const scale = outerR / (result.nominalDiaMm * 0.62);

  const rNominal = (result.nominalDiaMm / 2) * scale;
  const rFemaleMinor = (result.femaleMinorDiaMm / 2) * scale;
  const rBoltRoot = (result.boltRootDiaMm / 2) * scale;
  const rDrill = (result.checkedDrillMm / 2) * scale;
  const rSwept = (result.sweptDrillDiaMm / 2) * scale;
  const errPx = centringErrorMm * scale;

  const drillColor =
    result.clearanceStatus === 'thread-damage-risk'
      ? '#dc2626'
      : result.clearanceStatus === 'thin-shell-pickout'
        ? '#d97706'
        : '#0284c7';

  return (
    <svg
      viewBox="0 0 280 250"
      className="w-full h-auto max-h-[260px] select-none"
      role="img"
      aria-label="Broken bolt concentric drilling clearance cross section"
    >
      <rect x="0" y="0" width="280" height="250" rx="8" fill="#f8fafc" stroke="#e2e8f0" />

      {/* Parent casting block */}
      <circle cx={cx} cy={cy} r={outerR + 8} fill="#e2e8f0" stroke="#cbd5e1" strokeWidth="1" />

      {/* Nominal Major Dia (thread root in parent casting) */}
      <circle
        cx={cx}
        cy={cy}
        r={rNominal}
        fill="#cbd5e1"
        stroke="#475569"
        strokeWidth="1.2"
        strokeDasharray="4 2"
      />

      {/* Female Thread Crest Boundary (D1) */}
      <circle
        cx={cx}
        cy={cy}
        r={rFemaleMinor}
        fill="#94a3b8"
        stroke="#0f172a"
        strokeWidth="1.6"
      />

      {/* Bolt Shank Root (d3) */}
      <circle
        cx={cx}
        cy={cy}
        r={rBoltRoot}
        fill="#64748b"
        stroke="#334155"
        strokeWidth="1"
        strokeDasharray="2 2"
      />

      {/* Swept Bore with Runout (d + 2*eps) */}
      {centringErrorMm > 0 && (
        <circle
          cx={cx}
          cy={cy}
          r={Math.min(outerR + 4, rSwept)}
          fill="none"
          stroke={drillColor}
          strokeWidth="1.3"
          strokeDasharray="3 2"
        />
      )}

      {/* Off-center drilled hole showing worst-case runout */}
      <circle
        cx={cx + errPx}
        cy={cy}
        r={Math.min(outerR + 2, rDrill)}
        fill="#ffffff"
        stroke={drillColor}
        strokeWidth="2"
      />

      {/* Crosshair */}
      <line x1={cx - outerR - 14} y1={cy} x2={cx + outerR + 14} y2={cy} stroke="#94a3b8" strokeWidth="0.7" strokeDasharray="3 3" />
      <line x1={cx} y1={cy - outerR - 14} x2={cx} y2={cy + outerR + 14} stroke="#94a3b8" strokeWidth="0.7" strokeDasharray="3 3" />

      {/* Legend */}
      <g fontSize="9.5" fontFamily="ui-monospace, SFMono-Regular, monospace" fill="#334155">
        <text x="12" y="18" fontWeight="700" fill="#0f172a">
          End-View Thread Clearance Check
        </text>
        <text x="12" y="232">
          D₁ Crest: {fmtLen(result.femaleMinorDiaMm, unit, 2)} · Drill: {fmtLen(result.checkedDrillMm, unit, 1)}
        </text>
        <text x="12" y="244" fill={drillColor} fontWeight="700">
          Radial Margin to Parent Thread:{' '}
          {result.radialClearanceToFemaleCrestMm >= 0 ? '+' : ''}
          {fmtLen(result.radialClearanceToFemaleCrestMm, unit, 2)}
        </text>
      </g>
    </svg>
  );
};

const QUICK_BOLT_PRESETS: Array<{ label: string; diaMm: number; pitchMm: number; stiId: string }> = [
  { label: 'M6 × 1.0', diaMm: 6.0, pitchMm: 1.0, stiId: 'm6-1.0' },
  { label: 'M8 × 1.25', diaMm: 8.0, pitchMm: 1.25, stiId: 'm8-1.25' },
  { label: 'M10 × 1.5', diaMm: 10.0, pitchMm: 1.5, stiId: 'm10-1.5' },
  { label: 'M10 × 1.25', diaMm: 10.0, pitchMm: 1.25, stiId: 'm10-1.25' },
  { label: 'M12 × 1.75', diaMm: 12.0, pitchMm: 1.75, stiId: 'm12-1.75' },
  { label: '3/8"-16 UNC', diaMm: 9.525, pitchMm: 25.4 / 16, stiId: 'unc-38-16' },
];

export const ThreadRepairPanel: React.FC<ThreadRepairPanelProps> = ({ unit }) => {
  const [subTab, setSubTab] = useState<ThreadRepairSubTab>('helicoil');
  const [familyFilter, setFamilyFilter] = useState<ThreadStandardFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [input, setInput] = useState<BrokenBoltExtractionInput>(() => createDefaultBrokenBoltInput());

  const result = useMemo(() => calculateThreadRepairAndExtraction(input, unit), [input, unit]);

  const filteredSti = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return STI_INSERT_TABLE.filter((row) => {
      if (familyFilter !== 'all' && row.family !== familyFilter) return false;
      if (!q) return true;
      return (
        row.designation.toLowerCase().includes(q) ||
        row.stiDrillLabel.toLowerCase().includes(q) ||
        row.notes.toLowerCase().includes(q)
      );
    });
  }, [familyFilter, searchQuery]);

  const filteredTimeSert = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return TIME_SERT_METRIC_TABLE;
    return TIME_SERT_METRIC_TABLE.filter(
      (row) =>
        row.designation.toLowerCase().includes(q) ||
        row.kitNumber.toLowerCase().includes(q) ||
        row.typicalUse.toLowerCase().includes(q)
    );
  }, [searchQuery]);

  const linearStep = unit === 'in' ? 0.005 : 0.1;
  const unitLabel = unit === 'in' ? 'in' : 'mm';

  const patch = (next: Partial<BrokenBoltExtractionInput>) => setInput((prev) => ({ ...prev, ...next }));

  return (
    <div className="space-y-4">
      {/* Sub-navigation bar */}
      <div className="bg-white border border-slate-200 rounded-lg p-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex flex-wrap rounded-md border border-slate-200 bg-slate-50 p-0.5 text-xs">
          {(
            [
              { id: 'helicoil', label: 'Heli-Coil / Recoil (STI Drills)' },
              { id: 'timesert', label: 'TIME-SERT Solid Bushings' },
              { id: 'extraction', label: 'Broken Bolt & Stud Extraction' },
            ] as Array<{ id: ThreadRepairSubTab; label: string }>
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSubTab(tab.id)}
              className={`px-3 py-1.5 rounded font-medium transition-colors cursor-pointer ${
                subTab === tab.id
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => setInput(createDefaultBrokenBoltInput())}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-600 bg-white border border-slate-200 hover:bg-slate-50 rounded-md transition-colors cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Reset
        </button>
      </div>

      {/* TAB 1: HELI-COIL / RECOIL STI TABLE + BLIND DEPTH CALCULATOR */}
      {subTab === 'helicoil' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          {/* Left: Blind Hole Depth & Selected Insert Summary */}
          <div className="lg:col-span-4 space-y-4">
            <section className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                  <Wrench className="w-3.5 h-3.5 text-slate-500" />
                  Selected STI Repair Depth
                </h2>
                <span className="text-xs font-mono font-bold text-blue-700">
                  {result.selectedSti.designation}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Host Material
                  </label>
                  <select
                    value={input.hostMaterial}
                    onChange={(e) =>
                      patch({ hostMaterial: e.target.value as 'aluminium' | 'cast-iron-steel' })
                    }
                    className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                  >
                    <option value="aluminium">Aluminium / Alloy</option>
                    <option value="cast-iron-steel">Cast Iron / Steel</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Insert Length
                  </label>
                  <select
                    value={input.insertLengthFactor}
                    onChange={(e) =>
                      patch({ insertLengthFactor: Number(e.target.value) as InsertLengthFactor })
                    }
                    className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                  >
                    <option value={1.0}>1.0D (Shallow)</option>
                    <option value={1.5}>1.5D (Standard)</option>
                    <option value={2.0}>2.0D (High-Load Alu)</option>
                    <option value={2.5}>2.5D (Heavy Duty)</option>
                    <option value={3.0}>3.0D (Max Stud)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-1">
                <div className="rounded-md bg-blue-50 border border-blue-200 p-2.5">
                  <div className="text-[10px] uppercase font-semibold text-blue-700">
                    STI Tap Drill
                  </div>
                  <div className="text-base font-mono font-bold text-blue-950">
                    {fmtLen(result.stiRecommendedDrillMm, unit, 2)}
                  </div>
                  <div className="text-[10px] text-blue-800 mt-0.5">
                    Orig tap drill: {fmtLen(result.selectedSti.origTapDrillMm, unit, 2)}
                  </div>
                </div>

                <div className="rounded-md bg-slate-50 border border-slate-200 p-2.5">
                  <div className="text-[10px] uppercase font-semibold text-slate-500">
                    Min Blind Drill Depth
                  </div>
                  <div className="text-base font-mono font-bold text-slate-900">
                    {fmtLen(result.stiMinBlindDrillDepthMm, unit, 1)}
                  </div>
                  <div className="text-[10px] text-slate-600 mt-0.5">
                    Insert L={fmtLen(result.stiNominalInsertLengthMm, unit, 1)} + 4P
                  </div>
                </div>

                <div className="rounded-md bg-slate-50 border border-slate-200 p-2.5">
                  <div className="text-[10px] uppercase font-semibold text-slate-500">
                    Min Full STI Tap Depth
                  </div>
                  <div className="text-sm font-mono font-bold text-slate-900">
                    {fmtLen(result.stiMinFullTapDepthMm, unit, 1)}
                  </div>
                  <div className="text-[10px] text-slate-600 mt-0.5">L + 2.5P</div>
                </div>

                <div className="rounded-md bg-slate-50 border border-slate-200 p-2.5">
                  <div className="text-[10px] uppercase font-semibold text-slate-500">
                    120° Counter-Chamfer
                  </div>
                  <div className="text-sm font-mono font-bold text-slate-900">
                    Ø{fmtLen(result.selectedSti.chamferDiaMm, unit, 1)}
                  </div>
                  <div className="text-[10px] text-slate-600 mt-0.5">Prevents top-thread burr</div>
                </div>
              </div>

              <div className="rounded-md bg-slate-50 border border-slate-200 p-2.5 text-[11px] text-slate-600 space-y-1">
                <div>
                  <span className="font-semibold text-slate-800">STI Basic Min Minor (D₁):</span>{' '}
                  <span className="font-mono">{fmtLen(result.selectedSti.stiMinorMinMm, unit, 3)}</span>
                </div>
                <div>
                  <span className="font-semibold text-slate-800">STI Pitch Dia (D₂):</span>{' '}
                  <span className="font-mono">{fmtLen(result.selectedSti.stiPitchDiaMm, unit, 3)}</span>
                </div>
                <p className="text-[10.5px] text-slate-500 pt-1 border-t border-slate-200">
                  Recess wire coil 0.25–0.75 turns below the parent face. Never twist the tang off — snap it sharply downwards with the tang-break punch and retrieve it from blind holes.
                </p>
              </div>
            </section>
          </div>

          {/* Right: Searchable DIN 8140 / ASME B18.29.1 Table */}
          <div className="lg:col-span-8 bg-white border border-slate-200 rounded-lg p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-semibold text-slate-900">
                  Heli-Coil / Recoil STI Tap Drill Chart (DIN 8140 &amp; ASME B18.29.1)
                </h2>
                <p className="text-[11px] text-slate-500">
                  Click any thread size to compute exact blind-hole drill &amp; tap depth on the left.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Filter e.g. M8, 3/8, spark..."
                    className="pl-7 pr-2.5 py-1 text-xs border border-slate-200 rounded-md w-44 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                  />
                </div>

                <select
                  value={familyFilter}
                  onChange={(e) => setFamilyFilter(e.target.value as ThreadStandardFilter)}
                  className="px-2 py-1 text-xs bg-white border border-slate-200 rounded-md"
                >
                  <option value="all">All Standards</option>
                  <option value="metric-coarse">Metric Coarse</option>
                  <option value="metric-fine">Metric Fine</option>
                  <option value="unc-unf">Unified UNC / UNF</option>
                </select>
              </div>
            </div>

            <div className="overflow-x-auto max-h-[430px] overflow-y-auto border border-slate-200 rounded-md">
              <table className="w-full text-left border-collapse text-xs">
                <thead className="sticky top-0 bg-slate-100 text-[10.5px] uppercase text-slate-600 font-semibold">
                  <tr>
                    <th className="px-2.5 py-2 border-b border-slate-200">Thread</th>
                    <th className="px-2.5 py-2 border-b border-slate-200">STI Tap Drill</th>
                    <th className="px-2.5 py-2 border-b border-slate-200">Min STI Minor</th>
                    <th className="px-2.5 py-2 border-b border-slate-200">Orig Drill</th>
                    <th className="px-2.5 py-2 border-b border-slate-200">Typical Workshop Use</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredSti.map((row) => {
                    const isSelected = row.id === result.selectedSti.id;
                    return (
                      <tr
                        key={row.id}
                        onClick={() =>
                          patch({
                            selectedStiId: row.id,
                            boltDiaMm: row.nominalDiaMm,
                            pitchMm: row.pitchMm,
                          })
                        }
                        className={`cursor-pointer transition-colors ${
                          isSelected ? 'bg-blue-50/90' : 'hover:bg-slate-50'
                        }`}
                      >
                        <td className="px-2.5 py-2 font-mono font-semibold text-slate-900 whitespace-nowrap">
                          {row.designation}
                        </td>
                        <td className="px-2.5 py-2 font-mono font-bold text-blue-700 whitespace-nowrap">
                          {row.stiDrillLabel}
                        </td>
                        <td className="px-2.5 py-2 font-mono text-slate-600 whitespace-nowrap">
                          {fmtLen(row.stiMinorMinMm, unit, 2)}
                        </td>
                        <td className="px-2.5 py-2 font-mono text-slate-500 whitespace-nowrap">
                          {fmtLen(row.origTapDrillMm, unit, 2)}
                        </td>
                        <td className="px-2.5 py-2 text-slate-600">{row.notes}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: TIME-SERT SOLID BUSHINGS */}
      {subTab === 'timesert' && (
        <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                TIME-SERT Metric Solid-Bushing Repair Reference
              </h2>
              <p className="text-xs text-slate-500">
                Thin-wall carbon/stainless steel bushings that cold-roll lock into parent threads — preferred for cylinder head bolts, sump plugs, and spark plugs.
              </p>
            </div>
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filter kit or thread..."
                className="pl-7 pr-2.5 py-1 text-xs border border-slate-200 rounded-md w-48 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
              />
            </div>
          </div>

          <div className="rounded-md bg-amber-50 border border-amber-200 p-3 text-xs text-amber-900 flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <span>
              <strong>Do not improvise the counterbore:</strong> TIME-SERT inserts seat on a precision top flange cut by the kit&apos;s dedicated counterbore cutter. Standard drills or 90° countersinks will leave the flange proud or undercut the seating ledge.
            </span>
          </div>

          <div className="overflow-x-auto border border-slate-200 rounded-md">
            <table className="w-full text-left border-collapse text-xs">
              <thead className="bg-slate-100 text-[10.5px] uppercase text-slate-600 font-semibold">
                <tr>
                  <th className="px-3 py-2 border-b border-slate-200">Kit #</th>
                  <th className="px-3 py-2 border-b border-slate-200">Thread</th>
                  <th className="px-3 py-2 border-b border-slate-200">Pre-Drill Size</th>
                  <th className="px-3 py-2 border-b border-slate-200">Std Insert Length</th>
                  <th className="px-3 py-2 border-b border-slate-200">Counterbore / Tooling</th>
                  <th className="px-3 py-2 border-b border-slate-200">Typical Application</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredTimeSert.map((row) => (
                  <tr key={row.id} className="hover:bg-slate-50">
                    <td className="px-3 py-2 font-mono font-bold text-slate-900 whitespace-nowrap">
                      #{row.kitNumber}
                    </td>
                    <td className="px-3 py-2 font-mono font-semibold text-blue-700 whitespace-nowrap">
                      {row.designation}
                    </td>
                    <td className="px-3 py-2 font-mono text-slate-800 whitespace-nowrap">
                      {row.drillLabel}
                    </td>
                    <td className="px-3 py-2 font-mono text-slate-700 whitespace-nowrap">
                      {fmtLen(row.standardInsertLengthMm, unit, 1)}
                    </td>
                    <td className="px-3 py-2 text-slate-600">{row.counterboreNote}</td>
                    <td className="px-3 py-2 text-slate-600">{row.typicalUse}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: BROKEN BOLT / STUD EXTRACTION CALCULATOR */}
      {subTab === 'extraction' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          {/* Left: Inputs */}
          <div className="lg:col-span-4 space-y-4">
            <section className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-700">
                Broken Bolt Geometry &amp; Runout
              </h2>

              <div className="flex flex-wrap gap-1.5">
                {QUICK_BOLT_PRESETS.map((p) => (
                  <button
                    key={p.label}
                    type="button"
                    onClick={() =>
                      patch({
                        boltDiaMm: p.diaMm,
                        pitchMm: p.pitchMm,
                        selectedStiId: p.stiId,
                        customDrillMm: 0,
                      })
                    }
                    className="px-2 py-1 text-[11px] font-mono bg-slate-50 hover:bg-blue-50 hover:text-blue-700 border border-slate-200 rounded cursor-pointer"
                  >
                    {p.label}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Bolt Major Ø ({unitLabel})
                  </label>
                  <input
                    type="number"
                    step={linearStep}
                    min={unit === 'in' ? 0.08 : 2.0}
                    max={unit === 'in' ? 1.5 : 36.0}
                    value={toDisp(input.boltDiaMm, unit, 2)}
                    onChange={(e) =>
                      patch({ boltDiaMm: fromDisp(parseFloat(e.target.value) || 0, unit) })
                    }
                    className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-200 rounded-md"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Thread Pitch ({unitLabel})
                  </label>
                  <input
                    type="number"
                    step={unit === 'in' ? 0.002 : 0.05}
                    min={unit === 'in' ? 0.015 : 0.35}
                    max={unit === 'in' ? 0.16 : 4.0}
                    value={toDisp(input.pitchMm, unit, 2)}
                    onChange={(e) =>
                      patch({ pitchMm: fromDisp(parseFloat(e.target.value) || 0, unit) })
                    }
                    className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-200 rounded-md"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Check Drill Ø ({unitLabel})
                  </label>
                  <input
                    type="number"
                    step={linearStep}
                    min={0}
                    max={toDisp(input.boltDiaMm, unit, 2)}
                    value={input.customDrillMm > 0 ? toDisp(input.customDrillMm, unit, 2) : ''}
                    placeholder={toDisp(result.safeExtractorPilotMm, unit, 1).toString()}
                    onChange={(e) => {
                      const raw = e.target.value.trim();
                      patch({
                        customDrillMm: raw === '' ? 0 : fromDisp(parseFloat(raw) || 0, unit),
                      });
                    }}
                    className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-200 rounded-md"
                  />
                  <div className="text-[10px] text-slate-400 mt-0.5">
                    Leave blank for auto 55% pilot
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Centring Error ± ({unitLabel})
                  </label>
                  <input
                    type="number"
                    step={unit === 'in' ? 0.005 : 0.1}
                    min={0}
                    max={unit === 'in' ? 0.06 : 1.5}
                    value={toDisp(input.centringErrorMm, unit, 2)}
                    onChange={(e) =>
                      patch({ centringErrorMm: fromDisp(parseFloat(e.target.value) || 0, unit) })
                    }
                    className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-200 rounded-md"
                  />
                  <div className="text-[10px] text-slate-400 mt-0.5">
                    Hand punch ≈ 0.2–0.4 mm; mill ≈ 0.05 mm
                  </div>
                </div>
              </div>

              {result.matchedExtractor && (
                <div className="rounded-md bg-slate-50 border border-slate-200 p-3 space-y-1 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-slate-800">
                      Matched Spiral/Fluted Size
                    </span>
                    <span className="font-mono font-bold text-blue-700">
                      {result.matchedExtractor.sizeLabel}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-600">
                    Typical extractor pilot: <span className="font-mono font-semibold">{result.matchedExtractor.pilotLabel}</span>
                  </div>
                  <div className="text-[11px] text-slate-500">
                    {result.matchedExtractor.maxTorqueNote}
                  </div>
                </div>
              )}
            </section>
          </div>

          {/* Right: KPIs, Cross-Section SVG, Warnings & Extractor Table */}
          <div className="lg:col-span-8 space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="bg-white border border-slate-200 rounded-lg p-3">
                <div className="text-[10px] uppercase font-semibold text-slate-500">
                  Parent Female Crest (D₁)
                </div>
                <div className="text-lg font-mono font-bold text-slate-900 mt-0.5">
                  {fmtLen(result.femaleMinorDiaMm, unit, 2)}
                </div>
                <div className="text-[10px] text-slate-500">Hard do-not-exceed limit</div>
              </div>

              <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                <div className="text-[10px] uppercase font-semibold text-blue-700">
                  Safe LH / Extractor Pilot
                </div>
                <div className="text-lg font-mono font-bold text-blue-950 mt-0.5">
                  {fmtLen(result.safeExtractorPilotMm, unit, 1)}
                </div>
                <div className="text-[10px] text-blue-800">
                  Band: {fmtLen(result.safePilotRangeMm[0], unit, 1)} – {fmtLen(result.safePilotRangeMm[1], unit, 1)}
                </div>
              </div>

              <div className="bg-amber-50 border border-amber-200 rounded-lg p-3">
                <div className="text-[10px] uppercase font-semibold text-amber-800">
                  Max Pick-Out Ceiling
                </div>
                <div className="text-lg font-mono font-bold text-amber-950 mt-0.5">
                  {fmtLen(result.maxPickOutDrillMm, unit, 1)}
                </div>
                <div className="text-[10px] text-amber-800">Includes ±{fmtLen(input.centringErrorMm, unit, 2)} runout</div>
              </div>

              <div
                className={`border rounded-lg p-3 ${
                  result.clearanceStatus === 'thread-damage-risk'
                    ? 'bg-red-50 border-red-200'
                    : result.clearanceStatus === 'thin-shell-pickout'
                      ? 'bg-amber-50 border-amber-200'
                      : 'bg-emerald-50 border-emerald-200'
                }`}
              >
                <div className="text-[10px] uppercase font-semibold text-slate-600">
                  Radial Crest Margin
                </div>
                <div className="text-lg font-mono font-bold text-slate-900 mt-0.5">
                  {result.radialClearanceToFemaleCrestMm >= 0 ? '+' : ''}
                  {fmtLen(result.radialClearanceToFemaleCrestMm, unit, 2)}
                </div>
                <div className="text-[10px] font-semibold">
                  {result.clearanceStatus === 'thread-damage-risk'
                    ? 'Cuts parent threads!'
                    : result.clearanceStatus === 'thin-shell-pickout'
                      ? 'Pick-out only (no EZ-out)'
                      : 'Safe for extractor'}
                </div>
              </div>
            </div>

            {result.warnings.length > 0 && (
              <div className="space-y-2">
                {result.warnings.map((w, idx) => (
                  <div
                    key={idx}
                    className={`rounded-lg border p-3 text-xs flex items-start gap-2 ${
                      result.clearanceStatus === 'thread-damage-risk' && idx === 0
                        ? 'bg-red-50 border-red-200 text-red-900'
                        : 'bg-amber-50 border-amber-200 text-amber-900'
                    }`}
                  >
                    {result.clearanceStatus === 'thread-damage-risk' && idx === 0 ? (
                      <ShieldAlert className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                    ) : (
                      <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                    )}
                    <span>{w}</span>
                  </div>
                ))}
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
              <div className="md:col-span-5 bg-white border border-slate-200 rounded-lg p-3">
                <ExtractionCrossSectionSvg
                  result={result}
                  centringErrorMm={input.centringErrorMm}
                  unit={unit}
                />
              </div>

              <div className="md:col-span-7 bg-white border border-slate-200 rounded-lg p-3.5 space-y-2.5">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                  Screw Extractor Size Chart (#1–#6) &amp; Shop Sequence
                </h3>
                <div className="overflow-x-auto border border-slate-200 rounded">
                  <table className="w-full text-left text-[11px] border-collapse">
                    <thead className="bg-slate-50 text-slate-600 uppercase text-[10px]">
                      <tr>
                        <th className="px-2 py-1.5 border-b border-slate-200">Size</th>
                        <th className="px-2 py-1.5 border-b border-slate-200">Bolt Range</th>
                        <th className="px-2 py-1.5 border-b border-slate-200">Pilot Drill</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {SCREW_EXTRACTOR_TABLE.map((ex) => {
                        const isMatch = result.matchedExtractor?.sizeLabel === ex.sizeLabel;
                        return (
                          <tr key={ex.sizeLabel} className={isMatch ? 'bg-blue-50 font-semibold' : ''}>
                            <td className="px-2 py-1.5 font-mono text-slate-900">{ex.sizeLabel}</td>
                            <td className="px-2 py-1.5 font-mono text-slate-600">
                              M{ex.boltRangeMm[0]}–M{ex.boltRangeMm[1]}
                            </td>
                            <td className="px-2 py-1.5 font-mono text-blue-700">{ex.pilotLabel}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
                <ol className="list-decimal list-inside text-[11px] text-slate-600 space-y-1">
                  <li>Grind snapped face flat first — an angled fracture pushes any centre punch off-axis.</li>
                  <li>Spot-centre with a short stub drill, then run a <strong>left-hand cobalt drill</strong> at the safe 55% pilot size (often unwinds the stub on its own).</li>
                  <li>Never break a hardened spiral extractor inside the stud — if tight, heat/quench or step-drill to the pick-out ceiling and collapse the coil.</li>
                </ol>
              </div>
            </div>
          </div>
        </div>
      )}

      <EquationsVerifierDrawer
        title="Thread Repair & Extraction Equations Verifier"
        subtitle="Exact ISO 68-1 / ASME B1.1 thread minor geometry & DIN 8140 / ASME B18.29.1 STI insert limits"
        equations={result.equations}
      />
    </div>
  );
};
