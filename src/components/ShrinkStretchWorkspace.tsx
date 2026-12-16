import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Download,
  FileCode2,
  FileSpreadsheet,
  RotateCcw,
} from 'lucide-react';
import { MATERIAL_DATABASE } from '../data/materials';
import {
  ShrinkStretchInput,
  ShrinkStretchMachineClass,
  ShrinkStretchMode,
  ShrinkStretchPassStrategy,
  ShrinkStretchResult,
  ShrinkStretchSectionType,
  UnitSystem,
} from '../types/engineering';
import {
  exportShrinkStretchCAD,
  exportShrinkStretchCSV,
  exportShrinkStretchFlatSVG,
  exportShrinkStretchStepIges,
  exportShrinkStretchTemplatePDF,
} from '../utils/exporters';
import { getMachinePresetDims } from '../utils/shrinkStretchMath';
import {
  convertMassFromKg,
  convertModulusFromGPa,
  convertStressFromMPa,
  massUnitLabel,
  modulusUnitLabel,
  stressUnitLabel,
} from '../utils/units';

interface ShrinkStretchWorkspaceProps {
  unit: UnitSystem;
  onUnitChange: (unit: UnitSystem) => void;
  input: ShrinkStretchInput;
  onChange: (next: ShrinkStretchInput) => void;
  result: ShrinkStretchResult;
  onReset: () => void;
}

type ShrinkViewMode = 'split' | 'formed' | 'flat';

