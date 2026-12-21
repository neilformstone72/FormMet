import React, { useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, RotateCcw, Wrench } from 'lucide-react';
import { UnitSystem } from '../types/engineering';
import {
  BOLT_GRIP_SIZES,
  BoltGripEngagementInput,
  BoltGripStandard,
  BoltNutStyle,
  calculateBoltGripEngagement,
  createDefaultBoltGripInput,
  PARENT_MATERIAL_SPECS,
  TappedParentMaterial,
} from '../utils/boltGripEngagementMath';
import { EquationsVerifierDrawer } from './EquationsVerifierDrawer';

interface BoltGripEngagementPanelProps {
  unit: UnitSystem;
}

const GRADE_OPTIONS: Record<
  BoltGripStandard,
  Array<{ label: string; utsMpa: number }>
> = {
  'iso-4014': [
    { label: 'Class 8.8 (800 MPa)', utsMpa: 800 },
    { label: 'Class 10.9 (1040 MPa)', utsMpa: 1040 },
    { label: 'Class 12.9 (1220 MPa)', utsMpa: 1220 },
    { label: 'A2-70 Stainless (700 MPa)', utsMpa: 700 },
  ],
  'asme-b1821': [
    { label: 'SAE Grade 5 (827 MPa / 120 ksi)', utsMpa: 827 },
    { label: 'SAE Grade 8 (1034 MPa / 150 ksi)', utsMpa: 1034 },
    { label: 'ARP 8740 / 2000 (1379 MPa / 200 ksi)', utsMpa: 1379 },
  ],
  'an-grip': [
    { label: 'AN Alloy Steel MIL-B-6812 (862 MPa / 125 ksi)', utsMpa: 862 },
    { label: 'NAS Close-Tolerance 160 ksi (1103 MPa)', utsMpa: 1103 },
  ],
};

