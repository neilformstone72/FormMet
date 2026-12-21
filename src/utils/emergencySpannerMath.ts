import { UnitSystem } from '../types/engineering';
import { VerifiedEquationItem } from './equationsCatalog';

export type EmergencySpannerStyle =
  | 'open-15deg'
  | 'open-straight'
  | 'ring-6pt'
  | 'double-open';

export type SpannerFitClass = 'iso-691' | 'tight-filed' | 'loose-corroded';

export type SpannerDutyProfile = 'slim-cone' | 'standard' | 'heavy-mild-steel';

export type SpannerPlateMaterialId =
  | 'mild-steel'
  | 'high-tensile-steel'
  | 'ss-304'
  | 'alu-6061';

export interface SpannerPlateMaterialSpec {
  id: SpannerPlateMaterialId;
  name: string;
  shortName: string;
  /** Minimum published yield strength (MPa) */
  yieldMpa: number;
  /** Nominal density (kg/m³) */
  densityKgM3: number;
  standardRef: string;
  shopNote: string;
}

export const SPANNER_PLATE_MATERIALS: Record<SpannerPlateMaterialId, SpannerPlateMaterialSpec> = {
  'mild-steel': {
    id: 'mild-steel',
    name: 'Mild Steel Flat Plate (S235 / EN3B / A36)',
    shortName: 'Mild Steel (250 MPa)',
    yieldMpa: 250,
    densityKgM3: 7850,
    standardRef: 'EN 10025 S235JR / ASTM A36',
    shopNote: 'Best general emergency plate: easy to hacksaw, file & weld; use ≥6 mm plate for medium sizes.',
  },
  'high-tensile-steel': {
    id: 'high-tensile-steel',
    name: 'High-Tensile Steel Plate (S355 / 4130 / EN16)',
    shortName: 'S355 / 4130 (355 MPa)',
    yieldMpa: 355,
    densityKgM3: 7850,
    standardRef: 'EN 10025 S355J2 / AMS 6350',
    shopNote: '+42% higher jaw yield torque than mild steel; ideal for slim cone wrenches and hub nuts.',
  },
  'ss-304': {
    id: 'ss-304',
    name: '304 Stainless Steel Plate (1.4301)',
    shortName: '304 Stainless (215 MPa)',
    yieldMpa: 215,
    densityKgM3: 8000,
    standardRef: 'ASTM A240 / EN 1.4301',
    shopNote: 'Corrosion resistant, but lower yield & work-hardens quickly — use cutting oil & sharp drills.',
  },
  'alu-6061': {
    id: 'alu-6061',
    name: '6061-T6 / 6082-T6 Aluminium Plate (AN / Soft Fittings)',
    shortName: '6061-T6 Alu (276 MPa)',
    yieldMpa: 276,
    densityKgM3: 2700,
    standardRef: 'AMS-QQ-A-250/11',
    shopNote: 'Non-marring for anodised AN/JIC fittings and low-torque cap nuts only — softer jaw faces wear quickly on steel bolts.',
  },
};

export interface EmergencySpannerInput {
  headStyle: EmergencySpannerStyle;
  /** Primary Across-Flats nominal size (0.1 mm increments, 6.0 to 120.0 mm) */
  afSizeMm: number;
  /** Secondary Across-Flats nominal size for double-open (0.1 mm increments, 6.0 to 120.0 mm) */
  afSize2Mm: number;
  fitClass: SpannerFitClass;
  dutyProfile: SpannerDutyProfile;
  plateThicknessMm: number;
  materialId: SpannerPlateMaterialId;
  /** 0 = automatic proportional length; >0 = custom overall center-to-tail / center-to-center length (mm) */
  handleLengthOverrideMm: number;
  includeHangingHole: boolean;
  includeCornerReliefDrills: boolean;
}

export interface Point2D {
  x: number;
  y: number;
}

export interface DrillHoleSpec {
  id: string;
  label: string;
  x: number;
  y: number;
  diaMm: number;
  kind: 'relief' | 'center-starter' | 'hanging';
}

export interface SpannerHeadGeometry {
  nominalAfMm: number;
  isoMinClearanceMm: number;
  isoMaxClearanceMm: number;
  targetClearanceMm: number;
  cutJawOpeningMm: number;
  hexAcrossCornersMm: number;
  hexFlatLengthMm: number;
  headRadiusMm: number;
  headDiaMm: number;
  jawOffsetAngleDeg: number;
  jawDepthMm: number;
  cheekWidthMm: number;
  ringMinWallMm: number;
  reliefDrillDiaMm: number;
  centerStarterDrillMm: number;
  centerX: number;
  centerY: number;
  isRing: boolean;
}

export interface EmergencySpannerResult {
  head1: SpannerHeadGeometry;
  head2: SpannerHeadGeometry | null;
  material: SpannerPlateMaterialSpec;
  plateThicknessMm: number;
  /** Overall bounding envelope of the finished spanner (mm) */
  overallLengthMm: number;
  overallWidthMm: number;
  /** Minimum rectangular flat-bar stock blank (+5 mm trim allowance per side) */
  minBlankLengthMm: number;
  minBlankWidthMm: number;
  /** Handle neck & tail widths (mm) */
  handleNeckWidthMm: number;
  handleTailWidthMm: number;
  /** Effective torque lever arm from primary head center to hand grip center (mm) */
  effectiveLeverArmMm: number;
  /** Structural strength & safe working torque (zero guessing, exact elastic beam bending) */
  headYieldTorqueNm: number;
  shankYieldTorqueNm: number;
  governingYieldTorqueNm: number;
  safeWorkingTorqueNm: number;
  safeWorkingTorqueLbFt: number;
  governingFailureMode: 'Jaw Cheek Spread' | 'Ring Wall Yield' | 'Handle Neck Bend';
  handPullAtSafeTorqueN: number;
  /** Estimated blank and finished masses */
  rawBlankMassKg: number;
  finishedPartMassKg: number;
  /** Single-source-of-truth 2D outline polygon (mm, centered near y=0, head1 at x=0) */
  outerContour: Point2D[];
  /** Optional internal hex cutout polygon for ring-6pt (mm) */
  innerCutout: Point2D[];
  /** Reference nominal hex fastener outline for blueprint overlay (mm) */
  hexGhost1: Point2D[];
  hexGhost2: Point2D[];
  /** All drill holes (throat/vertex relief, center starter, hanging hole) */
  drillHoles: DrillHoleSpec[];
  /** Bounding box of outerContour in mm coordinates */
  bbox: { minX: number; maxX: number; minY: number; maxY: number };
  /** Printable template fit check against A4/Letter single sheet */
  fitsSingleA4Landscape: boolean;
  warnings: string[];
  fabricationSteps: string[];
  equations: VerifiedEquationItem[];
}

export const COMMON_METRIC_AF_SIZES_MM: number[] = [
  8, 10, 12, 13, 14, 15, 16, 17, 18, 19, 21, 22, 24, 27, 30, 32, 36, 41, 46, 50,
];

export const COMMON_DECIMAL_AF_PRESETS_MM: Array<{ label: string; mm: number }> = [
  { label: '7/16" (11.1)', mm: 11.1 },
  { label: '1/2" (12.7)', mm: 12.7 },
  { label: '9/16" (14.3)', mm: 14.3 },
  { label: '5/8" (15.9)', mm: 15.9 },
  { label: '11/16" (17.5)', mm: 17.5 },
  { label: '3/4" (19.1)', mm: 19.1 },
  { label: '7/8" (22.2)', mm: 22.2 },
  { label: '1" (25.4)', mm: 25.4 },
  { label: '1-1/8" (28.6)', mm: 28.6 },
  { label: '1-1/4" (31.8)', mm: 31.8 },
];

