import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Anchor,
  CheckCircle2,
  Download,
  FileCode,
  Printer,
  RotateCcw,
} from 'lucide-react';
import { UnitSystem } from '../types/engineering';
import {
  ANCHOR_SPECS,
  AnchorBoltSizeId,
  AnchorPatternType,
  applyToolPresetToPostInput,
  buildToolPostPlateDxf,
  buildToolPostPlateHtml,
  calculateFloorToolPost,
  COLUMN_SECTIONS,
  ColumnSectionId,
  createDefaultFloorToolPostInput,
  FloorToolPostInput,
  FloorToolPostResult,
  QuickChangeHeadStyle,
  STEEL_GRADES,
  SteelGradeId,
  TOOL_PLATE_PRESETS,
  ToolPlatePresetId,
} from '../utils/floorToolPostMath';
import { EquationsVerifierDrawer } from './EquationsVerifierDrawer';

interface FloorToolPostPanelProps {
  unit: UnitSystem;
}

const MM_PER_IN = 25.4;

function fmtLen(mm: number, unit: UnitSystem, decMm = 1): string {
  return unit === 'in'
    ? `${(mm / MM_PER_IN).toFixed(decMm >= 2 ? 3 : 2)} in (${mm.toFixed(decMm)} mm)`
    : `${mm.toFixed(decMm)} mm`;
}

