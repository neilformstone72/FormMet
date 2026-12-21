import { UnitSystem } from '../types/engineering';
import { VerifiedEquationItem } from './equationsCatalog';

export type ShopGeometryMode =
  | 'circle-center'
  | 'trilateration'
  | 'diagonal-rule'
  | 'string-ellipse'
  | 'divider-pcd'
  | 'tube-reverse'
  | 'compound-mitre'
  | 'check-gauges';

const DEG_TO_RAD = Math.PI / 180;
const RAD_TO_DEG = 180 / Math.PI;

// ============================================================================
// TOOL 1: UNKNOWN CIRCLE CENTER & ARC RADIUS (3-POINT + CHORD-SAGITTA + THALES)
// ============================================================================

export type CircleSolveMethod = 'three-point' | 'chord-sagitta';

export interface CircleCenterInput {
  method: CircleSolveMethod;
  // 3-Point coordinates (mm)
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  x3: number;
  y3: number;
  // Chord & Sagitta (mm)
  chordMm: number;
  sagittaMm: number;
}

export interface CircleCenterResult {
  valid: boolean;
  errorMsg?: string;
  centerXMm: number;
  centerYMm: number;
  radiusMm: number;
  diameterMm: number;
  includedAngleDeg: number;
  arcLengthMm: number;
  chordToCenterMm: number;
  circumferenceMm: number;
  equations: VerifiedEquationItem[];
}

export function createDefaultCircleCenterInput(): CircleCenterInput {
  return {
    method: 'chord-sagitta',
    x1: 0,
    y1: 0,
    x2: 120,
    y2: 34,
    x3: 240,
    y3: 0,
    chordMm: 300,
    sagittaMm: 38,
  };
}

