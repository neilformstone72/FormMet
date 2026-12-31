import * as THREE from 'three';
import { CageDimensions } from '../types/engineering';

export type Rs200LiveryId =
  | 'rally-livery'
  | 'diamond-white'
  | 'ford-blue'
  | 'rosso-red'
  | 'signal-yellow'
  | 'signal-orange'
  | 'signal-red'
  | 'signal-green'
  | 'signal-blue';

export const RS200_LIVERY_OPTIONS: ReadonlyArray<{
  id: Rs200LiveryId;
  label: string;
  swatch: string;
}> = [
  { id: 'rally-livery', label: 'Works Rally', swatch: '#1e3a8a' },
  { id: 'diamond-white', label: 'Diamond White', swatch: '#f1f5f9' },
  { id: 'ford-blue', label: 'Motorsport Blue', swatch: '#1d4ed8' },
  { id: 'rosso-red', label: 'Corsa Red', swatch: '#b91c1c' },
  { id: 'signal-yellow', label: 'Signal Yellow (Ford KL)', swatch: '#fcdb38' },
  { id: 'signal-orange', label: 'Signal Orange (Ford HN)', swatch: '#e8481d' },
  { id: 'signal-red', label: 'Signal Red (Ford XSC1383)', swatch: '#aa041a' },
  { id: 'signal-green', label: 'Signal Green (RAL 6032)', swatch: '#21774f' },
  { id: 'signal-blue', label: 'Signal Blue (RAL 5005)', swatch: '#005387' },
];

export interface ShowroomWheelTireSpec {
  rimDiaIn: number;
  tireWidthMm: number;
  aspectRatioPct: number;
  offsetDeltaMm?: number;
  rearRimDiaIn?: number;
  rearTireWidthMm?: number;
  rearAspectRatioPct?: number;
  rearOffsetDeltaMm?: number;
}

export interface ComputedTireGeometryMm {
  rimDiaMm: number;
  rimRadiusMm: number;
  sidewallMm: number;
  tireDiaMm: number;
  tireRadiusMm: number;
  tireWidthMm: number;
  rollingCircMm: number;
  offsetDeltaMm: number;
  label: string;
}

export interface WheelTirePreset {
  id: string;
  label: string;
  spec: ShowroomWheelTireSpec;
}

/**
 * Exact ISO metric tyre sizing calculation:
 *   rimDiaMm   = rimDiaIn * 25.4
 *   sidewallMm = tireWidthMm * (aspectRatioPct / 100)
 *   tireDiaMm  = rimDiaMm + 2 * sidewallMm
 */
export function computeTireGeometryMm(
  spec: ShowroomWheelTireSpec
): ComputedTireGeometryMm {
  const rimDiaIn = Math.max(10, Math.min(22, spec.rimDiaIn));
  const tireWidthMm = Math.max(125, Math.min(405, spec.tireWidthMm));
  const aspectRatioPct = Math.max(25, Math.min(85, spec.aspectRatioPct));
  const offsetDeltaMm = Math.max(-60, Math.min(120, spec.offsetDeltaMm ?? 0));

  const rimDiaMm = rimDiaIn * 25.4;
  const rimRadiusMm = rimDiaMm * 0.5;
  const sidewallMm = tireWidthMm * (aspectRatioPct / 100);
  const tireDiaMm = rimDiaMm + 2 * sidewallMm;
  const tireRadiusMm = rimRadiusMm + sidewallMm;
  const rollingCircMm = Math.PI * tireDiaMm;
  const label = `${Math.round(tireWidthMm)}/${Math.round(aspectRatioPct)}R${rimDiaIn}`;

  return {
    rimDiaMm,
    rimRadiusMm,
    sidewallMm,
    tireDiaMm,
    tireRadiusMm,
    tireWidthMm,
    rollingCircMm,
    offsetDeltaMm,
    label,
  };
}

/**
 * Exact ISO metric tyre sizing for the rear axle (falls back to front spec
 * when non-staggered).
 */
export function computeRearTireGeometryMm(
  spec: ShowroomWheelTireSpec
): ComputedTireGeometryMm {
  return computeTireGeometryMm({
    rimDiaIn: spec.rearRimDiaIn ?? spec.rimDiaIn,
    tireWidthMm: spec.rearTireWidthMm ?? spec.tireWidthMm,
    aspectRatioPct: spec.rearAspectRatioPct ?? spec.aspectRatioPct,
    offsetDeltaMm: spec.rearOffsetDeltaMm ?? spec.offsetDeltaMm ?? 0,
  });
}

export function getDefaultWheelTireForVehicle(
  vehicleModel: string
): ShowroomWheelTireSpec {
  if (vehicleModel === 'escort-mk2' || vehicleModel === 'escort-mk1') {
    return { rimDiaIn: 13, tireWidthMm: 225, aspectRatioPct: 60, offsetDeltaMm: 0 };
  }
  if (vehicleModel === 'rs200-groupb') {
    return { rimDiaIn: 17, tireWidthMm: 245, aspectRatioPct: 40, offsetDeltaMm: 0 };
  }
  return { rimDiaIn: 15, tireWidthMm: 205, aspectRatioPct: 50, offsetDeltaMm: 0 };
}

export function getWheelTirePresetsForVehicle(
  vehicleModel: string
): ReadonlyArray<WheelTirePreset> {
  if (vehicleModel === 'escort-mk2' || vehicleModel === 'escort-mk1') {
    return [
      { id: 'escort-road', label: '185/70R13 Road', spec: { rimDiaIn: 13, tireWidthMm: 185, aspectRatioPct: 70, offsetDeltaMm: 0 } },
      {
        id: 'escort-std-stagger13',
        label: '185F / 205R R13 Std',
        spec: {
          rimDiaIn: 13,
          tireWidthMm: 185,
          aspectRatioPct: 65,
          offsetDeltaMm: 18,
          rearTireWidthMm: 205,
          rearAspectRatioPct: 60,
          rearOffsetDeltaMm: 8,
        },
      },
      { id: 'escort-gr4', label: '225/60R13 Gr.4', spec: { rimDiaIn: 13, tireWidthMm: 225, aspectRatioPct: 60, offsetDeltaMm: 0 } },
      {
        id: 'escort-gr4-stagger13',
        label: '205F / 245R R13 Tarmac',
        spec: {
          rimDiaIn: 13,
          tireWidthMm: 205,
          aspectRatioPct: 60,
          offsetDeltaMm: 12,
          rearTireWidthMm: 245,
          rearAspectRatioPct: 50,
          rearOffsetDeltaMm: -8,
        },
      },
      {
        id: 'escort-gr4-stagger13-wide',
        label: '215F / 235R R13 Gr.4',
        spec: {
          rimDiaIn: 13,
          tireWidthMm: 215,
          aspectRatioPct: 55,
          offsetDeltaMm: 8,
          rearTireWidthMm: 235,
          rearAspectRatioPct: 50,
          rearOffsetDeltaMm: -2,
        },
      },
      { id: 'escort-trackday15', label: '195/50R15 Track/Road', spec: { rimDiaIn: 15, tireWidthMm: 195, aspectRatioPct: 50, offsetDeltaMm: 0 } },
      {
        id: 'escort-tarmac15-stagger',
        label: '195F / 225R R15 Clubman',
        spec: {
          rimDiaIn: 15,
          tireWidthMm: 195,
          aspectRatioPct: 50,
          offsetDeltaMm: 18,
          rearTireWidthMm: 225,
          rearAspectRatioPct: 45,
          rearOffsetDeltaMm: 3,
        },
      },
      { id: 'escort-tarmac15', label: '205/50R15 Tarmac', spec: { rimDiaIn: 15, tireWidthMm: 205, aspectRatioPct: 50, offsetDeltaMm: 0 } },
      {
        id: 'escort-track15-stagger',
        label: '205F / 245R R15 Track',
        spec: {
          rimDiaIn: 15,
          tireWidthMm: 205,
          aspectRatioPct: 50,
          offsetDeltaMm: 13,
          rearTireWidthMm: 245,
          rearAspectRatioPct: 40,
          rearOffsetDeltaMm: -7,
        },
      },
      { id: 'escort-track15', label: '225/45R15 Track', spec: { rimDiaIn: 15, tireWidthMm: 225, aspectRatioPct: 45, offsetDeltaMm: 0 } },
      {
        id: 'escort-wide15-grip',
        label: '225F / 295R R15 Wide Grip',
        spec: {
          rimDiaIn: 15,
          tireWidthMm: 225,
          aspectRatioPct: 45,
          offsetDeltaMm: 20,
          rearTireWidthMm: 295,
          rearAspectRatioPct: 35,
          rearOffsetDeltaMm: 55,
        },
      },
      {
        id: 'escort-wide15-stagger',
        label: '245F / 285R R15 Wide',
        spec: {
          rimDiaIn: 15,
          tireWidthMm: 245,
          aspectRatioPct: 40,
          offsetDeltaMm: 10,
          rearTireWidthMm: 285,
          rearAspectRatioPct: 35,
          rearOffsetDeltaMm: 55,
        },
      },
      {
        id: 'escort-wide15-deep',
        label: '265F / 315R R15 Deep-Dish',
        spec: {
          rimDiaIn: 15,
          tireWidthMm: 265,
          aspectRatioPct: 40,
          offsetDeltaMm: 0,
          rearTireWidthMm: 315,
          rearAspectRatioPct: 35,
          rearOffsetDeltaMm: 45,
        },
      },
      {
        id: 'escort-stagger-15-16',
        label: '225R15F / 335R16R Wide',
        spec: {
          rimDiaIn: 15,
          tireWidthMm: 225,
          aspectRatioPct: 45,
          offsetDeltaMm: 20,
          rearRimDiaIn: 16,
          rearTireWidthMm: 335,
          rearAspectRatioPct: 35,
          rearOffsetDeltaMm: 35,
        },
      },
      { id: 'escort-mod16', label: '225/40R16 Modern', spec: { rimDiaIn: 16, tireWidthMm: 225, aspectRatioPct: 40, offsetDeltaMm: 0 } },
      {
        id: 'escort-mod16-stagger',
        label: '215F / 245R R16 Restomod',
        spec: {
          rimDiaIn: 16,
          tireWidthMm: 215,
          aspectRatioPct: 45,
          offsetDeltaMm: 8,
          rearTireWidthMm: 245,
          rearAspectRatioPct: 40,
          rearOffsetDeltaMm: -7,
        },
      },
    ];
  }
  if (vehicleModel === 'rs200-groupb') {
    return [
      { id: 'rs200-gravel16', label: '225/45R16 Gravel', spec: { rimDiaIn: 16, tireWidthMm: 225, aspectRatioPct: 45, offsetDeltaMm: 0 } },
      { id: 'rs200-evo17', label: '245/40R17 Evo', spec: { rimDiaIn: 17, tireWidthMm: 245, aspectRatioPct: 40, offsetDeltaMm: 0 } },
      { id: 'rs200-tarmac18', label: '255/35R18 Tarmac', spec: { rimDiaIn: 18, tireWidthMm: 255, aspectRatioPct: 35, offsetDeltaMm: 0 } },
      {
        id: 'rs200-stagger-17-18',
        label: '245R17F / 295R18R Wide',
        spec: {
          rimDiaIn: 17,
          tireWidthMm: 245,
          aspectRatioPct: 40,
          offsetDeltaMm: 0,
          rearRimDiaIn: 18,
          rearTireWidthMm: 295,
          rearAspectRatioPct: 30,
          rearOffsetDeltaMm: -24,
        },
      },
    ];
  }
  return [
    { id: 'gen-15', label: '205/50R15', spec: { rimDiaIn: 15, tireWidthMm: 205, aspectRatioPct: 50, offsetDeltaMm: 0 } },
    { id: 'gen-16', label: '225/45R16', spec: { rimDiaIn: 16, tireWidthMm: 225, aspectRatioPct: 45, offsetDeltaMm: 0 } },
    { id: 'gen-17', label: '235/40R17', spec: { rimDiaIn: 17, tireWidthMm: 235, aspectRatioPct: 40, offsetDeltaMm: 0 } },
  ];
}

export interface Rs200SolidBuildOptions {
  livery?: Rs200LiveryId;
  showWheels?: boolean;
  showContactShadow?: boolean;
  isSoftwareGl?: boolean;
  maxAnisotropy?: number;
  wheelTire?: ShowroomWheelTireSpec;
}

export interface Rs200SolidSceneResult {
  group: THREE.Group;
  geometries: THREE.BufferGeometry[];
  materials: THREE.Material[];
  textures: THREE.Texture[];
}

interface Pt3 {
  x: number; // +X forward (mm)
  y: number; // +Y left/driver (mm)
  z: number; // +Z up from datum (mm)
}

// Engineering (+X fwd, +Y left, +Z up) -> Three.js (+X fwd, +Y up, -Z left)
const toScene = (x: number, z: number, y: number): THREE.Vector3 => new THREE.Vector3(x, z, -y);

function createCanvas(w: number, h: number): {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
} | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  return { canvas, ctx };
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  isColor: boolean,
  anisotropy: number,
  repeatX = 1,
  repeatY = 1
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.wrapS = repeatX > 1 ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  tex.wrapT = repeatY > 1 ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  if (repeatX > 1 || repeatY > 1) tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = Math.max(1, anisotropy);
  tex.needsUpdate = true;
  return tex;
}

function subdivideStations(stations: Pt3[][], subU: number, subV: number): Pt3[][] {
  if (stations.length < 2) return stations;

  const wideStations: Pt3[][] = stations.map((st) => {
    if (st.length < 2 || subU <= 1) return st;
    const vecs = st.map((p) => new THREE.Vector3(p.x, p.y, p.z));
    const curve = new THREE.CatmullRomCurve3(vecs, false, 'centripetal', 0.5);
    const out: Pt3[] = [];
    const total = (st.length - 1) * subU;
    for (let i = 0; i <= total; i++) {
      const p = curve.getPoint(i / total);
      out.push({ x: p.x, y: p.y, z: p.z });
    }
    return out;
  });

  if (subV <= 1 || wideStations.length < 2) return wideStations;

  const newCols = wideStations[0].length;
  const colCurves = Array.from({ length: newCols }, (_, c) => {
    const vecs = wideStations.map((st) => {
      const idx = Math.min(c, st.length - 1);
      return new THREE.Vector3(st[idx].x, st[idx].y, st[idx].z);
    });
    return new THREE.CatmullRomCurve3(vecs, false, 'centripetal', 0.5);
  });

  const totalV = (stations.length - 1) * subV;
  const result: Pt3[][] = [];
  for (let r = 0; r <= totalV; r++) {
    const t = r / totalV;
    const row: Pt3[] = [];
    for (let c = 0; c < newCols; c++) {
      const p = colCurves[c].getPoint(t);
      row.push({ x: p.x, y: p.y, z: p.z });
    }
    result.push(row);
  }
  return result;
}

