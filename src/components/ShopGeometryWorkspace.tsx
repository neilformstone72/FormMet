import React, { useMemo } from 'react';
import {
  AlertTriangle,
  Compass,
  Download,
  Plus,
  Printer,
  RotateCcw,
  Ruler,
  Trash2,
} from 'lucide-react';
import { UnitSystem } from '../types/engineering';
import {
  buildShopGeometryDxf,
  buildShopGeometrySheetHtml,
  calculateCircleCenter,
  calculateCompoundMitre,
  calculateDiagonalRule,
  calculateDividerPcd,
  calculateStringEllipse,
  calculateTrilateration,
  calculateTubeReverse,
  CircleCenterInput,
  CircleCenterResult,
  CompoundMitreInput,
  CompoundMitreResult,
  createDefaultCompoundMitreInput,
  DiagonalRuleInput,
  DiagonalRuleResult,
  DividerPcdInput,
  DividerPcdResult,
  ShopGeometryMode,
  StringEllipseInput,
  StringEllipseResult,
  TrilaterationInput,
  TrilaterationResult,
  TubeReverseInput,
  TubeReverseResult,
} from '../utils/shopGeometryMath';
import {
  buildCheckGaugeDxf,
  buildCheckGaugePrintHtml,
  buildCheckGaugeSvgMarkup,
  calculateShopCheckGauge,
  CHECK_GAUGE_PRESETS,
  CheckGaugePresetId,
  createDefaultCheckGaugeInput,
  ShopCheckGaugeInput,
} from '../utils/shopCheckGaugesMath';
import { EquationsVerifierDrawer } from './EquationsVerifierDrawer';

export interface ShopGeometryWorkspaceState {
  mode: ShopGeometryMode;
  circleInput: CircleCenterInput;
  trilatInput: TrilaterationInput;
  diagInput: DiagonalRuleInput;
  ellipseInput: StringEllipseInput;
  pcdInput: DividerPcdInput;
  tubeInput: TubeReverseInput;
  compoundInput?: CompoundMitreInput;
  checkGaugeInput?: ShopCheckGaugeInput;
}

interface ShopGeometryWorkspaceProps {
  unit: UnitSystem;
  onUnitChange: (unit: UnitSystem) => void;
  state: ShopGeometryWorkspaceState;
  onChange: (next: ShopGeometryWorkspaceState) => void;
  onReset: () => void;
}

const MODE_TABS: Array<{ id: ShopGeometryMode; label: string; shortDesc: string }> = [
  { id: 'circle-center', label: 'Circle & Arc Center', shortDesc: '3-Point, Chord-Sagitta & Thales Square' },
  { id: 'trilateration', label: '2-Pin Trilateration', shortDesc: 'Clone Irregular Bolt Patterns' },
  { id: 'diagonal-rule', label: 'Diagonal-Rule Spacing', shortDesc: 'Divide Any Width Into N Bays' },
  { id: 'string-ellipse', label: 'String Ellipse & Tube', shortDesc: '2-Pin Foci & Angled Pass-Through' },
  { id: 'divider-pcd', label: 'Divider PCD & Bisectors', shortDesc: 'Chord Step-Off & Odd-Stud Hubs' },
  { id: 'tube-reverse', label: 'Reverse-Engineer Bend', shortDesc: 'CLR & Cut Length from Apex Gap' },
  { id: 'compound-mitre', label: 'Compound Mitre & RHS', shortDesc: 'Splayed Frames & 3D Box-Section Cuts' },
  { id: 'check-gauges', label: '1:1 Shop Check Gauges', shortDesc: 'Fillet Radii, Tube OD & Sheet Combs' },
];

