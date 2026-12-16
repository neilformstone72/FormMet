import {
  PressBrakeBendStep,
  PressBrakeCollisionTarget,
  PressBrakeHandAction,
  PressBrakePunchPresetId,
  PressBrakeSequenceAnalysis,
  PressBrakeSequenceOption,
  PressBrakeToolingConfig,
  SheetBendInput,
  SheetBendResult,
  UnitSystem,
} from '../types/engineering';

interface Pt2 {
  x: number;
  y: number;
}

interface TaggedQuad {
  pts: [Pt2, Pt2, Pt2, Pt2];
  isActiveBend: boolean;
  distFromActiveBendMm: number;
}

const DEG2RAD = Math.PI / 180;

export const PRESS_BRAKE_TOOLING_PRESETS: Record<
  Exclude<PressBrakePunchPresetId, 'custom'>,
  PressBrakeToolingConfig
> = {
  'straight-standard': {
    presetId: 'straight-standard',
    name: '88° Straight Punch',
    punchHeightMm: 105,
    punchTipWidthMm: 2.0,
    punchTipAngleDeg: 88,
    punchBodyWidthMm: 26,
    gooseneckDepthMm: 0,
    gooseneckHeightMm: 0,
    gooseneckReliefStartMm: 0,
    ramBeamThicknessMm: 45,
    dieHeightMm: 55,
    dieWidthMm: 60,
    dieIncludedAngleDeg: 88,
    backgaugeMinFlangeMm: 8,
    backgaugeReachMm: 600,
    allowPartFlip: true,
  },
  'gooseneck-deep': {
    presetId: 'gooseneck-deep',
    name: '88° Deep Gooseneck Punch',
    punchHeightMm: 135,
    punchTipWidthMm: 2.0,
    punchTipAngleDeg: 88,
    punchBodyWidthMm: 34,
    gooseneckDepthMm: 24,
    gooseneckHeightMm: 72,
    gooseneckReliefStartMm: 18,
    ramBeamThicknessMm: 45,
    dieHeightMm: 55,
    dieWidthMm: 60,
    dieIncludedAngleDeg: 88,
    backgaugeMinFlangeMm: 8,
    backgaugeReachMm: 600,
    allowPartFlip: true,
  },
  'acute-narrow': {
    presetId: 'acute-narrow',
    name: '30° Acute Narrow Punch',
    punchHeightMm: 120,
    punchTipWidthMm: 1.2,
    punchTipAngleDeg: 28,
    punchBodyWidthMm: 22,
    gooseneckDepthMm: 8,
    gooseneckHeightMm: 36,
    gooseneckReliefStartMm: 24,
    ramBeamThicknessMm: 45,
    dieHeightMm: 60,
    dieWidthMm: 50,
    dieIncludedAngleDeg: 30,
    backgaugeMinFlangeMm: 8,
    backgaugeReachMm: 600,
    allowPartFlip: true,
  },
};

export function getPressBrakeToolingPreset(
  presetId: PressBrakePunchPresetId
): PressBrakeToolingConfig {
  if (presetId === 'custom') {
    return { ...PRESS_BRAKE_TOOLING_PRESETS['gooseneck-deep'], presetId: 'custom', name: 'Custom Punch & Die' };
  }
  return { ...PRESS_BRAKE_TOOLING_PRESETS[presetId] };
}

// ----------------------------------------------------------------------------
// 2D EXACT POLYGON / SEGMENT GEOMETRY HELPERS
// ----------------------------------------------------------------------------

function dot2(a: Pt2, b: Pt2): number {
  return a.x * b.x + a.y * b.y;
}

function sub2(a: Pt2, b: Pt2): Pt2 {
  return { x: a.x - b.x, y: a.y - b.y };
}

function dist2(a: Pt2, b: Pt2): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function orient2(a: Pt2, b: Pt2, c: Pt2): number {
  return (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
}

function onSegment(a: Pt2, b: Pt2, p: Pt2): boolean {
  return (
    p.x >= Math.min(a.x, b.x) - 1e-6 &&
    p.x <= Math.max(a.x, b.x) + 1e-6 &&
    p.y >= Math.min(a.y, b.y) - 1e-6 &&
    p.y <= Math.max(a.y, b.y) + 1e-6
  );
}

function segmentIntersectionPoint(a: Pt2, b: Pt2, c: Pt2, d: Pt2): Pt2 | null {
  const o1 = orient2(a, b, c);
  const o2 = orient2(a, b, d);
  const o3 = orient2(c, d, a);
  const o4 = orient2(c, d, b);

  if ((o1 > 1e-7 && o2 < -1e-7 || o1 < -1e-7 && o2 > 1e-7) &&
      (o3 > 1e-7 && o4 < -1e-7 || o3 < -1e-7 && o4 > 1e-7)) {
    const denom = (a.x - b.x) * (c.y - d.y) - (a.y - b.y) * (c.x - d.x);
    if (Math.abs(denom) > 1e-9) {
      const px =
        ((a.x * b.y - a.y * b.x) * (c.x - d.x) - (a.x - b.x) * (c.x * d.y - c.y * d.x)) /
        denom;
      const py =
        ((a.x * b.y - a.y * b.x) * (c.y - d.y) - (a.y - b.y) * (c.x * d.y - c.y * d.x)) /
        denom;
      return { x: px, y: py };
    }
  }

  if (Math.abs(o1) <= 1e-7 && onSegment(a, b, c)) return c;
  if (Math.abs(o2) <= 1e-7 && onSegment(a, b, d)) return d;
  if (Math.abs(o3) <= 1e-7 && onSegment(c, d, a)) return a;
  if (Math.abs(o4) <= 1e-7 && onSegment(c, d, b)) return b;
  return null;
}

function pointInPolygon(pt: Pt2, poly: Pt2[]): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i].x,
      yi = poly[i].y;
    const xj = poly[j].x,
      yj = poly[j].y;
    const intersect =
      yi > pt.y !== yj > pt.y &&
      pt.x < ((xj - xi) * (pt.y - yi)) / (yj - yi + 1e-12) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

