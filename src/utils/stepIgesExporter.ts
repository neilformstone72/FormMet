import {
  BracketDesignInput,
  BracketDesignResult,
  CageAssemblyInput,
  CageAssemblyResult,
  JointProfileInput,
  JointProfileResult,
  PanelFormingInput,
  PanelFormingResult,
  PlateRollInput,
  PlateRollResult,
  SheetBendInput,
  SheetBendResult,
  ShrinkStretchInput,
  ShrinkStretchResult,
  TubeBendInput,
  TubeBendResult,
  TubeSweepStation,
  UnitSystem,
} from '../types/engineering';
import { sampleCrossSection } from './jointProfileMath';
import {
  ChassisGussetInput,
  ChassisGussetResult,
  SquareToRoundInput,
  SquareToRoundResult,
  WishboneJigInput,
  WishboneJigResult,
} from './workshopFabMath';

export type StepIgesFormat = 'step' | 'iges';

interface Vec3 {
  x: number;
  y: number;
  z: number;
}

interface Vec2 {
  x: number;
  y: number;
}

const DEG2RAD = Math.PI / 180;
const EPS = 1e-6;

// ============================================================================
// VECTOR & GEOMETRY HELPERS
// ============================================================================

const vAdd = (a: Vec3, b: Vec3): Vec3 => ({ x: a.x + b.x, y: a.y + b.y, z: a.z + b.z });
const vSub = (a: Vec3, b: Vec3): Vec3 => ({ x: a.x - b.x, y: a.y - b.y, z: a.z - b.z });
const vScale = (v: Vec3, s: number): Vec3 => ({ x: v.x * s, y: v.y * s, z: v.z * s });
const vDot = (a: Vec3, b: Vec3): number => a.x * b.x + a.y * b.y + a.z * b.z;
const vCross = (a: Vec3, b: Vec3): Vec3 => ({
  x: a.y * b.z - a.z * b.y,
  y: a.z * b.x - a.x * b.z,
  z: a.x * b.y - a.y * b.x,
});
const vLen = (v: Vec3): number => Math.hypot(v.x, v.y, v.z);
const vNorm = (v: Vec3): Vec3 => {
  const l = vLen(v);
  return l > 1e-12 ? { x: v.x / l, y: v.y / l, z: v.z / l } : { x: 0, y: 0, z: 1 };
};
const vDist = (a: Vec3, b: Vec3): number => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);

function computeOrthonormalBasis(axisZ: Vec3, hintX?: Vec3): { x: Vec3; y: Vec3; z: Vec3 } {
  const z = vNorm(axisZ);
  let x: Vec3;
  if (hintX) {
    const proj = vSub(hintX, vScale(z, vDot(hintX, z)));
    if (vLen(proj) > 1e-6) {
      x = vNorm(proj);
    } else {
      const ref = Math.abs(z.z) < 0.9 ? { x: 0, y: 0, z: 1 } : { x: 1, y: 0, z: 0 };
      x = vNorm(vCross(ref, z));
    }
  } else {
    const ref = Math.abs(z.z) < 0.9 ? { x: 0, y: 0, z: 1 } : { x: 1, y: 0, z: 0 };
    x = vNorm(vCross(ref, z));
  }
  const y = vNorm(vCross(z, x));
  return { x, y, z };
}