export const ShrinkStretchWorkspace: React.FC<ShrinkStretchWorkspaceProps> = ({
  unit,
  onUnitChange,
  input,
  onChange,
  result,
  onReset,
}) => {
  const [viewMode, setViewMode] = useState<ShrinkViewMode>('split');
  const [showJawMarkers, setShowJawMarkers] = useState(true);
  const [showJawDiagram, setShowJawDiagram] = useState(true);

  const selectedMat = useMemo(
    () => MATERIAL_DATABASE.find((m) => m.id === input.materialId),
    [input.materialId]
  );

  const dec = unit === 'in' ? 3 : 2;
  const smallDec = unit === 'in' ? 2 : 1;

  const applyPreset = (
    preset:
      | 'wheel-arch'
      | 'window-frame'
      | 'outward-flange'
      | 's-curve-sill'
      | 'bezel-360'
  ) => {
    const s = unit === 'in' ? 1 / 25.4 : 1;
    const r = (mm: number, d = unit === 'in' ? 3 : 1) => Number((mm * s).toFixed(d));
    if (preset === 'wheel-arch') {
      onChange({
        ...input,
        materialId: 'mild-steel-a36',
        mode: 'shrink',
        sectionType: 'l-angle',
        thickness: r(1.0, unit === 'in' ? 3 : 2),
        flangeWidth: r(22),
        webHeight: r(25),
        insideRadius: r(1.5, unit === 'in' ? 3 : 2),
        targetHeelRadius: r(380, unit === 'in' ? 2 : 0),
        sweepAngleDeg: 140,
        trimAllowancePerEnd: r(15, unit === 'in' ? 2 : 0),
        machineClass: 'heavy-cast',
        ...getMachinePresetDims('heavy-cast', unit),
        passStrategy: 'standard',
      });
    } else if (preset === 'window-frame') {
      onChange({
        ...input,
        materialId: 'aluminum-5052',
        mode: 'shrink',
        sectionType: 'l-angle',
        thickness: r(1.2, unit === 'in' ? 3 : 2),
        flangeWidth: r(18),
        webHeight: r(20),
        insideRadius: r(1.5, unit === 'in' ? 3 : 2),
        targetHeelRadius: r(110, unit === 'in' ? 2 : 0),
        sweepAngleDeg: 90,
        trimAllowancePerEnd: r(12, unit === 'in' ? 2 : 0),
        machineClass: 'heavy-cast',
        ...getMachinePresetDims('heavy-cast', unit),
        passStrategy: 'gradual',
      });
    } else if (preset === 'outward-flange') {
      onChange({
        ...input,
        materialId: 'mild-steel-a36',
        mode: 'stretch',
        sectionType: 'l-angle',
        thickness: r(1.0, unit === 'in' ? 3 : 2),
        flangeWidth: r(22),
        webHeight: r(24),
        insideRadius: r(1.5, unit === 'in' ? 3 : 2),
        targetHeelRadius: r(180, unit === 'in' ? 2 : 0),
        sweepAngleDeg: 160,
        trimAllowancePerEnd: r(15, unit === 'in' ? 2 : 0),
        machineClass: 'heavy-cast',
        ...getMachinePresetDims('heavy-cast', unit),
        passStrategy: 'standard',
      });
    } else if (preset === 's-curve-sill') {
      onChange({
        ...input,
        materialId: 'mild-steel-a36',
        mode: 's-curve',
        sectionType: 'l-angle',
        thickness: r(1.0, unit === 'in' ? 3 : 2),
        flangeWidth: r(20),
        webHeight: r(24),
        insideRadius: r(1.5, unit === 'in' ? 3 : 2),
        targetHeelRadius: r(280, unit === 'in' ? 2 : 0),
        sweepAngleDeg: 75,
        secondaryHeelRadius: r(240, unit === 'in' ? 2 : 0),
        secondarySweepAngleDeg: 70,
        trimAllowancePerEnd: r(15, unit === 'in' ? 2 : 0),
        machineClass: 'heavy-cast',
        ...getMachinePresetDims('heavy-cast', unit),
        passStrategy: 'gradual',
      });
    } else {
      onChange({
        ...input,
        materialId: 'aluminum-3003',
        mode: 'shrink',
        sectionType: 'l-angle',
        thickness: r(1.2, unit === 'in' ? 3 : 2),
        flangeWidth: r(18),
        webHeight: r(22),
        insideRadius: r(1.5, unit === 'in' ? 3 : 2),
        targetHeelRadius: r(150, unit === 'in' ? 2 : 0),
        sweepAngleDeg: 360,
        trimAllowancePerEnd: 0,
        machineClass: 'heavy-cast',
        ...getMachinePresetDims('heavy-cast', unit),
        passStrategy: 'gradual',
      });
    }
  };

  // SVG geometry for Formed Arch Plan View
  const formedSvg = useMemo(() => {
    const bw = Math.max(1, result.formedBoundingWidth);
    const bh = Math.max(1, result.formedBoundingHeight);
    const padX = bw * 0.16;
    const padY = bh * 0.2;
    const vw = bw + padX * 2;
    const vh = bh + padY * 2;
    const strokeW = Math.max(vw, vh) * 0.0045;
    const labelSize = Math.max(vw, vh) * 0.032;

    const toSvg = (p: { x: number; y: number }) =>
      `${p.x.toFixed(3)},${(bh - p.y).toFixed(3)}`;

    const flangePoly = [
      ...result.formedHeelPts,
      ...result.formedEdgePts.slice().reverse(),
    ]
      .map(toSvg)
      .join(' ');

    const heelPath = result.formedHeelPts
      .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${toSvg(p)}`)
      .join(' ');

    // Sample bite marker ticks along edge
    const tickMarks: Array<{ x1: number; y1: number; x2: number; y2: number; isShrink: boolean }> =
      [];
    const count = Math.min(result.formedHeelPts.length, result.formedEdgePts.length);
    const step = Math.max(1, Math.floor(count / 24));
    for (let i = 0; i < count; i += step) {
      const h = result.formedHeelPts[i];
      const e = result.formedEdgePts[i];
      // Bite extends inward from edge toward heel by fraction jawBiteDepth/flangeWidth
      const frac = Math.min(1, Math.max(0.25, input.jawBiteDepth / Math.max(0.1, input.flangeWidth)));
      const ix = e.x + (h.x - e.x) * frac;
      const iy = e.y + (h.y - e.y) * frac;
      const isShrink =
        input.mode === 'shrink' ||
        (input.mode === 's-curve' && i < count * 0.52);
      tickMarks.push({
        x1: e.x,
        y1: bh - e.y,
        x2: ix,
        y2: bh - iy,
        isShrink,
      });
    }

    const firstH = result.formedHeelPts[0];
    const lastH = result.formedHeelPts[result.formedHeelPts.length - 1];

    return {
      viewBox: `${(-padX).toFixed(2)} ${(-padY).toFixed(2)} ${vw.toFixed(2)} ${vh.toFixed(2)}`,
      bw,
      bh,
      strokeW,
      labelSize,
      flangePoly,
      heelPath,
      tickMarks,
      chord: {
        x1: firstH.x,
        y1: bh - firstH.y,
        x2: lastH.x,
        y2: bh - lastH.y,
      },
    };
  }, [result, input.jawBiteDepth, input.flangeWidth, input.mode]);

  // SVG geometry for Jaw Throat & Bite Cross-Section Schematic
  const jawCrossSvg = useMemo(() => {
    const fw = Math.max(4, input.flangeWidth);
    const wh = Math.max(4, input.webHeight);
    const t = Math.max(0.4, input.thickness);
    const throat = Math.max(4, input.jawThroatDepth);
    const bite = Math.min(fw, Math.max(2, input.jawBiteDepth));

    const maxX = Math.max(fw, throat) * 1.45;
    const maxY = wh * 1.6;
    const vx = -maxX * 0.25;
    const vy = -maxY * 0.72;
    const vw = maxX * 1.35;
    const vh = maxY * 1.25;
    const sw = Math.max(vw, vh) * 0.006;
    const fs = Math.max(vw, vh) * 0.042;

    // L-angle / U-channel sits with flange from x = 0..fw (y = 0..-t), standing web at x = fw..fw+t (y = 0..-wh)
    return {
      viewBox: `${vx.toFixed(2)} ${vy.toFixed(2)} ${vw.toFixed(2)} ${vh.toFixed(2)}`,
      fw,
      wh,
      t,
      throat,
      bite,
      sw,
      fs,
    };
  }, [input.flangeWidth, input.webHeight, input.thickness, input.jawThroatDepth, input.jawBiteDepth]);

  // SVG geometry for Pre-Bend Flat Strip & Bite Marks
  const flatStripSvg = useMemo(() => {
    const len = Math.max(1, result.flatStripCutLength);
    const wid = Math.max(1, result.flatStripWidth);
    const padX = len * 0.05;
    const padY = Math.max(wid * 0.35, len * 0.025);
    const vw = len + padX * 2;
    const vh = wid + padY * 2;
    const strokeW = Math.max(vw, vh) * 0.0032;
    const tickH = Math.min(wid * 0.36, input.jawBiteDepth);

    return {
      viewBox: `${(-padX).toFixed(2)} ${(-padY).toFixed(2)} ${vw.toFixed(2)} ${vh.toFixed(2)}`,
      len,
      wid,
      strokeW,
      tickH,
    };
  }, [result, input.jawBiteDepth]);

  return (
    <div className="max-w-[1600px] mx-auto px-4 sm:px-6 py-5 space-y-5">
      {/* Workspace Sub-Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <h1 className="text-xl font-semibold text-slate-900 tracking-tight">
            Jaw Shrinker &amp; Stretcher Forming Workbench
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Curve L-angles and U-channels using serrated shrink/stretch jaws — pre-bend flat strip, jaw pitch marks, edge strain, and 1:1 sweep templates
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Quick Presets */}
          <div className="flex flex-wrap items-center gap-1 bg-slate-100 p-1 rounded-md border border-slate-200">
            {(
              [
                { id: 'wheel-arch', label: 'Wheel Arch Lip' },
                { id: 'window-frame', label: 'Window Frame' },
                { id: 'outward-flange', label: 'Outward Flange' },
                { id: 's-curve-sill', label: 'S-Curve Sill' },
                { id: 'bezel-360', label: '360° Bezel Ring' },
              ] as const
            ).map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => applyPreset(p.id)}
                className="px-2.5 py-1 text-xs font-medium text-slate-700 hover:text-slate-900 hover:bg-white rounded transition-colors cursor-pointer whitespace-nowrap"
              >
                {p.label}
              </button>
            ))}
          </div>

          {/* Unit Toggle */}
          <div
            role="group"
            aria-label="Unit system"
            className="flex items-center bg-slate-100 p-1 rounded-md border border-slate-200"
          >
            {(
              [
                { id: 'mm', label: 'Metric (mm)' },
                { id: 'in', label: 'Imperial (in)' },
              ] as const
            ).map((u) => (
              <button
                key={u.id}
                type="button"
                onClick={() => onUnitChange(u.id)}
                className={`px-2.5 py-1 text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                  unit === u.id
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {u.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={onReset}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 bg-white border border-slate-200 rounded-md cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset
          </button>
        </div>
      </div>

      {/* Main Split Console */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Control Column */}
        <aside className="lg:col-span-4 xl:col-span-3 bg-white border border-slate-200 rounded-lg divide-y divide-slate-200 no-print">
          {/* Forming Mode & Section Geometry */}
          <div className="p-4 space-y-3">
            <h2 className="text-xs font-semibold text-slate-900 uppercase tracking-wider">
              Jaw Operation &amp; Flange Profile
            </h2>

            <div>
              <span className="block text-xs font-medium text-slate-600 mb-1">
                Jaw Forming Action
              </span>
              <div className="grid grid-cols-3 gap-1 bg-slate-100 p-1 rounded-md border border-slate-200">
                {(
                  [
                    { id: 'shrink', label: 'Shrink' },
                    { id: 'stretch', label: 'Stretch' },
                    { id: 's-curve', label: 'S-Curve' },
                  ] as Array<{ id: ShrinkStretchMode; label: string }>
                ).map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => onChange({ ...input, mode: m.id })}
                    className={`py-1.5 text-xs font-medium rounded transition-colors cursor-pointer ${
                      input.mode === m.id
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <span className="block text-xs font-medium text-slate-600 mb-1">
                Pre-Bent Section Profile
              </span>
              <div className="grid grid-cols-2 gap-1 bg-slate-100 p-1 rounded-md border border-slate-200">
                {(
                  [
                    { id: 'l-angle', label: '90° L-Angle' },
                    { id: 'u-channel', label: 'U-Channel' },
                  ] as Array<{ id: ShrinkStretchSectionType; label: string }>
                ).map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => onChange({ ...input, sectionType: s.id })}
                    className={`py-1.5 text-xs font-medium rounded transition-colors cursor-pointer ${
                      input.sectionType === s.id
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <label className="block">
                <span className="block text-xs font-medium text-slate-600 mb-1">
                  {input.mode === 's-curve'
                    ? `Shrink Heel R (${unit})`
                    : `Target Heel R (${unit})`}
                </span>
                <input
                  type="number"
                  min={unit === 'in' ? 1 : 25}
                  step={unit === 'in' ? 0.5 : 5}
                  value={input.targetHeelRadius}
                  onChange={(e) =>
                    onChange({
                      ...input,
                      targetHeelRadius: Math.max(
                        unit === 'in' ? 1 : 20,
                        Number(e.target.value) || 0
                      ),
                    })
                  }
                  className="w-full px-2.5 py-1.5 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-md focus:outline-none focus:border-blue-500"
                />
              </label>

              <label className="block">
                <span className="block text-xs font-medium text-slate-600 mb-1">
                  {input.mode === 's-curve' ? 'Shrink Sweep (°)' : 'Sweep Angle (°)'}
                </span>
                <input
                  type="number"
                  min={10}
                  max={input.mode === 's-curve' ? 240 : 360}
                  step={5}
                  value={input.sweepAngleDeg}
                  onChange={(e) =>
                    onChange({
                      ...input,
                      sweepAngleDeg: Math.min(
                        input.mode === 's-curve' ? 240 : 360,
                        Math.max(10, Number(e.target.value) || 90)
                      ),
                    })
                  }
                  className="w-full px-2.5 py-1.5 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-md focus:outline-none focus:border-blue-500"
                />
              </label>
            </div>

            {input.mode === 's-curve' && (
              <div className="grid grid-cols-2 gap-3 bg-emerald-50/60 border border-emerald-200 rounded-md p-2.5">
                <label className="block">
                  <span className="block text-[11px] font-medium text-emerald-900 mb-1">
                    Stretch Heel R ({unit})
                  </span>
                  <input
                    type="number"
                    min={unit === 'in' ? 1 : 25}
                    step={unit === 'in' ? 0.5 : 5}
                    value={input.secondaryHeelRadius}
                    onChange={(e) =>
                      onChange({
                        ...input,
                        secondaryHeelRadius: Math.max(
                          unit === 'in' ? 1 : 20,
                          Number(e.target.value) || 0
                        ),
                      })
                    }
                    className="w-full px-2 py-1 text-xs font-mono tabular-nums bg-white border border-emerald-300 rounded"
                  />
                </label>
                <label className="block">
                  <span className="block text-[11px] font-medium text-emerald-900 mb-1">
                    Stretch Sweep (°)
                  </span>
                  <input
                    type="number"
                    min={10}
                    max={220}
                    step={5}
                    value={input.secondarySweepAngleDeg}
                    onChange={(e) =>
                      onChange({
                        ...input,
                        secondarySweepAngleDeg: Math.min(
                          220,
                          Math.max(10, Number(e.target.value) || 60)
                        ),
                      })
                    }
                    className="w-full px-2 py-1 text-xs font-mono tabular-nums bg-white border border-emerald-300 rounded"
                  />
                </label>
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <label className="block">
                <span className="block text-xs font-medium text-slate-600 mb-1">
                  Jaw Flange W<sub>f</sub> ({unit})
                </span>
                <input
                  type="number"
                  min={unit === 'in' ? 0.25 : 6}
                  step={unit === 'in' ? 0.0625 : 1}
                  value={input.flangeWidth}
                  onChange={(e) =>
                    onChange({
                      ...input,
                      flangeWidth: Math.max(
                        unit === 'in' ? 0.2 : 5,
                        Number(e.target.value) || 0
                      ),
                    })
                  }
                  className="w-full px-2.5 py-1.5 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-md focus:outline-none focus:border-blue-500"
                />
              </label>

              <label className="block">
                <span className="block text-xs font-medium text-slate-600 mb-1">
                  Standing Web H<sub>w</sub> ({unit})
                </span>
                <input
                  type="number"
                  min={unit === 'in' ? 0.25 : 6}
                  step={unit === 'in' ? 0.0625 : 1}
                  value={input.webHeight}
                  onChange={(e) =>
                    onChange({
                      ...input,
                      webHeight: Math.max(
                        unit === 'in' ? 0.2 : 5,
                        Number(e.target.value) || 0
                      ),
                    })
                  }
                  className="w-full px-2.5 py-1.5 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-md focus:outline-none focus:border-blue-500"
                />
              </label>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <label className="block">
                <span className="block text-[11px] font-medium text-slate-600 mb-1">
                  Sheet T ({unit})
                </span>
                <input
                  type="number"
                  min={unit === 'in' ? 0.015 : 0.4}
                  step={unit === 'in' ? 0.005 : 0.1}
                  value={input.thickness}
                  onChange={(e) =>
                    onChange({
                      ...input,
                      thickness: Math.max(
                        unit === 'in' ? 0.012 : 0.3,
                        Number(e.target.value) || 0
                      ),
                    })
                  }
                  className="w-full px-2 py-1 text-xs font-mono tabular-nums bg-white border border-slate-300 rounded-md"
                />
              </label>
              <label className="block">
                <span className="block text-[11px] font-medium text-slate-600 mb-1">
                  Bend R<sub>i</sub> ({unit})
                </span>
                <input
                  type="number"
                  min={unit === 'in' ? 0.015 : 0.4}
                  step={unit === 'in' ? 0.01 : 0.25}
                  value={input.insideRadius}
                  onChange={(e) =>
                    onChange({
                      ...input,
                      insideRadius: Math.max(
                        unit === 'in' ? 0.01 : 0.25,
                        Number(e.target.value) || 0
                      ),
                    })
                  }
                  className="w-full px-2 py-1 text-xs font-mono tabular-nums bg-white border border-slate-300 rounded-md"
                />
              </label>
              <label className="block">
                <span className="block text-[11px] font-medium text-slate-600 mb-1">
                  End Trim ({unit})
                </span>
                <input
                  type="number"
                  min={0}
                  step={unit === 'in' ? 0.125 : 5}
                  value={input.trimAllowancePerEnd}
                  onChange={(e) =>
                    onChange({
                      ...input,
                      trimAllowancePerEnd: Math.max(0, Number(e.target.value) || 0),
                    })
                  }
                  className="w-full px-2 py-1 text-xs font-mono tabular-nums bg-white border border-slate-300 rounded-md"
                />
              </label>
            </div>
          </div>

          {/* Material & K-Factor */}
          <div className="p-4 space-y-3">
            <h2 className="text-xs font-semibold text-slate-900 uppercase tracking-wider">
              Sheet Alloy &amp; Pre-Bend K-Factor
            </h2>

            <div>
              <label
                htmlFor="shrink-material"
                className="block text-xs font-medium text-slate-600 mb-1"
              >
                Alloy / Grade
              </label>
              <select
                id="shrink-material"
                value={input.materialId}
                onChange={(e) => onChange({ ...input, materialId: e.target.value })}
                className="w-full px-2.5 py-1.5 text-sm bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:border-blue-500"
              >
                {MATERIAL_DATABASE.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name} ({m.grade})
                  </option>
                ))}
                <option value="custom">Custom Alloy Properties</option>
              </select>
            </div>

            {selectedMat ? (
              <div className="grid grid-cols-3 gap-2 bg-slate-50 border border-slate-200 rounded-md p-2 text-center">
                <div>
                  <div className="text-[10px] text-slate-500">Yield</div>
                  <div className="text-xs font-mono font-semibold text-slate-900 tabular-nums">
                    {convertStressFromMPa(selectedMat.yieldMPa, unit).toFixed(
                      unit === 'in' ? 1 : 0
                    )}{' '}
                    {stressUnitLabel(unit)}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-slate-500">Modulus E</div>
                  <div className="text-xs font-mono font-semibold text-slate-900 tabular-nums">
                    {convertModulusFromGPa(
                      selectedMat.elasticModulusGPa,
                      unit
                    ).toFixed(unit === 'in' ? 1 : 0)}{' '}
                    {modulusUnitLabel(unit)}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-slate-500">Jaw Max T</div>
                  <div
                    className={`text-xs font-mono font-semibold tabular-nums ${
                      result.capacityExceeded ? 'text-red-600' : 'text-emerald-700'
                    }`}
                  >
                    {result.maxRatedThickness.toFixed(dec)} {unit}
                  </div>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <label className="block">
                  <span className="block text-[11px] text-slate-600">Yield (MPa)</span>
                  <input
                    type="number"
                    value={input.customYieldMPa}
                    onChange={(e) =>
                      onChange({ ...input, customYieldMPa: Number(e.target.value) || 250 })
                    }
                    className="w-full px-2 py-1 text-xs font-mono border border-slate-300 rounded"
                  />
                </label>
                <label className="block">
                  <span className="block text-[11px] text-slate-600">E (GPa)</span>
                  <input
                    type="number"
                    value={input.customModulusGPa}
                    onChange={(e) =>
                      onChange({ ...input, customModulusGPa: Number(e.target.value) || 200 })
                    }
                    className="w-full px-2 py-1 text-xs font-mono border border-slate-300 rounded"
                  />
                </label>
              </div>
            )}

            <div className="flex items-center justify-between gap-2 pt-1">
              <span className="text-xs font-medium text-slate-600">Brake K-Factor</span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    onChange({
                      ...input,
                      kFactorMode: input.kFactorMode === 'auto' ? 'manual' : 'auto',
                    })
                  }
                  className="px-2 py-0.5 text-[11px] font-medium bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded cursor-pointer"
                >
                  {input.kFactorMode === 'auto' ? 'Auto DIN 6935' : 'Manual'}
                </button>
                <input
                  type="number"
                  min={0.2}
                  max={0.5}
                  step={0.01}
                  disabled={input.kFactorMode === 'auto'}
                  value={
                    input.kFactorMode === 'auto'
                      ? result.effectiveKFactor
                      : input.manualKFactor
                  }
                  onChange={(e) =>
                    onChange({
                      ...input,
                      manualKFactor: Math.min(
                        0.5,
                        Math.max(0.2, Number(e.target.value) || 0.38)
                      ),
                    })
                  }
                  className="w-16 px-2 py-0.5 text-xs font-mono text-right bg-white disabled:bg-slate-50 border border-slate-300 rounded"
                />
              </div>
            </div>
          </div>

          {/* Jaw Shrinker / Stretcher Machine Setup */}
          <div className="p-4 space-y-3">
            <h2 className="text-xs font-semibold text-slate-900 uppercase tracking-wider">
              Jaw Shrinker / Stretcher Setup
            </h2>

            <div>
              <span className="block text-xs font-medium text-slate-600 mb-1">
                Machine Class &amp; Capacity
              </span>
              <div className="grid grid-cols-3 gap-1 bg-slate-100 p-1 rounded-md border border-slate-200">
                {(
                  [
                    { id: 'benchtop', label: 'Benchtop' },
                    { id: 'heavy-cast', label: 'Heavy Cast' },
                    { id: 'pneumatic', label: 'Deep Throat' },
                  ] as Array<{ id: ShrinkStretchMachineClass; label: string }>
                ).map((mc) => (
                  <button
                    key={mc.id}
                    type="button"
                    onClick={() =>
                      onChange({
                        ...input,
                        machineClass: mc.id,
                        ...getMachinePresetDims(mc.id, unit),
                      })
                    }
                    className={`py-1 text-[11px] font-medium rounded transition-colors cursor-pointer ${
                      input.machineClass === mc.id
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {mc.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <label className="block">
                <span className="block text-[11px] font-medium text-slate-600 mb-1">
                  Jaw Width ({unit})
                </span>
                <input
                  type="number"
                  min={unit === 'in' ? 0.35 : 8}
                  step={unit === 'in' ? 0.05 : 1}
                  value={input.jawBiteWidth}
                  onChange={(e) =>
                    onChange({
                      ...input,
                      jawBiteWidth: Math.max(
                        unit === 'in' ? 0.3 : 8,
                        Number(e.target.value) || 0
                      ),
                    })
                  }
                  className="w-full px-2 py-1 text-xs font-mono tabular-nums bg-white border border-slate-300 rounded-md"
                />
              </label>
              <label className="block">
                <span className="block text-[11px] font-medium text-slate-600 mb-1">
                  Bite Depth ({unit})
                </span>
                <input
                  type="number"
                  min={unit === 'in' ? 0.15 : 4}
                  step={unit === 'in' ? 0.05 : 1}
                  value={input.jawBiteDepth}
                  onChange={(e) =>
                    onChange({
                      ...input,
                      jawBiteDepth: Math.max(
                        unit === 'in' ? 0.15 : 4,
                        Number(e.target.value) || 0
                      ),
                    })
                  }
                  className="w-full px-2 py-1 text-xs font-mono tabular-nums bg-white border border-slate-300 rounded-md"
                />
              </label>
              <label className="block">
                <span className="block text-[11px] font-medium text-slate-600 mb-1">
                  Throat ({unit})
                </span>
                <input
                  type="number"
                  min={unit === 'in' ? 0.4 : 10}
                  step={unit === 'in' ? 0.25 : 5}
                  value={input.jawThroatDepth}
                  onChange={(e) =>
                    onChange({
                      ...input,
                      jawThroatDepth: Math.max(
                        unit === 'in' ? 0.4 : 10,
                        Number(e.target.value) || 0
                      ),
                    })
                  }
                  className="w-full px-2 py-1 text-xs font-mono tabular-nums bg-white border border-slate-300 rounded-md"
                />
              </label>
            </div>

            <div>
              <span className="block text-xs font-medium text-slate-600 mb-1">
                Pass Overlap Strategy
              </span>
              <div className="grid grid-cols-3 gap-1 bg-slate-100 p-1 rounded-md border border-slate-200">
                {(
                  [
                    { id: 'gradual', label: 'Gradual (3+)' },
                    { id: 'standard', label: 'Standard (2+)' },
                    { id: 'aggressive', label: 'Heavy (1+)' },
                  ] as Array<{ id: ShrinkStretchPassStrategy; label: string }>
                ).map((ps) => (
                  <button
                    key={ps.id}
                    type="button"
                    onClick={() => onChange({ ...input, passStrategy: ps.id })}
                    className={`py-1 text-[11px] font-medium rounded transition-colors cursor-pointer ${
                      input.passStrategy === ps.id
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {ps.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </aside>

        {/* Right Visualization & Telemetry Column */}
        <div className="lg:col-span-8 xl:col-span-9 space-y-5">
          {/* Warnings */}
          {result.warnings.length > 0 && (
            <div className="bg-amber-50 border border-amber-200 rounded-lg px-4 py-3 text-xs text-amber-900 space-y-1.5">
              {result.warnings.map((w, idx) => (
                <div key={idx} className="flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  <span>{w}</span>
                </div>
              ))}
            </div>
          )}

          {/* Key Telemetry KPI Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="bg-white border border-slate-200 rounded-lg p-3.5">
              <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wider">
                Pre-Bend Flat Strip
              </div>
              <div className="text-lg font-mono font-bold text-slate-900 tabular-nums mt-0.5">
                {result.flatStripCutLength.toFixed(smallDec)} ×{' '}
                {result.flatStripWidth.toFixed(smallDec)}{' '}
                <span className="text-xs font-normal text-slate-500">{unit}</span>
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5 font-mono tabular-nums">
                Net heel {result.flatStripNetLength.toFixed(smallDec)} {unit} ·{' '}
                {convertMassFromKg(result.partMassKg, unit).toFixed(2)}{' '}
                {massUnitLabel(unit)}
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-lg p-3.5">
              <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wider">
                Edge Shrink / Stretch ΔL
              </div>
              <div className="text-lg font-mono font-bold text-blue-700 tabular-nums mt-0.5">
                {input.mode === 'stretch' ? '+' : input.mode === 'shrink' ? '−' : '±'}
                {result.totalEdgeDeltaLength.toFixed(dec)}{' '}
                <span className="text-xs font-normal text-slate-500">{unit}</span>
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5 font-mono tabular-nums">
                Max edge strain {result.maxAbsEdgeStrainPct.toFixed(1)}% (
                {result.strainRiskWarning ? 'High risk' : 'Safe'})
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-lg p-3.5">
              <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wider">
                Jaw Cycles &amp; Pitch
              </div>
              <div className="text-lg font-mono font-bold text-slate-900 tabular-nums mt-0.5">
                ~{result.totalEstimatedHits} bites{' '}
                <span className="text-xs font-normal text-slate-500">
                  ({result.recommendedPasses} passes)
                </span>
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5 font-mono tabular-nums">
                Step pitch {result.hitPitch.toFixed(smallDec)} {unit} ·{' '}
                {result.estimatedJawForceKN.toFixed(1)} kN
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-lg p-3.5">
              <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wider">
                Over-Curve &amp; Chord
              </div>
              <div className="text-lg font-mono font-bold text-slate-900 tabular-nums mt-0.5">
                R {result.primaryZone.overCurveHeelRadius.toFixed(smallDec)}{' '}
                <span className="text-xs font-normal text-slate-500">{unit}</span>
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5 font-mono tabular-nums">
                Chord {result.formedChordLength.toFixed(smallDec)} · Crown{' '}
                {result.formedSagitta.toFixed(smallDec)} {unit}
              </div>
            </div>
          </div>

          {/* View Switcher & Quick Exports */}
          <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-slate-200 rounded-lg px-4 py-2.5 no-print">
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-md">
                {(
                  [
                    { id: 'split', label: 'Split View' },
                    { id: 'formed', label: 'Formed Curve & Jaw' },
                    { id: 'flat', label: '1:1 Flat Strip & Marks' },
                  ] as const
                ).map((v) => (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => setViewMode(v.id)}
                    className={`px-3 py-1 text-xs font-medium rounded cursor-pointer transition-colors ${
                      viewMode === v.id
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {v.label}
                  </button>
                ))}
              </div>

              <label className="flex items-center gap-1.5 text-xs text-slate-600 cursor-pointer">
                <input
                  type="checkbox"
                  checked={showJawMarkers}
                  onChange={(e) => setShowJawMarkers(e.target.checked)}
                  className="rounded border-slate-300 text-blue-600"
                />
                Jaw Bite Ticks
              </label>
              <label className="flex items-center gap-1.5 text-xs text-slate-600 cursor-pointer">
                <input
                  type="checkbox"
                  checked={showJawDiagram}
                  onChange={(e) => setShowJawDiagram(e.target.checked)}
                  className="rounded border-slate-300 text-blue-600"
                />
                Jaw Throat Check
              </label>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => exportShrinkStretchTemplatePDF(input, result, unit, '1to1')}
                className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-md cursor-pointer"
                title="Download exact 1:1 actual-size PDF template (auto-tiled across sheets if larger than A4/Letter)"
              >
                <Download className="w-3.5 h-3.5" />
                1:1 Template PDF
              </button>
              <button
                type="button"
                onClick={() => exportShrinkStretchTemplatePDF(input, result, unit, 'fit-page')}
                className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-md cursor-pointer"
                title="Download single-page PDF scaled proportionally to fit A4 / US Letter paper"
              >
                <Download className="w-3.5 h-3.5" />
                Fit-to-Page PDF
              </button>
              <button
                type="button"
                onClick={() => exportShrinkStretchFlatSVG(input, result, unit)}
                className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:text-slate-900 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 text-blue-600" />
                1:1 SVG
              </button>
              <button
                type="button"
                onClick={() => exportShrinkStretchCAD(input, result, unit, '2d', 'dxf')}
                className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:text-slate-900 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer"
              >
                <FileCode2 className="w-3.5 h-3.5 text-blue-600" />
                2D DXF
              </button>
              <button
                type="button"
                onClick={() => exportShrinkStretchCAD(input, result, unit, '2d', 'dwg')}
                className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:text-slate-900 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer"
              >
                <FileCode2 className="w-3.5 h-3.5 text-indigo-600" />
                2D DWG
              </button>
              <button
                type="button"
                onClick={() => exportShrinkStretchCAD(input, result, unit, '2d', 'ai')}
                className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:text-slate-900 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer"
                title="Export 1:1 layered Adobe Illustrator (.ai) vector pattern"
              >
                <FileCode2 className="w-3.5 h-3.5 text-orange-600" />
                2D .AI
              </button>
              <button
                type="button"
                onClick={() => exportShrinkStretchCAD(input, result, unit, '3d', 'dxf')}
                className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:text-slate-900 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer"
              >
                <FileCode2 className="w-3.5 h-3.5 text-emerald-600" />
                3D DXF
              </button>
              <button
                type="button"
                onClick={() => exportShrinkStretchCAD(input, result, unit, '3d', 'dwg')}
                className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:text-slate-900 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer"
              >
                <FileCode2 className="w-3.5 h-3.5 text-emerald-700" />
                3D DWG
              </button>
              <button
                type="button"
                onClick={() => exportShrinkStretchStepIges(input, result, unit, 'step')}
                className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-teal-800 bg-teal-50 hover:bg-teal-100 border border-teal-200 rounded-md cursor-pointer"
                title="Export ISO 10303-21 STEP AP214 3D curved profile solid (.step)"
              >
                <FileCode2 className="w-3.5 h-3.5 text-teal-700" />
                3D STEP
              </button>
              <button
                type="button"
                onClick={() => exportShrinkStretchStepIges(input, result, unit, 'iges')}
                className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-cyan-800 bg-cyan-50 hover:bg-cyan-100 border border-cyan-200 rounded-md cursor-pointer"
                title="Export IGES 5.3 3D NURBS curved profile (.igs)"
              >
                <FileCode2 className="w-3.5 h-3.5 text-cyan-700" />
                3D IGES
              </button>
              <button
                type="button"
                onClick={() => exportShrinkStretchCSV(input, result, unit)}
                className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:text-slate-900 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer"
              >
                <FileSpreadsheet className="w-3.5 h-3.5 text-blue-600" />
                Setup CSV
              </button>
            </div>
          </div>

          {/* Engineering Drawings Canvas */}
          <div
            className={`grid gap-5 ${
              viewMode === 'split' ? 'grid-cols-1 xl:grid-cols-2' : 'grid-cols-1'
            }`}
          >
            {/* 1. Formed Sweep Plan & Jaw Cross-Section */}
            {(viewMode === 'split' || viewMode === 'formed') && (
              <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900">
                      1:1 Formed Curve Plan &amp; Jaw Action Zones
                    </h3>
                    <p className="text-[11px] text-slate-500">
                      Heel R={result.primaryZone.heelRadius.toFixed(smallDec)} {unit} ·
                      Edge R={result.primaryZone.edgeRadius.toFixed(smallDec)} {unit} ·
                      Chord {result.formedChordLength.toFixed(smallDec)} {unit}
                    </p>
                  </div>
                  <span
                    className={`text-[11px] font-mono px-2 py-0.5 rounded border ${
                      input.mode === 'shrink'
                        ? 'bg-red-50 text-red-700 border-red-200'
                        : input.mode === 'stretch'
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : 'bg-blue-50 text-blue-700 border-blue-200'
                    }`}
                  >
                    {input.mode === 'shrink'
                      ? 'SHRINK INWARD'
                      : input.mode === 'stretch'
                        ? 'STRETCH OUTWARD'
                        : 'S-CURVE COMPOUND'}
                  </span>
                </div>

                <div className="bg-slate-50 border border-slate-200 rounded-md p-2 flex items-center justify-center min-h-[270px]">
                  <svg
                    viewBox={formedSvg.viewBox}
                    className="w-full max-h-[330px]"
                    role="img"
                    aria-label="Formed curved flange plan view with shrink/stretch jaw bite markers"
                  >
                    {/* Chord reference line */}
                    <line
                      x1={formedSvg.chord.x1}
                      y1={formedSvg.chord.y1}
                      x2={formedSvg.chord.x2}
                      y2={formedSvg.chord.y2}
                      stroke="#94a3b8"
                      strokeWidth={formedSvg.strokeW * 0.8}
                      strokeDasharray={`${formedSvg.strokeW * 3} ${formedSvg.strokeW * 2}`}
                    />

                    {/* Formed Flange Fill */}
                    <polygon
                      points={formedSvg.flangePoly}
                      fill="#93c5fd"
                      fillOpacity={0.5}
                      stroke="#0f172a"
                      strokeWidth={formedSvg.strokeW * 1.25}
                      strokeLinejoin="round"
                    />

                    {/* Jaw Bite Markers */}
                    {showJawMarkers &&
                      formedSvg.tickMarks.map((tm, idx) => (
                        <line
                          key={idx}
                          x1={tm.x1}
                          y1={tm.y1}
                          x2={tm.x2}
                          y2={tm.y2}
                          stroke={tm.isShrink ? '#dc2626' : '#059669'}
                          strokeWidth={formedSvg.strokeW * 1.2}
                        />
                      ))}

                    {/* Standing Heel / Web Bend Line */}
                    <path
                      d={formedSvg.heelPath}
                      fill="none"
                      stroke="#1d4ed8"
                      strokeWidth={formedSvg.strokeW * 1.7}
                    />
                  </svg>
                </div>

                {/* Jaw Grip & Throat Clearance Schematic */}
                {showJawDiagram && (
                  <div className="bg-slate-50 border border-slate-200 rounded-md p-2.5">
                    <div className="flex items-center justify-between text-[10px] font-mono text-slate-600 mb-1">
                      <span>
                        JAW GRIP &amp; THROAT CHECK (Bite {input.jawBiteDepth.toFixed(1)} / Flange{' '}
                        {input.flangeWidth.toFixed(1)} / Throat {input.jawThroatDepth.toFixed(1)}{' '}
                        {unit})
                      </span>
                      <span
                        className={
                          result.throatClearanceWarning
                            ? 'text-red-600 font-semibold'
                            : 'text-emerald-700 font-semibold'
                        }
                      >
                        {result.throatClearanceWarning ? 'THROAT FOUL' : 'CLEARANCE OK'}
                      </span>
                    </div>
                    <svg viewBox={jawCrossSvg.viewBox} className="w-full max-h-[120px]">
                      {/* C-Frame Throat Depth Bracket */}
                      <rect
                        x={0}
                        y={-jawCrossSvg.wh * 1.1}
                        width={jawCrossSvg.throat}
                        height={jawCrossSvg.wh * 1.35}
                        fill="none"
                        stroke={result.throatClearanceWarning ? '#dc2626' : '#94a3b8'}
                        strokeWidth={jawCrossSvg.sw * 0.8}
                        strokeDasharray={`${jawCrossSvg.sw * 2.5} ${jawCrossSvg.sw * 2}`}
                      />
                      {/* Upper & Lower Serrated Jaw Blocks */}
                      <rect
                        x={0}
                        y={-jawCrossSvg.t - jawCrossSvg.wh * 0.35}
                        width={jawCrossSvg.bite}
                        height={jawCrossSvg.wh * 0.35}
                        fill={input.mode === 'stretch' ? '#a7f3d0' : '#fecaca'}
                        stroke="#0f172a"
                        strokeWidth={jawCrossSvg.sw}
                      />
                      <rect
                        x={0}
                        y={0}
                        width={jawCrossSvg.bite}
                        height={jawCrossSvg.wh * 0.35}
                        fill={input.mode === 'stretch' ? '#a7f3d0' : '#fecaca'}
                        stroke="#0f172a"
                        strokeWidth={jawCrossSvg.sw}
                      />
                      {/* Bent Sheet Section (Flange + Standing Web) */}
                      <path
                        d={`M 0 0 L ${jawCrossSvg.fw} 0 L ${jawCrossSvg.fw} ${-jawCrossSvg.wh} L ${jawCrossSvg.fw + jawCrossSvg.t} ${-jawCrossSvg.wh} L ${jawCrossSvg.fw + jawCrossSvg.t} ${jawCrossSvg.t} L 0 ${jawCrossSvg.t} Z`}
                        fill="#3b82f6"
                        fillOpacity={0.75}
                        stroke="#0f172a"
                        strokeWidth={jawCrossSvg.sw}
                      />
                      {input.sectionType === 'u-channel' && (
                        <rect
                          x={0}
                          y={-jawCrossSvg.wh}
                          width={jawCrossSvg.fw}
                          height={jawCrossSvg.t}
                          fill="#3b82f6"
                          fillOpacity={0.55}
                          stroke="#0f172a"
                          strokeWidth={jawCrossSvg.sw}
                        />
                      )}
                    </svg>
                  </div>
                )}
              </div>
            )}

            {/* 2. Pre-Bend Flat Strip Blank & Station Pitch Marks */}
            {(viewMode === 'split' || viewMode === 'flat') && (
              <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900">
                      Pre-Bend Flat Material Strip &amp; Jaw Bite Map
                    </h3>
                    <p className="text-[11px] text-slate-500">
                      Shear flat strip to {result.flatStripCutLength.toFixed(smallDec)} ×{' '}
                      {result.flatStripWidth.toFixed(smallDec)} {unit} · Bend 90° along dashed blue line(s)
                    </p>
                  </div>
                  <span className="text-[11px] font-mono px-2 py-0.5 bg-blue-50 text-blue-700 rounded border border-blue-200">
                    Pitch {result.hitPitch.toFixed(smallDec)} {unit}
                  </span>
                </div>

                <div className="bg-slate-50 border border-slate-200 rounded-md p-3 flex flex-col justify-between gap-2.5 min-h-[270px]">
                  <div className="flex-1 flex items-center justify-center w-full">
                    <svg
                      viewBox={flatStripSvg.viewBox}
                      className="w-full max-h-[270px]"
                      role="img"
                      aria-label="Flat sheet strip cutting and jaw bite pitch template"
                    >
                      {/* Main Cut Strip */}
                      <rect
                        x={0}
                        y={0}
                        width={flatStripSvg.len}
                        height={flatStripSvg.wid}
                        fill="#dbeafe"
                        fillOpacity={0.6}
                        stroke="#0f172a"
                        strokeWidth={flatStripSvg.strokeW * 1.4}
                      />

                      {/* Brake Bend Lines */}
                      {result.bendLineOffsets.map((yOff, i) => (
                        <line
                          key={i}
                          x1={0}
                          y1={flatStripSvg.wid - yOff}
                          x2={flatStripSvg.len}
                          y2={flatStripSvg.wid - yOff}
                          stroke="#2563eb"
                          strokeWidth={flatStripSvg.strokeW * 1.2}
                          strokeDasharray={`${flatStripSvg.strokeW * 3} ${flatStripSvg.strokeW * 2}`}
                        />
                      ))}

                      {/* End Trim Allowance Lines */}
                      {input.trimAllowancePerEnd > 0 && (
                        <>
                          <line
                            x1={input.trimAllowancePerEnd}
                            y1={0}
                            x2={input.trimAllowancePerEnd}
                            y2={flatStripSvg.wid}
                            stroke="#d97706"
                            strokeWidth={flatStripSvg.strokeW}
                            strokeDasharray={`${flatStripSvg.strokeW * 2.5} ${flatStripSvg.strokeW * 1.5}`}
                          />
                          <line
                            x1={flatStripSvg.len - input.trimAllowancePerEnd}
                            y1={0}
                            x2={flatStripSvg.len - input.trimAllowancePerEnd}
                            y2={flatStripSvg.wid}
                            stroke="#d97706"
                            strokeWidth={flatStripSvg.strokeW}
                            strokeDasharray={`${flatStripSvg.strokeW * 2.5} ${flatStripSvg.strokeW * 1.5}`}
                          />
                        </>
                      )}

                      {/* Jaw Bite Station Pitch Ticks */}
                      {showJawMarkers &&
                        result.hitMarkPositions.map((m, idx) => (
                          <line
                            key={idx}
                            x1={m.x}
                            y1={flatStripSvg.wid - flatStripSvg.tickH}
                            x2={m.x}
                            y2={flatStripSvg.wid}
                            stroke={m.action === 'shrink' ? '#dc2626' : '#059669'}
                            strokeWidth={flatStripSvg.strokeW}
                          />
                        ))}
                    </svg>
                  </div>

                  <div className="pt-2 border-t border-slate-200/80 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-mono font-semibold text-slate-900 tabular-nums">
                      Cut Strip: {result.flatStripCutLength.toFixed(smallDec)} ×{' '}
                      {result.flatStripWidth.toFixed(smallDec)} {unit} (T=
                      {input.thickness.toFixed(dec)} {unit})
                    </span>
                    <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-600">
                      <span className="inline-flex items-center gap-1.5">
                        <span className="w-3.5 border-t-2 border-dashed border-blue-600" />
                        Brake Bend
                      </span>
                      {input.trimAllowancePerEnd > 0 && (
                        <span className="inline-flex items-center gap-1.5">
                          <span className="w-3.5 border-t-2 border-dashed border-amber-600" />
                          End Trim
                        </span>
                      )}
                      {showJawMarkers && (
                        <span className="inline-flex items-center gap-1.5">
                          {input.mode === 's-curve' ? (
                            <span className="inline-flex items-center gap-0.5">
                              <span className="w-0.5 h-2.5 inline-block bg-red-600" />
                              <span className="w-0.5 h-2.5 inline-block bg-emerald-600" />
                            </span>
                          ) : (
                            <span
                              className={`w-0.5 h-2.5 inline-block ${
                                input.mode === 'stretch' ? 'bg-emerald-600' : 'bg-red-600'
                              }`}
                            />
                          )}
                          Jaw Bites
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Shop Forming Sequence Notes */}
                <div className="bg-slate-50 border border-slate-200 rounded-md p-3 text-xs text-slate-700 space-y-1">
                  <div className="font-semibold text-slate-900">
                    Shop Shrink / Stretch Forming Sequence
                  </div>
                  <p>
                    1. Shear blank to{' '}
                    <span className="font-mono font-semibold text-slate-900">
                      {result.flatStripCutLength.toFixed(smallDec)} ×{' '}
                      {result.flatStripWidth.toFixed(smallDec)} {unit}
                    </span>{' '}
                    and deburr/polish edges before bending the{' '}
                    {input.sectionType === 'u-channel' ? '90° U-channel' : '90° L-angle'} on the press brake (K={result.effectiveKFactor.toFixed(3)}).
                  </p>
                  <p>
                    2. Set jaw bite depth to{' '}
                    <span className="font-mono font-semibold">
                      {input.jawBiteDepth.toFixed(smallDec)} {unit}
                    </span>{' '}
                    and step every{' '}
                    <span className="font-mono font-semibold">
                      {result.hitPitch.toFixed(smallDec)} {unit}
                    </span>{' '}
                    across{' '}
                    <span className="font-mono font-semibold text-blue-700">
                      {result.recommendedPasses} gradual passes
                    </span>{' '}
                    (~{result.totalEstimatedHits} total bites), over-curving slightly to{' '}
                    <span className="font-mono font-semibold">
                      R {result.primaryZone.overCurveHeelRadius.toFixed(smallDec)} {unit}
                    </span>{' '}
                    before checking against the 1:1 sweep template.
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