function pointToSegmentDist(p: Pt2, a: Pt2, b: Pt2): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const lenSq = dx * dx + dy * dy;
  if (lenSq < 1e-10) return dist2(p, a);
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / lenSq));
  return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy));
}

function polygonsOverlapAndMinDist(
  polyA: Pt2[],
  polyB: Pt2[]
): { overlaps: boolean; minDist: number; hitPoint: Pt2 | null } {
  // Check edge intersections
  for (let i = 0; i < polyA.length; i++) {
    const a1 = polyA[i];
    const a2 = polyA[(i + 1) % polyA.length];
    for (let j = 0; j < polyB.length; j++) {
      const b1 = polyB[j];
      const b2 = polyB[(j + 1) % polyB.length];
      const ix = segmentIntersectionPoint(a1, a2, b1, b2);
      if (ix) {
        return { overlaps: true, minDist: 0, hitPoint: ix };
      }
    }
  }

  // Containment check
  for (const p of polyA) {
    if (pointInPolygon(p, polyB)) {
      return { overlaps: true, minDist: 0, hitPoint: p };
    }
  }
  for (const p of polyB) {
    if (pointInPolygon(p, polyA)) {
      return { overlaps: true, minDist: 0, hitPoint: p };
    }
  }

  // Exact Euclidean distance between non-overlapping polygons
  let minDist = Infinity;
  for (const p of polyA) {
    for (let j = 0; j < polyB.length; j++) {
      const d = pointToSegmentDist(p, polyB[j], polyB[(j + 1) % polyB.length]);
      if (d < minDist) minDist = d;
    }
  }
  for (const p of polyB) {
    for (let i = 0; i < polyA.length; i++) {
      const d = pointToSegmentDist(p, polyA[i], polyA[(i + 1) % polyA.length]);
      if (d < minDist) minDist = d;
    }
  }
  return { overlaps: false, minDist, hitPoint: null };
}

/** Shrink a polygon inward slightly by `margin` around its centroid/normals for throat contact tolerance. */
function insetPolygon(poly: Pt2[], inset: number): Pt2[] {
  if (poly.length < 3 || inset <= 0) return poly;
  let cx = 0;
  let cy = 0;
  for (const p of poly) {
    cx += p.x;
    cy += p.y;
  }
  cx /= poly.length;
  cy /= poly.length;
  return poly.map((p) => {
    const dx = p.x - cx;
    const dy = p.y - cy;
    const len = Math.hypot(dx, dy) || 1;
    const factor = Math.max(0.2, (len - inset) / len);
    return { x: cx + dx * factor, y: cy + dy * factor };
  });
}

// ----------------------------------------------------------------------------
// PARTIAL SHEET KINEMATICS & STATION TRANSFORM
// ----------------------------------------------------------------------------

interface PartialSheetBuild {
  quads: TaggedQuad[];
  outerTipLeft: Pt2;
  outerTipRight: Pt2;
  /** Signed tangent directions along midline at station coords */
  allMidlinePts: Pt2[];
  activeBendArcCenterX: number;
  activeBendArcRadius: number;
  activeBendAngleDeg: number;
}

function computeStraightLengthsMm(
  input: SheetBendInput,
  result: SheetBendResult,
  scaleMm: number
): number[] {
  const straights = result.flatSegments
    .filter((s) => s.type === 'flange')
    .map((s) => s.length * scaleMm);
  if (straights.length === input.flanges.length) {
    return straights;
  }
  // Fallback from input flanges
  return input.flanges.map((f) => Math.max(0, f.length * scaleMm));
}

