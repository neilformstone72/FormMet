import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  CircleDot,
  Compass,
  Download,
  FoldHorizontal,
  Layers,
  Printer,
  RotateCcw,
  Ruler,
  ShieldAlert,
} from 'lucide-react';
import { UnitSystem } from '../types/engineering';
import {
  buildCoachbuildingSheetHtml,
  calculateCompoundCurve,
  calculateEdgeSeam,
  COACH_MATERIALS,
  CoachbuildingMode,
  CoachMaterialId,
  COMPOUND_CURVE_PRESETS,
  CompoundCurveInput,
  CompoundCurveResult,
  createDefaultCompoundCurveInput,
  createDefaultEdgeSeamInput,
  EDGE_SEAM_PRESETS,
  EdgeSeamInput,
  EdgeSeamResult,
  EdgeSeamType,
  STANDARD_ENGLISH_WHEEL_ANVILS,
} from '../utils/coachbuildingMath';
import {
  buildPunchingDieSheetHtml,
  calculatePunchingDie,
  createDefaultPunchingDieInput,
  PUNCHING_DIE_PRESETS,
  PunchingDieInput,
} from '../utils/punchingDieMath';
import { EquationsVerifierDrawer } from './EquationsVerifierDrawer';
import { PunchingDiePanel } from './PunchingDiePanel';

export interface CoachbuildingWorkspaceState {
  mode: CoachbuildingMode;
  curveInput: CompoundCurveInput;
  seamInput: EdgeSeamInput;
  punchInput: PunchingDieInput;
}

interface CoachbuildingWorkspaceProps {
  unit: UnitSystem;
  onUnitChange: (unit: UnitSystem) => void;
  state: CoachbuildingWorkspaceState;
  onChange: (next: CoachbuildingWorkspaceState) => void;
  onReset: () => void;
}

const MM_PER_IN = 25.4;

function toDisplayLen(mm: number, unit: UnitSystem, decMm = 1): number {
  if (unit === 'in') {
    return Number((mm / MM_PER_IN).toFixed(decMm + 2));
  }
  return Number(mm.toFixed(decMm));
}

function fromDisplayLen(val: number, unit: UnitSystem): number {
  if (!Number.isFinite(val)) return 0;
  return unit === 'in' ? val * MM_PER_IN : val;
}

function fmtLen(mm: number, unit: UnitSystem, decMm = 1): string {
  if (unit === 'in') {
    return `${(mm / MM_PER_IN).toFixed(decMm + 2)} in`;
  }
  return `${mm.toFixed(decMm)} mm`;
}

// ============================================================================
// SVG DIAGRAM 1: COMPOUND-CURVE ELEVATION & STRETCH/SHRINK MAP
// ============================================================================

