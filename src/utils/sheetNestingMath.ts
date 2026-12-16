// ============================================================================
// MULTI-PART 2D SHEET NESTING ENGINE (LASER / PLASMA / WATERJET DXF)
// Includes MaxRects Best-Short-Side-Fit Packing, True Kerf Polygon Offsetting,
// CNC Lead-In Vector Generation, & 180° Interlocking Triangle/Gusset Pairing
// ============================================================================

import { FlatPoint2D } from './workshopFabMath';
import {
  KerfCompensationMode,
  SheetNestBendLine,
  SheetNestConfig,
  SheetNestHole,
  SheetNestPart,
} from './workshopBridge';

export interface SheetSizePreset {
  id: string;
  label: string;
  widthMm: number;
  heightMm: number;
}

export const SHEET_SIZE_PRESETS: SheetSizePreset[] = [
  { id: '1250x2500', label: '1250 × 2500 mm (Metric Standard)', widthMm: 1250, heightMm: 2500 },
  { id: '1000x2000', label: '1000 × 2000 mm (2m × 1m)', widthMm: 1000, heightMm: 2000 },
  { id: '1500x3000', label: '1500 × 3000 mm (3m × 1.5m)', widthMm: 1500, heightMm: 3000 },
  { id: '4x8ft', label: '1219 × 2438 mm (4 × 8 ft)', widthMm: 1219, heightMm: 2438 },
  { id: '4x10ft', label: '1219 × 3048 mm (4 × 10 ft)', widthMm: 1219, heightMm: 3048 },
  { id: '1000x1000', label: '1000 × 1000 mm (Half/Offcut)', widthMm: 1000, heightMm: 1000 },
];

export interface SheetNestLeadIn {
  from: FlatPoint2D;
  to: FlatPoint2D;
  kind: 'outer' | 'hole';
}

export interface PlacedSheetHole extends SheetNestHole {
  compensatedDiaMm: number;
}

export interface PlacedSheetPart {
  instanceIndex: number;
  partId: string;
  name: string;
  sourceTool: string;
  rotated90: boolean;
  rotationDeg: 0 | 90 | 180 | 270;
  pairedGussetMate?: boolean;
  x: number; // Bottom-left X on sheet (mm)
  y: number; // Bottom-left Y on sheet (mm)
  placedWidthMm: number;
  placedHeightMm: number;
  outerOutline: FlatPoint2D[]; // Nominal sheet-space coords
  compensatedOutline: FlatPoint2D[]; // Kerf-compensated CNC cut path (equals outerOutline in controller-comp mode)
  holes: PlacedSheetHole[]; // Sheet-space coords
  bendLines: SheetNestBendLine[]; // Sheet-space coords
  leadIns: SheetNestLeadIn[];
  cutLengthMm: number;
  pierceCount: number;
  netAreaMm2: number;
}

export interface SheetRemnantDrop {
  orientation: 'right-strip' | 'top-strip';
  xMm: number;
  yMm: number;
  widthMm: number;
  heightMm: number;
  areaMm2: number;
  sheetPct: number;
  massKg: number;
  shearCutLineMm: number;
}

export interface NestedSheetResult {
  sheetIndex: number;
  placedParts: PlacedSheetPart[];
  usedAreaMm2: number;
  boundingUsedAreaMm2: number;
  utilizationPct: number;
  scrapPct: number;
  cutLengthMm: number;
  pierceCount: number;
  usableRemnant?: SheetRemnantDrop;
  commonLineEdgesCount?: number;
}

export interface SheetNestingResult {
  sheets: NestedSheetResult[];
  totalPartsPlaced: number;
  totalSheetsNeeded: number;
  overallUtilizationPct: number;
  totalNetMassKg: number;
  oversizedParts: Array<{ name: string; widthMm: number; heightMm: number }>;
  kerfCompensationMode: KerfCompensationMode;
  totalCutLengthMm: number;
  totalPierceCount: number;
  cuttingSpeedMmMin: number;
  estimatedCutMinutes: number;
  pairedGussetCount: number;
}

function signedAreaDouble(pts: FlatPoint2D[]): number {
  let area2 = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % pts.length];
    area2 += a.x * b.y - b.x * a.y;
  }
  return area2;
}

export function polygonAreaMm2(pts: FlatPoint2D[]): number {
  if (pts.length < 3) return 0;
  return Math.abs(signedAreaDouble(pts)) / 2;
}

function polygonPerimeterMm(pts: FlatPoint2D[]): number {
  if (pts.length < 2) return 0;
  let total = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % pts.length];
    total += Math.hypot(b.x - a.x, b.y - a.y);
  }
  return total;
}

function cleanClosedPolygon(pts: FlatPoint2D[]): FlatPoint2D[] {
  const dedup: FlatPoint2D[] = [];
  for (const p of pts) {
    if (dedup.length === 0) {
      dedup.push({ x: p.x, y: p.y });
    } else {
      const prev = dedup[dedup.length - 1];
      if (Math.hypot(p.x - prev.x, p.y - prev.y) > 1e-4) {
        dedup.push({ x: p.x, y: p.y });
      }
    }
  }
  if (dedup.length > 2) {
    const first = dedup[0];
    const last = dedup[dedup.length - 1];
    if (Math.hypot(first.x - last.x, first.y - last.y) <= 1e-4) {
      dedup.pop();
    }
  }
  if (dedup.length < 3) return dedup;

  const nonCollinear: FlatPoint2D[] = [];
  for (let i = 0; i < dedup.length; i++) {
    const prev = dedup[(i - 1 + dedup.length) % dedup.length];
    const curr = dedup[i];
    const next = dedup[(i + 1) % dedup.length];
    const ax = curr.x - prev.x;
    const ay = curr.y - prev.y;
    const bx = next.x - curr.x;
    const by = next.y - curr.y;
    const lenA = Math.hypot(ax, ay);
    const lenB = Math.hypot(bx, by);
    if (lenA < 1e-5 || lenB < 1e-5) continue;
    const cross = Math.abs(ax * by - ay * bx);
    const dot = ax * bx + ay * by;
    if (cross > 1e-5 * lenA * lenB || dot < 0) {
      nonCollinear.push(curr);
    }
  }
  return nonCollinear.length >= 3 ? nonCollinear : dedup;
}