function buildPartialSheetInStationCoords(
  input: SheetBendInput,
  result: SheetBendResult,
  scaleMm: number,
  formedSet: Set<number>,
  activeBendIndex: number,
  activeProgress: number,
  feedSide: 'backgauge-right' | 'backgauge-left',
  usedVDieMm: number
): PartialSheetBuild {
  const T = Math.max(0.1, input.thickness * scaleMm);
  const straights = computeStraightLengthsMm(input, result, scaleMm);
  const bends = result.bends;
  const numFlanges = input.flanges.length;
  const numBends = bends.length;

  const activeBend = bends[activeBendIndex];
  const mirrorX = feedSide === 'backgauge-right' ? 1 : -1;
  // To bend activeBend into the V-die (center of curvature at +Y), sheet top matches +Y if dir='up', else flip Y
  const mirrorY = activeBend.direction === 'up' ? 1 : -1;

  // Build chain in local un-transformed coordinates first
  const innerChain: Pt2[] = [];
  const outerChain: Pt2[] = [];
  const midlineChain: Pt2[] = [];
  const segArcS: number[] = [];
  const segIsActive: boolean[] = [];

  let cx = 0;
  let cy = 0;
  let psi = 0;
  let arcCursor = 0;
  let activeBendMidS = 0;

  let activeAnchorCenter: Pt2 = { x: 0, y: 0 };
  let activeAnchorDir = 1;
  let activeAnchorPsi = 0;
  let activeAnchorRi = 1;
  let activeTheta = Math.PI * 0.5;

  const pushStation = (x: number, y: number, angle: number, sPos: number, isAct: boolean) => {
    const nx = -Math.sin(angle);
    const ny = Math.cos(angle);
    midlineChain.push({ x, y });
    innerChain.push({ x: x + nx * (T * 0.5), y: y + ny * (T * 0.5) });
    outerChain.push({ x: x - nx * (T * 0.5), y: y - ny * (T * 0.5) });
    segArcS.push(sPos);
    segIsActive.push(isAct);
  };

  pushStation(cx, cy, psi, 0, false);

  for (let i = 0; i < numFlanges; i++) {
    const sLen = straights[i] ?? 0;
    // Subdivide straight flange slightly if long so distance checks from active throat are crisp
    const subSteps = Math.max(1, Math.min(8, Math.ceil(sLen / 25)));
    for (let k = 1; k <= subSteps; k++) {
      const stepLen = (sLen / subSteps) * k;
      pushStation(
        cx + Math.cos(psi) * stepLen,
        cy + Math.sin(psi) * stepLen,
        psi,
        arcCursor + stepLen,
        false
      );
    }
    cx += Math.cos(psi) * sLen;
    cy += Math.sin(psi) * sLen;
    arcCursor += sLen;

    if (i < numBends) {
      const b = bends[i];
      const baMm = b.bendAllowance * scaleMm;
      const riMm = Math.max(0.05, b.insideRadius * scaleMm);
      const isAct = i === activeBendIndex;
      const isFormed = formedSet.has(i);
      const frac = isAct ? activeProgress : isFormed ? 1 : 0;

      if (frac <= 0.01) {
        // Still flat along straight line of length BA
        if (isAct) {
          activeBendMidS = arcCursor + baMm * 0.5;
          const dir = b.direction === 'up' ? 1 : -1;
          activeAnchorDir = dir;
          activeAnchorPsi = psi;
          activeAnchorRi = riMm;
          activeTheta = b.bendAngleDeg * DEG2RAD * frac;
          const mx = cx + Math.cos(psi) * (baMm * 0.5);
          const my = cy + Math.sin(psi) * (baMm * 0.5);
          activeAnchorCenter = {
            x: mx + dir * -Math.sin(psi) * (riMm + T * 0.5),
            y: my + dir * Math.cos(psi) * (riMm + T * 0.5),
          };
        }
        cx += Math.cos(psi) * baMm;
        cy += Math.sin(psi) * baMm;
        arcCursor += baMm;
        pushStation(cx, cy, psi, arcCursor, isAct);
      } else {
        const dir = b.direction === 'up' ? 1 : -1;
        const thetaRad = b.bendAngleDeg * DEG2RAD * frac;
        const rCenter = baMm / Math.max(1e-4, thetaRad);
        const acx = cx + dir * -Math.sin(psi) * rCenter;
        const acy = cy + dir * Math.cos(psi) * rCenter;
        const startVecAngle = Math.atan2(cy - acy, cx - acx);
        const arcSteps = Math.max(6, Math.round((thetaRad / DEG2RAD) / 6));

        if (isAct) {
          activeBendMidS = arcCursor + baMm * 0.5;
          activeAnchorCenter = { x: acx, y: acy };
          activeAnchorDir = dir;
          activeAnchorPsi = psi + dir * thetaRad * 0.5;
          activeAnchorRi = riMm;
          activeTheta = thetaRad;
        }

        for (let s = 1; s <= arcSteps; s++) {
          const pFrac = s / arcSteps;
          const a = startVecAngle + dir * thetaRad * pFrac;
          const px = acx + Math.cos(a) * rCenter;
          const py = acy + Math.sin(a) * rCenter;
          const localPsi = psi + dir * thetaRad * pFrac;
          pushStation(px, py, localPsi, arcCursor + baMm * pFrac, isAct);
        }

        psi += dir * thetaRad;
        const endAngle = startVecAngle + dir * thetaRad;
        cx = acx + Math.cos(endAngle) * rCenter;
        cy = acy + Math.sin(endAngle) * rCenter;
        arcCursor += baMm;
      }
    }
  }

  // Transform all points into Press-Brake Station Coordinates:
  // Active bend bisector -> +Y, active outer fillet rests cleanly on V-die shoulders (±V/2, 0).
  const effTheta = Math.max(0.01, activeTheta);
  const halfTheta = effTheta * 0.5;
  const Ro = activeAnchorRi + T;
  // Exact V-die height of outer arc center relative to die shoulders y=0:
  const yCoRaw =
    Ro / Math.max(0.08, Math.cos(halfTheta)) - (usedVDieMm * 0.5) * Math.tan(halfTheta);
  // Prevent unrealistic floating above shoulders on tiny bends
  const yCo = Math.min(Ro - 0.05, yCoRaw);

  // In local coords after applying mirrorX & mirrorY:
  // Tangent vector at active bend midpoint (in local coords):
  const localMidTx = Math.cos(activeAnchorPsi) * mirrorX;
  const localMidTy = Math.sin(activeAnchorPsi) * mirrorY;
  const rotAngle = -Math.atan2(localMidTy, localMidTx); // Rotate so active bend tangent points along +X (center of curvature +Y!)
  const cosR = Math.cos(rotAngle);
  const sinR = Math.sin(rotAngle);

  const acLocalX = activeAnchorCenter.x * mirrorX;
  const acLocalY = activeAnchorCenter.y * mirrorY;

  const transformPt = (p: Pt2): Pt2 => {
    const dx = p.x * mirrorX - acLocalX;
    const dy = p.y * mirrorY - acLocalY;
    return {
      x: dx * cosR - dy * sinR,
      y: dx * sinR + dy * cosR + yCo,
    };
  };

  // Sanity: verify after transform that center of curvature is above arc (inside toward +Y)!
  // Note: activeAnchorDir * mirrorY * mirrorX determines handedness: if flipped, bisect normal stays +Y
  // Check midpoint inner face y vs center y: if inverted, add PI rotation!
  const activeMidRaw: Pt2 = {
    x:
      activeAnchorCenter.x -
      activeAnchorDir * -Math.sin(activeAnchorPsi) * activeAnchorRi,
    y:
      activeAnchorCenter.y -
      activeAnchorDir * Math.cos(activeAnchorPsi) * activeAnchorRi,
  };
  const checkPt = transformPt(activeMidRaw);
  const extraFlip = checkPt.y > yCo ? -1 : 1;

  const finalTransform = (p: Pt2): Pt2 => {
    const q = transformPt(p);
    if (extraFlip === -1) {
      return { x: -q.x, y: 2 * yCo - q.y };
    }
    return q;
  };

  const tInner = innerChain.map(finalTransform);
  const tOuter = outerChain.map(finalTransform);
  const tMid = midlineChain.map(finalTransform);

  const quads: TaggedQuad[] = [];
  for (let i = 0; i < tInner.length - 1; i++) {
    const midS = (segArcS[i] + segArcS[i + 1]) * 0.5;
    quads.push({
      pts: [tOuter[i], tOuter[i + 1], tInner[i + 1], tInner[i]],
      isActiveBend: segIsActive[i] || segIsActive[i + 1],
      distFromActiveBendMm: Math.abs(midS - activeBendMidS),
    });
  }

  return {
    quads,
    outerTipLeft: tMid[0] ?? { x: 0, y: 0 },
    outerTipRight: tMid[tMid.length - 1] ?? { x: 0, y: 0 },
    allMidlinePts: tMid,
    activeBendArcCenterX: 0,
    activeBendArcRadius: activeAnchorRi,
    activeBendAngleDeg: activeBend.bendAngleDeg,
  };
}

