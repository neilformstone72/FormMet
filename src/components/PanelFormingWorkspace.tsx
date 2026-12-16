import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  Check,
  Download,
  FileCode2,
  FilePlus2,
  FileSpreadsheet,
  Layers,
  RotateCcw,
} from 'lucide-react';
import { MATERIAL_DATABASE } from '../data/materials';
import {
  BeadProfileType,
  DimpleLayoutType,
  PanelFormingInput,
  PanelFormingMode,
  PanelFormingResult,
  UnitSystem,
} from '../types/engineering';
import {
  exportPanelFormingCAD,
  exportPanelFormingCSV,
  exportPanelFormingFlatSVG,
  exportPanelFormingStepIges,
  exportPanelFormingTemplatePDF,
} from '../utils/exporters';
import { convertMassFromKg, massUnitLabel } from '../utils/units';
import {
  pushFlatPartToSheetNest,
  pushQuoteItemsToEstimator,
} from '../utils/workshopBridge';

interface PanelFormingWorkspaceProps {
  unit: UnitSystem;
  onUnitChange: (unit: UnitSystem) => void;
  input: PanelFormingInput;
  onChange: (next: PanelFormingInput) => void;
  result: PanelFormingResult;
  onReset: () => void;
  onOpenSheetNesting?: () => void;
  onOpenJobQuote?: () => void;
}

type PanelViewMode = 'split' | 'plan' | 'section';