/**
 * Exact 2D closed-polygon parallel offset (mitered outward when deltaMm > 0, inward when < 0)
 * with orientation auto-detection (CCW or CW) and acute-spike bevel limiting.
 */
export function offsetClosedPolygon2D(pts: FlatPoint2D[], deltaMm: number): FlatPoint2D[] {
  const clean = cleanClosedPolygon(pts);
  if (clean.length < 3 || Math.abs(deltaMm) < 1e-5) {
    return clean.map((p) => ({ x: Number(p.x.toFixed(3)), y: Number(p.y.toFixed(3)) }));
  }

  const area2 = signedAreaDouble(clean);
  if (Math.abs(area2) < 1e-4) {
    return clean.map((p) => ({ x: Number(p.x.toFixed(3)), y: Number(p.y.toFixed(3)) }));
  }
  // sign = +1 for CCW (outward normal = (+dy, -dx)), -1 for CW (outward normal = (-dy, +dx))
  const sign = area2 > 0 ? 1 : -1;
  const n = clean.length;

  interface EdgeLine {
    ux: number;
    uy: number;
    nx: number;
    ny: number;
  }

  const edges: EdgeLine[] = [];
  for (let i = 0; i < n; i++) {
    const a = clean[i];
    const b = clean[(i + 1) % n];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len = Math.max(1e-8, Math.hypot(dx, dy));
    const ux = dx / len;
    const uy = dy / len;
    const nx = sign * uy;
    const ny = -sign * ux;
    edges.push({ ux, uy, nx, ny });
  }

  const maxMiterDist = Math.abs(deltaMm) * 3.0;
  const bevelDist = Math.abs(deltaMm) * 2.2;
  const out: FlatPoint2D[] = [];

  for (let i = 0; i < n; i++) {
    const curr = clean[i];
    const e1 = edges[(i - 1 + n) % n];
    const e2 = edges[i];

    const p1x = curr.x + deltaMm * e1.nx;
    const p1y = curr.y + deltaMm * e1.ny;
    const p2x = curr.x + deltaMm * e2.nx;
    const p2y = curr.y + deltaMm * e2.ny;

    const det = e1.ux * e2.uy - e1.uy * e2.ux;
    if (Math.abs(det) > 1e-5) {
      const dpx = p2x - p1x;
      const dpy = p2y - p1y;
      const t1 = (dpx * e2.uy - dpy * e2.ux) / det;
      const mx = p1x + t1 * e1.ux;
      const my = p1y + t1 * e1.uy;
      const miterDist = Math.hypot(mx - curr.x, my - curr.y);
      if (miterDist <= maxMiterDist) {
        out.push({ x: Number(mx.toFixed(3)), y: Number(my.toFixed(3)) });
      } else {
        // Bevel overly acute corners cleanly against bisector normal
        const bxRaw = e1.nx + e2.nx;
        const byRaw = e1.ny + e2.ny;
        const bLen = Math.hypot(bxRaw, byRaw);
        if (bLen > 1e-4) {
          const bx = bxRaw / bLen;
          const by = byRaw / bLen;
          const signedBevel = (deltaMm >= 0 ? 1 : -1) * bevelDist;
          const d1 = e1.ux * bx + e1.uy * by;
          const d2 = e2.ux * bx + e2.uy * by;
          if (Math.abs(d1) > 1e-4 && Math.abs(d2) > 1e-4) {
            const s1 = (signedBevel - deltaMm * (e1.nx * bx + e1.ny * by)) / d1;
            const s2 = (signedBevel - deltaMm * (e2.nx * bx + e2.ny * by)) / d2;
            out.push({
              x: Number((p1x + s1 * e1.ux).toFixed(3)),
              y: Number((p1y + s1 * e1.uy).toFixed(3)),
            });
            out.push({
              x: Number((p2x + s2 * e2.ux).toFixed(3)),
              y: Number((p2y + s2 * e2.uy).toFixed(3)),
            });
          } else {
            out.push({ x: Number(p1x.toFixed(3)), y: Number(p1y.toFixed(3)) });
            out.push({ x: Number(p2x.toFixed(3)), y: Number(p2y.toFixed(3)) });
          }
        } else {
          out.push({ x: Number(p1x.toFixed(3)), y: Number(p1y.toFixed(3)) });
          out.push({ x: Number(p2x.toFixed(3)), y: Number(p2y.toFixed(3)) });
        }
      }
    } else {
      out.push({ x: Number(p1x.toFixed(3)), y: Number(p1y.toFixed(3)) });
    }
  }

  return out;
}

function pointToSegDist2D(p: FlatPoint2D, a: FlatPoint2D, b: FlatPoint2D): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const lenSq = dx * dx + dy * dy;
  if (lenSq < 1e-9) return Math.hypot(p.x - a.x, p.y - a.y);
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / lenSq));
  return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy));
}