// ----------------------------------------------------------------------------
// TOOLING POLYGONS AT BOTTOM DEAD CENTER
// ----------------------------------------------------------------------------

interface StationToolingPolys {
  punchPoly: Pt2[];
  ramPoly: Pt2[];
  dieLeftPoly: Pt2[];
  dieRightPoly: Pt2[];
  bedPoly: Pt2[];
  punchTipY: number;
}

function buildStationToolingPolys(
  tooling: PressBrakeToolingConfig,
  usedVDieMm: number,
  insideRadiusMm: number,
  bendAngleDeg: number,
  thicknessMm: number
): StationToolingPolys {
  const halfTheta = Math.max(0.01, bendAngleDeg * DEG2RAD * 0.5);
  const Ro = insideRadiusMm + thicknessMm;
  const yCo = Math.min(
    Ro - 0.05,
    Ro / Math.max(0.08, Math.cos(halfTheta)) - (usedVDieMm * 0.5) * Math.tan(halfTheta)
  );
  const punchTipY = yCo - insideRadiusMm;

  const h = Math.max(40, tooling.punchHeightMm);
  const tipHalf = Math.max(0.4, tooling.punchTipWidthMm * 0.5);
  const tipHalfAngle = Math.max(8, Math.min(82, tooling.punchTipAngleDeg * 0.5)) * DEG2RAD;
  const bodyHalf = Math.max(tipHalf + 2, tooling.punchBodyWidthMm * 0.5);
  const shoulderRise = Math.min(
    h * 0.55,
    (bodyHalf - tipHalf) / Math.max(0.15, Math.tan(tipHalfAngle))
  );

  // Build Upper Punch polygon CCW (tip at y=punchTipY, top clamping tang at y=punchTipY + h)
  const punchPoly: Pt2[] = [
    { x: -tipHalf, y: punchTipY },
    { x: tipHalf, y: punchTipY },
    { x: bodyHalf, y: punchTipY + shoulderRise },
    { x: bodyHalf, y: punchTipY + h },
    { x: -bodyHalf, y: punchTipY + h },
  ];

  const hasGooseneck =
    tooling.gooseneckDepthMm > 0.5 && tooling.gooseneckHeightMm > 2;

  if (hasGooseneck) {
    const gStartY = Math.min(
      punchTipY + h - 8,
      punchTipY + Math.max(shoulderRise + 1, tooling.gooseneckReliefStartMm)
    );
    const gTopY = Math.min(punchTipY + h - 4, gStartY + tooling.gooseneckHeightMm);
    // True C-neck gooseneck can recess past x=0 while preserving >= 8mm rear spine thickness
    const frontRecessX = Math.min(bodyHalf - 8, -bodyHalf + tooling.gooseneckDepthMm);
    if (gTopY > gStartY + 2 && frontRecessX > -bodyHalf + 0.5) {
      punchPoly.push(
        { x: -bodyHalf, y: gTopY },
        { x: frontRecessX, y: gTopY },
        { x: frontRecessX, y: gStartY },
        { x: -bodyHalf, y: gStartY }
      );
    }
  }
  punchPoly.push({ x: -bodyHalf, y: punchTipY + shoulderRise });

  const ramTop = punchTipY + h + Math.max(15, tooling.ramBeamThicknessMm);
  const ramPoly: Pt2[] = [
    { x: -450, y: punchTipY + h },
    { x: 450, y: punchTipY + h },
    { x: 450, y: ramTop },
    { x: -450, y: ramTop },
  ];

  // Lower V-die blocks
  const halfV = usedVDieMm * 0.5;
  const dieHalfW = Math.max(halfV + 8, tooling.dieWidthMm * 0.5);
  const dieH = Math.max(20, tooling.dieHeightMm);
  const dieHalfAngle = Math.max(10, Math.min(75, tooling.dieIncludedAngleDeg * 0.5)) * DEG2RAD;
  const vDepth = Math.min(dieH * 0.85, halfV / Math.max(0.15, Math.tan(dieHalfAngle)));

  const dieLeftPoly: Pt2[] = [
    { x: -dieHalfW, y: 0 },
    { x: -halfV, y: 0 },
    { x: -0.2, y: -vDepth },
    { x: -0.2, y: -dieH },
    { x: -dieHalfW, y: -dieH },
  ];

  const dieRightPoly: Pt2[] = [
    { x: halfV, y: 0 },
    { x: dieHalfW, y: 0 },
    { x: dieHalfW, y: -dieH },
    { x: 0.2, y: -dieH },
    { x: 0.2, y: -vDepth },
  ];

  const bedPoly: Pt2[] = [
    { x: -450, y: -dieH },
    { x: 450, y: -dieH },
    { x: 450, y: -dieH - 95 },
    { x: -450, y: -dieH - 95 },
  ];

  return { punchPoly, ramPoly, dieLeftPoly, dieRightPoly, bedPoly, punchTipY };
}

