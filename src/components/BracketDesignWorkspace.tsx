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
  BracketDesignInput,
  BracketDesignResult,
  BracketFastenerPreset,
  BracketType,
  UnitSystem,
} from '../types/engineering';
import { getFastenerHoleDia } from '../utils/bracketDesignMath';
import {
  exportBracketCAD,
  exportBracketCSV,
  exportBracketFlatSVG,
  exportBracketTemplatePDF,
} from '../utils/exporters';
import {
  generateBracketCadQueryScript,
  generateBracketOpenScadScript,
} from '../utils/hardwareCadScriptExporter';
import { downloadCadScriptArtifact } from '../utils/hardwareCadDownloads';
import { convertMassFromKg, massUnitLabel } from '../utils/units';
import {
  pushFlatPartToSheetNest,
  pushQuoteItemsToEstimator,
} from '../utils/workshopBridge';
import { buildBracketEquations } from '../utils/equationsCatalog';
import { EquationsVerifierDrawer } from './EquationsVerifierDrawer';

interface BracketDesignWorkspaceProps {
  unit: UnitSystem;
  onUnitChange: (unit: UnitSystem) => void;
  input: BracketDesignInput;
  onChange: (next: BracketDesignInput) => void;
  result: BracketDesignResult;
  onReset: () => void;
  onOpenSheetNesting?: () => void;
  onOpenJobQuote?: () => void;
}

type BracketViewMode = 'split' | 'formed' | 'flat';