function segmentsIntersect2D(
  a: FlatPoint2D,
  b: FlatPoint2D,
  c: FlatPoint2D,
  d: FlatPoint2D
): boolean {
  const ccw = (p1: FlatPoint2D, p2: FlatPoint2D, p3: FlatPoint2D) =>
    (p3.y - p1.y) * (p2.x - p1.x) - (p2.y - p1.y) * (p3.x - p1.x);
  const d1 = ccw(c, d, a);
  const d2 = ccw(c, d, b);
  const d3 = ccw(a, b, c);
  const d4 = ccw(a, b, d);
  if (((d1 > 1e-6 && d2 < -1e-6) || (d1 < -1e-6 && d2 > 1e-6)) &&
      ((d3 > 1e-6 && d4 < -1e-6) || (d3 < -1e-6 && d4 > 1e-6))) {
    return true;
  }
  return (
    pointToSegDist2D(a, c, d) < 1e-5 ||
    pointToSegDist2D(b, c, d) < 1e-5 ||
    pointToSegDist2D(c, a, b) < 1e-5 ||
    pointToSegDist2D(d, a, b) < 1e-5
  );
}

function pointInPolygon2D(p: FlatPoint2D, poly: FlatPoint2D[]): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i].x;
    const yi = poly[i].y;
    const xj = poly[j].x;
    const yj = poly[j].y;
    const intersect =
      yi > p.y !== yj > p.y &&
      p.x < ((xj - xi) * (p.y - yi)) / (Math.abs(yj - yi) < 1e-9 ? 1e-9 : yj - yi) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

function minPolygonDistance2D(polyA: FlatPoint2D[], polyB: FlatPoint2D[]): number {
  for (let i = 0; i < polyA.length; i++) {
    const a1 = polyA[i];
    const a2 = polyA[(i + 1) % polyA.length];
    for (let j = 0; j < polyB.length; j++) {
      const b1 = polyB[j];
      const b2 = polyB[(j + 1) % polyB.length];
      if (segmentsIntersect2D(a1, a2, b1, b2)) return -1;
    }
  }
  if (polyA.length > 0 && pointInPolygon2D(polyA[0], polyB)) return -1;
  if (polyB.length > 0 && pointInPolygon2D(polyB[0], polyA)) return -1;

  let minDist = Infinity;
  for (const p of polyA) {
    for (let j = 0; j < polyB.length; j++) {
      const d = pointToSegDist2D(p, polyB[j], polyB[(j + 1) % polyB.length]);
      if (d < minDist) minDist = d;
    }
  }
  for (const p of polyB) {
    for (let i = 0; i < polyA.length; i++) {
      const d = pointToSegDist2D(p, polyA[i], polyA[(i + 1) % polyA.length]);
      if (d < minDist) minDist = d;
    }
  }
  return minDist;
}

function rotatePointInBbox(
  p: FlatPoint2D,
  w: number,
  h: number,
  rotDeg: 0 | 90 | 180 | 270
): FlatPoint2D {
  switch (rotDeg) {
    case 90:
      // [0..w, 0..h] -> [0..h, 0..w]
      return { x: p.y, y: w - p.x };
    case 180:
      // [0..w, 0..h] -> [0..w, 0..h]
      return { x: w - p.x, y: h - p.y };
    case 270:
      // 90° + 180° -> [0..h, 0..w]
      return { x: h - p.y, y: p.x };
    case 0:
    default:
      return { x: p.x, y: p.y };
  }
}

interface GussetPairLayout {
  baseRot: 0 | 90;
  mateRot: 180 | 270;
  dx: number;
  dy: number;
  pairW: number;
  pairH: number;
}

function findBestInterlockingPair(
  part: SheetNestPart,
  kerfMm: number,
  compMode: KerfCompensationMode,
  allowRotate90: boolean
): GussetPairLayout | null {
  if (part.outerOutline.length < 3) return null;
  const nominalArea = polygonAreaMm2(part.outerOutline);
  const bboxArea = part.widthMm * part.heightMm;
  // Only attempt 180° nesting on genuinely non-rectangular shapes (triangles, gussets, chamfers)
  if (bboxArea <= 1 || nominalArea / bboxArea > 0.72) return null;

  const minNominalSep = Math.max(kerfMm, 0.5);
  const compExpand = compMode === 'centerline-offset' ? kerfMm / 2 : 0;

  const testBaseRot = (baseRot: 0 | 90): GussetPairLayout | null => {
    const mateRot: 180 | 270 = baseRot === 0 ? 180 : 270;
    const itemW = baseRot === 90 ? part.heightMm : part.widthMm;
    const itemH = baseRot === 90 ? part.widthMm : part.heightMm;

    const polyA = part.outerOutline.map((p) => rotatePointInBbox(p, part.widthMm, part.heightMm, baseRot));
    const polyB0 = part.outerOutline.map((p) => rotatePointInBbox(p, part.widthMm, part.heightMm, mateRot));
    const compA = compExpand > 0 ? offsetClosedPolygon2D(polyA, compExpand) : polyA;
    const compB0 = compExpand > 0 ? offsetClosedPolygon2D(polyB0, compExpand) : polyB0;

    const dirs: Array<{ vx: number; vy: number }> = [
      { vx: 1, vy: 1 },
      { vx: 1, vy: 0 },
      { vx: 0, vy: 1 },
    ];

    let best: GussetPairLayout | null = null;
    let bestArea = Infinity;

    for (const dir of dirs) {
      const hiInit = itemW + itemH + minNominalSep + compExpand * 4 + 4;
      let lo = 0;
      let hi = hiInit;

      // Binary search smallest positive shift along dir satisfying both nominal gap & cut toolpath clearance
      for (let step = 0; step < 26; step++) {
        const mid = (lo + hi) * 0.5;
        const sx = mid * dir.vx;
        const sy = mid * dir.vy;
        const polyB = polyB0.map((p) => ({ x: p.x + sx, y: p.y + sy }));
        const nomDist = minPolygonDistance2D(polyA, polyB);
        let ok = nomDist >= minNominalSep;
        if (ok && compExpand > 0) {
          const compB = compB0.map((p) => ({ x: p.x + sx, y: p.y + sy }));
          ok = minPolygonDistance2D(compA, compB) >= 0.15;
        }
        if (ok) {
          hi = mid;
        } else {
          lo = mid;
        }
      }

      const sx = Number((hi * dir.vx).toFixed(2));
      const sy = Number((hi * dir.vy).toFixed(2));
      const pairW = Number(Math.max(itemW, sx + itemW).toFixed(2));
      const pairH = Number(Math.max(itemH, sy + itemH).toFixed(2));
      const area = pairW * pairH;

      if (area < bestArea) {
        bestArea = area;
        best = {
          baseRot,
          mateRot,
          dx: sx,
          dy: sy,
          pairW,
          pairH,
        };
      }
    }

    // Require at least ~10% bounding box savings over two standalone parts
    if (best && bestArea < bboxArea * 1.8) {
      return best;
    }
    return null;
  };

  const cand0 = testBaseRot(0);
  const cand90 =
    allowRotate90 && Math.abs(part.widthMm - part.heightMm) > 0.2 ? testBaseRot(90) : null;
  if (cand0 && cand90) {
    return cand0.pairW * cand0.pairH <= cand90.pairW * cand90.pairH ? cand0 : cand90;
  }
  return cand0 ?? cand90;
}