function downloadFile(content: string, filename: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// ============================================================================
// DUAL-VIEW ENGINEERING SVG SCHEMATIC (SIDE ELEVATION + TOP PLAN OVERLAY)
// ============================================================================

const FloorToolPostBlueprintSvg: React.FC<{
  input: FloorToolPostInput;
  res: FloorToolPostResult;
  unit: UnitSystem;
}> = ({ input, res, unit }) => {
  // Elevation geometry scaled to fit left pane (x: 20..300, y: 36..272)
  const floorY = 248;
  const maxHeightMm = 1400;
  const pxPerMm = 175 / maxHeightMm;

  const baseWpx = Math.max(76, Math.min(138, input.basePlateWidthMm * pxPerMm * 1.9));
  const baseTpx = Math.max(5, Math.min(11, input.basePlateThicknessMm * 0.45));
  const colWpx = Math.max(18, Math.min(46, res.columnSpec.outerMm * pxPerMm * 1.9));
  const postHpx = Math.max(82, Math.min(138, input.postHeightMm * pxPerMm));
  const gussetHpx = input.includeBaseGussets ? Math.max(14, Math.min(38, input.gussetHeightMm * pxPerMm)) : 0;
  const gussetWpx = input.includeBaseGussets ? Math.max(12, Math.min(34, input.gussetRunMm * pxPerMm * 1.9)) : 0;

  const headStackPx = Math.max(12, Math.min(32, res.headStackHeightMm * pxPerMm * 1.3));
  const swapWpx = Math.max(58, Math.min(126, input.toolPlateWidthMm * pxPerMm * 1.9));
  const cx = 160;
  const colTopY = floorY - baseTpx - postHpx;
  const swapTopY = colTopY - headStackPx;

  // Top Plan Overlay on right pane (center at 485, 146)
  const planCx = 485;
  const planCy = 146;
  const maxPlanMm = Math.max(input.basePlateWidthMm, input.toolPlateWidthMm, input.toolPlateDepthMm, 360);
  const planScale = 172 / maxPlanMm;

  const basePlanPx = input.basePlateWidthMm * planScale;
  const toolPlanW = input.toolPlateWidthMm * planScale;
  const toolPlanH = input.toolPlateDepthMm * planScale;
  const colPlanPx = res.columnSpec.outerMm * planScale;
  const headPlanPx = input.headPlateSizeMm * planScale;

  const halfAnchorPx = (res.anchorPitchMm / 2) * planScale;
  const anchorPts: Array<[number, number]> = [
    [planCx - halfAnchorPx, planCy - halfAnchorPx],
    [planCx + halfAnchorPx, planCy - halfAnchorPx],
    [planCx + halfAnchorPx, planCy + halfAnchorPx],
    [planCx - halfAnchorPx, planCy + halfAnchorPx],
  ];
  if (input.anchorPattern === '8-bolt') {
    anchorPts.push(
      [planCx, planCy - halfAnchorPx],
      [planCx + halfAnchorPx, planCy],
      [planCx, planCy + halfAnchorPx],
      [planCx - halfAnchorPx, planCy]
    );
  }

  const tx = (input.toolBoltPitchXMm / 2) * planScale;
  const ty = (input.toolBoltPitchYMm / 2) * planScale;
  const toolBolts: Array<[number, number]> = [
    [planCx - tx, planCy - ty],
    [planCx + tx, planCy - ty],
    [planCx + tx, planCy + ty],
    [planCx - tx, planCy + ty],
  ];

  const headHalfPx = Math.min(80, Math.round(input.headPlateSizeMm * 0.36)) * planScale;

  return (
    <svg
      viewBox="0 0 660 354"
      className="w-full h-auto block"
      role="img"
      aria-label="Floor Tool Post Side Elevation and Top Plate Plan"
    >
      <rect x={0} y={0} width={660} height={354} rx={8} fill="#ffffff" />

      {/* Vertical Divider */}
      <line x1={325} y1={16} x2={325} y2={338} stroke="#e2e8f0" strokeWidth={1} />

      {/* LEFT: SIDE ELEVATION */}
      <text x={16} y={22} fontSize={10.2} fontWeight={700} fill="#0f172a">
        SIDE ELEVATION (CONCRETE SLAB + QUICK-CHANGE HEAD)
      </text>

      {/* Concrete Slab Hatch */}
      <rect x={36} y={floorY} width={250} height={24} fill="#e2e8f0" stroke="#64748b" strokeWidth={1.2} />

      {/* Anchor Bolts sticking into slab */}
      {[-1, 1].map((side) => {
        const ax = cx + side * (baseWpx / 2 - 11);
        return (
          <g key={side}>
            <rect x={ax - 2.5} y={floorY - baseTpx - 7} width={5} height={26} fill="#475569" stroke="#0f172a" strokeWidth={0.8} />
            <rect x={ax - 5} y={floorY - baseTpx - 7} width={10} height={4} fill="#0f172a" />
          </g>
        );
      })}

      {/* Concrete Slab & Elevation Captions in Clear White Space Below Slab */}
      <text x={161} y={292} textAnchor="middle" fontSize={9.5} fontWeight={600} fill="#334155">
        Concrete Slab (≥ {ANCHOR_SPECS[input.anchorSize].minSlabThicknessMm} mm) · {input.anchorSize} Anchors
      </text>
      <text x={161} y={308} textAnchor="middle" fontSize={9} fill="#475569">
        Base {input.basePlateWidthMm}×{input.basePlateWidthMm}×{input.basePlateThicknessMm} mm · {input.anchorPattern} ({res.anchorPitchMm} mm)
      </text>
      <text x={161} y={324} textAnchor="middle" fontSize={9} fontWeight={600} fill="#047857">
        Column {res.columnSpec.label} · Working H {fmtLen(res.toolWorkingHeightMm, unit, 0)}
      </text>

      {/* Baseplate */}
      <rect
        x={cx - baseWpx / 2}
        y={floorY - baseTpx}
        width={baseWpx}
        height={baseTpx}
        fill="#cbd5e1"
        stroke="#0f172a"
        strokeWidth={1.5}
      />

      {/* Base Gussets */}
      {input.includeBaseGussets && (
        <>
          <polygon
            points={`${cx - colWpx / 2},${floorY - baseTpx} ${cx - colWpx / 2 - gussetWpx},${floorY - baseTpx} ${cx - colWpx / 2},${floorY - baseTpx - gussetHpx}`}
            fill="#94a3b8"
            stroke="#0f172a"
            strokeWidth={1.2}
          />
          <polygon
            points={`${cx + colWpx / 2},${floorY - baseTpx} ${cx + colWpx / 2 + gussetWpx},${floorY - baseTpx} ${cx + colWpx / 2},${floorY - baseTpx - gussetHpx}`}
            fill="#94a3b8"
            stroke="#0f172a"
            strokeWidth={1.2}
          />
        </>
      )}

      {/* Main Column */}
      <rect
        x={cx - colWpx / 2}
        y={colTopY}
        width={colWpx}
        height={postHpx}
        fill="#cbd5e1"
        stroke="#0f172a"
        strokeWidth={1.6}
      />
      <line x1={cx} y1={colTopY} x2={cx} y2={floorY - baseTpx} stroke="#64748b" strokeDasharray="4,3" strokeWidth={0.9} />

      {/* Quick-Change Head */}
      {input.headStyle === 'keyed-flange-clamp' ? (
        <>
          <rect
            x={cx - swapWpx * 0.42}
            y={colTopY - 8}
            width={swapWpx * 0.84}
            height={8}
            fill="#94a3b8"
            stroke="#0f172a"
            strokeWidth={1.3}
          />
          <rect
            x={cx - swapWpx / 2}
            y={colTopY - 16}
            width={swapWpx}
            height={8}
            fill="#dbeafe"
            stroke="#2563eb"
            strokeWidth={1.5}
          />
        </>
      ) : (
        <>
          <rect
            x={cx - colWpx * 0.42}
            y={colTopY - headStackPx + 8}
            width={colWpx * 0.84}
            height={headStackPx - 8}
            fill="#64748b"
            stroke="#0f172a"
            strokeWidth={1.4}
          />
          <circle cx={cx} cy={colTopY - (headStackPx - 8) / 2} r={3.5} fill="#dc2626" />
          <rect
            x={cx - swapWpx / 2}
            y={swapTopY}
            width={swapWpx}
            height={8}
            fill="#dbeafe"
            stroke="#2563eb"
            strokeWidth={1.5}
          />
        </>
      )}

      {/* Ghost Tool Silhouette & Load Arrows */}
      <rect
        x={cx - 47}
        y={swapTopY - 28}
        width={94}
        height={28}
        rx={3}
        fill="rgba(37, 99, 235, 0.12)"
        stroke="#2563eb"
        strokeWidth={1.2}
        strokeDasharray="3,2"
      />
      <text x={cx} y={swapTopY - 11} textAnchor="middle" fontSize={8.2} fontWeight={700} fill="#1e3a8a">
        {TOOL_PLATE_PRESETS[input.activeToolPreset].shortName}
      </text>

      {/* Horizontal Force Arrow */}
      <line x1={cx + 50} y1={swapTopY - 14} x2={cx + 84} y2={swapTopY - 14} stroke="#dc2626" strokeWidth={1.8} />
      <polygon points={`${cx + 50},${swapTopY - 14} ${cx + 57},${swapTopY - 18} ${cx + 57},${swapTopY - 10}`} fill="#dc2626" />
      <text x={cx + 87} y={swapTopY - 11} fontSize={9.2} fontWeight={700} fill="#dc2626">
        F_h {input.horizontalForceN} N
      </text>

      {/* Height Dimension */}
      <line x1={48} y1={swapTopY} x2={48} y2={floorY} stroke="#059669" strokeWidth={1.2} />
      <line x1={44} y1={swapTopY} x2={52} y2={swapTopY} stroke="#059669" strokeWidth={1.2} />
      <line x1={44} y1={floorY} x2={52} y2={floorY} stroke="#059669" strokeWidth={1.2} />
      <text x={54} y={(swapTopY + floorY) / 2 - 4} fontSize={9} fontWeight={700} fill="#047857">
        Post {fmtLen(input.postHeightMm, unit, 0)}
      </text>
      <text x={54} y={(swapTopY + floorY) / 2 + 8} fontSize={8.5} fill="#047857">
        Tool {fmtLen(res.toolWorkingHeightMm, unit, 0)}
      </text>

      {/* RIGHT: TOP PLAN OVERLAY */}
      <text x={338} y={22} fontSize={10.2} fontWeight={700} fill="#0f172a">
        TOP PLAN (BASE ANCHORS + SWAP PLATE PATTERNS)
      </text>

      {/* Baseplate */}
      <rect
        x={planCx - basePlanPx / 2}
        y={planCy - basePlanPx / 2}
        width={basePlanPx}
        height={basePlanPx}
        fill="#f1f5f9"
        stroke="#475569"
        strokeWidth={1.4}
      />

      {/* Column Outline */}
      {res.columnSpec.shape === 'SHS' ? (
        <rect
          x={planCx - colPlanPx / 2}
          y={planCy - colPlanPx / 2}
          width={colPlanPx}
          height={colPlanPx}
          fill="#e2e8f0"
          stroke="#64748b"
          strokeDasharray="3,2"
          strokeWidth={1.2}
        />
      ) : (
        <circle
          cx={planCx}
          cy={planCy}
          r={colPlanPx / 2}
          fill="#e2e8f0"
          stroke="#64748b"
          strokeDasharray="3,2"
          strokeWidth={1.2}
        />
      )}

      {/* Pedestal Head Cap */}
      {input.headStyle === 'keyed-flange-clamp' && (
        <rect
          x={planCx - headPlanPx / 2}
          y={planCy - headPlanPx / 2}
          width={headPlanPx}
          height={headPlanPx}
          fill="none"
          stroke="#94a3b8"
          strokeDasharray="4,2"
          strokeWidth={1.2}
        />
      )}

      {/* Active Tool Swap Plate */}
      <rect
        x={planCx - toolPlanW / 2}
        y={planCy - toolPlanH / 2}
        width={toolPlanW}
        height={toolPlanH}
        fill="rgba(37, 99, 235, 0.14)"
        stroke="#2563eb"
        strokeWidth={1.8}
      />

      {/* Floor Anchor Holes */}
      {anchorPts.map(([ax, ay], idx) => (
        <circle
          key={`anc-${idx}`}
          cx={ax}
          cy={ay}
          r={Math.max(3, (res.anchorSteelHoleMm / 2) * planScale)}
          fill="#ffffff"
          stroke="#0f172a"
          strokeWidth={1.4}
        />
      ))}

      {/* Tool Swap Plate Tool-Bolt Holes */}
      {toolBolts.map(([bx, by], idx) => (
        <circle
          key={`tb-${idx}`}
          cx={bx}
          cy={by}
          r={Math.max(2.6, ((input.toolBoltDiaMm + 1.5) / 2) * planScale)}
          fill="#ffffff"
          stroke="#dc2626"
          strokeWidth={1.4}
        />
      ))}

      {/* Quick-Change Head Bolts & Asymmetric Dowel Pins */}
      {input.headStyle === 'keyed-flange-clamp' && (
        <>
          {[
            [planCx - headHalfPx, planCy - headHalfPx],
            [planCx + headHalfPx, planCy - headHalfPx],
            [planCx + headHalfPx, planCy + headHalfPx],
            [planCx - headHalfPx, planCy + headHalfPx],
          ].map(([hx, hy], idx) => (
            <circle
              key={`qh-${idx}`}
              cx={hx}
              cy={hy}
              r={Math.max(2.6, 8.75 * planScale)}
              fill="#ffffff"
              stroke="#059669"
              strokeWidth={1.4}
            />
          ))}
          <circle
            cx={planCx - headHalfPx * 0.65}
            cy={planCy + 12 * planScale}
            r={3}
            fill="#059669"
          />
          <circle
            cx={planCx + headHalfPx * 0.65}
            cy={planCy - 12 * planScale}
            r={3}
            fill="#059669"
          />
        </>
      )}

      {/* Plan Legend (wrapped across 4 lines so zero edge truncation occurs) */}
      <text x={338} y={276} fontSize={9.5} fontWeight={600} fill="#1e40af">
        Blue plate: {input.toolPlateWidthMm}×{input.toolPlateDepthMm} mm swap plate
      </text>
      <text x={338} y={292} fontSize={9.5} fontWeight={600} fill="#b91c1c">
        Red holes: {input.toolBoltPitchXMm}×{input.toolBoltPitchYMm} mm tool bolts
      </text>
      <text x={338} y={308} fontSize={9.5} fill="#0f172a">
        Black circles: {input.anchorPattern} {input.anchorSize} anchors ({res.anchorPitchMm} mm)
      </text>
      <text x={338} y={324} fontSize={9.5} fontWeight={600} fill="#047857">
        Green: quick-change pins / studs
      </text>
    </svg>
  );
};

// ============================================================================
// MAIN PANEL COMPONENT
// ============================================================================

export const FloorToolPostPanel: React.FC<FloorToolPostPanelProps> = ({ unit }) => {
  const [input, setInput] = useState<FloorToolPostInput>(createDefaultFloorToolPostInput);

  const res = useMemo(() => calculateFloorToolPost(input, unit), [input, unit]);

  const handleSelectPreset = (presetId: ToolPlatePresetId) => {
    setInput((prev) => applyToolPresetToPostInput(prev, presetId));
  };

  const resetDefaults = () => {
    setInput(createDefaultFloorToolPostInput());
  };

  return (
    <div className="space-y-4">
      {/* Header + Primary Export Bar */}
      <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Anchor className="w-4 h-4 text-blue-600" />
              Concrete-Anchored Quick-Change Floor Tool Post
            </h2>
            <p className="text-xs text-slate-600 mt-0.5">
              Heavy floor pedestal with structural bending &amp; torsion checks, concrete anchor statics, and swappable individual plates for vices, shears, rollers &amp; benders.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() =>
                downloadFile(
                  buildToolPostPlateHtml(input, res, 'tool-swap-plate'),
                  `tool-swap-plate-${input.activeToolPreset}-1to1.html`,
                  'text/html;charset=utf-8'
                )
              }
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-md cursor-pointer whitespace-nowrap shrink-0"
            >
              <Printer className="w-3.5 h-3.5" />
              1:1 Active Tool Plate
            </button>
            <button
              type="button"
              onClick={() =>
                downloadFile(
                  buildToolPostPlateDxf(input, res, 'tool-swap-plate'),
                  `tool-swap-plate-${input.activeToolPreset}.dxf`,
                  'application/dxf'
                )
              }
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-800 bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded-md cursor-pointer whitespace-nowrap shrink-0"
            >
              <FileCode className="w-3.5 h-3.5" />
              Tool Plate DXF
            </button>
            <button
              type="button"
              onClick={() =>
                downloadFile(
                  buildToolPostPlateDxf(input, res, 'baseplate'),
                  `tool-post-baseplate-${input.basePlateWidthMm}mm.dxf`,
                  'application/dxf'
                )
              }
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-800 bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded-md cursor-pointer whitespace-nowrap shrink-0"
            >
              <FileCode className="w-3.5 h-3.5" />
              Baseplate DXF
            </button>
            <button
              type="button"
              onClick={resetDefaults}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 rounded-md cursor-pointer whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset
            </button>
          </div>
        </div>

        {/* Active Tool Plate Selector Tabs */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
          {(Object.values(TOOL_PLATE_PRESETS)).map((preset) => {
            const active = input.activeToolPreset === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => handleSelectPreset(preset.id)}
                className={`p-2 text-left rounded-md border transition-colors cursor-pointer ${
                  active
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-slate-50 text-slate-800 border-slate-200 hover:bg-slate-100'
                }`}
              >
                <div className="text-xs font-bold truncate">{preset.shortName}</div>
                <div className={`text-[11px] font-mono tabular-nums ${active ? 'text-slate-300' : 'text-slate-500'}`}>
                  {preset.plateWidthMm}×{preset.plateDepthMm} mm
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Split Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Configuration Column */}
        <aside className="lg:col-span-4 space-y-4">
          {/* 1. Column & Pedestal Height */}
          <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              01. Pedestal Column &amp; Base Gussets
            </h3>

            <label className="block space-y-1">
              <span className="text-xs font-medium text-slate-700">Column Steel Section</span>
              <select
                value={input.columnSectionId}
                onChange={(e) =>
                  setInput({ ...input, columnSectionId: e.target.value as ColumnSectionId })
                }
                className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded bg-white"
              >
                {Object.values(COLUMN_SECTIONS).map((sec) => (
                  <option key={sec.id} value={sec.id}>
                    {sec.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="block space-y-1">
              <span className="text-xs font-medium text-slate-700">Steel Grade</span>
              <select
                value={input.steelGradeId}
                onChange={(e) =>
                  setInput({ ...input, steelGradeId: e.target.value as SteelGradeId })
                }
                className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded bg-white"
              >
                {Object.entries(STEEL_GRADES).map(([id, g]) => (
                  <option key={id} value={id}>
                    {g.label}
                  </option>
                ))}
              </select>
            </label>

            <div className="grid grid-cols-2 gap-2.5">
              <label className="block space-y-1">
                <span className="text-xs font-medium text-slate-700">Column Height (mm)</span>
                <input
                  type="number"
                  min={550}
                  max={1300}
                  step={10}
                  value={input.postHeightMm}
                  onChange={(e) =>
                    setInput({ ...input, postHeightMm: Number(e.target.value) || 860 })
                  }
                  className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums border border-slate-300 rounded"
                />
              </label>

              <label className="block space-y-1">
                <span className="text-xs font-medium text-slate-700">Base Gussets</span>
                <button
                  type="button"
                  onClick={() => setInput({ ...input, includeBaseGussets: !input.includeBaseGussets })}
                  className={`w-full px-2.5 py-1.5 text-xs font-semibold rounded border cursor-pointer ${
                    input.includeBaseGussets
                      ? 'bg-blue-600 text-white border-blue-600'
                      : 'bg-slate-50 text-slate-700 border-slate-300'
                  }`}
                >
                  {input.includeBaseGussets ? '4× Spine Gussets On' : 'No Base Gussets'}
                </button>
              </label>
            </div>

            {input.includeBaseGussets && (
              <div className="grid grid-cols-3 gap-2">
                <label className="block space-y-1">
                  <span className="text-[11px] text-slate-600">Height (mm)</span>
                  <input
                    type="number"
                    min={50}
                    max={300}
                    step={10}
                    value={input.gussetHeightMm}
                    onChange={(e) =>
                      setInput({ ...input, gussetHeightMm: Number(e.target.value) || 140 })
                    }
                    className="w-full px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-[11px] text-slate-600">Run (mm)</span>
                  <input
                    type="number"
                    min={40}
                    max={180}
                    step={5}
                    value={input.gussetRunMm}
                    onChange={(e) =>
                      setInput({ ...input, gussetRunMm: Number(e.target.value) || 85 })
                    }
                    className="w-full px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-[11px] text-slate-600">Thick (mm)</span>
                  <input
                    type="number"
                    min={5}
                    max={16}
                    step={1}
                    value={input.gussetThicknessMm}
                    onChange={(e) =>
                      setInput({ ...input, gussetThicknessMm: Number(e.target.value) || 8 })
                    }
                    className="w-full px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded"
                  />
                </label>
              </div>
            )}
          </div>

          {/* 2. Concrete Floor Baseplate & Anchors */}
          <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              02. Concrete Baseplate &amp; Anchors
            </h3>
            <div className="grid grid-cols-2 gap-2.5">
              <label className="block space-y-1">
                <span className="text-xs font-medium text-slate-700">Baseplate (mm sq)</span>
                <input
                  type="number"
                  min={220}
                  max={600}
                  step={10}
                  value={input.basePlateWidthMm}
                  onChange={(e) =>
                    setInput({ ...input, basePlateWidthMm: Number(e.target.value) || 340 })
                  }
                  className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums border border-slate-300 rounded"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-xs font-medium text-slate-700">Plate Thick (mm)</span>
                <input
                  type="number"
                  min={8}
                  max={25}
                  step={1}
                  value={input.basePlateThicknessMm}
                  onChange={(e) =>
                    setInput({ ...input, basePlateThicknessMm: Number(e.target.value) || 12 })
                  }
                  className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums border border-slate-300 rounded"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-xs font-medium text-slate-700">Anchor Bolt Size</span>
                <select
                  value={input.anchorSize}
                  onChange={(e) =>
                    setInput({ ...input, anchorSize: e.target.value as AnchorBoltSizeId })
                  }
                  className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded bg-white"
                >
                  <option value="M12">M12 Wedge / Resin</option>
                  <option value="M16">M16 Wedge / Resin</option>
                  <option value="M20">M20 Heavy Anchor</option>
                </select>
              </label>
              <label className="block space-y-1">
                <span className="text-xs font-medium text-slate-700">Anchor Pattern</span>
                <select
                  value={input.anchorPattern}
                  onChange={(e) =>
                    setInput({ ...input, anchorPattern: e.target.value as AnchorPatternType })
                  }
                  className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded bg-white"
                >
                  <option value="4-bolt">4-Bolt (Corners)</option>
                  <option value="8-bolt">8-Bolt (Heavy Perimeter)</option>
                </select>
              </label>
            </div>
          </div>

          {/* 3. Quick-Change Top Plate Mechanism */}
          <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              03. Quick-Change Top Head System
            </h3>
            <div className="space-y-1.5">
              {(
                [
                  {
                    id: 'keyed-flange-clamp',
                    title: 'Stud & Dowel Flange (Zero Play)',
                    desc: 'Flat bolted swap plates · 2× Ø12 dowels + 4× M16 studs/C-washers',
                  },
                  {
                    id: 'receiver-socket',
                    title: 'Vertical Hitch Receiver Socket',
                    desc: 'Drop-in RHS stub + Ø16 cross-pin + 2× M12 anti-rattle jack bolts',
                  },
                  {
                    id: 'rotary-index-collar',
                    title: '4-Pos Rotary Index Pipe Collar',
                    desc: 'Swivel 0°/90°/180°/270° with drop-pin & lock bolts',
                  },
                ] as Array<{ id: QuickChangeHeadStyle; title: string; desc: string }>
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setInput({ ...input, headStyle: opt.id })}
                  className={`w-full p-2 text-left rounded border cursor-pointer transition-colors ${
                    input.headStyle === opt.id
                      ? 'bg-blue-50 border-blue-500 text-slate-900'
                      : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <div className="text-xs font-bold">{opt.title}</div>
                  <div className="text-[11px] text-slate-600">{opt.desc}</div>
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <label className="block space-y-1">
                <span className="text-xs font-medium text-slate-700">Head Flange (mm)</span>
                <input
                  type="number"
                  min={160}
                  max={340}
                  step={10}
                  value={input.headPlateSizeMm}
                  onChange={(e) =>
                    setInput({ ...input, headPlateSizeMm: Number(e.target.value) || 220 })
                  }
                  className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums border border-slate-300 rounded"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-xs font-medium text-slate-700">Swap Plate Thick (mm)</span>
                <input
                  type="number"
                  min={8}
                  max={25}
                  step={1}
                  value={input.swapPlateThicknessMm}
                  onChange={(e) =>
                    setInput({ ...input, swapPlateThicknessMm: Number(e.target.value) || 12 })
                  }
                  className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums border border-slate-300 rounded"
                />
              </label>
            </div>

            {input.headStyle === 'receiver-socket' && (
              <div className="grid grid-cols-3 gap-2">
                <label className="block space-y-1">
                  <span className="text-[11px] text-slate-600">Socket (mm)</span>
                  <input
                    type="number"
                    min={50}
                    max={100}
                    step={5}
                    value={input.receiverOuterMm}
                    onChange={(e) =>
                      setInput({ ...input, receiverOuterMm: Number(e.target.value) || 70 })
                    }
                    className="w-full px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-[11px] text-slate-600">Wall (mm)</span>
                  <input
                    type="number"
                    min={3}
                    max={8}
                    step={0.5}
                    value={input.receiverWallMm}
                    onChange={(e) =>
                      setInput({ ...input, receiverWallMm: Number(e.target.value) || 4 })
                    }
                    className="w-full px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-[11px] text-slate-600">Stub (mm)</span>
                  <input
                    type="number"
                    min={40}
                    max={90}
                    step={5}
                    value={input.insertOuterMm}
                    onChange={(e) =>
                      setInput({ ...input, insertOuterMm: Number(e.target.value) || 60 })
                    }
                    className="w-full px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded"
                  />
                </label>
              </div>
            )}
          </div>

          {/* 4. Individual Tool Plate & Design Load */}
          <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              04. Active Tool Plate &amp; Load Case
            </h3>
            <div className="grid grid-cols-2 gap-2.5">
              <label className="block space-y-1">
                <span className="text-xs font-medium text-slate-700">Plate Width (mm)</span>
                <input
                  type="number"
                  min={160}
                  max={500}
                  step={10}
                  value={input.toolPlateWidthMm}
                  onChange={(e) =>
                    setInput({ ...input, toolPlateWidthMm: Number(e.target.value) || 240 })
                  }
                  className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums border border-slate-300 rounded"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-xs font-medium text-slate-700">Plate Depth (mm)</span>
                <input
                  type="number"
                  min={160}
                  max={450}
                  step={10}
                  value={input.toolPlateDepthMm}
                  onChange={(e) =>
                    setInput({ ...input, toolPlateDepthMm: Number(e.target.value) || 240 })
                  }
                  className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums border border-slate-300 rounded"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-xs font-medium text-slate-700">Bolt Pitch X (mm)</span>
                <input
                  type="number"
                  min={60}
                  max={420}
                  step={5}
                  value={input.toolBoltPitchXMm}
                  onChange={(e) =>
                    setInput({ ...input, toolBoltPitchXMm: Number(e.target.value) || 140 })
                  }
                  className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums border border-slate-300 rounded"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-xs font-medium text-slate-700">Bolt Pitch Y (mm)</span>
                <input
                  type="number"
                  min={60}
                  max={380}
                  step={5}
                  value={input.toolBoltPitchYMm}
                  onChange={(e) =>
                    setInput({ ...input, toolBoltPitchYMm: Number(e.target.value) || 115 })
                  }
                  className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums border border-slate-300 rounded"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-xs font-medium text-slate-700">Horiz Pull (N)</span>
                <input
                  type="number"
                  min={100}
                  max={5000}
                  step={50}
                  value={input.horizontalForceN}
                  onChange={(e) =>
                    setInput({ ...input, horizontalForceN: Number(e.target.value) || 1500 })
                  }
                  className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums border border-slate-300 rounded"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-xs font-medium text-slate-700">Twist Arm (mm)</span>
                <input
                  type="number"
                  min={0}
                  max={2000}
                  step={25}
                  value={input.torsionLeverArmMm}
                  onChange={(e) =>
                    setInput({ ...input, torsionLeverArmMm: Number(e.target.value) || 450 })
                  }
                  className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums border border-slate-300 rounded"
                />
              </label>
            </div>
          </div>
        </aside>

        {/* Right Engineering Output Column */}
        <section className="lg:col-span-8 space-y-4">
          {/* 4-Metric KPI Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="bg-white border border-slate-200 rounded-lg p-3">
              <div className="text-[11px] font-medium text-slate-500">Tool Working Height</div>
              <div className="text-base font-bold font-mono tabular-nums text-slate-900 mt-0.5">
                {fmtLen(res.toolWorkingHeightMm, unit, 0)}
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5">
                Post mass {res.totalPostMassKg.toFixed(1)} kg
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-lg p-3">
              <div className="text-[11px] font-medium text-slate-500">Column Yield Margin</div>
              <div
                className={`text-base font-bold font-mono tabular-nums mt-0.5 ${
                  res.columnSafetyFactor >= 2.5
                    ? 'text-emerald-700'
                    : res.columnSafetyFactor >= 1.8
                      ? 'text-amber-700'
                      : 'text-rose-700'
                }`}
              >
                {res.columnSafetyFactor.toFixed(2)}× SF
              </div>
              <div className="text-[11px] text-slate-500 font-mono tabular-nums mt-0.5">
                σ_vm {res.columnVonMisesStressMpa.toFixed(0)} MPa
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-lg p-3">
              <div className="text-[11px] font-medium text-slate-500">Peak Anchor Tension</div>
              <div className="text-base font-bold font-mono tabular-nums text-slate-900 mt-0.5">
                {res.peakAnchorTensionKN.toFixed(1)} kN
              </div>
              <div className="text-[11px] text-slate-500 font-mono tabular-nums mt-0.5">
                {res.anchorTensileUtilPct.toFixed(1)}% of {input.anchorSize} proof
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-lg p-3">
              <div className="text-[11px] font-medium text-slate-500">Tip Flex &amp; Twist</div>
              <div className="text-base font-bold font-mono tabular-nums text-slate-900 mt-0.5">
                {res.tipDeflectionMm.toFixed(2)} mm · {res.postTwistDeg.toFixed(2)}°
              </div>
              <div className="text-[11px] text-slate-500 font-mono tabular-nums mt-0.5">
                Torque {res.torsionTorqueNm.toFixed(0)} N·m
              </div>
            </div>
          </div>

          {res.warnings.length > 0 && (
            <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 space-y-1.5">
              {res.warnings.map((w, idx) => (
                <div key={idx} className="flex items-start gap-2 text-xs text-amber-900">
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                  <span>{w}</span>
                </div>
              ))}
            </div>
          )}

          {/* Dual-View SVG Blueprint */}
          <div className="bg-white border border-slate-200 rounded-lg p-3">
            <FloorToolPostBlueprintSvg input={input} res={res} unit={unit} />
          </div>

          {/* Multi-Tool Quick-Change Plate Schedule */}
          <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-600">
                Individual Quick-Change Tool Swap Plate Schedule
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    downloadFile(
                      buildToolPostPlateDxf(input, res, 'head-flange'),
                      `pedestal-head-flange-${input.headPlateSizeMm}mm.dxf`,
                      'application/dxf'
                    )
                  }
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-700 hover:underline cursor-pointer"
                >
                  <Download className="w-3 h-3" />
                  Pedestal Head DXF
                </button>
                <span className="text-slate-300" aria-hidden="true">|</span>
                <button
                  type="button"
                  onClick={() =>
                    downloadFile(
                      buildToolPostPlateHtml(input, res, 'baseplate'),
                      `tool-post-baseplate-${input.basePlateWidthMm}mm-1to1.html`,
                      'text/html;charset=utf-8'
                    )
                  }
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-700 hover:underline cursor-pointer"
                >
                  <Printer className="w-3 h-3" />
                  1:1 Baseplate Print
                </button>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-slate-50 text-slate-500">
                  <tr>
                    <th className="text-left px-3 py-2 font-semibold">Swap Plate Tool</th>
                    <th className="text-left px-3 py-2 font-semibold">Plate Size</th>
                    <th className="text-left px-3 py-2 font-semibold">Tool Bolt Pattern</th>
                    <th className="text-right px-3 py-2 font-semibold">Torque</th>
                    <th className="text-right px-3 py-2 font-semibold">Anchor Pull</th>
                    <th className="text-right px-3 py-2 font-semibold">Post SF</th>
                    <th className="text-right px-3 py-2 font-semibold">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {res.plateSwapSummary.map((row) => {
                    const isSelected = input.activeToolPreset === row.presetId;
                    return (
                      <tr key={row.presetId} className={isSelected ? 'bg-blue-50/50' : ''}>
                        <td className="px-3 py-2 font-semibold text-slate-900">{row.name}</td>
                        <td className="px-3 py-2 font-mono tabular-nums text-slate-700">
                          {row.plateSizeStr}
                        </td>
                        <td className="px-3 py-2 font-mono tabular-nums text-slate-600">
                          {row.boltPatternStr}
                        </td>
                        <td className="px-3 py-2 text-right font-mono tabular-nums text-slate-800">
                          {row.torqueNm} N·m
                        </td>
                        <td className="px-3 py-2 text-right font-mono tabular-nums text-slate-800">
                          {row.anchorTensionKN.toFixed(1)} kN
                        </td>
                        <td
                          className={`px-3 py-2 text-right font-mono tabular-nums font-semibold ${
                            row.combinedSafetyFactor >= 2.5
                              ? 'text-emerald-700'
                              : row.combinedSafetyFactor >= 1.8
                                ? 'text-amber-700'
                                : 'text-rose-700'
                          }`}
                        >
                          {row.combinedSafetyFactor.toFixed(2)}×
                        </td>
                        <td className="px-3 py-2 text-right">
                          <button
                            type="button"
                            onClick={() => handleSelectPreset(row.presetId)}
                            className="text-[11px] font-semibold text-blue-700 hover:underline cursor-pointer whitespace-nowrap"
                          >
                            {isSelected ? 'Selected' : 'Inspect / DXF'}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Complete Cut List & Hardware BOM */}
          <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-600">
                Pedestal &amp; Concrete Anchor Bill of Materials
              </span>
              <span className="text-xs text-emerald-700 font-semibold inline-flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" />
                {input.headStyle === 'receiver-socket'
                  ? `Socket Gap ${res.receiverClearanceMm.toFixed(2)} mm`
                  : `Pin Shear ${res.lockPinDoubleShearMpa.toFixed(1)} MPa`}
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-slate-50 text-slate-500">
                  <tr>
                    <th className="text-left px-3 py-2 font-semibold">#</th>
                    <th className="text-left px-3 py-2 font-semibold">Part</th>
                    <th className="text-right px-3 py-2 font-semibold">Qty</th>
                    <th className="text-left px-3 py-2 font-semibold">Material / Spec</th>
                    <th className="text-left px-3 py-2 font-semibold">Cut / Dimensions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {res.cutList.map((item) => (
                    <tr key={item.itemNo}>
                      <td className="px-3 py-2 font-mono tabular-nums text-slate-500">
                        {item.itemNo}
                      </td>
                      <td className="px-3 py-2 font-semibold text-slate-900">
                        <div>{item.partName}</div>
                        <div className="text-[11px] font-normal text-slate-500">{item.notes}</div>
                      </td>
                      <td className="px-3 py-2 text-right font-mono tabular-nums font-semibold">
                        {item.qty}
                      </td>
                      <td className="px-3 py-2 text-slate-700">{item.material}</td>
                      <td className="px-3 py-2 font-mono tabular-nums text-blue-700 font-medium">
                        {item.dimensionsMm}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Workshop Fabrication & Slab Anchoring Steps */}
          <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Fabrication &amp; Concrete Floor Anchoring Procedure
            </h3>
            <ol className="list-decimal list-inside space-y-1.5 text-xs text-slate-700">
              {res.buildSteps.map((step, i) => (
                <li key={i}>{step}</li>
              ))}
            </ol>
          </div>

          <EquationsVerifierDrawer equations={res.equations} />
        </section>
      </div>
    </div>
  );
};