export function calculateCircleCenter(
  input: CircleCenterInput,
  unit: UnitSystem = 'mm'
): CircleCenterResult {
  const fmtL = (mm: number, dec = 2) =>
    unit === 'in' ? `${(mm / 25.4).toFixed(dec + 1)} in` : `${mm.toFixed(dec)} mm`;

  if (input.method === 'three-point') {
    const { x1, y1, x2, y2, x3, y3 } = input;
    const D = 2 * (x1 * (y2 - y3) + x2 * (y3 - y1) + x3 * (y1 - y2));
    if (Math.abs(D) < 1e-6) {
      return {
        valid: false,
        errorMsg: 'The 3 measured points are collinear (straight line — infinite radius).',
        centerXMm: 0,
        centerYMm: 0,
        radiusMm: 0,
        diameterMm: 0,
        includedAngleDeg: 0,
        arcLengthMm: 0,
        chordToCenterMm: 0,
        circumferenceMm: 0,
        equations: [],
      };
    }

    const s1 = x1 * x1 + y1 * y1;
    const s2 = x2 * x2 + y2 * y2;
    const s3 = x3 * x3 + y3 * y3;

    const cx = (s1 * (y2 - y3) + s2 * (y3 - y1) + s3 * (y1 - y2)) / D;
    const cy = (s1 * (x3 - x2) + s2 * (x1 - x3) + s3 * (x2 - x1)) / D;
    const R = Math.hypot(x1 - cx, y1 - cy);

    // Span angle from P1 to P3 through P2
    const a1 = Math.atan2(y1 - cy, x1 - cx);
    const a2 = Math.atan2(y2 - cy, x2 - cx);
    const a3 = Math.atan2(y3 - cy, x3 - cx);
    const norm = (a: number) => ((a % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
    const d12 = norm(a2 - a1);
    const d13 = norm(a3 - a1);
    const spanRad = d12 < d13 ? d13 : 2 * Math.PI - d13;
    const spanDeg = spanRad * RAD_TO_DEG;
    const arcLen = R * spanRad;
    const chord13 = Math.hypot(x3 - x1, y3 - y1);
    const chordMidX = (x1 + x3) / 2;
    const chordMidY = (y1 + y3) / 2;
    const chordToCenter = Math.hypot(chordMidX - cx, chordMidY - cy);

    return {
      valid: true,
      centerXMm: Number(cx.toFixed(2)),
      centerYMm: Number(cy.toFixed(2)),
      radiusMm: Number(R.toFixed(2)),
      diameterMm: Number((2 * R).toFixed(2)),
      includedAngleDeg: Number(spanDeg.toFixed(1)),
      arcLengthMm: Number(arcLen.toFixed(2)),
      chordToCenterMm: Number(chordToCenter.toFixed(2)),
      circumferenceMm: Number((2 * Math.PI * R).toFixed(1)),
      equations: [
        {
          id: 'geom-3pt-center',
          name: '3-Point Circumcircle Center (Perpendicular Bisector Intersection)',
          formula: 'D = 2[x₁(y₂−y₃)+x₂(y₃−y₁)+x₃(y₁−y₂)] ; x_c = Σ(xᵢ²+yᵢ²)Δy / D',
          substitution: `P₁(${x1},${y1}), P₂(${x2},${y2}), P₃(${x3},${y3})`,
          resultDisplay: `Center (${fmtL(cx)}, ${fmtL(cy)})`,
          standard: 'Exact Euclidean Circumcircle Determinant',
          classification: 'analytical',
        },
        {
          id: 'geom-3pt-rad',
          name: 'Circumradius & Included Arc Length',
          formula: 'R = √[(x₁ − x_c)² + (y₁ − y_c)²]  ;  L_arc = R · θ_rad',
          substitution: `Chord P₁P₃=${fmtL(chord13)}, θ=${spanDeg.toFixed(1)}°`,
          resultDisplay: `R = ${fmtL(R)} (Ø${fmtL(2 * R)}) · Arc = ${fmtL(arcLen)}`,
          standard: 'Euclidean Circle Geometry',
          classification: 'analytical',
        },
      ],
    };
  }

  // Chord + Sagitta mode
  const c = Math.max(1, input.chordMm);
  const s = Math.max(0.1, input.sagittaMm);
  const R = (c * c) / (8 * s) + s / 2;
  const thetaRad = 4 * Math.atan((2 * s) / c);
  const thetaDeg = thetaRad * RAD_TO_DEG;
  const arcLen = R * thetaRad;
  const chordToCenter = R - s;

  return {
    valid: true,
    centerXMm: 0,
    centerYMm: Number((-chordToCenter).toFixed(2)),
    radiusMm: Number(R.toFixed(2)),
    diameterMm: Number((2 * R).toFixed(2)),
    includedAngleDeg: Number(thetaDeg.toFixed(1)),
    arcLengthMm: Number(arcLen.toFixed(2)),
    chordToCenterMm: Number(chordToCenter.toFixed(2)),
    circumferenceMm: Number((2 * Math.PI * R).toFixed(1)),
    equations: [
      {
        id: 'geom-chord-sagitta',
        name: 'Unknown Arc Radius from Straightedge Chord & Mid-Ordinate Sagitta',
        formula: 'R = c² / (8·s) + s / 2  ;  Ø = 2·R',
        substitution: `c = ${fmtL(c)}, s = ${fmtL(s)}`,
        resultDisplay: `R = ${fmtL(R)} (Ø${fmtL(2 * R)})`,
        standard: 'Exact Intersecting-Chords Theorem',
        classification: 'analytical',
      },
      {
        id: 'geom-chord-angle',
        name: 'Included Arc Angle & True Curved Length',
        formula: 'θ = 4 · arctan(2s / c)  ;  L_arc = R · θ_rad',
        substitution: `2s/c = ${((2 * s) / c).toFixed(4)}`,
        resultDisplay: `θ = ${thetaDeg.toFixed(1)}° · L_arc = ${fmtL(arcLen)}`,
        standard: 'Circular Segment Trigonometry',
        classification: 'analytical',
      },
    ],
  };
}

// ============================================================================
// TOOL 2: 2-PIN TRILATERATION (IRREGULAR BOLT-PATTERN & BRACKET CLONING)
// ============================================================================

export interface TrilaterationHoleInput {
  id: string;
  label: string;
  distFromAMm: number;
  distFromBMm: number;
  side: 'above' | 'below';
  holeDiaMm: number;
}

export interface TrilaterationInput {
  baselineABMm: number; // Measured center-to-center distance between Datum A (0,0) and Datum B (L,0)
  datumDiaMm: number;
  holes: TrilaterationHoleInput[];
}

export interface TrilaterationSolvedHole extends TrilaterationHoleInput {
  valid: boolean;
  xMm: number;
  yMm: number;
  errorMsg?: string;
}

export interface TrilaterationResult {
  baselineABMm: number;
  solvedHoles: TrilaterationSolvedHole[];
  validCount: number;
  invalidCount: number;
  boundingWidthMm: number;
  boundingHeightMm: number;
  equations: VerifiedEquationItem[];
}

export function createDefaultTrilaterationInput(): TrilaterationInput {
  return {
    baselineABMm: 140,
    datumDiaMm: 10.5,
    holes: [
      { id: 'h1', label: 'Top-Left Bellhousing', distFromAMm: 82, distFromBMm: 148, side: 'above', holeDiaMm: 10.5 },
      { id: 'h2', label: 'Top-Center Dowel', distFromAMm: 118, distFromBMm: 118, side: 'above', holeDiaMm: 12.0 },
      { id: 'h3', label: 'Top-Right Bellhousing', distFromAMm: 148, distFromBMm: 82, side: 'above', holeDiaMm: 10.5 },
      { id: 'h4', label: 'Lower Sump Lug', distFromAMm: 78, distFromBMm: 96, side: 'below', holeDiaMm: 8.5 },
    ],
  };
}

export function calculateTrilateration(
  input: TrilaterationInput,
  unit: UnitSystem = 'mm'
): TrilaterationResult {
  const L = Math.max(5, input.baselineABMm);
  const solvedHoles: TrilaterationSolvedHole[] = input.holes.map((h) => {
    const r1 = Math.max(0.1, h.distFromAMm);
    const r2 = Math.max(0.1, h.distFromBMm);
    if (r1 + r2 < L - 1e-6 || Math.abs(r1 - r2) > L + 1e-6) {
      return {
        ...h,
        valid: false,
        xMm: 0,
        yMm: 0,
        errorMsg:
          r1 + r2 < L
            ? `r₁+r₂ (${(r1 + r2).toFixed(1)}) < baseline ${L.toFixed(1)} mm`
            : `|r₁−r₂| (${Math.abs(r1 - r2).toFixed(1)}) > baseline ${L.toFixed(1)} mm`,
      };
    }
    const x = (L * L + r1 * r1 - r2 * r2) / (2 * L);
    const ySq = Math.max(0, r1 * r1 - x * x);
    const yAbs = Math.sqrt(ySq);
    const y = h.side === 'below' ? -yAbs : yAbs;
    return {
      ...h,
      valid: true,
      xMm: Number(x.toFixed(2)),
      yMm: Number(y.toFixed(2)),
    };
  });

  const validHoles = solvedHoles.filter((h) => h.valid);
  const xs = [0, L, ...validHoles.map((h) => h.xMm)];
  const ys = [0, 0, ...validHoles.map((h) => h.yMm)];
  const boundingWidthMm = Number((Math.max(...xs) - Math.min(...xs)).toFixed(1));
  const boundingHeightMm = Number((Math.max(...ys) - Math.min(...ys)).toFixed(1));

  const fmtL = (mm: number, dec = 2) =>
    unit === 'in' ? `${(mm / 25.4).toFixed(dec + 1)} in` : `${mm.toFixed(dec)} mm`;

  const first = validHoles[0];
  return {
    baselineABMm: L,
    solvedHoles,
    validCount: validHoles.length,
    invalidCount: solvedHoles.length - validHoles.length,
    boundingWidthMm,
    boundingHeightMm,
    equations: [
      {
        id: 'geom-trilat-xy',
        name: 'Exact 2-Pin Circle-Circle Intersection (Trilateration)',
        formula: 'x = (L² + r₁² − r₂²) / (2L)  ;  y = ±√(r₁² − x²)',
        substitution: first
          ? `L=${fmtL(L, 1)}, r₁=${fmtL(first.distFromAMm, 1)}, r₂=${fmtL(first.distFromBMm, 1)}`
          : `L=${fmtL(L, 1)}`,
        resultDisplay: first
          ? `${first.label}: (${fmtL(first.xMm)}, ${fmtL(first.yMm)})`
          : 'Add valid hole distances',
        standard: 'Exact Planar Trilateration (Law of Cosines)',
        classification: 'analytical',
      },
    ],
  };
}

// ============================================================================
// TOOL 3: DIAGONAL-RULE EQUAL SPACING (DIVIDE ANY WIDTH INTO N BAYS)
// ============================================================================

export interface DiagonalRuleInput {
  totalWidthMm: number;
  edgeMarginMm: number;
  bayCount: number; // Number of equal bays N (gives N+1 marks including ends)
  preferredTickStepMm: number; // 0 = auto-select cleanest multiple; otherwise exact step per bay
}

export interface DiagonalRuleResult {
  netSpanMm: number;
  exactBayPitchMm: number;
  chosenTickStepMm: number;
  diagonalRulerLengthMm: number;
  rulerAngleDeg: number;
  longitudinalRunMm: number;
  markPositionsMm: number[]; // Exact X positions from left panel edge
  rulerTickMarksMm: number[]; // Easy tick readings along the angled ruler
  equations: VerifiedEquationItem[];
}

export function createDefaultDiagonalRuleInput(): DiagonalRuleInput {
  return {
    totalWidthMm: 347,
    edgeMarginMm: 15,
    bayCount: 7,
    preferredTickStepMm: 0,
  };
}

export function calculateDiagonalRule(
  input: DiagonalRuleInput,
  unit: UnitSystem = 'mm'
): DiagonalRuleResult {
  const W = Math.max(20, input.totalWidthMm);
  const margin = Math.max(0, Math.min(W * 0.4, input.edgeMarginMm));
  const netSpanMm = Math.max(10, W - 2 * margin);
  const N = Math.max(2, Math.min(30, Math.round(input.bayCount)));
  const exactBayPitchMm = netSpanMm / N;

  const cleanStepsMm = [5, 10, 15, 20, 25, 30, 40, 50, 60, 75, 80, 100, 120, 150, 200];
  const cleanStepsIn = [0.25, 0.5, 0.75, 1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10, 12];
  let chosenStep = input.preferredTickStepMm;
  if (!chosenStep || chosenStep * N <= netSpanMm * 1.02) {
    // Auto-select smallest clean step giving at least 12% diagonal margin (angle ~27°–45°)
    const minNeededMm = (netSpanMm * 1.12) / N;
    if (unit === 'in') {
      const minNeededIn = minNeededMm / 25.4;
      const stepIn = cleanStepsIn.find((s) => s >= minNeededIn) ?? Math.ceil(minNeededIn);
      chosenStep = stepIn * 25.4;
    } else {
      chosenStep =
        cleanStepsMm.find((s) => s >= minNeededMm) ?? Math.ceil(minNeededMm / 10) * 10;
    }
  }

  const diagonalRulerLengthMm = chosenStep * N;
  const cosPhi = Math.max(-1, Math.min(1, netSpanMm / diagonalRulerLengthMm));
  const rulerAngleDeg = Math.acos(cosPhi) * RAD_TO_DEG;
  const longitudinalRunMm = Math.sqrt(
    Math.max(0, diagonalRulerLengthMm * diagonalRulerLengthMm - netSpanMm * netSpanMm)
  );

  const markPositionsMm: number[] = [];
  const rulerTickMarksMm: number[] = [];
  for (let k = 0; k <= N; k++) {
    markPositionsMm.push(Number((margin + k * exactBayPitchMm).toFixed(2)));
    rulerTickMarksMm.push(Number((k * chosenStep).toFixed(2)));
  }

  const fmtL = (mm: number, dec = 2) =>
    unit === 'in' ? `${(mm / 25.4).toFixed(dec + 1)} in` : `${mm.toFixed(dec)} mm`;
  const fmtRule = (mm: number) =>
    unit === 'in'
      ? `${Number((mm / 25.4).toFixed(2))} in`
      : `${Number(mm.toFixed(1))} mm`;

  return {
    netSpanMm: Number(netSpanMm.toFixed(2)),
    exactBayPitchMm: Number(exactBayPitchMm.toFixed(2)),
    chosenTickStepMm: Number(chosenStep.toFixed(2)),
    diagonalRulerLengthMm: Number(diagonalRulerLengthMm.toFixed(2)),
    rulerAngleDeg: Number(rulerAngleDeg.toFixed(1)),
    longitudinalRunMm: Number(longitudinalRunMm.toFixed(1)),
    markPositionsMm,
    rulerTickMarksMm,
    equations: [
      {
        id: 'geom-diag-div',
        name: 'Similar-Triangles Diagonal Rule Projection',
        formula: 'L_diag = N · s_tick > W_net  ;  φ = arccos(W_net / L_diag)  ;  x_k = m + k·(W_net / N)',
        substitution: `W_net=${fmtL(netSpanMm, 1)}, N=${N}, s_tick=${fmtRule(chosenStep)}`,
        resultDisplay: `Swing ${fmtRule(diagonalRulerLengthMm)} across span (${rulerAngleDeg.toFixed(1)}°), tick every ${fmtRule(chosenStep)} → exact ${fmtL(exactBayPitchMm)} pitch`,
        standard: 'Intercept Theorem (Thales Proportional Projection)',
        classification: 'analytical',
      },
    ],
  };
}

// ============================================================================
// TOOL 4: TWO-PIN STRING ELLIPSE & ANGLED TUBE BULKHEAD PASS-THROUGH
// ============================================================================

export type EllipseInputMode = 'angled-tube' | 'direct-axes';

export interface StringEllipseInput {
  mode: EllipseInputMode;
  tubeOdMm: number;
  clearancePerSideMm: number;
  pierceAngleDeg: number; // Angle between tube centerline and flat panel (15°–90°)
  majorAxisMm: number; // 2a (when direct-axes)
  minorAxisMm: number; // 2b (when direct-axes)
}

export interface StringEllipseResult {
  majorAxisMm: number; // 2a
  minorAxisMm: number; // 2b
  semiMajorAMm: number; // a
  semiMinorBMm: number; // b
  focalOffsetCMm: number; // c = sqrt(a² - b²)
  pinToPinSpacingMm: number; // 2c
  closedLoopLengthMm: number; // 2a + 2c (exact wire/string loop circumference!)
  openStringLengthMm: number; // 2a (if tied directly to both pins)
  perimeterMm: number; // Ramanujan 2nd approximation
  areaCm2: number;
  equations: VerifiedEquationItem[];
}

export function createDefaultStringEllipseInput(): StringEllipseInput {
  return {
    mode: 'angled-tube',
    tubeOdMm: 63.5, // 2.5" exhaust tube
    clearancePerSideMm: 3.0,
    pierceAngleDeg: 35,
    majorAxisMm: 180,
    minorAxisMm: 110,
  };
}

export function calculateStringEllipse(
  input: StringEllipseInput,
  unit: UnitSystem = 'mm'
): StringEllipseResult {
  let major2a: number;
  let minor2b: number;

  if (input.mode === 'angled-tube') {
    const od = Math.max(8, input.tubeOdMm);
    const clr = Math.max(0, input.clearancePerSideMm);
    const angDeg = Math.max(12, Math.min(90, input.pierceAngleDeg));
    minor2b = od + 2 * clr;
    major2a = minor2b / Math.sin(angDeg * DEG_TO_RAD);
  } else {
    major2a = Math.max(10, Math.max(input.majorAxisMm, input.minorAxisMm));
    minor2b = Math.max(10, Math.min(input.majorAxisMm, input.minorAxisMm));
  }

  const a = major2a / 2;
  const b = minor2b / 2;
  const c = Math.sqrt(Math.max(0, a * a - b * b));
  const pinToPinSpacingMm = 2 * c;
  const closedLoopLengthMm = 2 * a + 2 * c;
  const openStringLengthMm = 2 * a;

  // Ramanujan's 2nd perimeter approximation (error < 0.0004%)
  const h = Math.pow((a - b) / (a + b), 2);
  const perimeterMm = Math.PI * (a + b) * (1 + (3 * h) / (10 + Math.sqrt(4 - 3 * h)));
  const areaCm2 = (Math.PI * a * b) / 100;

  const fmtL = (mm: number, dec = 2) =>
    unit === 'in' ? `${(mm / 25.4).toFixed(dec + 1)} in` : `${mm.toFixed(dec)} mm`;

  return {
    majorAxisMm: Number(major2a.toFixed(2)),
    minorAxisMm: Number(minor2b.toFixed(2)),
    semiMajorAMm: Number(a.toFixed(2)),
    semiMinorBMm: Number(b.toFixed(2)),
    focalOffsetCMm: Number(c.toFixed(2)),
    pinToPinSpacingMm: Number(pinToPinSpacingMm.toFixed(2)),
    closedLoopLengthMm: Number(closedLoopLengthMm.toFixed(2)),
    openStringLengthMm: Number(openStringLengthMm.toFixed(2)),
    perimeterMm: Number(perimeterMm.toFixed(1)),
    areaCm2: Number(areaCm2.toFixed(2)),
    equations: [
      {
        id: 'geom-ellipse-foci',
        name: 'Two-Pin Focal Distance & Closed Wire Loop Length',
        formula: 'c = √(a² − b²)  ;  Pin Span = 2c  ;  Closed Loop = 2a + 2c',
        substitution: `a = ${fmtL(a)}, b = ${fmtL(b)}`,
        resultDisplay: `Pins ±${fmtL(c)} (span ${fmtL(pinToPinSpacingMm)}) · Loop ${fmtL(closedLoopLengthMm)}`,
        standard: 'Exact Conic-Section Focal Property (PF₁ + PF₂ = 2a)',
        classification: 'analytical',
      },
      {
        id: 'geom-ellipse-tube',
        name: 'Angled Tube Cutout & Ramanujan Perimeter',
        formula: '2a = (OD + 2·clr) / sin θ  ;  P ≈ π(a+b)[1 + 3h/(10 + √(4−3h))]',
        substitution:
          input.mode === 'angled-tube'
            ? `OD=${fmtL(input.tubeOdMm, 1)}, clr=${fmtL(input.clearancePerSideMm, 1)}, θ=${input.pierceAngleDeg}°`
            : `2a=${fmtL(major2a, 1)}, 2b=${fmtL(minor2b, 1)}`,
        resultDisplay: `${fmtL(major2a, 1)} × ${fmtL(minor2b, 1)} · Perimeter ${fmtL(perimeterMm, 1)}`,
        standard: 'Cylinder-Plane Oblique Intersection & Ramanujan Formula',
        classification: 'analytical',
      },
    ],
  };
}

// ============================================================================
// TOOL 5: DIVIDER CHORD STEP-OFF, ODD-STUD PCD & COMPASS BISECTORS
// ============================================================================

export interface DividerPcdInput {
  pcdMm: number;
  holeCount: number; // 3..36
  startAngleDeg: number;
  holeDiaMm: number;
  // Optional inverse check: measure adjacent or skip-1 chord on an unknown 5-stud/odd hub!
  measuredChordMm: number;
  measuredChordSkip: 1 | 2; // 1 = adjacent studs, 2 = skip-1 (across star on 5-stud!)
}

export interface DividerPcdResult {
  stepAngleDeg: number;
  adjacentChordMm: number; // C1 = PCD * sin(180°/N)
  maxSpanChordMm: number; // Largest chord across N holes: PCD * sin(floor(N/2)*180°/N)
  maxSpanSkipCount: number;
  inferredPcdFromMeasuredMm: number; // Inverse PCD recovery from measured chord!
  holes: Array<{ index: number; angleDeg: number; xMm: number; yMm: number }>;
  equations: VerifiedEquationItem[];
}

export function createDefaultDividerPcdInput(): DividerPcdInput {
  return {
    pcdMm: 114.3, // Classic 5x114.3 / 5x4.5" hub
    holeCount: 5,
    startAngleDeg: 90,
    holeDiaMm: 12.5,
    measuredChordMm: 108.7,
    measuredChordSkip: 2,
  };
}

export function calculateDividerPcd(
  input: DividerPcdInput,
  unit: UnitSystem = 'mm'
): DividerPcdResult {
  const pcd = Math.max(10, input.pcdMm);
  const N = Math.max(3, Math.min(36, Math.round(input.holeCount)));
  const R = pcd / 2;
  const stepAngleDeg = 360 / N;

  const adjacentChordMm = pcd * Math.sin(Math.PI / N);
  const maxSpanSkipCount = Math.floor(N / 2);
  const maxSpanChordMm = pcd * Math.sin((maxSpanSkipCount * Math.PI) / N);

  const skip = Math.min(maxSpanSkipCount, Math.max(1, input.measuredChordSkip));
  const sinSkip = Math.sin((skip * Math.PI) / N);
  const inferredPcdFromMeasuredMm =
    sinSkip > 1e-6 ? Math.max(0, input.measuredChordMm) / sinSkip : 0;

  const holes = Array.from({ length: N }, (_, idx) => {
    const angleDeg = (input.startAngleDeg + idx * stepAngleDeg) % 360;
    const rad = angleDeg * DEG_TO_RAD;
    return {
      index: idx + 1,
      angleDeg: Number(angleDeg.toFixed(2)),
      xMm: Number((R * Math.cos(rad)).toFixed(2)),
      yMm: Number((R * Math.sin(rad)).toFixed(2)),
    };
  });

  const fmtL = (mm: number, dec = 2) =>
    unit === 'in' ? `${(mm / 25.4).toFixed(dec + 1)} in` : `${mm.toFixed(dec)} mm`;

  return {
    stepAngleDeg: Number(stepAngleDeg.toFixed(2)),
    adjacentChordMm: Number(adjacentChordMm.toFixed(2)),
    maxSpanChordMm: Number(maxSpanChordMm.toFixed(2)),
    maxSpanSkipCount,
    inferredPcdFromMeasuredMm: Number(inferredPcdFromMeasuredMm.toFixed(2)),
    holes,
    equations: [
      {
        id: 'geom-pcd-chord',
        name: 'Spring-Divider Adjacent Chord Step & Cross-Check Span',
        formula: 'C₁ = PCD · sin(180° / N)  ;  C_max = PCD · sin(⌊N/2⌋ · 180° / N)',
        substitution: `PCD=${fmtL(pcd, 2)}, N=${N} holes`,
        resultDisplay: `Step C₁ = ${fmtL(adjacentChordMm)} · Max Check = ${fmtL(maxSpanChordMm)}`,
        standard: 'Regular Polygon Chord Trigonometry',
        classification: 'analytical',
      },
      {
        id: 'geom-pcd-inverse',
        name: 'Unknown Odd-Stud Hub PCD from Measured Chord',
        formula: 'PCD = C_measured / sin(k · 180° / N)',
        substitution: `C_meas=${fmtL(input.measuredChordMm, 1)}, k=${skip}, N=${N}`,
        resultDisplay: `Recovered PCD = Ø${fmtL(inferredPcdFromMeasuredMm, 2)}`,
        standard: 'Inverse Chord-to-Diameter Formula',
        classification: 'analytical',
      },
    ],
  };
}

// ============================================================================
// TOOL 6: EXISTING TUBE BEND REVERSE-ENGINEERING (STRAIGHTEDGE APEX GAP)
// ============================================================================

export interface TubeReverseInput {
  tubeOdMm: number;
  bendAngleDeg: number; // Bend angle θ (15°–160°; 90° = right-angle elbow)
  outerApexGapMm: number; // Measured gap from outer straightedge intersection corner to bend crown
  outerLeg1Mm: number; // Measured straight length from end 1 to outer straightedge corner
  outerLeg2Mm: number; // Measured straight length from end 2 to outer straightedge corner
}

export interface TubeReverseResult {
  includedAngleDeg: number; // 180° - θ
  outerRadiusMm: number; // R_out
  centerlineRadiusMm: number; // CLR = R_out - OD/2
  clrRatioD: number; // CLR / OD
  outerTangentSetbackMm: number; // T_out = R_out * tan(θ/2)
  centerlineTangentSetbackMm: number; // T_cl = CLR * tan(θ/2)
  straightLeg1Mm: number; // Leg 1 straight before bend tangent
  straightLeg2Mm: number; // Leg 2 straight after bend tangent
  bendArcLengthMm: number; // CLR * θ_rad
  bendGainMm: number; // 2*T_cl - L_arc
  totalCutLengthMm: number;
  valid: boolean;
  warnings: string[];
  equations: VerifiedEquationItem[];
}

export function createDefaultTubeReverseInput(): TubeReverseInput {
  return {
    tubeOdMm: 50.8, // 2" exhaust tube
    bendAngleDeg: 90,
    outerApexGapMm: 42.1, // Exact 1.5D CLR (76.2 mm) -> R_out = 101.6 -> gap = 42.08 mm
    outerLeg1Mm: 150,
    outerLeg2Mm: 150,
  };
}

export function calculateTubeReverse(
  input: TubeReverseInput,
  unit: UnitSystem = 'mm'
): TubeReverseResult {
  const od = Math.max(6, input.tubeOdMm);
  const thetaDeg = Math.max(10, Math.min(165, input.bendAngleDeg));
  const thetaRad = thetaDeg * DEG_TO_RAD;
  const halfRad = thetaRad / 2;
  const gap = Math.max(0.5, input.outerApexGapMm);

  // Exact inversion: g_apex = R_out * (1 / cos(θ/2) - 1)
  const cosHalf = Math.cos(halfRad);
  const factor = 1 / cosHalf - 1;
  const outerRadiusMm = gap / factor;
  const centerlineRadiusMm = outerRadiusMm - od / 2;
  const clrRatioD = centerlineRadiusMm / od;

  const tanHalf = Math.tan(halfRad);
  const outerTangentSetbackMm = outerRadiusMm * tanHalf;
  const centerlineTangentSetbackMm = Math.max(0, centerlineRadiusMm) * tanHalf;
  const bendArcLengthMm = Math.max(0, centerlineRadiusMm) * thetaRad;
  const bendGainMm = 2 * centerlineTangentSetbackMm - bendArcLengthMm;

  const straightLeg1Mm = input.outerLeg1Mm - outerTangentSetbackMm;
  const straightLeg2Mm = input.outerLeg2Mm - outerTangentSetbackMm;
  const totalCutLengthMm =
    Math.max(0, straightLeg1Mm) + Math.max(0, straightLeg2Mm) + bendArcLengthMm;

  const valid = centerlineRadiusMm > od * 0.55;
  const warnings: string[] = [];
  if (!valid) {
    warnings.push(
      `MEASURED GAP TOO SMALL FOR Ø${od.toFixed(1)} MM TUBE: Derived CLR (${centerlineRadiusMm.toFixed(1)} mm) is tighter than physical tube radius. Double-check the straightedge corner gap or bend angle.`
    );
  }
  if (straightLeg1Mm < 0 || straightLeg2Mm < 0) {
    warnings.push(
      `LEG SHORTER THAN TANGENT SETBACK (${outerTangentSetbackMm.toFixed(1)} mm): One measured outer leg terminates inside the curved bend zone—extend legs past tangent before measuring.`
    );
  }

  const fmtL = (mm: number, dec = 2) =>
    unit === 'in' ? `${(mm / 25.4).toFixed(dec + 1)} in` : `${mm.toFixed(dec)} mm`;

  return {
    includedAngleDeg: Number((180 - thetaDeg).toFixed(1)),
    outerRadiusMm: Number(outerRadiusMm.toFixed(2)),
    centerlineRadiusMm: Number(centerlineRadiusMm.toFixed(2)),
    clrRatioD: Number(clrRatioD.toFixed(2)),
    outerTangentSetbackMm: Number(outerTangentSetbackMm.toFixed(2)),
    centerlineTangentSetbackMm: Number(centerlineTangentSetbackMm.toFixed(2)),
    straightLeg1Mm: Number(straightLeg1Mm.toFixed(2)),
    straightLeg2Mm: Number(straightLeg2Mm.toFixed(2)),
    bendArcLengthMm: Number(bendArcLengthMm.toFixed(2)),
    bendGainMm: Number(bendGainMm.toFixed(2)),
    totalCutLengthMm: Number(totalCutLengthMm.toFixed(2)),
    valid,
    warnings,
    equations: [
      {
        id: 'geom-tube-clr',
        name: 'Reverse-Engineered Centerline Radius from Outer Straightedge Gap',
        formula: 'R_out = g_apex / (sec(θ/2) − 1)  ;  CLR = R_out − OD/2',
        substitution: `g_apex=${fmtL(gap, 2)}, θ=${thetaDeg.toFixed(1)}°, OD=${fmtL(od, 1)}`,
        resultDisplay: `CLR = ${fmtL(centerlineRadiusMm)} (${clrRatioD.toFixed(2)}×D) · R_out = ${fmtL(outerRadiusMm)}`,
        standard: 'Exact Tangent-Apex Secant Geometry',
        classification: 'analytical',
      },
      {
        id: 'geom-tube-cut',
        name: 'Tangent Setback, Bend Arc & Total Straight Tube Cut Length',
        formula: 'T_out = R_out·tan(θ/2)  ;  L_cut = (L₁−T_out) + (L₂−T_out) + CLR·θ_rad',
        substitution: `T_out=${fmtL(outerTangentSetbackMm)}, L_arc=${fmtL(bendArcLengthMm)}`,
        resultDisplay: `Cut Length = ${fmtL(totalCutLengthMm)} (Bend Gain ${fmtL(bendGainMm)})`,
        standard: 'Rotary-Draw Tangent Cut-Length Conservation',
        classification: 'analytical',
      },
    ],
  };
}

// ============================================================================
// TOOL 7: COMPOUND MITRE & 3D RHS / BOX-SECTION FRAME CUT CALCULATOR
// ============================================================================

export type CompoundMitreSubMode = 'splayed-frame' | 'rhs-brace';

export interface CompoundMitreInput {
  subMode: CompoundMitreSubMode;
  // Sub-mode A: Splayed Frame / Hopper / Tilted Gusset (butt or mitred corner)
  /** Number of equal sides (4 = square/rect hopper, 6 = hex, 8 = oct) OR custom plan corner angle */
  planCornerAngleDeg: number; // Interior plan corner angle Φ (90° for square/rect frame)
  /** Wall slope angle β measured from HORIZONTAL (0° = flat picture frame, 90° = vertical box wall) */
  wallSlopeFromHorizDeg: number;
  // Sub-mode B: 3D Compound RHS / Box-Section Brace meeting a flat bulkhead/frame plate
  rhsWidthMm: number; // W (horizontal width lying on saw bed)
  rhsHeightMm: number; // H (vertical height against saw fence)
  rhsWallMm: number;
  /** Plan yaw angle ψ (rotation in horizontal XY plane away from 90° square, 0°..70°) */
  planYawDeg: number;
  /** Elevation pitch angle φ (tilt up from horizontal plane, 0°..70°) */
  elevationPitchDeg: number;
}

export interface CompoundMitreResult {
  subMode: CompoundMitreSubMode;
  // Saw settings (common to both modes)
  sawMiterAngleDeg: number; // Horizontal saw vise/table swing from 90° square cut
  sawBevelTiltDeg: number; // Blade tilt angle from 0° vertical
  /** Interior dihedral angle between the two meeting faces (splayed frame) or tube-to-plate true angle */
  trueIncludedAngleDeg: number;
  /** Complementary angle to 90° for band-saw protractor scales graduated from 90° down */
  sawProtractorReadingDeg: number;
  // Splayed-frame specific
  planHalfAngleDeg: number;
  dihedralAngleDeg: number;
  // RHS brace specific (4-face wraparound cut setbacks from square datum line)
  topFaceCutAngleDeg: number;
  sideFaceCutAngleDeg: number;
  widthSetbackMm: number; // Δs_W = W * tan(ψ) / cos(φ)
  heightSetbackMm: number; // Δs_H = H * tan(φ)
  totalAxialCutEnvelopeMm: number; // Δs_W + Δs_H
  perimeterMm: number; // 2*(W + H)
  /** 4 corner setbacks around the unwrapped RHS tube [start, +W, +W+H, +2W+H, +2W+2H] */
  wrapProfilePoints: Array<{ uMm: number; sMm: number; cornerLabel: string }>;
  warnings: string[];
  equations: VerifiedEquationItem[];
}

export function createDefaultCompoundMitreInput(): CompoundMitreInput {
  return {
    subMode: 'rhs-brace',
    planCornerAngleDeg: 90,
    wallSlopeFromHorizDeg: 45,
    rhsWidthMm: 50,
    rhsHeightMm: 25,
    rhsWallMm: 2.5,
    planYawDeg: 30,
    elevationPitchDeg: 20,
  };
}

export function calculateCompoundMitre(
  input: CompoundMitreInput,
  unit: UnitSystem = 'mm'
): CompoundMitreResult {
  const fmtL = (mm: number, dec = 2) =>
    unit === 'in' ? `${(mm / 25.4).toFixed(dec + 1)} in` : `${mm.toFixed(dec)} mm`;

  const warnings: string[] = [];

  if (input.subMode === 'splayed-frame') {
    const phiPlan = Math.max(20, Math.min(170, input.planCornerAngleDeg || 90));
    const gamma = phiPlan / 2; // Plan corner half-angle
    const beta = Math.max(0.1, Math.min(89.9, input.wallSlopeFromHorizDeg || 45));

    const gammaRad = gamma * DEG_TO_RAD;
    const betaRad = beta * DEG_TO_RAD;

    // Exact 3D vector cross-product derivation:
    // tan(M) = cos(β) * cot(γ)   (saw miter angle swung from 90° square)
    // sin(B) = sin(β) * cos(γ)   (saw blade bevel tilt from 0° vertical)
    const tanM = Math.cos(betaRad) / Math.tan(gammaRad);
    const miterDeg = Math.atan(tanM) * RAD_TO_DEG;

    const sinB = Math.max(-1, Math.min(1, Math.sin(betaRad) * Math.cos(gammaRad)));
    const bevelDeg = Math.asin(sinB) * RAD_TO_DEG;

    // Exact interior dihedral angle between adjacent sloped walls: Ψ = 180° - 2*B
    const dihedralDeg = 180 - 2 * bevelDeg;
    const protractorDeg = 90 - miterDeg;

    if (bevelDeg > 45) {
      warnings.push(
        `Blade bevel tilt (${bevelDeg.toFixed(2)}°) exceeds standard 45° mitre/cold-saw tilt stops. Use a vertical jig or flip the board onto its edge.`
      );
    }
    if (miterDeg > 60) {
      warnings.push(
        `Miter swing (${miterDeg.toFixed(2)}°) exceeds typical 60° saw vise capacity — clamp with a 45° auxiliary wedge fixture.`
      );
    }

    return {
      subMode: 'splayed-frame',
      sawMiterAngleDeg: Number(miterDeg.toFixed(3)),
      sawBevelTiltDeg: Number(bevelDeg.toFixed(3)),
      trueIncludedAngleDeg: Number(dihedralDeg.toFixed(2)),
      sawProtractorReadingDeg: Number(protractorDeg.toFixed(2)),
      planHalfAngleDeg: Number(gamma.toFixed(2)),
      dihedralAngleDeg: Number(dihedralDeg.toFixed(2)),
      topFaceCutAngleDeg: Number(miterDeg.toFixed(3)),
      sideFaceCutAngleDeg: Number(bevelDeg.toFixed(3)),
      widthSetbackMm: 0,
      heightSetbackMm: 0,
      totalAxialCutEnvelopeMm: 0,
      perimeterMm: 0,
      wrapProfilePoints: [],
      warnings,
      equations: [
        {
          id: 'cm-splay-miter',
          name: 'Compound Saw Miter Angle (Splayed Frame)',
          formula: 'M = arctan( cos(β) · cot(Φ / 2) )',
          substitution: `arctan( cos(${beta.toFixed(1)}°) · cot(${gamma.toFixed(1)}°) )`,
          resultDisplay: `${miterDeg.toFixed(3)}° (scale reading ${protractorDeg.toFixed(2)}° from 90°)`,
          standard: '3D Vector Mitre-Plane Intersection',
          classification: 'analytical',
        },
        {
          id: 'cm-splay-bevel',
          name: 'Saw Blade Bevel Tilt (From Vertical)',
          formula: 'B = arcsin( sin(β) · cos(Φ / 2) )',
          substitution: `arcsin( sin(${beta.toFixed(1)}°) · cos(${gamma.toFixed(1)}°) )`,
          resultDisplay: `${bevelDeg.toFixed(3)}°`,
          standard: 'Exact Unit-Normal Cross Product',
          classification: 'analytical',
        },
        {
          id: 'cm-splay-dihedral',
          name: 'Interior Dihedral Angle Between Adjacent Walls',
          formula: 'Ψ = 180° - 2·B',
          substitution: `180° - 2 × ${bevelDeg.toFixed(3)}°`,
          resultDisplay: `${dihedralDeg.toFixed(2)}°`,
          standard: 'Check: 45° 4-sided pyramid → M = 35.264°, B = 30.000°, Ψ = 120.000°',
          classification: 'analytical',
        },
      ],
    };
  }

  // Sub-mode B: 3D Compound RHS / Box-Section Brace meeting vertical bulkhead/plate
  const W = Math.max(10, Math.min(300, input.rhsWidthMm || 50));
  const H = Math.max(10, Math.min(300, input.rhsHeightMm || 25));
  const psi = Math.max(0, Math.min(70, input.planYawDeg || 0));
  const phi = Math.max(0, Math.min(70, input.elevationPitchDeg || 0));

  const psiRad = psi * DEG_TO_RAD;
  const phiRad = phi * DEG_TO_RAD;

  // Exact bulkhead plane intersection in RHS tube-local coordinates (u across width W, v across height H):
  // Axial cut profile: s(u, v) = u * (tan(ψ) / cos(φ)) + v * tan(φ)
  const tanTop = Math.tan(psiRad) / Math.cos(phiRad);
  const topFaceCutAngleDeg = Math.atan(tanTop) * RAD_TO_DEG;
  const sideFaceCutAngleDeg = phi;

  // When stock lies flat on the saw bed (width W horizontal, height H vertical):
  // Horizontal vise miter swing = topFaceCutAngleDeg = arctan(tan(ψ)/cos(φ))
  // Blade bevel tilt from vertical = arcsin(sin(φ) * cos(ψ))
  const sinBevel = Math.max(-1, Math.min(1, Math.sin(phiRad) * Math.cos(psiRad)));
  const sawBevelTiltDeg = Math.asin(sinBevel) * RAD_TO_DEG;

  // True 3D compound angle between tube axis and bulkhead normal: cos(θ) = cos(φ)*cos(ψ)
  const trueCompoundDeg =
    Math.acos(Math.max(-1, Math.min(1, Math.cos(phiRad) * Math.cos(psiRad)))) * RAD_TO_DEG;

  const widthSetbackMm = W * tanTop;
  const heightSetbackMm = H * Math.tan(phiRad);
  const totalAxialCutEnvelopeMm = widthSetbackMm + heightSetbackMm;
  const perimeterMm = 2 * (W + H);

  // Unwrapped 4-face cut wraparound profile starting at Top-Left corner (u=0, v=0 → s=0):
  // Corner 0 (Top-Left): u=0, v=0 → s = 0
  // Corner 1 (Top-Right): u=W, v=0 → s = Δs_W
  // Corner 2 (Bot-Right): u=W, v=H → s = Δs_W + Δs_H
  // Corner 3 (Bot-Left): u=0, v=H → s = Δs_H
  // Corner 4 (Closure Top-Left): u=0, v=0 → s = 0
  const wrapProfilePoints = [
    { uMm: 0, sMm: 0, cornerLabel: 'TL (0)' },
    { uMm: W, sMm: Number(widthSetbackMm.toFixed(2)), cornerLabel: 'TR (+W)' },
    { uMm: W + H, sMm: Number(totalAxialCutEnvelopeMm.toFixed(2)), cornerLabel: 'BR (+W+H)' },
    { uMm: 2 * W + H, sMm: Number(heightSetbackMm.toFixed(2)), cornerLabel: 'BL (+2W+H)' },
    { uMm: perimeterMm, sMm: 0, cornerLabel: 'TL (Wrap)' },
  ];

  if (topFaceCutAngleDeg > 60) {
    warnings.push(
      `Top-face miter angle (${topFaceCutAngleDeg.toFixed(1)}°) exceeds standard 60° bandsaw vise range — lay out the 4-face wrap template and cut freehand or with an angle jig.`
    );
  }
  if (sawBevelTiltDeg > 45) {
    warnings.push(
      `Combined bevel tilt (${sawBevelTiltDeg.toFixed(1)}°) exceeds 45°. For standard horizontal bandsaws without head tilt, cut using the 4-face wraparound setbacks on each flat.`
    );
  }

  return {
    subMode: 'rhs-brace',
    sawMiterAngleDeg: Number(topFaceCutAngleDeg.toFixed(3)),
    sawBevelTiltDeg: Number(sawBevelTiltDeg.toFixed(3)),
    trueIncludedAngleDeg: Number(trueCompoundDeg.toFixed(2)),
    sawProtractorReadingDeg: Number((90 - topFaceCutAngleDeg).toFixed(2)),
    planHalfAngleDeg: psi,
    dihedralAngleDeg: Number((90 - trueCompoundDeg).toFixed(2)),
    topFaceCutAngleDeg: Number(topFaceCutAngleDeg.toFixed(3)),
    sideFaceCutAngleDeg: Number(sideFaceCutAngleDeg.toFixed(3)),
    widthSetbackMm: Number(widthSetbackMm.toFixed(2)),
    heightSetbackMm: Number(heightSetbackMm.toFixed(2)),
    totalAxialCutEnvelopeMm: Number(totalAxialCutEnvelopeMm.toFixed(2)),
    perimeterMm: Number(perimeterMm.toFixed(2)),
    wrapProfilePoints,
    warnings,
    equations: [
      {
        id: 'cm-rhs-top',
        name: 'Top / Bottom Face Cut Angle (Saw Vise Miter)',
        formula: 'α_top = arctan( tan(ψ) / cos(φ) )',
        substitution: `arctan( tan(${psi.toFixed(1)}°) / cos(${phi.toFixed(1)}°) )`,
        resultDisplay: `${topFaceCutAngleDeg.toFixed(3)}°`,
        standard: 'Exact 3D Plane-RHS Intersection',
        classification: 'analytical',
      },
      {
        id: 'cm-rhs-bevel',
        name: 'Blade Bevel Tilt (Stock Flat on Bed)',
        formula: 'B_saw = arcsin( sin(φ) · cos(ψ) )',
        substitution: `arcsin( sin(${phi.toFixed(1)}°) · cos(${psi.toFixed(1)}°) )`,
        resultDisplay: `${sawBevelTiltDeg.toFixed(3)}° (Side-face scribe angle α_side = ${sideFaceCutAngleDeg.toFixed(1)}°)`,
        standard: 'Exact 3D Normal Projection',
        classification: 'analytical',
      },
      {
        id: 'cm-rhs-true',
        name: 'True 3D Compound Angle (Axis to Bulkhead Normal)',
        formula: 'θ_true = arccos( cos(φ) · cos(ψ) )',
        substitution: `arccos( cos(${phi.toFixed(1)}°) · cos(${psi.toFixed(1)}°) )`,
        resultDisplay: `${trueCompoundDeg.toFixed(2)}° (acute contact angle ${(90 - trueCompoundDeg).toFixed(2)}°)`,
        standard: 'Spherical Right Triangle',
        classification: 'analytical',
      },
      {
        id: 'cm-rhs-setbacks',
        name: '4-Face Wraparound Corner Setbacks',
        formula: 'Δs_W = W·tan(ψ)/cos(φ),  Δs_H = H·tan(φ),  Δs_total = Δs_W + Δs_H',
        substitution: `${W.toFixed(1)}×${tanTop.toFixed(4)} + ${H.toFixed(1)}×tan(${phi.toFixed(1)}°)`,
        resultDisplay: `Δs_W = ${fmtL(widthSetbackMm)}, Δs_H = ${fmtL(heightSetbackMm)}, Total = ${fmtL(totalAxialCutEnvelopeMm)}`,
        standard: 'Direct Scribe Wraparound (Zero Compound Saw Required)',
        classification: 'analytical',
      },
    ],
  };
}

// ============================================================================
// CAM DXF EXPORTER (FOR TRILATERATION PLATE, 1:1 ELLIPSE, PCD, ARC & RHS WRAP)
// ============================================================================

export function buildShopGeometryDxf(
  mode: ShopGeometryMode,
  circleRes: CircleCenterResult,
  trilatInput: TrilaterationInput,
  trilatRes: TrilaterationResult,
  ellipseRes: StringEllipseResult,
  pcdInput: DividerPcdInput,
  pcdRes: DividerPcdResult,
  compoundRes?: CompoundMitreResult
): string {
  let dxf =
    `0\nSECTION\n2\nHEADER\n9\n$INSUNITS\n70\n4\n0\nENDSEC\n` +
    `0\nSECTION\n2\nTABLES\n0\nTABLE\n2\nLAYER\n70\n2\n` +
    `0\nLAYER\n2\nGEOMETRY\n70\n0\n62\n7\n6\nCONTINUOUS\n` +
    `0\nLAYER\n2\nCENTERLINES\n70\n0\n62\n3\n6\nCONTINUOUS\n` +
    `0\nENDTAB\n0\nENDSEC\n0\nSECTION\n2\nENTITIES\n`;

  const addCircle = (x: number, y: number, r: number, layer = 'GEOMETRY') => {
    dxf += `0\nCIRCLE\n8\n${layer}\n10\n${x.toFixed(3)}\n20\n${y.toFixed(3)}\n30\n0.0\n40\n${r.toFixed(3)}\n`;
  };
  const addLine = (x1: number, y1: number, x2: number, y2: number, layer = 'CENTERLINES') => {
    dxf += `0\nLINE\n8\n${layer}\n10\n${x1.toFixed(3)}\n20\n${y1.toFixed(3)}\n30\n0.0\n11\n${x2.toFixed(3)}\n21\n${y2.toFixed(3)}\n31\n0.0\n`;
  };

  if (mode === 'trilateration') {
    const rDat = Math.max(1, trilatInput.datumDiaMm / 2);
    addCircle(0, 0, rDat, 'GEOMETRY');
    addCircle(trilatRes.baselineABMm, 0, rDat, 'GEOMETRY');
    addLine(0, 0, trilatRes.baselineABMm, 0, 'CENTERLINES');
    for (const h of trilatRes.solvedHoles) {
      if (!h.valid) continue;
      addCircle(h.xMm, h.yMm, Math.max(1, h.holeDiaMm / 2), 'GEOMETRY');
    }
  } else if (mode === 'string-ellipse') {
    const a = ellipseRes.semiMajorAMm;
    const b = ellipseRes.semiMinorBMm;
    const c = ellipseRes.focalOffsetCMm;
    dxf += `0\nPOLYLINE\n8\nGEOMETRY\n66\n1\n70\n1\n`;
    for (let i = 0; i < 72; i++) {
      const t = (i / 72) * Math.PI * 2;
      dxf += `0\nVERTEX\n8\nGEOMETRY\n10\n${(a * Math.cos(t)).toFixed(3)}\n20\n${(b * Math.sin(t)).toFixed(3)}\n30\n0.0\n`;
    }
    dxf += `0\nSEQEND\n`;
    addLine(-a - 10, 0, a + 10, 0, 'CENTERLINES');
    addLine(0, -b - 10, 0, b + 10, 'CENTERLINES');
    // Focal pin marks (1.5 mm radius circles)
    addCircle(-c, 0, 1.5, 'CENTERLINES');
    addCircle(c, 0, 1.5, 'CENTERLINES');
  } else if (mode === 'divider-pcd') {
    const rPcd = pcdInput.pcdMm / 2;
    const rHole = Math.max(1, pcdInput.holeDiaMm / 2);
    addCircle(0, 0, rPcd, 'CENTERLINES');
    addLine(-rPcd - 10, 0, rPcd + 10, 0, 'CENTERLINES');
    addLine(0, -rPcd - 10, 0, rPcd + 10, 'CENTERLINES');
    for (const h of pcdRes.holes) {
      addCircle(h.xMm, h.yMm, rHole, 'GEOMETRY');
    }
  } else if (mode === 'compound-mitre' && compoundRes && compoundRes.wrapProfilePoints.length >= 5) {
    // 1:1 Unwrapped 4-face RHS cut wrap template (perimeter along X, axial setback along Y)
    const pts = compoundRes.wrapProfilePoints;
    const baseMargin = 25;
    // Bottom datum baseline (square reference line)
    addLine(0, 0, compoundRes.perimeterMm, 0, 'GEOMETRY');
    // Left and right closure edges
    addLine(0, 0, 0, baseMargin + pts[0].sMm, 'GEOMETRY');
    addLine(compoundRes.perimeterMm, 0, compoundRes.perimeterMm, baseMargin + pts[4].sMm, 'GEOMETRY');
    // 4-face cut polyline
    for (let i = 0; i < pts.length - 1; i++) {
      addLine(
        pts[i].uMm,
        baseMargin + pts[i].sMm,
        pts[i + 1].uMm,
        baseMargin + pts[i + 1].sMm,
        'GEOMETRY'
      );
    }
    // Corner fold lines
    for (let i = 1; i < pts.length - 1; i++) {
      addLine(pts[i].uMm, 0, pts[i].uMm, baseMargin + pts[i].sMm, 'CENTERLINES');
    }
  } else {
    // Export solved circle / arc reference
    const r = Math.max(5, circleRes.radiusMm || 50);
    addCircle(circleRes.centerXMm, circleRes.centerYMm, r, 'GEOMETRY');
    addCircle(circleRes.centerXMm, circleRes.centerYMm, 2, 'CENTERLINES');
  }

  dxf += `0\nENDSEC\n0\nEOF\n`;
  return dxf;
}

// ============================================================================
// PRINTABLE SHOP LAYOUT SHEET (HTML)
// ============================================================================

function escHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function buildShopGeometrySheetHtml(
  mode: ShopGeometryMode,
  circleRes: CircleCenterResult,
  trilatRes: TrilaterationResult,
  diagRes: DiagonalRuleResult,
  ellipseRes: StringEllipseResult,
  pcdInput: DividerPcdInput,
  pcdRes: DividerPcdResult,
  tubeRes: TubeReverseResult,
  unit: UnitSystem,
  compoundRes?: CompoundMitreResult
): string {
  const fmtL = (mm: number, dec = 2) =>
    unit === 'in' ? `${(mm / 25.4).toFixed(dec + 1)} in` : `${mm.toFixed(dec)} mm`;

  let title = 'FormMetal — Shop Geometry & Layout Sheet';
  let kpis = '';
  let details = '';

  if (mode === 'circle-center') {
    title = 'FormMetal — Unknown Circle Center & Arc Radius Layout';
    kpis = `
      <div class="kpi"><div class="lbl">Solved Radius</div><div class="val">${escHtml(fmtL(circleRes.radiusMm))}</div></div>
      <div class="kpi"><div class="lbl">Full Diameter</div><div class="val">Ø${escHtml(fmtL(circleRes.diameterMm))}</div></div>
      <div class="kpi"><div class="lbl">Center (X, Y)</div><div class="val">${escHtml(fmtL(circleRes.centerXMm, 1))}, ${escHtml(fmtL(circleRes.centerYMm, 1))}</div></div>
      <div class="kpi"><div class="lbl">Included Arc / Length</div><div class="val">${circleRes.includedAngleDeg}° · ${escHtml(fmtL(circleRes.arcLengthMm, 1))}</div></div>
    `;
  } else if (mode === 'trilateration') {
    title = 'FormMetal — 2-Pin Trilateration Hole Coordinates';
    kpis = `
      <div class="kpi"><div class="lbl">Datum Baseline A→B</div><div class="val">${escHtml(fmtL(trilatRes.baselineABMm, 1))}</div></div>
      <div class="kpi"><div class="lbl">Solved Holes</div><div class="val">${trilatRes.validCount} valid</div></div>
      <div class="kpi"><div class="lbl">Envelope Width</div><div class="val">${escHtml(fmtL(trilatRes.boundingWidthMm, 1))}</div></div>
      <div class="kpi"><div class="lbl">Envelope Height</div><div class="val">${escHtml(fmtL(trilatRes.boundingHeightMm, 1))}</div></div>
    `;
    details = `<table><thead><tr><th>Hole</th><th>r₁ from A</th><th>r₂ from B</th><th>X (mm)</th><th>Y (mm)</th></tr></thead><tbody>${trilatRes.solvedHoles
      .map(
        (h) =>
          `<tr><td>${escHtml(h.label)}</td><td>${h.distFromAMm}</td><td>${h.distFromBMm}</td><td>${h.valid ? h.xMm : 'Invalid'}</td><td>${h.valid ? h.yMm : escHtml(h.errorMsg || '')}</td></tr>`
      )
      .join('')}</tbody></table>`;
  } else if (mode === 'diagonal-rule') {
    const fmtRule = (mm: number) =>
      unit === 'in'
        ? `${Number((mm / 25.4).toFixed(2))} in`
        : `${Number(mm.toFixed(1))} mm`;
    title = 'FormMetal — Diagonal-Rule Equal Spacing Setup';
    kpis = `
      <div class="kpi"><div class="lbl">Net Span</div><div class="val">${escHtml(fmtL(diagRes.netSpanMm, 1))}</div></div>
      <div class="kpi"><div class="lbl">Exact Bay Pitch</div><div class="val">${escHtml(fmtL(diagRes.exactBayPitchMm))}</div></div>
      <div class="kpi"><div class="lbl">Angled Ruler Span</div><div class="val">${escHtml(fmtRule(diagRes.diagonalRulerLengthMm))} (${diagRes.rulerAngleDeg}°)</div></div>
      <div class="kpi"><div class="lbl">Tick Every</div><div class="val">${escHtml(fmtRule(diagRes.chosenTickStepMm))}</div></div>
    `;
  } else if (mode === 'string-ellipse') {
    title = 'FormMetal — Two-Pin String Ellipse & Bulkhead Cutout';
    kpis = `
      <div class="kpi"><div class="lbl">Major × Minor Axes</div><div class="val">${escHtml(fmtL(ellipseRes.majorAxisMm, 1))} × ${escHtml(fmtL(ellipseRes.minorAxisMm, 1))}</div></div>
      <div class="kpi"><div class="lbl">Pin Offset (±c)</div><div class="val">±${escHtml(fmtL(ellipseRes.focalOffsetCMm))}</div></div>
      <div class="kpi"><div class="lbl">Pin-to-Pin Span (2c)</div><div class="val">${escHtml(fmtL(ellipseRes.pinToPinSpacingMm))}</div></div>
      <div class="kpi"><div class="lbl">Closed Wire Loop</div><div class="val">${escHtml(fmtL(ellipseRes.closedLoopLengthMm))}</div></div>
    `;
  } else if (mode === 'divider-pcd') {
    title = 'FormMetal — Divider Bolt-Circle (PCD) Layout Coordinates';
    kpis = `
      <div class="kpi"><div class="lbl">Target PCD × Holes</div><div class="val">Ø${escHtml(fmtL(pcdInput.pcdMm, 2))} × ${pcdInput.holeCount}</div></div>
      <div class="kpi"><div class="lbl">Adjacent Divider Step</div><div class="val">${escHtml(fmtL(pcdRes.adjacentChordMm))}</div></div>
      <div class="kpi"><div class="lbl">Max Cross-Check Chord</div><div class="val">${escHtml(fmtL(pcdRes.maxSpanChordMm))}</div></div>
      <div class="kpi"><div class="lbl">Step Angle</div><div class="val">${pcdRes.stepAngleDeg}°</div></div>
    `;
    details = `<table><thead><tr><th>#</th><th>Angle (°)</th><th>X (mm)</th><th>Y (mm)</th></tr></thead><tbody>${pcdRes.holes
      .map(
        (h) =>
          `<tr><td>${h.index}</td><td>${h.angleDeg}°</td><td>${h.xMm}</td><td>${h.yMm}</td></tr>`
      )
      .join('')}</tbody></table>`;
  } else if (mode === 'compound-mitre' && compoundRes) {
    title =
      compoundRes.subMode === 'splayed-frame'
        ? 'FormMetal — Compound Mitre & Splayed Frame Cut Sheet'
        : 'FormMetal — 3D Compound RHS / Box-Section Cut Sheet';
    kpis = `
      <div class="kpi"><div class="lbl">Saw Miter Swing</div><div class="val">${compoundRes.sawMiterAngleDeg.toFixed(2)}°</div></div>
      <div class="kpi"><div class="lbl">Blade Bevel Tilt</div><div class="val">${compoundRes.sawBevelTiltDeg.toFixed(2)}°</div></div>
      <div class="kpi"><div class="lbl">${compoundRes.subMode === 'splayed-frame' ? 'Interior Dihedral' : 'True 3D Angle'}</div><div class="val">${compoundRes.trueIncludedAngleDeg.toFixed(2)}°</div></div>
      <div class="kpi"><div class="lbl">${compoundRes.subMode === 'splayed-frame' ? '90° Scale Reading' : 'Total Axial Envelope'}</div><div class="val">${compoundRes.subMode === 'splayed-frame' ? `${compoundRes.sawProtractorReadingDeg.toFixed(2)}°` : escHtml(fmtL(compoundRes.totalAxialCutEnvelopeMm, 2))}</div></div>
    `;
    if (compoundRes.subMode === 'rhs-brace') {
      details = `<table><thead><tr><th>Corner</th><th>Wrap Distance u</th><th>Axial Setback s</th></tr></thead><tbody>${compoundRes.wrapProfilePoints
        .map(
          (p) =>
            `<tr><td>${escHtml(p.cornerLabel)}</td><td>${escHtml(fmtL(p.uMm, 1))}</td><td>${escHtml(fmtL(p.sMm, 2))}</td></tr>`
        )
        .join('')}</tbody></table>`;
    }
  } else {
    title = 'FormMetal — Reverse-Engineered Tube Bend Sheet';
    kpis = `
      <div class="kpi"><div class="lbl">Centerline Radius (CLR)</div><div class="val">${escHtml(fmtL(tubeRes.centerlineRadiusMm))} (${tubeRes.clrRatioD}×D)</div></div>
      <div class="kpi"><div class="lbl">Outer Tangent Setback</div><div class="val">${escHtml(fmtL(tubeRes.outerTangentSetbackMm))}</div></div>
      <div class="kpi"><div class="lbl">Bend Arc Length</div><div class="val">${escHtml(fmtL(tubeRes.bendArcLengthMm))}</div></div>
      <div class="kpi"><div class="lbl">Total Tube Cut Length</div><div class="val">${escHtml(fmtL(tubeRes.totalCutLengthMm))}</div></div>
    `;
  }

  return `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8" />
<title>${escHtml(title)}</title>
<style>
  body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; color: #0f172a; margin: 24px; font-size: 12px; }
  h1 { font-size: 17px; margin: 0 0 12px 0; }
  .grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin-bottom: 14px; }
  .kpi { border: 1px solid #cbd5e1; border-radius: 6px; padding: 8px 10px; }
  .kpi .lbl { font-size: 10px; color: #64748b; text-transform: uppercase; }
  .kpi .val { font-size: 14px; font-weight: 700; font-family: monospace; margin-top: 2px; }
  table { width: 100%; border-collapse: collapse; margin-top: 10px; font-family: monospace; font-size: 11px; }
  th, td { border: 1px solid #cbd5e1; padding: 5px 8px; text-align: left; }
  th { background: #f8fafc; }
</style></head><body>
  <h1>${escHtml(title)}</h1>
  <div class="grid">${kpis}</div>
  ${details}
</body></html>`;
}