function buildLeadInsForPart(
  compOutline: FlatPoint2D[],
  holes: PlacedSheetHole[],
  leadInLenMm: number,
  sheetW: number,
  sheetH: number
): SheetNestLeadIn[] {
  const leadIns: SheetNestLeadIn[] = [];
  const cleanLen = Math.max(0.8, Math.min(15, leadInLenMm));

  // 1. Hole lead-ins (pierce inside scrap slug!)
  for (const h of holes) {
    const r = h.compensatedDiaMm / 2;
    if (r < 0.4) continue;
    const step = Math.min(cleanLen, r * 0.8);
    leadIns.push({
      from: { x: Number((h.x + r - step).toFixed(2)), y: Number(h.y.toFixed(2)) },
      to: { x: Number((h.x + r).toFixed(2)), y: Number(h.y.toFixed(2)) },
      kind: 'hole',
    });
  }

  // 2. Outer contour lead-in (pierce outside part along outward normal of longest edge)
  if (compOutline.length >= 3) {
    const area2 = signedAreaDouble(compOutline);
    const sign = area2 >= 0 ? 1 : -1;
    let bestIdx = 0;
    let bestEdgeLen = -1;
    for (let i = 0; i < compOutline.length; i++) {
      const a = compOutline[i];
      const b = compOutline[(i + 1) % compOutline.length];
      const len = Math.hypot(b.x - a.x, b.y - a.y);
      if (len > bestEdgeLen) {
        bestEdgeLen = len;
        bestIdx = i;
      }
    }
    const a = compOutline[bestIdx];
    const b = compOutline[(bestIdx + 1) % compOutline.length];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const edgeLen = Math.max(1e-6, Math.hypot(dx, dy));
    const nx = (sign * dy) / edgeLen;
    const ny = (-sign * dx) / edgeLen;
    const midX = (a.x + b.x) * 0.5;
    const midY = (a.y + b.y) * 0.5;

    // Limit outward pierce to stay cleanly inside raw sheet
    let maxStep = cleanLen;
    if (nx > 1e-4) maxStep = Math.min(maxStep, (sheetW - 0.5 - midX) / nx);
    if (nx < -1e-4) maxStep = Math.min(maxStep, (midX - 0.5) / -nx);
    if (ny > 1e-4) maxStep = Math.min(maxStep, (sheetH - 0.5 - midY) / ny);
    if (ny < -1e-4) maxStep = Math.min(maxStep, (midY - 0.5) / -ny);

    if (maxStep >= 0.8) {
      leadIns.push({
        from: {
          x: Number((midX + nx * maxStep).toFixed(2)),
          y: Number((midY + ny * maxStep).toFixed(2)),
        },
        to: {
          x: Number(midX.toFixed(2)),
          y: Number(midY.toFixed(2)),
        },
        kind: 'outer',
      });
    }
  }

  return leadIns;
}