function downloadBlob(content: string, filename: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

function fmtL(mm: number, unit: UnitSystem, dec = 2): string {
  return unit === 'in' ? `${(mm / 25.4).toFixed(dec + 1)} in` : `${mm.toFixed(dec)} mm`;
}

function fmtCoord(mm: number, unit: UnitSystem): string {
  return unit === 'in' ? (mm / 25.4).toFixed(2) : Number(mm.toFixed(1)).toString();
}

function fmtRulerVal(mm: number, unit: UnitSystem): string {
  return unit === 'in'
    ? `${Number((mm / 25.4).toFixed(2))} in`
    : `${Number(mm.toFixed(1))} mm`;
}

function fmtRulerNum(mm: number, unit: UnitSystem): string {
  return unit === 'in'
    ? `${Number((mm / 25.4).toFixed(2))}"`
    : `${Number(mm.toFixed(1))}`;
}

// ============================================================================
// LIVE SVG GEOMETRIC CONSTRUCTIONS (6 DEDICATED TECHNICAL BLUEPRINTS)
// ============================================================================

const CircleCenterSvg: React.FC<{
  input: CircleCenterInput;
  res: CircleCenterResult;
  unit: UnitSystem;
}> = ({ input, res, unit }) => {
  // Left half: live solved circle / chord-sagitta; Right half: Thales 90° Framing-Square center trick
  const cx = 190;
  const cy = 128;
  const drawR = 80;

  let arcPath = '';
  let chordPts = { x1: cx - 64, y1: cy - 48, x2: cx + 64, y2: cy - 48, mx: cx, my: cy - 48, topY: cy - drawR };

  if (input.method === 'chord-sagitta' && res.valid && res.radiusMm > 0) {
    const thetaRad = Math.min(Math.PI * 1.85, (res.includedAngleDeg * Math.PI) / 180);
    const halfA = thetaRad / 2;
    const x1 = cx - drawR * Math.sin(halfA);
    const y1 = cy - drawR * Math.cos(halfA);
    const x2 = cx + drawR * Math.sin(halfA);
    const y2 = cy - drawR * Math.cos(halfA);
    const largeArc = thetaRad > Math.PI ? 1 : 0;
    arcPath = `M ${x1.toFixed(1)} ${y1.toFixed(1)} A ${drawR} ${drawR} 0 ${largeArc} 1 ${x2.toFixed(1)} ${y2.toFixed(1)}`;
    chordPts = { x1, y1, x2, y2, mx: cx, my: y1, topY: cy - drawR };
  }

  // 3-point view scaling
  let pts3Svg: Array<{ x: number; y: number; label: string }> = [];
  if (input.method === 'three-point' && res.valid && res.radiusMm > 0) {
    const scale = drawR / res.radiusMm;
    pts3Svg = [
      { x: cx + (input.x1 - res.centerXMm) * scale, y: cy - (input.y1 - res.centerYMm) * scale, label: 'P1' },
      { x: cx + (input.x2 - res.centerXMm) * scale, y: cy - (input.y2 - res.centerYMm) * scale, label: 'P2' },
      { x: cx + (input.x3 - res.centerXMm) * scale, y: cy - (input.y3 - res.centerYMm) * scale, label: 'P3' },
    ];
  }

  return (
    <svg viewBox="0 0 740 245" className="w-full h-auto block" role="img" aria-label="Circle center and Thales framing square geometry construction">
      <defs>
        <pattern id="sgGrid1" width="20" height="20" patternUnits="userSpaceOnUse">
          <path d="M 20 0 L 0 0 0 20" fill="none" stroke="#f1f5f9" strokeWidth="1" />
        </pattern>
      </defs>
      <rect width="740" height="245" fill="url(#sgGrid1)" />
      <line x1="390" y1="14" x2="390" y2="230" stroke="#e2e8f0" strokeWidth="1" strokeDasharray="4 4" />

      {/* Left: Solved Circle Construction */}
      <text x="190" y="22" textAnchor="middle" fontSize="11" fontWeight="600" fill="#0f172a">
        {input.method === 'chord-sagitta'
          ? 'Exact Chord & Sagitta Arc Recovery'
          : 'Exact 3-Point Circumcircle & Bisectors'}
      </text>

      {res.valid ? (
        <>
          <circle cx={cx} cy={cy} r={drawR} fill="#eff6ff" fillOpacity="0.45" stroke="#94a3b8" strokeWidth="1.2" strokeDasharray="4 3" />
          {input.method === 'chord-sagitta' ? (
            <>
              <path d={arcPath} fill="none" stroke="#2563eb" strokeWidth="2.8" />
              {/* Straightedge chord */}
              <line x1={chordPts.x1} y1={chordPts.y1} x2={chordPts.x2} y2={chordPts.y2} stroke="#0f172a" strokeWidth="1.8" />
              {/* Sagitta vertical rise */}
              <line x1={chordPts.mx} y1={chordPts.my} x2={chordPts.mx} y2={chordPts.topY} stroke="#dc2626" strokeWidth="2.2" />
              {/* Radius line to edge */}
              <line x1={cx} y1={cy} x2={chordPts.x2} y2={chordPts.y2} stroke="#2563eb" strokeWidth="1.2" strokeDasharray="3 2" />
              <text x={chordPts.mx + 6} y={(chordPts.my + chordPts.topY) / 2 + 3} fontSize="9.5" fontFamily="monospace" fontWeight="700" fill="#dc2626">
                s={fmtL(input.sagittaMm, unit, 1)}
              </text>
              <text
                x={cx}
                y={chordPts.my > cy - 16 ? chordPts.my - 6 : chordPts.my + 13}
                textAnchor="middle"
                fontSize="9.5"
                fontFamily="monospace"
                fill="#0f172a"
              >
                Chord c = {fmtL(input.chordMm, unit, 1)}
              </text>
            </>
          ) : (
            <>
              <polygon
                points={pts3Svg.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ')}
                fill="none"
                stroke="#0f172a"
                strokeWidth="1.4"
              />
              {/* Perpendicular bisector rays from midpoints to center */}
              <line x1={(pts3Svg[0].x + pts3Svg[1].x) / 2} y1={(pts3Svg[0].y + pts3Svg[1].y) / 2} x2={cx} y2={cy} stroke="#059669" strokeWidth="1.3" strokeDasharray="3 2" />
              <line x1={(pts3Svg[1].x + pts3Svg[2].x) / 2} y1={(pts3Svg[1].y + pts3Svg[2].y) / 2} x2={cx} y2={cy} stroke="#059669" strokeWidth="1.3" strokeDasharray="3 2" />
              {pts3Svg.map((p) => (
                <g key={p.label}>
                  <circle cx={p.x} cy={p.y} r="4" fill="#2563eb" stroke="#fff" strokeWidth="1.2" />
                  <text x={p.x + 7} y={p.y - 5} fontSize="9.5" fontFamily="monospace" fontWeight="700" fill="#1d4ed8">
                    {p.label}
                  </text>
                </g>
              ))}
            </>
          )}
          <circle cx={cx} cy={cy} r="3.5" fill="#dc2626" />
          <text x={cx} y={228} textAnchor="middle" fontSize="10" fontFamily="monospace" fontWeight="700" fill="#0f172a">
            R = {fmtL(res.radiusMm, unit, 1)} (Ø{fmtL(res.diameterMm, unit, 1)})
          </text>
        </>
      ) : (
        <text x={cx} y={cy} textAnchor="middle" fontSize="11" fill="#dc2626">
          Points are collinear — adjust coordinates
        </text>
      )}

      {/* Right: Thales' Theorem Framing-Square Zero-Math Center Finder */}
      <text x="565" y="22" textAnchor="middle" fontSize="11" fontWeight="600" fill="#0f172a">
        Bonus Trick: Thales&apos; 90° Square Center Finder
      </text>
      <circle cx="565" cy="122" r="68" fill="#f8fafc" stroke="#0f172a" strokeWidth="1.6" />
      {/* Square 1 at top-left touching circle */}
      <polyline points="517,74 517,170 613,170" fill="none" stroke="#2563eb" strokeWidth="2" />
      <rect x="517" y="160" width="10" height="10" fill="none" stroke="#2563eb" strokeWidth="1.2" />
      {/* Diameter 1 across square legs */}
      <line x1="517" y1="74" x2="613" y2="170" stroke="#059669" strokeWidth="1.8" strokeDasharray="4 2" />
      {/* Second rotated diameter */}
      <line x1="613" y1="74" x2="517" y2="170" stroke="#059669" strokeWidth="1.5" strokeDasharray="4 2" opacity="0.65" />
      <circle cx="565" cy="122" r="4" fill="#dc2626" />
      <text x="565" y="210" textAnchor="middle" fontSize="9.5" fontFamily="monospace" fill="#334155">
        Put 90° corner on rim → line between leg crossings = exact diameter.
      </text>
      <text x="565" y="224" textAnchor="middle" fontSize="9.5" fontFamily="monospace" fontWeight="700" fill="#047857">
        Rotate square &amp; scribe twice → intersection is EXACT center!
      </text>
    </svg>
  );
};

const TrilaterationSvg: React.FC<{
  res: TrilaterationResult;
  unit: UnitSystem;
}> = ({ res, unit }) => {
  const validHoles = res.solvedHoles.filter((h) => h.valid);
  const allX = [0, res.baselineABMm, ...validHoles.map((h) => h.xMm)];
  const allY = [0, 0, ...validHoles.map((h) => h.yMm)];
  const minX = Math.min(...allX) - 20;
  const maxX = Math.max(...allX) + 20;
  const minY = Math.min(...allY) - 20;
  const maxY = Math.max(...allY) + 20;
  const spanX = Math.max(40, maxX - minX);
  const spanY = Math.max(40, maxY - minY);
  const scale = Math.min(620 / spanX, 175 / spanY);
  const toX = (x: number) => 370 + (x - (minX + maxX) / 2) * scale;
  const toY = (y: number) => 126 - (y - (minY + maxY) / 2) * scale;

  const ax = toX(0);
  const ay = toY(0);
  const bx = toX(res.baselineABMm);
  const by = toY(0);
  const first = validHoles[0];

  return (
    <svg viewBox="0 0 740 245" className="w-full h-auto block" role="img" aria-label="2-Pin trilateration hole pattern blueprint">
      <defs>
        <pattern id="sgGrid2" width="20" height="20" patternUnits="userSpaceOnUse">
          <path d="M 20 0 L 0 0 0 20" fill="none" stroke="#f1f5f9" strokeWidth="1" />
        </pattern>
      </defs>
      <rect width="740" height="245" fill="url(#sgGrid2)" />
      <text x="370" y="20" textAnchor="middle" fontSize="11" fontWeight="600" fill="#0f172a">
        2-Pin Trilateration Pattern — Intersecting Compass Arcs from Datum A &amp; Datum B
      </text>

      {/* Baseline A-B */}
      <line x1={ax} y1={ay} x2={bx} y2={by} stroke="#0f172a" strokeWidth="2" />
      <text x={(ax + bx) / 2} y={ay + 15} textAnchor="middle" fontSize="9.5" fontFamily="monospace" fontWeight="700" fill="#0f172a">
        Baseline A→B = {fmtL(res.baselineABMm, unit, 1)}
      </text>

      {/* Show dashed intersecting circles for Hole 1 so construction is visually self-evident */}
      {first && (
        <>
          <circle cx={ax} cy={ay} r={first.distFromAMm * scale} fill="none" stroke="#3b82f6" strokeWidth="1" strokeDasharray="4 3" opacity="0.55" />
          <circle cx={bx} cy={by} r={first.distFromBMm * scale} fill="none" stroke="#059669" strokeWidth="1" strokeDasharray="4 3" opacity="0.55" />
          <line x1={ax} y1={ay} x2={toX(first.xMm)} y2={toY(first.yMm)} stroke="#2563eb" strokeWidth="1.2" strokeDasharray="3 2" />
          <line x1={bx} y1={by} x2={toX(first.xMm)} y2={toY(first.yMm)} stroke="#059669" strokeWidth="1.2" strokeDasharray="3 2" />
        </>
      )}

      {/* Datum pins A & B */}
      <circle cx={ax} cy={ay} r="6" fill="#dc2626" stroke="#fff" strokeWidth="1.5" />
      <text x={ax - 12} y={ay + 4} textAnchor="end" fontSize="10" fontFamily="monospace" fontWeight="700" fill="#dc2626">
        A (0,0)
      </text>
      <circle cx={bx} cy={by} r="6" fill="#dc2626" stroke="#fff" strokeWidth="1.5" />
      <text x={bx + 12} y={by + 4} textAnchor="start" fontSize="10" fontFamily="monospace" fontWeight="700" fill="#dc2626">
        B ({fmtCoord(res.baselineABMm, unit)}, 0)
      </text>

      {/* Solved holes */}
      {validHoles.map((h, i) => {
        const hx = toX(h.xMm);
        const hy = toY(h.yMm);
        return (
          <g key={h.id}>
            <circle cx={hx} cy={hy} r={Math.max(4, Math.min(11, (h.holeDiaMm / 2) * scale))} fill="#dbeafe" stroke="#1d4ed8" strokeWidth="1.8" />
            <circle cx={hx} cy={hy} r="1.8" fill="#1d4ed8" />
            <text x={hx + 9} y={hy - 4} fontSize="9" fontFamily="monospace" fontWeight="700" fill="#0f172a">
              #{i + 1} ({fmtCoord(h.xMm, unit)}, {fmtCoord(h.yMm, unit)})
            </text>
          </g>
        );
      })}
    </svg>
  );
};

const DiagonalRuleSvg: React.FC<{
  input: DiagonalRuleInput;
  res: DiagonalRuleResult;
  unit: UnitSystem;
}> = ({ input, res, unit }) => {
  const leftX = 95;
  const rightX = 645;
  const panelW = rightX - leftX;
  const scale = panelW / Math.max(20, input.totalWidthMm);
  const netLeftX = leftX + input.edgeMarginMm * scale;
  const netRightX = rightX - input.edgeMarginMm * scale;
  const topY = 48;
  const botY = 196;
  const rulerY0 = 172;
  const rulerY1 = Math.max(62, rulerY0 - Math.min(108, res.longitudinalRunMm * scale * 0.6));

  return (
    <svg viewBox="0 0 740 245" className="w-full h-auto block" role="img" aria-label="Diagonal rule equal spacing projection diagram">
      <defs>
        <pattern id="sgGrid3" width="20" height="20" patternUnits="userSpaceOnUse">
          <path d="M 20 0 L 0 0 0 20" fill="none" stroke="#f1f5f9" strokeWidth="1" />
        </pattern>
      </defs>
      <rect width="740" height="245" fill="url(#sgGrid3)" />
      <text x="370" y="22" textAnchor="middle" fontSize="11" fontWeight="600" fill="#0f172a">
        Diagonal-Rule Trick: Angle {fmtRulerVal(res.diagonalRulerLengthMm, unit)} Across {fmtL(res.netSpanMm, unit, 1)} Span &amp; Tick Every {fmtRulerVal(res.chosenTickStepMm, unit)}
      </text>

      {/* Sheet metal panel outline */}
      <rect x={leftX} y={topY} width={panelW} height={botY - topY} fill="#f8fafc" stroke="#334155" strokeWidth="1.6" />

      {/* Margin datum lines */}
      {input.edgeMarginMm > 0 && (
        <>
          <line x1={netLeftX} y1={topY} x2={netLeftX} y2={botY} stroke="#94a3b8" strokeWidth="1.2" strokeDasharray="4 3" />
          <line x1={netRightX} y1={topY} x2={netRightX} y2={botY} stroke="#94a3b8" strokeWidth="1.2" strokeDasharray="4 3" />
        </>
      )}

      {/* Angled steel ruler body */}
      <line x1={netLeftX} y1={rulerY0} x2={netRightX} y2={rulerY1} stroke="#f59e0b" strokeWidth="10" strokeLinecap="butt" opacity="0.32" />
      <line x1={netLeftX} y1={rulerY0} x2={netRightX} y2={rulerY1} stroke="#b45309" strokeWidth="2.2" />

      {/* Equal projection lines & ruler ticks */}
      {res.markPositionsMm.map((xMm, k) => {
        const frac = k / Math.max(1, res.markPositionsMm.length - 1);
        const px = netLeftX + frac * (netRightX - netLeftX);
        const py = rulerY0 + frac * (rulerY1 - rulerY0);
        return (
          <g key={k}>
            <line x1={px} y1={py} x2={px} y2={botY} stroke="#2563eb" strokeWidth="1.2" strokeDasharray="3 2" />
            <circle cx={px} cy={py} r="3.2" fill="#dc2626" />
            <circle cx={px} cy={botY} r="3" fill="#2563eb" />
            {res.markPositionsMm.length <= 12 && (
              <text x={px} y={py - 8} textAnchor="middle" fontSize="8.5" fontFamily="monospace" fontWeight="700" fill="#92400e">
                {fmtRulerNum(res.rulerTickMarksMm[k], unit)}
              </text>
            )}
          </g>
        );
      })}

      <text x="370" y="220" textAnchor="middle" fontSize="10" fontFamily="monospace" fontWeight="700" fill="#1d4ed8">
        Exact Equal Pitch = {fmtL(res.exactBayPitchMm, unit, 2)} ({input.bayCount} bays · Ruler Angle {res.rulerAngleDeg}°)
      </text>
    </svg>
  );
};

const StringEllipseSvg: React.FC<{
  res: StringEllipseResult;
  unit: UnitSystem;
}> = ({ res, unit }) => {
  const cx = 370;
  const cy = 124;
  const scale = Math.min(240 / Math.max(10, res.semiMajorAMm), 76 / Math.max(10, res.semiMinorBMm));
  const rx = res.semiMajorAMm * scale;
  const ry = res.semiMinorBMm * scale;
  const fx = res.focalOffsetCMm * scale;
  // Example scriber point at 52° on the ellipse
  const px = cx + rx * Math.cos(0.9);
  const py = cy - ry * Math.sin(0.9);

  return (
    <svg viewBox="0 0 740 245" className="w-full h-auto block" role="img" aria-label="Two-pin string ellipse construction diagram">
      <defs>
        <pattern id="sgGrid4" width="20" height="20" patternUnits="userSpaceOnUse">
          <path d="M 20 0 L 0 0 0 20" fill="none" stroke="#f1f5f9" strokeWidth="1" />
        </pattern>
      </defs>
      <rect width="740" height="245" fill="url(#sgGrid4)" />
      <text x="370" y="20" textAnchor="middle" fontSize="11" fontWeight="600" fill="#0f172a">
        Two-Pin Wire-Loop Ellipse Construction (PF₁ + PF₂ = 2a)
      </text>

      {/* Axes */}
      <line x1={cx - rx - 30} y1={cy} x2={cx + rx + 30} y2={cy} stroke="#94a3b8" strokeWidth="1" strokeDasharray="5 3" />
      <line x1={cx} y1={cy - ry - 20} x2={cx} y2={cy + ry + 20} stroke="#94a3b8" strokeWidth="1" strokeDasharray="5 3" />

      {/* Ellipse */}
      <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill="#eff6ff" fillOpacity="0.45" stroke="#2563eb" strokeWidth="2.5" />

      {/* Taut closed wire loop around F1, F2, and scriber P */}
      <polygon
        points={`${cx - fx},${cy} ${cx + fx},${cy} ${px.toFixed(1)},${py.toFixed(1)}`}
        fill="#fef3c7"
        fillOpacity="0.35"
        stroke="#d97706"
        strokeWidth="2"
      />

      {/* Focal pins */}
      <circle cx={cx - fx} cy={cy} r="5" fill="#dc2626" stroke="#fff" strokeWidth="1.4" />
      <circle cx={cx + fx} cy={cy} r="5" fill="#dc2626" stroke="#fff" strokeWidth="1.4" />
      <text x={cx - fx} y={cy + 16} textAnchor="middle" fontSize="9.5" fontFamily="monospace" fontWeight="700" fill="#dc2626">
        Pin F₁ (−{fmtL(res.focalOffsetCMm, unit, 1)})
      </text>
      <text x={cx + fx} y={cy + 16} textAnchor="middle" fontSize="9.5" fontFamily="monospace" fontWeight="700" fill="#dc2626">
        Pin F₂ (+{fmtL(res.focalOffsetCMm, unit, 1)})
      </text>

      {/* Scriber point */}
      <circle cx={px} cy={py} r="4" fill="#0f172a" />
      <text x={px + 8} y={py - 6} fontSize="9.5" fontFamily="monospace" fontWeight="700" fill="#92400e">
        Scriber (Closed Loop = {fmtL(res.closedLoopLengthMm, unit, 1)})
      </text>

      <text x="370" y="226" textAnchor="middle" fontSize="10" fontFamily="monospace" fontWeight="700" fill="#1d4ed8">
        Cutout: {fmtL(res.majorAxisMm, unit, 1)} Major × {fmtL(res.minorAxisMm, unit, 1)} Minor · Pin Span 2c = {fmtL(res.pinToPinSpacingMm, unit, 1)}
      </text>
    </svg>
  );
};

const DividerPcdSvg: React.FC<{
  input: DividerPcdInput;
  res: DividerPcdResult;
  unit: UnitSystem;
}> = ({ input, res, unit }) => {
  const cx = 195;
  const cy = 126;
  const drawR = 76;
  const scale = drawR / Math.max(5, input.pcdMm / 2);

  const pts = res.holes.map((h) => ({
    ...h,
    sx: cx + h.xMm * scale,
    sy: cy - h.yMm * scale,
  }));

  const p0 = pts[0];
  const p1 = pts[1];
  const pMax = pts[res.maxSpanSkipCount];

  return (
    <svg viewBox="0 0 740 245" className="w-full h-auto block" role="img" aria-label="Divider bolt circle chord step-off and compass bisector diagram">
      <defs>
        <pattern id="sgGrid5" width="20" height="20" patternUnits="userSpaceOnUse">
          <path d="M 20 0 L 0 0 0 20" fill="none" stroke="#f1f5f9" strokeWidth="1" />
        </pattern>
      </defs>
      <rect width="740" height="245" fill="url(#sgGrid5)" />
      <line x1="390" y1="14" x2="390" y2="230" stroke="#e2e8f0" strokeWidth="1" strokeDasharray="4 4" />

      {/* Left: PCD Divider Step-Off */}
      <text x="195" y="22" textAnchor="middle" fontSize="11" fontWeight="600" fill="#0f172a">
        Divider Chord Step-Off ({input.holeCount} × Ø{fmtL(input.pcdMm, unit, 1)})
      </text>
      <circle cx={cx} cy={cy} r={drawR} fill="none" stroke="#64748b" strokeWidth="1.4" strokeDasharray="5 3" />
      <circle cx={cx} cy={cy} r="2.5" fill="#0f172a" />

      {/* Adjacent chord step C1 */}
      {p0 && p1 && (
        <line x1={p0.sx} y1={p0.sy} x2={p1.sx} y2={p1.sy} stroke="#2563eb" strokeWidth="2.4" />
      )}
      {/* Max cross-check chord (star chord for odd hubs) */}
      {p0 && pMax && (
        <line x1={p0.sx} y1={p0.sy} x2={pMax.sx} y2={pMax.sy} stroke="#059669" strokeWidth="1.6" strokeDasharray="4 2" />
      )}

      {pts.map((p) => (
        <g key={p.index}>
          <circle cx={p.sx} cy={p.sy} r="5.5" fill="#dbeafe" stroke="#1d4ed8" strokeWidth="1.6" />
          <text x={p.sx + (p.sx >= cx ? 9 : -9)} y={p.sy + 3} textAnchor={p.sx >= cx ? 'start' : 'end'} fontSize="8.5" fontFamily="monospace" fontWeight="700" fill="#0f172a">
            #{p.index}
          </text>
        </g>
      ))}
      <text x="195" y="224" textAnchor="middle" fontSize="9.5" fontFamily="monospace" fontWeight="700" fill="#1d4ed8">
        Step C₁ = {fmtL(res.adjacentChordMm, unit, 2)} · Max Check = {fmtL(res.maxSpanChordMm, unit, 2)}
      </text>

      {/* Right: Compass Perpendicular & Angle Bisector Ref */}
      <text x="565" y="22" textAnchor="middle" fontSize="11" fontWeight="600" fill="#0f172a">
        Zero-Protractor Compass Perpendicular Bisector
      </text>
      <line x1="465" y1="126" x2="665" y2="126" stroke="#0f172a" strokeWidth="2" />
      {/* Intersecting arcs from A and B with radius > AB/2 */}
      <path d="M 548 56 A 115 115 0 0 1 548 196" fill="none" stroke="#3b82f6" strokeWidth="1.4" strokeDasharray="4 3" />
      <path d="M 582 56 A 115 115 0 0 0 582 196" fill="none" stroke="#3b82f6" strokeWidth="1.4" strokeDasharray="4 3" />
      <line x1="565" y1="48" x2="565" y2="202" stroke="#059669" strokeWidth="2" />
      <rect x="565" y="116" width="10" height="10" fill="none" stroke="#059669" strokeWidth="1.2" />
      <circle cx="465" cy="126" r="4" fill="#dc2626" />
      <circle cx="665" cy="126" r="4" fill="#dc2626" />
      <text x="565" y="224" textAnchor="middle" fontSize="9.5" fontFamily="monospace" fill="#334155">
        Same divider radius (&gt;½ AB) from both ends → exact 90° bisector
      </text>
    </svg>
  );
};

const TubeReverseSvg: React.FC<{
  input: TubeReverseInput;
  res: TubeReverseResult;
  unit: UnitSystem;
}> = ({ input, res, unit }) => {
  const thetaRad = (input.bendAngleDeg * Math.PI) / 180;
  const halfRad = thetaRad / 2;
  const cosHalf = Math.max(0.18, Math.cos(halfRad));
  // Auto-scale bend radius so true tangent straightedge apex V_out ALWAYS fits inside viewBox without clamping
  const cx = 370;
  const cy = 200;
  const halfOdToClr = Math.max(
    0.14,
    Math.min(0.34, input.tubeOdMm / 2 / Math.max(15, res.centerlineRadiusMm || 76))
  );
  const maxApexHeight = 162; // keeps apexY >= 38 inside 245px frame
  const drawRcl = Math.min(
    76,
    (maxApexHeight * cosHalf) / (1 + halfOdToClr),
    94 / (1 + halfOdToClr)
  );
  const tubeHalfPx = Math.max(6, drawRcl * halfOdToClr);
  const rOut = drawRcl + tubeHalfPx;
  const rIn = Math.max(8, drawRcl - tubeHalfPx);

  // Tangent angles symmetrical about top (-PI/2)
  const a1 = -Math.PI / 2 - halfRad;
  const a2 = -Math.PI / 2 + halfRad;

  // Exact unclamped outer apex V_out straight above center
  const apexDist = rOut / cosHalf;
  const apexY = cy - apexDist;
  const crownY = cy - rOut;

  // Tangent points on outer & inner radii
  const ox1 = cx + rOut * Math.cos(a1);
  const oy1 = cy + rOut * Math.sin(a1);
  const ox2 = cx + rOut * Math.cos(a2);
  const oy2 = cy + rOut * Math.sin(a2);

  // Straightedge extension lines past tangent points (scaled proportionally to fit frame)
  const extLen = Math.min(76, Math.max(36, drawRcl * 0.95));
  // Direction along leg 1 away from apex (tangent at a1 pointing down-left)
  const dx1 = Math.sin(a1);
  const dy1 = -Math.cos(a1);
  const dx2 = -Math.sin(a2);
  const dy2 = Math.cos(a2);

  return (
    <svg viewBox="0 0 740 245" className="w-full h-auto block" role="img" aria-label="Reverse-engineering tube bend CLR from straightedge apex gap">
      <defs>
        <pattern id="sgGrid6" width="20" height="20" patternUnits="userSpaceOnUse">
          <path d="M 20 0 L 0 0 0 20" fill="none" stroke="#f1f5f9" strokeWidth="1" />
        </pattern>
      </defs>
      <rect width="740" height="245" fill="url(#sgGrid6)" />
      <text x="370" y="20" textAnchor="middle" fontSize="11" fontWeight="600" fill="#0f172a">
        Two-Straightedge Outer Apex Measurement → Exact CLR &amp; Cut Length
      </text>

      {/* Tube outer & inner bend arc */}
      <path
        d={`M ${ox1.toFixed(1)} ${oy1.toFixed(1)} A ${rOut} ${rOut} 0 0 1 ${ox2.toFixed(1)} ${oy2.toFixed(1)}`}
        fill="none"
        stroke="#0f172a"
        strokeWidth="2.2"
      />
      <path
        d={`M ${(cx + rIn * Math.cos(a1)).toFixed(1)} ${(cy + rIn * Math.sin(a1)).toFixed(1)} A ${rIn} ${rIn} 0 0 1 ${(cx + rIn * Math.cos(a2)).toFixed(1)} ${(cy + rIn * Math.sin(a2)).toFixed(1)}`}
        fill="none"
        stroke="#0f172a"
        strokeWidth="2.2"
      />
      {/* Centerline arc */}
      <path
        d={`M ${(cx + drawRcl * Math.cos(a1)).toFixed(1)} ${(cy + drawRcl * Math.sin(a1)).toFixed(1)} A ${drawRcl} ${drawRcl} 0 0 1 ${(cx + drawRcl * Math.cos(a2)).toFixed(1)} ${(cy + drawRcl * Math.sin(a2)).toFixed(1)}`}
        fill="none"
        stroke="#2563eb"
        strokeWidth="1.6"
        strokeDasharray="5 3"
      />

      {/* Two straightedges meeting at sharp outer apex V_out */}
      <line x1={cx} y1={apexY} x2={ox1 + dx1 * extLen} y2={oy1 + dy1 * extLen} stroke="#f59e0b" strokeWidth="2.4" />
      <line x1={cx} y1={apexY} x2={ox2 + dx2 * extLen} y2={oy2 + dy2 * extLen} stroke="#f59e0b" strokeWidth="2.4" />

      {/* Measured gap g_apex from V_out straight down to outer bend crown */}
      <line x1={cx} y1={apexY} x2={cx} y2={crownY} stroke="#dc2626" strokeWidth="2.8" />
      <circle cx={cx} cy={apexY} r="3.5" fill="#dc2626" />
      <circle cx={cx} cy={crownY} r="3.5" fill="#dc2626" />
      <text x={cx + 10} y={(apexY + crownY) / 2 + 4} fontSize="10" fontFamily="monospace" fontWeight="700" fill="#dc2626">
        g_apex = {fmtL(input.outerApexGapMm, unit, 1)}
      </text>

      {/* Tangent points */}
      <circle cx={ox1} cy={oy1} r="3.5" fill="#2563eb" />
      <circle cx={ox2} cy={oy2} r="3.5" fill="#2563eb" />

      <text x="370" y="226" textAnchor="middle" fontSize="10" fontFamily="monospace" fontWeight="700" fill="#1d4ed8">
        CLR = {fmtL(res.centerlineRadiusMm, unit, 2)} ({res.clrRatioD}×D) · Bend Arc = {fmtL(res.bendArcLengthMm, unit, 1)} · Total Cut = {fmtL(res.totalCutLengthMm, unit, 1)}
      </text>
    </svg>
  );
};

const CompoundMitreSvg: React.FC<{
  input: CompoundMitreInput;
  res: CompoundMitreResult;
  unit: UnitSystem;
}> = ({ input, res, unit }) => {
  if (input.subMode === 'splayed-frame') {
    const betaRad = (input.wallSlopeFromHorizDeg * Math.PI) / 180;
    const mRad = (res.sawMiterAngleDeg * Math.PI) / 180;
    const bRad = (res.sawBevelTiltDeg * Math.PI) / 180;

    // Left: Side wall slope beta from horizontal; Right: Saw table miter M + blade bevel B
    const wallLen = 110;
    const x0 = 95;
    const y0 = 185;
    const x1 = x0 + wallLen * Math.cos(betaRad);
    const y1 = y0 - wallLen * Math.sin(betaRad);

    // Saw miter bar on right panel
    const sx = 540;
    const sy = 155;
    const barL = 78;
    const cutX1 = sx - barL * Math.sin(mRad);
    const cutY1 = sy - barL * Math.cos(mRad);
    const cutX2 = sx + barL * Math.sin(mRad);
    const cutY2 = sy + barL * Math.cos(mRad);

    // Blade bevel indicator in middle
    const bx = 355;
    const by = 180;
    const bladeL = 95;
    const bTopX = bx + bladeL * Math.sin(bRad);
    const bTopY = by - bladeL * Math.cos(bRad);

    return (
      <svg
        viewBox="0 0 740 245"
        className="w-full h-auto block"
        role="img"
        aria-label="Compound mitre splayed frame saw miter and bevel tilt diagram"
      >
        <rect width="740" height="245" fill="#f8fafc" />
        <line x1="250" y1="16" x2="250" y2="225" stroke="#e2e8f0" strokeDasharray="4 4" />
        <line x1="455" y1="16" x2="455" y2="225" stroke="#e2e8f0" strokeDasharray="4 4" />

        {/* Panel 1: Wall Slope beta */}
        <text x="125" y="24" textAnchor="middle" fontSize="11" fontWeight="700" fill="#0f172a">
          1. Wall Slope β (from Horizontal)
        </text>
        <line x1="45" y1={y0} x2="220" y2={y0} stroke="#64748b" strokeWidth="1.5" />
        <line x1={x0} y1={y0} x2={x1} y2={y1} stroke="#2563eb" strokeWidth="6" strokeLinecap="round" />
        <text x="125" y="212" textAnchor="middle" fontSize="10" fontFamily="monospace" fill="#1e40af" fontWeight="700">
          β = {input.wallSlopeFromHorizDeg.toFixed(1)}° · Plan Φ = {input.planCornerAngleDeg.toFixed(1)}°
        </text>

        {/* Panel 2: Blade Bevel Tilt B */}
        <text x="352" y="24" textAnchor="middle" fontSize="11" fontWeight="700" fill="#0f172a">
          2. Blade Bevel Tilt B
        </text>
        <line x1="285" y1={by} x2="425" y2={by} stroke="#334155" strokeWidth="2.5" />
        <line x1={bx} y1={by} x2={bx} y2={by - 105} stroke="#94a3b8" strokeDasharray="3 3" strokeWidth="1.2" />
        <line x1={bx} y1={by} x2={bTopX} y2={bTopY} stroke="#dc2626" strokeWidth="3.2" />
        <text x="352" y="212" textAnchor="middle" fontSize="10" fontFamily="monospace" fill="#b91c1c" fontWeight="700">
          Bevel B = {res.sawBevelTiltDeg.toFixed(2)}° · Dihedral Ψ = {res.dihedralAngleDeg.toFixed(1)}°
        </text>

        {/* Panel 3: Saw Table Miter Swing M */}
        <text x="595" y="24" textAnchor="middle" fontSize="11" fontWeight="700" fill="#0f172a">
          3. Saw Vise / Table Miter M
        </text>
        <rect x="485" y={sy - 18} width="220" height="36" fill="#dbeafe" stroke="#2563eb" strokeWidth="1.5" />
        <line x1={sx} y1={sy - 68} x2={sx} y2={sy + 52} stroke="#94a3b8" strokeDasharray="3 3" strokeWidth="1.1" />
        <line x1={cutX1} y1={cutY1} x2={cutX2} y2={cutY2} stroke="#059669" strokeWidth="2.8" />
        <text x="595" y="212" textAnchor="middle" fontSize="10" fontFamily="monospace" fill="#047857" fontWeight="700">
          Miter M = {res.sawMiterAngleDeg.toFixed(2)}° (Scale: {res.sawProtractorReadingDeg.toFixed(1)}°)
        </text>
      </svg>
    );
  }

  // Sub-mode B: 4-Face Unwrapped RHS Wraparound Cut Template
  const pts = res.wrapProfilePoints;
  const perim = Math.max(1, res.perimeterMm);
  const maxS = Math.max(10, res.totalAxialCutEnvelopeMm);
  const padL = 52;
  const padR = 30;
  const drawW = 740 - padL - padR;
  const baseY = 192;
  const topSpace = 128;
  const marginY = 28;
  const scaleX = drawW / perim;
  const scaleY = (topSpace - marginY) / maxS;

  const toX = (u: number) => padL + u * scaleX;
  const toY = (s: number) => baseY - marginY - s * scaleY;

  const polyStr = [
    `${toX(0).toFixed(1)},${baseY}`,
    ...pts.map((p) => `${toX(p.uMm).toFixed(1)},${toY(p.sMm).toFixed(1)}`),
    `${toX(perim).toFixed(1)},${baseY}`,
  ].join(' ');

  const faceLabels = [
    { label: `TOP (W=${fmtL(input.rhsWidthMm, unit, 0)})`, uMid: input.rhsWidthMm / 2 },
    { label: `RIGHT (H=${fmtL(input.rhsHeightMm, unit, 0)})`, uMid: input.rhsWidthMm + input.rhsHeightMm / 2 },
    { label: `BOTTOM (W)`, uMid: input.rhsWidthMm + input.rhsHeightMm + input.rhsWidthMm / 2 },
    { label: `LEFT (H)`, uMid: 2 * input.rhsWidthMm + 1.5 * input.rhsHeightMm },
  ];

  return (
    <svg
      viewBox="0 0 740 245"
      className="w-full h-auto block"
      role="img"
      aria-label="4-face unwrapped rectangular hollow section compound cut wrap template"
    >
      <rect width="740" height="245" fill="#f8fafc" />
      <text x="370" y="20" textAnchor="middle" fontSize="11" fontWeight="700" fill="#0f172a">
        4-Face Unwrapped RHS Cut Template — Scribe Around Tube Corners (Perimeter {fmtL(perim, unit, 1)})
      </text>

      {/* Filled tube wrap body */}
      <polygon points={polyStr} fill="#eff6ff" stroke="#2563eb" strokeWidth="2.2" />

      {/* Corner fold lines & setback callouts */}
      {pts.map((p, idx) => {
        const x = toX(p.uMm);
        const y = toY(p.sMm);
        return (
          <g key={idx}>
            {idx > 0 && idx < pts.length - 1 && (
              <line x1={x} y1={baseY} x2={x} y2={y} stroke="#64748b" strokeWidth="1.2" strokeDasharray="4 3" />
            )}
            <circle cx={x} cy={y} r="3.5" fill="#dc2626" />
            <text
              x={x}
              y={Math.max(36, y - 8)}
              textAnchor="middle"
              fontSize="9.5"
              fontFamily="monospace"
              fontWeight="700"
              fill="#b91c1c"
            >
              +{fmtL(p.sMm, unit, 1)}
            </text>
            <text x={x} y={baseY + 14} textAnchor="middle" fontSize="9" fontFamily="monospace" fill="#475569">
              {p.cornerLabel}
            </text>
          </g>
        );
      })}

      {/* Face labels */}
      {faceLabels.map((f, i) => (
        <text
          key={i}
          x={toX(f.uMid)}
          y={baseY - 9}
          textAnchor="middle"
          fontSize="9.5"
          fontWeight="600"
          fill="#1e3a8a"
        >
          {f.label}
        </text>
      ))}

      {/* Square datum baseline */}
      <line x1={padL} y1={baseY} x2={padL + drawW} y2={baseY} stroke="#0f172a" strokeWidth="1.8" />
      <text x="370" y="232" textAnchor="middle" fontSize="10" fontFamily="monospace" fontWeight="700" fill="#047857">
        Saw Miter = {res.sawMiterAngleDeg.toFixed(2)}° · Blade Bevel = {res.sawBevelTiltDeg.toFixed(2)}° · Side Scribe = {res.sideFaceCutAngleDeg.toFixed(1)}°
      </text>
    </svg>
  );
};

// ============================================================================
// MAIN WORKSPACE COMPONENT
// ============================================================================

export const ShopGeometryWorkspace: React.FC<ShopGeometryWorkspaceProps> = ({
  unit,
  onUnitChange,
  state,
  onChange,
  onReset,
}) => {
  const { mode, circleInput, trilatInput, diagInput, ellipseInput, pcdInput, tubeInput } = state;
  const compoundInput = state.compoundInput ?? createDefaultCompoundMitreInput();
  const checkGaugeInput = state.checkGaugeInput ?? createDefaultCheckGaugeInput();

  const circleRes = useMemo(() => calculateCircleCenter(circleInput, unit), [circleInput, unit]);
  const trilatRes = useMemo(() => calculateTrilateration(trilatInput, unit), [trilatInput, unit]);
  const diagRes = useMemo(() => calculateDiagonalRule(diagInput, unit), [diagInput, unit]);
  const ellipseRes = useMemo(() => calculateStringEllipse(ellipseInput, unit), [ellipseInput, unit]);
  const pcdRes = useMemo(() => calculateDividerPcd(pcdInput, unit), [pcdInput, unit]);
  const tubeRes = useMemo(() => calculateTubeReverse(tubeInput, unit), [tubeInput, unit]);
  const compoundRes = useMemo(
    () => calculateCompoundMitre(compoundInput, unit),
    [compoundInput, unit]
  );
  const checkGaugeRes = useMemo(
    () => calculateShopCheckGauge(checkGaugeInput, unit),
    [checkGaugeInput, unit]
  );

  const toDisp = (mm: number) =>
    unit === 'in' ? Number((mm / 25.4).toFixed(3)) : Number(mm.toFixed(2));
  const fromDisp = (val: number) => (unit === 'in' ? val * 25.4 : val);
  const linearStep = unit === 'in' ? '0.005' : '0.1';

  const handleExportDxf = () => {
    if (mode === 'check-gauges') {
      const dxf = buildCheckGaugeDxf(checkGaugeRes);
      downloadBlob(dxf, `FormMetal-CheckGauge-${checkGaugeInput.presetId}.dxf`, 'application/dxf');
      return;
    }
    const dxf = buildShopGeometryDxf(
      mode,
      circleRes,
      trilatInput,
      trilatRes,
      ellipseRes,
      pcdInput,
      pcdRes,
      compoundRes
    );
    downloadBlob(dxf, `FormMetal-Geometry-${mode}.dxf`, 'application/dxf');
  };

  const handleExportSheet = () => {
    if (mode === 'check-gauges') {
      const html = buildCheckGaugePrintHtml(checkGaugeRes);
      downloadBlob(html, `FormMetal-1to1-CheckGauge-${checkGaugeInput.presetId}.html`, 'text/html;charset=utf-8');
      return;
    }
    const html = buildShopGeometrySheetHtml(
      mode,
      circleRes,
      trilatRes,
      diagRes,
      ellipseRes,
      pcdInput,
      pcdRes,
      tubeRes,
      unit,
      compoundRes
    );
    downloadBlob(html, `FormMetal-Geometry-${mode}.html`, 'text/html;charset=utf-8');
  };

  const activeEquations =
    mode === 'circle-center'
      ? circleRes.equations
      : mode === 'trilateration'
        ? trilatRes.equations
        : mode === 'diagonal-rule'
          ? diagRes.equations
          : mode === 'string-ellipse'
            ? ellipseRes.equations
            : mode === 'divider-pcd'
              ? pcdRes.equations
              : mode === 'compound-mitre'
                ? compoundRes.equations
                : mode === 'check-gauges'
                  ? checkGaugeRes.equations
                  : tubeRes.equations;

  return (
    <div className="max-w-[1600px] mx-auto px-4 sm:px-6 py-5 space-y-5">
      {/* Header Strip */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <h1 className="text-xl font-semibold text-slate-900 tracking-tight">
            Shop Geometry &amp; Layout Toolkit
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Exact workshop layout constructions using everyday tools — dividers, straightedge, framing square &amp; calipers
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportDxf}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 rounded-md cursor-pointer whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5 text-blue-600" />
            Export DXF
          </button>
          <button
            type="button"
            onClick={handleExportSheet}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 rounded-md cursor-pointer whitespace-nowrap shrink-0"
          >
            <Printer className="w-3.5 h-3.5 text-emerald-600" />
            Layout Sheet (HTML)
          </button>
          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-600 bg-white hover:bg-slate-50 border border-slate-300 rounded-md cursor-pointer whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset
          </button>
          <div
            role="group"
            aria-label="Unit system"
            className="flex items-center bg-slate-100 p-1 rounded-md border border-slate-200"
          >
            {(['mm', 'in'] as const).map((u) => (
              <button
                key={u}
                type="button"
                onClick={() => onUnitChange(u)}
                className={`px-2.5 py-1 text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                  unit === u
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {u === 'mm' ? 'mm' : 'in'}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* 6-Tool Segmented Selector */}
      <div
        role="tablist"
        aria-label="Shop geometry tools"
        className="grid grid-cols-2 md:grid-cols-4 xl:grid-cols-4 gap-2"
      >
        {MODE_TABS.map((tab) => {
          const active = mode === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onChange({ ...state, mode: tab.id })}
              className={`px-3 py-2 text-left rounded-lg border transition-colors cursor-pointer ${
                active
                  ? 'bg-blue-600 text-white border-blue-600'
                  : 'bg-white text-slate-800 border-slate-200 hover:bg-slate-50 hover:border-slate-300'
              }`}
            >
              <div className="text-xs font-semibold truncate">{tab.label}</div>
              <div
                className={`text-[10.5px] truncate mt-0.5 ${
                  active ? 'text-blue-100' : 'text-slate-500'
                }`}
              >
                {tab.shortDesc}
              </div>
            </button>
          );
        })}
      </div>

      {/* Main Split Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Configurator */}
        <aside className="lg:col-span-4 xl:col-span-3 space-y-4">
          <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-4">
            <h2 className="text-sm font-semibold text-slate-900 flex items-center gap-1.5">
              <Ruler className="w-4 h-4 text-blue-600" />
              {MODE_TABS.find((t) => t.id === mode)?.label}
            </h2>

            {/* MODE 1 CONTROLS */}
            {mode === 'circle-center' && (
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-1.5">
                  {(
                    [
                      { id: 'chord-sagitta', label: 'Chord & Sagitta' },
                      { id: 'three-point', label: '3-Point (X,Y)' },
                    ] as const
                  ).map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() =>
                        onChange({ ...state, circleInput: { ...circleInput, method: m.id } })
                      }
                      className={`py-1.5 px-2 text-xs font-semibold rounded-md border cursor-pointer ${
                        circleInput.method === m.id
                          ? 'bg-blue-50 border-blue-500 text-blue-800'
                          : 'bg-slate-50 border-slate-200 text-slate-700'
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>

                {circleInput.method === 'chord-sagitta' ? (
                  <>
                    <div>
                      <label className="block text-[11px] font-medium text-slate-600 mb-1">
                        Straightedge Chord Span c ({unit})
                      </label>
                      <input
                        type="number"
                        step={linearStep}
                        value={toDisp(circleInput.chordMm)}
                        onChange={(e) => {
                          const v = parseFloat(e.target.value);
                          if (!Number.isNaN(v) && v > 0)
                            onChange({
                              ...state,
                              circleInput: { ...circleInput, chordMm: fromDisp(v) },
                            });
                        }}
                        className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums border border-slate-300 rounded-md"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium text-slate-600 mb-1">
                        Mid-Ordinate Rise / Sagitta s ({unit})
                      </label>
                      <input
                        type="number"
                        step={linearStep}
                        value={toDisp(circleInput.sagittaMm)}
                        onChange={(e) => {
                          const v = parseFloat(e.target.value);
                          if (!Number.isNaN(v) && v > 0)
                            onChange({
                              ...state,
                              circleInput: { ...circleInput, sagittaMm: fromDisp(v) },
                            });
                        }}
                        className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums border border-slate-300 rounded-md"
                      />
                    </div>
                  </>
                ) : (
                  <div className="space-y-2">
                    {(
                      [
                        ['P1', 'x1', 'y1'],
                        ['P2', 'x2', 'y2'],
                        ['P3', 'x3', 'y3'],
                      ] as const
                    ).map(([lbl, xk, yk]) => (
                      <div key={lbl} className="grid grid-cols-5 gap-1.5 items-center">
                        <span className="text-xs font-mono font-semibold text-slate-700">{lbl}</span>
                        <input
                          type="number"
                          step={linearStep}
                          aria-label={`${lbl} X`}
                          value={toDisp(circleInput[xk])}
                          onChange={(e) => {
                            const v = parseFloat(e.target.value);
                            if (!Number.isNaN(v))
                              onChange({
                                ...state,
                                circleInput: { ...circleInput, [xk]: fromDisp(v) },
                              });
                          }}
                          className="col-span-2 px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded"
                        />
                        <input
                          type="number"
                          step={linearStep}
                          aria-label={`${lbl} Y`}
                          value={toDisp(circleInput[yk])}
                          onChange={(e) => {
                            const v = parseFloat(e.target.value);
                            if (!Number.isNaN(v))
                              onChange({
                                ...state,
                                circleInput: { ...circleInput, [yk]: fromDisp(v) },
                              });
                          }}
                          className="col-span-2 px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded"
                        />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* MODE 2 CONTROLS */}
            {mode === 'trilateration' && (
              <div className="space-y-3">
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Baseline Distance Datum A → B ({unit})
                  </label>
                  <input
                    type="number"
                    step={linearStep}
                    value={toDisp(trilatInput.baselineABMm)}
                    onChange={(e) => {
                      const v = parseFloat(e.target.value);
                      if (!Number.isNaN(v) && v > 0)
                        onChange({
                          ...state,
                          trilatInput: { ...trilatInput, baselineABMm: fromDisp(v) },
                        });
                    }}
                    className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums border border-slate-300 rounded-md"
                  />
                </div>

                <div className="space-y-2 max-h-[340px] overflow-y-auto pr-1">
                  {trilatInput.holes.map((h, idx) => (
                    <div key={h.id} className="p-2.5 bg-slate-50 border border-slate-200 rounded-md space-y-1.5">
                      <div className="flex items-center justify-between gap-1">
                        <input
                          type="text"
                          value={h.label}
                          onChange={(e) => {
                            const next = trilatInput.holes.map((item, i) =>
                              i === idx ? { ...item, label: e.target.value } : item
                            );
                            onChange({ ...state, trilatInput: { ...trilatInput, holes: next } });
                          }}
                          className="text-xs font-semibold bg-white border border-slate-200 rounded px-1.5 py-0.5 w-full"
                        />
                        {trilatInput.holes.length > 1 && (
                          <button
                            type="button"
                            onClick={() =>
                              onChange({
                                ...state,
                                trilatInput: {
                                  ...trilatInput,
                                  holes: trilatInput.holes.filter((_, i) => i !== idx),
                                },
                              })
                            }
                            aria-label="Remove hole"
                            className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                      <div className="grid grid-cols-3 gap-1.5">
                        <div>
                          <span className="text-[10px] text-slate-500 block">r₁ (from A)</span>
                          <input
                            type="number"
                            step={linearStep}
                            value={toDisp(h.distFromAMm)}
                            onChange={(e) => {
                              const v = parseFloat(e.target.value);
                              if (!Number.isNaN(v)) {
                                const next = trilatInput.holes.map((item, i) =>
                                  i === idx ? { ...item, distFromAMm: fromDisp(v) } : item
                                );
                                onChange({ ...state, trilatInput: { ...trilatInput, holes: next } });
                              }
                            }}
                            className="w-full px-1.5 py-1 text-xs font-mono border border-slate-300 rounded bg-white"
                          />
                        </div>
                        <div>
                          <span className="text-[10px] text-slate-500 block">r₂ (from B)</span>
                          <input
                            type="number"
                            step={linearStep}
                            value={toDisp(h.distFromBMm)}
                            onChange={(e) => {
                              const v = parseFloat(e.target.value);
                              if (!Number.isNaN(v)) {
                                const next = trilatInput.holes.map((item, i) =>
                                  i === idx ? { ...item, distFromBMm: fromDisp(v) } : item
                                );
                                onChange({ ...state, trilatInput: { ...trilatInput, holes: next } });
                              }
                            }}
                            className="w-full px-1.5 py-1 text-xs font-mono border border-slate-300 rounded bg-white"
                          />
                        </div>
                        <div>
                          <span className="text-[10px] text-slate-500 block">Side</span>
                          <select
                            value={h.side}
                            onChange={(e) => {
                              const next = trilatInput.holes.map((item, i) =>
                                i === idx
                                  ? { ...item, side: e.target.value as 'above' | 'below' }
                                  : item
                              );
                              onChange({ ...state, trilatInput: { ...trilatInput, holes: next } });
                            }}
                            className="w-full px-1 py-1 text-xs border border-slate-300 rounded bg-white"
                          >
                            <option value="above">+Y Above</option>
                            <option value="below">−Y Below</option>
                          </select>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                {trilatInput.holes.length < 12 && (
                  <button
                    type="button"
                    onClick={() =>
                      onChange({
                        ...state,
                        trilatInput: {
                          ...trilatInput,
                          holes: [
                            ...trilatInput.holes,
                            {
                              id: `h${Date.now()}`,
                              label: `Hole #${trilatInput.holes.length + 1}`,
                              distFromAMm: Math.round(trilatInput.baselineABMm * 0.75),
                              distFromBMm: Math.round(trilatInput.baselineABMm * 0.75),
                              side: 'above',
                              holeDiaMm: 10.5,
                            },
                          ],
                        },
                      })
                    }
                    className="w-full inline-flex items-center justify-center gap-1.5 py-1.5 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-md cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add Measured Hole
                  </button>
                )}
              </div>
            )}

            {/* MODE 3 CONTROLS */}
            {mode === 'diagonal-rule' && (
              <div className="space-y-3">
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Panel / Stock Width ({unit})
                  </label>
                  <input
                    type="number"
                    step={linearStep}
                    value={toDisp(diagInput.totalWidthMm)}
                    onChange={(e) => {
                      const v = parseFloat(e.target.value);
                      if (!Number.isNaN(v) && v > 0)
                        onChange({
                          ...state,
                          diagInput: { ...diagInput, totalWidthMm: fromDisp(v) },
                        });
                    }}
                    className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums border border-slate-300 rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Left &amp; Right Edge Margin ({unit})
                  </label>
                  <input
                    type="number"
                    step={linearStep}
                    value={toDisp(diagInput.edgeMarginMm)}
                    onChange={(e) => {
                      const v = parseFloat(e.target.value);
                      if (!Number.isNaN(v) && v >= 0)
                        onChange({
                          ...state,
                          diagInput: { ...diagInput, edgeMarginMm: fromDisp(v) },
                        });
                    }}
                    className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums border border-slate-300 rounded-md"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-[11px] mb-1">
                    <span className="font-medium text-slate-600">Equal Bays (N)</span>
                    <span className="font-mono font-semibold text-blue-700">
                      {diagInput.bayCount} bays ({diagInput.bayCount + 1} marks)
                    </span>
                  </div>
                  <input
                    type="range"
                    min={2}
                    max={20}
                    step={1}
                    value={diagInput.bayCount}
                    onChange={(e) =>
                      onChange({
                        ...state,
                        diagInput: { ...diagInput, bayCount: Number(e.target.value) },
                      })
                    }
                    className="w-full accent-blue-600 cursor-pointer"
                  />
                </div>
              </div>
            )}

            {/* MODE 4 CONTROLS */}
            {mode === 'string-ellipse' && (
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-1.5">
                  {(
                    [
                      { id: 'angled-tube', label: 'Angled Tube' },
                      { id: 'direct-axes', label: 'Direct Axes' },
                    ] as const
                  ).map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() =>
                        onChange({ ...state, ellipseInput: { ...ellipseInput, mode: m.id } })
                      }
                      className={`py-1.5 px-2 text-xs font-semibold rounded-md border cursor-pointer ${
                        ellipseInput.mode === m.id
                          ? 'bg-blue-50 border-blue-500 text-blue-800'
                          : 'bg-slate-50 border-slate-200 text-slate-700'
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>

                {ellipseInput.mode === 'angled-tube' ? (
                  <>
                    <div>
                      <label className="block text-[11px] font-medium text-slate-600 mb-1">
                        Round Tube OD ({unit})
                      </label>
                      <input
                        type="number"
                        step={linearStep}
                        value={toDisp(ellipseInput.tubeOdMm)}
                        onChange={(e) => {
                          const v = parseFloat(e.target.value);
                          if (!Number.isNaN(v) && v > 0)
                            onChange({
                              ...state,
                              ellipseInput: { ...ellipseInput, tubeOdMm: fromDisp(v) },
                            });
                        }}
                        className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums border border-slate-300 rounded-md"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium text-slate-600 mb-1">
                        Clearance Gap Per Side ({unit})
                      </label>
                      <input
                        type="number"
                        step={linearStep}
                        value={toDisp(ellipseInput.clearancePerSideMm)}
                        onChange={(e) => {
                          const v = parseFloat(e.target.value);
                          if (!Number.isNaN(v) && v >= 0)
                            onChange({
                              ...state,
                              ellipseInput: { ...ellipseInput, clearancePerSideMm: fromDisp(v) },
                            });
                        }}
                        className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums border border-slate-300 rounded-md"
                      />
                    </div>
                    <div>
                      <div className="flex justify-between text-[11px] mb-1">
                        <span className="font-medium text-slate-600">Tube Pierce Angle (θ)</span>
                        <span className="font-mono font-semibold text-blue-700">
                          {ellipseInput.pierceAngleDeg}°
                        </span>
                      </div>
                      <input
                        type="range"
                        min={15}
                        max={85}
                        step={1}
                        value={ellipseInput.pierceAngleDeg}
                        onChange={(e) =>
                          onChange({
                            ...state,
                            ellipseInput: {
                              ...ellipseInput,
                              pierceAngleDeg: Number(e.target.value),
                            },
                          })
                        }
                        className="w-full accent-blue-600 cursor-pointer"
                      />
                    </div>
                  </>
                ) : (
                  <>
                    <div>
                      <label className="block text-[11px] font-medium text-slate-600 mb-1">
                        Major Axis Length 2a ({unit})
                      </label>
                      <input
                        type="number"
                        step={linearStep}
                        value={toDisp(ellipseInput.majorAxisMm)}
                        onChange={(e) => {
                          const v = parseFloat(e.target.value);
                          if (!Number.isNaN(v) && v > 0)
                            onChange({
                              ...state,
                              ellipseInput: { ...ellipseInput, majorAxisMm: fromDisp(v) },
                            });
                        }}
                        className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums border border-slate-300 rounded-md"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium text-slate-600 mb-1">
                        Minor Axis Width 2b ({unit})
                      </label>
                      <input
                        type="number"
                        step={linearStep}
                        value={toDisp(ellipseInput.minorAxisMm)}
                        onChange={(e) => {
                          const v = parseFloat(e.target.value);
                          if (!Number.isNaN(v) && v > 0)
                            onChange({
                              ...state,
                              ellipseInput: { ...ellipseInput, minorAxisMm: fromDisp(v) },
                            });
                        }}
                        className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums border border-slate-300 rounded-md"
                      />
                    </div>
                  </>
                )}
              </div>
            )}

            {/* MODE 5 CONTROLS */}
            {mode === 'divider-pcd' && (
              <div className="space-y-3">
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Pitch Circle Diameter PCD ({unit})
                  </label>
                  <input
                    type="number"
                    step={linearStep}
                    value={toDisp(pcdInput.pcdMm)}
                    onChange={(e) => {
                      const v = parseFloat(e.target.value);
                      if (!Number.isNaN(v) && v > 0)
                        onChange({ ...state, pcdInput: { ...pcdInput, pcdMm: fromDisp(v) } });
                    }}
                    className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums border border-slate-300 rounded-md"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-[11px] mb-1">
                    <span className="font-medium text-slate-600">Number of Holes (N)</span>
                    <span className="font-mono font-semibold text-blue-700">
                      {pcdInput.holeCount} holes ({pcdRes.stepAngleDeg}°)
                    </span>
                  </div>
                  <input
                    type="range"
                    min={3}
                    max={16}
                    step={1}
                    value={pcdInput.holeCount}
                    onChange={(e) =>
                      onChange({
                        ...state,
                        pcdInput: { ...pcdInput, holeCount: Number(e.target.value) },
                      })
                    }
                    className="w-full accent-blue-600 cursor-pointer"
                  />
                </div>
                <div className="pt-2 border-t border-slate-100 space-y-2">
                  <div className="text-[11px] font-semibold text-slate-800">
                    Inverse Odd-Stud Hub Check
                  </div>
                  <label className="block text-[11px] text-slate-600">
                    Measured Stud-to-Stud Chord ({unit})
                  </label>
                  <input
                    type="number"
                    step={linearStep}
                    value={toDisp(pcdInput.measuredChordMm)}
                    onChange={(e) => {
                      const v = parseFloat(e.target.value);
                      if (!Number.isNaN(v) && v >= 0)
                        onChange({
                          ...state,
                          pcdInput: { ...pcdInput, measuredChordMm: fromDisp(v) },
                        });
                    }}
                    className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums border border-slate-300 rounded-md"
                  />
                  <select
                    value={pcdInput.measuredChordSkip}
                    onChange={(e) =>
                      onChange({
                        ...state,
                        pcdInput: {
                          ...pcdInput,
                          measuredChordSkip: Number(e.target.value) as 1 | 2,
                        },
                      })
                    }
                    className="w-full px-2 py-1.5 text-xs border border-slate-300 rounded-md bg-white"
                  >
                    <option value={1}>Adjacent Studs (k = 1)</option>
                    <option value={2}>Skip-1 Star Chord (k = 2, e.g. 5-Stud Hub)</option>
                  </select>
                </div>
              </div>
            )}

            {/* MODE 6 CONTROLS */}
            {mode === 'tube-reverse' && (
              <div className="space-y-3">
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Tube Outside Diameter OD ({unit})
                  </label>
                  <input
                    type="number"
                    step={linearStep}
                    value={toDisp(tubeInput.tubeOdMm)}
                    onChange={(e) => {
                      const v = parseFloat(e.target.value);
                      if (!Number.isNaN(v) && v > 0)
                        onChange({ ...state, tubeInput: { ...tubeInput, tubeOdMm: fromDisp(v) } });
                    }}
                    className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums border border-slate-300 rounded-md"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-[11px] mb-1">
                    <span className="font-medium text-slate-600">Bend Angle (θ)</span>
                    <span className="font-mono font-semibold text-blue-700">
                      {tubeInput.bendAngleDeg}° (Included {tubeRes.includedAngleDeg}°)
                    </span>
                  </div>
                  <input
                    type="range"
                    min={15}
                    max={150}
                    step={1}
                    value={tubeInput.bendAngleDeg}
                    onChange={(e) =>
                      onChange({
                        ...state,
                        tubeInput: { ...tubeInput, bendAngleDeg: Number(e.target.value) },
                      })
                    }
                    className="w-full accent-blue-600 cursor-pointer"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Outer Straightedge Corner Gap g_apex ({unit})
                  </label>
                  <input
                    type="number"
                    step={linearStep}
                    value={toDisp(tubeInput.outerApexGapMm)}
                    onChange={(e) => {
                      const v = parseFloat(e.target.value);
                      if (!Number.isNaN(v) && v > 0)
                        onChange({
                          ...state,
                          tubeInput: { ...tubeInput, outerApexGapMm: fromDisp(v) },
                        });
                    }}
                    className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums border border-slate-300 rounded-md"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">
                      Outer Leg 1 ({unit})
                    </label>
                    <input
                      type="number"
                      step={linearStep}
                      value={toDisp(tubeInput.outerLeg1Mm)}
                      onChange={(e) => {
                        const v = parseFloat(e.target.value);
                        if (!Number.isNaN(v) && v > 0)
                          onChange({
                            ...state,
                            tubeInput: { ...tubeInput, outerLeg1Mm: fromDisp(v) },
                          });
                      }}
                      className="w-full px-2 py-1.5 text-xs font-mono tabular-nums border border-slate-300 rounded-md"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">
                      Outer Leg 2 ({unit})
                    </label>
                    <input
                      type="number"
                      step={linearStep}
                      value={toDisp(tubeInput.outerLeg2Mm)}
                      onChange={(e) => {
                        const v = parseFloat(e.target.value);
                        if (!Number.isNaN(v) && v > 0)
                          onChange({
                            ...state,
                            tubeInput: { ...tubeInput, outerLeg2Mm: fromDisp(v) },
                          });
                      }}
                      className="w-full px-2 py-1.5 text-xs font-mono tabular-nums border border-slate-300 rounded-md"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* TOOL 7: COMPOUND MITRE & 3D RHS FRAME CUT */}
            {mode === 'compound-mitre' && (
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-1.5 bg-slate-100 p-1 rounded-md">
                  {(
                    [
                      { id: 'rhs-brace', label: '3D RHS / Box Brace' },
                      { id: 'splayed-frame', label: 'Splayed Frame / Hopper' },
                    ] as const
                  ).map((sm) => (
                    <button
                      key={sm.id}
                      type="button"
                      onClick={() =>
                        onChange({
                          ...state,
                          compoundInput: { ...compoundInput, subMode: sm.id },
                        })
                      }
                      className={`px-2 py-1.5 text-[11px] font-semibold rounded cursor-pointer transition-colors ${
                        compoundInput.subMode === sm.id
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {sm.label}
                    </button>
                  ))}
                </div>

                {compoundInput.subMode === 'rhs-brace' ? (
                  <>
                    <div className="flex flex-wrap gap-1">
                      {[
                        { label: '50×25 Chassis Brace', w: 50, h: 25, yaw: 30, pitch: 20 },
                        { label: '40×40 SHS 45°/15°', w: 40, h: 40, yaw: 45, pitch: 15 },
                        { label: '25×25 Roll/Subframe', w: 25, h: 25, yaw: 22.5, pitch: 30 },
                      ].map((p) => (
                        <button
                          key={p.label}
                          type="button"
                          onClick={() =>
                            onChange({
                              ...state,
                              compoundInput: {
                                ...compoundInput,
                                subMode: 'rhs-brace',
                                rhsWidthMm: p.w,
                                rhsHeightMm: p.h,
                                planYawDeg: p.yaw,
                                elevationPitchDeg: p.pitch,
                              },
                            })
                          }
                          className="px-2 py-0.5 text-[10.5px] bg-slate-100 hover:bg-blue-50 hover:text-blue-700 border border-slate-200 rounded cursor-pointer"
                        >
                          {p.label}
                        </button>
                      ))}
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[11px] font-medium text-slate-600 mb-1">
                          RHS Width W ({unit})
                        </label>
                        <input
                          type="number"
                          step={linearStep}
                          min={unit === 'in' ? 0.4 : 10}
                          value={toDisp(compoundInput.rhsWidthMm)}
                          onChange={(e) => {
                            const v = parseFloat(e.target.value);
                            if (!Number.isNaN(v) && v > 0)
                              onChange({
                                ...state,
                                compoundInput: { ...compoundInput, rhsWidthMm: fromDisp(v) },
                              });
                          }}
                          className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums border border-slate-300 rounded-md"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-medium text-slate-600 mb-1">
                          RHS Height H ({unit})
                        </label>
                        <input
                          type="number"
                          step={linearStep}
                          min={unit === 'in' ? 0.4 : 10}
                          value={toDisp(compoundInput.rhsHeightMm)}
                          onChange={(e) => {
                            const v = parseFloat(e.target.value);
                            if (!Number.isNaN(v) && v > 0)
                              onChange({
                                ...state,
                                compoundInput: { ...compoundInput, rhsHeightMm: fromDisp(v) },
                              });
                          }}
                          className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums border border-slate-300 rounded-md"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[11px] font-medium text-slate-600 mb-1">
                          Plan Yaw ψ (°)
                        </label>
                        <input
                          type="number"
                          step="0.5"
                          min="0"
                          max="70"
                          value={compoundInput.planYawDeg}
                          onChange={(e) => {
                            const v = parseFloat(e.target.value);
                            if (!Number.isNaN(v))
                              onChange({
                                ...state,
                                compoundInput: { ...compoundInput, planYawDeg: v },
                              });
                          }}
                          className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums border border-slate-300 rounded-md"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-medium text-slate-600 mb-1">
                          Elevation Pitch φ (°)
                        </label>
                        <input
                          type="number"
                          step="0.5"
                          min="0"
                          max="70"
                          value={compoundInput.elevationPitchDeg}
                          onChange={(e) => {
                            const v = parseFloat(e.target.value);
                            if (!Number.isNaN(v))
                              onChange({
                                ...state,
                                compoundInput: { ...compoundInput, elevationPitchDeg: v },
                              });
                          }}
                          className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums border border-slate-300 rounded-md"
                        />
                      </div>
                    </div>

                    <p className="text-[11px] text-slate-500 leading-relaxed">
                      Even without a tilting-head bandsaw, transfer the 4 corner setbacks onto the tube corners from one square datum line and connect them straight around the box section.
                    </p>
                  </>
                ) : (
                  <>
                    <div className="flex flex-wrap gap-1">
                      {[
                        { label: '4-Sided 45° Hopper', corner: 90, slope: 45 },
                        { label: '4-Sided 60° Bracket', corner: 90, slope: 60 },
                        { label: 'Hex 70° Funnel', corner: 120, slope: 70 },
                        { label: 'Octagonal 45°', corner: 135, slope: 45 },
                      ].map((p) => (
                        <button
                          key={p.label}
                          type="button"
                          onClick={() =>
                            onChange({
                              ...state,
                              compoundInput: {
                                ...compoundInput,
                                subMode: 'splayed-frame',
                                planCornerAngleDeg: p.corner,
                                wallSlopeFromHorizDeg: p.slope,
                              },
                            })
                          }
                          className="px-2 py-0.5 text-[10.5px] bg-slate-100 hover:bg-blue-50 hover:text-blue-700 border border-slate-200 rounded cursor-pointer"
                        >
                          {p.label}
                        </button>
                      ))}
                    </div>

                    <div>
                      <label className="block text-[11px] font-medium text-slate-600 mb-1">
                        Plan Interior Corner Angle Φ (°)
                      </label>
                      <input
                        type="number"
                        step="0.5"
                        min="20"
                        max="170"
                        value={compoundInput.planCornerAngleDeg}
                        onChange={(e) => {
                          const v = parseFloat(e.target.value);
                          if (!Number.isNaN(v))
                            onChange({
                              ...state,
                              compoundInput: { ...compoundInput, planCornerAngleDeg: v },
                            });
                        }}
                        className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums border border-slate-300 rounded-md"
                      />
                      <div className="text-[10px] text-slate-400 mt-0.5">
                        90° = 4-sided rect · 120° = 6-sided · 135° = 8-sided
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-medium text-slate-600 mb-1">
                        Wall Slope β from Horizontal (°)
                      </label>
                      <input
                        type="number"
                        step="0.5"
                        min="1"
                        max="89"
                        value={compoundInput.wallSlopeFromHorizDeg}
                        onChange={(e) => {
                          const v = parseFloat(e.target.value);
                          if (!Number.isNaN(v))
                            onChange({
                              ...state,
                              compoundInput: { ...compoundInput, wallSlopeFromHorizDeg: v },
                            });
                        }}
                        className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums border border-slate-300 rounded-md"
                      />
                      <div className="text-[10px] text-slate-400 mt-0.5">
                        0° = flat frame · 45° = pyramid · 90° = vertical wall
                      </div>
                    </div>
                  </>
                )}
              </div>
            )}

            {/* MODE 8 CONTROLS: 1:1 SHOP CHECK GAUGES */}
            {mode === 'check-gauges' && (
              <div className="space-y-3">
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Comb Gauge Style &amp; Range
                  </label>
                  <select
                    value={checkGaugeInput.presetId}
                    onChange={(e) => {
                      const pId = e.target.value as CheckGaugePresetId;
                      const p = CHECK_GAUGE_PRESETS.find((x) => x.id === pId);
                      onChange({
                        ...state,
                        checkGaugeInput: {
                          ...checkGaugeInput,
                          presetId: pId,
                          gaugeType: p?.gaugeType ?? checkGaugeInput.gaugeType,
                        },
                      });
                    }}
                    className="w-full px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-300 rounded-md"
                  >
                    {CHECK_GAUGE_PRESETS.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.title}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">
                      Go/Slip Clearance (mm)
                    </label>
                    <input
                      type="number"
                      step="0.02"
                      min="0"
                      max="0.5"
                      value={checkGaugeInput.clearanceMm}
                      onChange={(e) => {
                        const v = parseFloat(e.target.value);
                        if (!Number.isNaN(v) && v >= 0)
                          onChange({
                            ...state,
                            checkGaugeInput: { ...checkGaugeInput, clearanceMm: v },
                          });
                      }}
                      className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums border border-slate-300 rounded-md"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">
                      CNC Kerf Comp (mm)
                    </label>
                    <input
                      type="number"
                      step="0.05"
                      min="0"
                      max="2.5"
                      value={checkGaugeInput.kerfCompMm}
                      onChange={(e) => {
                        const v = parseFloat(e.target.value);
                        if (!Number.isNaN(v) && v >= 0)
                          onChange({
                            ...state,
                            checkGaugeInput: { ...checkGaugeInput, kerfCompMm: v },
                          });
                      }}
                      className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums border border-slate-300 rounded-md"
                    />
                  </div>
                </div>

                <p className="text-[11px] text-slate-500 leading-relaxed">
                  Click <strong>Layout Sheet (HTML)</strong> above to print at true 1:1 scale with an embedded <strong>50.00 mm</strong> caliper bar, or click <strong>Export DXF</strong> to laser/plasma cut from 2 mm steel or acrylic.
                </p>
              </div>
            )}
          </div>
        </aside>

        {/* Right Blueprint & Analytical Outputs */}
        <div className="lg:col-span-8 xl:col-span-9 space-y-5">
          {/* 4-Card KPI Summary Strip */}
          {mode === 'circle-center' && (
            <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
              <div className="bg-white border border-slate-200 rounded-lg p-3.5">
                <div className="text-[11px] text-slate-500">Exact Radius (R)</div>
                <div className="text-2xl font-mono font-bold tabular-nums text-blue-700 mt-1">
                  {circleRes.valid ? fmtL(circleRes.radiusMm, unit, 2) : '—'}
                </div>
                <div className="text-[11px] font-mono text-slate-500 mt-0.5">
                  Ø{circleRes.valid ? fmtL(circleRes.diameterMm, unit, 2) : '—'}
                </div>
              </div>
              <div className="bg-white border border-slate-200 rounded-lg p-3.5">
                <div className="text-[11px] text-slate-500">Center Coordinates</div>
                <div className="text-lg font-mono font-bold tabular-nums text-slate-900 mt-1.5">
                  {circleRes.valid
                    ? `${fmtL(circleRes.centerXMm, unit, 1)}, ${fmtL(circleRes.centerYMm, unit, 1)}`
                    : 'Collinear'}
                </div>
                <div className="text-[11px] font-mono text-slate-500 mt-0.5">
                  Chord-to-Center: {fmtL(circleRes.chordToCenterMm, unit, 1)}
                </div>
              </div>
              <div className="bg-white border border-slate-200 rounded-lg p-3.5">
                <div className="text-[11px] text-slate-500">Included Arc Angle</div>
                <div className="text-2xl font-mono font-bold tabular-nums text-slate-900 mt-1">
                  {circleRes.includedAngleDeg.toFixed(1)}°
                </div>
                <div className="text-[11px] font-mono text-slate-500 mt-0.5">
                  Arc Length: {fmtL(circleRes.arcLengthMm, unit, 1)}
                </div>
              </div>
              <div className="bg-white border border-slate-200 rounded-lg p-3.5">
                <div className="text-[11px] text-slate-500">Full Circumference</div>
                <div className="text-2xl font-mono font-bold tabular-nums text-slate-900 mt-1">
                  {fmtL(circleRes.circumferenceMm, unit, 1)}
                </div>
                <div className="text-[11px] font-mono text-slate-500 mt-0.5">π × Ø exact</div>
              </div>
            </div>
          )}

          {mode === 'trilateration' && (
            <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
              <div className="bg-white border border-slate-200 rounded-lg p-3.5">
                <div className="text-[11px] text-slate-500">Datum Baseline A→B</div>
                <div className="text-2xl font-mono font-bold tabular-nums text-slate-900 mt-1">
                  {fmtL(trilatRes.baselineABMm, unit, 1)}
                </div>
                <div className="text-[11px] font-mono text-slate-500 mt-0.5">A(0,0) → B(L,0)</div>
              </div>
              <div className="bg-white border border-slate-200 rounded-lg p-3.5">
                <div className="text-[11px] text-slate-500">Solved Holes</div>
                <div className="text-2xl font-mono font-bold tabular-nums text-emerald-700 mt-1">
                  {trilatRes.validCount} / {trilatRes.solvedHoles.length}
                </div>
                <div className="text-[11px] font-mono text-slate-500 mt-0.5">
                  {trilatRes.invalidCount > 0 ? `${trilatRes.invalidCount} triangle error` : 'All measurements valid'}
                </div>
              </div>
              <div className="bg-white border border-slate-200 rounded-lg p-3.5">
                <div className="text-[11px] text-slate-500">Pattern Envelope W</div>
                <div className="text-2xl font-mono font-bold tabular-nums text-slate-900 mt-1">
                  {fmtL(trilatRes.boundingWidthMm, unit, 1)}
                </div>
                <div className="text-[11px] font-mono text-slate-500 mt-0.5">Min plate width</div>
              </div>
              <div className="bg-white border border-slate-200 rounded-lg p-3.5">
                <div className="text-[11px] text-slate-500">Pattern Envelope H</div>
                <div className="text-2xl font-mono font-bold tabular-nums text-slate-900 mt-1">
                  {fmtL(trilatRes.boundingHeightMm, unit, 1)}
                </div>
                <div className="text-[11px] font-mono text-slate-500 mt-0.5">Ready for 1:1 DXF</div>
              </div>
            </div>
          )}

          {mode === 'diagonal-rule' && (
            <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
              <div className="bg-white border border-slate-200 rounded-lg p-3.5">
                <div className="text-[11px] text-slate-500">Swing Ruler To</div>
                <div className="text-2xl font-mono font-bold tabular-nums text-blue-700 mt-1">
                  {fmtRulerVal(diagRes.diagonalRulerLengthMm, unit)}
                </div>
                <div className="text-[11px] font-mono text-slate-500 mt-0.5">
                  0 on left → {fmtRulerNum(diagRes.diagonalRulerLengthMm, unit)} on right
                </div>
              </div>
              <div className="bg-white border border-slate-200 rounded-lg p-3.5">
                <div className="text-[11px] text-slate-500">Mark Every Clean Tick</div>
                <div className="text-2xl font-mono font-bold tabular-nums text-emerald-700 mt-1">
                  {fmtRulerVal(diagRes.chosenTickStepMm, unit)}
                </div>
                <div className="text-[11px] font-mono text-slate-500 mt-0.5">Zero awkward fractions</div>
              </div>
              <div className="bg-white border border-slate-200 rounded-lg p-3.5">
                <div className="text-[11px] text-slate-500">Exact Projected Pitch</div>
                <div className="text-2xl font-mono font-bold tabular-nums text-slate-900 mt-1">
                  {fmtL(diagRes.exactBayPitchMm, unit, 2)}
                </div>
                <div className="text-[11px] font-mono text-slate-500 mt-0.5">
                  Across {fmtL(diagRes.netSpanMm, unit, 1)} net span
                </div>
              </div>
              <div className="bg-white border border-slate-200 rounded-lg p-3.5">
                <div className="text-[11px] text-slate-500">Ruler Angle / Run</div>
                <div className="text-2xl font-mono font-bold tabular-nums text-slate-900 mt-1">
                  {diagRes.rulerAngleDeg}°
                </div>
                <div className="text-[11px] font-mono text-slate-500 mt-0.5">
                  Edge offset {fmtL(diagRes.longitudinalRunMm, unit, 1)}
                </div>
              </div>
            </div>
          )}

          {mode === 'string-ellipse' && (
            <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
              <div className="bg-white border border-slate-200 rounded-lg p-3.5">
                <div className="text-[11px] text-slate-500">Focal Pin Offset (±c)</div>
                <div className="text-2xl font-mono font-bold tabular-nums text-red-700 mt-1">
                  ±{fmtL(ellipseRes.focalOffsetCMm, unit, 2)}
                </div>
                <div className="text-[11px] font-mono text-slate-500 mt-0.5">
                  Pin-to-Pin 2c = {fmtL(ellipseRes.pinToPinSpacingMm, unit, 1)}
                </div>
              </div>
              <div className="bg-white border border-slate-200 rounded-lg p-3.5">
                <div className="text-[11px] text-slate-500">Closed Wire Loop (2a+2c)</div>
                <div className="text-2xl font-mono font-bold tabular-nums text-blue-700 mt-1">
                  {fmtL(ellipseRes.closedLoopLengthMm, unit, 2)}
                </div>
                <div className="text-[11px] font-mono text-slate-500 mt-0.5">
                  Or tied pin-to-pin: {fmtL(ellipseRes.openStringLengthMm, unit, 1)}
                </div>
              </div>
              <div className="bg-white border border-slate-200 rounded-lg p-3.5">
                <div className="text-[11px] text-slate-500">Cutout Major × Minor</div>
                <div className="text-lg font-mono font-bold tabular-nums text-slate-900 mt-1.5">
                  {fmtL(ellipseRes.majorAxisMm, unit, 1)} × {fmtL(ellipseRes.minorAxisMm, unit, 1)}
                </div>
                <div className="text-[11px] font-mono text-slate-500 mt-0.5">
                  Area {ellipseRes.areaCm2} cm²
                </div>
              </div>
              <div className="bg-white border border-slate-200 rounded-lg p-3.5">
                <div className="text-[11px] text-slate-500">Trim / Seal Perimeter</div>
                <div className="text-2xl font-mono font-bold tabular-nums text-slate-900 mt-1">
                  {fmtL(ellipseRes.perimeterMm, unit, 1)}
                </div>
                <div className="text-[11px] font-mono text-slate-500 mt-0.5">Ramanujan exact</div>
              </div>
            </div>
          )}

          {mode === 'divider-pcd' && (
            <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
              <div className="bg-white border border-slate-200 rounded-lg p-3.5">
                <div className="text-[11px] text-slate-500">Divider Step (Adjacent C₁)</div>
                <div className="text-2xl font-mono font-bold tabular-nums text-blue-700 mt-1">
                  {fmtL(pcdRes.adjacentChordMm, unit, 2)}
                </div>
                <div className="text-[11px] font-mono text-slate-500 mt-0.5">
                  Set spring dividers to C₁
                </div>
              </div>
              <div className="bg-white border border-slate-200 rounded-lg p-3.5">
                <div className="text-[11px] text-slate-500">Max Cross-Check Chord</div>
                <div className="text-2xl font-mono font-bold tabular-nums text-emerald-700 mt-1">
                  {fmtL(pcdRes.maxSpanChordMm, unit, 2)}
                </div>
                <div className="text-[11px] font-mono text-slate-500 mt-0.5">
                  Skip-{pcdRes.maxSpanSkipCount} span verifies zero creep
                </div>
              </div>
              <div className="bg-white border border-slate-200 rounded-lg p-3.5">
                <div className="text-[11px] text-slate-500">Recovered Unknown PCD</div>
                <div className="text-2xl font-mono font-bold tabular-nums text-slate-900 mt-1">
                  Ø{fmtL(pcdRes.inferredPcdFromMeasuredMm, unit, 2)}
                </div>
                <div className="text-[11px] font-mono text-slate-500 mt-0.5">
                  From measured {fmtL(pcdInput.measuredChordMm, unit, 1)}
                </div>
              </div>
              <div className="bg-white border border-slate-200 rounded-lg p-3.5">
                <div className="text-[11px] text-slate-500">Angular Pitch</div>
                <div className="text-2xl font-mono font-bold tabular-nums text-slate-900 mt-1">
                  {pcdRes.stepAngleDeg}°
                </div>
                <div className="text-[11px] font-mono text-slate-500 mt-0.5">
                  {pcdInput.holeCount} equal holes
                </div>
              </div>
            </div>
          )}

          {mode === 'tube-reverse' && (
            <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
              <div className="bg-white border border-slate-200 rounded-lg p-3.5">
                <div className="text-[11px] text-slate-500">Recovered Centerline Radius</div>
                <div className="text-2xl font-mono font-bold tabular-nums text-blue-700 mt-1">
                  {fmtL(tubeRes.centerlineRadiusMm, unit, 2)}
                </div>
                <div className="text-[11px] font-mono text-slate-500 mt-0.5">
                  {tubeRes.clrRatioD}×D · R_out {fmtL(tubeRes.outerRadiusMm, unit, 1)}
                </div>
              </div>
              <div className="bg-white border border-slate-200 rounded-lg p-3.5">
                <div className="text-[11px] text-slate-500">Outer Tangent Setback</div>
                <div className="text-2xl font-mono font-bold tabular-nums text-slate-900 mt-1">
                  {fmtL(tubeRes.outerTangentSetbackMm, unit, 2)}
                </div>
                <div className="text-[11px] font-mono text-slate-500 mt-0.5">
                  From apex corner to bend start
                </div>
              </div>
              <div className="bg-white border border-slate-200 rounded-lg p-3.5">
                <div className="text-[11px] text-slate-500">Bend Arc &amp; Gain</div>
                <div className="text-2xl font-mono font-bold tabular-nums text-slate-900 mt-1">
                  {fmtL(tubeRes.bendArcLengthMm, unit, 1)}
                </div>
                <div className="text-[11px] font-mono text-slate-500 mt-0.5">
                  Bend Gain: {fmtL(tubeRes.bendGainMm, unit, 1)}
                </div>
              </div>
              <div className="bg-white border border-slate-200 rounded-lg p-3.5">
                <div className="text-[11px] text-slate-500">Total Straight Cut Length</div>
                <div className="text-2xl font-mono font-bold tabular-nums text-emerald-700 mt-1">
                  {fmtL(tubeRes.totalCutLengthMm, unit, 1)}
                </div>
                <div className="text-[11px] font-mono text-slate-500 mt-0.5">
                  Straights: {fmtL(Math.max(0, tubeRes.straightLeg1Mm), unit, 1)} + {fmtL(Math.max(0, tubeRes.straightLeg2Mm), unit, 1)}
                </div>
              </div>
            </div>
          )}

          {mode === 'compound-mitre' && (
            <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
              <div className="bg-white border border-slate-200 rounded-lg p-3.5">
                <div className="text-[11px] text-slate-500">Saw Miter Swing (M)</div>
                <div className="text-2xl font-mono font-bold tabular-nums text-blue-700 mt-1">
                  {compoundRes.sawMiterAngleDeg.toFixed(2)}°
                </div>
                <div className="text-[11px] font-mono text-slate-500 mt-0.5">
                  90° scale reading: {compoundRes.sawProtractorReadingDeg.toFixed(2)}°
                </div>
              </div>
              <div className="bg-white border border-slate-200 rounded-lg p-3.5">
                <div className="text-[11px] text-slate-500">Blade Bevel Tilt (B)</div>
                <div className="text-2xl font-mono font-bold tabular-nums text-red-700 mt-1">
                  {compoundRes.sawBevelTiltDeg.toFixed(2)}°
                </div>
                <div className="text-[11px] font-mono text-slate-500 mt-0.5">
                  {compoundRes.subMode === 'rhs-brace'
                    ? `Side-face scribe: ${compoundRes.sideFaceCutAngleDeg.toFixed(1)}°`
                    : 'Tilt from 0° vertical'}
                </div>
              </div>
              <div className="bg-white border border-slate-200 rounded-lg p-3.5">
                <div className="text-[11px] text-slate-500">
                  {compoundRes.subMode === 'splayed-frame'
                    ? 'Interior Dihedral (Ψ)'
                    : 'True 3D Axis Angle (θ)'}
                </div>
                <div className="text-2xl font-mono font-bold tabular-nums text-slate-900 mt-1">
                  {compoundRes.trueIncludedAngleDeg.toFixed(2)}°
                </div>
                <div className="text-[11px] font-mono text-slate-500 mt-0.5">
                  {compoundRes.subMode === 'splayed-frame'
                    ? `Plan half-angle γ = ${compoundRes.planHalfAngleDeg.toFixed(1)}°`
                    : `Weld fillet corner: ${(90 - compoundRes.trueIncludedAngleDeg).toFixed(1)}°`}
                </div>
              </div>
              <div className="bg-white border border-slate-200 rounded-lg p-3.5">
                <div className="text-[11px] text-slate-500">
                  {compoundRes.subMode === 'rhs-brace'
                    ? 'Total Axial Cut Envelope'
                    : 'Corner Mitre Status'}
                </div>
                <div className="text-2xl font-mono font-bold tabular-nums text-emerald-700 mt-1">
                  {compoundRes.subMode === 'rhs-brace'
                    ? fmtL(compoundRes.totalAxialCutEnvelopeMm, unit, 1)
                    : `${compoundRes.sawMiterAngleDeg.toFixed(1)}° / ${compoundRes.sawBevelTiltDeg.toFixed(1)}°`}
                </div>
                <div className="text-[11px] font-mono text-slate-500 mt-0.5">
                  {compoundRes.subMode === 'rhs-brace'
                    ? `ΔW ${fmtL(compoundRes.widthSetbackMm, unit, 1)} + ΔH ${fmtL(compoundRes.heightSetbackMm, unit, 1)}`
                    : 'Ready for saw setup'}
                </div>
              </div>
            </div>
          )}

          {mode === 'check-gauges' && (
            <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
              <div className="bg-white border border-slate-200 rounded-lg p-3.5">
                <div className="text-[11px] text-slate-500">Overall Comb Blank</div>
                <div className="text-xl font-mono font-bold tabular-nums text-blue-700 mt-1">
                  {fmtL(checkGaugeRes.plateWidthMm, unit, 1)} × {fmtL(checkGaugeRes.plateHeightMm, unit, 1)}
                </div>
                <div className="text-[11px] font-mono text-slate-500 mt-0.5">
                  Includes Ø6.5 mm hang hole
                </div>
              </div>
              <div className="bg-white border border-slate-200 rounded-lg p-3.5">
                <div className="text-[11px] text-slate-500">Check Stations</div>
                <div className="text-2xl font-mono font-bold tabular-nums text-slate-900 mt-1">
                  {checkGaugeRes.slots.length}
                </div>
                <div className="text-[11px] font-mono text-slate-500 mt-0.5">
                  {checkGaugeRes.gaugeType === 'radius-comb'
                    ? 'True convex arc teeth'
                    : checkGaugeRes.gaugeType === 'tube-comb'
                      ? 'Snap-on U-jaw throats'
                      : 'Chamfered go/no-go slots'}
                </div>
              </div>
              <div className="bg-white border border-slate-200 rounded-lg p-3.5">
                <div className="text-[11px] text-slate-500">Clearance / Kerf Net</div>
                <div className="text-2xl font-mono font-bold tabular-nums text-emerald-700 mt-1">
                  {(checkGaugeInput.clearanceMm - checkGaugeInput.kerfCompMm >= 0 ? '+' : '')}
                  {(checkGaugeInput.clearanceMm - checkGaugeInput.kerfCompMm).toFixed(2)} mm
                </div>
                <div className="text-[11px] font-mono text-slate-500 mt-0.5">
                  Clr +{checkGaugeInput.clearanceMm.toFixed(2)} / Kerf -{checkGaugeInput.kerfCompMm.toFixed(2)}
                </div>
              </div>
              <div className="bg-white border border-slate-200 rounded-lg p-3.5">
                <div className="text-[11px] text-slate-500">1:1 Print Calibration</div>
                <div className="text-2xl font-mono font-bold tabular-nums text-slate-900 mt-1">
                  50.00 mm
                </div>
                <div className="text-[11px] font-mono text-slate-500 mt-0.5">
                  Verify HTML bar with calipers
                </div>
              </div>
            </div>
          )}

          {/* Live Geometric SVG Blueprint */}
          <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="flex items-center justify-between px-4 py-2.5 bg-slate-50 border-b border-slate-200">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-900">
                <Compass className="w-4 h-4 text-blue-600" />
                <span>Interactive Geometric Construction Blueprint</span>
              </div>
              <span className="text-[11px] font-mono text-slate-500">100% Analytical Geometry</span>
            </div>
            <div className="p-3 bg-white">
              {mode === 'circle-center' && (
                <CircleCenterSvg input={circleInput} res={circleRes} unit={unit} />
              )}
              {mode === 'trilateration' && <TrilaterationSvg res={trilatRes} unit={unit} />}
              {mode === 'diagonal-rule' && (
                <DiagonalRuleSvg input={diagInput} res={diagRes} unit={unit} />
              )}
              {mode === 'string-ellipse' && <StringEllipseSvg res={ellipseRes} unit={unit} />}
              {mode === 'divider-pcd' && (
                <DividerPcdSvg input={pcdInput} res={pcdRes} unit={unit} />
              )}
              {mode === 'tube-reverse' && (
                <TubeReverseSvg input={tubeInput} res={tubeRes} unit={unit} />
              )}
              {mode === 'compound-mitre' && (
                <CompoundMitreSvg input={compoundInput} res={compoundRes} unit={unit} />
              )}
              {mode === 'check-gauges' && (
                <div
                  className="w-full"
                  dangerouslySetInnerHTML={{
                    __html: buildCheckGaugeSvgMarkup(checkGaugeRes, false),
                  }}
                />
              )}
            </div>
          </div>

          {/* Warnings (Tube Reverse / Compound Mitre) */}
          {mode === 'tube-reverse' && tubeRes.warnings.length > 0 && (
            <div className="bg-amber-50 border border-amber-300 rounded-lg p-3.5 space-y-1">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-950">
                <AlertTriangle className="w-4 h-4 text-amber-600" />
                Measurement Audit
              </div>
              {tubeRes.warnings.map((w, i) => (
                <p key={i} className="text-xs text-amber-900">
                  {w}
                </p>
              ))}
            </div>
          )}

          {mode === 'compound-mitre' && compoundRes.warnings.length > 0 && (
            <div className="bg-amber-50 border border-amber-300 rounded-lg p-3.5 space-y-1">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-950">
                <AlertTriangle className="w-4 h-4 text-amber-600" />
                Saw Capacity Notice
              </div>
              {compoundRes.warnings.map((w, i) => (
                <p key={i} className="text-xs text-amber-900">
                  {w}
                </p>
              ))}
            </div>
          )}

          {mode === 'compound-mitre' && compoundRes.subMode === 'rhs-brace' && (
            <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
              <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-900">
                4-Face RHS Corner Scribe Setbacks (Measure From Square Datum Line Around Tube)
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-600 bg-slate-50/50">
                      <th className="py-2 px-3">Corner</th>
                      <th className="py-2 px-3">Perimeter Distance (u)</th>
                      <th className="py-2 px-3">Axial Setback (s)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-mono tabular-nums">
                    {compoundRes.wrapProfilePoints.map((pt, idx) => (
                      <tr key={idx}>
                        <td className="py-2 px-3 font-sans font-medium text-slate-900">{pt.cornerLabel}</td>
                        <td className="py-2 px-3">{fmtL(pt.uMm, unit, 1)}</td>
                        <td className="py-2 px-3 font-semibold text-blue-700">+{fmtL(pt.sMm, unit, 2)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Coordinate Table for Trilateration & Divider PCD */}
          {mode === 'trilateration' && (
            <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
              <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-900">
                Solved DRO / CAD Coordinates (Origin at Datum A = 0, 0)
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-600 bg-slate-50/50">
                      <th className="py-2 px-3">Hole</th>
                      <th className="py-2 px-3">r₁ from A</th>
                      <th className="py-2 px-3">r₂ from B</th>
                      <th className="py-2 px-3">X Coord</th>
                      <th className="py-2 px-3">Y Coord</th>
                      <th className="py-2 px-3">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-mono tabular-nums">
                    {trilatRes.solvedHoles.map((h) => (
                      <tr key={h.id}>
                        <td className="py-2 px-3 font-sans font-medium text-slate-900">{h.label}</td>
                        <td className="py-2 px-3">{fmtL(h.distFromAMm, unit, 1)}</td>
                        <td className="py-2 px-3">{fmtL(h.distFromBMm, unit, 1)}</td>
                        <td className="py-2 px-3 font-semibold text-blue-700">
                          {h.valid ? fmtL(h.xMm, unit, 2) : '—'}
                        </td>
                        <td className="py-2 px-3 font-semibold text-blue-700">
                          {h.valid ? fmtL(h.yMm, unit, 2) : '—'}
                        </td>
                        <td className="py-2 px-3 font-sans">
                          {h.valid ? (
                            <span className="text-emerald-700 font-medium">Valid</span>
                          ) : (
                            <span className="text-red-600 font-medium">{h.errorMsg}</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {mode === 'divider-pcd' && (
            <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
              <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-900">
                Bolt-Circle Hole Coordinates (Origin at Hub Center)
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-600 bg-slate-50/50">
                      <th className="py-2 px-3">Hole #</th>
                      <th className="py-2 px-3">Angle</th>
                      <th className="py-2 px-3">X Coordinate</th>
                      <th className="py-2 px-3">Y Coordinate</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-mono tabular-nums">
                    {pcdRes.holes.map((h) => (
                      <tr key={h.index}>
                        <td className="py-2 px-3 font-semibold text-slate-900">#{h.index}</td>
                        <td className="py-2 px-3">{h.angleDeg.toFixed(1)}°</td>
                        <td className="py-2 px-3 text-blue-700">{fmtL(h.xMm, unit, 2)}</td>
                        <td className="py-2 px-3 text-blue-700">{fmtL(h.yMm, unit, 2)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Equations Verifier Drawer */}
          {activeEquations.length > 0 && (
            <EquationsVerifierDrawer
              title="Verified Shop Geometry Equations"
              subtitle="Exact closed-form Euclidean & trigonometric derivations"
              equations={activeEquations}
            />
          )}
        </div>
      </div>
    </div>
  );
};