// ----------------------------------------------------------------------------
// STEP COLLISION & BACKGAUGE EVALUATION
// ----------------------------------------------------------------------------

function classifyHandAction(
  isFirst: boolean,
  prevDir: 'up' | 'down' | null,
  prevFeed: 'backgauge-right' | 'backgauge-left' | null,
  currDir: 'up' | 'down',
  currFeed: 'backgauge-right' | 'backgauge-left'
): { action: PressBrakeHandAction; text: string; flipped: boolean } {
  if (isFirst || prevDir === null || prevFeed === null) {
    const faceStr = currDir === 'up' ? 'Reference face UP' : 'Flip part upside-down (inside toward punch)';
    const feedStr =
      currFeed === 'backgauge-right' ? 'left edge toward operator, right end on backgauge' : 'spun 180°, left end on backgauge';
    return {
      action: 'initial',
      text: `${faceStr}; ${feedStr}.`,
      flipped: false,
    };
  }
  const flipUD = prevDir !== currDir;
  const spinLR = prevFeed !== currFeed;

  if (!flipUD && !spinLR) {
    return {
      action: 'keep-orientation',
      text: 'Slide blank forward/back without flipping.',
      flipped: false,
    };
  }
  if (flipUD && spinLR) {
    return {
      action: 'flip-and-spin',
      text: 'Flip upside-down and rotate 180° end-for-end.',
      flipped: true,
    };
  }
  if (flipUD) {
    return {
      action: 'flip-upside-down',
      text: 'Flip part upside-down top-for-bottom.',
      flipped: true,
    };
  }
  return {
    action: 'flip-end-for-end',
    text: 'Spin part 180° horizontally (reverse backgauge end).',
    flipped: true,
  };
}

