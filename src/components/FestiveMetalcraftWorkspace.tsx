import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  CircleDot,
  Download,
  FileCode2,
  Layers,
  Printer,
  RotateCcw,
  Sparkles,
  Star,
  Trees,
} from 'lucide-react';
import { UnitSystem } from '../types/engineering';
import {
  BaublePatternType,
  buildFestive1To1TemplateHtml,
  buildFoldedStarDxf,
  buildPunchedBaubleDxf,
  buildSlottedTreeDxf,
  calculateFoldedStar,
  calculatePunchedBauble,
  calculateSlottedTree,
  createDefaultFoldedStarInput,
  createDefaultPunchedBaubleInput,
  createDefaultSlottedTreeInput,
  FESTIVE_MATERIALS,
  FestiveMaterialId,
  FestiveMode,
  FOLDED_STAR_PRESETS,
  FoldedStarInput,
  FoldedStarResult,
  Pt2D,
  PUNCHED_BAUBLE_PRESETS,
  PunchedBaubleInput,
  PunchedBaubleResult,
  SlotFitClass,
  SLOTTED_TREE_PRESETS,
  SlottedCutProcess,
  SlottedShapeType,
  SlottedTreeInput,
  SlottedTreeResult,
  StarPointCount,
} from '../utils/festiveMetalcraftMath';
import { EquationsVerifierDrawer } from './EquationsVerifierDrawer';

export interface FestiveMetalcraftWorkspaceState {
  mode: FestiveMode;
  starInput: FoldedStarInput;
  treeInput: SlottedTreeInput;
  baubleInput: PunchedBaubleInput;
}

interface FestiveMetalcraftWorkspaceProps {
  unit: UnitSystem;
  onUnitChange: (unit: UnitSystem) => void;
  state: FestiveMetalcraftWorkspaceState;
  onChange: (next: FestiveMetalcraftWorkspaceState) => void;
  onReset: () => void;
}

const MM_PER_IN = 25.4;

function toDisplayLen(mm: number, unit: UnitSystem, decMm = 1): number {
  if (unit === 'in') return Number((mm / MM_PER_IN).toFixed(decMm + 2));
  return Number(mm.toFixed(decMm));
}

function fromDisplayLen(val: number, unit: UnitSystem): number {
  if (!Number.isFinite(val)) return 0;
  return unit === 'in' ? val * MM_PER_IN : val;
}

function fmtLen(mm: number, unit: UnitSystem, decMm = 1): string {
  if (unit === 'in') return `${(mm / MM_PER_IN).toFixed(decMm + 2)} in`;
  return `${mm.toFixed(decMm)} mm`;
}

function triggerDownload(filename: string, content: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

// ============================================================================
// SVG 1: 3D FOLDED SHEET-METAL STAR (FLAT BLANK + SHADED 3D FACETED VIEW)
// ============================================================================

const FoldedStarBlueprint: React.FC<{
  input: FoldedStarInput;
  result: FoldedStarResult;
  unit: UnitSystem;
}> = ({ input, result, unit }) => {
  const W = 740;
  const H = 330;

  const isSplit = result.blankLayout === 'two-piece-split';
  const maxFlatR = Math.max(result.ridgeLengthMm, 1);
  const flatScale = isSplit ? 80 / maxFlatR : 118 / maxFlatR;

  const pieceCenters = isSplit
    ? [
        { cx: 112, cy: 180 },
        { cx: 288, cy: 180 },
      ]
    : [{ cx: 195, cy: 168 }];

  // Right half: 3D Assembled Faceted Star (plan view with directional facet shading!)
  const starCx = 562;
  const starCy = 160;
  const starScale = 112 / Math.max(result.outerRadiusMm, 1);
  const N = input.points;
  const theta = Math.PI / N;

  const facets: Array<{ pts: string; fill: string }> = [];
  const baseFillLight =
    input.materialId === 'copper-c101'
      ? '#f59e0b'
      : input.materialId === 'brass-cz108'
        ? '#eab308'
        : input.materialId.startsWith('alu')
          ? '#cbd5e1'
          : '#94a3b8';
  const baseFillDark =
    input.materialId === 'copper-c101'
      ? '#b45309'
      : input.materialId === 'brass-cz108'
        ? '#a16207'
        : input.materialId.startsWith('alu')
          ? '#64748b'
          : '#475569';

  for (let k = 0; k < N; k++) {
    // Orient first point straight UP (-π/2 in SVG)
    const tipAng = -Math.PI / 2 + k * 2 * theta;
    const vLeftAng = tipAng - theta;
    const vRightAng = tipAng + theta;

    const pTip = {
      x: starCx + result.outerRadiusMm * starScale * Math.cos(tipAng),
      y: starCy + result.outerRadiusMm * starScale * Math.sin(tipAng),
    };
    const pVL = {
      x: starCx + result.innerRadiusMm * starScale * Math.cos(vLeftAng),
      y: starCy + result.innerRadiusMm * starScale * Math.sin(vLeftAng),
    };
    const pVR = {
      x: starCx + result.innerRadiusMm * starScale * Math.cos(vRightAng),
      y: starCy + result.innerRadiusMm * starScale * Math.sin(vRightAng),
    };

    // Left facet of point k (lit) and right facet of point k (shaded)
    facets.push({
      pts: `${starCx},${starCy} ${pTip.x.toFixed(1)},${pTip.y.toFixed(1)} ${pVL.x.toFixed(1)},${pVL.y.toFixed(1)}`,
      fill: baseFillLight,
    });
    facets.push({
      pts: `${starCx},${starCy} ${pTip.x.toFixed(1)},${pTip.y.toFixed(1)} ${pVR.x.toFixed(1)},${pVR.y.toFixed(1)}`,
      fill: baseFillDark,
    });
  }

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className="w-full h-auto bg-slate-50 border border-slate-200 rounded-md"
      role="img"
      aria-label="3D folded sheet-metal star flat pattern and assembled view"
    >
      <defs>
        <pattern id="festiveGrid" width="20" height="20" patternUnits="userSpaceOnUse">
          <path d="M 20 0 L 0 0 0 20" fill="none" stroke="#e2e8f0" strokeWidth="0.6" />
        </pattern>
      </defs>
      <rect x="0" y="0" width={W} height={H} fill="url(#festiveGrid)" />
      <line x1="386" y1="14" x2="386" y2={H - 14} stroke="#cbd5e1" strokeWidth="1" strokeDasharray="4 4" />

      {/* Left Pane Title */}
      <text x="16" y="22" fontSize="11" fontWeight="700" fill="#0f172a">
        {isSplit ? 'ZERO-OVERLAP 2-PIECE FLAT BLANKS' : 'SINGLE-PIECE FLAT BLANK (CUT & FOLD)'}
      </text>
      <text x="16" y="36" fontSize="10" fontFamily="monospace" fill="#475569">
        {isSplit
          ? `Apex Σ = ${result.totalFlatSpanDeg.toFixed(1)}° (+${result.angularExcessDeg.toFixed(1)}° hyperbolic) · Auto-split A + B`
          : `Dart Gap ${result.dartGapAngleDeg.toFixed(1)}° · Envelope ${fmtLen(result.flatBoundingWidthMm, unit, 1)} × ${fmtLen(result.flatBoundingHeightMm, unit, 1)}`}
      </text>

      {result.flatPieces.map((piece, pIdx) => {
        const { cx, cy } = pieceCenters[pIdx] ?? { cx: 195, cy: 168 };
        const mapFlat = (p: Pt2D) => ({
          x: cx + p.x * flatScale,
          y: cy - p.y * flatScale,
        });
        const polyStr = piece.outlinePts
          .map((p) => {
            const m = mapFlat(p);
            return `${m.x.toFixed(1)},${m.y.toFixed(1)}`;
          })
          .join(' ');
        return (
          <g key={piece.label}>
            <polygon
              points={polyStr}
              fill={baseFillLight}
              fillOpacity="0.24"
              stroke="#0f172a"
              strokeWidth="1.6"
              strokeLinejoin="round"
            />
            {piece.ridgeLines.map((l, idx) => {
              const a = mapFlat(l.from);
              const b = mapFlat(l.to);
              return (
                <line
                  key={`r-${pIdx}-${idx}`}
                  x1={a.x}
                  y1={a.y}
                  x2={b.x}
                  y2={b.y}
                  stroke="#2563eb"
                  strokeWidth="1.35"
                />
              );
            })}
            {piece.valleyLines.map((l, idx) => {
              const a = mapFlat(l.from);
              const b = mapFlat(l.to);
              return (
                <line
                  key={`v-${pIdx}-${idx}`}
                  x1={a.x}
                  y1={a.y}
                  x2={b.x}
                  y2={b.y}
                  stroke="#d97706"
                  strokeWidth="1.3"
                  strokeDasharray="5 3"
                />
              );
            })}
            {piece.tabFoldLine && (() => {
              const a = mapFlat(piece.tabFoldLine.from);
              const b = mapFlat(piece.tabFoldLine.to);
              return (
                <line
                  x1={a.x}
                  y1={a.y}
                  x2={b.x}
                  y2={b.y}
                  stroke="#0f766e"
                  strokeWidth="1.25"
                  strokeDasharray="3 2"
                />
              );
            })()}
            {!isSplit && input.apexReliefHoleMm > 0 && (
              <circle
                cx={cx}
                cy={cy}
                r={Math.max(2.6, (input.apexReliefHoleMm / 2) * flatScale)}
                fill="#ffffff"
                stroke="#dc2626"
                strokeWidth="1.2"
              />
            )}
            {isSplit && (
              <text x={cx} y="280" textAnchor="middle" fontSize="9.5" fontFamily="monospace" fontWeight="600" fill="#334155">
                {piece.label} ({piece.spanDeg.toFixed(0)}°)
              </text>
            )}
          </g>
        );
      })}

      {/* Flat Legend */}
      <g transform="translate(16, 304)">
        <line x1="0" y1="0" x2="18" y2="0" stroke="#2563eb" strokeWidth="1.8" />
        <text x="23" y="3.5" fontSize="9.5" fill="#1e3a8a" fontFamily="monospace">
          Ridge UP {result.ridgeBendDeflectionDeg.toFixed(1)}°
        </text>
        <line x1="138" y1="0" x2="156" y2="0" stroke="#d97706" strokeWidth="1.6" strokeDasharray="4 2.5" />
        <text x="161" y="3.5" fontSize="9.5" fill="#92400e" fontFamily="monospace">
          Valley DOWN {result.valleyBendDeflectionDeg.toFixed(1)}°
        </text>
        <circle cx="298" cy="0" r="3" fill="#ffffff" stroke="#dc2626" strokeWidth="1.2" />
        <text x="306" y="3.5" fontSize="9.5" fill="#991b1b" fontFamily="monospace">
          Relief
        </text>
      </g>

      {/* Right Pane Title */}
      <text x="398" y="22" fontSize="11" fontWeight="700" fill="#0f172a">
        FOLDED 3D STAR ({input.doubleSided ? 'DOUBLE-SIDED' : 'SINGLE SHELL'})
      </text>
      <text x="398" y="36" fontSize="10" fontFamily="monospace" fill="#475569">
        OD {fmtLen(input.outerDiameterMm, unit, 1)} · Full Depth {fmtLen(result.fullStarDepthMm, unit, 1)}
      </text>

      {/* Shaded 3D Facets */}
      {facets.map((f, idx) => (
        <polygon
          key={`f-${idx}`}
          points={f.pts}
          fill={f.fill}
          fillOpacity="0.88"
          stroke="#0f172a"
          strokeWidth="0.9"
          strokeLinejoin="round"
        />
      ))}

      {/* Side Profile Cross-Section Mini-Schematic (Bottom Right) */}
      <g transform="translate(398, 286)">
        <text x="0" y="-4" fontSize="9.5" fontWeight="600" fill="#334155">
          Edge &amp; Depth Profile:
        </text>
        <text x="0" y="10" fontSize="9.5" fontFamily="monospace" fill="#475569">
          Ridge {fmtLen(result.ridgeLengthMm, unit, 1)} · Valley {fmtLen(result.valleyLengthMm, unit, 1)} · Rim Wedge {result.rimWedgeAngleDeg.toFixed(1)}°
        </text>
        <text x="0" y="24" fontSize="9.5" fontFamily="monospace" fill="#0f172a">
          Mass: {result.massOneHalfGrams.toFixed(1)} g / half ({result.totalMassGrams.toFixed(1)} g total)
        </text>
      </g>
    </svg>
  );
};