export const PanelFormingWorkspace: React.FC<PanelFormingWorkspaceProps> = ({
  unit,
  onUnitChange,
  input,
  onChange,
  result,
  onReset,
  onOpenSheetNesting,
  onOpenJobQuote,
}) => {
  const [viewMode, setViewMode] = useState<PanelViewMode>('split');
  const [bridgeFlash, setBridgeFlash] = useState<'idle' | 'nest' | 'quote'>('idle');
  const dec = unit === 'in' ? 3 : 2;
  const smallDec = unit === 'in' ? 2 : 1;

  const selectedMat = useMemo(
    () => MATERIAL_DATABASE.find((m) => m.id === input.materialId),
    [input.materialId]
  );

  const applyPreset = (
    preset:
      | 'escort-floor'
      | 'tunnel-dimple'
      | 'firewall-step'
      | 'joggle-lap'
      | '6061-crack'
  ) => {
    const s = unit === 'in' ? 1 / 25.4 : 1;
    const r = (mm: number, d = unit === 'in' ? 3 : 1) => Number((mm * s).toFixed(d));

    if (preset === 'escort-floor') {
      onChange({
        ...input,
        materialId: 'mild-steel-a36',
        mode: 'bead-roll',
        panelWidth: r(380, unit === 'in' ? 2 : 0),
        panelLength: r(540, unit === 'in' ? 2 : 0),
        thickness: r(1.0, unit === 'in' ? 3 : 2),
        beadProfile: 'half-round',
        beadCount: 4,
        beadWidth: r(12.7),
        beadDepth: r(4.5),
        beadPitch: r(80, unit === 'in' ? 2 : 0),
        beadEdgeMargin: r(45, unit === 'in' ? 2 : 0),
        beadEndSetback: r(35, unit === 'in' ? 2 : 0),
        beadDrawInRatio: 0.72,
      });
    } else if (preset === 'tunnel-dimple') {
      onChange({
        ...input,
        materialId: 'aluminum-5052',
        mode: 'dimple-die',
        panelWidth: r(320, unit === 'in' ? 2 : 0),
        panelLength: r(420, unit === 'in' ? 2 : 0),
        thickness: r(1.6, unit === 'in' ? 3 : 2),
        dimpleLayout: 'staggered-grid',
        dimpleRows: 3,
        dimpleCols: 3,
        dimpleHoleDia: r(38.1),
        dimpleFlareAngleDeg: 37,
        dimpleDepth: r(7.5),
        dimplePitchX: r(95, unit === 'in' ? 2 : 0),
        dimplePitchY: r(105, unit === 'in' ? 2 : 0),
      });
    } else if (preset === 'firewall-step') {
      onChange({
        ...input,
        materialId: 'mild-steel-a36',
        mode: 'bead-roll',
        panelWidth: r(450, unit === 'in' ? 2 : 0),
        panelLength: r(320, unit === 'in' ? 2 : 0),
        thickness: r(1.2, unit === 'in' ? 3 : 2),
        beadProfile: 'step-flange',
        beadCount: 2,
        beadWidth: r(16),
        beadDepth: r(6.0),
        beadPitch: r(240, unit === 'in' ? 2 : 0),
        beadEdgeMargin: r(45, unit === 'in' ? 2 : 0),
        beadEndSetback: r(25, unit === 'in' ? 2 : 0),
        beadDrawInRatio: 0.78,
      });
    } else if (preset === 'joggle-lap') {
      onChange({
        ...input,
        materialId: 'mild-steel-a36',
        mode: 'joggle-lap',
        panelWidth: r(260, unit === 'in' ? 2 : 0),
        panelLength: r(400, unit === 'in' ? 2 : 0),
        thickness: r(1.0, unit === 'in' ? 3 : 2),
        joggleDepth: r(1.0, unit === 'in' ? 3 : 2),
        joggleRampLength: r(6.0),
        joggleLapWidth: r(22),
        joggleInsideRadius: r(2.0, unit === 'in' ? 3 : 2),
        plugHolePitch: r(45, unit === 'in' ? 2 : 0),
        includePlugHoles: true,
      });
    } else {
      onChange({
        ...input,
        materialId: 'aluminum-6061',
        mode: 'dimple-die',
        panelWidth: r(240, unit === 'in' ? 2 : 0),
        panelLength: r(280, unit === 'in' ? 2 : 0),
        thickness: r(2.0, unit === 'in' ? 3 : 2),
        dimpleLayout: 'linear-row',
        dimpleRows: 2,
        dimpleCols: 2,
        dimpleHoleDia: r(50.8),
        dimpleFlareAngleDeg: 45,
        dimpleDepth: r(10.0),
        dimplePitchX: r(110, unit === 'in' ? 2 : 0),
        dimplePitchY: r(110, unit === 'in' ? 2 : 0),
      });
    }
  };

  // Plan View SVG geometry
  const planSvg = useMemo(() => {
    const w = Math.max(10, result.cutWidth);
    const l = Math.max(10, result.cutLength);
    const padX = w * 0.1;
    const padY = l * 0.08;
    const vw = w + padX * 2;
    const vh = l + padY * 2;
    const sw = Math.max(vw, vh) * 0.0038;
    return {
      viewBox: `${(-padX).toFixed(2)} ${(-padY).toFixed(2)} ${vw.toFixed(2)} ${vh.toFixed(2)}`,
      w,
      l,
      sw,
    };
  }, [result.cutWidth, result.cutLength]);

  // Cross-section SVG geometry
  const sectionSvg = useMemo(() => {
    const pts = [...result.crossSectionBottomPts, ...result.crossSectionTopPts];
    if (pts.length === 0) {
      return {
        viewBox: '0 -10 100 20',
        botPath: '',
        topPath: '',
        polyPts: '',
        sw: 0.4,
        minY: -5,
        maxY: 5,
        spanX: 100,
      };
    }
    const xs = pts.map((p) => p.x);
    const ys = pts.map((p) => p.y);
    const minX = Math.min(...xs);
    const maxX = Math.max(...xs);
    const minY = Math.min(...ys);
    const maxY = Math.max(...ys);
    const spanX = Math.max(10, maxX - minX);
    // Exaggerate vertical Y slightly only if ultra-flat so profile reads clearly
    const rawSpanY = Math.max(1, maxY - minY);
    const padX = spanX * 0.06;
    const padY = Math.max(rawSpanY * 0.65, spanX * 0.06);
    const vx = minX - padX;
    const vy = -(maxY + padY);
    const vw = spanX + padX * 2;
    const vh = rawSpanY + padY * 2;
    const sw = Math.max(vw, vh) * 0.0045;

    const toSvg = (p: { x: number; y: number }) => `${p.x.toFixed(3)},${(-p.y).toFixed(3)}`;
    const polyPts = [
      ...result.crossSectionBottomPts,
      ...result.crossSectionTopPts.slice().reverse(),
    ]
      .map(toSvg)
      .join(' ');
    const botPath = result.crossSectionBottomPts
      .map((p, i) => `${i === 0 ? 'M' : 'L'} ${toSvg(p)}`)
      .join(' ');
    const topPath = result.crossSectionTopPts
      .map((p, i) => `${i === 0 ? 'M' : 'L'} ${toSvg(p)}`)
      .join(' ');

    return {
      viewBox: `${vx.toFixed(2)} ${vy.toFixed(2)} ${vw.toFixed(2)} ${vh.toFixed(2)}`,
      polyPts,
      botPath,
      topPath,
      sw,
      minY,
      maxY,
      spanX,
    };
  }, [result.crossSectionBottomPts, result.crossSectionTopPts]);

  return (
    <div className="max-w-[1600px] mx-auto px-4 sm:px-6 py-5 space-y-5">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <h1 className="text-xl font-semibold text-slate-900 tracking-tight">
            Bead Roller, Dimple Die &amp; Joggle Panel Forming
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Pre-bead pull-in allowances, panel stiffness multipliers, flared dimple hoop strain &amp; press tonnage, and flush lap joggles
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex flex-wrap items-center gap-1 bg-slate-100 p-1 rounded-md border border-slate-200">
            {(
              [
                { id: 'escort-floor', label: 'Escort Floor Ribs' },
                { id: 'tunnel-dimple', label: 'Tunnel Dimples' },
                { id: 'firewall-step', label: 'Firewall Step' },
                { id: 'joggle-lap', label: 'Flush Joggle Lap' },
                { id: '6061-crack', label: '6061-T6 Flare Check' },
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
        {/* Left Sidebar */}
        <aside className="lg:col-span-4 xl:col-span-3 space-y-4">
          <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-3.5">
            <h2 className="text-xs font-semibold text-slate-800 uppercase tracking-wider">
              Panel Forming Operation
            </h2>

            <div className="grid grid-cols-3 gap-1 bg-slate-100 p-1 rounded-md border border-slate-200">
              {(
                [
                  { id: 'bead-roll', label: 'Bead Roll' },
                  { id: 'dimple-die', label: 'Dimple Die' },
                  { id: 'joggle-lap', label: 'Joggle Lap' },
                ] as Array<{ id: PanelFormingMode; label: string }>
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => onChange({ ...input, mode: m.id })}
                  className={`py-1.5 text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                    input.mode === m.id
                      ? 'bg-white text-blue-700 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Sheet Alloy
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

            <div className="grid grid-cols-3 gap-2">
              <label className="block">
                <span className="block text-[11px] font-medium text-slate-600 mb-1">
                  Width ({unit})
                </span>
                <input
                  type="number"
                  min={unit === 'in' ? 1 : 25}
                  step={unit === 'in' ? 0.5 : 10}
                  value={input.panelWidth}
                  onChange={(e) =>
                    onChange({
                      ...input,
                      panelWidth: Math.max(unit === 'in' ? 1 : 25, Number(e.target.value) || 0),
                    })
                  }
                  className="w-full px-2 py-1.5 text-xs font-mono tabular-nums bg-white border border-slate-300 rounded-md"
                />
              </label>

              <label className="block">
                <span className="block text-[11px] font-medium text-slate-600 mb-1">
                  Length ({unit})
                </span>
                <input
                  type="number"
                  min={unit === 'in' ? 1 : 25}
                  step={unit === 'in' ? 0.5 : 10}
                  value={input.panelLength}
                  onChange={(e) =>
                    onChange({
                      ...input,
                      panelLength: Math.max(unit === 'in' ? 1 : 25, Number(e.target.value) || 0),
                    })
                  }
                  className="w-full px-2 py-1.5 text-xs font-mono tabular-nums bg-white border border-slate-300 rounded-md"
                />
              </label>

              <label className="block">
                <span className="block text-[11px] font-medium text-slate-600 mb-1">
                  Thick T ({unit})
                </span>
                <input
                  type="number"
                  min={unit === 'in' ? 0.015 : 0.4}
                  step={unit === 'in' ? 0.005 : 0.1}
                  value={input.thickness}
                  onChange={(e) =>
                    onChange({
                      ...input,
                      thickness: Math.max(unit === 'in' ? 0.015 : 0.4, Number(e.target.value) || 0),
                    })
                  }
                  className="w-full px-2 py-1.5 text-xs font-mono tabular-nums bg-white border border-slate-300 rounded-md"
                />
              </label>
            </div>
          </div>

          {/* Mode-Specific Parameters */}
          {input.mode === 'bead-roll' && (
            <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
              <h2 className="text-xs font-semibold text-slate-800 uppercase tracking-wider">
                Bead Die &amp; Pull-In Settings
              </h2>

              <div className="grid grid-cols-3 gap-1 bg-slate-100 p-1 rounded-md border border-slate-200">
                {(
                  [
                    { id: 'half-round', label: 'Half-Round' },
                    { id: 'flat-rib', label: 'Flat Rib' },
                    { id: 'step-flange', label: 'Step Bead' },
                  ] as Array<{ id: BeadProfileType; label: string }>
                ).map((bp) => (
                  <button
                    key={bp.id}
                    type="button"
                    onClick={() => onChange({ ...input, beadProfile: bp.id })}
                    className={`py-1 text-[11px] font-medium rounded transition-colors cursor-pointer ${
                      input.beadProfile === bp.id
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {bp.label}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <label className="block">
                  <span className="block text-[11px] font-medium text-slate-600 mb-1">
                    Bead Count
                  </span>
                  <input
                    type="number"
                    min={1}
                    max={12}
                    step={1}
                    value={input.beadCount}
                    onChange={(e) =>
                      onChange({
                        ...input,
                        beadCount: Math.max(1, Math.min(12, Math.round(Number(e.target.value) || 1))),
                      })
                    }
                    className="w-full px-2 py-1.5 text-xs font-mono tabular-nums bg-white border border-slate-300 rounded-md"
                  />
                </label>

                <label className="block">
                  <span className="block text-[11px] font-medium text-slate-600 mb-1">
                    Center Pitch ({unit})
                  </span>
                  <input
                    type="number"
                    min={unit === 'in' ? 0.5 : 12}
                    step={unit === 'in' ? 0.25 : 5}
                    value={input.beadPitch}
                    onChange={(e) =>
                      onChange({
                        ...input,
                        beadPitch: Math.max(unit === 'in' ? 0.5 : 12, Number(e.target.value) || 0),
                      })
                    }
                    className="w-full px-2 py-1.5 text-xs font-mono tabular-nums bg-white border border-slate-300 rounded-md"
                  />
                </label>

                <label className="block">
                  <span className="block text-[11px] font-medium text-slate-600 mb-1">
                    Die Width ({unit})
                  </span>
                  <input
                    type="number"
                    min={unit === 'in' ? 0.15 : 4}
                    step={unit === 'in' ? 0.05 : 0.5}
                    value={input.beadWidth}
                    onChange={(e) =>
                      onChange({
                        ...input,
                        beadWidth: Math.max(unit === 'in' ? 0.15 : 4, Number(e.target.value) || 0),
                      })
                    }
                    className="w-full px-2 py-1.5 text-xs font-mono tabular-nums bg-white border border-slate-300 rounded-md"
                  />
                </label>

                <label className="block">
                  <span className="block text-[11px] font-medium text-slate-600 mb-1">
                    Bead Depth ({unit})
                  </span>
                  <input
                    type="number"
                    min={unit === 'in' ? 0.03 : 0.8}
                    step={unit === 'in' ? 0.02 : 0.5}
                    value={input.beadDepth}
                    onChange={(e) =>
                      onChange({
                        ...input,
                        beadDepth: Math.max(unit === 'in' ? 0.03 : 0.8, Number(e.target.value) || 0),
                      })
                    }
                    className="w-full px-2 py-1.5 text-xs font-mono tabular-nums bg-white border border-slate-300 rounded-md"
                  />
                </label>

                <label className="block">
                  <span className="block text-[11px] font-medium text-slate-600 mb-1">
                    End Setback ({unit})
                  </span>
                  <input
                    type="number"
                    min={unit === 'in' ? 0.25 : 6}
                    step={unit === 'in' ? 0.25 : 5}
                    value={input.beadEndSetback}
                    onChange={(e) =>
                      onChange({
                        ...input,
                        beadEndSetback: Math.max(unit === 'in' ? 0.25 : 6, Number(e.target.value) || 0),
                      })
                    }
                    className="w-full px-2 py-1.5 text-xs font-mono tabular-nums bg-white border border-slate-300 rounded-md"
                  />
                </label>

                <label className="block">
                  <span className="block text-[11px] font-medium text-slate-600 mb-1">
                    Draw-In Factor ({Math.round(input.beadDrawInRatio * 100)}%)
                  </span>
                  <input
                    type="range"
                    min={0.4}
                    max={0.95}
                    step={0.02}
                    value={input.beadDrawInRatio}
                    onChange={(e) =>
                      onChange({
                        ...input,
                        beadDrawInRatio: Number(e.target.value),
                      })
                    }
                    className="w-full mt-2 accent-blue-600"
                  />
                </label>
              </div>
            </div>
          )}

          {input.mode === 'dimple-die' && (
            <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
              <h2 className="text-xs font-semibold text-slate-800 uppercase tracking-wider">
                Dimple Die &amp; Grid Pattern
              </h2>

              <div className="grid grid-cols-3 gap-1 bg-slate-100 p-1 rounded-md border border-slate-200">
                {(
                  [
                    { id: 'single', label: 'Single' },
                    { id: 'linear-row', label: 'Grid' },
                    { id: 'staggered-grid', label: 'Staggered' },
                  ] as Array<{ id: DimpleLayoutType; label: string }>
                ).map((dl) => (
                  <button
                    key={dl.id}
                    type="button"
                    onClick={() => onChange({ ...input, dimpleLayout: dl.id })}
                    className={`py-1 text-[11px] font-medium rounded transition-colors cursor-pointer ${
                      input.dimpleLayout === dl.id
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {dl.label}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <label className="block">
                  <span className="block text-[11px] font-medium text-slate-600 mb-1">
                    Pilot Hole Ø ({unit})
                  </span>
                  <input
                    type="number"
                    min={unit === 'in' ? 0.35 : 9}
                    step={unit === 'in' ? 0.125 : 2}
                    value={input.dimpleHoleDia}
                    onChange={(e) =>
                      onChange({
                        ...input,
                        dimpleHoleDia: Math.max(unit === 'in' ? 0.35 : 9, Number(e.target.value) || 0),
                      })
                    }
                    className="w-full px-2 py-1.5 text-xs font-mono tabular-nums bg-white border border-slate-300 rounded-md"
                  />
                </label>

                <label className="block">
                  <span className="block text-[11px] font-medium text-slate-600 mb-1">
                    Flare Angle (°)
                  </span>
                  <input
                    type="number"
                    min={20}
                    max={60}
                    step={1}
                    value={input.dimpleFlareAngleDeg}
                    onChange={(e) =>
                      onChange({
                        ...input,
                        dimpleFlareAngleDeg: Math.max(20, Math.min(60, Number(e.target.value) || 37)),
                      })
                    }
                    className="w-full px-2 py-1.5 text-xs font-mono tabular-nums bg-white border border-slate-300 rounded-md"
                  />
                </label>

                <label className="block">
                  <span className="block text-[11px] font-medium text-slate-600 mb-1">
                    Flare Depth ({unit})
                  </span>
                  <input
                    type="number"
                    min={unit === 'in' ? 0.08 : 2}
                    step={unit === 'in' ? 0.03 : 0.5}
                    value={input.dimpleDepth}
                    onChange={(e) =>
                      onChange({
                        ...input,
                        dimpleDepth: Math.max(unit === 'in' ? 0.08 : 2, Number(e.target.value) || 0),
                      })
                    }
                    className="w-full px-2 py-1.5 text-xs font-mono tabular-nums bg-white border border-slate-300 rounded-md"
                  />
                </label>

                {input.dimpleLayout !== 'single' && (
                  <>
                    <label className="block">
                      <span className="block text-[11px] font-medium text-slate-600 mb-1">
                        Cols × Rows
                      </span>
                      <div className="grid grid-cols-2 gap-1.5">
                        <input
                          type="number"
                          min={1}
                          max={10}
                          value={input.dimpleCols}
                          onChange={(e) =>
                            onChange({
                              ...input,
                              dimpleCols: Math.max(1, Math.min(10, Math.round(Number(e.target.value) || 1))),
                            })
                          }
                          className="w-full px-2 py-1.5 text-xs font-mono tabular-nums bg-white border border-slate-300 rounded-md"
                        />
                        <input
                          type="number"
                          min={1}
                          max={8}
                          value={input.dimpleRows}
                          onChange={(e) =>
                            onChange({
                              ...input,
                              dimpleRows: Math.max(1, Math.min(8, Math.round(Number(e.target.value) || 1))),
                            })
                          }
                          className="w-full px-2 py-1.5 text-xs font-mono tabular-nums bg-white border border-slate-300 rounded-md"
                        />
                      </div>
                    </label>

                    <label className="block">
                      <span className="block text-[11px] font-medium text-slate-600 mb-1">
                        Pitch X ({unit})
                      </span>
                      <input
                        type="number"
                        min={unit === 'in' ? 0.8 : 20}
                        step={unit === 'in' ? 0.25 : 5}
                        value={input.dimplePitchX}
                        onChange={(e) =>
                          onChange({
                            ...input,
                            dimplePitchX: Math.max(unit === 'in' ? 0.8 : 20, Number(e.target.value) || 0),
                          })
                        }
                        className="w-full px-2 py-1.5 text-xs font-mono tabular-nums bg-white border border-slate-300 rounded-md"
                      />
                    </label>

                    <label className="block">
                      <span className="block text-[11px] font-medium text-slate-600 mb-1">
                        Pitch Y ({unit})
                      </span>
                      <input
                        type="number"
                        min={unit === 'in' ? 0.8 : 20}
                        step={unit === 'in' ? 0.25 : 5}
                        value={input.dimplePitchY}
                        onChange={(e) =>
                          onChange({
                            ...input,
                            dimplePitchY: Math.max(unit === 'in' ? 0.8 : 20, Number(e.target.value) || 0),
                          })
                        }
                        className="w-full px-2 py-1.5 text-xs font-mono tabular-nums bg-white border border-slate-300 rounded-md"
                      />
                    </label>
                  </>
                )}
              </div>
            </div>
          )}

          {input.mode === 'joggle-lap' && (
            <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
              <h2 className="text-xs font-semibold text-slate-800 uppercase tracking-wider">
                Joggle Step &amp; Plug-Weld Lap
              </h2>

              <div className="grid grid-cols-2 gap-2.5">
                <label className="block">
                  <span className="block text-[11px] font-medium text-slate-600 mb-1">
                    Step Depth ({unit})
                  </span>
                  <input
                    type="number"
                    min={unit === 'in' ? 0.015 : 0.4}
                    step={unit === 'in' ? 0.005 : 0.1}
                    value={input.joggleDepth}
                    onChange={(e) =>
                      onChange({
                        ...input,
                        joggleDepth: Math.max(unit === 'in' ? 0.015 : 0.4, Number(e.target.value) || 0),
                      })
                    }
                    className="w-full px-2 py-1.5 text-xs font-mono tabular-nums bg-white border border-slate-300 rounded-md"
                  />
                </label>

                <label className="block">
                  <span className="block text-[11px] font-medium text-slate-600 mb-1">
                    Ramp Run ({unit})
                  </span>
                  <input
                    type="number"
                    min={unit === 'in' ? 0.08 : 2}
                    step={unit === 'in' ? 0.05 : 0.5}
                    value={input.joggleRampLength}
                    onChange={(e) =>
                      onChange({
                        ...input,
                        joggleRampLength: Math.max(unit === 'in' ? 0.08 : 2, Number(e.target.value) || 0),
                      })
                    }
                    className="w-full px-2 py-1.5 text-xs font-mono tabular-nums bg-white border border-slate-300 rounded-md"
                  />
                </label>

                <label className="block">
                  <span className="block text-[11px] font-medium text-slate-600 mb-1">
                    Lap Width ({unit})
                  </span>
                  <input
                    type="number"
                    min={unit === 'in' ? 0.35 : 10}
                    step={unit === 'in' ? 0.125 : 2}
                    value={input.joggleLapWidth}
                    onChange={(e) =>
                      onChange({
                        ...input,
                        joggleLapWidth: Math.max(unit === 'in' ? 0.35 : 10, Number(e.target.value) || 0),
                      })
                    }
                    className="w-full px-2 py-1.5 text-xs font-mono tabular-nums bg-white border border-slate-300 rounded-md"
                  />
                </label>

                <label className="block">
                  <span className="block text-[11px] font-medium text-slate-600 mb-1">
                    Plug Pitch ({unit})
                  </span>
                  <input
                    type="number"
                    min={unit === 'in' ? 0.8 : 20}
                    step={unit === 'in' ? 0.25 : 5}
                    value={input.plugHolePitch}
                    onChange={(e) =>
                      onChange({
                        ...input,
                        plugHolePitch: Math.max(unit === 'in' ? 0.8 : 20, Number(e.target.value) || 0),
                      })
                    }
                    className="w-full px-2 py-1.5 text-xs font-mono tabular-nums bg-white border border-slate-300 rounded-md"
                  />
                </label>
              </div>

              <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={input.includePlugHoles}
                  onChange={(e) =>
                    onChange({ ...input, includePlugHoles: e.target.checked })
                  }
                  className="rounded border-slate-300 text-blue-600"
                />
                Include staggered plug-weld / Cleco holes ({result.plugHoleDia.toFixed(smallDec)} {unit})
              </label>
            </div>
          )}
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
                Pre-Form Shear Blank
              </div>
              <div className="text-lg font-mono font-bold text-slate-900 tabular-nums mt-0.5">
                {result.cutWidth.toFixed(smallDec)} × {result.cutLength.toFixed(smallDec)}{' '}
                <span className="text-xs font-normal text-slate-500">{unit}</span>
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5 font-mono tabular-nums">
                Finished {result.finishedWidth.toFixed(smallDec)} ×{' '}
                {result.finishedLength.toFixed(smallDec)} {unit}
              </div>
            </div>

            {input.mode === 'bead-roll' && (
              <>
                <div className="bg-white border border-slate-200 rounded-lg p-3.5">
                  <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wider">
                    Bead Pull-In Allowance
                  </div>
                  <div className="text-lg font-mono font-bold text-blue-700 tabular-nums mt-0.5">
                    +{result.totalBeadPull.toFixed(dec)}{' '}
                    <span className="text-xs font-normal text-slate-500">{unit}</span>
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5 font-mono tabular-nums">
                    {result.beadPullPerBead.toFixed(dec)} {unit}/bead ·{' '}
                    {result.recommendedBeadPasses} passes
                  </div>
                </div>

                <div className="bg-white border border-slate-200 rounded-lg p-3.5">
                  <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wider">
                    Panel Stiffness Gain
                  </div>
                  <div className="text-lg font-mono font-bold text-slate-900 tabular-nums mt-0.5">
                    {result.stiffnessMultiplier.toFixed(1)}×{' '}
                    <span className="text-xs font-normal text-slate-500">rigidity</span>
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5 font-mono tabular-nums">
                    Equiv. {result.equivalentFlatThickness.toFixed(dec)} {unit} flat (-
                    {result.weightSavedPct.toFixed(0)}% wt)
                  </div>
                </div>
              </>
            )}

            {input.mode === 'dimple-die' && (
              <>
                <div className="bg-white border border-slate-200 rounded-lg p-3.5">
                  <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wider">
                    Flare Bell &amp; Strain
                  </div>
                  <div className="text-lg font-mono font-bold text-blue-700 tabular-nums mt-0.5">
                    Ø {result.dimpleBellDia.toFixed(smallDec)}{' '}
                    <span className="text-xs font-normal text-slate-500">{unit}</span>
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5 font-mono tabular-nums">
                    Strain {result.dimpleHoopStrainPct.toFixed(1)}% /{' '}
                    {result.dimpleMaxSafeStrainPct}% safe
                  </div>
                </div>

                <div className="bg-white border border-slate-200 rounded-lg p-3.5">
                  <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wider">
                    Press Force &amp; Count
                  </div>
                  <div className="text-lg font-mono font-bold text-slate-900 tabular-nums mt-0.5">
                    {result.dimplePressTons.toFixed(1)}{' '}
                    <span className="text-xs font-normal text-slate-500">US tons</span>
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5 font-mono tabular-nums">
                    {result.dimplePressForceKN.toFixed(1)} kN · {result.dimples.length} holes
                  </div>
                </div>
              </>
            )}

            {input.mode === 'joggle-lap' && (
              <>
                <div className="bg-white border border-slate-200 rounded-lg p-3.5">
                  <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wider">
                    Joggle Take-Up &amp; Angle
                  </div>
                  <div className="text-lg font-mono font-bold text-blue-700 tabular-nums mt-0.5">
                    +{result.joggleExtraStrip.toFixed(dec)}{' '}
                    <span className="text-xs font-normal text-slate-500">{unit}</span>
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5 font-mono tabular-nums">
                    Ramp {result.joggleStepAngleDeg.toFixed(1)}° ·{' '}
                    {result.joggleFormForceKN.toFixed(1)} kN
                  </div>
                </div>

                <div className="bg-white border border-slate-200 rounded-lg p-3.5">
                  <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wider">
                    Plug-Weld Layout
                  </div>
                  <div className="text-lg font-mono font-bold text-slate-900 tabular-nums mt-0.5">
                    {result.plugHoles.length}{' '}
                    <span className="text-xs font-normal text-slate-500">
                      holes @ Ø{result.plugHoleDia.toFixed(smallDec)} {unit}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5 font-mono tabular-nums">
                    Lap {input.joggleLapWidth.toFixed(smallDec)} {unit} · Step{' '}
                    {input.joggleDepth.toFixed(dec)} {unit}
                  </div>
                </div>
              </>
            )}

            <div className="bg-white border border-slate-200 rounded-lg p-3.5">
              <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wider">
                Panel Mass &amp; Clearances
              </div>
              <div className="text-lg font-mono font-bold text-slate-900 tabular-nums mt-0.5">
                {convertMassFromKg(result.partMassKg, unit).toFixed(2)}{' '}
                <span className="text-xs font-normal text-slate-500">
                  {massUnitLabel(unit)}
                </span>
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5 font-mono tabular-nums">
                {input.mode === 'dimple-die'
                  ? `Edge ${result.minEdgeClearance.toFixed(smallDec)} · Web ${result.minWebClearance.toFixed(smallDec)} ${unit}`
                  : `Gauge T=${input.thickness.toFixed(dec)} ${unit}`}
              </div>
            </div>
          </div>

          {/* View Switcher & Quick Exports */}
          <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-slate-200 rounded-lg px-4 py-2.5 no-print">
            <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-md">
              {(
                [
                  { id: 'split', label: 'Split View' },
                  { id: 'plan', label: '1:1 Panel Blank' },
                  { id: 'section', label: 'Formed Cross-Section' },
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
                onClick={() => exportPanelFormingTemplatePDF(input, result, unit, '1to1')}
                className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-md cursor-pointer"
                title="Download exact 1:1 actual-size PDF template (auto-tiled across sheets if larger than A4/Letter)"
              >
                <Download className="w-3.5 h-3.5" />
                1:1 Template PDF
              </button>
              <button
                type="button"
                onClick={() => exportPanelFormingTemplatePDF(input, result, unit, 'fit-page')}
                className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-md cursor-pointer"
                title="Download single-page PDF scaled proportionally to fit A4 / US Letter paper"
              >
                <Download className="w-3.5 h-3.5" />
                Fit-to-Page PDF
              </button>
              <button
                type="button"
                onClick={() => exportPanelFormingFlatSVG(input, result, unit)}
                className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:text-slate-900 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 text-blue-600" />
                1:1 SVG
              </button>
              <button
                type="button"
                onClick={() => exportPanelFormingCAD(input, result, unit, '2d', 'dxf')}
                className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:text-slate-900 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer"
              >
                <FileCode2 className="w-3.5 h-3.5 text-blue-600" />
                2D DXF
              </button>
              <button
                type="button"
                onClick={() => exportPanelFormingCAD(input, result, unit, '2d', 'dwg')}
                className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:text-slate-900 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer"
              >
                <FileCode2 className="w-3.5 h-3.5 text-indigo-600" />
                2D DWG
              </button>
              <button
                type="button"
                onClick={() => exportPanelFormingCAD(input, result, unit, '2d', 'ai')}
                className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:text-slate-900 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer"
                title="Export 1:1 layered Adobe Illustrator (.ai) vector pattern"
              >
                <FileCode2 className="w-3.5 h-3.5 text-orange-600" />
                2D .AI
              </button>
              <button
                type="button"
                onClick={() => exportPanelFormingCAD(input, result, unit, '3d', 'dxf')}
                className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:text-slate-900 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer"
              >
                <FileCode2 className="w-3.5 h-3.5 text-emerald-600" />
                3D DXF
              </button>
              <button
                type="button"
                onClick={() => exportPanelFormingCAD(input, result, unit, '3d', 'dwg')}
                className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:text-slate-900 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer"
              >
                <FileCode2 className="w-3.5 h-3.5 text-emerald-700" />
                3D DWG
              </button>
              <button
                type="button"
                onClick={() => exportPanelFormingStepIges(input, result, unit, 'step')}
                className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-teal-800 bg-teal-50 hover:bg-teal-100 border border-teal-200 rounded-md cursor-pointer"
                title="Export ISO 10303-21 STEP AP214 3D formed panel solid (.step)"
              >
                <FileCode2 className="w-3.5 h-3.5 text-teal-700" />
                3D STEP
              </button>
              <button
                type="button"
                onClick={() => exportPanelFormingStepIges(input, result, unit, 'iges')}
                className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-cyan-800 bg-cyan-50 hover:bg-cyan-100 border border-cyan-200 rounded-md cursor-pointer"
                title="Export IGES 5.3 3D NURBS formed panel (.igs)"
              >
                <FileCode2 className="w-3.5 h-3.5 text-cyan-700" />
                3D IGES
              </button>
              <button
                type="button"
                onClick={() => exportPanelFormingCSV(input, result, unit)}
                className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:text-slate-900 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer"
              >
                <FileSpreadsheet className="w-3.5 h-3.5 text-blue-600" />
                Setup CSV
              </button>
              <button
                type="button"
                onClick={() => {
                  const mmScale = unit === 'in' ? 25.4 : 1;
                  const wMm = result.cutWidth * mmScale;
                  const lMm = result.cutLength * mmScale;
                  const holes =
                    input.mode === 'dimple-die'
                      ? result.dimples.map((d) => ({
                          x: d.x * mmScale,
                          y: d.y * mmScale,
                          diaMm: d.pilotDia * mmScale,
                        }))
                      : input.mode === 'joggle-lap' && input.includePlugHoles
                        ? result.plugHoles.map((p) => ({
                            x: p.x * mmScale,
                            y: p.y * mmScale,
                            diaMm: p.dia * mmScale,
                          }))
                        : [];
                  const bendLines =
                    input.mode === 'bead-roll'
                      ? result.beads.map((b) => ({
                          from: { x: b.centerX * mmScale, y: b.startY * mmScale },
                          to: { x: b.centerX * mmScale, y: b.endY * mmScale },
                        }))
                      : input.mode === 'joggle-lap'
                        ? [
                            {
                              from: { x: 0, y: input.joggleLapWidth * mmScale },
                              to: { x: wMm, y: input.joggleLapWidth * mmScale },
                            },
                          ]
                        : [];
                  pushFlatPartToSheetNest({
                    sourceTool: 'Bead & Dimple Panel',
                    name: `${input.mode} Panel (${Math.round(wMm)}×${Math.round(lMm)}mm)`,
                    qty: 1,
                    widthMm: wMm,
                    heightMm: lMm,
                    thicknessMm: input.thickness * mmScale,
                    materialLabel: `${(input.thickness * mmScale).toFixed(1)}mm ${selectedMat?.grade || input.materialId}`,
                    outerOutline: [
                      { x: 0, y: 0 },
                      { x: wMm, y: 0 },
                      { x: wMm, y: lMm },
                      { x: 0, y: lMm },
                    ],
                    holes,
                    bendLines,
                  });
                  setBridgeFlash('nest');
                }}
                className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-blue-800 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-md cursor-pointer"
                title="Add blank pattern and dimple/plug holes to the 2D Sheet Nesting queue"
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
                      description: `${(input.thickness * mmScale).toFixed(1)}mm ${selectedMat?.grade || input.materialId} Formed Panel (${input.mode})`,
                      qty: 1,
                      unitLabel: 'pcs',
                      unitCost: Math.max(18, Math.round(result.partMassKg * 14 + 12)),
                      unitWeightKg: Number(result.partMassKg.toFixed(3)),
                    },
                  ]);
                  setBridgeFlash('quote');
                }}
                className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-md cursor-pointer"
                title="Add formed panel blank to Ref 30 Job Quote BOM"
              >
                <FilePlus2 className="w-3.5 h-3.5 text-emerald-600" />
                {bridgeFlash === 'quote' ? 'Added to Quote!' : 'Add to Quote'}
              </button>
            </div>
          </div>

          {bridgeFlash !== 'idle' && (
            <div className="bg-emerald-50 border border-emerald-200 rounded-md px-3.5 py-2 flex flex-wrap items-center justify-between gap-2 text-xs text-emerald-900">
              <div className="flex items-center gap-1.5 font-medium">
                <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                <span>
                  {bridgeFlash === 'nest'
                    ? 'Panel flat blank queued in 2D Sheet Nesting.'
                    : 'Formed panel added to Job Quote Estimator BOM.'}
                </span>
              </div>
              <div className="flex items-center gap-3">
                {bridgeFlash === 'nest' && onOpenSheetNesting && (
                  <button
                    type="button"
                    onClick={onOpenSheetNesting}
                    className="inline-flex items-center gap-1 font-semibold text-blue-700 hover:underline cursor-pointer"
                  >
                    Open 2D Sheet Nest
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                )}
                {bridgeFlash === 'quote' && onOpenJobQuote && (
                  <button
                    type="button"
                    onClick={onOpenJobQuote}
                    className="inline-flex items-center gap-1 font-semibold text-emerald-800 hover:underline cursor-pointer"
                  >
                    Open Job Quote
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setBridgeFlash('idle')}
                  className="text-slate-500 hover:text-slate-800 cursor-pointer"
                >
                  Dismiss
                </button>
              </div>
            </div>
          )}

          {/* Drawings Grid */}
          <div
            className={`grid gap-5 ${
              viewMode === 'split' ? 'grid-cols-1 xl:grid-cols-2' : 'grid-cols-1'
            }`}
          >
            {/* 1. 2D Pre-Form Panel Layout */}
            {(viewMode === 'split' || viewMode === 'plan') && (
              <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900">
                      Pre-Form Panel Layout &amp; Tooling Map
                    </h3>
                    <p className="text-[11px] text-slate-500">
                      Shear blank {result.cutWidth.toFixed(smallDec)} ×{' '}
                      {result.cutLength.toFixed(smallDec)} {unit} · Target finished{' '}
                      {result.finishedWidth.toFixed(smallDec)} {unit}
                    </p>
                  </div>
                </div>

                <div className="bg-slate-50 border border-slate-200 rounded-md p-3 flex flex-col justify-between gap-2.5 min-h-[290px]">
                  <div className="flex-1 flex items-center justify-center w-full">
                    <svg
                      viewBox={planSvg.viewBox}
                      className="w-full max-h-[270px]"
                      role="img"
                      aria-label="Panel forming flat layout plan"
                    >
                      {/* Shear Blank */}
                      <rect
                        x={0}
                        y={0}
                        width={planSvg.w}
                        height={planSvg.l}
                        fill="#e2e8f0"
                        fillOpacity={0.45}
                        stroke="#0f172a"
                        strokeWidth={planSvg.sw * 1.4}
                      />

                      {/* Finished Width Reference if allowance > 0 */}
                      {result.widthAllowance > 0.05 && (
                        <rect
                          x={result.widthAllowance * 0.5}
                          y={0}
                          width={result.finishedWidth}
                          height={planSvg.l}
                          fill="none"
                          stroke="#64748b"
                          strokeWidth={planSvg.sw * 0.85}
                          strokeDasharray={`${planSvg.sw * 3} ${planSvg.sw * 2}`}
                        />
                      )}

                      {input.mode === 'bead-roll' &&
                        result.beads.map((b) => {
                          const scaleX = planSvg.w / Math.max(1e-6, result.finishedWidth);
                          const cx = b.centerX * scaleX;
                          return (
                            <g key={b.index}>
                              <rect
                                x={cx - input.beadWidth * 0.5}
                                y={b.startY}
                                width={input.beadWidth}
                                height={Math.max(1, b.endY - b.startY)}
                                fill="#93c5fd"
                                fillOpacity={0.55}
                                stroke="#0284c7"
                                strokeWidth={planSvg.sw * 0.8}
                              />
                              <line
                                x1={cx}
                                y1={b.startY}
                                x2={cx}
                                y2={b.endY}
                                stroke="#1d4ed8"
                                strokeWidth={planSvg.sw * 1.1}
                                strokeDasharray={`${planSvg.sw * 2.5} ${planSvg.sw * 1.5}`}
                              />
                            </g>
                          );
                        })}

                      {input.mode === 'dimple-die' &&
                        result.dimples.map((d) => (
                          <g key={d.id}>
                            <circle
                              cx={d.x}
                              cy={d.y}
                              r={d.bellDia * 0.5}
                              fill="#bfdbfe"
                              fillOpacity={0.5}
                              stroke="#2563eb"
                              strokeWidth={planSvg.sw * 0.9}
                              strokeDasharray={`${planSvg.sw * 2.2} ${planSvg.sw * 1.4}`}
                            />
                            <circle
                              cx={d.x}
                              cy={d.y}
                              r={d.pilotDia * 0.5}
                              fill="#ffffff"
                              stroke="#0f172a"
                              strokeWidth={planSvg.sw * 1.2}
                            />
                          </g>
                        ))}

                      {input.mode === 'joggle-lap' && (
                        <>
                          <rect
                            x={0}
                            y={0}
                            width={input.joggleLapWidth}
                            height={planSvg.l}
                            fill="#bae6fd"
                            fillOpacity={0.5}
                          />
                          <line
                            x1={input.joggleLapWidth}
                            y1={0}
                            x2={input.joggleLapWidth}
                            y2={planSvg.l}
                            stroke="#2563eb"
                            strokeWidth={planSvg.sw * 1.2}
                            strokeDasharray={`${planSvg.sw * 2.5} ${planSvg.sw * 1.5}`}
                          />
                          <line
                            x1={input.joggleLapWidth + input.joggleRampLength + result.joggleExtraStrip}
                            y1={0}
                            x2={input.joggleLapWidth + input.joggleRampLength + result.joggleExtraStrip}
                            y2={planSvg.l}
                            stroke="#2563eb"
                            strokeWidth={planSvg.sw * 1.2}
                            strokeDasharray={`${planSvg.sw * 2.5} ${planSvg.sw * 1.5}`}
                          />
                          {result.plugHoles.map((p) => (
                            <circle
                              key={p.id}
                              cx={p.x}
                              cy={p.y}
                              r={p.dia * 0.5}
                              fill="#ffffff"
                              stroke="#dc2626"
                              strokeWidth={planSvg.sw * 1.2}
                            />
                          ))}
                        </>
                      )}
                    </svg>
                  </div>

                  <div className="pt-2 border-t border-slate-200/80 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-mono font-semibold text-slate-900 tabular-nums">
                      Shear Blank: {result.cutWidth.toFixed(smallDec)} ×{' '}
                      {result.cutLength.toFixed(smallDec)} {unit}
                    </span>
                    <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-600">
                      {input.mode === 'bead-roll' && (
                        <>
                          <span className="inline-flex items-center gap-1.5">
                            <span className="w-3 h-2 bg-sky-200 border border-sky-600 inline-block" />
                            Bead Zone
                          </span>
                          <span className="inline-flex items-center gap-1.5">
                            <span className="w-3.5 border-t border-dashed border-slate-500" />
                            Finished Width
                          </span>
                        </>
                      )}
                      {input.mode === 'dimple-die' && (
                        <>
                          <span className="inline-flex items-center gap-1.5">
                            <span className="w-2.5 h-2.5 rounded-full border border-slate-900 bg-white inline-block" />
                            Pilot Cut
                          </span>
                          <span className="inline-flex items-center gap-1.5">
                            <span className="w-2.5 h-2.5 rounded-full border border-dashed border-blue-600 bg-blue-100 inline-block" />
                            Flare Bell OD
                          </span>
                        </>
                      )}
                      {input.mode === 'joggle-lap' && (
                        <>
                          <span className="inline-flex items-center gap-1.5">
                            <span className="w-3.5 border-t-2 border-dashed border-blue-600" />
                            Joggle Step
                          </span>
                          <span className="inline-flex items-center gap-1.5">
                            <span className="w-2.5 h-2.5 rounded-full border border-red-600 bg-white inline-block" />
                            Plug Weld Holes
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* 2. Formed Cross-Section & Shop Sequence */}
            {(viewMode === 'split' || viewMode === 'section') && (
              <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900">
                      Formed Section Profile &amp; Workshop Sequence
                    </h3>
                    <p className="text-[11px] text-slate-500">
                      {input.mode === 'bead-roll'
                        ? `${input.beadCount}× ${input.beadProfile} ribs · ${result.stiffnessMultiplier.toFixed(1)}× stiffness gain`
                        : input.mode === 'dimple-die'
                          ? `${input.dimpleFlareAngleDeg}° cone flare · Bell Ø ${result.dimpleBellDia.toFixed(smallDec)} ${unit}`
                          : `Flush ${input.joggleDepth.toFixed(dec)} ${unit} step · ${result.joggleStepAngleDeg.toFixed(1)}° transition`}
                    </p>
                  </div>
                </div>

                <div className="bg-slate-50 border border-slate-200 rounded-md p-3 flex flex-col justify-between gap-2.5 min-h-[200px]">
                  <div className="flex-1 flex items-center justify-center w-full">
                    <svg
                      viewBox={sectionSvg.viewBox}
                      className="w-full max-h-[190px]"
                      role="img"
                      aria-label="Panel forming cross-section profile"
                    >
                      <polygon
                        points={sectionSvg.polyPts}
                        fill="#3b82f6"
                        fillOpacity={0.35}
                        stroke="none"
                      />
                      <path
                        d={sectionSvg.botPath}
                        fill="none"
                        stroke="#0f172a"
                        strokeWidth={sectionSvg.sw * 1.4}
                      />
                      <path
                        d={sectionSvg.topPath}
                        fill="none"
                        stroke="#1d4ed8"
                        strokeWidth={sectionSvg.sw * 1.2}
                      />
                    </svg>
                  </div>
                  <div className="pt-2 border-t border-slate-200/80 text-xs font-mono text-slate-700 flex flex-wrap items-center justify-between gap-2 tabular-nums">
                    <span>
                      Material T={input.thickness.toFixed(dec)} {unit}
                    </span>
                    <span>
                      {input.mode === 'bead-roll'
                        ? `Rib Depth ${input.beadDepth.toFixed(smallDec)} ${unit}`
                        : input.mode === 'dimple-die'
                          ? `Flare Depth ${input.dimpleDepth.toFixed(smallDec)} ${unit}`
                          : `Step ${input.joggleDepth.toFixed(dec)} ${unit}`}
                    </span>
                  </div>
                </div>

                <div className="bg-slate-50 border border-slate-200 rounded-md p-3 text-xs text-slate-700 space-y-1.5">
                  <div className="font-semibold text-slate-900">
                    Workshop Practice &amp; Distortion Tips
                  </div>
                  {input.mode === 'bead-roll' && (
                    <>
                      <p>
                        1. Shear blank oversized to{' '}
                        <span className="font-mono font-semibold text-slate-900">
                          {result.cutWidth.toFixed(smallDec)} × {result.cutLength.toFixed(smallDec)} {unit}
                        </span>{' '}
                        so bead pull-in brings outer mounting flanges onto exact chassis holes.
                      </p>
                      <p>
                        2. Pre-stretch edges slightly or roll beads from the center outward in{' '}
                        <span className="font-mono font-semibold text-blue-700">
                          {result.recommendedBeadPasses} progressive passes
                        </span>{' '}
                        to prevent panel oil-canning.
                      </p>
                    </>
                  )}
                  {input.mode === 'dimple-die' && (
                    <>
                      <p>
                        1. Cut &amp; deburr pilot holes to{' '}
                        <span className="font-mono font-semibold text-slate-900">
                          Ø {input.dimpleHoleDia.toFixed(smallDec)} {unit}
                        </span>
                        —polishing the hole edge with 320-grit prevents radial split cracks under load.
                      </p>
                      <p>
                        2. Apply anti-seize or light lube to die faces and press to{' '}
                        <span className="font-mono font-semibold text-blue-700">
                          ~{result.dimplePressTons.toFixed(1)} US tons
                        </span>
                        . If using 6061-T6, anneal around holes before flaring.
                      </p>
                    </>
                  )}
                  {input.mode === 'joggle-lap' && (
                    <>
                      <p>
                        1. Step-joggle edge{' '}
                        <span className="font-mono font-semibold text-slate-900">
                          {input.joggleDepth.toFixed(dec)} {unit}
                        </span>{' '}
                        deep across a{' '}
                        <span className="font-mono font-semibold">
                          {input.joggleRampLength.toFixed(smallDec)} {unit}
                        </span>{' '}
                        ramp so the mating skin sits flush for clean body filler work.
                      </p>
                      <p>
                        2. Cleco through every 3rd{' '}
                        <span className="font-mono font-semibold text-blue-700">
                          Ø {result.plugHoleDia.toFixed(smallDec)} {unit}
                        </span>{' '}
                        hole and stagger plug welds randomly along the seam to control heat shrink.
                      </p>
                    </>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
