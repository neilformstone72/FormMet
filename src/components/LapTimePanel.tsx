import React, { useMemo, useState } from 'react';
import { Flag, Plus, RotateCcw, Trash2 } from 'lucide-react';
import type { UnitSystem } from '../types/engineering';
import {
  formatLapTime,
  simulateLapTime,
  TRACK_PRESETS,
  type LapSimResult,
  type LapTracePoint,
  type TrackConfig,
  type TrackSegment,
} from '../utils/lapTimeSimMath';
import type { PerformanceSimInput } from '../utils/performanceSimMath';

interface LapTimePanelProps {
  unit: UnitSystem;
  inputA: PerformanceSimInput;
  inputB?: PerformanceSimInput | null;
  setupALabel: string;
  setupBLabel: string;
  activeTrack: TrackConfig;
  onTrackChange: (next: TrackConfig) => void;
  onLapResultsChange?: (lapA: LapSimResult, lapB: LapSimResult | null) => void;
}

export const LapTimePanel: React.FC<LapTimePanelProps> = ({
  unit,
  inputA,
  inputB,
  setupALabel,
  setupBLabel,
  activeTrack,
  onTrackChange,
  onLapResultsChange,
}) => {
  const [hoverDistIdx, setHoverDistIdx] = useState<number | null>(null);
  const [showEditor, setShowEditor] = useState(false);

  const isImperial = unit === 'in';
  const spdLabel = isImperial ? 'mph' : 'km/h';

  const lapA = useMemo(() => simulateLapTime(inputA, activeTrack), [inputA, activeTrack]);
  const lapB = useMemo(
    () => (inputB ? simulateLapTime(inputB, activeTrack) : null),
    [inputB, activeTrack]
  );

  React.useEffect(() => {
    onLapResultsChange?.(lapA, lapB);
  }, [lapA, lapB, onLapResultsChange]);

  const handleSelectPreset = (presetId: string) => {
    const preset = TRACK_PRESETS.find((t) => t.id === presetId);
    if (!preset) return;
    onTrackChange({
      ...preset,
      segments: preset.segments.map((s) => ({ ...s })),
    });
  };

  const updateSegment = (idx: number, patch: Partial<TrackSegment>) => {
    const nextSegs = activeTrack.segments.map((s, i) => (i === idx ? { ...s, ...patch } : s));
    onTrackChange({ ...activeTrack, segments: nextSegs });
  };

  const addSegment = (kind: 'straight' | 'corner') => {
    const id = `seg-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    const nextSeg: TrackSegment =
      kind === 'straight'
        ? { id, name: `Straight ${activeTrack.segments.length + 1}`, kind: 'straight', lengthM: 220, gradePct: 0 }
        : {
            id,
            name: `Corner ${activeTrack.segments.length + 1}`,
            kind: 'corner',
            lengthM: 120,
            radiusM: 45,
            gradePct: 0,
          };
    onTrackChange({ ...activeTrack, segments: [...activeTrack.segments, nextSeg] });
  };

  const removeSegment = (idx: number) => {
    if (activeTrack.segments.length <= 2) return;
    onTrackChange({
      ...activeTrack,
      segments: activeTrack.segments.filter((_, i) => i !== idx),
    });
  };

  // Telemetry Speed vs Distance SVG geometry
  const chart = useMemo(() => {
    const W = 760;
    const H = 250;
    const padL = 48;
    const padR = 24;
    const padT = 18;
    const padB = 34;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;

    const maxDist = Math.max(100, lapA.totalDistanceM);
    const maxSpd = Math.max(
      isImperial ? 100 : 160,
      Math.ceil(
        Math.max(
          isImperial ? lapA.maxSpeedMph : lapA.maxSpeedKmh,
          lapB ? (isImperial ? lapB.maxSpeedMph : lapB.maxSpeedKmh) : 0
        ) / 20
      ) * 20
    );

    const xOf = (d: number) => padL + (Math.min(maxDist, Math.max(0, d)) / maxDist) * plotW;
    const yOf = (s: number) => padT + plotH - (Math.min(maxSpd, Math.max(0, s)) / maxSpd) * plotH;

    const polyA = lapA.trace
      .map((p) => `${xOf(p.distanceM).toFixed(1)},${yOf(isImperial ? p.speedMph : p.speedKmh).toFixed(1)}`)
      .join(' ');
    const polyB = lapB
      ? lapB.trace
          .map((p) => `${xOf(p.distanceM).toFixed(1)},${yOf(isImperial ? p.speedMph : p.speedKmh).toFixed(1)}`)
          .join(' ')
      : '';

    // Corner shading bands
    const cornerBands: Array<{ x1: number; x2: number; label: string }> = [];
    let curD = 0;
    for (const seg of activeTrack.segments) {
      if (seg.kind === 'corner') {
        cornerBands.push({ x1: xOf(curD), x2: xOf(curD + seg.lengthM), label: seg.name });
      }
      curD += seg.lengthM;
    }

    return { W, H, padL, padR, padT, padB, plotW, plotH, maxDist, maxSpd, xOf, yOf, polyA, polyB, cornerBands };
  }, [lapA, lapB, activeTrack.segments, isImperial]);

  const hoveredPt: LapTracePoint | null =
    hoverDistIdx !== null && lapA.trace[hoverDistIdx] ? lapA.trace[hoverDistIdx] : null;

  const deltaSec = lapB ? lapB.totalLapTimeSec - lapA.totalLapTimeSec : null;

  return (
    <div className="space-y-5">
      {/* Track Selector & Mode Strip */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 flex-wrap">
            <Flag className="w-4 h-4 text-blue-600" />
            <select
              value={activeTrack.id}
              onChange={(e) => handleSelectPreset(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              {TRACK_PRESETS.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>

            <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5 text-[11px] font-semibold">
              <button
                type="button"
                onClick={() => onTrackChange({ ...activeTrack, isClosedCircuit: true })}
                className={`px-2 py-0.5 rounded ${
                  activeTrack.isClosedCircuit ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                }`}
              >
                Flying Lap (Circuit)
              </button>
              <button
                type="button"
                onClick={() => onTrackChange({ ...activeTrack, isClosedCircuit: false })}
                className={`px-2 py-0.5 rounded ${
                  !activeTrack.isClosedCircuit ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                }`}
              >
                Standing Start (Sprint)
              </button>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowEditor((v) => !v)}
              className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-700"
            >
              {showEditor ? 'Hide Segment Builder' : 'Edit Track Segments'}
            </button>
            <button
              type="button"
              onClick={() => handleSelectPreset(activeTrack.id)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-600"
              title="Reset track segments to preset"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <p className="text-[11px] text-slate-500">{activeTrack.officialLengthNote}</p>

        {/* Lap Summary KPI Row */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
          <div className="rounded-lg bg-slate-900 text-white p-3">
            <div className="text-[10.5px] uppercase tracking-wider text-slate-300 font-semibold">
              Estimated Lap ({setupALabel})
            </div>
            <div className="mt-0.5 text-2xl font-bold tabular-nums">
              {formatLapTime(lapA.totalLapTimeSec)}
            </div>
            {lapB && deltaSec !== null ? (
              <div className="mt-1 text-[11px] tabular-nums flex items-center justify-between">
                <span className="text-violet-300">
                  {setupBLabel}: {formatLapTime(lapB.totalLapTimeSec)}
                </span>
                <span
                  className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                    deltaSec < -0.02
                      ? 'bg-emerald-500/20 text-emerald-300'
                      : deltaSec > 0.02
                      ? 'bg-amber-500/20 text-amber-300'
                      : 'bg-slate-700 text-slate-200'
                  }`}
                >
                  {deltaSec >= 0 ? '+' : ''}
                  {deltaSec.toFixed(2)} s
                </span>
              </div>
            ) : (
              <div className="mt-1 text-[11px] text-slate-400 tabular-nums">
                {lapA.totalDistanceM.toLocaleString()} m ({(lapA.totalDistanceM / 1609.344).toFixed(2)} mi)
              </div>
            )}
          </div>

          <div className="rounded-lg bg-slate-50 border border-slate-200 p-3 tabular-nums">
            <div className="text-[10.5px] uppercase tracking-wider text-slate-500 font-semibold">
              Average Speed
            </div>
            <div className="mt-0.5 text-xl font-bold text-slate-900">
              {(isImperial ? lapA.avgSpeedMph : lapA.avgSpeedKmh).toFixed(1)} {spdLabel}
            </div>
            <div className="mt-1 text-[11px] text-slate-500">
              {isImperial ? `${lapA.avgSpeedKmh.toFixed(1)} km/h` : `${lapA.avgSpeedMph.toFixed(1)} mph`}
            </div>
          </div>

          <div className="rounded-lg bg-slate-50 border border-slate-200 p-3 tabular-nums">
            <div className="text-[10.5px] uppercase tracking-wider text-slate-500 font-semibold">
              Max / Min Speed
            </div>
            <div className="mt-0.5 text-xl font-bold text-slate-900">
              {(isImperial ? lapA.maxSpeedMph : lapA.maxSpeedKmh).toFixed(0)} /{' '}
              {(isImperial ? lapA.minSpeedMph : lapA.minSpeedKmh).toFixed(0)} {spdLabel}
            </div>
            <div className="mt-1 text-[11px] text-slate-500">
              Top straight vs slowest apex
            </div>
          </div>

          <div className="rounded-lg bg-slate-50 border border-slate-200 p-3 tabular-nums">
            <div className="text-[10.5px] uppercase tracking-wider text-slate-500 font-semibold">
              Duty Cycle Split
            </div>
            <div className="mt-1 text-xs font-bold text-slate-900 space-y-0.5">
              <div className="flex justify-between">
                <span className="text-emerald-700">Full Throttle</span>
                <span>{lapA.pctFullThrottle.toFixed(0)}%</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sky-700">Corner Limited</span>
                <span>{lapA.pctCornerLimited.toFixed(0)}%</span>
              </div>
              <div className="flex justify-between">
                <span className="text-rose-700">Braking</span>
                <span>{lapA.pctBraking.toFixed(0)}%</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Telemetry Chart: Speed vs Distance */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
          <div>
            <h2 className="text-sm font-bold text-slate-900">
              Simulated Speed Trace vs. Track Distance (QSS Backward-Forward Solver)
            </h2>
            <p className="text-xs text-slate-500">
              Shaded bands mark corner segments; integrates traction-limited exit, upshift cuts, apex G &amp; brake-bias stopping
            </p>
          </div>
          <div className="flex items-center gap-3 text-[11px] font-medium text-slate-600">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-0.5 bg-blue-600 inline-block" /> {setupALabel}
            </span>
            {lapB && (
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-0.5 border-t-2 border-dashed border-violet-600 inline-block" /> {setupBLabel}
              </span>
            )}
          </div>
        </div>

        <div className="mb-2 min-h-[26px] rounded-lg bg-slate-50 border border-slate-200 px-3 py-1 flex flex-wrap items-center justify-between gap-2 text-xs tabular-nums">
          {hoveredPt ? (
            <>
              <div className="flex items-center gap-3 flex-wrap">
                <span className="font-bold text-slate-900">{hoveredPt.segmentName}</span>
                <span className="text-slate-500">{hoveredPt.distanceM} m</span>
                <span className="text-blue-700 font-semibold">
                  {(isImperial ? hoveredPt.speedMph : hoveredPt.speedKmh).toFixed(1)} {spdLabel}
                </span>
                <span className="text-slate-600">Gear {hoveredPt.gear}</span>
                <span className="text-teal-700">Lat: {hoveredPt.latG.toFixed(2)} G</span>
                <span className="text-emerald-700">
                  Long: {hoveredPt.longG >= 0 ? '+' : ''}
                  {hoveredPt.longG.toFixed(2)} G
                </span>
              </div>
              <span className="px-1.5 py-0.5 rounded bg-slate-200 text-slate-700 text-[10px] font-bold uppercase">
                {hoveredPt.mode}
              </span>
            </>
          ) : (
            <span className="text-slate-500">
              Hover telemetry trace to inspect speed, gear, lateral G, and braking zones at every meter
            </span>
          )}
        </div>

        <div className="w-full overflow-x-auto">
          <svg
            viewBox={`0 0 ${chart.W} ${chart.H}`}
            className="w-full h-auto min-w-[540px] select-none"
            onMouseLeave={() => setHoverDistIdx(null)}
            onMouseMove={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              const relX = ((e.clientX - rect.left) / rect.width) * chart.W;
              const dHover = ((relX - chart.padL) / chart.plotW) * chart.maxDist;
              if (dHover < 0 || dHover > chart.maxDist) {
                setHoverDistIdx(null);
                return;
              }
              let best = 0;
              let bestDiff = Infinity;
              for (let i = 0; i < lapA.trace.length; i++) {
                const diff = Math.abs(lapA.trace[i].distanceM - dHover);
                if (diff < bestDiff) {
                  bestDiff = diff;
                  best = i;
                }
              }
              setHoverDistIdx(best);
            }}
          >
            {/* Corner bands */}
            {chart.cornerBands.map((b, i) => (
              <rect
                key={i}
                x={b.x1}
                y={chart.padT}
                width={Math.max(2, b.x2 - b.x1)}
                height={chart.plotH}
                fill="#e0f2fe"
                opacity={0.55}
              />
            ))}

            {/* Horizontal grid */}
            {[0, 0.25, 0.5, 0.75, 1].map((f) => {
              const y = chart.padT + chart.plotH * (1 - f);
              const val = chart.maxSpd * f;
              return (
                <g key={f}>
                  <line
                    x1={chart.padL}
                    y1={y}
                    x2={chart.W - chart.padR}
                    y2={y}
                    stroke="#e2e8f0"
                    strokeWidth="1"
                  />
                  <text
                    x={chart.padL - 8}
                    y={y + 3.5}
                    textAnchor="end"
                    className="fill-slate-500 text-[10px] tabular-nums"
                  >
                    {Math.round(val)}
                  </text>
                </g>
              );
            })}

            {/* Distance ticks */}
            {[0, 0.2, 0.4, 0.6, 0.8, 1].map((f) => {
              const d = chart.maxDist * f;
              const x = chart.xOf(d);
              return (
                <text
                  key={f}
                  x={x}
                  y={chart.H - 10}
                  textAnchor="middle"
                  className="fill-slate-500 text-[10px] tabular-nums"
                >
                  {Math.round(d)} m
                </text>
              );
            })}

            {/* Setup B dashed purple trace */}
            {lapB && chart.polyB && (
              <polyline
                fill="none"
                stroke="#7c3aed"
                strokeWidth="2"
                strokeDasharray="5 3"
                strokeLinejoin="round"
                points={chart.polyB}
              />
            )}

            {/* Setup A primary blue trace */}
            <polyline
              fill="none"
              stroke="#2563eb"
              strokeWidth="2.4"
              strokeLinejoin="round"
              points={chart.polyA}
            />

            {hoveredPt && (
              <g>
                <line
                  x1={chart.xOf(hoveredPt.distanceM)}
                  y1={chart.padT}
                  x2={chart.xOf(hoveredPt.distanceM)}
                  y2={chart.padT + chart.plotH}
                  stroke="#334155"
                  strokeWidth="1"
                  strokeDasharray="3 2"
                />
                <circle
                  cx={chart.xOf(hoveredPt.distanceM)}
                  cy={chart.yOf(isImperial ? hoveredPt.speedMph : hoveredPt.speedKmh)}
                  r={4.5}
                  fill="#2563eb"
                  stroke="#ffffff"
                  strokeWidth="1.5"
                />
              </g>
            )}

            <text x={chart.padL} y={11} className="fill-blue-700 text-[10px] font-semibold">
              Speed ({spdLabel})
            </text>
          </svg>
        </div>
      </div>

      {/* Editable Segment Builder */}
      {showEditor && (
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-slate-900">
              Custom Track Segment Builder ({activeTrack.segments.length} segments · {lapA.totalDistanceM} m total)
            </h3>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => addSegment('straight')}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-800"
              >
                <Plus className="w-3.5 h-3.5" /> Add Straight
              </button>
              <button
                type="button"
                onClick={() => addSegment('corner')}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-50 hover:bg-blue-100 text-xs font-semibold text-blue-700"
              >
                <Plus className="w-3.5 h-3.5" /> Add Corner
              </button>
            </div>
          </div>

          <div className="overflow-x-auto max-h-[300px]">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 text-[10.5px] uppercase text-slate-500 border-b border-slate-200 sticky top-0">
                <tr>
                  <th className="py-2 px-2">Name</th>
                  <th className="py-2 px-2">Type</th>
                  <th className="py-2 px-2 text-right">Length (m)</th>
                  <th className="py-2 px-2 text-right">Radius (m)</th>
                  <th className="py-2 px-2 text-right">Grade (%)</th>
                  <th className="py-2 px-2 text-right"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {activeTrack.segments.map((seg, idx) => (
                  <tr key={seg.id}>
                    <td className="py-1.5 px-2">
                      <input
                        type="text"
                        value={seg.name}
                        onChange={(e) => updateSegment(idx, { name: e.target.value })}
                        className="w-40 rounded border border-slate-300 px-2 py-1 text-xs"
                      />
                    </td>
                    <td className="py-1.5 px-2">
                      <select
                        value={seg.kind}
                        onChange={(e) => {
                          const kind = e.target.value as 'straight' | 'corner';
                          updateSegment(idx, {
                            kind,
                            radiusM: kind === 'corner' ? seg.radiusM ?? 45 : undefined,
                          });
                        }}
                        className="rounded border border-slate-300 bg-white px-2 py-1 text-xs"
                      >
                        <option value="straight">Straight</option>
                        <option value="corner">Corner</option>
                      </select>
                    </td>
                    <td className="py-1.5 px-2 text-right">
                      <input
                        type="number"
                        min={10}
                        max={2500}
                        step={5}
                        value={seg.lengthM}
                        onChange={(e) =>
                          updateSegment(idx, { lengthM: Math.max(10, Number(e.target.value) || 10) })
                        }
                        className="w-20 rounded border border-slate-300 px-2 py-1 text-xs text-right tabular-nums"
                      />
                    </td>
                    <td className="py-1.5 px-2 text-right">
                      {seg.kind === 'corner' ? (
                        <input
                          type="number"
                          min={8}
                          max={600}
                          step={2}
                          value={seg.radiusM ?? 45}
                          onChange={(e) =>
                            updateSegment(idx, { radiusM: Math.max(8, Number(e.target.value) || 45) })
                          }
                          className="w-20 rounded border border-slate-300 px-2 py-1 text-xs text-right tabular-nums"
                        />
                      ) : (
                        <span className="text-slate-400">∞</span>
                      )}
                    </td>
                    <td className="py-1.5 px-2 text-right">
                      <input
                        type="number"
                        min={-15}
                        max={15}
                        step={1}
                        value={seg.gradePct ?? 0}
                        onChange={(e) => updateSegment(idx, { gradePct: Number(e.target.value) || 0 })}
                        className="w-16 rounded border border-slate-300 px-2 py-1 text-xs text-right tabular-nums"
                      />
                    </td>
                    <td className="py-1.5 px-2 text-right">
                      <button
                        type="button"
                        onClick={() => removeSegment(idx)}
                        disabled={activeTrack.segments.length <= 2}
                        className="p-1 text-slate-400 hover:text-red-600 disabled:opacity-30"
                        title="Remove segment"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Sector & Corner-by-Corner Splits Table */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-2xs">
        <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-900">
            Sector &amp; Corner-by-Corner Split Table ({setupALabel})
          </h2>
          <span className="text-[11px] text-slate-500">
            Approximate QSS calculated figures
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 text-[10.5px] uppercase tracking-wider text-slate-500 border-b border-slate-200">
              <tr>
                <th className="py-2 px-3">Segment</th>
                <th className="py-2 px-2 text-right">Len / Rad</th>
                <th className="py-2 px-2 text-right">Min Speed</th>
                <th className="py-2 px-2 text-right">Max Speed</th>
                <th className="py-2 px-2 text-right">Peak Lat G</th>
                <th className="py-2 px-3 text-right">Time</th>
                {lapB && <th className="py-2 px-3 text-right">B − A</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 tabular-nums">
              {lapA.segmentSummaries.map((seg, idx) => {
                const segB = lapB?.segmentSummaries[idx];
                const dtB = segB ? segB.timeSec - seg.timeSec : null;
                return (
                  <tr key={seg.id} className="hover:bg-slate-50/70">
                    <td className="py-1.5 px-3 font-medium text-slate-900">
                      <span
                        className={`inline-block w-1.5 h-1.5 rounded-full mr-2 ${
                          seg.kind === 'corner' ? 'bg-sky-500' : 'bg-slate-400'
                        }`}
                      />
                      {seg.name}
                    </td>
                    <td className="py-1.5 px-2 text-right text-slate-600">
                      {seg.lengthM} m{seg.radiusM ? ` · R${seg.radiusM}m` : ''}
                    </td>
                    <td className="py-1.5 px-2 text-right text-slate-700">
                      {(isImperial ? seg.minSpeedMph : seg.minSpeedKmh).toFixed(1)} {spdLabel}
                    </td>
                    <td className="py-1.5 px-2 text-right font-semibold text-slate-900">
                      {(isImperial ? seg.maxSpeedMph : seg.maxSpeedKmh).toFixed(1)} {spdLabel}
                    </td>
                    <td className="py-1.5 px-2 text-right text-teal-700 font-medium">
                      {seg.peakLatG > 0.05 ? `${seg.peakLatG.toFixed(2)} G` : '—'}
                    </td>
                    <td className="py-1.5 px-3 text-right font-bold text-slate-900">
                      {seg.timeSec.toFixed(2)} s
                    </td>
                    {lapB && dtB !== null && (
                      <td
                        className={`py-1.5 px-3 text-right font-bold ${
                          dtB < -0.01
                            ? 'text-emerald-700'
                            : dtB > 0.01
                            ? 'text-amber-700'
                            : 'text-slate-400'
                        }`}
                      >
                        {dtB >= 0 ? '+' : ''}
                        {dtB.toFixed(2)} s
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