// ============================================================================
// SVG 2: INTERLOCKING SLOTTED TREE / SILHOUETTE (PLATE A + PLATE B + 3D)
// ============================================================================

const SlottedTreeBlueprint: React.FC<{
  input: SlottedTreeInput;
  result: SlottedTreeResult;
  unit: UnitSystem;
}> = ({ input, result, unit }) => {
  const W = 740;
  const H = 325;

  const partH = Math.max(input.heightMm, 1);
  const partW =
    input.shapeType === 'slotted-bauble' || input.shapeType === 'standing-star'
      ? partH
      : Math.max(input.baseWidthMm, 1);

  const scale = Math.min(220 / partH, 165 / partW);
  const baseY = 278;
  const cxA = 138;
  const cxB = 372;
  const cxIso = 615;

  const mapPt = (p: Pt2D, cx: number) => `${(cx + p.x * scale).toFixed(1)},${(baseY - p.y * scale).toFixed(1)}`;
  const polyA = result.plateA.outlinePts.map((p) => mapPt(p, cxA)).join(' ');
  const polyB = result.plateB.outlinePts.map((p) => mapPt(p, cxB)).join(' ');

  // Isometric foreshortened 3D assembly preview: Plate B front-facing (compressed X by 0.85) + Plate A cross-plane (compressed X by 0.42 + sheared Y)
  const isoA = result.plateA.outlinePts
    .map((p) => `${(cxIso + p.x * scale * 0.45).toFixed(1)},${(baseY - p.y * scale + p.x * scale * 0.16).toFixed(1)}`)
    .join(' ');
  const isoB = result.plateB.outlinePts
    .map((p) => `${(cxIso + p.x * scale * 0.84).toFixed(1)},${(baseY - p.y * scale - p.x * scale * 0.10).toFixed(1)}`)
    .join(' ');

  const fillCol =
    input.materialId === 'copper-c101'
      ? '#d97706'
      : input.materialId === 'brass-cz108'
        ? '#ca8a04'
        : input.materialId.startsWith('alu')
          ? '#64748b'
          : '#334155';

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className="w-full h-auto bg-slate-50 border border-slate-200 rounded-md"
      role="img"
      aria-label="Interlocking slotted sheet-metal plates and assembled 3D preview"
    >
      <defs>
        <pattern id="slotGrid" width="20" height="20" patternUnits="userSpaceOnUse">
          <path d="M 20 0 L 0 0 0 20" fill="none" stroke="#e2e8f0" strokeWidth="0.6" />
        </pattern>
      </defs>
      <rect x="0" y="0" width={W} height={H} fill="url(#slotGrid)" />

      {/* Plate A */}
      <text x={cxA} y="22" textAnchor="middle" fontSize="11" fontWeight="700" fill="#0f172a">
        PLATE A · TOP-ENTRY SLOT
      </text>
      <text x={cxA} y="36" textAnchor="middle" fontSize="9.5" fontFamily="monospace" fill="#2563eb">
        Slot {fmtLen(result.plateASlotLengthMm, unit, 1)} deep × {fmtLen(result.cadDrawnSlotWidthMm, unit, 2)}
      </text>
      <polygon
        points={polyA}
        fill={fillCol}
        fillOpacity="0.22"
        stroke="#0f172a"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <circle
        cx={cxA + result.plateA.reliefCircle.x * scale}
        cy={baseY - result.plateA.reliefCircle.y * scale}
        r={Math.max(2.5, result.plateA.reliefCircle.r * scale)}
        fill="#ffffff"
        stroke="#dc2626"
        strokeWidth="1.2"
      />
      {/* Down arrow indicating slide direction */}
      <path d={`M ${cxA} 44 L ${cxA} 56 M ${cxA - 4} 52 L ${cxA} 56 L ${cxA + 4} 52`} fill="none" stroke="#2563eb" strokeWidth="1.4" />

      {/* Divider */}
      <line x1="255" y1="16" x2="255" y2={H - 16} stroke="#cbd5e1" strokeWidth="1" strokeDasharray="4 4" />

      {/* Plate B */}
      <text x={cxB} y="22" textAnchor="middle" fontSize="11" fontWeight="700" fill="#0f172a">
        PLATE B · BOTTOM-ENTRY SLOT
      </text>
      <text x={cxB} y="36" textAnchor="middle" fontSize="9.5" fontFamily="monospace" fill="#d97706">
        Slot {fmtLen(result.plateBSlotLengthMm, unit, 1)} deep × {fmtLen(result.cadDrawnSlotWidthMm, unit, 2)}
      </text>
      <polygon
        points={polyB}
        fill={fillCol}
        fillOpacity="0.22"
        stroke="#0f172a"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <circle
        cx={cxB + result.plateB.reliefCircle.x * scale}
        cy={baseY - result.plateB.reliefCircle.y * scale}
        r={Math.max(2.5, result.plateB.reliefCircle.r * scale)}
        fill="#ffffff"
        stroke="#dc2626"
        strokeWidth="1.2"
      />
      {result.plateB.eyeletCircle && (
        <circle
          cx={cxB + result.plateB.eyeletCircle.x * scale}
          cy={baseY - result.plateB.eyeletCircle.y * scale}
          r={Math.max(2.5, result.plateB.eyeletCircle.r * scale)}
          fill="#ffffff"
          stroke="#0f172a"
          strokeWidth="1.2"
        />
      )}
      {/* Up arrow indicating slide direction */}
      <path d={`M ${cxB} 298 L ${cxB} 285 M ${cxB - 4} 289 L ${cxB} 285 L ${cxB + 4} 289`} fill="none" stroke="#d97706" strokeWidth="1.4" />

      {/* Divider */}
      <line x1="490" y1="16" x2="490" y2={H - 16} stroke="#cbd5e1" strokeWidth="1" strokeDasharray="4 4" />

      {/* 3D Assembled Cross-Lock Preview */}
      <text x={cxIso} y="22" textAnchor="middle" fontSize="11" fontWeight="700" fill="#0f172a">
        3D CROSS-LOCK ASSEMBLY (90°)
      </text>
      <text x={cxIso} y="36" textAnchor="middle" fontSize="9.5" fontFamily="monospace" fill="#475569">
        Fit: {fmtLen(result.finishedSlotWidthMm, unit, 2)} on {fmtLen(input.thicknessMm, unit, 2)} sheet
      </text>
      <polygon
        points={isoA}
        fill={fillCol}
        fillOpacity="0.52"
        stroke="#0f172a"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
      <polygon
        points={isoB}
        fill={fillCol}
        fillOpacity="0.30"
        stroke="#0f172a"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      <line
        x1={cxIso}
        y1={baseY - partH * scale}
        x2={cxIso}
        y2={baseY}
        stroke="#0f172a"
        strokeWidth="1.2"
        strokeDasharray="3 2"
      />

      {/* Bottom Summary Strip */}
      <text x="16" y={H - 10} fontSize="9.5" fontFamily="monospace" fill="#475569">
        Red circles = Ø{fmtLen(result.reliefHoleDiaMm, unit, 2)} blind-end relief drill · Total cut path {fmtLen(result.totalCutLengthMm, unit, 0)} · Mass {result.totalMassGrams.toFixed(1)} g
      </text>
    </svg>
  );
};