function transformPartToSheet(
  part: SheetNestPart,
  x: number,
  y: number,
  rotDeg: 0 | 90 | 180 | 270,
  instanceIndex: number,
  options: {
    kerfMm: number;
    compMode: KerfCompensationMode;
    includeLeadIns: boolean;
    leadInLengthMm: number;
    sheetW: number;
    sheetH: number;
    pairedGussetMate?: boolean;
  }
): PlacedSheetPart {
  const txPt = (p: FlatPoint2D): FlatPoint2D => {
    const r = rotatePointInBbox(p, part.widthMm, part.heightMm, rotDeg);
    return {
      x: Number((x + r.x).toFixed(2)),
      y: Number((y + r.y).toFixed(2)),
    };
  };

  const rotated90 = rotDeg === 90 || rotDeg === 270;
  const placedWidthMm = rotated90 ? part.heightMm : part.widthMm;
  const placedHeightMm = rotated90 ? part.widthMm : part.heightMm;

  const outerOutline = part.outerOutline.map(txPt);
  const compensatedOutline =
    options.compMode === 'centerline-offset' && options.kerfMm > 0
      ? offsetClosedPolygon2D(outerOutline, options.kerfMm / 2)
      : outerOutline.map((p) => ({ ...p }));

  const holes: PlacedSheetHole[] = part.holes.map((h) => {
    const c = txPt(h);
    const compDia =
      options.compMode === 'centerline-offset' && options.kerfMm > 0
        ? Math.max(0.2, Number((h.diaMm - options.kerfMm).toFixed(3)))
        : h.diaMm;
    return {
      x: c.x,
      y: c.y,
      diaMm: h.diaMm,
      compensatedDiaMm: compDia,
    };
  });

  const bendLines = part.bendLines.map((b) => ({
    from: txPt(b.from),
    to: txPt(b.to),
  }));

  const leadIns = options.includeLeadIns
    ? buildLeadInsForPart(
        compensatedOutline,
        holes,
        options.leadInLengthMm,
        options.sheetW,
        options.sheetH
      )
    : [];

  const outerPerim = polygonPerimeterMm(compensatedOutline);
  const holesPerim = holes.reduce((acc, h) => acc + Math.PI * h.compensatedDiaMm, 0);
  const leadPerim = leadIns.reduce(
    (acc, l) => acc + Math.hypot(l.to.x - l.from.x, l.to.y - l.from.y),
    0
  );
  const cutLengthMm = Number((outerPerim + holesPerim + leadPerim).toFixed(1));
  const pierceCount = 1 + holes.length;

  const polyArea = polygonAreaMm2(part.outerOutline);
  const holeArea = part.holes.reduce((acc, h) => acc + Math.PI * Math.pow(h.diaMm / 2, 2), 0);
  const netAreaMm2 = Math.max(10, (polyArea > 10 ? polyArea : part.widthMm * part.heightMm) - holeArea);

  return {
    instanceIndex,
    partId: part.id,
    name: part.name,
    sourceTool: part.sourceTool,
    rotated90,
    rotationDeg: rotDeg,
    pairedGussetMate: options.pairedGussetMate,
    x: Number(x.toFixed(2)),
    y: Number(y.toFixed(2)),
    placedWidthMm: Number(placedWidthMm.toFixed(1)),
    placedHeightMm: Number(placedHeightMm.toFixed(1)),
    outerOutline,
    compensatedOutline,
    holes,
    bendLines,
    leadIns,
    cutLengthMm,
    pierceCount,
    netAreaMm2,
  };
}

interface FreeRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

function rectsOverlap(a: FreeRect, b: FreeRect): boolean {
  return (
    a.x < b.x + b.w - 1e-6 &&
    a.x + a.w > b.x + 1e-6 &&
    a.y < b.y + b.h - 1e-6 &&
    a.y + a.h > b.y + 1e-6
  );
}

function rectContains(outer: FreeRect, inner: FreeRect): boolean {
  return (
    inner.x >= outer.x - 1e-6 &&
    inner.y >= outer.y - 1e-6 &&
    inner.x + inner.w <= outer.x + outer.w + 1e-6 &&
    inner.y + inner.h <= outer.y + outer.h + 1e-6
  );
}

function splitFreeRectsMaxRects(freeRects: FreeRect[], exclusion: FreeRect): FreeRect[] {
  const next: FreeRect[] = [];
  for (const r of freeRects) {
    if (!rectsOverlap(r, exclusion)) {
      next.push(r);
      continue;
    }
    // Left
    if (exclusion.x > r.x + 1e-5) {
      next.push({ x: r.x, y: r.y, w: exclusion.x - r.x, h: r.h });
    }
    // Right
    if (exclusion.x + exclusion.w < r.x + r.w - 1e-5) {
      next.push({
        x: exclusion.x + exclusion.w,
        y: r.y,
        w: r.x + r.w - (exclusion.x + exclusion.w),
        h: r.h,
      });
    }
    // Bottom
    if (exclusion.y > r.y + 1e-5) {
      next.push({ x: r.x, y: r.y, w: r.w, h: exclusion.y - r.y });
    }
    // Top
    if (exclusion.y + exclusion.h < r.y + r.h - 1e-5) {
      next.push({
        x: r.x,
        y: exclusion.y + exclusion.h,
        w: r.w,
        h: r.y + r.h - (exclusion.y + exclusion.h),
      });
    }
  }

  // Prune dominated free rects
  const pruned: FreeRect[] = [];
  for (let i = 0; i < next.length; i++) {
    const a = next[i];
    if (a.w < 1 || a.h < 1) continue;
    let contained = false;
    for (let j = 0; j < next.length; j++) {
      if (i === j) continue;
      if (rectContains(next[j], a)) {
        // Handle identical rects deterministically
        if (
          Math.abs(next[j].w - a.w) < 1e-5 &&
          Math.abs(next[j].h - a.h) < 1e-5 &&
          Math.abs(next[j].x - a.x) < 1e-5 &&
          Math.abs(next[j].y - a.y) < 1e-5 &&
          j > i
        ) {
          continue;
        }
        contained = true;
        break;
      }
    }
    if (!contained) pruned.push(a);
  }
  return pruned;
}