export const BracketDesignWorkspace: React.FC<BracketDesignWorkspaceProps> = ({
  unit,
  onUnitChange,
  input,
  onChange,
  result,
  onReset,
  onOpenSheetNesting,
  onOpenJobQuote,
}) => {
  const [viewMode, setViewMode] = useState<BracketViewMode>('split');
  const [bridgeFlash, setBridgeFlash] = useState<'idle' | 'nest' | 'quote'>('idle');
  const dec = unit === 'in' ? 3 : 2;
  const smallDec = unit === 'in' ? 2 : 1;

  const selectedMat = useMemo(
    () => MATERIAL_DATABASE.find((m) => m.id === input.materialId),
    [input.materialId]
  );

  const applyPreset = (
    preset:
      | '4link-clevis'
      | 'taco-gusset'
      | 'tube-tab'
      | 'corner-gusset'
      | 'l-bracket'
  ) => {
    const s = unit === 'in' ? 1 / 25.4 : 1;
    const r = (mm: number, d = unit === 'in' ? 3 : 1) => Number((mm * s).toFixed(d));

    if (preset === '4link-clevis') {
      onChange({
        ...input,
        materialId: 'mild-steel-a36',
        bracketType: 'clevis-u',
        thickness: r(4.0, unit === 'in' ? 3 : 2),
        quantity: 2,
        insideBendRadius: r(4.0, unit === 'in' ? 3 : 2),
        width: r(46, unit === 'in' ? 2 : 0),
        height: r(56, unit === 'in' ? 2 : 0),
        clevisInsideGap: r(50.8, unit === 'in' ? 2 : 1),
        fastenerPreset: '1/2',
        boltHoleDia: r(13.0),
        holeCount: 1,
        holeCenterHeight: r(34, unit === 'in' ? 2 : 0),
        cornerRadius: r(16, unit === 'in' ? 2 : 0),
        includeLighteningHole: false,
      });
    } else if (preset === 'taco-gusset') {
      onChange({
        ...input,
        materialId: 'chromoly-4130',
        bracketType: 'tube-saddle-gusset',
        thickness: r(2.5, unit === 'in' ? 3 : 2),
        quantity: 4,
        width: r(85, unit === 'in' ? 2 : 0),
        height: r(85, unit === 'in' ? 2 : 0),
        matingTubeOD: r(44.45, unit === 'in' ? 3 : 2),
        secondaryTubeOD: r(38.1, unit === 'in' ? 3 : 2),
        jointAngleDeg: 75,
        weldReliefNotch: r(6),
        scallopDepth: r(10),
        includeFlangeLip: false,
        includeLighteningHole: true,
        lighteningHoleDia: r(25.4),
        lighteningDimpleFlare: true,
      });
    } else if (preset === 'tube-tab') {
      onChange({
        ...input,
        materialId: 'mild-steel-a36',
        bracketType: 'tube-tab',
        thickness: r(4.76, unit === 'in' ? 3 : 2),
        quantity: 4,
        width: r(44, unit === 'in' ? 2 : 0),
        height: r(54, unit === 'in' ? 2 : 0),
        matingTubeOD: r(38.1, unit === 'in' ? 3 : 2),
        includeTubeSaddle: true,
        fastenerPreset: '1/2',
        boltHoleDia: r(13.0),
        holeCount: 1,
        holeCenterHeight: r(32, unit === 'in' ? 2 : 0),
        cornerRadius: r(16, unit === 'in' ? 2 : 0),
        includeLighteningHole: false,
      });
    } else if (preset === 'corner-gusset') {
      onChange({
        ...input,
        materialId: 'mild-steel-a36',
        bracketType: 'corner-gusset',
        thickness: r(3.0, unit === 'in' ? 3 : 2),
        quantity: 4,
        width: r(80, unit === 'in' ? 2 : 0),
        height: r(80, unit === 'in' ? 2 : 0),
        jointAngleDeg: 90,
        weldReliefNotch: r(8),
        scallopDepth: r(14),
        includeFlangeLip: false,
        includeLighteningHole: true,
        lighteningHoleDia: r(28),
        lighteningDimpleFlare: true,
      });
    } else {
      onChange({
        ...input,
        materialId: 'aluminum-5052',
        bracketType: 'l-bracket',
        thickness: r(2.5, unit === 'in' ? 3 : 2),
        quantity: 2,
        insideBendRadius: r(3.0, unit === 'in' ? 3 : 2),
        width: r(58, unit === 'in' ? 2 : 0),
        height: r(48, unit === 'in' ? 2 : 0),
        baseLegLength: r(42, unit === 'in' ? 2 : 0),
        fastenerPreset: 'm8',
        boltHoleDia: r(8.5),
        holeCount: 2,
        holeCenterHeight: r(28, unit === 'in' ? 2 : 0),
        holeSpacing: r(30, unit === 'in' ? 2 : 0),
        cornerRadius: r(6, unit === 'in' ? 2 : 0),
        includeLighteningHole: false,
      });
    }
  };

  // Formed / Installed Preview SVG
  const formedSvg = useMemo(() => {
    const pts = result.formedOutlinePts;
    if (pts.length === 0) {
      return { viewBox: '0 0 100 100', polyPts: '', maxY: 100, sw: 0.5 };
    }
    const xs = pts.map((p) => p.x);
    const ys = pts.map((p) => p.y);
    const minX = Math.min(...xs);
    const maxX = Math.max(...xs);
    const minY = Math.min(...ys);
    const maxY = Math.max(...ys);
    const w = Math.max(5, maxX - minX);
    const h = Math.max(5, maxY - minY);
    const padX = w * 0.2;
    const padY = h * 0.2;
    const vw = w + padX * 2;
    const vh = h + padY * 2;
    const sw = Math.max(vw, vh) * 0.005;

    const toSvg = (p: { x: number; y: number }) =>
      `${p.x.toFixed(3)},${(maxY - p.y).toFixed(3)}`;
    return {
      viewBox: `${(minX - padX).toFixed(2)} ${(-padY).toFixed(2)} ${vw.toFixed(2)} ${vh.toFixed(2)}`,
      polyPts: pts.map(toSvg).join(' '),
      maxY,
      sw,
    };
  }, [result.formedOutlinePts]);

  // Flat Cut Blank SVG
  const flatSvg = useMemo(() => {
    const w = Math.max(5, result.flatBlankWidth);
    const h = Math.max(5, result.flatBlankHeight);
    const padX = w * 0.14;
    const padY = h * 0.16;
    const vw = w + padX * 2;
    const vh = h + padY * 2;
    const sw = Math.max(vw, vh) * 0.0045;

    const toSvg = (p: { x: number; y: number }) =>
      `${p.x.toFixed(3)},${(h - p.y).toFixed(3)}`;

    return {
      viewBox: `${(-padX).toFixed(2)} ${(-padY).toFixed(2)} ${vw.toFixed(2)} ${vh.toFixed(2)}`,
      polyPts: result.flatOutlinePts.map(toSvg).join(' '),
      w,
      h,
      sw,
    };
  }, [result.flatBlankWidth, result.flatBlankHeight, result.flatOutlinePts]);

  const isBentType =
    input.bracketType === 'l-bracket' ||
    input.bracketType === 'clevis-u' ||
    (input.bracketType === 'corner-gusset' && input.includeFlangeLip);
  const hasBoltHoles =
    input.bracketType === 'tube-tab' ||
    input.bracketType === 'l-bracket' ||
    input.bracketType === 'clevis-u';

  return (
    <div className="max-w-[1600px] mx-auto px-4 sm:px-6 py-5 space-y-5">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <h1 className="text-xl font-semibold text-slate-900 tracking-tight">
            Chassis Bracket, Tab &amp; Gusset Designer
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Parametric weld-on tabs, folded U-clevises, L-brackets, and tube-saddle gussets with DIN 6935 bend allowances, edge-margin tear-out checks, and 1:1 templates
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex flex-wrap items-center gap-1 bg-slate-100 p-1 rounded-md border border-slate-200">
            {(
              [
                { id: '4link-clevis', label: '4-Link Clevis' },
                { id: 'taco-gusset', label: 'Cage Taco Gusset' },
                { id: 'tube-tab', label: 'Tube Saddle Tab' },
                { id: 'corner-gusset', label: '90° Gusset' },
                { id: 'l-bracket', label: 'Alloy L-Bracket' },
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
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 bg-white border border-slate-300 rounded-md transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset
          </button>
        </div>
      </div>

      {/* Main Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Sidebar Controls */}
        <aside className="lg:col-span-4 xl:col-span-3 space-y-4">
          <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-3.5">
            <h2 className="text-xs font-semibold text-slate-800 uppercase tracking-wider">
              Bracket / Gusset Profile
            </h2>

            <div className="grid grid-cols-2 gap-1.5 bg-slate-100 p-1 rounded-md border border-slate-200">
              {(
                [
                  { id: 'clevis-u', label: 'U-Clevis' },
                  { id: 'l-bracket', label: 'L-Bracket' },
                  { id: 'tube-tab', label: 'Tube Tab' },
                  { id: 'corner-gusset', label: 'Corner Gusset' },
                  { id: 'tube-saddle-gusset', label: 'Tube Saddle Gusset' },
                ] as Array<{ id: BracketType; label: string }>
              ).map((bt) => (
                <button
                  key={bt.id}
                  type="button"
                  onClick={() => onChange({ ...input, bracketType: bt.id })}
                  className={`py-1.5 px-2 text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                    bt.id === 'tube-saddle-gusset' ? 'col-span-2' : ''
                  } ${
                    input.bracketType === bt.id
                      ? 'bg-white text-blue-700 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {bt.label}
                </button>
              ))}
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Plate / Sheet Alloy
              </label>
              <select
                value={input.materialId}
                onChange={(e) => onChange({ ...input, materialId: e.target.value })}
                className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {MATERIAL_DATABASE.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name} ({m.grade})
                  </option>
                ))}
              </select>
              {selectedMat && (
                <div className="mt-1.5 flex items-center justify-between text-[11px] font-mono text-slate-500 tabular-nums">
                  <span>UTS {selectedMat.utsMPa} MPa</span>
                  <span>Yield {selectedMat.yieldMPa} MPa</span>
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <label className="block">
                <span className="block text-[11px] font-medium text-slate-600 mb-1">
                  Plate Thick T ({unit})
                </span>
                <input
                  type="number"
                  min={unit === 'in' ? 0.03 : 0.8}
                  step={unit === 'in' ? 0.015 : 0.5}
                  value={input.thickness}
                  onChange={(e) =>
                    onChange({
                      ...input,
                      thickness: Math.max(unit === 'in' ? 0.03 : 0.8, Number(e.target.value) || 0),
                    })
                  }
                  className="w-full px-2 py-1.5 text-xs font-mono tabular-nums bg-white border border-slate-300 rounded-md"
                />
              </label>

              <label className="block">
                <span className="block text-[11px] font-medium text-slate-600 mb-1">
                  Batch Quantity
                </span>
                <input
                  type="number"
                  min={1}
                  max={200}
                  step={1}
                  value={input.quantity}
                  onChange={(e) =>
                    onChange({
                      ...input,
                      quantity: Math.max(1, Math.round(Number(e.target.value) || 1)),
                    })
                  }
                  className="w-full px-2 py-1.5 text-xs font-mono tabular-nums bg-white border border-slate-300 rounded-md"
                />
              </label>
            </div>
          </div>

          {/* Dimensions & Geometry */}
          <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
            <h2 className="text-xs font-semibold text-slate-800 uppercase tracking-wider">
              Dimensions &amp; Fitment
            </h2>

            <div className="grid grid-cols-2 gap-2.5">
              <label className="block">
                <span className="block text-[11px] font-medium text-slate-600 mb-1">
                  {input.bracketType === 'corner-gusset' ||
                  input.bracketType === 'tube-saddle-gusset'
                    ? `Leg A (${unit})`
                    : `Ear / Base W (${unit})`}
                </span>
                <input
                  type="number"
                  min={unit === 'in' ? 0.5 : 12}
                  step={unit === 'in' ? 0.125 : 2}
                  value={input.width}
                  onChange={(e) =>
                    onChange({
                      ...input,
                      width: Math.max(unit === 'in' ? 0.5 : 12, Number(e.target.value) || 0),
                    })
                  }
                  className="w-full px-2 py-1.5 text-xs font-mono tabular-nums bg-white border border-slate-300 rounded-md"
                />
              </label>

              <label className="block">
                <span className="block text-[11px] font-medium text-slate-600 mb-1">
                  {input.bracketType === 'corner-gusset' ||
                  input.bracketType === 'tube-saddle-gusset'
                    ? `Leg B (${unit})`
                    : `Upright H (${unit})`}
                </span>
                <input
                  type="number"
                  min={unit === 'in' ? 0.6 : 16}
                  step={unit === 'in' ? 0.125 : 2}
                  value={input.height}
                  onChange={(e) =>
                    onChange({
                      ...input,
                      height: Math.max(unit === 'in' ? 0.6 : 16, Number(e.target.value) || 0),
                    })
                  }
                  className="w-full px-2 py-1.5 text-xs font-mono tabular-nums bg-white border border-slate-300 rounded-md"
                />
              </label>

              {input.bracketType === 'clevis-u' && (
                <label className="block col-span-2">
                  <span className="block text-[11px] font-medium text-slate-600 mb-1">
                    Clevis Inside Gap Width ({unit})
                  </span>
                  <input
                    type="number"
                    min={unit === 'in' ? 0.4 : 10}
                    step={unit === 'in' ? 0.125 : 1}
                    value={input.clevisInsideGap}
                    onChange={(e) =>
                      onChange({
                        ...input,
                        clevisInsideGap: Math.max(unit === 'in' ? 0.4 : 10, Number(e.target.value) || 0),
                      })
                    }
                    className="w-full px-2 py-1.5 text-xs font-mono tabular-nums bg-white border border-slate-300 rounded-md"
                  />
                </label>
              )}

              {input.bracketType === 'l-bracket' && (
                <label className="block col-span-2">
                  <span className="block text-[11px] font-medium text-slate-600 mb-1">
                    Mounting Foot Leg ({unit})
                  </span>
                  <input
                    type="number"
                    min={unit === 'in' ? 0.55 : 14}
                    step={unit === 'in' ? 0.125 : 2}
                    value={input.baseLegLength}
                    onChange={(e) =>
                      onChange({
                        ...input,
                        baseLegLength: Math.max(unit === 'in' ? 0.55 : 14, Number(e.target.value) || 0),
                      })
                    }
                    className="w-full px-2 py-1.5 text-xs font-mono tabular-nums bg-white border border-slate-300 rounded-md"
                  />
                </label>
              )}

              {isBentType && (
                <>
                  <label className="block">
                    <span className="block text-[11px] font-medium text-slate-600 mb-1">
                      Inside Bend R ({unit})
                    </span>
                    <input
                      type="number"
                      min={unit === 'in' ? 0.02 : 0.5}
                      step={unit === 'in' ? 0.03 : 0.5}
                      value={input.insideBendRadius}
                      onChange={(e) =>
                        onChange({
                          ...input,
                          insideBendRadius: Math.max(unit === 'in' ? 0.02 : 0.5, Number(e.target.value) || 0),
                        })
                      }
                      className="w-full px-2 py-1.5 text-xs font-mono tabular-nums bg-white border border-slate-300 rounded-md"
                    />
                  </label>

                  <label className="block">
                    <span className="block text-[11px] font-medium text-slate-600 mb-1">
                      K-Factor Mode
                    </span>
                    <select
                      value={input.kFactorMode}
                      onChange={(e) =>
                        onChange({
                          ...input,
                          kFactorMode: e.target.value as 'auto' | 'manual',
                        })
                      }
                      className="w-full px-2 py-1.5 text-xs bg-white border border-slate-300 rounded-md"
                    >
                      <option value="auto">DIN 6935 Auto ({result.effectiveKFactor.toFixed(3)})</option>
                      <option value="manual">Manual K</option>
                    </select>
                  </label>
                </>
              )}

              {input.bracketType === 'tube-tab' && (
                <div className="col-span-2 space-y-2">
                  <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={input.includeTubeSaddle}
                      onChange={(e) =>
                        onChange({ ...input, includeTubeSaddle: e.target.checked })
                      }
                      className="rounded border-slate-300 text-blue-600"
                    />
                    Concave tube saddle base cutout
                  </label>
                  {input.includeTubeSaddle && (
                    <label className="block">
                      <span className="block text-[11px] font-medium text-slate-600 mb-1">
                        Mating Tube OD ({unit})
                      </span>
                      <input
                        type="number"
                        min={unit === 'in' ? 0.5 : 12}
                        step={unit === 'in' ? 0.125 : 1}
                        value={input.matingTubeOD}
                        onChange={(e) =>
                          onChange({
                            ...input,
                            matingTubeOD: Math.max(unit === 'in' ? 0.5 : 12, Number(e.target.value) || 0),
                          })
                        }
                        className="w-full px-2 py-1.5 text-xs font-mono tabular-nums bg-white border border-slate-300 rounded-md"
                      />
                    </label>
                  )}
                </div>
              )}

              {(input.bracketType === 'corner-gusset' ||
                input.bracketType === 'tube-saddle-gusset') && (
                <>
                  <label className="block">
                    <span className="block text-[11px] font-medium text-slate-600 mb-1">
                      Corner Angle (°)
                    </span>
                    <input
                      type="number"
                      min={45}
                      max={135}
                      step={5}
                      value={input.jointAngleDeg}
                      onChange={(e) =>
                        onChange({
                          ...input,
                          jointAngleDeg: Math.max(45, Math.min(135, Number(e.target.value) || 90)),
                        })
                      }
                      className="w-full px-2 py-1.5 text-xs font-mono tabular-nums bg-white border border-slate-300 rounded-md"
                    />
                  </label>

                  <label className="block">
                    <span className="block text-[11px] font-medium text-slate-600 mb-1">
                      Weld Relief ({unit})
                    </span>
                    <input
                      type="number"
                      min={0}
                      step={unit === 'in' ? 0.0625 : 1}
                      value={input.weldReliefNotch}
                      onChange={(e) =>
                        onChange({
                          ...input,
                          weldReliefNotch: Math.max(0, Number(e.target.value) || 0),
                        })
                      }
                      className="w-full px-2 py-1.5 text-xs font-mono tabular-nums bg-white border border-slate-300 rounded-md"
                    />
                  </label>

                  <label className="block">
                    <span className="block text-[11px] font-medium text-slate-600 mb-1">
                      Scallop Depth ({unit})
                    </span>
                    <input
                      type="number"
                      min={0}
                      step={unit === 'in' ? 0.0625 : 1}
                      value={input.scallopDepth}
                      onChange={(e) =>
                        onChange({
                          ...input,
                          scallopDepth: Math.max(0, Number(e.target.value) || 0),
                        })
                      }
                      className="w-full px-2 py-1.5 text-xs font-mono tabular-nums bg-white border border-slate-300 rounded-md"
                    />
                  </label>

                  {input.bracketType === 'tube-saddle-gusset' && (
                    <>
                      <label className="block">
                        <span className="block text-[11px] font-medium text-slate-600 mb-1">
                          Tube A OD ({unit})
                        </span>
                        <input
                          type="number"
                          min={unit === 'in' ? 0.5 : 12}
                          step={unit === 'in' ? 0.125 : 1}
                          value={input.matingTubeOD}
                          onChange={(e) =>
                            onChange({
                              ...input,
                              matingTubeOD: Math.max(unit === 'in' ? 0.5 : 12, Number(e.target.value) || 0),
                            })
                          }
                          className="w-full px-2 py-1.5 text-xs font-mono tabular-nums bg-white border border-slate-300 rounded-md"
                        />
                      </label>
                      <label className="block">
                        <span className="block text-[11px] font-medium text-slate-600 mb-1">
                          Tube B OD ({unit})
                        </span>
                        <input
                          type="number"
                          min={unit === 'in' ? 0.5 : 12}
                          step={unit === 'in' ? 0.125 : 1}
                          value={input.secondaryTubeOD}
                          onChange={(e) =>
                            onChange({
                              ...input,
                              secondaryTubeOD: Math.max(unit === 'in' ? 0.5 : 12, Number(e.target.value) || 0),
                            })
                          }
                          className="w-full px-2 py-1.5 text-xs font-mono tabular-nums bg-white border border-slate-300 rounded-md"
                        />
                      </label>
                    </>
                  )}

                  {input.bracketType === 'corner-gusset' && (
                    <div className="col-span-2 space-y-2 pt-1">
                      <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={input.includeFlangeLip}
                          onChange={(e) =>
                            onChange({ ...input, includeFlangeLip: e.target.checked })
                          }
                          className="rounded border-slate-300 text-blue-600"
                        />
                        Add 90° folded stiffener flange along hypotenuse
                      </label>
                      {input.includeFlangeLip && (
                        <label className="block">
                          <span className="block text-[11px] font-medium text-slate-600 mb-1">
                            Flange Lip Width ({unit})
                          </span>
                          <input
                            type="number"
                            min={unit === 'in' ? 0.25 : 6}
                            step={unit === 'in' ? 0.125 : 2}
                            value={input.flangeLipWidth}
                            onChange={(e) =>
                              onChange({
                                ...input,
                                flangeLipWidth: Math.max(unit === 'in' ? 0.25 : 6, Number(e.target.value) || 0),
                              })
                            }
                            className="w-full px-2 py-1.5 text-xs font-mono tabular-nums bg-white border border-slate-300 rounded-md"
                          />
                        </label>
                      )}
                    </div>
                  )}
                </>
              )}
            </div>
          </div>

          {/* Holes & Lightening */}
          <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
            <h2 className="text-xs font-semibold text-slate-800 uppercase tracking-wider">
              Bolt Holes &amp; Lightening
            </h2>

            {hasBoltHoles && (
              <div className="grid grid-cols-2 gap-2.5">
                <label className="block">
                  <span className="block text-[11px] font-medium text-slate-600 mb-1">
                    Fastener Size
                  </span>
                  <select
                    value={input.fastenerPreset}
                    onChange={(e) => {
                      const preset = e.target.value as BracketFastenerPreset;
                      const dia = getFastenerHoleDia(preset, unit);
                      onChange({
                        ...input,
                        fastenerPreset: preset,
                        boltHoleDia: dia !== null ? dia : input.boltHoleDia,
                      });
                    }}
                    className="w-full px-2 py-1.5 text-xs bg-white border border-slate-300 rounded-md"
                  >
                    <option value="m6">M6 (6.5 mm)</option>
                    <option value="m8">M8 (8.5 mm)</option>
                    <option value="m10">M10 (10.5 mm)</option>
                    <option value="m12">M12 (12.5 mm)</option>
                    <option value="3/8">3/8&quot; AN/UNF</option>
                    <option value="7/16">7/16&quot; AN/UNF</option>
                    <option value="1/2">1/2&quot; AN/UNF</option>
                    <option value="custom">Custom Ø</option>
                  </select>
                </label>

                <label className="block">
                  <span className="block text-[11px] font-medium text-slate-600 mb-1">
                    Hole Ø ({unit})
                  </span>
                  <input
                    type="number"
                    min={unit === 'in' ? 0.12 : 3}
                    step={unit === 'in' ? 0.02 : 0.5}
                    value={input.boltHoleDia}
                    onChange={(e) =>
                      onChange({
                        ...input,
                        fastenerPreset: 'custom',
                        boltHoleDia: Math.max(unit === 'in' ? 0.12 : 3, Number(e.target.value) || 0),
                      })
                    }
                    className="w-full px-2 py-1.5 text-xs font-mono tabular-nums bg-white border border-slate-300 rounded-md"
                  />
                </label>

                <label className="block">
                  <span className="block text-[11px] font-medium text-slate-600 mb-1">
                    Hole Height ({unit})
                  </span>
                  <input
                    type="number"
                    min={unit === 'in' ? 0.2 : 6}
                    step={unit === 'in' ? 0.125 : 2}
                    value={input.holeCenterHeight}
                    onChange={(e) =>
                      onChange({
                        ...input,
                        holeCenterHeight: Math.max(unit === 'in' ? 0.2 : 6, Number(e.target.value) || 0),
                      })
                    }
                    className="w-full px-2 py-1.5 text-xs font-mono tabular-nums bg-white border border-slate-300 rounded-md"
                  />
                </label>

                <label className="block">
                  <span className="block text-[11px] font-medium text-slate-600 mb-1">
                    Nose Corner R ({unit})
                  </span>
                  <input
                    type="number"
                    min={unit === 'in' ? 0.08 : 2}
                    step={unit === 'in' ? 0.0625 : 1}
                    value={input.cornerRadius}
                    onChange={(e) =>
                      onChange({
                        ...input,
                        cornerRadius: Math.max(unit === 'in' ? 0.08 : 2, Number(e.target.value) || 0),
                      })
                    }
                    className="w-full px-2 py-1.5 text-xs font-mono tabular-nums bg-white border border-slate-300 rounded-md"
                  />
                </label>

                {(input.bracketType === 'tube-tab' || input.bracketType === 'l-bracket') && (
                  <>
                    <label className="block">
                      <span className="block text-[11px] font-medium text-slate-600 mb-1">
                        Holes / Face
                      </span>
                      <select
                        value={input.holeCount}
                        onChange={(e) =>
                          onChange({ ...input, holeCount: Number(e.target.value) === 2 ? 2 : 1 })
                        }
                        className="w-full px-2 py-1.5 text-xs bg-white border border-slate-300 rounded-md"
                      >
                        <option value={1}>1 Center Hole</option>
                        <option value={2}>2 Spaced Holes</option>
                      </select>
                    </label>
                    {input.holeCount === 2 && (
                      <label className="block">
                        <span className="block text-[11px] font-medium text-slate-600 mb-1">
                          Hole Pitch ({unit})
                        </span>
                        <input
                          type="number"
                          min={unit === 'in' ? 0.4 : 10}
                          step={unit === 'in' ? 0.125 : 2}
                          value={input.holeSpacing}
                          onChange={(e) =>
                            onChange({
                              ...input,
                              holeSpacing: Math.max(unit === 'in' ? 0.4 : 10, Number(e.target.value) || 0),
                            })
                          }
                          className="w-full px-2 py-1.5 text-xs font-mono tabular-nums bg-white border border-slate-300 rounded-md"
                        />
                      </label>
                    )}
                  </>
                )}
              </div>
            )}

            <div className="space-y-2 pt-1">
              <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={input.includeLighteningHole}
                  onChange={(e) =>
                    onChange({ ...input, includeLighteningHole: e.target.checked })
                  }
                  className="rounded border-slate-300 text-blue-600"
                />
                Include lightening / dimple-die hole
              </label>
              {input.includeLighteningHole && (
                <div className="grid grid-cols-2 gap-2.5">
                  <label className="block">
                    <span className="block text-[11px] font-medium text-slate-600 mb-1">
                      Lightening Ø ({unit})
                    </span>
                    <input
                      type="number"
                      min={unit === 'in' ? 0.25 : 6}
                      step={unit === 'in' ? 0.125 : 2}
                      value={input.lighteningHoleDia}
                      onChange={(e) =>
                        onChange({
                          ...input,
                          lighteningHoleDia: Math.max(unit === 'in' ? 0.25 : 6, Number(e.target.value) || 0),
                        })
                      }
                      className="w-full px-2 py-1.5 text-xs font-mono tabular-nums bg-white border border-slate-300 rounded-md"
                    />
                  </label>
                  <label className="flex items-center gap-1.5 text-[11px] text-slate-600 cursor-pointer pt-5">
                    <input
                      type="checkbox"
                      checked={input.lighteningDimpleFlare}
                      onChange={(e) =>
                        onChange({ ...input, lighteningDimpleFlare: e.target.checked })
                      }
                      className="rounded border-slate-300 text-blue-600"
                    />
                    Dimple flare
                  </label>
                </div>
              )}
            </div>
          </div>
        </aside>

        {/* Right Visualization & Telemetry */}
        <div className="lg:col-span-8 xl:col-span-9 space-y-5">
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

          {/* KPI Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="bg-white border border-slate-200 rounded-lg p-3.5">
              <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wider">
                Flat Cut Blank
              </div>
              <div className="text-lg font-mono font-bold text-slate-900 tabular-nums mt-0.5">
                {result.flatBlankWidth.toFixed(smallDec)} ×{' '}
                {result.flatBlankHeight.toFixed(smallDec)}{' '}
                <span className="text-xs font-normal text-slate-500">{unit}</span>
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5 font-mono tabular-nums">
                T={input.thickness.toFixed(dec)} {unit} · Qty {input.quantity}
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-lg p-3.5">
              <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wider">
                {isBentType ? 'Bend Allowance & K' : 'Bolt Edge Margin'}
              </div>
              <div className="text-lg font-mono font-bold text-blue-700 tabular-nums mt-0.5">
                {isBentType
                  ? `BA ${result.bendAllowance.toFixed(dec)} ${unit}`
                  : `${result.edgeMarginRatio.toFixed(2)}× D`}
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5 font-mono tabular-nums">
                {isBentType
                  ? `K=${result.effectiveKFactor.toFixed(3)} · BD ${result.bendDeduction.toFixed(dec)} ${unit}`
                  : `Min ${result.minBoltEdgeMargin.toFixed(smallDec)} / Rec ${result.recommendedEdgeMargin.toFixed(smallDec)} ${unit}`}
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-lg p-3.5">
              <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wider">
                Bearing &amp; Ear Load
              </div>
              <div className="text-lg font-mono font-bold text-slate-900 tabular-nums mt-0.5">
                {result.singleBoltTearoutKN.toFixed(1)}{' '}
                <span className="text-xs font-normal text-slate-500">kN tear-out</span>
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5 font-mono tabular-nums">
                Ear yield {result.earBendingCapacityKN.toFixed(1)} kN
                {result.pressBrakeForceKN > 0 ? ` · Brake ${result.pressBrakeForceKN.toFixed(1)} kN` : ''}
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-lg p-3.5">
              <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wider">
                Unit &amp; Batch Mass
              </div>
              <div className="text-lg font-mono font-bold text-slate-900 tabular-nums mt-0.5">
                {convertMassFromKg(result.partMassKg, unit).toFixed(2)}{' '}
                <span className="text-xs font-normal text-slate-500">
                  {massUnitLabel(unit)} ea
                </span>
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5 font-mono tabular-nums">
                Batch ({input.quantity}×):{' '}
                {convertMassFromKg(result.totalBatchMassKg, unit).toFixed(2)}{' '}
                {massUnitLabel(unit)}
              </div>
            </div>
          </div>

          {/* View Switcher & Exports */}
          <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-slate-200 rounded-lg px-4 py-2.5 no-print">
            <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-md">
              {(
                [
                  { id: 'split', label: 'Split View' },
                  { id: 'formed', label: 'Formed / Installed' },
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

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => exportBracketTemplatePDF(input, result, unit, '1to1')}
                className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-md cursor-pointer"
                title="Download exact 1:1 actual-size PDF template (auto-tiled across sheets if larger than A4/Letter)"
              >
                <Download className="w-3.5 h-3.5" />
                1:1 Template PDF
              </button>
              <button
                type="button"
                onClick={() => exportBracketTemplatePDF(input, result, unit, 'fit-page')}
                className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-md cursor-pointer"
                title="Download single-page PDF scaled proportionally to fit A4 / US Letter paper"
              >
                <Download className="w-3.5 h-3.5" />
                Fit-to-Page PDF
              </button>
              <button
                type="button"
                onClick={() => exportBracketFlatSVG(input, result, unit)}
                className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:text-slate-900 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 text-blue-600" />
                1:1 SVG
              </button>
              <button
                type="button"
                onClick={() => exportBracketCAD(input, result, unit, '2d', 'dxf')}
                className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:text-slate-900 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer"
              >
                <FileCode2 className="w-3.5 h-3.5 text-blue-600" />
                2D DXF
              </button>
              <button
                type="button"
                onClick={() => exportBracketCAD(input, result, unit, '2d', 'dwg')}
                className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:text-slate-900 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer"
              >
                <FileCode2 className="w-3.5 h-3.5 text-indigo-600" />
                2D DWG
              </button>
              <button
                type="button"
                onClick={() => exportBracketCAD(input, result, unit, '2d', 'ai')}
                className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:text-slate-900 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer"
                title="Export 1:1 layered Adobe Illustrator (.ai) vector pattern"
              >
                <FileCode2 className="w-3.5 h-3.5 text-orange-600" />
                2D .AI
              </button>
              <button
                type="button"
                onClick={() => exportBracketCAD(input, result, unit, '3d', 'dxf')}
                className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:text-slate-900 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer"
              >
                <FileCode2 className="w-3.5 h-3.5 text-emerald-600" />
                3D DXF
              </button>
              <button
                type="button"
                onClick={() => exportBracketCAD(input, result, unit, '3d', 'dwg')}
                className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:text-slate-900 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer whitespace-nowrap shrink-0"
              >
                <FileCode2 className="w-3.5 h-3.5 text-emerald-700" />
                3D DWG
              </button>
              <button
                type="button"
                onClick={() => {
                  void import('../utils/stepIgesExporter').then((m) =>
                    m.exportBracketStepIges(input, result, unit, 'step')
                  );
                }}
                className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-teal-800 hover:text-teal-950 bg-teal-50 hover:bg-teal-100 border border-teal-200 rounded-md cursor-pointer whitespace-nowrap shrink-0"
                title="Export native ISO 10303-21 STEP AP214 3D solid B-Rep (.step) with analytical holes and bends"
              >
                <FileCode2 className="w-3.5 h-3.5 text-teal-700" />
                3D STEP
              </button>
              <button
                type="button"
                onClick={() => {
                  void import('../utils/stepIgesExporter').then((m) =>
                    m.exportBracketStepIges(input, result, unit, 'iges')
                  );
                }}
                className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-cyan-800 hover:text-cyan-950 bg-cyan-50 hover:bg-cyan-100 border border-cyan-200 rounded-md cursor-pointer whitespace-nowrap shrink-0"
                title="Export native IGES 5.3 3D NURBS & trimmed surface CAD (.igs)"
              >
                <FileCode2 className="w-3.5 h-3.5 text-cyan-700" />
                3D IGES
              </button>
              <button
                type="button"
                onClick={() => exportBracketCSV(input, result, unit)}
                className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:text-slate-900 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer"
              >
                <FileSpreadsheet className="w-3.5 h-3.5 text-blue-600" />
                Cut CSV
              </button>
              <button
                type="button"
                onClick={() => {
                  const mm = unit === 'in' ? 25.4 : 1;
                  downloadCadScriptArtifact(
                    generateBracketCadQueryScript({
                      bracketType: input.bracketType,
                      materialGrade: selectedMat?.name || 'EN 10025-2 S275JR',
                      thicknessMm: input.thickness * mm,
                      widthMm: input.width * mm,
                      heightMm: input.height * mm,
                      baseLegMm: (input.baseLegLength || input.height) * mm,
                      clevisInsideGapMm: (input.clevisInsideGap || 38) * mm,
                      insideBendRadiusMm: input.insideBendRadius * mm,
                      boltHoleDiaMm: input.boltHoleDia * mm,
                      holeCenterHeightMm: input.holeCenterHeight * mm,
                      cornerRadiusMm: input.cornerRadius * mm,
                      lighteningHoleDiaMm: input.includeLighteningHole
                        ? (input.lighteningHoleDia || 16) * mm
                        : 0,
                    })
                  );
                }}
                title="Download parametric Python CadQuery 2.x script (strictly SI mm with ISO tolerances)"
                className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-indigo-800 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 rounded-md cursor-pointer"
              >
                <FileCode2 className="w-3.5 h-3.5 text-indigo-600" />
                CadQuery .py
              </button>
              <button
                type="button"
                onClick={() => {
                  const mm = unit === 'in' ? 25.4 : 1;
                  downloadCadScriptArtifact(
                    generateBracketOpenScadScript({
                      bracketType: input.bracketType,
                      materialGrade: selectedMat?.name || 'EN 10025-2 S275JR',
                      thicknessMm: input.thickness * mm,
                      widthMm: input.width * mm,
                      heightMm: input.height * mm,
                      baseLegMm: (input.baseLegLength || input.height) * mm,
                      clevisInsideGapMm: (input.clevisInsideGap || 38) * mm,
                      insideBendRadiusMm: input.insideBendRadius * mm,
                      boltHoleDiaMm: input.boltHoleDia * mm,
                      holeCenterHeightMm: input.holeCenterHeight * mm,
                      cornerRadiusMm: input.cornerRadius * mm,
                      lighteningHoleDiaMm: input.includeLighteningHole
                        ? (input.lighteningHoleDia || 16) * mm
                        : 0,
                    })
                  );
                }}
                title="Download parametric OpenSCAD script (strictly SI mm with ISO tolerances)"
                className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-teal-800 bg-teal-50 hover:bg-teal-100 border border-teal-200 rounded-md cursor-pointer"
              >
                <FileCode2 className="w-3.5 h-3.5 text-teal-600" />
                OpenSCAD
              </button>
              <button
                type="button"
                onClick={() => {
                  const mmScale = unit === 'in' ? 25.4 : 1;
                  pushFlatPartToSheetNest({
                    sourceTool: 'Brackets & Gussets',
                    name: `${input.bracketType} (${Math.round(result.flatBlankWidth * mmScale)}×${Math.round(result.flatBlankHeight * mmScale)}mm)`,
                    qty: Math.max(1, input.quantity || 1),
                    widthMm: result.flatBlankWidth * mmScale,
                    heightMm: result.flatBlankHeight * mmScale,
                    thicknessMm: input.thickness * mmScale,
                    materialLabel: `${(input.thickness * mmScale).toFixed(1)}mm ${selectedMat?.grade || input.materialId}`,
                    outerOutline: result.flatOutlinePts.map((p) => ({
                      x: p.x * mmScale,
                      y: p.y * mmScale,
                    })),
                    holes: result.flatHoles.map((h) => ({
                      x: h.x * mmScale,
                      y: h.y * mmScale,
                      diaMm: h.dia * mmScale,
                    })),
                    bendLines: result.bendLines.map((b) => ({
                      from: { x: b.x1 * mmScale, y: b.y1 * mmScale },
                      to: { x: b.x2 * mmScale, y: b.y2 * mmScale },
                    })),
                  });
                  setBridgeFlash('nest');
                  setTimeout(() => setBridgeFlash('idle'), 2200);
                }}
                className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-blue-800 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-md cursor-pointer"
                title="Add flat pattern and quantity to the Multi-Part 2D Sheet Nesting queue"
              >
                <Layers className="w-3.5 h-3.5 text-blue-600" />
                {bridgeFlash === 'nest' ? 'Added to Nest!' : 'Add to Sheet Nest'}
              </button>
              <button
                type="button"
                onClick={() => {
                  const mmScale = unit === 'in' ? 25.4 : 1;
                  const qty = Math.max(1, input.quantity || 1);
                  pushQuoteItemsToEstimator([
                    {
                      category: 'sheet-plate',
                      description: `${(input.thickness * mmScale).toFixed(1)}mm ${selectedMat?.grade || input.materialId} ${input.bracketType} Bracket`,
                      qty,
                      unitLabel: 'pcs',
                      unitCost: Math.max(6, Math.round(result.partMassKg * 16 + 5)),
                      unitWeightKg: Number(result.partMassKg.toFixed(3)),
                    },
                  ]);
                  setBridgeFlash('quote');
                  setTimeout(() => setBridgeFlash('idle'), 2200);
                }}
                className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-md cursor-pointer"
                title="Add bracket batch to Ref 30 Job Quote BOM"
              >
                <FilePlus2 className="w-3.5 h-3.5 text-emerald-600" />
                {bridgeFlash === 'quote' ? 'Added to Quote!' : 'Add to Quote'}
              </button>
              {bridgeFlash === 'nest' && onOpenSheetNesting && (
                <button
                  type="button"
                  onClick={onOpenSheetNesting}
                  className="flex items-center gap-1 px-2 py-1.5 text-xs font-semibold text-blue-700 hover:underline cursor-pointer"
                >
                  Open Nest
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
              )}
              {bridgeFlash === 'quote' && onOpenJobQuote && (
                <button
                  type="button"
                  onClick={onOpenJobQuote}
                  className="flex items-center gap-1 px-2 py-1.5 text-xs font-semibold text-emerald-700 hover:underline cursor-pointer"
                >
                  Open Quote
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Drawings Grid */}
          <div
            className={`grid gap-5 ${
              viewMode === 'split' ? 'grid-cols-1 xl:grid-cols-2' : 'grid-cols-1'
            }`}
          >
            {/* 1. Formed / Installed View */}
            {(viewMode === 'split' || viewMode === 'formed') && (
              <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
                <div>
                  <h3 className="text-sm font-semibold text-slate-900">
                    Formed Section / Installed Envelope
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    {input.bracketType === 'clevis-u'
                      ? `Inside rod-end gap ${input.clevisInsideGap.toFixed(smallDec)} ${unit} · Ear height ${input.height.toFixed(smallDec)} ${unit}`
                      : input.bracketType === 'l-bracket'
                        ? `90° formed profile · Foot ${input.baseLegLength.toFixed(smallDec)} × Upright ${input.height.toFixed(smallDec)} ${unit}`
                        : `Installed plate view · Thickness ${input.thickness.toFixed(dec)} ${unit}`}
                  </p>
                </div>

                <div className="bg-slate-50 border border-slate-200 rounded-md p-3 flex flex-col justify-between gap-2.5 min-h-[290px]">
                  <div className="flex-1 flex items-center justify-center w-full">
                    <svg
                      viewBox={formedSvg.viewBox}
                      className="w-full max-h-[260px]"
                      role="img"
                      aria-label="Formed bracket cross section or profile view"
                    >
                      <polygon
                        points={formedSvg.polyPts}
                        fill="#93c5fd"
                        fillOpacity={0.5}
                        stroke="#0f172a"
                        strokeWidth={formedSvg.sw * 1.4}
                        strokeLinejoin="round"
                      />
                      {result.formedHoles.map((h) => {
                        const cy = formedSvg.maxY - h.y;
                        const cr = h.dia * 0.35;
                        return (
                          <g key={h.id}>
                            <circle
                              cx={h.x}
                              cy={cy}
                              r={h.dia * 0.5}
                              fill="#ffffff"
                              stroke={h.kind === 'lightening' ? '#2563eb' : '#0f172a'}
                              strokeWidth={formedSvg.sw * 1.2}
                            />
                            <line
                              x1={h.x - cr}
                              y1={cy}
                              x2={h.x + cr}
                              y2={cy}
                              stroke="#dc2626"
                              strokeWidth={formedSvg.sw * 0.85}
                            />
                            <line
                              x1={h.x}
                              y1={cy - cr}
                              x2={h.x}
                              y2={cy + cr}
                              stroke="#dc2626"
                              strokeWidth={formedSvg.sw * 0.85}
                            />
                          </g>
                        );
                      })}
                    </svg>
                  </div>

                  <div className="pt-2 border-t border-slate-200/80 flex flex-wrap items-center justify-between gap-2 text-xs font-mono text-slate-700 tabular-nums">
                    <span>
                      {hasBoltHoles
                        ? `Edge Margin: ${result.minBoltEdgeMargin.toFixed(smallDec)} ${unit} (${result.edgeMarginRatio.toFixed(2)}×D)`
                        : `Angle ${input.jointAngleDeg}° · Weld Relief ${input.weldReliefNotch.toFixed(smallDec)} ${unit}`}
                    </span>
                    <span className="text-slate-500">
                      {input.bracketType.toUpperCase()}
                    </span>
                  </div>
                </div>
              </div>
            )}

            {/* 2. 1:1 Flat Cut Blank & Bend Lines */}
            {(viewMode === 'split' || viewMode === 'flat') && (
              <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
                <div>
                  <h3 className="text-sm font-semibold text-slate-900">
                    1:1 Laser / Plasma Flat Cut Blank &amp; Bend Lines
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Cut outline {result.flatBlankWidth.toFixed(smallDec)} ×{' '}
                    {result.flatBlankHeight.toFixed(smallDec)} {unit} ·{' '}
                    {result.flatHoles.length} hole(s) · {result.bendLines.length} bend line(s)
                  </p>
                </div>

                <div className="bg-slate-50 border border-slate-200 rounded-md p-3 flex flex-col justify-between gap-2.5 min-h-[290px]">
                  <div className="flex-1 flex items-center justify-center w-full">
                    <svg
                      viewBox={flatSvg.viewBox}
                      className="w-full max-h-[260px]"
                      role="img"
                      aria-label="Bracket flat cut blank pattern with holes and bend lines"
                    >
                      <polygon
                        points={flatSvg.polyPts}
                        fill="#dbeafe"
                        fillOpacity={0.55}
                        stroke="#0f172a"
                        strokeWidth={flatSvg.sw * 1.4}
                        strokeLinejoin="round"
                      />
                      {result.bendLines.map((b, i) => (
                        <line
                          key={i}
                          x1={b.x1}
                          y1={flatSvg.h - b.y1}
                          x2={b.x2}
                          y2={flatSvg.h - b.y2}
                          stroke="#2563eb"
                          strokeWidth={flatSvg.sw * 1.25}
                          strokeDasharray={`${flatSvg.sw * 3} ${flatSvg.sw * 2}`}
                        />
                      ))}
                      {result.flatHoles.map((h) => {
                        const cy = flatSvg.h - h.y;
                        const cr = h.dia * 0.35;
                        return (
                          <g key={h.id}>
                            <circle
                              cx={h.x}
                              cy={cy}
                              r={h.dia * 0.5}
                              fill="#ffffff"
                              stroke={h.kind === 'lightening' ? '#2563eb' : '#0f172a'}
                              strokeWidth={flatSvg.sw * 1.2}
                            />
                            <line
                              x1={h.x - cr}
                              y1={cy}
                              x2={h.x + cr}
                              y2={cy}
                              stroke="#dc2626"
                              strokeWidth={flatSvg.sw * 0.85}
                            />
                            <line
                              x1={h.x}
                              y1={cy - cr}
                              x2={h.x}
                              y2={cy + cr}
                              stroke="#dc2626"
                              strokeWidth={flatSvg.sw * 0.85}
                            />
                          </g>
                        );
                      })}
                    </svg>
                  </div>

                  <div className="pt-2 border-t border-slate-200/80 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-mono font-semibold text-slate-900 tabular-nums">
                      Flat Blank: {result.flatBlankWidth.toFixed(smallDec)} ×{' '}
                      {result.flatBlankHeight.toFixed(smallDec)} {unit} (T=
                      {input.thickness.toFixed(dec)} {unit})
                    </span>
                    <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-600">
                      {result.bendLines.length > 0 && (
                        <span className="inline-flex items-center gap-1.5">
                          <span className="w-3.5 border-t-2 border-dashed border-blue-600" />
                          Press Bend Line
                        </span>
                      )}
                      {result.flatHoles.length > 0 && (
                        <span className="inline-flex items-center gap-1.5">
                          <span className="w-2.5 h-2.5 rounded-full border border-slate-900 bg-white inline-block" />
                          Bolt / Lightening Hole
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="bg-slate-50 border border-slate-200 rounded-md p-3 text-xs text-slate-700 space-y-1">
                  <div className="font-semibold text-slate-900">
                    Chassis Fabrication &amp; Fitment Notes
                  </div>
                  <p>
                    1. Drill or pilot-cut holes before bending where possible (keep bolt centers ≥{' '}
                    <span className="font-mono font-semibold">1.5×D</span> from edges &amp; bend tangents to prevent hole ovaling).
                  </p>
                  <p>
                    2. When welding clevises or gussets onto chassis rails, insert a sacrificial spacer block equal to{' '}
                    <span className="font-mono font-semibold text-blue-700">
                      {input.bracketType === 'clevis-u'
                        ? `${input.clevisInsideGap.toFixed(smallDec)} ${unit}`
                        : 'rod-end width'}
                    </span>{' '}
                    and bolt through so weld shrinkage cannot pinch the ears inward.
                  </p>
                </div>
              </div>
            )}
          </div>

          <EquationsVerifierDrawer
            title="Bracket & Gusset Equations & Standards Verifier"
            subtitle="DIN 6935 bend allowance/deduction, Eurocode 3 / AISC bolt tear-out shear & brake force"
            equations={buildBracketEquations(input, result, unit)}
          />
        </div>
      </div>
    </div>
  );
};
