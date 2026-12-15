import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  Download,
  FileCode2,
  FilePlus2,
  FileSpreadsheet,
  Layers,
  RotateCcw,
} from 'lucide-react';
import { MATERIAL_DATABASE } from '../data/materials';
import {
  EngineeringAssumptionRow,
  PlateRollInput,
  PlateRollResult,
  RollMachineType,
  RollingDiameterRef,
  RollingProfileType,
  UnitSystem,
} from '../types/engineering';
import { EngineeringAssumptionTable } from './EngineeringAssumptionTable';
import {
  pushFlatPartToSheetNest,
  pushQuoteItemsToEstimator,
} from '../utils/workshopBridge';
import {
  convertMassFromKg,
  convertModulusFromGPa,
  convertStressFromMPa,
  massUnitLabel,
  modulusUnitLabel,
  stressUnitLabel,
} from '../utils/units';

interface PlateRollingWorkspaceProps {
  unit: UnitSystem;
  onUnitChange: (unit: UnitSystem) => void;
  input: PlateRollInput;
  onChange: (next: PlateRollInput) => void;
  result: PlateRollResult;
  onReset: () => void;
  onOpenSheetNesting?: () => void;
  onOpenJobQuote?: () => void;
}

type RollViewMode = 'split' | 'formed' | 'flat';