function buildOrientedLoft(
  stations: Pt3[][],
  uvFn: (p: Pt3) => [number, number],
  outwardRef: (p: Pt3, sign: 1 | -1) => THREE.Vector3,
  sign: 1 | -1,
  useSideMirror = false
): THREE.BufferGeometry {
  const rows = stations.length;
  const cols = stations[0].length;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const raw = stations[r][c];
      const p: Pt3 = useSideMirror ? { x: raw.x, y: raw.y * sign, z: raw.z } : raw;
      const v = toScene(p.x, p.z, p.y);
      positions.push(v.x, v.y, v.z);
      const [u, tv] = uvFn(p);
      uvs.push(u, tv);
    }
  }

  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  const cc = new THREE.Vector3();
  const e1 = new THREE.Vector3();
  const e2 = new THREE.Vector3();
  const n = new THREE.Vector3();
  const mid = new THREE.Vector3();

  for (let r = 0; r < rows - 1; r++) {
    for (let c = 0; c < cols - 1; c++) {
      const i0 = r * cols + c;
      const i1 = i0 + 1;
      const i2 = i0 + cols;
      const i3 = i2 + 1;

      a.fromArray(positions, i0 * 3);
      b.fromArray(positions, i1 * 3);
      cc.fromArray(positions, i2 * 3);
      e1.subVectors(b, a);
      e2.subVectors(cc, a);
      n.crossVectors(e1, e2);

      mid.set((a.x + b.x + cc.x) / 3, (a.y + b.y + cc.y) / 3, (a.z + b.z + cc.z) / 3);
      const engMid: Pt3 = { x: mid.x, y: -mid.z, z: mid.y };
      const outDir = outwardRef(engMid, sign);

      if (n.dot(outDir) >= 0) {
        indices.push(i0, i1, i2, i1, i3, i2);
      } else {
        indices.push(i0, i2, i1, i1, i2, i3);
      }
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function buildSideSlab(
  ptsXZ: Array<[number, number]>,
  yInner: number,
  yOuter: number,
  uvFn: (p: Pt3) => [number, number]
): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  ptsXZ.forEach(([x, z], i) => {
    if (i === 0) shape.moveTo(x, z);
    else shape.lineTo(x, z);
  });
  shape.closePath();

  const depth = Math.abs(yOuter - yInner);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: false,
    curveSegments: 1,
  });

  const yMin = Math.min(yInner, yOuter);
  const pos = geo.getAttribute('position');
  const uvs = geo.getAttribute('uv');
  for (let i = 0; i < pos.count; i++) {
    const sx = pos.getX(i);
    const sz = pos.getY(i);
    const sy = yMin + pos.getZ(i);
    pos.setXYZ(i, sx, sz, -sy);
    if (uvs) {
      const [u, v] = uvFn({ x: sx, y: sy, z: sz });
      uvs.setXY(i, u, v);
    }
  }
  // Negating Z (y -> -sy) reflects the ExtrudeGeometry (det = -1), so flip winding to keep normals outward.
  const idx = geo.getIndex();
  if (idx) {
    const arr = Array.from(idx.array);
    for (let i = 0; i < arr.length; i += 3) {
      const tmp = arr[i + 1];
      arr[i + 1] = arr[i + 2];
      arr[i + 2] = tmp;
    }
    geo.setIndex(arr);
  } else {
    for (let i = 0; i < pos.count; i += 3) {
      const x1 = pos.getX(i + 1);
      const y1 = pos.getY(i + 1);
      const z1 = pos.getZ(i + 1);
      const x2 = pos.getX(i + 2);
      const y2 = pos.getY(i + 2);
      const z2 = pos.getZ(i + 2);
      pos.setXYZ(i + 1, x2, y2, z2);
      pos.setXYZ(i + 2, x1, y1, z1);
      if (uvs) {
        const u1 = uvs.getX(i + 1);
        const v1 = uvs.getY(i + 1);
        const u2 = uvs.getX(i + 2);
        const v2 = uvs.getY(i + 2);
        uvs.setXY(i + 1, u2, v2);
        uvs.setXY(i + 2, u1, v1);
      }
    }
  }
  geo.computeVertexNormals();
  return geo;
}

function buildQuadGeo(
  p0: Pt3,
  p1: Pt3,
  p2: Pt3,
  p3: Pt3,
  uv0: [number, number] = [0, 0],
  uv1: [number, number] = [1, 0],
  uv2: [number, number] = [1, 1],
  uv3: [number, number] = [0, 1]
): THREE.BufferGeometry {
  const v0 = toScene(p0.x, p0.z, p0.y);
  const v1 = toScene(p1.x, p1.z, p1.y);
  const v2 = toScene(p2.x, p2.z, p2.y);
  const v3 = toScene(p3.x, p3.z, p3.y);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(
      [v0.x, v0.y, v0.z, v1.x, v1.y, v1.z, v2.x, v2.y, v2.z, v3.x, v3.y, v3.z],
      3
    )
  );
  geo.setAttribute('uv', new THREE.Float32BufferAttribute([...uv0, ...uv1, ...uv2, ...uv3], 2));
  geo.setIndex([0, 1, 2, 0, 2, 3]);
  geo.computeVertexNormals();
  return geo;
}

export interface QuadPlaneBasis {
  origin: THREE.Vector3;
  normal: THREE.Vector3;
  up: THREE.Vector3;
  right: THREE.Vector3;
}

/**
 * Computes an exact outward-facing orthonormal basis lying directly inside the
 * plane defined by quad corners (p0=frontBot, p1=rearBot, p2=rearTop) in Three.js
 * scene coordinates. Guarantees rightDir = up x normal so textures read cleanly
 * left-to-right on both left (sign=+1) and right (sign=-1) vehicle flanks.
 */
export function computeSideQuadPlaneBasis(
  p0: Pt3,
  p1: Pt3,
  p2: Pt3,
  sign: 1 | -1
): QuadPlaneBasis {
  const v0 = toScene(p0.x, p0.z, p0.y);
  const v1 = toScene(p1.x, p1.z, p1.y);
  const v2 = toScene(p2.x, p2.z, p2.y);

  const e01 = new THREE.Vector3().subVectors(v1, v0);
  const e02 = new THREE.Vector3().subVectors(v2, v0);
  const normal = new THREE.Vector3().crossVectors(e01, e02).normalize();
  // Ensure normal strictly faces outward: left side (sign=+1) -> -Z; right side (sign=-1) -> +Z
  if ((sign === 1 && normal.z > 0) || (sign === -1 && normal.z < 0)) {
    normal.negate();
  }
  const up = new THREE.Vector3().subVectors(v2, v1).normalize();
  const right = new THREE.Vector3().crossVectors(up, normal).normalize();
  return { origin: v0, normal, up, right };
}

function projectEngXZOntoPlane(
  x: number,
  z: number,
  basis: QuadPlaneBasis,
  normalOffset: number
): THREE.Vector3 {
  // Solve (P - origin) . normal = 0 for scene Z (which equals -engY)
  const sceneZ =
    Math.abs(basis.normal.z) > 1e-6
      ? basis.origin.z -
        (basis.normal.x * (x - basis.origin.x) +
          basis.normal.y * (z - basis.origin.y)) /
          basis.normal.z
      : basis.origin.z;
  return new THREE.Vector3(x, z, sceneZ).addScaledVector(basis.normal, normalOffset);
}

function buildCoplanarOverlayGeo(
  basis: QuadPlaneBasis,
  centerX: number,
  centerZ: number,
  width: number,
  height: number,
  normalOffset: number
): THREE.BufferGeometry {
  const center = projectEngXZOntoPlane(centerX, centerZ, basis, normalOffset);
  const hw = width * 0.5;
  const hh = height * 0.5;
  const bl = center.clone().addScaledVector(basis.right, -hw).addScaledVector(basis.up, -hh);
  const br = center.clone().addScaledVector(basis.right, hw).addScaledVector(basis.up, -hh);
  const tr = center.clone().addScaledVector(basis.right, hw).addScaledVector(basis.up, hh);
  const tl = center.clone().addScaledVector(basis.right, -hw).addScaledVector(basis.up, hh);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(
      [bl.x, bl.y, bl.z, br.x, br.y, br.z, tr.x, tr.y, tr.z, tl.x, tl.y, tl.z],
      3
    )
  );
  geo.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2));
  geo.setIndex([0, 1, 2, 0, 2, 3]);
  geo.computeVertexNormals();
  return geo;
}

// Pure geometric side livery texture (no text, so both sides mirror symmetrically without reversed letters!)
// Exact C573 CFG geometry verified directly from dead-on side profile reference photo.
function makeSideLiveryTexture(
  livery: Rs200LiveryId,
  anisotropy: number
): THREE.CanvasTexture | null {
  const c = createCanvas(2048, 1024);
  if (!c) return null;
  const { canvas, ctx } = c;
  const W = canvas.width;
  const H = canvas.height;

  const uOf = (x: number) => ((x - -1769) / 3998) * W;
  const vOf = (z: number) => H - (z / 1260) * H;

  const signalHexMap: Partial<Record<Rs200LiveryId, string>> = {
    'signal-yellow': '#fcdb38',
    'signal-orange': '#e8481d',
    'signal-red': '#aa041a',
    'signal-green': '#21774f',
    'signal-blue': '#005387',
  };
  if (livery === 'ford-blue') {
    ctx.fillStyle = '#16356b';
    ctx.fillRect(0, 0, W, H);
    return finalizeTexture(canvas, true, anisotropy);
  }
  if (livery === 'rosso-red') {
    ctx.fillStyle = '#b91c1c';
    ctx.fillRect(0, 0, W, H);
    return finalizeTexture(canvas, true, anisotropy);
  }
  const signalHex = signalHexMap[livery];
  if (signalHex) {
    ctx.fillStyle = signalHex;
    ctx.fillRect(0, 0, W, H);
    return finalizeTexture(canvas, true, anisotropy);
  }

  // Authentic Diamond White base
  ctx.fillStyle = '#f2f4f7';
  ctx.fillRect(0, 0, W, H);

  // Subtle door & clamshell shut lines
  const drawPanelSeams = () => {
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.34)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(uOf(1160), vOf(16));
    ctx.lineTo(uOf(1160), vOf(670));
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(uOf(-165), vOf(16));
    ctx.lineTo(uOf(-165), vOf(730));
    ctx.stroke();
    // Crisp horizontal waist crease line (visible running dead-straight from front fender to rear arch)
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(uOf(-1260), vOf(460));
    ctx.lineTo(uOf(1180), vOf(430));
    ctx.stroke();
  };

  if (livery === 'diamond-white') {
    drawPanelSeams();
    return finalizeTexture(canvas, true, anisotropy);
  }

  // 'rally-livery': Iconic 1986 Ford RS200 Evolution C573 CFG works diagonal graphic
  const fordBlue = '#16356b';
  const fordBlueDark = '#0f254b';

  // Solid dark-blue main door field sloping diagonally forward into the door
  ctx.fillStyle = fordBlue;
  ctx.beginPath();
  ctx.moveTo(uOf(1030), vOf(188));
  ctx.lineTo(uOf(690), vOf(530));
  ctx.lineTo(uOf(615), vOf(688));
  ctx.lineTo(uOf(-360), vOf(728));
  ctx.lineTo(uOf(-520), vOf(188));
  ctx.closePath();
  ctx.fill();

  // Signature white racing number field inset inside the blue door graphic
  ctx.fillStyle = '#f2f4f7';
  ctx.beginPath();
  ctx.moveTo(uOf(820), vOf(196));
  ctx.lineTo(uOf(435), vOf(196));
  ctx.lineTo(uOf(405), vOf(560));
  ctx.lineTo(uOf(670), vOf(540));
  ctx.lineTo(uOf(665), vOf(425));
  ctx.lineTo(uOf(820), vOf(280));
  ctx.closePath();
  ctx.fill();

  // Actually match the exact open-sided white door square from Image 2!
  // On Image 2 the white number box spans mid-door with a diagonal blue triangle peeking in from the front lower corner
  ctx.fillStyle = fordBlue;
  ctx.beginPath();
  ctx.moveTo(uOf(730), vOf(188));
  ctx.lineTo(uOf(730), vOf(465));
  ctx.lineTo(uOf(995), vOf(188));
  ctx.closePath();
  ctx.fill();

  // Extend crisp white square smoothly across lower-front to mid-rear of door
  ctx.fillStyle = '#f2f4f7';
  ctx.beginPath();
  ctx.moveTo(uOf(728), vOf(192));
  ctx.lineTo(uOf(180), vOf(192));
  ctx.lineTo(uOf(195), vOf(545));
  ctx.lineTo(uOf(695), vOf(525));
  ctx.lineTo(uOf(695), vOf(445));
  ctx.lineTo(uOf(728), vOf(370));
  ctx.closePath();
  ctx.fill();

  // Crisp angled trailing dark-blue Ford Motorsport stripes cutting across rear quarter
  // (White base behind rear half, bold blue slanted ribs radiating downward & aft)
  ctx.fillStyle = fordBlue;
  ctx.beginPath();
  ctx.moveTo(uOf(-120), vOf(728));
  ctx.lineTo(uOf(-360), vOf(728));
  ctx.lineTo(uOf(-1020), vOf(188));
  ctx.lineTo(uOf(-455), vOf(188));
  ctx.closePath();
  ctx.fill();

  // Five razor-sharp diagonal white slash stripes through the rear quarter blue field
  const stripeBases = [-265, -390, -510, -625, -735];
  stripeBases.forEach((sx, idx) => {
    const w = idx < 2 ? 44 : idx < 4 ? 36 : 28;
    ctx.fillStyle = '#f2f4f7';
    ctx.beginPath();
    ctx.moveTo(uOf(sx), vOf(184));
    ctx.lineTo(uOf(sx + w), vOf(184));
    ctx.lineTo(uOf(sx - 440 + w), vOf(785));
    ctx.lineTo(uOf(sx - 440), vOf(785));
    ctx.closePath();
    ctx.fill();
  });

  // Solid lower-right rear sill blue border & C-pillar fairing wrap
  ctx.fillStyle = fordBlueDark;
  ctx.beginPath();
  ctx.moveTo(uOf(-195), vOf(725));
  ctx.lineTo(uOf(-460), vOf(1188));
  ctx.lineTo(uOf(-710), vOf(1165));
  ctx.lineTo(uOf(-425), vOf(725));
  ctx.closePath();
  ctx.fill();

  // Lower horizontal blue pinstripe band separating side graphic from white skirt decal strip
  ctx.fillStyle = '#0f254b';
  ctx.fillRect(uOf(-660), vOf(192), uOf(1035) - uOf(-660), vOf(182) - vOf(192));

  // White diagonal accent flashes on the rear C-pillar
  ctx.fillStyle = '#f2f4f7';
  for (const cx of [-465, -555]) {
    ctx.beginPath();
    ctx.moveTo(uOf(cx), vOf(725));
    ctx.lineTo(uOf(cx + 30), vOf(725));
    ctx.lineTo(uOf(cx - 190 + 30), vOf(985));
    ctx.lineTo(uOf(cx - 190), vOf(985));
    ctx.closePath();
    ctx.fill();
  }

  drawPanelSeams();
  return finalizeTexture(canvas, true, anisotropy);
}

