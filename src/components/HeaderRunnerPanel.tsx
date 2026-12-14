import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  FilePlus2,
  FileSpreadsheet,
  Plus,
  Printer,
  Scissors,
  Sliders,
  Trash2,
} from 'lucide-react';
import { UnitSystem } from '../types/engineering';
import { fmtLen } from '../utils/engineeringRefMath';
import { fmtMass } from '../utils/raceRallyRefMath';
import {
  calculateHeaderRunners,
  createHeaderRunnerPreset,
  HeaderAlloyId,
  HeaderPresetId,
  HeaderRunnerConfig,
  RunnerSegment,
  RunnerSegmentType,
} from '../utils/headerRunnerMath';
import {
  exportHeaderRunnerCSV,
  exportHeaderRunnerPDF,
  loadHeaderRunnerConfig,
  saveHeaderRunnerConfig,
} from '../utils/headerRunnerExporters';
import {
  pushQuoteItemsToEstimator,
  pushTubeCutsToStockOptimizer,
} from '../utils/workshopBridge';
import {
  generateHeaderFlangeCadQueryScript,
  generateHeaderFlangeOpenScadScript,
} from '../utils/hardwareCadScriptExporter';
import { downloadCadScriptArtifact } from '../utils/hardwareCadDownloads';

interface HeaderRunnerPanelProps {
  unit: UnitSystem;
}

const CYL_COLORS = ['#2563eb', '#0d9488', '#d97706', '#dc2626', '#7c3aed', '#0284c7'];