function evaluateSingleStep(
  input: SheetBendInput,
  result: SheetBendResult,
  scaleMm: number,
  tooling: PressBrakeToolingConfig,
  usedVDieMm: number,
  formedSet: Set<number>,
  bendIndex: number,
  stepNumber: number,
  feedSide: 'backgauge-right' | 'backgauge-left',
  prevDir: 'up' | 'down' | null,
  prevFeed: 'backgauge-right' | 'backgauge-left' | null
): { step: PressBrakeBendStep; flipped: boolean } {
  const b = result.bends[bendIndex];
  const T = Math.max(0.1, input.thickness * scaleMm);
  const riMm = Math.max(0.05, b.insideRadius * scaleMm);
  const st = buildStationToolingPolys(tooling, usedVDieMm, riMm, b.bendAngleDeg, T);

  // Throat exclusion radius around active bend center (sheet hugs punch nose bevel & V-die fulcrum here)
  const throatArcHalfSpan =
    Math.max(usedVDieMm * 0.65, tooling.punchBodyWidthMm * 0.72, riMm * Math.PI * 0.55) +
    T * 1.5;
  // Slightly inset upper punch tip zone & die shoulders so theoretical line contact never false-triggers
  const punchTestPoly = insetPolygon(st.punchPoly, 0.25);
  const ramTestPoly = insetPolygon(st.ramPoly, 0.2);
  const dieLeftTestPoly = insetPolygon(st.dieLeftPoly, 0.25);
  const dieRightTestPoly = insetPolygon(st.dieRightPoly, 0.25);
  const bedTestPoly = insetPolygon(st.bedPoly, 0.2);

  const collisionTargetSet = new Set<PressBrakeCollisionTarget>();
  const collisionPoints: Pt2[] = [];
  let minClearanceMm = Infinity;
  let finalSnapshotQuads: Array<{ pts: [Pt2, Pt2, Pt2, Pt2]; colliding: boolean; isActiveBend: boolean }> = [];

  // Sweep mid-stroke (0.55) AND full bottom (1.0)
  for (const progress of [0.55, 1.0]) {
    const sheet = buildPartialSheetInStationCoords(
      input,
      result,
      scaleMm,
      formedSet,
      bendIndex,
      progress,
      feedSide,
      usedVDieMm
    );

    const stepTooling =
      progress === 1.0
        ? st
        : buildStationToolingPolys(tooling, usedVDieMm, riMm, b.bendAngleDeg * progress, T);
    const stepPunch = progress === 1.0 ? punchTestPoly : insetPolygon(stepTooling.punchPoly, 0.25);
    const stepRam = progress === 1.0 ? ramTestPoly : insetPolygon(stepTooling.ramPoly, 0.2);

    const quadHitFlags = new Array<boolean>(sheet.quads.length).fill(false);

    for (let qi = 0; qi < sheet.quads.length; qi++) {
      const q = sheet.quads[qi];
      const inThroatZone = q.distFromActiveBendMm <= throatArcHalfSpan;

      // 1. Always test Ram & Bed (sheet should never touch upper ram or lower bed)
      const ramChk = polygonsOverlapAndMinDist(q.pts, stepRam);
      if (ramChk.overlaps) {
        collisionTargetSet.add('upper-ram');
        quadHitFlags[qi] = true;
        if (ramChk.hitPoint) collisionPoints.push(ramChk.hitPoint);
      } else {
        minClearanceMm = Math.min(minClearanceMm, ramChk.minDist);
      }

      const bedChk = polygonsOverlapAndMinDist(q.pts, bedTestPoly);
      if (bedChk.overlaps) {
        collisionTargetSet.add('lower-bed');
        quadHitFlags[qi] = true;
        if (bedChk.hitPoint) collisionPoints.push(bedChk.hitPoint);
      } else {
        minClearanceMm = Math.min(minClearanceMm, bedChk.minDist);
      }

      // 2. Test Punch Body & Lower Die Blocks outside immediate V-throat contact zone
      if (!inThroatZone && !q.isActiveBend) {
        const pChk = polygonsOverlapAndMinDist(q.pts, stepPunch);
        if (pChk.overlaps) {
          collisionTargetSet.add('punch-body');
          quadHitFlags[qi] = true;
          if (pChk.hitPoint) collisionPoints.push(pChk.hitPoint);
        } else if (q.distFromActiveBendMm > throatArcHalfSpan + 6) {
          minClearanceMm = Math.min(minClearanceMm, pChk.minDist);
        }

        const dlChk = polygonsOverlapAndMinDist(q.pts, dieLeftTestPoly);
        const drChk = polygonsOverlapAndMinDist(q.pts, dieRightTestPoly);
        if (dlChk.overlaps || drChk.overlaps) {
          collisionTargetSet.add('die-block');
          quadHitFlags[qi] = true;
          if (dlChk.hitPoint) collisionPoints.push(dlChk.hitPoint);
          if (drChk.hitPoint) collisionPoints.push(drChk.hitPoint);
        } else if (q.distFromActiveBendMm > throatArcHalfSpan + 6) {
          minClearanceMm = Math.min(minClearanceMm, dlChk.minDist, drChk.minDist);
        }
      }
    }

    if (progress === 1.0) {
      finalSnapshotQuads = sheet.quads.map((q, idx) => ({
        pts: q.pts,
        colliding: quadHitFlags[idx],
        isActiveBend: q.isActiveBend,
      }));
    }
  }

  // Evaluate Backgauge stop feasibility on the final sheet pose at start/seat (progress=0.1)
  // Note: Backgauge stops the sheet edge BEFORE the ram closes, while blank sits flat on die shoulders!
  const seatSheet = buildPartialSheetInStationCoords(
    input,
    result,
    scaleMm,
    formedSet,
    bendIndex,
    0.05,
    feedSide,
    usedVDieMm
  );

  // Backgauge sits behind die on +X side! Find maximum +X reach among midline points on +X side
  let maxRightX = -Infinity;
  let rightTipY = 0;
  let hasDeepDroopOnRight = false;
  for (const p of seatSheet.allMidlinePts) {
    if (p.x > maxRightX) {
      maxRightX = p.x;
      rightTipY = p.y;
    }
    if (p.x > usedVDieMm * 0.5 && p.y < -tooling.dieHeightMm * 0.85) {
      hasDeepDroopOnRight = true;
    }
  }

  const backgaugeStopMm = maxRightX > 0 ? Number(maxRightX.toFixed(1)) : null;
  const minStopReq = usedVDieMm * 0.5 + tooling.backgaugeMinFlangeMm;
  let backgaugeReachable = true;
  let backgaugeNote = '';
  let backgaugePoly: Pt2[] | null = null;

  if (backgaugeStopMm === null || backgaugeStopMm < minStopReq) {
    backgaugeReachable = false;
    backgaugeNote = `Rear flange (${(backgaugeStopMm ?? 0).toFixed(1)}mm) shorter than V/2 + ${tooling.backgaugeMinFlangeMm.toFixed(0)}mm finger stop.`;
  } else if (backgaugeStopMm > tooling.backgaugeReachMm) {
    backgaugeReachable = false;
    backgaugeNote = `Rear reach ${backgaugeStopMm.toFixed(1)}mm exceeds backgauge X travel (${tooling.backgaugeReachMm.toFixed(0)}mm).`;
  } else if (hasDeepDroopOnRight || rightTipY < -tooling.dieHeightMm * 0.5) {
    backgaugeReachable = false;
    backgaugeNote = 'Pre-formed leg droops behind die and blocks straight backgauge finger access.';
  } else {
    backgaugeNote = `Stop at X = ${backgaugeStopMm.toFixed(1)} mm from V-center.`;
    backgaugePoly = [
      { x: maxRightX, y: Math.max(-10, rightTipY - 6) },
      { x: maxRightX + 18, y: Math.max(-10, rightTipY - 6) },
      { x: maxRightX + 18, y: Math.max(-10, rightTipY - 6) + 12 },
      { x: maxRightX, y: Math.max(-10, rightTipY - 6) + 12 },
    ];
  }

  const targets = Array.from(collisionTargetSet);
  const collides = targets.length > 0;
  const hand = classifyHandAction(stepNumber === 1, prevDir, prevFeed, b.direction, feedSide);

  let collisionSummary = 'Clear of punch, die, ram & bed.';
  if (collides) {
    const names = targets.map((t) =>
      t === 'punch-body'
        ? 'Punch Shank / Horn'
        : t === 'upper-ram'
          ? 'Upper Ram Beam'
          : t === 'die-block'
            ? 'Lower Die Body'
            : t === 'lower-bed'
              ? 'Lower Press Bed'
              : t
    );
    collisionSummary = `Collision with ${names.join(' + ')}!`;
  }

  return {
    flipped: hand.flipped,
    step: {
      stepNumber,
      bendIndex,
      bendLabel: `B${bendIndex + 1}`,
      bendAngleDeg: b.bendAngleDeg,
      direction: b.direction,
      feedSide,
      handAction: hand.action,
      operatorInstruction: hand.text,
      collides,
      collisionTargets: targets,
      collisionSummary,
      minClearanceMm: Number((isFinite(minClearanceMm) ? minClearanceMm : 99).toFixed(1)),
      backgaugeStopMm,
      backgaugeReachable,
      backgaugeNote,
      stationGeometry: {
        punchPoly: st.punchPoly,
        ramPoly: st.ramPoly,
        dieLeftPoly: st.dieLeftPoly,
        dieRightPoly: st.dieRightPoly,
        bedPoly: st.bedPoly,
        backgaugePoly,
        sheetQuads: finalSnapshotQuads.map((q) => ({
          points: q.pts,
          colliding: q.colliding,
          isActiveBend: q.isActiveBend,
        })),
        collisionPoints: collisionPoints.slice(0, 12),
        punchTipY: st.punchTipY,
        usedVDieMm,
      },
    },
  };
}