const CompoundCurveBlueprint: React.FC<{
  input: CompoundCurveInput;
  result: CompoundCurveResult;
  unit: UnitSystem;
}> = ({ input, result, unit }) => {
  const W = 740;
  const H = 310;

  // Left viewport: X & Y station buck profiles
  const buildProfilePath = (
    stations: CompoundCurveResult['xStations'],
    chordMm: number,
    baseY: number,
    leftX: number,
    drawW: number,
    maxZMm: number
  ) => {
    const zScale = Math.min(48 / Math.max(10, maxZMm), 1.4);
    const pts = stations.map((s) => {
      const px = leftX + (s.fromEdgeMm / Math.max(1, chordMm)) * drawW;
      const py = baseY - s.heightMm * zScale;
      return { px, py, s };
    });
    const d = pts
      .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.px.toFixed(1)} ${p.py.toFixed(1)}`)
      .join(' ');
    return { d, pts, zScale };
  };

  const maxAbsCrown = Math.max(
    12,
    Math.abs(input.crownXMm),
    Math.abs(input.crownYMm)
  );
  const xProf = buildProfilePath(result.xStations, input.panelLengthMm, 118, 42, 300, maxAbsCrown);
  const yProf = buildProfilePath(result.yStations, input.panelWidthMm, 248, 42, 300, maxAbsCrown);

  // Right viewport: Plan-View Stretch / Shrink Map & Wheeling Track Lines
  const mapCx = 556;
  const mapCy = 152;
  const aspect = Math.min(1.6, Math.max(0.55, input.panelLengthMm / Math.max(20, input.panelWidthMm)));
  const panelW = aspect >= 1 ? 220 : 220 * aspect;
  const panelH = aspect >= 1 ? 220 / aspect : 220;
  const pLeft = mapCx - panelW * 0.5;
  const pTop = mapCy - panelH * 0.5;
  const trimPad = 14;

  const isDome = result.surfaceType === 'synclastic-dome';
  const isSaddle = result.surfaceType === 'anticlastic-saddle';
  const trackAlongX =
    result.radiusXMm !== null &&
    (result.radiusYMm === null || result.radiusXMm <= result.radiusYMm);

  return (
    <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
      <div className="px-4 py-2.5 border-b border-slate-200 bg-slate-50/70 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-xs font-semibold text-slate-800">
            Station-Buck Profiles &amp; Shrink / Stretch Zone Map
          </h3>
          <p className="text-[11px] text-slate-500">
            {result.surfaceLabel} · Gaussian K = {result.gaussianCurvatureK.toExponential(2)} mm⁻²
          </p>
        </div>
        <span className="text-[11px] font-mono text-slate-600 tabular-nums">
          Blank {fmtLen(result.blankLengthMm, unit, 1)} × {fmtLen(result.blankWidthMm, unit, 1)}
        </span>
      </div>

      <div className="p-3 bg-white">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="w-full h-auto max-h-[320px] select-none"
          role="img"
          aria-label="Compound curve buck profiles and shrink stretch map"
        >
          <defs>
            <pattern id="cb-grid" width="20" height="20" patternUnits="userSpaceOnUse">
              <path d="M 20 0 L 0 0 0 20" fill="none" stroke="#f1f5f9" strokeWidth="1" />
            </pattern>
          </defs>

          <rect x="0" y="0" width={W} height={H} fill="url(#cb-grid)" />
          <rect x="1" y="1" width={W - 2} height={H - 2} fill="none" stroke="#e2e8f0" strokeWidth="1" />

          {/* Divider between Elevation Profiles & Plan Map */}
          <line x1="382" y1="14" x2="382" y2={H - 14} stroke="#cbd5e1" strokeWidth="1" strokeDasharray="4 4" />

          {/* LEFT TOP: Longitudinal X Buck Profile */}
          <text x="42" y="26" fontSize="10.5" fontWeight="700" fill="#0f172a">
            Longitudinal Buck Profile (X · Chord {fmtLen(input.panelLengthMm, unit, 0)})
          </text>
          <text x="342" y="26" textAnchor="end" fontSize="10" fontFamily="ui-monospace, monospace" fill="#2563eb">
            Rx = {result.radiusXMm ? fmtLen(result.radiusXMm, unit, 0) : 'Flat'}
          </text>

          {/* Chord baseline */}
          <line x1="42" y1="118" x2="342" y2="118" stroke="#94a3b8" strokeWidth="1" strokeDasharray="5 3" />
          {/* Station vertical risers */}
          {xProf.pts.map((p) => (
            <g key={`x-${p.s.stationIndex}`}>
              <line x1={p.px} y1="118" x2={p.px} y2={p.py} stroke="#cbd5e1" strokeWidth="0.9" />
              <circle cx={p.px} cy={p.py} r="2.2" fill="#2563eb" />
            </g>
          ))}
          <path d={xProf.d} fill="none" stroke="#1d4ed8" strokeWidth="2.2" />
          <text x="192" y="135" textAnchor="middle" fontSize="9.5" fontFamily="ui-monospace, monospace" fill="#475569">
            Crown hx = {input.crownXMm >= 0 ? '+' : ''}{fmtLen(input.crownXMm, unit, 1)} · Arc Sx = {fmtLen(result.arcLengthXMm, unit, 1)}
          </text>

          {/* LEFT BOTTOM: Transverse Y Buck Profile */}
          <text x="42" y="166" fontSize="10.5" fontWeight="700" fill="#0f172a">
            Transverse Buck Profile (Y · Chord {fmtLen(input.panelWidthMm, unit, 0)})
          </text>
          <text x="342" y="166" textAnchor="end" fontSize="10" fontFamily="ui-monospace, monospace" fill="#0f766e">
            Ry = {result.radiusYMm ? fmtLen(result.radiusYMm, unit, 0) : 'Flat'}
          </text>

          <line x1="42" y1="248" x2="342" y2="248" stroke="#94a3b8" strokeWidth="1" strokeDasharray="5 3" />
          {yProf.pts.map((p) => (
            <g key={`y-${p.s.stationIndex}`}>
              <line x1={p.px} y1="248" x2={p.px} y2={p.py} stroke="#cbd5e1" strokeWidth="0.9" />
              <circle cx={p.px} cy={p.py} r="2.2" fill="#0f766e" />
            </g>
          ))}
          <path d={yProf.d} fill="none" stroke="#0f766e" strokeWidth="2.2" />
          <text x="192" y="294" textAnchor="middle" fontSize="9.5" fontFamily="ui-monospace, monospace" fill="#475569">
            Crown hy = {input.crownYMm >= 0 ? '+' : ''}{fmtLen(input.crownYMm, unit, 1)} · Arc Sy = {fmtLen(result.arcLengthYMm, unit, 1)}
          </text>

          {/* RIGHT SIDE: Plan-View Stretch/Shrink Map */}
          <text x="556" y="26" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#0f172a">
            Plan-View Stretch / Shrink &amp; Tracking Map
          </text>

          {/* Trim allowance dashed outer blank */}
          <rect
            x={pLeft - trimPad}
            y={pTop - trimPad}
            width={panelW + trimPad * 2}
            height={panelH + trimPad * 2}
            fill="none"
            stroke="#94a3b8"
            strokeWidth="1"
            strokeDasharray="4 3"
            rx="2"
          />
          <text
            x={pLeft - trimPad + 3}
            y={pTop - trimPad - 4}
            fontSize="8.5"
            fontFamily="ui-monospace, monospace"
            fill="#64748b"
          >
            Trim Blank (+{fmtLen(input.trimAllowanceMm, unit, 0)}/side)
          </text>

          {/* Finished Panel Boundary with Zone Shading */}
          <rect
            x={pLeft}
            y={pTop}
            width={panelW}
            height={panelH}
            fill={isDome ? '#fef3c7' : isSaddle ? '#dbeafe' : '#f8fafc'}
            stroke="#0f172a"
            strokeWidth="1.6"
          />

          {/* Inner Core Zone */}
          {(isDome || isSaddle) && (
            <ellipse
              cx={mapCx}
              cy={mapCy}
              rx={panelW * 0.34}
              ry={panelH * 0.34}
              fill={isDome ? '#dbeafe' : '#fef3c7'}
              stroke={isDome ? '#2563eb' : '#d97706'}
              strokeWidth="1.2"
              strokeDasharray="5 3"
            />
          )}

          {/* Primary Wheeling Tracking Lines */}
          {result.surfaceType !== 'flat' &&
            Array.from({ length: 5 }).map((_, idx) => {
              const frac = (idx + 1) / 6;
              return trackAlongX ? (
                <line
                  key={`tr-${idx}`}
                  x1={pLeft + 10}
                  y1={pTop + panelH * frac}
                  x2={pLeft + panelW - 10}
                  y2={pTop + panelH * frac}
                  stroke="#334155"
                  strokeWidth="0.7"
                  strokeDasharray="3 4"
                  opacity="0.55"
                />
              ) : (
                <line
                  key={`tr-${idx}`}
                  x1={pLeft + panelW * frac}
                  y1={pTop + 10}
                  x2={pLeft + panelW * frac}
                  y2={pTop + panelH - 10}
                  stroke="#334155"
                  strokeWidth="0.7"
                  strokeDasharray="3 4"
                  opacity="0.55"
                />
              );
            })}

          {/* Zone Text Labels */}
          <text
            x={mapCx}
            y={mapCy + 3}
            textAnchor="middle"
            fontSize="10"
            fontWeight="700"
            fontFamily="ui-monospace, monospace"
            fill={isDome ? '#1d4ed8' : isSaddle ? '#b45309' : '#475569'}
          >
            CENTER: {result.stretchShrinkMap.centerAction.toUpperCase()}
          </text>
          <text
            x={mapCx}
            y={pTop + 13}
            textAnchor="middle"
            fontSize="9"
            fontWeight="600"
            fontFamily="ui-monospace, monospace"
            fill={isDome ? '#b45309' : isSaddle ? '#1d4ed8' : '#475569'}
          >
            EDGE: {result.stretchShrinkMap.perimeterAction.toUpperCase()}
          </text>

          {/* Legend Strip */}
          <text
            x="556"
            y="294"
            textAnchor="middle"
            fontSize="9.5"
            fontFamily="ui-monospace, monospace"
            fill="#475569"
          >
            Dashed tracks = 1st wheel pass ({trackAlongX ? 'along X' : 'along Y'}) · Then cross 45°
          </text>
        </svg>
      </div>
    </div>
  );
};

// ============================================================================
// SVG DIAGRAM 2: EDGE FINISHING & LOCK SEAM CROSS-SECTION BLUEPRINT
// ============================================================================

const EdgeSeamBlueprint: React.FC<{
  input: EdgeSeamInput;
  result: EdgeSeamResult;
  unit: UnitSystem;
}> = ({ input, result, unit }) => {
  const W = 720;
  const H = 260;

  const renderSection = () => {
    switch (input.seamType) {
      case 'closed-hem':
        return (
          <g>
            {/* Main web + 180° flattened fold */}
            <path
              d="M 110 132 L 430 132 A 11 11 0 0 0 430 110 L 295 110"
              fill="none"
              stroke="#0f172a"
              strokeWidth="12"
              strokeLinecap="butt"
            />
            <path
              d="M 110 132 L 430 132 A 11 11 0 0 0 430 110 L 295 110"
              fill="none"
              stroke="#cbd5e1"
              strokeWidth="8"
              strokeLinecap="butt"
            />
            <line x1="295" y1="86" x2="441" y2="86" stroke="#2563eb" strokeWidth="1.2" />
            <text x="368" y="79" textAnchor="middle" fontSize="10.5" fontWeight="700" fontFamily="ui-monospace, monospace" fill="#1d4ed8">
              Return L = {fmtLen(input.hemReturnMm, unit, 1)}
            </text>
            <text x="462" y="125" fontSize="10.5" fontWeight="700" fontFamily="ui-monospace, monospace" fill="#0f172a">
              Stack = 2t ({fmtLen(result.finishedEdgeThicknessMm, unit, 2)})
            </text>
            <text x="115" y="162" fontSize="10" fontFamily="ui-monospace, monospace" fill="#475569">
              Main Panel Web · BD = {fmtLen(result.bendDeductionMm ?? 0, unit, 2)}
            </text>
          </g>
        );

      case 'open-hem':
        return (
          <g>
            <path
              d="M 110 144 L 420 144 A 24 24 0 0 0 420 96 L 285 96"
              fill="none"
              stroke="#0f172a"
              strokeWidth="12"
            />
            <path
              d="M 110 144 L 420 144 A 24 24 0 0 0 420 96 L 285 96"
              fill="none"
              stroke="#cbd5e1"
              strokeWidth="8"
            />
            {/* Air gap arrows */}
            <line x1="340" y1="103" x2="340" y2="137" stroke="#d97706" strokeWidth="1.4" strokeDasharray="3 2" />
            <text x="352" y="124" fontSize="10" fontWeight="700" fontFamily="ui-monospace, monospace" fill="#b45309">
              Gap g = {fmtLen(input.openHemGapMm, unit, 2)} (Ri = {fmtLen(result.insideBendRadiusMm, unit, 2)})
            </text>
            <text x="460" y="124" fontSize="10.5" fontWeight="700" fontFamily="ui-monospace, monospace" fill="#0f172a">
              Stack = {fmtLen(result.finishedEdgeThicknessMm, unit, 2)}
            </text>
            <text x="285" y="76" fontSize="10.5" fontWeight="700" fontFamily="ui-monospace, monospace" fill="#1d4ed8">
              Hem Return L = {fmtLen(input.hemReturnMm, unit, 1)}
            </text>
          </g>
        );

      case 'teardrop-hem':
        return (
          <g>
            <path
              d="M 110 144 L 415 144 C 462 144 468 74 415 74 C 378 74 374 114 352 132 L 290 132"
              fill="none"
              stroke="#0f172a"
              strokeWidth="12"
            />
            <path
              d="M 110 144 L 415 144 C 462 144 468 74 415 74 C 378 74 374 114 352 132 L 290 132"
              fill="none"
              stroke="#cbd5e1"
              strokeWidth="8"
            />
            <circle cx="416" cy="109" r="24" fill="none" stroke="#2563eb" strokeWidth="1" strokeDasharray="4 3" />
            <text x="470" y="106" fontSize="10.5" fontWeight="700" fontFamily="ui-monospace, monospace" fill="#1d4ed8">
              Loop Ø{fmtLen(input.teardropDiaMm, unit, 1)} ({input.teardropAngleDeg}°)
            </text>
            <text x="470" y="124" fontSize="10" fontFamily="ui-monospace, monospace" fill="#0f172a">
              Outer Bead = {fmtLen(result.finishedEdgeThicknessMm, unit, 2)}
            </text>
            <text x="290" y="168" fontSize="10" fontFamily="ui-monospace, monospace" fill="#475569">
              Tail seats flush onto back face · Zero sharp crease
            </text>
          </g>
        );

      case 'wired-edge': {
        const isTucked = input.wireWrapMode === 'tucked-315';
        return (
          <g>
            {/* Solid Wire Core */}
            <circle cx="420" cy="106" r="30" fill="#94a3b8" stroke="#334155" strokeWidth="1.5" />
            <line x1="399" y1="85" x2="441" y2="127" stroke="#475569" strokeWidth="1" />
            <line x1="441" y1="85" x2="399" y2="127" stroke="#475569" strokeWidth="1" />
            <text x="420" y="110" textAnchor="middle" fontSize="10" fontWeight="700" fontFamily="ui-monospace, monospace" fill="#ffffff">
              Ø{fmtLen(input.wireDiaMm, unit, 1)}
            </text>

            {/* Sheet wrapped around wire */}
            <path
              d={
                isTucked
                  ? 'M 110 142 L 420 142 A 36 36 0 1 0 385 112 L 392 128'
                  : 'M 110 142 L 420 142 A 36 36 0 1 0 384 106'
              }
              fill="none"
              stroke="#0f172a"
              strokeWidth="11"
            />
            <path
              d={
                isTucked
                  ? 'M 110 142 L 420 142 A 36 36 0 1 0 385 112 L 392 128'
                  : 'M 110 142 L 420 142 A 36 36 0 1 0 384 106'
              }
              fill="none"
              stroke="#cbd5e1"
              strokeWidth="7"
            />

            <text x="476" y="96" fontSize="10.5" fontWeight="700" fontFamily="ui-monospace, monospace" fill="#1d4ed8">
              Wrap Allowance +{fmtLen(result.edgeAllowanceSideAMm, unit, 2)}
            </text>
            <text x="476" y="114" fontSize="10" fontFamily="ui-monospace, monospace" fill="#0f172a">
              Finished Bead OD = {fmtLen(result.finishedEdgeThicknessMm, unit, 2)}
            </text>
            <text x="476" y="132" fontSize="10" fontFamily="ui-monospace, monospace" fill="#b45309">
              1st 90° Step = {fmtLen(result.scribeLineOffsetMm, unit, 2)} (dw + t)
            </text>
            <text x="115" y="166" fontSize="10" fontFamily="ui-monospace, monospace" fill="#475569">
              Reinforcement wire pre-curved to panel contour · {isTucked ? '315° locked tuck' : '270° semi-enclosed'}
            </text>
          </g>
        );
      }

      case 'grooved-lock':
        return (
          <g>
            {/* Side A (Left sheet hooking right & back) */}
            <path
              d="M 90 128 L 320 128 L 335 112 L 430 112 A 7 7 0 0 1 430 126 L 348 126"
              fill="none"
              stroke="#0f172a"
              strokeWidth="8"
            />
            {/* Side B (Right sheet hooking left & under) */}
            <path
              d="M 630 128 L 442 128 L 430 142 L 335 142 A 7 7 0 0 1 335 128 L 418 128"
              fill="none"
              stroke="#2563eb"
              strokeWidth="8"
            />
            <line x1="335" y1="88" x2="430" y2="88" stroke="#0f172a" strokeWidth="1.2" />
            <text x="382" y="80" textAnchor="middle" fontSize="10.5" fontWeight="700" fontFamily="ui-monospace, monospace" fill="#0f172a">
              Seam Width Ws = {fmtLen(input.seamWidthMm, unit, 1)}
            </text>
            <text x="200" y="168" textAnchor="middle" fontSize="10" fontWeight="600" fontFamily="ui-monospace, monospace" fill="#0f172a">
              Side A: +{fmtLen(result.edgeAllowanceSideAMm, unit, 1)} (1.5×Ws)
            </text>
            <text x="530" y="168" textAnchor="middle" fontSize="10" fontWeight="600" fontFamily="ui-monospace, monospace" fill="#1d4ed8">
              Side B: +{fmtLen(result.edgeAllowanceSideBMm ?? 0, unit, 1)} (1.5×Ws)
            </text>
          </g>
        );

      case 'pittsburgh-lock':
        return (
          <g>
            {/* Female Pocket (Side A — horizontal panel with U-pocket + hammer-over lip) */}
            <path
              d="M 110 144 L 380 144 L 380 94 L 364 94 L 364 132 L 348 132 L 348 64"
              fill="none"
              stroke="#0f172a"
              strokeWidth="8"
            />
            {/* Hammer-over dashed closed position */}
            <path
              d="M 348 94 L 408 94"
              fill="none"
              stroke="#d97706"
              strokeWidth="3.5"
              strokeDasharray="5 3"
            />
            {/* Male Flange (Side B — vertical duct wall with 90° insert tab) */}
            <path
              d="M 420 56 L 420 132 L 372 132"
              fill="none"
              stroke="#2563eb"
              strokeWidth="8"
            />
            <text x="240" y="168" textAnchor="middle" fontSize="10" fontWeight="600" fontFamily="ui-monospace, monospace" fill="#0f172a">
              Side A Female Pocket: +{fmtLen(result.edgeAllowanceSideAMm, unit, 1)} (2P + lip)
            </text>
            <text x="442" y="76" fontSize="10" fontWeight="600" fontFamily="ui-monospace, monospace" fill="#1d4ed8">
              Side B Male Flange: +{fmtLen(result.edgeAllowanceSideBMm ?? 0, unit, 1)}
            </text>
            <text x="442" y="98" fontSize="10" fontWeight="600" fontFamily="ui-monospace, monospace" fill="#b45309">
              Hammer {fmtLen(input.pittsburghLipMm, unit, 1)} lip flat → locks corner
            </text>
          </g>
        );

      case 'standing-seam':
        return (
          <g>
            {/* Side A Short Standing Leg */}
            <path
              d="M 110 156 L 348 156 L 348 76 L 382 76"
              fill="none"
              stroke="#0f172a"
              strokeWidth="8"
            />
            {/* Side B Long Wrapping Leg */}
            <path
              d="M 610 156 L 364 156 L 364 62 L 398 62 L 398 92 L 378 92"
              fill="none"
              stroke="#2563eb"
              strokeWidth="8"
            />
            <text x="230" y="178" textAnchor="middle" fontSize="10" fontWeight="600" fontFamily="ui-monospace, monospace" fill="#0f172a">
              Side A Short: +{fmtLen(result.edgeAllowanceSideAMm, unit, 1)} (H + w)
            </text>
            <text x="500" y="178" textAnchor="middle" fontSize="10" fontWeight="600" fontFamily="ui-monospace, monospace" fill="#1d4ed8">
              Side B Long: +{fmtLen(result.edgeAllowanceSideBMm ?? 0, unit, 1)} (H + 2w)
            </text>
            <text x="424" y="116" fontSize="10" fontFamily="ui-monospace, monospace" fill="#475569">
              Standing Rib H = {fmtLen(input.standingHeightMm, unit, 1)}
            </text>
          </g>
        );

      default:
        // double-corner-seam
        return (
          <g>
            {/* Side A Single Edge */}
            <path
              d="M 140 152 L 376 152 L 376 92"
              fill="none"
              stroke="#0f172a"
              strokeWidth="8"
            />
            {/* Side B Double Edge folded around corner */}
            <path
              d="M 392 48 L 392 166 L 360 166 L 360 100 L 376 100"
              fill="none"
              stroke="#2563eb"
              strokeWidth="8"
            />
            <text x="240" y="182" textAnchor="middle" fontSize="10" fontWeight="600" fontFamily="ui-monospace, monospace" fill="#0f172a">
              Side A Single: +{fmtLen(result.edgeAllowanceSideAMm, unit, 1)} (1×Ws)
            </text>
            <text x="420" y="112" fontSize="10" fontWeight="600" fontFamily="ui-monospace, monospace" fill="#1d4ed8">
              Side B Double: +{fmtLen(result.edgeAllowanceSideBMm ?? 0, unit, 1)} (2×Ws)
            </text>
            <text x="420" y="132" fontSize="10" fontFamily="ui-monospace, monospace" fill="#475569">
              Finished 4t flush corner ({fmtLen(result.finishedEdgeThicknessMm, unit, 2)})
            </text>
          </g>
        );
    }
  };

  return (
    <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
      <div className="px-4 py-2.5 border-b border-slate-200 bg-slate-50/70 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-xs font-semibold text-slate-800">
            Edge / Seam Cross-Section &amp; Flat-Blank Scribe Layout
          </h3>
          <p className="text-[11px] text-slate-500">
            {result.seamLabel} · {result.material.shortName} ({fmtLen(input.thicknessMm, unit, 2)})
          </p>
        </div>
        <span className="text-[11px] font-mono text-slate-600 tabular-nums">
          Scribe Offset: {fmtLen(result.scribeLineOffsetMm, unit, 2)}
        </span>
      </div>

      <div className="p-3 bg-white">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="w-full h-auto max-h-[265px] select-none"
          role="img"
          aria-label="Sheet metal edge and lock seam cross section"
        >
          <defs>
            <pattern id="es-grid" width="20" height="20" patternUnits="userSpaceOnUse">
              <path d="M 20 0 L 0 0 0 20" fill="none" stroke="#f1f5f9" strokeWidth="1" />
            </pattern>
          </defs>
          <rect x="0" y="0" width={W} height={H} fill="url(#es-grid)" />
          <rect x="1" y="1" width={W - 2} height={H - 2} fill="none" stroke="#e2e8f0" strokeWidth="1" />

          {renderSection()}

          {/* Bottom Flat-Blank Scribe Strip */}
          <g transform="translate(60, 206)">
            <rect x="0" y="0" width="460" height="24" fill="#f8fafc" stroke="#64748b" strokeWidth="1.2" />
            <rect x="460" y="0" width="140" height="24" fill="#dbeafe" stroke="#2563eb" strokeWidth="1.2" />
            <line x1="460" y1="-6" x2="460" y2="30" stroke="#dc2626" strokeWidth="1.2" strokeDasharray="4 2" />
            <text x="230" y="15.5" textAnchor="middle" fontSize="10" fontFamily="ui-monospace, monospace" fill="#334155">
              Nominal Web = {fmtLen(input.mainWebMm, unit, 1)}
            </text>
            <text x="530" y="15.5" textAnchor="middle" fontSize="10" fontWeight="700" fontFamily="ui-monospace, monospace" fill="#1d4ed8">
              +{fmtLen(result.edgeAllowanceSideAMm, unit, 2)}
            </text>
            <text x="300" y="42" textAnchor="middle" fontSize="9.5" fontFamily="ui-monospace, monospace" fill="#475569">
              Total Flat Cut Length (Side A) = {fmtLen(result.totalFlatBlankSideAMm, unit, 2)}
              {result.totalFlatBlankSideBMm !== null
                ? `  ·  Mating Side B Flat = ${fmtLen(result.totalFlatBlankSideBMm, unit, 2)}`
                : ''}
            </text>
          </g>
        </svg>
      </div>
    </div>
  );
};

// ============================================================================
// MAIN WORKSPACE COMPONENT
// ============================================================================

export const CoachbuildingWorkspace: React.FC<CoachbuildingWorkspaceProps> = ({
  unit,
  onUnitChange,
  state,
  onChange,
  onReset,
}) => {
  const [stationAxisView, setStationAxisView] = useState<'both' | 'x' | 'y'>('both');

  const mode = state.mode ?? 'compound-curve';
  const curveInput = state.curveInput ?? createDefaultCompoundCurveInput();
  const seamInput = state.seamInput ?? createDefaultEdgeSeamInput();
  const punchInput = state.punchInput ?? createDefaultPunchingDieInput();

  const curveResult = useMemo(
    () => calculateCompoundCurve(curveInput, unit),
    [curveInput, unit]
  );
  const seamResult = useMemo(
    () => calculateEdgeSeam(seamInput, unit),
    [seamInput, unit]
  );
  const punchResult = useMemo(
    () => calculatePunchingDie(punchInput, unit),
    [punchInput, unit]
  );

  const patchCurve = (patch: Partial<CompoundCurveInput>) => {
    onChange({ ...state, curveInput: { ...curveInput, ...patch } });
  };

  const patchSeam = (patch: Partial<EdgeSeamInput>) => {
    onChange({ ...state, seamInput: { ...seamInput, ...patch } });
  };

  const patchPunch = (patch: Partial<PunchingDieInput>) => {
    onChange({ ...state, punchInput: { ...punchInput, ...patch } });
  };

  const handleDownloadShopSheet = () => {
    const html =
      mode === 'punching-dies'
        ? buildPunchingDieSheetHtml(punchInput, punchResult, unit)
        : buildCoachbuildingSheetHtml(
            mode,
            curveInput,
            curveResult,
            seamInput,
            seamResult,
            unit
          );
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download =
      mode === 'compound-curve'
        ? `formmetal-compound-curve-${Math.round(curveInput.panelLengthMm)}x${Math.round(curveInput.panelWidthMm)}.html`
        : mode === 'edge-seams'
          ? `formmetal-edge-${seamInput.seamType}.html`
          : `formmetal-punch-die-${punchInput.shapeType}-${Math.round(
              punchInput.shapeType === 'round' ? punchInput.diameterMm : punchInput.slotWidthMm
            )}mm.html`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const unitLabel = unit === 'in' ? 'in' : 'mm';

  const riskBadge =
    seamResult.bendCrackingRisk === 'high-risk'
      ? { cls: 'bg-red-50 text-red-800 border-red-200', label: 'High Crack Risk' }
      : seamResult.bendCrackingRisk === 'caution'
        ? { cls: 'bg-amber-50 text-amber-800 border-amber-200', label: 'Tight Radius Caution' }
        : { cls: 'bg-emerald-50 text-emerald-800 border-emerald-200', label: 'Safe Bend Strain' };

  return (
    <div className="space-y-4">
      {/* Header Command Bar */}
      <div className="bg-white border border-slate-200 rounded-lg p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-lg font-bold text-slate-900 tracking-tight">
              Coachbuilding &amp; Edge Forming
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Compound-Curve English Wheel · Hems, Wired Edges &amp; SMACNA Seams · Punching &amp; Shear-Grind Dies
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
              onClick={handleDownloadShopSheet}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-md transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Shop Sheet (HTML)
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
              onClick={() => onChange({ ...state, mode: 'compound-curve' })}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded font-medium transition-colors cursor-pointer ${
                mode === 'compound-curve'
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Compass className="w-3.5 h-3.5" />
              1. Compound-Curve Shaping
            </button>
            <button
              type="button"
              onClick={() => onChange({ ...state, mode: 'edge-seams' })}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded font-medium transition-colors cursor-pointer ${
                mode === 'edge-seams'
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <FoldHorizontal className="w-3.5 h-3.5" />
              2. Hems, Wired Edges &amp; Lock Seams
            </button>
            <button
              type="button"
              onClick={() => onChange({ ...state, mode: 'punching-dies' })}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded font-medium transition-colors cursor-pointer ${
                mode === 'punching-dies'
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <CircleDot className="w-3.5 h-3.5" />
              3. Punching &amp; Shear-Grind Dies
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-medium text-slate-500 mr-1">Presets:</span>
            {mode === 'compound-curve'
              ? COMPOUND_CURVE_PRESETS.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => patchCurve(p.patch)}
                    title={p.summary}
                    className="px-2.5 py-1 text-[11px] font-medium text-slate-700 bg-slate-50 hover:bg-blue-50 hover:text-blue-700 border border-slate-200 hover:border-blue-200 rounded transition-colors cursor-pointer"
                  >
                    {p.label}
                  </button>
                ))
              : mode === 'edge-seams'
                ? EDGE_SEAM_PRESETS.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => patchSeam(p.patch)}
                      className="px-2.5 py-1 text-[11px] font-medium text-slate-700 bg-slate-50 hover:bg-blue-50 hover:text-blue-700 border border-slate-200 hover:border-blue-200 rounded transition-colors cursor-pointer"
                    >
                      {p.label}
                    </button>
                  ))
                : PUNCHING_DIE_PRESETS.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => patchPunch(p.patch)}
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
      {/* MODE 1: COMPOUND-CURVE SHAPING                                      */}
      {/* ================================================================== */}
      {mode === 'compound-curve' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          {/* Left Controls */}
          <div className="lg:col-span-4 space-y-4">
            <section className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-semibold text-slate-800 flex items-center gap-1.5">
                  <Layers className="w-3.5 h-3.5 text-slate-500" />
                  1. Sheet Alloy &amp; Gauge
                </h2>
                <span className="text-[11px] font-mono text-slate-500">
                  Elong. {curveResult.material.elongationPct}%
                </span>
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  Coachbuilding Material
                </label>
                <select
                  value={curveInput.materialId}
                  onChange={(e) =>
                    patchCurve({ materialId: e.target.value as CoachMaterialId })
                  }
                  className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  {Object.values(COACH_MATERIALS).map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name}
                    </option>
                  ))}
                </select>
                <p className="text-[11px] text-slate-500 mt-1">{curveResult.material.shopNote}</p>
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-0.5">
                  Sheet Thickness t ({unitLabel})
                </label>
                <input
                  type="number"
                  step={unit === 'in' ? 0.005 : 0.1}
                  min={unit === 'in' ? 0.015 : 0.4}
                  value={toDisplayLen(curveInput.thicknessMm, unit, 2)}
                  onChange={(e) =>
                    patchCurve({
                      thicknessMm: Math.max(0.4, fromDisplayLen(Number(e.target.value), unit)),
                    })
                  }
                  className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded"
                />
              </div>
            </section>

            <section className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
              <h2 className="text-xs font-semibold text-slate-800 flex items-center gap-1.5">
                <Ruler className="w-3.5 h-3.5 text-slate-500" />
                2. Panel Span, Crown Heights &amp; Buck Pitch
              </h2>

              <p className="text-[11px] text-slate-500 leading-relaxed">
                Enter signed crown heights (sagitta): use <strong>same sign</strong> (+/+ ) for a
                synclastic dome, <strong>opposite signs</strong> (+/-) for an anticlastic saddle, or{' '}
                <strong>0</strong> on one axis for a single-curve sweep.
              </p>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-0.5">
                    Panel Length L ({unitLabel})
                  </label>
                  <input
                    type="number"
                    step={unit === 'in' ? 0.005 : 0.1}
                    value={toDisplayLen(curveInput.panelLengthMm, unit, 1)}
                    onChange={(e) =>
                      patchCurve({
                        panelLengthMm: Math.max(
                          40,
                          fromDisplayLen(Number(e.target.value), unit)
                        ),
                      })
                    }
                    className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-0.5">
                    Panel Width W ({unitLabel})
                  </label>
                  <input
                    type="number"
                    step={unit === 'in' ? 0.005 : 0.1}
                    value={toDisplayLen(curveInput.panelWidthMm, unit, 1)}
                    onChange={(e) =>
                      patchCurve({
                        panelWidthMm: Math.max(
                          40,
                          fromDisplayLen(Number(e.target.value), unit)
                        ),
                      })
                    }
                    className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-0.5">
                    Crown hx Along L ({unitLabel})
                  </label>
                  <input
                    type="number"
                    step={unit === 'in' ? 0.005 : 0.1}
                    value={toDisplayLen(curveInput.crownXMm, unit, 1)}
                    onChange={(e) =>
                      patchCurve({
                        crownXMm: fromDisplayLen(Number(e.target.value), unit),
                      })
                    }
                    className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-0.5">
                    Crown hy Along W ({unitLabel})
                  </label>
                  <input
                    type="number"
                    step={unit === 'in' ? 0.005 : 0.1}
                    value={toDisplayLen(curveInput.crownYMm, unit, 1)}
                    onChange={(e) =>
                      patchCurve({
                        crownYMm: fromDisplayLen(Number(e.target.value), unit),
                      })
                    }
                    className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-0.5">
                    Wheeling Trim / Side ({unitLabel})
                  </label>
                  <input
                    type="number"
                    step={unit === 'in' ? 0.005 : 0.1}
                    min={0}
                    value={toDisplayLen(curveInput.trimAllowanceMm, unit, 1)}
                    onChange={(e) =>
                      patchCurve({
                        trimAllowanceMm: Math.max(
                          0,
                          fromDisplayLen(Number(e.target.value), unit)
                        ),
                      })
                    }
                    className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-0.5">
                    Buck Station Pitch ({unitLabel})
                  </label>
                  <input
                    type="number"
                    step={unit === 'in' ? 0.005 : 0.1}
                    min={unit === 'in' ? 0.5 : 15}
                    value={toDisplayLen(curveInput.stationSpacingMm, unit, 1)}
                    onChange={(e) =>
                      patchCurve({
                        stationSpacingMm: Math.max(
                          15,
                          fromDisplayLen(Number(e.target.value), unit)
                        ),
                      })
                    }
                    className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded"
                  />
                </div>
              </div>
            </section>

            {/* Standard English Wheel Lower Anvil Reference Chart */}
            <section className="bg-white border border-slate-200 rounded-lg p-4 space-y-2.5">
              <h2 className="text-xs font-semibold text-slate-800">
                Standard English Wheel Lower Anvil Chart
              </h2>
              <div className="divide-y divide-slate-100 text-xs">
                {STANDARD_ENGLISH_WHEEL_ANVILS.map((a) => {
                  const isShaping = a.id === curveResult.shapingAnvil.id;
                  const isPlanish = a.id === curveResult.planishingAnvil.id;
                  return (
                    <div
                      key={a.id}
                      className={`py-1.5 px-2 rounded flex items-center justify-between gap-2 ${
                        isShaping || isPlanish ? 'bg-blue-50/70' : ''
                      }`}
                    >
                      <div>
                        <div className="font-mono text-[11px] font-semibold text-slate-900">
                          {a.label}
                        </div>
                        <div className="text-[10.5px] text-slate-500">{a.useCase}</div>
                      </div>
                      {(isShaping || isPlanish) && (
                        <span className="text-[10px] font-semibold text-blue-700 whitespace-nowrap shrink-0">
                          {isShaping && isPlanish
                            ? 'Shape & Planish'
                            : isShaping
                              ? 'Shaping'
                              : 'Planishing'}
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          </div>

          {/* Right Viewport & Results */}
          <div className="lg:col-span-8 space-y-4">
            {curveResult.warnings.length > 0 && (
              <div className="bg-amber-50 border border-amber-300 rounded-lg p-3.5 space-y-1.5">
                <div className="flex items-center gap-2 text-xs font-semibold text-amber-900">
                  <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                  Coachbuilding &amp; Forming Checks ({curveResult.warnings.length})
                </div>
                <ul className="space-y-1 text-xs text-amber-950">
                  {curveResult.warnings.map((w, i) => (
                    <li key={i} className="leading-relaxed">
                      {w}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* 4-KPI Strip */}
            <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
              <div className="bg-white border border-slate-200 rounded-lg p-3.5">
                <div className="text-[11px] font-medium text-slate-500">
                  Shaping / Planish Anvil
                </div>
                <div className="text-lg font-bold font-mono tabular-nums text-slate-900 mt-1">
                  {curveResult.shapingAnvil.imperialLabel}
                  <span className="text-slate-400 font-normal"> → </span>
                  {curveResult.planishingAnvil.imperialLabel}
                </div>
                <div className="text-[11px] font-mono text-slate-500 mt-1">
                  Tightest R ={' '}
                  {curveResult.tightestRadiusMm
                    ? fmtLen(curveResult.tightestRadiusMm, unit, 0)
                    : 'Flat'}
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-lg p-3.5">
                <div className="text-[11px] font-medium text-slate-500">
                  True Area Stretch
                </div>
                <div className="text-xl font-bold font-mono tabular-nums text-slate-900 mt-1">
                  +{curveResult.areaExpansionPct.toFixed(2)}%
                </div>
                <div className="text-[11px] font-mono text-slate-500 mt-1">
                  {curveResult.projectedAreaCm2} → {curveResult.trueSurfaceAreaCm2} cm²
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-lg p-3.5">
                <div className="flex items-center justify-between gap-1">
                  <span className="text-[11px] font-medium text-slate-500">Avg. Final Gauge</span>
                  <span
                    className={`text-[10.5px] font-semibold ${
                      curveResult.thinningPct > 8
                        ? 'text-red-700'
                        : curveResult.thinningPct > 3
                          ? 'text-amber-700'
                          : 'text-emerald-700'
                    }`}
                  >
                    -{curveResult.thinningPct.toFixed(2)}%
                  </span>
                </div>
                <div className="text-xl font-bold font-mono tabular-nums text-slate-900 mt-1">
                  {fmtLen(curveResult.avgFinalThicknessMm, unit, 2)}
                </div>
                <div className="text-[11px] font-mono text-slate-500 mt-1">
                  From {fmtLen(curveInput.thicknessMm, unit, 2)} start
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-lg p-3.5">
                <div className="text-[11px] font-medium text-slate-500">
                  Flat Blank (w/ Trim)
                </div>
                <div className="text-base font-bold font-mono tabular-nums text-slate-900 mt-1.5">
                  {fmtLen(curveResult.blankLengthMm, unit, 0)} ×{' '}
                  {fmtLen(curveResult.blankWidthMm, unit, 0)}
                </div>
                <div className="text-[11px] font-mono text-slate-500 mt-1">
                  Mass ≈ {curveResult.blankMassKg} kg
                </div>
              </div>
            </div>

            {/* Dual Elevation + Stretch/Shrink Map Blueprint */}
            <CompoundCurveBlueprint
              input={curveInput}
              result={curveResult}
              unit={unit}
            />

            {/* Shaping Strategy & Wheeling Plan */}
            <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-xs font-semibold text-slate-800">
                  Metal-Movement &amp; Wheeling Strategy
                </h3>
                <div className="text-[11px] font-mono text-slate-600">
                  Center: <strong>{curveResult.stretchShrinkMap.centerAction}</strong> · Perimeter:{' '}
                  <strong>{curveResult.stretchShrinkMap.perimeterAction}</strong>
                </div>
              </div>
              <p className="text-xs text-slate-700 leading-relaxed">
                {curveResult.stretchShrinkMap.guidance}
              </p>
              <p className="text-xs text-slate-600 leading-relaxed border-t border-slate-100 pt-2">
                <strong className="text-slate-800">Pass &amp; Tracking Sequence: </strong>
                {curveResult.wheelTrackingOrder}
                {curveResult.needsIntermediateAnneal &&
                  ' Plan an intermediate anneal partway through raising to restore ductility.'}
              </p>
            </div>

            {/* Station-Buck Ordinate Coordinate Tables */}
            <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
              <div className="px-4 py-2.5 border-b border-slate-200 bg-slate-50/70 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-xs font-semibold text-slate-800">
                    Station-Buck Ordinate Tables (MDF / Plywood Rib Plot)
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Exact heights above chord plane for cutting check-sweeps &amp; wooden buck ribs
                  </p>
                </div>
                <div className="inline-flex rounded border border-slate-200 bg-white p-0.5 text-[11px] no-print">
                  {(
                    [
                      { id: 'both', label: 'X & Y' },
                      { id: 'x', label: 'X Only' },
                      { id: 'y', label: 'Y Only' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setStationAxisView(opt.id)}
                      className={`px-2 py-0.5 rounded font-medium cursor-pointer ${
                        stationAxisView === opt.id
                          ? 'bg-slate-900 text-white'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div
                className={`grid grid-cols-1 ${
                  stationAxisView === 'both' ? 'md:grid-cols-2 md:divide-x' : ''
                } divide-slate-200`}
              >
                {(stationAxisView === 'both' || stationAxisView === 'x') && (
                  <div className="p-3 overflow-x-auto">
                    <div className="text-[11px] font-semibold text-slate-700 mb-1.5">
                      Longitudinal Stations (X · Arc {fmtLen(curveResult.arcLengthXMm, unit, 1)})
                    </div>
                    <table className="w-full text-xs border-collapse font-mono tabular-nums">
                      <thead>
                        <tr className="border-b border-slate-200 text-[10.5px] text-slate-500">
                          <th className="py-1 text-left font-medium">Rib</th>
                          <th className="py-1 text-right font-medium">From Edge</th>
                          <th className="py-1 text-right font-medium">CL Offset</th>
                          <th className="py-1 text-right font-medium">Z Height</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {curveResult.xStations.map((s) => (
                          <tr key={s.stationIndex} className="hover:bg-slate-50">
                            <td className="py-1 text-slate-600">X-{s.stationIndex}</td>
                            <td className="py-1 text-right text-slate-700">
                              {fmtLen(s.fromEdgeMm, unit, 1)}
                            </td>
                            <td className="py-1 text-right text-slate-500">
                              {s.offsetMm >= 0 ? '+' : ''}
                              {fmtLen(s.offsetMm, unit, 1)}
                            </td>
                            <td className="py-1 text-right font-bold text-blue-700">
                              {fmtLen(s.heightMm, unit, 2)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                {(stationAxisView === 'both' || stationAxisView === 'y') && (
                  <div className="p-3 overflow-x-auto">
                    <div className="text-[11px] font-semibold text-slate-700 mb-1.5">
                      Transverse Stations (Y · Arc {fmtLen(curveResult.arcLengthYMm, unit, 1)})
                    </div>
                    <table className="w-full text-xs border-collapse font-mono tabular-nums">
                      <thead>
                        <tr className="border-b border-slate-200 text-[10.5px] text-slate-500">
                          <th className="py-1 text-left font-medium">Rib</th>
                          <th className="py-1 text-right font-medium">From Edge</th>
                          <th className="py-1 text-right font-medium">CL Offset</th>
                          <th className="py-1 text-right font-medium">Z Height</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {curveResult.yStations.map((s) => (
                          <tr key={s.stationIndex} className="hover:bg-slate-50">
                            <td className="py-1 text-slate-600">Y-{s.stationIndex}</td>
                            <td className="py-1 text-right text-slate-700">
                              {fmtLen(s.fromEdgeMm, unit, 1)}
                            </td>
                            <td className="py-1 text-right text-slate-500">
                              {s.offsetMm >= 0 ? '+' : ''}
                              {fmtLen(s.offsetMm, unit, 1)}
                            </td>
                            <td className="py-1 text-right font-bold text-teal-700">
                              {fmtLen(s.heightMm, unit, 2)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>

            <EquationsVerifierDrawer
              title="Compound-Curve Shaping Equations Verifier"
              subtitle="Exact Euclidean sagitta radii, Gaussian curvature, circular arc lengths & 2D surface quadrature"
              equations={curveResult.equations}
            />
          </div>
        </div>
      )}

      {/* ================================================================== */}
      {/* MODE 2: EDGE FINISHING & LOCK SEAMS                                 */}
      {/* ================================================================== */}
      {mode === 'edge-seams' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          {/* Left Controls */}
          <div className="lg:col-span-4 space-y-4">
            {/* Edge / Seam Type Selector */}
            <section className="bg-white border border-slate-200 rounded-lg p-4 space-y-2.5">
              <h2 className="text-xs font-semibold text-slate-800">
                1. Edge Finish or Lock Seam Profile
              </h2>
              <div className="grid grid-cols-2 gap-1.5">
                {(
                  [
                    { id: 'closed-hem', label: 'Closed Hem' },
                    { id: 'open-hem', label: 'Open Hem' },
                    { id: 'teardrop-hem', label: 'Teardrop Hem' },
                    { id: 'wired-edge', label: 'Wired Edge' },
                    { id: 'grooved-lock', label: 'Grooved Lock' },
                    { id: 'pittsburgh-lock', label: 'Pittsburgh Lock' },
                    { id: 'standing-seam', label: 'Standing Seam' },
                    { id: 'double-corner-seam', label: 'Double Corner' },
                  ] as Array<{ id: EdgeSeamType; label: string }>
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => patchSeam({ seamType: item.id })}
                    className={`px-2.5 py-1.5 text-xs font-medium rounded border text-left transition-colors cursor-pointer ${
                      seamInput.seamType === item.id
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </section>

            {/* Material & Base Panel */}
            <section className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-semibold text-slate-800">
                  2. Material, Gauge &amp; Panel Web
                </h2>
                <span className="text-[11px] font-mono text-slate-500">
                  K = {seamResult.material.kFactor}
                </span>
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  Sheet Alloy
                </label>
                <select
                  value={seamInput.materialId}
                  onChange={(e) =>
                    patchSeam({ materialId: e.target.value as CoachMaterialId })
                  }
                  className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  {Object.values(COACH_MATERIALS).map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name}
                    </option>
                  ))}
                </select>
                <p className="text-[11px] text-slate-500 mt-1">{seamResult.material.shopNote}</p>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-[10.5px] font-medium text-slate-600 mb-0.5">
                    Gauge t ({unitLabel})
                  </label>
                  <input
                    type="number"
                    step={unit === 'in' ? 0.005 : 0.1}
                    min={unit === 'in' ? 0.015 : 0.4}
                    value={toDisplayLen(seamInput.thicknessMm, unit, 2)}
                    onChange={(e) =>
                      patchSeam({
                        thicknessMm: Math.max(
                          0.4,
                          fromDisplayLen(Number(e.target.value), unit)
                        ),
                      })
                    }
                    className="w-full px-2 py-1.5 text-xs font-mono border border-slate-300 rounded"
                  />
                </div>
                <div>
                  <label className="block text-[10.5px] font-medium text-slate-600 mb-0.5">
                    Nominal Web ({unitLabel})
                  </label>
                  <input
                    type="number"
                    step={unit === 'in' ? 0.005 : 0.1}
                    value={toDisplayLen(seamInput.mainWebMm, unit, 1)}
                    onChange={(e) =>
                      patchSeam({
                        mainWebMm: Math.max(
                          15,
                          fromDisplayLen(Number(e.target.value), unit)
                        ),
                      })
                    }
                    className="w-full px-2 py-1.5 text-xs font-mono border border-slate-300 rounded"
                  />
                </div>
                <div>
                  <label className="block text-[10.5px] font-medium text-slate-600 mb-0.5">
                    Edge Len ({unitLabel})
                  </label>
                  <input
                    type="number"
                    step={unit === 'in' ? 0.005 : 0.1}
                    value={toDisplayLen(seamInput.edgeLengthMm, unit, 1)}
                    onChange={(e) =>
                      patchSeam({
                        edgeLengthMm: Math.max(
                          20,
                          fromDisplayLen(Number(e.target.value), unit)
                        ),
                      })
                    }
                    className="w-full px-2 py-1.5 text-xs font-mono border border-slate-300 rounded"
                  />
                </div>
              </div>
            </section>

            {/* Profile-Specific Geometry */}
            <section className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
              <h2 className="text-xs font-semibold text-slate-800">
                3. Seam / Edge Geometry
              </h2>

              {(seamInput.seamType === 'closed-hem' ||
                seamInput.seamType === 'open-hem' ||
                seamInput.seamType === 'teardrop-hem') && (
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-0.5">
                      Hem Return Leg ({unitLabel})
                    </label>
                    <input
                      type="number"
                      step={unit === 'in' ? 0.005 : 0.1}
                      value={toDisplayLen(seamInput.hemReturnMm, unit, 1)}
                      onChange={(e) =>
                        patchSeam({
                          hemReturnMm: Math.max(
                            4,
                            fromDisplayLen(Number(e.target.value), unit)
                          ),
                        })
                      }
                      className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded"
                    />
                  </div>

                  {seamInput.seamType === 'open-hem' && (
                    <div>
                      <label className="block text-[11px] font-medium text-slate-600 mb-0.5">
                        Inside Air Gap g ({unitLabel})
                      </label>
                      <input
                        type="number"
                        step={unit === 'in' ? 0.005 : 0.1}
                        value={toDisplayLen(seamInput.openHemGapMm, unit, 2)}
                        onChange={(e) =>
                          patchSeam({
                            openHemGapMm: Math.max(
                              0.5,
                              fromDisplayLen(Number(e.target.value), unit)
                            ),
                          })
                        }
                        className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded"
                      />
                    </div>
                  )}

                  {seamInput.seamType === 'teardrop-hem' && (
                    <>
                      <div>
                        <label className="block text-[11px] font-medium text-slate-600 mb-0.5">
                          Loop Inside Ø ({unitLabel})
                        </label>
                        <input
                          type="number"
                          step={unit === 'in' ? 0.005 : 0.1}
                          value={toDisplayLen(seamInput.teardropDiaMm, unit, 1)}
                          onChange={(e) =>
                            patchSeam({
                              teardropDiaMm: Math.max(
                                1.5,
                                fromDisplayLen(Number(e.target.value), unit)
                              ),
                            })
                          }
                          className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-medium text-slate-600 mb-0.5">
                          Loop Sweep Angle (°)
                        </label>
                        <input
                          type="number"
                          step={5}
                          min={195}
                          max={260}
                          value={seamInput.teardropAngleDeg}
                          onChange={(e) =>
                            patchSeam({
                              teardropAngleDeg: Math.max(
                                195,
                                Math.min(260, Number(e.target.value) || 225)
                              ),
                            })
                          }
                          className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded"
                        />
                      </div>
                    </>
                  )}
                </div>
              )}

              {seamInput.seamType === 'wired-edge' && (
                <div className="space-y-2.5">
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">
                      Wire Rod Diameter ({unitLabel})
                    </label>
                    <div className="flex gap-1.5 mb-2">
                      {[3.2, 4.0, 4.8, 6.0].map((dMm) => (
                        <button
                          key={dMm}
                          type="button"
                          onClick={() => patchSeam({ wireDiaMm: dMm })}
                          className={`flex-1 py-1 text-[11px] font-mono rounded border cursor-pointer ${
                            Math.abs(seamInput.wireDiaMm - dMm) < 0.1
                              ? 'bg-slate-900 text-white border-slate-900'
                              : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                          }`}
                        >
                          Ø{dMm}
                        </button>
                      ))}
                    </div>
                    <input
                      type="number"
                      step={unit === 'in' ? 0.005 : 0.1}
                      value={toDisplayLen(seamInput.wireDiaMm, unit, 2)}
                      onChange={(e) =>
                        patchSeam({
                          wireDiaMm: Math.max(
                            2.0,
                            fromDisplayLen(Number(e.target.value), unit)
                          ),
                        })
                      }
                      className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">
                      Wrap Enclosure Style
                    </label>
                    <div className="inline-flex w-full rounded-md border border-slate-200 bg-slate-50 p-0.5 text-[11px]">
                      <button
                        type="button"
                        onClick={() => patchSeam({ wireWrapMode: 'tucked-315' })}
                        className={`flex-1 py-1 rounded font-medium cursor-pointer ${
                          seamInput.wireWrapMode === 'tucked-315'
                            ? 'bg-white text-slate-900 shadow-xs'
                            : 'text-slate-600'
                        }`}
                      >
                        315° Fully Tucked
                      </button>
                      <button
                        type="button"
                        onClick={() => patchSeam({ wireWrapMode: 'semi-270' })}
                        className={`flex-1 py-1 rounded font-medium cursor-pointer ${
                          seamInput.wireWrapMode === 'semi-270'
                            ? 'bg-white text-slate-900 shadow-xs'
                            : 'text-slate-600'
                        }`}
                      >
                        270° Semi-Open
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {(seamInput.seamType === 'grooved-lock' ||
                seamInput.seamType === 'double-corner-seam') && (
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-0.5">
                    Finished Seam Width Ws ({unitLabel})
                  </label>
                  <input
                    type="number"
                    step={unit === 'in' ? 0.005 : 0.1}
                    value={toDisplayLen(seamInput.seamWidthMm, unit, 1)}
                    onChange={(e) =>
                      patchSeam({
                        seamWidthMm: Math.max(
                          5,
                          fromDisplayLen(Number(e.target.value), unit)
                        ),
                      })
                    }
                    className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded"
                  />
                </div>
              )}

              {seamInput.seamType === 'pittsburgh-lock' && (
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-0.5">
                      Pocket Depth P ({unitLabel})
                    </label>
                    <input
                      type="number"
                      step={unit === 'in' ? 0.005 : 0.1}
                      value={toDisplayLen(seamInput.pittsburghPocketMm, unit, 1)}
                      onChange={(e) =>
                        patchSeam({
                          pittsburghPocketMm: Math.max(
                            6,
                            fromDisplayLen(Number(e.target.value), unit)
                          ),
                        })
                      }
                      className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-0.5">
                      Closing Lip ({unitLabel})
                    </label>
                    <input
                      type="number"
                      step={unit === 'in' ? 0.005 : 0.1}
                      value={toDisplayLen(seamInput.pittsburghLipMm, unit, 1)}
                      onChange={(e) =>
                        patchSeam({
                          pittsburghLipMm: Math.max(
                            6,
                            fromDisplayLen(Number(e.target.value), unit)
                          ),
                        })
                      }
                      className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded"
                    />
                  </div>
                </div>
              )}

              {seamInput.seamType === 'standing-seam' && (
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-0.5">
                      Standing Rib H ({unitLabel})
                    </label>
                    <input
                      type="number"
                      step={unit === 'in' ? 0.005 : 0.1}
                      value={toDisplayLen(seamInput.standingHeightMm, unit, 1)}
                      onChange={(e) =>
                        patchSeam({
                          standingHeightMm: Math.max(
                            10,
                            fromDisplayLen(Number(e.target.value), unit)
                          ),
                        })
                      }
                      className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-0.5">
                      Lock Fold w ({unitLabel})
                    </label>
                    <input
                      type="number"
                      step={unit === 'in' ? 0.005 : 0.1}
                      value={toDisplayLen(seamInput.standingLockFoldMm, unit, 1)}
                      onChange={(e) =>
                        patchSeam({
                          standingLockFoldMm: Math.max(
                            5,
                            fromDisplayLen(Number(e.target.value), unit)
                          ),
                        })
                      }
                      className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded"
                    />
                  </div>
                </div>
              )}
            </section>
          </div>

          {/* Right Viewport & Results */}
          <div className="lg:col-span-8 space-y-4">
            {seamResult.warnings.length > 0 && (
              <div className="bg-amber-50 border border-amber-300 rounded-lg p-3.5 space-y-1.5">
                <div className="flex items-center gap-2 text-xs font-semibold text-amber-900">
                  <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                  Metallurgy &amp; Tooling Checks ({seamResult.warnings.length})
                </div>
                <ul className="space-y-1 text-xs text-amber-950">
                  {seamResult.warnings.map((w, i) => (
                    <li key={i} className="leading-relaxed">
                      {w}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* 4-KPI Strip */}
            <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
              <div className="bg-white border border-slate-200 rounded-lg p-3.5">
                <div className="text-[11px] font-medium text-slate-500">
                  {seamResult.edgeAllowanceSideBMm !== null
                    ? 'Side A / Side B Add'
                    : 'Flat Edge Allowance'}
                </div>
                <div className="text-xl font-bold font-mono tabular-nums text-blue-700 mt-1">
                  +{fmtLen(seamResult.edgeAllowanceSideAMm, unit, 2)}
                  {seamResult.edgeAllowanceSideBMm !== null && (
                    <span className="text-sm text-slate-700">
                      {' '}
                      / +{fmtLen(seamResult.edgeAllowanceSideBMm, unit, 1)}
                    </span>
                  )}
                </div>
                <div className="text-[11px] font-mono text-slate-500 mt-1">
                  Combined +{fmtLen(seamResult.totalCombinedAllowanceMm, unit, 2)}
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-lg p-3.5">
                <div className="text-[11px] font-medium text-slate-500">
                  Total Flat Cut (Side A)
                </div>
                <div className="text-xl font-bold font-mono tabular-nums text-slate-900 mt-1">
                  {fmtLen(seamResult.totalFlatBlankSideAMm, unit, 2)}
                </div>
                <div className="text-[11px] font-mono text-slate-500 mt-1">
                  {seamResult.totalFlatBlankSideBMm !== null
                    ? `Side B cut: ${fmtLen(seamResult.totalFlatBlankSideBMm, unit, 2)}`
                    : `Nominal web ${fmtLen(seamInput.mainWebMm, unit, 1)}`}
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-lg p-3.5">
                <div className="text-[11px] font-medium text-slate-500">
                  Finished Stack / Bead OD
                </div>
                <div className="text-xl font-bold font-mono tabular-nums text-slate-900 mt-1">
                  {fmtLen(seamResult.finishedEdgeThicknessMm, unit, 2)}
                </div>
                <div className="text-[11px] font-mono text-slate-500 mt-1">
                  Scribe at {fmtLen(seamResult.scribeLineOffsetMm, unit, 2)}
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-lg p-3.5">
                <div className="flex items-center justify-between gap-1">
                  <span className="text-[11px] font-medium text-slate-500">Press Force</span>
                  <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded border ${riskBadge.cls}`}>
                    {riskBadge.label}
                  </span>
                </div>
                <div className="text-xl font-bold font-mono tabular-nums text-slate-900 mt-1">
                  {seamResult.closingTonnageMetric.toFixed(1)}{' '}
                  <span className="text-xs font-normal">t</span>
                </div>
                <div className="text-[11px] font-mono text-slate-500 mt-1">
                  Pre-bend {seamResult.preBendTonnageMetric.toFixed(1)} t · Strain{' '}
                  {seamResult.outerFiberStrainPct}%
                </div>
              </div>
            </div>

            {/* Interactive Cross-Section Blueprint */}
            <EdgeSeamBlueprint input={seamInput} result={seamResult} unit={unit} />

            {/* Shop Rule Comparison + Forming Sequence */}
            <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
              <div className="px-4 py-2.5 border-b border-slate-200 bg-slate-50/70 flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-xs font-semibold text-slate-800 flex items-center gap-1.5">
                  {seamResult.bendCrackingRisk === 'high-risk' ? (
                    <ShieldAlert className="w-3.5 h-3.5 text-red-600" />
                  ) : (
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                  )}
                  Step-by-Step Forming Sequence &amp; Handbook Check
                </h3>
                <span className="text-[11px] font-mono text-slate-600">
                  Min Safe R = {fmtLen(seamResult.minSafeRadiusMm, unit, 2)}
                </span>
              </div>

              <div className="px-4 py-2.5 bg-blue-50/50 border-b border-slate-200 text-xs text-slate-700">
                <strong className="text-slate-900">Handbook Reference: </strong>
                {seamResult.classicRuleComparison}
              </div>

              <div className="divide-y divide-slate-100">
                {seamResult.steps.map((s) => (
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
              title="Edge Finishing & Lock Seam Equations Verifier"
              subtitle="Live DIN 6935 neutral-axis wrap allowances, SMACNA seam formulas & press-brake tonnage"
              equations={seamResult.equations}
            />
          </div>
        </div>
      )}

      {/* ================================================================== */}
      {/* MODE 3: PUNCHING, BLANKING & SHEAR-GRIND DIES                       */}
      {/* ================================================================== */}
      {mode === 'punching-dies' && (
        <PunchingDiePanel
          unit={unit}
          input={punchInput}
          result={punchResult}
          onChange={(next) => onChange({ ...state, punchInput: next })}
        />
      )}
    </div>
  );
};