// ============================================================================
// SVG 3: PUNCHED & DIMPLED METAL TREE BAUBLE (TRUE-SCALE HOLE & WEB BLUEPRINT)
// ============================================================================

const PunchedBaubleBlueprint: React.FC<{
  input: PunchedBaubleInput;
  result: PunchedBaubleResult;
  unit: UnitSystem;
}> = ({ input, result, unit }) => {
  const W = 740;
  const H = 330;
  const cx = 215;
  const cy = 170;
  const scale = 128 / Math.max(result.discRadiusMm, 1);

  const discFill =
    input.materialId === 'copper-c101'
      ? '#d97706'
      : input.materialId === 'brass-cz108'
        ? '#eab308'
        : input.materialId.startsWith('alu')
          ? '#94a3b8'
          : '#64748b';

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className="w-full h-auto bg-slate-50 border border-slate-200 rounded-md"
      role="img"
      aria-label="Punched and dimpled sheet-metal bauble layout blueprint"
    >
      <defs>
        <pattern id="baubleGrid" width="20" height="20" patternUnits="userSpaceOnUse">
          <path d="M 20 0 L 0 0 0 20" fill="none" stroke="#e2e8f0" strokeWidth="0.6" />
        </pattern>
      </defs>
      <rect x="0" y="0" width={W} height={H} fill="url(#baubleGrid)" />

      {/* Center axis crosshairs */}
      <line x1={cx - 142} y1={cy} x2={cx + 142} y2={cy} stroke="#94a3b8" strokeWidth="0.8" strokeDasharray="6 3" />
      <line x1={cx} y1={cy - 142} x2={cx} y2={cy + 142} stroke="#94a3b8" strokeWidth="0.8" strokeDasharray="6 3" />

      {/* Hanging wire loop hint */}
      <path
        d={`M ${cx - 8} ${cy - result.discRadiusMm * scale + 2} C ${cx - 14} ${cy - result.discRadiusMm * scale - 18}, ${cx + 14} ${cy - result.discRadiusMm * scale - 18}, ${cx + 8} ${cy - result.discRadiusMm * scale + 2}`}
        fill="none"
        stroke="#64748b"
        strokeWidth="1.4"
      />

      {/* Metal Disc Blank */}
      <circle
        cx={cx}
        cy={cy}
        r={result.discRadiusMm * scale}
        fill={discFill}
        fillOpacity="0.28"
        stroke="#0f172a"
        strokeWidth="1.8"
      />

      {/* Pierced / Dimpled Holes */}
      {result.holes.map((h) => {
        const hx = cx + h.xMm * scale;
        const hy = cy - h.yMm * scale;
        const hr = (h.diameterMm / 2) * scale;
        return (
          <g key={h.id}>
            {h.dimpled && (
              <circle
                cx={hx}
                cy={hy}
                r={hr + Math.max(3, 2.8 * scale)}
                fill="none"
                stroke="#2563eb"
                strokeWidth="1.1"
                strokeDasharray="3 2"
              />
            )}
            <circle
              cx={hx}
              cy={hy}
              r={Math.max(1.5, hr)}
              fill="#f8fafc"
              stroke={h.id === 'H-TOP' ? '#0f766e' : '#dc2626'}
              strokeWidth="1.3"
            />
            <line x1={hx - 2.2} y1={hy} x2={hx + 2.2} y2={hy} stroke="#334155" strokeWidth="0.6" />
            <line x1={hx} y1={hy - 2.2} x2={hx} y2={hy + 2.2} stroke="#334155" strokeWidth="0.6" />
          </g>
        );
      })}

      {/* Right Side Engineering Callout Column */}
      <line x1="395" y1="16" x2="395" y2={H - 16} stroke="#cbd5e1" strokeWidth="1" strokeDasharray="4 4" />

      <text x="412" y="28" fontSize="11" fontWeight="700" fill="#0f172a">
        PUNCH TOOLING &amp; ARBOR PRESS AUDIT
      </text>
      <text x="412" y="44" fontSize="10" fontFamily="monospace" fill="#475569">
        Blank Ø{fmtLen(input.discDiameterMm, unit, 1)} · {result.material.shortName} ({fmtLen(input.thicknessMm, unit, 2)})
      </text>

      {/* Punch Tool Rows */}
      {result.punchTools.slice(0, 5).map((pt, idx) => {
        const y = 70 + idx * 34;
        return (
          <g key={pt.diameterMm} transform={`translate(412, ${y})`}>
            <rect
              x="0"
              y="-14"
              width="312"
              height="27"
              rx="4"
              fill="#ffffff"
              stroke="#e2e8f0"
              strokeWidth="1"
            />
            <text x="8" y="3" fontSize="10" fontWeight="700" fontFamily="monospace" fill="#0f172a">
              Ø{pt.diameterMm.toFixed(1)} ({pt.count}×)
            </text>
            <text x="92" y="3" fontSize="9.5" fontFamily="monospace" fill="#334155">
              Die Ø{pt.dieBoreMm.toFixed(2)}
            </text>
            <text x="186" y="3" fontSize="9.5" fontFamily="monospace" fill={pt.fitsPressShear ? '#047857' : '#b91c1c'}>
              {pt.flatForceTonnes.toFixed(2)}t → {pt.concaveShearForceTonnes.toFixed(2)}t
            </text>
          </g>
        );
      })}

      {/* Web & Blank Summary */}
      <g transform="translate(412, 255)">
        <text x="0" y="0" fontSize="10" fontWeight="700" fill={result.webCheckOk ? '#047857' : '#b91c1c'}>
          {result.webCheckOk ? 'PASS · Safe Ligament Web Margins' : 'WARN · Thin Web / Edge Clearance'}
        </text>
        <text x="0" y="16" fontSize="9.5" fontFamily="monospace" fill="#334155">
          Min Hole Web: {fmtLen(result.minInterHoleWebMm, unit, 2)} (Safe ≥ {fmtLen(result.minSafeWebMm, unit, 2)})
        </text>
        <text x="0" y="31" fontSize="9.5" fontFamily="monospace" fill="#334155">
          Min Rim Margin: {fmtLen(result.minRimWebMm, unit, 2)} · Open Area: {result.openAreaPct.toFixed(1)}%
        </text>
        <text x="0" y="46" fontSize="9.5" fontFamily="monospace" fill="#475569">
          Outer Disc Blank Force: {result.outerDiscBlankForceTonnes.toFixed(2)} t (Snip/Saw if &gt; press)
        </text>
      </g>

      <text x="16" y={H - 10} fontSize="9.5" fontFamily="monospace" fill="#475569">
        {result.totalHoleCount} holes · Finished mass {result.finishedMassGrams.toFixed(1)} g · Print 1:1 to center-punch directly through paper
      </text>
    </svg>
  );
};