// High-resolution oriented decals (always readable left-to-right on both sides!)
function makeDecalTexture(
  kind:
    | 'shell-script'
    | 'shell-logo'
    | 'ford-oval'
    | 'hella-cover'
    | 'pirelli-black'
    | 'pirelli-red'
    | 'bilstein'
    | 'skirt-sponsors'
    | 'rs200-badge'
    | 'uk-plate'
    | 'tow-arrow'
    | 'grille'
    | 'amber-ind'
    | 'tail-lamp-left'
    | 'tail-lamp-right'
    | 'side-glass-hatch',
  anisotropy: number
): THREE.CanvasTexture | null {
  const dimsMap: Record<typeof kind, [number, number]> = {
    'shell-script': [512, 160],
    'shell-logo': [256, 256],
    'ford-oval': [512, 220],
    'hella-cover': [512, 512],
    'pirelli-black': [512, 128],
    'pirelli-red': [512, 160],
    bilstein: [256, 160],
    'skirt-sponsors': [1024, 128],
    'rs200-badge': [384, 128],
    'uk-plate': [512, 128],
    'tow-arrow': [128, 256],
    grille: [512, 256],
    'amber-ind': [512, 160],
    'tail-lamp-left': [512, 220],
    'tail-lamp-right': [512, 220],
    'side-glass-hatch': [512, 280],
  };
  const [W, H] = dimsMap[kind];
  const c = createCanvas(W, H);
  if (!c) return null;
  const { canvas, ctx } = c;

  if (kind === 'shell-script') {
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#0f172a';
    ctx.font = '900 italic 126px Arial, Helvetica, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('Shell', W / 2, H / 2 + 4);
  } else if (kind === 'shell-logo') {
    ctx.clearRect(0, 0, W, H);
    const cx = W / 2;
    const cy = H * 0.42;
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.arc(cx, cy, 82, Math.PI, 0, false);
    ctx.lineTo(cx + 46, cy + 62);
    ctx.lineTo(cx - 46, cy + 62);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.arc(cx, cy, 67, Math.PI, 0, false);
    ctx.lineTo(cx + 34, cy + 48);
    ctx.lineTo(cx - 34, cy + 48);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#dc2626';
    ctx.lineWidth = 5;
    for (let i = -3; i <= 3; i++) {
      ctx.beginPath();
      ctx.moveTo(cx + i * 8, cy + 46);
      ctx.lineTo(cx + i * 19, cy - 56 + Math.abs(i) * 7);
      ctx.stroke();
    }
    ctx.fillStyle = '#0f172a';
    ctx.font = '900 44px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Shell', cx, H * 0.88);
  } else if (kind === 'ford-oval') {
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#e2e8f0';
    ctx.beginPath();
    ctx.ellipse(W / 2, H / 2, W * 0.47, H * 0.45, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1e3a8a';
    ctx.beginPath();
    ctx.ellipse(W / 2, H / 2, W * 0.42, H * 0.39, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.ellipse(W / 2, H / 2, W * 0.39, H * 0.35, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'italic bold 116px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('Ford', W / 2, H / 2 + 4);
  } else if (kind === 'hella-cover') {
    ctx.fillStyle = '#f1f5f9';
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = '#111827';
    ctx.lineWidth = 28;
    ctx.beginPath();
    ctx.arc(W / 2, H / 2, W * 0.46, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#111827';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold italic 56px Arial, sans-serif';
    ctx.fillText('Rallye 1000', W / 2, H * 0.33);
    ctx.font = '900 italic 118px Arial, sans-serif';
    ctx.fillText('Hella', W / 2, H * 0.56);
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(W / 2, H * 0.78, 34, 0, Math.PI * 2);
    ctx.stroke();
    ctx.font = 'bold 18px Arial, sans-serif';
    ctx.fillText('HELLA', W / 2, H * 0.78);
  } else if (kind === 'pirelli-black') {
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#111827';
    ctx.font = '900 italic 100px Arial, Helvetica, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('PIRELLI', W / 2 + 12, H * 0.58);
    ctx.fillRect(W * 0.08, H * 0.12, W * 0.84, 22);
    ctx.fillRect(W * 0.08, H * 0.12, 30, H * 0.74);
  } else if (kind === 'pirelli-red') {
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#cc1d24';
    ctx.font = '900 italic 106px Arial, Helvetica, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('PIRELLI', W / 2 + 14, H * 0.58);
    ctx.fillRect(W * 0.06, H * 0.14, W * 0.88, 22);
    ctx.fillRect(W * 0.06, H * 0.14, 32, H * 0.72);
  } else if (kind === 'bilstein') {
    ctx.fillStyle = '#0284c7';
    ctx.fillRect(0, 0, W * 0.52, H);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(W * 0.52, 0, W * 0.48, H);
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 6;
    ctx.strokeRect(3, 3, W - 6, H - 6);
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 34px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('BILSTEIN', W * 0.26, H * 0.5);
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(W * 0.76, H * 0.5, 42, 0, Math.PI * 2);
    ctx.stroke();
    ctx.font = 'bold 16px Arial, sans-serif';
    ctx.fillText('GAS', W * 0.76, H * 0.5);
  } else if (kind === 'skirt-sponsors') {
    ctx.clearRect(0, 0, W, H);
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold italic 46px Arial, Helvetica, sans-serif';
    ctx.fillText('speedline', 24, H * 0.52);
    ctx.font = 'bold 48px Arial, Helvetica, sans-serif';
    ctx.fillText('Motorcraft', 270, H * 0.52);
    ctx.fillStyle = '#0284c7';
    ctx.fillRect(558, 22, 128, H - 44);
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 48px Arial, Helvetica, sans-serif';
    ctx.fillText('CCD', 570, H * 0.52);
    ctx.fillStyle = '#1d4ed8';
    ctx.font = '900 italic 60px Arial, Helvetica, sans-serif';
    ctx.fillText('Hella', 735, H * 0.52);
  } else if (kind === 'rs200-badge') {
    ctx.clearRect(0, 0, W, H);
    ctx.font = '900 italic 86px Arial, Helvetica, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 10;
    ctx.strokeStyle = '#991b1b';
    ctx.strokeText('RS 200', W / 2, H / 2);
    ctx.fillStyle = '#f8fafc';
    ctx.fillText('RS 200', W / 2, H / 2);
  } else if (kind === 'uk-plate') {
    ctx.fillStyle = '#facc15';
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = '#111827';
    ctx.lineWidth = 8;
    ctx.strokeRect(4, 4, W - 8, H - 8);
    ctx.fillStyle = '#111827';
    ctx.font = '900 76px "Arial Narrow", Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('RS200 EVO', W / 2, H / 2 + 4);
  } else if (kind === 'tow-arrow') {
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(W * 0.36, 12, W * 0.28, H * 0.56);
    ctx.beginPath();
    ctx.moveTo(W * 0.1, H * 0.58);
    ctx.lineTo(W * 0.9, H * 0.58);
    ctx.lineTo(W * 0.5, H * 0.94);
    ctx.closePath();
    ctx.fill();
  } else if (kind === 'grille') {
    ctx.fillStyle = '#070a0f';
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = '#252e3a';
    ctx.lineWidth = 3;
    for (let x = -H; x < W + H; x += 14) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + H, H);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x + H, 0);
      ctx.lineTo(x, H);
      ctx.stroke();
    }
    ctx.strokeStyle = '#1a222d';
    ctx.lineWidth = 5;
    for (let y = 0; y <= H; y += 34) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();
    }
  } else if (kind === 'amber-ind') {
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, '#fb923c');
    grad.addColorStop(0.5, '#ea580c');
    grad.addColorStop(1, '#c2410c');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = 'rgba(255,237,213,0.34)';
    ctx.lineWidth = 10;
    for (let x = 0; x < W; x += 28) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, H);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(15,23,42,0.7)';
    ctx.lineWidth = 18;
    ctx.strokeRect(0, 0, W, H);
  } else if (kind === 'tail-lamp-left' || kind === 'tail-lamp-right') {
    // Exact Image 1 RS200 tail cluster layout: amber outboard, red wide main, white reverse inboard!
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, W, H);
    if (kind === 'tail-lamp-left') {
      // Looking from rear: left cluster has amber on LEFT (outer), red middle, white on RIGHT (inner)
      ctx.fillStyle = '#ea580c';
      ctx.fillRect(10, 12, W * 0.25, H - 24);
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(W * 0.26, 12, W * 0.52, H - 24);
      ctx.fillStyle = '#e5e7eb';
      ctx.fillRect(W * 0.79, 12, W * 0.19, H - 24);
    } else {
      // Right cluster has white on LEFT (inner), red middle, amber on RIGHT (outer)
      ctx.fillStyle = '#e5e7eb';
      ctx.fillRect(10, 12, W * 0.19, H - 24);
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(W * 0.21, 12, W * 0.52, H - 24);
      ctx.fillStyle = '#ea580c';
      ctx.fillRect(W * 0.74, 12, W * 0.24, H - 24);
    }
    // Vertical lens flutes
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 6;
    for (let x = 22; x < W - 16; x += 22) {
      ctx.beginPath();
      ctx.moveTo(x, 12);
      ctx.lineTo(x, H - 12);
      ctx.stroke();
    }
    ctx.strokeStyle = '#0b0f17';
    ctx.lineWidth = 10;
    ctx.strokeRect(5, 5, W - 10, H - 10);
  } else if (kind === 'side-glass-hatch') {
    // Translucent rally polycarbonate side window with silver sliding hatch frame (Image 2!)
    ctx.clearRect(0, 0, W, H);
    ctx.strokeStyle = 'rgba(226,232,240,0.82)';
    ctx.lineWidth = 10;
    ctx.strokeRect(72, 66, W - 150, H - 120);
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(W * 0.52, 66);
    ctx.lineTo(W * 0.52, H - 54);
    ctx.stroke();
    // Little sliding hatch latch knob
    ctx.fillStyle = 'rgba(241,245,249,0.92)';
    ctx.fillRect(W * 0.45, H * 0.5, 22, 34);
  }

  return finalizeTexture(canvas, true, anisotropy);
}

function makeTireTreadTexture(anisotropy: number): {
  color: THREE.CanvasTexture | null;
  bump: THREE.CanvasTexture | null;
} {
  const cColor = createCanvas(512, 256);
  const cBump = createCanvas(512, 256);
  if (!cColor || !cBump) return { color: null, bump: null };

  cColor.ctx.fillStyle = '#1b1e24';
  cColor.ctx.fillRect(0, 0, 512, 256);
  cBump.ctx.fillStyle = '#c8c8c8';
  cBump.ctx.fillRect(0, 0, 512, 256);

  for (const gy of [56, 108, 148, 200]) {
    cColor.ctx.fillStyle = '#090b0f';
    cColor.ctx.fillRect(0, gy - 6, 512, 12);
    cBump.ctx.fillStyle = '#262626';
    cBump.ctx.fillRect(0, gy - 6, 512, 12);
  }
  cColor.ctx.strokeStyle = '#0c0f14';
  cColor.ctx.lineWidth = 7;
  cBump.ctx.strokeStyle = '#303030';
  cBump.ctx.lineWidth = 7;
  for (let x = -64; x < 576; x += 32) {
    cColor.ctx.beginPath();
    cColor.ctx.moveTo(x, 0);
    cColor.ctx.lineTo(x + 36, 128);
    cColor.ctx.lineTo(x, 256);
    cColor.ctx.stroke();
    cBump.ctx.beginPath();
    cBump.ctx.moveTo(x, 0);
    cBump.ctx.lineTo(x + 36, 128);
    cBump.ctx.lineTo(x, 256);
    cBump.ctx.stroke();
  }

  return {
    color: finalizeTexture(cColor.canvas, true, anisotropy, 6, 1),
    bump: finalizeTexture(cBump.canvas, false, anisotropy, 6, 1),
  };
}

function makeContactShadowTexture(anisotropy: number): THREE.CanvasTexture | null {
  const c = createCanvas(512, 256);
  if (!c) return null;
  const { canvas, ctx } = c;
  ctx.clearRect(0, 0, 512, 256);

  const grad = ctx.createRadialGradient(256, 128, 36, 256, 128, 224);
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.78)');
  grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.44)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.save();
  ctx.scale(1, 0.56);
  ctx.beginPath();
  ctx.arc(256, 128 / 0.56, 240, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  for (const [px, py] of [
    [356, 70],
    [356, 186],
    [136, 70],
    [136, 186],
  ]) {
    const pg = ctx.createRadialGradient(px, py, 4, px, py, 42);
    pg.addColorStop(0, 'rgba(0,0,0,0.92)');
    pg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = pg;
    ctx.beginPath();
    ctx.arc(px, py, 42, 0, Math.PI * 2);
    ctx.fill();
  }

  return finalizeTexture(canvas, true, anisotropy);
}

/**
 * Game-quality solid PBR 1986 Ford RS200 Evolution 3D model
 * calibrated from 4 reference angles (C573 CFG, Iconic Auctioneers NEC 2023)
 * and constrained to exact FISA B-280 dimensions (3,998 × 1,763 × 1,321 mm curb,
 * 2,530 mm WB, 1,502 / 1,497 mm track, 17" 7-spoke Speedline wheels flush on y=0).
 */