function sanitizeAscii(text: string): string {
  return text
    .replace(/°/g, ' deg')
    .replace(/×/g, 'x')
    .replace(/—|–/g, '-')
    .replace(/·/g, '|')
    .replace(/[';]/g, ' ')
    .replace(/[^\x20-\x7E]/g, ' ')
    .trim();
}

function slugify(value: string): string {
  return (
    value
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'formmet-cad'
  );
}

function cleanPolygon2D(pts: Vec2[]): Vec2[] {
  const dedup: Vec2[] = [];
  for (const p of pts) {
    if (!Number.isFinite(p.x) || !Number.isFinite(p.y)) continue;
    const prev = dedup[dedup.length - 1];
    if (!prev || Math.hypot(p.x - prev.x, p.y - prev.y) > 1e-4) {
      dedup.push({ x: p.x, y: p.y });
    }
  }
  if (
    dedup.length > 2 &&
    Math.hypot(
      dedup[0].x - dedup[dedup.length - 1].x,
      dedup[0].y - dedup[dedup.length - 1].y
    ) < 1e-4
  ) {
    dedup.pop();
  }
  if (dedup.length < 3) return dedup;

  // Ensure CCW winding (positive signed area)
  let area2 = 0;
  for (let i = 0; i < dedup.length; i++) {
    const a = dedup[i];
    const b = dedup[(i + 1) % dedup.length];
    area2 += a.x * b.y - b.x * a.y;
  }
  if (area2 < 0) dedup.reverse();
  return dedup;
}

// ============================================================================
// INTERMEDIATE 3D ANALYTICAL SOLID / SURFACE IR
// ============================================================================

interface PlanarHoleSpec {
  cx: number;
  cy: number;
  radius: number;
}

interface PlanarFaceSpec {
  kind: 'plane';
  origin: Vec3;
  normal: Vec3;
  refX: Vec3;
  /** Outer polygon in 2D plane coordinates (u along refX, v along normal x refX), CCW looking down -normal */
  outerLoop2D: Vec2[];
  /** Optional circular inner hole cutouts in 2D plane coordinates */
  innerCircles2D?: PlanarHoleSpec[];
}

interface CylinderPatchSpec {
  kind: 'cylinder';
  origin: Vec3;
  axis: Vec3;
  refX: Vec3;
  radius: number;
  length: number;
  /** true = outward-facing (tube OD), false = inward-facing (bore / hole ID) */
  outward: boolean;
  /** Optional angular range [startAngle, endAngle] in radians (defaults to full cylinder [0, 2*PI]) */
  startAngle?: number;
  endAngle?: number;
}

interface TorusPatchSpec {
  kind: 'torus';
  center: Vec3;
  axis: Vec3; // Bend plane normal Z_tor
  refX: Vec3; // Direction from center to start of bend arc
  majorRadius: number;
  minorRadius: number;
  sweepAngleRad: number;
  /** Minor-angle seam offset so adjacent cylinders/tori share vertices continuously */
  minorPhaseOffsetRad: number;
  /** true = outward-facing (tube OD), false = inward-facing (tube ID) */
  outward: boolean;
}

interface AnnularPlaneSpec {
  kind: 'annular-plane';
  center: Vec3;
  normal: Vec3; // Outward face normal
  refX: Vec3;
  outerRadius: number;
  innerRadius: number;
}

interface ConePatchSpec {
  kind: 'cone';
  origin: Vec3;
  axis: Vec3;
  refX: Vec3;
  radiusBottom: number;
  radiusTop: number;
  length: number;
  /** true = outward-facing (shell OD), false = inward-facing (shell ID) */
  outward: boolean;
  /** Optional angular range [startAngle, endAngle] in radians (defaults to [0, 2*PI]) */
  startAngle?: number;
  endAngle?: number;
}

interface AnnularSectorPlaneSpec {
  kind: 'annular-sector';
  center: Vec3;
  normal: Vec3; // Outward face normal
  refX: Vec3;
  outerRadius: number;
  innerRadius: number;
  startAngle: number;
  endAngle: number;
}

interface QuadFaceSpec {
  kind: 'quad';
  p0: Vec3;
  p1: Vec3;
  p2: Vec3;
  p3: Vec3;
}

type SolidFaceSpec =
  | PlanarFaceSpec
  | CylinderPatchSpec
  | ConePatchSpec
  | TorusPatchSpec
  | AnnularPlaneSpec
  | AnnularSectorPlaneSpec
  | QuadFaceSpec;

interface SolidBodySpec {
  name: string;
  colorIndex: number; // IGES color (1-8)
  level: number; // IGES level/layer
  faces: SolidFaceSpec[];
}

interface CenterlinePolylineSpec {
  name: string;
  points: Vec3[];
  level: number;
}

interface CadAssemblyIR {
  title: string;
  unit: UnitSystem;
  bodies: SolidBodySpec[];
  centerlines: CenterlinePolylineSpec[];
}

// ============================================================================
// PART 1: ISO 10303-21 STEP AP214 WRITER (ANALYTICAL B-REP SOLIDS)
// ============================================================================

function fmtStepNum(n: number): string {
  if (!Number.isFinite(n) || Math.abs(n) < 1e-9) return '0.';
  const s = n.toFixed(6).replace(/0+$/, '');
  return s.endsWith('.') ? s : s;
}

class StepAp214Writer {
  private lines: string[] = [];
  private nextId = 1;
  private vertexCache = new Map<string, number>();

  alloc(entityText: string): number {
    const id = this.nextId++;
    this.lines.push(`#${id}=${entityText};`);
    return id;
  }

  point(p: Vec3, label = ''): number {
    return this.alloc(
      `CARTESIAN_POINT('${sanitizeAscii(label)}',(${fmtStepNum(p.x)},${fmtStepNum(p.y)},${fmtStepNum(p.z)}))`
    );
  }

  vertex(p: Vec3): number {
    const key = `${Math.round(p.x * 1e4)},${Math.round(p.y * 1e4)},${Math.round(p.z * 1e4)}`;
    const cached = this.vertexCache.get(key);
    if (cached !== undefined) return cached;
    const ptId = this.point(p);
    const vId = this.alloc(`VERTEX_POINT('',#${ptId})`);
    this.vertexCache.set(key, vId);
    return vId;
  }

  direction(v: Vec3, label = ''): number {
    const n = vNorm(v);
    return this.alloc(
      `DIRECTION('${sanitizeAscii(label)}',(${fmtStepNum(n.x)},${fmtStepNum(n.y)},${fmtStepNum(n.z)}))`
    );
  }

  axis2Placement3D(origin: Vec3, axisZ: Vec3, refX: Vec3, label = ''): number {
    const basis = computeOrthonormalBasis(axisZ, refX);
    const ptId = this.point(origin);
    const zId = this.direction(basis.z);
    const xId = this.direction(basis.x);
    return this.alloc(`AXIS2_PLACEMENT_3D('${sanitizeAscii(label)}',#${ptId},#${zId},#${xId})`);
  }

  lineEdge(a: Vec3, b: Vec3): number | null {
    const d = vSub(b, a);
    const l = vLen(d);
    if (l < 1e-6) return null;
    const va = this.vertex(a);
    const vb = this.vertex(b);
    const pt = this.point(a);
    const dir = this.direction(d);
    const vec = this.alloc(`VECTOR('',#${dir},1.)`);
    const line = this.alloc(`LINE('',#${pt},#${vec})`);
    return this.alloc(`EDGE_CURVE('',#${va},#${vb},#${line},.T.)`);
  }

  circleArcEdge(
    center: Vec3,
    axisZ: Vec3,
    refX: Vec3,
    radius: number,
    pStart: Vec3,
    pEnd: Vec3
  ): number {
    const va = this.vertex(pStart);
    const vb = this.vertex(pEnd);
    const ax = this.axis2Placement3D(center, axisZ, refX);
    const circ = this.alloc(`CIRCLE('',#${ax},${fmtStepNum(radius)})`);
    return this.alloc(`EDGE_CURVE('',#${va},#${vb},#${circ},.T.)`);
  }

  orientedEdge(edgeId: number, orientation: boolean): number {
    return this.alloc(`ORIENTED_EDGE('',*,*,#${edgeId},${orientation ? '.T.' : '.F.'})`);
  }

  edgeLoop(orientedEdges: number[]): number {
    return this.alloc(`EDGE_LOOP('',(${orientedEdges.map((id) => `#${id}`).join(',')}))`);
  }

  private buildPolygonLoop(pts3D: Vec3[]): number | null {
    const oEdges: number[] = [];
    for (let i = 0; i < pts3D.length; i++) {
      const a = pts3D[i];
      const b = pts3D[(i + 1) % pts3D.length];
      const e = this.lineEdge(a, b);
      if (e !== null) oEdges.push(this.orientedEdge(e, true));
    }
    if (oEdges.length < 3) return null;
    return this.edgeLoop(oEdges);
  }

  /** Build a 2-semicircle closed loop around (center, axisZ, refX) of radius r */
  private buildCircleLoop(
    center: Vec3,
    axisZ: Vec3,
    refX: Vec3,
    radius: number,
    ccwAroundAxisZ: boolean
  ): number {
    const basis = computeOrthonormalBasis(axisZ, refX);
    const p0 = vAdd(center, vScale(basis.x, radius));
    const p1 = vAdd(center, vScale(basis.x, -radius));
    if (ccwAroundAxisZ) {
      const e1 = this.circleArcEdge(center, basis.z, basis.x, radius, p0, p1);
      const e2 = this.circleArcEdge(center, basis.z, basis.x, radius, p1, p0);
      return this.edgeLoop([this.orientedEdge(e1, true), this.orientedEdge(e2, true)]);
    } else {
      const negZ = vScale(basis.z, -1);
      const e1 = this.circleArcEdge(center, negZ, basis.x, radius, p0, p1);
      const e2 = this.circleArcEdge(center, negZ, basis.x, radius, p1, p0);
      return this.edgeLoop([this.orientedEdge(e1, true), this.orientedEdge(e2, true)]);
    }
  }

  private emitPlanarFace(spec: PlanarFaceSpec): number[] {
    const basis = computeOrthonormalBasis(spec.normal, spec.refX);
    const to3D = (p: Vec2): Vec3 =>
      vAdd(spec.origin, vAdd(vScale(basis.x, p.x), vScale(basis.y, p.y)));
    const outer3D = spec.outerLoop2D.map(to3D);
    const outerLoop = this.buildPolygonLoop(outer3D);
    if (outerLoop === null) return [];

    const bounds: number[] = [this.alloc(`FACE_OUTER_BOUND('',#${outerLoop},.T.)`)];
    if (spec.innerCircles2D) {
      for (const h of spec.innerCircles2D) {
        if (h.radius <= 1e-5) continue;
        const hCenter = to3D({ x: h.cx, y: h.cy });
        // Inner hole loop must be CW looking down -normal (opposite of outer CCW)
        const holeLoop = this.buildCircleLoop(hCenter, basis.z, basis.x, h.radius, false);
        bounds.push(this.alloc(`FACE_BOUND('',#${holeLoop},.T.)`));
      }
    }

    const ax = this.axis2Placement3D(spec.origin, basis.z, basis.x);
    const plane = this.alloc(`PLANE('',#${ax})`);
    const face = this.alloc(
      `ADVANCED_FACE('',(${bounds.map((id) => `#${id}`).join(',')}),#${plane},.T.)`
    );
    return [face];
  }

  private emitAnnularPlane(spec: AnnularPlaneSpec): number[] {
    const basis = computeOrthonormalBasis(spec.normal, spec.refX);
    const outerLoop = this.buildCircleLoop(spec.center, basis.z, basis.x, spec.outerRadius, true);
    const bounds: number[] = [this.alloc(`FACE_OUTER_BOUND('',#${outerLoop},.T.)`)];
    if (spec.innerRadius > 1e-5 && spec.innerRadius < spec.outerRadius - 1e-5) {
      const innerLoop = this.buildCircleLoop(
        spec.center,
        basis.z,
        basis.x,
        spec.innerRadius,
        false
      );
      bounds.push(this.alloc(`FACE_BOUND('',#${innerLoop},.T.)`));
    }
    const ax = this.axis2Placement3D(spec.center, basis.z, basis.x);
    const plane = this.alloc(`PLANE('',#${ax})`);
    return [
      this.alloc(
        `ADVANCED_FACE('',(${bounds.map((id) => `#${id}`).join(',')}),#${plane},.T.)`
      ),
    ];
  }

  private emitAnnularSectorPlane(spec: AnnularSectorPlaneSpec): number[] {
    const span = spec.endAngle - spec.startAngle;
    if (span <= 1e-5 || spec.outerRadius <= spec.innerRadius + 1e-5) return [];
    if (span >= Math.PI * 2 - 1e-4) {
      return this.emitAnnularPlane({
        kind: 'annular-plane',
        center: spec.center,
        normal: spec.normal,
        refX: spec.refX,
        outerRadius: spec.outerRadius,
        innerRadius: spec.innerRadius,
      });
    }

    const basis = computeOrthonormalBasis(spec.normal, spec.refX);
    const ptOn = (r: number, ang: number): Vec3 =>
      vAdd(
        spec.center,
        vAdd(vScale(basis.x, r * Math.cos(ang)), vScale(basis.y, r * Math.sin(ang)))
      );

    const splits: Array<[number, number]> =
      span > Math.PI + 1e-4
        ? [
            [spec.startAngle, spec.startAngle + span * 0.5],
            [spec.startAngle + span * 0.5, spec.endAngle],
          ]
        : [[spec.startAngle, spec.endAngle]];

    const oEdges: number[] = [];
    // Outer arc(s) CCW around +basis.z
    for (const [a0, a1] of splits) {
      const e = this.circleArcEdge(
        spec.center,
        basis.z,
        basis.x,
        spec.outerRadius,
        ptOn(spec.outerRadius, a0),
        ptOn(spec.outerRadius, a1)
      );
      oEdges.push(this.orientedEdge(e, true));
    }

    // Radial line from outer(endAngle) -> inner(endAngle)
    const radEnd = this.lineEdge(
      ptOn(spec.outerRadius, spec.endAngle),
      ptOn(spec.innerRadius, spec.endAngle)
    );
    if (radEnd !== null) oEdges.push(this.orientedEdge(radEnd, true));

    // Inner arc(s) CW around +basis.z (= CCW around -basis.z)
    if (spec.innerRadius > 1e-5) {
      const negZ = vScale(basis.z, -1);
      for (let i = splits.length - 1; i >= 0; i--) {
        const [a0, a1] = splits[i];
        const e = this.circleArcEdge(
          spec.center,
          negZ,
          basis.x,
          spec.innerRadius,
          ptOn(spec.innerRadius, a1),
          ptOn(spec.innerRadius, a0)
        );
        oEdges.push(this.orientedEdge(e, true));
      }
    }

    // Closing radial line from inner(startAngle) -> outer(startAngle)
    const radStart = this.lineEdge(
      ptOn(spec.innerRadius, spec.startAngle),
      ptOn(spec.outerRadius, spec.startAngle)
    );
    if (radStart !== null) oEdges.push(this.orientedEdge(radStart, true));

    if (oEdges.length < 3) return [];
    const loop = this.edgeLoop(oEdges);
    const bound = this.alloc(`FACE_OUTER_BOUND('',#${loop},.T.)`);
    const ax = this.axis2Placement3D(spec.center, basis.z, basis.x);
    const plane = this.alloc(`PLANE('',#${ax})`);
    return [this.alloc(`ADVANCED_FACE('',(#${bound}),#${plane},.T.)`)];
  }

  private emitConePatches(spec: ConePatchSpec): number[] {
    if (spec.length < 1e-6) return [];
    const dr = Math.abs(spec.radiusTop - spec.radiusBottom);
    if (dr < 1e-5) {
      return this.emitCylinderPatches({
        kind: 'cylinder',
        origin: spec.origin,
        axis: spec.axis,
        refX: spec.refX,
        radius: (spec.radiusBottom + spec.radiusTop) * 0.5,
        length: spec.length,
        outward: spec.outward,
        startAngle: spec.startAngle,
        endAngle: spec.endAngle,
      });
    }

    const basis = computeOrthonormalBasis(spec.axis, spec.refX);
    const topOrigin = vAdd(spec.origin, vScale(basis.z, spec.length));
    // ISO 10303-42 CONICAL_SURFACE requires semi_angle > 0 with radius increasing along local +Z
    const growingUp = spec.radiusTop > spec.radiusBottom;
    const semiAngle = Math.atan2(dr, spec.length);
    const coneOrigin = growingUp ? spec.origin : topOrigin;
    const coneAxisZ = growingUp ? basis.z : vScale(basis.z, -1);
    const coneBaseRadius = growingUp ? spec.radiusBottom : spec.radiusTop;
    const ax = this.axis2Placement3D(coneOrigin, coneAxisZ, basis.x);
    const coneSurf = this.alloc(
      `CONICAL_SURFACE('',#${ax},${fmtStepNum(coneBaseRadius)},${fmtStepNum(semiAngle)})`
    );

    const a0 = spec.startAngle ?? 0;
    const a1 = spec.endAngle ?? Math.PI * 2;
    const totalSpan = a1 - a0;
    const patches: Array<[number, number]> =
      totalSpan > Math.PI + 1e-4
        ? [
            [a0, a0 + totalSpan * 0.5],
            [a0 + totalSpan * 0.5, a1],
          ]
        : [[a0, a1]];

    const faces: number[] = [];
    for (const [uStart, uEnd] of patches) {
      const dirStart = vAdd(
        vScale(basis.x, Math.cos(uStart)),
        vScale(basis.y, Math.sin(uStart))
      );
      const dirEnd = vAdd(vScale(basis.x, Math.cos(uEnd)), vScale(basis.y, Math.sin(uEnd)));
      const b0 = vAdd(spec.origin, vScale(dirStart, spec.radiusBottom));
      const b1 = vAdd(spec.origin, vScale(dirEnd, spec.radiusBottom));
      const t0 = vAdd(topOrigin, vScale(dirStart, spec.radiusTop));
      const t1 = vAdd(topOrigin, vScale(dirEnd, spec.radiusTop));

      const botArc =
        spec.radiusBottom > 1e-5
          ? this.circleArcEdge(spec.origin, basis.z, basis.x, spec.radiusBottom, b0, b1)
          : null;
      const topArc =
        spec.radiusTop > 1e-5
          ? this.circleArcEdge(topOrigin, basis.z, basis.x, spec.radiusTop, t0, t1)
          : null;
      const lineStart = this.lineEdge(b0, t0);
      const lineEnd = this.lineEdge(b1, t1);
      if (lineStart === null || lineEnd === null) continue;

      const edgesOut: number[] = [];
      if (spec.outward) {
        if (botArc !== null) edgesOut.push(this.orientedEdge(botArc, true));
        edgesOut.push(this.orientedEdge(lineEnd, true));
        if (topArc !== null) edgesOut.push(this.orientedEdge(topArc, false));
        edgesOut.push(this.orientedEdge(lineStart, false));
      } else {
        edgesOut.push(this.orientedEdge(lineStart, true));
        if (topArc !== null) edgesOut.push(this.orientedEdge(topArc, true));
        edgesOut.push(this.orientedEdge(lineEnd, false));
        if (botArc !== null) edgesOut.push(this.orientedEdge(botArc, false));
      }

      const loop = this.edgeLoop(edgesOut);
      const bound = this.alloc(`FACE_OUTER_BOUND('',#${loop},.T.)`);
      faces.push(
        this.alloc(
          `ADVANCED_FACE('',(#${bound}),#${coneSurf},${spec.outward ? '.T.' : '.F.'})`
        )
      );
    }

    return faces;
  }

  private emitCylinderPatches(spec: CylinderPatchSpec): number[] {
    if (spec.length < 1e-6 || spec.radius < 1e-6) return [];
    const basis = computeOrthonormalBasis(spec.axis, spec.refX);
    const ax = this.axis2Placement3D(spec.origin, basis.z, basis.x);
    const cylSurf = this.alloc(`CYLINDRICAL_SURFACE('',#${ax},${fmtStepNum(spec.radius)})`);

    const a0 = spec.startAngle ?? 0;
    const a1 = spec.endAngle ?? Math.PI * 2;
    const totalSpan = a1 - a0;
    // Split any arc > PI into 2 clean half-patches so every edge has 2 distinct vertices
    const patches: Array<[number, number]> =
      totalSpan > Math.PI + 1e-4
        ? [
            [a0, a0 + totalSpan * 0.5],
            [a0 + totalSpan * 0.5, a1],
          ]
        : [[a0, a1]];

    const topOrigin = vAdd(spec.origin, vScale(basis.z, spec.length));
    const faces: number[] = [];

    for (const [uStart, uEnd] of patches) {
      const dirStart = vAdd(
        vScale(basis.x, Math.cos(uStart)),
        vScale(basis.y, Math.sin(uStart))
      );
      const dirEnd = vAdd(vScale(basis.x, Math.cos(uEnd)), vScale(basis.y, Math.sin(uEnd)));
      const b0 = vAdd(spec.origin, vScale(dirStart, spec.radius));
      const b1 = vAdd(spec.origin, vScale(dirEnd, spec.radius));
      const t0 = vAdd(topOrigin, vScale(dirStart, spec.radius));
      const t1 = vAdd(topOrigin, vScale(dirEnd, spec.radius));

      const botArc = this.circleArcEdge(spec.origin, basis.z, basis.x, spec.radius, b0, b1);
      const topArc = this.circleArcEdge(topOrigin, basis.z, basis.x, spec.radius, t0, t1);
      const lineStart = this.lineEdge(b0, t0);
      const lineEnd = this.lineEdge(b1, t1);
      if (lineStart === null || lineEnd === null) continue;

      // On CYLINDRICAL_SURFACE, natural normal points outward (+R).
      // Positive CCW loop in (u, v) = botArc(+u), lineEnd(+v), topArc(-u), lineStart(-v).
      const loop = spec.outward
        ? this.edgeLoop([
            this.orientedEdge(botArc, true),
            this.orientedEdge(lineEnd, true),
            this.orientedEdge(topArc, false),
            this.orientedEdge(lineStart, false),
          ])
        : this.edgeLoop([
            this.orientedEdge(lineStart, true),
            this.orientedEdge(topArc, true),
            this.orientedEdge(lineEnd, false),
            this.orientedEdge(botArc, false),
          ]);
      const bound = this.alloc(`FACE_OUTER_BOUND('',#${loop},.T.)`);
      faces.push(
        this.alloc(
          `ADVANCED_FACE('',(#${bound}),#${cylSurf},${spec.outward ? '.T.' : '.F.'})`
        )
      );
    }

    return faces;
  }

  private emitTorusPatches(spec: TorusPatchSpec): number[] {
    if (
      spec.sweepAngleRad < 1e-5 ||
      spec.majorRadius <= spec.minorRadius + 1e-5 ||
      spec.minorRadius < 1e-6
    ) {
      return [];
    }
    const basis = computeOrthonormalBasis(spec.axis, spec.refX);
    const ax = this.axis2Placement3D(spec.center, basis.z, basis.x);
    const torusSurf = this.alloc(
      `TOROIDAL_SURFACE('',#${ax},${fmtStepNum(spec.majorRadius)},${fmtStepNum(spec.minorRadius)})`
    );

    // Split minor circle into 2 clean 180-deg halves at phaseOffset and phaseOffset + PI
    const v0 = spec.minorPhaseOffsetRad;
    const v1 = v0 + Math.PI;
    const u0 = 0;
    const u1 = spec.sweepAngleRad;

    const evalTorusPt = (u: number, v: number): Vec3 => {
      const radialDir = vAdd(vScale(basis.x, Math.cos(u)), vScale(basis.y, Math.sin(u)));
      const rad = spec.majorRadius + spec.minorRadius * Math.cos(v);
      return vAdd(
        spec.center,
        vAdd(vScale(radialDir, rad), vScale(basis.z, spec.minorRadius * Math.sin(v)))
      );
    };

    // Start & end cross-section circle geometry
    const startCenter = vAdd(spec.center, vScale(basis.x, spec.majorRadius));
    const startAxis = basis.y; // Tangent at u = 0 is +Y
    const endRadial = vAdd(vScale(basis.x, Math.cos(u1)), vScale(basis.y, Math.sin(u1)));
    const endCenter = vAdd(spec.center, vScale(endRadial, spec.majorRadius));
    const endAxis = vAdd(vScale(basis.x, -Math.sin(u1)), vScale(basis.y, Math.cos(u1)));

    // Meridians at constant v = v0 and v = v1 are exact circles around torus axis Z
    const rM0 = spec.majorRadius + spec.minorRadius * Math.cos(v0);
    const cM0 = vAdd(spec.center, vScale(basis.z, spec.minorRadius * Math.sin(v0)));
    const rM1 = spec.majorRadius + spec.minorRadius * Math.cos(v1);
    const cM1 = vAdd(spec.center, vScale(basis.z, spec.minorRadius * Math.sin(v1)));

    const p00 = evalTorusPt(u0, v0);
    const p10 = evalTorusPt(u1, v0);
    const p01 = evalTorusPt(u0, v1);
    const p11 = evalTorusPt(u1, v1);

    // Major-sweep circles (u: 0 -> u1) along torus axis +Z
    const eMajor0 = this.circleArcEdge(cM0, basis.z, basis.x, rM0, p00, p10);
    const eMajor1 = this.circleArcEdge(cM1, basis.z, basis.x, rM1, p01, p11);

    // Minor cross-section circles at u = 0 (axis = +startAxis) and u = u1 (axis = +endAxis)
    // Wait: check direction of increasing v at u=0:
    // S(0, v) = startCenter + r*(cos(v)*X + sin(v)*Z).
    // Cross product X x Z = -Y = -startAxis! So increasing v rotates CCW around (-startAxis)!
    const startMinorAxis = vScale(startAxis, -1);
    const endMinorAxis = vScale(endAxis, -1);

    const eStartA = this.circleArcEdge(
      startCenter,
      startMinorAxis,
      basis.x,
      spec.minorRadius,
      p00,
      p01
    );
    const eStartB = this.circleArcEdge(
      startCenter,
      startMinorAxis,
      basis.x,
      spec.minorRadius,
      p01,
      p00
    );
    const eEndA = this.circleArcEdge(endCenter, endMinorAxis, endRadial, spec.minorRadius, p10, p11);
    const eEndB = this.circleArcEdge(endCenter, endMinorAxis, endRadial, spec.minorRadius, p11, p10);

    // Natural TOROIDAL_SURFACE normal (dS/du x dS/dv) points outward.
    // Patch A covers v in [v0, v1], u in [0, u1]: CCW in (u, v) = +eMajor0, +eEndA, -eMajor1, -eStartA
    const loopA = spec.outward
      ? this.edgeLoop([
          this.orientedEdge(eMajor0, true),
          this.orientedEdge(eEndA, true),
          this.orientedEdge(eMajor1, false),
          this.orientedEdge(eStartA, false),
        ])
      : this.edgeLoop([
          this.orientedEdge(eStartA, true),
          this.orientedEdge(eMajor1, true),
          this.orientedEdge(eEndA, false),
          this.orientedEdge(eMajor0, false),
        ]);

    // Patch B covers v in [v1, v0 + 2*PI], u in [0, u1]: CCW in (u, v) = +eMajor1, +eEndB, -eMajor0, -eStartB
    const loopB = spec.outward
      ? this.edgeLoop([
          this.orientedEdge(eMajor1, true),
          this.orientedEdge(eEndB, true),
          this.orientedEdge(eMajor0, false),
          this.orientedEdge(eStartB, false),
        ])
      : this.edgeLoop([
          this.orientedEdge(eStartB, true),
          this.orientedEdge(eMajor0, true),
          this.orientedEdge(eEndB, false),
          this.orientedEdge(eMajor1, false),
        ]);

    const boundA = this.alloc(`FACE_OUTER_BOUND('',#${loopA},.T.)`);
    const boundB = this.alloc(`FACE_OUTER_BOUND('',#${loopB},.T.)`);
    const sense = spec.outward ? '.T.' : '.F.';
    return [
      this.alloc(`ADVANCED_FACE('',(#${boundA}),#${torusSurf},${sense})`),
      this.alloc(`ADVANCED_FACE('',(#${boundB}),#${torusSurf},${sense})`),
    ];
  }

  private emitQuadFace(spec: QuadFaceSpec): number[] {
    const pts = [spec.p0, spec.p1, spec.p2, spec.p3];
    // Filter degenerate adjacent vertices (allows triangles when p2===p3)
    const clean: Vec3[] = [];
    for (const p of pts) {
      const prev = clean[clean.length - 1];
      if (!prev || vDist(prev, p) > 1e-5) clean.push(p);
    }
    if (clean.length > 2 && vDist(clean[0], clean[clean.length - 1]) < 1e-5) {
      clean.pop();
    }
    if (clean.length < 3) return [];

    // Check coplanarity for quads; split into 2 triangles if twisted
    if (clean.length === 4) {
      const n1 = vCross(vSub(clean[1], clean[0]), vSub(clean[2], clean[0]));
      const l1 = vLen(n1);
      if (l1 < 1e-9) return [];
      const u1 = vScale(n1, 1 / l1);
      const dist3 = Math.abs(vDot(vSub(clean[3], clean[0]), u1));
      if (dist3 > 1e-4) {
        return [
          ...this.emitFlatPolygon3D([clean[0], clean[1], clean[2]]),
          ...this.emitFlatPolygon3D([clean[0], clean[2], clean[3]]),
        ];
      }
    }
    return this.emitFlatPolygon3D(clean);
  }

  private emitFlatPolygon3D(pts: Vec3[]): number[] {
    if (pts.length < 3) return [];
    const e1 = vSub(pts[1], pts[0]);
    const e2 = vSub(pts[2], pts[0]);
    const n = vCross(e1, e2);
    if (vLen(n) < 1e-9) return [];
    const loop = this.buildPolygonLoop(pts);
    if (loop === null) return [];
    const bound = this.alloc(`FACE_OUTER_BOUND('',#${loop},.T.)`);
    const ax = this.axis2Placement3D(pts[0], n, e1);
    const plane = this.alloc(`PLANE('',#${ax})`);
    return [this.alloc(`ADVANCED_FACE('',(#${bound}),#${plane},.T.)`)];
  }

  buildBody(body: SolidBodySpec): number | null {
    // Isolate vertex cache per independent solid body so separate assembly parts don't cross-weld vertices
    this.vertexCache.clear();
    const faceIds: number[] = [];
    for (const f of body.faces) {
      if (f.kind === 'plane') faceIds.push(...this.emitPlanarFace(f));
      else if (f.kind === 'annular-plane') faceIds.push(...this.emitAnnularPlane(f));
      else if (f.kind === 'annular-sector') faceIds.push(...this.emitAnnularSectorPlane(f));
      else if (f.kind === 'cylinder') faceIds.push(...this.emitCylinderPatches(f));
      else if (f.kind === 'cone') faceIds.push(...this.emitConePatches(f));
      else if (f.kind === 'torus') faceIds.push(...this.emitTorusPatches(f));
      else if (f.kind === 'quad') faceIds.push(...this.emitQuadFace(f));
    }
    if (faceIds.length === 0) return null;
    const shell = this.alloc(`CLOSED_SHELL('',(${faceIds.map((id) => `#${id}`).join(',')}))`);
    return this.alloc(`MANIFOLD_SOLID_BREP('${sanitizeAscii(body.name)}',#${shell})`);
  }

  buildAssembly(ir: CadAssemblyIR, filename: string): string {
    const appCtx = this.alloc(`APPLICATION_CONTEXT('automotive design')`);
    this.alloc(
      `APPLICATION_PROTOCOL_DEFINITION('international standard','automotive_design',2000,#${appCtx})`
    );
    const prodCtx = this.alloc(`PRODUCT_CONTEXT('',#${appCtx},'mechanical')`);
    const defCtx = this.alloc(`PRODUCT_DEFINITION_CONTEXT('part definition',#${appCtx},'design')`);

    // Geometric unit context (exact mm or converted inch)
    let lenUnitId: number;
    if (ir.unit === 'in') {
      const mmUnit = this.alloc(`(LENGTH_UNIT()NAMED_UNIT(*)SI_UNIT(.MILLI.,.METRE.))`);
      const dimExp = this.alloc(`DIMENSIONAL_EXPONENTS(1.,0.,0.,0.,0.,0.,0.)`);
      const convFactor = this.alloc(`LENGTH_MEASURE_WITH_UNIT(LENGTH_MEASURE(25.4),#${mmUnit})`);
      lenUnitId = this.alloc(
        `(CONVERSION_BASED_UNIT('INCH',#${convFactor})LENGTH_UNIT()NAMED_UNIT(#${dimExp}))`
      );
    } else {
      lenUnitId = this.alloc(`(LENGTH_UNIT()NAMED_UNIT(*)SI_UNIT(.MILLI.,.METRE.))`);
    }
    const angUnit = this.alloc(`(NAMED_UNIT(*)PLANE_ANGLE_UNIT()SI_UNIT($,.RADIAN.))`);
    const solidAngUnit = this.alloc(`(NAMED_UNIT(*)SI_UNIT($,.STERADIAN.)SOLID_ANGLE_UNIT())`);
    const uncertainty = this.alloc(
      `UNCERTAINTY_MEASURE_WITH_UNIT(LENGTH_MEASURE(1.E-05),#${lenUnitId},'distance_accuracy_value','confusion accuracy')`
    );
    const geomCtx = this.alloc(
      `(GEOMETRIC_REPRESENTATION_CONTEXT(3)GLOBAL_UNCERTAINTY_ASSIGNED_CONTEXT((#${uncertainty}))GLOBAL_UNIT_ASSIGNED_CONTEXT((#${lenUnitId},#${angUnit},#${solidAngUnit}))REPRESENTATION_CONTEXT('Context #1','3D Context with UNIT and UNCERTAINTY'))`
    );

    const worldAx = this.axis2Placement3D(
      { x: 0, y: 0, z: 0 },
      { x: 0, y: 0, z: 1 },
      { x: 1, y: 0, z: 0 },
      'WorldOrigin'
    );

    const isMultiPart = ir.bodies.length > 1;

    if (!isMultiPart) {
      const body = ir.bodies[0];
      const solidId = body ? this.buildBody(body) : null;
      const partName = sanitizeAscii(body?.name || ir.title);
      const prod = this.alloc(`PRODUCT('${partName}','${partName}','',(#${prodCtx}))`);
      const pdf = this.alloc(`PRODUCT_DEFINITION_FORMATION('','',#${prod})`);
      const pd = this.alloc(`PRODUCT_DEFINITION('design','',#${pdf},#${defCtx})`);
      const pds = this.alloc(`PRODUCT_DEFINITION_SHAPE('','',#${pd})`);
      const items = solidId !== null ? `#${worldAx},#${solidId}` : `#${worldAx}`;
      const shapeRep = this.alloc(
        `ADVANCED_BREP_SHAPE_REPRESENTATION('${partName}',(${items}),#${geomCtx})`
      );
      this.alloc(`SHAPE_DEFINITION_REPRESENTATION(#${pds},#${shapeRep})`);
      this.alloc(`PRODUCT_RELATED_PRODUCT_CATEGORY('part',$,(#${prod}))`);
    } else {
      // Multi-part AP214 assembly with NEXT_ASSEMBLY_USAGE_OCCURRENCE
      const asmName = sanitizeAscii(ir.title);
      const asmProd = this.alloc(`PRODUCT('${asmName}','${asmName}','',(#${prodCtx}))`);
      const asmPdf = this.alloc(`PRODUCT_DEFINITION_FORMATION('','',#${asmProd})`);
      const asmPd = this.alloc(`PRODUCT_DEFINITION('design','',#${asmPdf},#${defCtx})`);
      const asmPds = this.alloc(`PRODUCT_DEFINITION_SHAPE('','',#${asmPd})`);
      const asmRep = this.alloc(`SHAPE_REPRESENTATION('${asmName}',(#${worldAx}),#${geomCtx})`);
      this.alloc(`SHAPE_DEFINITION_REPRESENTATION(#${asmPds},#${asmRep})`);

      const allProds: number[] = [asmProd];

      for (let i = 0; i < ir.bodies.length; i++) {
        const body = ir.bodies[i];
        const solidId = this.buildBody(body);
        if (solidId === null) continue;

        const partName = sanitizeAscii(body.name || `Part_${i + 1}`);
        const pProd = this.alloc(`PRODUCT('${partName}','${partName}','',(#${prodCtx}))`);
        const pPdf = this.alloc(`PRODUCT_DEFINITION_FORMATION('','',#${pProd})`);
        const pPd = this.alloc(`PRODUCT_DEFINITION('design','',#${pPdf},#${defCtx})`);
        const pPds = this.alloc(`PRODUCT_DEFINITION_SHAPE('','',#${pPd})`);
        const partAx = this.axis2Placement3D(
          { x: 0, y: 0, z: 0 },
          { x: 0, y: 0, z: 1 },
          { x: 1, y: 0, z: 0 },
          `${partName}_Origin`
        );
        const pRep = this.alloc(
          `ADVANCED_BREP_SHAPE_REPRESENTATION('${partName}',(#${partAx},#${solidId}),#${geomCtx})`
        );
        this.alloc(`SHAPE_DEFINITION_REPRESENTATION(#${pPds},#${pRep})`);

        const nauo = this.alloc(
          `NEXT_ASSEMBLY_USAGE_OCCURRENCE('NAUO_${i + 1}','${partName}','',#${asmPd},#${pPd},$)`
        );
        const nauoPds = this.alloc(`PRODUCT_DEFINITION_SHAPE('','',#${nauo})`);
        const itemTrans = this.alloc(
          `ITEM_DEFINED_TRANSFORMATION('','',#${worldAx},#${partAx})`
        );
        const repRel = this.alloc(
          `(REPRESENTATION_RELATIONSHIP('','',#${pRep},#${asmRep})REPRESENTATION_RELATIONSHIP_WITH_TRANSFORMATION(#${itemTrans})SHAPE_REPRESENTATION_RELATIONSHIP())`
        );
        this.alloc(`CONTEXT_DEPENDENT_SHAPE_REPRESENTATION(#${repRel},#${nauoPds})`);
        allProds.push(pProd);
      }

      this.alloc(
        `PRODUCT_RELATED_PRODUCT_CATEGORY('part',$,(${allProds.map((id) => `#${id}`).join(',')}))`
      );
    }

    const isoDate = new Date().toISOString().slice(0, 19);
    const safeFile = sanitizeAscii(filename);
    const header = [
      'ISO-10303-21;',
      'HEADER;',
      `FILE_DESCRIPTION(('FormMet Native 3D CAD Solid Export - ${sanitizeAscii(ir.title)}'),'2;1');`,
      `FILE_NAME('${safeFile}','${isoDate}',('FormMet User'),('FormMet Fabrication Engineering Suite'),'FormMet Native STEP AP214 Kernel','FormMet','');`,
      "FILE_SCHEMA(('AUTOMOTIVE_DESIGN { 1 0 10303 214 1 1 1 1 }'));",
      'ENDSEC;',
      'DATA;',
    ];

    return [...header, ...this.lines, 'ENDSEC;', 'END-ISO-10303-21;', ''].join('\n');
  }
}

// ============================================================================
// PART 2: IGES 5.3 (ANSI/USPRO/IPO-100) STRICT 80-COLUMN WRITER
// ============================================================================

function igesHollerith(str: string): string {
  const s = sanitizeAscii(str);
  return `${s.length}H${s}`;
}

function fmtIgesNum(n: number): string {
  if (!Number.isFinite(n) || Math.abs(n) < 1e-9) return '0.0';
  const s = n.toFixed(6).replace(/0+$/, '');
  return s.endsWith('.') ? `${s}0` : s;
}

function padRight(str: string, width: number): string {
  if (str.length >= width) return str.slice(0, width);
  return str + ' '.repeat(width - str.length);
}

function padLeft(str: string, width: number): string {
  if (str.length >= width) return str.slice(-width);
  return ' '.repeat(width - str.length) + str;
}

function formatIgesRecord(payload72: string, sectionChar: 'S' | 'G' | 'D' | 'P' | 'T', seq: number): string {
  return `${padRight(payload72, 72)}${sectionChar}${padLeft(String(seq), 7)}`;
}

class Iges53Writer {
  private deLines: string[] = [];
  private pdLines: string[] = [];
  private maxCoord = 1.0;

  private trackPoint(p: Vec3) {
    this.maxCoord = Math.max(this.maxCoord, Math.abs(p.x), Math.abs(p.y), Math.abs(p.z));
  }

  private addEntity(
    entityType: number,
    params: string[],
    opts: {
      level?: number;
      color?: number;
      form?: number;
      label?: string;
      transformDe?: number;
      subordinate?: 'independent' | 'physical';
      useFlag?: number;
    } = {}
  ): number {
    const deNum = this.deLines.length + 1; // 1-indexed odd DE pointer
    const pdStart = this.pdLines.length + 1;

    // Serialize parameter tokens into 64-char max parameter lines
    const tokens = [String(entityType), ...params];
    const chunks: string[] = [];
    let cur = '';
    for (let i = 0; i < tokens.length; i++) {
      const sep = i === tokens.length - 1 ? ';' : ',';
      const piece = tokens[i] + sep;
      if (cur.length > 0 && cur.length + piece.length > 64) {
        chunks.push(cur);
        cur = piece;
      } else {
        cur += piece;
      }
    }
    if (cur.length > 0) chunks.push(cur);

    for (const chunk of chunks) {
      const pdSeq = this.pdLines.length + 1;
      const payload = `${padRight(chunk, 64)} ${padLeft(String(deNum), 7)}`;
      this.pdLines.push(formatIgesRecord(payload, 'P', pdSeq));
    }

    const paramLineCount = chunks.length;
    const statusSub = opts.subordinate === 'physical' ? '01' : '00';
    const statusUse = padLeft(String(opts.useFlag ?? 0), 2).replace(/ /g, '0');
    const statusStr = `00${statusSub}${statusUse}00`; // 8-char status
    const labelStr = sanitizeAscii(opts.label ?? '').slice(0, 8);

    // Directory Entry Line 1 (9 fields of 8 chars = 72 chars)
    const d1 =
      padLeft(String(entityType), 8) +
      padLeft(String(pdStart), 8) +
      padLeft('0', 8) + // structure
      padLeft('1', 8) + // line font (1 = solid)
      padLeft(String(opts.level ?? 1), 8) +
      padLeft('0', 8) + // view
      padLeft(String(opts.transformDe ?? 0), 8) +
      padLeft('0', 8) + // label display
      padLeft(statusStr, 8);

    // Directory Entry Line 2 (9 fields of 8 chars = 72 chars)
    const d2 =
      padLeft(String(entityType), 8) +
      padLeft('0', 8) + // line weight
      padLeft(String(opts.color ?? 0), 8) +
      padLeft(String(paramLineCount), 8) +
      padLeft(String(opts.form ?? 0), 8) +
      padLeft('', 8) + // reserved
      padLeft('', 8) + // reserved
      padRight(labelStr, 8) +
      padLeft('0', 8); // entity subscript

    this.deLines.push(formatIgesRecord(d1, 'D', deNum));
    this.deLines.push(formatIgesRecord(d2, 'D', deNum + 1));
    return deNum;
  }

  /** Type 110: 3D Line */
  addLine(
    a: Vec3,
    b: Vec3,
    level: number,
    color: number,
    label: string,
    subordinate: 'independent' | 'physical' = 'independent'
  ): number {
    this.trackPoint(a);
    this.trackPoint(b);
    return this.addEntity(
      110,
      [
        fmtIgesNum(a.x),
        fmtIgesNum(a.y),
        fmtIgesNum(a.z),
        fmtIgesNum(b.x),
        fmtIgesNum(b.y),
        fmtIgesNum(b.z),
      ],
      { level, color, label, subordinate }
    );
  }

  /** Type 124: Transformation Matrix (local X, Y, Z basis + origin) */
  addTransform(origin: Vec3, xAxis: Vec3, yAxis: Vec3, zAxis: Vec3): number {
    this.trackPoint(origin);
    return this.addEntity(
      124,
      [
        fmtIgesNum(xAxis.x),
        fmtIgesNum(yAxis.x),
        fmtIgesNum(zAxis.x),
        fmtIgesNum(origin.x),
        fmtIgesNum(xAxis.y),
        fmtIgesNum(yAxis.y),
        fmtIgesNum(zAxis.y),
        fmtIgesNum(origin.y),
        fmtIgesNum(xAxis.z),
        fmtIgesNum(yAxis.z),
        fmtIgesNum(zAxis.z),
        fmtIgesNum(origin.z),
      ],
      { subordinate: 'physical' }
    );
  }

  /** Type 100: Circular Arc in local XY plane (at z=0) */
  addCircle2D(
    cx: number,
    cy: number,
    radius: number,
    startAng: number,
    endAng: number,
    level: number,
    color: number,
    label: string,
    transformDe = 0,
    subordinate: 'independent' | 'physical' = 'physical'
  ): number {
    const sx = cx + radius * Math.cos(startAng);
    const sy = cy + radius * Math.sin(startAng);
    const ex = cx + radius * Math.cos(endAng);
    const ey = cy + radius * Math.sin(endAng);
    return this.addEntity(
      100,
      [
        '0.0', // ZT displacement
        fmtIgesNum(cx),
        fmtIgesNum(cy),
        fmtIgesNum(sx),
        fmtIgesNum(sy),
        fmtIgesNum(ex),
        fmtIgesNum(ey),
      ],
      { level, color, label, transformDe, subordinate }
    );
  }

  /** Type 102: Composite Curve */
  addCompositeCurve(
    entityDePtrs: number[],
    level: number,
    color: number,
    label: string,
    subordinate: 'independent' | 'physical' = 'physical'
  ): number {
    return this.addEntity(
      102,
      [String(entityDePtrs.length), ...entityDePtrs.map(String)],
      { level, color, label, subordinate }
    );
  }

  /** Type 128: Rational B-Spline Surface (NURBS) */
  addNurbsSurface(opts: {
    k1: number; // upper index of U control points (nU - 1)
    k2: number; // upper index of V control points (nV - 1)
    m1: number; // degree in U
    m2: number; // degree in V
    knotsU: number[];
    knotsV: number[];
    weights: number[]; // (k1+1)*(k2+1), U varies fastest
    poles: Vec3[]; // (k1+1)*(k2+1), U varies fastest
    u0: number;
    u1: number;
    v0: number;
    v1: number;
    closedU?: boolean;
    closedV?: boolean;
    polynomial?: boolean;
    level: number;
    color: number;
    label: string;
    subordinate?: 'independent' | 'physical';
  }): number {
    for (const p of opts.poles) this.trackPoint(p);
    const params: string[] = [
      String(opts.k1),
      String(opts.k2),
      String(opts.m1),
      String(opts.m2),
      opts.closedU ? '1' : '0',
      opts.closedV ? '1' : '0',
      opts.polynomial ? '1' : '0',
      '0', // periodic U
      '0', // periodic V
      ...opts.knotsU.map(fmtIgesNum),
      ...opts.knotsV.map(fmtIgesNum),
      ...opts.weights.map(fmtIgesNum),
    ];
    for (const p of opts.poles) {
      params.push(fmtIgesNum(p.x), fmtIgesNum(p.y), fmtIgesNum(p.z));
    }
    params.push(
      fmtIgesNum(opts.u0),
      fmtIgesNum(opts.u1),
      fmtIgesNum(opts.v0),
      fmtIgesNum(opts.v1)
    );
    return this.addEntity(128, params, {
      level: opts.level,
      color: opts.color,
      label: opts.label,
      subordinate: opts.subordinate ?? 'independent',
    });
  }

  /** Bilinear quad/triangle Type 128 surface */
  addQuadSurface(
    p00: Vec3,
    p10: Vec3,
    p11: Vec3,
    p01: Vec3,
    level: number,
    color: number,
    label: string,
    subordinate: 'independent' | 'physical' = 'independent'
  ): number {
    return this.addNurbsSurface({
      k1: 1,
      k2: 1,
      m1: 1,
      m2: 1,
      knotsU: [0, 0, 1, 1],
      knotsV: [0, 0, 1, 1],
      weights: [1, 1, 1, 1],
      poles: [p00, p10, p01, p11],
      u0: 0,
      u1: 1,
      v0: 0,
      v1: 1,
      polynomial: true,
      level,
      color,
      label,
      subordinate,
    });
  }

  /**
   * Exact rational quadratic NURBS cylinder (9x2 poles for full circle, or 3x2 / 5x2 for arc).
   * Parameterization: u in [0,1] around circumference, v in [0,1] along length.
   */
  addExactNurbsCylinder(spec: CylinderPatchSpec, level: number, color: number, label: string) {
    if (spec.length < 1e-6 || spec.radius < 1e-6) return;
    const basis = computeOrthonormalBasis(spec.axis, spec.refX);
    const a0 = spec.startAngle ?? 0;
    const a1 = spec.endAngle ?? Math.PI * 2;
    const { pts2D, weights1D, knots1D } = buildNurbsArc2D(spec.radius, a0, a1);
    const nU = pts2D.length;

    const poles: Vec3[] = [];
    const weights: number[] = [];
    const vSteps = spec.outward ? [0, spec.length] : [spec.length, 0];
    for (const vDistVal of vSteps) {
      for (let i = 0; i < nU; i++) {
        const c = pts2D[i];
        poles.push(
          vAdd(
            spec.origin,
            vAdd(
              vScale(basis.x, c.x),
              vAdd(vScale(basis.y, c.y), vScale(basis.z, vDistVal))
            )
          )
        );
        weights.push(weights1D[i]);
      }
    }

    this.addNurbsSurface({
      k1: nU - 1,
      k2: 1,
      m1: 2,
      m2: 1,
      knotsU: knots1D,
      knotsV: [0, 0, 1, 1],
      weights,
      poles,
      u0: 0,
      u1: 1,
      v0: 0,
      v1: 1,
      closedU: Math.abs(a1 - a0 - Math.PI * 2) < 1e-4,
      polynomial: false,
      level,
      color,
      label,
    });
  }

  /**
   * Exact rational quadratic x linear NURBS conical frustum or partial cone shell.
   * Parameterization: u in [0,1] around arc, v in [0,1] from bottom to top.
   */
  addExactNurbsCone(spec: ConePatchSpec, level: number, color: number, label: string) {
    if (spec.length < 1e-6) return;
    const basis = computeOrthonormalBasis(spec.axis, spec.refX);
    const a0 = spec.startAngle ?? 0;
    const a1 = spec.endAngle ?? Math.PI * 2;
    const unitArc = buildNurbsArc2D(1.0, a0, a1);
    const nU = unitArc.pts2D.length;

    const poles: Vec3[] = [];
    const weights: number[] = [];
    const vPairs: Array<[number, number]> = spec.outward
      ? [
          [0, spec.radiusBottom],
          [spec.length, spec.radiusTop],
        ]
      : [
          [spec.length, spec.radiusTop],
          [0, spec.radiusBottom],
        ];

    for (const [zDist, rVal] of vPairs) {
      for (let i = 0; i < nU; i++) {
        const c = unitArc.pts2D[i];
        poles.push(
          vAdd(
            spec.origin,
            vAdd(
              vScale(basis.x, c.x * rVal),
              vAdd(vScale(basis.y, c.y * rVal), vScale(basis.z, zDist))
            )
          )
        );
        weights.push(unitArc.weights1D[i]);
      }
    }

    this.addNurbsSurface({
      k1: nU - 1,
      k2: 1,
      m1: 2,
      m2: 1,
      knotsU: unitArc.knots1D,
      knotsV: [0, 0, 1, 1],
      weights,
      poles,
      u0: 0,
      u1: 1,
      v0: 0,
      v1: 1,
      closedU: Math.abs(a1 - a0 - Math.PI * 2) < 1e-4,
      polynomial: false,
      level,
      color,
      label,
    });
  }

  /**
   * Exact rational quadratic x linear NURBS planar annular sector (zero trimming ambiguity).
   */
  addExactNurbsAnnularSector(
    spec: AnnularSectorPlaneSpec,
    level: number,
    color: number,
    label: string
  ) {
    const span = spec.endAngle - spec.startAngle;
    if (span <= 1e-5 || spec.outerRadius <= spec.innerRadius + 1e-5) return;
    if (span >= Math.PI * 2 - 1e-4) {
      this.addAnnularPlanarFace(
        {
          kind: 'annular-plane',
          center: spec.center,
          normal: spec.normal,
          refX: spec.refX,
          outerRadius: spec.outerRadius,
          innerRadius: spec.innerRadius,
        },
        level,
        color,
        label
      );
      return;
    }

    const basis = computeOrthonormalBasis(spec.normal, spec.refX);
    const unitArc = buildNurbsArc2D(1.0, spec.startAngle, spec.endAngle);
    const nU = unitArc.pts2D.length;

    const poles: Vec3[] = [];
    const weights: number[] = [];
    // Order [outer, inner] so dS/du x dS/dv = tangent x (-radial) = +normal
    for (const rVal of [spec.outerRadius, spec.innerRadius]) {
      for (let i = 0; i < nU; i++) {
        const c = unitArc.pts2D[i];
        poles.push(
          vAdd(
            spec.center,
            vAdd(vScale(basis.x, c.x * rVal), vScale(basis.y, c.y * rVal))
          )
        );
        weights.push(unitArc.weights1D[i]);
      }
    }

    this.addNurbsSurface({
      k1: nU - 1,
      k2: 1,
      m1: 2,
      m2: 1,
      knotsU: unitArc.knots1D,
      knotsV: [0, 0, 1, 1],
      weights,
      poles,
      u0: 0,
      u1: 1,
      v0: 0,
      v1: 1,
      closedU: false,
      polynomial: false,
      level,
      color,
      label,
    });
  }

  /** Exact rational quadratic x quadratic NURBS torus patch */
  addExactNurbsTorus(spec: TorusPatchSpec, level: number, color: number, label: string) {
    if (
      spec.sweepAngleRad < 1e-5 ||
      spec.majorRadius <= spec.minorRadius + 1e-5 ||
      spec.minorRadius < 1e-6
    ) {
      return;
    }
    const basis = computeOrthonormalBasis(spec.axis, spec.refX);
    // U = major bend sweep [0, sweepAngleRad], V = minor full circle [0, 2*PI]
    const major = buildNurbsArc2D(1.0, 0, spec.sweepAngleRad);
    const minor = buildNurbsArc2D(spec.minorRadius, 0, Math.PI * 2);
    const nU = major.pts2D.length;
    const nV = minor.pts2D.length;

    const poles: Vec3[] = [];
    const weights: number[] = [];
    for (let j = 0; j < nV; j++) {
      const mj = spec.outward ? j : nV - 1 - j;
      const rOff = spec.majorRadius + minor.pts2D[mj].x;
      const zOff = minor.pts2D[mj].y;
      const wV = minor.weights1D[mj];
      for (let i = 0; i < nU; i++) {
        const ux = major.pts2D[i].x;
        const uy = major.pts2D[i].y;
        const wU = major.weights1D[i];
        // For rational tensor product: radial pole = (R + r*cosV) * majorPole2D, z pole = r*sinV * w_u (no, standard projective: point = center + rOff*(ux*X + uy*Y) + zOff*Z with weight wU*wV!)
        // Check: at corner control point where wU = cos(dTheta/2), ux = cos(mid)/wU so wU*ux = cos(mid).
        // Projectively, X_hom = wU*wV * (center + rOff*(ux*X + uy*Y) + zOff*Z).
        // Dividing by sum(wU*wV) yields center + (sum wV*rOff / sum wV) * (sum wU*(ux*X+uy*Y) / sum wU) + (sum wV*zOff / sum wV)*Z!
        // Because major.pts2D is already the exact unit-circle NURBS curve, its linear combination with rOff & zOff IS the exact torus!
        const pt = vAdd(
          spec.center,
          vAdd(
            vScale(basis.x, rOff * ux),
            vAdd(vScale(basis.y, rOff * uy), vScale(basis.z, zOff))
          )
        );
        poles.push(pt);
        weights.push(wU * wV);
      }
    }

    this.addNurbsSurface({
      k1: nU - 1,
      k2: nV - 1,
      m1: 2,
      m2: 2,
      knotsU: major.knots1D,
      knotsV: minor.knots1D,
      weights,
      poles,
      u0: 0,
      u1: 1,
      v0: 0,
      v1: 1,
      closedV: true,
      polynomial: false,
      level,
      color,
      label,
    });
  }

  /**
   * Type 144 Trimmed Parametric Surface on a Type 128 Plane with outer polygon & optional circular inner holes!
   */
  addTrimmedPlanarFace(spec: PlanarFaceSpec, level: number, color: number, label: string) {
    if (spec.outerLoop2D.length < 3) return;
    const basis = computeOrthonormalBasis(spec.normal, spec.refX);
    let minU = Infinity;
    let maxU = -Infinity;
    let minV = Infinity;
    let maxV = -Infinity;
    for (const p of spec.outerLoop2D) {
      if (p.x < minU) minU = p.x;
      if (p.x > maxU) maxU = p.x;
      if (p.y < minV) minV = p.y;
      if (p.y > maxV) maxV = p.y;
    }
    const pad = Math.max(1e-2, Math.max(maxU - minU, maxV - minV) * 0.05);
    const u0 = minU - pad;
    const u1 = maxU + pad;
    const v0 = minV - pad;
    const v1 = maxV + pad;

    const to3D = (u: number, v: number): Vec3 =>
      vAdd(spec.origin, vAdd(vScale(basis.x, u), vScale(basis.y, v)));

    // Base untrimmed Type 128 plane covering [u0, u1] x [v0, v1] with direct UV coordinates (knots = [u0,u0,u1,u1])
    const baseSurfDe = this.addNurbsSurface({
      k1: 1,
      k2: 1,
      m1: 1,
      m2: 1,
      knotsU: [u0, u0, u1, u1],
      knotsV: [v0, v0, v1, v1],
      weights: [1, 1, 1, 1],
      poles: [to3D(u0, v0), to3D(u1, v0), to3D(u0, v1), to3D(u1, v1)],
      u0,
      u1,
      v0,
      v1,
      polynomial: true,
      level,
      color,
      label,
      subordinate: 'physical',
    });

    // Outer boundary curve in UV space (Type 102 of Type 110 lines) & 3D model space
    const outerUvSegs: number[] = [];
    const outer3dSegs: number[] = [];
    for (let i = 0; i < spec.outerLoop2D.length; i++) {
      const a = spec.outerLoop2D[i];
      const b = spec.outerLoop2D[(i + 1) % spec.outerLoop2D.length];
      if (Math.hypot(b.x - a.x, b.y - a.y) < 1e-5) continue;
      outerUvSegs.push(
        this.addLine(
          { x: a.x, y: a.y, z: 0 },
          { x: b.x, y: b.y, z: 0 },
          level,
          color,
          '',
          'physical'
        )
      );
      outer3dSegs.push(this.addLine(to3D(a.x, a.y), to3D(b.x, b.y), level, color, '', 'physical'));
    }
    if (outerUvSegs.length < 3) return;
    const outerUvComp = this.addCompositeCurve(outerUvSegs, level, color, '', 'physical');
    const outer3dComp = this.addCompositeCurve(outer3dSegs, level, color, '', 'physical');

    // Type 142: Curve on Parametric Surface (CRTN=0 unspecified, SPTR=baseSurfDe, BPTR=UV curve, CPTR=3D curve, PREF=1 UV preferred)
    const outerLoop142 = this.addEntity(
      142,
      ['0', String(baseSurfDe), String(outerUvComp), String(outer3dComp), '1'],
      { level, color, subordinate: 'physical' }
    );

    const innerLoop142s: number[] = [];
    if (spec.innerCircles2D && spec.innerCircles2D.length > 0) {
      const xformDe = this.addTransform(spec.origin, basis.x, basis.y, basis.z);
      for (const h of spec.innerCircles2D) {
        if (h.radius <= 1e-5) continue;
        // Full 360-deg circle in UV space (z=0) and in 3D space (via xformDe)
        const uvCirc = this.addCircle2D(h.cx, h.cy, h.radius, 0, 0, level, color, '', 0, 'physical');
        const m3dCirc = this.addCircle2D(
          h.cx,
          h.cy,
          h.radius,
          0,
          0,
          level,
          color,
          '',
          xformDe,
          'physical'
        );
        innerLoop142s.push(
          this.addEntity(
            142,
            ['0', String(baseSurfDe), String(uvCirc), String(m3dCirc), '1'],
            { level, color, subordinate: 'physical' }
          )
        );
      }
    }

    // Type 144: Trimmed Parametric Surface
    this.addEntity(
      144,
      [
        String(baseSurfDe),
        '1', // N1 = 1 (outer boundary is specified explicitly)
        String(innerLoop142s.length), // N2 = count of inner hole loops
        String(outerLoop142),
        ...innerLoop142s.map(String),
      ],
      { level, color, label, subordinate: 'independent' }
    );
  }

  /** Annular end cap as Type 144 trimmed surface on a Type 128 plane */
  addAnnularPlanarFace(spec: AnnularPlaneSpec, level: number, color: number, label: string) {
    if (spec.outerRadius <= 1e-5) return;
    const basis = computeOrthonormalBasis(spec.normal, spec.refX);
    const pad = spec.outerRadius * 1.1;
    const to3D = (u: number, v: number): Vec3 =>
      vAdd(spec.center, vAdd(vScale(basis.x, u), vScale(basis.y, v)));

    const baseSurfDe = this.addNurbsSurface({
      k1: 1,
      k2: 1,
      m1: 1,
      m2: 1,
      knotsU: [-pad, -pad, pad, pad],
      knotsV: [-pad, -pad, pad, pad],
      weights: [1, 1, 1, 1],
      poles: [to3D(-pad, -pad), to3D(pad, -pad), to3D(-pad, pad), to3D(pad, pad)],
      u0: -pad,
      u1: pad,
      v0: -pad,
      v1: pad,
      polynomial: true,
      level,
      color,
      label,
      subordinate: 'physical',
    });

    const xformDe = this.addTransform(spec.center, basis.x, basis.y, basis.z);
    const outerUv = this.addCircle2D(0, 0, spec.outerRadius, 0, 0, level, color, '', 0, 'physical');
    const outer3d = this.addCircle2D(
      0,
      0,
      spec.outerRadius,
      0,
      0,
      level,
      color,
      '',
      xformDe,
      'physical'
    );
    const outer142 = this.addEntity(
      142,
      ['0', String(baseSurfDe), String(outerUv), String(outer3d), '1'],
      { level, color, subordinate: 'physical' }
    );

    const inner142s: number[] = [];
    if (spec.innerRadius > 1e-5 && spec.innerRadius < spec.outerRadius - 1e-5) {
      const innerUv = this.addCircle2D(0, 0, spec.innerRadius, 0, 0, level, color, '', 0, 'physical');
      const inner3d = this.addCircle2D(
        0,
        0,
        spec.innerRadius,
        0,
        0,
        level,
        color,
        '',
        xformDe,
        'physical'
      );
      inner142s.push(
        this.addEntity(
          142,
          ['0', String(baseSurfDe), String(innerUv), String(inner3d), '1'],
          { level, color, subordinate: 'physical' }
        )
      );
    }

    this.addEntity(
      144,
      [String(baseSurfDe), '1', String(inner142s.length), String(outer142), ...inner142s.map(String)],
      { level, color, label, subordinate: 'independent' }
    );
  }

  buildAssembly(ir: CadAssemblyIR, filename: string): string {
    for (const body of ir.bodies) {
      const lbl = sanitizeAscii(body.name).replace(/\s+/g, '_').slice(0, 8) || 'PART';
      for (const f of body.faces) {
        if (f.kind === 'plane') {
          this.addTrimmedPlanarFace(f, body.level, body.colorIndex, lbl);
        } else if (f.kind === 'annular-plane') {
          this.addAnnularPlanarFace(f, body.level, body.colorIndex, lbl);
        } else if (f.kind === 'annular-sector') {
          this.addExactNurbsAnnularSector(f, body.level, body.colorIndex, lbl);
        } else if (f.kind === 'cylinder') {
          this.addExactNurbsCylinder(f, body.level, body.colorIndex, lbl);
        } else if (f.kind === 'cone') {
          this.addExactNurbsCone(f, body.level, body.colorIndex, lbl);
        } else if (f.kind === 'torus') {
          this.addExactNurbsTorus(f, body.level, body.colorIndex, lbl);
        } else if (f.kind === 'quad') {
          this.addQuadSurface(f.p0, f.p1, f.p2, f.p3, body.level, body.colorIndex, lbl);
        }
      }
    }

    // Optional 3D centerlines on dedicated IGES level
    for (const cl of ir.centerlines) {
      const lbl = sanitizeAscii(cl.name).replace(/\s+/g, '_').slice(0, 8) || 'CL';
      for (let i = 0; i < cl.points.length - 1; i++) {
        if (vDist(cl.points[i], cl.points[i + 1]) > 1e-5) {
          this.addLine(cl.points[i], cl.points[i + 1], cl.level, 5, lbl, 'independent');
        }
      }
    }

    // Start Section (S)
    const startLines = [
      formatIgesRecord(`FormMet Native IGES 5.3 3D CAD Export: ${sanitizeAscii(ir.title)}`, 'S', 1),
      formatIgesRecord(
        `Units: ${ir.unit === 'in' ? 'Inches' : 'Millimeters'} | Bodies: ${ir.bodies.length} | Exact NURBS & Trimmed B-Rep`,
        'S',
        2
      ),
    ];

    // Global Section (G) — 26 fields per IGES 5.3
    const now = new Date();
    const pad2 = (n: number) => String(n).padStart(2, '0');
    const stamp = `${now.getFullYear()}${pad2(now.getMonth() + 1)}${pad2(now.getDate())}.${pad2(now.getHours())}${pad2(now.getMinutes())}${pad2(now.getSeconds())}`;
    const unitFlag = ir.unit === 'in' ? '1' : '2';
    const unitStr = ir.unit === 'in' ? 'IN' : 'MM';

    const globalFields = [
      '1H,', // 1: parameter delimiter
      '1H;', // 2: record delimiter
      igesHollerith(ir.title), // 3: product ID from sender
      igesHollerith(filename), // 4: file name
      igesHollerith('FormMet Native IGES 5.3 Kernel'), // 5: native system ID
      igesHollerith('FormMet Fabrication Suite'), // 6: preprocessor version
      '32', // 7: integer bits
      '38', // 8: single precision max power of 10
      '6', // 9: single precision sig digits
      '308', // 10: double precision max power of 10
      '15', // 11: double precision sig digits
      igesHollerith(ir.title), // 12: product ID for receiver
      '1.0', // 13: model space scale
      unitFlag, // 14: units flag (1=IN, 2=MM)
      igesHollerith(unitStr), // 15: units name
      '1', // 16: max line weight gradations
      '0.5', // 17: width of max line weight
      igesHollerith(stamp), // 18: file generation timestamp
      '0.0001', // 19: minimum user-intended resolution
      fmtIgesNum(this.maxCoord), // 20: approximate max coordinate value
      igesHollerith('FormMet User'), // 21: author
      igesHollerith('FormMet Fabrication Engineering Suite'), // 22: author's organization
      '11', // 23: IGES version (11 = IGES 5.3)
      '0', // 24: drafting standard (0 = none)
      igesHollerith(stamp), // 25: last modified date
      igesHollerith(''), // 26: application protocol
    ];

    const globalLines: string[] = [];
    let gCur = '';
    for (let i = 0; i < globalFields.length; i++) {
      const sep = i === globalFields.length - 1 ? ';' : ',';
      const piece = globalFields[i] + sep;
      if (gCur.length > 0 && gCur.length + piece.length > 72) {
        globalLines.push(formatIgesRecord(gCur, 'G', globalLines.length + 1));
        gCur = piece;
      } else {
        gCur += piece;
      }
    }
    if (gCur.length > 0) {
      globalLines.push(formatIgesRecord(gCur, 'G', globalLines.length + 1));
    }

    // Terminate Section (T)
    const termPayload =
      `S${padLeft(String(startLines.length), 7)}` +
      `G${padLeft(String(globalLines.length), 7)}` +
      `D${padLeft(String(this.deLines.length), 7)}` +
      `P${padLeft(String(this.pdLines.length), 7)}`;
    const termLine = formatIgesRecord(termPayload, 'T', 1);

    return [...startLines, ...globalLines, ...this.deLines, ...this.pdLines, termLine, ''].join(
      '\n'
    );
  }
}

/**
 * Construct an exact rational quadratic NURBS circular arc in 2D of radius `r`
 * from `startAng` to `endAng` (subdivided into spans <= 90 degrees).
 */
function buildNurbsArc2D(
  r: number,
  startAng: number,
  endAng: number
): { pts2D: Vec2[]; weights1D: number[]; knots1D: number[] } {
  const sweep = endAng - startAng;
  const numSegs = Math.max(1, Math.ceil(Math.abs(sweep) / (Math.PI * 0.5 + 1e-6)));
  const dTheta = sweep / numSegs;
  const wMid = Math.cos(dTheta * 0.5);

  const pts2D: Vec2[] = [];
  const weights1D: number[] = [];

  for (let i = 0; i < numSegs; i++) {
    const a0 = startAng + i * dTheta;
    const a1 = a0 + dTheta;
    const aMid = a0 + dTheta * 0.5;
    if (i === 0) {
      pts2D.push({ x: r * Math.cos(a0), y: r * Math.sin(a0) });
      weights1D.push(1.0);
    }
    const rCorner = r / Math.max(1e-6, wMid);
    pts2D.push({ x: rCorner * Math.cos(aMid), y: rCorner * Math.sin(aMid) });
    weights1D.push(wMid);
    pts2D.push({ x: r * Math.cos(a1), y: r * Math.sin(a1) });
    weights1D.push(1.0);
  }

  // Clamped quadratic knot vector on [0, 1]
  const knots1D: number[] = [0, 0, 0];
  for (let i = 1; i < numSegs; i++) {
    const kv = i / numSegs;
    knots1D.push(kv, kv);
  }
  knots1D.push(1, 1, 1);

  return { pts2D, weights1D, knots1D };
}

// ============================================================================
// PART 3: ANALYTICAL 3D SOLID BUILDERS
// ============================================================================

/** Build a watertight extruded 2D polygon solid (with optional circular through-holes) along Z=[z0, z1] */
function buildExtrudedPolygonFaces(
  outlineCCW: Vec2[],
  holes: PlanarHoleSpec[],
  z0: number,
  z1: number
): SolidFaceSpec[] {
  const poly = cleanPolygon2D(outlineCCW);
  if (poly.length < 3 || z1 <= z0 + 1e-6) return [];
  const faces: SolidFaceSpec[] = [];
  const h = z1 - z0;

  // Top face (+Z normal, CCW outer loop)
  faces.push({
    kind: 'plane',
    origin: { x: 0, y: 0, z: z1 },
    normal: { x: 0, y: 0, z: 1 },
    refX: { x: 1, y: 0, z: 0 },
    outerLoop2D: poly,
    innerCircles2D: holes,
  });

  // Bottom face (-Z normal; local +X = (1,0,0), local +Y = (-Z)x(+X) = (0,-1,0), so v = -y!)
  // Flipping y -> -y turns CCW outer into CW, so reverse order to restore CCW looking down +Z!
  const bottomPoly = poly
    .slice()
    .reverse()
    .map((p) => ({ x: p.x, y: -p.y }));
  const bottomHoles = holes.map((hl) => ({ cx: hl.cx, cy: -hl.cy, radius: hl.radius }));
  faces.push({
    kind: 'plane',
    origin: { x: 0, y: 0, z: z0 },
    normal: { x: 0, y: 0, z: -1 },
    refX: { x: 1, y: 0, z: 0 },
    outerLoop2D: bottomPoly,
    innerCircles2D: bottomHoles,
  });

  // Outer side wall faces (each outward normal = (dy, -dx, 0) for CCW polygon)
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % poly.length];
    const segLen = Math.hypot(b.x - a.x, b.y - a.y);
    if (segLen < 1e-5) continue;
    faces.push({
      kind: 'quad',
      p0: { x: a.x, y: a.y, z: z0 },
      p1: { x: b.x, y: b.y, z: z0 },
      p2: { x: b.x, y: b.y, z: z1 },
      p3: { x: a.x, y: a.y, z: z1 },
    });
  }

  // Analytical cylindrical bore walls for every through-hole
  for (const hl of holes) {
    if (hl.radius <= 1e-5) continue;
    faces.push({
      kind: 'cylinder',
      origin: { x: hl.cx, y: hl.cy, z: z0 },
      axis: { x: 0, y: 0, z: 1 },
      refX: { x: 1, y: 0, z: 0 },
      radius: hl.radius,
      length: h,
      outward: false,
    });
  }

  return faces;
}

/** Build a watertight axis-aligned 3D box (used for mounting footplates, gusset lips, flat plates) */
function buildBoxFaces(
  minX: number,
  minY: number,
  minZ: number,
  maxX: number,
  maxY: number,
  maxZ: number
): SolidFaceSpec[] {
  return buildExtrudedPolygonFaces(
    [
      { x: minX, y: minY },
      { x: maxX, y: minY },
      { x: maxX, y: maxY },
      { x: minX, y: maxY },
    ],
    [],
    minZ,
    maxZ
  );
}

/**
 * Build an exact analytical hollow round tube (cylinders + tori + annular end caps)
 * from a sequence of straight lengths, bend angles, bend plane rotations, and CLRs.
 */
interface TubePathBend {
  straightBefore: number;
  bendAngleDeg: number;
  rotationDeg: number;
  clr: number;
}

function buildAnalyticalRoundTubeFaces(
  startPos: Vec3,
  startDir: Vec3,
  startBendNormal: Vec3,
  outerDia: number,
  wallThick: number,
  bends: TubePathBend[],
  trailingStraight: number
): { faces: SolidFaceSpec[]; centerline: Vec3[] } {
  const rOut = Math.max(1e-4, outerDia * 0.5);
  const rIn = Math.max(0, rOut - Math.max(0, wallThick));
  const hollow = rIn > 1e-4 && rIn < rOut - 1e-4;

  const faces: SolidFaceSpec[] = [];
  const centerline: Vec3[] = [startPos];

  let pos = startPos;
  let T = vNorm(startDir);
  // N = current bend normal (points toward bend center), B = T x N
  let N = vNorm(vSub(startBendNormal, vScale(T, vDot(startBendNormal, T))));
  if (vLen(N) < 1e-5) {
    const basis = computeOrthonormalBasis(T);
    N = basis.x;
  }
  let B = vNorm(vCross(T, N));

  // Track continuous reference vector for cylinder seams
  let refU = N;

  // Start end cap (normal = -T)
  faces.push({
    kind: 'annular-plane',
    center: pos,
    normal: vScale(T, -1),
    refX: refU,
    outerRadius: rOut,
    innerRadius: hollow ? rIn : 0,
  });

  const emitStraight = (length: number) => {
    if (length <= 1e-5) return;
    faces.push({
      kind: 'cylinder',
      origin: pos,
      axis: T,
      refX: refU,
      radius: rOut,
      length,
      outward: true,
    });
    if (hollow) {
      faces.push({
        kind: 'cylinder',
        origin: pos,
        axis: T,
        refX: refU,
        radius: rIn,
        length,
        outward: false,
      });
    }
    pos = vAdd(pos, vScale(T, length));
    centerline.push(pos);
  };

  for (const b of bends) {
    emitStraight(b.straightBefore);

    // Rotate bend plane around T by rotationDeg
    if (Math.abs(b.rotationDeg) > 1e-6) {
      const rot = b.rotationDeg * DEG2RAD;
      const cr = Math.cos(rot);
      const sr = Math.sin(rot);
      const newN = vNorm(vAdd(vScale(N, cr), vScale(B, sr)));
      const newB = vNorm(vCross(T, newN));
      N = newN;
      B = newB;
    }

    const angRad = Math.max(0, b.bendAngleDeg) * DEG2RAD;
    const clr = Math.max(rOut * 1.05, b.clr);
    if (angRad > 1e-4) {
      // Torus center lies at pos + N * clr.
      // Vector from torus center to start of bend arc = -N.
      // Tangent at start = +T.
      // Right-handed torus axis Z_tor = (-N) x (+T) = T x N = +B!
      const torCenter = vAdd(pos, vScale(N, clr));
      const torRefX = vScale(N, -1);
      const torAxis = B;

      // Compute phase angle of refU relative to torRefX in the cross-section plane (torRefX, torAxis)
      const phaseOffset = Math.atan2(vDot(refU, torAxis), vDot(refU, torRefX));

      faces.push({
        kind: 'torus',
        center: torCenter,
        axis: torAxis,
        refX: torRefX,
        majorRadius: clr,
        minorRadius: rOut,
        sweepAngleRad: angRad,
        minorPhaseOffsetRad: phaseOffset,
        outward: true,
      });
      if (hollow) {
        faces.push({
          kind: 'torus',
          center: torCenter,
          axis: torAxis,
          refX: torRefX,
          majorRadius: clr,
          minorRadius: rIn,
          sweepAngleRad: angRad,
          minorPhaseOffsetRad: phaseOffset,
          outward: false,
        });
      }

      // Sample centerline along arc
      const steps = Math.max(6, Math.round(b.bendAngleDeg / 10));
      for (let s = 1; s <= steps; s++) {
        const a = (angRad * s) / steps;
        const pArc = vAdd(
          torCenter,
          vAdd(vScale(torRefX, clr * Math.cos(a)), vScale(T, clr * Math.sin(a)))
        );
        centerline.push(pArc);
      }

      // Advance pos, T, N, refU to end of bend
      const ca = Math.cos(angRad);
      const sa = Math.sin(angRad);
      const endRadial = vAdd(vScale(torRefX, ca), vScale(T, sa));
      pos = vAdd(torCenter, vScale(endRadial, clr));
      const newT = vNorm(vAdd(vScale(T, ca), vScale(N, sa)));
      const newN = vNorm(vSub(vScale(N, ca), vScale(T, sa)));
      // Transport refU along torus: its torRefX component rotates to endRadial; its torAxis component stays fixed!
      const uRadComp = vDot(refU, torRefX);
      const uAxComp = vDot(refU, torAxis);
      refU = vNorm(vAdd(vScale(endRadial, uRadComp), vScale(torAxis, uAxComp)));
      T = newT;
      N = newN;
      B = vNorm(vCross(T, N));
    }
  }

  emitStraight(trailingStraight);

  // End cap (normal = +T)
  faces.push({
    kind: 'annular-plane',
    center: pos,
    normal: T,
    refX: refU,
    outerRadius: rOut,
    innerRadius: hollow ? rIn : 0,
  });

  return { faces, centerline };
}

/** Build a watertight swept hollow square/rectangular tube along TubeSweepStations */
function buildSweptRectTubeFaces(
  stations: TubeSweepStation[],
  height: number,
  widthPerp: number,
  wallThick: number
): SolidFaceSpec[] {
  if (stations.length < 2) return [];
  const rU = Math.max(1e-3, height * 0.5);
  const rV = Math.max(1e-3, widthPerp * 0.5);
  const t = Math.min(wallThick, Math.min(rU, rV) * 0.8);
  const iU = Math.max(0, rU - t);
  const iV = Math.max(0, rV - t);
  const hollow = iU > 1e-4 && iV > 1e-4;

  const ringPts = (st: TubeSweepStation, hu: number, hv: number): Vec3[] => {
    const corners = [
      { u: hu, v: hv },
      { u: -hu, v: hv },
      { u: -hu, v: -hv },
      { u: hu, v: -hv },
    ];
    return corners.map((c) =>
      vAdd(st.pos, vAdd(vScale(st.secU, c.u), vScale(st.secV, c.v)))
    );
  };

  const outerRings = stations.map((st) => ringPts(st, rU, rV));
  const innerRings = hollow ? stations.map((st) => ringPts(st, iU, iV)) : null;
  const faces: SolidFaceSpec[] = [];

  for (let i = 0; i < outerRings.length - 1; i++) {
    const o0 = outerRings[i];
    const o1 = outerRings[i + 1];
    for (let j = 0; j < 4; j++) {
      const jn = (j + 1) % 4;
      faces.push({ kind: 'quad', p0: o0[j], p1: o0[jn], p2: o1[jn], p3: o1[j] });
    }
    if (innerRings) {
      const n0 = innerRings[i];
      const n1 = innerRings[i + 1];
      for (let j = 0; j < 4; j++) {
        const jn = (j + 1) % 4;
        // Reverse winding so inner normals face inward into hollow bore
        faces.push({ kind: 'quad', p0: n0[j], p1: n1[j], p2: n1[jn], p3: n0[jn] });
      }
    }
  }

  // Start & end caps
  const oFirst = outerRings[0];
  const oLast = outerRings[outerRings.length - 1];
  if (innerRings) {
    const nFirst = innerRings[0];
    const nLast = innerRings[innerRings.length - 1];
    for (let j = 0; j < 4; j++) {
      const jn = (j + 1) % 4;
      faces.push({ kind: 'quad', p0: oFirst[j], p1: nFirst[j], p2: nFirst[jn], p3: oFirst[jn] });
      faces.push({ kind: 'quad', p0: oLast[j], p1: oLast[jn], p2: nLast[jn], p3: nLast[j] });
    }
  } else {
    faces.push({ kind: 'quad', p0: oFirst[0], p1: oFirst[3], p2: oFirst[2], p3: oFirst[1] });
    faces.push({ kind: 'quad', p0: oLast[0], p1: oLast[1], p2: oLast[2], p3: oLast[3] });
  }

  return faces;
}

// ============================================================================
// 1. TUBE BENDING -> IR
// ============================================================================

export function buildTubeAssemblyIR(
  input: TubeBendInput,
  result: TubeBendResult,
  unit: UnitSystem
): CadAssemblyIR {
  const title = `Tube Bending ${input.shape.toUpperCase()} ${input.outerDiameter}x${input.wallThickness}${unit}`;
  if (input.shape === 'round') {
    const clr =
      input.fabMethod === 'pie-cut' && input.pieCut?.pieClr
        ? input.pieCut.pieClr
        : input.centerlineRadius;
    const bends: TubePathBend[] = input.bends.map((b) => ({
      straightBefore: b.straightBefore,
      bendAngleDeg: b.bendAngle,
      rotationDeg: b.rotationDeg,
      clr,
    }));
    const { faces, centerline } = buildAnalyticalRoundTubeFaces(
      { x: 0, y: 0, z: 0 },
      { x: 1, y: 0, z: 0 },
      { x: 0, y: 1, z: 0 },
      input.outerDiameter,
      input.wallThickness,
      bends,
      input.trailingStraight
    );
    return {
      title,
      unit,
      bodies: [{ name: 'Bent_Round_Tube', colorIndex: 4, level: 1, faces }],
      centerlines: [{ name: 'Tube_CL', points: centerline, level: 10 }],
    };
  }

  const widthPerp = input.shape === 'rectangular' ? input.widthPerp : input.outerDiameter;
  const faces = buildSweptRectTubeFaces(
    result.sweepStations,
    input.outerDiameter,
    widthPerp,
    input.wallThickness
  );
  return {
    title,
    unit,
    bodies: [{ name: `Bent_${input.shape}_Tube`, colorIndex: 4, level: 1, faces }],
    centerlines: [{ name: 'Tube_CL', points: result.centerline3D, level: 10 }],
  };
}

// ============================================================================
// 2. ROLLCAGE & TUBULAR CHASSIS ASSEMBLY -> IR
// ============================================================================

/** Build a hollow rectangular RHS member between pA and pB */
function buildStraightSquareMemberFaces(
  pA: Vec3,
  pB: Vec3,
  outerSide: number,
  wallThick: number
): SolidFaceSpec[] {
  const d = vSub(pB, pA);
  const segLen = vLen(d);
  if (segLen < 1e-4) return [];
  const basis = computeOrthonormalBasis(d);
  const st0: TubeSweepStation = { pos: pA, tangent: basis.z, secU: basis.x, secV: basis.y, isBend: false, arcDist: 0 };
  const st1: TubeSweepStation = { pos: pB, tangent: basis.z, secU: basis.x, secV: basis.y, isBend: false, arcDist: segLen };
  return buildSweptRectTubeFaces([st0, st1], outerSide, outerSide, wallThick);
}

export function buildCageAssemblyIR(
  input: CageAssemblyInput,
  result: CageAssemblyResult,
  unit: UnitSystem
): CadAssemblyIR {
  const bodies: SolidBodySpec[] = [];
  const centerlines: CenterlinePolylineSpec[] = [];
  const nodeMap = new Map(input.nodes.map((n) => [n.id, n]));
  const scaleMmToUnit = unit === 'in' ? 1 / 25.4 : 1;
  const plateThick = unit === 'in' ? 8 / 25.4 : 8;

  for (let mIdx = 0; mIdx < result.members.length; mIdx++) {
    const m = result.members[mIdx];
    const nodePts: Vec3[] = m.spec.nodeIds
      .map((id) => nodeMap.get(id))
      .filter((n): n is NonNullable<typeof n> => Boolean(n))
      .map((n) => ({ x: n.x, y: n.y, z: n.z }));

    if (nodePts.length < 2) continue;

    const isSquare = m.spec.shape === 'square';
    const level = isSquare ? 3 : m.spec.role === 'hoop' || m.spec.role === 'pillar' ? 1 : 2;
    const color = isSquare ? 3 : level === 1 ? 4 : 5;
    const safeName = `${m.spec.code}_${m.spec.name}`.replace(/[^a-zA-Z0-9_-]+/g, '_');

    centerlines.push({
      name: `${m.spec.code}_CL`,
      points: m.points3D.length >= 2 ? m.points3D : nodePts,
      level: 20,
    });

    if (isSquare) {
      // Multi-segment or single-segment square RHS member
      const faces: SolidFaceSpec[] = [];
      for (let i = 0; i < nodePts.length - 1; i++) {
        faces.push(
          ...buildStraightSquareMemberFaces(
            nodePts[i],
            nodePts[i + 1],
            m.spec.outerDiameter,
            m.spec.wallThickness
          )
        );
      }
      if (faces.length > 0) {
        bodies.push({ name: safeName, colorIndex: color, level, faces });
      }
    } else if (m.bends.length === 0 || nodePts.length === 2) {
      // Straight analytical hollow round tube!
      const p0 = nodePts[0];
      const p1 = nodePts[nodePts.length - 1];
      const segLen = vDist(p0, p1);
      if (segLen > 1e-4) {
        const dir = vNorm(vSub(p1, p0));
        const basis = computeOrthonormalBasis(dir);
        const { faces } = buildAnalyticalRoundTubeFaces(
          p0,
          dir,
          basis.x,
          m.spec.outerDiameter,
          m.spec.wallThickness,
          [],
          segLen
        );
        bodies.push({ name: safeName, colorIndex: color, level, faces });
      }
    } else {
      // Bent analytical hollow round tube reconstructed directly from exact node polyline + solved CLRs!
      const segDirs: Vec3[] = [];
      const segLens: number[] = [];
      for (let i = 0; i < nodePts.length - 1; i++) {
        const d = vSub(nodePts[i + 1], nodePts[i]);
        segLens.push(vLen(d));
        segDirs.push(vNorm(d));
      }
      const firstU = segDirs[0];
      const firstV = segDirs[1];
      const firstPerp = vSub(firstV, vScale(firstU, vDot(firstV, firstU)));
      const startBendNormal = vLen(firstPerp) > 1e-5 ? vNorm(firstPerp) : computeOrthonormalBasis(firstU).x;

      const pathBends: TubePathBend[] = m.bends.map((b, idx) => {
        const inputBend = m.tubeInput?.bends[idx];
        const straightBefore =
          inputBend?.straightBefore ??
          (idx === 0 ? b.sobPosition : Math.max(0, b.sobPosition - m.bends[idx - 1].eobPosition));
        return {
          straightBefore: Math.max(0, straightBefore),
          bendAngleDeg: b.bendAngleDeg,
          rotationDeg: b.rotationDeg,
          clr: b.clr,
        };
      });
      const trailing = Math.max(
        0,
        m.tubeInput?.trailingStraight ??
          (m.bends.length > 0
            ? m.centerlineLength - m.bends[m.bends.length - 1].eobPosition
            : m.centerlineLength)
      );
      const { faces } = buildAnalyticalRoundTubeFaces(
        nodePts[0],
        firstU,
        startBendNormal,
        m.spec.outerDiameter,
        m.spec.wallThickness,
        pathBends,
        trailing
      );
      bodies.push({ name: safeName, colorIndex: color, level, faces });
    }

    // Mounting floor plates (same logic as cadExporter.ts)
    if (!input.kitSpec && m.points3D.length >= 2) {
      const r = m.spec.outerDiameter * 0.5;
      const endConfigs = [
        {
          tag: 'Start',
          pt: m.points3D[0],
          miter: m.startPlateMiter,
          coped: Boolean(m.startCope || m.spec.copeStart),
        },
        {
          tag: 'End',
          pt: m.points3D[m.points3D.length - 1],
          miter: m.endPlateMiter,
          coped: Boolean(m.endCope || m.spec.copeEnd),
        },
      ];
      for (const cfg of endConfigs) {
        if (!cfg.miter && (cfg.coped || cfg.pt.z > (unit === 'in' ? 0.35 : 8))) continue;
        const ps = Math.max(
          (cfg.miter?.plateSizeMm ?? m.spec.outerDiameter * 2.2 * (unit === 'in' ? 25.4 : 1)) *
            scaleMmToUnit,
          r * 4.4
        );
        bodies.push({
          name: `Plate_${m.spec.code}_${cfg.tag}`,
          colorIndex: 2,
          level: 4,
          faces: buildBoxFaces(
            cfg.pt.x - ps * 0.5,
            cfg.pt.y - ps * 0.5,
            cfg.pt.z - plateThick,
            cfg.pt.x + ps * 0.5,
            cfg.pt.y + ps * 0.5,
            cfg.pt.z
          ),
        });
      }
    }
  }

  return {
    title: input.projectName || 'Rollcage Assembly',
    unit,
    bodies,
    centerlines,
  };
}

// ============================================================================
// 3. INTERSECTED TUBE JOINT ASSEMBLY -> IR
// ============================================================================

export function buildJointAssemblyIR(
  input: JointProfileInput,
  result: JointProfileResult,
  unit: UnitSystem
): CadAssemblyIR {
  const bodies: SolidBodySpec[] = [];
  const centerlines: CenterlinePolylineSpec[] = [];

  const dualActive = Boolean(result.dualEndEnabled && result.endBResult && input.endB);
  const maxDim = Math.max(
    input.main.height,
    input.main.width,
    input.branch.height,
    input.branch.width,
    unit === 'in' ? 1.0 : 25
  );
  const mainHalfLen = Math.max(maxDim * 1.45, input.mainLength * 0.5);

  // 1. Main Header Tube / Flat Plate A along X
  if (input.main.shape === 'flat') {
    const pw = maxDim * 1.4;
    const pt = Math.max(input.main.height * 0.25, unit === 'in' ? 0.12 : 3);
    bodies.push({
      name: 'Main_Plate_A',
      colorIndex: 8,
      level: 1,
      faces: buildBoxFaces(-mainHalfLen, -pw, -pt, mainHalfLen, pw, 0),
    });
  } else if (input.main.shape === 'round') {
    const { faces } = buildAnalyticalRoundTubeFaces(
      { x: -mainHalfLen, y: 0, z: 0 },
      { x: 1, y: 0, z: 0 },
      { x: 0, y: 1, z: 0 },
      input.main.height,
      input.main.wallThickness,
      [],
      mainHalfLen * 2
    );
    bodies.push({ name: 'Main_Tube_A', colorIndex: 8, level: 1, faces });
  } else {
    const mainSamples = sampleCrossSection(input.main, 36).points;
    const phiM = input.main.clockingDeg * DEG2RAD;
    const cm = Math.cos(phiM);
    const sm = Math.sin(phiM);
    const ring0: Vec3[] = [];
    const ring1: Vec3[] = [];
    for (let i = 0; i < mainSamples.length - 1; i++) {
      const s = mainSamples[i];
      const y = s.v * cm - s.u * sm;
      const z = s.v * sm + s.u * cm;
      ring0.push({ x: -mainHalfLen, y, z });
      ring1.push({ x: mainHalfLen, y, z });
    }
    const faces: SolidFaceSpec[] = [];
    for (let i = 0; i < ring0.length; i++) {
      const j = (i + 1) % ring0.length;
      faces.push({ kind: 'quad', p0: ring0[i], p1: ring1[i], p2: ring1[j], p3: ring0[j] });
    }
    // End caps
    const profile2D = cleanPolygon2D(ring0.map((p) => ({ x: p.y, y: p.z })));
    if (profile2D.length >= 3) {
      faces.push({
        kind: 'plane',
        origin: { x: mainHalfLen, y: 0, z: 0 },
        normal: { x: 1, y: 0, z: 0 },
        refX: { x: 0, y: 1, z: 0 },
        outerLoop2D: profile2D,
      });
      faces.push({
        kind: 'plane',
        origin: { x: -mainHalfLen, y: 0, z: 0 },
        normal: { x: -1, y: 0, z: 0 },
        refX: { x: 0, y: 1, z: 0 },
        outerLoop2D: profile2D
          .slice()
          .reverse()
          .map((p) => ({ x: p.x, y: -p.y })),
      });
    }
    bodies.push({ name: 'Main_Tube_A', colorIndex: 8, level: 1, faces });
  }

  centerlines.push({
    name: 'Main_A_CL',
    points: [
      { x: -mainHalfLen * 1.1, y: 0, z: 0 },
      { x: mainHalfLen * 1.1, y: 0, z: 0 },
    ],
    level: 10,
  });

  // 2. Coped Branch Tube (true hollow manifold solid with exact saddle cope edges!)
  const alphaRad = input.intersectionAngleDeg * DEG2RAD;
  const wVec = { x: Math.cos(alphaRad), y: 0, z: Math.sin(alphaRad) };
  const topZ = Math.max(result.maxZOuter + maxDim * 1.15, input.branchLength);
  const u0 = { x: -Math.sin(alphaRad), y: 0, z: Math.cos(alphaRad) };
  const v0 = { x: 0, y: 1, z: 0 };
  const phiB = input.branch.clockingDeg * DEG2RAD;
  const cb = Math.cos(phiB);
  const sb = Math.sin(phiB);
  const uVec = {
    x: cb * u0.x + sb * v0.x,
    y: cb * u0.y + sb * v0.y,
    z: cb * u0.z + sb * v0.z,
  };
  const vVec = {
    x: -sb * u0.x + cb * v0.x,
    y: -sb * u0.y + cb * v0.y,
    z: -sb * u0.z + cb * v0.z,
  };

  const endBSamples = dualActive ? result.endBResult!.samples : null;
  const lcc = dualActive ? result.centerToCenterLength ?? topZ + maxDim : topZ;

  const getTopOuter3D = (sIdx: number): Vec3 => {
    if (endBSamples) {
      const sbSample = endBSamples[sIdx];
      const zPos = lcc - sbSample.zOuter;
      return {
        x: sbSample.uOuter * uVec.x + sbSample.vOuter * vVec.x + zPos * wVec.x,
        y: input.lateralOffset + sbSample.uOuter * uVec.y + sbSample.vOuter * vVec.y,
        z: sbSample.uOuter * uVec.z + sbSample.vOuter * vVec.z + zPos * wVec.z,
      };
    }
    const a = result.samples[sIdx];
    return {
      x: a.uOuter * uVec.x + a.vOuter * vVec.x + topZ * wVec.x,
      y: input.lateralOffset + a.uOuter * uVec.y + a.vOuter * vVec.y,
      z: a.uOuter * uVec.z + a.vOuter * vVec.z + topZ * wVec.z,
    };
  };

  const getTopInner3D = (sIdx: number): Vec3 => {
    if (endBSamples) {
      const sbSample = endBSamples[sIdx];
      const zPos = lcc - sbSample.zInner;
      return {
        x: sbSample.uInner * uVec.x + sbSample.vInner * vVec.x + zPos * wVec.x,
        y: input.lateralOffset + sbSample.uInner * uVec.y + sbSample.vInner * vVec.y,
        z: sbSample.uInner * uVec.z + sbSample.vInner * vVec.z + zPos * wVec.z,
      };
    }
    const a = result.samples[sIdx];
    return {
      x: a.uInner * uVec.x + a.vInner * vVec.x + topZ * wVec.x,
      y: input.lateralOffset + a.uInner * uVec.y + a.vInner * vVec.y,
      z: a.uInner * uVec.z + a.vInner * vVec.z + topZ * wVec.z,
    };
  };

  const branchFaces: SolidFaceSpec[] = [];
  const totalSamples = result.samples.length;
  // Subsample cleanly to ~36-48 circumferential segments (closed loop)
  const stride = Math.max(1, Math.floor((totalSamples - 1) / 36));
  const indices: number[] = [];
  for (let i = 0; i < totalSamples - 1; i += stride) {
    indices.push(i);
  }
  const nSeg = indices.length;
  for (let k = 0; k < nSeg; k++) {
    const iA = indices[k];
    const iB = indices[(k + 1) % nSeg];
    const sA = result.samples[iA];
    const sB = result.samples[iB];
    const topOA = getTopOuter3D(iA);
    const topOB = getTopOuter3D(iB);
    const topIA = getTopInner3D(iA);
    const topIB = getTopInner3D(iB);

    // Outer wall
    branchFaces.push({
      kind: 'quad',
      p0: sA.point3DOuter,
      p1: sB.point3DOuter,
      p2: topOB,
      p3: topOA,
    });
    // Inner bore wall (opposite winding)
    branchFaces.push({
      kind: 'quad',
      p0: sA.point3DInner,
      p1: topIA,
      p2: topIB,
      p3: sB.point3DInner,
    });
    // Bottom coped saddle wall thickness strip
    branchFaces.push({
      kind: 'quad',
      p0: sA.point3DOuter,
      p1: sA.point3DInner,
      p2: sB.point3DInner,
      p3: sB.point3DOuter,
    });
    // Top end cap / End B cope wall thickness strip
    branchFaces.push({
      kind: 'quad',
      p0: topOA,
      p1: topOB,
      p2: topIB,
      p3: topIA,
    });
  }
  bodies.push({ name: 'Coped_Branch_Tube', colorIndex: 4, level: 2, faces: branchFaces });

  centerlines.push({
    name: 'Branch_CL',
    points: [
      { x: 0, y: input.lateralOffset, z: 0 },
      {
        x: (dualActive ? lcc : topZ) * wVec.x,
        y: input.lateralOffset,
        z: (dualActive ? lcc : topZ) * wVec.z,
      },
    ],
    level: 10,
  });

  // 3. Optional Main B Header in Dual-End Mode
  if (dualActive && input.endB) {
    const endB = input.endB;
    const endBRotRad = (input.endBRotationDeg ?? 0) * DEG2RAD;
    const cr = Math.cos(endBRotRad);
    const sr = Math.sin(endBRotRad);
    const uARot = {
      x: cr * uVec.x - sr * vVec.x,
      y: cr * uVec.y - sr * vVec.y,
      z: cr * uVec.z - sr * vVec.z,
    };
    const vARot = {
      x: sr * uVec.x + cr * vVec.x,
      y: sr * uVec.y + cr * vVec.y,
      z: sr * uVec.z + cr * vVec.z,
    };
    const alphaBRad = endB.intersectionAngleDeg * DEG2RAD;
    const caB = Math.cos(alphaBRad);
    const saB = Math.sin(alphaBRad);
    const xMainB = vNorm({
      x: -caB * wVec.x - saB * uARot.x,
      y: -caB * wVec.y - saB * uARot.y,
      z: -caB * wVec.z - saB * uARot.z,
    });
    const yMainB = vNorm({ x: -vARot.x, y: -vARot.y, z: -vARot.z });
    const mainBCenter = {
      x: lcc * wVec.x - endB.lateralOffset * yMainB.x,
      y: input.lateralOffset + lcc * wVec.y - endB.lateralOffset * yMainB.y,
      z: lcc * wVec.z - endB.lateralOffset * yMainB.z,
    };
    const startMainB = vAdd(mainBCenter, vScale(xMainB, -mainHalfLen));
    if (endB.main.shape === 'round') {
      const { faces } = buildAnalyticalRoundTubeFaces(
        startMainB,
        xMainB,
        yMainB,
        endB.main.height,
        endB.main.wallThickness,
        [],
        mainHalfLen * 2
      );
      bodies.push({ name: 'Main_Tube_B', colorIndex: 8, level: 3, faces });
    } else {
      const faces = buildStraightSquareMemberFaces(
        startMainB,
        vAdd(mainBCenter, vScale(xMainB, mainHalfLen)),
        endB.main.height,
        endB.main.wallThickness
      );
      bodies.push({ name: 'Main_Tube_B', colorIndex: 8, level: 3, faces });
    }
  }

  return {
    title: dualActive
      ? `Dual-End Coped Tube Joint ${input.intersectionAngleDeg}deg`
      : `Coped Tube Joint ${input.intersectionAngleDeg}deg`,
    unit,
    bodies,
    centerlines,
  };
}

// ============================================================================
// 4. BRACKET & GUSSET DESIGNS -> IR (TRUE 3D FORMED SOLIDS + ANALYTICAL HOLES)
// ============================================================================

/**
 * Build a formed L-Bracket solid (X = base leg, Y = width, Z = upright leg)
 * with analytical cylindrical 90-deg bend walls and analytical through-bolt holes on BOTH legs!
 */
function buildFormedLBracketFaces(
  input: BracketDesignInput
): SolidFaceSpec[] {
  const t = Math.max(0.1, input.thickness);
  const w = Math.max(t * 2, input.width);
  const h = Math.max(t * 2.5, input.height);
  const baseL = Math.max(t * 2.5, input.baseLegLength);
  const ri = Math.max(0.1, Math.min(input.insideBendRadius, Math.min(h, baseL) * 0.4 - t));
  const ro = ri + t;

  // Bolt hole specs on upright leg (through X=[0, t]) and base leg (through Z=[0, t])
  const boltR = Math.max(0.1, input.boltHoleDia * 0.5);
  const holeYs: number[] =
    input.holeCount === 2 && w >= input.holeSpacing + input.boltHoleDia * 2
      ? [w * 0.5 - input.holeSpacing * 0.5, w * 0.5 + input.holeSpacing * 0.5]
      : [w * 0.5];

  const uprightHoleZ = Math.max(ro + boltR + 0.1, Math.min(h - boltR * 1.1, input.holeCenterHeight));
  const baseHoleX = Math.max(ro + boltR + 0.1, Math.min(baseL - boltR * 1.1, ro + (baseL - ro) * 0.5));

  const uprightHolesOk = uprightHoleZ - boltR > ro && uprightHoleZ + boltR < h;
  const baseHolesOk = baseHoleX - boltR > ro && baseHoleX + boltR < baseL;

  const faces: SolidFaceSpec[] = [];

  // 1. Front (Y=0) & Back (Y=w) L-profile faces with smooth bend arc polygon
  const arcSegs = 12;
  const profileXZ: Vec2[] = [];
  // Outer bottom flat -> outer tip -> inner tip -> inner horizontal -> inner arc -> inner vertical -> top tip -> outer vertical -> outer arc
  profileXZ.push({ x: ro, y: 0 }, { x: baseL, y: 0 }, { x: baseL, y: t }, { x: ro, y: t });
  // Inner fillet arc centered at (ro, ro) from angle -PI/2 to PI (wait: from (ro, t) = -PI/2 to (t, ro) = PI -> clockwise around (ro, ro) from 270° to 180°!)
  for (let i = 1; i < arcSegs; i++) {
    const a = -Math.PI * 0.5 - (i / arcSegs) * (Math.PI * 0.5);
    profileXZ.push({ x: ro + ri * Math.cos(a), y: ro + ri * Math.sin(a) });
  }
  profileXZ.push({ x: t, y: ro }, { x: t, y: h }, { x: 0, y: h }, { x: 0, y: ro });
  // Outer bend arc centered at (ro, ro) from 180° to 270°
  for (let i = 1; i < arcSegs; i++) {
    const a = Math.PI + (i / arcSegs) * (Math.PI * 0.5);
    profileXZ.push({ x: ro + ro * Math.cos(a), y: ro + ro * Math.sin(a) });
  }
  const cleanXZ = cleanPolygon2D(profileXZ);

  // Y = 0 face (normal = -Y; refX = +X, local Y = (-Y)x(+X) = +Z -> direct (x, z)!)
  faces.push({
    kind: 'plane',
    origin: { x: 0, y: 0, z: 0 },
    normal: { x: 0, y: -1, z: 0 },
    refX: { x: 1, y: 0, z: 0 },
    outerLoop2D: cleanXZ,
  });
  // Y = w face (normal = +Y; refX = +X, local Y = (+Y)x(+X) = -Z -> map (x, -z) reversed!)
  faces.push({
    kind: 'plane',
    origin: { x: 0, y: w, z: 0 },
    normal: { x: 0, y: 1, z: 0 },
    refX: { x: 1, y: 0, z: 0 },
    outerLoop2D: cleanXZ
      .slice()
      .reverse()
      .map((p) => ({ x: p.x, y: -p.y })),
  });

  // 2. Flat Base Bottom Face (Z = 0, normal = -Z, X in [ro, baseL], Y in [0, w]) with base bolt holes!
  // Local refX = +X, local Y = (-Z)x(+X) = -Y -> u = x, v = -y
  faces.push({
    kind: 'plane',
    origin: { x: 0, y: 0, z: 0 },
    normal: { x: 0, y: 0, z: -1 },
    refX: { x: 1, y: 0, z: 0 },
    outerLoop2D: cleanPolygon2D([
      { x: ro, y: 0 },
      { x: ro, y: -w },
      { x: baseL, y: -w },
      { x: baseL, y: 0 },
    ]),
    innerCircles2D: baseHolesOk
      ? holeYs.map((hy) => ({ cx: baseHoleX, cy: -hy, radius: boltR }))
      : [],
  });

  // 3. Flat Base Top Face (Z = t, normal = +Z, X in [ro, baseL], Y in [0, w]) with base bolt holes!
  faces.push({
    kind: 'plane',
    origin: { x: 0, y: 0, z: t },
    normal: { x: 0, y: 0, z: 1 },
    refX: { x: 1, y: 0, z: 0 },
    outerLoop2D: cleanPolygon2D([
      { x: ro, y: 0 },
      { x: baseL, y: 0 },
      { x: baseL, y: w },
      { x: ro, y: w },
    ]),
    innerCircles2D: baseHolesOk
      ? holeYs.map((hy) => ({ cx: baseHoleX, cy: hy, radius: boltR }))
      : [],
  });

  // Base bolt hole analytical cylinders (Z = 0..t)
  if (baseHolesOk) {
    for (const hy of holeYs) {
      faces.push({
        kind: 'cylinder',
        origin: { x: baseHoleX, y: hy, z: 0 },
        axis: { x: 0, y: 0, z: 1 },
        refX: { x: 1, y: 0, z: 0 },
        radius: boltR,
        length: t,
        outward: false,
      });
    }
  }

  // 4. Flat Upright Outer Face (X = 0, normal = -X, Y in [0, w], Z in [ro, h]) with upright bolt holes!
  // Local refX = +Y, local Y = (-X)x(+Y) = -Z -> u = y, v = -z
  faces.push({
    kind: 'plane',
    origin: { x: 0, y: 0, z: 0 },
    normal: { x: -1, y: 0, z: 0 },
    refX: { x: 0, y: 1, z: 0 },
    outerLoop2D: cleanPolygon2D([
      { x: 0, y: -ro },
      { x: 0, y: -h },
      { x: w, y: -h },
      { x: w, y: -ro },
    ]),
    innerCircles2D: uprightHolesOk
      ? holeYs.map((hy) => ({ cx: hy, cy: -uprightHoleZ, radius: boltR }))
      : [],
  });

  // 5. Flat Upright Inner Face (X = t, normal = +X, Y in [0, w], Z in [ro, h]) with upright bolt holes!
  // Local refX = +Y, local Y = (+X)x(+Y) = +Z -> u = y, v = z
  faces.push({
    kind: 'plane',
    origin: { x: t, y: 0, z: 0 },
    normal: { x: 1, y: 0, z: 0 },
    refX: { x: 0, y: 1, z: 0 },
    outerLoop2D: cleanPolygon2D([
      { x: 0, y: ro },
      { x: w, y: ro },
      { x: w, y: h },
      { x: 0, y: h },
    ]),
    innerCircles2D: uprightHolesOk
      ? holeYs.map((hy) => ({ cx: hy, cy: uprightHoleZ, radius: boltR }))
      : [],
  });

  // Upright bolt hole analytical cylinders (X = 0..t)
  if (uprightHolesOk) {
    for (const hy of holeYs) {
      faces.push({
        kind: 'cylinder',
        origin: { x: 0, y: hy, z: uprightHoleZ },
        axis: { x: 1, y: 0, z: 0 },
        refX: { x: 0, y: 1, z: 0 },
        radius: boltR,
        length: t,
        outward: false,
      });
    }
  }

  // 6. Base tip end face (X = baseL) & Upright top tip face (Z = h)
  faces.push({
    kind: 'quad',
    p0: { x: baseL, y: 0, z: 0 },
    p1: { x: baseL, y: w, z: 0 },
    p2: { x: baseL, y: w, z: t },
    p3: { x: baseL, y: 0, z: t },
  });
  faces.push({
    kind: 'quad',
    p0: { x: 0, y: 0, z: h },
    p1: { x: t, y: 0, z: h },
    p2: { x: t, y: w, z: h },
    p3: { x: 0, y: w, z: h },
  });

  // 7. Analytical 90-degree cylindrical outer & inner bend walls centered at (ro, y, ro) along +Y!
  // With axis = +Y and refX = -X, local Y = (+Y)x(-X) = +Z, wait: (+Y)x(-X) = +Z? Check: j x (-i) = -(j x i) = -(-k) = +k (+Z).
  // Wait: from (0, y, ro) -> (-X direction, angle = 0) to (ro, y, 0) -> (-Z direction, angle = -PI/2 -> use refX = -Z so angle 0 = -Z, angle +PI/2 = -X!).
  // Check with axis = +Y, refX = -Z: local Y = (+Y)x(-Z) = -X!
  // At u = 0: center + R*(-Z) = (ro, y, ro - R). For outer R=ro -> (ro, y, 0)! For inner R=ri -> (ro, y, t)!
  // At u = +PI/2: center + R*(-X) = (ro - R, y, ro). For outer R=ro -> (0, y, ro)! For inner R=ri -> (t, y, ro)!
  faces.push({
    kind: 'cylinder',
    origin: { x: ro, y: 0, z: ro },
    axis: { x: 0, y: 1, z: 0 },
    refX: { x: 0, y: 0, z: -1 },
    radius: ro,
    length: w,
    outward: true,
    startAngle: 0,
    endAngle: Math.PI * 0.5,
  });
  faces.push({
    kind: 'cylinder',
    origin: { x: ro, y: 0, z: ro },
    axis: { x: 0, y: 1, z: 0 },
    refX: { x: 0, y: 0, z: -1 },
    radius: ri,
    length: w,
    outward: false,
    startAngle: 0,
    endAngle: Math.PI * 0.5,
  });

  return faces;
}

/**
 * Build a formed U-Clevis solid (X = outside bottom width, Y = width, Z = ear height)
 * with analytical cylindrical bend fillets, coaxial ear bolt holes, and optional bottom lightening hole!
 */
function buildFormedClevisUFaces(input: BracketDesignInput): SolidFaceSpec[] {
  const t = Math.max(0.1, input.thickness);
  const w = Math.max(t * 2, input.width);
  const h = Math.max(t * 2.5, input.height);
  const gap = Math.max(t * 1.5, input.clevisInsideGap);
  const outW = gap + 2 * t;
  const ri = Math.max(0.1, Math.min(input.insideBendRadius, Math.min(h * 0.35, gap * 0.4)));
  const ro = ri + t;

  const boltR = Math.max(0.1, input.boltHoleDia * 0.5);
  const earHoleZ = Math.max(ro + boltR + 0.1, Math.min(h - boltR * 1.1, input.holeCenterHeight));
  const earHoleY = w * 0.5;
  const earHoleOk = earHoleZ - boltR > ro && earHoleZ + boltR < h && earHoleY > boltR;

  const lightR = Math.max(0.1, input.lighteningHoleDia * 0.5);
  const flatWebSpan = outW - 2 * ro;
  const lightHoleOk =
    input.includeLighteningHole && flatWebSpan > lightR * 2.2 && w > lightR * 2.2;

  const faces: SolidFaceSpec[] = [];
  const arcSegs = 10;

  // Front (Y=0) & Back (Y=w) U-profile polygon
  const profileXZ: Vec2[] = [];
  // Bottom flat: (ro, 0) -> (outW - ro, 0)
  profileXZ.push({ x: ro, y: 0 }, { x: outW - ro, y: 0 });
  // Right outer arc centered at (outW - ro, ro) from -PI/2 to 0
  for (let i = 1; i <= arcSegs; i++) {
    const a = -Math.PI * 0.5 + (i / arcSegs) * (Math.PI * 0.5);
    profileXZ.push({ x: outW - ro + ro * Math.cos(a), y: ro + ro * Math.sin(a) });
  }
  // Right outer upright -> top tip -> right inner upright
  profileXZ.push({ x: outW, y: h }, { x: outW - t, y: h }, { x: outW - t, y: ro });
  // Right inner arc centered at (outW - ro, ro) from 0 down to -PI/2
  for (let i = 1; i <= arcSegs; i++) {
    const a = -(i / arcSegs) * (Math.PI * 0.5);
    profileXZ.push({ x: outW - ro + ri * Math.cos(a), y: ro + ri * Math.sin(a) });
  }
  // Inner bottom flat -> left inner arc
  profileXZ.push({ x: ro, y: t });
  for (let i = 1; i <= arcSegs; i++) {
    const a = -Math.PI * 0.5 - (i / arcSegs) * (Math.PI * 0.5);
    profileXZ.push({ x: ro + ri * Math.cos(a), y: ro + ri * Math.sin(a) });
  }
  // Left inner upright -> top tip -> left outer upright
  profileXZ.push({ x: t, y: h }, { x: 0, y: h }, { x: 0, y: ro });
  // Left outer arc centered at (ro, ro) from PI to 3*PI/2
  for (let i = 1; i < arcSegs; i++) {
    const a = Math.PI + (i / arcSegs) * (Math.PI * 0.5);
    profileXZ.push({ x: ro + ro * Math.cos(a), y: ro + ro * Math.sin(a) });
  }

  const cleanXZ = cleanPolygon2D(profileXZ);

  // Y = 0 and Y = w faces
  faces.push({
    kind: 'plane',
    origin: { x: 0, y: 0, z: 0 },
    normal: { x: 0, y: -1, z: 0 },
    refX: { x: 1, y: 0, z: 0 },
    outerLoop2D: cleanXZ,
  });
  faces.push({
    kind: 'plane',
    origin: { x: 0, y: w, z: 0 },
    normal: { x: 0, y: 1, z: 0 },
    refX: { x: 1, y: 0, z: 0 },
    outerLoop2D: cleanXZ
      .slice()
      .reverse()
      .map((p) => ({ x: p.x, y: -p.y })),
  });

  // Bottom flat web outer (Z=0) & inner (Z=t) with optional lightening hole
  const webHolesTop = lightHoleOk ? [{ cx: outW * 0.5, cy: w * 0.5, radius: lightR }] : [];
  const webHolesBot = lightHoleOk ? [{ cx: outW * 0.5, cy: -w * 0.5, radius: lightR }] : [];
  if (flatWebSpan > 1e-4) {
    faces.push({
      kind: 'plane',
      origin: { x: 0, y: 0, z: 0 },
      normal: { x: 0, y: 0, z: -1 },
      refX: { x: 1, y: 0, z: 0 },
      outerLoop2D: cleanPolygon2D([
        { x: ro, y: 0 },
        { x: ro, y: -w },
        { x: outW - ro, y: -w },
        { x: outW - ro, y: 0 },
      ]),
      innerCircles2D: webHolesBot,
    });
    faces.push({
      kind: 'plane',
      origin: { x: 0, y: 0, z: t },
      normal: { x: 0, y: 0, z: 1 },
      refX: { x: 1, y: 0, z: 0 },
      outerLoop2D: cleanPolygon2D([
        { x: ro, y: 0 },
        { x: outW - ro, y: 0 },
        { x: outW - ro, y: w },
        { x: ro, y: w },
      ]),
      innerCircles2D: webHolesTop,
    });
    if (lightHoleOk) {
      faces.push({
        kind: 'cylinder',
        origin: { x: outW * 0.5, y: w * 0.5, z: 0 },
        axis: { x: 0, y: 0, z: 1 },
        refX: { x: 1, y: 0, z: 0 },
        radius: lightR,
        length: t,
        outward: false,
      });
    }
  }

  // Left Ear faces (X = 0 outward -X, X = t inward +X) + coaxial bolt cylinder
  const earHolesPosX = earHoleOk ? [{ cx: earHoleY, cy: earHoleZ, radius: boltR }] : [];
  const earHolesNegX = earHoleOk ? [{ cx: earHoleY, cy: -earHoleZ, radius: boltR }] : [];

  faces.push({
    kind: 'plane',
    origin: { x: 0, y: 0, z: 0 },
    normal: { x: -1, y: 0, z: 0 },
    refX: { x: 0, y: 1, z: 0 },
    outerLoop2D: cleanPolygon2D([
      { x: 0, y: -ro },
      { x: 0, y: -h },
      { x: w, y: -h },
      { x: w, y: -ro },
    ]),
    innerCircles2D: earHolesNegX,
  });
  faces.push({
    kind: 'plane',
    origin: { x: t, y: 0, z: 0 },
    normal: { x: 1, y: 0, z: 0 },
    refX: { x: 0, y: 1, z: 0 },
    outerLoop2D: cleanPolygon2D([
      { x: 0, y: ro },
      { x: w, y: ro },
      { x: w, y: h },
      { x: 0, y: h },
    ]),
    innerCircles2D: earHolesPosX,
  });

  // Right Ear faces (X = outW - t inward -X, X = outW outward +X) + coaxial bolt cylinder
  faces.push({
    kind: 'plane',
    origin: { x: outW - t, y: 0, z: 0 },
    normal: { x: -1, y: 0, z: 0 },
    refX: { x: 0, y: 1, z: 0 },
    outerLoop2D: cleanPolygon2D([
      { x: 0, y: -ro },
      { x: 0, y: -h },
      { x: w, y: -h },
      { x: w, y: -ro },
    ]),
    innerCircles2D: earHolesNegX,
  });
  faces.push({
    kind: 'plane',
    origin: { x: outW, y: 0, z: 0 },
    normal: { x: 1, y: 0, z: 0 },
    refX: { x: 0, y: 1, z: 0 },
    outerLoop2D: cleanPolygon2D([
      { x: 0, y: ro },
      { x: w, y: ro },
      { x: w, y: h },
      { x: 0, y: h },
    ]),
    innerCircles2D: earHolesPosX,
  });

  if (earHoleOk) {
    // Left ear bore X=[0..t]
    faces.push({
      kind: 'cylinder',
      origin: { x: 0, y: earHoleY, z: earHoleZ },
      axis: { x: 1, y: 0, z: 0 },
      refX: { x: 0, y: 1, z: 0 },
      radius: boltR,
      length: t,
      outward: false,
    });
    // Right ear bore X=[outW-t..outW]
    faces.push({
      kind: 'cylinder',
      origin: { x: outW - t, y: earHoleY, z: earHoleZ },
      axis: { x: 1, y: 0, z: 0 },
      refX: { x: 0, y: 1, z: 0 },
      radius: boltR,
      length: t,
      outward: false,
    });
  }

  // Left & Right ear top tip caps (Z = h)
  faces.push({
    kind: 'quad',
    p0: { x: 0, y: 0, z: h },
    p1: { x: t, y: 0, z: h },
    p2: { x: t, y: w, z: h },
    p3: { x: 0, y: w, z: h },
  });
  faces.push({
    kind: 'quad',
    p0: { x: outW - t, y: 0, z: h },
    p1: { x: outW, y: 0, z: h },
    p2: { x: outW, y: w, z: h },
    p3: { x: outW - t, y: w, z: h },
  });

  // Left bend cylinders centered at (ro, 0..w, ro): axis +Y, refX -Z, [0, PI/2]
  faces.push({
    kind: 'cylinder',
    origin: { x: ro, y: 0, z: ro },
    axis: { x: 0, y: 1, z: 0 },
    refX: { x: 0, y: 0, z: -1 },
    radius: ro,
    length: w,
    outward: true,
    startAngle: 0,
    endAngle: Math.PI * 0.5,
  });
  faces.push({
    kind: 'cylinder',
    origin: { x: ro, y: 0, z: ro },
    axis: { x: 0, y: 1, z: 0 },
    refX: { x: 0, y: 0, z: -1 },
    radius: ri,
    length: w,
    outward: false,
    startAngle: 0,
    endAngle: Math.PI * 0.5,
  });

  // Right bend cylinders centered at (outW - ro, 0..w, ro): axis +Y, refX +X -> local Y = (+Y)x(+X) = -Z!
  // At u = 0 -> +X (outW, y, ro); at u = PI/2 -> -Z (outW - ro, y, 0)!
  faces.push({
    kind: 'cylinder',
    origin: { x: outW - ro, y: 0, z: ro },
    axis: { x: 0, y: 1, z: 0 },
    refX: { x: 1, y: 0, z: 0 },
    radius: ro,
    length: w,
    outward: true,
    startAngle: 0,
    endAngle: Math.PI * 0.5,
  });
  faces.push({
    kind: 'cylinder',
    origin: { x: outW - ro, y: 0, z: ro },
    axis: { x: 0, y: 1, z: 0 },
    refX: { x: 1, y: 0, z: 0 },
    radius: ri,
    length: w,
    outward: false,
    startAngle: 0,
    endAngle: Math.PI * 0.5,
  });

  return faces;
}

export function buildBracketAssemblyIR(
  input: BracketDesignInput,
  result: BracketDesignResult,
  unit: UnitSystem
): CadAssemblyIR {
  const title = `Bracket ${input.bracketType.toUpperCase()} T${input.thickness}${unit}`;

  if (input.bracketType === 'l-bracket') {
    return {
      title,
      unit,
      bodies: [
        {
          name: 'Formed_L_Bracket',
          colorIndex: 4,
          level: 1,
          faces: buildFormedLBracketFaces(input),
        },
      ],
      centerlines: [],
    };
  }

  if (input.bracketType === 'clevis-u') {
    return {
      title,
      unit,
      bodies: [
        {
          name: 'Formed_U_Clevis',
          colorIndex: 4,
          level: 1,
          faces: buildFormedClevisUFaces(input),
        },
      ],
      centerlines: [],
    };
  }

  // Flat-plate brackets (tube-tab, corner-gusset, tube-saddle-gusset)
  const t = Math.max(0.1, input.thickness);
  const holes: PlanarHoleSpec[] = result.flatHoles.map((h) => ({
    cx: h.x,
    cy: h.y,
    radius: h.dia * 0.5,
  }));

  if (input.bracketType === 'corner-gusset' && input.includeFlangeLip && result.bendLines.length > 0) {
    // Build the triangular gusset web (trimmed at the hypotenuse) + folded 90° stiffener lip body
    const angleRad = Math.max(20, Math.min(160, input.jointAngleDeg)) * DEG2RAD;
    const tipAx = input.width;
    const tipAy = 0;
    const tipBx = input.height * Math.cos(angleRad);
    const tipBy = input.height * Math.sin(angleRad);
    const notch = Math.max(0, input.weldReliefNotch);
    const webPts: Vec2[] = [];
    if (notch > 0.01) {
      webPts.push({ x: notch, y: 0 }, { x: tipAx, y: tipAy }, { x: tipBx, y: tipBy }, { x: notch * Math.cos(angleRad), y: notch * Math.sin(angleRad) });
    } else {
      webPts.push({ x: 0, y: 0 }, { x: tipAx, y: tipAy }, { x: tipBx, y: tipBy });
    }

    // Outward normal along hypotenuse
    const hypDx = tipBx - tipAx;
    const hypDy = tipBy - tipAy;
    const hypLen = Math.hypot(hypDx, hypDy) || 1;
    let outX = hypDy / hypLen;
    let outY = -hypDx / hypLen;
    if (outX * -tipAx + outY * -tipAy > 0) {
      outX = -outX;
      outY = -outY;
    }

    const lipPts: Vec2[] = [
      { x: tipAx, y: tipAy },
      { x: tipAx + outX * t, y: tipAy + outY * t },
      { x: tipBx + outX * t, y: tipBy + outY * t },
      { x: tipBx, y: tipBy },
    ];
    const lipH = Math.max(t * 2, input.flangeLipWidth);

    const webHoles: PlanarHoleSpec[] = input.includeLighteningHole
      ? [{ cx: (tipAx + tipBx) / 3, cy: tipBy / 3, radius: input.lighteningHoleDia * 0.5 }]
      : [];

    return {
      title,
      unit,
      bodies: [
        {
          name: 'Corner_Gusset_Web',
          colorIndex: 4,
          level: 1,
          faces: buildExtrudedPolygonFaces(webPts, webHoles, 0, t),
        },
        {
          name: 'Gusset_Stiffener_Lip',
          colorIndex: 3,
          level: 2,
          faces: buildExtrudedPolygonFaces(lipPts, [], 0, lipH),
        },
      ],
      centerlines: [],
    };
  }

  const faces = buildExtrudedPolygonFaces(result.flatOutlinePts, holes, 0, t);
  const bodyName =
    input.bracketType === 'tube-tab'
      ? 'Tube_Mount_Tab'
      : input.bracketType === 'tube-saddle-gusset'
        ? 'Tube_Saddle_Gusset'
        : 'Corner_Gusset';

  return {
    title,
    unit,
    bodies: [{ name: bodyName, colorIndex: 4, level: 1, faces }],
    centerlines: [],
  };
}

// ============================================================================
// PART 4: PUBLIC SERIALIZERS & DOWNLOAD TRIGGERS
// ============================================================================

export function serializeAssemblyToStep(ir: CadAssemblyIR, filename: string): string {
  const writer = new StepAp214Writer();
  return writer.buildAssembly(ir, filename);
}

export function serializeAssemblyToIges(ir: CadAssemblyIR, filename: string): string {
  const writer = new Iges53Writer();
  return writer.buildAssembly(ir, filename);
}

function triggerTextDownload(filename: string, content: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 15000);
}

export function buildTubeStepIgesString(
  input: TubeBendInput,
  result: TubeBendResult,
  unit: UnitSystem,
  format: StepIgesFormat
): { filename: string; content: string } {
  const ir = buildTubeAssemblyIR(input, result, unit);
  const ext = format === 'step' ? 'step' : 'igs';
  const filename = `tube-routing-3d.${ext}`;
  const content =
    format === 'step'
      ? serializeAssemblyToStep(ir, filename)
      : serializeAssemblyToIges(ir, filename);
  return { filename, content };
}

export function exportTubeStepIges(
  input: TubeBendInput,
  result: TubeBendResult,
  unit: UnitSystem,
  format: StepIgesFormat
) {
  const { filename, content } = buildTubeStepIgesString(input, result, unit, format);
  triggerTextDownload(
    filename,
    content,
    format === 'step' ? 'application/step;charset=utf-8' : 'application/iges;charset=utf-8'
  );
}

export function buildCageStepIgesString(
  input: CageAssemblyInput,
  result: CageAssemblyResult,
  unit: UnitSystem,
  format: StepIgesFormat
): { filename: string; content: string } {
  const ir = buildCageAssemblyIR(input, result, unit);
  const ext = format === 'step' ? 'step' : 'igs';
  const slug = slugify(input.projectName);
  const filename = `${slug}-3d-assembly.${ext}`;
  const content =
    format === 'step'
      ? serializeAssemblyToStep(ir, filename)
      : serializeAssemblyToIges(ir, filename);
  return { filename, content };
}

export function exportCageStepIges(
  input: CageAssemblyInput,
  result: CageAssemblyResult,
  unit: UnitSystem,
  format: StepIgesFormat
) {
  const { filename, content } = buildCageStepIgesString(input, result, unit, format);
  triggerTextDownload(
    filename,
    content,
    format === 'step' ? 'application/step;charset=utf-8' : 'application/iges;charset=utf-8'
  );
}

export function buildJointStepIgesString(
  input: JointProfileInput,
  result: JointProfileResult,
  unit: UnitSystem,
  format: StepIgesFormat
): { filename: string; content: string } {
  const ir = buildJointAssemblyIR(input, result, unit);
  const ext = format === 'step' ? 'step' : 'igs';
  const base = result.dualEndEnabled
    ? `joint-dual-cope-${input.branch.shape}-${input.intersectionAngleDeg}deg`
    : `joint-cope-${input.branch.shape}-${input.intersectionAngleDeg}deg`;
  const filename = `${base}-3d.${ext}`;
  const content =
    format === 'step'
      ? serializeAssemblyToStep(ir, filename)
      : serializeAssemblyToIges(ir, filename);
  return { filename, content };
}

export function exportJointStepIges(
  input: JointProfileInput,
  result: JointProfileResult,
  unit: UnitSystem,
  format: StepIgesFormat
) {
  const { filename, content } = buildJointStepIgesString(input, result, unit, format);
  triggerTextDownload(
    filename,
    content,
    format === 'step' ? 'application/step;charset=utf-8' : 'application/iges;charset=utf-8'
  );
}

export function buildBracketStepIgesString(
  input: BracketDesignInput,
  result: BracketDesignResult,
  unit: UnitSystem,
  format: StepIgesFormat
): { filename: string; content: string } {
  const ir = buildBracketAssemblyIR(input, result, unit);
  const ext = format === 'step' ? 'step' : 'igs';
  const filename = `bracket-${input.bracketType}-3d.${ext}`;
  const content =
    format === 'step'
      ? serializeAssemblyToStep(ir, filename)
      : serializeAssemblyToIges(ir, filename);
  return { filename, content };
}

export function exportBracketStepIges(
  input: BracketDesignInput,
  result: BracketDesignResult,
  unit: UnitSystem,
  format: StepIgesFormat
) {
  const { filename, content } = buildBracketStepIgesString(input, result, unit, format);
  triggerTextDownload(
    filename,
    content,
    format === 'step' ? 'application/step;charset=utf-8' : 'application/iges;charset=utf-8'
  );
}

// ============================================================================
// PART 5: SHEET METAL BENDING & PLATE ROLLING 3D ANALYTICAL SOLID BUILDERS
// ============================================================================

export function buildSheetBendAssemblyIR(
  input: SheetBendInput,
  result: SheetBendResult,
  unit: UnitSystem
): CadAssemblyIR {
  const T = Math.max(unit === 'in' ? 0.005 : 0.1, input.thickness);
  const hT = T * 0.5;
  const W = Math.max(unit === 'in' ? 0.1 : 2, input.bendWidth);
  const faces: SolidFaceSpec[] = [];

  const flangeLengths = result.flatSegments
    .filter((s) => s.type === 'flange')
    .map((s) => Math.max(0, s.length));
  const numFlanges = Math.max(1, flangeLengths.length);
  const numBends = Math.min(result.bends.length, Math.max(0, numFlanges - 1));

  let cx = 0;
  let cy = 0;
  let psi = 0;
  const centerlinePts: Vec3[] = [{ x: 0, y: 0, z: W * 0.5 }];

  // Start thickness cap at x=0, y=0, psi=0 (normal = -T = (-1, 0, 0))
  {
    const nx = -Math.sin(psi);
    const ny = Math.cos(psi);
    const pBot0: Vec3 = { x: cx - nx * hT, y: cy - ny * hT, z: 0 };
    const pBotW: Vec3 = { x: cx - nx * hT, y: cy - ny * hT, z: W };
    const pTopW: Vec3 = { x: cx + nx * hT, y: cy + ny * hT, z: W };
    const pTop0: Vec3 = { x: cx + nx * hT, y: cy + ny * hT, z: 0 };
    faces.push({ kind: 'quad', p0: pBot0, p1: pBotW, p2: pTopW, p3: pTop0 });
  }

  for (let i = 0; i < numFlanges; i++) {
    const sLen = flangeLengths[i] ?? 0;
    const tx = Math.cos(psi);
    const ty = Math.sin(psi);
    const nx = -ty;
    const ny = tx;

    if (sLen > 1e-4) {
      const c0x = cx;
      const c0y = cy;
      const c1x = cx + tx * sLen;
      const c1y = cy + ty * sLen;

      const t0_0: Vec3 = { x: c0x + nx * hT, y: c0y + ny * hT, z: 0 };
      const t0_W: Vec3 = { x: c0x + nx * hT, y: c0y + ny * hT, z: W };
      const t1_W: Vec3 = { x: c1x + nx * hT, y: c1y + ny * hT, z: W };
      const t1_0: Vec3 = { x: c1x + nx * hT, y: c1y + ny * hT, z: 0 };

      const b0_0: Vec3 = { x: c0x - nx * hT, y: c0y - ny * hT, z: 0 };
      const b0_W: Vec3 = { x: c0x - nx * hT, y: c0y - ny * hT, z: W };
      const b1_W: Vec3 = { x: c1x - nx * hT, y: c1y - ny * hT, z: W };
      const b1_0: Vec3 = { x: c1x - nx * hT, y: c1y - ny * hT, z: 0 };

      // Top face (+N), Bottom face (-N), Side Z=0 (-Z), Side Z=W (+Z)
      faces.push(
        { kind: 'quad', p0: t0_0, p1: t0_W, p2: t1_W, p3: t1_0 },
        { kind: 'quad', p0: b0_0, p1: b1_0, p2: b1_W, p3: b0_W },
        { kind: 'quad', p0: b0_0, p1: t0_0, p2: t1_0, p3: b1_0 },
        { kind: 'quad', p0: b0_W, p1: b1_W, p2: t1_W, p3: t0_W }
      );

      cx = c1x;
      cy = c1y;
      centerlinePts.push({ x: cx, y: cy, z: W * 0.5 });
    }

    if (i < numBends) {
      const b = result.bends[i];
      const dir = b.direction === 'up' ? 1 : -1;
      const ri = Math.max(unit === 'in' ? 0.002 : 0.05, b.insideRadius);
      const ro = ri + T;
      const rCenter = ri + hT;
      const thetaRad = b.bendAngleDeg * DEG2RAD;

      const acx = cx + dir * -Math.sin(psi) * rCenter;
      const acy = cy + dir * Math.cos(psi) * rCenter;
      const startAng = Math.atan2(cy - acy, cx - acx);
      const endAng = startAng + dir * thetaRad;
      const aMin = dir > 0 ? startAng : endAng;
      const aMax = dir > 0 ? endAng : startAng;

      // Analytical cylindrical bend surfaces (outer + inner radii)
      faces.push(
        {
          kind: 'cylinder',
          origin: { x: acx, y: acy, z: 0 },
          axis: { x: 0, y: 0, z: 1 },
          refX: { x: 1, y: 0, z: 0 },
          radius: ro,
          length: W,
          outward: true,
          startAngle: aMin,
          endAngle: aMax,
        },
        {
          kind: 'cylinder',
          origin: { x: acx, y: acy, z: 0 },
          axis: { x: 0, y: 0, z: 1 },
          refX: { x: 1, y: 0, z: 0 },
          radius: ri,
          length: W,
          outward: false,
          startAngle: aMin,
          endAngle: aMax,
        }
      );

      // Analytical annular-sector side caps at Z=W (+Z normal) and Z=0 (-Z normal)
      faces.push(
        {
          kind: 'annular-sector',
          center: { x: acx, y: acy, z: W },
          normal: { x: 0, y: 0, z: 1 },
          refX: { x: 1, y: 0, z: 0 },
          outerRadius: ro,
          innerRadius: ri,
          startAngle: aMin,
          endAngle: aMax,
        },
        {
          kind: 'annular-sector',
          center: { x: acx, y: acy, z: 0 },
          normal: { x: 0, y: 0, z: -1 },
          refX: { x: 1, y: 0, z: 0 },
          outerRadius: ro,
          innerRadius: ri,
          startAngle: -aMax,
          endAngle: -aMin,
        }
      );

      const arcSteps = Math.max(4, Math.round(b.bendAngleDeg / 15));
      for (let s = 1; s <= arcSteps; s++) {
        const ang = startAng + dir * thetaRad * (s / arcSteps);
        centerlinePts.push({
          x: acx + Math.cos(ang) * rCenter,
          y: acy + Math.sin(ang) * rCenter,
          z: W * 0.5,
        });
      }

      psi += dir * thetaRad;
      cx = acx + Math.cos(endAng) * rCenter;
      cy = acy + Math.sin(endAng) * rCenter;
    }
  }

  // End thickness cap at final (cx, cy, psi) (normal = +T)
  {
    const nx = -Math.sin(psi);
    const ny = Math.cos(psi);
    const pBot0: Vec3 = { x: cx - nx * hT, y: cy - ny * hT, z: 0 };
    const pTop0: Vec3 = { x: cx + nx * hT, y: cy + ny * hT, z: 0 };
    const pTopW: Vec3 = { x: cx + nx * hT, y: cy + ny * hT, z: W };
    const pBotW: Vec3 = { x: cx - nx * hT, y: cy - ny * hT, z: W };
    faces.push({ kind: 'quad', p0: pBot0, p1: pTop0, p2: pTopW, p3: pBotW });
  }

  return {
    title: `Formed Sheet Metal ${result.bends.length}B T${T.toFixed(2)}${unit}`,
    unit,
    bodies: [
      {
        name: `Formed_Sheet_${result.bends.length}Bends`,
        colorIndex: 4,
        level: 1,
        faces,
      },
    ],
    centerlines: [
      {
        name: 'Sheet_Midplane',
        points: centerlinePts,
        level: 2,
      },
    ],
  };
}

export function buildPlateRollAssemblyIR(
  input: PlateRollInput,
  result: PlateRollResult,
  unit: UnitSystem
): CadAssemblyIR {
  const L = Math.max(unit === 'in' ? 0.2 : 5, input.length);
  const rMajOut = Math.max(1e-3, result.majorOD * 0.5);
  const rMajIn = Math.max(1e-4, Math.min(rMajOut - 1e-4, result.majorID * 0.5));
  const isCone = input.profileType === 'cone';
  const rMinOut = isCone ? Math.max(1e-3, result.minorOD * 0.5) : rMajOut;
  const rMinIn = isCone
    ? Math.max(1e-4, Math.min(rMinOut - 1e-4, result.minorID * 0.5))
    : rMajIn;

  const sweepDeg =
    input.profileType === 'cylinder'
      ? 360
      : Math.min(360, Math.max(15, input.sweepAngleDeg));
  const gapAngleRad =
    input.weldRootGap > 1e-4
      ? Math.min(0.35, input.weldRootGap / Math.max(0.5, result.majorMeanD * 0.5))
      : 0;
  const effectiveSweepRad = Math.max(0.15, sweepDeg * DEG2RAD - gapAngleRad);
  const isFullClosed = effectiveSweepRad >= Math.PI * 2 - 1e-4;

  const a0 = isFullClosed ? 0 : Math.PI * 0.5 + (Math.PI * 2 - effectiveSweepRad) * 0.5;
  const a1 = isFullClosed ? Math.PI * 2 : a0 + effectiveSweepRad;

  const faces: SolidFaceSpec[] = [];

  // Outer and inner rolled surfaces (CONICAL_SURFACE for cone, CYLINDRICAL_SURFACE for cylinder/arc)
  faces.push(
    {
      kind: 'cone',
      origin: { x: 0, y: 0, z: 0 },
      axis: { x: 0, y: 0, z: 1 },
      refX: { x: 1, y: 0, z: 0 },
      radiusBottom: rMajOut,
      radiusTop: rMinOut,
      length: L,
      outward: true,
      startAngle: a0,
      endAngle: a1,
    },
    {
      kind: 'cone',
      origin: { x: 0, y: 0, z: 0 },
      axis: { x: 0, y: 0, z: 1 },
      refX: { x: 1, y: 0, z: 0 },
      radiusBottom: rMajIn,
      radiusTop: rMinIn,
      length: L,
      outward: false,
      startAngle: a0,
      endAngle: a1,
    }
  );

  // End caps at Z=0 (-Z normal) and Z=L (+Z normal)
  if (isFullClosed) {
    faces.push(
      {
        kind: 'annular-plane',
        center: { x: 0, y: 0, z: 0 },
        normal: { x: 0, y: 0, z: -1 },
        refX: { x: 1, y: 0, z: 0 },
        outerRadius: rMajOut,
        innerRadius: rMajIn,
      },
      {
        kind: 'annular-plane',
        center: { x: 0, y: 0, z: L },
        normal: { x: 0, y: 0, z: 1 },
        refX: { x: 1, y: 0, z: 0 },
        outerRadius: rMinOut,
        innerRadius: rMinIn,
      }
    );
  } else {
    faces.push(
      {
        kind: 'annular-sector',
        center: { x: 0, y: 0, z: 0 },
        normal: { x: 0, y: 0, z: -1 },
        refX: { x: 1, y: 0, z: 0 },
        outerRadius: rMajOut,
        innerRadius: rMajIn,
        startAngle: -a1,
        endAngle: -a0,
      },
      {
        kind: 'annular-sector',
        center: { x: 0, y: 0, z: L },
        normal: { x: 0, y: 0, z: 1 },
        refX: { x: 1, y: 0, z: 0 },
        outerRadius: rMinOut,
        innerRadius: rMinIn,
        startAngle: a0,
        endAngle: a1,
      }
    );

    // Two longitudinal seam / edge faces bounding the open shell
    const c0 = Math.cos(a0);
    const s0 = Math.sin(a0);
    const c1 = Math.cos(a1);
    const s1 = Math.sin(a1);

    faces.push(
      {
        kind: 'quad',
        p0: { x: rMajIn * c0, y: rMajIn * s0, z: 0 },
        p1: { x: rMajOut * c0, y: rMajOut * s0, z: 0 },
        p2: { x: rMinOut * c0, y: rMinOut * s0, z: L },
        p3: { x: rMinIn * c0, y: rMinIn * s0, z: L },
      },
      {
        kind: 'quad',
        p0: { x: rMajOut * c1, y: rMajOut * s1, z: 0 },
        p1: { x: rMajIn * c1, y: rMajIn * s1, z: 0 },
        p2: { x: rMinIn * c1, y: rMinIn * s1, z: L },
        p3: { x: rMinOut * c1, y: rMinOut * s1, z: L },
      }
    );
  }

  const bodyName = isCone
    ? 'Rolled_Conical_Shell'
    : input.profileType === 'arc-segment'
      ? `Rolled_${Math.round(sweepDeg)}deg_Arc_Shell`
      : 'Rolled_Cylinder_Shell';

  return {
    title: `Rolled ${input.profileType.toUpperCase()} OD${result.majorOD.toFixed(1)}${isCone ? `-${result.minorOD.toFixed(1)}` : ''}${unit}`,
    unit,
    bodies: [
      {
        name: bodyName,
        colorIndex: 4,
        level: 1,
        faces,
      },
    ],
    centerlines: [
      {
        name: 'Roll_Axis',
        points: [
          { x: 0, y: 0, z: 0 },
          { x: 0, y: 0, z: L },
        ],
        level: 2,
      },
    ],
  };
}

export function buildSheetStepIgesString(
  input: SheetBendInput,
  result: SheetBendResult,
  unit: UnitSystem,
  format: StepIgesFormat
): { filename: string; content: string } {
  const ir = buildSheetBendAssemblyIR(input, result, unit);
  const ext = format === 'step' ? 'step' : 'igs';
  const filename = `sheet-formed-${result.bends.length}bends-3d.${ext}`;
  const content =
    format === 'step'
      ? serializeAssemblyToStep(ir, filename)
      : serializeAssemblyToIges(ir, filename);
  return { filename, content };
}

export function exportSheetStepIges(
  input: SheetBendInput,
  result: SheetBendResult,
  unit: UnitSystem,
  format: StepIgesFormat
) {
  const { filename, content } = buildSheetStepIgesString(input, result, unit, format);
  triggerTextDownload(
    filename,
    content,
    format === 'step' ? 'application/step;charset=utf-8' : 'application/iges;charset=utf-8'
  );
}

export function buildRollingStepIgesString(
  input: PlateRollInput,
  result: PlateRollResult,
  unit: UnitSystem,
  format: StepIgesFormat
): { filename: string; content: string } {
  const ir = buildPlateRollAssemblyIR(input, result, unit);
  const ext = format === 'step' ? 'step' : 'igs';
  const filename = `rolled-${input.profileType}-3d.${ext}`;
  const content =
    format === 'step'
      ? serializeAssemblyToStep(ir, filename)
      : serializeAssemblyToIges(ir, filename);
  return { filename, content };
}

export function exportRollingStepIges(
  input: PlateRollInput,
  result: PlateRollResult,
  unit: UnitSystem,
  format: StepIgesFormat
) {
  const { filename, content } = buildRollingStepIgesString(input, result, unit, format);
  triggerTextDownload(
    filename,
    content,
    format === 'step' ? 'application/step;charset=utf-8' : 'application/iges;charset=utf-8'
  );
}

// ============================================================================
// PART 5: PANEL FORMING, SHRINK & STRETCH, AND WORKSHOP FAB 3D CAD BUILDERS
// ============================================================================

/**
 * Panel Forming 3D solid (bead-roll ribbed panel, dimple-die flared sheet,
 * or joggle-lap panel with true plug-weld cylindrical bores).
 */
export function buildPanelFormingAssemblyIR(
  input: PanelFormingInput,
  result: PanelFormingResult,
  unit: UnitSystem
): CadAssemblyIR {
  const minVal = unit === 'in' ? 0.01 : 0.25;
  const T = Math.max(minVal, input.thickness);
  const L = Math.max(unit === 'in' ? 0.5 : 10, result.cutLength);
  const faces: SolidFaceSpec[] = [];
  const centerlines: CenterlinePolylineSpec[] = [];

  if (input.mode === 'dimple-die') {
    const W = Math.max(unit === 'in' ? 0.5 : 10, result.cutWidth);
    const flareDeg = Math.min(60, Math.max(20, input.dimpleFlareAngleDeg || 37));
    const flareRad = flareDeg * DEG2RAD;
    const depth = Math.max(T * 1.1, input.dimpleDepth);

    const validDimples = result.dimples.filter((d) => {
      const rBell = d.bellDia * 0.5;
      const rPilot = d.pilotDia * 0.5;
      return (
        rBell > rPilot + 1e-4 &&
        d.x - rBell > 1e-3 &&
        d.x + rBell < W - 1e-3 &&
        d.y - rBell > 1e-3 &&
        d.y + rBell < L - 1e-3
      );
    });

    const bellHoles: PlanarHoleSpec[] = validDimples.map((d) => ({
      cx: d.x,
      cy: d.y,
      radius: d.bellDia * 0.5,
    }));

    // Flat sheet plate with circular bell cutouts matching the flare rim diameter
    faces.push(
      ...buildExtrudedPolygonFaces(
        [
          { x: 0, y: 0 },
          { x: W, y: 0 },
          { x: W, y: L },
          { x: 0, y: L },
        ],
        bellHoles,
        0,
        T
      )
    );

    // Note: buildExtrudedPolygonFaces emitted inner vertical cylindrical bores at R_bell;
    // instead of duplicating faces, build only top, bottom, and perimeter walls cleanly, then
    // connect top/bottom R_bell edges directly via conical dimple flares + pilot bore cylinder!
    faces.length = 0;
    const sheetPoly: Vec2[] = [
      { x: 0, y: 0 },
      { x: W, y: 0 },
      { x: W, y: L },
      { x: 0, y: L },
    ];
    faces.push({
      kind: 'plane',
      origin: { x: 0, y: 0, z: T },
      normal: { x: 0, y: 0, z: 1 },
      refX: { x: 1, y: 0, z: 0 },
      outerLoop2D: sheetPoly,
      innerCircles2D: bellHoles,
    });
    faces.push({
      kind: 'plane',
      origin: { x: 0, y: 0, z: 0 },
      normal: { x: 0, y: 0, z: -1 },
      refX: { x: 1, y: 0, z: 0 },
      outerLoop2D: sheetPoly
        .slice()
        .reverse()
        .map((p) => ({ x: p.x, y: -p.y })),
      innerCircles2D: bellHoles.map((h) => ({ cx: h.cx, cy: -h.cy, radius: h.radius })),
    });
    for (let i = 0; i < 4; i++) {
      const a = sheetPoly[i];
      const b = sheetPoly[(i + 1) % 4];
      faces.push({
        kind: 'quad',
        p0: { x: a.x, y: a.y, z: 0 },
        p1: { x: b.x, y: b.y, z: 0 },
        p2: { x: b.x, y: b.y, z: T },
        p3: { x: a.x, y: a.y, z: T },
      });
    }

    // Conical flare walls + pilot hole bore per dimple
    for (const d of validDimples) {
      const rBell = d.bellDia * 0.5;
      const rPilot = d.pilotDia * 0.5;
      // Top flared cone (faces +Z / inward -> outward: false)
      faces.push({
        kind: 'cone',
        origin: { x: d.x, y: d.y, z: T - depth },
        axis: { x: 0, y: 0, z: 1 },
        refX: { x: 1, y: 0, z: 0 },
        radiusBottom: rPilot,
        radiusTop: rBell,
        length: depth,
        outward: false,
      });
      // Bottom flared cone (faces -Z / outward -> outward: true)
      faces.push({
        kind: 'cone',
        origin: { x: d.x, y: d.y, z: -depth },
        axis: { x: 0, y: 0, z: 1 },
        refX: { x: 1, y: 0, z: 0 },
        radiusBottom: rPilot,
        radiusTop: rBell,
        length: depth,
        outward: true,
      });
      // Inner pilot hole cylinder wall
      faces.push({
        kind: 'cylinder',
        origin: { x: d.x, y: d.y, z: -depth },
        axis: { x: 0, y: 0, z: 1 },
        refX: { x: 1, y: 0, z: 0 },
        radius: rPilot,
        length: T,
        outward: false,
      });
      centerlines.push({
        name: `Dimple_${d.id}`,
        points: [
          { x: d.x, y: d.y, z: -depth - T },
          { x: d.x, y: d.y, z: T * 2 },
        ],
        level: 2,
      });
    }
    void flareRad;
  } else if (input.mode === 'joggle-lap') {
    const W = Math.max(unit === 'in' ? 0.5 : 10, result.finishedWidth);
    const stepD = Math.max(minVal * 0.5, input.joggleDepth);
    const lapW = Math.min(W * 0.65, Math.max(unit === 'in' ? 0.25 : 6, input.joggleLapWidth));
    const rampL = Math.min(
      Math.max(stepD * 1.2, input.joggleRampLength),
      Math.max(stepD, W - lapW - minVal)
    );
    const x0 = 0;
    const x1 = lapW;
    const x2 = lapW + rampL;
    const x3 = W;

    const validPlugHoles: PlanarHoleSpec[] = input.includePlugHoles
      ? result.plugHoles
          .filter(
            (p) =>
              p.x - p.dia * 0.5 > x0 + 1e-4 &&
              p.x + p.dia * 0.5 < x1 - 1e-4 &&
              p.y - p.dia * 0.5 > 1e-4 &&
              p.y + p.dia * 0.5 < L - 1e-4
          )
          .map((p) => ({ cx: p.x, cy: p.y, radius: p.dia * 0.5 }))
      : [];

    // 1) Stepped lap flat zone [x0..x1] at Z=[-stepD .. -stepD+T] with true plug-weld holes
    const lapTopLoop: Vec2[] = [
      { x: x0, y: 0 },
      { x: x1, y: 0 },
      { x: x1, y: L },
      { x: x0, y: L },
    ];
    faces.push({
      kind: 'plane',
      origin: { x: 0, y: 0, z: -stepD + T },
      normal: { x: 0, y: 0, z: 1 },
      refX: { x: 1, y: 0, z: 0 },
      outerLoop2D: lapTopLoop,
      innerCircles2D: validPlugHoles,
    });
    faces.push({
      kind: 'plane',
      origin: { x: 0, y: 0, z: -stepD },
      normal: { x: 0, y: 0, z: -1 },
      refX: { x: 1, y: 0, z: 0 },
      outerLoop2D: lapTopLoop
        .slice()
        .reverse()
        .map((p) => ({ x: p.x, y: -p.y })),
      innerCircles2D: validPlugHoles.map((h) => ({ cx: h.cx, cy: -h.cy, radius: h.radius })),
    });
    for (const hl of validPlugHoles) {
      faces.push({
        kind: 'cylinder',
        origin: { x: hl.cx, y: hl.cy, z: -stepD },
        axis: { x: 0, y: 0, z: 1 },
        refX: { x: 1, y: 0, z: 0 },
        radius: hl.radius,
        length: T,
        outward: false,
      });
    }

    // 2) Ramp transition [x1..x2] and upper flush skin [x2..x3] top & bottom planes
    faces.push(
      // Ramp top (+tangent toward +Z)
      {
        kind: 'quad',
        p0: { x: x1, y: 0, z: -stepD + T },
        p1: { x: x2, y: 0, z: T },
        p2: { x: x2, y: L, z: T },
        p3: { x: x1, y: L, z: -stepD + T },
      },
      // Ramp bottom (-Z outward)
      {
        kind: 'quad',
        p0: { x: x2, y: 0, z: 0 },
        p1: { x: x1, y: 0, z: -stepD },
        p2: { x: x1, y: L, z: -stepD },
        p3: { x: x2, y: L, z: 0 },
      },
      // Upper flush skin top (z = T)
      {
        kind: 'quad',
        p0: { x: x2, y: 0, z: T },
        p1: { x: x3, y: 0, z: T },
        p2: { x: x3, y: L, z: T },
        p3: { x: x2, y: L, z: T },
      },
      // Upper flush skin bottom (z = 0)
      {
        kind: 'quad',
        p0: { x: x3, y: 0, z: 0 },
        p1: { x: x2, y: 0, z: 0 },
        p2: { x: x2, y: L, z: 0 },
        p3: { x: x3, y: L, z: 0 },
      },
      // Left wall (x = x0, normal -X)
      {
        kind: 'quad',
        p0: { x: x0, y: 0, z: -stepD },
        p1: { x: x0, y: L, z: -stepD },
        p2: { x: x0, y: L, z: -stepD + T },
        p3: { x: x0, y: 0, z: -stepD + T },
      },
      // Right wall (x = x3, normal +X)
      {
        kind: 'quad',
        p0: { x: x3, y: 0, z: 0 },
        p1: { x: x3, y: 0, z: T },
        p2: { x: x3, y: L, z: T },
        p3: { x: x3, y: L, z: 0 },
      }
    );

    // Front (Y=0) & Back (Y=L) X-Z profile end caps
    const joggleXZ: Vec2[] = [
      { x: x0, y: -stepD },
      { x: x1, y: -stepD },
      { x: x2, y: 0 },
      { x: x3, y: 0 },
      { x: x3, y: T },
      { x: x2, y: T },
      { x: x1, y: -stepD + T },
      { x: x0, y: -stepD + T },
    ];
    faces.push({
      kind: 'plane',
      origin: { x: 0, y: 0, z: 0 },
      normal: { x: 0, y: -1, z: 0 },
      refX: { x: 1, y: 0, z: 0 },
      outerLoop2D: joggleXZ,
    });
    faces.push({
      kind: 'plane',
      origin: { x: 0, y: L, z: 0 },
      normal: { x: 0, y: 1, z: 0 },
      refX: { x: 1, y: 0, z: 0 },
      outerLoop2D: joggleXZ
        .slice()
        .reverse()
        .map((p) => ({ x: p.x, y: -p.y })),
    });
  } else {
    // Bead-roll panel: sweep crossSectionBottomPts / crossSectionTopPts along Y=[0..L]
    // with optional smooth fade-out at beadEndSetback so start/end match flat stock ends
    const bot = result.crossSectionBottomPts;
    const top = result.crossSectionTopPts;
    const nPts = Math.min(bot.length, top.length);
    if (nPts >= 2) {
      const startY = result.beads[0]?.startY ?? 0;
      const endY = result.beads[0]?.endY ?? L;
      const useFadedEnds = startY > minVal && endY < L - minVal && endY > startY + minVal;

      const flatBotZ = bot.map((p, idx) =>
        input.beadProfile === 'step-flange' && idx > nPts * 0.5 ? p.y * 0 : 0
      );
      const flatTopZ = flatBotZ.map((z) => z + T);

      interface BeadStation {
        y: number;
        zBot: number[];
        zTop: number[];
      }

      const stations: BeadStation[] = useFadedEnds
        ? [
            { y: 0, zBot: flatBotZ, zTop: flatTopZ },
            { y: startY, zBot: bot.map((p) => p.y), zTop: top.map((p) => p.y) },
            { y: endY, zBot: bot.map((p) => p.y), zTop: top.map((p) => p.y) },
            { y: L, zBot: flatBotZ, zTop: flatTopZ },
          ]
        : [
            { y: 0, zBot: bot.map((p) => p.y), zTop: top.map((p) => p.y) },
            { y: L, zBot: bot.map((p) => p.y), zTop: top.map((p) => p.y) },
          ];

      for (let s = 0; s < stations.length - 1; s++) {
        const s0 = stations[s];
        const s1 = stations[s + 1];
        for (let i = 0; i < nPts - 1; i++) {
          const xA = bot[i].x;
          const xB = bot[i + 1].x;
          // Top skin quad (+Z)
          faces.push({
            kind: 'quad',
            p0: { x: xA, y: s0.y, z: s0.zTop[i] },
            p1: { x: xB, y: s0.y, z: s0.zTop[i + 1] },
            p2: { x: xB, y: s1.y, z: s1.zTop[i + 1] },
            p3: { x: xA, y: s1.y, z: s1.zTop[i] },
          });
          // Bottom skin quad (-Z)
          faces.push({
            kind: 'quad',
            p0: { x: xB, y: s0.y, z: s0.zBot[i + 1] },
            p1: { x: xA, y: s0.y, z: s0.zBot[i] },
            p2: { x: xA, y: s1.y, z: s1.zBot[i] },
            p3: { x: xB, y: s1.y, z: s1.zBot[i + 1] },
          });
        }
        // Left edge wall (i=0, normal -X) & Right edge wall (i=nPts-1, normal +X)
        const xLeft = bot[0].x;
        const xRight = bot[nPts - 1].x;
        faces.push(
          {
            kind: 'quad',
            p0: { x: xLeft, y: s0.y, z: s0.zBot[0] },
            p1: { x: xLeft, y: s1.y, z: s1.zBot[0] },
            p2: { x: xLeft, y: s1.y, z: s1.zTop[0] },
            p3: { x: xLeft, y: s0.y, z: s0.zTop[0] },
          },
          {
            kind: 'quad',
            p0: { x: xRight, y: s0.y, z: s0.zBot[nPts - 1] },
            p1: { x: xRight, y: s0.y, z: s0.zTop[nPts - 1] },
            p2: { x: xRight, y: s1.y, z: s1.zTop[nPts - 1] },
            p3: { x: xRight, y: s1.y, z: s1.zBot[nPts - 1] },
          }
        );
      }

      // Front (Y=0) & Back (Y=L) closed profile end caps
      const firstSt = stations[0];
      const lastSt = stations[stations.length - 1];
      const frontXZ: Vec2[] = [];
      const backXZRaw: Vec2[] = [];
      for (let i = 0; i < nPts; i++) {
        frontXZ.push({ x: bot[i].x, y: firstSt.zBot[i] });
        backXZRaw.push({ x: bot[i].x, y: lastSt.zBot[i] });
      }
      for (let i = nPts - 1; i >= 0; i--) {
        frontXZ.push({ x: top[i].x, y: firstSt.zTop[i] });
        backXZRaw.push({ x: top[i].x, y: lastSt.zTop[i] });
      }
      faces.push({
        kind: 'plane',
        origin: { x: 0, y: 0, z: 0 },
        normal: { x: 0, y: -1, z: 0 },
        refX: { x: 1, y: 0, z: 0 },
        outerLoop2D: cleanPolygon2D(frontXZ),
      });
      faces.push({
        kind: 'plane',
        origin: { x: 0, y: L, z: 0 },
        normal: { x: 0, y: 1, z: 0 },
        refX: { x: 1, y: 0, z: 0 },
        outerLoop2D: cleanPolygon2D(
          backXZRaw
            .slice()
            .reverse()
            .map((p) => ({ x: p.x, y: -p.y }))
        ),
      });

      for (const b of result.beads) {
        centerlines.push({
          name: `Bead_Line_${b.index}`,
          points: [
            { x: b.centerX, y: b.startY, z: T + input.beadDepth },
            { x: b.centerX, y: b.endY, z: T + input.beadDepth },
          ],
          level: 2,
        });
      }
    }
  }

  return {
    title: `Panel Forming ${input.mode.toUpperCase()} ${result.cutWidth.toFixed(1)}x${result.cutLength.toFixed(1)}${unit}`,
    unit,
    bodies: [
      {
        name: `Formed_Panel_${input.mode.replace(/[^a-z0-9]/gi, '_')}`,
        colorIndex: 4,
        level: 1,
        faces,
      },
    ],
    centerlines,
  };
}

export function buildPanelFormingStepIgesString(
  input: PanelFormingInput,
  result: PanelFormingResult,
  unit: UnitSystem,
  format: StepIgesFormat
): { filename: string; content: string } {
  const ir = buildPanelFormingAssemblyIR(input, result, unit);
  const ext = format === 'step' ? 'step' : 'igs';
  const filename = `panel-${input.mode}-3d.${ext}`;
  const content =
    format === 'step'
      ? serializeAssemblyToStep(ir, filename)
      : serializeAssemblyToIges(ir, filename);
  return { filename, content };
}

export function exportPanelFormingStepIges(
  input: PanelFormingInput,
  result: PanelFormingResult,
  unit: UnitSystem,
  format: StepIgesFormat
) {
  const { filename, content } = buildPanelFormingStepIgesString(input, result, unit, format);
  triggerTextDownload(
    filename,
    content,
    format === 'step' ? 'application/step;charset=utf-8' : 'application/iges;charset=utf-8'
  );
}

/**
 * Curved Shrink & Stretch Profile 3D solid (L-angle or U-channel swept continuously along
 * shrink, stretch, or compound S-curve heel & flange path).
 */
export function buildShrinkStretchAssemblyIR(
  input: ShrinkStretchInput,
  result: ShrinkStretchResult,
  unit: UnitSystem
): CadAssemblyIR {
  const minT = unit === 'in' ? 0.01 : 0.25;
  const T = Math.max(minT, input.thickness);
  const flangeW = Math.max(T * 2.5, input.flangeWidth);
  const webH = Math.max(T * 2.5, input.webHeight);
  const heelPts = result.formedHeelPts;
  const edgePts = result.formedEdgePts;
  const faces: SolidFaceSpec[] = [];
  const centerlines: CenterlinePolylineSpec[] = [];

  if (heelPts.length >= 2 && edgePts.length === heelPts.length) {
    // Subsample evenly up to ~64 stations for crisp smooth B-rep without bloating file size
    const step = Math.max(1, Math.floor(heelPts.length / 60));
    const idxList: number[] = [];
    for (let i = 0; i < heelPts.length; i += step) idxList.push(i);
    if (idxList[idxList.length - 1] !== heelPts.length - 1) {
      idxList.push(heelPts.length - 1);
    }

    const stationLoops: Vec3[][] = [];
    const heelCL: Vec3[] = [];

    for (const idx of idxList) {
      const H = heelPts[idx];
      const E = edgePts[idx];
      const dx = E.x - H.x;
      const dy = E.y - H.y;
      const dLen = Math.hypot(dx, dy) || 1;
      const fx = dx / dLen;
      const fy = dy / dLen;
      const pt = (fOff: number, zVal: number): Vec3 => ({
        x: H.x + fx * fOff,
        y: H.y + fy * fOff,
        z: zVal,
      });

      heelCL.push({ x: H.x, y: H.y, z: 0 });

      // Cross-section polygon ordered CCW when looking from station[0] along +tangent
      // (so fDir x +Z = +tangent -> loop goes: (flange,0) -> (flange,T) -> (0,T) -> ...)
      if (input.sectionType === 'u-channel') {
        stationLoops.push([
          pt(flangeW, 0),
          pt(flangeW, T),
          pt(0, T),
          pt(0, webH - T),
          pt(flangeW, webH - T),
          pt(flangeW, webH),
          pt(-T, webH),
          pt(-T, 0),
        ]);
      } else {
        stationLoops.push([
          pt(flangeW, 0),
          pt(flangeW, T),
          pt(0, T),
          pt(0, webH),
          pt(-T, webH),
          pt(-T, 0),
        ]);
      }
    }

    const kVerts = stationLoops[0].length;
    for (let s = 0; s < stationLoops.length - 1; s++) {
      const ringA = stationLoops[s];
      const ringB = stationLoops[s + 1];
      for (let j = 0; j < kVerts; j++) {
        const jn = (j + 1) % kVerts;
        faces.push({
          kind: 'quad',
          p0: ringA[j],
          p1: ringA[jn],
          p2: ringB[jn],
          p3: ringB[j],
        });
      }
    }

    // Start (s=0, outward normal = -tangent) and End (s=last, outward normal = +tangent) end caps
    const s0 = stationLoops[0];
    const sLast = stationLoops[stationLoops.length - 1];
    const tan0 = vSub(s0[0], stationLoops[1][0]); // -tangent
    const tanLast = vSub(sLast[0], stationLoops[stationLoops.length - 2][0]); // +tangent

    // Use convex-split rectangles for L/U caps so non-convex section loops never self-intersect in STEP polygons
    const emitConvexCap = (ring: Vec3[], wantOutwardDir: Vec3) => {
      const addOrientedQuad = (a: Vec3, b: Vec3, c: Vec3, d: Vec3) => {
        const n = vCross(vSub(b, a), vSub(d, a));
        faces.push(
          vDot(n, wantOutwardDir) >= 0
            ? { kind: 'quad', p0: a, p1: b, p2: c, p3: d }
            : { kind: 'quad', p0: a, p1: d, p2: c, p3: b }
        );
      };
      if (ring.length === 8) {
        // 0=(fw,0), 1=(fw,T), 2=(0,T), 3=(0,wh-T), 4=(fw,wh-T), 5=(fw,wh), 6=(-T,wh), 7=(-T,0)
        const cornerBot: Vec3 = { x: ring[2].x, y: ring[2].y, z: 0 };
        const cornerTop: Vec3 = { x: ring[3].x, y: ring[3].y, z: ring[5].z };
        addOrientedQuad(ring[0], ring[1], ring[2], cornerBot);
        addOrientedQuad(cornerBot, cornerTop, ring[6], ring[7]);
        addOrientedQuad(ring[3], ring[4], ring[5], cornerTop);
      } else if (ring.length === 6) {
        // 0=(fw,0), 1=(fw,T), 2=(0,T), 3=(0,wh), 4=(-T,wh), 5=(-T,0)
        const cornerBot: Vec3 = { x: ring[2].x, y: ring[2].y, z: 0 };
        addOrientedQuad(ring[0], ring[1], ring[2], cornerBot);
        addOrientedQuad(cornerBot, ring[3], ring[4], ring[5]);
      }
    };

    emitConvexCap(s0, tan0);
    emitConvexCap(sLast, tanLast);

    centerlines.push({
      name: 'Formed_Heel_Curve',
      points: heelCL,
      level: 2,
    });
  }

  return {
    title: `Shrink/Stretch ${input.mode.toUpperCase()} ${input.sectionType.toUpperCase()} R${result.primaryZone.heelRadius.toFixed(0)}${unit}`,
    unit,
    bodies: [
      {
        name: `Curved_${input.sectionType.replace(/[^a-z0-9]/gi, '_')}_${input.mode.replace(/[^a-z0-9]/gi, '_')}`,
        colorIndex: input.mode === 'stretch' ? 3 : 4,
        level: 1,
        faces,
      },
    ],
    centerlines,
  };
}

export function buildShrinkStretchStepIgesString(
  input: ShrinkStretchInput,
  result: ShrinkStretchResult,
  unit: UnitSystem,
  format: StepIgesFormat
): { filename: string; content: string } {
  const ir = buildShrinkStretchAssemblyIR(input, result, unit);
  const ext = format === 'step' ? 'step' : 'igs';
  const filename = `shrink-stretch-${input.sectionType}-${input.mode}-3d.${ext}`;
  const content =
    format === 'step'
      ? serializeAssemblyToStep(ir, filename)
      : serializeAssemblyToIges(ir, filename);
  return { filename, content };
}

export function exportShrinkStretchStepIges(
  input: ShrinkStretchInput,
  result: ShrinkStretchResult,
  unit: UnitSystem,
  format: StepIgesFormat
) {
  const { filename, content } = buildShrinkStretchStepIgesString(input, result, unit, format);
  triggerTextDownload(
    filename,
    content,
    format === 'step' ? 'application/step;charset=utf-8' : 'application/iges;charset=utf-8'
  );
}

/**
 * Wishbone / 4-Link Jig Board 3D Multi-Body Assembly (Drilled Jig Plate + Dowel Pins + Cut Tube Legs).
 */
export function buildWishboneJigAssemblyIR(
  input: WishboneJigInput,
  result: WishboneJigResult,
  unit: UnitSystem
): CadAssemblyIR {
  const sc = unit === 'in' ? 1 / 25.4 : 1;
  const s = (mm: number) => mm * sc;

  const isAArm = input.mode === 'a-arm-wishbone';
  const pins = isAArm
    ? [
        { name: 'Pin_A_Inner_Front', pt: result.pinA },
        { name: 'Pin_B_Inner_Rear', pt: result.pinB },
        { name: 'Pin_Apex_Outer', pt: result.pinApex },
      ]
    : [
        { name: 'Pin_Inner', pt: result.pinA },
        { name: 'Pin_Outer', pt: result.pinApex },
      ];

  const padMm = 35;
  const allXs = pins.map((p) => p.pt.x);
  const allYs = pins.map((p) => p.pt.y);
  const minX = s(Math.min(...allXs) - padMm);
  const maxX = s(Math.max(...allXs) + padMm);
  const minY = s(Math.min(...allYs) - padMm);
  const maxY = s(Math.max(...allYs) + padMm);
  const plateThick = s(10);
  const pinR = s(Math.max(3, input.boltDiaMm * 0.5));
  const tubeOd = s(Math.max(10, input.tubeOdMm));
  const tubeWall = s(Math.max(0.8, input.tubeWallMm));
  const pinTopZ = tubeOd + s(10);
  const tubeCenterZ = tubeOd * 0.5 + s(4);

  const plateHoles: PlanarHoleSpec[] = pins.map((p) => ({
    cx: s(p.pt.x),
    cy: s(p.pt.y),
    radius: pinR,
  }));

  const bodies: SolidBodySpec[] = [
    {
      name: 'Jig_Fixture_Baseplate',
      colorIndex: 1,
      level: 1,
      faces: buildExtrudedPolygonFaces(
        [
          { x: minX, y: minY },
          { x: maxX, y: minY },
          { x: maxX, y: maxY },
          { x: minX, y: maxY },
        ],
        plateHoles,
        -plateThick,
        0
      ),
    },
  ];

  // Dowel Alignment Pins
  pins.forEach((p, idx) => {
    const cx = s(p.pt.x);
    const cy = s(p.pt.y);
    bodies.push({
      name: p.name,
      colorIndex: 2,
      level: 2 + idx,
      faces: [
        {
          kind: 'cylinder',
          origin: { x: cx, y: cy, z: -plateThick },
          axis: { x: 0, y: 0, z: 1 },
          refX: { x: 1, y: 0, z: 0 },
          radius: pinR,
          length: pinTopZ + plateThick,
          outward: true,
        },
        {
          kind: 'annular-plane',
          center: { x: cx, y: cy, z: -plateThick },
          normal: { x: 0, y: 0, z: -1 },
          refX: { x: 1, y: 0, z: 0 },
          outerRadius: pinR,
          innerRadius: 0,
        },
        {
          kind: 'annular-plane',
          center: { x: cx, y: cy, z: pinTopZ },
          normal: { x: 0, y: 0, z: 1 },
          refX: { x: 1, y: 0, z: 0 },
          outerRadius: pinR,
          innerRadius: 0,
        },
      ],
    });
  });

  // Cut tube leg builder (straight analytical hollow cylinder positioned at tubeCenterZ)
  const addTubeLeg = (
    name: string,
    startMm: { x: number; y: number },
    endMm: { x: number; y: number },
    level: number
  ) => {
    const dx = s(endMm.x - startMm.x);
    const dy = s(endMm.y - startMm.y);
    const len = Math.hypot(dx, dy);
    if (len < 1e-4) return;
    const built = buildAnalyticalRoundTubeFaces(
      { x: s(startMm.x), y: s(startMm.y), z: tubeCenterZ },
      { x: dx / len, y: dy / len, z: 0 },
      { x: 0, y: 0, z: 1 },
      tubeOd,
      tubeWall,
      [],
      len
    );
    bodies.push({
      name,
      colorIndex: 4,
      level,
      faces: built.faces,
    });
  };

  addTubeLeg('Front_Cut_Tube', result.frontTubeStart, result.frontTubeEnd, 6);
  if (isAArm) {
    addTubeLeg('Rear_Cut_Tube', result.rearTubeStart, result.rearTubeEnd, 7);
  }

  return {
    title: `Wishbone Jig ${isAArm ? 'A-ARM' : '4-LINK'} OD${tubeOd.toFixed(1)}${unit}`,
    unit,
    bodies,
    centerlines: pins.length >= 2
      ? [
          {
            name: 'Pin_Centerlines',
            points: isAArm
              ? [
                  { x: s(result.pinA.x), y: s(result.pinA.y), z: tubeCenterZ },
                  { x: s(result.pinApex.x), y: s(result.pinApex.y), z: tubeCenterZ },
                  { x: s(result.pinB.x), y: s(result.pinB.y), z: tubeCenterZ },
                  { x: s(result.pinA.x), y: s(result.pinA.y), z: tubeCenterZ },
                ]
              : [
                  { x: s(result.pinA.x), y: s(result.pinA.y), z: tubeCenterZ },
                  { x: s(result.pinApex.x), y: s(result.pinApex.y), z: tubeCenterZ },
                ],
            level: 8,
          },
        ]
      : [],
  };
}

export function buildWishboneJigStepIgesString(
  input: WishboneJigInput,
  result: WishboneJigResult,
  unit: UnitSystem,
  format: StepIgesFormat
): { filename: string; content: string } {
  const ir = buildWishboneJigAssemblyIR(input, result, unit);
  const ext = format === 'step' ? 'step' : 'igs';
  const filename = `${input.mode}-jig-3d.${ext}`;
  const content =
    format === 'step'
      ? serializeAssemblyToStep(ir, filename)
      : serializeAssemblyToIges(ir, filename);
  return { filename, content };
}

export function exportWishboneJigStepIges(
  input: WishboneJigInput,
  result: WishboneJigResult,
  unit: UnitSystem,
  format: StepIgesFormat
) {
  const { filename, content } = buildWishboneJigStepIgesString(input, result, unit, format);
  triggerTextDownload(
    filename,
    content,
    format === 'step' ? 'application/step;charset=utf-8' : 'application/iges;charset=utf-8'
  );
}

/**
 * Square-to-Round Transition 3D Faceted Sheet Shell Solid (supports single full wrap or
 * 2 symmetrical brake-formed half-shells with sheet thickness).
 */
export function buildSquareToRoundAssemblyIR(
  input: SquareToRoundInput,
  _result: SquareToRoundResult,
  unit: UnitSystem
): CadAssemblyIR {
  const sc = unit === 'in' ? 1 / 25.4 : 1;
  const s = (mm: number) => mm * sc;

  const L = s(Math.max(30, input.rectLengthMm || 200));
  const W = s(Math.max(30, input.rectWidthMm || 140));
  const R = s(Math.max(20, input.roundDiaMm || 76.2)) * 0.5;
  const H = s(Math.max(25, input.heightMm || 130));
  const offX = s(Math.max(-input.rectLengthMm, Math.min(input.rectLengthMm, input.offsetXMm || 0)));
  const offY = s(Math.max(-input.rectWidthMm, Math.min(input.rectWidthMm, input.offsetYMm || 0)));
  const t = Math.min(Math.min(L, W, R) * 0.35, s(Math.max(0.5, Math.min(8, input.thicknessMm || 1.5))));
  const nDiv = Math.max(3, Math.min(10, Math.round(input.divisionsPerQuarter || 5)));

  const halfL = L * 0.5;
  const halfW = W * 0.5;
  const inHalfL = Math.max(t * 0.5, halfL - t);
  const inHalfW = Math.max(t * 0.5, halfW - t);
  const rIn = Math.max(t * 0.5, R - t);

  const M0o: Vec3 = { x: 0, y: -halfW, z: 0 };
  const C1o: Vec3 = { x: halfL, y: -halfW, z: 0 };
  const C2o: Vec3 = { x: halfL, y: halfW, z: 0 };
  const C3o: Vec3 = { x: -halfL, y: halfW, z: 0 };
  const C4o: Vec3 = { x: -halfL, y: -halfW, z: 0 };
  const M2o: Vec3 = { x: 0, y: halfW, z: 0 };

  const M0i: Vec3 = { x: 0, y: -inHalfW, z: 0 };
  const C1i: Vec3 = { x: inHalfL, y: -inHalfW, z: 0 };
  const C2i: Vec3 = { x: inHalfL, y: inHalfW, z: 0 };
  const C3i: Vec3 = { x: -inHalfL, y: inHalfW, z: 0 };
  const C4i: Vec3 = { x: -inHalfL, y: -inHalfW, z: 0 };
  const M2i: Vec3 = { x: 0, y: inHalfW, z: 0 };

  const circPt = (ang: number, rad: number): Vec3 => ({
    x: offX + rad * Math.cos(ang),
    y: offY + rad * Math.sin(ang),
    z: H,
  });

  type TriPair = { o: [Vec3, Vec3, Vec3]; i: [Vec3, Vec3, Vec3] };
  const buildShellBodies = (
    name: string,
    colorIndex: number,
    level: number,
    tris: TriPair[],
    seamEdges: Array<{ oB: Vec3; oT: Vec3; iT: Vec3; iB: Vec3 }>,
    closed: boolean
  ): SolidBodySpec => {
    const faces: SolidFaceSpec[] = [];
    const midPt: Vec3 = {
      x: offX,
      y: offY,
      z: H * 0.5,
    };

    const addTri = (a: Vec3, b: Vec3, c: Vec3, wantOutFromMid: boolean) => {
      const centroid = vScale(vAdd(a, vAdd(b, c)), 1 / 3);
      const n = vCross(vSub(b, a), vSub(c, a));
      const outDir = vSub(centroid, midPt);
      const align = vDot(n, outDir);
      const orientOk = wantOutFromMid ? align >= 0 : align < 0;
      if (orientOk) {
        faces.push({ kind: 'quad', p0: a, p1: b, p2: c, p3: c });
      } else {
        faces.push({ kind: 'quad', p0: a, p1: c, p2: b, p3: b });
      }
    };

    for (const tp of tris) {
      addTri(tp.o[0], tp.o[1], tp.o[2], true);
      addTri(tp.i[0], tp.i[1], tp.i[2], false);

      // Emit bottom Z=0 rim quad if edge (0,1) lies on Z=0
      if (Math.abs(tp.o[0].z) < 1e-5 && Math.abs(tp.o[1].z) < 1e-5) {
        faces.push({
          kind: 'quad',
          p0: tp.o[1],
          p1: tp.o[0],
          p2: tp.i[0],
          p3: tp.i[1],
        });
      }
      // Emit top Z=H collar rim quad if edge (1,2) lies on Z=H
      if (Math.abs(tp.o[1].z - H) < 1e-5 && Math.abs(tp.o[2].z - H) < 1e-5) {
        faces.push({
          kind: 'quad',
          p0: tp.o[1],
          p1: tp.o[2],
          p2: tp.i[2],
          p3: tp.i[1],
        });
      }
    }

    if (!closed) {
      for (const se of seamEdges) {
        const n = vCross(vSub(se.oT, se.oB), vSub(se.iB, se.oB));
        // Orient seam cap outward along tangent away from interior midpoint
        const capMid = vScale(vAdd(se.oB, se.oT), 0.5);
        const dir = vSub(capMid, midPt);
        if (vDot(n, dir) >= 0) {
          faces.push({ kind: 'quad', p0: se.oB, p1: se.oT, p2: se.iT, p3: se.iB });
        } else {
          faces.push({ kind: 'quad', p0: se.oB, p1: se.iB, p2: se.iT, p3: se.oT });
        }
      }
    }

    return { name, colorIndex, level, faces };
  };

  const addCornerFan = (
    list: TriPair[],
    cornerO: Vec3,
    cornerI: Vec3,
    aStartDeg: number,
    aEndDeg: number
  ) => {
    for (let k = 0; k < nDiv; k++) {
      const a0 = (aStartDeg + ((aEndDeg - aStartDeg) * k) / nDiv) * DEG2RAD;
      const a1 = (aStartDeg + ((aEndDeg - aStartDeg) * (k + 1)) / nDiv) * DEG2RAD;
      list.push({
        o: [cornerO, circPt(a0, R), circPt(a1, R)],
        i: [cornerI, circPt(a0, rIn), circPt(a1, rIn)],
      });
    }
  };

  const bodies: SolidBodySpec[] = [];
  const deg = (d: number) => d * DEG2RAD;

  if (input.splitTwoHalves) {
    // Half 1: M0 -> C1 -> C2 -> M2 (-90°..+90°)
    const t1: TriPair[] = [
      { o: [M0o, C1o, circPt(deg(-90), R)], i: [M0i, C1i, circPt(deg(-90), rIn)] },
    ];
    addCornerFan(t1, C1o, C1i, -90, 0);
    t1.push({ o: [C1o, C2o, circPt(0, R)], i: [C1i, C2i, circPt(0, rIn)] });
    addCornerFan(t1, C2o, C2i, 0, 90);
    t1.push({ o: [C2o, M2o, circPt(deg(90), R)], i: [C2i, M2i, circPt(deg(90), rIn)] });
    bodies.push(
      buildShellBodies(
        'Transition_Half_Shell_A',
        4,
        1,
        t1,
        [
          { oB: M0o, oT: circPt(deg(-90), R), iT: circPt(deg(-90), rIn), iB: M0i },
          { oB: M2o, oT: circPt(deg(90), R), iT: circPt(deg(90), rIn), iB: M2i },
        ],
        false
      )
    );

    // Half 2: M2 -> C3 -> C4 -> M0 (+90°..+270°)
    const t2: TriPair[] = [
      { o: [M2o, C3o, circPt(deg(90), R)], i: [M2i, C3i, circPt(deg(90), rIn)] },
    ];
    addCornerFan(t2, C3o, C3i, 90, 180);
    t2.push({ o: [C3o, C4o, circPt(deg(180), R)], i: [C3i, C4i, circPt(deg(180), rIn)] });
    addCornerFan(t2, C4o, C4i, 180, 270);
    t2.push({ o: [C4o, M0o, circPt(deg(270), R)], i: [C4i, M0i, circPt(deg(270), rIn)] });
    bodies.push(
      buildShellBodies(
        'Transition_Half_Shell_B',
        3,
        2,
        t2,
        [
          { oB: M2o, oT: circPt(deg(90), R), iT: circPt(deg(90), rIn), iB: M2i },
          { oB: M0o, oT: circPt(deg(270), R), iT: circPt(deg(270), rIn), iB: M0i },
        ],
        false
      )
    );
  } else {
    // Full 360° wrap
    const all: TriPair[] = [
      { o: [M0o, C1o, circPt(deg(-90), R)], i: [M0i, C1i, circPt(deg(-90), rIn)] },
    ];
    addCornerFan(all, C1o, C1i, -90, 0);
    all.push({ o: [C1o, C2o, circPt(0, R)], i: [C1i, C2i, circPt(0, rIn)] });
    addCornerFan(all, C2o, C2i, 0, 90);
    all.push({ o: [C2o, C3o, circPt(deg(90), R)], i: [C2i, C3i, circPt(deg(90), rIn)] });
    addCornerFan(all, C3o, C3i, 90, 180);
    all.push({ o: [C3o, C4o, circPt(deg(180), R)], i: [C3i, C4i, circPt(deg(180), rIn)] });
    addCornerFan(all, C4o, C4i, 180, 270);
    all.push({ o: [C4o, M0o, circPt(deg(270), R)], i: [C4i, M0i, circPt(deg(270), rIn)] });
    bodies.push(buildShellBodies('Square_To_Round_Shell', 4, 1, all, [], true));
  }

  return {
    title: `Square-to-Round ${input.rectLengthMm}x${input.rectWidthMm} to D${input.roundDiaMm}mm`,
    unit,
    bodies,
    centerlines: [
      {
        name: 'Transition_Axis',
        points: [
          { x: 0, y: 0, z: 0 },
          { x: offX, y: offY, z: H },
        ],
        level: 3,
      },
    ],
  };
}

export function buildSquareToRoundStepIgesString(
  input: SquareToRoundInput,
  result: SquareToRoundResult,
  unit: UnitSystem,
  format: StepIgesFormat
): { filename: string; content: string } {
  const ir = buildSquareToRoundAssemblyIR(input, result, unit);
  const ext = format === 'step' ? 'step' : 'igs';
  const filename = `square-to-round-${input.rectLengthMm}x${input.rectWidthMm}-d${Math.round(input.roundDiaMm)}-3d.${ext}`;
  const content =
    format === 'step'
      ? serializeAssemblyToStep(ir, filename)
      : serializeAssemblyToIges(ir, filename);
  return { filename, content };
}

export function exportSquareToRoundStepIges(
  input: SquareToRoundInput,
  result: SquareToRoundResult,
  unit: UnitSystem,
  format: StepIgesFormat
) {
  const { filename, content } = buildSquareToRoundStepIgesString(input, result, unit, format);
  triggerTextDownload(
    filename,
    content,
    format === 'step' ? 'application/step;charset=utf-8' : 'application/iges;charset=utf-8'
  );
}

/**
 * Chassis Gusset & Dimple-Die 3D Solid (extruded corner plate with weld relief,
 * analytical dimple-die pilot bores, and optional 90° hypotenuse stiffening flange).
 */
export function buildChassisGussetAssemblyIR(
  input: ChassisGussetInput,
  result: ChassisGussetResult,
  unit: UnitSystem
): CadAssemblyIR {
  const sc = unit === 'in' ? 1 / 25.4 : 1;
  const s = (mm: number) => mm * sc;

  const legA = s(Math.max(40, Math.min(350, input.legAMm || 120)));
  const legB = s(Math.max(40, Math.min(350, input.legBMm || 120)));
  const angRad = Math.max(45, Math.min(135, input.includedAngleDeg || 90)) * DEG2RAD;
  const relief = s(Math.max(0, Math.min(Math.min(input.legAMm, input.legBMm) * 0.35, input.cornerReliefMm ?? 12)));
  const t = s(Math.max(1.0, Math.min(6.0, input.thicknessMm || 2.0)));

  const holes: PlanarHoleSpec[] = result.holes.map((h) => ({
    cx: s(h.x),
    cy: s(h.y),
    radius: s(h.diaMm * 0.5),
  }));

  const pA: Vec2 = { x: legA, y: 0 };
  const pB: Vec2 = { x: legB * Math.cos(angRad), y: legB * Math.sin(angRad) };
  const rA: Vec2 = { x: relief, y: 0 };
  const rB: Vec2 = { x: relief * Math.cos(angRad), y: relief * Math.sin(angRad) };

  const webPts: Vec2[] = relief > s(0.1) ? [rA, pA, pB, rB] : [{ x: 0, y: 0 }, pA, pB];
  const bodies: SolidBodySpec[] = [
    {
      name: 'Chassis_Gusset_Plate',
      colorIndex: 4,
      level: 1,
      faces: buildExtrudedPolygonFaces(webPts, holes, 0, t),
    },
  ];

  if (input.addStiffeningFlange) {
    const hypDx = pB.x - pA.x;
    const hypDy = pB.y - pA.y;
    const hypLen = Math.hypot(hypDx, hypDy) || 1;
    const trim = Math.min(s(10), hypLen * 0.1);
    const ux = hypDx / hypLen;
    const uy = hypDy / hypLen;
    const midHypX = (pA.x + pB.x) * 0.5;
    const midHypY = (pA.y + pB.y) * 0.5;
    let nx = hypDy / hypLen;
    let ny = -hypDx / hypLen;
    if (nx * midHypX + ny * midHypY < 0) {
      nx = -nx;
      ny = -ny;
    }
    const fStart: Vec2 = { x: pA.x + ux * trim, y: pA.y + uy * trim };
    const fEnd: Vec2 = { x: pB.x - ux * trim, y: pB.y - uy * trim };
    const lipH = s(Math.max(8, Math.min(35, input.flangeWidthMm || 15)));
    const lipPts: Vec2[] = [
      fStart,
      { x: fStart.x + nx * t, y: fStart.y + ny * t },
      { x: fEnd.x + nx * t, y: fEnd.y + ny * t },
      fEnd,
    ];
    bodies.push({
      name: 'Hypotenuse_Stiffening_Flange',
      colorIndex: 3,
      level: 2,
      faces: buildExtrudedPolygonFaces(lipPts, [], 0, lipH),
    });
  }

  return {
    title: `Chassis Gusset ${input.legAMm}x${input.legBMm} ${input.includedAngleDeg}deg`,
    unit,
    bodies,
    centerlines: [],
  };
}

export function buildChassisGussetStepIgesString(
  input: ChassisGussetInput,
  result: ChassisGussetResult,
  unit: UnitSystem,
  format: StepIgesFormat
): { filename: string; content: string } {
  const ir = buildChassisGussetAssemblyIR(input, result, unit);
  const ext = format === 'step' ? 'step' : 'igs';
  const filename = `chassis-gusset-${input.legAMm}x${input.legBMm}-${input.includedAngleDeg}deg-3d.${ext}`;
  const content =
    format === 'step'
      ? serializeAssemblyToStep(ir, filename)
      : serializeAssemblyToIges(ir, filename);
  return { filename, content };
}

export function exportChassisGussetStepIges(
  input: ChassisGussetInput,
  result: ChassisGussetResult,
  unit: UnitSystem,
  format: StepIgesFormat
) {
  const { filename, content } = buildChassisGussetStepIgesString(input, result, unit, format);
  triggerTextDownload(
    filename,
    content,
    format === 'step' ? 'application/step;charset=utf-8' : 'application/iges;charset=utf-8'
  );
}