// ----------------------------------------------------------------------------
// PERMUTATION / HELD-KARP SEQUENCE SOLVER
// ----------------------------------------------------------------------------

function evaluateExplicitOrder(
  order: number[],
  input: SheetBendInput,
  result: SheetBendResult,
  scaleMm: number,
  tooling: PressBrakeToolingConfig,
  usedVDieMm: number,
  id: string,
  label: string
): PressBrakeSequenceOption {
  const n = order.length;
  // DP over feedSide choice [backgauge-right, backgauge-left] along fixed bend order
  type FeedSide = 'backgauge-right' | 'backgauge-left';
  const feeds: FeedSide[] = ['backgauge-right', 'backgauge-left'];

  interface ChainState {
    score: number;
    collisions: number;
    flips: number;
    bgIssues: number;
    minClr: number;
    steps: PressBrakeBendStep[];
    lastDir: 'up' | 'down' | null;
    lastFeed: FeedSide | null;
  }

  let states: ChainState[] = [
    {
      score: 0,
      collisions: 0,
      flips: 0,
      bgIssues: 0,
      minClr: Infinity,
      steps: [],
      lastDir: null,
      lastFeed: null,
    },
  ];

  const formed = new Set<number>();
  for (let s = 0; s < n; s++) {
    const bIdx = order[s];
    const bDir = result.bends[bIdx].direction;
    const nextStates: ChainState[] = [];

    for (const prev of states) {
      for (const feed of feeds) {
        if (!tooling.allowPartFlip && prev.lastFeed && (feed !== prev.lastFeed || bDir !== prev.lastDir)) {
          // still evaluate but penalize flip heavily
        }
        const { step, flipped } = evaluateSingleStep(
          input,
          result,
          scaleMm,
          tooling,
          usedVDieMm,
          formed,
          bIdx,
          s + 1,
          feed,
          prev.lastDir,
          prev.lastFeed
        );

        const cCount = prev.collisions + (step.collides ? 1 : 0);
        const fCount = prev.flips + (flipped ? 1 : 0);
        const bgCount = prev.bgIssues + (step.backgaugeReachable ? 0 : 1);
        const clr = Math.min(prev.minClr, step.minClearanceMm);
        const flipPenalty = !tooling.allowPartFlip && flipped ? 50_000 : 25;
        const score = cCount * 10_000 + fCount * flipPenalty + bgCount * 150 - Math.min(50, clr);

        // Keep only best per current feed
        const existingIdx = nextStates.findIndex((st) => st.lastFeed === feed);
        const cand: ChainState = {
          score,
          collisions: cCount,
          flips: fCount,
          bgIssues: bgCount,
          minClr: clr,
          steps: [...prev.steps, step],
          lastDir: bDir,
          lastFeed: feed,
        };
        if (existingIdx < 0) nextStates.push(cand);
        else if (cand.score < nextStates[existingIdx].score) nextStates[existingIdx] = cand;
      }
    }
    formed.add(bIdx);
    states = nextStates;
  }

  states.sort((a, b) => a.score - b.score);
  const best = states[0];
  const orderLabel = order.map((i) => `B${i + 1}`).join(' → ');
  const feasible = best.collisions === 0;

  let summaryNote = '';
  if (feasible && best.bgIssues === 0) {
    summaryNote = `Collision-free across all ${n} hits (${best.flips} part flip${best.flips === 1 ? '' : 's'}, min ${best.minClr.toFixed(1)}mm clearance).`;
  } else if (feasible) {
    summaryNote = `Tooling clear (${best.minClr.toFixed(1)}mm min), ${best.bgIssues} step${best.bgIssues > 1 ? 's' : ''} need front-gauging / scribe mark.`;
  } else {
    summaryNote = `${best.collisions} collision${best.collisions > 1 ? 's' : ''} detected — try Deep Gooseneck punch or adjust flange geometry.`;
  }

  return {
    id,
    label,
    orderIndices: order,
    orderLabel,
    feasible,
    collisionCount: best.collisions,
    handFlipCount: best.flips,
    backgaugeIssuesCount: best.bgIssues,
    minClearanceMm: Number((isFinite(best.minClr) ? best.minClr : 0).toFixed(1)),
    steps: best.steps,
    summaryNote,
  };
}