export const BoltGripEngagementPanel: React.FC<BoltGripEngagementPanelProps> = ({ unit }) => {
  const [input, setInput] = useState<BoltGripEngagementInput>(createDefaultBoltGripInput);

  const res = useMemo(() => calculateBoltGripEngagement(input, unit), [input, unit]);

  const toDisp = (mm: number) =>
    unit === 'in' ? Number((mm / 25.4).toFixed(3)) : Number(mm.toFixed(1));
  const fromDisp = (v: number) => (unit === 'in' ? v * 25.4 : v);
  const fmtL = (mm: number, dec = 1) =>
    unit === 'in' ? `${(mm / 25.4).toFixed(dec + 1)} in` : `${mm.toFixed(dec)} mm`;

  const sizesForStd = useMemo(
    () => BOLT_GRIP_SIZES.filter((s) => s.standard === input.standard),
    [input.standard]
  );

  const handleStandardSwitch = (std: BoltGripStandard) => {
    const nextSizes = BOLT_GRIP_SIZES.filter((s) => s.standard === std);
    const defaultSize = nextSizes[0]?.id ?? input.sizeId;
    const defaultUts = GRADE_OPTIONS[std][0].utsMpa;
    setInput((prev) => ({
      ...prev,
      standard: std,
      sizeId: defaultSize,
      boltGradeUtsMpa: defaultUts,
    }));
  };

  // Interactive Bolt Section SVG geometry (horizontal stack left=head to right=tip)
  const svgGeom = useMemo(() => {
    const totalVisibleMm = Math.max(res.boltLengthMm, res.gripTotalWithWashersMm + res.nutHeightMm, 30) + 12;
    const scale = 490 / totalVisibleMm;
    const xHeadRight = 115;
    const cy = 112;
    const shankH = Math.max(18, Math.min(38, res.size.nominalDiaMm * 2.3));
    const headW = Math.max(20, res.size.nominalDiaMm * 1.9);
    const headH = shankH * 1.65;

    const shankEndX = xHeadRight + res.unthreadedShankMm * scale;
    const runoutStartX = xHeadRight + res.usableShankBeforeRunoutMm * scale;
    const boltTipX = xHeadRight + res.boltLengthMm * scale;

    const stackEndX = xHeadRight + res.gripTotalWithWashersMm * scale;
    const nutEndX = stackEndX + res.nutHeightMm * scale;
    const shearX = xHeadRight + res.shearPlaneDepthFromHeadMm * scale;

    return {
      scale,
      xHeadRight,
      cy,
      shankH,
      headW,
      headH,
      shankEndX,
      runoutStartX,
      boltTipX,
      stackEndX,
      nutEndX,
      shearX,
    };
  }, [res]);

  const statusTone =
    res.overallStatus === 'optimal'
      ? 'border-emerald-300 bg-emerald-50 text-emerald-950'
      : res.overallStatus === 'caution'
        ? 'border-amber-300 bg-amber-50 text-amber-950'
        : 'border-red-300 bg-red-50 text-red-950';

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      {/* Left Configurator */}
      <aside className="lg:col-span-4 xl:col-span-3 space-y-4">
        <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900 flex items-center gap-1.5">
              <Wrench className="w-4 h-4 text-blue-600" />
              Bolt Grip &amp; Shear Setup
            </h2>
            <button
              type="button"
              onClick={() => setInput(createDefaultBoltGripInput())}
              className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 hover:text-slate-800 cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              Reset
            </button>
          </div>

          {/* Standard */}
          <div>
            <span className="block text-[11px] font-medium text-slate-600 mb-1">
              Bolt Thread Standard
            </span>
            <div className="grid grid-cols-3 gap-1 bg-slate-100 p-1 rounded border border-slate-200">
              {(
                [
                  { id: 'iso-4014', label: 'ISO Metric' },
                  { id: 'asme-b1821', label: 'SAE Inch' },
                  { id: 'an-grip', label: 'AN Grip' },
                ] as const
              ).map((std) => (
                <button
                  key={std.id}
                  type="button"
                  onClick={() => handleStandardSwitch(std.id)}
                  className={`py-1 text-[11px] font-semibold rounded cursor-pointer ${
                    input.standard === std.id
                      ? 'bg-white text-blue-700 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {std.label}
                </button>
              ))}
            </div>
          </div>

          {/* Diameter & Grade */}
          <div className="space-y-2.5">
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                Fastener Size &amp; Pitch
              </label>
              <select
                value={input.sizeId}
                onChange={(e) => setInput({ ...input, sizeId: e.target.value })}
                className="w-full px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-300 rounded-md text-slate-900"
              >
                {sizesForStd.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                Property Class / Tensile Grade
              </label>
              <select
                value={input.boltGradeUtsMpa}
                onChange={(e) =>
                  setInput({ ...input, boltGradeUtsMpa: Number(e.target.value) })
                }
                className="w-full px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-300 rounded-md text-slate-900"
              >
                {GRADE_OPTIONS[input.standard].map((g) => (
                  <option key={g.label} value={g.utsMpa}>
                    {g.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Bolt Length + Full Thread toggle */}
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                Under-Head Length ({unit})
              </label>
              <input
                type="number"
                step={unit === 'in' ? '0.0625' : '1'}
                min={unit === 'in' ? 0.5 : 12}
                value={toDisp(input.boltLengthMm)}
                onChange={(e) => {
                  const v = parseFloat(e.target.value);
                  if (!Number.isNaN(v) && v > 0)
                    setInput({ ...input, boltLengthMm: fromDisp(v) });
                }}
                className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums border border-slate-300 rounded-md"
              />
            </div>

            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                Clamped Stack ({unit})
              </label>
              <input
                type="number"
                step={unit === 'in' ? '0.05' : '0.5'}
                min={unit === 'in' ? 0.1 : 2}
                value={toDisp(input.clampedStackMm)}
                onChange={(e) => {
                  const v = parseFloat(e.target.value);
                  if (!Number.isNaN(v) && v > 0)
                    setInput({ ...input, clampedStackMm: fromDisp(v) });
                }}
                className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums border border-slate-300 rounded-md"
              />
            </div>
          </div>

          <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={input.fullThread}
              onChange={(e) => setInput({ ...input, fullThread: e.target.checked })}
              className="rounded border-slate-300 text-blue-600"
            />
            Full-thread setscrew (DIN 933 / ISO 4017, no grip shank)
          </label>

          {/* Washers & Nut / Blind hole */}
          <div className="grid grid-cols-2 gap-2.5 pt-2 border-t border-slate-100">
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                Nut / Joint Type
              </label>
              <select
                value={input.nutStyle}
                onChange={(e) =>
                  setInput({ ...input, nutStyle: e.target.value as BoltNutStyle })
                }
                className="w-full px-2 py-1.5 text-xs bg-slate-50 border border-slate-300 rounded-md"
              >
                <option value="nyloc">Nyloc Locknut (DIN 985)</option>
                <option value="standard-hex">Standard Hex (ISO 4032)</option>
                <option value="jam">Half / Jam Nut</option>
                <option value="tapped-blind">Blind Tapped Hole</option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                Hardened Washers
              </label>
              <select
                value={input.washerCount}
                onChange={(e) =>
                  setInput({ ...input, washerCount: Number(e.target.value) })
                }
                className="w-full px-2 py-1.5 text-xs bg-slate-50 border border-slate-300 rounded-md"
              >
                <option value={0}>0 Washers</option>
                <option value={1}>1 Washer (nut/head)</option>
                <option value={2}>2 Washers (both faces)</option>
                <option value={3}>3 Washers (extra pack)</option>
              </select>
            </div>
          </div>

          {input.nutStyle === 'tapped-blind' && (
            <div className="grid grid-cols-2 gap-2.5 bg-slate-50 p-2.5 rounded border border-slate-200">
              <div className="col-span-2">
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  Parent Block Material
                </label>
                <select
                  value={input.parentMaterial}
                  onChange={(e) =>
                    setInput({
                      ...input,
                      parentMaterial: e.target.value as TappedParentMaterial,
                    })
                  }
                  className="w-full px-2 py-1.5 text-xs bg-white border border-slate-300 rounded-md"
                >
                  {(Object.keys(PARENT_MATERIAL_SPECS) as TappedParentMaterial[]).map((k) => (
                    <option key={k} value={k}>
                      {PARENT_MATERIAL_SPECS[k].label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="col-span-2">
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  Available Tapped Hole Depth ({unit})
                </label>
                <input
                  type="number"
                  step={unit === 'in' ? '0.05' : '1'}
                  min={unit === 'in' ? 0.2 : 5}
                  value={toDisp(input.blindHoleMaxDepthMm)}
                  onChange={(e) => {
                    const v = parseFloat(e.target.value);
                    if (!Number.isNaN(v) && v > 0)
                      setInput({ ...input, blindHoleMaxDepthMm: fromDisp(v) });
                  }}
                  className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums bg-white border border-slate-300 rounded-md"
                />
              </div>
            </div>
          )}

          {/* Shear Plane Depth & Count */}
          <div className="grid grid-cols-2 gap-2.5 pt-2 border-t border-slate-100">
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                Deepest Shear Plane ({unit})
              </label>
              <input
                type="number"
                step={unit === 'in' ? '0.05' : '0.5'}
                min={0}
                value={toDisp(input.shearPlaneDepthMm)}
                onChange={(e) => {
                  const v = parseFloat(e.target.value);
                  if (!Number.isNaN(v) && v >= 0)
                    setInput({ ...input, shearPlaneDepthMm: fromDisp(v) });
                }}
                className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums border border-slate-300 rounded-md"
              />
            </div>

            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                Shear Planes
              </label>
              <select
                value={input.shearPlaneCount}
                onChange={(e) =>
                  setInput({
                    ...input,
                    shearPlaneCount: Number(e.target.value) as 1 | 2,
                  })
                }
                className="w-full px-2 py-1.5 text-xs bg-slate-50 border border-slate-300 rounded-md"
              >
                <option value={1}>1 (Single Lap Shear)</option>
                <option value={2}>2 (Double-Shear Clevis)</option>
              </select>
            </div>
          </div>
        </div>
      </aside>

      {/* Right Analytical & Visual Panel */}
      <div className="lg:col-span-8 xl:col-span-9 space-y-5">
        {/* Status Banner */}
        <div className={`border rounded-lg p-3.5 flex items-start gap-3 ${statusTone}`}>
          {res.overallStatus === 'optimal' ? (
            <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
          ) : (
            <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
          )}
          <div className="space-y-1 text-xs">
            <div className="font-semibold">
              {res.overallStatus === 'optimal'
                ? 'Joint Grip, Shear Plane & Thread Engagement Verified'
                : res.overallStatus === 'caution'
                  ? 'Joint Audit Caution — Check Shear Plane or Stickout'
                  : 'Joint Assembly Fails Inspection — Adjust Bolt Length or Stack'}
            </div>
            {res.warnings.length > 0 ? (
              <ul className="list-disc pl-4 space-y-0.5">
                {res.warnings.map((w, i) => (
                  <li key={i}>{w}</li>
                ))}
              </ul>
            ) : (
              <p>
                Unthreaded shank ({fmtL(res.unthreadedShankMm)}) keeps threads clear of the shear plane and leaves +{fmtL(res.protrusionPastNutMm)} ({res.protrusionThreads.toFixed(1)} threads) protruding cleanly past the nut.
              </p>
            )}
          </div>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
          <div className="bg-white border border-slate-200 rounded-lg p-3.5">
            <div className="text-[11px] text-slate-500">Unthreaded Grip Shank</div>
            <div className="text-2xl font-mono font-bold tabular-nums text-blue-700 mt-1">
              {fmtL(res.unthreadedShankMm)}
            </div>
            <div className="text-[11px] font-mono text-slate-500 mt-0.5">
              Thread b = {fmtL(res.threadLengthMm)} · Runout {fmtL(res.threadRunoutMm)}
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-3.5">
            <div className="text-[11px] text-slate-500">Shear Plane Condition</div>
            <div
              className={`text-lg font-mono font-bold tabular-nums mt-1.5 ${
                res.shearPlaneStatus === 'unthreaded-shank'
                  ? 'text-emerald-700'
                  : res.shearPlaneStatus === 'in-runout'
                    ? 'text-amber-700'
                    : 'text-red-700'
              }`}
            >
              {res.shearPlaneStatus === 'unthreaded-shank'
                ? 'PURE SHANK'
                : res.shearPlaneStatus === 'in-runout'
                  ? 'IN RUNOUT'
                  : 'THREADS IN SHEAR'}
            </div>
            <div className="text-[11px] font-mono text-slate-500 mt-0.5">
              Cap: {res.effectiveShearCapacityKn.toFixed(1)} kN ({input.shearPlaneCount}×)
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-3.5">
            <div className="text-[11px] text-slate-500">
              {input.nutStyle === 'tapped-blind' ? 'Tapped Engagement' : 'Nut Stickout'}
            </div>
            <div className="text-2xl font-mono font-bold tabular-nums text-slate-900 mt-1">
              {input.nutStyle === 'tapped-blind'
                ? fmtL(res.tappedEngagementMm)
                : `${res.protrusionPastNutMm >= 0 ? '+' : ''}${fmtL(res.protrusionPastNutMm)}`}
            </div>
            <div className="text-[11px] font-mono text-slate-500 mt-0.5">
              {input.nutStyle === 'tapped-blind'
                ? `Min rec: ${fmtL(res.minRecommendedEngagementMm)} · Bal: ${fmtL(res.balancedStripLengthMm)}`
                : `${res.protrusionThreads.toFixed(1)} pitches past ${res.nutHeightMm.toFixed(1)} mm nut`}
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-3.5">
            <div className="text-[11px] text-slate-500">Tensile vs Strip Governing</div>
            <div className="text-lg font-mono font-bold tabular-nums text-slate-900 mt-1.5">
              {res.governsFailure === 'bolt-tensile'
                ? 'Bolt Tensile'
                : res.governsFailure === 'parent-thread-strip'
                  ? 'Parent Strips First'
                  : 'Bolt Threads Strip'}
            </div>
            <div className="text-[11px] font-mono text-slate-500 mt-0.5">
              Strip {res.parentStripCapacityKn.toFixed(1)} vs Bolt {res.boltTensileBreakKn.toFixed(1)} kN
            </div>
          </div>
        </div>

        {/* Live Section Drawing */}
        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between text-xs font-semibold text-slate-900">
            <span>Cross-Section Stack, Grip Shank &amp; Shear-Plane Alignment</span>
            <span className="font-mono text-[11px] text-slate-500">
              {res.size.label} × {fmtL(res.boltLengthMm)}
            </span>
          </div>
          <div className="p-3 bg-white">
            <svg viewBox="0 0 700 225" className="w-full h-auto block" role="img" aria-label="Bolt grip and shear plane alignment diagram">
              <rect width="700" height="225" fill="#ffffff" />
              {/* Clamped stack block */}
              <rect
                x={svgGeom.xHeadRight}
                y={svgGeom.cy - svgGeom.shankH * 1.45}
                width={Math.max(4, svgGeom.stackEndX - svgGeom.xHeadRight)}
                height={svgGeom.shankH * 2.9}
                fill="#e2e8f0"
                stroke="#64748b"
                strokeWidth="1.2"
              />
              {/* Nut or blind tapped block */}
              {input.nutStyle !== 'tapped-blind' ? (
                <rect
                  x={svgGeom.stackEndX}
                  y={svgGeom.cy - svgGeom.headH / 2}
                  width={Math.max(6, svgGeom.nutEndX - svgGeom.stackEndX)}
                  height={svgGeom.headH}
                  fill="#94a3b8"
                  stroke="#334155"
                  strokeWidth="1.4"
                />
              ) : (
                <rect
                  x={svgGeom.stackEndX}
                  y={svgGeom.cy - svgGeom.shankH * 1.5}
                  width={Math.max(12, input.blindHoleMaxDepthMm * svgGeom.scale)}
                  height={svgGeom.shankH * 3.0}
                  fill="#cbd5e1"
                  stroke="#475569"
                  strokeWidth="1.4"
                  strokeDasharray="4 2"
                />
              )}
              {/* Bolt head */}
              <rect
                x={svgGeom.xHeadRight - svgGeom.headW}
                y={svgGeom.cy - svgGeom.headH / 2}
                width={svgGeom.headW}
                height={svgGeom.headH}
                fill="#3b82f6"
                stroke="#1d4ed8"
                strokeWidth="1.5"
              />
              {/* Unthreaded shank */}
              <rect
                x={svgGeom.xHeadRight}
                y={svgGeom.cy - svgGeom.shankH / 2}
                width={Math.max(0, svgGeom.shankEndX - svgGeom.xHeadRight)}
                height={svgGeom.shankH}
                fill="#60a5fa"
                stroke="#1d4ed8"
                strokeWidth="1.3"
              />
              {/* Threaded portion */}
              <rect
                x={svgGeom.shankEndX}
                y={svgGeom.cy - svgGeom.shankH / 2}
                width={Math.max(4, svgGeom.boltTipX - svgGeom.shankEndX)}
                height={svgGeom.shankH}
                fill="#bfdbfe"
                stroke="#1d4ed8"
                strokeWidth="1.3"
              />
              {/* Runout zone marker */}
              {!input.fullThread && res.unthreadedShankMm > 0 && (
                <rect
                  x={svgGeom.runoutStartX}
                  y={svgGeom.cy - svgGeom.shankH / 2}
                  width={Math.max(2, svgGeom.shankEndX - svgGeom.runoutStartX)}
                  height={svgGeom.shankH}
                  fill="#f59e0b"
                  fillOpacity="0.65"
                />
              )}
              {/* Shear plane vertical dashed red line */}
              <line
                x1={svgGeom.shearX}
                y1={36}
                x2={svgGeom.shearX}
                y2={188}
                stroke={res.shearPlaneStatus === 'unthreaded-shank' ? '#059669' : '#dc2626'}
                strokeWidth="2"
                strokeDasharray="5 3"
              />
              <text
                x={svgGeom.shearX}
                y={28}
                textAnchor="middle"
                fontSize="10"
                fontFamily="monospace"
                fontWeight="700"
                fill={res.shearPlaneStatus === 'unthreaded-shank' ? '#059669' : '#dc2626'}
              >
                SHEAR PLANE ({fmtL(res.shearPlaneDepthFromHeadMm)})
              </text>
              {/* Dimension labels */}
              <text x={(svgGeom.xHeadRight + svgGeom.stackEndX) / 2} y={205} textAnchor="middle" fontSize="10" fontFamily="monospace" fill="#334155">
                Grip + Washers: {fmtL(res.gripTotalWithWashersMm)}
              </text>
              <text x={svgGeom.boltTipX + 8} y={svgGeom.cy + 4} fontSize="10" fontFamily="monospace" fontWeight="700" fill="#1e40af">
                L={fmtL(res.boltLengthMm)}
              </text>
            </svg>
          </div>
        </div>

        {/* Standard Candidate Bolt Length Matrix */}
        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-900">
            Standard Off-The-Shelf Bolt Length Comparison (Click Row to Apply)
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/50 text-slate-600">
                  <th className="py-2 px-3">Length L</th>
                  <th className="py-2 px-3">Shank</th>
                  <th className="py-2 px-3">Thread b</th>
                  <th className="py-2 px-3">Shear Margin</th>
                  <th className="py-2 px-3">Stickout / Eng.</th>
                  <th className="py-2 px-3">Audit Verdict</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-mono tabular-nums">
                {res.recommendedLengths.map((cand) => {
                  const isCur = Math.abs(cand.boltLengthMm - input.boltLengthMm) < 0.3;
                  return (
                    <tr
                      key={cand.boltLengthMm}
                      onClick={() => setInput({ ...input, boltLengthMm: cand.boltLengthMm })}
                      className={`cursor-pointer transition-colors ${
                        isCur ? 'bg-blue-50' : 'hover:bg-slate-50'
                      }`}
                    >
                      <td className="py-2 px-3 font-bold text-slate-900">
                        {fmtL(cand.boltLengthMm)}
                      </td>
                      <td className="py-2 px-3">{fmtL(cand.unthreadedShankMm)}</td>
                      <td className="py-2 px-3">{fmtL(cand.threadLengthMm)}</td>
                      <td
                        className={`py-2 px-3 ${
                          cand.shankClearancePastShearMm >= 0 ? 'text-emerald-700' : 'text-amber-700'
                        }`}
                      >
                        {cand.shankClearancePastShearMm >= 0 ? '+' : ''}
                        {fmtL(cand.shankClearancePastShearMm)}
                      </td>
                      <td className="py-2 px-3">
                        {input.nutStyle === 'tapped-blind'
                          ? fmtL(cand.boltLengthMm - res.gripTotalWithWashersMm)
                          : `${cand.protrusionPastNutMm >= 0 ? '+' : ''}${fmtL(cand.protrusionPastNutMm)}`}
                      </td>
                      <td
                        className={`py-2 px-3 font-sans font-medium ${
                          cand.status === 'optimal'
                            ? 'text-emerald-700'
                            : cand.status === 'caution'
                              ? 'text-amber-700'
                              : 'text-red-600'
                        }`}
                      >
                        {cand.note}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        <EquationsVerifierDrawer
          title="Verified Bolt Grip, Shear & Stripping Equations"
          subtitle="ISO 4014 / ASME B18.2.1 thread lengths & BS 3580 thread shear mechanics"
          equations={res.equations}
        />
      </div>
    </div>
  );
};