export function calculateSheetNesting(config: SheetNestConfig): SheetNestingResult {
  const sheetW = Math.max(200, config.sheetWidthMm || 1250);
  const sheetH = Math.max(200, config.sheetHeightMm || 2500);
  const margin = Math.max(0, Math.min(80, config.edgeMarginMm ?? 10));
  const kerf = Math.max(0, Math.min(20, config.kerfMm ?? 2.0));
  const compMode: KerfCompensationMode = config.kerfCompensationMode ?? 'centerline-offset';
  const includeLeadIns = config.includeLeadIns ?? true;
  const leadInLengthMm = Math.max(0.8, Math.min(15, config.leadInLengthMm ?? 4.0));
  const pairGussets = config.pairGussets ?? true;
  const cuttingSpeedMmMin = Math.max(100, config.cuttingSpeedMmMin ?? 1800);

  const usableW = Math.max(50, sheetW - 2 * margin);
  const usableH = Math.max(50, sheetH - 2 * margin);

  // Gap between neighboring part bounding boxes on the sheet
  const boxGap = kerf;

  interface PackUnit {
    kind: 'single' | 'pair';
    part: SheetNestPart;
    instanceA: number;
    instanceB?: number;
    pairLayout?: GussetPairLayout;
    sortArea: number;
    maxDim: number;
  }

  const packUnits: PackUnit[] = [];
  const oversizedParts: Array<{ name: string; widthMm: number; heightMm: number }> = [];
  let pairedGussetCount = 0;

  for (const part of config.parts) {
    const qty = Math.max(0, Math.min(200, Math.round(part.qty || 0)));
    const fitsNormal = part.widthMm <= usableW && part.heightMm <= usableH;
    const fitsRot =
      config.allowRotate90 && part.heightMm <= usableW && part.widthMm <= usableH;

    if (qty > 0 && !fitsNormal && !fitsRot) {
      oversizedParts.push({
        name: part.name,
        widthMm: part.widthMm,
        heightMm: part.heightMm,
      });
      continue;
    }

    const pairCandidate =
      pairGussets && qty >= 2
        ? findBestInterlockingPair(part, kerf, compMode, config.allowRotate90)
        : null;

    const validPair =
      pairCandidate &&
      ((pairCandidate.pairW <= usableW + 1e-6 && pairCandidate.pairH <= usableH + 1e-6) ||
        (config.allowRotate90 &&
          pairCandidate.pairH <= usableW + 1e-6 &&
          pairCandidate.pairW <= usableH + 1e-6))
        ? pairCandidate
        : null;

    let nextIdx = 1;
    if (validPair) {
      const numPairs = Math.floor(qty / 2);
      for (let p = 0; p < numPairs; p++) {
        packUnits.push({
          kind: 'pair',
          part,
          instanceA: nextIdx,
          instanceB: nextIdx + 1,
          pairLayout: validPair,
          sortArea: validPair.pairW * validPair.pairH,
          maxDim: Math.max(validPair.pairW, validPair.pairH),
        });
        nextIdx += 2;
        pairedGussetCount += 2;
      }
    }

    while (nextIdx <= qty) {
      packUnits.push({
        kind: 'single',
        part,
        instanceA: nextIdx,
        sortArea: part.widthMm * part.heightMm,
        maxDim: Math.max(part.widthMm, part.heightMm),
      });
      nextIdx++;
    }
  }

  // Largest bounding area & max dimension first for MaxRects packing efficiency
  packUnits.sort((a, b) => b.sortArea - a.sortArea || b.maxDim - a.maxDim);

  interface MaxRectsBin {
    freeRects: FreeRect[];
    placed: PlacedSheetPart[];
  }

  const bins: MaxRectsBin[] = [];
  const createBin = (): MaxRectsBin => ({
    freeRects: [{ x: margin, y: margin, w: usableW, h: usableH }],
    placed: [],
  });

  interface PlacementCandidate {
    bin: MaxRectsBin;
    fx: number;
    fy: number;
    w: number;
    h: number;
    rotated90: boolean;
    shortSideFit: number;
    longSideFit: number;
  }

  const findBestPlacementInBin = (
    bin: MaxRectsBin,
    orientations: Array<{ w: number; h: number; rotated90: boolean }>
  ): PlacementCandidate | null => {
    let best: PlacementCandidate | null = null;
    for (const r of bin.freeRects) {
      for (const ori of orientations) {
        if (ori.w <= r.w + 1e-6 && ori.h <= r.h + 1e-6) {
          const leftW = r.w - ori.w;
          const leftH = r.h - ori.h;
          const shortSideFit = Math.min(leftW, leftH);
          const longSideFit = Math.max(leftW, leftH);
          if (
            !best ||
            shortSideFit < best.shortSideFit - 1e-5 ||
            (Math.abs(shortSideFit - best.shortSideFit) <= 1e-5 &&
              (longSideFit < best.longSideFit - 1e-5 ||
                (Math.abs(longSideFit - best.longSideFit) <= 1e-5 &&
                  (r.y < best.fy - 1e-5 || (Math.abs(r.y - best.fy) <= 1e-5 && r.x < best.fx)))))
          ) {
            best = {
              bin,
              fx: r.x,
              fy: r.y,
              w: ori.w,
              h: ori.h,
              rotated90: ori.rotated90,
              shortSideFit,
              longSideFit,
            };
          }
        }
      }
    }
    return best;
  };

  const commitUnitToBin = (unit: PackUnit, cand: PlacementCandidate) => {
    const { bin, fx, fy, w, h, rotated90 } = cand;
    const exclusion: FreeRect = {
      x: fx - boxGap,
      y: fy - boxGap,
      w: w + 2 * boxGap,
      h: h + 2 * boxGap,
    };
    bin.freeRects = splitFreeRectsMaxRects(bin.freeRects, exclusion);

    const txOpts = {
      kerfMm: kerf,
      compMode,
      includeLeadIns,
      leadInLengthMm,
      sheetW,
      sheetH,
    };

    if (unit.kind === 'pair' && unit.pairLayout && unit.instanceB !== undefined) {
      const lay = unit.pairLayout;
      if (!rotated90) {
        bin.placed.push(
          transformPartToSheet(unit.part, fx, fy, lay.baseRot, unit.instanceA, txOpts)
        );
        bin.placed.push(
          transformPartToSheet(unit.part, fx + lay.dx, fy + lay.dy, lay.mateRot, unit.instanceB, {
            ...txOpts,
            pairedGussetMate: true,
          })
        );
      } else {
        // Rotate the whole pair 90° CCW in [0..pairW, 0..pairH] -> [0..pairH, 0..pairW]
        const rotA: 0 | 90 | 180 | 270 = lay.baseRot === 0 ? 90 : 180;
        const rotB: 0 | 90 | 180 | 270 = lay.baseRot === 0 ? 270 : 0;
        const partW = lay.baseRot === 90 ? unit.part.heightMm : unit.part.widthMm;
        const partBx = lay.dy;
        const partBy = lay.pairW - (lay.dx + partW);
        const aBy = lay.pairW - partW;
        bin.placed.push(
          transformPartToSheet(unit.part, fx, fy + aBy, rotA, unit.instanceA, txOpts)
        );
        bin.placed.push(
          transformPartToSheet(unit.part, fx + partBx, fy + partBy, rotB, unit.instanceB, {
            ...txOpts,
            pairedGussetMate: true,
          })
        );
      }
    } else {
      const rotDeg: 0 | 90 = rotated90 ? 90 : 0;
      bin.placed.push(transformPartToSheet(unit.part, fx, fy, rotDeg, unit.instanceA, txOpts));
    }
  };

  for (const unit of packUnits) {
    const orientations: Array<{ w: number; h: number; rotated90: boolean }> = [];
    if (unit.kind === 'pair' && unit.pairLayout) {
      const pl = unit.pairLayout;
      if (pl.pairW <= usableW + 1e-6 && pl.pairH <= usableH + 1e-6) {
        orientations.push({ w: pl.pairW, h: pl.pairH, rotated90: false });
      }
      if (
        config.allowRotate90 &&
        Math.abs(pl.pairW - pl.pairH) > 0.2 &&
        pl.pairH <= usableW + 1e-6 &&
        pl.pairW <= usableH + 1e-6
      ) {
        orientations.push({ w: pl.pairH, h: pl.pairW, rotated90: true });
      }
    } else {
      const p = unit.part;
      if (p.widthMm <= usableW + 1e-6 && p.heightMm <= usableH + 1e-6) {
        orientations.push({ w: p.widthMm, h: p.heightMm, rotated90: false });
      }
      if (
        config.allowRotate90 &&
        Math.abs(p.widthMm - p.heightMm) > 0.2 &&
        p.heightMm <= usableW + 1e-6 &&
        p.widthMm <= usableH + 1e-6
      ) {
        orientations.push({ w: p.heightMm, h: p.widthMm, rotated90: true });
      }
    }

    if (orientations.length === 0) continue;

    let placedCand: PlacementCandidate | null = null;
    for (const bin of bins) {
      placedCand = findBestPlacementInBin(bin, orientations);
      if (placedCand) break;
    }

    if (!placedCand) {
      const freshBin = createBin();
      bins.push(freshBin);
      placedCand = findBestPlacementInBin(freshBin, orientations);
    }

    if (placedCand) {
      commitUnitToBin(unit, placedCand);
    }
  }

  if (bins.length === 0) {
    bins.push(createBin());
  }

  const sheetArea = sheetW * sheetH;
  const t = Math.max(0.5, config.thicknessMm || 2.0);
  const matLower = config.materialLabel.toLowerCase();
  const density =
    matLower.includes('alu') || matLower.includes('5052') || matLower.includes('6061') || matLower.includes('3003')
      ? 2700
      : matLower.includes('ti') || matLower.includes('titanium')
        ? 4510
        : matLower.includes('copper') || matLower.includes('c110')
          ? 8940
          : matLower.includes('brass') || matLower.includes('c260')
            ? 8530
            : matLower.includes('stainless') || matLower.includes('304') || matLower.includes('316')
              ? 8000
              : 7850;

  // Helper to detect shared colinear outer edges between adjacent parts separated by <= kerf + 0.5 mm
  const countCommonLineEdges = (placed: PlacedSheetPart[], maxGapMm: number): number => {
    let shared = 0;
    for (let i = 0; i < placed.length; i++) {
      const polyA = placed[i].outerOutline;
      for (let j = i + 1; j < placed.length; j++) {
        const polyB = placed[j].outerOutline;
        for (let ea = 0; ea < polyA.length; ea++) {
          const a1 = polyA[ea];
          const a2 = polyA[(ea + 1) % polyA.length];
          const adx = a2.x - a1.x;
          const ady = a2.y - a1.y;
          const alen = Math.hypot(adx, ady);
          if (alen < 10) continue;
          const ux = adx / alen;
          const uy = ady / alen;
          for (let eb = 0; eb < polyB.length; eb++) {
            const b1 = polyB[eb];
            const b2 = polyB[(eb + 1) % polyB.length];
            const bdx = b2.x - b1.x;
            const bdy = b2.y - b1.y;
            const blen = Math.hypot(bdx, bdy);
            if (blen < 10) continue;
            // Parallel check
            const cross = Math.abs(ux * (bdy / blen) - uy * (bdx / blen));
            if (cross > 0.015) continue;
            // Perpendicular distance between lines
            const perpDist = Math.abs((b1.x - a1.x) * (-uy) + (b1.y - a1.y) * ux);
            if (perpDist > maxGapMm) continue;
            // Longitudinal overlap along unit vector u
            const p1 = (b1.x - a1.x) * ux + (b1.y - a1.y) * uy;
            const p2 = (b2.x - a1.x) * ux + (b2.y - a1.y) * uy;
            const ovStart = Math.max(0, Math.min(p1, p2));
            const ovEnd = Math.min(alen, Math.max(p1, p2));
            if (ovEnd - ovStart >= 10) {
              shared++;
            }
          }
        }
      }
    }
    return shared;
  };

  // Compute exact largest guillotine-shearable rectangular remnant strip on the sheet
  const computeUsableRemnant = (placed: PlacedSheetPart[]): SheetRemnantDrop | undefined => {
    if (placed.length === 0) return undefined;
    let maxOccX = 0;
    let maxOccY = 0;
    for (const p of placed) {
      if (p.x + p.placedWidthMm > maxOccX) maxOccX = p.x + p.placedWidthMm;
      if (p.y + p.placedHeightMm > maxOccY) maxOccY = p.y + p.placedHeightMm;
    }
    const shearClearance = Math.max(kerf, Math.min(10, margin));
    const rightCutX = Math.min(sheetW, maxOccX + shearClearance);
    const rightW = Math.max(0, sheetW - rightCutX);
    const rightArea = rightW * sheetH;

    const topCutY = Math.min(sheetH, maxOccY + shearClearance);
    const topH = Math.max(0, sheetH - topCutY);
    const topArea = sheetW * topH;

    const minDimMm = 80;
    const rightValid = rightW >= minDimMm && sheetH >= minDimMm;
    const topValid = sheetW >= minDimMm && topH >= minDimMm;
    if (!rightValid && !topValid) return undefined;

    if (rightValid && (!topValid || rightArea >= topArea)) {
      return {
        orientation: 'right-strip',
        xMm: Number(rightCutX.toFixed(1)),
        yMm: 0,
        widthMm: Number(rightW.toFixed(1)),
        heightMm: Number(sheetH.toFixed(1)),
        areaMm2: Math.round(rightArea),
        sheetPct: Number(((rightArea / sheetArea) * 100).toFixed(1)),
        massKg: Number(((rightArea * t * density) / 1_000_000_000).toFixed(2)),
        shearCutLineMm: Number(rightCutX.toFixed(1)),
      };
    }

    return {
      orientation: 'top-strip',
      xMm: 0,
      yMm: Number(topCutY.toFixed(1)),
      widthMm: Number(sheetW.toFixed(1)),
      heightMm: Number(topH.toFixed(1)),
      areaMm2: Math.round(topArea),
      sheetPct: Number(((topArea / sheetArea) * 100).toFixed(1)),
      massKg: Number(((topArea * t * density) / 1_000_000_000).toFixed(2)),
      shearCutLineMm: Number(topCutY.toFixed(1)),
    };
  };

  const sheets: NestedSheetResult[] = bins.map((b, idx) => {
    const usedArea = b.placed.reduce((acc, pl) => acc + pl.netAreaMm2, 0);
    const boundingUsed = b.placed.reduce(
      (acc, pl) => acc + pl.placedWidthMm * pl.placedHeightMm,
      0
    );
    const cutLengthMm = Number(b.placed.reduce((acc, pl) => acc + pl.cutLengthMm, 0).toFixed(1));
    const pierceCount = b.placed.reduce((acc, pl) => acc + pl.pierceCount, 0);
    const util = sheetArea > 0 ? Number(((usedArea / sheetArea) * 100).toFixed(1)) : 0;
    return {
      sheetIndex: idx + 1,
      placedParts: b.placed,
      usedAreaMm2: Math.round(usedArea),
      boundingUsedAreaMm2: Math.round(boundingUsed),
      utilizationPct: util,
      scrapPct: Number(Math.max(0, 100 - util).toFixed(1)),
      cutLengthMm,
      pierceCount,
      usableRemnant: computeUsableRemnant(b.placed),
      commonLineEdgesCount: countCommonLineEdges(b.placed, kerf + 0.5),
    };
  });

  const totalPartsPlaced = sheets.reduce((a, s) => a + s.placedParts.length, 0);
  const totalUsedArea = sheets.reduce((a, s) => a + s.usedAreaMm2, 0);
  const totalSheetArea = sheets.length * sheetArea;
  const overallUtilizationPct =
    totalPartsPlaced > 0 && totalSheetArea > 0
      ? Number(((totalUsedArea / totalSheetArea) * 100).toFixed(1))
      : 0;

  const totalNetMassKg = Number(((totalUsedArea * t * density) / 1_000_000_000).toFixed(2));
  const totalCutLengthMm = Number(
    sheets.reduce((acc, s) => acc + s.cutLengthMm, 0).toFixed(1)
  );
  const totalPierceCount = sheets.reduce((acc, s) => acc + s.pierceCount, 0);
  const estimatedCutMinutes = Number((totalCutLengthMm / cuttingSpeedMmMin).toFixed(2));

  return {
    sheets,
    totalPartsPlaced,
    totalSheetsNeeded: totalPartsPlaced > 0 ? sheets.length : 0,
    overallUtilizationPct,
    totalNetMassKg,
    oversizedParts,
    kerfCompensationMode: compMode,
    totalCutLengthMm,
    totalPierceCount,
    cuttingSpeedMmMin,
    estimatedCutMinutes,
    pairedGussetCount,
  };
}