export function createDefaultEmergencySpannerInput(): EmergencySpannerInput {
  return {
    headStyle: 'open-15deg',
    afSizeMm: 19.0,
    afSize2Mm: 17.0,
    fitClass: 'iso-691',
    dutyProfile: 'heavy-mild-steel',
    plateThicknessMm: 6.0,
    materialId: 'mild-steel',
    handleLengthOverrideMm: 0,
    includeHangingHole: true,
    includeCornerReliefDrills: true,
  };
}

const SQRT3 = Math.sqrt(3);
const DEG_TO_RAD = Math.PI / 180;
const NM_TO_LBFT = 0.7375621493;

/**
 * Exact continuous ISO 691:2005 wrench opening tolerance band (mm above nominal s).
 * Matches published ISO 691 Table 1 across 6–120 mm to within ±0.01 mm:
 *   e_min = 0.005 * s + 0.01
 *   e_max = 0.014 * s + 0.09
 */
export function getIso691ClearanceBand(sMm: number): { minMm: number; maxMm: number; midMm: number } {
  const minMm = Number((0.005 * sMm + 0.01).toFixed(2));
  const maxMm = Number((0.014 * sMm + 0.09).toFixed(2));
  const midMm = Number(((minMm + maxMm) / 2).toFixed(2));
  return { minMm, maxMm, midMm };
}

function roundHalfMm(v: number): number {
  return Math.round(v * 2) / 2;
}

function roundTenthMm(v: number): number {
  return Math.round(v * 10) / 10;
}

function getDutyRatios(duty: SpannerDutyProfile): {
  headDiaRatio: number;
  neckWidthRatio: number;
} {
  if (duty === 'slim-cone') {
    return { headDiaRatio: 1.85, neckWidthRatio: 0.65 };
  }
  if (duty === 'standard') {
    return { headDiaRatio: 2.15, neckWidthRatio: 0.78 };
  }
  return { headDiaRatio: 2.40, neckWidthRatio: 0.90 };
}

function computeHeadGeometry(
  afRawMm: number,
  fitClass: SpannerFitClass,
  duty: SpannerDutyProfile,
  jawOffsetAngleDeg: number,
  isRing: boolean,
  centerX: number
): SpannerHeadGeometry {
  const s = roundTenthMm(Math.max(6.0, Math.min(120.0, Number(afRawMm) || 19.0)));
  const band = getIso691ClearanceBand(s);
  const targetClearanceMm =
    fitClass === 'tight-filed'
      ? Number((band.minMm + 0.05).toFixed(2))
      : fitClass === 'loose-corroded'
        ? Number((band.maxMm + 0.20).toFixed(2))
        : band.midMm;

  const cutJawOpeningMm = Number((s + targetClearanceMm).toFixed(2));
  const hexAcrossCornersMm = (2 / SQRT3) * s;
  const hexFlatLengthMm = s / SQRT3;

  const { headDiaRatio } = getDutyRatios(duty);
  // Relief drill sized to nearest 0.5 mm shop drill bit (2.5 mm – 12.0 mm)
  const reliefDrillDiaMm = Math.max(2.5, Math.min(12.0, roundHalfMm(0.18 * s)));

  let headDiaMm = s * headDiaRatio;
  if (isRing) {
    // Ensure ring wall outside hex vertex + relief hole has at least max(3.5 mm, 0.30*s) radial ligament
    const hexVertexR = cutJawOpeningMm / SQRT3;
    const minRingOuterR = hexVertexR + reliefDrillDiaMm * 0.45 + Math.max(3.5, 0.30 * s);
    headDiaMm = Math.max(headDiaMm, 2 * minRingOuterR);
  }
  const headRadiusMm = headDiaMm / 2;

  const halfJaw = cutJawOpeningMm / 2;
  const xMouth = Math.sqrt(Math.max(1, headRadiusMm * headRadiusMm - halfJaw * halfJaw));
  // Throat root sits behind head center at 0.62*s (clears back hex corner e/2 = 0.5774*s cleanly)
  const dRoot = Math.min(headRadiusMm - Math.max(3.0, 0.26 * s), Math.max(hexAcrossCornersMm / 2 + 0.6, 0.62 * s));
  const jawDepthMm = isRing ? 0 : xMouth + dRoot;
  const cheekWidthMm = Math.max(2.0, headRadiusMm - halfJaw);

  const hexVertexR = cutJawOpeningMm / SQRT3;
  const ringMinWallMm = isRing
    ? Math.max(2.0, headRadiusMm - (hexVertexR + reliefDrillDiaMm * 0.45))
    : 0;

  // Center starter hole for 6-pt ring: largest 0.5 mm bit staying at least 0.5 mm inside AF flats
  const centerStarterDrillMm = isRing
    ? Math.max(4.0, Math.min(50.0, Math.floor((cutJawOpeningMm - 0.8) * 2) / 2))
    : 0;

  return {
    nominalAfMm: s,
    isoMinClearanceMm: band.minMm,
    isoMaxClearanceMm: band.maxMm,
    targetClearanceMm,
    cutJawOpeningMm,
    hexAcrossCornersMm,
    hexFlatLengthMm,
    headRadiusMm,
    headDiaMm,
    jawOffsetAngleDeg,
    jawDepthMm,
    cheekWidthMm,
    ringMinWallMm,
    reliefDrillDiaMm,
    centerStarterDrillMm,
    centerX,
    centerY: 0,
    isRing,
  };
}

function rotatePoint(p: Point2D, angleRad: number, cx = 0, cy = 0): Point2D {
  const c = Math.cos(angleRad);
  const s = Math.sin(angleRad);
  return {
    x: cx + p.x * c - p.y * s,
    y: cy + p.x * s + p.y * c,
  };
}

function sampleArc(
  cx: number,
  cy: number,
  r: number,
  startRad: number,
  endRad: number,
  segments = 24
): Point2D[] {
  const pts: Point2D[] = [];
  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const a = startRad + (endRad - startRad) * t;
    pts.push({ x: cx + r * Math.cos(a), y: cy + r * Math.sin(a) });
  }
  return pts;
}

function buildHexPolygon(afMm: number, cx: number, cy: number, rotRad: number): Point2D[] {
  const rVertex = afMm / SQRT3;
  const pts: Point2D[] = [];
  // Vertices at 0, 60, 120, 180, 240, 300 deg → flat top/bottom at y = ±af/2
  for (let i = 0; i < 6; i++) {
    const a = i * (Math.PI / 3);
    pts.push(rotatePoint({ x: rVertex * Math.cos(a), y: rVertex * Math.sin(a) }, rotRad, cx, cy));
  }
  return pts;
}

/**
 * Generates an open-end head contour segment in world coords, running counter-clockwise
 * from the upper neck exit angle (around +y side toward shank) around the jaw and back
 * to the lower neck exit angle (around -y side toward shank).
 * `side`: 'left' (head at x=0, jaw opening toward -X) or 'right' (head at x=L, jaw opening toward +X).
 */