export const HeaderRunnerPanel: React.FC<HeaderRunnerPanelProps> = ({ unit }) => {
  const [config, setConfig] = useState<HeaderRunnerConfig>(loadHeaderRunnerConfig);
  const [activeCylNo, setActiveCylNo] = useState<number>(() => config.runners[0]?.cylNo ?? 1);
  const [bridgeFlash, setBridgeFlash] = useState<'idle' | 'stock' | 'quote'>('idle');

  useEffect(() => {
    saveHeaderRunnerConfig(config);
  }, [config]);

  useEffect(() => {
    if (!config.runners.some((r) => r.cylNo === activeCylNo)) {
      setActiveCylNo(config.runners[0]?.cylNo ?? 1);
    }
  }, [config.runners, activeCylNo]);

  const result = useMemo(() => calculateHeaderRunners(config), [config]);
  const selectedCyl =
    config.runners.find((r) => r.cylNo === activeCylNo) ?? config.runners[0];
  const selectedComputed =
    result.runners.find((r) => r.cylNo === selectedCyl?.cylNo) ?? result.runners[0];

  const applyPreset = (id: HeaderPresetId) => {
    const next = createHeaderRunnerPreset(id);
    setConfig(next);
    setActiveCylNo(next.runners[0]?.cylNo ?? 1);
  };

  const updateSegment = (
    cylNo: number,
    segId: string,
    patch: Partial<RunnerSegment>
  ) => {
    setConfig((prev) => ({
      ...prev,
      runners: prev.runners.map((c) =>
        c.cylNo !== cylNo
          ? c
          : {
              ...c,
              segments: c.segments.map((s) => (s.id === segId ? { ...s, ...patch } : s)),
            }
      ),
    }));
  };

  const addSegment = (cylNo: number, type: RunnerSegmentType) => {
    const newSeg: RunnerSegment = {
      id: `seg-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
      type,
      lengthMm: type === 'straight' ? 120 : 0,
      bendAngleDeg: type === 'straight' ? 0 : 45,
      clrMm: Math.round(config.tubeOdMm * 1.5),
      clockingTwistDeg: 0,
      pieSlices: type === 'pie-cut-bend' ? 4 : 0,
    };
    setConfig((prev) => ({
      ...prev,
      runners: prev.runners.map((c) =>
        c.cylNo === cylNo ? { ...c, segments: [...c.segments, newSeg] } : c
      ),
    }));
  };

  const removeSegment = (cylNo: number, segId: string) => {
    setConfig((prev) => ({
      ...prev,
      runners: prev.runners.map((c) =>
        c.cylNo === cylNo && c.segments.length > 1
          ? { ...c, segments: c.segments.filter((s) => s.id !== segId) }
          : c
      ),
    }));
  };

  const autoTrimCylinderToTarget = (cylNo: number) => {
    const comp = result.runners.find((r) => r.cylNo === cylNo);
    const raw = config.runners.find((r) => r.cylNo === cylNo);
    if (!comp || !raw) return;
    const straightSegs = raw.segments.filter((s) => s.type === 'straight');
    const targetSeg = straightSegs[straightSegs.length - 1] ?? raw.segments[0];
    if (!targetSeg || targetSeg.type !== 'straight') return;
    const nextLen = Math.max(25, Math.round(targetSeg.lengthMm - comp.deltaTargetMm));
    updateSegment(cylNo, targetSeg.id, { lengthMm: nextLen });
  };

  // Compute SVG Top Plan (X vs Z) & Side Elevation (X vs Y) bounds
  const svgW = 360;
  const svgH = 210;
  const allPts = result.runners.flatMap((r) => r.pathPoints3D);
  const xs = allPts.map((p) => p.x);
  const ys = allPts.map((p) => p.y);
  const zs = allPts.map((p) => p.z);
  const minX = (xs.length ? Math.min(...xs) : 0) - 40;
  const maxX = (xs.length ? Math.max(...xs) : 450) + 40;
  const minZ = (zs.length ? Math.min(...zs) : -160) - 35;
  const maxZ = (zs.length ? Math.max(...zs) : 160) + 35;
  const minY = (ys.length ? Math.min(...ys) : -240) - 35;
  const maxY = (ys.length ? Math.max(...ys) : 40) + 35;

  const scTop = Math.min((svgW - 44) / Math.max(80, maxX - minX), (svgH - 36) / Math.max(80, maxZ - minZ));
  const mapTop = (x: number, z: number) => ({
    px: 22 + (x - minX) * scTop,
    py: svgH / 2 + (z - (minZ + maxZ) / 2) * scTop,
  });

  const scSide = Math.min((svgW - 44) / Math.max(80, maxX - minX), (svgH - 36) / Math.max(80, maxY - minY));
  const mapSide = (x: number, y: number) => ({
    px: 22 + (x - minX) * scSide,
    py: svgH / 2 - (y - (minY + maxY) / 2) * scSide,
  });

  return (
    <div className="space-y-4">
      {/* Presets & Tube Master Bar */}
      <div className="bg-white border border-slate-200 rounded-lg p-3.5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700">
              Equal-Length Exhaust Header Runner Builder
            </h2>
            <p className="text-[11px] text-slate-500">
              Combine straights, mandrel bends &amp; clocked pie-cut wedges to equalize every primary centerline length within tolerance.
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { id: 'ford-bdg-4cyl', label: 'Ford BDG 4-1' },
                { id: 'honda-k20-421', label: 'K20 4-2-1' },
                { id: 'bmw-s54-3cyl', label: 'BMW S54 3-1 Bank' },
                { id: 'ls-v8-bank', label: 'LS V8 Bank' },
                { id: 'triumph-3cyl', label: '3-Cyl Endurance' },
              ] as Array<{ id: HeaderPresetId; label: string }>
            ).map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => applyPreset(p.id)}
                className="px-2 py-1 text-[11px] font-medium rounded border border-slate-200 bg-slate-50 hover:bg-blue-50 hover:border-blue-300 cursor-pointer"
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-6 gap-2.5 pt-2 border-t border-slate-100">
          <label className="block">
            <span className="text-[10.5px] font-semibold text-slate-600">Tube OD (mm)</span>
            <input
              type="number"
              min={25}
              max={80}
              step={0.5}
              value={config.tubeOdMm}
              onChange={(e) => setConfig({ ...config, tubeOdMm: Number(e.target.value) || 44.45 })}
              className="mt-0.5 w-full rounded border border-slate-300 px-2 py-1 text-xs font-mono"
            />
          </label>
          <label className="block">
            <span className="text-[10.5px] font-semibold text-slate-600">Wall (mm)</span>
            <input
              type="number"
              min={0.9}
              max={3.5}
              step={0.1}
              value={config.tubeWallMm}
              onChange={(e) => setConfig({ ...config, tubeWallMm: Number(e.target.value) || 1.5 })}
              className="mt-0.5 w-full rounded border border-slate-300 px-2 py-1 text-xs font-mono"
            />
          </label>
          <label className="block">
            <span className="text-[10.5px] font-semibold text-slate-600">Alloy</span>
            <select
              value={config.alloy}
              onChange={(e) => setConfig({ ...config, alloy: e.target.value as HeaderAlloyId })}
              className="mt-0.5 w-full rounded border border-slate-300 px-2 py-1 text-xs bg-white"
            >
              <option value="304-stainless">304 Stainless</option>
              <option value="321-stainless">321 Stainless</option>
              <option value="inconel-625">Inconel 625</option>
              <option value="mild-steel">Mild Steel</option>
            </select>
          </label>
          <label className="block">
            <span className="text-[10.5px] font-semibold text-slate-600">Target Length (mm)</span>
            <input
              type="number"
              min={200}
              max={1400}
              step={5}
              value={config.targetLengthMm}
              onChange={(e) => setConfig({ ...config, targetLengthMm: Number(e.target.value) || 700 })}
              className="mt-0.5 w-full rounded border border-slate-300 px-2 py-1 text-xs font-mono font-bold text-blue-700"
            />
          </label>
          <label className="block">
            <span className="text-[10.5px] font-semibold text-slate-600">± Tolerance (mm)</span>
            <input
              type="number"
              min={1}
              max={40}
              step={1}
              value={config.toleranceMm}
              onChange={(e) => setConfig({ ...config, toleranceMm: Number(e.target.value) || 8 })}
              className="mt-0.5 w-full rounded border border-slate-300 px-2 py-1 text-xs font-mono"
            />
          </label>
          <div className="flex items-end">
            <button
              type="button"
              onClick={() => setConfig({ ...config, targetLengthMm: Math.round(result.maxLengthMm) })}
              className="w-full px-2 py-1.5 text-[11px] font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded cursor-pointer"
              title="Set target equal to current longest runner"
            >
              Match Longest ({Math.round(result.maxLengthMm)} mm)
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Left: Cylinder Selector & Segment Editor */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-lg p-3.5 space-y-3">
          <div className="flex flex-wrap gap-1.5">
            {config.runners.map((cyl, idx) => {
              const comp = result.runners.find((r) => r.cylNo === cyl.cylNo);
              const isSelected = cyl.cylNo === selectedCyl?.cylNo;
              const col = CYL_COLORS[idx % CYL_COLORS.length];
              return (
                <button
                  key={cyl.cylNo}
                  type="button"
                  onClick={() => setActiveCylNo(cyl.cylNo)}
                  className={`flex-1 min-w-[92px] p-2 rounded border text-left transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-blue-50/80 border-blue-500 ring-1 ring-blue-500'
                      : 'bg-slate-50 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[11px] font-bold text-slate-900 flex items-center gap-1">
                      <span
                        className="inline-block w-2 h-2 rounded-full"
                        style={{ backgroundColor: col }}
                      />
                      Cyl {cyl.cylNo}
                    </span>
                    <span
                      className={`text-[10px] font-mono font-bold ${
                        comp?.withinTolerance ? 'text-emerald-700' : 'text-amber-700'
                      }`}
                    >
                      {comp ? `${comp.deltaTargetMm >= 0 ? '+' : ''}${comp.deltaTargetMm}` : ''}
                    </span>
                  </div>
                  <div className="text-[11px] font-mono text-slate-600 mt-0.5">
                    {comp ? fmtLen(comp.centerlineLengthMm, unit, 1, 1) : '—'}
                  </div>
                </button>
              );
            })}
          </div>

          {selectedCyl && selectedComputed && (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-100">
                <div>
                  <div className="text-xs font-bold text-slate-900">{selectedCyl.label} Segments</div>
                  <div className="text-[11px] text-slate-500 font-mono">
                    Total {fmtLen(selectedComputed.centerlineLengthMm, unit, 1, 1)} · Δ{' '}
                    {selectedComputed.deltaTargetMm >= 0 ? '+' : ''}
                    {selectedComputed.deltaTargetMm} mm vs target
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => autoTrimCylinderToTarget(selectedCyl.cylNo)}
                  className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded cursor-pointer"
                  title="Auto-adjust the final straight section so this cylinder hits the exact target length"
                >
                  <Sliders className="w-3 h-3" />
                  Equalize Straight
                </button>
              </div>

              <div className="space-y-2 max-h-[300px] overflow-y-auto pr-1">
                {selectedCyl.segments.map((s, idx) => (
                  <div
                    key={s.id}
                    className="p-2 rounded border border-slate-200 bg-slate-50/70 space-y-1.5 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold text-slate-700">Step #{idx + 1}</span>
                      <select
                        value={s.type}
                        onChange={(e) =>
                          updateSegment(selectedCyl.cylNo, s.id, {
                            type: e.target.value as RunnerSegmentType,
                          })
                        }
                        className="rounded border border-slate-300 px-1.5 py-0.5 text-[11px] bg-white font-semibold"
                      >
                        <option value="straight">Straight Tube</option>
                        <option value="mandrel-bend">Mandrel Bend</option>
                        <option value="pie-cut-bend">Pie-Cut Bend</option>
                      </select>
                      <button
                        type="button"
                        onClick={() => removeSegment(selectedCyl.cylNo, s.id)}
                        className="p-0.5 text-slate-400 hover:text-red-600 cursor-pointer"
                        title="Delete segment"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    {s.type === 'straight' ? (
                      <label className="block">
                        <span className="text-[10px] text-slate-500">Cut Straight Length (mm)</span>
                        <input
                          type="number"
                          min={5}
                          max={800}
                          step={5}
                          value={s.lengthMm}
                          onChange={(e) =>
                            updateSegment(selectedCyl.cylNo, s.id, {
                              lengthMm: Number(e.target.value) || 0,
                            })
                          }
                          className="mt-0.5 w-full rounded border border-slate-300 px-2 py-1 text-xs font-mono bg-white"
                        />
                      </label>
                    ) : (
                      <div className="grid grid-cols-4 gap-1.5">
                        <label className="block">
                          <span className="text-[10px] text-slate-500">Angle (°)</span>
                          <input
                            type="number"
                            min={5}
                            max={180}
                            step={1}
                            value={s.bendAngleDeg}
                            onChange={(e) =>
                              updateSegment(selectedCyl.cylNo, s.id, {
                                bendAngleDeg: Number(e.target.value) || 0,
                              })
                            }
                            className="mt-0.5 w-full rounded border border-slate-300 px-1.5 py-1 text-xs font-mono bg-white"
                          />
                        </label>
                        <label className="block">
                          <span className="text-[10px] text-slate-500">CLR (mm)</span>
                          <input
                            type="number"
                            min={25}
                            max={200}
                            step={2}
                            value={s.clrMm}
                            onChange={(e) =>
                              updateSegment(selectedCyl.cylNo, s.id, {
                                clrMm: Number(e.target.value) || 65,
                              })
                            }
                            className="mt-0.5 w-full rounded border border-slate-300 px-1.5 py-1 text-xs font-mono bg-white"
                          />
                        </label>
                        <label className="block">
                          <span className="text-[10px] text-slate-500">Twist (°)</span>
                          <input
                            type="number"
                            min={-180}
                            max={180}
                            step={5}
                            value={s.clockingTwistDeg}
                            onChange={(e) =>
                              updateSegment(selectedCyl.cylNo, s.id, {
                                clockingTwistDeg: Number(e.target.value) || 0,
                              })
                            }
                            className="mt-0.5 w-full rounded border border-slate-300 px-1.5 py-1 text-xs font-mono bg-white"
                          />
                        </label>
                        {s.type === 'pie-cut-bend' && (
                          <label className="block">
                            <span className="text-[10px] text-slate-500">Pies</span>
                            <input
                              type="number"
                              min={1}
                              max={24}
                              step={1}
                              value={s.pieSlices}
                              onChange={(e) =>
                                updateSegment(selectedCyl.cylNo, s.id, {
                                  pieSlices: Number(e.target.value) || 4,
                                })
                              }
                              className="mt-0.5 w-full rounded border border-slate-300 px-1.5 py-1 text-xs font-mono bg-white"
                            />
                          </label>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-3 gap-1.5 pt-1">
                <button
                  type="button"
                  onClick={() => addSegment(selectedCyl.cylNo, 'straight')}
                  className="inline-flex items-center justify-center gap-1 px-2 py-1.5 text-[11px] font-semibold bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded cursor-pointer"
                >
                  <Plus className="w-3 h-3" /> Straight
                </button>
                <button
                  type="button"
                  onClick={() => addSegment(selectedCyl.cylNo, 'mandrel-bend')}
                  className="inline-flex items-center justify-center gap-1 px-2 py-1.5 text-[11px] font-semibold bg-blue-50 hover:bg-blue-100 text-blue-800 border border-blue-200 rounded cursor-pointer"
                >
                  <Plus className="w-3 h-3" /> Mandrel
                </button>
                <button
                  type="button"
                  onClick={() => addSegment(selectedCyl.cylNo, 'pie-cut-bend')}
                  className="inline-flex items-center justify-center gap-1 px-2 py-1.5 text-[11px] font-semibold bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 rounded cursor-pointer"
                >
                  <Plus className="w-3 h-3" /> Pie-Cut
                </button>
              </div>
            </>
          )}

          {/* Export & Bridge Actions */}
          <div className="pt-2 border-t border-slate-200 space-y-2">
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => exportHeaderRunnerCSV(config, result)}
                className="inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 rounded-md cursor-pointer"
              >
                <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
                Export CSV
              </button>
              <button
                type="button"
                onClick={() => exportHeaderRunnerPDF(config, result, unit)}
                className="inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-md cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                Build Sheet PDF
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() =>
                  downloadCadScriptArtifact(
                    generateHeaderFlangeCadQueryScript({
                      engineLabel: config.presetName,
                      materialGrade:
                        config.alloy === '304-stainless'
                          ? 'EN 1.4301 (304SS)'
                          : config.alloy === '321-stainless'
                            ? 'EN 1.4541 (321SS)'
                            : config.alloy === 'inconel-625'
                              ? 'Inconel 625'
                              : 'EN 10025-2 S275JR',
                      portCount: config.runners.length,
                      portPitchMm: 92,
                      primaryTubeOdMm: config.tubeOdMm,
                      flangeThicknessMm: 10,
                      flangeHeightMm: Math.max(62, config.tubeOdMm + 24),
                      studOffsetXMm: Math.max(28, config.tubeOdMm * 0.65),
                      studOffsetYMm: 20,
                      studHoleDiaMm: 9.0,
                    })
                  )
                }
                className="inline-flex items-center justify-center gap-1 px-2 py-1.5 text-[11px] font-semibold text-indigo-800 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 rounded-md cursor-pointer"
              >
                Flange CadQuery .py
              </button>
              <button
                type="button"
                onClick={() =>
                  downloadCadScriptArtifact(
                    generateHeaderFlangeOpenScadScript({
                      engineLabel: config.presetName,
                      materialGrade:
                        config.alloy === '304-stainless'
                          ? 'EN 1.4301 (304SS)'
                          : config.alloy === '321-stainless'
                            ? 'EN 1.4541 (321SS)'
                            : config.alloy === 'inconel-625'
                              ? 'Inconel 625'
                              : 'EN 10025-2 S275JR',
                      portCount: config.runners.length,
                      portPitchMm: 92,
                      primaryTubeOdMm: config.tubeOdMm,
                      flangeThicknessMm: 10,
                      flangeHeightMm: Math.max(62, config.tubeOdMm + 24),
                      studOffsetXMm: Math.max(28, config.tubeOdMm * 0.65),
                      studOffsetYMm: 20,
                      studHoleDiaMm: 9.0,
                    })
                  )
                }
                className="inline-flex items-center justify-center gap-1 px-2 py-1.5 text-[11px] font-semibold text-teal-800 bg-teal-50 hover:bg-teal-100 border border-teal-200 rounded-md cursor-pointer"
              >
                Flange OpenSCAD
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  const cuts = result.runners.map((r) => ({
                    label: `${r.label} Primary Total`,
                    lengthMm: Math.round(r.centerlineLengthMm),
                    qty: 1,
                  }));
                  pushTubeCutsToStockOptimizer(cuts, {
                    tubeOdMm: config.tubeOdMm,
                    tubeWallMm: config.tubeWallMm,
                    materialName: `${config.alloy.toUpperCase()} Header Primary Tube`,
                  });
                  setBridgeFlash('stock');
                  setTimeout(() => setBridgeFlash('idle'), 2200);
                }}
                className="inline-flex items-center justify-center gap-1 px-2 py-1.5 text-[11px] font-semibold text-blue-800 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-md cursor-pointer"
              >
                <Scissors className="w-3.5 h-3.5 text-blue-600" />
                {bridgeFlash === 'stock' ? 'Pushed to Stock!' : 'Push to Stock Cuts'}
              </button>
              <button
                type="button"
                onClick={() => {
                  const totalMeters = Number((result.totalTubeLengthMm / 1000).toFixed(2));
                  pushQuoteItemsToEstimator([
                    {
                      category: 'tube-stock',
                      description: `${config.tubeOdMm}×${config.tubeWallMm}mm ${config.alloy} Header Tube (${totalMeters}m + bends)`,
                      qty: Math.max(1, Math.ceil(totalMeters / 1.5)),
                      unitLabel: '1.5m sticks',
                      unitCost: 62,
                      unitWeightKg: Number((result.totalMassKg / Math.max(1, Math.ceil(totalMeters / 1.5))).toFixed(2)),
                    },
                    {
                      category: 'hardware-an',
                      description: `Header Mandrel Bends (${result.totalMandrelBends}) & Merge Collector`,
                      qty: Math.max(1, result.totalMandrelBends + 1),
                      unitLabel: 'pcs',
                      unitCost: 26,
                      unitWeightKg: 0.35,
                    },
                  ]);
                  setBridgeFlash('quote');
                  setTimeout(() => setBridgeFlash('idle'), 2200);
                }}
                className="inline-flex items-center justify-center gap-1 px-2 py-1.5 text-[11px] font-semibold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-md cursor-pointer"
              >
                {bridgeFlash === 'quote' ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                    Added to Quote!
                  </>
                ) : (
                  <>
                    <FilePlus2 className="w-3.5 h-3.5 text-emerald-600" />
                    Add to Quote BOM
                  </>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Right: KPIs, Dual Wireframe Views & All-Cylinder Schedule */}
        <div className="lg:col-span-7 space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="bg-white border border-slate-200 rounded-lg p-3">
              <div className="text-[10.5px] font-bold uppercase text-slate-500">Runner Spread</div>
              <div
                className={`text-xl font-bold font-mono mt-0.5 ${
                  result.allWithinTolerance ? 'text-emerald-700' : 'text-amber-700'
                }`}
              >
                {result.spreadMm} mm
              </div>
              <div className="text-[11px] text-slate-500">
                Min {Math.round(result.minLengthMm)} · Max {Math.round(result.maxLengthMm)}
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-lg p-3">
              <div className="text-[10.5px] font-bold uppercase text-slate-500">Mean Centerline</div>
              <div className="text-xl font-bold font-mono text-blue-700 mt-0.5">
                {fmtLen(result.meanLengthMm, unit, 1, 1)}
              </div>
              <div className="text-[11px] text-slate-500">
                Target {fmtLen(config.targetLengthMm, unit, 0, 1)} ±{config.toleranceMm}
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-lg p-3">
              <div className="text-[10.5px] font-bold uppercase text-slate-500">Total Tube</div>
              <div className="text-xl font-bold font-mono text-slate-900 mt-0.5">
                {(result.totalTubeLengthMm / 1000).toFixed(2)} m
              </div>
              <div className="text-[11px] text-slate-500">
                Mass {fmtMass(result.totalMassKg, unit, 2)}
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-lg p-3">
              <div className="text-[10.5px] font-bold uppercase text-slate-500">Bends &amp; Pies</div>
              <div className="text-xl font-bold font-mono text-slate-900 mt-0.5">
                {result.totalMandrelBends} / {result.totalPieSlices}
              </div>
              <div className="text-[11px] text-slate-500">
                {result.totalMandrelBends} mandrel · {result.totalPieSlices} pie cuts
              </div>
            </div>
          </div>

          <div
            className={`rounded-lg border p-3 flex items-center gap-2.5 text-xs ${
              result.allWithinTolerance
                ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                : 'bg-amber-50 border-amber-300 text-amber-950'
            }`}
          >
            {result.allWithinTolerance ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            ) : (
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
            )}
            <span>
              {result.allWithinTolerance
                ? `All ${result.runners.length} primary runners are equalized within ±${config.toleranceMm} mm of ${config.targetLengthMm} mm (total spread ${result.spreadMm} mm).`
                : `One or more cylinders exceed ±${config.toleranceMm} mm target tolerance. Select any amber cylinder tab and click "Equalize Straight" or trim segment lengths.`}
            </span>
          </div>

          {/* 2D Orthographic Routing Previews */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="bg-white border border-slate-200 rounded-lg p-2.5 space-y-1.5">
              <div className="text-[11px] font-bold text-slate-700 flex justify-between">
                <span>Top Plan View (Ports → Collector X/Z)</span>
                <span className="font-mono text-slate-400">mm</span>
              </div>
              <svg viewBox={`0 0 ${svgW} ${svgH}`} className="w-full h-auto bg-slate-50 rounded border border-slate-200">
                {result.runners.map((r, idx) => {
                  const pts = r.pathPoints3D.map((p) => mapTop(p.x, p.z));
                  const d = pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.px.toFixed(1)} ${p.py.toFixed(1)}`).join(' ');
                  const col = CYL_COLORS[idx % CYL_COLORS.length];
                  const first = pts[0];
                  const last = pts[pts.length - 1];
                  return (
                    <g key={r.cylNo} opacity={r.cylNo === selectedCyl?.cylNo ? 1 : 0.65}>
                      <path
                        d={d}
                        fill="none"
                        stroke={col}
                        strokeWidth={r.cylNo === selectedCyl?.cylNo ? 3.5 : 2.2}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                      {first && <circle cx={first.px} cy={first.py} r={3.5} fill={col} />}
                      {last && <circle cx={last.px} cy={last.py} r={3} fill="#0f172a" />}
                    </g>
                  );
                })}
              </svg>
            </div>

            <div className="bg-white border border-slate-200 rounded-lg p-2.5 space-y-1.5">
              <div className="text-[11px] font-bold text-slate-700 flex justify-between">
                <span>Side Elevation (Drop X/Y)</span>
                <span className="font-mono text-slate-400">mm</span>
              </div>
              <svg viewBox={`0 0 ${svgW} ${svgH}`} className="w-full h-auto bg-slate-50 rounded border border-slate-200">
                {result.runners.map((r, idx) => {
                  const pts = r.pathPoints3D.map((p) => mapSide(p.x, p.y));
                  const d = pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.px.toFixed(1)} ${p.py.toFixed(1)}`).join(' ');
                  const col = CYL_COLORS[idx % CYL_COLORS.length];
                  const first = pts[0];
                  const last = pts[pts.length - 1];
                  return (
                    <g key={r.cylNo} opacity={r.cylNo === selectedCyl?.cylNo ? 1 : 0.65}>
                      <path
                        d={d}
                        fill="none"
                        stroke={col}
                        strokeWidth={r.cylNo === selectedCyl?.cylNo ? 3.5 : 2.2}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                      {first && <circle cx={first.px} cy={first.py} r={3.5} fill={col} />}
                      {last && <circle cx={last.px} cy={last.py} r={3} fill="#0f172a" />}
                    </g>
                  );
                })}
              </svg>
            </div>
          </div>

          {/* All-Cylinder Summary Table */}
          <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="px-3.5 py-2 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
              <span className="text-xs font-bold text-slate-800">
                Primary Runner Centerline &amp; Tolerance Schedule
              </span>
              <span className="text-[11px] font-mono text-slate-500">
                {config.cylinders} runners · Target {config.targetLengthMm} mm
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-slate-50 text-[11px] text-slate-600">
                  <tr>
                    <th className="px-3 py-2 text-left">Runner</th>
                    <th className="px-3 py-2 text-right">Centerline Len</th>
                    <th className="px-3 py-2 text-right">Δ Target</th>
                    <th className="px-3 py-2 text-right">Mandrel / Pies</th>
                    <th className="px-3 py-2 text-right">Mass</th>
                    <th className="px-3 py-2 text-center">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-mono">
                  {result.runners.map((r, idx) => (
                    <tr
                      key={r.cylNo}
                      onClick={() => setActiveCylNo(r.cylNo)}
                      className={`cursor-pointer ${
                        r.cylNo === selectedCyl?.cylNo ? 'bg-blue-50/50' : 'hover:bg-slate-50'
                      }`}
                    >
                      <td className="px-3 py-1.5 font-sans font-semibold text-slate-900 flex items-center gap-1.5">
                        <span
                          className="inline-block w-2 h-2 rounded-full shrink-0"
                          style={{ backgroundColor: CYL_COLORS[idx % CYL_COLORS.length] }}
                        />
                        {r.label}
                      </td>
                      <td className="px-3 py-1.5 text-right font-bold">
                        {fmtLen(r.centerlineLengthMm, unit, 1, 1)}
                      </td>
                      <td
                        className={`px-3 py-1.5 text-right font-bold ${
                          r.withinTolerance ? 'text-emerald-700' : 'text-amber-700'
                        }`}
                      >
                        {r.deltaTargetMm >= 0 ? '+' : ''}
                        {r.deltaTargetMm} mm
                      </td>
                      <td className="px-3 py-1.5 text-right text-slate-600">
                        {r.totalMandrelBends}B / {r.totalPieSlices}P
                      </td>
                      <td className="px-3 py-1.5 text-right text-slate-600">{r.estimatedMassGrams} g</td>
                      <td className="px-3 py-1.5 text-center">
                        <span
                          className={`px-1.5 py-0.5 text-[10px] font-bold rounded ${
                            r.withinTolerance
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {r.withinTolerance ? 'PASS' : 'TRIM'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