export function buildRs200SolidModel(
  dims: CageDimensions,
  unitScale = 1,
  options: Rs200SolidBuildOptions = {}
): Rs200SolidSceneResult {
  const livery: Rs200LiveryId = options.livery ?? 'rally-livery';
  const showWheels = options.showWheels ?? true;
  const showContactShadow = options.showContactShadow ?? true;
  const anisotropy = options.isSoftwareGl ? 1 : Math.min(8, options.maxAnisotropy ?? 4);

  const group = new THREE.Group();
  group.name = 'rs200-solid-model';
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };
  const trackTex = <T extends THREE.Texture | null>(t: T): T => {
    if (t) textures.push(t);
    return t;
  };

  // Exact FISA B-280 anchors (mm)
  const L = dims.cabinLength * unitScale; // 1120
  const FL = dims.frontLength * unitScale; // 820
  const W2 = dims.width * unitScale * 0.5; // 680
  const RW2 = dims.roofWidth * unitScale * 0.5; // 520
  const H = dims.height * unitScale; // 1150

  const frontAxleX = L + Math.min(FL - 180 * unitScale, 430 * unitScale); // 1550
  const rearAxleX = frontAxleX - 2530 * unitScale; // -980 (2,530 mm WB)
  const frontNoseX = frontAxleX + 679 * unitScale; // 2229
  const rearTailX = rearAxleX - 789 * unitScale; // -1769 (3,998 mm overall length)

  const archLipW = 881.5 * unitScale; // 1,763 mm exact overall width
  const doorW = Math.max(805 * unitScale, W2 + 125 * unitScale); // 805
  const sillW = Math.max(775 * unitScale, W2 + 95 * unitScale); // 775
  const roofW = Math.max(548 * unitScale, RW2 + 28 * unitScale); // 548
  const roofZ = H + 51 * unitScale; // 1201 (+ 120 ride height = 1,321 mm exact)
  const doorBeltFrontZ = Math.max(668 * unitScale, H * 0.581); // 668
  const doorBeltRearZ = Math.max(718 * unitScale, H * 0.624); // 718
  const cowlCrownZ = Math.max(706 * unitScale, doorBeltFrontZ + 38 * unitScale);
  const cowlEdgeZ = Math.max(672 * unitScale, doorBeltFrontZ + 4 * unitScale);
  const wheelZ = 195 * unitScale; // 195 + 120 = 315 -> flush on y=0

  const rakeRad = (Math.min(55, Math.max(15, dims.windshieldRakeDeg)) * Math.PI) / 180;
  const cowlCenterX = L + 58 * unitScale;
  const cowlSweep = 44 * unitScale;
  const cowlEdgeX = cowlCenterX - cowlSweep;
  const headerEdgeZ = roofZ - 22 * unitScale;
  const headerSweep = 28 * unitScale;
  const headerEdgeX = Math.max(
    360 * unitScale,
    cowlEdgeX - (headerEdgeZ - cowlEdgeZ) * Math.tan(rakeRad)
  );
  const headerCenterX = headerEdgeX + headerSweep;
  const roofPeakX = -85 * unitScale;
  const roofRearX = -275 * unitScale;
  const bPillarX = -65 * unitScale;
  const cPillarBaseX = -685 * unitScale;

  const sideUV = (p: Pt3): [number, number] => [
    (p.x - rearTailX) / (frontNoseX - rearTailX),
    Math.max(0, Math.min(1, p.z / 1260)),
  ];

  // Textures
  const liveryTex = trackTex(makeSideLiveryTexture(livery, anisotropy));
  const shellTex = trackTex(makeDecalTexture('shell-script', anisotropy));
  const shellLogoTex = trackTex(makeDecalTexture('shell-logo', anisotropy));
  const fordOvalTex = trackTex(makeDecalTexture('ford-oval', anisotropy));
  const hellaTex = trackTex(makeDecalTexture('hella-cover', anisotropy));
  const pirelliBlackTex = trackTex(makeDecalTexture('pirelli-black', anisotropy));
  const pirelliRedTex = trackTex(makeDecalTexture('pirelli-red', anisotropy));
  const bilsteinTex = trackTex(makeDecalTexture('bilstein', anisotropy));
  const skirtSponsorsTex = trackTex(makeDecalTexture('skirt-sponsors', anisotropy));
  const rs200BadgeTex = trackTex(makeDecalTexture('rs200-badge', anisotropy));
  const ukPlateTex = trackTex(makeDecalTexture('uk-plate', anisotropy));
  const towArrowTex = trackTex(makeDecalTexture('tow-arrow', anisotropy));
  const grilleTex = trackTex(makeDecalTexture('grille', anisotropy));
  const amberTex = trackTex(makeDecalTexture('amber-ind', anisotropy));
  const tailLeftTex = trackTex(makeDecalTexture('tail-lamp-left', anisotropy));
  const tailRightTex = trackTex(makeDecalTexture('tail-lamp-right', anisotropy));
  const sideHatchTex = trackTex(makeDecalTexture('side-glass-hatch', anisotropy));
  const tireTex = makeTireTreadTexture(anisotropy);
  trackTex(tireTex.color);
  trackTex(tireTex.bump);

  const isSignalLivery =
    livery === 'signal-yellow' ||
    livery === 'signal-orange' ||
    livery === 'signal-red' ||
    livery === 'signal-green' ||
    livery === 'signal-blue';
  const paintBaseHex =
    livery === 'ford-blue'
      ? 0x16356b
      : livery === 'rosso-red'
        ? 0xb91c1c
        : livery === 'signal-yellow'
          ? 0xfcdb38
          : livery === 'signal-orange'
            ? 0xe8481d
            : livery === 'signal-red'
              ? 0xaa041a
              : livery === 'signal-green'
                ? 0x21774f
                : livery === 'signal-blue'
                  ? 0x005387
                  : 0xf2f4f7;
  const scoopColorHex =
    livery === 'rosso-red' || isSignalLivery
      ? 0x1f2937
      : livery === 'diamond-white'
        ? 0x1f2937
        : 0x16356b;
  const mudflapHex =
    livery === 'rosso-red'
      ? 0x991b1b
      : livery === 'diamond-white' || isSignalLivery
        ? 0x111827
        : 0x1d4ed8;

  // PBR Materials
  const matBodySolid = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: paintBaseHex,
      roughness: 0.22,
      metalness: livery === 'ford-blue' ? 0.35 : 0.08,
      clearcoat: 1.0,
      clearcoatRoughness: 0.07,
      envMapIntensity: 1.25,
      side: THREE.DoubleSide,
    })
  );
  const matBodyLivery = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: liveryTex ?? undefined,
      roughness: 0.22,
      metalness: livery === 'ford-blue' ? 0.32 : 0.06,
      clearcoat: 1.0,
      clearcoatRoughness: 0.07,
      envMapIntensity: 1.2,
      side: THREE.FrontSide,
    })
  );
  // Plain solid-paint interior liner for livery panels so exterior stripes/graphics never bleed inside
  const matBodyLiveryInner = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: paintBaseHex,
      roughness: 0.28,
      metalness: livery === 'ford-blue' ? 0.24 : 0.06,
      clearcoat: 0.4,
      clearcoatRoughness: 0.22,
      envMapIntensity: 0.9,
      side: THREE.BackSide,
    })
  );
  const matScoopBlue = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: scoopColorHex,
      roughness: 0.24,
      metalness: 0.28,
      clearcoat: 0.95,
      clearcoatRoughness: 0.08,
      envMapIntensity: 1.28,
      side: THREE.DoubleSide,
    })
  );
  const matTrimBlack = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x111419,
      roughness: 0.62,
      metalness: 0.12,
      side: THREE.DoubleSide,
    })
  );
  // Matte EPDM period window sealing rubber (high roughness contrast against clearcoat & glass)
  const matWindowRubber = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x14171c,
      roughness: 0.88,
      metalness: 0.04,
      side: THREE.DoubleSide,
    })
  );
  const matWheelWell = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x0b0d11,
      roughness: 0.92,
      metalness: 0.04,
      side: THREE.DoubleSide,
    })
  );
  const matGlass = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x0d1b2a,
      roughness: 0.05,
      metalness: 0.15,
      clearcoat: 1.0,
      clearcoatRoughness: 0.03,
      transparent: true,
      opacity: 0.68,
      envMapIntensity: 1.75,
      side: THREE.DoubleSide,
    })
  );
  const matChrome = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xe8edf2,
      metalness: 0.96,
      roughness: 0.12,
      envMapIntensity: 1.5,
      side: THREE.DoubleSide,
    })
  );
  const matAlloy = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xcbd2da,
      metalness: 0.85,
      roughness: 0.24,
      envMapIntensity: 1.35,
    })
  );
  const matBrakeDisc = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x7c848f,
      metalness: 0.84,
      roughness: 0.36,
    })
  );
  const matCaliper = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x334155,
      metalness: 0.55,
      roughness: 0.4,
    })
  );
  const matTire = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x111318,
      map: tireTex.color ?? undefined,
      bumpMap: tireTex.bump ?? undefined,
      bumpScale: 1.8,
      roughness: 0.9,
      metalness: 0.02,
      envMapIntensity: 0.22,
    })
  );
  const matMudflap = trackMat(
    new THREE.MeshStandardMaterial({
      color: mudflapHex,
      roughness: 0.72,
      metalness: 0.05,
      side: THREE.DoubleSide,
    })
  );
  const matGrille = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: grilleTex ?? undefined,
      roughness: 0.58,
      metalness: 0.45,
      side: THREE.DoubleSide,
    })
  );
  const matAmber = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: amberTex ?? undefined,
      emissive: 0x7c2d12,
      emissiveIntensity: 0.26,
      roughness: 0.14,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
      side: THREE.DoubleSide,
    })
  );
  const matTailLeft = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: tailLeftTex ?? undefined,
      emissive: 0x450a0a,
      emissiveIntensity: 0.32,
      roughness: 0.16,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
      side: THREE.DoubleSide,
    })
  );
  const matTailRight = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: tailRightTex ?? undefined,
      emissive: 0x450a0a,
      emissiveIntensity: 0.32,
      roughness: 0.16,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
      side: THREE.DoubleSide,
    })
  );
  const matHeadlampWarm = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xfff3c4,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.52,
      roughness: 0.08,
      metalness: 0.12,
      clearcoat: 1.0,
      clearcoatRoughness: 0.03,
      envMapIntensity: 1.85,
    })
  );
  const matHellaCover = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: hellaTex ?? undefined,
      roughness: 0.28,
      metalness: 0.05,
    })
  );
  const makeDecalMat = (tex: THREE.Texture | null) =>
    trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: tex ?? undefined,
        transparent: true,
        alphaTest: 0.08,
        roughness: 0.24,
        metalness: 0.05,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
        side: THREE.FrontSide,
      })
    );
  const matInteriorDark = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x16191f,
      roughness: 0.88,
      metalness: 0.05,
      side: THREE.DoubleSide,
    })
  );
  const matSteerRed = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xb91c1c,
      roughness: 0.52,
      metalness: 0.08,
    })
  );

  // Helpers
  const makeBroadStation = (
    xCenter: number,
    zCenter: number,
    halfW: number,
    zEdge: number,
    xSweep: number,
    crownExp = 2.8,
    sweepExp = 2.0
  ): Pt3[] => {
    const pts: Pt3[] = [];
    for (const u of [0, 0.24, 0.48, 0.72, 0.88, 0.96, 1.0]) {
      const z = zCenter - (zCenter - zEdge) * Math.pow(u, crownExp);
      const x = xCenter - xSweep * Math.pow(u, sweepExp);
      pts.push({ x, z, y: halfW * u });
    }
    return pts;
  };

  const screenLerp = (t: number) => {
    const bow = Math.sin(t * Math.PI);
    return makeBroadStation(
      cowlCenterX * (1 - t) + headerCenterX * t + 14 * unitScale * bow,
      cowlCrownZ + (roofZ - 4 * unitScale - cowlCrownZ) * t + 8 * unitScale * bow,
      (doorW - 12 * unitScale) * (1 - t) + roofW * t + 10 * unitScale * bow,
      cowlEdgeZ + (headerEdgeZ - cowlEdgeZ) * t,
      cowlSweep * (1 - t) + headerSweep * t,
      3.2,
      2.0
    );
  };

  const addLoftMesh = (
    stations: Pt3[][],
    mat: THREE.Material,
    outRef: (p: Pt3, sign: 1 | -1) => THREE.Vector3,
    subU = 2,
    subV = 3,
    castShadow = true,
    namePrefix?: string,
    innerMat?: THREE.Material
  ) => {
    const smooth = subdivideStations(stations, subU, subV);
    for (const sign of [1, -1] as const) {
      const geo = trackGeo(buildOrientedLoft(smooth, sideUV, outRef, sign, true));
      const mesh = new THREE.Mesh(geo, mat);
      const sideLabel = sign > 0 ? 'left' : 'right';
      if (namePrefix) {
        mesh.name = `${namePrefix}-${sideLabel}`;
      }
      mesh.castShadow = castShadow;
      mesh.receiveShadow = true;
      group.add(mesh);
      if (innerMat) {
        const innerMesh = new THREE.Mesh(geo, innerMat);
        if (namePrefix) {
          innerMesh.name = `${namePrefix}-inner-${sideLabel}`;
        }
        innerMesh.castShadow = false;
        innerMesh.receiveShadow = true;
        group.add(innerMesh);
      }
    }
    return smooth;
  };

  const upAndOut = (p: Pt3, sign: 1 | -1) =>
    new THREE.Vector3(0, 1.0, -sign * (Math.abs(p.y) / 900) * 0.4).normalize();
  const sideOut = (_p: Pt3, sign: 1 | -1) => new THREE.Vector3(0, 0.15, -sign).normalize();

  // ------------------------------------------------------------------
  // 1. Upper Clamshell Bonnet, Sierra Windscreen, Roof & Rear Fastback Glass
  // ------------------------------------------------------------------
  const bonnetNoseStation = makeBroadStation(frontNoseX - 18, 286, archLipW - 76, 272, 66, 3.6, 2.2);
  const bonnetStations: Pt3[][] = [
    bonnetNoseStation,
    makeBroadStation(frontNoseX - 36, 405, archLipW - 58, 372, 72, 3.2, 2.2),
    makeBroadStation(frontNoseX - 96, 512, archLipW - 38, 478, 62, 3.0, 2.1),
    makeBroadStation(frontAxleX, 598, archLipW - 22, 566, 24, 3.0, 2.0),
    makeBroadStation(frontAxleX - 245, 658, doorW + 10, 632, 28, 3.0, 2.0),
    makeBroadStation(cowlCenterX, cowlCrownZ, doorW - 8, cowlEdgeZ, cowlSweep, 3.1, 2.0),
  ];
  const bonnetSmooth = addLoftMesh(bonnetStations, matBodySolid, upAndOut, 3, 3, true, 'rs200-bonnet');
  const bonnetOuterEdge = bonnetSmooth.map((row) => row[row.length - 1]);
  const noseCornerPt = bonnetOuterEdge[0]; // exact swept bonnet nose corner (x = 2145, z = 272, y = archLipW - 76)

  // Helper: recess windscreen / rear hatch glass behind a 3D matte-black EPDM rubber perimeter seal
  const addRs200RubberFramedGlass = (
    rawStations: Pt3[][],
    outNormEng: { x: number; z: number },
    outRef: (p: Pt3, sign: 1 | -1) => THREE.Vector3,
    subU: number,
    subV: number,
    glassPrefix: string,
    rubberPrefix: string,
    sealWidthMm: number,
    recessMm: number
  ): Pt3[] => {
    const smoothOuter = subdivideStations(rawStations, subU, subV);
    const nLen = Math.hypot(outNormEng.x, outNormEng.z) || 1;
    const nx = outNormEng.x / nLen;
    const nz = outNormEng.z / nLen;
    const shiftPt = (p: Pt3, dist: number): Pt3 => ({
      x: p.x + nx * dist,
      y: p.y,
      z: p.z + nz * dist,
    });
    const lerpPt = (a: Pt3, b: Pt3, t: number): Pt3 => ({
      x: a.x + (b.x - a.x) * t,
      y: a.y + (b.y - a.y) * t,
      z: a.z + (b.z - a.z) * t,
    });
    const rowsN = smoothOuter.length;
    const colsN = smoothOuter[0].length;
    const sampleGrid = (u: number, v: number, dist: number): Pt3 => {
      const vc = Math.max(0, Math.min(1, v)) * (rowsN - 1);
      const r0 = Math.min(rowsN - 2, Math.floor(vc));
      const tv = vc - r0;
      const uc = Math.max(0, Math.min(1, u)) * (colsN - 1);
      const c0 = Math.min(colsN - 2, Math.floor(uc));
      const tu = uc - c0;
      const p00 = smoothOuter[r0][c0];
      const p01 = smoothOuter[r0][c0 + 1];
      const p10 = smoothOuter[r0 + 1][c0];
      const p11 = smoothOuter[r0 + 1][c0 + 1];
      return shiftPt(lerpPt(lerpPt(p00, p01, tu), lerpPt(p10, p11, tu), tv), dist);
    };

    const slantH = Math.hypot(
      smoothOuter[rowsN - 1][0].x - smoothOuter[0][0].x,
      smoothOuter[rowsN - 1][0].z - smoothOuter[0][0].z
    );
    const dv = Math.min(0.1, Math.max(0.036, sealWidthMm / Math.max(120, slantH)));
    const avgHalfW =
      (smoothOuter[0][colsN - 1].y + smoothOuter[rowsN - 1][colsN - 1].y) * 0.5;
    const du = Math.min(0.1, Math.max(0.035, sealWidthMm / Math.max(200, avgHalfW)));
    const lipProud = 2.0;

    // 1. Deeply recessed glass pane tucked safely behind rubber lip
    const uGlass = [0, 0.2, 0.4, 0.6, 0.8, 1 - du * 0.65];
    const vGlass = [dv * 0.65, 0.35, 0.65, 1 - dv * 0.65];
    const glassGrid = vGlass.map((v) => uGlass.map((u) => sampleGrid(u, v, -recessMm)));
    addLoftMesh(glassGrid, matGlass, outRef, 1, 1, false, glassPrefix);

    // 2. Bottom & Top EPDM rubber weatherstrips (outer face + 3D recessed inner lip)
    const uSeal = [0, 0.2, 0.4, 0.6, 0.8, 1 - du, 1];
    addLoftMesh(
      [
        uSeal.map((u) => sampleGrid(u, 0, lipProud)),
        uSeal.map((u) => sampleGrid(u, dv, lipProud)),
        uSeal.map((u) => sampleGrid(u, dv, -recessMm - 1)),
      ],
      matWindowRubber,
      outRef,
      1,
      1,
      true,
      `${rubberPrefix}-bot`
    );
    addLoftMesh(
      [
        uSeal.map((u) => sampleGrid(u, 1 - dv, -recessMm - 1)),
        uSeal.map((u) => sampleGrid(u, 1 - dv, lipProud)),
        uSeal.map((u) => sampleGrid(u, 1, lipProud)),
      ],
      matWindowRubber,
      outRef,
      1,
      1,
      true,
      `${rubberPrefix}-top`
    );

    // 3. Left & Right side EPDM rubber weatherstrips
    const vSeal = [0, dv, 0.35, 0.65, 1 - dv, 1];
    addLoftMesh(
      [
        vSeal.map((v) => sampleGrid(1 - du, v, -recessMm - 1)),
        vSeal.map((v) => sampleGrid(1 - du, v, lipProud)),
        vSeal.map((v) => sampleGrid(1, v, lipProud)),
      ],
      matWindowRubber,
      outRef,
      1,
      1,
      true,
      `${rubberPrefix}-side`
    );

    return smoothOuter.map((row) => row[row.length - 1]);
  };

  // Period rubber-mounted Sierra Windscreen (24 mm EPDM rubber seal + 10 mm recessed glass)
  const wsStations: Pt3[][] = [
    makeBroadStation(cowlCenterX, cowlCrownZ + 2, doorW - 22, cowlEdgeZ + 6, cowlSweep, 3.1, 2.0),
    screenLerp(0.35),
    screenLerp(0.72),
    makeBroadStation(headerCenterX, roofZ - 6, roofW - 14, headerEdgeZ - 4, headerSweep, 3.4, 2.0),
  ];
  const wsOuterEdge = addRs200RubberFramedGlass(
    wsStations,
    { x: 0.75, z: 0.72 },
    (p) => new THREE.Vector3(0.75, 0.72, -(p.y / 800) * 0.15).normalize(),
    3,
    3,
    'rs200-windscreen',
    'rs200-windscreen-rubber',
    24,
    10
  );

  // Flat broad Sierra Roof (exact 1,321 mm curb height)
  const roofStations: Pt3[][] = [
    makeBroadStation(headerCenterX, roofZ - 4, roofW, headerEdgeZ, headerSweep, 3.4, 2.0),
    makeBroadStation(roofPeakX, roofZ, roofW + 4, roofZ - 18, 0, 3.6, 2.0),
    makeBroadStation(roofRearX, roofZ - 10, roofW - 4, roofZ - 26, -10, 3.4, 2.0),
  ];
  const roofSmooth = addLoftMesh(roofStations, matBodySolid, upAndOut, 3, 3, true, 'rs200-roof');
  const roofOuterEdge = roofSmooth.map((row) => row[row.length - 1]);
  const roofRearCornerPt = roofOuterEdge[roofOuterEdge.length - 1];

  // Period rubber-mounted Fastback Rear Hatch Glass (28 mm EPDM hatch seal + 10 mm recessed glass)
  const rearGlassStations: Pt3[][] = [
    makeBroadStation(roofRearX, roofZ - 10, roofW - 10, roofZ - 26, -10, 3.4, 2.0),
    makeBroadStation(-680, doorBeltRearZ + 240, roofW + 120, doorBeltRearZ + 115, -14, 3.0, 2.0),
    makeBroadStation(rearAxleX - 150, doorBeltRearZ + 150, roofW + 185, doorBeltRearZ + 122, -12, 3.0, 2.0),
  ];
  const rearGlassOuterEdge = addRs200RubberFramedGlass(
    rearGlassStations,
    { x: -0.42, z: 0.9 },
    () => new THREE.Vector3(-0.42, 0.9, 0).normalize(),
    2,
    2,
    'rs200-rear-glass',
    'rs200-rear-glass-rubber',
    28,
    10
  );

  // Painted Rear Deck surrounding the hatch leading straight into the raised spoiler box
  const rearDeckTailStation = makeBroadStation(
    rearTailX + 46,
    doorBeltRearZ + 106,
    archLipW - 58,
    925,
    -18,
    2.4,
    2.0
  );
  const rearDeckStations: Pt3[][] = [
    makeBroadStation(rearAxleX - 120, doorBeltRearZ + 148, archLipW - 36, doorBeltRearZ + 118, -14, 3.0, 2.0),
    makeBroadStation(rearTailX + 210, doorBeltRearZ + 112, archLipW - 48, doorBeltRearZ + 150, -10, 2.6, 2.0),
    rearDeckTailStation,
  ];
  const rearDeckSmooth = addLoftMesh(rearDeckStations, matBodySolid, upAndOut, 2, 2, true, 'rs200-rear-deck');
  const rearDeckOuterEdge = rearDeckSmooth.map((row) => row[row.length - 1]);
  const tailCornerPt = rearDeckOuterEdge[rearDeckOuterEdge.length - 1]; // exact swept tail corner (x = -1705, z = 925, y = archLipW - 58)

  // ------------------------------------------------------------------
  // 2. Continuous Watertight Lower Body & Arch-Bridged Fenders/Quarters
  //    (Exact 0 mm bonnet/rear-deck outer rails + curved front/rear fascias!)
  // ------------------------------------------------------------------
  const sampleLinear = (pts: Array<[number, number]>, x: number): number => {
    if (x <= pts[0][0]) return pts[0][1];
    for (let i = 0; i < pts.length - 1; i++) {
      const [x0, v0] = pts[i];
      const [x1, v1] = pts[i + 1];
      if (x <= x1) {
        const t = x1 === x0 ? 0 : (x - x0) / (x1 - x0);
        return v0 + (v1 - v0) * t;
      }
    }
    return pts[pts.length - 1][1];
  };

  // Exact upper bonnet outer edge, door beltline & rear deck edge (strictly ascending X, 0 mm chord error)
  const rearEdgeAsc = [...rearDeckOuterEdge].sort((a, b) => a.x - b.x);
  const bonnetEdgeAsc = [...bonnetOuterEdge].sort((a, b) => a.x - b.x);
  const midBeltPts: Array<[number, number, number]> = [
    [rearAxleX, 855, archLipW - 28],
    [-690, doorBeltRearZ + 112, doorW + 12], // exact C-pillar bottom-rear corner
    [-135, doorBeltRearZ + 14, doorW - 2],   // exact side glass bottom-rear corner
    [cowlEdgeX - 8, doorBeltFrontZ + 16, doorW - 8], // exact side glass bottom-front corner
  ];

  const sideTopZPts: Array<[number, number]> = [
    ...rearEdgeAsc.map((p): [number, number] => [p.x, p.z]),
    ...midBeltPts.map(([x, z]): [number, number] => [x, z]),
    ...bonnetEdgeAsc.map((p): [number, number] => [p.x, p.z]),
  ].sort((a, b) => a[0] - b[0]);

  const sideTopYPts: Array<[number, number]> = [
    ...rearEdgeAsc.map((p): [number, number] => [p.x, p.y]),
    ...midBeltPts.map(([x, , y]): [number, number] => [x, y]),
    ...bonnetEdgeAsc.map((p): [number, number] => [p.x, p.y]),
  ].sort((a, b) => a[0] - b[0]);

  // Fastback Side Sail Panels bridging exact subdivided rear glass outer edge -> exact side shoulder & roof rear corner (0 mm wedge gap!)
  const sailBridgeStations: Pt3[][] = [
    [
      rearGlassOuterEdge[0],
      { x: roofRearCornerPt.x, y: roofRearCornerPt.y, z: roofRearCornerPt.z },
    ],
    ...rearGlassOuterEdge.slice(1).map((gp) => {
      const clampedX = Math.max(tailCornerPt.x, Math.min(-690, gp.x));
      return [
        gp,
        {
          x: gp.x,
          y: sampleLinear(sideTopYPts, clampedX),
          z: sampleLinear(sideTopZPts, clampedX),
        },
      ];
    }),
  ];
  // Add exact intermediate C-pillar base station (-690) so sail panel meets C-pillar trailing edge at 0 mm!
  const sailMidGlass = rearGlassOuterEdge[Math.floor(rearGlassOuterEdge.length / 2)];
  const sailCBaseStation: Pt3[] = [
    sailMidGlass,
    { x: -690, y: doorW + 12, z: doorBeltRearZ + 112 },
  ];
  const sailOrderedStations: Pt3[][] = [
    sailBridgeStations[0],
    sailCBaseStation,
    ...sailBridgeStations.slice(Math.floor(rearGlassOuterEdge.length / 2) + 1),
  ];
  addLoftMesh(
    sailOrderedStations,
    matBodyLivery,
    (_p, s) => new THREE.Vector3(-0.15, 0.72, -s * 0.68).normalize(),
    1,
    1,
    true,
    'rs200-sail-panel',
    matBodyLiveryInner
  );

  const sideMidYPts: Array<[number, number]> = [
    [tailCornerPt.x, archLipW - 52],
    [rearAxleX - 362, archLipW - 18],
    [rearAxleX, archLipW - 4],
    [rearAxleX + 362, archLipW - 6],
    [bPillarX, doorW + 26],
    [frontAxleX - 358, doorW + 18],
    [frontAxleX, archLipW - 4],
    [frontAxleX + 358, archLipW - 14],
    [noseCornerPt.x, archLipW - 64],
  ];
  const sideBotZPts: Array<[number, number]> = [
    [tailCornerPt.x, 182],
    [rearAxleX - 362, 118],
    [rearAxleX + 362, 24],
    [frontAxleX - 358, 16],
    [frontAxleX + 358, 12],
    [noseCornerPt.x, 2],
  ];
  const sideBotYPts: Array<[number, number]> = [
    [tailCornerPt.x, archLipW - 92],
    [rearAxleX - 362, archLipW - 60],
    [rearAxleX + 362, archLipW - 36],
    [frontAxleX - 358, sillW],
    [frontAxleX + 358, archLipW - 56],
    [noseCornerPt.x, archLipW - 92],
  ];

  // Collect exact non-uniform X stations including every bonnet/rear-deck edge vertex and paired vertical arch drops
  const fArchR = 358;
  const rArchR = 362;
  const rawXs = new Set<number>([
    tailCornerPt.x,
    rearAxleX - rArchR,
    rearAxleX - (rArchR - 0.6),
    rearAxleX + (rArchR - 0.6),
    rearAxleX + rArchR,
    -690,
    -420,
    -135,
    300,
    720,
    cowlEdgeX - 8,
    frontAxleX - fArchR,
    frontAxleX - (fArchR - 0.6),
    frontAxleX + (fArchR - 0.6),
    frontAxleX + fArchR,
    noseCornerPt.x,
  ]);
  for (const p of rearEdgeAsc) rawXs.add(p.x);
  for (const p of bonnetEdgeAsc) rawXs.add(p.x);
  for (const ax of [rearAxleX, frontAxleX]) {
    const r = ax === frontAxleX ? fArchR : rArchR;
    for (let i = 1; i < 16; i++) {
      const a = Math.PI * (i / 16);
      rawXs.add(ax + Math.cos(a) * r);
    }
  }
  const skinXs = Array.from(rawXs)
    .filter((x) => x >= tailCornerPt.x - 1e-6 && x <= noseCornerPt.x + 1e-6)
    .sort((a, b) => a - b);

  const sideStations: Pt3[][] = skinXs.map((x) => {
    const topZ = sampleLinear(sideTopZPts, x);
    const topY = sampleLinear(sideTopYPts, x);
    const midYBase = sampleLinear(sideMidYPts, x);
    const botYBase = sampleLinear(sideBotYPts, x);
    let botZ = sampleLinear(sideBotZPts, x);
    let archFlareY = botYBase;
    let inArch = false;

    const dFront = Math.abs(x - frontAxleX);
    const dRear = Math.abs(x - rearAxleX);
    if (dFront < fArchR - 0.5) {
      botZ = Math.max(botZ, wheelZ + Math.sqrt(Math.max(0, fArchR * fArchR - dFront * dFront)) * 0.96);
      archFlareY = archLipW - (1 - Math.sqrt(Math.max(0, 1 - (dFront / fArchR) ** 2))) * 18;
      inArch = true;
    } else if (dRear < rArchR - 0.5) {
      botZ = Math.max(botZ, wheelZ + Math.sqrt(Math.max(0, rArchR * rArchR - dRear * dRear)) * 0.96);
      archFlareY = archLipW - (1 - Math.sqrt(Math.max(0, 1 - (dRear / rArchR) ** 2))) * 18;
      inArch = true;
    }

    const span = Math.max(4, topZ - botZ);
    const z1 = botZ + span * 0.66;
    const z2 = botZ + span * 0.33;
    const y1 = Math.max(topY, inArch ? archFlareY * 0.55 + topY * 0.45 : midYBase);
    const y2 = inArch ? archFlareY : midYBase;
    const botY = inArch ? archFlareY : botYBase;

    return [
      { x, z: topZ, y: topY },
      { x, z: z1, y: y1 },
      { x, z: z2, y: y2 },
      { x, z: botZ, y: botY },
    ];
  });

  // Render full-length continuous side skins (zero seam holes between bumper, fenders, doors & quarters!)
  addLoftMesh(sideStations, matBodyLivery, sideOut, 1, 1, true, 'rs200-side-skin', matBodyLiveryInner);

  // Curved, swage-matched RS200 Front Chin Fascia (exact 0 mm match to bonnet nose & front fender edge!)
  const frontSideEdge = sideStations[sideStations.length - 1];
  const frontFasciaStations: Pt3[][] = [
    bonnetNoseStation,
    makeBroadStation(
      frontNoseX - 4,
      frontSideEdge[1].z + 4,
      frontSideEdge[1].y,
      frontSideEdge[1].z,
      frontNoseX - 4 - noseCornerPt.x,
      3.4,
      2.2
    ),
    makeBroadStation(
      frontNoseX - 1,
      frontSideEdge[2].z + 2,
      frontSideEdge[2].y,
      frontSideEdge[2].z,
      frontNoseX - 1 - noseCornerPt.x,
      3.4,
      2.2
    ),
    makeBroadStation(
      frontNoseX,
      frontSideEdge[3].z,
      frontSideEdge[3].y,
      frontSideEdge[3].z,
      frontNoseX - noseCornerPt.x,
      3.4,
      2.2
    ),
  ];
  addLoftMesh(
    frontFasciaStations,
    matBodySolid,
    () => new THREE.Vector3(1, 0, 0),
    1,
    3,
    true,
    'rs200-front-fascia'
  );

  // Curved, swage-matched RS200 Rear Transom Fascia (exact 0 mm match to rear deck & rear quarter edge!)
  const rearSideEdge = sideStations[0];
  const rearFasciaStations: Pt3[][] = [
    rearDeckTailStation,
    makeBroadStation(
      rearTailX + 48,
      rearSideEdge[1].z,
      rearSideEdge[1].y,
      rearSideEdge[1].z,
      rearTailX + 48 - tailCornerPt.x,
      2.4,
      2.0
    ),
    makeBroadStation(
      rearTailX + 56,
      rearSideEdge[2].z,
      rearSideEdge[2].y,
      rearSideEdge[2].z,
      rearTailX + 56 - tailCornerPt.x,
      2.4,
      2.0
    ),
    makeBroadStation(
      rearTailX + 68,
      rearSideEdge[3].z,
      rearSideEdge[3].y,
      rearSideEdge[3].z,
      rearTailX + 68 - tailCornerPt.x,
      2.4,
      2.0
    ),
  ];
  addLoftMesh(
    rearFasciaStations,
    matBodySolid,
    () => new THREE.Vector3(-1, 0, 0),
    1,
    2,
    true,
    'rs200-rear-fascia'
  );

  // Continuous nose-to-tail dark solid underbody floorpan tray (closes front-axle & rear-overhang gaps!)
  const underbodyStations: Pt3[][] = [
    makeBroadStation(
      rearTailX + 68,
      186,
      archLipW - 96,
      186,
      rearTailX + 68 - tailCornerPt.x,
      2.4,
      2.0
    ),
    makeBroadStation(rearAxleX - rArchR, 122, archLipW - 66, 122, 0, 2.0, 2.0),
    makeBroadStation(rearAxleX + rArchR, 28, archLipW - 44, 28, 0, 2.0, 2.0),
    makeBroadStation(frontAxleX - fArchR, 20, sillW - 8, 20, 0, 2.0, 2.0),
    makeBroadStation(frontAxleX + fArchR, 16, archLipW - 62, 16, 0, 2.0, 2.0),
    makeBroadStation(
      frontNoseX,
      6,
      archLipW - 96,
      6,
      frontNoseX - noseCornerPt.x,
      3.4,
      2.2
    ),
  ];
  addLoftMesh(
    underbodyStations,
    matWheelWell,
    () => new THREE.Vector3(0, -1, 0),
    1,
    2,
    false,
    'rs200-underbody-tray'
  );

  // Exposed rear transaxle casing silhouette under bumper arch (Image 1!)
  const diffGeo = trackGeo(new THREE.BoxGeometry(360, 140, 420));
  const diffMesh = new THREE.Mesh(diffGeo, matCaliper);
  diffMesh.position.copy(toScene(rearTailX + 340, 180, 0));
  group.add(diffMesh);

  // ------------------------------------------------------------------
  // 3. Sculpted Boxed Wrap-Around Rear Spoiler (Image 1 & 2 exact!)
  // ------------------------------------------------------------------
  const spoilerPeakZ = 968 * unitScale;
  addLoftMesh(
    [
      [
        { x: rearAxleX + 260, z: doorBeltRearZ + 112, y: archLipW - 44 },
        { x: rearAxleX + 180, z: doorBeltRearZ + 118, y: archLipW - 115 },
        { x: rearAxleX + 180, z: doorBeltRearZ + 118, y: archLipW - 155 },
      ],
      [
        { x: rearAxleX - 240, z: 895, y: archLipW - 26 },
        { x: rearAxleX - 260, z: 885, y: archLipW - 88 },
        { x: rearAxleX - 260, z: 815, y: archLipW - 140 },
      ],
      [
        { x: rearTailX + 28, z: spoilerPeakZ - 14, y: archLipW - 48 },
        { x: rearTailX + 16, z: spoilerPeakZ - 4, y: archLipW - 108 },
        { x: rearTailX, z: spoilerPeakZ, y: 0 },
      ],
    ],
    matBodyLivery,
    upAndOut,
    2,
    2,
    true,
    'rs200-spoiler-bridge',
    matBodyLiveryInner
  );
  // Top lip, bottom sill & endplates forming the signature twin-duct boxed spoiler across the tail!
  const spoilerTopGeo = trackGeo(new THREE.BoxGeometry(195, 28, (archLipW - 48) * 2));
  const spoilerTop = new THREE.Mesh(spoilerTopGeo, matBodySolid);
  spoilerTop.position.copy(toScene(rearTailX + 97, spoilerPeakZ - 14, 0));
  spoilerTop.castShadow = true;
  spoilerTop.receiveShadow = true;
  group.add(spoilerTop);

  const spoilerBoxGeo = trackGeo(new THREE.BoxGeometry(165, 138, (archLipW - 58) * 2));
  const spoilerBox = new THREE.Mesh(spoilerBoxGeo, matBodySolid);
  spoilerBox.position.copy(toScene(rearTailX + 112, spoilerPeakZ - 88, 0));
  spoilerBox.castShadow = true;
  spoilerBox.receiveShadow = true;
  group.add(spoilerBox);

  // Two wide dark mesh duct openings tucked across the raised spoiler face (exact Image 1!)
  for (const sign of [1, -1] as const) {
    const sVentGeo = trackGeo(new THREE.PlaneGeometry(680, 96));
    sVentGeo.rotateY(-Math.PI / 2);
    const sVent = new THREE.Mesh(sVentGeo, matGrille);
    sVent.position.copy(toScene(rearTailX + 26, spoilerPeakZ - 82, sign * 380));
    group.add(sVent);

    // Side buttress solid outer walls closing flush to rear quarter shoulder (zero step!)
    const buttressPts: Array<[number, number]> = [
      [rearAxleX + 260, doorBeltRearZ + 112],
      [rearAxleX - 240, 895],
      [rearTailX + 28, spoilerPeakZ - 14],
      [rearTailX + 46, 925],
      [rearTailX + 46, 800],
      [rearAxleX - 362, 810],
      [rearAxleX + 260, 810],
    ];
    const bGeo = trackGeo(
      buildSideSlab(buttressPts, sign * (archLipW - 72), sign * (archLipW - 36), sideUV)
    );
    const bMesh = new THREE.Mesh(bGeo, matBodyLivery);
    bMesh.name = `rs200-rear-buttress-${sign > 0 ? 'left' : 'right'}`;
    bMesh.castShadow = true;
    bMesh.receiveShadow = true;
    group.add(bMesh);
  }

  // ------------------------------------------------------------------
  // 4. Muscular Group-B Wheel-Arch Inner Liners + Sealed Inboard Wheelhouses
  // ------------------------------------------------------------------
  const buildFlaredArch = (
    axleX: number,
    radius: number,
    innerY: number,
    outerY: number,
    tag: 'front' | 'rear'
  ) => {
    const segs = 24;
    const archWallOuter: Pt3[] = [];
    const archWallInner: Pt3[] = [];
    const frontFootZ = sampleLinear(sideBotZPts, axleX + radius);
    const rearFootZ = sampleLinear(sideBotZPts, axleX - radius);
    // Deepen rear wheelhouse tub clearance so staggered wide rear tyres never clip
    const inboardWallY = innerY - (tag === 'rear' ? 305 : 260);

    archWallOuter.push({ x: axleX + radius, y: outerY - 18, z: frontFootZ });
    archWallInner.push({ x: axleX + radius, y: inboardWallY, z: frontFootZ });
    for (let i = 0; i <= segs; i++) {
      const a = Math.PI * (i / segs);
      const cx = axleX + Math.cos(a) * radius;
      const cz = Math.max(Math.min(frontFootZ, rearFootZ), wheelZ + Math.sin(a) * (radius * 0.96));
      const flareOut = outerY - (1 - Math.sin(a)) * 18;
      archWallOuter.push({ x: cx, y: flareOut, z: cz });
      archWallInner.push({ x: cx, y: inboardWallY, z: cz });
    }
    archWallOuter.push({ x: axleX - radius, y: outerY - 18, z: rearFootZ });
    archWallInner.push({ x: axleX - radius, y: inboardWallY, z: rearFootZ });

    for (const sign of [1, -1] as const) {
      const wellGeo = trackGeo(
        buildOrientedLoft(
          [archWallInner, archWallOuter],
          sideUV,
          () => new THREE.Vector3(0, -1, 0),
          sign,
          true
        )
      );
      group.add(new THREE.Mesh(wellGeo, matWheelWell));

      // Solid dark inboard wheelhouse closing wall preventing see-through across the chassis
      const wallVerts: number[] = [];
      const hubV = toScene(axleX, Math.min(frontFootZ, rearFootZ), sign * inboardWallY);
      const outline = archWallInner.map((pt) => toScene(pt.x, pt.z, sign * inboardWallY));
      for (let i = 0; i < outline.length - 1; i++) {
        const v1 = outline[i];
        const v2 = outline[i + 1];
        wallVerts.push(hubV.x, hubV.y, hubV.z, v1.x, v1.y, v1.z, v2.x, v2.y, v2.z);
      }
      const wallGeo = trackGeo(new THREE.BufferGeometry());
      wallGeo.setAttribute('position', new THREE.Float32BufferAttribute(wallVerts, 3));
      wallGeo.computeVertexNormals();
      const wallMesh = new THREE.Mesh(wallGeo, matWheelWell);
      wallMesh.name = `rs200-wheelhouse-${tag}-${sign > 0 ? 'left' : 'right'}`;
      group.add(wallMesh);

      // Front & rear vertical wheel-well bulkhead caps closing the wells cleanly inside the fenders
      const endXFront = axleX + radius;
      const endXRear = axleX - radius;
      const capF = trackGeo(
        buildQuadGeo(
          { x: endXFront, y: sign * inboardWallY, z: frontFootZ },
          { x: endXFront, y: sign * (outerY - 18), z: frontFootZ },
          { x: endXFront, y: sign * (outerY - 18), z: wheelZ + 40 },
          { x: endXFront, y: sign * inboardWallY, z: wheelZ + 40 }
        )
      );
      const capR = trackGeo(
        buildQuadGeo(
          { x: endXRear, y: sign * inboardWallY, z: rearFootZ },
          { x: endXRear, y: sign * (outerY - 18), z: rearFootZ },
          { x: endXRear, y: sign * (outerY - 18), z: wheelZ + 40 },
          { x: endXRear, y: sign * inboardWallY, z: wheelZ + 40 }
        )
      );
      group.add(new THREE.Mesh(capF, matWheelWell), new THREE.Mesh(capR, matWheelWell));
    }
  };
  buildFlaredArch(frontAxleX, fArchR, doorW, archLipW, 'front');
  buildFlaredArch(rearAxleX, rArchR, doorW + 10, archLipW, 'rear');

  // ------------------------------------------------------------------
  // 5. Iconic Dark-Blue Twin-"Ear" Roof Intercooler Scoops + Bridge
  //    (Max z = 1234 mm -> 1,354 mm curb height!)
  // ------------------------------------------------------------------
  const bridgeBotZ = roofZ - 4;
  const bridgeTopZ = roofZ + 33; // 1234 mm
  const earY = 445 * unitScale;
  const earX = -115 * unitScale;

  const bridgeGeo = trackGeo(new THREE.BoxGeometry(265, bridgeTopZ - bridgeBotZ, (earY - 24) * 2));
  const bridgeMesh = new THREE.Mesh(bridgeGeo, matScoopBlue);
  bridgeMesh.position.copy(toScene(earX - 125, (bridgeTopZ + bridgeBotZ) * 0.5, 0));
  bridgeMesh.castShadow = true;
  bridgeMesh.receiveShadow = true;
  group.add(bridgeMesh);

  for (const sign of [1, -1] as const) {
    const podGeo = trackGeo(new THREE.CylinderGeometry(36, 44, 380, 22));
    podGeo.rotateZ(Math.PI / 2);
    const pod = new THREE.Mesh(podGeo, matScoopBlue);
    pod.position.copy(toScene(earX - 165, roofZ - 6, sign * earY));
    pod.scale.set(1, 0.88, 1.18);
    pod.castShadow = true;
    pod.receiveShadow = true;
    group.add(pod);

    const mouthRing = trackGeo(new THREE.TorusGeometry(31, 6, 12, 24));
    mouthRing.rotateY(Math.PI / 2);
    const ringMesh = new THREE.Mesh(mouthRing, matScoopBlue);
    ringMesh.position.copy(toScene(earX + 24, roofZ - 6, sign * earY));
    ringMesh.scale.set(1, 0.86, 1.15);
    group.add(ringMesh);

    const mouthHole = trackGeo(new THREE.CircleGeometry(30, 20));
    mouthHole.rotateY(Math.PI / 2);
    const holeMesh = new THREE.Mesh(mouthHole, matWheelWell);
    holeMesh.position.copy(toScene(earX + 22, roofZ - 6, sign * earY));
    holeMesh.scale.set(1, 0.84, 1.12);
    group.add(holeMesh);
  }

  // ------------------------------------------------------------------
  // 6. Hollow Cockpit Floor & Slim Dash (Zero Blocking Cube!), RHD Steering Wheel,
  //    Planar D-Glass with 4-Sided Period EPDM Door Rubbers, Sliding Hatch & Mirrors
  // ------------------------------------------------------------------
  const cockpitFloorGeo = trackGeo(new THREE.BoxGeometry(1320, 14, 1220));
  const cockpitFloor = new THREE.Mesh(cockpitFloorGeo, matInteriorDark);
  cockpitFloor.name = 'rs200-cabin-floor-pan';
  cockpitFloor.position.copy(toScene(260, 58, 0));
  group.add(cockpitFloor);

  const dashGeo = trackGeo(new THREE.BoxGeometry(200, 58, 1220));
  const dashMesh = new THREE.Mesh(dashGeo, matInteriorDark);
  dashMesh.name = 'rs200-dash-top-pad';
  dashMesh.position.copy(toScene(920, 650, 0));
  group.add(dashMesh);

  // Thin mid-engine cockpit rear bulkhead sheet cleanly behind seats & main hoop
  const rearFirewallGeo = trackGeo(new THREE.BoxGeometry(22, 560, 1180));
  const rearFirewall = new THREE.Mesh(rearFirewallGeo, matInteriorDark);
  rearFirewall.name = 'rs200-rear-bulkhead';
  rearFirewall.position.copy(toScene(-160, 420, 0));
  group.add(rearFirewall);

  // RHD red-rimmed rally steering wheel clearly visible through windscreen (Image 3!)
  const steerGeo = trackGeo(new THREE.TorusGeometry(165, 18, 10, 24));
  steerGeo.rotateY(Math.PI / 2 + 0.3);
  const steerWheel = new THREE.Mesh(steerGeo, matSteerRed);
  steerWheel.position.copy(toScene(640, 668, -340));
  group.add(steerWheel);

  for (const sign of [1, -1] as const) {
    const seatGeo = trackGeo(new THREE.BoxGeometry(110, 560, 380));
    const seat = new THREE.Mesh(seatGeo, matInteriorDark);
    seat.position.copy(toScene(160, 635, sign * 320));
    seat.rotation.z = 0.24;
    group.add(seat);

    // Black A-pillar frame
    const aPillarPts = [
      toScene(cowlEdgeX + 18, cowlEdgeZ + 12, sign * (doorW - 22)),
      toScene(headerEdgeX + 20, headerEdgeZ - 8, sign * (roofW - 14)),
    ];
    const aPillarGeo = trackGeo(new THREE.TubeGeometry(new THREE.LineCurve3(aPillarPts[0], aPillarPts[1]), 4, 24, 8, false));
    group.add(new THREE.Mesh(aPillarGeo, matTrimBlack));

    // Sierra D-shaped Side Door Glass (strictly planar & recessed slightly behind 4-sided EPDM door seals!)
    const glassP0: Pt3 = { x: cowlEdgeX - 8, y: sign * (doorW - 14), z: doorBeltFrontZ + 16 };
    const glassP1: Pt3 = { x: -135, y: sign * (doorW - 8), z: doorBeltRearZ + 14 };
    const glassP2: Pt3 = { x: -125, y: sign * (roofW - 6), z: roofZ - 22 };
    const glassBasis = computeSideQuadPlaneBasis(glassP0, glassP1, glassP2, sign);
    const glassP3Scene = projectEngXZOntoPlane(
      headerEdgeX + 16,
      headerEdgeZ - 16,
      glassBasis,
      0
    );
    const glassP3: Pt3 = { x: glassP3Scene.x, y: -glassP3Scene.z, z: glassP3Scene.y };

    const sideGlassGeo = trackGeo(buildQuadGeo(glassP0, glassP1, glassP2, glassP3));
    const sideGlassMesh = new THREE.Mesh(sideGlassGeo, matGlass);
    sideGlassMesh.name = sign === 1 ? 'rs200-side-glass-left' : 'rs200-side-glass-right';
    sideGlassMesh.userData.planeNormal = glassBasis.normal.toArray();
    sideGlassMesh.userData.planeOrigin = glassBasis.origin.toArray();
    group.add(sideGlassMesh);

    // 4-sided period EPDM door-glass rubber surround sitting proud of the recessed planar door glass
    const addSideRubberBar = (a: Pt3, b: Pt3, barWidthMm: number, barDepthMm: number, barName: string) => {
      const va = toScene(a.x, a.z, a.y);
      const vb = toScene(b.x, b.z, b.y);
      const len = va.distanceTo(vb);
      if (len < 1) return;
      const dir = new THREE.Vector3().subVectors(vb, va).normalize();
      const perp = new THREE.Vector3().crossVectors(dir, glassBasis.normal).normalize();
      const geo = trackGeo(new THREE.BoxGeometry(barWidthMm * unitScale, len + 12 * unitScale, barDepthMm * unitScale));
      const mesh = new THREE.Mesh(geo, matWindowRubber);
      mesh.name = barName;
      mesh.position
        .addVectors(va, vb)
        .multiplyScalar(0.5)
        .addScaledVector(glassBasis.normal, 5 * unitScale);
      mesh.quaternion.setFromRotationMatrix(
        new THREE.Matrix4().makeBasis(perp, dir, glassBasis.normal)
      );
      group.add(mesh);
    };
    const sideTag = sign === 1 ? 'left' : 'right';
    addSideRubberBar(glassP0, glassP1, 20, 18, `rs200-side-rubber-waist-${sideTag}`);
    addSideRubberBar(glassP2, glassP3, 22, 18, `rs200-side-rubber-top-${sideTag}`);
    addSideRubberBar(glassP0, glassP3, 20, 18, `rs200-side-rubber-front-${sideTag}`);

    // Polycarbonate rally sliding window hatch frame overlay — mathematically coplanar with side glass!
    if (sideHatchTex) {
      const hatchGeo = trackGeo(
        buildCoplanarOverlayGeo(
          glassBasis,
          260 * unitScale,
          932 * unitScale,
          600 * unitScale,
          310 * unitScale,
          3 * unitScale
        )
      );
      const hatchMesh = new THREE.Mesh(hatchGeo, makeDecalMat(sideHatchTex));
      hatchMesh.name = sign === 1 ? 'rs200-window-hatch-left' : 'rs200-window-hatch-right';
      group.add(hatchMesh);
    }

    // Flush black B-pillar door frame aligned directly along exact glass rear edge (p1 -> p2)
    const bStart = toScene(glassP1.x, glassP1.z, glassP1.y);
    const bEnd = toScene(glassP2.x, glassP2.z, glassP2.y);
    const bLen = bStart.distanceTo(bEnd);
    const bFrameGeo = trackGeo(new THREE.BoxGeometry(36 * unitScale, bLen + 14 * unitScale, 24 * unitScale));
    const bFrame = new THREE.Mesh(bFrameGeo, matWindowRubber);
    bFrame.name = sign === 1 ? 'rs200-b-pillar-left' : 'rs200-b-pillar-right';
    bFrame.position
      .addVectors(bStart, bEnd)
      .multiplyScalar(0.5)
      .addScaledVector(glassBasis.normal, 4 * unitScale);
    const bBasisMat = new THREE.Matrix4().makeBasis(
      glassBasis.right,
      glassBasis.up,
      glassBasis.normal
    );
    bFrame.quaternion.setFromRotationMatrix(bBasisMat);
    group.add(bFrame);

    // Fitted roof cantrail seal bridging curved roof outer edge down to planar side-glass top edge (0 mm roofline gap!)
    const cantrailSegs = 8;
    const roofEdgeAsc = [...roofOuterEdge].sort((a, b) => a.x - b.x);
    const roofEdgeYPts: Array<[number, number]> = roofEdgeAsc.map((p) => [p.x, p.y]);
    const roofEdgeZPts: Array<[number, number]> = roofEdgeAsc.map((p) => [p.x, p.z]);
    const cantrailStations: Pt3[][] = [];
    for (let i = 0; i <= cantrailSegs; i++) {
      const t = i / cantrailSegs;
      const gx = glassP2.x + (glassP3.x - glassP2.x) * t;
      const gy = Math.abs(glassP2.y) + (Math.abs(glassP3.y) - Math.abs(glassP2.y)) * t;
      const gz = glassP2.z + (glassP3.z - glassP2.z) * t;
      cantrailStations.push([
        { x: gx, y: sign * (sampleLinear(roofEdgeYPts, gx) + 1), z: sampleLinear(roofEdgeZPts, gx) + 2 },
        { x: gx, y: sign * (gy + 4), z: gz - 8 },
      ]);
    }
    const cantrailGeo = trackGeo(
      buildOrientedLoft(cantrailStations, sideUV, sideOut, sign, false)
    );
    const cantrailMesh = new THREE.Mesh(cantrailGeo, matWindowRubber);
    cantrailMesh.name = `rs200-roof-cantrail-${sign > 0 ? 'left' : 'right'}`;
    group.add(cantrailMesh);

    // Fitted A-pillar seal bridging exact windscreen outer edge -> side-glass front edge (0 mm A-pillar slit!)
    const aSealStations: Pt3[][] = wsOuterEdge.map((wp, idx) => {
      const t = idx / Math.max(1, wsOuterEdge.length - 1);
      const gx = glassP0.x + (glassP3.x - glassP0.x) * t;
      const gy = Math.abs(glassP0.y) + (Math.abs(glassP3.y) - Math.abs(glassP0.y)) * t;
      const gz = glassP0.z + (glassP3.z - glassP0.z) * t;
      return [
        { x: wp.x + 2, y: sign * (wp.y - 2), z: wp.z + 2 },
        { x: gx - 4, y: sign * (gy + 6), z: gz - 2 },
      ];
    });
    const aSealGeo = trackGeo(
      buildOrientedLoft(
        aSealStations,
        sideUV,
        (_p, s) => new THREE.Vector3(0.45, 0.35, -s * 0.82).normalize(),
        sign,
        false
      )
    );
    const aSealMesh = new THREE.Mesh(aSealGeo, matWindowRubber);
    aSealMesh.name = `rs200-a-pillar-seal-${sign > 0 ? 'left' : 'right'}`;
    group.add(aSealMesh);

    const handleGeo = trackGeo(new THREE.BoxGeometry(118, 42, 18));
    const handle = new THREE.Mesh(handleGeo, matTrimBlack);
    handle.position.copy(toScene(-55, 628, sign * (doorW + 16)));
    group.add(handle);

    // Solid dark-blue triangular rear C-pillar fairing locked onto exact side shoulder, roof corner & B-pillar (0 mm wedge gap!)
    const cp0: Pt3 = { x: -135, y: sign * (doorW - 2), z: doorBeltRearZ + 10 };
    const cp1: Pt3 = { x: -690, y: sign * (doorW + 12), z: doorBeltRearZ + 112 };
    const cp2: Pt3 = { x: roofRearCornerPt.x, y: sign * roofRearCornerPt.y, z: roofRearCornerPt.z };
    const cp3: Pt3 = { x: -125, y: sign * roofW, z: roofZ - 22 };
    const cPillarBasis = computeSideQuadPlaneBasis(cp0, cp1, cp2, sign);
    const cPillarGeo = trackGeo(buildQuadGeo(cp0, cp1, cp2, cp3));
    const cIdx = cPillarGeo.getIndex();
    const cNorm = cPillarGeo.getAttribute('normal');
    if (cIdx && cNorm) {
      const n0 = new THREE.Vector3().fromBufferAttribute(cNorm, 0);
      if (n0.dot(cPillarBasis.normal) < 0) {
        const arr = Array.from(cIdx.array);
        for (let i = 0; i < arr.length; i += 3) {
          const tmp = arr[i + 1];
          arr[i + 1] = arr[i + 2];
          arr[i + 2] = tmp;
        }
        cPillarGeo.setIndex(arr);
        cPillarGeo.computeVertexNormals();
      }
    }
    const cPillarMesh = new THREE.Mesh(
      cPillarGeo,
      livery === 'rally-livery' ? matBodyLivery : matBodySolid
    );
    cPillarMesh.name = sign === 1 ? 'rs200-c-pillar-left' : 'rs200-c-pillar-right';
    group.add(cPillarMesh);
    if (livery === 'rally-livery') {
      const cPillarInner = new THREE.Mesh(cPillarGeo, matBodyLiveryInner);
      cPillarInner.name = sign === 1 ? 'rs200-c-pillar-inner-left' : 'rs200-c-pillar-inner-right';
      group.add(cPillarInner);
    }

    // Small amber front-fender side repeater right behind front arch (Image 2!)
    const repGeo = trackGeo(new THREE.BoxGeometry(28, 36, 16));
    const rep = new THREE.Mesh(repGeo, matAmber);
    rep.position.copy(toScene(1188, 435, sign * (doorW + 18)));
    group.add(rep);

    // Teardrop Sierra Door Mirror (strictly <= 876 mm half-width!)
    const mirrorGeo = trackGeo(new THREE.SphereGeometry(48, 16, 12));
    mirrorGeo.scale(1.25, 0.85, 1.55);
    const mirrorBody = new THREE.Mesh(mirrorGeo, matBodySolid);
    mirrorBody.position.copy(toScene(1002, 742, sign * 802));
    mirrorBody.castShadow = true;
    group.add(mirrorBody);

    if (livery === 'rally-livery' && fordOvalTex) {
      const mDecalGeo = trackGeo(new THREE.PlaneGeometry(88, 38));
      mDecalGeo.rotateY(Math.PI / 2);
      const mDecal = new THREE.Mesh(mDecalGeo, makeDecalMat(fordOvalTex));
      mDecal.name = `rs200-mirror-decal-${sign > 0 ? 'left' : 'right'}`;
      mDecal.position.copy(toScene(1062, 742, sign * 804));
      group.add(mDecal);
    }

    const stalkGeo = trackGeo(new THREE.BoxGeometry(55, 22, 78));
    const stalk = new THREE.Mesh(stalkGeo, matTrimBlack);
    stalk.position.copy(toScene(1010, 725, sign * 755));
    group.add(stalk);

    // Lower rear flank mid-engine cooling intake scoop
    const intakeGeo = trackGeo(
      buildQuadGeo(
        { x: -240, y: sign * (doorW + 24), z: 245 },
        { x: -570, y: sign * (archLipW - 14), z: 230 },
        { x: -555, y: sign * (archLipW - 18), z: 625 },
        { x: -255, y: sign * (doorW + 20), z: 545 }
      )
    );
    group.add(new THREE.Mesh(intakeGeo, matTrimBlack));
    const vaneGeo = trackGeo(new THREE.BoxGeometry(340, 14, 48));
    const vane = new THREE.Mesh(vaneGeo, matBodySolid);
    vane.position.copy(toScene(-415, 415, sign * (doorW + 40)));
    group.add(vane);

    // Bold blue/black Rally Mudflaps hanging behind all 4 wheel arches (z = -65..165)
    const flapFrontGeo = trackGeo(new THREE.BoxGeometry(10, 230, 220));
    const flapF = new THREE.Mesh(flapFrontGeo, matMudflap);
    flapF.position.copy(toScene(frontAxleX - 365, 50, sign * 735));
    group.add(flapF);

    const flapRearGeo = trackGeo(new THREE.BoxGeometry(10, 230, 220));
    const flapR = new THREE.Mesh(flapRearGeo, matMudflap);
    flapR.position.copy(toScene(rearAxleX - 365, 50, sign * 730));
    group.add(flapR);

    // Crisp side-oriented Works Rally Sponsor Decals (always readable left-to-right on BOTH sides!)
    if (livery === 'rally-livery') {
      const sideRotY = sign === 1 ? Math.PI : 0; // +Y left side -> faces -Z (needs rotY=PI so +X reads left-to-right!)
      if (skirtSponsorsTex) {
        const skGeo = trackGeo(new THREE.PlaneGeometry(1420, 145));
        skGeo.rotateY(sideRotY);
        const skMesh = new THREE.Mesh(skGeo, makeDecalMat(skirtSponsorsTex));
        skMesh.name = `rs200-skirt-sponsors-${sign > 0 ? 'left' : 'right'}`;
        skMesh.position.copy(toScene(260, 102, sign * (sillW + 28)));
        group.add(skMesh);
      }
      if (pirelliRedTex) {
        const rpGeo = trackGeo(new THREE.PlaneGeometry(540, 145));
        rpGeo.rotateY(sideRotY);
        const rpMesh = new THREE.Mesh(rpGeo, makeDecalMat(pirelliRedTex));
        rpMesh.name = `rs200-rear-pirelli-${sign > 0 ? 'left' : 'right'}`;
        rpMesh.position.copy(toScene(-1420, 748, sign * (archLipW - 40)));
        group.add(rpMesh);

        // Front upper fender PIRELLI crest accent
        const fpGeo = trackGeo(new THREE.PlaneGeometry(390, 96));
        fpGeo.rotateX(-Math.PI / 2);
        fpGeo.rotateZ(sign === 1 ? Math.PI / 2 : -Math.PI / 2);
        const fpMesh = new THREE.Mesh(fpGeo, makeDecalMat(pirelliRedTex));
        fpMesh.name = `rs200-front-fender-pirelli-${sign > 0 ? 'left' : 'right'}`;
        fpMesh.position.copy(toScene(1660, 588, sign * 795));
        fpMesh.rotation.y = sign * 0.25;
        group.add(fpMesh);
      }
      if (shellLogoTex) {
        // C-pillar Shell scallop — strictly coplanar with exact C-pillar triangle (cp0, cp1, cp2)
        const cpLogoGeo = trackGeo(
          buildCoplanarOverlayGeo(
            cPillarBasis,
            -365 * unitScale,
            965 * unitScale,
            235 * unitScale,
            235 * unitScale,
            4 * unitScale
          )
        );
        const cpLogo = new THREE.Mesh(cpLogoGeo, makeDecalMat(shellLogoTex));
        cpLogo.name = sign === 1 ? 'rs200-c-pillar-logo-left' : 'rs200-c-pillar-logo-right';
        group.add(cpLogo);

        // Front wing Shell scallop
        const fwLogoGeo = trackGeo(new THREE.PlaneGeometry(175, 175));
        fwLogoGeo.rotateY(sideRotY);
        const fwLogo = new THREE.Mesh(fwLogoGeo, makeDecalMat(shellLogoTex));
        fwLogo.name = `rs200-front-wing-shell-${sign > 0 ? 'left' : 'right'}`;
        fwLogo.position.copy(toScene(1955, 425, sign * (archLipW - 22)));
        group.add(fwLogo);
      }
      if (bilsteinTex) {
        const biGeo = trackGeo(new THREE.PlaneGeometry(225, 130));
        biGeo.rotateY(sideRotY);
        const biMesh = new THREE.Mesh(biGeo, makeDecalMat(bilsteinTex));
        biMesh.name = `rs200-front-bilstein-${sign > 0 ? 'left' : 'right'}`;
        biMesh.position.copy(toScene(1998, 255, sign * (archLipW - 24)));
        group.add(biMesh);
      }
      if (pirelliBlackTex) {
        const pbGeo = trackGeo(new THREE.PlaneGeometry(220, 62));
        pbGeo.rotateY(sideRotY);
        const pbMesh = new THREE.Mesh(pbGeo, makeDecalMat(pirelliBlackTex));
        pbMesh.name = `rs200-front-lower-pirelli-${sign > 0 ? 'left' : 'right'}`;
        pbMesh.position.copy(toScene(2002, 108, sign * (archLipW - 38)));
        group.add(pbMesh);
      }
    }
  }

  // Twin black windshield wipers
  for (const wy of [-320, 180]) {
    const wGeo = trackGeo(
      new THREE.TubeGeometry(
        new THREE.LineCurve3(
          toScene(cowlCenterX + 8, cowlCrownZ + 8, wy),
          toScene(cowlCenterX - 75, cowlCrownZ + 68, wy + 290)
        ),
        2,
        7,
        6,
        false
      )
    );
    group.add(new THREE.Mesh(wGeo, matTrimBlack));
  }

  // ------------------------------------------------------------------
  // 7. Front Fascia Details: Grille, Hella Rallye 1000 Covers, Warm Headlamps,
  //    Amber Corner Indicators, Brake Ducts, Bonnet NACA Ducts & Decals
  // ------------------------------------------------------------------
  const grilleBackingGeo = trackGeo(new THREE.BoxGeometry(26, 138, 756));
  const grilleBacking = new THREE.Mesh(grilleBackingGeo, matWheelWell);
  grilleBacking.position.copy(toScene(frontNoseX - 13, 178, 0));
  group.add(grilleBacking);

  const grilleGeo = trackGeo(new THREE.PlaneGeometry(760, 140));
  grilleGeo.rotateY(Math.PI / 2);
  const grilleMesh = new THREE.Mesh(grilleGeo, matGrille);
  grilleMesh.position.copy(toScene(frontNoseX + 1, 178, 0));
  group.add(grilleMesh);

  // Curved black brow trim hugging the swept bonnet nose lip cleanly
  const browRowTop = makeBroadStation(frontNoseX - 14, 282, archLipW - 76, 268, 66, 3.6, 2.2);
  const browRowBot = makeBroadStation(frontNoseX - 12, 268, archLipW - 76, 256, 66, 3.6, 2.2);
  addLoftMesh([browRowTop, browRowBot], matTrimBlack, () => new THREE.Vector3(1, 0, 0), 1, 2, false);

  if (fordOvalTex) {
    const badgeGeo = trackGeo(new THREE.PlaneGeometry(98, 42));
    badgeGeo.rotateY(Math.PI / 2);
    const badge = new THREE.Mesh(badgeGeo, makeDecalMat(fordOvalTex));
    badge.name = 'rs200-front-badge';
    badge.position.copy(toScene(frontNoseX - 24, 358, 0));
    badge.rotation.z = 0.25;
    group.add(badge);
  }

  if (livery === 'rally-livery') {
    if (shellTex) {
      const shGeo = trackGeo(new THREE.PlaneGeometry(680, 195));
      shGeo.rotateX(-Math.PI / 2);
      shGeo.rotateY(-Math.PI / 2);
      const shMesh = new THREE.Mesh(shGeo, makeDecalMat(shellTex));
      shMesh.name = 'rs200-bonnet-shell';
      shMesh.position.copy(toScene(frontAxleX + 340, 520, 0));
      shMesh.rotation.z = -0.34;
      group.add(shMesh);
    }
    if (pirelliBlackTex) {
      for (const py of [-485, 485]) {
        const pfGeo = trackGeo(new THREE.PlaneGeometry(290, 68));
        pfGeo.rotateY(Math.PI / 2);
        const pfMesh = new THREE.Mesh(pfGeo, makeDecalMat(pirelliBlackTex));
        pfMesh.name = `rs200-front-chin-pirelli-${py > 0 ? 'left' : 'right'}`;
        pfMesh.position.copy(toScene(frontNoseX + 3, 46, py));
        group.add(pfMesh);
      }
    }
  }

  for (const sign of [1, -1] as const) {
    const lampX = frontNoseX - 78;
    const lampY = sign * 590;
    const lampZ = 415;

    const cowlGeo = trackGeo(new THREE.CylinderGeometry(96, 108, 320, 22));
    cowlGeo.rotateZ(Math.PI / 2);
    const cowlMesh = new THREE.Mesh(cowlGeo, matBodySolid);
    cowlMesh.position.copy(toScene(lampX - 138, lampZ + 12, lampY));
    cowlMesh.rotation.z = 0.22;
    cowlMesh.castShadow = true;
    cowlMesh.receiveShadow = true;
    group.add(cowlMesh);

    const bezelGeo = trackGeo(new THREE.TorusGeometry(82, 11, 12, 24));
    bezelGeo.rotateY(Math.PI / 2);
    const bezelMesh = new THREE.Mesh(bezelGeo, matTrimBlack);
    bezelMesh.position.copy(toScene(lampX + 22, lampZ, lampY));
    group.add(bezelMesh);

    const reflectorGeo = trackGeo(new THREE.CircleGeometry(78, 24));
    reflectorGeo.rotateY(Math.PI / 2);
    const reflector = new THREE.Mesh(reflectorGeo, matChrome);
    reflector.position.copy(toScene(lampX + 16, lampZ, lampY));
    group.add(reflector);

    // Warm glowing halogen lens matching Image 3 motion shot!
    const lensGeo = trackGeo(new THREE.SphereGeometry(78, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.42));
    lensGeo.rotateZ(-Math.PI / 2);
    const lensMesh = new THREE.Mesh(lensGeo, matHeadlampWarm);
    lensMesh.position.copy(toScene(lampX - 8, lampZ, lampY));
    group.add(lensMesh);

    // Twin Hella Rallye 1000 spotlights overlapping central grille corners
    const spX = frontNoseX - 21;
    const spY = sign * 308;
    const spZ = 190;
    const spBodyGeo = trackGeo(new THREE.CylinderGeometry(78, 74, 38, 24));
    spBodyGeo.rotateZ(Math.PI / 2);
    const spBody = new THREE.Mesh(spBodyGeo, matTrimBlack);
    spBody.position.copy(toScene(spX, spZ, spY));
    group.add(spBody);

    const spFaceGeo = trackGeo(new THREE.CircleGeometry(75, 24));
    spFaceGeo.rotateY(Math.PI / 2);
    const spFace = new THREE.Mesh(
      spFaceGeo,
      livery === 'rally-livery' ? matHellaCover : matHeadlampWarm
    );
    spFace.position.copy(toScene(spX + 20, spZ, spY));
    group.add(spFace);

    // Amber wrap-around indicator strip
    const indGeo = trackGeo(
      buildQuadGeo(
        { x: frontNoseX - 10, y: sign * 475, z: 222 },
        { x: frontNoseX - 50, y: sign * 755, z: 222 },
        { x: frontNoseX - 50, y: sign * 755, z: 266 },
        { x: frontNoseX - 10, y: sign * 475, z: 266 }
      )
    );
    group.add(new THREE.Mesh(indGeo, matAmber));

    // Lower outboard rectangular brake cooling duct
    const bdGeo = trackGeo(
      buildQuadGeo(
        { x: frontNoseX - 6, y: sign * 485, z: 108 },
        { x: frontNoseX - 30, y: sign * 695, z: 108 },
        { x: frontNoseX - 30, y: sign * 695, z: 168 },
        { x: frontNoseX - 6, y: sign * 485, z: 168 }
      )
    );
    group.add(new THREE.Mesh(bdGeo, matGrille));

    // Dual recessed black Bonnet NACA Radiator-Exit Ducts
    const nacaGeo = trackGeo(
      buildQuadGeo(
        { x: frontAxleX + 185, y: sign * 255, z: 576 },
        { x: frontAxleX + 185, y: sign * 470, z: 568 },
        { x: frontAxleX - 95, y: sign * 490, z: 626 },
        { x: frontAxleX - 95, y: sign * 245, z: 638 }
      )
    );
    group.add(new THREE.Mesh(nacaGeo, matTrimBlack));
  }

  // ------------------------------------------------------------------
  // 8. Authentic RS200 Evolution Rear Fascia (Image 1 Exact!):
  //    Full-width black lamp band, amber-out/red-mid/white-in lamps,
  //    yellow RS200 EVO plate, RS 200 / Shell / Ford badges,
  //    3 lower mesh vents, red tow-hook arrow & wide twin exhaust pipes
  // ------------------------------------------------------------------
  const tailBandGeo = trackGeo(new THREE.BoxGeometry(30, 134, (archLipW - 58) * 2));
  const tailBand = new THREE.Mesh(tailBandGeo, matTrimBlack);
  tailBand.position.copy(toScene(rearTailX + 50, 575, 0));
  group.add(tailBand);

  // Yellow UK license plate centered in rear fascia band
  if (ukPlateTex) {
    const plateGeo = trackGeo(new THREE.PlaneGeometry(520, 118));
    plateGeo.rotateY(-Math.PI / 2);
    const plate = new THREE.Mesh(plateGeo, makeDecalMat(ukPlateTex));
    plate.name = 'rs200-rear-plate';
    plate.position.copy(toScene(rearTailX + 32, 575, 0));
    group.add(plate);
  }

  // Rear deck badges: RS 200 left, Shell center, Ford oval right
  if (livery === 'rally-livery') {
    if (rs200BadgeTex) {
      const rBadgeGeo = trackGeo(new THREE.PlaneGeometry(290, 92));
      rBadgeGeo.rotateY(-Math.PI / 2);
      const rBadge = new THREE.Mesh(rBadgeGeo, makeDecalMat(rs200BadgeTex));
      rBadge.name = 'rs200-rear-rs200-badge';
      rBadge.position.copy(toScene(rearTailX + 39, 695, 480)); // +Y left looking from rear!
      group.add(rBadge);
    }
    if (shellTex) {
      const shRearGeo = trackGeo(new THREE.PlaneGeometry(430, 128));
      shRearGeo.rotateY(-Math.PI / 2);
      const shRear = new THREE.Mesh(shRearGeo, makeDecalMat(shellTex));
      shRear.name = 'rs200-rear-shell-badge';
      shRear.position.copy(toScene(rearTailX + 39, 710, -20));
      group.add(shRear);
    }
    if (fordOvalTex) {
      const foRearGeo = trackGeo(new THREE.PlaneGeometry(118, 52));
      foRearGeo.rotateY(-Math.PI / 2);
      const foRear = new THREE.Mesh(foRearGeo, makeDecalMat(fordOvalTex));
      foRear.name = 'rs200-rear-ford-badge';
      foRear.position.copy(toScene(rearTailX + 39, 695, -595)); // -Y right looking from rear!
      group.add(foRear);
    }
    if (towArrowTex) {
      const arrGeo = trackGeo(new THREE.PlaneGeometry(68, 120));
      arrGeo.rotateY(-Math.PI / 2);
      const arr = new THREE.Mesh(arrGeo, makeDecalMat(towArrowTex));
      arr.name = 'rs200-rear-tow-arrow';
      arr.position.copy(toScene(rearTailX + 57, 250, -35));
      group.add(arr);
    }
  }

  // Three lower rectangular black mesh vents across the white rear bumper apron (Image 1!)
  for (const vy of [-470, 0, 470]) {
    const lvGeo = trackGeo(new THREE.PlaneGeometry(390, 122));
    lvGeo.rotateY(-Math.PI / 2);
    const lvMesh = new THREE.Mesh(lvGeo, matGrille);
    lvMesh.position.copy(toScene(rearTailX + 54, 392, vy));
    group.add(lvMesh);
  }

  // Left & Right multi-zone RS200 tail-lamp clusters (amber outer / red middle / white reverse inner)
  const leftLampGeo = trackGeo(new THREE.PlaneGeometry(385, 118));
  leftLampGeo.rotateY(-Math.PI / 2);
  const leftLamp = new THREE.Mesh(leftLampGeo, matTailLeft);
  leftLamp.position.copy(toScene(rearTailX + 32, 575, 585)); // +Y left looking from rear
  group.add(leftLamp);

  const rightLampGeo = trackGeo(new THREE.PlaneGeometry(385, 118));
  rightLampGeo.rotateY(-Math.PI / 2);
  const rightLamp = new THREE.Mesh(rightLampGeo, matTailRight);
  rightLamp.position.copy(toScene(rearTailX + 32, 575, -585)); // -Y right looking from rear
  group.add(rightLamp);

  // Widely spaced twin brushed-chrome exhaust tailpipes peeking below bumper arch
  for (const sign of [1, -1] as const) {
    const exGeo = trackGeo(new THREE.CylinderGeometry(36, 36, 175, 16));
    exGeo.rotateZ(Math.PI / 2);
    const exPipe = new THREE.Mesh(exGeo, matChrome);
    exPipe.position.copy(toScene(rearTailX + 100, 148, sign * 445));
    group.add(exPipe);
  }

  // ------------------------------------------------------------------
  // 9. High-Detail 7-Spoke Speedline Multi-Piece Rally Wheels
  //    (Parametric & staggered-ready when options.wheelTire is provided;
  //    defaults to exact legacy tireR = 315, rimR = 216, wheelW = 235, flush on y = 0)
  // ------------------------------------------------------------------
  const tireSpec = options.wheelTire ? computeTireGeometryMm(options.wheelTire) : null;
  const rearTireSpec = options.wheelTire ? computeRearTireGeometryMm(options.wheelTire) : null;
  const tireR = tireSpec ? tireSpec.tireRadiusMm : 315;
  const rimR = tireSpec ? tireSpec.rimRadiusMm : 216;
  const wheelW = tireSpec ? tireSpec.tireWidthMm : 235;
  const offsetDeltaMm = tireSpec ? tireSpec.offsetDeltaMm : 0;

  const rearTireR = rearTireSpec ? rearTireSpec.tireRadiusMm : tireR;
  const rearRimR = rearTireSpec ? rearTireSpec.rimRadiusMm : rimR;
  const rearWheelW = rearTireSpec ? rearTireSpec.tireWidthMm : wheelW;
  const rearOffsetDeltaMm = rearTireSpec ? rearTireSpec.offsetDeltaMm : offsetDeltaMm;

  const isStaggered =
    Math.abs(rearWheelW - wheelW) > 0.1 ||
    Math.abs(rearTireR - tireR) > 0.1 ||
    Math.abs(rearRimR - rimR) > 0.1;

  if (showWheels) {
    const buildAxleWheelGeos = (wTireR: number, wRimR: number, wWidth: number) => {
      const sidewallMm = Math.max(18, wTireR - wRimR);
      const halfW = wWidth * 0.5;
      const shoulderDrop = Math.min(22, sidewallMm * 0.28);
      const shoulderInset = Math.min(28, Math.max(12, halfW * 0.24));
      const lipInset = Math.min(10, Math.max(4, halfW * 0.085));
      const beadRise = Math.min(40, sidewallMm * 0.42);
      const barrelLipInset = Math.min(14, Math.max(6, halfW * 0.12));
      const barrelInnerR = Math.max(70, wRimR - 30);
      const discR = tireSpec ? Math.max(106, Math.min(188, wRimR - 36)) : 168;
      const caliperW = Math.min(82, discR * 0.49);
      const caliperH = Math.min(130, discR * 0.77);
      const hubR = Math.min(58, wRimR * 0.27);
      const spokeLen = Math.max(44, wRimR - Math.max(64, hubR + 6));
      const spokeFaceDepth = Math.min(82, Math.max(22, halfW * 0.37));
      const faceInset = Math.min(96, Math.max(36, halfW * 0.49));

      const tireProfile: THREE.Vector2[] = [
        new THREE.Vector2(wRimR - 4, -halfW + lipInset),
        new THREE.Vector2(wRimR + beadRise, -halfW),
        new THREE.Vector2(wTireR - shoulderDrop, -halfW + Math.min(6, shoulderInset * 0.25)),
        new THREE.Vector2(wTireR, -halfW + shoulderInset),
        new THREE.Vector2(wTireR, halfW - shoulderInset),
        new THREE.Vector2(wTireR - shoulderDrop, halfW - Math.min(6, shoulderInset * 0.25)),
        new THREE.Vector2(wRimR + beadRise, halfW),
        new THREE.Vector2(wRimR - 4, halfW - lipInset),
        new THREE.Vector2(wRimR - 4, -halfW + lipInset),
      ];
      const tireGeo = trackGeo(new THREE.LatheGeometry(tireProfile, 36));
      tireGeo.rotateX(Math.PI / 2);

      const rimBarrelProfile: THREE.Vector2[] = [
        new THREE.Vector2(barrelInnerR, -halfW + barrelLipInset),
        new THREE.Vector2(wRimR, -halfW + Math.min(10, barrelLipInset * 0.72)),
        new THREE.Vector2(wRimR, halfW - Math.min(10, barrelLipInset * 0.72)),
        new THREE.Vector2(wRimR - 18, halfW - Math.min(8, barrelLipInset * 0.58)),
        new THREE.Vector2(wRimR - 24, halfW - spokeFaceDepth),
        new THREE.Vector2(barrelInnerR, -halfW + barrelLipInset),
      ];
      const barrelGeo = trackGeo(new THREE.LatheGeometry(rimBarrelProfile, 32));
      barrelGeo.rotateX(Math.PI / 2);

      const discGeo = trackGeo(new THREE.CylinderGeometry(discR, discR, 28, 28));
      discGeo.rotateX(Math.PI / 2);
      const hubGeo = trackGeo(new THREE.CylinderGeometry(hubR, hubR + 8, 68, 20));
      hubGeo.rotateX(Math.PI / 2);
      const spokeGeo = trackGeo(new THREE.BoxGeometry(Math.min(40, wRimR * 0.19), spokeLen, 24));
      const boltGeo = trackGeo(new THREE.CylinderGeometry(5, 5, 10, 6));
      boltGeo.rotateX(Math.PI / 2);
      const caliperGeo = trackGeo(new THREE.BoxGeometry(caliperW, caliperH, 56));

      return {
        tireGeo,
        barrelGeo,
        discGeo,
        hubGeo,
        spokeGeo,
        boltGeo,
        caliperGeo,
        halfW,
        wRimR,
        discR,
        hubR,
        spokeLen,
        faceInset,
      };
    };

    const frontGeos = buildAxleWheelGeos(tireR, rimR, wheelW);
    const rearGeos = isStaggered
      ? buildAxleWheelGeos(rearTireR, rearRimR, rearWheelW)
      : frontGeos;

    // Keep rear axle flush on y = 0 even when rear rim/tyre diameter differs from front
    const rearWheelZ = wheelZ + (rearTireR - tireR);
    const wheelCoords = [
      { axle: 'front' as const, side: 'left' as const, x: frontAxleX, y: 751, z: wheelZ, offset: offsetDeltaMm, geos: frontGeos },
      { axle: 'front' as const, side: 'right' as const, x: frontAxleX, y: -751, z: wheelZ, offset: offsetDeltaMm, geos: frontGeos },
      { axle: 'rear' as const, side: 'left' as const, x: rearAxleX, y: 748.5, z: rearWheelZ, offset: rearOffsetDeltaMm, geos: rearGeos },
      { axle: 'rear' as const, side: 'right' as const, x: rearAxleX, y: -748.5, z: rearWheelZ, offset: rearOffsetDeltaMm, geos: rearGeos },
    ];

    for (const wc of wheelCoords) {
      const sign: 1 | -1 = wc.y >= 0 ? 1 : -1;
      const g = wc.geos;
      const wGroup = new THREE.Group();
      wGroup.name = `rs200-wheel-${wc.axle}-${wc.side}`;
      wGroup.userData.wheelCorner = { axle: wc.axle, side: wc.side, sign };
      wGroup.rotation.order = 'YXZ';
      wGroup.position.copy(toScene(wc.x, wc.z, wc.y + sign * wc.offset));

      const tireMesh = new THREE.Mesh(g.tireGeo, matTire);
      tireMesh.name = 'wheel-tire';
      tireMesh.castShadow = true;
      tireMesh.receiveShadow = true;
      wGroup.add(tireMesh);

      const barrelMesh = new THREE.Mesh(g.barrelGeo, matChrome);
      if (sign > 0) {
        barrelMesh.rotation.y = Math.PI;
      }
      wGroup.add(barrelMesh);

      const disc = new THREE.Mesh(g.discGeo, matBrakeDisc);
      disc.position.z = -sign * 20;
      wGroup.add(disc);
      const caliper = new THREE.Mesh(g.caliperGeo, matCaliper);
      caliper.position.set(-(g.discR * 0.63), g.discR * 0.42, -sign * 20);
      wGroup.add(caliper);

      const faceZ = -sign * Math.max(20, g.halfW - g.faceInset);
      const hub = new THREE.Mesh(g.hubGeo, matAlloy);
      hub.position.z = faceZ;
      wGroup.add(hub);

      const centerCap = new THREE.Mesh(g.hubGeo, matChrome);
      centerCap.scale.set(0.42, 0.42, 0.55);
      centerCap.position.z = faceZ - sign * 24;
      wGroup.add(centerCap);

      // Authentic 7-spoke Speedline multi-piece rally wheel (verified from Image 2!)
      const midR = g.hubR * 0.82 + g.spokeLen * 0.5;
      for (let i = 0; i < 7; i++) {
        const ang = (i / 7) * Math.PI * 2;
        const spoke = new THREE.Mesh(g.spokeGeo, matAlloy);
        spoke.position.set(Math.cos(ang) * midR, Math.sin(ang) * midR, faceZ);
        spoke.rotation.z = ang - Math.PI / 2;
        wGroup.add(spoke);
      }

      // 16 split-rim chrome perimeter bolts around stepped lip
      for (let i = 0; i < 16; i++) {
        const ang = (i / 16) * Math.PI * 2;
        const bolt = new THREE.Mesh(g.boltGeo, matChrome);
        bolt.position.set(
          Math.cos(ang) * (g.wRimR - 18),
          Math.sin(ang) * (g.wRimR - 18),
          faceZ - sign * 18
        );
        wGroup.add(bolt);
      }

      group.add(wGroup);
    }
  }

  // ------------------------------------------------------------------
  // 10. Grounded Radial Contact Shadow
  // ------------------------------------------------------------------
  if (showContactShadow) {
    const shTex = trackTex(makeContactShadowTexture(anisotropy));
    if (shTex) {
      const maxOutOffset = Math.max(0, offsetDeltaMm, rearOffsetDeltaMm);
      const extraHalfW = Math.max(0, (Math.max(wheelW, rearWheelW) - 235) * 0.5);
      const shGeo = trackGeo(new THREE.PlaneGeometry(4500, 2280 + (maxOutOffset + extraHalfW) * 2));
      shGeo.rotateX(-Math.PI / 2);
      shGeo.userData.isGroundShadow = true;
      const shMat = trackMat(
        new THREE.MeshBasicMaterial({
          map: shTex,
          transparent: true,
          opacity: 0.72,
          depthWrite: false,
          polygonOffset: true,
          polygonOffsetFactor: -1,
          polygonOffsetUnits: -1,
        })
      );
      const shMesh = new THREE.Mesh(shGeo, shMat);
      shMesh.position.copy(toScene(230, -(tireR - wheelZ) + 1.5, 0));
      shMesh.userData.isGroundShadow = true;
      shMesh.name = 'contact-shadow';
      group.add(shMesh);
    }
  }

  return { group, geometries, materials, textures };
}