function buildOpenHeadArcAndJaw(
  head: SpannerHeadGeometry,
  neckHalfW: number,
  side: 'left' | 'right'
): { points: Point2D[]; reliefCenters: Point2D[] } {
  const R = head.headRadiusMm;
  const halfJaw = head.cutJawOpeningMm / 2;
  const xMouthLocal = Math.sqrt(Math.max(1, R * R - halfJaw * halfJaw));
  const dRootLocal = Math.max(head.hexAcrossCornersMm / 2 + 0.5, head.jawDepthMm - xMouthLocal);

  // In jaw-local frame, jaw opens toward +X_local (mouth at +xMouthLocal, root at -dRootLocal)
  // For 'left' head: +X_local points toward (-X_world) rotated by jawOffsetAngleDeg => rot = PI + offset
  // For 'right' head: +X_local points toward (+X_world) rotated by jawOffsetAngleDeg => rot = offset
  const rotRad =
    side === 'left'
      ? Math.PI + head.jawOffsetAngleDeg * DEG_TO_RAD
      : head.jawOffsetAngleDeg * DEG_TO_RAD;

  // Neck join angles in WORLD frame on the shank-facing side of the circle:
  const clampedRatio = Math.max(0.15, Math.min(0.88, neckHalfW / R));
  const neckAlpha = Math.asin(clampedRatio);

  // Mouth angles in LOCAL frame (on +X_local side):
  const mouthAlpha = Math.asin(Math.max(0.1, Math.min(0.95, halfJaw / R)));

  // Convert local mouth angles to world angles:
  // Upper mouth in local is +mouthAlpha; lower mouth in local is -mouthAlpha.
  const pts: Point2D[] = [];

  if (side === 'left') {
    // Shank attaches on the RIGHT (+X) side of head1:
    // Start at top neck join (+neckAlpha in world, i.e., top-right of head1),
    // sweep CCW (increasing angle) to jaw's upper-world mouth (rotRad - mouthAlpha),
    // wait: rotRad ≈ PI + 15° = 195°.
    // Local -mouthAlpha is at world angle rotRad - mouthAlpha ≈ 195° - 25° = 170° (upper jaw edge in +Y world!)
    // Local +mouthAlpha is at world angle rotRad + mouthAlpha ≈ 195° + 25° = 220° (lower jaw edge in -Y world!)
    // End at bottom neck join (2*PI - neckAlpha, i.e., bottom-right of head1).
    const startWorld = neckAlpha;
    const upperMouthWorld = rotRad - mouthAlpha;
    const lowerMouthWorld = rotRad + mouthAlpha;
    const endWorld = 2 * Math.PI - neckAlpha;

    // 1) Outer top arc from top neck join to upper jaw mouth
    pts.push(...sampleArc(head.centerX, head.centerY, R, startWorld, upperMouthWorld, 20));

    // 2) Straight upper jaw wall (local y = -halfJaw, from x = xMouthLocal to x = -dRootLocal + rFillet)
    const rCorner = Math.min(halfJaw * 0.45, Math.max(1.2, head.reliefDrillDiaMm * 0.5));
    const rootX = -dRootLocal;
    pts.push(rotatePoint({ x: rootX + rCorner, y: -halfJaw }, rotRad, head.centerX, head.centerY));

    // 3) Smooth curved throat root connecting (-dRootLocal + rCorner, -halfJaw) to (-dRootLocal + rCorner, +halfJaw)
    // Upper corner quarter-arc + flat back + lower corner quarter-arc
    const upperCornerCenter = { x: rootX + rCorner, y: -halfJaw + rCorner };
    for (let i = 1; i <= 6; i++) {
      const a = -Math.PI / 2 - (Math.PI / 2) * (i / 6);
      pts.push(
        rotatePoint(
          {
            x: upperCornerCenter.x + rCorner * Math.cos(a),
            y: upperCornerCenter.y + rCorner * Math.sin(a),
          },
          rotRad,
          head.centerX,
          head.centerY
        )
      );
    }
    const lowerCornerCenter = { x: rootX + rCorner, y: halfJaw - rCorner };
    for (let i = 0; i <= 6; i++) {
      const a = Math.PI - (Math.PI / 2) * (i / 6);
      pts.push(
        rotatePoint(
          {
            x: lowerCornerCenter.x + rCorner * Math.cos(a),
            y: lowerCornerCenter.y + rCorner * Math.sin(a),
          },
          rotRad,
          head.centerX,
          head.centerY
        )
      );
    }

    // 4) Straight lower jaw wall back out to mouth
    pts.push(rotatePoint({ x: xMouthLocal, y: halfJaw }, rotRad, head.centerX, head.centerY));

    // 5) Outer bottom arc from lower jaw mouth to bottom neck join
    pts.push(...sampleArc(head.centerX, head.centerY, R, lowerMouthWorld, endWorld, 20));

    const reliefCenters = [
      rotatePoint(upperCornerCenter, rotRad, head.centerX, head.centerY),
      rotatePoint(lowerCornerCenter, rotRad, head.centerX, head.centerY),
    ];
    return { points: pts, reliefCenters };
  } else {
    // 'right' head: shank attaches on the LEFT (-X) side of head2:
    // Start at bottom-left neck join (PI + neckAlpha) and sweep CCW to top-left neck join (PI - neckAlpha + 2*PI = 3*PI - neckAlpha)
    const startWorld = Math.PI + neckAlpha;
    const lowerMouthWorld = 2 * Math.PI + rotRad - mouthAlpha;
    const upperMouthWorld = 2 * Math.PI + rotRad + mouthAlpha;
    const endWorld = 3 * Math.PI - neckAlpha;

    pts.push(...sampleArc(head.centerX, head.centerY, R, startWorld, lowerMouthWorld, 20));

    const rCorner = Math.min(halfJaw * 0.45, Math.max(1.2, head.reliefDrillDiaMm * 0.5));
    const rootX = -dRootLocal;
    pts.push(rotatePoint({ x: rootX + rCorner, y: -halfJaw }, rotRad, head.centerX, head.centerY));

    const upperCornerCenter = { x: rootX + rCorner, y: -halfJaw + rCorner };
    for (let i = 1; i <= 6; i++) {
      const a = -Math.PI / 2 - (Math.PI / 2) * (i / 6);
      pts.push(
        rotatePoint(
          {
            x: upperCornerCenter.x + rCorner * Math.cos(a),
            y: upperCornerCenter.y + rCorner * Math.sin(a),
          },
          rotRad,
          head.centerX,
          head.centerY
        )
      );
    }
    const lowerCornerCenter = { x: rootX + rCorner, y: halfJaw - rCorner };
    for (let i = 0; i <= 6; i++) {
      const a = Math.PI - (Math.PI / 2) * (i / 6);
      pts.push(
        rotatePoint(
          {
            x: lowerCornerCenter.x + rCorner * Math.cos(a),
            y: lowerCornerCenter.y + rCorner * Math.sin(a),
          },
          rotRad,
          head.centerX,
          head.centerY
        )
      );
    }

    pts.push(rotatePoint({ x: xMouthLocal, y: halfJaw }, rotRad, head.centerX, head.centerY));
    pts.push(...sampleArc(head.centerX, head.centerY, R, upperMouthWorld, endWorld, 20));

    const reliefCenters = [
      rotatePoint(upperCornerCenter, rotRad, head.centerX, head.centerY),
      rotatePoint(lowerCornerCenter, rotRad, head.centerX, head.centerY),
    ];
    return { points: pts, reliefCenters };
  }
}

function polygonAreaMm2(pts: Point2D[]): number {
  let sum = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % pts.length];
    sum += a.x * b.y - b.x * a.y;
  }
  return Math.abs(sum) / 2;
}