export function analyzePressBrakeSequence(
  input: SheetBendInput,
  result: SheetBendResult,
  unit: UnitSystem,
  customTooling?: PressBrakeToolingConfig
): PressBrakeSequenceAnalysis {
  const tooling = customTooling ?? input.pressBrakeTooling ?? getPressBrakeToolingPreset('straight-standard');
  const scaleMm = unit === 'in' ? 25.4 : 1;
  const usedVDieMm = Math.max(2, result.usedVDie * scaleMm);
  const n = result.bends.length;
  const warnings: string[] = [];

  if (n === 0) {
    return {
      tooling,
      usedVDieMm,
      bendCount: 0,
      optimalSequence: null,
      alternatives: [],
      searchedPermutations: 0,
      warnings: ['Add at least 2 flanges (1 bend) to analyze press-brake bend sequencing.'],
    };
  }

  // Acute bend angle check against V-die included angle
  const maxBendAngle = Math.max(...result.bends.map((b) => b.bendAngleDeg));
  if (180 - maxBendAngle < tooling.dieIncludedAngleDeg - 2) {
    warnings.push(
      `Acute bend (${maxBendAngle.toFixed(0)}°, included ${(180 - maxBendAngle).toFixed(0)}°) is tighter than ${tooling.dieIncludedAngleDeg}° V-die angle — use 30° acute tooling.`
    );
  }

  const candidateOrders: Array<{ id: string; label: string; order: number[] }> = [];
  const seenKeys = new Set<string>();
  const addOrder = (order: number[], id: string, label: string) => {
    const key = order.join(',');
    if (!seenKeys.has(key)) {
      seenKeys.add(key);
      candidateOrders.push({ id, label, order });
    }
  };

  let searchedPermutations = 0;

  if (n <= 5) {
    // Exact exhaustive permutation enumeration (<= 120 orders)
    const permute = (arr: number[], l: number) => {
      if (l === arr.length) {
        searchedPermutations++;
        addOrder(arr.slice(), `perm-${searchedPermutations}`, 'Evaluated Sequence');
        return;
      }
      for (let i = l; i < arr.length; i++) {
        [arr[l], arr[i]] = [arr[i], arr[l]];
        permute(arr, l + 1);
        [arr[l], arr[i]] = [arr[i], arr[l]];
      }
    };
    permute(
      Array.from({ length: n }, (_, i) => i),
      0
    );
  } else {
    // Structured heuristics + beam lookahead for >5 bends
    const fwd = Array.from({ length: n }, (_, i) => i);
    const rev = fwd.slice().reverse();
    // Inside-out vs outside-in
    const midOut: number[] = [];
    const outIn: number[] = [];
    let lo = 0,
      hi = n - 1;
    while (lo <= hi) {
      outIn.push(lo);
      if (hi !== lo) outIn.push(hi);
      lo++;
      hi--;
    }
    const mid = Math.floor(n / 2);
    for (let d = 0; d < n; d++) {
      const idx = d % 2 === 0 ? mid + Math.floor(d / 2) : mid - Math.ceil(d / 2);
      if (idx >= 0 && idx < n) midOut.push(idx);
    }
    // Up-bends first, down-bends second
    const upFirst = [...fwd.filter((i) => result.bends[i].direction === 'up'), ...fwd.filter((i) => result.bends[i].direction === 'down')];
    const downFirst = [...fwd.filter((i) => result.bends[i].direction === 'down'), ...fwd.filter((i) => result.bends[i].direction === 'up')];

    addOrder(fwd, 'fwd', 'Left-to-Right Sequential');
    addOrder(rev, 'rev', 'Right-to-Left Sequential');
    addOrder(outIn, 'out-in', 'Outside-In Closure');
    addOrder(midOut, 'mid-out', 'Center-Out Progressive');
    addOrder(upFirst, 'up-first', 'Same-Side Up-Bends First');
    addOrder(downFirst, 'down-first', 'Same-Side Down-Bends First');
    searchedPermutations = candidateOrders.length;
  }

  // Evaluate all candidate sequences
  const evaluated = candidateOrders.map((c) =>
    evaluateExplicitOrder(c.order, input, result, scaleMm, tooling, usedVDieMm, c.id, c.label)
  );

  // Rank: feasible first, then fewer collisions, then fewer flips, fewer backgauge issues, higher minClearance
  evaluated.sort((a, b) => {
    if (a.feasible !== b.feasible) return a.feasible ? -1 : 1;
    if (a.collisionCount !== b.collisionCount) return a.collisionCount - b.collisionCount;
    if (a.handFlipCount !== b.handFlipCount) return a.handFlipCount - b.handFlipCount;
    if (a.backgaugeIssuesCount !== b.backgaugeIssuesCount)
      return a.backgaugeIssuesCount - b.backgaugeIssuesCount;
    return b.minClearanceMm - a.minClearanceMm;
  });

  const best = evaluated[0];
  best.label = best.feasible ? 'Optimal Collision-Free Sequence' : 'Best Available Sequence';

  // Build curated alternatives list: optimal + sequential baseline (if different) + top contrasting candidates
  const alternatives: PressBrakeSequenceOption[] = [best];
  const fwdKey = Array.from({ length: n }, (_, i) => i).join(',');
  const revKey = Array.from({ length: n }, (_, i) => n - 1 - i).join(',');

  const fwdOpt = evaluated.find((e) => e.orderIndices.join(',') === fwdKey);
  if (fwdOpt && fwdOpt.orderIndices.join(',') !== best.orderIndices.join(',')) {
    alternatives.push({
      ...fwdOpt,
      label: `Sequential (${fwdOpt.orderLabel})`,
    });
  }
  const revOpt = evaluated.find((e) => e.orderIndices.join(',') === revKey);
  if (
    revOpt &&
    revOpt.orderIndices.join(',') !== best.orderIndices.join(',') &&
    revOpt.orderIndices.join(',') !== fwdKey
  ) {
    alternatives.push({
      ...revOpt,
      label: `Reverse (${revOpt.orderLabel})`,
    });
  }

  for (const cand of evaluated) {
    if (alternatives.length >= 5) break;
    if (!alternatives.some((a) => a.orderIndices.join(',') === cand.orderIndices.join(','))) {
      alternatives.push({
        ...cand,
        label: cand.feasible ? `Alt Pass (${cand.orderLabel})` : `Alt (${cand.orderLabel})`,
      });
    }
  }

  if (!best.feasible && tooling.presetId === 'straight-standard') {
    warnings.push(
      'Return flange collides with the 88° Straight Punch — switch punch preset to "88° Deep Gooseneck" to clear.'
    );
  }

  return {
    tooling,
    usedVDieMm,
    bendCount: n,
    optimalSequence: best,
    alternatives,
    searchedPermutations,
    warnings,
  };
}