// ============================================================================
// MAIN FESTIVE METALCRAFT WORKSPACE
// ============================================================================

export const FestiveMetalcraftWorkspace: React.FC<FestiveMetalcraftWorkspaceProps> = ({
  unit,
  onUnitChange,
  state,
  onChange,
  onReset,
}) => {
  const [showAllCoords, setShowAllCoords] = useState(false);

  const mode = state.mode ?? 'folded-star';
  const starInput = state.starInput ?? createDefaultFoldedStarInput();
  const treeInput = state.treeInput ?? createDefaultSlottedTreeInput();
  const baubleInput = state.baubleInput ?? createDefaultPunchedBaubleInput();

  const starResult = useMemo(() => calculateFoldedStar(starInput, unit), [starInput, unit]);
  const treeResult = useMemo(() => calculateSlottedTree(treeInput, unit), [treeInput, unit]);
  const baubleResult = useMemo(() => calculatePunchedBauble(baubleInput, unit), [baubleInput, unit]);

  const patchStar = (patch: Partial<FoldedStarInput>) =>
    onChange({ ...state, starInput: { ...starInput, ...patch } });
  const patchTree = (patch: Partial<SlottedTreeInput>) =>
    onChange({ ...state, treeInput: { ...treeInput, ...patch } });
  const patchBauble = (patch: Partial<PunchedBaubleInput>) =>
    onChange({ ...state, baubleInput: { ...baubleInput, ...patch } });

  const handleDownloadDxf = () => {
    if (mode === 'folded-star') {
      triggerDownload(
        `formmetal-star-${starInput.points}pt-${Math.round(starInput.outerDiameterMm)}mm.dxf`,
        buildFoldedStarDxf(starInput, starResult),
        'application/dxf'
      );
    } else if (mode === 'slotted-tree') {
      triggerDownload(
        `formmetal-${treeInput.shapeType}-${Math.round(treeInput.heightMm)}mm.dxf`,
        buildSlottedTreeDxf(treeInput, treeResult),
        'application/dxf'
      );
    } else {
      triggerDownload(
        `formmetal-bauble-${baubleInput.patternType}-${Math.round(baubleInput.discDiameterMm)}mm.dxf`,
        buildPunchedBaubleDxf(baubleInput, baubleResult),
        'application/dxf'
      );
    }
  };

  const handleDownload1To1Template = () => {
    const html = buildFestive1To1TemplateHtml(
      mode,
      starInput,
      starResult,
      treeInput,
      treeResult,
      baubleInput,
      baubleResult
    );
    const slug =
      mode === 'folded-star'
        ? `star-${starInput.points}pt-${Math.round(starInput.outerDiameterMm)}mm`
        : mode === 'slotted-tree'
          ? `${treeInput.shapeType}-${Math.round(treeInput.heightMm)}mm`
          : `bauble-${baubleInput.patternType}-${Math.round(baubleInput.discDiameterMm)}mm`;
    triggerDownload(`formmetal-1to1-${slug}.html`, html, 'text/html;charset=utf-8');
  };

  const unitLabel = unit === 'in' ? 'in' : 'mm';

  return (
    <div className="space-y-4">
      {/* Header Command Bar */}
      <div className="bg-white border border-slate-200 rounded-lg p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-lg font-bold text-slate-900 tracking-tight">
              Festive Metalcraft &amp; Sheet Patterns
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              3D Folded Sheet-Metal Stars · Kerf-Compensated Interlocking Trees · Punched &amp; Dimpled Metal Baubles
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 no-print">
            <div className="inline-flex rounded-md border border-slate-200 bg-slate-50 p-0.5 text-xs font-medium">
              <button
                type="button"
                onClick={() => onUnitChange('mm')}
                className={`px-2.5 py-1 rounded transition-colors cursor-pointer ${
                  unit === 'mm'
                    ? 'bg-white text-slate-900 shadow-xs font-semibold'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                mm
              </button>
              <button
                type="button"
                onClick={() => onUnitChange('in')}
                className={`px-2.5 py-1 rounded transition-colors cursor-pointer ${
                  unit === 'in'
                    ? 'bg-white text-slate-900 shadow-xs font-semibold'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                in
              </button>
            </div>

            <button
              type="button"
              onClick={handleDownloadDxf}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-md transition-colors cursor-pointer whitespace-nowrap"
            >
              <FileCode2 className="w-3.5 h-3.5" />
              Export DXF
            </button>

            <button
              type="button"
              onClick={handleDownload1To1Template}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-800 bg-slate-100 hover:bg-slate-200/80 border border-slate-300 rounded-md transition-colors cursor-pointer whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              1:1 Template (HTML)
            </button>

            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-md transition-colors cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              Print
            </button>

            <button
              type="button"
              onClick={onReset}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-600 bg-white border border-slate-200 hover:bg-slate-50 rounded-md transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset
            </button>
          </div>
        </div>

        {/* Mode Switcher + Quick Presets */}
        <div className="mt-3 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex flex-wrap rounded-md border border-slate-200 bg-slate-50 p-0.5 text-xs">
            <button
              type="button"
              onClick={() => onChange({ ...state, mode: 'folded-star' })}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded font-medium transition-colors cursor-pointer whitespace-nowrap ${
                mode === 'folded-star'
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Star className="w-3.5 h-3.5" />
              1. 3D Folded Metal Star
            </button>
            <button
              type="button"
              onClick={() => onChange({ ...state, mode: 'slotted-tree' })}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded font-medium transition-colors cursor-pointer whitespace-nowrap ${
                mode === 'slotted-tree'
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Trees className="w-3.5 h-3.5" />
              2. Interlocking Slotted Tree
            </button>
            <button
              type="button"
              onClick={() => onChange({ ...state, mode: 'punched-bauble' })}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded font-medium transition-colors cursor-pointer whitespace-nowrap ${
                mode === 'punched-bauble'
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <CircleDot className="w-3.5 h-3.5" />
              3. Punched &amp; Dimpled Baubles
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-medium text-slate-500 mr-1">Presets:</span>
            {mode === 'folded-star'
              ? FOLDED_STAR_PRESETS.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => patchStar(p.patch)}
                    title={p.summary}
                    className="px-2.5 py-1 text-[11px] font-medium text-slate-700 bg-slate-50 hover:bg-blue-50 hover:text-blue-700 border border-slate-200 hover:border-blue-200 rounded transition-colors cursor-pointer"
                  >
                    {p.label}
                  </button>
                ))
              : mode === 'slotted-tree'
                ? SLOTTED_TREE_PRESETS.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => patchTree(p.patch)}
                      title={p.summary}
                      className="px-2.5 py-1 text-[11px] font-medium text-slate-700 bg-slate-50 hover:bg-blue-50 hover:text-blue-700 border border-slate-200 hover:border-blue-200 rounded transition-colors cursor-pointer"
                    >
                      {p.label}
                    </button>
                  ))
                : PUNCHED_BAUBLE_PRESETS.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => patchBauble(p.patch)}
                      title={p.summary}
                      className="px-2.5 py-1 text-[11px] font-medium text-slate-700 bg-slate-50 hover:bg-blue-50 hover:text-blue-700 border border-slate-200 hover:border-blue-200 rounded transition-colors cursor-pointer"
                    >
                      {p.label}
                    </button>
                  ))}
          </div>
        </div>
      </div>

      {/* ================================================================== */}
      {/* MODE 1: 3D FOLDED SHEET-METAL CHRISTMAS STAR                        */}
      {/* ================================================================== */}
      {mode === 'folded-star' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          {/* Left Controls */}
          <div className="lg:col-span-4 space-y-4">
            <section className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                  <Star className="w-3.5 h-3.5 text-blue-600" />
                  Star Geometry &amp; Depth
                </h2>
                <span className="text-[11px] font-mono text-slate-500">
                  {starInput.points}-Point 3D
                </span>
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  Star Points
                </label>
                <div className="grid grid-cols-3 gap-1.5">
                  {([5, 6, 8] as StarPointCount[]).map((pts) => (
                    <button
                      key={pts}
                      type="button"
                      onClick={() => patchStar({ points: pts })}
                      className={`py-1.5 text-xs font-semibold rounded border transition-colors cursor-pointer ${
                        starInput.points === pts
                          ? 'bg-slate-900 text-white border-slate-900'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      {pts}-Point
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Outer Diameter ({unitLabel})
                  </label>
                  <input
                    type="number"
                    step={unit === 'in' ? 0.005 : 0.1}
                    value={toDisplayLen(starInput.outerDiameterMm, unit, 1)}
                    onChange={(e) =>
                      patchStar({ outerDiameterMm: fromDisplayLen(Number(e.target.value), unit) })
                    }
                    className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded-md focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Half-Star Depth H ({unitLabel})
                  </label>
                  <input
                    type="number"
                    step={unit === 'in' ? 0.005 : 0.1}
                    value={toDisplayLen(starInput.apexDepthMm, unit, 1)}
                    onChange={(e) =>
                      patchStar({ apexDepthMm: fromDisplayLen(Number(e.target.value), unit) })
                    }
                    className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded-md focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-[11px] font-medium text-slate-600">
                    Inner Valley Ratio (r / R)
                  </label>
                  <span className="text-[11px] font-mono text-slate-800">
                    {starInput.valleyRatio.toFixed(3)}
                    {Math.abs(starInput.valleyRatio - 0.382) < 0.005 ? ' · Golden' : ''}
                  </span>
                </div>
                <input
                  type="range"
                  min={0.25}
                  max={0.62}
                  step={0.002}
                  value={starInput.valleyRatio}
                  onChange={(e) => patchStar({ valleyRatio: Number(e.target.value) })}
                  className="w-full accent-blue-600 cursor-pointer"
                />
                <div className="flex justify-between text-[10px] text-slate-400 font-mono">
                  <span>0.25 (Spiky)</span>
                  <button
                    type="button"
                    onClick={() => patchStar({ valleyRatio: 0.382 })}
                    className="text-blue-600 hover:underline cursor-pointer"
                  >
                    0.382 Pentagram
                  </button>
                  <span>0.62 (Full)</span>
                </div>
              </div>

              <div className="flex items-center justify-between pt-1">
                <span className="text-xs font-medium text-slate-700">Double-Sided (2 Halves)</span>
                <button
                  type="button"
                  onClick={() => patchStar({ doubleSided: !starInput.doubleSided })}
                  className={`px-3 py-1 text-xs font-semibold rounded border transition-colors cursor-pointer ${
                    starInput.doubleSided
                      ? 'bg-blue-50 text-blue-800 border-blue-300'
                      : 'bg-slate-50 text-slate-600 border-slate-200'
                  }`}
                >
                  {starInput.doubleSided ? 'Double-Sided (2×)' : 'Single Shell (1×)'}
                </button>
              </div>
            </section>

            <section className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                  <Layers className="w-3.5 h-3.5 text-blue-600" />
                  Sheet Alloy, Tab &amp; Relief
                </h2>
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  Sheet Metal Alloy
                </label>
                <select
                  value={starInput.materialId}
                  onChange={(e) => patchStar({ materialId: e.target.value as FestiveMaterialId })}
                  className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-md bg-white focus:outline-none focus:border-blue-500"
                >
                  {Object.values(FESTIVE_MATERIALS).map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name}
                    </option>
                  ))}
                </select>
                <p className="text-[11px] text-slate-500 mt-1">{starResult.material.finishNote}</p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Sheet Thickness ({unitLabel})
                  </label>
                  <input
                    type="number"
                    step={unit === 'in' ? 0.005 : 0.1}
                    value={toDisplayLen(starInput.thicknessMm, unit, 2)}
                    onChange={(e) =>
                      patchStar({ thicknessMm: fromDisplayLen(Number(e.target.value), unit) })
                    }
                    className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded-md focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Apex Relief Hole ({unitLabel})
                  </label>
                  <input
                    type="number"
                    step={unit === 'in' ? 0.005 : 0.1}
                    value={toDisplayLen(starInput.apexReliefHoleMm, unit, 1)}
                    onChange={(e) =>
                      patchStar({ apexReliefHoleMm: Math.max(0, fromDisplayLen(Number(e.target.value), unit)) })
                    }
                    className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded-md focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 items-end">
                <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={starInput.includeSeamTab}
                    onChange={(e) => patchStar({ includeSeamTab: e.target.checked })}
                    className="rounded border-slate-300 text-blue-600"
                  />
                  Include Seam Tab
                </label>
                {starInput.includeSeamTab && (
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">
                      Tab Width ({unitLabel})
                    </label>
                    <input
                      type="number"
                      step={unit === 'in' ? 0.005 : 0.1}
                      value={toDisplayLen(starInput.seamTabWidthMm, unit, 1)}
                      onChange={(e) =>
                        patchStar({ seamTabWidthMm: fromDisplayLen(Number(e.target.value), unit) })
                      }
                      className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded-md focus:outline-none focus:border-blue-500"
                    />
                  </div>
                )}
              </div>
            </section>
          </div>

          {/* Right Viewport */}
          <div className="lg:col-span-8 space-y-4">
            {starResult.warnings.length > 0 && (
              <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 space-y-1.5">
                {starResult.warnings.map((w, i) => (
                  <div key={i} className="flex items-start gap-2 text-xs text-amber-900">
                    <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                    <span>{w}</span>
                  </div>
                ))}
              </div>
            )}

            {/* 4-KPI Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="bg-white border border-slate-200 rounded-lg p-3">
                <div className="text-[11px] text-slate-500 font-medium">Ridge Fold (UP)</div>
                <div className="text-xl font-mono font-bold tabular-nums text-blue-700 mt-0.5">
                  {starResult.ridgeBendDeflectionDeg.toFixed(1)}°
                </div>
                <div className="text-[11px] font-mono text-slate-500 mt-0.5">
                  Included {starResult.ridgeIncludedAngleDeg.toFixed(1)}°
                </div>
              </div>
              <div className="bg-white border border-slate-200 rounded-lg p-3">
                <div className="text-[11px] text-slate-500 font-medium">Valley Fold (DOWN)</div>
                <div className="text-xl font-mono font-bold tabular-nums text-amber-700 mt-0.5">
                  {starResult.valleyBendDeflectionDeg.toFixed(1)}°
                </div>
                <div className="text-[11px] font-mono text-slate-500 mt-0.5">
                  Included {starResult.valleyIncludedAngleDeg.toFixed(1)}°
                </div>
              </div>
              <div className="bg-white border border-slate-200 rounded-lg p-3">
                <div className="text-[11px] text-slate-500 font-medium">
                  {starResult.blankLayout === 'two-piece-split'
                    ? 'Flat Blank Layout'
                    : 'Flat Dart Cutout'}
                </div>
                <div className="text-xl font-mono font-bold tabular-nums text-slate-900 mt-0.5">
                  {starResult.blankLayout === 'two-piece-split'
                    ? `2-Piece (${starResult.flatPieces[0].pointCount}+${starResult.flatPieces[1].pointCount})`
                    : `${starResult.dartGapAngleDeg.toFixed(1)}°`}
                </div>
                <div className="text-[11px] font-mono text-slate-500 mt-0.5">
                  {starResult.blankLayout === 'two-piece-split'
                    ? `Σ=${starResult.totalFlatSpanDeg.toFixed(1)}° (+${starResult.angularExcessDeg.toFixed(1)}°)`
                    : `Facet α = ${starResult.facetApexAngleDeg.toFixed(2)}°`}
                </div>
              </div>
              <div className="bg-white border border-slate-200 rounded-lg p-3">
                <div className="text-[11px] text-slate-500 font-medium">Finished Weight</div>
                <div className="text-xl font-mono font-bold tabular-nums text-slate-900 mt-0.5">
                  {starResult.totalMassGrams.toFixed(1)} g
                </div>
                <div className="text-[11px] font-mono text-slate-500 mt-0.5">
                  {starResult.surfaceAreaOneHalfCm2.toFixed(1)} cm² / half
                </div>
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-lg p-4">
              <FoldedStarBlueprint input={starInput} result={starResult} unit={unit} />
            </div>

            {/* Step-by-Step Build Sequence */}
            <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
              <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-blue-600" />
                  Workshop Cut, Fold &amp; Assembly Sequence
                </h3>
                <span className="text-[11px] font-mono text-slate-500">
                  DIN 6935 BA: Ridge {fmtLen(starResult.bendAllowanceRidgeMm, unit, 2)} · Valley {fmtLen(starResult.bendAllowanceValleyMm, unit, 2)}
                </span>
              </div>
              <div className="divide-y divide-slate-100">
                {starResult.steps.map((s) => (
                  <div key={s.step} className="p-3.5 flex items-start gap-3">
                    <span className="font-mono text-xs font-bold text-slate-900 bg-slate-100 border border-slate-200 px-2 py-0.5 rounded shrink-0">
                      {s.step}
                    </span>
                    <div className="space-y-0.5">
                      <div className="text-xs font-semibold text-slate-900">{s.title}</div>
                      <p className="text-xs text-slate-600 leading-relaxed">{s.detail}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <EquationsVerifierDrawer
              title="3D Folded Star Geometry Verifier"
              subtitle="Exact 3D vector face normals, Law of Cosines facet unfolding & Gaussian dart defect"
              equations={starResult.equations}
            />
          </div>
        </div>
      )}

      {/* ================================================================== */}
      {/* MODE 2: INTERLOCKING SLOTTED SHEET-METAL TREE & SILHOUETTES         */}
      {/* ================================================================== */}
      {mode === 'slotted-tree' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          {/* Left Controls */}
          <div className="lg:col-span-4 space-y-4">
            <section className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                  <Trees className="w-3.5 h-3.5 text-blue-600" />
                  Silhouette &amp; Dimensions
                </h2>
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  Interlocking Profile
                </label>
                <div className="grid grid-cols-2 gap-1.5">
                  {(
                    [
                      { id: 'layered-tree', label: 'Layered Tree' },
                      { id: 'nordic-tree', label: 'Nordic Pine' },
                      { id: 'standing-star', label: 'Standing Star' },
                      { id: 'slotted-bauble', label: '3D Bauble' },
                    ] as Array<{ id: SlottedShapeType; label: string }>
                  ).map((sh) => (
                    <button
                      key={sh.id}
                      type="button"
                      onClick={() => patchTree({ shapeType: sh.id })}
                      className={`py-1.5 px-2 text-xs font-semibold rounded border transition-colors cursor-pointer ${
                        treeInput.shapeType === sh.id
                          ? 'bg-slate-900 text-white border-slate-900'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      {sh.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    {treeInput.shapeType === 'slotted-bauble' ? `Diameter (${unitLabel})` : `Total Height (${unitLabel})`}
                  </label>
                  <input
                    type="number"
                    step={unit === 'in' ? 0.005 : 0.1}
                    value={toDisplayLen(treeInput.heightMm, unit, 1)}
                    onChange={(e) =>
                      patchTree({ heightMm: fromDisplayLen(Number(e.target.value), unit) })
                    }
                    className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded-md focus:outline-none focus:border-blue-500"
                  />
                </div>
                {(treeInput.shapeType === 'layered-tree' || treeInput.shapeType === 'nordic-tree') && (
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">
                      Base Width ({unitLabel})
                    </label>
                    <input
                      type="number"
                      step={unit === 'in' ? 0.005 : 0.1}
                      value={toDisplayLen(treeInput.baseWidthMm, unit, 1)}
                      onChange={(e) =>
                        patchTree({ baseWidthMm: fromDisplayLen(Number(e.target.value), unit) })
                      }
                      className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded-md focus:outline-none focus:border-blue-500"
                    />
                  </div>
                )}
              </div>

              {(treeInput.shapeType === 'layered-tree' || treeInput.shapeType === 'nordic-tree') && (
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Branch Tiers
                  </label>
                  <div className="grid grid-cols-3 gap-1.5">
                    {[3, 4, 5].map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => patchTree({ tiers: n })}
                        className={`py-1 text-xs font-semibold rounded border cursor-pointer ${
                          treeInput.tiers === n
                            ? 'bg-blue-600 text-white border-blue-600'
                            : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        {n} Tiers
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3 items-end pt-1">
                <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={treeInput.includeTopEyelet}
                    onChange={(e) => patchTree({ includeTopEyelet: e.target.checked })}
                    className="rounded border-slate-300 text-blue-600"
                  />
                  Top Hanging Hole
                </label>
                {treeInput.includeTopEyelet && (
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">
                      Eyelet Ø ({unitLabel})
                    </label>
                    <input
                      type="number"
                      step={unit === 'in' ? 0.005 : 0.1}
                      value={toDisplayLen(treeInput.eyeletDiaMm, unit, 1)}
                      onChange={(e) =>
                        patchTree({ eyeletDiaMm: fromDisplayLen(Number(e.target.value), unit) })
                      }
                      className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded-md focus:outline-none focus:border-blue-500"
                    />
                  </div>
                )}
              </div>
            </section>

            <section className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                  <Layers className="w-3.5 h-3.5 text-blue-600" />
                  Sheet, Slot Fit &amp; Kerf Comp
                </h2>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Alloy
                  </label>
                  <select
                    value={treeInput.materialId}
                    onChange={(e) => patchTree({ materialId: e.target.value as FestiveMaterialId })}
                    className="w-full px-2 py-1.5 text-xs border border-slate-300 rounded-md bg-white focus:outline-none focus:border-blue-500"
                  >
                    {Object.values(FESTIVE_MATERIALS).map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.shortName}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Thickness t ({unitLabel})
                  </label>
                  <input
                    type="number"
                    step={unit === 'in' ? 0.01 : 0.1}
                    value={toDisplayLen(treeInput.thicknessMm, unit, 2)}
                    onChange={(e) =>
                      patchTree({ thicknessMm: fromDisplayLen(Number(e.target.value), unit) })
                    }
                    className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded-md focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  Slot Assembly Fit Clearance
                </label>
                <div className="grid grid-cols-2 gap-1.5">
                  {(
                    [
                      { id: 'press-snug', label: 'Snug (+0.05 mm)' },
                      { id: 'hand-slide', label: 'Hand Slide (+0.15 mm)' },
                      { id: 'paint-coat', label: 'Powder Coat (+0.35 mm)' },
                      { id: 'custom', label: 'Custom' },
                    ] as Array<{ id: SlotFitClass; label: string }>
                  ).map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => patchTree({ fitClass: f.id })}
                      className={`py-1.5 px-2 text-[11px] font-semibold rounded border cursor-pointer ${
                        treeInput.fitClass === f.id
                          ? 'bg-slate-900 text-white border-slate-900'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
                {treeInput.fitClass === 'custom' && (
                  <input
                    type="number"
                    step={0.05}
                    value={toDisplayLen(treeInput.customClearanceMm, unit, 2)}
                    onChange={(e) =>
                      patchTree({ customClearanceMm: fromDisplayLen(Number(e.target.value), unit) })
                    }
                    className="mt-2 w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded-md"
                  />
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Cutting Method
                  </label>
                  <select
                    value={treeInput.cutProcess}
                    onChange={(e) => {
                      const proc = e.target.value as SlottedCutProcess;
                      const defaultKerf =
                        proc === 'hand-tools'
                          ? 0
                          : proc === 'laser-fiber'
                            ? 0.15
                            : proc === 'waterjet'
                              ? 0.8
                              : proc === 'plasma-fine'
                                ? 1.0
                                : 2.0;
                      patchTree({ cutProcess: proc, kerfMm: defaultKerf });
                    }}
                    className="w-full px-2 py-1.5 text-xs border border-slate-300 rounded-md bg-white"
                  >
                    <option value="hand-tools">Hand Saw / Snips</option>
                    <option value="laser-fiber">Fiber Laser</option>
                    <option value="waterjet">Waterjet</option>
                    <option value="plasma-fine">Fine-Cut Plasma</option>
                    <option value="cnc-mill">CNC Mill / Router</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Cut Kerf ({unitLabel})
                  </label>
                  <input
                    type="number"
                    step={0.05}
                    disabled={treeInput.cutProcess === 'hand-tools'}
                    value={toDisplayLen(treeInput.kerfMm, unit, 2)}
                    onChange={(e) =>
                      patchTree({ kerfMm: fromDisplayLen(Number(e.target.value), unit) })
                    }
                    className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded-md disabled:bg-slate-100"
                  />
                </div>
              </div>

              {treeInput.cutProcess !== 'hand-tools' && (
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    DXF Kerf Compensation Mode
                  </label>
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => patchTree({ kerfCompMode: 'controller-g41' })}
                      className={`py-1.5 px-2 text-[11px] font-semibold rounded border cursor-pointer ${
                        treeInput.kerfCompMode === 'controller-g41'
                          ? 'bg-blue-600 text-white border-blue-600'
                          : 'bg-white text-slate-700 border-slate-200'
                      }`}
                    >
                      CAM G41/G42 (Nominal)
                    </button>
                    <button
                      type="button"
                      onClick={() => patchTree({ kerfCompMode: 'baked-centerline' })}
                      className={`py-1.5 px-2 text-[11px] font-semibold rounded border cursor-pointer ${
                        treeInput.kerfCompMode === 'baked-centerline'
                          ? 'bg-blue-600 text-white border-blue-600'
                          : 'bg-white text-slate-700 border-slate-200'
                      }`}
                    >
                      Centerline Baked (−Kerf)
                    </button>
                  </div>
                </div>
              )}
            </section>
          </div>

          {/* Right Viewport */}
          <div className="lg:col-span-8 space-y-4">
            {treeResult.warnings.length > 0 && (
              <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 space-y-1.5">
                {treeResult.warnings.map((w, i) => (
                  <div key={i} className="flex items-start gap-2 text-xs text-amber-900">
                    <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                    <span>{w}</span>
                  </div>
                ))}
              </div>
            )}

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="bg-white border border-slate-200 rounded-lg p-3">
                <div className="text-[11px] text-slate-500 font-medium">Finished Slot Width</div>
                <div className="text-xl font-mono font-bold tabular-nums text-blue-700 mt-0.5">
                  {fmtLen(treeResult.finishedSlotWidthMm, unit, 2)}
                </div>
                <div className="text-[11px] font-mono text-slate-500 mt-0.5">
                  t + {fmtLen(treeResult.fitClearanceMm, unit, 2)} fit
                </div>
              </div>
              <div className="bg-white border border-slate-200 rounded-lg p-3">
                <div className="text-[11px] text-slate-500 font-medium">DXF Drawn Slot</div>
                <div className="text-xl font-mono font-bold tabular-nums text-slate-900 mt-0.5">
                  {fmtLen(treeResult.cadDrawnSlotWidthMm, unit, 2)}
                </div>
                <div className="text-[11px] font-mono text-slate-500 mt-0.5">
                  {treeInput.kerfCompMode === 'controller-g41' ? 'CAM offsets kerf' : 'Kerf pre-subtracted'}
                </div>
              </div>
              <div className="bg-white border border-slate-200 rounded-lg p-3">
                <div className="text-[11px] text-slate-500 font-medium">Slot Depths (A / B)</div>
                <div className="text-xl font-mono font-bold tabular-nums text-slate-900 mt-0.5">
                  {fmtLen(treeResult.plateASlotLengthMm, unit, 1)}
                </div>
                <div className="text-[11px] font-mono text-slate-500 mt-0.5">
                  Relief drill Ø{fmtLen(treeResult.reliefHoleDiaMm, unit, 2)}
                </div>
              </div>
              <div className="bg-white border border-slate-200 rounded-lg p-3">
                <div className="text-[11px] text-slate-500 font-medium">Assembled Mass</div>
                <div className="text-xl font-mono font-bold tabular-nums text-slate-900 mt-0.5">
                  {treeResult.totalMassGrams.toFixed(1)} g
                </div>
                <div className="text-[11px] font-mono text-slate-500 mt-0.5">
                  {treeResult.totalSheetAreaCm2.toFixed(1)} cm² (2 plates)
                </div>
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-lg p-4">
              <SlottedTreeBlueprint input={treeInput} result={treeResult} unit={unit} />
            </div>

            <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                Zero-Wobble Shop Fit Tips
              </h3>
              <ul className="text-xs text-slate-600 space-y-1.5 list-disc pl-4">
                <li>
                  <strong>Drill the blind end first (hand cutting):</strong> Drill a Ø{fmtLen(treeResult.reliefHoleDiaMm, unit, 2)} hole at the exact midpoint end of each slot before sawing down the sides—this stops crack propagation and prevents bottom-corner binding.
                </li>
                <li>
                  <strong>0.20 mm built-in overcut:</strong> Both Plate A and Plate B slots extend 0.10 mm past the exact geometric midpoint so the two plates seat completely flush at the base without rocking.
                </li>
                <li>
                  <strong>Test-slot coupon:</strong> Before laser/plasma cutting a batch of gifts, cut a quick 30×30 mm scrap coupon with a {fmtLen(treeResult.cadDrawnSlotWidthMm, unit, 2)} slot and test-slide your actual sheet gauge (mill thickness can vary ±0.05 mm).
                </li>
              </ul>
            </div>

            <EquationsVerifierDrawer
              title="Interlocking Slot & Kerf Equations Verifier"
              subtitle="Exact tab-and-slot clearance, kerf compensation & flush engagement depths"
              equations={treeResult.equations}
            />
          </div>
        </div>
      )}

      {/* ================================================================== */}
      {/* MODE 3 (OPTION 5): PUNCHED & DIMPLED TIN / COPPER TREE BAUBLES      */}
      {/* ================================================================== */}
      {mode === 'punched-bauble' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          {/* Left Controls */}
          <div className="lg:col-span-4 space-y-4">
            <section className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                  <CircleDot className="w-3.5 h-3.5 text-blue-600" />
                  Pierced Disc Pattern
                </h2>
                <span className="text-[11px] font-mono text-slate-500">
                  {baubleResult.totalHoleCount} holes
                </span>
              </div>

              <div className="grid grid-cols-2 gap-1.5">
                {(
                  [
                    { id: 'snowflake-6', label: '6-Pt Snowflake' },
                    { id: 'starburst-8', label: '8-Pt Starburst' },
                    { id: 'rosette-rings', label: 'Rosette Rings' },
                    { id: 'dimpled-ring', label: 'Dimple-Die Ring' },
                  ] as Array<{ id: BaublePatternType; label: string }>
                ).map((pt) => (
                  <button
                    key={pt.id}
                    type="button"
                    onClick={() => patchBauble({ patternType: pt.id })}
                    className={`py-1.5 px-2 text-xs font-semibold rounded border cursor-pointer ${
                      baubleInput.patternType === pt.id
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    {pt.label}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Disc OD ({unitLabel})
                  </label>
                  <input
                    type="number"
                    step={unit === 'in' ? 0.005 : 0.1}
                    value={toDisplayLen(baubleInput.discDiameterMm, unit, 1)}
                    onChange={(e) =>
                      patchBauble({ discDiameterMm: fromDisplayLen(Number(e.target.value), unit) })
                    }
                    className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Sheet Gauge ({unitLabel})
                  </label>
                  <input
                    type="number"
                    step={unit === 'in' ? 0.005 : 0.1}
                    value={toDisplayLen(baubleInput.thicknessMm, unit, 2)}
                    onChange={(e) =>
                      patchBauble({ thicknessMm: fromDisplayLen(Number(e.target.value), unit) })
                    }
                    className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded-md"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  Bauble Sheet Alloy
                </label>
                <select
                  value={baubleInput.materialId}
                  onChange={(e) => patchBauble({ materialId: e.target.value as FestiveMaterialId })}
                  className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-md bg-white"
                >
                  {Object.values(FESTIVE_MATERIALS).map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name} (τ = {m.shearStrengthMPa} MPa)
                    </option>
                  ))}
                </select>
              </div>
            </section>

            <section className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                  Punch Sizes &amp; Press Rating
                </h2>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Center Punch Ø ({unitLabel})
                  </label>
                  <input
                    type="number"
                    step={unit === 'in' ? 0.005 : 0.1}
                    value={toDisplayLen(baubleInput.centerHoleDiaMm, unit, 1)}
                    onChange={(e) =>
                      patchBauble({ centerHoleDiaMm: fromDisplayLen(Number(e.target.value), unit) })
                    }
                    className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Inner Ring Ø ({unitLabel})
                  </label>
                  <input
                    type="number"
                    step={unit === 'in' ? 0.005 : 0.1}
                    value={toDisplayLen(baubleInput.innerHoleDiaMm, unit, 1)}
                    onChange={(e) =>
                      patchBauble({ innerHoleDiaMm: fromDisplayLen(Number(e.target.value), unit) })
                    }
                    className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded-md"
                  />
                </div>
                {baubleInput.patternType !== 'dimpled-ring' && (
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">
                      Outer / Flank Ø ({unitLabel})
                    </label>
                    <input
                      type="number"
                      step={unit === 'in' ? 0.005 : 0.1}
                      value={toDisplayLen(baubleInput.outerHoleDiaMm, unit, 1)}
                      onChange={(e) =>
                        patchBauble({ outerHoleDiaMm: fromDisplayLen(Number(e.target.value), unit) })
                      }
                      className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded-md"
                    />
                  </div>
                )}
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Hanging Eyelet Ø ({unitLabel})
                  </label>
                  <input
                    type="number"
                    step={unit === 'in' ? 0.005 : 0.1}
                    value={toDisplayLen(baubleInput.hangingHoleDiaMm, unit, 1)}
                    onChange={(e) =>
                      patchBauble({ hangingHoleDiaMm: fromDisplayLen(Number(e.target.value), unit) })
                    }
                    className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded-md"
                  />
                </div>
              </div>

              {(baubleInput.patternType === 'rosette-rings' || baubleInput.patternType === 'dimpled-ring') && (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">
                      Inner Ring Count
                    </label>
                    <input
                      type="number"
                      min={4}
                      max={baubleInput.patternType === 'dimpled-ring' ? 8 : 12}
                      value={baubleInput.innerRingCount}
                      onChange={(e) => patchBauble({ innerRingCount: Number(e.target.value) })}
                      className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded-md"
                    />
                  </div>
                  {baubleInput.patternType === 'rosette-rings' && (
                    <div>
                      <label className="block text-[11px] font-medium text-slate-600 mb-1">
                        Outer Ring Count
                      </label>
                      <input
                        type="number"
                        min={6}
                        max={24}
                        value={baubleInput.outerRingCount}
                        onChange={(e) => patchBauble({ outerRingCount: Number(e.target.value) })}
                        className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded-md"
                      />
                    </div>
                  )}
                </div>
              )}

              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  Arbor / Shop Press Capacity (Tonnes)
                </label>
                <div className="grid grid-cols-4 gap-1.5">
                  {[1, 2, 3, 12].map((cap) => (
                    <button
                      key={cap}
                      type="button"
                      onClick={() => patchBauble({ pressCapacityTonnes: cap })}
                      className={`py-1 text-xs font-mono font-semibold rounded border cursor-pointer ${
                        baubleInput.pressCapacityTonnes === cap
                          ? 'bg-slate-900 text-white border-slate-900'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      {cap} t
                    </button>
                  ))}
                </div>
              </div>
            </section>
          </div>

          {/* Right Viewport */}
          <div className="lg:col-span-8 space-y-4">
            {baubleResult.warnings.length > 0 && (
              <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 space-y-1.5">
                {baubleResult.warnings.map((w, i) => (
                  <div key={i} className="flex items-start gap-2 text-xs text-amber-900">
                    <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                    <span>{w}</span>
                  </div>
                ))}
              </div>
            )}

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="bg-white border border-slate-200 rounded-lg p-3">
                <div className="text-[11px] text-slate-500 font-medium">Peak Punch Force</div>
                <div className="text-xl font-mono font-bold tabular-nums text-blue-700 mt-0.5">
                  {baubleResult.punchTools[0]?.concaveShearForceTonnes.toFixed(2) ?? '0.00'} t
                </div>
                <div className="text-[11px] font-mono text-slate-500 mt-0.5">
                  {baubleResult.punchTools[0]?.flatForceTonnes.toFixed(2) ?? '0.00'} t flat (1.0t shear)
                </div>
              </div>
              <div className="bg-white border border-slate-200 rounded-lg p-3">
                <div className="text-[11px] text-slate-500 font-medium">Min Hole Web</div>
                <div
                  className={`text-xl font-mono font-bold tabular-nums mt-0.5 ${
                    baubleResult.webCheckOk ? 'text-emerald-700' : 'text-red-700'
                  }`}
                >
                  {fmtLen(baubleResult.minInterHoleWebMm, unit, 2)}
                </div>
                <div className="text-[11px] font-mono text-slate-500 mt-0.5">
                  Safe ≥ {fmtLen(baubleResult.minSafeWebMm, unit, 2)}
                </div>
              </div>
              <div className="bg-white border border-slate-200 rounded-lg p-3">
                <div className="text-[11px] text-slate-500 font-medium">Pierced Holes</div>
                <div className="text-xl font-mono font-bold tabular-nums text-slate-900 mt-0.5">
                  {baubleResult.totalHoleCount}
                </div>
                <div className="text-[11px] font-mono text-slate-500 mt-0.5">
                  {baubleResult.openAreaPct.toFixed(1)}% open area
                </div>
              </div>
              <div className="bg-white border border-slate-200 rounded-lg p-3">
                <div className="text-[11px] text-slate-500 font-medium">Bauble Weight</div>
                <div className="text-xl font-mono font-bold tabular-nums text-slate-900 mt-0.5">
                  {baubleResult.finishedMassGrams.toFixed(1)} g
                </div>
                <div className="text-[11px] font-mono text-slate-500 mt-0.5">
                  {baubleResult.punchTools.length} punch sizes
                </div>
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-lg p-4">
              <PunchedBaubleBlueprint input={baubleInput} result={baubleResult} unit={unit} />
            </div>

            {/* DRO / Rotary Table Coordinate Table */}
            <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
              <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                  DRO (X, Y) &amp; Polar Divider Hole Coordinates
                </h3>
                {baubleResult.holes.length > 10 && (
                  <button
                    type="button"
                    onClick={() => setShowAllCoords((v) => !v)}
                    className="text-xs font-medium text-blue-600 hover:underline cursor-pointer"
                  >
                    {showAllCoords
                      ? 'Show First 10'
                      : `Show All ${baubleResult.holes.length} Holes`}
                  </button>
                )}
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                    <tr>
                      <th className="px-3 py-2 text-left font-semibold">ID</th>
                      <th className="px-3 py-2 text-left font-semibold">Ring / Feature</th>
                      <th className="px-3 py-2 text-right font-semibold">Punch Ø</th>
                      <th className="px-3 py-2 text-right font-semibold">X ({unitLabel})</th>
                      <th className="px-3 py-2 text-right font-semibold">Y ({unitLabel})</th>
                      <th className="px-3 py-2 text-right font-semibold">Radius r</th>
                      <th className="px-3 py-2 text-right font-semibold">Angle θ</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-mono tabular-nums">
                    {(showAllCoords ? baubleResult.holes : baubleResult.holes.slice(0, 10)).map(
                      (h) => (
                        <tr key={h.id} className="hover:bg-slate-50/70">
                          <td className="px-3 py-1.5 font-semibold text-slate-900">{h.id}</td>
                          <td className="px-3 py-1.5 font-sans text-slate-600">{h.group}</td>
                          <td className="px-3 py-1.5 text-right text-slate-900">
                            {fmtLen(h.diameterMm, unit, 1)}
                          </td>
                          <td className="px-3 py-1.5 text-right text-slate-700">
                            {toDisplayLen(h.xMm, unit, 2).toFixed(unit === 'in' ? 3 : 2)}
                          </td>
                          <td className="px-3 py-1.5 text-right text-slate-700">
                            {toDisplayLen(h.yMm, unit, 2).toFixed(unit === 'in' ? 3 : 2)}
                          </td>
                          <td className="px-3 py-1.5 text-right text-slate-700">
                            {fmtLen(h.radiusMm, unit, 1)}
                          </td>
                          <td className="px-3 py-1.5 text-right text-slate-700">
                            {h.angleDeg.toFixed(1)}°
                          </td>
                        </tr>
                      )
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            <EquationsVerifierDrawer
              title="Pierced Bauble Punching & Web Audit Equations"
              subtitle="Exact flat vs. concave shear force, die bore clearance & pairwise web distance"
              equations={baubleResult.equations}
            />
          </div>
        </div>
      )}
    </div>
  );
};