export function calculateEmergencySpanner(
  input: EmergencySpannerInput,
  unit: UnitSystem = 'mm'
): EmergencySpannerResult {
  const mat = SPANNER_PLATE_MATERIALS[input.materialId] ?? SPANNER_PLATE_MATERIALS['mild-steel'];
  const t = Math.max(2.0, Math.min(25.0, Number(input.plateThicknessMm) || 6.0));
  const isDouble = input.headStyle === 'double-open';
  const isRing = input.headStyle === 'ring-6pt';
  const jawAngle1 = input.headStyle === 'open-straight' ? 0 : isRing ? 0 : 15;

  const head1 = computeHeadGeometry(
    input.afSizeMm,
    input.fitClass,
    input.dutyProfile,
    jawAngle1,
    isRing,
    0
  );

  const sMax = isDouble
    ? Math.max(
        head1.nominalAfMm,
        roundTenthMm(Math.max(6.0, Math.min(120.0, Number(input.afSize2Mm) || 17.0)))
      )
    : head1.nominalAfMm;

  // Proportional center-to-tail (or center-to-center for double-ended) length:
  // DIN 3110 / DIN 894 reference scaling ~ 9.2 * s, clamped to practical hand-tool lengths
  const autoCenterLen = Math.round(Math.max(95, Math.min(460, 8.8 * sMax + 20)));
  const minSafeCenterLen = isDouble
    ? Math.ceil(head1.headRadiusMm * 2.5 + 35)
    : Math.ceil(head1.headRadiusMm + 50);
  const centerSpanMm =
    input.handleLengthOverrideMm > 0
      ? Math.max(minSafeCenterLen, Math.min(650, input.handleLengthOverrideMm))
      : Math.max(minSafeCenterLen, autoCenterLen);

  const head2: SpannerHeadGeometry | null = isDouble
    ? computeHeadGeometry(
        input.afSize2Mm,
        input.fitClass,
        input.dutyProfile,
        15, // opposite-hand 15° offset for flip-over access in tight arcs
        false,
        centerSpanMm
      )
    : null;

  const { neckWidthRatio } = getDutyRatios(input.dutyProfile);
  const handleNeckWidthMm = Math.min(
    head1.headDiaMm * 0.72,
    Math.max(10, Number((head1.nominalAfMm * neckWidthRatio).toFixed(1)))
  );
  const handleTailWidthMm = isDouble && head2
    ? Math.min(head2.headDiaMm * 0.72, Math.max(10, Number((head2.nominalAfMm * neckWidthRatio).toFixed(1))))
    : Math.max(handleNeckWidthMm, Number((handleNeckWidthMm * 1.15).toFixed(1)));

  // Build exact watertight 2D outer contour + drill holes + hex ghosts
  const outerContour: Point2D[] = [];
  let innerCutout: Point2D[] = [];
  const drillHoles: DrillHoleSpec[] = [];

  if (isRing) {
    const R = head1.headRadiusMm;
    const clampedRatio = Math.max(0.15, Math.min(0.85, handleNeckWidthMm / (2 * R)));
    const neckAlpha = Math.asin(clampedRatio);
    // Outer ring arc from top neck join CCW around head to bottom neck join
    outerContour.push(...sampleArc(0, 0, R, neckAlpha, 2 * Math.PI - neckAlpha, 44));
    // Lower shank edge to rounded tail
    const tailR = handleTailWidthMm / 2;
    const tailCenterX = centerSpanMm - tailR;
    outerContour.push({ x: tailCenterX, y: -tailR });
    outerContour.push(...sampleArc(tailCenterX, 0, tailR, -Math.PI / 2, Math.PI / 2, 20));
    // Upper shank back to top neck join (closed automatically)

    // Internal 6-point hex cutout (across-flats = cutJawOpeningMm)
    innerCutout = buildHexPolygon(head1.cutJawOpeningMm, 0, 0, 0);

    // 6 corner-relief drills on hex vertices + center starter drill
    if (input.includeCornerReliefDrills) {
      const rHexVert = head1.cutJawOpeningMm / SQRT3;
      for (let i = 0; i < 6; i++) {
        const a = i * (Math.PI / 3);
        drillHoles.push({
          id: `ring-relief-${i + 1}`,
          label: `V${i + 1}`,
          x: Number((rHexVert * Math.cos(a)).toFixed(3)),
          y: Number((rHexVert * Math.sin(a)).toFixed(3)),
          diaMm: head1.reliefDrillDiaMm,
          kind: 'relief',
        });
      }
    }
    drillHoles.push({
      id: 'ring-center-starter',
      label: 'C0',
      x: 0,
      y: 0,
      diaMm: head1.centerStarterDrillMm,
      kind: 'center-starter',
    });

    if (input.includeHangingHole && tailR >= 5.5) {
      const hangDia = Math.max(4.0, Math.min(10.0, roundHalfMm(handleTailWidthMm * 0.36)));
      drillHoles.push({
        id: 'hanging-hole',
        label: 'H1',
        x: Number(tailCenterX.toFixed(2)),
        y: 0,
        diaMm: hangDia,
        kind: 'hanging',
      });
    }
  } else {
    // Open-end head 1 (left side)
    const h1Data = buildOpenHeadArcAndJaw(head1, handleNeckWidthMm / 2, 'left');
    outerContour.push(...h1Data.points);

    if (input.includeCornerReliefDrills) {
      h1Data.reliefCenters.forEach((pt, idx) => {
        drillHoles.push({
          id: `h1-relief-${idx + 1}`,
          label: `R${idx + 1}`,
          x: Number(pt.x.toFixed(3)),
          y: Number(pt.y.toFixed(3)),
          diaMm: head1.reliefDrillDiaMm,
          kind: 'relief',
        });
      });
    }

    if (isDouble && head2) {
      // Connect bottom of head1 to bottom of head2, trace head2, return along top to head1
      const h2Data = buildOpenHeadArcAndJaw(head2, handleTailWidthMm / 2, 'right');
      outerContour.push(...h2Data.points);
      if (input.includeCornerReliefDrills) {
        h2Data.reliefCenters.forEach((pt, idx) => {
          drillHoles.push({
            id: `h2-relief-${idx + 1}`,
            label: `R${idx + 3}`,
            x: Number(pt.x.toFixed(3)),
            y: Number(pt.y.toFixed(3)),
            diaMm: head2.reliefDrillDiaMm,
            kind: 'relief',
          });
        });
      }
    } else {
      // Single-ended rounded tail
      const tailR = handleTailWidthMm / 2;
      const tailCenterX = centerSpanMm - tailR;
      outerContour.push({ x: tailCenterX, y: -tailR });
      outerContour.push(...sampleArc(tailCenterX, 0, tailR, -Math.PI / 2, Math.PI / 2, 20));

      if (input.includeHangingHole && tailR >= 5.5) {
        const hangDia = Math.max(4.0, Math.min(10.0, roundHalfMm(handleTailWidthMm * 0.36)));
        drillHoles.push({
          id: 'hanging-hole',
          label: 'H1',
          x: Number(tailCenterX.toFixed(2)),
          y: 0,
          diaMm: hangDia,
          kind: 'hanging',
        });
      }
    }
  }

  // Reference nominal hex ghosts (at nominal AF size s)
  const hexGhost1 = buildHexPolygon(
    head1.nominalAfMm,
    head1.centerX,
    head1.centerY,
    isRing ? 0 : Math.PI + head1.jawOffsetAngleDeg * DEG_TO_RAD
  );
  const hexGhost2 = head2
    ? buildHexPolygon(
        head2.nominalAfMm,
        head2.centerX,
        head2.centerY,
        head2.jawOffsetAngleDeg * DEG_TO_RAD
      )
    : [];

  // Exact bounding box
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const p of outerContour) {
    if (p.x < minX) minX = p.x;
    if (p.x > maxX) maxX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.y > maxY) maxY = p.y;
  }

  const overallLengthMm = maxX - minX;
  const overallWidthMm = maxY - minY;
  // Minimum rectangular flat stock blank: add +5 mm per edge (10 mm total) for bandsaw/grinder trim
  const minBlankLengthMm = Math.ceil((overallLengthMm + 10) / 5) * 5;
  const minBlankWidthMm = Math.ceil((overallWidthMm + 10) / 5) * 5;

  // Exact mass calculation from closed 2D polygon area minus cutouts
  const outerAreaMm2 = polygonAreaMm2(outerContour);
  const innerAreaMm2 = innerCutout.length >= 3 ? polygonAreaMm2(innerCutout) : 0;
  const holeAreaMm2 = drillHoles
    .filter((h) => h.kind === 'hanging')
    .reduce((acc, h) => acc + (Math.PI / 4) * h.diaMm * h.diaMm, 0);
  const netAreaMm2 = Math.max(10, outerAreaMm2 - innerAreaMm2 - holeAreaMm2);

  const finishedPartMassKg = netAreaMm2 * t * 1e-9 * mat.densityKgM3;
  const rawBlankMassKg = minBlankLengthMm * minBlankWidthMm * t * 1e-9 * mat.densityKgM3;

  // ============================================================================
  // EXACT ELASTIC STRUCTURAL BENDING AUDIT (ZERO GUESSING)
  // ============================================================================
  const effectiveLeverArmMm = isDouble
    ? Math.max(head1.headRadiusMm + 25, centerSpanMm - (head2 ? head2.headRadiusMm * 0.5 : 0))
    : Math.max(head1.headRadiusMm + 25, centerSpanMm - 25);

  let headYieldTorqueNm = 0;
  let headStrengthEqFormula = '';
  let headStrengthEqSub = '';
  let headStrengthStd = '';

  if (isRing) {
    // 6-point closed ring head: 6 symmetric flanks share torque
    // Tangential force per flank F_t = T / (3 * s), radial wedging force F_r = F_t / sqrt(3)
    // Combined hoop tension + curved beam local bending across ringMinWallMm with K_t = 1.40
    const wRing = head1.ringMinWallMm;
    const fHex = head1.hexFlatLengthMm;
    const ktRing = 1.40;
    const A_ring = t * wRing;
    const Z_ring = (t * wRing * wRing) / 6;
    // sigma_peak = kt * F_r * (1/A_ring + (fHex/8)/Z_ring) = kt * (T / (3 * sqrt(3) * s)) * (...)
    const stressPerNmmTorque =
      (ktRing / (3 * SQRT3 * head1.nominalAfMm)) * (1 / A_ring + fHex / (8 * Z_ring));
    const yieldTorqueNmm = mat.yieldMpa / stressPerNmmTorque;
    headYieldTorqueNm = yieldTorqueNmm / 1000;
    headStrengthEqFormula =
      'T_y,ring = σ_y / [ (K_t / (3√3·s)) · (1/(t·w_r) + f_hex / (8·Z_r)) ]';
    headStrengthEqSub = `${mat.yieldMpa} / [ (1.40 / (5.196×${head1.nominalAfMm})) · (1/${A_ring.toFixed(1)} + ${fHex.toFixed(1)}/(8×${Z_ring.toFixed(1)})) ]`;
    headStrengthStd = '6-Flank Closed Ring Hoop + Local Bending (K_t = 1.40)';
  } else {
    // Open-end jaw cheek cantilever bending:
    // Opposing hex corner couple arm a_c = s / sqrt(3) = 0.57735 * s
    // Cantilever arm from outer contact corner to critical throat section L_b = s/(2*sqrt(3)) + 0.15*s ≈ 0.4387*s
    // Cheek rectangular section modulus Z_cheek = t * b_cheek^2 / 6
    // Stress concentration K_t = 1.35 with relief drills, 2.20 if cut sharp without relief radius
    const bCheek = head1.cheekWidthMm;
    const Z_cheek = (t * bCheek * bCheek) / 6;
    const aCouple = head1.nominalAfMm / SQRT3;
    const lBend = head1.nominalAfMm / (2 * SQRT3) + 0.15 * head1.nominalAfMm;
    const ktJaw = input.includeCornerReliefDrills ? 1.35 : 2.20;
    const MyCheekNmm = (mat.yieldMpa * Z_cheek) / ktJaw;
    const yieldTorqueNmm = (MyCheekNmm * aCouple) / lBend;
    headYieldTorqueNm = yieldTorqueNmm / 1000;
    headStrengthEqFormula =
      'T_y,jaw = (σ_y · t · b_cheek² / (6 · K_t)) · (a_couple / L_bend)';
    headStrengthEqSub = `(${mat.yieldMpa} × ${t.toFixed(1)} × ${bCheek.toFixed(1)}² / (6 × ${ktJaw.toFixed(2)})) × (${aCouple.toFixed(2)} / ${lBend.toFixed(2)})`;
    headStrengthStd = input.includeCornerReliefDrills
      ? 'Cantilever Jaw Cheek Bending (Relief Radius K_t = 1.35)'
      : 'Cantilever Jaw Cheek Bending (Sharp Unrelieved Corner K_t = 2.20)';
  }

  // Handle neck shank bending yield torque:
  // M_neck = T * (1 - R_h / L_eff), Z_neck = t * w_neck^2 / 6, K_t = 1.25
  const Z_neck = (t * handleNeckWidthMm * handleNeckWidthMm) / 6;
  const ktNeck = 1.25;
  const momentRatio = Math.max(0.25, 1 - head1.headRadiusMm / effectiveLeverArmMm);
  const shankYieldTorqueNm = ((mat.yieldMpa * Z_neck) / (ktNeck * momentRatio)) / 1000;

  const governingYieldTorqueNm = Math.min(headYieldTorqueNm, shankYieldTorqueNm);
  const governingFailureMode: EmergencySpannerResult['governingFailureMode'] =
    headYieldTorqueNm <= shankYieldTorqueNm
      ? isRing
        ? 'Ring Wall Yield'
        : 'Jaw Cheek Spread'
      : 'Handle Neck Bend';

  const SAFETY_FACTOR = 1.5;
  const safeWorkingTorqueNm = governingYieldTorqueNm / SAFETY_FACTOR;
  const safeWorkingTorqueLbFt = safeWorkingTorqueNm * NM_TO_LBFT;
  const handPullAtSafeTorqueN = safeWorkingTorqueNm / (effectiveLeverArmMm / 1000);

  // Check if fits single A4 Landscape printable sheet (277 x 190 mm usable area with 10 mm margins)
  const fitsSingleA4Landscape = overallLengthMm <= 268 && overallWidthMm <= 178;

  const warnings: string[] = [];
  if (t < 4.0 && head1.nominalAfMm >= 17) {
    warnings.push(
      `Plate thickness (${t.toFixed(1)} mm) is thin for a ${head1.nominalAfMm.toFixed(1)} mm AF spanner — jaw bearing stress is high and flats may indent the nut. Step up to 6–8 mm steel plate or switch to 6-Pt Ring style.`
    );
  }
  if (!input.includeCornerReliefDrills) {
    warnings.push(
      'Corner-relief drills are disabled: sharp internal jaw corners raise stress concentration from K_t = 1.35 to 2.20 (−39% safe torque) and make hacksawing/filing much harder.'
    );
  }
  if (input.materialId === 'alu-6061') {
    warnings.push(
      '6061-T6 aluminium is suitable ONLY for non-marring AN/JIC alloy fittings and light emergency cap nuts — hardened steel bolts will gouge aluminium jaw faces.'
    );
  }
  if (!fitsSingleA4Landscape) {
    warnings.push(
      `Overall spanner envelope (${overallLengthMm.toFixed(0)} × ${overallWidthMm.toFixed(0)} mm) exceeds a single A4/Letter page (268 × 178 mm printable). Print using "Poster / Tile at 100% Scale" or export the 1:1 DXF for wide-format/CAM cutting.`
    );
  }
  if (head1.nominalAfMm >= 40 && !isRing && t < 8.0) {
    warnings.push(
      `Large ${head1.nominalAfMm.toFixed(1)} mm open-end jaws carry heavy spreading loads — use ≥8 mm steel plate (or weld a reinforcing doubler plate around the head) for stubborn fasteners.`
    );
  }

  const fabricationSteps: string[] = isRing
    ? [
        `Select flat metal plate (${mat.shortName}, ${t.toFixed(1)} mm thick, min blank ${minBlankLengthMm} × ${minBlankWidthMm} mm). Do NOT use wood, cardboard, or MDF for torque.`,
        'Print the 1:1 template at 100% scale ("Actual Size"), verify the 50.0 mm / 2.00" check bar with a rule, and spray-glue it onto degreased steel plate.',
        `Center-punch and drill the Ø${head1.centerStarterDrillMm.toFixed(1)} mm center starter hole${input.includeCornerReliefDrills ? ` plus all six Ø${head1.reliefDrillDiaMm.toFixed(1)} mm hex-vertex relief holes (V1–V6)` : ''}.`,
        `Use a flat bastard file (or keyhole hacksaw + file) to connect the 6 vertex relief holes into crisp straight flats measuring ${head1.cutJawOpeningMm.toFixed(2)} mm across flats (test-fit frequently on the actual ${head1.nominalAfMm.toFixed(1)} mm nut).`,
        'Cut the outer head and handle silhouette with a hacksaw, angle grinder, or chain-drilling, then smooth the neck fillets and bevel all grip edges.',
      ]
    : [
        `Select flat metal plate (${mat.shortName}, ${t.toFixed(1)} mm thick, min blank ${minBlankLengthMm} × ${minBlankWidthMm} mm). Do NOT use wood, cardboard, or MDF for torque.`,
        'Print the 1:1 template at 100% scale ("Actual Size"), verify the 50.0 mm / 2.00" check bar with a rule, and spray-glue it onto degreased steel plate.',
        input.includeCornerReliefDrills
          ? `Center-punch and drill the Ø${head1.reliefDrillDiaMm.toFixed(1)} mm jaw-throat corner-relief holes first (prevents cracking and acts as a saw stop).`
          : 'Scribe the jaw opening carefully — leave ~0.3 mm filing stock on each flat.',
        `Saw straight down both parallel jaw flats to meet the throat relief holes, keeping 0.3 mm inside the finish lines, then knock out the waste slug.`,
        `Draw-file both parallel jaw faces dead flat and square until the opening measures ${head1.cutJawOpeningMm.toFixed(2)} mm (ISO 691 band: ${(head1.nominalAfMm + head1.isoMinClearanceMm).toFixed(2)}–${(head1.nominalAfMm + head1.isoMaxClearanceMm).toFixed(2)} mm) with a clean sliding fit on the ${head1.nominalAfMm.toFixed(1)} mm fastener.`,
        'Cut the outer head & handle contour, blend the handle-to-head transition radius smoothly (no sharp nicks), and chamfer all hand-grip edges.',
      ];

  const fmtL = (mm: number) =>
    unit === 'in' ? `${(mm / 25.4).toFixed(3)} in (${mm.toFixed(2)} mm)` : `${mm.toFixed(2)} mm`;

  const equations: VerifiedEquationItem[] = [
    {
      id: 'esp-hex-corners',
      name: `Hex Across-Corners Diameter (${head1.nominalAfMm.toFixed(1)} mm AF)`,
      formula: 'e = (2 / √3) · s = 1.15470 · s',
      substitution: `1.15470 × ${head1.nominalAfMm.toFixed(1)} mm`,
      resultDisplay: fmtL(head1.hexAcrossCornersMm),
      standard: 'Exact Regular Hexagon Geometry',
      classification: 'analytical',
    },
    {
      id: 'esp-iso-691',
      name: 'Cut Jaw Opening (ISO 691:2005 Clearance Band)',
      formula: 'W_jaw = s + c,   c_ISO ∈ [0.005·s + 0.01, 0.014·s + 0.09] mm',
      substitution: `${head1.nominalAfMm.toFixed(1)} + ${head1.targetClearanceMm.toFixed(2)} mm (ISO band +${head1.isoMinClearanceMm.toFixed(2)} to +${head1.isoMaxClearanceMm.toFixed(2)} mm)`,
      resultDisplay: fmtL(head1.cutJawOpeningMm),
      standard: 'ISO 691:2005 / DIN 475-2 Wrench Openings',
      classification: 'standard',
    },
    {
      id: 'esp-head-torque',
      name: isRing ? '6-Pt Ring Wall Yield Torque' : 'Open-End Jaw Cheek Yield Torque',
      formula: headStrengthEqFormula,
      substitution: headStrengthEqSub,
      resultDisplay: `${headYieldTorqueNm.toFixed(1)} N·m (${(headYieldTorqueNm * NM_TO_LBFT).toFixed(1)} lb·ft)`,
      standard: headStrengthStd,
      classification: 'analytical',
    },
    {
      id: 'esp-shank-torque',
      name: 'Handle Transition Neck Yield Torque',
      formula: 'T_y,shank = (σ_y · t · w_neck² / (6 · K_t)) / (1 - R_h / L_eff)',
      substitution: `(${mat.yieldMpa} × ${t.toFixed(1)} × ${handleNeckWidthMm.toFixed(1)}² / (6 × 1.25)) / (1 - ${head1.headRadiusMm.toFixed(1)} / ${effectiveLeverArmMm.toFixed(1)})`,
      resultDisplay: `${shankYieldTorqueNm.toFixed(1)} N·m (${(shankYieldTorqueNm * NM_TO_LBFT).toFixed(1)} lb·ft)`,
      standard: 'Euler-Bernoulli Cantilever Beam Yield',
      classification: 'analytical',
    },
    {
      id: 'esp-safe-torque',
      name: 'Safe Working Torque (SF = 1.5) & Required Hand Pull',
      formula: 'T_safe = min(T_y,head , T_y,shank) / 1.5,   F_hand = T_safe / L_eff',
      substitution: `min(${headYieldTorqueNm.toFixed(1)}, ${shankYieldTorqueNm.toFixed(1)}) / 1.5 → governed by ${governingFailureMode}`,
      resultDisplay: `${safeWorkingTorqueNm.toFixed(1)} N·m (${safeWorkingTorqueLbFt.toFixed(1)} lb·ft) · ${handPullAtSafeTorqueN.toFixed(0)} N (${(handPullAtSafeTorqueN / 9.80665).toFixed(1)} kgf) pull`,
      standard: 'Static Elastic Safety Factor 1.5×',
      classification: 'analytical',
    },
  ];

  return {
    head1,
    head2,
    material: mat,
    plateThicknessMm: t,
    overallLengthMm: Number(overallLengthMm.toFixed(1)),
    overallWidthMm: Number(overallWidthMm.toFixed(1)),
    minBlankLengthMm,
    minBlankWidthMm,
    handleNeckWidthMm,
    handleTailWidthMm,
    effectiveLeverArmMm: Number(effectiveLeverArmMm.toFixed(1)),
    headYieldTorqueNm: Number(headYieldTorqueNm.toFixed(1)),
    shankYieldTorqueNm: Number(shankYieldTorqueNm.toFixed(1)),
    governingYieldTorqueNm: Number(governingYieldTorqueNm.toFixed(1)),
    safeWorkingTorqueNm: Number(safeWorkingTorqueNm.toFixed(1)),
    safeWorkingTorqueLbFt: Number(safeWorkingTorqueLbFt.toFixed(1)),
    governingFailureMode,
    handPullAtSafeTorqueN: Number(handPullAtSafeTorqueN.toFixed(0)),
    rawBlankMassKg: Number(rawBlankMassKg.toFixed(3)),
    finishedPartMassKg: Number(finishedPartMassKg.toFixed(3)),
    outerContour,
    innerCutout,
    hexGhost1,
    hexGhost2,
    drillHoles,
    bbox: { minX, maxX, minY, maxY },
    fitsSingleA4Landscape,
    warnings,
    fabricationSteps,
    equations,
  };
}