export const PlateRollingWorkspace: React.FC<PlateRollingWorkspaceProps> = ({
  unit,
  onUnitChange,
  input,
  onChange,
  result,
  onReset,
  onOpenSheetNesting,
  onOpenJobQuote,
}) => {
  const [viewMode, setViewMode] = useState<RollViewMode>('split');
  const [showNeutralAxis, setShowNeutralAxis] = useState(true);
  const [showRollerGeometry, setShowRollerGeometry] = useState(true);
  const [bridgeFlash, setBridgeFlash] = useState<'idle' | 'nest' | 'quote'>('idle');
  const [assumptionsVerified, setAssumptionsVerified] = useState(false);

  const selectedMat = useMemo(
    () => MATERIAL_DATABASE.find((m) => m.id === input.materialId),
    [input.materialId]
  );

  const dec = unit === 'in' ? 3 : 2;
  const smallDec = unit === 'in' ? 2 : 1;

  const applyPreset = (
    preset:
      | 'cone-100-50'
      | 'exhaust-3in'
      | 'half-tunnel'
      | 'heavy-bush'
      | 'drum-10in'
  ) => {
    const s = unit === 'in' ? 1 / 25.4 : 1;
    const r = (mm: number, d = unit === 'in' ? 3 : 1) => Number((mm * s).toFixed(d));
    if (preset === 'cone-100-50') {
      onChange({
        ...input,
        materialId: 'stainless-304',
        profileType: 'cone',
        diameterRef: 'od',
        targetDiameter: r(100),
        smallEndDiameter: r(50),
        thickness: r(1.5, unit === 'in' ? 3 : 2),
        length: r(120, unit === 'in' ? 2 : 0),
        sweepAngleDeg: 360,
        weldRootGap: r(0.8, unit === 'in' ? 3 : 2),
        machineType: 'initial-pinch',
        topRollDiameter: r(38),
        lowerRollCenterDist: r(58),
      });
    } else if (preset === 'exhaust-3in') {
      onChange({
        ...input,
        materialId: 'stainless-304',
        profileType: 'cylinder',
        diameterRef: 'od',
        targetDiameter: r(76.2),
        thickness: r(1.5, unit === 'in' ? 3 : 2),
        length: r(250, unit === 'in' ? 2 : 0),
        sweepAngleDeg: 360,
        weldRootGap: r(0.8, unit === 'in' ? 3 : 2),
        machineType: 'initial-pinch',
        topRollDiameter: r(50),
        lowerRollCenterDist: r(75),
      });
    } else if (preset === 'half-tunnel') {
      onChange({
        ...input,
        materialId: 'mild-steel-a36',
        profileType: 'arc-segment',
        diameterRef: 'id',
        targetDiameter: r(210),
        thickness: r(1.6, unit === 'in' ? 3 : 2),
        length: r(650, unit === 'in' ? 2 : 0),
        sweepAngleDeg: 180,
        weldRootGap: 0,
        machineType: 'initial-pinch',
        topRollDiameter: r(55),
        lowerRollCenterDist: r(85),
      });
    } else if (preset === 'heavy-bush') {
      onChange({
        ...input,
        materialId: 'mild-steel-a36',
        profileType: 'cylinder',
        diameterRef: 'id',
        targetDiameter: r(90),
        thickness: r(6.0, unit === 'in' ? 3 : 2),
        length: r(140, unit === 'in' ? 2 : 0),
        sweepAngleDeg: 360,
        weldRootGap: r(1.5, unit === 'in' ? 3 : 2),
        machineType: 'double-pinch',
        topRollDiameter: r(70),
        lowerRollCenterDist: r(110),
      });
    } else {
      onChange({
        ...input,
        materialId: 'mild-steel-a36',
        profileType: 'cylinder',
        diameterRef: 'od',
        targetDiameter: r(254),
        thickness: r(2.5, unit === 'in' ? 3 : 2),
        length: r(400, unit === 'in' ? 2 : 0),
        sweepAngleDeg: 360,
        weldRootGap: r(1.2, unit === 'in' ? 3 : 2),
        machineType: 'pyramid',
        topRollDiameter: r(75),
        lowerRollCenterDist: r(115),
      });
    }
  };

  // Compute SVG geometry for Rolled Cross-Section / 3-Roll Contact Diagram
  const formedSvg = useMemo(() => {
    const rOut = result.majorOD * 0.5;
    const rIn = result.majorID * 0.5;
    const rTopRoll = input.topRollDiameter * 0.5;
    const lowerSpan = Math.max(input.topRollDiameter * 1.05, input.lowerRollCenterDist);
    const botRollR = rTopRoll * 0.92;

    const maxR = Math.max(rOut, rTopRoll + botRollR * 2, lowerSpan * 0.6);
    const pad = maxR * 0.34;
    const vx = -(rOut + pad);
    const vy = -(rOut + pad);
    const vw = (rOut + pad) * 2;
    const vh = (rOut + pad) * 2;

    const toSvg = (p: { x: number; y: number }) =>
      `${p.x.toFixed(3)},${(-p.y).toFixed(3)}`;

    const outerPts = result.crossSectionOuter;
    const innerPts = [...result.crossSectionInner].reverse();
    const closedPoly = [...outerPts, ...innerPts].map(toSvg).join(' ');

    const neutralPath = result.crossSectionNeutral
      .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(3)} ${(-p.y).toFixed(3)}`)
      .join(' ');

    let minorRingPath = '';
    if (input.profileType === 'cone') {
      const rSmallOut = result.minorOD * 0.5;
      const rSmallIn = result.minorID * 0.5;
      minorRingPath = `M ${rSmallOut.toFixed(3)} 0 A ${rSmallOut.toFixed(3)} ${rSmallOut.toFixed(3)} 0 1 0 ${(-rSmallOut).toFixed(3)} 0 A ${rSmallOut.toFixed(3)} ${rSmallOut.toFixed(3)} 0 1 0 ${rSmallOut.toFixed(3)} 0 M ${rSmallIn.toFixed(3)} 0 A ${rSmallIn.toFixed(3)} ${rSmallIn.toFixed(3)} 0 1 1 ${(-rSmallIn).toFixed(3)} 0 A ${rSmallIn.toFixed(3)} ${rSmallIn.toFixed(3)} 0 1 1 ${rSmallIn.toFixed(3)} 0`;
    }

    // Top roll sits inside bottom of rolled circle (at y = -rIn + rTopRoll in math -> +rIn - rTopRoll in SVG)
    const topRollCy = -( -rIn + rTopRoll );
    const pinchOff = input.machineType === 'initial-pinch' ? lowerSpan * 0.22 : 0;
    const lowerYMath = -rOut - botRollR;
    const botRoll1Cx = -lowerSpan * 0.5 + pinchOff;
    const botRoll2Cx = lowerSpan * 0.5 + pinchOff;

    return {
      viewBox: `${vx.toFixed(2)} ${vy.toFixed(2)} ${vw.toFixed(2)} ${vh.toFixed(2)}`,
      closedPoly,
      neutralPath,
      minorRingPath,
      rOut,
      rIn,
      rTopRoll,
      botRollR,
      topRollCy,
      botRoll1Cx,
      botRoll2Cx,
      botRollCy: -lowerYMath,
      strokeW: Math.max(vw, vh) * 0.0045,
    };
  }, [result, input.topRollDiameter, input.lowerRollCenterDist, input.machineType, input.profileType]);

  // Compute SVG geometry for 1:1 Flat Blank Development (Rectangle OR Annular Cone Fan)
  const flatSvg = useMemo(() => {
    const bw = Math.max(1, result.blankWidth);
    const bh = Math.max(1, result.blankHeight);
    const padX = bw * 0.18;
    const padY = bh * 0.28;
    const vw = bw + padX * 2;
    const vh = bh + padY * 2;
    const strokeW = Math.max(vw, vh) * 0.0042;
    const labelSize = Math.max(vw, vh) * 0.032;

    if (input.profileType === 'cone' && result.coneLayout) {
      const cone = result.coneLayout;
      const pts = input.includePrebendTrim && cone.trimPts ? cone.trimPts : cone.flatPts;
      let minX = Infinity;
      for (const p of pts) {
        if (p.x < minX) minX = p.x;
      }
      const offX = -minX;
      const toSvg = (p: { x: number; y: number }) =>
        `${(p.x + offX).toFixed(3)},${(bh - p.y).toFixed(3)}`;

      // Radial quarter-arc scribe lines across the net cone fan (25%, 50%, 75%)
      const radialGuides: Array<{ x1: number; y1: number; x2: number; y2: number; deg: number }> = [];
      const halfCount = Math.floor(cone.flatPts.length / 2);
      const totalSweep = input.sweepAngleDeg || 360;
      if (halfCount > 4) {
        for (const frac of [0.25, 0.5, 0.75]) {
          const iOuter = Math.round(frac * (halfCount - 1));
          const iInner = cone.flatPts.length - 1 - iOuter;
          const pOut = cone.flatPts[iOuter];
          const pIn = cone.flatPts[iInner];
          if (pOut && pIn) {
            radialGuides.push({
              x1: pIn.x + offX,
              y1: bh - pIn.y,
              x2: pOut.x + offX,
              y2: bh - pOut.y,
              deg: Math.round(totalSweep * frac),
            });
          }
        }
      }

      return {
        isCone: true as const,
        viewBox: `${(-padX).toFixed(2)} ${(-padY).toFixed(2)} ${vw.toFixed(2)} ${vh.toFixed(2)}`,
        bw,
        bh,
        strokeW,
        labelSize,
        mainPoly: pts.map(toSvg).join(' '),
        netPoly: input.includePrebendTrim && cone.trimPts ? cone.flatPts.map(toSvg).join(' ') : '',
        radialGuides,
        cone,
      };
    }

    const trimOff = input.includePrebendTrim ? result.flatSpotPerEdge : 0;
    const scribes = [0.25, 0.5, 0.75].map((f) => ({
      deg: Math.round((input.profileType === 'cylinder' ? 360 : input.sweepAngleDeg) * f),
      x: trimOff + result.targetNeutralArcLength * f,
    }));

    return {
      isCone: false as const,
      viewBox: `${(-padX).toFixed(2)} ${(-padY).toFixed(2)} ${vw.toFixed(2)} ${vh.toFixed(2)}`,
      bw,
      bh,
      strokeW,
      labelSize,
      trimOff,
      scribes,
    };
  }, [result, input.profileType, input.includePrebendTrim, input.sweepAngleDeg]);

  // Cone Side Taper Elevation SVG (shown for cones)
  const coneElevationSvg = useMemo(() => {
    if (input.profileType !== 'cone') return null;
    const rBig = result.majorOD * 0.5;
    const rSmall = result.minorOD * 0.5;
    const h = input.length;
    const maxR = Math.max(rBig, rSmall);
    const pad = Math.max(h, maxR * 2) * 0.22;
    const vx = -pad;
    const vy = -(maxR + pad);
    const vw = h + pad * 2;
    const vh = maxR * 2 + pad * 2;
    const strokeW = Math.max(vw, vh) * 0.005;

    const poly = `0,${(-rBig).toFixed(2)} ${h.toFixed(2)},${(-rSmall).toFixed(2)} ${h.toFixed(2)},${rSmall.toFixed(2)} 0,${rBig.toFixed(2)}`;
    return {
      viewBox: `${vx.toFixed(2)} ${vy.toFixed(2)} ${vw.toFixed(2)} ${vh.toFixed(2)}`,
      poly,
      rBig,
      rSmall,
      h,
      strokeW,
    };
  }, [input.profileType, input.length, result.majorOD, result.minorOD]);

  return (
    <div className="max-w-[1600px] mx-auto px-4 sm:px-6 py-5 space-y-5">
      {/* Workspace Sub-Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <h1 className="text-xl font-semibold text-slate-900 tracking-tight">
            Plate &amp; Sheet Metal Rolling Workbench
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Roll flat sheet or steel plate into tubes, half-shells, and conical reducers — blank development, springback over-roll, &amp; roll tonnage
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Quick Fabrication Presets */}
          <div className="flex flex-wrap items-center gap-1 bg-slate-100 p-1 rounded-md border border-slate-200">
            {(
              [
                { id: 'cone-100-50', label: 'Cone 100→50 mm' },
                { id: 'exhaust-3in', label: '3" Pipe Tube' },
                { id: 'half-tunnel', label: '180° Half-Shell' },
                { id: 'heavy-bush', label: '6mm Plate Bush' },
                { id: 'drum-10in', label: '10" Drum Shell' },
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
          {/* Profile Geometry */}
          <div className="p-4 space-y-3">
            <h2 className="text-xs font-semibold text-slate-900 uppercase tracking-wider">
              Rolled Section Geometry
            </h2>

            <div>
              <span className="block text-xs font-medium text-slate-600 mb-1">
                Rolled Shape Type
              </span>
              <div className="grid grid-cols-3 gap-1 bg-slate-100 p-1 rounded-md border border-slate-200">
                {(
                  [
                    { id: 'cylinder', label: 'Full Tube' },
                    { id: 'arc-segment', label: 'Arc / Shell' },
                    { id: 'cone', label: 'Cone / Taper' },
                  ] as Array<{ id: RollingProfileType; label: string }>
                ).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() =>
                      onChange({
                        ...input,
                        profileType: t.id,
                        sweepAngleDeg:
                          t.id === 'cylinder'
                            ? 360
                            : t.id === 'arc-segment' && input.sweepAngleDeg >= 360
                              ? 180
                              : input.sweepAngleDeg,
                      })
                    }
                    className={`py-1.5 text-xs font-medium rounded transition-colors cursor-pointer ${
                      input.profileType === t.id
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <span className="block text-xs font-medium text-slate-600 mb-1">
                Diameter Specification Reference
              </span>
              <div className="grid grid-cols-3 gap-1 bg-slate-100 p-1 rounded-md border border-slate-200">
                {(
                  [
                    { id: 'od', label: 'Outside (OD)' },
                    { id: 'id', label: 'Inside (ID)' },
                    { id: 'mean', label: 'Mean Dia' },
                  ] as Array<{ id: RollingDiameterRef; label: string }>
                ).map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => onChange({ ...input, diameterRef: d.id })}
                    className={`py-1 text-[11px] font-medium rounded transition-colors cursor-pointer ${
                      input.diameterRef === d.id
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {d.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <label className="block">
                <span className="block text-xs font-medium text-slate-600 mb-1">
                  {input.profileType === 'cone'
                    ? `Large End ${input.diameterRef.toUpperCase()} (${unit})`
                    : `Target ${input.diameterRef.toUpperCase()} (${unit})`}
                </span>
                <input
                  type="number"
                  min={unit === 'in' ? 0.5 : 10}
                  step={unit === 'in' ? 0.125 : 1}
                  value={input.targetDiameter}
                  onChange={(e) =>
                    onChange({
                      ...input,
                      targetDiameter: Math.max(
                        unit === 'in' ? 0.4 : 8,
                        Number(e.target.value) || 0
                      ),
                    })
                  }
                  className="w-full px-2.5 py-1.5 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-md focus:outline-none focus:border-blue-500"
                />
              </label>

              {input.profileType === 'cone' ? (
                <label className="block">
                  <span className="block text-xs font-medium text-slate-600 mb-1">
                    Small End {input.diameterRef.toUpperCase()} ({unit})
                  </span>
                  <input
                    type="number"
                    min={unit === 'in' ? 0.4 : 8}
                    step={unit === 'in' ? 0.125 : 1}
                    value={input.smallEndDiameter}
                    onChange={(e) =>
                      onChange({
                        ...input,
                        smallEndDiameter: Math.max(
                          unit === 'in' ? 0.3 : 6,
                          Number(e.target.value) || 0
                        ),
                      })
                    }
                    className="w-full px-2.5 py-1.5 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-md focus:outline-none focus:border-blue-500"
                  />
                </label>
              ) : (
                <label className="block">
                  <span className="block text-xs font-medium text-slate-600 mb-1">
                    Plate Thickness T ({unit})
                  </span>
                  <input
                    type="number"
                    min={unit === 'in' ? 0.02 : 0.4}
                    step={unit === 'in' ? 0.01 : 0.25}
                    value={input.thickness}
                    onChange={(e) =>
                      onChange({
                        ...input,
                        thickness: Math.max(
                          unit === 'in' ? 0.015 : 0.3,
                          Number(e.target.value) || 0
                        ),
                      })
                    }
                    className="w-full px-2.5 py-1.5 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-md focus:outline-none focus:border-blue-500"
                  />
                </label>
              )}
            </div>

            {input.profileType === 'cone' && (
              <div className="grid grid-cols-2 gap-3">
                <label className="block">
                  <span className="block text-xs font-medium text-slate-600 mb-1">
                    Plate Thickness T ({unit})
                  </span>
                  <input
                    type="number"
                    min={unit === 'in' ? 0.02 : 0.4}
                    step={unit === 'in' ? 0.01 : 0.25}
                    value={input.thickness}
                    onChange={(e) =>
                      onChange({
                        ...input,
                        thickness: Math.max(
                          unit === 'in' ? 0.015 : 0.3,
                          Number(e.target.value) || 0
                        ),
                      })
                    }
                    className="w-full px-2.5 py-1.5 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-md focus:outline-none focus:border-blue-500"
                  />
                </label>
                <label className="block">
                  <span className="block text-xs font-medium text-slate-600 mb-1">
                    Axial Height H ({unit})
                  </span>
                  <input
                    type="number"
                    min={unit === 'in' ? 0.5 : 10}
                    step={unit === 'in' ? 0.25 : 5}
                    value={input.length}
                    onChange={(e) =>
                      onChange({
                        ...input,
                        length: Math.max(
                          unit === 'in' ? 0.5 : 10,
                          Number(e.target.value) || 0
                        ),
                      })
                    }
                    className="w-full px-2.5 py-1.5 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-md focus:outline-none focus:border-blue-500"
                  />
                </label>
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              {input.profileType !== 'cone' && (
                <label className="block">
                  <span className="block text-xs font-medium text-slate-600 mb-1">
                    Tube / Shell Length ({unit})
                  </span>
                  <input
                    type="number"
                    min={unit === 'in' ? 0.5 : 10}
                    step={unit === 'in' ? 0.5 : 10}
                    value={input.length}
                    onChange={(e) =>
                      onChange({
                        ...input,
                        length: Math.max(
                          unit === 'in' ? 0.5 : 10,
                          Number(e.target.value) || 0
                        ),
                      })
                    }
                    className="w-full px-2.5 py-1.5 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-md focus:outline-none focus:border-blue-500"
                  />
                </label>
              )}

              <label className="block">
                <span className="block text-xs font-medium text-slate-600 mb-1">
                  Seam Weld Gap ({unit})
                </span>
                <input
                  type="number"
                  min={0}
                  step={unit === 'in' ? 0.01 : 0.2}
                  value={input.weldRootGap}
                  onChange={(e) =>
                    onChange({
                      ...input,
                      weldRootGap: Math.max(0, Number(e.target.value) || 0),
                    })
                  }
                  className="w-full px-2.5 py-1.5 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-md focus:outline-none focus:border-blue-500"
                />
              </label>

              {input.profileType !== 'cylinder' && (
                <label className="block">
                  <span className="block text-xs font-medium text-slate-600 mb-1">
                    Roll Sweep Angle (°)
                  </span>
                  <input
                    type="number"
                    min={15}
                    max={360}
                    step={5}
                    value={input.sweepAngleDeg}
                    onChange={(e) =>
                      onChange({
                        ...input,
                        sweepAngleDeg: Math.min(
                          360,
                          Math.max(15, Number(e.target.value) || 180)
                        ),
                      })
                    }
                    className="w-full px-2.5 py-1.5 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-md focus:outline-none focus:border-blue-500"
                  />
                </label>
              )}
            </div>
          </div>

          {/* Material & K-Factor */}
          <div className="p-4 space-y-3">
            <h2 className="text-xs font-semibold text-slate-900 uppercase tracking-wider">
              Sheet / Plate Material
            </h2>

            <div>
              <label
                htmlFor="roll-material"
                className="block text-xs font-medium text-slate-600 mb-1"
              >
                Alloy / Grade
              </label>
              <select
                id="roll-material"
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
                  <div className="text-[10px] text-slate-500">Min R</div>
                  <div className="text-xs font-mono font-semibold text-slate-900 tabular-nums">
                    {selectedMat.minBendRadiusMultiplier}×T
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
              <span className="text-xs font-medium text-slate-600">K-Factor</span>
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
                  min={0.25}
                  max={0.5}
                  step={0.005}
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
                        Math.max(0.25, Number(e.target.value) || 0.48)
                      ),
                    })
                  }
                  className="w-16 px-2 py-0.5 text-xs font-mono text-right bg-white disabled:bg-slate-50 border border-slate-300 rounded"
                />
              </div>
            </div>
          </div>

          {/* Rolling Machine & Pre-Bend Setup */}
          <div className="p-4 space-y-3">
            <h2 className="text-xs font-semibold text-slate-900 uppercase tracking-wider">
              Roller Machine &amp; Pre-Bend
            </h2>

            <div>
              <span className="block text-xs font-medium text-slate-600 mb-1">
                Roller Configuration
              </span>
              <div className="grid grid-cols-3 gap-1 bg-slate-100 p-1 rounded-md border border-slate-200">
                {(
                  [
                    { id: 'initial-pinch', label: 'Initial Pinch' },
                    { id: 'double-pinch', label: 'Double Pinch' },
                    { id: 'pyramid', label: '3-Roll Pyramid' },
                  ] as Array<{ id: RollMachineType; label: string }>
                ).map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => onChange({ ...input, machineType: m.id })}
                    className={`py-1 text-[11px] font-medium rounded transition-colors cursor-pointer ${
                      input.machineType === m.id
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <label className="block">
                <span className="block text-xs font-medium text-slate-600 mb-1">
                  Top Roll Dia ({unit})
                </span>
                <input
                  type="number"
                  min={unit === 'in' ? 0.5 : 10}
                  step={unit === 'in' ? 0.25 : 5}
                  value={input.topRollDiameter}
                  onChange={(e) =>
                    onChange({
                      ...input,
                      topRollDiameter: Math.max(
                        unit === 'in' ? 0.5 : 10,
                        Number(e.target.value) || 0
                      ),
                    })
                  }
                  className="w-full px-2.5 py-1.5 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-md focus:outline-none focus:border-blue-500"
                />
              </label>
              <label className="block">
                <span className="block text-xs font-medium text-slate-600 mb-1">
                  Bottom Span ({unit})
                </span>
                <input
                  type="number"
                  min={unit === 'in' ? 0.75 : 15}
                  step={unit === 'in' ? 0.25 : 5}
                  value={input.lowerRollCenterDist}
                  onChange={(e) =>
                    onChange({
                      ...input,
                      lowerRollCenterDist: Math.max(
                        unit === 'in' ? 0.75 : 15,
                        Number(e.target.value) || 0
                      ),
                    })
                  }
                  className="w-full px-2.5 py-1.5 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-md focus:outline-none focus:border-blue-500"
                />
              </label>
            </div>

            <label className="flex items-start gap-2 pt-1 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={input.includePrebendTrim}
                onChange={(e) =>
                  onChange({ ...input, includePrebendTrim: e.target.checked })
                }
                className="mt-0.5 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
              />
              <span className="text-xs text-slate-700 leading-snug">
                Add sacrificial flat-end trim allowance (
                <span className="font-mono font-semibold">
                  +{ (result.flatSpotPerEdge * 2).toFixed(smallDec) } {unit}
                </span>{' '}
                total to shear &amp; trim after rolling)
              </span>
            </label>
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

          {/* Key Engineering Telemetry Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="bg-white border border-slate-200 rounded-lg p-3.5">
              <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wider">
                Shear Blank Size
              </div>
              <div className="text-lg font-mono font-bold text-slate-900 tabular-nums mt-0.5">
                {result.blankWidth.toFixed(smallDec)} × {result.blankHeight.toFixed(smallDec)}{' '}
                <span className="text-xs font-normal text-slate-500">{unit}</span>
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5 font-mono tabular-nums">
                Net arc {result.targetNeutralArcLength.toFixed(dec)} {unit} · K=
                {result.effectiveKFactor.toFixed(3)}
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-lg p-3.5">
              <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wider">
                Over-Roll Target
              </div>
              <div className="text-lg font-mono font-bold text-blue-700 tabular-nums mt-0.5">
                ID {result.overRollTargetID.toFixed(smallDec)}{' '}
                <span className="text-xs font-normal text-slate-500">{unit}</span>
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5 font-mono tabular-nums">
                OD {result.overRollTargetOD.toFixed(smallDec)} {unit} · +
                {result.springbackAngleDeg.toFixed(1)}° springback
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-lg p-3.5">
              <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wider">
                Flat Spot / Pre-Bend
              </div>
              <div className="text-lg font-mono font-bold text-slate-900 tabular-nums mt-0.5">
                {result.flatSpotPerEdge.toFixed(smallDec)}{' '}
                <span className="text-xs font-normal text-slate-500">{unit}/edge</span>
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5 font-mono tabular-nums">
                Min roll ID {result.minRollableId.toFixed(smallDec)} {unit}
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-lg p-3.5">
              <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wider">
                Roll Load &amp; Mass
              </div>
              <div className="text-lg font-mono font-bold text-slate-900 tabular-nums mt-0.5">
                {result.requiredBendingForceKN.toFixed(1)}{' '}
                <span className="text-xs font-normal text-slate-500">
                  kN ({result.requiredBendingForceUS.toFixed(1)} t)
                </span>
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5 font-mono tabular-nums">
                {convertMassFromKg(result.partMassKg, unit).toFixed(2)}{' '}
                {massUnitLabel(unit)} · {result.outerFiberStrainPct.toFixed(1)}% strain
              </div>
            </div>
          </div>

          {/* Cone Flat-Layout Compass & Layout Card */}
          {input.profileType === 'cone' && result.coneLayout && (
            <div className="bg-blue-50/70 border border-blue-200 rounded-lg px-4 py-3 flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="text-xs font-semibold text-blue-950 uppercase tracking-wider">
                  Conical Reducer Flat-Fan Development ({result.majorOD.toFixed(1)} →{' '}
                  {result.minorOD.toFixed(1)} {unit} OD)
                </div>
                <p className="text-xs text-blue-800 mt-0.5">
                  Scribe two concentric arcs from the common apex using trammel points at{' '}
                  <strong className="font-mono">R1</strong> and{' '}
                  <strong className="font-mono">R2</strong> separated by included sector angle{' '}
                  <strong className="font-mono">θ</strong>.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-4 text-xs font-mono">
                <div>
                  <span className="text-blue-700 block text-[10px]">Inner Arc R1</span>
                  <strong className="text-blue-950">
                    {result.coneLayout.neutralR1.toFixed(dec)} {unit}
                  </strong>
                </div>
                <div>
                  <span className="text-blue-700 block text-[10px]">Outer Arc R2</span>
                  <strong className="text-blue-950">
                    {result.coneLayout.neutralR2.toFixed(dec)} {unit}
                  </strong>
                </div>
                <div>
                  <span className="text-blue-700 block text-[10px]">Slant S</span>
                  <strong className="text-blue-950">
                    {result.coneLayout.slantHeight.toFixed(dec)} {unit}
                  </strong>
                </div>
                <div>
                  <span className="text-blue-700 block text-[10px]">Sector Angle θ</span>
                  <strong className="text-blue-950">
                    {result.coneLayout.sectorAngleDeg.toFixed(2)}°
                  </strong>
                </div>
                <div>
                  <span className="text-blue-700 block text-[10px]">Chord Width</span>
                  <strong className="text-blue-950">
                    {result.coneLayout.chordWidth.toFixed(dec)} {unit}
                  </strong>
                </div>
              </div>
            </div>
          )}

          {/* View Switcher & Quick Exports */}
          <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-slate-200 rounded-lg px-4 py-2.5 no-print">
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-md">
                {(
                  [
                    { id: 'split', label: 'Split View' },
                    { id: 'formed', label: 'Rolled Section' },
                    { id: 'flat', label: '1:1 Flat Pattern' },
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
                  checked={showNeutralAxis}
                  onChange={(e) => setShowNeutralAxis(e.target.checked)}
                  className="rounded border-slate-300 text-blue-600"
                />
                Neutral Axis
              </label>
              <label className="flex items-center gap-1.5 text-xs text-slate-600 cursor-pointer">
                <input
                  type="checkbox"
                  checked={showRollerGeometry}
                  onChange={(e) => setShowRollerGeometry(e.target.checked)}
                  className="rounded border-slate-300 text-blue-600"
                />
                3-Roll Envelope
              </label>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() =>
                  void import('../utils/exporters').then(({ exportRollingTemplatePDF }) =>
                    exportRollingTemplatePDF(input, result, unit, '1to1')
                  )
                }
                className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-md cursor-pointer whitespace-nowrap"
                title="Download exact 1:1 actual-size PDF template (auto-tiled across sheets if larger than A4/Letter)"
              >
                <Download className="w-3.5 h-3.5" />
                1:1 Template PDF
              </button>
              <button
                type="button"
                onClick={() =>
                  void import('../utils/exporters').then(({ exportRollingTemplatePDF }) =>
                    exportRollingTemplatePDF(input, result, unit, 'fit-page')
                  )
                }
                className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-md cursor-pointer whitespace-nowrap"
                title="Download single-page PDF scaled proportionally to fit A4 / US Letter paper"
              >
                <Download className="w-3.5 h-3.5" />
                Fit-to-Page PDF
              </button>
              <button
                type="button"
                onClick={() =>
                  void import('../utils/exporters').then(({ exportRollingFlatSVG }) =>
                    exportRollingFlatSVG(input, result, unit)
                  )
                }
                className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:text-slate-900 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5 text-blue-600" />
                1:1 SVG
              </button>
              <button
                type="button"
                onClick={() =>
                  void import('../utils/exporters').then(({ exportRollingCAD }) =>
                    exportRollingCAD(input, result, unit, '2d', 'dxf')
                  )
                }
                className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:text-slate-900 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer whitespace-nowrap"
              >
                <FileCode2 className="w-3.5 h-3.5 text-blue-600" />
                2D DXF
              </button>
              <button
                type="button"
                onClick={() =>
                  void import('../utils/exporters').then(({ exportRollingCAD }) =>
                    exportRollingCAD(input, result, unit, '2d', 'dwg')
                  )
                }
                className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:text-slate-900 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer whitespace-nowrap"
              >
                <FileCode2 className="w-3.5 h-3.5 text-indigo-600" />
                2D DWG
              </button>
              <button
                type="button"
                onClick={() =>
                  void import('../utils/exporters').then(({ exportRollingCAD }) =>
                    exportRollingCAD(input, result, unit, '2d', 'ai')
                  )
                }
                className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:text-slate-900 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer whitespace-nowrap"
                title="Export 1:1 layered Adobe Illustrator (.ai) vector pattern"
              >
                <FileCode2 className="w-3.5 h-3.5 text-orange-600" />
                2D .AI
              </button>
              <button
                type="button"
                onClick={() =>
                  void import('../utils/exporters').then(({ exportRollingCAD }) =>
                    exportRollingCAD(input, result, unit, '3d', 'dxf')
                  )
                }
                className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:text-slate-900 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer whitespace-nowrap"
              >
                <FileCode2 className="w-3.5 h-3.5 text-emerald-600" />
                3D DXF
              </button>
              <button
                type="button"
                onClick={() =>
                  void import('../utils/exporters').then(({ exportRollingCAD }) =>
                    exportRollingCAD(input, result, unit, '3d', 'dwg')
                  )
                }
                className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:text-slate-900 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer whitespace-nowrap"
              >
                <FileCode2 className="w-3.5 h-3.5 text-emerald-700" />
                3D DWG
              </button>
              <button
                type="button"
                onClick={() =>
                  void import('../utils/stepIgesExporter').then(({ exportRollingStepIges }) =>
                    exportRollingStepIges(input, result, unit, 'step')
                  )
                }
                className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-teal-800 bg-teal-50 hover:bg-teal-100 border border-teal-200 rounded-md cursor-pointer whitespace-nowrap shrink-0"
                title="Export ISO 10303-21 STEP AP214 3D rolled shell solid (.step)"
              >
                <FileCode2 className="w-3.5 h-3.5 text-teal-700" />
                3D STEP
              </button>
              <button
                type="button"
                onClick={() =>
                  void import('../utils/stepIgesExporter').then(({ exportRollingStepIges }) =>
                    exportRollingStepIges(input, result, unit, 'iges')
                  )
                }
                className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-cyan-800 bg-cyan-50 hover:bg-cyan-100 border border-cyan-200 rounded-md cursor-pointer whitespace-nowrap shrink-0"
                title="Export IGES 5.3 3D exact NURBS rolled shell (.igs)"
              >
                <FileCode2 className="w-3.5 h-3.5 text-cyan-700" />
                3D IGES
              </button>
              <button
                type="button"
                onClick={() =>
                  void import('../utils/exporters').then(({ exportRollingCSV }) =>
                    exportRollingCSV(input, result, unit)
                  )
                }
                className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:text-slate-900 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer whitespace-nowrap"
              >
                <FileSpreadsheet className="w-3.5 h-3.5 text-blue-600" />
                Setup CSV
              </button>
              <button
                type="button"
                onClick={() => {
                  const mmScale = unit === 'in' ? 25.4 : 1;
                  const wMm = result.blankWidth * mmScale;
                  const hMm = result.blankHeight * mmScale;
                  const conePts =
                    input.profileType === 'cone' && result.coneLayout
                      ? input.includePrebendTrim && result.coneLayout.trimPts
                        ? result.coneLayout.trimPts
                        : result.coneLayout.flatPts
                      : null;
                  const outerOutline = conePts
                    ? conePts.map((p) => ({ x: p.x * mmScale, y: p.y * mmScale }))
                    : [
                        { x: 0, y: 0 },
                        { x: wMm, y: 0 },
                        { x: wMm, y: hMm },
                        { x: 0, y: hMm },
                      ];
                  pushFlatPartToSheetNest({
                    sourceTool: 'Plate Rolling',
                    name:
                      input.profileType === 'cone'
                        ? `Rolled Cone (${Math.round(result.majorOD * mmScale)}→${Math.round(result.minorOD * mmScale)}mm)`
                        : `Rolled Shell Ø${Math.round(result.majorOD * mmScale)}×${Math.round(input.length * mmScale)}mm`,
                    qty: 1,
                    widthMm: wMm,
                    heightMm: hMm,
                    thicknessMm: input.thickness * mmScale,
                    materialLabel: `${(input.thickness * mmScale).toFixed(1)}mm ${selectedMat?.grade || input.materialId}`,
                    outerOutline,
                    holes: [],
                    bendLines: [],
                  });
                  setBridgeFlash('nest');
                  setTimeout(() => setBridgeFlash('idle'), 2200);
                }}
                className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-blue-800 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-md cursor-pointer whitespace-nowrap shrink-0"
                title="Add rolled flat blank or cone frustum layout to the Multi-Part 2D Sheet Nesting queue"
              >
                <Layers className="w-3.5 h-3.5 text-blue-600" />
                {bridgeFlash === 'nest' ? 'Added to Nest!' : 'Add to Sheet Nest'}
              </button>
              <button
                type="button"
                onClick={() => {
                  const mmScale = unit === 'in' ? 25.4 : 1;
                  pushQuoteItemsToEstimator([
                    {
                      category: 'sheet-plate',
                      description: `${(input.thickness * mmScale).toFixed(1)}mm ${selectedMat?.grade || input.materialId} Rolled ${input.profileType === 'cone' ? 'Cone' : 'Shell'} (Blank ${Math.round(result.blankWidth * mmScale)}×${Math.round(result.blankHeight * mmScale)}mm)`,
                      qty: 1,
                      unitLabel: 'pc',
                      unitCost: Math.max(15, Math.round(result.partMassKg * 16 + 10)),
                      unitWeightKg: Number(result.partMassKg.toFixed(3)),
                    },
                  ]);
                  setBridgeFlash('quote');
                  setTimeout(() => setBridgeFlash('idle'), 2200);
                }}
                className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-md cursor-pointer whitespace-nowrap shrink-0"
                title="Add rolled blank item to Ref 30 Job Quote BOM"
              >
                <FilePlus2 className="w-3.5 h-3.5 text-emerald-600" />
                {bridgeFlash === 'quote' ? 'Added to Quote!' : 'Add to Quote'}
              </button>
              {bridgeFlash === 'nest' && onOpenSheetNesting && (
                <button
                  type="button"
                  onClick={onOpenSheetNesting}
                  className="flex items-center gap-1 px-2 py-1.5 text-xs font-semibold text-blue-700 hover:underline cursor-pointer whitespace-nowrap"
                >
                  Open Nest
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
              )}
              {bridgeFlash === 'quote' && onOpenJobQuote && (
                <button
                  type="button"
                  onClick={onOpenJobQuote}
                  className="flex items-center gap-1 px-2 py-1.5 text-xs font-semibold text-emerald-700 hover:underline cursor-pointer whitespace-nowrap"
                >
                  Open Quote
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Engineering Drawings Canvas */}
          <div
            className={`grid gap-5 ${
              viewMode === 'split' ? 'grid-cols-1 xl:grid-cols-2' : 'grid-cols-1'
            }`}
          >
            {/* 1. Rolled Section & 3-Roll Envelope */}
            {(viewMode === 'split' || viewMode === 'formed') && (
              <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900">
                      Rolled Cross-Section &amp; Roller Pinch Envelope
                    </h3>
                    <p className="text-[11px] text-slate-500">
                      OD {result.majorOD.toFixed(smallDec)} {unit} · ID{' '}
                      {result.majorID.toFixed(smallDec)} {unit} · Wall{' '}
                      {input.thickness.toFixed(dec)} {unit} (D/T{' '}
                      {result.dOverTRatio.toFixed(1)})
                    </p>
                  </div>
                  <span className="text-[11px] font-mono px-2 py-0.5 bg-slate-100 text-slate-700 rounded border border-slate-200">
                    {input.profileType === 'cylinder'
                      ? '360° Closed'
                      : input.profileType === 'cone'
                        ? `${result.majorOD.toFixed(0)}→${result.minorOD.toFixed(0)} ${unit}`
                        : `${input.sweepAngleDeg}° Arc`}
                  </span>
                </div>

                <div className="bg-slate-50 border border-slate-200 rounded-md p-2 flex items-center justify-center min-h-[280px]">
                  <svg
                    viewBox={formedSvg.viewBox}
                    className="w-full max-h-[340px]"
                    role="img"
                    aria-label="Rolled tube cross-section and 3-roll machine contact diagram"
                  >
                    {/* Optional 3-Roll Machine Circles */}
                    {showRollerGeometry && (
                      <g opacity={0.42}>
                        <circle
                          cx={0}
                          cy={formedSvg.topRollCy}
                          r={formedSvg.rTopRoll}
                          fill="#cbd5e1"
                          stroke="#475569"
                          strokeWidth={formedSvg.strokeW}
                          strokeDasharray={`${formedSvg.strokeW * 3} ${formedSvg.strokeW * 2}`}
                        />
                        <circle
                          cx={formedSvg.botRoll1Cx}
                          cy={formedSvg.botRollCy}
                          r={formedSvg.botRollR}
                          fill="#e2e8f0"
                          stroke="#64748b"
                          strokeWidth={formedSvg.strokeW}
                        />
                        <circle
                          cx={formedSvg.botRoll2Cx}
                          cy={formedSvg.botRollCy}
                          r={formedSvg.botRollR}
                          fill="#e2e8f0"
                          stroke="#64748b"
                          strokeWidth={formedSvg.strokeW}
                        />
                      </g>
                    )}

                    {/* Rolled Plate Wall */}
                    <polygon
                      points={formedSvg.closedPoly}
                      fill="#93c5fd"
                      fillOpacity={0.55}
                      stroke="#0f172a"
                      strokeWidth={formedSvg.strokeW * 1.4}
                      strokeLinejoin="round"
                    />

                    {/* Cone Small-End Reference Ring */}
                    {input.profileType === 'cone' && formedSvg.minorRingPath && (
                      <path
                        d={formedSvg.minorRingPath}
                        fill="#bfdbfe"
                        fillOpacity={0.38}
                        fillRule="evenodd"
                        stroke="#0369a1"
                        strokeWidth={formedSvg.strokeW}
                        strokeDasharray={`${formedSvg.strokeW * 2.5} ${formedSvg.strokeW * 1.8}`}
                      />
                    )}

                    {/* Neutral Axis Circle */}
                    {showNeutralAxis && (
                      <path
                        d={formedSvg.neutralPath}
                        fill="none"
                        stroke="#dc2626"
                        strokeWidth={formedSvg.strokeW}
                        strokeDasharray={`${formedSvg.strokeW * 3} ${formedSvg.strokeW * 2}`}
                      />
                    )}

                    {/* Center Crosshair */}
                    <line
                      x1={-formedSvg.rOut * 0.25}
                      y1={0}
                      x2={formedSvg.rOut * 0.25}
                      y2={0}
                      stroke="#64748b"
                      strokeWidth={formedSvg.strokeW * 0.8}
                    />
                    <line
                      x1={0}
                      y1={-formedSvg.rOut * 0.25}
                      x2={0}
                      y2={formedSvg.rOut * 0.25}
                      stroke="#64748b"
                      strokeWidth={formedSvg.strokeW * 0.8}
                    />
                  </svg>
                </div>

                {/* Cone Side Elevation Taper strip */}
                {coneElevationSvg && (
                  <div className="bg-slate-50 border border-slate-200 rounded-md p-2">
                    <div className="text-[10px] font-mono text-slate-500 uppercase mb-1">
                      Conical Taper Side Elevation (Height {coneElevationSvg.h.toFixed(smallDec)}{' '}
                      {unit} · {result.majorOD.toFixed(1)} → {result.minorOD.toFixed(1)} {unit})
                    </div>
                    <svg
                      viewBox={coneElevationSvg.viewBox}
                      className="w-full max-h-[120px]"
                    >
                      <line
                        x1={-coneElevationSvg.h * 0.08}
                        y1={0}
                        x2={coneElevationSvg.h * 1.08}
                        y2={0}
                        stroke="#94a3b8"
                        strokeWidth={coneElevationSvg.strokeW * 0.7}
                        strokeDasharray={`${coneElevationSvg.strokeW * 3} ${coneElevationSvg.strokeW * 2}`}
                      />
                      <polygon
                        points={coneElevationSvg.poly}
                        fill="#93c5fd"
                        fillOpacity={0.45}
                        stroke="#0f172a"
                        strokeWidth={coneElevationSvg.strokeW * 1.3}
                      />
                    </svg>
                  </div>
                )}
              </div>
            )}

            {/* 2. Flat Blank Development Pattern */}
            {(viewMode === 'split' || viewMode === 'flat') && (
              <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900">
                      {input.profileType === 'cone'
                        ? '1:1 Conical Annular Sector Blank'
                        : '1:1 Flat Sheet / Plate Blank Pattern'}
                    </h3>
                    <p className="text-[11px] text-slate-500">
                      Bounding sheet: {result.blankWidth.toFixed(smallDec)} ×{' '}
                      {result.blankHeight.toFixed(smallDec)} {unit} · Weld root gap{' '}
                      {input.weldRootGap.toFixed(dec)} {unit}
                    </p>
                  </div>
                  <span className="text-[11px] font-mono px-2 py-0.5 bg-blue-50 text-blue-700 rounded border border-blue-200">
                    {input.includePrebendTrim ? 'With Trim Tabs' : 'Net Pattern'}
                  </span>
                </div>

                <div className="bg-slate-50 border border-slate-200 rounded-md p-2 flex items-center justify-center min-h-[280px]">
                  <svg
                    viewBox={flatSvg.viewBox}
                    className="w-full max-h-[340px]"
                    role="img"
                    aria-label="Flat blank development pattern"
                  >
                    {/* Rectangular bounding sheet outline */}
                    <rect
                      x={0}
                      y={0}
                      width={flatSvg.bw}
                      height={flatSvg.bh}
                      fill="none"
                      stroke="#cbd5e1"
                      strokeWidth={flatSvg.strokeW * 0.8}
                      strokeDasharray={`${flatSvg.strokeW * 2.5} ${flatSvg.strokeW * 2}`}
                    />

                    {flatSvg.isCone ? (
                      <>
                        <polygon
                          points={flatSvg.mainPoly}
                          fill="#dbeafe"
                          fillOpacity={0.65}
                          stroke="#0f172a"
                          strokeWidth={flatSvg.strokeW * 1.4}
                          strokeLinejoin="round"
                        />
                        {flatSvg.netPoly && (
                          <polygon
                            points={flatSvg.netPoly}
                            fill="none"
                            stroke="#d97706"
                            strokeWidth={flatSvg.strokeW}
                            strokeDasharray={`${flatSvg.strokeW * 2.5} ${flatSvg.strokeW * 1.8}`}
                          />
                        )}
                        {flatSvg.radialGuides.map((g) => (
                          <g key={g.deg}>
                            <line
                              x1={g.x1}
                              y1={g.y1}
                              x2={g.x2}
                              y2={g.y2}
                              stroke="#2563eb"
                              strokeWidth={flatSvg.strokeW * 0.9}
                              strokeDasharray={`${flatSvg.strokeW * 2.5} ${flatSvg.strokeW * 1.8}`}
                            />
                            <text
                              x={g.x2}
                              y={g.y2 - flatSvg.labelSize * 0.35}
                              fontSize={flatSvg.labelSize * 0.72}
                              fontFamily="monospace"
                              textAnchor="middle"
                              fill="#1d4ed8"
                            >
                              {g.deg}°
                            </text>
                          </g>
                        ))}
                      </>
                    ) : (
                      <>
                        <rect
                          x={0}
                          y={0}
                          width={flatSvg.bw}
                          height={flatSvg.bh}
                          fill="#dbeafe"
                          fillOpacity={0.6}
                          stroke="#0f172a"
                          strokeWidth={flatSvg.strokeW * 1.4}
                        />
                        {input.includePrebendTrim && (
                          <>
                            <line
                              x1={flatSvg.trimOff}
                              y1={0}
                              x2={flatSvg.trimOff}
                              y2={flatSvg.bh}
                              stroke="#d97706"
                              strokeWidth={flatSvg.strokeW}
                              strokeDasharray={`${flatSvg.strokeW * 2.5} ${flatSvg.strokeW * 1.5}`}
                            />
                            <line
                              x1={flatSvg.bw - flatSvg.trimOff}
                              y1={0}
                              x2={flatSvg.bw - flatSvg.trimOff}
                              y2={flatSvg.bh}
                              stroke="#d97706"
                              strokeWidth={flatSvg.strokeW}
                              strokeDasharray={`${flatSvg.strokeW * 2.5} ${flatSvg.strokeW * 1.5}`}
                            />
                          </>
                        )}
                        {flatSvg.scribes.map((sc) => (
                          <g key={sc.deg}>
                            <line
                              x1={sc.x}
                              y1={0}
                              x2={sc.x}
                              y2={flatSvg.bh}
                              stroke="#2563eb"
                              strokeWidth={flatSvg.strokeW * 0.9}
                              strokeDasharray={`${flatSvg.strokeW * 3} ${flatSvg.strokeW * 2}`}
                            />
                            <text
                              x={sc.x}
                              y={-flatSvg.labelSize * 0.35}
                              fontSize={flatSvg.labelSize * 0.72}
                              fontFamily="monospace"
                              textAnchor="middle"
                              fill="#1d4ed8"
                            >
                              {sc.deg}°
                            </text>
                          </g>
                        ))}
                      </>
                    )}

                    {/* Overall Blank Width & Height Dimension Labels */}
                    <text
                      x={flatSvg.bw * 0.5}
                      y={flatSvg.bh + flatSvg.labelSize * 1.2}
                      fontSize={flatSvg.labelSize * 0.85}
                      fontFamily="monospace"
                      fontWeight="600"
                      textAnchor="middle"
                      fill="#0f172a"
                    >
                      Blank W = {result.blankWidth.toFixed(smallDec)} {unit} × H ={' '}
                      {result.blankHeight.toFixed(smallDec)} {unit}
                    </text>
                  </svg>
                </div>

                {/* Shop Rolling Sequence Notes */}
                <div className="bg-slate-50 border border-slate-200 rounded-md p-3 text-xs text-slate-700 space-y-1">
                  <div className="font-semibold text-slate-900">
                    Shop Rolling Procedure ({input.machineType.replace('-', ' ').toUpperCase()})
                  </div>
                  <p>
                    1. Shear or laser-cut blank to{' '}
                    <span className="font-mono font-semibold text-slate-900">
                      {result.blankWidth.toFixed(smallDec)} ×{' '}
                      {result.blankHeight.toFixed(smallDec)} {unit}
                    </span>
                    {input.profileType === 'cone' && result.coneLayout
                      ? ` (Sector ${result.coneLayout.sectorAngleDeg.toFixed(1)}°, R1=${result.coneLayout.neutralR1.toFixed(smallDec)}, R2=${result.coneLayout.neutralR2.toFixed(smallDec)} ${unit}).`
                      : '.'}
                  </p>
                  <p>
                    2. Pre-bend leading &amp; trailing edges (flat zone ~
                    <span className="font-mono font-semibold">
                      {result.flatSpotPerEdge.toFixed(smallDec)} {unit}
                    </span>
                    /edge) before rolling smoothly in multiple passes down to{' '}
                    <span className="font-mono font-semibold text-blue-700">
                      ID {result.overRollTargetID.toFixed(smallDec)} {unit}
                    </span>{' '}
                    under pinch so springback releases to exact{' '}
                    <span className="font-mono font-semibold">
                      OD {result.majorOD.toFixed(smallDec)} {unit}
                    </span>
                    .
                  </p>
                </div>
              </div>
            )}
          </div>

          <EngineeringAssumptionTable
            title="SI Plate Rolling & Springback Audit (DIN 6935 / 3-Roll Mechanics)"
            rows={[
              {
                parameter: 'Plate / Sheet Thickness',
                symbol: 't',
                value: (unit === 'in' ? input.thickness * 25.4 : input.thickness).toFixed(2),
                siUnit: 'mm',
                standard: 'DIN 6935',
                source: 'verified',
              },
              {
                parameter: 'Target Major OD',
                symbol: 'OD_max',
                value: (unit === 'in' ? result.majorOD * 25.4 : result.majorOD).toFixed(1),
                siUnit: 'mm',
                standard: 'Design Geometry',
                source: 'verified',
              },
              {
                parameter: 'Over-Roll Target ID',
                symbol: 'ID_roll',
                value: (unit === 'in' ? result.overRollTargetID * 25.4 : result.overRollTargetID).toFixed(1),
                siUnit: 'mm',
                standard: 'Elastic Springback',
                source: 'assumed',
              },
              {
                parameter: 'Top Roll Pinch Diameter',
                symbol: 'D_roll',
                value: (unit === 'in' ? input.topRollDiameter * 25.4 : input.topRollDiameter).toFixed(1),
                siUnit: 'mm',
                standard: input.machineType.toUpperCase(),
                source: 'verified',
              },
              {
                parameter: 'Edge Pre-Bend Flat Zone',
                symbol: 'L_flat',
                value: (unit === 'in' ? result.flatSpotPerEdge * 25.4 : result.flatSpotPerEdge).toFixed(1),
                siUnit: 'mm',
                standard: '3-Roll Pinch Span',
                source: 'assumed',
              },
            ] satisfies EngineeringAssumptionRow[]}
            verified={assumptionsVerified}
            onToggleVerified={setAssumptionsVerified}
          />
        </div>
      </div>
    </div>
  );
};