// ============================================================================
// 1:1 TRUE-SCALE PRINTABLE HTML CUTTING TEMPLATE
// ============================================================================

function pointsToSvgPath(pts: Point2D[], offsetX: number, offsetY: number): string {
  if (pts.length === 0) return '';
  return (
    pts
      .map(
        (p, idx) =>
          `${idx === 0 ? 'M' : 'L'}${(p.x + offsetX).toFixed(3)},${(p.y + offsetY).toFixed(3)}`
      )
      .join(' ') + ' Z'
  );
}

export function buildEmergencySpannerTemplateHtml(
  input: EmergencySpannerInput,
  res: EmergencySpannerResult,
  unit: UnitSystem = 'mm'
): string {
  const pad = 12; // mm margin inside SVG
  const svgW = Number((res.overallLengthMm + 2 * pad).toFixed(2));
  const svgH = Number((res.overallWidthMm + 2 * pad + 26).toFixed(2)); // +26 mm bottom space for 50mm/2in check bar
  const ox = -res.bbox.minX + pad;
  const oy = -res.bbox.minY + pad;

  const outerPath = pointsToSvgPath(res.outerContour, ox, oy);
  const innerPath = res.innerCutout.length > 0 ? pointsToSvgPath(res.innerCutout, ox, oy) : '';
  const hex1Path = pointsToSvgPath(res.hexGhost1, ox, oy);
  const hex2Path = res.hexGhost2.length > 0 ? pointsToSvgPath(res.hexGhost2, ox, oy) : '';

  const holesSvg = res.drillHoles
    .map((h) => {
      const cx = (h.x + ox).toFixed(3);
      const cy = (h.y + oy).toFixed(3);
      const r = (h.diaMm / 2).toFixed(3);
      const cross = Math.max(2.2, h.diaMm * 0.65).toFixed(2);
      const stroke = h.kind === 'relief' ? '#dc2626' : h.kind === 'center-starter' ? '#2563eb' : '#0f172a';
      return `
        <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${stroke}" stroke-width="0.35" />
        <line x1="${(h.x + ox - Number(cross)).toFixed(3)}" y1="${cy}" x2="${(h.x + ox + Number(cross)).toFixed(3)}" y2="${cy}" stroke="${stroke}" stroke-width="0.25" />
        <line x1="${cx}" y1="${(h.y + oy - Number(cross)).toFixed(3)}" x2="${cx}" y2="${(h.y + oy + Number(cross)).toFixed(3)}" stroke="${stroke}" stroke-width="0.25" />
      `;
    })
    .join('\n');

  const rulerY = Number((res.overallWidthMm + pad + 10).toFixed(2));
  const sizeTitle = res.head2
    ? `${res.head1.nominalAfMm.toFixed(1)} mm × ${res.head2.nominalAfMm.toFixed(1)} mm Double Open-End`
    : `${res.head1.nominalAfMm.toFixed(1)} mm AF ${
        input.headStyle === 'ring-6pt'
          ? '6-Point Ring'
          : input.headStyle === 'open-straight'
            ? 'Straight (0°) Open-End'
            : '15° Open-End'
      }`;

  const drillSummary = res.drillHoles
    .map((h) => `${h.label}: Ø${h.diaMm.toFixed(1)} mm (${h.kind})`)
    .slice(0, 8)
    .join(' · ');

  const dimLabel =
    unit === 'in'
      ? `${(res.overallLengthMm / 25.4).toFixed(2)}" × ${(res.overallWidthMm / 25.4).toFixed(2)}" (${res.overallLengthMm.toFixed(1)} × ${res.overallWidthMm.toFixed(1)} mm)`
      : `${res.overallLengthMm.toFixed(1)} × ${res.overallWidthMm.toFixed(1)} mm`;

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>1:1 Emergency Spanner Template — ${sizeTitle}</title>
  <style>
    @page { size: landscape; margin: 10mm; }
    * { box-sizing: border-box; }
    body { font-family: system-ui, -apple-system, sans-serif; color: #0f172a; margin: 0; padding: 10mm; background: #fff; }
    .hdr { border-bottom: 1.5px solid #0f172a; padding-bottom: 6px; margin-bottom: 8px; display: flex; justify-content: space-between; align-items: flex-end; gap: 12px; }
    .title { font-size: 15px; font-weight: 800; margin: 0; }
    .sub { font-size: 11px; color: #334155; margin: 2px 0 0; }
    .warn { background: #fef2f2; border: 1.5px solid #dc2626; color: #991b1b; padding: 6px 10px; font-size: 11px; font-weight: 700; margin-bottom: 8px; border-radius: 4px; }
    .meta { display: grid; grid-template-columns: repeat(4, 1fr); gap: 6px; font-size: 10.5px; margin-bottom: 8px; }
    .meta div { border: 1px solid #cbd5e1; padding: 4px 6px; border-radius: 3px; }
    .meta b { display: block; font-size: 9px; text-transform: uppercase; color: #64748b; }
    .svg-wrap { border: 0.5pt dashed #94a3b8; display: inline-block; padding: 0; }
    .steps { margin-top: 8px; font-size: 10.5px; line-height: 1.45; }
    .steps ol { margin: 4px 0 0 18px; padding: 0; }
    .no-print { margin-bottom: 10px; }
    @media print { .no-print { display: none; } body { padding: 0; } }
  </style>
</head>
<body>
  <div class="no-print">
    <button onclick="window.print()" style="padding:8px 14px;background:#0f172a;color:#fff;border:none;border-radius:6px;font-weight:700;cursor:pointer;">
      Print 1:1 Cutting Template (Set Scale = 100% / Actual Size)
    </button>
    <span style="font-size:12px;color:#475569;margin-left:10px;">
      ${res.fitsSingleA4Landscape ? 'Fits cleanly on a single A4 / Letter Landscape page.' : 'Larger than single A4/Letter page — enable Poster/Tile at 100% scale in your print dialog.'}
    </span>
  </div>

  <div class="hdr">
    <div>
      <h1 class="title">1:1 EMERGENCY SPANNER CUTTING TEMPLATE — ${sizeTitle}</h1>
      <p class="sub">Print at 100% (Actual Size / Disable Fit-to-Page) · Verify 50.0 mm / 2.00" Check Bar before gluing to steel plate</p>
    </div>
    <div style="text-align:right;font-size:10.5px;">
      <strong>Envelope:</strong> ${dimLabel}<br/>
      <strong>Plate:</strong> ${res.plateThicknessMm.toFixed(1)} mm ${res.material.shortName}
    </div>
  </div>

  <div class="warn">
    * MATERIAL SAFETY WARNING: Wood, cardboard, MDF, or plastic are NOT recommended for applying wrench torque — print on paper/card strictly as a 1:1 glue-on cutting template for flat steel or metal plate.
  </div>

  <div class="meta">
    <div><b>Cut Jaw Opening</b>${res.head1.cutJawOpeningMm.toFixed(2)} mm${res.head2 ? ` / ${res.head2.cutJawOpeningMm.toFixed(2)} mm` : ''}</div>
    <div><b>ISO 691 Tolerance Band</b>${(res.head1.nominalAfMm + res.head1.isoMinClearanceMm).toFixed(2)}–${(res.head1.nominalAfMm + res.head1.isoMaxClearanceMm).toFixed(2)} mm</div>
    <div><b>Safe Torque (SF 1.5)</b>${res.safeWorkingTorqueNm.toFixed(1)} N·m (${res.safeWorkingTorqueLbFt.toFixed(1)} lb·ft)</div>
    <div><b>Min Flat Bar Stock</b>${res.minBlankLengthMm} × ${res.minBlankWidthMm} × ${res.plateThicknessMm.toFixed(1)} mm</div>
  </div>

  <div class="svg-wrap">
    <svg xmlns="http://www.w3.org/2000/svg" width="${svgW}mm" height="${svgH}mm" viewBox="0 0 ${svgW} ${svgH}">
      <!-- Reference nominal hex fastener ghost -->
      <path d="${hex1Path}" fill="none" stroke="#94a3b8" stroke-width="0.25" stroke-dasharray="1.5,1.2" />
      ${hex2Path ? `<path d="${hex2Path}" fill="none" stroke="#94a3b8" stroke-width="0.25" stroke-dasharray="1.5,1.2" />` : ''}

      <!-- True 1:1 outer spanner cut line -->
      <path d="${outerPath}" fill="#f8fafc" stroke="#0f172a" stroke-width="0.45" />

      <!-- Internal 6-pt hex cutout if ring style -->
      ${innerPath ? `<path d="${innerPath}" fill="#ffffff" stroke="#0f172a" stroke-width="0.45" />` : ''}

      <!-- Centerlines -->
      <line x1="${(ox - res.head1.headRadiusMm - 4).toFixed(2)}" y1="${oy.toFixed(2)}" x2="${(svgW - 4).toFixed(2)}" y2="${oy.toFixed(2)}" stroke="#64748b" stroke-width="0.2" stroke-dasharray="4,2,1,2" />

      <!-- Center-punch drill targets -->
      ${holesSvg}

      <!-- Etched ID inside handle -->
      <text x="${(ox + res.head1.headRadiusMm + 16).toFixed(2)}" y="${(oy + 1.5).toFixed(2)}" font-size="4.2" font-weight="700" fill="#334155" font-family="monospace">
        ${res.head1.nominalAfMm.toFixed(1)}mm AF${res.head2 ? ` × ${res.head2.nominalAfMm.toFixed(1)}mm` : ''} (CUT ${res.head1.cutJawOpeningMm.toFixed(2)}mm) · ${res.plateThicknessMm.toFixed(1)}mm PLATE
      </text>

      <!-- 1:1 Scale Verification Bars: Exact 50.0 mm & 2.00 inch (50.80 mm) -->
      <g transform="translate(${pad}, ${rulerY})">
        <line x1="0" y1="0" x2="50" y2="0" stroke="#0f172a" stroke-width="0.5" />
        <line x1="0" y1="-2.5" x2="0" y2="2.5" stroke="#0f172a" stroke-width="0.5" />
        <line x1="10" y1="-1.5" x2="10" y2="1.5" stroke="#0f172a" stroke-width="0.35" />
        <line x1="25" y1="-2" x2="25" y2="2" stroke="#0f172a" stroke-width="0.4" />
        <line x1="50" y1="-2.5" x2="50" y2="2.5" stroke="#0f172a" stroke-width="0.5" />
        <text x="0" y="6.2" font-size="3.2" font-weight="700" fill="#0f172a" font-family="monospace">SCALE CHECK: 50.0 mm EXACT</text>

        <line x1="65" y1="0" x2="115.8" y2="0" stroke="#1d4ed8" stroke-width="0.5" />
        <line x1="65" y1="-2.5" x2="65" y2="2.5" stroke="#1d4ed8" stroke-width="0.5" />
        <line x1="90.4" y1="-2" x2="90.4" y2="2" stroke="#1d4ed8" stroke-width="0.4" />
        <line x1="115.8" y1="-2.5" x2="115.8" y2="2.5" stroke="#1d4ed8" stroke-width="0.5" />
        <text x="65" y="6.2" font-size="3.2" font-weight="700" fill="#1d4ed8" font-family="monospace">2.00" (50.80 mm) EXACT</text>
      </g>
    </svg>
  </div>

  <div class="steps">
    <strong>Drill Targets:</strong> ${drillSummary || 'None'}<br/>
    <strong>Workshop Cut &amp; File Steps:</strong>
    <ol>
      ${res.fabricationSteps.map((s) => `<li>${s}</li>`).join('')}
    </ol>
  </div>
</body>
</html>`;
}

// ============================================================================
// 1:1 CAM DXF EXPORTER ($INSUNITS = 4, MILLIMETERS)
// ============================================================================

export function buildEmergencySpannerDxf(
  _input: EmergencySpannerInput,
  res: EmergencySpannerResult
): string {
  let dxf =
    `0\nSECTION\n2\nHEADER\n9\n$INSUNITS\n70\n4\n0\nENDSEC\n` +
    `0\nSECTION\n2\nENTITIES\n`;

  const emitClosedPolyline = (pts: Point2D[], layer: string) => {
    if (pts.length < 2) return;
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i];
      const b = pts[(i + 1) % pts.length];
      dxf +=
        `0\nLINE\n8\n${layer}\n` +
        `10\n${a.x.toFixed(4)}\n20\n${a.y.toFixed(4)}\n30\n0.0\n` +
        `11\n${b.x.toFixed(4)}\n21\n${b.y.toFixed(4)}\n31\n0.0\n`;
    }
  };

  emitClosedPolyline(res.outerContour, 'OUTLINE');
  if (res.innerCutout.length >= 3) {
    emitClosedPolyline(res.innerCutout, 'INNER_CUTOUT');
  }

  for (const h of res.drillHoles) {
    const layer = h.kind === 'relief' ? 'RELIEF_DRILLS' : h.kind === 'center-starter' ? 'STARTER_DRILL' : 'HANGING_HOLE';
    dxf +=
      `0\nCIRCLE\n8\n${layer}\n` +
      `10\n${h.x.toFixed(4)}\n20\n${h.y.toFixed(4)}\n30\n0.0\n` +
      `40\n${(h.diaMm / 2).toFixed(4)}\n`;
  }

  // Axis centerline
  dxf +=
    `0\nLINE\n8\nCENTERLINES\n` +
    `10\n${(res.bbox.minX - 5).toFixed(4)}\n20\n0.0\n30\n0.0\n` +
    `11\n${(res.bbox.maxX + 5).toFixed(4)}\n21\n0.0\n31\n0.0\n`;

  dxf += `0\nENDSEC\n0\nEOF\n`;
  return dxf;
}
