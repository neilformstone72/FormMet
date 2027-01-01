import * as THREE from 'three';
import {
  CageDimensions,
  EscortArchFlareType,
  EscortFrontBumperStyle,
  EscortFrontSpoilerStyle,
  EscortHeadlampStyle,
  EscortMk2InnerWingHoleSpec,
  EscortRearSpoilerFinish,
  EscortSpotlightConfig,
  VehicleWheelDesign,
} from '../types/engineering';
import {
  computeRearTireGeometryMm,
  computeTireGeometryMm,
  Rs200LiveryId,
  ShowroomWheelTireSpec,
} from './rs200SolidRenderer3d';
import {
  buildPeriodWheelFace,
  createPeriodWheelMaterials,
  getPeriodWheelDishFactor,
} from './periodWheels3d';
import { buildEscortFrontToMidShellPanels } from './escortFrontToMidShell3d';
import { buildEscortMidToRearShellPanels } from './escortMidToRearShell3d';
import { buildEscortFrontRallyReinforcements } from './escortFrontRallyReinforcements3d';
import { buildEscortMidCabinRallyReinforcements } from './escortMidCabinRallyReinforcements3d';
import { buildEscortRearRallyReinforcements } from './escortRearRallyReinforcements3d';

export interface EscortArchFlareSpec {
  id: EscortArchFlareType;
  label: string;
  shortLabel: string;
  frontHalfWidthMm: number;
  rearHalfWidthMm: number;
  frontOverallWidthMm: number;
  rearOverallWidthMm: number;
  frontFlarePerSideMm: number;
  rearFlarePerSideMm: number;
  mountsAboveSwage: boolean;
  notes: string;
}

/**
 * Verified Ford Escort Mk2 arch flare profiles referenced to the 1,595 mm
 * (±797.5 mm) factory steel bodyshell width at the upper shoulder swage.
 */
export const ESCORT_ARCH_FLARE_OPTIONS: ReadonlyArray<EscortArchFlareSpec> = [
  {
    id: 'standard-steel',
    label: 'Standard Steel (1,595 mm)',
    shortLabel: 'Std 1595',
    frontHalfWidthMm: 797.5,
    rearHalfWidthMm: 797.5,
    frontOverallWidthMm: 1595,
    rearOverallWidthMm: 1595,
    frontFlarePerSideMm: 0,
    rearFlarePerSideMm: 0,
    mountsAboveSwage: false,
    notes: 'Factory un-arched steel wings (1,595 mm overall width).',
  },
  {
    id: 'forest-13',
    label: 'Forest 13" Gr.4 (1,700 mm)',
    shortLabel: 'Forest 1700',
    frontHalfWidthMm: 850,
    rearHalfWidthMm: 850,
    frontOverallWidthMm: 1700,
    rearOverallWidthMm: 1700,
    frontFlarePerSideMm: 52.5,
    rearFlarePerSideMm: 52.5,
    mountsAboveSwage: false,
    notes: '13" gravel-spec alloy arches mounted below/at the upper swage line.',
  },
  {
    id: 'tarmac-1700',
    label: 'FIA Gr.4 Tarmac (1,700 mm)',
    shortLabel: 'Gr.4 1700',
    frontHalfWidthMm: 850,
    rearHalfWidthMm: 850,
    frontOverallWidthMm: 1700,
    rearOverallWidthMm: 1700,
    frontFlarePerSideMm: 52.5,
    rearFlarePerSideMm: 52.5,
    mountsAboveSwage: true,
    notes: 'FIA 1605/650 homologated 1,700 mm flat-top tarmac box arches mounted above swage.',
  },
  {
    id: 'tarmac-wide',
    label: 'Wide Tarmac 15" (1,735F / 1,875R)',
    shortLabel: 'Wide 15"',
    frontHalfWidthMm: 867.5,
    rearHalfWidthMm: 937.5,
    frontOverallWidthMm: 1735,
    rearOverallWidthMm: 1875,
    frontFlarePerSideMm: 70,
    rearFlarePerSideMm: 140,
    mountsAboveSwage: true,
    notes: '2-piece 15" tarmac arches (+70 mm/side front, +140 mm/side rear over 1,595 mm tub).',
  },
];

export function getEscortArchFlareMetrics(
  archFlare: EscortArchFlareType = 'tarmac-1700'
): EscortArchFlareSpec {
  return (
    ESCORT_ARCH_FLARE_OPTIONS.find((opt) => opt.id === archFlare) ??
    ESCORT_ARCH_FLARE_OPTIONS[2]
  );
}

export interface EscortMk2SolidBuildOptions {
  livery?: Rs200LiveryId;
  showWheels?: boolean;
  showContactShadow?: boolean;
  isSoftwareGl?: boolean;
  maxAnisotropy?: number;
  wheelTire?: ShowroomWheelTireSpec;
  archFlare?: EscortArchFlareType;
  wheelDesign?: VehicleWheelDesign;
  frontQuarterBumpers?: EscortFrontBumperStyle;
  rearSpoilerFinish?: EscortRearSpoilerFinish;
  headlampStyle?: EscortHeadlampStyle;
  spotlightConfig?: EscortSpotlightConfig;
  frontSpoiler?: EscortFrontSpoilerStyle;
  rearBumper?: EscortFrontBumperStyle;
  /** Render standalone decorative rear tailpipe (disable when live mechanical exhaust hardware is mounted). */
  showExhaustTip?: boolean;
  /** Render simplified standalone interior placeholder props such as the floating red steering hoop (disable when live cockpit hardware is mounted). */
  showStaticInteriorProps?: boolean;
  /** Force-render the stamped standard gearbox & propshaft tunnel even when live Gr.4 hardware is mounted (clearance inspection). */
  showStdTunnel?: boolean;
  /** Escort Mk2 front inner wing strut-top mounting aperture: Large Hole (To 1977, Ø108 mm) vs Small Hole (1977+, Ø85 mm). */
  innerWingHoleSpec?: EscortMk2InnerWingHoleSpec;
}

export interface EscortMk2SolidSceneResult {
  group: THREE.Group;
  geometries: THREE.BufferGeometry[];
  materials: THREE.Material[];
  textures: THREE.Texture[];
}

interface Pt3 {
  x: number; // +X forward (mm)
  y: number; // +Y left/driver (mm)
  z: number; // +Z up from sill/floor datum (mm)
}

// Engineering (+X fwd, +Y left, +Z up) -> Three.js (+X fwd, +Y up, -Z left)
const toScene = (x: number, z: number, y: number): THREE.Vector3 =>
  new THREE.Vector3(x, z, -y);

function makeRoundedRectShape(width: number, height: number, radius: number): THREE.Shape {
  const hw = width * 0.5;
  const hh = height * 0.5;
  const r = Math.min(radius, hw, hh);
  const sh = new THREE.Shape();
  sh.moveTo(-hw + r, -hh);
  sh.lineTo(hw - r, -hh);
  sh.absarc(hw - r, -hh + r, r, -Math.PI * 0.5, 0, false);
  sh.lineTo(hw, hh - r);
  sh.absarc(hw - r, hh - r, r, 0, Math.PI * 0.5, false);
  sh.lineTo(-hw + r, hh);
  sh.absarc(-hw + r, hh - r, r, Math.PI * 0.5, Math.PI, false);
  sh.lineTo(-hw, -hh + r);
  sh.absarc(-hw + r, -hh + r, r, Math.PI, Math.PI * 1.5, false);
  return sh;
}

/**
 * Evenly samples a rounded-rectangle perimeter (NO duplicate closing point) and projects
 * straight spans in small steps so chordal 3D splines conform accurately to curved fascias
 * with zero corner overshoot or flat-chord clipping.
 */
function sampleRoundedRectPerimeter2D(
  width: number,
  height: number,
  radius: number,
  maxStraightStepMm = 60,
  arcSegs = 6
): THREE.Vector2[] {
  const hw = width * 0.5;
  const hh = height * 0.5;
  const r = Math.min(radius, hw, hh);
  const pts: THREE.Vector2[] = [];
  const pushLine = (x0: number, y0: number, x1: number, y1: number) => {
    const len = Math.hypot(x1 - x0, y1 - y0);
    const n = Math.max(1, Math.ceil(len / maxStraightStepMm));
    for (let i = 0; i < n; i++) {
      const t = i / n;
      pts.push(new THREE.Vector2(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t));
    }
  };
  const pushArc = (cx: number, cy: number, a0: number, a1: number) => {
    for (let i = 0; i < arcSegs; i++) {
      const a = a0 + ((a1 - a0) * i) / arcSegs;
      pts.push(new THREE.Vector2(cx + Math.cos(a) * r, cy + Math.sin(a) * r));
    }
  };
  // CCW starting bottom-left after corner arc
  pushLine(-hw + r, -hh, hw - r, -hh);
  pushArc(hw - r, -hh + r, -Math.PI * 0.5, 0);
  pushLine(hw, -hh + r, hw, hh - r);
  pushArc(hw - r, hh - r, 0, Math.PI * 0.5);
  pushLine(hw - r, hh, -hw + r, hh);
  pushArc(-hw + r, hh - r, Math.PI * 0.5, Math.PI);
  pushLine(-hw, hh - r, -hw, -hh + r);
  pushArc(-hw + r, -hh + r, Math.PI, Math.PI * 1.5);
  return pts;
}

/** Ensures every triangle in an indexed or non-indexed BufferGeometry faces the given outward hint. */
function makeOutwardSweptBladeGeo(
  rings: THREE.Vector3[][],
  outwardHintFn: (ringIdx: number, p: THREE.Vector3) => THREE.Vector3
): THREE.BufferGeometry {
  const pCount = rings[0].length;
  const verts: number[] = [];
  const tmpA = new THREE.Vector3();
  const tmpB = new THREE.Vector3();
  const tmpN = new THREE.Vector3();
  const tmpC = new THREE.Vector3();
  for (let i = 0; i < rings.length - 1; i++) {
    const rA = rings[i];
    const rB = rings[i + 1];
    for (let k = 0; k < pCount; k++) {
      const kNext = (k + 1) % pCount;
      const v0 = rA[k];
      const v1 = rB[k];
      const v2 = rB[kNext];
      const v3 = rA[kNext];
      tmpC.copy(v0).add(v1).add(v2).add(v3).multiplyScalar(0.25);
      tmpA.subVectors(v1, v0);
      tmpB.subVectors(v2, v0);
      tmpN.crossVectors(tmpA, tmpB);
      const hint = outwardHintFn(i, tmpC);
      if (tmpN.dot(hint) >= 0) {
        verts.push(v0.x, v0.y, v0.z, v1.x, v1.y, v1.z, v2.x, v2.y, v2.z);
        verts.push(v0.x, v0.y, v0.z, v2.x, v2.y, v2.z, v3.x, v3.y, v3.z);
      } else {
        verts.push(v0.x, v0.y, v0.z, v2.x, v2.y, v2.z, v1.x, v1.y, v1.z);
        verts.push(v0.x, v0.y, v0.z, v3.x, v3.y, v3.z, v2.x, v2.y, v2.z);
      }
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
  geo.computeVertexNormals();
  return geo;
}

function createCanvas(
  w: number,
  h: number
): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } | null {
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
  anisotropy: number
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.anisotropy = Math.max(1, anisotropy);
  tex.needsUpdate = true;
  return tex;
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

function buildThickPlanarQuad(
  p0: Pt3,
  p1: Pt3,
  p2: Pt3,
  p3: Pt3,
  outNormal: THREE.Vector3,
  thicknessMm: number
): THREE.BufferGeometry {
  const f = [
    toScene(p0.x, p0.z, p0.y),
    toScene(p1.x, p1.z, p1.y),
    toScene(p2.x, p2.z, p2.y),
    toScene(p3.x, p3.z, p3.y),
  ];
  const shift = outNormal.clone().normalize().multiplyScalar(-thicknessMm);
  const b = f.map((v) => v.clone().add(shift));

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const pushFace = (a: THREE.Vector3, c0: THREE.Vector3, c1: THREE.Vector3, d: THREE.Vector3) => {
    const base = positions.length / 3;
    for (const v of [a, c0, c1, d]) {
      positions.push(v.x, v.y, v.z);
    }
    uvs.push(0, 0, 1, 0, 1, 1, 0, 1);
    indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
  };

  // Outer face, inner face, and 4 perimeter edge faces for a closed 3D pillar slab
  pushFace(f[0], f[1], f[2], f[3]);
  pushFace(b[3], b[2], b[1], b[0]);
  pushFace(f[0], b[0], b[1], f[1]);
  pushFace(f[1], b[1], b[2], f[2]);
  pushFace(f[2], b[2], b[3], f[3]);
  pushFace(f[3], b[3], b[0], f[0]);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function sampleLinear(pts: Array<[number, number]>, x: number): number {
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
}

// Pure geometric Works Rally stripe livery (no text so both flanks mirror cleanly!)
function makeEscortSideLivery(
  livery: Rs200LiveryId,
  anisotropy: number
): THREE.CanvasTexture | null {
  const c = createCanvas(2048, 512);
  if (!c) return null;
  const { canvas, ctx } = c;
  const W = canvas.width;
  const H = canvas.height;
  const vOf = (z: number) => H - (Math.max(0, Math.min(1300, z)) / 1300) * H;

  if (livery === 'ford-blue') {
    ctx.fillStyle = '#1d4ed8';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#0f2964';
    ctx.fillRect(0, vOf(140), W, vOf(0) - vOf(140));
  } else if (livery === 'rosso-red') {
    ctx.fillStyle = '#b91c1c';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#111827';
    ctx.fillRect(0, vOf(140), W, vOf(0) - vOf(140));
  } else if (livery === 'diamond-white') {
    ctx.fillStyle = '#eef2f6';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(0, vOf(64), W, vOf(0) - vOf(64));
  } else if (
    livery === 'signal-yellow' ||
    livery === 'signal-orange' ||
    livery === 'signal-red' ||
    livery === 'signal-green' ||
    livery === 'signal-blue'
  ) {
    // Authentic single-stage solid Signal paint with satin-black stonechip sill & waist crease
    ctx.fillStyle =
      livery === 'signal-yellow'
        ? '#fcdb38'
        : livery === 'signal-orange'
          ? '#e8481d'
          : livery === 'signal-red'
            ? '#aa041a'
            : livery === 'signal-green'
              ? '#21774f'
              : '#005387';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#11161d';
    ctx.fillRect(0, vOf(95), W, vOf(0) - vOf(95));
    ctx.fillStyle = '#141921';
    ctx.fillRect(0, vOf(648), W, vOf(626) - vOf(648));
  } else {
    // Classic Works Rally Diamond White with Ford Blue & Signal Red horizontal coachlines
    ctx.fillStyle = '#f2f4f7';
    ctx.fillRect(0, 0, W, H);

    // Lower satin-black stonechip sill stripe
    ctx.fillStyle = '#11161d';
    ctx.fillRect(0, vOf(95), W, vOf(0) - vOf(95));

    // Iconic twin Works Rally flank stripes (upper wide dark blue, middle light blue, lower red pinstripe)
    ctx.fillStyle = '#16356b';
    ctx.fillRect(0, vOf(560), W, vOf(460) - vOf(560));
    ctx.fillStyle = '#2563eb';
    ctx.fillRect(0, vOf(458), W, vOf(410) - vOf(458));
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(0, vOf(406), W, vOf(378) - vOf(406));

    // Crisp white competition door roundel (pure geometric circle — no mirrored digits)
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#111827';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.ellipse(W * 0.52, vOf(445), W * 0.085, H * 0.22, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Thin black waist moulding crease running nose-to-tail
    ctx.fillStyle = '#141921';
    ctx.fillRect(0, vOf(648), W, vOf(626) - vOf(648));
  }

  return finalizeTexture(canvas, true, anisotropy);
}

function makeEscortDecal(
  kind: 'grille' | 'scuttle' | 'tail-left' | 'tail-right' | 'plate' | 'cibie' | 'rs1800' | 'door-num',
  anisotropy: number
): THREE.CanvasTexture | null {
  const dims: Record<typeof kind, [number, number]> = {
    grille: [1024, 160],
    scuttle: [1024, 96],
    'tail-left': [384, 128],
    'tail-right': [384, 128],
    plate: [512, 112],
    cibie: [256, 256],
    rs1800: [384, 96],
    'door-num': [256, 256],
  };
  const [W, H] = dims[kind];
  const c = createCanvas(W, H);
  if (!c) return null;
  const { canvas, ctx } = c;

  if (kind === 'grille') {
    // Magnum 25-19-99-0: Mk2 Round-Headlight Plastic Grille (fine horizontal slats + oval badge + outer surround)
    ctx.fillStyle = '#0c0f14';
    ctx.fillRect(0, 0, W, H);
    // Fine horizontal grille slats across central aperture
    ctx.strokeStyle = '#2c3440';
    ctx.lineWidth = 6;
    for (let y = 18; y < H - 10; y += 18) {
      ctx.beginPath();
      ctx.moveTo(12, y);
      ctx.lineTo(W - 12, y);
      ctx.stroke();
    }
    // Vertical inner divider ribs framing central grille vs headlamp recesses
    ctx.strokeStyle = '#1e2530';
    ctx.lineWidth = 8;
    for (const vx of [W * 0.16, W * 0.34, W * 0.66, W * 0.84]) {
      ctx.beginPath();
      ctx.moveTo(vx, 8);
      ctx.lineTo(vx, H - 8);
      ctx.stroke();
    }
    // Satin silver-grey outer grille surround trim
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 6;
    ctx.strokeRect(4, 4, W - 8, H - 8);
    // Centered Ford blue oval badge
    ctx.fillStyle = '#1d4ed8';
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.ellipse(W * 0.5, H * 0.5, 58, 25, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (kind === 'scuttle') {
    // Magnum 25-19-32-0/1: Escort Mk2 Slotted Fresh-Air Scuttle Vent Panel
    ctx.fillStyle = '#151921';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#06080c';
    const slotCount = 64;
    const padX = 28;
    const step = (W - padX * 2) / slotCount;
    for (let i = 0; i < slotCount; i++) {
      const sx = padX + i * step + step * 0.22;
      const sw = Math.max(3, step * 0.56);
      ctx.fillRect(sx, 14, sw, H - 28);
    }
    // Perimeter pressed flange rim
    ctx.strokeStyle = '#293240';
    ctx.lineWidth = 6;
    ctx.strokeRect(3, 3, W - 6, H - 6);
  } else if (kind === 'tail-left' || kind === 'tail-right') {
    // Magnum 25-19-98-5/6: Classic Mk2 rectangular tail-lamp
    // Outer Amber indicator (~30%) | Wide Red stop/tail (~48%) | Narrower White reverse inner (~22%)
    const isLeft = kind === 'tail-left';
    const amber = '#d97706';
    const red = '#b91c1c';
    const rev = '#e2e8f0';
    const wA = isLeft ? W * 0.30 : W * 0.22;
    const wB = W * 0.48;
    ctx.fillStyle = isLeft ? amber : rev;
    ctx.fillRect(0, 0, wA, H);
    ctx.fillStyle = red;
    ctx.fillRect(wA, 0, wB, H);
    ctx.fillStyle = isLeft ? rev : amber;
    ctx.fillRect(wA + wB, 0, W - (wA + wB), H);
    // Horizontal fluted lens ribbing
    ctx.strokeStyle = 'rgba(0,0,0,0.16)';
    ctx.lineWidth = 2;
    for (let y = 16; y < H; y += 16) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();
    }
    ctx.strokeStyle = '#0b0e12';
    ctx.lineWidth = 10;
    ctx.strokeRect(5, 5, W - 10, H - 10);
    ctx.beginPath();
    ctx.moveTo(wA, 0);
    ctx.lineTo(wA, H);
    ctx.moveTo(wA + wB, 0);
    ctx.lineTo(wA + wB, H);
    ctx.stroke();
  } else if (kind === 'plate') {
    ctx.fillStyle = '#facc15';
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = '#111827';
    ctx.lineWidth = 8;
    ctx.strokeRect(4, 4, W - 8, H - 8);
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 74px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('RS 1800', W * 0.5, H * 0.54);
  } else if (kind === 'cibie') {
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.arc(W * 0.5, H * 0.5, W * 0.48, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#1e3a8a';
    ctx.lineWidth = 12;
    ctx.beginPath();
    ctx.arc(W * 0.5, H * 0.5, W * 0.41, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#1e3a8a';
    ctx.font = 'bold 56px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('CIBIÉ', W * 0.5, H * 0.52);
  } else if (kind === 'rs1800') {
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#16356b';
    ctx.font = 'italic bold 66px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('RS 1800', W * 0.5, H * 0.52);
  } else if (kind === 'door-num') {
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 148px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('7', W * 0.5, H * 0.54);
  }

  return finalizeTexture(canvas, true, anisotropy);
}

function makeContactShadow(anisotropy: number): THREE.CanvasTexture | null {
  const c = createCanvas(512, 256);
  if (!c) return null;
  const { canvas, ctx } = c;
  ctx.clearRect(0, 0, 512, 256);
  const grad = ctx.createRadialGradient(256, 128, 30, 256, 128, 224);
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.72)');
  grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.35)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.save();
  ctx.scale(1, 0.54);
  ctx.beginPath();
  ctx.arc(256, 128 / 0.54, 240, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  return finalizeTexture(canvas, true, anisotropy);
}

/**
 * Builds a game-quality, watertight solid PBR 1975-80 Ford Escort Mk2 RS1800
 * Group 4 Tarmac model calibrated to FIA homologation dimensions:
 *   Length:     3,978 mm (rearTail -1,853 .. frontNose +2,125)
 *   Width:      1,700 mm overall (±850 mm Gr.4 tarmac box arches; ±785 mm steel tub)
 *   Height:     1,384 mm curb (roof crown 1,249 + 135 mm ride height)
 *   Wheelbase:  2,400 mm (frontAxle +1,400, rearAxle -1,000)
 *   Wheels:     13" 8-spoke Minilite deep-dish tarmac slicks (tireR 300 mm, flush on y=0)
 */
export function buildEscortMk2SolidModel(
  dims: CageDimensions,
  unitScale: number,
  options: EscortMk2SolidBuildOptions = {}
): EscortMk2SolidSceneResult {
  const {
    livery = 'rally-livery',
    showWheels = true,
    showContactShadow = true,
    isSoftwareGl = false,
    maxAnisotropy = 4,
    archFlare = 'tarmac-1700',
    wheelDesign = 'minilite',
    frontQuarterBumpers = 'satin-black',
    rearSpoilerFinish = 'matte-black-rubber',
    headlampStyle = 'round',
    spotlightConfig = 'quad',
    frontSpoiler = 'gr4-airdam',
    rearBumper = 'satin-black',
    showExhaustTip = true,
    showStaticInteriorProps = true,
    showStdTunnel = false,
    innerWingHoleSpec = 'large-pre77',
  } = options;
  const archSpec = getEscortArchFlareMetrics(archFlare);

  const anisotropy = isSoftwareGl ? 1 : Math.max(1, maxAnisotropy);
  const group = new THREE.Group();
  group.name = 'escort-mk2-gr4-solid-model';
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

  // Exact FIA Group 4 Tarmac Escort Mk2 RS1800 Dimensions (always in scene mm!)
  // NOTE: unitScale converts user `dims` (mm or in) into millimetres; fixed factory mm constants stay unscaled.
  const L = dims.cabinLength * unitScale; // 1,000 mm
  const RW2 = dims.roofWidth * unitScale * 0.5; // 530 mm
  const H = dims.height * unitScale; // 1,120 mm

  const rearAxleX = -1000;
  const frontAxleX = rearAxleX + 2400; // +1,400 (exact 2,400 mm WB, Ford Sec 44-9)
  // Verified from Z. Dutkiewicz 1:15 RS-1800 blueprint (WB=2,400 mm) & Ford Sec 44-9:
  // ~575 mm steel front overhang (tucks to ~533 mm at lower crossmember) & ~930 mm steel rear overhang
  // (3,905 mm bare steel shell; ~3,984 mm bumper-to-bumper vs 3,978 mm Ford factory spec)
  const frontNoseX = frontAxleX + 575; // +1,975
  const rearTailX = rearAxleX - 930; // -1,930

  const bodyW = 790; // 1,595 mm exact factory steel bodyshell across upper swage (790 + 7.5 = 797.5 mm)
  const frontArchW = archSpec.frontHalfWidthMm;
  const rearArchW = archSpec.rearHalfWidthMm;
  const archW = Math.max(frontArchW, rearArchW);
  const sillW = 695;
  const roofW = Math.max(555, RW2 + 25); // 555 mm
  const roofZ = Math.max(H + 100, 1234); // 1,234 + 15 crown + 135 rideH = 1,384 mm exact!
  const wheelZ = 165; // 135 rideH + 165 = 300 mm tireR -> flush on y = 0!
  const archR = 342;

  const waistFrontZ = 656;
  const waistMidZ = 682;
  const waistRearZ = 694;
  const bonnetRearCenterX = L + 95; // +1,095 mm bonnet trailing edge ahead of slotted scuttle
  const cowlCenterX = L - 10; // +990 mm windscreen base centre
  const cowlEdgeX = cowlCenterX - 24;
  const cowlCrownZ = 716;
  const cowlEdgeZ = 688;
  const headerEdgeZ = roofZ - 16;
  const rakeRad = (Math.min(52, Math.max(18, dims.windshieldRakeDeg)) * Math.PI) / 180;
  const headerEdgeX = Math.max(
    220,
    cowlEdgeX - (headerEdgeZ - cowlEdgeZ) * Math.tan(rakeRad)
  );
  const headerCenterX = headerEdgeX + 20;
  const roofPeakX = 10;
  const roofRearX = -490;
  const bPillarX = -95;
  const bootFrontX = rearAxleX - 275; // -1,275 mm
  const bootRearX = rearTailX + 24; // -1,829 mm

  const sideUV = (p: Pt3): [number, number] => [
    Math.max(0, Math.min(1, (p.x - rearTailX) / (frontNoseX - rearTailX))),
    Math.max(0, Math.min(1, p.z / 1300)),
  ];

  // Textures
  const liveryTex = trackTex(makeEscortSideLivery(livery, anisotropy));
  const grilleTex = trackTex(makeEscortDecal('grille', anisotropy));
  const scuttleTex = trackTex(makeEscortDecal('scuttle', anisotropy));
  const tailLeftTex = trackTex(makeEscortDecal('tail-left', anisotropy));
  const tailRightTex = trackTex(makeEscortDecal('tail-right', anisotropy));
  const plateTex = trackTex(makeEscortDecal('plate', anisotropy));
  const cibieTex = trackTex(makeEscortDecal('cibie', anisotropy));
  const rs1800Tex = trackTex(makeEscortDecal('rs1800', anisotropy));
  const doorNumTex = trackTex(makeEscortDecal('door-num', anisotropy));

  const paintBaseHex =
    livery === 'ford-blue'
      ? 0x1d4ed8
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
                  : 0xf1f4f8;

  // PBR Materials
  const matBodySolid = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: paintBaseHex,
      roughness: 0.22,
      metalness: livery === 'ford-blue' ? 0.34 : 0.08,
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
      envMapIntensity: 1.22,
      side: THREE.FrontSide,
    })
  );
  // Plain solid-paint interior liner for livery side skins so exterior stripes/graphics never bleed inside
  const matBodyLiveryInner = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: paintBaseHex,
      roughness: 0.38,
      metalness: livery === 'ford-blue' ? 0.24 : 0.06,
      clearcoat: 0.18,
      clearcoatRoughness: 0.4,
      envMapIntensity: 0.65,
      side: THREE.BackSide,
    })
  );
  const matTrimBlack = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x11151b,
      roughness: 0.66,
      metalness: 0.1,
      side: THREE.DoubleSide,
    })
  );
  // Matte EPDM period window sealing rubber (distinctly matte vs clearcoat paint & reflective glass)
  const matWindowRubber = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x15181d,
      roughness: 0.88,
      metalness: 0.04,
      side: THREE.DoubleSide,
    })
  );
  // Subtle recessed shut-line / panel-gap shadow material (natural dark charcoal, soft opacity)
  const matPanelGap = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0x1e2228,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -3,
      polygonOffsetUnits: -3,
      side: THREE.DoubleSide,
    })
  );
  const addSubtlePanelGap = (
    pts3D: THREE.Vector3[],
    name: string,
    halfWidthMm = 1.65,
    normalHint: THREE.Vector3 = new THREE.Vector3(0, 1, 0)
  ) => {
    if (pts3D.length < 2) return;
    const verts: number[] = [];
    const tan = new THREE.Vector3();
    const side = new THREE.Vector3();
    const sides: THREE.Vector3[] = pts3D.map((_, i) => {
      const p0 = pts3D[Math.max(0, i - 1)];
      const p1 = pts3D[Math.min(pts3D.length - 1, i + 1)];
      tan.subVectors(p1, p0);
      if (tan.lengthSq() < 1e-8) return new THREE.Vector3(1, 0, 0);
      tan.normalize();
      side.crossVectors(tan, normalHint);
      if (side.lengthSq() < 1e-6) side.set(0, 0, 1);
      return side.normalize().clone();
    });
    for (let i = 0; i < pts3D.length - 1; i++) {
      const a = pts3D[i];
      const b = pts3D[i + 1];
      const sa = sides[i];
      const sb = sides[i + 1];
      const ax0 = a.x - sa.x * halfWidthMm;
      const ay0 = a.y - sa.y * halfWidthMm;
      const az0 = a.z - sa.z * halfWidthMm;
      const ax1 = a.x + sa.x * halfWidthMm;
      const ay1 = a.y + sa.y * halfWidthMm;
      const az1 = a.z + sa.z * halfWidthMm;
      const bx0 = b.x - sb.x * halfWidthMm;
      const by0 = b.y - sb.y * halfWidthMm;
      const bz0 = b.z - sb.z * halfWidthMm;
      const bx1 = b.x + sb.x * halfWidthMm;
      const by1 = b.y + sb.y * halfWidthMm;
      const bz1 = b.z + sb.z * halfWidthMm;
      verts.push(ax0, ay0, az0, bx0, by0, bz0, bx1, by1, bz1);
      verts.push(ax0, ay0, az0, bx1, by1, bz1, ax1, ay1, az1);
    }
    const geo = trackGeo(new THREE.BufferGeometry());
    geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, matPanelGap);
    mesh.name = name;
    mesh.castShadow = false;
    mesh.receiveShadow = false;
    group.add(mesh);
  };
  const matWheelWell = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x0b0e12,
      roughness: 0.9,
      metalness: 0.04,
      side: THREE.DoubleSide,
    })
  );
  const matGlass = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x0e1c2b,
      roughness: 0.07,
      metalness: 0.12,
      clearcoat: 1.0,
      clearcoatRoughness: 0.03,
      transparent: true,
      opacity: 0.62,
      depthWrite: false,
      envMapIntensity: 1.85,
      side: THREE.DoubleSide,
    })
  );
  const matTire = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x111318,
      roughness: 0.9,
      metalness: 0.02,
      envMapIntensity: 0.22,
    })
  );
  const matAlloy = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xd4dae3,
      roughness: 0.28,
      metalness: 0.86,
      envMapIntensity: 1.4,
    })
  );
  const matChrome = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf1f5f9,
      roughness: 0.12,
      metalness: 0.96,
      envMapIntensity: 1.7,
    })
  );
  const matMiniliteCenter = trackMat(
    new THREE.MeshStandardMaterial({
      color: livery === 'ford-blue' ? 0xd9dee7 : 0x9ca3af,
      roughness: 0.34,
      metalness: 0.8,
      envMapIntensity: 1.25,
    })
  );
  const matBrakeDisc = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x6b7280, roughness: 0.42, metalness: 0.86 })
  );
  const matCaliper = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.48, metalness: 0.55 })
  );
  const matHeadlampWarm = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xfff3c4,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.46,
      roughness: 0.08,
      metalness: 0.12,
      clearcoat: 1.0,
      envMapIntensity: 1.8,
    })
  );
  const matAmber = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xd97706,
      emissive: 0x78350f,
      emissiveIntensity: 0.22,
      roughness: 0.16,
      clearcoat: 1.0,
    })
  );
  const matGrille = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: grilleTex ?? undefined,
      roughness: 0.65,
      metalness: 0.2,
      side: THREE.DoubleSide,
    })
  );
  const matScuttle = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: scuttleTex ?? undefined,
      roughness: 0.58,
      metalness: 0.14,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
      side: THREE.DoubleSide,
    })
  );
  const matTailLeft = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: tailLeftTex ?? undefined,
      emissive: 0x450a0a,
      emissiveIntensity: 0.28,
      roughness: 0.16,
      clearcoat: 1.0,
      side: THREE.DoubleSide,
    })
  );
  const matTailRight = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: tailRightTex ?? undefined,
      emissive: 0x450a0a,
      emissiveIntensity: 0.28,
      roughness: 0.16,
      clearcoat: 1.0,
      side: THREE.DoubleSide,
    })
  );
  const matCibieCover = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: cibieTex ?? undefined,
      roughness: 0.28,
      metalness: 0.04,
    })
  );
  const makeDecalMat = (tex: THREE.Texture | null) =>
    trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: tex ?? undefined,
        transparent: true,
        alphaTest: 0.08,
        roughness: 0.26,
        metalness: 0.05,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
        side: THREE.FrontSide,
      })
    );
  const matInteriorDark = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x16191f, roughness: 0.88, metalness: 0.04, side: THREE.DoubleSide })
  );
  const matSteerRed = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.54, metalness: 0.06 })
  );

  const makeCrownStation = (
    xCenter: number,
    zCenter: number,
    halfW: number,
    zEdge: number,
    xSweep = 16,
    crownPower = 2.0
  ): Pt3[] => {
    const pts: Pt3[] = [];
    for (const u of [0, 0.2, 0.4, 0.58, 0.74, 0.86, 0.94, 1.0]) {
      const cu = Math.pow(u, crownPower);
      pts.push({
        x: xCenter - xSweep * u * u,
        z: zCenter - (zCenter - zEdge) * cu,
        y: halfW * u,
      });
    }
    return pts;
  };

  const addLoft = (
    stations: Pt3[][],
    mat: THREE.Material,
    outRef: (p: Pt3, sign: 1 | -1) => THREE.Vector3,
    castShadow = true,
    namePrefix?: string
  ) => {
    for (const sign of [1, -1] as const) {
      const geo = trackGeo(buildOrientedLoft(stations, sideUV, outRef, sign, true));
      const mesh = new THREE.Mesh(geo, mat);
      if (namePrefix) mesh.name = `${namePrefix}-${sign === 1 ? 'left' : 'right'}`;
      mesh.castShadow = castShadow;
      mesh.receiveShadow = true;
      group.add(mesh);
    }
  };

  const upOut = () => new THREE.Vector3(0, 1, 0);
  const sideOut = (_p: Pt3, sign: 1 | -1) => new THREE.Vector3(0, 0.08, -sign).normalize();

  // Shared single-source-of-truth boundary anchors (0 mm seam guarantee across panels)
  const wingTopY = bodyW - 8; // 782 mm shared upper wing / bonnet / bootlid / beltline rail
  const noseCenterX = frontNoseX; // +1,975 mm
  const noseSweep = 12;
  const noseCornerX = noseCenterX - noseSweep; // +1,963 mm (shared by bonnet, nose fascia & side skin)
  const roofRearEdgeX = roofRearX - 14; // -504 mm (shared by roof, backlight & C-pillar)
  const bootFrontEdgeX = bootFrontX - 12; // -1,287 mm (shared by backlight, bootlid & C-pillar)
  const tailSweep = 10;
  const tailCenterX = rearTailX + tailSweep; // -1,920 mm (crowned center)
  const tailCornerX = rearTailX; // -1,930 mm (shared by bootlid, rear transom & side skin)

  // ------------------------------------------------------------------
  // 1. Upper Boxy Mk2 Shell: Flat Bonnet, Slotted Scuttle (25-19-32-0/1),
  //    Windscreen, Roof, Backlight, Bootlid — all sharing exact edge rails
  // ------------------------------------------------------------------
  // Compound-curved Escort Mk2 bonnet: smooth longitudinal arch + transverse dome & shoulder roll
  const bonnetFrontStation = makeCrownStation(noseCenterX, 622, wingTopY, 608, noseSweep, 2.0);
  const bonnetEdgeMidPts: Array<[number, number]> = [];
  const bonnetStations: Pt3[][] = [bonnetFrontStation];
  {
    const xStart = noseCenterX;
    const xEnd = bonnetRearCenterX;
    const steps = 6;
    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      const xC = xStart + (xEnd - xStart) * t;
      // Smooth longitudinal dome arching gracefully above the straight nose-to-scuttle chord
      const edgeArch = 10 * Math.sin(Math.PI * t);
      const crownExtra = 11 * Math.sin(Math.PI * Math.pow(t, 0.88));
      const zE = 608 + (680 - 608) * t + edgeArch;
      const zC = 622 + (704 - 622) * t + edgeArch + crownExtra;
      const xSw = noseSweep + (20 - noseSweep) * t;
      // Broader center dome & rounder shoulder roll in the mid-bonnet, exact 2.0 at seams
      const cp = i === steps ? 2.0 : 2.0 + 0.25 * Math.sin(Math.PI * t);
      const st = makeCrownStation(xC, zC, wingTopY, zE, xSw, cp);
      bonnetStations.push(st);
      if (i < steps) {
        const edge = st[st.length - 1];
        bonnetEdgeMidPts.push([edge.x, edge.z]);
      }
    }
    bonnetStations.push(makeCrownStation(cowlCenterX, cowlCrownZ, wingTopY, cowlEdgeZ, 24, 2.0));
  }
  addLoft(bonnetStations, matBodySolid, upOut, true, 'escort-bonnet');

  // Subtle natural bonnet opening shut lines (inner wing-to-bonnet seams, cowl rear seam, nose lip)
  {
    const bonnetCol = 5; // u = 0.86 (~110 mm inside wing top, authentic Escort Mk2 bonnet shut width)
    for (const sign of [1, -1] as const) {
      const sidePts = bonnetStations
        .slice(0, -1)
        .map((st) => toScene(st[bonnetCol].x, st[bonnetCol].z + 1.2, sign * st[bonnetCol].y));
      addSubtlePanelGap(
        sidePts,
        `escort-mk2-bonnet-gap-${sign === 1 ? 'left' : 'right'}`,
        1.75
      );
    }
    const rearSt = bonnetStations[bonnetStations.length - 2];
    const rearPts: THREE.Vector3[] = [];
    for (let i = bonnetCol; i >= 1; i--) rearPts.push(toScene(rearSt[i].x, rearSt[i].z + 1.2, -rearSt[i].y));
    for (let i = 0; i <= bonnetCol; i++) rearPts.push(toScene(rearSt[i].x, rearSt[i].z + 1.2, rearSt[i].y));
    addSubtlePanelGap(rearPts, 'escort-mk2-bonnet-gap-rear', 1.75);

    const frontSt = bonnetStations[0];
    const frontPts: THREE.Vector3[] = [];
    for (let i = bonnetCol; i >= 1; i--) frontPts.push(toScene(frontSt[i].x + 1.1, frontSt[i].z + 0.8, -frontSt[i].y));
    for (let i = 0; i <= bonnetCol; i++) frontPts.push(toScene(frontSt[i].x + 1.1, frontSt[i].z + 0.8, frontSt[i].y));
    addSubtlePanelGap(frontPts, 'escort-mk2-bonnet-gap-front', 1.65, new THREE.Vector3(1, 0.7, 0).normalize());
  }

  // Authentic Magnum 25-19-32-0/1 Slotted Scuttle Fresh-Air Vent Panel (x = 1,004..1,088 mm)
  {
    const scFront = makeCrownStation(bonnetRearCenterX - 6, 706, 610, 690, 16);
    const scRear = makeCrownStation(cowlCenterX + 12, cowlCrownZ + 2, 600, 698, 20);
    const scRows: Pt3[][] = [
      [...scFront.slice(1).reverse().map((p) => ({ x: p.x, y: -p.y, z: p.z })), ...scFront],
      [...scRear.slice(1).reverse().map((p) => ({ x: p.x, y: -p.y, z: p.z })), ...scRear],
    ];
    const scuttleUV = (p: Pt3): [number, number] => [
      Math.max(0, Math.min(1, (p.y + 610) / 1220)),
      Math.max(0, Math.min(1, (p.x - (cowlCenterX + 12)) / Math.max(1, bonnetRearCenterX - 6 - (cowlCenterX + 12)))),
    ];
    const scuttleGeo = trackGeo(buildOrientedLoft(scRows, scuttleUV, upOut, 1, false));
    const scuttleMesh = new THREE.Mesh(scuttleGeo, matScuttle);
    scuttleMesh.name = 'escort-scuttle-vent-panel';
    group.add(scuttleMesh);

    // Twin Mk2 windscreen wiper spindles & arms mounted through scuttle panel
    for (const wy of [-320, 110]) {
      const spindle = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(7, 8, 22, 10)), matTrimBlack);
      spindle.position.copy(toScene(cowlCenterX + 24, cowlCrownZ + 6, wy));
      group.add(spindle);

      const arm = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(10, 8, 360)), matTrimBlack);
      arm.position.copy(toScene(cowlCenterX - 24, cowlCrownZ + 38, wy + 150));
      arm.rotation.z = -0.58;
      arm.rotation.y = 0.08;
      group.add(arm);
    }
  }

  // Helper: build period-correct recessed windscreen/backlight glass + 3D EPDM rubber H-seal
  // (outer matte rubber face + stepped inner return wall dropping down to the deeply inset glass)
  const addRubberFramedScreen = (
    botRow: Pt3[],
    topRow: Pt3[],
    outNormEng: { x: number; z: number },
    glassPrefix: string,
    rubberPrefix: string,
    sealWidthMm = 28,
    recessMm = 12
  ) => {
    const nLen = Math.hypot(outNormEng.x, outNormEng.z) || 1;
    const nx = outNormEng.x / nLen;
    const nz = outNormEng.z / nLen;
    const outVec = () => new THREE.Vector3(nx, nz, 0).normalize();

    const lerpPt = (a: Pt3, b: Pt3, t: number): Pt3 => ({
      x: a.x + (b.x - a.x) * t,
      y: a.y + (b.y - a.y) * t,
      z: a.z + (b.z - a.z) * t,
    });
    const shiftPt = (p: Pt3, outDist: number): Pt3 => ({
      x: p.x + nx * outDist,
      y: p.y,
      z: p.z + nz * outDist,
    });
    const sampleRowByU = (row: Pt3[], u: number): Pt3 => {
      const clamped = Math.max(0, Math.min(1, u));
      const f = clamped * (row.length - 1);
      const i0 = Math.min(row.length - 2, Math.floor(f));
      return lerpPt(row[i0], row[i0 + 1], f - i0);
    };
    const surfacePt = (u: number, v: number, outDist = 0): Pt3 => {
      const b = sampleRowByU(botRow, u);
      const t = sampleRowByU(topRow, u);
      return shiftPt(lerpPt(b, t, v), outDist);
    };

    const slantH = Math.hypot(
      topRow[0].x - botRow[0].x,
      topRow[0].z - botRow[0].z
    );
    const dv = Math.min(0.11, Math.max(0.038, sealWidthMm / Math.max(120, slantH)));
    const avgHalfW = (botRow[botRow.length - 1].y + topRow[topRow.length - 1].y) * 0.5;
    const du = Math.min(0.11, Math.max(0.036, sealWidthMm / Math.max(200, avgHalfW)));

    const uSamples = [0, 0.2, 0.4, 0.6, 0.8, 1 - du, 1];
    const uInnerSamples = [0, 0.2, 0.4, 0.6, 0.8, 1 - du * 0.72];

    // 1. Deeply recessed glass pane tucked safely behind rubber inner lip (0 mm daylight gap)
    const glassBot = uInnerSamples.map((u) => surfacePt(u, dv * 0.68, -recessMm));
    const glassTop = uInnerSamples.map((u) => surfacePt(u, 1 - dv * 0.68, -recessMm));
    addLoft([glassBot, glassTop], matGlass, outVec, false, glassPrefix);

    // 2. Bottom & Top horizontal EPDM rubber weatherstrip (outer face + 3D inner step wall)
    const lipProud = 2.5;
    const botOuter = uSamples.map((u) => surfacePt(u, 0, lipProud));
    const botInnerFace = uSamples.map((u) => surfacePt(u, dv, lipProud));
    const botInnerSeat = uSamples.map((u) => surfacePt(u, dv, -recessMm - 1));
    addLoft([botOuter, botInnerFace, botInnerSeat], matWindowRubber, outVec, true, `${rubberPrefix}-bot`);

    const topOuter = uSamples.map((u) => surfacePt(u, 1, lipProud));
    const topInnerFace = uSamples.map((u) => surfacePt(u, 1 - dv, lipProud));
    const topInnerSeat = uSamples.map((u) => surfacePt(u, 1 - dv, -recessMm - 1));
    addLoft([topInnerSeat, topInnerFace, topOuter], matWindowRubber, outVec, true, `${rubberPrefix}-top`);

    // 3. Left & Right vertical A/C-pillar EPDM rubber weatherstrip (outer face + 3D inner step wall)
    const vSamples = [0, dv, 0.35, 0.65, 1 - dv, 1];
    const sideOuter = vSamples.map((v) => surfacePt(1, v, lipProud));
    const sideInnerFace = vSamples.map((v) => surfacePt(1 - du, v, lipProud));
    const sideInnerSeat = vSamples.map((v) => surfacePt(1 - du, v, -recessMm - 1));
    addLoft([sideInnerSeat, sideInnerFace, sideOuter], matWindowRubber, outVec, true, `${rubberPrefix}-side`);
  };

  // Period rubber-mounted Mk2 Windscreen (28 mm black EPDM H-seal + 12 mm recessed glass)
  addRubberFramedScreen(
    makeCrownStation(cowlCenterX - 1, cowlCrownZ - 1, wingTopY - 4, cowlEdgeZ - 1, 24),
    makeCrownStation(headerCenterX - 1, roofZ - 2, roofW - 2, headerEdgeZ - 2, 20),
    { x: 0.75, z: 0.66 },
    'escort-windscreen',
    'escort-windscreen-rubber',
    28,
    12
  );

  // Compound-curved domed Mk2 roof (smooth arch front-to-rear & broad rounded cantrail roll)
  // Peak stays exact at roofZ + 15 (1,249 mm -> 1,384 mm curb height exact!)
  const roofStations: Pt3[][] = [];
  {
    const roofSteps = 6;
    for (let i = 0; i <= roofSteps; i++) {
      const t = i / roofSteps;
      // Smooth quadratic Bezier along roof length (never a sharp linear triangle at roofPeakX)
      const omt = 1 - t;
      const xC =
        omt * omt * headerCenterX +
        2 * omt * t * (roofPeakX * 2 - 0.5 * (headerCenterX + roofRearX)) +
        t * t * roofRearX;
      // Smooth arched crown height passing smoothly through (roofZ, roofZ+15, roofZ+6)
      const zC = omt * omt * roofZ + 2 * omt * t * (roofZ + 27) + t * t * (roofZ + 6);
      const zE = omt * omt * headerEdgeZ + 2 * omt * t * (roofZ + 1) + t * t * (roofZ - 14);
      const wE = omt * omt * roofW + 2 * omt * t * (roofW + 8) + t * t * roofW;
      const xSw = omt * omt * 20 + 2 * omt * t * 5 + t * t * 14;
      const cp = 2.0 + 0.35 * Math.sin(Math.PI * t);
      roofStations.push(makeCrownStation(xC, zC, wE, zE, xSw, cp));
    }
  }
  addLoft(roofStations, matBodySolid, upOut, true, 'escort-roof');

  // Exact single-source-of-truth roof outer edge profile matching roofStations outer column 1-to-1
  const roofEdgeAsc = roofStations
    .map((st) => st[st.length - 1])
    .sort((a, b) => a.x - b.x);
  const roofEdgePtsY: Array<[number, number]> = roofEdgeAsc.map((p) => [p.x, p.y]);
  const roofEdgePtsZ: Array<[number, number]> = roofEdgeAsc.map((p) => [p.x, p.z]);
  const roofEdgeAtX = (x: number): { y: number; z: number } => ({
    y: sampleLinear(roofEdgePtsY, x),
    z: sampleLinear(roofEdgePtsZ, x),
  });

  // Period rubber-mounted Mk2 Rear Backlight (28 mm black EPDM H-seal + 12 mm recessed glass)
  addRubberFramedScreen(
    makeCrownStation(bootFrontX - 1, waistRearZ + 14, wingTopY - 6, waistRearZ - 1, 12),
    makeCrownStation(roofRearX - 1, roofZ + 4, roofW - 4, roofZ - 14, 14),
    { x: -0.75, z: 0.66 },
    'escort-backlight',
    'escort-backlight-rubber',
    28,
    12
  );

  // Compound-curved Mk2 bootlid arching smoothly from backlight header into rear transom (0 mm seam!)
  const bootRearStation = makeCrownStation(tailCenterX, 646, wingTopY, 636, tailSweep, 2.0);
  const bootEdgeMidPts: Array<[number, number]> = [];
  const bootStations: Pt3[][] = [
    makeCrownStation(bootFrontX, waistRearZ + 16, wingTopY, waistRearZ, 12, 2.0),
  ];
  {
    const bootSteps = 4;
    for (let i = 1; i < bootSteps; i++) {
      const t = i / bootSteps;
      const xC = bootFrontX + (tailCenterX - bootFrontX) * t;
      const edgeArch = 5 * Math.sin(Math.PI * t);
      const crownExtra = 8 * Math.sin(Math.PI * t);
      const zE = waistRearZ + (636 - waistRearZ) * t + edgeArch;
      const zC = waistRearZ + 16 + (646 - (waistRearZ + 16)) * t + edgeArch + crownExtra;
      const xSw = 12 + (tailSweep - 12) * t;
      const cp = 2.0 + 0.28 * Math.sin(Math.PI * t);
      const st = makeCrownStation(xC, zC, wingTopY, zE, xSw, cp);
      bootStations.push(st);
      const edge = st[st.length - 1];
      bootEdgeMidPts.push([edge.x, edge.z]);
    }
  }
  bootStations.push(bootRearStation);
  addLoft(bootStations, matBodySolid, upOut, true, 'escort-bootlid');

  // Subtle natural bootlid opening shut lines (inner quarter seams, front & rear transom lip)
  {
    const bootCol = 5; // u = 0.86 (~110 mm inside rear quarter haunch)
    for (const sign of [1, -1] as const) {
      const sidePts = bootStations.map((st) =>
        toScene(st[bootCol].x, st[bootCol].z + 1.2, sign * st[bootCol].y)
      );
      addSubtlePanelGap(sidePts, `escort-mk2-boot-gap-${sign === 1 ? 'left' : 'right'}`, 1.7);
    }
    const bFront = bootStations[0];
    const bFrontPts: THREE.Vector3[] = [];
    for (let i = bootCol; i >= 1; i--) bFrontPts.push(toScene(bFront[i].x, bFront[i].z + 1.2, -bFront[i].y));
    for (let i = 0; i <= bootCol; i++) bFrontPts.push(toScene(bFront[i].x, bFront[i].z + 1.2, bFront[i].y));
    addSubtlePanelGap(bFrontPts, 'escort-mk2-boot-gap-front', 1.7);

    const bRear = bootStations[bootStations.length - 1];
    const bRearPts: THREE.Vector3[] = [];
    for (let i = bootCol; i >= 1; i--) bRearPts.push(toScene(bRear[i].x - 1.1, bRear[i].z + 0.8, -bRear[i].y));
    for (let i = 0; i <= bootCol; i++) bRearPts.push(toScene(bRear[i].x - 1.1, bRear[i].z + 0.8, bRear[i].y));
    addSubtlePanelGap(bRearPts, 'escort-mk2-boot-gap-rear', 1.6, new THREE.Vector3(-1, 0.7, 0).normalize());
  }

  // ------------------------------------------------------------------
  // 2. Continuous Watertight Side Body Skins (exact shared upper rail,
  //    smooth sill taper, and crisp vertical wheel-arch drop stations)
  // ------------------------------------------------------------------
  const topZPts: Array<[number, number]> = [
    [tailCornerX, 636],
    ...bootEdgeMidPts.slice().sort((a, b) => a[0] - b[0]),
    [bootFrontEdgeX, waistRearZ],
    [bPillarX, waistMidZ],
    [cowlEdgeX, cowlEdgeZ],
    [bonnetRearCenterX - 20, 680],
    ...bonnetEdgeMidPts.slice().sort((a, b) => a[0] - b[0]),
    [noseCornerX, 608],
  ];
  const botZPts: Array<[number, number]> = [
    [tailCornerX, 175],
    [rearAxleX - archR, 120],
    [rearAxleX + archR, 30],
    [frontAxleX - archR, 28],
    [frontAxleX + archR, 24],
    [noseCornerX, 48],
  ];
  const botYPts: Array<[number, number]> = [
    [tailCornerX, bodyW - 14],
    [rearAxleX - archR, bodyW - 14],
    [rearAxleX + archR, sillW],
    [frontAxleX - archR, sillW],
    [frontAxleX + archR, bodyW - 14],
    [noseCornerX, bodyW - 14],
  ];

  // Collect exact X stations including paired vertical-drop stations at axleX ± archR
  const archSegs = 18;
  const epsArch = 0.6;
  const xSet = new Set<number>([
    tailCornerX,
    bootRearX,
    bootFrontEdgeX,
    rearAxleX - archR,
    rearAxleX - archR + epsArch,
    rearAxleX + archR - epsArch,
    rearAxleX + archR,
    bPillarX,
    450,
    cowlEdgeX,
    bonnetRearCenterX - 20,
    frontAxleX - archR,
    frontAxleX - archR + epsArch,
    frontAxleX + archR - epsArch,
    frontAxleX + archR,
    noseCornerX,
  ]);
  for (const ax of [rearAxleX, frontAxleX]) {
    for (let i = 1; i < archSegs; i++) {
      xSet.add(ax + Math.cos((i / archSegs) * Math.PI) * archR);
    }
  }
  const skinXs = Array.from(xSet).sort((a, b) => a - b);

  // Smooth compound inward curve of the standard Mk2 lower front valance below bumper height (z < 255 mm)
  // Curves inward in BOTH planes (X-Z elevation sweep + X-Y plan-view corner wrap & lateral taper).
  // Clears Sec 44-9 lower crossmember (+1,934 mm @ z=128) and keeps full radiator/IC nose clearance.
  const frontArchEndX = frontAxleX + archR;
  const rearArchEndX = rearAxleX - archR;
  const valanceCenterTuckAtZ = (z: number): number => {
    if (z >= 255) return 0;
    const t = Math.max(0, Math.min(1, (255 - z) / (255 - 48)));
    return -84 * Math.pow(t, 1.85);
  };
  const valanceCornerExtraSweepAtZ = (z: number): number => {
    if (z >= 255) return 0;
    const t = Math.max(0, Math.min(1, (255 - z) / (255 - 48)));
    return 34 * Math.pow(t, 1.55);
  };
  // Blueprint-verified inward slope of the lower rear valance below bumper height (z < 275 mm)
  // Sweeps forward +138 mm from -1,930 mm at bumper height to -1,792 mm at lower valance edge,
  // matching Dutkiewicz 1:15 (-1,792 mm) and meeting Section 44-9 rear rail tail (-1,779 mm).
  const rearValanceTuckAtZ = (z: number): number => {
    if (z >= 275) return 0;
    const t = Math.max(0, Math.min(1, (275 - z) / (275 - 175)));
    return 138 * Math.pow(t, 1.35);
  };

  const sampleSideColumn = (x: number): Pt3[] => {
    const topZ = sampleLinear(topZPts, x);
    let botZ = sampleLinear(botZPts, x);
    const dF = Math.abs(x - frontAxleX);
    const dR = Math.abs(x - rearAxleX);
    if (dF < archR - 0.1) {
      botZ = Math.max(botZ, wheelZ + Math.sqrt(Math.max(0, archR * archR - dF * dF)));
    } else if (dR < archR - 0.1) {
      botZ = Math.max(botZ, wheelZ + Math.sqrt(Math.max(0, archR * archR - dR * dR)));
    }
    // Signature crisp Escort Mk2 upper shoulder swage crease (Magnum 25-19-31/11/51 & Dutkiewicz Sec D-F)
    const swageZ = Math.max(botZ + (topZ - botZ) * 0.68, topZ - 58);
    const upperMidZ = botZ + (swageZ - botZ) * 0.56;
    const valTopZ = botZ + (upperMidZ - botZ) * 0.72;
    const valUpperMidZ = botZ + (valTopZ - botZ) * 0.68;
    const valMidZ = botZ + (valTopZ - botZ) * 0.4;
    const valLowZ = botZ + (valTopZ - botZ) * 0.17;

    // Smoothly ramp lower front corner tuck-under from front wheel arch (0) -> nose corner (1)
    const noseRampRaw =
      x > frontArchEndX ? Math.max(0, Math.min(1, (x - frontArchEndX) / (noseCornerX - frontArchEndX))) : 0;
    const noseRamp = noseRampRaw * noseRampRaw * (3 - 2 * noseRampRaw);

    // Smoothly ramp lower rear valance slope from rear wheel arch (0) -> rear corner (1)
    const tailRampRaw =
      x < rearArchEndX ? Math.max(0, Math.min(1, (rearArchEndX - x) / (rearArchEndX - tailCornerX))) : 0;
    const tailRamp = tailRampRaw * tailRampRaw * (3 - 2 * tailRampRaw);

    const yBotBase = sampleLinear(botYPts, x);
    const yMid = bodyW + 6; // subtle convex mid-door belly matching Dutkiewicz sections D-F
    const ySwage = bodyW + 7.5; // crisp shoulder crease peak (797.5 mm = 1,595 mm exact Mk2 body width)
    const yTop = wingTopY;

    const ptAt = (z: number, y: number): Pt3 => {
      const dxFront = (valanceCenterTuckAtZ(z) - valanceCornerExtraSweepAtZ(z)) * noseRamp;
      const dxRear = rearValanceTuckAtZ(z) * tailRamp;
      const lowerRoundFrontY = z < 255 ? Math.max(0, Math.min(1, (255 - z) / (255 - 48))) : 0;
      const lowerRoundRearY = z < 275 ? Math.max(0, (275 - z) / 100) : 0;
      const yRounded =
        y -
        32 * Math.pow(lowerRoundFrontY, 1.65) * noseRamp -
        14 * lowerRoundRearY * lowerRoundRearY * tailRamp;
      return { x: x + dxFront + dxRear, z, y: yRounded };
    };

    const yValTop = yBotBase + (yMid - yBotBase) * 0.8;
    const yValUpperMid = yBotBase + (yMid - yBotBase) * 0.56;
    const yValMid = yBotBase + (yMid - yBotBase) * 0.34;
    const yValLow = yBotBase + (yMid - yBotBase) * 0.14;
    return [
      ptAt(topZ, yTop),
      ptAt(swageZ, ySwage),
      ptAt(upperMidZ, yMid),
      ptAt(valTopZ, yValTop),
      ptAt(valUpperMidZ, yValUpperMid),
      ptAt(valMidZ, yValMid),
      ptAt(valLowZ, yValLow),
      ptAt(botZ, yBotBase),
    ];
  };

  // Exact side-skin half-width at any (x, z) matching the rendered 8-row body loft 1-to-1
  const sampleSideSkinY = (x: number, z: number): number => {
    const col = sampleSideColumn(x); // ordered topZ (0) -> botZ (7)
    if (z >= col[0].z) return col[0].y;
    const last = col.length - 1;
    if (z <= col[last].z) return col[last].y;
    for (let i = 0; i < last; i++) {
      const a = col[i];
      const b = col[i + 1];
      if (z <= a.z && z >= b.z) {
        const span = a.z - b.z;
        const t = span > 1e-5 ? (a.z - z) / span : 0;
        return a.y + (b.y - a.y) * t;
      }
    }
    return col[last].y;
  };

  const sideStations: Pt3[][] = skinXs.map(sampleSideColumn);
  addLoft(sideStations, matBodyLivery, sideOut, true, 'escort-side-skin');
  for (const sLabel of ['left', 'right'] as const) {
    const outerSkin = group.getObjectByName(`escort-side-skin-${sLabel}`) as THREE.Mesh | undefined;
    if (outerSkin) {
      const innerSkin = new THREE.Mesh(outerSkin.geometry, matBodyLiveryInner);
      innerSkin.name = `escort-side-skin-inner-${sLabel}`;
      group.add(innerSkin);
    }
  }

  // Profile-Matched Rounded Front Nose Fascia & Rear Transom Cap (0 mm corner/crown gaps!)
  // Below bumper line (z < 255 mm), front lower valance curves smoothly inward & more roundly across corners
  const noseSideCol = sideStations[sideStations.length - 1];
  const fasciaUs = [0, 0.2, 0.4, 0.58, 0.74, 0.86, 0.94, 1.0];
  const frontFasciaStations: Pt3[][] = noseSideCol.map((sidePt, rowIdx) => {
    const zCrownDelta =
      rowIdx === 0 ? 622 - 608 : rowIdx === 1 ? 8 : rowIdx === 2 ? 4 : rowIdx === 3 ? 2 : 0;
    const xCenterRow = noseCenterX + valanceCenterTuckAtZ(sidePt.z);
    const xSweepRow = xCenterRow - sidePt.x;
    const lowT = sidePt.z < 255 ? Math.max(0, Math.min(1, (255 - sidePt.z) / (255 - 48))) : 0;
    // Lower exponent curves the valance plan-view corners inward progressively as Z drops
    const sweepPow = 2.0 - 0.45 * lowT;
    return fasciaUs.map((u) => {
      if (rowIdx === 0) {
        return {
          x: noseCenterX - noseSweep * u * u,
          y: wingTopY * u,
          z: 608 + (622 - 608) * (1 - u * u),
        };
      }
      return {
        x: xCenterRow - xSweepRow * Math.pow(u, sweepPow),
        y: sidePt.y * u,
        z: sidePt.z + zCrownDelta * (1 - u * u),
      };
    });
  });
  addLoft(
    frontFasciaStations,
    matBodySolid,
    () => new THREE.Vector3(1, 0, 0),
    true,
    'escort-front-fascia'
  );

  const tailSideCol = sideStations[0];
  const rearFasciaStations: Pt3[][] = tailSideCol.map((sidePt, rowIdx) => {
    const zCrownDelta = rowIdx === 0 ? 646 - 636 : rowIdx === 1 ? 6 : rowIdx === 2 ? 3 : 0;
    const xCenterRow = tailCenterX + rearValanceTuckAtZ(sidePt.z);
    const xSweepRow = xCenterRow - sidePt.x;
    return fasciaUs.map((u) => {
      if (rowIdx === 0) {
        return {
          x: tailCenterX - (tailCenterX - tailCornerX) * u * u,
          y: wingTopY * u,
          z: 636 + (646 - 636) * (1 - u * u),
        };
      }
      return {
        x: xCenterRow - xSweepRow * u * u,
        y: sidePt.y * u,
        z: sidePt.z + zCrownDelta * (1 - u * u),
      };
    });
  });
  addLoft(
    rearFasciaStations,
    matBodySolid,
    () => new THREE.Vector3(-1, 0, 0),
    true,
    'escort-rear-fascia'
  );

  // Authentic Shaped Escort Mk2 Underside Metalwork (replaces obscuring flat tray):
  //   - LH/RH outer sill & valance return flanges sealed nose-to-tail along the flanks
  //   - Open engine bay (sump, crossmember, rack visible from below)
  //   - Open central transmission/propshaft tunnel & open rear Atlas axle bay
  //   - Raised rear boot floor pan sitting at z=265 mm above the rear axle bay
  {
    const noseBotPt = noseSideCol[noseSideCol.length - 1];
    const tailBotPt = tailSideCol[tailSideCol.length - 1];
    const underGroup = new THREE.Group();
    underGroup.name = 'escort-underbody-tray';

    const underXs = [
      tailBotPt.x + 2,
      rearAxleX - archR,
      rearAxleX + archR,
      frontAxleX - archR,
      frontAxleX + archR,
      noseBotPt.x - 2,
    ];
    const innerEdgeYForX = (ux: number): number => {
      if (ux >= frontAxleX - archR) return 440; // open front engine bay / crossmember / wide rails
      if (ux >= rearAxleX + archR) return 495; // open cabin floorpan & central propshaft tunnel
      if (ux >= rearAxleX - archR) return 585; // wide-open rear Atlas axle, diff, 4-link & brake bay
      return 470; // open rear boot / fuel tank underside between rear wings
    };
    for (const sign of [1, -1] as const) {
      const stripStations: Pt3[][] = underXs.map((ux, idx) => {
        const isRearEdge = idx === 0;
        const isFrontEdge = idx === underXs.length - 1;
        const uz = isRearEdge
          ? tailBotPt.z + 2
          : isFrontEdge
            ? noseBotPt.z + 2
            : sampleLinear(botZPts, ux) + 2;
        const uyOuter = isRearEdge
          ? tailBotPt.y - 2
          : isFrontEdge
            ? noseBotPt.y - 2
            : sampleLinear(botYPts, ux) - 2;
        const uyInner = Math.min(uyOuter - 24, innerEdgeYForX(ux));
        const a: Pt3 = { x: ux, y: sign * uyInner, z: uz };
        const b: Pt3 = { x: ux, y: sign * uyOuter, z: uz };
        return sign === 1 ? [a, b] : [b, a];
      });
      const stripGeo = trackGeo(
        buildOrientedLoft(stripStations, sideUV, () => new THREE.Vector3(0, -1, 0), 1, false)
      );
      const stripMesh = new THREE.Mesh(stripGeo, matWheelWell);
      stripMesh.name = `escort-underbody-sill-return-${sign === 1 ? 'left' : 'right'}`;
      underGroup.add(stripMesh);
    }

    // Stamped Escort Mk2 rear boot floor pan (matched to Magnum/OEM pressed-panel photo):
    //   - Recessed central pan w/ asymmetric front-left stepped corner pocket
    //   - 4 longitudinal stiffening ribs + 1 transverse cross-rib w/ end dimples
    //   - 2 circular rear floor-bung pressings & pinched rear waist contour
    //   - 2 open rectangular forward chassis/shock-mount cutouts
    //   - Central raised diff-nose/axle hump at forward edge
    //   - Raised side flange channels w/ rectangular spot-weld dimples & rear corner ears
    const bootRearX = tailBotPt.x + 28;
    const bootFrontX = rearAxleX - 275;
    const bootLen = Math.max(120, bootFrontX - bootRearX);
    const bootHalfW = 450; // 900 mm main chassis-rail flange envelope
    const earHalfW = 515; // rear corner wing/quarter ear extension
    const bootBaseZ = 265;
    const segU = 34; // rear (0) -> front (1)
    const segV = 30; // right (-1) -> left (+1)

    const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);
    const smoothstep = (e0: number, e1: number, x: number) => {
      const t = clamp01((x - e0) / Math.max(1e-6, e1 - e0));
      return t * t * (3 - 2 * t);
    };

    const isCutout = (u: number, v: number): boolean =>
      u > 0.72 && u < 0.85 && Math.abs(v) > 0.43 && Math.abs(v) < 0.72;

    const evalHalfWidthAtU = (u: number): number => {
      // Rear corner ears flare outward smoothly along u = 0.0..0.37
      const ear = 1 - smoothstep(0.32, 0.39, u);
      const rearChamfer = smoothstep(0.0, 0.055, u);
      return bootHalfW + (earHalfW - bootHalfW) * ear * rearChamfer;
    };

    const evalBootZ = (u: number, v: number): number => {
      let z = bootBaseZ;
      const av = Math.abs(v);

      // Pinched rear waist on the recessed pan (photo bottom corners)
      const waistPinch = (1 - smoothstep(0.08, 0.25, u)) * 0.09;
      const panEdgeV = 0.62 - waistPinch;
      // Asymmetric front-left step: left side (v > 0) terminates earlier (~u=0.53) than right (~u=0.66)
      const panFrontU = v > 0.08 ? 0.535 : 0.655;
      const stepTrans = smoothstep(0.04, 0.14, v);
      const localFrontU = 0.655 + (panFrontU - 0.655) * stepTrans;

      const inPanU = smoothstep(0.055, 0.095, u) * (1 - smoothstep(localFrontU - 0.04, localFrontU + 0.03, u));
      const inPanV = 1 - smoothstep(panEdgeV - 0.055, panEdgeV + 0.03, av);
      const panMask = inPanU * inPanV;
      z -= 9 * panMask;

      // 4 longitudinal raised stiffening ribs inside recessed pan (leftmost stops short at step)
      const ribCentersV = [0.43, 0.15, -0.15, -0.43];
      for (const rc of ribCentersV) {
        const ribDist = Math.abs(v - rc);
        const ribShape = 1 - smoothstep(0.018, 0.05, ribDist);
        z += 8.5 * ribShape * panMask;
      }

      // 1 transverse cross-rib crossing all 4 longitudinal ribs near u = 0.375
      const crossDist = Math.abs(u - 0.375);
      const crossShape = 1 - smoothstep(0.016, 0.044, crossDist);
      const crossSpan = 1 - smoothstep(0.45, 0.52, av);
      z += 7.5 * crossShape * crossSpan * panMask;

      // 2 circular rear floor-bung pressings at u = 0.13, v = ±0.31
      for (const bc of [-0.31, 0.31]) {
        const rNorm = Math.hypot((u - 0.13) / 0.068, (v - bc) / 0.105);
        const ring = Math.exp(-Math.pow((rNorm - 0.85) / 0.22, 2));
        const dish = 1 - smoothstep(0.55, 0.9, rNorm);
        z += 4.0 * ring - 2.2 * dish;
      }

      // 2 small circular dimples at outer ends of cross-rib & rear-outer corners
      for (const [du, dv] of [
        [0.375, -0.50],
        [0.375, 0.50],
        [0.19, -0.51],
        [0.19, 0.51],
      ] as const) {
        const dr = Math.hypot((u - du) / 0.024, (v - dv) / 0.036);
        z -= 2.2 * (1 - smoothstep(0.4, 1.0, dr));
      }

      // Raised outer chassis-rail side flange channels (|v| >= 0.77) + 5 rectangular mounting dimples
      const railMask = smoothstep(0.75, 0.83, av) * (1 - smoothstep(0.94, 1.0, av));
      z += 9.5 * railMask;
      for (const du of [0.22, 0.38, 0.54, 0.70, 0.86]) {
        const inDimpleU = 1 - smoothstep(0.015, 0.03, Math.abs(u - du));
        const inDimpleV = 1 - smoothstep(0.025, 0.05, Math.abs(av - 0.83));
        z -= 2.8 * inDimpleU * inDimpleV;
      }

      // Central raised diff-nose / axle clearance hump along forward edge (u = 0.77..1.0)
      const humpU = smoothstep(0.74, 0.98, u);
      const humpV = 1 - smoothstep(0.08, 0.38, av);
      z += 22 * humpU * humpV;

      // Rear flange step lip along trailing edge (u = 0..0.04)
      const rearLip = 1 - smoothstep(0.0, 0.045, u);
      z += 4 * rearLip;

      return z;
    };

    // High-contrast subtle stamped-steel albedo/bump texture so ribs & spot-welds read clearly
    const bootCanvas = createCanvas(512, 512);
    let bootAlbedoTex: THREE.CanvasTexture | null = null;
    let bootBumpTex: THREE.CanvasTexture | null = null;
    if (bootCanvas) {
      const { canvas, ctx } = bootCanvas;
      const bumpC = createCanvas(512, 512);
      ctx.fillStyle = '#8a939e';
      ctx.fillRect(0, 0, 512, 512);
      const bCtx = bumpC?.ctx;
      if (bCtx) {
        bCtx.fillStyle = '#808080';
        bCtx.fillRect(0, 0, 512, 512);
      }
      // Subtle pressed-steel wash highlighting stamped height relief
      const img = ctx.getImageData(0, 0, 512, 512);
      const bImg = bCtx?.getImageData(0, 0, 512, 512);
      for (let py = 0; py < 512; py++) {
        const u = 1 - py / 511; // top of canvas = front (u=1)
        for (let px = 0; px < 512; px++) {
          const v = (px / 511) * 2 - 1;
          const zRel = evalBootZ(u, v) - bootBaseZ; // approx -11..+22 mm
          const idx = (py * 512 + px) * 4;
          const shade = Math.max(-36, Math.min(44, Math.round(zRel * 2.2)));
          img.data[idx] = Math.max(92, Math.min(198, 138 + shade));
          img.data[idx + 1] = Math.max(98, Math.min(206, 147 + shade));
          img.data[idx + 2] = Math.max(106, Math.min(216, 158 + shade));
          img.data[idx + 3] = 255;
          if (bImg) {
            const bv = Math.max(0, Math.min(255, Math.round(128 + zRel * 5.2)));
            bImg.data[idx] = bv;
            bImg.data[idx + 1] = bv;
            bImg.data[idx + 2] = bv;
            bImg.data[idx + 3] = 255;
          }
        }
      }
      ctx.putImageData(img, 0, 0);
      // Draw crisp circular drain bung seams & spot-weld outlines
      ctx.strokeStyle = 'rgba(34,40,48,0.52)';
      ctx.lineWidth = 2.5;
      for (const bc of [-0.31, 0.31]) {
        const cx = ((bc + 1) * 0.5) * 512;
        const cy = (1 - 0.13) * 512;
        ctx.beginPath();
        ctx.arc(cx, cy, 20, 0, Math.PI * 2);
        ctx.stroke();
      }
      bootAlbedoTex = trackTex(finalizeTexture(canvas, true, anisotropy));
      if (bumpC && bImg) {
        bumpC.ctx.putImageData(bImg, 0, 0);
        bootBumpTex = trackTex(finalizeTexture(bumpC.canvas, false, anisotropy));
      }
    }

    const matBootStamped = trackMat(
      new THREE.MeshStandardMaterial({
        color: bootAlbedoTex ? 0xffffff : 0x8a939e,
        map: bootAlbedoTex ?? undefined,
        bumpMap: bootBumpTex ?? undefined,
        bumpScale: 10,
        roughness: 0.48,
        metalness: 0.52,
        side: THREE.DoubleSide,
      })
    );

    const bfPos: number[] = [];
    const bfUv: number[] = [];
    const bfIdx: number[] = [];
    for (let iu = 0; iu <= segU; iu++) {
      const u = iu / segU;
      const x = bootRearX + bootLen * u;
      const hw = evalHalfWidthAtU(u);
      for (let iv = 0; iv <= segV; iv++) {
        const v = -1 + (2 * iv) / segV;
        const y = v * hw;
        const z = evalBootZ(u, v);
        const pt = toScene(x, z, y);
        bfPos.push(pt.x, pt.y, pt.z);
        bfUv.push((v + 1) * 0.5, u);
      }
    }
    const stride = segV + 1;
    for (let iu = 0; iu < segU; iu++) {
      for (let iv = 0; iv < segV; iv++) {
        const uMid = (iu + 0.5) / segU;
        const vMid = -1 + (2 * (iv + 0.5)) / segV;
        if (isCutout(uMid, vMid)) continue; // true open rectangular forward cutouts
        const a = iu * stride + iv;
        const b = a + 1;
        const c = a + stride;
        const d = c + 1;
        bfIdx.push(a, c, d, a, d, b);
      }
    }
    const bootFloorGeo = trackGeo(new THREE.BufferGeometry());
    bootFloorGeo.setAttribute('position', new THREE.Float32BufferAttribute(bfPos, 3));
    bootFloorGeo.setAttribute('uv', new THREE.Float32BufferAttribute(bfUv, 2));
    bootFloorGeo.setIndex(bfIdx);
    bootFloorGeo.computeVertexNormals();
    const bootFloor = new THREE.Mesh(bootFloorGeo, matBootStamped);
    bootFloor.name = 'escort-raised-boot-floor';
    bootFloor.receiveShadow = true;
    bootFloor.castShadow = true;
    underGroup.add(bootFloor);

    // Rear seat heel-board / axle kick-up panel separating cabin floor from raised boot floor
    // Includes central inverted-U propshaft tunnel arch cutout so tunnel/propshaft pass cleanly underneath
    const kickShape = new THREE.Shape();
    const kickHalfW = 650;
    const kickCols = 28;
    kickShape.moveTo(-kickHalfW, 258);
    kickShape.lineTo(kickHalfW, 258);
    for (let i = kickCols; i >= 0; i--) {
      const y = -kickHalfW + (2 * kickHalfW * i) / kickCols;
      const arch = Math.exp(-Math.pow(Math.abs(y) / 140, 2.8));
      const botZ = 43 + 116 * arch;
      kickShape.lineTo(y, botZ);
    }
    kickShape.closePath();
    const kickGeo = trackGeo(new THREE.ExtrudeGeometry(kickShape, { depth: 14, bevelEnabled: false }));
    kickGeo.rotateY(Math.PI / 2);
    const matKick = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x7d8692,
        roughness: 0.52,
        metalness: 0.48,
      })
    );
    const kickPanel = new THREE.Mesh(kickGeo, matKick);
    kickPanel.name = 'escort-rear-seat-kick-panel';
    kickPanel.position.copy(toScene(rearAxleX + 332, 0, 0));
    underGroup.add(kickPanel);

    group.add(underGroup);
  }

  // ------------------------------------------------------------------
  // 3. Configurable Watertight Pressed-Alloy Wheel Arch Extensions
  //    (Standard Steel 1,595 mm, Forest 13" 1,700 mm, FIA Gr.4 Tarmac 1,700 mm,
  //    or Wide 15" Tarmac) featuring:
  //      - Rolled inward return lip along the wheel opening cut-out
  //      - Broad, almost-vertical outer skirt band running radially all the way
  //        around the arch and down the front/rear lower spat legs
  //      - Smooth radiused pressed shoulder bend into the upper return shelf
  //      - Watertight lower spat end-caps & closed dark wheelhouse drums
  // ------------------------------------------------------------------
  const buildBoxGr4Arch = (axleX: number, flareOutW: number, axleTag: 'front' | 'rear') => {
    const innerLipReturn: Pt3[] = [];
    const lipEdge: Pt3[] = [];
    const skirtLow: Pt3[] = [];
    const skirtHigh: Pt3[] = [];
    const shoulderRound: Pt3[] = [];
    const shelfMid: Pt3[] = [];
    const bodyFlange: Pt3[] = [];
    const wellInner: Pt3[] = [];
    const bodyEmbedY = bodyW - 18; // cleanly embedded inside body skin bulge (794..797.5)

    const isStandardSteel = archFlare === 'standard-steel';
    const isForest = archFlare === 'forest-13';
    const isWideTarmac = archFlare === 'tarmac-wide';

    // Radial outer skirt band width (almost-vertical pressed face around the entire arch)
    const radialBandMm = isStandardSteel ? 20 : isForest ? 50 : isWideTarmac ? 74 : 64;
    // Upper return shelf radial sweep where the arch meets the steel wing/quarter panel
    const shelfRadialMm = isStandardSteel ? 10 : isForest ? 18 : isWideTarmac ? 28 : 24;
    // Rolled inward return lip thickness at wheel opening edge
    const lipReturnInMm = isStandardSteel ? 8 : 13;
    // Flat-top crown cap on Tarmac arches (Forest stays closer to concentric below swage)
    const crownMaxZ = isStandardSteel
      ? wheelZ + archR + 30
      : isForest
        ? wheelZ + archR + 62
        : isWideTarmac
          ? wheelZ + archR + 104
          : wheelZ + archR + 90;

    const frontEndX = axleX + archR;
    const rearEndX = axleX - archR;
    const frontFootZ = sampleLinear(botZPts, frontEndX);
    const rearFootZ = sampleLinear(botZPts, rearEndX);

    // Helper: push one cross-section station at inner opening point (ix, iz),
    // outward radial unit vector (rx, rz) in the XZ side-elevation plane,
    // and optional lower-leg spat taper factor (1 = full flare, <1 near sill bottom).
    const pushRadialStation = (
      ix: number,
      iz: number,
      rx: number,
      rz: number,
      bandScale = 1.0,
      flareScale = 1.0
    ) => {
      const band = radialBandMm * bandScale;
      const shelf = shelfRadialMm * bandScale;

      // Clamp outer & flange points cleanly to crownMaxZ at the very top for the flat-top Tarmac look
      const ptAtR = (rDist: number, yVal: number, zCap = crownMaxZ): Pt3 => {
        const px = ix + rx * rDist;
        const rawZ = iz + rz * rDist;
        const pz = rz > 0.1 ? Math.min(zCap, rawZ) : rawZ;
        return { x: px, y: yVal, z: pz };
      };

      // Exact body-skin embed width at THIS station's mounting flange (x, z) — eliminates any
      // widening gap along the inward-curving lower sill/quarter panel!
      const flangePos = ptAtR(band + shelf, 0, crownMaxZ);
      const localEmbedY = sampleSideSkinY(flangePos.x, flangePos.z) - 18;
      // Preserve full flareOutW at the main arch (flareScale = 1); taper lower spat legs relative
      // to the curved local skin so front/rear spat edges blend seamlessly into the sill.
      const effFlareW =
        flareScale >= 0.999
          ? flareOutW
          : localEmbedY + (flareOutW - localEmbedY) * flareScale;
      const effFlareSpan = Math.max(4, effFlareW - localEmbedY);

      // Slight inward lean (~3-5 deg) across the almost-vertical outer skirt face
      const skirtInLean = isStandardSteel ? 2.0 : Math.min(5.5, effFlareSpan * 0.08);
      const shoulderIn = isStandardSteel ? 5.0 : Math.min(13.5, effFlareSpan * 0.2);

      // 1. Rolled inward lip return inside the wheel opening (solid stamped edge)
      innerLipReturn.push({
        x: ix + rx * 3,
        y: Math.max(localEmbedY - 6, effFlareW - lipReturnInMm),
        z: iz + rz * 3,
      });
      // 2. Rounded wheel-opening outer rim edge
      lipEdge.push({
        x: ix,
        y: effFlareW - 1.2,
        z: iz,
      });
      // 3. Lower almost-vertical outer skirt face (exact max width = flareOutW)
      skirtLow.push(ptAtR(band * 0.26, effFlareW, crownMaxZ - 14));
      // 4. Upper almost-vertical outer skirt face (broad vertical band catching clean highlights)
      skirtHigh.push(ptAtR(band * 0.82, effFlareW - skirtInLean, crownMaxZ - 8));
      // 5. Smooth pressed shoulder bend radius turning from vertical skirt onto top shelf
      shoulderRound.push(ptAtR(band, effFlareW - shoulderIn, crownMaxZ - 4));
      // 6. Mid top return shelf sweeping cleanly back toward curved body skin
      const shelfMidPos = ptAtR(band + shelf * 0.52, 0, crownMaxZ - 1);
      const shelfMidEmbedY = sampleSideSkinY(shelfMidPos.x, shelfMidPos.z) - 18;
      shelfMid.push({
        x: shelfMidPos.x,
        y: shelfMidEmbedY + (effFlareW - shoulderIn - shelfMidEmbedY) * 0.48,
        z: shelfMidPos.z,
      });
      // 7. Embedded body mounting flange inside curved steel wing / quarter panel (0 mm daylight gap)
      bodyFlange.push({ x: flangePos.x, y: localEmbedY, z: flangePos.z });

      // Deepen rear wheelhouse tub clearance so staggered wide rear tyres (up to 385 mm) never clip
      wellInner.push({ x: ix, y: bodyW - (axleTag === 'rear' ? 295 : 245), z: iz });
    };

    // Front vertical spat leg (rising from lower front valance/sill foot up to wheel center height)
    const frontMidZ = frontFootZ + (wheelZ - frontFootZ) * 0.5;
    pushRadialStation(frontEndX, frontFootZ, 1, 0, 0.74, isStandardSteel ? 0.5 : 0.78);
    pushRadialStation(frontEndX, frontMidZ, 1, 0, 0.9, isStandardSteel ? 0.82 : 0.95);

    // Main circular wheel arch sweep (0° front -> 90° crown -> 180° rear) with radial outer skirt
    const archSamples = 22;
    for (let i = 0; i <= archSamples; i++) {
      const a = Math.PI * (i / archSamples);
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      const cx = axleX + ca * archR;
      const cz = Math.max(24, wheelZ + sa * archR);
      // Subtle wider band near lower shoulders matching real pressed alloy Escort Mk2 arches
      const shoulderBoost = 1.0 + 0.08 * Math.sin(a * 2) * Math.sin(a * 2);
      pushRadialStation(cx, cz, ca, sa, shoulderBoost, 1.0);
    }

    // Rear vertical spat leg (descending from wheel center height down to sill/rear valance foot)
    const rearMidZ = rearFootZ + (wheelZ - rearFootZ) * 0.5;
    pushRadialStation(rearEndX, rearMidZ, -1, 0, 0.9, isStandardSteel ? 0.82 : 0.95);
    pushRadialStation(rearEndX, rearFootZ, -1, 0, 0.74, isStandardSteel ? 0.5 : 0.78);

    const archProfileRows = [
      innerLipReturn,
      lipEdge,
      skirtLow,
      skirtHigh,
      shoulderRound,
      shelfMid,
      bodyFlange,
    ];

    const nRows = archProfileRows.length;
    const nCols = archProfileRows[0].length;

    for (const sign of [1, -1] as const) {
      const sideTag = sign === 1 ? 'left' : 'right';
      // Continuous pressed-alloy arch skin with exact continuous outward winding:
      // for sign = +1 (left, -Z), dCol x dRow points strictly outward across all 7 rings
      // (rolled inner lip -> wheel opening -> almost-vertical skirt -> shoulder bend -> top shelf -> body flange).
      const positions: number[] = [];
      const uvs: number[] = [];
      const indices: number[] = [];
      for (let r = 0; r < nRows; r++) {
        for (let c = 0; c < nCols; c++) {
          const raw = archProfileRows[r][c];
          const p: Pt3 = { x: raw.x, y: raw.y * sign, z: raw.z };
          const v = toScene(p.x, p.z, p.y);
          positions.push(v.x, v.y, v.z);
          const [u, tv] = sideUV(p);
          uvs.push(u, tv);
        }
      }
      for (let r = 0; r < nRows - 1; r++) {
        for (let c = 0; c < nCols - 1; c++) {
          const i00 = r * nCols + c;
          const i01 = r * nCols + (c + 1);
          const i10 = (r + 1) * nCols + c;
          const i11 = (r + 1) * nCols + (c + 1);
          if (sign === 1) {
            indices.push(i00, i01, i11, i00, i11, i10);
          } else {
            indices.push(i00, i11, i01, i00, i10, i11);
          }
        }
      }
      const flareGeo = trackGeo(new THREE.BufferGeometry());
      flareGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      flareGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      flareGeo.setIndex(indices);
      flareGeo.computeVertexNormals();

      const flareMesh = new THREE.Mesh(flareGeo, matBodySolid);
      flareMesh.name = `escort-arch-${axleTag}-${sideTag}`;
      flareMesh.castShadow = true;
      flareMesh.receiveShadow = true;
      group.add(flareMesh);

      // Sealed bottom spat end-caps closing the lower front & rear arch feet cleanly into the sill/valance
      const capEndpoints: Array<{ idx: number; outZ: -1 }> = [
        { idx: 0, outZ: -1 },
        { idx: lipEdge.length - 1, outZ: -1 },
      ];
      for (const ep of capEndpoints) {
        const capOuter = [
          lipEdge[ep.idx],
          skirtLow[ep.idx],
          skirtHigh[ep.idx],
          shoulderRound[ep.idx],
          shelfMid[ep.idx],
          bodyFlange[ep.idx],
        ];
        const capInner: Pt3[] = capOuter.map((p) => ({
          x: p.x,
          y: Math.min(p.y, sampleSideSkinY(p.x, p.z) - 18),
          z: p.z,
        }));
        const endCapGeo = trackGeo(
          buildOrientedLoft(
            [capInner, capOuter],
            sideUV,
            () => new THREE.Vector3(0, ep.outZ, 0),
            sign,
            true
          )
        );
        const endCapMesh = new THREE.Mesh(endCapGeo, matBodySolid);
        endCapMesh.castShadow = true;
        endCapMesh.receiveShadow = true;
        group.add(endCapMesh);
      }

      // Dark inner wheel-well drum wrapping full U-arch from rolled return lip inward to tub wall
      const wellGeo = trackGeo(
        buildOrientedLoft(
          [wellInner, innerLipReturn],
          sideUV,
          () => new THREE.Vector3(0, -1, 0),
          sign,
          true
        )
      );
      group.add(new THREE.Mesh(wellGeo, matWheelWell));

      // Solid dark inboard wheelhouse closing wall at y = bodyW - 245 (prevents seeing daylight through wheel well!)
      const wellBackX = wellInner.map((p) => p.x);
      const wellBackZ = wellInner.map((p) => p.z);
      const backBottomZ = Math.min(frontFootZ, rearFootZ);
      const backVerts: number[] = [];
      const backIndices: number[] = [];
      const wellY = sign * (bodyW - 245);
      const cxScene = toScene(axleX, backBottomZ, wellY);
      backVerts.push(cxScene.x, cxScene.y, cxScene.z);
      for (let i = 0; i < wellBackX.length; i++) {
        const pt = toScene(wellBackX[i], wellBackZ[i], wellY);
        backVerts.push(pt.x, pt.y, pt.z);
      }
      for (let i = 1; i < wellBackX.length; i++) {
        backIndices.push(0, i, i + 1);
      }
      const wellBackGeo = trackGeo(new THREE.BufferGeometry());
      wellBackGeo.setAttribute('position', new THREE.Float32BufferAttribute(backVerts, 3));
      wellBackGeo.setIndex(backIndices);
      wellBackGeo.computeVertexNormals();
      group.add(new THREE.Mesh(wellBackGeo, matWheelWell));
    }
  };
  buildBoxGr4Arch(frontAxleX, frontArchW, 'front');
  buildBoxGr4Arch(rearAxleX, rearArchW, 'rear');

  // ------------------------------------------------------------------
  // 4. Conforming Side Glass, Boxed A/B/C Pillars, Curved Roof Cantrail,
  //    Interior Dark Cabin, RHD Steering Wheel, Door Mirrors & Handles
  // ------------------------------------------------------------------
  // Stamped Escort Mk2 bare cabin floorpan, standard gearbox/propshaft tunnel & rear seat support
  // Matched to user's OEM/Magnum top-view panel photo:
  //   - Exact LH/RH structural bounds preserved (x: [-620, 1000], |y|: [215, 670], z: [29, 43] mm)
  //     so central bay stays open for live powertrain & cage plinths seat 100% flush on z = 43.0 mm
  const floorPanGroup = new THREE.Group();
  floorPanGroup.name = 'escort-cabin-floor-pan';
  const tunnelHalfClearMm = 215;
  const floorOuterY = bodyW - 120; // 670 mm
  const sidePanWidth = Math.max(200, floorOuterY - tunnelHalfClearMm);
  const floorMinX = 190 - 810; // -620 mm
  const floorMaxX = 190 + 810; // +1,000 mm
  const floorLen = floorMaxX - floorMinX; // 1,620 mm
  const floorTopZ = 43; // exact top datum matching cage plinths & crotch plates
  const floorBotZ = 29; // exact bottom datum (14 mm envelope)

  {
    const cl01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
    const sm = (e0: number, e1: number, x: number) => {
      const t = cl01((x - e0) / Math.max(1e-6, e1 - e0));
      return t * t * (3 - 2 * t);
    };

    // Normalized panel coords: u = 0 (rear -620) .. 1 (front +1000), s = 0 (inner ±215) .. 1 (sill ±670)
    const evalSideFloorRel = (u: number, s: number, isLeft: boolean): number => {
      let h = 0; // range [-14, 0] relative to floorTopZ = 43 mm (so z stays strictly in [29, 43]!)

      // Base sheet recessed down slightly (-5.5 mm) so pressed stiffening ridges rise flush to z = 43
      h = -5.5;

      // Turned-up outer sill flange lip (s > 0.90) flush at 0 (= 43 mm)
      const sillLip = sm(0.89, 0.96, s);
      h = h * (1 - sillLip);

      // Front footwell recessed sump & twin transverse swages (u = 0.72..0.95)
      if (u > 0.68 && u < 0.98) {
        const fwU = sm(0.71, 0.76, u) * (1 - sm(0.92, 0.96, u));
        const fwS = sm(0.08, 0.16, s) * (1 - sm(0.78, 0.86, s));
        h -= 5.0 * fwU * fwS;
        for (const ru of [0.80, 0.88]) {
          h += 4.2 * (1 - sm(0.012, 0.032, Math.abs(u - ru))) * fwS;
        }
      }

      // Front seat crossmember ridge & horizontal stepped channel (u = 0.56..0.72)
      const seatBand = (1 - sm(0.035, 0.075, Math.abs(u - 0.64))) * (1 - sillLip);
      h += 5.2 * seatBand;
      // Small rectangular seat-runner pressing near mid-width (u ~ 0.57, s ~ 0.45)
      const runnerU = 1 - sm(0.018, 0.035, Math.abs(u - 0.565));
      const runnerS = 1 - sm(0.04, 0.09, Math.abs(s - 0.46));
      h -= 3.8 * runnerU * runnerS;

      // Mid-floor structural swage rib separating front/rear footwells (u ~ 0.47)
      h += 4.6 * (1 - sm(0.015, 0.04, Math.abs(u - 0.47))) * (1 - sillLip);

      // Rear footwell recessed pan (u = 0.16..0.44) + 3 longitudinal ribs + cross-ridge
      const rfU = sm(0.16, 0.21, u) * (1 - sm(0.41, 0.45, u));
      const rfS = sm(0.07, 0.14, s) * (1 - sm(0.80, 0.87, s));
      h -= 5.5 * rfU * rfS;
      for (const rs of [0.26, 0.48, 0.70]) {
        h += 5.0 * (1 - sm(0.025, 0.065, Math.abs(s - rs))) * rfU;
      }
      // Transverse drain/bolt ridge at u = 0.26
      h += 4.2 * (1 - sm(0.014, 0.036, Math.abs(u - 0.26))) * rfS;
      // 2 circular drain/bolt dimples along rear footwell ridge
      for (const ds of [0.28, 0.56]) {
        const dr = Math.hypot((u - 0.26) / 0.022, (s - ds) / 0.055);
        h -= 3.2 * (1 - sm(0.4, 1.0, dr));
      }

      // Asymmetric rear heel-board corner transitions (u = 0.02..0.15)
      if (isLeft) {
        // Car LEFT (image-left): curved rounded stepped clearance pocket
        const pkR = Math.hypot((u - 0.085) / 0.065, (s - 0.42) / 0.24);
        h += 4.8 * (1 - sm(0.65, 1.0, pkR));
      } else {
        // Car RIGHT (image-right): crisp square H-ribbed tank/exhaust clearance pressing
        const sqU = sm(0.03, 0.06, u) * (1 - sm(0.12, 0.15, u));
        const sqS = sm(0.20, 0.26, s) * (1 - sm(0.60, 0.66, s));
        h += 4.4 * sqU * sqS;
        h -= 3.0 * (1 - sm(0.015, 0.03, Math.abs(u - 0.085))) * sqS;
      }

      // Clamp strictly inside [floorBotZ - floorTopZ, 0] = [-14, 0] mm
      // Front & rear footwell sumps touch exact floorBotZ = 29.0 mm underside datum
      if (u > 0.78 && u < 0.86 && s > 0.36 && s < 0.50) return floorBotZ - floorTopZ;
      return Math.max(floorBotZ - floorTopZ, Math.min(0, h));
    };

    const makeSideFloorTextures = (isLeft: boolean) => {
      const cA = createCanvas(256, 512);
      const cB = createCanvas(256, 512);
      if (!cA) return { map: null as THREE.CanvasTexture | null, bump: null as THREE.CanvasTexture | null };
      const imgA = cA.ctx.getImageData(0, 0, 256, 512);
      const imgB = cB?.ctx.getImageData(0, 0, 256, 512);
      for (let py = 0; py < 512; py++) {
        const u = 1 - py / 511; // top = front
        for (let px = 0; px < 256; px++) {
          const s = isLeft ? 1 - px / 255 : px / 255; // inner edge next to tunnel
          const hr = evalSideFloorRel(u, s, isLeft); // -14..0
          const shade = Math.round((hr + 5.5) * 4.2);
          const idx = (py * 256 + px) * 4;
          imgA.data[idx] = Math.max(88, Math.min(188, 133 + shade));
          imgA.data[idx + 1] = Math.max(96, Math.min(198, 143 + shade));
          imgA.data[idx + 2] = Math.max(106, Math.min(208, 155 + shade));
          imgA.data[idx + 3] = 255;
          if (imgB) {
            const bv = Math.max(0, Math.min(255, Math.round(160 + hr * 10)));
            imgB.data[idx] = bv;
            imgB.data[idx + 1] = bv;
            imgB.data[idx + 2] = bv;
            imgB.data[idx + 3] = 255;
          }
        }
      }
      cA.ctx.putImageData(imgA, 0, 0);
      // Spot-weld dimple row along turned-up outer sill edge & drain holes
      cA.ctx.fillStyle = 'rgba(28,34,42,0.58)';
      const sillPx = isLeft ? 14 : 242;
      for (let i = 0; i < 9; i++) {
        const wy = 34 + i * 54;
        cA.ctx.beginPath();
        cA.ctx.arc(sillPx, wy, 3.2, 0, Math.PI * 2);
        cA.ctx.fill();
      }
      for (const ds of [0.28, 0.56]) {
        const dx = (isLeft ? 1 - ds : ds) * 255;
        const dy = (1 - 0.26) * 511;
        cA.ctx.beginPath();
        cA.ctx.arc(dx, dy, 6, 0, Math.PI * 2);
        cA.ctx.fill();
      }
      const map = trackTex(finalizeTexture(cA.canvas, true, anisotropy));
      let bump: THREE.CanvasTexture | null = null;
      if (cB && imgB) {
        cB.ctx.putImageData(imgB, 0, 0);
        bump = trackTex(finalizeTexture(cB.canvas, false, anisotropy));
      }
      return { map, bump };
    };

    const buildSideFloorGeo = (sign: 1 | -1): THREE.BufferGeometry => {
      const isLeft = sign === 1;
      const segU = 36;
      const segS = 14;
      const pos: number[] = [];
      const uv: number[] = [];
      const idx: number[] = [];
      for (let iu = 0; iu <= segU; iu++) {
        const u = iu / segU;
        const x = floorMinX + floorLen * u;
        for (let is = 0; is <= segS; is++) {
          const s = is / segS;
          const y = sign * (tunnelHalfClearMm + sidePanWidth * s);
          const z = floorTopZ + evalSideFloorRel(u, s, isLeft);
          const p = toScene(x, z, y);
          pos.push(p.x, p.y, p.z);
          uv.push(isLeft ? 1 - s : s, u);
        }
      }
      const st = segS + 1;
      for (let iu = 0; iu < segU; iu++) {
        for (let is = 0; is < segS; is++) {
          const a = iu * st + is;
          const b = a + 1;
          const c = a + st;
          const d = c + 1;
          if (isLeft) idx.push(a, c, d, a, d, b);
          else idx.push(a, b, d, a, d, c);
        }
      }
      const geo = trackGeo(new THREE.BufferGeometry());
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      geo.setIndex(idx);
      geo.computeVertexNormals();
      return geo;
    };

    for (const sign of [1, -1] as const) {
      const isLeft = sign === 1;
      const tex = makeSideFloorTextures(isLeft);
      const matPan = trackMat(
        new THREE.MeshStandardMaterial({
          color: tex.map ? 0xffffff : 0x858f9b,
          map: tex.map ?? undefined,
          bumpMap: tex.bump ?? undefined,
          bumpScale: 8,
          roughness: 0.48,
          metalness: 0.52,
          side: THREE.DoubleSide,
        })
      );
      const pan = new THREE.Mesh(buildSideFloorGeo(sign), matPan);
      pan.name = `escort-cabin-floor-pan-${isLeft ? 'left' : 'right'}`;
      pan.receiveShadow = true;
      floorPanGroup.add(pan);
    }

    // Stamped Standard Mk2 Gearbox & Propshaft Tunnel (body-only/standalone previews or explicit Tunnel toggle —
    // stays hidden by default when live Gr.4 tunnel & powertrain hardware are mounted so zero clash!)
    // Includes horizontal weld-in floor skirt flanges extending to ±218 mm so zero gap appears beside the
    // propshaft tunnel where it tapers narrower than the ±215 mm Gr.4 tunnel bay opening.
    if (showStaticInteriorProps || showStdTunnel) {
      const tSegU = 38;
      const tArchSegs = 16;
      const tTotalSegs = tArchSegs + 2; // col 0 = right skirt (-218), cols 1..tArchSegs+1 = arch, col last = left skirt (+218)
      const tPos: number[] = [];
      const tUv: number[] = [];
      const tIdx: number[] = [];
      const isTunnelHole = (u: number, aNorm: number): boolean => {
        // Circular gear-lever aperture at u ~ 0.63, center crest (aNorm ~ 0.50)
        if (Math.hypot((u - 0.63) / 0.042, (aNorm - 0.5) / 0.12) < 0.85) return true;
        // Rectangular handbrake-lever cutout at u ~ 0.43, photo-left (+Y, aNorm ~ 0.50..0.60)
        if (u > 0.39 && u < 0.465 && aNorm > 0.49 && aNorm < 0.60) return true;
        return false;
      };
      for (let iu = 0; iu <= tSegU; iu++) {
        const u = iu / tSegU;
        const x = floorMinX + floorLen * u;
        const bell = sm(0.58, 0.92, u);
        const halfW = 128 + 84 * bell; // tapers smoothly from 128 mm propshaft tunnel to 212 mm bellhousing
        const crownH = 112 + 88 * bell; // rises from 112 mm rear to 200 mm gearbox mouth
        for (let ic = 0; ic <= tTotalSegs; ic++) {
          let y: number;
          let z: number;
          let aNorm: number;
          if (ic === 0) {
            // Right floorpan weld skirt bridging from tunnel base (-halfW) cleanly to right floorpan (-218 mm)
            y = -(tunnelHalfClearMm + 3);
            z = floorTopZ - 4.5;
            aNorm = 0;
          } else if (ic === tTotalSegs) {
            // Left floorpan weld skirt bridging from tunnel base (+halfW) cleanly to left floorpan (+218 mm)
            y = tunnelHalfClearMm + 3;
            z = floorTopZ - 4.5;
            aNorm = 1;
          } else {
            aNorm = (ic - 1) / tArchSegs; // 0 (right -halfW) -> 0.5 (top crest) -> 1 (left +halfW)
            const theta = Math.PI * (1 - aNorm);
            y = Math.cos(theta) * halfW;
            const sinT = Math.sin(theta);
            // Slightly broader flat-topped bellhousing crown forward, rounded propshaft arch aft
            const crownShape = Math.pow(Math.max(0, sinT), 0.92 - 0.14 * bell);
            z = floorTopZ - 4.5 + (crownH + 4.5) * crownShape;
            // Zigzag diagonal reinforcement swages stamped down the bellhousing top crest (u = 0.69..0.94)
            if (u > 0.69 && u < 0.94 && Math.abs(aNorm - 0.5) < 0.22) {
              const zig = Math.sin((u - 0.69) * 52 + (aNorm - 0.5) * 14);
              z += 5.5 * Math.max(0, zig) * (1 - sm(0.14, 0.22, Math.abs(aNorm - 0.5)));
            }
            // Diagonal stamped drainage/stiffening bead between gear-lever and handbrake (u = 0.48..0.58)
            const diagD = Math.abs((u - 0.53) * 1.8 - (aNorm - 0.5) * 0.45);
            if (Math.abs(aNorm - 0.5) < 0.24 && diagD < 0.04) {
              z += 3.2 * (1 - diagD / 0.04);
            }
          }
          const pt = toScene(x, z, y);
          tPos.push(pt.x, pt.y, pt.z);
          tUv.push(ic / tTotalSegs, u);
        }
      }
      const tSt = tTotalSegs + 1;
      for (let iu = 0; iu < tSegU; iu++) {
        for (let ic = 0; ic < tTotalSegs; ic++) {
          const uM = (iu + 0.5) / tSegU;
          if (ic >= 1 && ic <= tArchSegs) {
            const aM = (ic - 0.5) / tArchSegs;
            if (isTunnelHole(uM, aM)) continue;
          }
          const a = iu * tSt + ic;
          const b = a + 1;
          const c = a + tSt;
          const d = c + 1;
          tIdx.push(a, c, d, a, d, b);
        }
      }
      const tGeo = trackGeo(new THREE.BufferGeometry());
      tGeo.setAttribute('position', new THREE.Float32BufferAttribute(tPos, 3));
      tGeo.setAttribute('uv', new THREE.Float32BufferAttribute(tUv, 2));
      tGeo.setIndex(tIdx);
      tGeo.computeVertexNormals();
      const matTunnel = trackMat(
        new THREE.MeshStandardMaterial({
          color: 0x8f99a5,
          roughness: 0.45,
          metalness: 0.55,
          side: THREE.DoubleSide,
        })
      );
      const tunnelMesh = new THREE.Mesh(tGeo, matTunnel);
      tunnelMesh.name = 'escort-mk2-std-tunnel';
      tunnelMesh.receiveShadow = true;
      group.add(tunnelMesh);
    }

    // Separate stamped Rear Seat Support Front Crossmember (bottom of user floorpan photo):
    // Seated 100% flush on floorTopZ (43 mm) across full floorpan width (±665 mm), arching cleanly
    // over the propshaft tunnel (158 mm underside vs 155 mm tunnel crest = +3 mm clearance) with
    // stamped C-channel recessed web, raised upper/lower weld flanges & tapered outer sill tabs.
    {
      const xmHalfW = 665;
      const xmSegY = 56;
      const xmXCenter = floorMinX - 8; // -628 mm right along rear edge of floorpan
      // Cross-section profile along fore-aft/height (s: 0 = bottom rear lip .. 5 = top rear lip):
      // [dx from xmXCenter, tZFrac (0=botZ, 1=topZ)]
      const sectionProfile: Array<[number, number]> = [
        [-22, 0.0], // bottom rear weld flange
        [18, 0.0], // bottom front corner (flush on floorpan!)
        [18, 0.16], // lower front lip step
        [8, 0.24], // recessed stamped front web bottom
        [8, 0.78], // recessed stamped front web top
        [18, 0.86], // upper front lip step
        [18, 1.0], // top front corner
        [-22, 1.0], // top rear flange
      ];
      const pCount = sectionProfile.length;
      const xmPos: number[] = [];
      const xmIdx: number[] = [];

      for (let iy = 0; iy <= xmSegY; iy++) {
        const sY = -1 + (2 * iy) / xmSegY;
        const y = sY * xmHalfW;
        const ay = Math.abs(y);
        // Smooth bell arch clearing 155 mm propshaft tunnel cleanly at every station
        const botArch = Math.exp(-Math.pow(ay / 138, 2.8));
        const topArch = Math.exp(-Math.pow(ay / 162, 2.6));
        const endTaper = sm(615, xmHalfW, ay); // subtle down-turned outer sill weld tab
        const botZ = floorTopZ + 115 * botArch; // 43 mm flush on wings -> 158 mm arch underside
        const topZ = floorTopZ + 52 + 102 * topArch - 12 * endTaper; // 95 mm wings -> 197 mm crown
        for (let ip = 0; ip < pCount; ip++) {
          const [dx, tz] = sectionProfile[ip];
          // Narrower C-channel depth slightly over the tight tunnel crown just like the stamped piece
          const depthScale = 1 - 0.18 * botArch;
          const x = xmXCenter + dx * depthScale;
          const z = botZ + (topZ - botZ) * tz;
          const pt = toScene(x, z, y);
          xmPos.push(pt.x, pt.y, pt.z);
        }
      }
      for (let iy = 0; iy < xmSegY; iy++) {
        for (let ip = 0; ip < pCount - 1; ip++) {
          const a = iy * pCount + ip;
          const b = a + 1;
          const c = (iy + 1) * pCount + ip;
          const d = c + 1;
          xmIdx.push(a, c, d, a, d, b);
        }
      }
      const xmGeo = trackGeo(new THREE.BufferGeometry());
      xmGeo.setAttribute('position', new THREE.Float32BufferAttribute(xmPos, 3));
      xmGeo.setIndex(xmIdx);
      xmGeo.computeVertexNormals();
      const matXm = trackMat(
        new THREE.MeshStandardMaterial({
          color: 0x9aa3ae,
          roughness: 0.44,
          metalness: 0.56,
          side: THREE.DoubleSide,
        })
      );
      const xmMesh = new THREE.Mesh(xmGeo, matXm);
      xmMesh.name = 'escort-mk2-rear-seat-support';
      xmMesh.receiveShadow = true;
      xmMesh.castShadow = true;
      group.add(xmMesh);
    }
  }
  group.add(floorPanGroup);

  // Stamped Escort Mk2 Front Bulkhead / Firewall (25-19-38-0), mirrored to RHD layout:
  //   - Steering/master-cylinder cutouts & upper cluster placed on car right (-Y), aligned with RHD wheel
  //   - Attached directly to `group` so floorPanGroup keeps max.y < 80 contract untouched
  {
    const fwBaseX = floorMaxX; // +1,000 mm mating flush with floorpan front edge
    const fwHalfW = 705; // wraps cleanly across A-pillar cheeks inside body outer skin (790 mm)
    const fwBotZ = floorTopZ; // 43 mm flush with floorpan top datum
    const fwSegY = 44; // s: -1 (car right / photo left) -> +1 (car left / photo right)
    const fwSegZ = 28; // t: 0 (bottom) -> 1 (top cowl edge)

    const cl01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
    const sm = (e0: number, e1: number, x: number) => {
      const tt = cl01((x - e0) / Math.max(1e-6, e1 - e0));
      return tt * tt * (3 - 2 * tt);
    };

    // Gently V-dipped top cowl edge matching photo (lower at center plenum, rising to outer wings)
    const evalTopZAtY = (y: number): number => {
      const ay = Math.abs(y) / fwHalfW;
      return 582 + 72 * Math.pow(ay, 1.45);
    };

    // True open cutouts mirrored to RHD (my = -y puts LHD-photo features on car right -Y)
    const isFwCutout = (y: number, z: number): boolean => {
      const my = -y;
      const ay = Math.abs(my);
      // 1. Central bellhousing / gearbox tunnel inverted-U arch opening (bottom center)
      if (z < 268) {
        const archHalfW = z < 165 ? 192 - (z - fwBotZ) * 0.14 : 175 * Math.sqrt(Math.max(0, 1 - Math.pow((z - 165) / 103, 2)));
        if (ay < archHalfW) return true;
      }
      // 2. Vertical oblong slot beside central heater embossment (mirrored to car right -Y)
      if (my > 108 && my < 146 && z > 460 && z < 548) return true;
      // 3. Lower circular steering/master-cylinder hole on car right (-Y, RHD)
      if (Math.hypot((my - 235) / 36, (z - 255) / 36) < 0.92) return true;
      // 4. Upper cluster on car right (-Y, RHD): 2 round holes + small vertical slot
      if (Math.hypot((my - 348) / 22, (z - 425) / 22) < 0.9) return true;
      if (Math.hypot((my - 345) / 16, (z - 555) / 16) < 0.9) return true;
      if (my > 266 && my < 292 && z > 406 && z < 444) return true;
      // 5. Twin stacked vertical-oval drain/mounting slots on both toeboards
      for (const side of [-1, 1] as const) {
        for (const oz of [125, 222]) {
          if (Math.hypot((my - side * 320) / 18, (z - oz) / 28) < 0.88) return true;
        }
      }
      return false;
    };

    // Depth profile along +X (positive = forward into engine bay, negative = rearward into cabin)
    const evalFwXRel = (y: number, z: number): number => {
      const my = -y;
      const ay = Math.abs(my);
      const tH = cl01((z - fwBotZ) / Math.max(1, 650 - fwBotZ));
      // Toeboard slopes gently forward from x=1,000 mm at z=43 to ~1,044 mm above z=290 mm
      let dx = 44 * sm(0.0, 0.42, tH);

      // Flared outer A-pillar wing cheeks sweep forward cleanly around footwells (|y| > 520)
      const cheek = sm(0.70, 0.94, ay / fwHalfW);
      dx += 74 * cheek * sm(0.08, 0.92, tH);
      // Recessed vertical channel on outer wing cheeks
      const sideRib = 1 - sm(0.025, 0.055, Math.abs(ay / fwHalfW - 0.88));
      dx -= 14 * sideRib * sm(0.28, 0.78, tH);
      // Circular recessed lower sill/jacking corner embossment (|y| ~ 640, z ~ 115)
      const cornerR = Math.hypot((ay - 638) / 38, (z - 115) / 38);
      dx -= 16 * (1 - sm(0.55, 1.0, cornerR));

      // LH & RH curved inner wheel-arch clearance domes (concave bowl facing front -> bulge into cabin)
      const domeR = Math.hypot((ay - 492) / 118, (z - 222) / 162);
      dx -= 48 * (1 - sm(0.25, 1.0, domeR));

      // Central rounded-rectangle upper heater/plenum embossment (mirrored to RHD)
      const boxY = 1 - sm(0.78, 1.0, Math.abs(my + 8) / 108);
      const boxZ = 1 - sm(0.72, 1.0, Math.abs(z - 492) / 48);
      dx += 16 * boxY * boxZ;

      // Vertical stiffening ribs next to the stacked toeboard oval slots
      const vRibY = 1 - sm(0.012, 0.028, Math.abs(ay / fwHalfW - 0.36));
      const vRibZ = sm(0.11, 0.16, tH) * (1 - sm(0.32, 0.38, tH));
      dx += 12 * vRibY * vRibZ;

      // Horizontal transition crease separating toeboard from upper firewall (z ~ 335)
      const shelfCrease = 1 - sm(0.018, 0.042, Math.abs(tH - 0.48));
      dx += 10 * shelfCrease * (1 - cheek) * sm(0.18, 0.30, ay / fwHalfW);

      return dx;
    };

    const fwCanvas = createCanvas(512, 256);
    const fwBumpC = createCanvas(512, 256);
    let fwAlbedo: THREE.CanvasTexture | null = null;
    let fwBump: THREE.CanvasTexture | null = null;
    if (fwCanvas) {
      const img = fwCanvas.ctx.getImageData(0, 0, 512, 256);
      const bImg = fwBumpC?.ctx.getImageData(0, 0, 512, 256);
      for (let py = 0; py < 256; py++) {
        const t = 1 - py / 255;
        for (let px = 0; px < 512; px++) {
          const s = (px / 511) * 2 - 1;
          const y = s * fwHalfW;
          const z = fwBotZ + (evalTopZAtY(y) - fwBotZ) * t;
          const dx = evalFwXRel(y, z);
          const shade = Math.max(-38, Math.min(42, Math.round((dx - 16) * 0.95)));
          const idx = (py * 512 + px) * 4;
          img.data[idx] = Math.max(82, Math.min(198, 138 + shade));
          img.data[idx + 1] = Math.max(90, Math.min(206, 147 + shade));
          img.data[idx + 2] = Math.max(100, Math.min(216, 158 + shade));
          img.data[idx + 3] = 255;
          if (bImg) {
            const bv = Math.max(0, Math.min(255, Math.round(128 + (dx - 16) * 2.2)));
            bImg.data[idx] = bv;
            bImg.data[idx + 1] = bv;
            bImg.data[idx + 2] = bv;
            bImg.data[idx + 3] = 255;
          }
        }
      }
      fwCanvas.ctx.putImageData(img, 0, 0);
      fwAlbedo = trackTex(finalizeTexture(fwCanvas.canvas, true, anisotropy));
      if (fwBumpC && bImg) {
        fwBumpC.ctx.putImageData(bImg, 0, 0);
        fwBump = trackTex(finalizeTexture(fwBumpC.canvas, false, anisotropy));
      }
    }

    const fwPos: number[] = [];
    const fwUv: number[] = [];
    const fwIdx: number[] = [];
    for (let iz = 0; iz <= fwSegZ; iz++) {
      const t = iz / fwSegZ;
      for (let iy = 0; iy <= fwSegY; iy++) {
        const s = -1 + (2 * iy) / fwSegY;
        const y = s * fwHalfW;
        const topZ = evalTopZAtY(y);
        const z = fwBotZ + (topZ - fwBotZ) * t;
        const x = fwBaseX + evalFwXRel(y, z);
        const pt = toScene(x, z, y);
        fwPos.push(pt.x, pt.y, pt.z);
        fwUv.push((s + 1) * 0.5, t);
      }
    }
    const fwStride = fwSegY + 1;
    for (let iz = 0; iz < fwSegZ; iz++) {
      const tM = (iz + 0.5) / fwSegZ;
      for (let iy = 0; iy < fwSegY; iy++) {
        const sM = -1 + (2 * (iy + 0.5)) / fwSegY;
        const yM = sM * fwHalfW;
        const zM = fwBotZ + (evalTopZAtY(yM) - fwBotZ) * tM;
        if (isFwCutout(yM, zM)) continue;
        const a = iz * fwStride + iy;
        const b = a + 1;
        const c = a + fwStride;
        const d = c + 1;
        fwIdx.push(a, b, d, a, d, c);
      }
    }
    const fwGeo = trackGeo(new THREE.BufferGeometry());
    fwGeo.setAttribute('position', new THREE.Float32BufferAttribute(fwPos, 3));
    fwGeo.setAttribute('uv', new THREE.Float32BufferAttribute(fwUv, 2));
    fwGeo.setIndex(fwIdx);
    fwGeo.computeVertexNormals();
    const matFw = trackMat(
      new THREE.MeshStandardMaterial({
        color: fwAlbedo ? 0xffffff : 0x8b949f,
        map: fwAlbedo ?? undefined,
        bumpMap: fwBump ?? undefined,
        bumpScale: 9,
        roughness: 0.46,
        metalness: 0.54,
        side: THREE.DoubleSide,
      })
    );
    const fwMesh = new THREE.Mesh(fwGeo, matFw);
    fwMesh.name = 'escort-mk2-bulkhead-firewall';
    fwMesh.receiveShadow = true;
    fwMesh.castShadow = true;
    group.add(fwMesh);
  }

  // Stamped Escort Mk2 Front Upper Bulkhead / Scuttle Area Panel, mirrored to RHD layout:
  //   - Top of photo = rear windscreen base lip curving rearward around A-pillars (`-X`)
  //   - Bottom of photo = front engine-bay flange dipping subtly forward under heater bowl (`+X`)
  //   - Mirrored (ms = -s): drain hole & slotted pad on car left (+Y); rect cutout & near-center hole on car right (-Y)
  //   - Attached directly to `group` so floorPanGroup keeps max.y < 80 contract untouched
  //   - Exact factory upper-scuttle depth / aperture diameters pending user measurement; currently fitted
  //     directly to existing Escort Mk2 datums (fwHalfW=705, rear lip z=688..666, front cheeks x=1118,z=654)
  {
    const ubHalfW = 705; // matches fwHalfW of lower bulkhead directly underneath
    const ubSegY = 84; // s: -1 (car right) -> +1 (car left)
    const ubSegT = 40; // t: 0 (front engine-bay lip) -> 1 (rear curved windscreen lip)

    const cl01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
    const sm = (e0: number, e1: number, x: number) => {
      const tt = cl01((x - e0) / Math.max(1e-6, e1 - e0));
      return tt * tt * (3 - 2 * tt);
    };

    // Base surface X/Z matching windscreen base (t=1) to firewall top elevation (t=0)
    const evalBaseRearX = (y: number): number => {
      const ay = Math.abs(y) / ubHalfW;
      return 990 - 44 * Math.pow(ay, 2.2); // 990 centre curving rearward to 946 at A-pillars
    };
    const evalBaseRearZ = (y: number): number => {
      const ay = Math.abs(y) / ubHalfW;
      return 688 - 22 * Math.pow(ay, 1.8); // 688 centre (14 mm clear under scuttle vent) -> 666 outer (6 mm under cowl edge)
    };
    const evalBaseFrontX = (y: number): number => {
      const ay = Math.abs(y) / ubHalfW;
      // Outer corners meet firewall outer cheek top (x=1118); centre bows subtly forward under heater bowl
      return 1195 - 77 * Math.pow(ay, 1.55);
    };
    const evalBaseFrontZ = (y: number): number => {
      const ay = Math.abs(y) / ubHalfW;
      return 582 + 72 * Math.pow(ay, 1.45); // matches lower bulkhead evalTopZAtY exactly (582..654)
    };

    // Slant chord length at s=0 used to keep circular apertures truly round in 3D mm
    const centerSlantMm = Math.hypot(
      evalBaseFrontX(0) - evalBaseRearX(0),
      evalBaseRearZ(0) - evalBaseFrontZ(0)
    );

    // True pierced cutouts mirrored to RHD (ms = -s flips LHD photo left/right)
    const isUbCutout = (s: number, t: number): boolean => {
      const ms = -s;
      const my = ms * ubHalfW;
      // 1. Giant central circular heater-blower aperture (true circle in 3D mm)
      const bowlArcMm = (t - 0.36) * centerSlantMm;
      if (Math.hypot(my / 58, bowlArcMm / 58) < 0.96) return true;
      // 2. Small round drain/mounting hole on upper shelf (mirrored to car left, +Y)
      if (Math.hypot((my + 550) / 11, ((t - 0.80) * 195) / 11) < 0.92) return true;
      // 3. Small round hole just off-centre above heater trough (mirrored to car right, -Y)
      if (Math.hypot((my - 56) / 11, ((t - 0.78) * 195) / 11) < 0.92) return true;
      // 4. Lower corner round drain/grommet hole (mirrored to car left, +Y)
      if (Math.hypot((my + 592) / 21, ((t - 0.14) * 195) / 21) < 0.92) return true;
      // 5. Lower tray narrow slot (mirrored to car left, +Y)
      if (ms > -0.52 && ms < -0.39 && t > 0.155 && t < 0.205) return true;
      // 6. Lower tray rectangular opening (mirrored to car right, -Y)
      if (ms > 0.42 && ms < 0.58 && t > 0.12 && t < 0.225) return true;
      return false;
    };

    // Normal relief displacement along surface normal (positive = raised toward sky/bonnet)
    const evalUbRelief = (s: number, t: number): number => {
      const as = Math.abs(s);
      // Raised windscreen base channel lip along curved top edge (t > 0.88)
      let dz = 16 * sm(0.86, 0.95, t);
      // Step down into the flat upper scuttle shelf (t in 0.68..0.86)
      dz -= 6 * sm(0.66, 0.72, t) * (1 - sm(0.86, 0.91, t));

      // Outer sweeping quarter-round wing gutters sloping gently inward at left & right edges
      const wingSlope = sm(0.66, 0.96, as);
      dz += 12 * wingSlope * (1 - sm(0.0, 0.14, t));

      // Recessed upper central plenum trough directly behind heater hole (|s| < 0.34, t in 0.56..0.78)
      const troughS = 1 - sm(0.24, 0.36, as);
      const troughT = sm(0.55, 0.63, t) * (1 - sm(0.75, 0.82, t));
      dz -= 20 * troughS * troughT;

      // Central U-shaped / shield-shaped heater-blower dish (|s| < 0.34, t in 0.06..0.60)
      const bowlHalfS = 0.28 + 0.05 * sm(0.22, 0.56, t);
      const bowlEdgeS = 1 - sm(bowlHalfS * 0.76, bowlHalfS, as);
      const bowlBottomT = 0.07 + 0.08 * Math.pow(Math.min(1, as / bowlHalfS), 2.2);
      const bowlEdgeT = sm(bowlBottomT, bowlBottomT + 0.08, t) * (1 - sm(0.56, 0.64, t));
      dz -= 28 * bowlEdgeS * bowlEdgeT;

      // Twin raised angled bolster ribs flanking central bowl
      const ribS = 1 - sm(0.025, 0.065, Math.abs(as - 0.38 - (0.58 - t) * 0.18));
      const ribT = sm(0.28, 0.36, t) * (1 - sm(0.64, 0.74, t));
      dz += 10 * ribS * ribT;

      // Small angled gusset pockets flanking the central bowl (s ~ ±0.50, t ~ 0.46)
      const gusS = 1 - sm(0.035, 0.07, Math.abs(as - 0.52));
      const gusT = 1 - sm(0.045, 0.085, Math.abs(t - 0.46));
      dz -= 12 * gusS * gusT;

      // Raised lower tray pads (left slotted pad & right rectangular-cutout pad)
      const padS = sm(0.32, 0.36, as) * (1 - sm(0.63, 0.68, as));
      const padT = sm(0.07, 0.11, t) * (1 - sm(0.24, 0.29, t));
      dz += 8 * padS * padT;

      // Circular recessed corner dishes (photo-left has drain hole, photo-right blank dimple)
      const cDish = 1 - sm(0.032, 0.06, Math.hypot((as - 0.84) * 1.15, (t - 0.14) * 0.52));
      dz -= 10 * cDish;

      // Shallow front lip step along bottom edge
      dz -= 4 * (1 - sm(0.0, 0.06, t));

      return dz;
    };

    const ubCanvas = createCanvas(512, 256);
    const ubBumpC = createCanvas(512, 256);
    let ubAlbedo: THREE.CanvasTexture | null = null;
    let ubBump: THREE.CanvasTexture | null = null;
    if (ubCanvas) {
      const img = ubCanvas.ctx.getImageData(0, 0, 512, 256);
      const bImg = ubBumpC?.ctx.getImageData(0, 0, 512, 256);
      for (let py = 0; py < 256; py++) {
        const t = 1 - py / 255;
        for (let px = 0; px < 512; px++) {
          const s = (px / 511) * 2 - 1;
          const r = evalUbRelief(s, t);
          const shade = Math.max(-42, Math.min(42, Math.round(r * 1.35)));
          const idx = (py * 512 + px) * 4;
          img.data[idx] = Math.max(76, Math.min(202, 140 + shade));
          img.data[idx + 1] = Math.max(84, Math.min(210, 149 + shade));
          img.data[idx + 2] = Math.max(94, Math.min(218, 160 + shade));
          img.data[idx + 3] = 255;
          if (bImg) {
            const bv = Math.max(0, Math.min(255, Math.round(128 + r * 3.1)));
            bImg.data[idx] = bv;
            bImg.data[idx + 1] = bv;
            bImg.data[idx + 2] = bv;
            bImg.data[idx + 3] = 255;
          }
        }
      }
      ubCanvas.ctx.putImageData(img, 0, 0);
      ubAlbedo = trackTex(finalizeTexture(ubCanvas.canvas, true, anisotropy));
      if (ubBumpC && bImg) {
        ubBumpC.ctx.putImageData(bImg, 0, 0);
        ubBump = trackTex(finalizeTexture(ubBumpC.canvas, false, anisotropy));
      }
    }

    const ubPos: number[] = [];
    const ubUv: number[] = [];
    const ubIdx: number[] = [];
    for (let it = 0; it <= ubSegT; it++) {
      const t = it / ubSegT;
      for (let iy = 0; iy <= ubSegY; iy++) {
        const s = -1 + (2 * iy) / ubSegY;
        const y = s * ubHalfW;
        const xF = evalBaseFrontX(y);
        const zF = evalBaseFrontZ(y);
        const xR = evalBaseRearX(y);
        const zR = evalBaseRearZ(y);
        // Smooth concave S-curve transitioning from steep upper shelf drop to angled heater bowl
        const tz = Math.pow(t, 0.85);
        const x0 = xF + (xR - xF) * t;
        const z0 = zF + (zR - zF) * tz;
        // Local panel normal in engineering (X, Z) pointing up & forward into engine bay
        const tx = xR - xF;
        const tzz = zR - zF;
        const tLen = Math.hypot(tx, tzz) || 1;
        const nx = -tzz / tLen;
        const nz = tx / tLen;
        // Wait: ensure normal always has +Z upward component (since tx < 0, swap sign)
        const nSign = nz >= 0 ? 1 : -1;
        const r = evalUbRelief(s, t);
        const x = x0 + nx * nSign * r;
        const z = z0 + nz * nSign * r;
        const pt = toScene(x, z, y);
        ubPos.push(pt.x, pt.y, pt.z);
        ubUv.push((s + 1) * 0.5, t);
      }
    }
    const ubStride = ubSegY + 1;
    for (let it = 0; it < ubSegT; it++) {
      const tM = (it + 0.5) / ubSegT;
      for (let iy = 0; iy < ubSegY; iy++) {
        const sM = -1 + (2 * (iy + 0.5)) / ubSegY;
        if (isUbCutout(sM, tM)) continue;
        const a = it * ubStride + iy;
        const b = a + 1;
        const c = a + ubStride;
        const d = c + 1;
        ubIdx.push(a, b, d, a, d, c);
      }
    }
    const ubGeo = trackGeo(new THREE.BufferGeometry());
    ubGeo.setAttribute('position', new THREE.Float32BufferAttribute(ubPos, 3));
    ubGeo.setAttribute('uv', new THREE.Float32BufferAttribute(ubUv, 2));
    ubGeo.setIndex(ubIdx);
    ubGeo.computeVertexNormals();
    const matUb = trackMat(
      new THREE.MeshStandardMaterial({
        color: ubAlbedo ? 0xffffff : 0x8d96a2,
        map: ubAlbedo ?? undefined,
        bumpMap: ubBump ?? undefined,
        bumpScale: 9,
        roughness: 0.45,
        metalness: 0.55,
        side: THREE.DoubleSide,
      })
    );
    const ubMesh = new THREE.Mesh(ubGeo, matUb);
    ubMesh.name = 'escort-mk2-upper-bulkhead-scuttle';
    ubMesh.receiveShadow = true;
    ubMesh.castShadow = true;
    group.add(ubMesh);
  }

  // Stamped Escort Mk2 Heater Bowl / Plenum Chamber ("Heater Bubble" — Magnum 25-19-43-1)
  // Matched directly to user's Heater Bowl photo & seated directly at the centre of the upper bulkhead:
  //   - Top straight 510 mm flange (x=1,010, z=688 mm) sits directly beneath windscreen heater/air inlet louvres (>= 16 mm clear under bonnet/scuttle)
  //   - 45-deg triangular flanks & semicircular bottom rim mate flush onto the central dish of escort-mk2-upper-bulkhead-scuttle
  //     (enclosing the Ø116 mm central heater-blower aperture at x=1,121, z=603 mm) down to the front upper bulkhead lip (x=1,184, z=568 mm)
  //   - Deep domed forward plenum cavity projects smoothly forward/upward into the top-centre engine bay (<= 1,192 mm, >= 28 mm clear below bonnet)
  //     with crisp horizontal upper roof crease, bottom-centre water drain notch, and top-left locating hole
  {
    const hbPos: number[] = [];
    const hbIdx: number[] = [];
    const cl01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
    const sm = (e0: number, e1: number, x: number) => {
      const tt = cl01((x - e0) / Math.max(1e-6, e1 - e0));
      return tt * tt * (3 - 2 * tt);
    };

    const topHalfW = 255; // 510 mm total top flange width spanning central upper bulkhead dish
    const xTop = 1012; // rear windscreen heater/air inlet edge
    const zTop = 686; // cleanly below exterior scuttle/bonnet (704..716 mm)
    const xBot = 1178; // front upper bulkhead lip at centre
    const zBot = 568; // lowest centre belly lip right at upper bulkhead front edge
    const hbSlantH = Math.hypot(xBot - xTop, zTop - zBot); // ~204 mm

    // Outer perimeter half-width: straight 45-deg flanks blending smoothly into semicircular U-bottom
    const evalOuterHalfW = (v: number): number => {
      const flankW = topHalfW - (1 - v) * 182;
      const arcV = Math.min(1, v / 0.52);
      const arcW = 192 * Math.sqrt(Math.max(0, 1 - Math.pow(1 - arcV, 2)));
      const k = 28;
      const h = cl01(0.5 + (0.5 * (arcW - flankW)) / k);
      return arcW * (1 - h) + flankW * h - k * h * (1 - h);
    };

    // Outward normal of the upper-bulkhead plenum plane (pointing forward +X and upward +Z into engine-bay/plenum space)
    const dirX = xTop - xBot; // -166
    const dirZ = zTop - zBot; // +118
    const dirLen = Math.hypot(dirX, dirZ) || 1;
    const normX = dirZ / dirLen; // +0.579 (forward into engine bay)
    const normZ = -dirX / dirLen; // +0.815 (upward toward scuttle vents)

    const segU = 44;
    const segV = 24;
    const stride = segV + 1;
    for (let iu = 0; iu <= segU; iu++) {
      const s = -1 + (2 * iu) / segU;
      for (let iv = 0; iv <= segV; iv++) {
        const v = iv / segV; // 0 = front/bottom centre apex, 1 = rear/top straight windscreen inlet edge
        const outerHW = evalOuterHalfW(v);
        const y = s * outerHW;
        const ay = Math.abs(y);

        // Base flange follows upper bulkhead central slope seamlessly (curving gently upward toward outer corners)
        const cornerRise = 14 * Math.pow(ay / topHalfW, 1.5) * (1 - v * 0.5);
        const xBase = xBot + (xTop - xBot) * v - 14 * Math.pow(ay / topHalfW, 1.6);
        const zBase = zBot + (zTop - zBot) * v + cornerRise;

        // Domed plenum cavity interior: crisp horizontal top roof crease at v=0.84,
        // vertical upper side cheeks at |y|=166, sweeping cleanly inside 20 mm perimeter weld flange
        const bowlMaxY = Math.min(166, Math.max(0, outerHW - 20));
        const inTop = 1 - sm(0.81, 0.87, v);
        const inBot = sm(0.06, 0.14, v);
        const inSide = bowlMaxY > 4 ? 1 - sm(bowlMaxY - 20, bowlMaxY, ay) : 0;
        const bowlMask = inTop * inBot * inSide;

        const normY = bowlMaxY > 4 ? Math.min(1, ay / Math.max(1, bowlMaxY)) : 1;
        const normV = cl01((v - 0.08) / 0.76);
        const domeProfile =
          Math.sqrt(Math.max(0, 1 - 0.82 * normY * normY)) *
          Math.pow(Math.sin(Math.PI * Math.min(1, 0.12 + 0.88 * normV)), 0.55);

        // Project dome outward along plenum normal (capped safely below exterior scuttle/bonnet at z <= 692)
        const maxProj = 74 * bowlMask * domeProfile;
        const drainBoss = (1 - sm(8, 20, ay)) * (1 - sm(0.02, 0.08, Math.abs(v - 0.06))) * 9;
        const proj = maxProj + drainBoss;

        const x = xBase + normX * proj;
        const z = Math.min(690, zBase + normZ * proj);
        const pt = toScene(x, z, y);
        hbPos.push(pt.x, pt.y, pt.z);
      }
    }
    for (let iu = 0; iu < segU; iu++) {
      const sM = -1 + (2 * (iu + 0.5)) / segU;
      for (let iv = 0; iv < segV; iv++) {
        const vM = (iv + 0.5) / segV;
        const yM = sM * evalOuterHalfW(vM);
        // Bottom-centre semicircular water drain cutout notch + small top-left locating hole
        if (Math.hypot(yM, (vM - 0.045) * hbSlantH) < 9.5) continue;
        if (Math.hypot(yM - 236, (vM - 0.93) * hbSlantH) < 5) continue;
        const a = iu * stride + iv;
        const b = a + 1;
        const c = a + stride;
        const d = c + 1;
        hbIdx.push(a, b, d, a, d, c);
      }
    }

    // 90-degree rearward upper spot-weld flange lip along straight windscreen-inlet edge
    const topBase = hbPos.length / 3;
    const lipSegU = 32;
    for (let iu = 0; iu <= lipSegU; iu++) {
      const s = -1 + (2 * iu) / lipSegU;
      const y = s * topHalfW;
      const ay = Math.abs(y);
      const xEdge = xTop - 14 * Math.pow(ay / topHalfW, 1.6);
      const zEdge = zTop + 7 * Math.pow(ay / topHalfW, 1.5);
      const p0 = toScene(xEdge, zEdge, y);
      const p1 = toScene(xEdge - 20, zEdge + 5, y);
      hbPos.push(p0.x, p0.y, p0.z, p1.x, p1.y, p1.z);
    }
    for (let iu = 0; iu < lipSegU; iu++) {
      const a = topBase + iu * 2;
      hbIdx.push(a, a + 1, a + 3, a, a + 3, a + 2);
    }

    const hbGeo = trackGeo(new THREE.BufferGeometry());
    hbGeo.setAttribute('position', new THREE.Float32BufferAttribute(hbPos, 3));
    hbGeo.setIndex(hbIdx);
    hbGeo.computeVertexNormals();
    const matHb = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x5c6572,
        roughness: 0.44,
        metalness: 0.56,
        side: THREE.DoubleSide,
      })
    );
    const hbMesh = new THREE.Mesh(hbGeo, matHb);
    hbMesh.name = 'escort-mk2-heater-bowl-plenum';
    hbMesh.receiveShadow = true;
    hbMesh.castShadow = true;
    group.add(hbMesh);
  }

  // Stamped Escort Mk2 Inner Front Panel - Complete (Magnum 25-19-20-0 / radiator support & lower crossmember)
  // Matched directly to user's front-elevation photo & Ford Section 44-9 front nose datums:
  //   - Top slam panel with raised outer wing tabs (|y| <= 705 mm, z = 586..598 mm, >= 11 mm below bonnet)
  //   - Open 532 x 362 mm central radiator bay with inward twin-hole radiator side flanges
  //   - Central vertical U-channel bonnet-catch upright with square upper stay cutout
  //   - Stepped LH/RH headlamp-backing cheeks with outer slots, lower oval pressings & upper recess
  //   - Slotted lower front crossmember (|y| <= 430 mm = 860 mm Sec 44-9 width) with 4 deck slots,
  //     twin boxed rail/bumper-iron end pockets & 4 vertical lower valance stiffening flutes
  {
    const ipPos: number[] = [];
    const ipIdx: number[] = [];

    const cl01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
    const sm = (e0: number, e1: number, x: number) => {
      const tt = cl01((x - e0) / Math.max(1e-6, e1 - e0));
      return tt * tt * (3 - 2 * tt);
    };

    const appendGrid = (
      segU: number,
      segV: number,
      evalPt: (u: number, v: number) => [number, number, number], // [engX, engZ, engY]
      skipCell?: (uM: number, vM: number) => boolean
    ) => {
      const baseV = ipPos.length / 3;
      const stride = segV + 1;
      for (let iu = 0; iu <= segU; iu++) {
        const u = iu / segU;
        for (let iv = 0; iv <= segV; iv++) {
          const v = iv / segV;
          const [ex, ez, ey] = evalPt(u, v);
          const pt = toScene(ex, ez, ey);
          ipPos.push(pt.x, pt.y, pt.z);
        }
      }
      for (let iu = 0; iu < segU; iu++) {
        const uM = (iu + 0.5) / segU;
        for (let iv = 0; iv < segV; iv++) {
          const vM = (iv + 0.5) / segV;
          if (skipCell && skipCell(uM, vM)) continue;
          const a = baseV + iu * stride + iv;
          const b = a + 1;
          const c = a + stride;
          const d = c + 1;
          ipIdx.push(a, b, d, a, d, c);
        }
      }
    };

    const xMain = 1908; // clears exterior fascia (1966..1974) & aligns with Sec 44-9 nose rails (xFrontPanel=1934)
    const slamHalfW = 705;
    const zSlamCenter = 586;
    const zDeckBot = 198;

    // 1. Top Slam Panel Deck + Raised Outer Wing-Mounting Tabs + Front/Rear Downward Return Flanges
    const evalSlamTopZ = (y: number): number => {
      const ay = Math.abs(y);
      return zSlamCenter + 12 * sm(492, 535, ay); // 586 mm centre -> 598 mm outer wing tabs
    };
    const evalSlamFrontX = (y: number): number => {
      const ay = Math.abs(y);
      // Follows subtle nose sweep so outer wing tabs stay >= 12 mm behind nose corners (1963 mm)
      return 1954 - 12 * Math.pow(ay / slamHalfW, 2);
    };
    const evalSlamRearX = (y: number): number => {
      const ay = Math.abs(y);
      return 1848 + 26 * sm(500, 560, ay); // narrower wing-mounting ears outboard
    };

    // 1a. Horizontal Top Slam Deck (with subtle bonnet-catch recess at centre)
    appendGrid(
      56,
      8,
      (u, v) => {
        const y = (-1 + 2 * u) * slamHalfW;
        const xR = evalSlamRearX(y);
        const xF = evalSlamFrontX(y);
        const x = xR + (xF - xR) * v;
        let z = evalSlamTopZ(y);
        // Shallow pressed stiffening step along mid-chord of slam panel
        const step = sm(0.28, 0.40, v) * (1 - sm(0.75, 0.85, v));
        z -= 4 * step * (1 - sm(465, 505, Math.abs(y)));
        return [x, z, y];
      },
      (uM, vM) => {
        const yM = (-1 + 2 * uM) * slamHalfW;
        // Centre bonnet-catch striker aperture in slam panel top deck
        if (Math.abs(yM) < 28 && vM > 0.35 && vM < 0.72) return true;
        return false;
      }
    );

    // 1b. Front Turned-Down Slam Lip (z = 558..586 mm, with 5 rectangular mounting/buffer slots)
    appendGrid(
      56,
      4,
      (u, v) => {
        const y = (-1 + 2 * u) * 515;
        const x = evalSlamFrontX(y);
        const zTop = evalSlamTopZ(y);
        const z = zTop - 28 * v;
        return [x, z, y];
      },
      (uM, vM) => {
        const yM = (-1 + 2 * uM) * 515;
        if (vM > 0.25 && vM < 0.78) {
          for (const sy of [-435, -148, 0, 148, 435]) {
            if (Math.abs(yM - sy) < 16) return true;
          }
        }
        return false;
      }
    );

    // 1c. Rear Downward Stiffening Return Lip along engine-bay edge of slam panel
    appendGrid(36, 2, (u, v) => {
      const y = (-1 + 2 * u) * 505;
      const x = evalSlamRearX(y);
      const z = evalSlamTopZ(y) - 18 * v;
      return [x, z, y];
    });

    // 2. Left (+Y) & Right (-Y) Stepped Headlamp-Backing Side Cheeks + Inward Radiator Mounting Flanges
    const evalCheekOuterAbsY = (z: number): number => {
      // Exact stepped silhouette: 495 mm upper cheek -> diagonal sweep (z=275..365) -> 425 mm lower leg
      return 425 + 70 * sm(275, 365, z);
    };

    for (const sign of [-1, 1] as const) {
      // 2a. Main Side Cheek Web (|y| from 296 mm inner edge to evalCheekOuterAbsY(z), z = 198..586 mm)
      appendGrid(
        18,
        32,
        (u, v) => {
          const z = zDeckBot + (zSlamCenter - zDeckBot) * v;
          const outAbsY = evalCheekOuterAbsY(z);
          const absY = 296 + (outAbsY - 296) * u;
          const y = sign * absY;
          let x = xMain;

          // Subtle rearward flange curl along outer edge
          x -= 12 * sm(0.88, 1.0, u);
          // Pressed vertical oval stiffening embossment on lower cheek (|y| ~ 360, z ~ 260)
          const ovR = Math.hypot((absY - 360) / 34, (z - 262) / 56);
          x += 11 * (1 - sm(0.55, 1.0, ovR));
          // Stepped horizontal knee crease above lower oval embossment (z ~ 345)
          const knee = 1 - sm(0.0, 22, Math.abs(z - 348));
          x += 7 * knee * sm(0.15, 0.35, u) * (1 - sm(0.75, 0.92, u));
          // Upper rectangular stamped recess on car-right (-Y, photo-left in user image)
          if (sign === -1) {
            const rY = 1 - sm(0.72, 1.0, Math.abs(absY - 385) / 48);
            const rZ = 1 - sm(0.72, 1.0, Math.abs(z - 472) / 34);
            x -= 12 * rY * rZ;
          } else {
            // Subtle flat plate pad on car-left (+Y, photo-right)
            const pY = 1 - sm(0.78, 1.0, Math.abs(absY - 388) / 50);
            const pZ = 1 - sm(0.78, 1.0, Math.abs(z - 472) / 38);
            x += 5 * pY * pZ;
          }
          return [x, z, y];
        },
        (uM, vM) => {
          const zM = zDeckBot + (zSlamCenter - zDeckBot) * vM;
          const absYM = 296 + (evalCheekOuterAbsY(zM) - 296) * uM;
          // Vertical rectangular outer headlamp/loom slot near outer edge
          if (absYM > 452 && absYM < 474 && zM > 438 && zM < 482) return true;
          // Small central fastener hole inside car-right upper recess
          if (sign === -1 && Math.hypot(absYM - 385, zM - 472) < 8) return true;
          return false;
        }
      );

      // 2b. Fore-aft Side Return Step bridging Side Cheek (xMain) back to Radiator Mounting Flange (xMain - 24)
      appendGrid(4, 24, (u, v) => {
        const z = zDeckBot + (562 - zDeckBot) * v;
        const x = xMain - 24 * u;
        return [x, z, sign * 296];
      });

      // 2c. Inward Vertical Radiator Mounting Flange (|y| = 266..296 mm, z = 198..562 mm, 4 mounting holes)
      appendGrid(
        6,
        32,
        (u, v) => {
          const z = zDeckBot + (562 - zDeckBot) * v;
          const absY = 266 + 30 * u;
          return [xMain - 24, z, sign * absY];
        },
        (uM, vM) => {
          const zM = zDeckBot + (562 - zDeckBot) * vM;
          const absYM = 266 + 30 * uM;
          if (absYM > 272 && absYM < 290) {
            for (const hz of [234, 256, 488, 512]) {
              if (Math.abs(zM - hz) < 8) return true;
            }
          }
          return false;
        }
      );
    }

    // 3. Central Vertical Bonnet-Catch Support Post / Grille Stay (y in [-24, +24], z = 198..574 mm)
    appendGrid(
      10,
      28,
      (u, v) => {
        const s = -1 + 2 * u;
        const z = zDeckBot + (574 - zDeckBot) * v;
        // Flared upper catch head above z = 505 mm
        const halfW = 19 + 8 * sm(500, 565, z);
        const y = s * halfW;
        // Stamped U-channel profile standing proud forward (+22 mm)
        const channel = Math.cos(s * Math.PI * 0.5);
        const x = xMain - 2 + 22 * Math.pow(Math.max(0, channel), 0.65);
        return [x, z, y];
      },
      (uM, vM) => {
        const sM = -1 + 2 * uM;
        const zM = zDeckBot + (574 - zDeckBot) * vM;
        // Pierced square upper bonnet-catch / grille-stay hole
        if (Math.abs(sM) < 0.48 && zM > 516 && zM < 540) return true;
        return false;
      }
    );

    // 4. Slotted Lower Front Crossmember & Fluted Valance Support (|y| <= 430 mm = 860 mm Sec 44-9 width)
    const xmHalfW = 430;
    const xXmFront = 1926; // clears Mk2 exterior fascia (1940 @ z=150, 1963 @ z=220) cleanly!
    const xXmRear = 1860;

    // 4a. Horizontal Top Deck of Lower Crossmember (z = 198 mm, 4 rectangular drainage/mounting slots)
    appendGrid(
      48,
      6,
      (u, v) => {
        const y = (-1 + 2 * u) * xmHalfW;
        const x = xXmRear + (xXmFront - xXmRear) * v;
        // Slight raised front lip flange along leading edge
        const z = zDeckBot + 4 * sm(0.84, 1.0, v);
        return [x, z, y];
      },
      (uM, vM) => {
        const yM = (-1 + 2 * uM) * xmHalfW;
        if (vM > 0.25 && vM < 0.72) {
          for (const sy of [-218, -76, 76, 218]) {
            if (Math.abs(yM - sy) < 17) return true;
          }
        }
        return false;
      }
    );

    // 4b. Front Face of Lower Crossmember Box (z = 148..198 mm) with Twin Boxed End Pockets + Fastener Holes
    appendGrid(
      48,
      8,
      (u, v) => {
        const y = (-1 + 2 * u) * xmHalfW;
        const ay = Math.abs(y);
        const z = 148 + (zDeckBot - 148) * v;
        // Twin boxed chassis-rail / bumper-iron end pockets stand proud at |y| in 295..426 mm
        const endBox = sm(285, 305, ay) * (1 - sm(418, 430, ay));
        const x = xXmFront - 16 * (1 - endBox) - 4 * (1 - v);
        return [x, z, y];
      },
      (uM, vM) => {
        const yM = (-1 + 2 * uM) * xmHalfW;
        const zM = 148 + (zDeckBot - 148) * vM;
        // Mounting bolt holes centred inside LH & RH boxed rail end pockets (aligned to Sec 44-9 ±332 mm)
        if (Math.hypot(Math.abs(yM) - 348, zM - 172) < 9) return true;
        return false;
      }
    );

    // 4c. Sculpted Recessed Lower Valance Support Apron (z = 112..152 mm) with 4 Vertical Stiffening Flutes
    appendGrid(52, 8, (u, v) => {
      const y = (-1 + 2 * u) * (xmHalfW - 4);
      const ay = Math.abs(y);
      const z = 112 + (152 - 112) * v;
      // Gently tucks rearward along bottom edge so it stays >= 18 mm clear inside exterior valance (1912 @ z=100)
      let x = 1890 + 18 * v;
      // 4 bold vertical pressed flutes/ribs across central lower apron (matching photo!)
      for (const fy of [-190, -64, 64, 190]) {
        const flute = 1 - sm(12, 34, Math.abs(y - fy));
        x += 12 * flute * sm(0.08, 0.25, v) * (1 - sm(0.82, 0.98, v));
      }
      // Taper flutes cleanly into outer rail end-boxes
      if (ay > 280) {
        x += 8 * sm(280, 320, ay);
      }
      return [x, z, y];
    });

    // 4d. Underside Return Flange of Lower Crossmember (z = 112 mm, x = 1860..1890 mm)
    appendGrid(32, 3, (u, v) => {
      const y = (-1 + 2 * u) * (xmHalfW - 4);
      const x = xXmRear + (1890 - xXmRear) * v;
      return [x, 112, y];
    });

    // 4e. Rear Vertical Closing Web of Lower Crossmember Box (x = 1860 mm, z = 112..198 mm)
    appendGrid(32, 4, (u, v) => {
      const y = (-1 + 2 * u) * xmHalfW;
      const z = 112 + (zDeckBot - 112) * v;
      return [xXmRear, z, y];
    });

    const ipGeo = trackGeo(new THREE.BufferGeometry());
    ipGeo.setAttribute('position', new THREE.Float32BufferAttribute(ipPos, 3));
    ipGeo.setIndex(ipIdx);
    ipGeo.computeVertexNormals();
    const matIp = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x6f7885,
        roughness: 0.44,
        metalness: 0.56,
        side: THREE.DoubleSide,
      })
    );
    const ipMesh = new THREE.Mesh(ipGeo, matIp);
    ipMesh.name = 'escort-mk2-inner-front-panel';
    ipMesh.receiveShadow = true;
    ipMesh.castShadow = true;
    group.add(ipMesh);
  }

  // Stamped Escort Mk2 Front Inner Wings — L/H (+Y) & Mirrored R/H (-Y)
  // Matched directly to user's Mk2 Inner Wing photos (Large Hole To 1977 & Small Hole 1977+) & Ford Section 44-9 Section A-A:
  //   - Exact Mk2 strut-top centreline: x = frontAxleX (1,400 mm), |y| = 455.0 mm (910.0 mm span), z = 565.80 mm (53.35 Datum O + 512.45)
  //   - Identical Mk2 flitch stamping across both specs: sculpted elliptical strut dome + concave dish, stepped bonnet drip rail,
  //     two-tier deep forward engine-bay pocket (upper bay + horizontal ledge + deeper lower bay + front vertical flute + grommet holes),
  //     rear/mid vertical & lower-rear horizontal stiffening flutes, rear heel sweep, bottom chassis-rail weld flange (|y|=356, z=142),
  //     and stepped protruding lower front headlamp/valance apron mating flush onto escort-mk2-inner-front-panel
  //   - ONLY difference between pre-77 & 77+ variants: suspension strut top mounting hole & 3-stud PCD in the top face:
  //     'large-pre77' = Ø108 mm (r=54) hole + Ø146 mm (r=73) PCD | 'small-post77' = Ø85 mm (r=42.5) hole + Ø118 mm (r=59) PCD
  const mk2StrutHoleR = innerWingHoleSpec === 'small-post77' ? 42.5 : 54.0;
  const mk2StrutStudPcdR = innerWingHoleSpec === 'small-post77' ? 59.0 : 73.0;
  for (const sign of [1, -1] as const) {
    const iwPos: number[] = [];
    const iwIdx: number[] = [];

    const cl01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
    const sm = (e0: number, e1: number, x: number) => {
      const tt = cl01((x - e0) / Math.max(1e-6, e1 - e0));
      return tt * tt * (3 - 2 * tt);
    };

    const appendGrid = (
      segU: number,
      segV: number,
      evalPt: (u: number, v: number) => [number, number, number],
      skipCell?: (uM: number, vM: number) => boolean
    ) => {
      const baseV = iwPos.length / 3;
      const stride = segV + 1;
      for (let iu = 0; iu <= segU; iu++) {
        const u = iu / segU;
        for (let iv = 0; iv <= segV; iv++) {
          const v = iv / segV;
          const [ex, ez, ey] = evalPt(u, v);
          const pt = toScene(ex, ez, ey);
          iwPos.push(pt.x, pt.y, pt.z);
        }
      }
      for (let iu = 0; iu < segU; iu++) {
        const uM = (iu + 0.5) / segU;
        for (let iv = 0; iv < segV; iv++) {
          const vM = (iv + 0.5) / segV;
          if (skipCell && skipCell(uM, vM)) continue;
          const a = baseV + iu * stride + iv;
          const b = a + 1;
          const c = a + stride;
          const d = c + 1;
          iwIdx.push(a, b, d, a, d, c);
        }
      }
    };

    const xRearBase = 1044; // mates flush into Mk2 bulkhead outer cheek (x=1,038..1,050)
    const xFrontBase = 1924; // lower protruding nose apron lands into Mk2 inner front panel (x=1,848..1,954)
    const xFrontUpper = 1882; // upper front cheek edge behind headlamp bowl cutout
    const xStrut = frontAxleX; // 1,400.0 mm exact
    const yStrutAbs = 455.0; // exact Ford Sec 44-9 Section A-A (910.0 mm / 2)

    // Top inner shoulder Z: sits cleanly at Ford Sec A-A 565.8 mm over strut dome, stepping down ahead of dome (Mk2 profile)
    const evalShoulderZ = (x: number): number => {
      const t = cl01((x - xRearBase) / (xFrontUpper - xRearBase));
      const mk2Step = 14 * sm(1515, 1605, x);
      return 578 - 20 * t - mk2Step;
    };
    // Outer wing-mounting rail Z (safely >= 24 mm clear under Mk2 bonnet & outer wing top!)
    const evalWingRailZ = (x: number): number => {
      const t = cl01((x - xRearBase) / (xFrontUpper - xRearBase));
      const dripStep = 12 * sm(1505, 1595, x);
      return 634 - 50 * Math.pow(t, 1.08) - dripStep;
    };
    // Outer wing rail |Y| safely inboard of 782 mm outer wing skin, meeting inner front panel ±705 mm wings
    const evalWingRailAbsY = (x: number): number => {
      const t = cl01((x - xRearBase) / (xFrontUpper - xRearBase));
      return 694 - 22 * Math.pow(t, 1.3);
    };
    // Bottom edge Z contour mating directly onto Mk2 front chassis leg (zTop=142) + rear heel drop + front notch/apron
    const evalBotZ = (x: number): number => {
      const rearDrop = -18 * (1 - sm(994, 1110, x));
      const bellyBulge = -7 * sm(1640, 1700, x) * (1 - sm(1770, 1825, x));
      const frontNotch = -14 * sm(1830, 1852, x) * (1 - sm(1862, 1888, x));
      const frontSweep = 34 * sm(1865, xFrontBase, x);
      return 142 + rearDrop + bellyBulge + frontNotch + frontSweep;
    };

    // 1. Main Engine-Bay Flitch Wall (vertical stamped web from chassis rail up to strut shoulder)
    appendGrid(
      60,
      36,
      (u, v) => {
        // Rear heel sweeps back below v=0.35 (x -> 994); front edge steps forward below v=0.45 into protruding headlamp apron
        const xR = xRearBase - 50 * Math.pow(1 - sm(0.0, 0.36, v), 1.35);
        const xF = xFrontBase - (xFrontBase - xFrontUpper) * sm(0.38, 0.45, v);
        const x = xR + (xF - xR) * u;
        const zBot = evalBotZ(x);
        const zTop = evalShoulderZ(x);
        const z = zBot + (zTop - zBot) * v;

        // Base lateral |Y|: sits flush on chassis leg outboard face (356 mm) sweeping to 388 mm at upper shoulder
        let absY = 356 + 32 * sm(0.05, 0.90, v);

        // Raised sculpted elliptical strut-top dome lip + concave wheelhouse dish below strut dome (x=1,235..1,525)
        const domeRimX = sm(1235, 1275, x) * (1 - sm(1495, 1535, x));
        const domeLip = domeRimX * sm(0.78, 0.88, v);
        absY -= 11 * domeLip;
        const dishR = Math.hypot((x - 1390) / 128, (z - 452) / 92);
        absY += 14 * (1 - sm(0.28, 1.0, dishR));

        // Signature Mk2 Two-Tier Deep Forward Engine-Bay Recessed Pocket (x = 1,535..1,838 mm)
        // Diagonal rear pocket wall slopes slightly forward toward bottom just like both photos
        const xPocketRear = 1522 + 34 * (1 - v);
        const inPocketX = sm(xPocketRear - 10, xPocketRear + 28, x) * (1 - sm(1820, 1848, x));
        // Upper forward recessed bay (z = 388..542 mm)
        const upperPocket = inPocketX * sm(382, 405, z) * (1 - sm(536, 558, z));
        // Lower forward deeper recessed bay (z = 192..372 mm) separated by sharp horizontal shelf crease
        const lowerPocket = inPocketX * sm(184, 206, z) * (1 - sm(364, 384, z));
        absY += 22 * upperPocket + 26 * lowerPocket;

        // Crisp vertical pressed stiffening flute inside lower-front pocket (x = 1,800 mm, z = 232..338 mm)
        const frontFlute =
          (1 - sm(6, 14, Math.abs(x - 1800))) * sm(224, 238, z) * (1 - sm(330, 344, z));
        absY -= 7 * frontFlute;

        // Rear bulkhead-edge vertical stiffening flute (x = 1,098 mm, z = 408..490 mm) + T-tab
        const rearFlute =
          (1 - sm(7, 15, Math.abs(x - 1098))) * sm(400, 414, z) * (1 - sm(484, 498, z));
        absY -= 8 * rearFlute;

        // Mid-rear vertical stiffening flute below strut dome (x = 1,386 mm, z = 290..395 mm)
        const midFlute =
          (1 - sm(7, 15, Math.abs(x - 1386))) * sm(282, 296, z) * (1 - sm(388, 402, z));
        absY -= 7 * midFlute;

        // Lower-rear horizontal stiffening flute (x = 1,185..1,285 mm, z = 226 mm)
        const horizFlute =
          sm(1175, 1192, x) * (1 - sm(1278, 1295, x)) * (1 - sm(7, 15, Math.abs(z - 226)));
        absY -= 6 * horizFlute;

        // Top-front raised embossed bonnet-stay bump stop near upper-right corner (x = 1,852, z = 528)
        const stopR = Math.hypot((x - 1852) / 16, (z - 528) / 22);
        absY -= 11 * (1 - sm(0.35, 1.0, stopR));

        // Front cheek smooth turn outward toward Mk2 inner front panel side edge
        absY += 16 * sm(1845, xFrontBase, x);

        return [x, z, sign * absY];
      },
      (uM, vM) => {
        const xR = xRearBase - 50 * Math.pow(1 - sm(0.0, 0.36, vM), 1.35);
        const xF = xFrontBase - (xFrontBase - xFrontUpper) * sm(0.38, 0.45, vM);
        const xM = xR + (xF - xR) * uM;
        const zBot = evalBotZ(xM);
        const zTop = evalShoulderZ(xM);
        const zM = zBot + (zTop - zBot) * vM;
        // Large circular grommet/wiring hole in lower-front pocket + vertical twin holes & corner hole
        if (Math.hypot(xM - 1718, zM - 328) < 16.5) return true;
        if (Math.hypot(xM - 1718, zM - 280) < 6) return true;
        if (Math.hypot(xM - 1718, zM - 212) < 6.5) return true;
        if (Math.hypot(xM - 1818, zM - 224) < 6.5) return true;
        // Small alignment hole just beneath strut dome rim & mid-lower rear hole
        if (Math.hypot(xM - 1388, zM - 488) < 5.5) return true;
        if (Math.hypot(xM - 1465, zM - 196) < 5.5) return true;
        // Lower-front 3-hole cluster along bottom chassis-rail apron (bottom-right of both photos)
        if (Math.hypot(xM - 1718, zM - 148) < 11) return true;
        if (Math.hypot(xM - 1758, zM - 166) < 7.5) return true;
        if (Math.hypot(xM - 1832, zM - 178) < 11.5) return true;
        return false;
      }
    );

    // 2. Horizontal Strut-Top Deck & Upper Inner Wing Shelf (|y| = 388 -> wingRailAbsY ~ 672..694 mm)
    //    Carries the Mk2 Large-Hole (-77, Ø108 mm) or Small-Hole (77+, Ø85 mm) strut-top aperture + 3 stud holes
    appendGrid(
      56,
      18,
      (u, v) => {
        const x = xRearBase + (xFrontUpper - xRearBase) * u;
        const yIn = 388 + 16 * sm(1845, xFrontUpper, x);
        const yOut = evalWingRailAbsY(x);
        const absY = yIn + (yOut - yIn) * v;
        const zIn = evalShoulderZ(x);
        const zOut = evalWingRailZ(x);
        let z = zIn + (zOut - zIn) * v;

        // Raised sculpted elliptical Mk2 strut-top dome plateau centred at (x=1,400, |y|=455, z=565.80)
        const domeDist = Math.hypot((x - xStrut) / 140, (absY - yStrutAbs) / 122);
        const domeLift = 1 - sm(0.68, 1.0, domeDist);
        z = z * (1 - 0.65 * domeLift) + 565.8 * (0.65 * domeLift) + 8 * domeLift;

        return [x, z, sign * absY];
      },
      (uM, vM) => {
        const xM = xRearBase + (xFrontUpper - xRearBase) * uM;
        const yIn = 388 + 16 * sm(1845, xFrontUpper, xM);
        const yOut = evalWingRailAbsY(xM);
        const absYM = yIn + (yOut - yIn) * vM;
        // Central MacPherson strut-top aperture (Large Hole To 1977: Ø108 mm | Small Hole 1977+: Ø85 mm)
        if (Math.hypot(xM - xStrut, absYM - yStrutAbs) < mk2StrutHoleR) return true;
        // 3 MacPherson strut-top mounting stud holes (120 deg pattern on Ø146 mm or Ø118 mm PCD)
        for (const angDeg of [90, 210, 330]) {
          const rad = (angDeg * Math.PI) / 180;
          const hx = xStrut + Math.cos(rad) * mk2StrutStudPcdR;
          const hy = yStrutAbs + Math.sin(rad) * mk2StrutStudPcdR;
          if (Math.hypot(xM - hx, absYM - hy) < 7) return true;
        }
        return false;
      }
    );

    // 3. Upturned Outer Wing-Mounting Flange & Stepped Bonnet Drip-Channel Rail along top edge
    appendGrid(44, 4, (u, v) => {
      const x = xRearBase + (xFrontUpper - 8 - xRearBase) * u;
      const yOut = evalWingRailAbsY(x);
      const zOut = evalWingRailZ(x);
      const lipZ = zOut + 14 * Math.min(1, v * 2);
      const lipY = yOut + 16 * Math.max(0, v * 2 - 1);
      return [x, lipZ, sign * lipY];
    });

    // 4. Lower Chassis-Rail Mounting Flange Lip along bottom edge (inward 20 mm weld lip over chassis leg)
    appendGrid(36, 2, (u, v) => {
      const x = xRearBase - 22 + (xFrontBase - 18 - (xRearBase - 22)) * u;
      const zBot = evalBotZ(x);
      const absY = 356 - 20 * v;
      return [x, zBot, sign * absY];
    });

    const iwGeo = trackGeo(new THREE.BufferGeometry());
    iwGeo.setAttribute('position', new THREE.Float32BufferAttribute(iwPos, 3));
    iwGeo.setIndex(iwIdx);
    iwGeo.computeVertexNormals();
    const matIw = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x767f8c,
        roughness: 0.45,
        metalness: 0.55,
        side: THREE.DoubleSide,
      })
    );
    const iwMesh = new THREE.Mesh(iwGeo, matIw);
    iwMesh.name = `escort-mk2-front-inner-wing-${sign === 1 ? 'left' : 'right'}`;
    iwMesh.receiveShadow = true;
    iwMesh.castShadow = true;
    group.add(iwMesh);
  }

  // Stamped Escort Mk2 Front Inner Wing Mounting Rails — L/H (+Y) & Mirrored R/H (-Y) (Magnum 25-19-41-1/2)
  // Matched directly to user's front inner wing mounting rail photo:
  //   - Full-length stepped Z-channel bonnet drip gutter & outer front-wing weld rail (x = 1,012..1,924 mm, 912 mm long)
  //   - Bridges flush from rear A-post / upper bulkhead corner (twisted upturned triangular cowl tab at x=1,012..1,046)
  //     along top outboard flange of front inner wing forward to chamfered front nose tab landing on bonnet slam panel wing ear (x=1,924)
  //   - Includes the characteristic vertical relief notch / step cutout ~30% forward of the rear A-post end (x ~ 1,286 mm),
  //     deeper forward outer stiffening flange with twin contour joggles ahead of the strut tower, and 7 outer-wing mounting holes
  for (const sign of [1, -1] as const) {
    const wrPos: number[] = [];
    const wrIdx: number[] = [];

    const cl01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
    const sm = (e0: number, e1: number, x: number) => {
      const tt = cl01((x - e0) / Math.max(1e-6, e1 - e0));
      return tt * tt * (3 - 2 * tt);
    };

    const appendGrid = (
      segU: number,
      segV: number,
      evalPt: (u: number, v: number) => [number, number, number],
      skipCell?: (uM: number, vM: number) => boolean
    ) => {
      const baseV = wrPos.length / 3;
      const stride = segV + 1;
      for (let iu = 0; iu <= segU; iu++) {
        const u = iu / segU;
        for (let iv = 0; iv <= segV; iv++) {
          const v = iv / segV;
          const [ex, ez, ey] = evalPt(u, v);
          const pt = toScene(ex, ez, ey);
          wrPos.push(pt.x, pt.y, pt.z);
        }
      }
      for (let iu = 0; iu < segU; iu++) {
        const uM = (iu + 0.5) / segU;
        for (let iv = 0; iv < segV; iv++) {
          const vM = (iv + 0.5) / segV;
          if (skipCell && skipCell(uM, vM)) continue;
          const a = baseV + iu * stride + iv;
          const b = a + 1;
          const c = a + stride;
          const d = c + 1;
          wrIdx.push(a, b, d, a, d, c);
        }
      }
    };

    const xRear = 1012; // A-post / upper bulkhead cowl corner tab
    const xFront = 1924; // lands flush onto bonnet slam panel outer wing ear (x=1,874..1,942)
    const xNotch = 1286; // characteristic relief notch ~30% forward of rear A-post end

    // Base drip-trough Z follows top of Mk2 inner wing lip (+2 mm nesting clearance) & blends onto slam panel wing ear (z=598)
    const evalRailZ = (x: number): number => {
      const tIw = cl01((x - 1044) / (1882 - 1044));
      const iwZ = 634 - 50 * Math.pow(tIw, 1.08) - 12 * sm(1505, 1595, x) + 16;
      const frontBlend = sm(1820, xFront, x);
      const rearLift = 6 * (1 - sm(xRear, 1060, x));
      return iwZ * (1 - frontBlend) + 599 * frontBlend + rearLift;
    };
    // Lateral |Y| tracks top outboard edge of inner wing (694 -> 672 mm), safely inboard of 782..798 mm painted outer wing skin
    const evalRailAbsY = (x: number): number => {
      const tIw = cl01((x - 1044) / (1882 - 1044));
      return 694 - 22 * Math.pow(tIw, 1.3);
    };

    // 1. Continuous Stamped 5-Segment Z-Channel Wing Mounting Rail Profile (segU=84 along X, segV=10 across profile)
    //    v in [0.0..0.2]: inboard vertical weld-down lip (-15 mm down inner wing wall)
    //    v in [0.2..0.4]: recessed horizontal bonnet drip-gutter trough (16 mm wide)
    //    v in [0.4..0.6]: stepped riser wall (+10 mm up to outer wing mounting land)
    //    v in [0.6..0.8]: flat outboard outer-wing mounting land (24 mm wide, with 7 fastener holes)
    //    v in [0.8..1.0]: outer turned-down stiffening flange (deeper forward section w/ twin joggles & rear relief notch)
    appendGrid(
      84,
      10,
      (u, v) => {
        const x = xRear + (xFront - xRear) * u;
        const z0 = evalRailZ(x);
        const y0 = evalRailAbsY(x);

        // Front nose tip chamfer (last 28 mm tapers inward & slightly downward onto slam panel ear)
        const noseTaper = sm(xFront - 28, xFront, x);
        // Rear section aft of relief notch is slightly narrower & flatter on outer drop lip
        const isFwdOfNotch = sm(xNotch - 6, xNotch + 10, x);
        // Forward ~42% deeper outer flange bulge + twin subtle contour joggles (visible on left half of photo)
        const fwdBulge = 7 * sm(1490, 1575, x) * (1 - 0.55 * noseTaper);
        const joggle1 = 3.5 * Math.exp(-Math.pow((x - 1605) / 22, 2));
        const joggle2 = 3.5 * Math.exp(-Math.pow((x - 1785) / 24, 2));
        const outerDropH = 12 + 8 * isFwdOfNotch + fwdBulge + joggle1 + joggle2;

        // Rear A-post cowl corner twisted/upturned triangular weld tab (last 34 mm at rear)
        const cowlTab = 1 - sm(xRear, xRear + 34, x);

        let dY = 0;
        let dZ = 0;
        if (v <= 0.2) {
          const s = v / 0.2; // 0 = bottom of inboard weld lip, 1 = inner gutter floor
          dY = -4;
          dZ = -15 * (1 - s);
        } else if (v <= 0.4) {
          const s = (v - 0.2) / 0.2; // horizontal bonnet drip gutter trough
          dY = -4 + 16 * s;
          dZ = 0;
        } else if (v <= 0.6) {
          const s = (v - 0.4) / 0.2; // stepped riser wall up to wing land
          dY = 12 + 3 * s;
          dZ = (10 - 2 * noseTaper) * s;
        } else if (v <= 0.8) {
          const s = (v - 0.6) / 0.2; // flat outboard outer-wing mounting land
          const landW = (24 - 4 * (1 - isFwdOfNotch)) * (1 - 0.35 * noseTaper);
          dY = 15 + landW * s;
          dZ = (10 - 2 * noseTaper) + 12 * cowlTab * s;
        } else {
          const s = (v - 0.8) / 0.2; // outer turned-down stiffening flange
          const landW = (24 - 4 * (1 - isFwdOfNotch)) * (1 - 0.35 * noseTaper);
          dY = 15 + landW + 2 * s;
          dZ = (10 - 2 * noseTaper) + 12 * cowlTab - outerDropH * s * (1 - 0.85 * cowlTab);
        }

        // Front nose tip angled chamfer on outer edge (matching left tip of photo)
        const xFinal = x - (v > 0.6 ? 14 * noseTaper * ((v - 0.6) / 0.4) : 0);
        return [xFinal, z0 + dZ, sign * (y0 + dY)];
      },
      (uM, vM) => {
        const xM = xRear + (xFront - xRear) * uM;
        // Characteristic vertical relief notch cutting across outer lip & outer land edge (~x = 1,286 mm)
        if (Math.abs(xM - xNotch) < 7 && vM > 0.66) return true;
        // 7 outer-wing mounting bolt / spot-weld apertures along flat mounting land
        if (vM > 0.64 && vM < 0.77) {
          for (const hx of [1090, 1210, 1365, 1500, 1635, 1765, 1875]) {
            if (Math.abs(xM - hx) < 5.5) return true;
          }
        }
        return false;
      }
    );

    const wrGeo = trackGeo(new THREE.BufferGeometry());
    wrGeo.setAttribute('position', new THREE.Float32BufferAttribute(wrPos, 3));
    wrGeo.setIndex(wrIdx);
    wrGeo.computeVertexNormals();
    const matWr = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x5c6673,
        roughness: 0.44,
        metalness: 0.58,
        side: THREE.DoubleSide,
      })
    );
    const wrMesh = new THREE.Mesh(wrGeo, matWr);
    wrMesh.name = `escort-mk2-wing-mounting-rail-${sign === 1 ? 'left' : 'right'}`;
    wrMesh.receiveShadow = true;
    wrMesh.castShadow = true;
    group.add(wrMesh);
  }

  // Stamped Escort Mk2 Front Chassis Legs — L/H (+Y) & Mirrored R/H (-Y) (Magnum 25-19-81-3/4)
  // Matched directly to user's front chassis leg photo & Ford Section 44-9 datums:
  //   - Engine-facing INBOARD side (|y| = 307.7 mm exact Ford Sec 44-9) = CLOSED continuous vertical web (top photo: LH)
  //   - Inner-wing-facing OUTBOARD side (|y| = 355.7 mm, 48 mm box, CL = 331.7 mm) = OPEN U-channel along engine bay
  //     welding directly onto front inner wing flitch, closed by rear trapezoidal toeboard knee gusset & boxed front nose (bottom photo: RH)
  //   - Exact Ford Sec 44-9 heights: zBot = 0 mm under floorpan -> 53.35 mm Datum O-O at crossmember -> 110.50 mm Datum X-X CL @ x=1,739 mm
  //   - Twin welded engine crossmember captive-nut cages + square nuts seated inside bottom wall (zBot) at |y|=327.2 mm (654.4 mm bolt CL), x = 1,408.8 ± 48 mm
  for (const sign of [1, -1] as const) {
    const clPos: number[] = [];
    const clIdx: number[] = [];

    const cl01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
    const sm = (e0: number, e1: number, x: number) => {
      const tt = cl01((x - e0) / Math.max(1e-6, e1 - e0));
      return tt * tt * (3 - 2 * tt);
    };

    const appendGrid = (
      segU: number,
      segV: number,
      evalPt: (u: number, v: number) => [number, number, number],
      skipCell?: (uM: number, vM: number) => boolean
    ) => {
      const baseV = clPos.length / 3;
      const stride = segV + 1;
      for (let iu = 0; iu <= segU; iu++) {
        const u = iu / segU;
        for (let iv = 0; iv <= segV; iv++) {
          const v = iv / segV;
          const [ex, ez, ey] = evalPt(u, v);
          const pt = toScene(ex, ez, ey);
          clPos.push(pt.x, pt.y, pt.z);
        }
      }
      for (let iu = 0; iu < segU; iu++) {
        const uM = (iu + 0.5) / segU;
        for (let iv = 0; iv < segV; iv++) {
          const vM = (iv + 0.5) / segV;
          if (skipCell && skipCell(uM, vM)) continue;
          const a = baseV + iu * stride + iv;
          const b = a + 1;
          const c = a + stride;
          const d = c + 1;
          clIdx.push(a, b, d, a, d, c);
        }
      }
    };

    const appendBox = (
      x0: number,
      x1: number,
      z0: number,
      z1: number,
      yAbs0: number,
      yAbs1: number
    ) => {
      const y0 = sign * yAbs0;
      const y1 = sign * yAbs1;
      const corners: [number, number, number][] = [
        [x0, z0, y0],
        [x1, z0, y0],
        [x1, z1, y0],
        [x0, z1, y0],
        [x0, z0, y1],
        [x1, z0, y1],
        [x1, z1, y1],
        [x0, z1, y1],
      ];
      const baseV = clPos.length / 3;
      for (const [cx, cz, cy] of corners) {
        const pt = toScene(cx, cz, cy);
        clPos.push(pt.x, pt.y, pt.z);
      }
      const faces = [
        [0, 1, 2, 3],
        [5, 4, 7, 6],
        [4, 5, 1, 0],
        [3, 2, 6, 7],
        [4, 0, 3, 7],
        [1, 5, 6, 2],
      ];
      for (const [a, b, c, d] of faces) {
        clIdx.push(baseV + a, baseV + b, baseV + c, baseV + a, baseV + c, baseV + d);
      }
    };

    const xRear = 760;
    const xFront = 1924; // lands cleanly inside Mk2 inner front panel lower crossmember (x=1,860..1,926)
    const xCrossmember = frontAxleX + 8.8; // 1,408.8 mm exact Ford Sec 44-9 crossmember datum O
    const yInboard = 307.7; // exact Ford Sec 44-9 engine-facing closed web (615.4 mm clear inner span)
    const yOutboard = 355.7; // inner-wing-facing open channel face (48 mm box, CL = 331.7 mm)
    const yBoltCL = 327.2; // exact Ford Sec 44-9 crossmember bolt CL (654.4 mm centre-to-centre)

    // True upright vertical profile (note: photo rests upside-down on its flat top edge!):
    //   - Rear tail: zBot = 0.0 mm, zTop = 42.0 mm
    //   - Straight engine-bay beam: zBot = 53.35 mm (exact Ford Datum O-O), zTop = 142.0 mm
    //   - Front tapered nose (x=1,670..1,924): rises cleanly so at x=1,739 mm (339 mm Sec 44-9 ref) CL ≈ 110.5 mm (Datum X-X!)
    const evalRailZ = (x: number): { zBot: number; zTop: number } => {
      const kick = sm(945, 1150, x);
      const noseRise = sm(1660, xFront, x);
      const zBot = 0 + 53.35 * kick + 40.65 * noseRise;
      const zTop = 42 + 100 * kick + 10 * noseRise;
      return { zBot, zTop };
    };

    const isSideHole = (x: number, z: number, zBot: number, zTop: number, isOutboard: boolean): boolean => {
      const h = Math.max(1e-3, zTop - zBot);
      if (Math.hypot(x - 890, z - (zBot + h * 0.54)) < 11.5) return true;
      if (!isOutboard && Math.hypot(x - xCrossmember, z - (zBot + h * 0.34)) < 14) return true;
      if (!isOutboard) {
        if (Math.hypot(x - 1552, z - (zBot + h * 0.34)) < 5) return true;
        if (Math.hypot(x - 1574, z - (zBot + h * 0.58)) < 5) return true;
      }
      // Ford Sec 44-9 339 mm front alignment reference (x = 1,739 mm) + nose bumper-iron bolt holes
      if (Math.hypot(x - 1739, z - (zBot + h * 0.28)) < 6) return true;
      if (Math.hypot(x - 1796, z - (zBot + h * 0.50)) < 13) return true;
      if (Math.hypot(x - 1884, z - (zBot + h * 0.66)) < 6.5) return true;
      return false;
    };

    // 1. Continuous Closed INBOARD (Engine-Facing) Side Web (|y| = 307.7 mm, top photo: LH rail)
    appendGrid(
      76,
      10,
      (u, v) => {
        const x = xRear + (xFront - xRear) * u;
        const { zBot, zTop } = evalRailZ(x);
        const z = zBot + (zTop - zBot) * v;
        return [x, z, sign * yInboard];
      },
      (uM, vM) => {
        const xM = xRear + (xFront - xRear) * uM;
        const { zBot, zTop } = evalRailZ(xM);
        const zM = zBot + (zTop - zBot) * vM;
        return isSideHole(xM, zM, zBot, zTop, false);
      }
    );

    // 2. Top Wall (zTop) + Upturned Outboard Spot-Weld Flange (mates onto front inner wing flitch)
    appendGrid(70, 5, (u, v) => {
      const x = xRear + (xFront - xRear) * u;
      const { zTop } = evalRailZ(x);
      const absY = yInboard + (yOutboard - yInboard) * v;
      return [x, zTop, sign * absY];
    });
    appendGrid(38, 2, (u, v) => {
      const x = 1105 + (1715 - 1105) * u;
      const { zTop } = evalRailZ(x);
      return [x, zTop + 14 * v, sign * yOutboard];
    });

    // 3. Bottom Wall (zBot = 53.35 mm Datum O-O) with TWO Ø14 mm Crossmember Bolt Clearance Holes
    appendGrid(
      74,
      6,
      (u, v) => {
        const x = xRear + (xFront - xRear) * u;
        const { zBot } = evalRailZ(x);
        const absY = yInboard + (yOutboard - yInboard) * v;
        return [x, zBot, sign * absY];
      },
      (uM, vM) => {
        const xM = xRear + (xFront - xRear) * uM;
        const yM = yInboard + (yOutboard - yInboard) * vM;
        if (Math.hypot(xM - (xCrossmember - 48), yM - yBoltCL) < 7.5) return true;
        if (Math.hypot(xM - (xCrossmember + 48), yM - yBoltCL) < 7.5) return true;
        return false;
      }
    );
    appendGrid(38, 2, (u, v) => {
      const x = 1140 + (1715 - 1140) * u;
      const { zBot } = evalRailZ(x);
      return [x, zBot - 11 * v, sign * yOutboard];
    });
    appendGrid(14, 2, (u, v) => {
      const x = xRear + (955 - xRear) * u;
      const { zBot } = evalRailZ(x);
      return [x, zBot, sign * (yOutboard + 16 * v)];
    });

    // 4. OUTBOARD (Inner-Wing-Facing) Welded Closing Plates (|y| = 355.7 mm, bottom photo: RH rail):
    //    4a. Rear tail & trapezoidal toeboard knee closing plate (x = 760..1,195 mm)
    appendGrid(
      26,
      8,
      (u, v) => {
        const x = xRear + (1195 - xRear) * u;
        const { zBot, zTop } = evalRailZ(x);
        const diagTrim = sm(1105, 1195, x);
        const z = zBot + (zTop - zBot) * (1 - diagTrim) * v;
        return [x, z, sign * yOutboard];
      },
      (uM, vM) => {
        const xM = xRear + (1195 - xRear) * uM;
        const { zBot, zTop } = evalRailZ(xM);
        const diagTrim = sm(1105, 1195, xM);
        const zM = zBot + (zTop - zBot) * (1 - diagTrim) * vM;
        return isSideHole(xM, zM, zBot, zTop, true);
      }
    );

    //    4b. Front boxed nose welded closing plate (x = 1,705..1,924 mm)
    appendGrid(
      18,
      8,
      (u, v) => {
        const x = 1705 + (xFront - 1705) * u;
        const { zBot, zTop } = evalRailZ(x);
        const z = zBot + (zTop - zBot) * v;
        return [x, z, sign * yOutboard];
      },
      (uM, vM) => {
        const xM = 1705 + (xFront - 1705) * uM;
        const { zBot, zTop } = evalRailZ(xM);
        const zM = zBot + (zTop - zBot) * vM;
        return isSideHole(xM, zM, zBot, zTop, true);
      }
    );

    //    4c. Internal Engine Crossmember Reinforcement Strap + TWO Welded Captive-Nut Cages & Square Nuts
    const zBaseXmem = evalRailZ(xCrossmember).zBot;
    appendBox(xCrossmember - 84, xCrossmember + 84, zBaseXmem + 0.5, zBaseXmem + 3.0, yInboard + 3, yOutboard - 3);
    for (const dxNut of [-48, 48]) {
      const nx = xCrossmember + dxNut;
      appendBox(nx - 14, nx - 10.5, zBaseXmem + 3.0, zBaseXmem + 16.5, yBoltCL - 13, yBoltCL + 13);
      appendBox(nx + 10.5, nx + 14, zBaseXmem + 3.0, zBaseXmem + 16.5, yBoltCL - 13, yBoltCL + 13);
      appendBox(nx - 14, nx + 14, zBaseXmem + 14.5, zBaseXmem + 17.0, yBoltCL - 13, yBoltCL + 13);
      appendBox(nx - 9.5, nx + 9.5, zBaseXmem + 3.5, zBaseXmem + 13.5, yBoltCL - 9.5, yBoltCL + 9.5);
    }

    const clGeo = trackGeo(new THREE.BufferGeometry());
    clGeo.setAttribute('position', new THREE.Float32BufferAttribute(clPos, 3));
    clGeo.setIndex(clIdx);
    clGeo.computeVertexNormals();
    const matCl = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x67707d,
        roughness: 0.45,
        metalness: 0.56,
        side: THREE.DoubleSide,
      })
    );
    const clMesh = new THREE.Mesh(clGeo, matCl);
    clMesh.name = `escort-mk2-front-chassis-leg-${sign === 1 ? 'left' : 'right'}`;
    clMesh.receiveShadow = true;
    clMesh.castShadow = true;
    group.add(clMesh);
  }

  // Stamped Escort Mk2 Rear Chassis Rails — L/H (+Y) & Mirrored R/H (-Y) (Magnum 25-16-81-5/6)
  // Matched directly to user's rear chassis rail photo & Ford Section 44-9 factory datums:
  //   - Open-top stamped hat-section U-channel (48 mm box + twin 14 mm top weld flanges = 76 mm flange-to-flange)
  //   - Forward cabin-floor leg (x = -280..-540 mm, z = 0..44 mm, |y| = 514.8 mm = 1,029.6 mm / 2 Sec 44-9 hanger span)
  //     with 2 pierced front mounting/drain holes and transverse front spring-hanger sleeve tube at x = -509.25 mm
  //   - Smooth S-curve over-axle arch peaking at x = -1,000 mm (z = 232..284 mm) while sweeping inward to |y| = 431.0 mm (862.0 mm / 2)
  //   - Rear sloping boot-floor leg descending through exact Sec 44-9 rear leaf-spring shackle hanging tube
  //     at x = -1,664.20 mm, z = +154.85 mm, |y| = 431.0 mm (Ø34 mm OD / Ø22 mm bore) + internal welded shackle gusset plate
  const mk2RearRailEndX = -1764; // safely inside Mk2 sloped lower rear valance (-1,780 mm @ z=175)
  const evalMk2RearRailCenterY = (x: number): number => {
    const tt = Math.max(0, Math.min(1, (-555 - x) / (-555 - -1060)));
    const s = tt * tt * (3 - 2 * tt);
    return 514.8 * (1 - s) + 431.0 * s; // 514.8 mm Sec 44-9 hanger -> 431.0 mm Sec 44-9 rear boot rail
  };
  const evalMk2RearRailZ = (x: number): { zBot: number; zTop: number } => {
    const cl01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
    const sm = (e0: number, e1: number, xv: number) => {
      const tt = cl01((xv - e0) / Math.max(1e-6, e1 - e0));
      return tt * tt * (3 - 2 * tt);
    };
    // Kick-up from floorpan (x = -460 -> -890 mm): zBot 0 -> 232 mm, rail depth 44 -> 52 mm
    const rise = sm(460, 890, -x);
    // Smooth descent from aft of axle crown (x = -1,095 -> -1,664.2 mm): zBot 232 -> 136 mm (shackle CL 154.85 mm)
    const fall = sm(1095, 1664.2, -x);
    // Gentle tail slope behind shackle (-1,664.2 -> -1,764 mm)
    const tailDrop = 4 * sm(1664.2, -mk2RearRailEndX, -x);
    const zBot = 232 * rise - 96 * fall - tailDrop;
    const h = 44 + 8 * rise + 4 * fall; // 44 mm cabin -> 52 mm arch -> 56 mm shackle housing
    return { zBot, zTop: zBot + h };
  };

  for (const sign of [1, -1] as const) {
    const rrPos: number[] = [];
    const rrIdx: number[] = [];

    const cl01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
    const sm = (e0: number, e1: number, xv: number) => {
      const tt = cl01((xv - e0) / Math.max(1e-6, e1 - e0));
      return tt * tt * (3 - 2 * tt);
    };

    const appendGrid = (
      segU: number,
      segV: number,
      evalPt: (u: number, v: number) => [number, number, number],
      skipCell?: (uM: number, vM: number) => boolean
    ) => {
      const baseV = rrPos.length / 3;
      const stride = segV + 1;
      for (let iu = 0; iu <= segU; iu++) {
        const u = iu / segU;
        for (let iv = 0; iv <= segV; iv++) {
          const v = iv / segV;
          const [ex, ez, ey] = evalPt(u, v);
          const pt = toScene(ex, ez, ey);
          rrPos.push(pt.x, pt.y, pt.z);
        }
      }
      for (let iu = 0; iu < segU; iu++) {
        const uM = (iu + 0.5) / segU;
        for (let iv = 0; iv < segV; iv++) {
          const vM = (iv + 0.5) / segV;
          if (skipCell && skipCell(uM, vM)) continue;
          const a = baseV + iu * stride + iv;
          const b = a + 1;
          const c = a + stride;
          const d = c + 1;
          rrIdx.push(a, b, d, a, d, c);
        }
      }
    };

    // Helper: append hollow transverse cylindrical steel hanging tube (outer wall + inner bore + end rings)
    const appendTransverseTube = (
      cx: number,
      cz: number,
      yCenterAbs: number,
      halfLenY: number,
      rOuter: number,
      rInner: number,
      segAng = 22
    ) => {
      // Outer cylinder surface
      appendGrid(segAng, 2, (u, v) => {
        const a = u * Math.PI * 2;
        const absY = yCenterAbs + (-1 + 2 * v) * halfLenY;
        return [cx + Math.cos(a) * rOuter, cz + Math.sin(a) * rOuter, sign * absY];
      });
      // Inner bore surface
      appendGrid(segAng, 2, (u, v) => {
        const a = u * Math.PI * 2;
        const absY = yCenterAbs + (-1 + 2 * v) * halfLenY;
        return [cx + Math.cos(a) * rInner, cz + Math.sin(a) * rInner, sign * absY];
      });
      // Left & right end-face annular rings
      for (const endSign of [-1, 1] as const) {
        const absY = yCenterAbs + endSign * halfLenY;
        appendGrid(segAng, 1, (u, v) => {
          const a = u * Math.PI * 2;
          const r = rInner + (rOuter - rInner) * v;
          return [cx + Math.cos(a) * r, cz + Math.sin(a) * r, sign * absY];
        });
      }
    };

    const xFront = -280;
    const xRear = mk2RearRailEndX;
    const halfBoxW = 24; // 48 mm box width
    const flangeW = 14; // twin 14 mm outward top weld flanges

    // 1. Continuous Open-Top Hat-Section U-Channel (inboard top flange -> inner web -> bottom face -> outer web -> outboard top flange)
    appendGrid(
      96,
      10,
      (u, v) => {
        const x = xFront + (xRear - xFront) * u;
        const yC = evalMk2RearRailCenterY(x);
        const { zBot, zTop } = evalMk2RearRailZ(x);
        // Subtle flange flare near forward floorpad & rear shackle housing
        const flg = flangeW + 3 * (1 - sm(-480, -340, x));

        let dY = 0;
        let z = zTop;
        if (v <= 0.2) {
          const s = v / 0.2; // inboard top weld flange -> inner web top
          dY = -(halfBoxW + flg) + flg * s;
          z = zTop;
        } else if (v <= 0.4) {
          const s = (v - 0.2) / 0.2; // inboard vertical web down to bottom radius
          dY = -halfBoxW;
          z = zTop - (zTop - zBot) * s;
        } else if (v <= 0.6) {
          const s = (v - 0.4) / 0.2; // flat bottom wall across rail
          dY = -halfBoxW + 2 * halfBoxW * s;
          z = zBot;
        } else if (v <= 0.8) {
          const s = (v - 0.6) / 0.2; // outboard vertical web up to outer flange
          dY = halfBoxW;
          z = zBot + (zTop - zBot) * s;
        } else {
          const s = (v - 0.8) / 0.2; // outboard top weld flange
          dY = halfBoxW + flg * s;
          z = zTop;
        }
        return [x, z, sign * (yC + dY)];
      },
      (uM, vM) => {
        const xM = xFront + (xRear - xFront) * uM;
        // 2 front mounting / drain holes on forward floorpan tab (far left of photo)
        if (vM > 0.44 && vM < 0.56 && (Math.abs(xM - -308) < 8 || Math.abs(xM - -402) < 6)) return true;
        // Circular web pass-through cutouts for front hanger sleeve (x=-509.25) & rear shackle tube (x=-1664.2)
        if ((vM > 0.24 && vM < 0.38) || (vM > 0.62 && vM < 0.76)) {
          if (Math.abs(xM - -509.25) < 11) return true;
          if (Math.abs(xM - -1664.2) < 14) return true;
        }
        return false;
      }
    );

    // 2. Front Leaf-Spring Hanger / Kick-Up Transverse Sleeve Tube (exact Ford Sec 44-9 x = -509.25 mm, |y| = 514.8 mm)
    const zFrontTube = evalMk2RearRailZ(-509.25);
    appendTransverseTube(-509.25, zFrontTube.zBot + 22, evalMk2RearRailCenterY(-509.25), 31, 14, 8.5, 20);

    // 3. Rear Leaf-Spring Shackle Hanging Tube (exact Ford Sec 44-9 x = -1,664.20 mm, z = 154.85 mm, |y| = 431.0 mm)
    appendTransverseTube(-1664.2, 154.85, 431.0, 34, 17, 11, 24);

    // 4. Internal Welded Shackle Reinforcement Liner Plate inside rear U-channel (x = -1,585..-1,718 mm, right side of photo)
    appendGrid(16, 4, (u, v) => {
      const x = -1585 + (-1718 - -1585) * u;
      const yC = 431.0;
      const { zBot, zTop } = evalMk2RearRailZ(x);
      const z = zBot + 3 + (zTop - zBot - 10) * Math.min(1, Math.abs(v - 0.5) * 2.2);
      const dY = (-1 + 2 * v) * (halfBoxW - 3);
      return [x, z, sign * (yC + dY)];
    });

    // 5. Rear End Closing Cap at x = mk2RearRailEndX
    const zEnd = evalMk2RearRailZ(xRear);
    appendGrid(4, 4, (u, v) => {
      const dY = (-1 + 2 * u) * halfBoxW;
      const z = zEnd.zBot + (zEnd.zTop - zEnd.zBot) * v;
      return [xRear, z, sign * (431.0 + dY)];
    });

    const rrGeo = trackGeo(new THREE.BufferGeometry());
    rrGeo.setAttribute('position', new THREE.Float32BufferAttribute(rrPos, 3));
    rrGeo.setIndex(rrIdx);
    rrGeo.computeVertexNormals();
    const matRr = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x7a838f,
        roughness: 0.42,
        metalness: 0.6,
        side: THREE.DoubleSide,
      })
    );
    const rrMesh = new THREE.Mesh(rrGeo, matRr);
    rrMesh.name = `escort-mk2-rear-chassis-rail-${sign === 1 ? 'left' : 'right'}`;
    rrMesh.receiveShadow = true;
    rrMesh.castShadow = true;
    group.add(rrMesh);
  }

  // Front-to-Mid Standard Mk2 Bodyshell Structure (Magnum Vol. 1 & Ford Sec 44-9):
  //   Under-wing strut supports (25-19-45-0), splash shields (25-19-39-1/2), A-post door jambs & inner screen pillars
  //   (25-19-40-1..8), full boxed 2-door sills & closing panels (25-19-00-1/2, 25-16-06-1/2, 25-19-76-5/6),
  //   S-curved centre chassis rails + Sec 44-9 spring hangers (25-19-81-1R/2R, 25-19-81-20), & OEM front seat mounts (25-19-76-0)
  buildEscortFrontToMidShellPanels({
    variant: 'mk2',
    group,
    toScene,
    sampleSideSkinY,
    trackGeo,
    trackMat,
    frontAxleX,
    yStrutAbs: 455.0,
    zPanFloor: 553.5,
    strutHoleR: mk2StrutHoleR,
    strutStudPcdR: mk2StrutStudPcdR,
    floorOuterY,
    beltZ: 680,
    aPillarTop: { xFront: 580, xRear: 532, yOut: 542, z: 1212 },
    bPostX: -115,
    includeStdSeatCrossmembers: showStaticInteriorProps || showStdTunnel,
  });

  // Mid-to-Rear Standard Mk2 Upper Cabin & Boot Structure (Magnum Vol. 1):
  //   Inner rear quarters + B/C-pillar inner frames & cant rail (25-19-51-7/8, 25-19-51-3/4),
  //   front/mid/rear roof braces (25-19-80-3/4), boot hinge support panels (25-19-88-15/16),
  //   and rear corner infill + inner tail-lamp & boot-floor gusset brackets (25-19-51-21/22, 25-19-51-9/10, 25-16-88-11)
  buildEscortMidToRearShellPanels({
    variant: 'mk2',
    group,
    toScene,
    sampleSideSkinY,
    trackGeo,
    trackMat,
    beltZ: 680,
    floorOuterY,
    bPostX: -115,
    bPillarTopX: { xFront: -66, xRear: -124 },
    aPillarTop: { xFront: 580, xRear: 532, yOut: 542, z: 1212 },
    cPillar: {
      xTopFront: -359,
      xTopRear: -504,
      xBeltFront: -977,
      xBeltRear: -1287,
      yTopOut: 546,
      zTop: 1218,
    },
    roof: {
      xFront: 580,
      xRear: -494,
      yCantMax: 556,
      zCrownFront: 1234,
      zCrownMid: 1249,
      zCrownRear: 1240,
      zEdgeFront: 1218,
      zEdgeMid: 1227,
      zEdgeRear: 1220,
    },
    bootDeck: {
      xFront: -1275,
      xRear: -1910,
      zFrontEdge: 694,
      zRearEdge: 636,
      yGap: 672,
    },
    rearRailEndX: -1764,
    rearBackPanelInnerX: -1844,
    rearBackPanelMaxY: 750,
    rearAxleX: -1000,
    rearAxleZ: 165,
  });

  // Phase 1 Front-End Rally Preparation Reinforcements (Ford Escort Rally Preparation Manual):
  //   Type 49 H/D strut kit (1421044/45, 1421040/41, 1421038/39), exact 16 swg bulkhead-to-chassis gussets (p.6),
  //   Works tubular strut brace (905 0562, pp.13-14), strengthened radiator saddle & top fillets (p.14),
  //   double-width ARB rail reinforcement plates & crush sleeves (905 1304, p.32), & 16 swg chassis skids (p.96)
  buildEscortFrontRallyReinforcements({
    variant: 'mk2',
    group,
    toScene,
    trackGeo,
    trackMat,
    frontAxleX,
    yStrutAbs: 455.0,
    zPanFloor: 553.5,
    strutHoleR: mk2StrutHoleR,
    strutStudPcdR: mk2StrutStudPcdR,
    floorOuterY,
    radFlangeX: 1858,
    radTopZ: 562,
    radBotZ: 198,
  });

  // Phase 2 Mid-Body, Roof, Sill & Cabin Rally Preparation Reinforcements (Boreham Manual Ch.1, Ch.2, Ch.12):
  //   Inside roof cant-rail 'L'-strips & C-pillar vent blanks (§1.3 p.9), A-pillar screen-base/top kink doublers (§1.2 p.8),
  //   navigator's structural footrest tube (§1.4 pp.9-10), rollcage floor spreader & 14-pt shell-tie plates (§2.3-2.4 pp.18-20),
  //   through-sill Bilstein/VW jacking blades (§12.3 pp.134-135), & longitudinal floor rail stitch-weld/seat crossmember ties (§1.1 p.7)
  buildEscortMidCabinRallyReinforcements({
    variant: 'mk2',
    group,
    toScene,
    sampleSideSkinY,
    trackGeo,
    trackMat,
    beltZ: 680,
    floorOuterY,
    bPostX: -115,
    bPillarTopX: { xFront: -66, xRear: -124 },
    aPillarTop: { xFront: 580, xRear: 532, yOut: 542, z: 1212 },
    cPillar: {
      xTopFront: -359,
      xTopRear: -504,
      xBeltFront: -977,
      xBeltRear: -1287,
      yTopOut: 546,
      zTop: 1218,
    },
    roof: {
      xFront: 580,
      xRear: -494,
      yCantMax: 556,
      zCrownFront: 1234,
      zCrownMid: 1249,
      zCrownRear: 1240,
      zEdgeFront: 1218,
      zEdgeMid: 1227,
      zEdgeRear: 1220,
    },
  });

  // Phase 3 Rear-End Boreham Rally Preparation Reinforcements (Boreham Manual Ch.2, Ch.5, Ch.10):
  //   4-link cockpit inside covers & double-skinned floor brackets (§5.11 pp.43–45), rear rollcage-to-turret 'L'-bracket
  //   & triangulation plate (§2.4 p.20), Works slipper-spring rear roller boxes & front hanger gussets (§5.9 pp.39–40),
  //   Panhard body drop-tower gussets & boot-floor 1/8" spreader (§5.13 pp.47–48), welded rear silencer hanger brackets
  //   & rear-axle line stone shields (§10.3–10.5 pp.96–98), and Ford Export / Gr.1–4 rear valance skid plate (144 4450)
  buildEscortRearRallyReinforcements({
    variant: 'mk2',
    group,
    toScene,
    sampleSideSkinY,
    evalRearRailCenterY: evalMk2RearRailCenterY,
    evalRearRailZ: evalMk2RearRailZ,
    evalRearValanceInnerX: (absY, z) => {
      const u = Math.min(1, absY / bodyW);
      return tailCenterX + rearValanceTuckAtZ(z) - (tailCenterX - tailCornerX) * u * u + 12;
    },
    trackGeo,
    trackMat,
    rearRailEndX: mk2RearRailEndX,
    valanceLipZ: 192,
    floorTopZ: 43,
    zShelf: 652,
    bodyHalfW: bodyW,
  });

  // Stamped Escort Mk2 Boot Floor (Magnum 25-16-88-0)
  // Matched directly to user's bare-steel Boot Floor photo & seated flush on top of Rear Chassis Rails (zTop + 2 mm):
  //   - Front diff-clearance nose dome + swept axle shoulders meeting rear seat support crossmember (x = -650..-880 mm)
  //   - Twin large rectangular rear-shock / arch pass-through cutouts (x = -955..-1,075 mm, |y| = 335..425 mm)
  //   - Asymmetric front pan step (extends deeper on car-right -Y than car-left +Y, matching photo)
  //   - Recessed central pan (|y| <= 384 mm, nested between LH/RH rear chassis rails) with 5 crisp fore-aft flutes,
  //     mid-pan transverse cross-rib with twin end dimples, curved rear waist neck, and 2 large circular drainage bungs
  //   - Raised LH/RH chassis-rail mounting flanges (5 square spot-weld indentations/side) + flared rear corner
  //     quarter-drop wings (|y| = 520..635 mm, pierced Ø22 mm holes & 45° rear outer corner chamfers)
  {
    const bfPos: number[] = [];
    const bfIdx: number[] = [];

    const cl01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
    const sm = (e0: number, e1: number, xv: number) => {
      const tt = cl01((xv - e0) / Math.max(1e-6, e1 - e0));
      return tt * tt * (3 - 2 * tt);
    };

    const appendGrid = (
      segU: number,
      segV: number,
      evalPt: (u: number, v: number) => [number, number, number],
      skipCell?: (uM: number, vM: number) => boolean
    ) => {
      const baseV = bfPos.length / 3;
      const stride = segV + 1;
      for (let iu = 0; iu <= segU; iu++) {
        const u = iu / segU;
        for (let iv = 0; iv <= segV; iv++) {
          const v = iv / segV;
          const [ex, ez, ey] = evalPt(u, v);
          const pt = toScene(ex, ez, ey);
          bfPos.push(pt.x, pt.y, pt.z);
        }
      }
      for (let iu = 0; iu < segU; iu++) {
        const uM = (iu + 0.5) / segU;
        for (let iv = 0; iv < segV; iv++) {
          const vM = (iv + 0.5) / segV;
          if (skipCell && skipCell(uM, vM)) continue;
          const a = baseV + iu * stride + iv;
          const b = a + 1;
          const c = a + stride;
          const d = c + 1;
          bfIdx.push(a, b, d, a, d, c);
        }
      }
    };

    const xFront = -650; // meets top of escort-mk2-rear-seat-support (x = -650..-610, z = 197 mm)
    const xRear = mk2RearRailEndX; // -1,764 mm flush with rear chassis rail end & inside rear valance

    // Outer lateral half-width silhouette of Boot Floor (narrower between rear wheel tubs, flared rear quarter wings!)
    const evalBootHalfW = (x: number): number => {
      // Front over-axle flange: ~528 mm (widening slightly to 545 mm at front corners)
      const frontCorner = 18 * (1 - sm(650, 740, -x));
      // Rear corner flared quarter-drop wings behind wheel tubs (x = -1,415..-1,764 mm -> |y| = 635 mm)
      const rearWingFlare = 112 * sm(1405, 1465, -x);
      // 45° rear outer corner chamfer at very back (-1,710..-1,764 mm)
      const rearChamfer = -36 * sm(1712, -xRear, -x);
      return 522 + frontCorner + rearWingFlare + rearChamfer;
    };

    // Base Z follows exact top of Rear Chassis Rails (+2 mm weld nesting) over axle & down to rear tail,
    // dropping forward from axle crown (x = -875) down to rear-seat support crossmember (x = -650, z = 198 mm)
    const evalBootRailZ = (x: number): number => {
      const railTop = evalMk2RearRailZ(x).zTop + 2;
      const frontApronBlend = 1 - sm(650, 865, -x);
      const frontApronZ = 198 + 88 * sm(650, 865, -x);
      return railTop * (1 - frontApronBlend) + frontApronZ * frontApronBlend;
    };

    appendGrid(
      76,
      72,
      (u, v) => {
        const x = xFront + (xRear - xFront) * u;
        const maxY = evalBootHalfW(x);
        const y = (-1 + 2 * v) * maxY;
        const ay = Math.abs(y);

        let z = evalBootRailZ(x);

        // 1. Central front differential-nose clearance arch dome (x = -650..-885 mm, |y| <= 185 mm)
        const diffDome = (1 - sm(665, 885, -x)) * Math.exp(-Math.pow(ay / 128, 2));
        z += 42 * diffDome;
        // Flanked by twin shallow swept axle-tube relief pockets (|y| ~ 225..420 mm, x = -685..-860 mm)
        const axleRelief = sm(680, 745, -x) * (1 - sm(820, 885, -x)) * sm(165, 225, ay) * (1 - sm(380, 440, ay));
        z -= 12 * axleRelief;

        // 2. Asymmetric front transverse step into recessed central boot pan (photo: left/-Y steps back ~75 mm farther!)
        const xPanFront = y < -45 ? -1225 : -1150;
        const panFrontMask = sm(-xPanFront - 18, -xPanFront + 18, -x);
        const panRearMask = 1 - sm(1705, 1732, -x);
        // Curved inward rear pan waist near back corners (x = -1,540..-1,715 mm: narrows 382 -> 322 mm)
        const panHalfW = 382 - 58 * sm(1535, 1615, -x);
        const panLatMask = 1 - sm(panHalfW - 22, panHalfW + 14, ay);
        const panMask = panFrontMask * panRearMask * panLatMask;
        z -= 18 * panMask;

        // 3. 5 crisp longitudinal stiffening flutes across recessed central pan (y = -256, -128, 0, +128, +256 mm)
        const fluteSpanX = sm(-xPanFront + 24, -xPanFront + 54, -x) * (1 - sm(1615, 1655, -x));
        let fluteBump = 0;
        for (const fy of [-248, -124, 0, 124, 248]) {
          // Outer two flutes stop slightly earlier on the narrower rear waist
          const fEnd = Math.abs(fy) > 200 ? 1 - sm(1525, 1565, -x) : 1;
          fluteBump = Math.max(fluteBump, (1 - sm(8, 22, Math.abs(y - fy))) * fEnd);
        }
        // Single transverse cross-rib connecting all 5 flutes at mid-pan (x = -1,445 mm)
        const xCrossRib = (1 - sm(9, 24, Math.abs(x - -1445))) * (1 - sm(265, 298, ay));
        z += 7.5 * Math.max(fluteBump * fluteSpanX, xCrossRib) * panMask;

        // 4. Two large circular recessed drainage/bung embossments near rear of pan (y = ±185 mm, x = -1,665 mm)
        for (const by of [-185, 185]) {
          const rB = Math.hypot(x - -1665, y - by);
          const bungRing = Math.exp(-Math.pow((rB - 38) / 8, 2));
          const bungDish = 1 - sm(26, 36, rB);
          z += (4 * bungRing - 5.5 * bungDish) * panMask;
        }
        // Twin small corner locator dimples outboard of the two circular bungs (y = ±292 mm, x = -1,605 mm)
        for (const dy of [-292, 292]) {
          const rD = Math.hypot(x - -1605, y - dy);
          z += 3.5 * (1 - sm(6, 14, rD)) * panMask;
        }

        // 5. 5 stamped square spot-weld / rail locator indentations along LH & RH raised rail flanges (|y| ~ 468 mm)
        for (const ix of [-780, -1105, -1355, -1535, -1665]) {
          const sq = (1 - sm(12, 22, Math.abs(x - ix))) * (1 - sm(12, 22, Math.abs(ay - 468)));
          z -= 4.5 * sq;
        }

        // 6. Flared rear corner quarter-drop wings step down gently outboard of main rail flange (|y| > 522 mm)
        const wingDrop = sm(522, 558, ay) * sm(1415, 1475, -x);
        z -= 14 * wingDrop;

        // 7. Subtle downturned outer hem lip along perimeter edges
        const edgeRim = sm(0.95, 1.0, ay / Math.max(1, maxY));
        z -= 8 * edgeRim;

        return [x, z, y];
      },
      (uM, vM) => {
        const xM = xFront + (xRear - xFront) * uM;
        const maxYM = evalBootHalfW(xM);
        const yM = (-1 + 2 * vM) * maxYM;
        const ayM = Math.abs(yM);
        // Twin large rectangular rear-shock / arch pass-through cutouts (top-left & top-right of photo!)
        if (xM < -945 && xM > -1075 && ayM > 325 && ayM < 425) return true;
        // Small central fuel-sender / wiring grommet hole just aft of axle bridge (visible in photo!)
        if (Math.hypot(xM - -1090, yM) < 9) return true;
        // Pierced Ø22 mm circular mounting/drain holes in LH & RH flared rear corner wings
        if (Math.hypot(xM - -1595, ayM - 592) < 12) return true;
        return false;
      }
    );

    const bfGeo = trackGeo(new THREE.BufferGeometry());
    bfGeo.setAttribute('position', new THREE.Float32BufferAttribute(bfPos, 3));
    bfGeo.setIndex(bfIdx);
    bfGeo.computeVertexNormals();
    const matBf = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x828b98,
        roughness: 0.42,
        metalness: 0.54,
        side: THREE.DoubleSide,
      })
    );
    const bfMesh = new THREE.Mesh(bfGeo, matBf);
    bfMesh.name = 'escort-mk2-boot-floor';
    bfMesh.receiveShadow = true;
    bfMesh.castShadow = true;
    group.add(bfMesh);
  }

  // Fabricated Group 4 / Rally Custom Rear Wheel Tubs — L/H (+Y) & Mirrored R/H (-Y)
  // Engineered to replace standard narrow road tubs for race/rally/performance builds & tie directly into
  // the rear shock absorber / coilover turrets (Works Ø120 mm Round & Early 75-76 Square Box turrets):
  //   - Rolled 18 SWG cylindrical steel drum (R = 368 mm concentric with rearAxleX = -1,000, wheelZ = 165 -> crown z = 533 mm)
  //     spanning cleanly from inboard closing bulkhead (|y| = 472 mm, welded onto Rear Chassis Rail & Boot Floor)
  //     out to inner steel quarter panel lip (|y| = bodyW - 24 = 773.5 mm -> 301.5 mm wide deep rally tub!)
  //   - Pierced turret pass-through + welded turret-to-tub tie-in collar & fore/aft gusset webs at x = -1,024 mm, |y| = 516 mm
  //   - Flat vertical inboard closing bulkhead wall with 3 bead-rolled stiffening flutes, bottom chassis/boot weld flange,
  //     and front/rear floor & quarter-well return weld lips
  for (const sign of [1, -1] as const) {
    const wtPos: number[] = [];
    const wtIdx: number[] = [];

    const cl01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
    const sm = (e0: number, e1: number, xv: number) => {
      const tt = cl01((xv - e0) / Math.max(1e-6, e1 - e0));
      return tt * tt * (3 - 2 * tt);
    };

    const appendGrid = (
      segU: number,
      segV: number,
      evalPt: (u: number, v: number) => [number, number, number],
      skipCell?: (uM: number, vM: number) => boolean
    ) => {
      const baseV = wtPos.length / 3;
      const stride = segV + 1;
      for (let iu = 0; iu <= segU; iu++) {
        const u = iu / segU;
        for (let iv = 0; iv <= segV; iv++) {
          const v = iv / segV;
          const [ex, ez, ey] = evalPt(u, v);
          const pt = toScene(ex, ez, ey);
          wtPos.push(pt.x, pt.y, pt.z);
        }
      }
      for (let iu = 0; iu < segU; iu++) {
        const uM = (iu + 0.5) / segU;
        for (let iv = 0; iv < segV; iv++) {
          const vM = (iv + 0.5) / segV;
          if (skipCell && skipCell(uM, vM)) continue;
          const a = baseV + iu * stride + iv;
          const b = a + 1;
          const c = a + stride;
          const d = c + 1;
          wtIdx.push(a, b, d, a, d, c);
        }
      }
    };

    const tubR = 368; // clears wide/tall 15" slicks & gravel tyres while staying cleanly below parcel shelf (650 mm)
    const yInboard = 472; // welds directly onto outboard flange of Rear Chassis Rail & Boot Floor side rail
    const yOuter = bodyW - 24; // 773.5 mm — seals cleanly inside steel rear quarter panel across all 4 arch presets
    const xTurret = rearAxleX - 24; // -1,024 mm exact match to escortHardware3d.ts rear shock/coilover turrets
    const yTurretCrown = 514; // exact match to turret CL at tub crown (539 -> 498 mm @ 6° lean)
    const aStart = -0.08; // front lower toe behind rear seat heelboard
    const aEnd = Math.PI + 0.04; // rear lower toe meeting Boot Floor quarter-drop wing

    const evalTubFloorZ = (x: number): number => {
      // Trims cleanly down onto rear chassis rail top / boot floor along inboard edge & sill/quarter floor at ends
      const railZ = evalMk2RearRailZ(x).zTop + 2;
      const endDrop = 1 - sm(680, 790, -x);
      return Math.max(135, railZ - 55 * endDrop);
    };

    // 1. Rolled Cylindrical Outer Wheel-Tub Barrel (with 2 concentric stiffening swage ribs & turret pass-through hole)
    appendGrid(
      54,
      18,
      (u, v) => {
        const a = aStart + (aEnd - aStart) * u;
        const absY = yInboard + (yOuter - yInboard) * v;
        // Two crisp bead-rolled concentric stiffening swage ribs along the barrel
        const rib1 = 1 - sm(8, 20, Math.abs(absY - (yInboard + 88)));
        const rib2 = 1 - sm(8, 20, Math.abs(absY - (yOuter - 72)));
        const rSwage = 5 * Math.max(rib1, rib2) * sm(0.08, 0.16, u) * (1 - sm(0.84, 0.92, u));
        // Subtle gentle crown taper outboard to hug the curved rear quarter shoulder safely
        const outerShoulderDrop = 10 * sm(0.72, 1.0, v) * Math.sin(Math.max(0, Math.min(Math.PI, a)));
        const r = tubR + rSwage - outerShoulderDrop;
        const x = rearAxleX + Math.cos(a) * r;
        const zMin = evalTubFloorZ(x) - 24 * v;
        const z = Math.max(zMin, wheelZ + Math.sin(a) * r);
        return [x, z, sign * absY];
      },
      (uM, vM) => {
        const aM = aStart + (aEnd - aStart) * uM;
        const xM = rearAxleX + Math.cos(aM) * tubR;
        const absYM = yInboard + (yOuter - yInboard) * vM;
        // Pierced circular turret pass-through aperture (Ø124 mm) so shock/coilover turret penetrates tub crown cleanly
        if (Math.sin(aM) > 0.7 && Math.hypot(xM - xTurret, absYM - yTurretCrown) < 62) return true;
        return false;
      }
    );

    // 2. Flat Vertical Inboard Closing Bulkhead Wall (|y| = 472 mm) with 3 radial stiffening flutes
    appendGrid(
      44,
      14,
      (u, v) => {
        const a = aStart + (aEnd - aStart) * u;
        const x = rearAxleX + Math.cos(a) * tubR;
        const zBot = evalTubFloorZ(x);
        const zTop = Math.max(zBot + 4, wheelZ + Math.sin(a) * tubR);
        const z = zBot + (zTop - zBot) * v;
        // 3 pressed vertical stiffening flutes across the flat inboard tub wall
        let flute = 0;
        for (const fx of [rearAxleX - 185, rearAxleX + 165, rearAxleX + 265]) {
          flute = Math.max(flute, 1 - sm(9, 24, Math.abs(x - fx)));
        }
        const yWall = yInboard - 5.5 * flute * sm(0.12, 0.25, v) * (1 - sm(0.84, 0.96, v));
        return [x, z, sign * yWall];
      },
      (uM, vM) => {
        const aM = aStart + (aEnd - aStart) * uM;
        const xM = rearAxleX + Math.cos(aM) * tubR;
        const zBot = evalTubFloorZ(xM);
        const zTop = Math.max(zBot + 4, wheelZ + Math.sin(aM) * tubR);
        const zM = zBot + (zTop - zBot) * vM;
        // Clean relief notch at upper-inboard turret tie-in where round/square turret meets inner bulkhead
        if (Math.abs(xM - xTurret) < 58 && zM > zTop - 44) return true;
        return false;
      }
    );

    // 3. Welded Rear Shock / Coilover Turret-to-Tub Tie-In Collar & Fore/Aft Structural Gussets
    //    Seals the rolled tub drum cleanly around the turret tower (x = -1,024 mm, |y| = 514 mm) & ties into inboard wall
    const zCrown = wheelZ + tubR; // 533 mm
    const collarR = 64; // wraps snugly around Ø120 mm round turret & aligns with 114 mm square box turret
    // 3a. Cylindrical welded tie-in collar rising +42 mm above tub crown (tilted 6° inward matching Works turret)
    const tiltRad = (6 * Math.PI) / 180;
    appendGrid(28, 4, (u, v) => {
      const ang = u * Math.PI * 2;
      const h = -12 + 54 * v; // extends 12 mm down into tub drum and +42 mm up around turret
      const x = xTurret + Math.cos(ang) * collarR;
      const absY = yTurretCrown - h * Math.sin(tiltRad) + Math.sin(ang) * collarR;
      const z = zCrown + h * Math.cos(tiltRad);
      return [x, z, sign * Math.max(yInboard - 4, absY)];
    });
    // 3b. Horizontal weld base ring flange seating collar onto tub crown
    appendGrid(28, 2, (u, v) => {
      const ang = u * Math.PI * 2;
      const r = collarR + 18 * v;
      const x = xTurret + Math.cos(ang) * r;
      const absY = Math.max(yInboard, Math.min(yOuter - 6, yTurretCrown + Math.sin(ang) * r));
      const dx = x - rearAxleX;
      const z = wheelZ + Math.sqrt(Math.max(100, tubR * tubR - dx * dx)) + 2;
      return [x, z, sign * absY];
    });
    // 3c. Fore & Aft Triangular Turret-to-Tub Gusset Webs (tying turret collar down onto barrel along |y| = 514 mm)
    for (const dir of [-1, 1] as const) {
      appendGrid(8, 4, (u, v) => {
        const x = xTurret + dir * (collarR + 72 * u);
        const dx = x - rearAxleX;
        const zDrum = wheelZ + Math.sqrt(Math.max(100, tubR * tubR - dx * dx));
        const zTop = zDrum + (40 * (1 - u));
        const z = zDrum + (zTop - zDrum) * v;
        return [x, z, sign * yTurretCrown];
      });
    }

    // 4. Inboard Bottom Spot-Weld Flange (22 mm lip welding flat onto Rear Chassis Rail & Boot Floor side rail)
    appendGrid(36, 2, (u, v) => {
      const a = aStart + (aEnd - aStart) * u;
      const x = rearAxleX + Math.cos(a) * tubR;
      const zBot = evalTubFloorZ(x);
      return [x, zBot, sign * (yInboard - 22 * v)];
    });

    // 5. Front & Rear Lower Floor/Quarter-Well Return Weld Flanges
    for (const endA of [aStart, aEnd] as const) {
      const dirX = endA === aStart ? 1 : -1;
      appendGrid(2, 12, (u, v) => {
        const absY = yInboard + (yOuter - yInboard) * v;
        const x0 = rearAxleX + Math.cos(endA) * tubR;
        const z0 = Math.max(evalTubFloorZ(x0) - 24 * v, wheelZ + Math.sin(endA) * tubR);
        return [x0 + dirX * 20 * u, z0, sign * absY];
      });
    }

    const wtGeo = trackGeo(new THREE.BufferGeometry());
    wtGeo.setAttribute('position', new THREE.Float32BufferAttribute(wtPos, 3));
    wtGeo.setIndex(wtIdx);
    wtGeo.computeVertexNormals();
    const matWt = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x6f7987,
        roughness: 0.44,
        metalness: 0.56,
        side: THREE.DoubleSide,
      })
    );
    const wtMesh = new THREE.Mesh(wtGeo, matWt);
    wtMesh.name = `escort-mk2-rear-wheel-tub-${sign === 1 ? 'left' : 'right'}`;
    wtMesh.receiveShadow = true;
    wtMesh.castShadow = true;
    group.add(wtMesh);
  }


  const dashPad = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(190, 56, (bodyW - 110) * 2)),
    matInteriorDark
  );
  dashPad.name = 'escort-dash-top-pad';
  dashPad.position.copy(toScene(cowlCenterX - 108, 668, 0));
  group.add(dashPad);

  // Fabricated Group 4 / Rally Rear Fireproof Bulkhead & Parcel Shelf (Ford Rally Prep Manual Sec 2.7, p.22)
  //   - Single-fold 18 SWG bare soft dural/aluminium diaphragm sheet (RS Finis 9052811) with one crisp brake-press fold
  //     at x = -895 mm, cut to fit cleanly between the inward-leaning rear shock absorber turrets, with stepped trapezoidal
  //     bottom edge clearing the rear-seat/4-link shoulder & rows of 1/8" aircraft Avdel rivets.
  //   - Left & right fabricated steel side box sections encircling the rear shock turrets + outer wheel-arch-to-quarter
  //     fireproof closing plates (RS Finis 9052812 RH / 9052813 LH) sealing the gap to the outer rear quarters.
  {
    const cl01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
    const sm = (e0: number, e1: number, xv: number) => {
      const tt = cl01((xv - e0) / Math.max(1e-6, e1 - e0));
      return tt * tt * (3 - 2 * tt);
    };

    const xFold = rearAxleX + 105; // -895 mm — cleanly ahead of rear shock turrets (-956..-1,092 mm) & aft of cage stay crossing
    const xShelfRear = bootFrontX + 29; // -1,246 mm — sits cleanly under rear backlight base (-1,275 mm)
    const zShelf = 652; // +30 mm above Works round turret top nut (622 mm) & -42 mm below backlight seal (694 mm)
    const bendR = 6; // realistic 18 SWG sheet-metal brake-press bend radius
    const tubR = 368; // matches escort-mk2-rear-wheel-tub-left/right

    const evalBootZ = (x: number): number => {
      const railTop = evalMk2RearRailZ(x).zTop + 2;
      const frontApronBlend = 1 - sm(650, 865, -x);
      const frontApronZ = 198 + 88 * sm(650, 865, -x);
      return railTop * (1 - frontApronBlend) + frontApronZ * frontApronBlend;
    };

    const zFloorAtFold = evalBootZ(xFold); // ~286 mm over axle ridge
    // Inboard turret-box wall tapers inward from 466 mm at boot floor to 428 mm at parcel shelf to clear 6°-tilted Ø120 mm turrets
    const evalYBoxIn = (z: number): number => {
      const t = cl01((z - zFloorAtFold) / Math.max(1, zShelf - zFloorAtFold));
      return 466 + (428 - 466) * t;
    };
    // Trapezoidal stepped lower edge of aluminium firewall sheet (matches p.22 cockpit photograph)
    const evalFirewallBotZ = (absY: number): number => {
      return zFloorAtFold + 40 * sm(245, 420, absY);
    };
    // Rolled wheel-tub drum height at x for trimming side boxes & outer arch closing plates
    const evalTubDrumZ = (x: number): number => {
      const dx = x - rearAxleX;
      const sq = tubR * tubR - dx * dx;
      return sq > 0 ? wheelZ + Math.sqrt(sq) : evalBootZ(x);
    };

    const appendSurface = (
      pos: number[],
      idx: number[],
      segU: number,
      segV: number,
      evalPt: (u: number, v: number) => [number, number, number],
      skipCell?: (uM: number, vM: number) => boolean
    ) => {
      const baseV = pos.length / 3;
      const stride = segV + 1;
      for (let iu = 0; iu <= segU; iu++) {
        const u = iu / segU;
        for (let iv = 0; iv <= segV; iv++) {
          const v = iv / segV;
          const [ex, ez, ey] = evalPt(u, v);
          const pt = toScene(ex, ez, ey);
          pos.push(pt.x, pt.y, pt.z);
        }
      }
      for (let iu = 0; iu < segU; iu++) {
        const uM = (iu + 0.5) / segU;
        for (let iv = 0; iv < segV; iv++) {
          const vM = (iv + 0.5) / segV;
          if (skipCell && skipCell(uM, vM)) continue;
          const a = baseV + iu * stride + iv;
          const b = a + 1;
          const c = a + stride;
          const d = c + 1;
          idx.push(a, b, d, a, d, c);
        }
      }
    };

    // Helper: append a low-poly domed 1/8" aircraft Avdel rivet head into a target buffer
    const appendRivet = (
      pos: number[],
      idx: number[],
      cx: number,
      cz: number,
      cy: number,
      axis: 'x+' | 'z+',
      r = 3.2,
      h = 2.2
    ) => {
      const segs = 6;
      const baseV = pos.length / 3;
      const pCenter = toScene(
        cx + (axis === 'x+' ? h : 0),
        cz + (axis === 'z+' ? h : 0),
        cy
      );
      pos.push(pCenter.x, pCenter.y, pCenter.z);
      for (let i = 0; i < segs; i++) {
        const a = (i / segs) * Math.PI * 2;
        const pRim =
          axis === 'x+'
            ? toScene(cx, cz + Math.cos(a) * r, cy + Math.sin(a) * r)
            : toScene(cx + Math.cos(a) * r, cz, cy + Math.sin(a) * r);
        pos.push(pRim.x, pRim.y, pRim.z);
      }
      for (let i = 0; i < segs; i++) {
        const next = (i + 1) % segs;
        idx.push(baseV, baseV + 1 + i, baseV + 1 + next);
      }
    };

    // -----------------------------------------------------------------------
    // A. Single-Fold 18 SWG Bare Dural/Aluminium Rear Firewall & Parcel Shelf (RS 9052811)
    // -----------------------------------------------------------------------
    const fwPos: number[] = [];
    const fwIdx: number[] = [];

    // 1. Vertical bulkhead diaphragm leg (z = evalFirewallBotZ .. zShelf - bendR)
    //    Overlaps steel turret-box mounting flanges by +18 mm per side for Avdel riveting.
    appendSurface(fwPos, fwIdx, 32, 22, (u, v) => {
      const sY = -1 + 2 * u; // -1 (RH) .. +1 (LH)
      const zApprox = zFloorAtFold + (zShelf - bendR - zFloorAtFold) * v;
      const halfW = evalYBoxIn(zApprox) + 18;
      const y = sY * halfW;
      const zBot = evalFirewallBotZ(Math.abs(y));
      const zTop = zShelf - bendR;
      const z = zBot + (zTop - zBot) * v;
      // Subtle period hand-cut 18 SWG sheet-metal oil-canning (±1.2 mm across central span)
      const oilCan =
        1.2 *
        Math.sin(sY * Math.PI * 2.5) *
        Math.sin(v * Math.PI) *
        (1 - sm(0.75, 0.98, Math.abs(sY)));
      return [xFold + oilCan, z, y];
    });

    // 2. Single crisp 90° brake-press fold (R = 6 mm) along top of bulkhead into parcel shelf
    appendSurface(fwPos, fwIdx, 32, 6, (u, v) => {
      const sY = -1 + 2 * u;
      const halfW = evalYBoxIn(zShelf) + 18; // 446 mm at fold
      const y = sY * halfW;
      const ang = v * (Math.PI * 0.5); // 0 = vertical (+X face) -> PI/2 = horizontal (+Z face)
      const x = xFold - bendR + Math.cos(ang) * bendR;
      const z = zShelf - bendR + Math.sin(ang) * bendR;
      return [x, z, y];
    });

    // 3. Horizontal parcel shelf leg (x = xFold - bendR .. xShelfRear, z = zShelf)
    //    Cut roughly around the shock absorber turret box tops & inner C-pillars
    const evalShelfHalfW = (x: number): number => {
      // Steps out from the central bulkhead fold (446 mm) onto the turret box tops (656 mm),
      // with subtle hand-trimmed relief notch over the turret zone (-955..-1,095) and C-pillar taper
      const frontStepOut = sm(898, 922, -x);
      const rearTaper = sm(1080, 1246, -x);
      const turretNotch =
        18 * sm(955, 978, -x) * (1 - sm(1082, 1105, -x));
      return 446 + 212 * frontStepOut - 22 * rearTaper - turretNotch;
    };
    appendSurface(fwPos, fwIdx, 28, 28, (u, v) => {
      const x = xFold - bendR + (xShelfRear - (xFold - bendR)) * v;
      const halfW = evalShelfHalfW(x);
      const y = (-1 + 2 * u) * halfW;
      const oilCan = 0.8 * Math.sin(u * Math.PI * 3) * Math.sin(v * Math.PI);
      return [x, zShelf + oilCan, y];
    });

    // 4. Turned-up rear sealing lip against lower backlight deck (+14 mm)
    appendSurface(fwPos, fwIdx, 24, 2, (u, v) => {
      const halfW = evalShelfHalfW(xShelfRear);
      const y = (-1 + 2 * u) * halfW;
      return [xShelfRear, zShelf + 14 * v, y];
    });

    // 5. Lower forward-turned riveted bottom lip seating on Boot Floor / Axle Arch (18 mm flange)
    appendSurface(fwPos, fwIdx, 28, 2, (u, v) => {
      const halfW = evalYBoxIn(zFloorAtFold) + 18;
      const y = (-1 + 2 * u) * halfW;
      const zBot = evalFirewallBotZ(Math.abs(y));
      return [xFold + 18 * v, zBot, y];
    });

    // 6. 1/8" Aircraft Avdel / Pop Rivet Rows (facing cockpit along perimeter lap joints)
    for (const side of [-1, 1] as const) {
      for (let i = 0; i < 8; i++) {
        const t = (i + 0.5) / 8;
        const zR = zFloorAtFold + 38 + (zShelf - 26 - (zFloorAtFold + 38)) * t;
        const yR = side * (evalYBoxIn(zR) + 9);
        appendRivet(fwPos, fwIdx, xFold + 0.8, zR, yR, 'x+');
      }
    }
    for (let i = 0; i < 11; i++) {
      const sY = -0.92 + (1.84 * i) / 10;
      const yTop = sY * (evalYBoxIn(zShelf) + 4);
      appendRivet(fwPos, fwIdx, xFold - 16, zShelf + 0.8, yTop, 'z+');
      const yBot = sY * (evalYBoxIn(zFloorAtFold) + 4);
      appendRivet(fwPos, fwIdx, xFold + 9, evalFirewallBotZ(Math.abs(yBot)) + 0.8, yBot, 'z+');
    }

    const fwGeo = trackGeo(new THREE.BufferGeometry());
    fwGeo.setAttribute('position', new THREE.Float32BufferAttribute(fwPos, 3));
    fwGeo.setIndex(fwIdx);
    fwGeo.computeVertexNormals();
    const matDural = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xcbd2da, // Raw brushed 18 SWG soft duraluminium (before painting, per p.22)
        roughness: 0.34,
        metalness: 0.76,
        side: THREE.DoubleSide,
      })
    );
    const fwMesh = new THREE.Mesh(fwGeo, matDural);
    fwMesh.name = 'escort-mk2-rear-firewall-bulkhead';
    fwMesh.receiveShadow = true;
    fwMesh.castShadow = true;
    group.add(fwMesh);

    // -----------------------------------------------------------------------
    // B. Left & Right Fabricated Steel Turret-Encircling Box Sections + Outer Wing Closing Plates
    //    (Ford Rally Prep Manual Sec 2.7: "box section encircling the turrets" + RS 9052812/9052813)
    // -----------------------------------------------------------------------
    const xBoxFront = xFold - 2; // -897 mm (seats directly behind riveted aluminium diaphragm)
    const xBoxRear = -1140; // cleanly behind Ø120 mm turret (-1,084 mm)
    const yOuterClose = bodyW - 28; // 762 mm — seals cleanly inside steel rear quarter panel

    for (const sign of [1, -1] as const) {
      const bxPos: number[] = [];
      const bxIdx: number[] = [];

      // 1. Inboard vertical box wall (tapers 466 -> 428 mm to clear 6° inward-leaning shock turret)
      appendSurface(bxPos, bxIdx, 14, 14, (u, v) => {
        const x = xBoxFront + (xBoxRear - xBoxFront) * u;
        const zBot = evalBootZ(x);
        const zTop = zShelf - 2;
        const z = zBot + (zTop - zBot) * v;
        const absY = evalYBoxIn(z);
        return [x, z, sign * absY];
      });

      // 2. Front vertical box bulkhead cheek (x = xBoxFront, pierced for rear rollcage backstay at |y|=533, z=622)
      appendSurface(
        bxPos,
        bxIdx,
        18,
        14,
        (u, v) => {
          const absY = evalYBoxIn(zShelf - 2) + (yOuterClose - evalYBoxIn(zShelf - 2)) * u;
          const zBot =
            absY < 474
              ? zFloorAtFold
              : Math.max(zFloorAtFold, evalTubDrumZ(xBoxFront) - 6);
          const zTop = zShelf - 2 - 12 * sm(655, yOuterClose, absY);
          const z = zBot + (zTop - zBot) * v;
          const yClamped = Math.max(evalYBoxIn(z), absY);
          return [xBoxFront, z, sign * yClamped];
        },
        (uM, vM) => {
          const absYM = evalYBoxIn(zShelf - 2) + (yOuterClose - evalYBoxIn(zShelf - 2)) * uM;
          const zBotM =
            absYM < 474
              ? zFloorAtFold
              : Math.max(zFloorAtFold, evalTubDrumZ(xBoxFront) - 6);
          const zTopM = zShelf - 2 - 12 * sm(655, yOuterClose, absYM);
          const zM = zBotM + (zTopM - zBotM) * vM;
          // Clean Ø54 mm pass-through notch for rear rollcage backstay landing on shock tower plate
          if (Math.hypot(absYM - 533, zM - 622) < 27) return true;
          return false;
        }
      );

      // 3. Aft vertical box closing wall behind turret (x = xBoxRear, trimmed down to rolled wheel tub drum)
      appendSurface(bxPos, bxIdx, 14, 10, (u, v) => {
        const absY = evalYBoxIn(zShelf - 2) + (yOuterClose - evalYBoxIn(zShelf - 2)) * u;
        const zBot =
          absY < 474
            ? evalBootZ(xBoxRear)
            : Math.max(evalBootZ(xBoxRear), evalTubDrumZ(xBoxRear) - 6);
        const zTop = zShelf - 2 - 12 * sm(655, yOuterClose, absY);
        const z = zBot + (zTop - zBot) * v;
        const yClamped = Math.max(evalYBoxIn(z), absY);
        return [xBoxRear, z, sign * yClamped];
      });

      // 4. Horizontal welded top cap plate bridging turret box under aluminium parcel shelf (z = zShelf - 2)
      appendSurface(bxPos, bxIdx, 12, 12, (u, v) => {
        const x = xBoxFront + (xBoxRear - xBoxFront) * u;
        const yIn = evalYBoxIn(zShelf - 2);
        const absY = yIn + (660 - yIn) * v;
        return [x, zShelf - 2, sign * absY];
      });

      // 5. Outer Wheel-Arch-to-Quarter Fireproof Closing Plate (RS 9052812 RH / 9052813 LH)
      //    Seals the gap between the top of the custom wheel tub and the outer rear quarter panel
      appendSurface(bxPos, bxIdx, 16, 6, (u, v) => {
        const x = xBoxFront + (-1195 - xBoxFront) * u;
        const absY = 656 + (yOuterClose - 656) * v;
        const zBase = Math.max(evalBootZ(x) + 40, evalTubDrumZ(x) - 10);
        const zTop = zShelf - 4 - 14 * v;
        const z = zBase + (zTop - zBase) * (1 - 0.18 * v);
        return [x, Math.min(zTop, z), sign * absY];
      });

      const bxGeo = trackGeo(new THREE.BufferGeometry());
      bxGeo.setAttribute('position', new THREE.Float32BufferAttribute(bxPos, 3));
      bxGeo.setIndex(bxIdx);
      bxGeo.computeVertexNormals();
      const matBx = trackMat(
        new THREE.MeshStandardMaterial({
          color: 0x646e7c, // Bare fabricated mild steel side box sections
          roughness: 0.46,
          metalness: 0.56,
          side: THREE.DoubleSide,
        })
      );
      const bxMesh = new THREE.Mesh(bxGeo, matBx);
      bxMesh.name = `escort-mk2-rear-turret-box-${sign === 1 ? 'left' : 'right'}`;
      bxMesh.receiveShadow = true;
      bxMesh.castShadow = true;
      group.add(bxMesh);
    }
  }

  // Stamped Escort Mk2 Complete Rear Back Panel (Magnum 25-19-65-0) — Full Inner & Outer Stamping
  // Built directly from the user's inside (top) and outer face (bottom) reference illustrations:
  //   - Outer face: bowed Mk2 transom profile nested strictly inside painted rear fascia (+12 mm inboard),
  //     upper stepped bootlid brow with raised outer corner ears, deep recessed left & right rectangular tail-lamp
  //     pockets with pierced bulb openings & central vertical mounting bridge, wide central trapezoidal number-plate
  //     well with angled side cheeks & twin mounting holes, full-width horizontal bumper crease, twin rectangular
  //     rear bumper-iron pockets (|y| = 425..535 mm), and swept lower rear valance with faceted corner returns.
  //   - Inside face (boot-facing): folded full-width upper bootlid weatherstrip gutter channel, upper boxed inner
  //     slam cross-rail with 6 pierced oval lightening slots (3 LH + 3 RH), heavy central boot-lock striker housing
  //     tapering into the iconic inverted-V / teardrop embossed stiffener, contoured inner lamp-pocket surrounds,
  //     and lower horizontal boot-floor weld flange mating flush with escort-mk2-boot-floor at x = -1,764 mm.
  {
    const bpPos: number[] = [];
    const bpIdx: number[] = [];

    const cl01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
    const sm = (e0: number, e1: number, xv: number) => {
      const tt = cl01((xv - e0) / Math.max(1e-6, e1 - e0));
      return tt * tt * (3 - 2 * tt);
    };

    const appendSurface = (
      segU: number,
      segV: number,
      evalPt: (u: number, v: number) => [number, number, number],
      skipCell?: (uM: number, vM: number) => boolean
    ) => {
      const baseV = bpPos.length / 3;
      const stride = segV + 1;
      for (let iu = 0; iu <= segU; iu++) {
        const u = iu / segU;
        for (let iv = 0; iv <= segV; iv++) {
          const v = iv / segV;
          const [ex, ez, ey] = evalPt(u, v);
          const pt = toScene(ex, ez, ey);
          bpPos.push(pt.x, pt.y, pt.z);
        }
      }
      for (let iu = 0; iu < segU; iu++) {
        const uM = (iu + 0.5) / segU;
        for (let iv = 0; iv < segV; iv++) {
          const vM = (iv + 0.5) / segV;
          if (skipCell && skipCell(uM, vM)) continue;
          const a = baseV + iu * stride + iv;
          const b = a + 1;
          const c = a + stride;
          const d = c + 1;
          bpIdx.push(a, b, d, a, d, c);
        }
      }
    };

    const zBotMin = 192;
    const zTopBase = 622; // +10 mm raised corner ears at |y| > 640 mm -> 632 mm (clears 637 mm transom top)

    // Outer fascia reference X at (y, z) + 12 mm strict inboard nesting offset
    const evalBackBaseX = (absY: number, z: number): number => {
      const u = Math.min(1, absY / bodyW);
      const xOuter = tailCenterX + rearValanceTuckAtZ(z) - (tailCenterX - tailCornerX) * u * u;
      return xOuter + 12;
    };

    const evalHalfWAtZ = (z: number): number => {
      // Strictly inside rear quarter skin from lower valance (732 mm) to upper corner (752 mm)
      return 732 + 20 * sm(192, 340, z);
    };

    const evalTopZAtY = (absY: number): number => {
      // Gentle centre crown + raised outer corner ears matching both top & bottom reference illustrations
      const cornerEar = 10 * sm(635, 725, absY);
      return zTopBase + cornerEar;
    };

    // 1. Main Stamped Outer Back Panel Skin (z = 192 .. 622/632 mm, full width)
    //    Includes all recessed/embossed outer pressings (presses +X forward into boot, never protruding -X!)
    appendSurface(
      96,
      54,
      (u, v) => {
        const sY = -1 + 2 * u;
        const absYApprox = Math.abs(sY) * 748;
        const zTop = evalTopZAtY(absYApprox);
        const z = zBotMin + (zTop - zBotMin) * v;
        const halfW = evalHalfWAtZ(z);
        const y = sY * halfW;
        const ay = Math.abs(y);

        let x = evalBackBaseX(ay, z);

        // 1a. Upper horizontal stepped bootlid brow channel (z = 595..624 mm)
        const upperBrow = sm(592, 608, z) * (1 - sm(622, 632, z));
        x += 12 * upperBrow;

        // 1b. Left & Right Recessed Rectangular Tail-Lamp Pockets (|y| = 540..730 mm, z = 420..566 mm)
        const lampY = sm(528, 550, ay) * (1 - sm(718, 742, ay));
        const lampZ = sm(412, 430, z) * (1 - sm(556, 574, z));
        const lampPocket = lampY * lampZ;
        // Central vertical stamped mounting bridge inside each lamp pocket (visible in both photos)
        const lampBridge = (1 - sm(10, 22, Math.abs(ay - 636))) * lampZ;
        x += 28 * lampPocket - 10 * lampBridge;

        // 1c. Central Wide Trapezoidal Recessed Number-Plate Well (angled side cheeks, flat central recess)
        const wellHalfWAtZ = 312 + 34 * cl01((z - 406) / (576 - 406)); // tapers wider at top -> narrower at bottom!
        const plateWellY = 1 - sm(wellHalfWAtZ - 16, wellHalfWAtZ + 12, ay);
        const plateWellZ = sm(400, 416, z) * (1 - sm(568, 584, z));
        const plateWell = plateWellY * plateWellZ;
        // Inner slightly raised rectangular licence-plate mounting boss (|y| <= 178 mm, z = 442..534 mm)
        const plateBoss =
          (1 - sm(170, 186, ay)) * sm(436, 448, z) * (1 - sm(528, 540, z));
        x += 18 * plateWell - 4 * plateBoss;

        // 1d. Full-width horizontal bumper crease / step below tail lamps & plate well (z = 344..382 mm)
        const bumperCrease = sm(340, 354, z) * (1 - sm(376, 392, z));
        x += 6 * bumperCrease;

        // 1e. Twin Rectangular Rear Bumper-Iron Mounting Pockets (|y| = 428..532 mm, z = 264..304 mm)
        const bIronY = sm(422, 434, ay) * (1 - sm(524, 538, ay));
        const bIronZ = sm(258, 268, z) * (1 - sm(298, 310, z));
        x += 24 * bIronY * bIronZ;

        // 1f. Lower Swept Corner Quarter-Valance Angled Facet Recesses (|y| = 415..735 mm, z = 192..262 mm)
        const cornerSlopeY = sm(405, 485, ay) * (1 - sm(715, 740, ay));
        const cornerSlopeZ = 1 - sm(246, 268, z);
        const cornerFacet = cornerSlopeY * cornerSlopeZ;
        // Diagonal bevel facet sweeping smoothly up from outer bottom corner toward bumper-iron pocket
        const diagCrease = sm(0, 1, ((ay - 430) / 290) * 0.75 + ((260 - z) / 68) * 0.45);
        x += 22 * cornerFacet * (0.45 + 0.55 * diagCrease);

        return [x, z, y];
      },
      (uM, vM) => {
        const sYM = -1 + 2 * uM;
        const absYApprox = Math.abs(sYM) * 748;
        const zTopM = evalTopZAtY(absYApprox);
        const zM = zBotMin + (zTopM - zBotMin) * vM;
        const halfWM = evalHalfWAtZ(zM);
        const yM = sYM * halfWM;
        const ayM = Math.abs(yM);

        // Pierced twin bulb-holder openings flanking central bridge inside each tail-lamp pocket
        if (zM > 448 && zM < 534) {
          if ((ayM > 566 && ayM < 614) || (ayM > 658 && ayM < 704)) return true;
        }
        // Pierced rectangular bumper-iron pass-through slots inside twin bumper pockets
        if (ayM > 466 && ayM < 498 && zM > 274 && zM < 294) return true;
        // Twin small licence-plate mounting holes inside central boss
        if (Math.hypot(ayM - 142, zM - 492) < 6) return true;
        // Small lower right-side wiring/drain aperture matching photo
        if (Math.hypot(yM + 545, zM - 322) < 7) return true;
        return false;
      }
    );

    // 2. Inside Face: Upper Folded Bootlid Weatherstrip Gutter Channel (z = 618..634 mm, +36 mm into boot)
    appendSurface(56, 4, (u, v) => {
      const sY = -1 + 2 * u;
      const halfW = 750;
      const y = sY * halfW;
      const ay = Math.abs(y);
      const zTop = evalTopZAtY(ay);
      const x0 = evalBackBaseX(ay, zTop) + 10;
      // U-channel gutter profile: rear lip -> trough bottom -> forward boot-seal upright lip
      const gutterProfile: Array<[number, number]> = [
        [0, 0],
        [8, -10],
        [24, -10],
        [32, -2],
        [36, 4],
      ];
      const idxF = v * (gutterProfile.length - 1);
      const i0 = Math.min(gutterProfile.length - 2, Math.floor(idxF));
      const frac = idxF - i0;
      const dx = gutterProfile[i0][0] + (gutterProfile[i0 + 1][0] - gutterProfile[i0][0]) * frac;
      const dz = gutterProfile[i0][1] + (gutterProfile[i0 + 1][1] - gutterProfile[i0][1]) * frac;
      return [x0 + dx, zTop + dz, y];
    });

    // 3. Inside Face: Upper Boxed Inner Slam Cross-Rail with 6 Elongated Oval Lightening Slots (top photo!)
    //    Spans full width between tail-lamp pockets (|y| <= 738 mm, z = 564..616 mm), projecting +34 mm forward into boot
    appendSurface(
      72,
      10,
      (u, v) => {
        const sY = -1 + 2 * u;
        const y = sY * 738;
        const ay = Math.abs(y);
        // Drops gently around outer tail-lamp pockets matching the swooping inner rail contour in top photo!
        const lampDrop = 36 * sm(510, 560, ay);
        const zBot = 568 - lampDrop;
        const zTop = 616 - 10 * sm(525, 575, ay) + 10 * sm(655, 725, ay);
        const z = zBot + (zTop - zBot) * v;
        // Hat-section cross-rail depth: welds flush at top & bottom flanges, stands +34 mm proud in middle
        const standOff = sm(0.0, 0.2, v) * (1 - sm(0.82, 1.0, v));
        const lockBulge = 12 * (1 - sm(45, 82, ay));
        const x = evalBackBaseX(ay, z) + 12 + (32 + lockBulge) * standOff;
        return [x, z, y];
      },
      (uM, vM) => {
        const yM = (-1 + 2 * uM) * 738;
        const ayM = Math.abs(yM);
        // 6 elongated oval lightening/access slots along upper inner slam rail (3 LH + 3 RH, exact match to top photo)
        if (vM > 0.34 && vM < 0.68) {
          for (const slotY of [182, 314, 446]) {
            if (Math.abs(ayM - slotY) < 42) return true;
          }
          // Outer lamp-access cutout inside each outer rail drop
          if (ayM > 596 && ayM < 658) return true;
        }
        return false;
      }
    );

    // 4. Inside Face: Central Boot-Lock Striker Housing & Inverted-V / Teardrop Embossed Stiffener (top photo!)
    //    Spans z = 392..616 mm dead centre (|y| <= 76 mm at top tapering down to 30 mm teardrop tip at bottom)
    appendSurface(
      18,
      24,
      (u, v) => {
        const sY = -1 + 2 * u;
        const z = 392 + (616 - 392) * v;
        // Wide trapezoidal lock housing at top (74 mm half-width) tapering into teardrop V-brace (34 mm)
        const halfW = 24 + 52 * Math.pow(v, 1.15);
        const y = sY * halfW;
        const ay = Math.abs(y);
        const wallStand = (1 - sm(0.68, 1.0, Math.abs(sY))) * sm(0.0, 0.14, v);
        // Deeper upper lock striker pocket (+46 mm) stepping down to teardrop V-channel (+26 mm)
        const depth = 26 + 20 * sm(0.64, 0.86, v);
        const x = evalBackBaseX(ay, z) + 18 + depth * wallStand;
        return [x, z, y];
      },
      (uM, vM) => {
        const sYM = -1 + 2 * uM;
        // Pierced teardrop aperture in lower V-stiffener (visible dead-centre in top photo!)
        if (vM > 0.16 && vM < 0.62 && Math.abs(sYM) < 0.44) return true;
        return false;
      }
    );

    // 5. Lower Forward Boot-Floor Seam Weld Flange (ties back panel lower valance forward to boot floor at x = -1,764 mm)
    appendSurface(48, 3, (u, v) => {
      const sY = -1 + 2 * u;
      const y = sY * 628;
      const ay = Math.abs(y);
      const zSeam = 216 - 10 * sm(440, 560, ay); // aligns cleanly with boot floor rear flange (~206..216 mm)
      const xStart = evalBackBaseX(ay, zSeam) + 12;
      const xEnd = mk2RearRailEndX; // -1,764 mm exact flush mate to escort-mk2-boot-floor!
      const x = xStart + (xEnd - xStart) * v;
      return [x, zSeam, y];
    });

    const bpGeo = trackGeo(new THREE.BufferGeometry());
    bpGeo.setAttribute('position', new THREE.Float32BufferAttribute(bpPos, 3));
    bpGeo.setIndex(bpIdx);
    bpGeo.computeVertexNormals();
    const matBp = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x87909c, // Raw stamped bare press-steel matching reference illustrations
        roughness: 0.4,
        metalness: 0.58,
        side: THREE.DoubleSide,
      })
    );
    const bpMesh = new THREE.Mesh(bpGeo, matBp);
    bpMesh.name = 'escort-mk2-rear-back-panel';
    bpMesh.receiveShadow = true;
    bpMesh.castShadow = true;
    group.add(bpMesh);
  }

  // Simplified floating steering hoop (only for body-only/standalone previews without live cockpit hardware)
  if (showStaticInteriorProps) {
    const steerGeo = trackGeo(new THREE.TorusGeometry(165, 18, 10, 22));
    steerGeo.rotateY(Math.PI / 2 + 0.25);
    const steer = new THREE.Mesh(steerGeo, matSteerRed);
    steer.name = 'escort-mk2-static-steering-hoop';
    steer.position.copy(toScene(680, 680, -330));
    group.add(steer);
  }

  const aBaseW = 62;
  const aTopW = 52;
  const bBaseW = 72;
  const bTopW = 58;
  const cBaseW = 310;
  const cTopW = 145;

  for (const sign of [1, -1] as const) {
    // Horizontal inward extrusion vector keeps top & bottom edges level and seals flush into roof & beltline
    const horizOutNormal = new THREE.Vector3(0, 0, -sign);

    const beltPt = (x: number, zOff = 0, yOff = 0): Pt3 => ({
      x,
      y: sign * (wingTopY + yOff),
      z: sampleLinear(topZPts, x) + zOff,
    });
    const roofPt = (x: number, zOff = 0, yOff = 0): Pt3 => {
      const re = roofEdgeAtX(x);
      return {
        x,
        y: sign * (re.y + yOff),
        z: re.z + zOff,
      };
    };

    const aFBot = beltPt(cowlEdgeX, -4);
    const aRBot = beltPt(cowlEdgeX - aBaseW, -4);
    const aRTop = roofPt(headerEdgeX - aTopW, 2);
    const aFTop = roofPt(headerEdgeX, 2);

    const bFBot = beltPt(bPillarX + bBaseW * 0.5, -4);
    const bRBot = beltPt(bPillarX - bBaseW * 0.5, -4);
    const bRTop = roofPt(bPillarX - bTopW * 0.5, 2);
    const bFTop = roofPt(bPillarX + bTopW * 0.5, 2);

    const cFBot = beltPt(bootFrontEdgeX + cBaseW, -4);
    const cRBot = beltPt(bootFrontEdgeX, -4);
    const cRTop = roofPt(roofRearEdgeX, 2);
    const cFTop = roofPt(roofRearEdgeX + cTopW, 2);

    // Deeply recessed Door Glass tucked behind 4-sided EPDM rubber window channels (-16 mm inset)
    const sideGlassInsetY = -16;
    const doorXs = [aRBot.x + 4, (aRBot.x + bFBot.x) * 0.5, roofPeakX - 8, bFBot.x - 4]
      .filter((x, idx, arr) => idx === 0 || Math.abs(x - arr[idx - 1]) > 4)
      .sort((a, b) => b - a);
    const doorTopXs = doorXs.map((x) => {
      const t = (aRBot.x + 4 - x) / Math.max(1, aRBot.x + 4 - (bFBot.x - 4));
      return aRTop.x + 4 + (bFTop.x - 4 - (aRTop.x + 4)) * t;
    });
    const dgStations: Pt3[][] = doorXs.map((bx, idx) => [
      beltPt(bx, -6, sideGlassInsetY),
      roofPt(doorTopXs[idx], -14, sideGlassInsetY),
    ]);
    const dgGeo = trackGeo(
      buildOrientedLoft(dgStations, sideUV, sideOut, sign, false)
    );
    const dgMesh = new THREE.Mesh(dgGeo, matGlass);
    dgMesh.name = `escort-door-glass-${sign === 1 ? 'left' : 'right'}`;
    group.add(dgMesh);

    // Deeply recessed Fixed Rear Quarter Glass tucked inside 4-sided EPDM rubber seal (-16 mm inset)
    const qgBotXs = [bRBot.x + 4, (bRBot.x + cFBot.x) * 0.5, cFBot.x - 4];
    const qgTopXs = [bRTop.x + 4, (bRTop.x + cFTop.x) * 0.5, cFTop.x - 4];
    const qgStations: Pt3[][] = qgBotXs.map((bx, idx) => [
      beltPt(bx, -6, sideGlassInsetY),
      roofPt(qgTopXs[idx], -14, sideGlassInsetY),
    ]);
    const qgGeo = trackGeo(
      buildOrientedLoft(qgStations, sideUV, sideOut, sign, false)
    );
    const qgMesh = new THREE.Mesh(qgGeo, matGlass);
    qgMesh.name = `escort-quarter-glass-${sign === 1 ? 'left' : 'right'}`;
    group.add(qgMesh);

    // Substantial boxed A-pillar (62 mm base -> 52 mm top, 30 mm deep solid body section)
    const aGeo = trackGeo(
      buildThickPlanarQuad(aRBot, aFBot, aFTop, aRTop, horizOutNormal, 30)
    );
    const aMesh = new THREE.Mesh(aGeo, matBodySolid);
    aMesh.name = sign === 1 ? 'escort-a-pillar-left' : 'escort-a-pillar-right';
    aMesh.castShadow = true;
    aMesh.receiveShadow = true;
    group.add(aMesh);

    // Substantial boxed B-pillar (72 mm base -> 58 mm top, 26 mm deep solid body section)
    const bGeo = trackGeo(
      buildThickPlanarQuad(bRBot, bFBot, bFTop, bRTop, horizOutNormal, 26)
    );
    const bMesh = new THREE.Mesh(bGeo, matBodySolid);
    bMesh.name = sign === 1 ? 'escort-b-pillar-left' : 'escort-b-pillar-right';
    bMesh.castShadow = true;
    bMesh.receiveShadow = true;
    group.add(bMesh);

    // Iconic wide swept Escort Mk2 C-pillar sail panel (310 mm base -> 145 mm top, 30 mm deep, locked to backlight!)
    const cGeo = trackGeo(
      buildThickPlanarQuad(cRBot, cFBot, cFTop, cRTop, horizOutNormal, 30)
    );
    const cMesh = new THREE.Mesh(cGeo, matBodySolid);
    cMesh.name = sign === 1 ? 'escort-c-pillar-left' : 'escort-c-pillar-right';
    cMesh.castShadow = true;
    cMesh.receiveShadow = true;
    group.add(cMesh);

    // Painted upper roof cantrail / door-frame steel header band dropping 22 mm below roofline
    // (period 1970s Escort windows never reached flush up to the drip rail!)
    const cantrailXs = [cRTop.x, cFTop.x, bRTop.x, bFTop.x, roofPeakX - 8, aRTop.x, aFTop.x]
      .sort((a, b) => a - b);
    const cantrailDrop = 22;
    for (let ci = 0; ci < cantrailXs.length - 1; ci++) {
      const x0 = cantrailXs[ci];
      const x1 = cantrailXs[ci + 1];
      if (Math.abs(x1 - x0) < 2) continue;
      const crGeo = trackGeo(
        buildThickPlanarQuad(
          roofPt(x0, -cantrailDrop, 0),
          roofPt(x1, -cantrailDrop, 0),
          roofPt(x1, 2, 0),
          roofPt(x0, 2, 0),
          horizOutNormal,
          24
        )
      );
      group.add(new THREE.Mesh(crGeo, matBodySolid));
    }

    // Full 4-sided matte EPDM window sealing rubbers framing BOTH door window & fixed rear quarter window:
    // 1. Vertical pillar rubber channels (A-pillar trailing, B-pillar front & rear, C-pillar leading)
    const rubberSideW = 20;
    const verticalSeals: Array<[number, number, number]> = [
      [aRBot.x - rubberSideW * 0.45, aRTop.x - rubberSideW * 0.45, rubberSideW],
      [bFBot.x + rubberSideW * 0.45, bFTop.x + rubberSideW * 0.45, rubberSideW],
      [bRBot.x - rubberSideW * 0.45, bRTop.x - rubberSideW * 0.45, rubberSideW],
      [cFBot.x + rubberSideW * 0.45, cFTop.x + rubberSideW * 0.45, rubberSideW],
    ];
    for (const [bxBot, bxTop, wMm] of verticalSeals) {
      const gGeo = trackGeo(
        buildThickPlanarQuad(
          beltPt(bxBot - wMm * 0.5, -2, -1),
          beltPt(bxBot + wMm * 0.5, -2, -1),
          roofPt(bxTop + wMm * 0.5, -cantrailDrop + 4, -1),
          roofPt(bxTop - wMm * 0.5, -cantrailDrop + 4, -1),
          horizOutNormal,
          22
        )
      );
      const gMesh = new THREE.Mesh(gGeo, matWindowRubber);
      gMesh.name = `escort-side-rubber-vert-${sign === 1 ? 'left' : 'right'}`;
      group.add(gMesh);
    }

    // 2. Upper cantrail EPDM window channel rubber (20 mm band below painted cantrail framing top of glass)
    const topRubberSpans: Array<number[]> = [
      [bFTop.x, roofPeakX - 8, aRTop.x].sort((a, b) => a - b),
      [cFTop.x, bRTop.x].sort((a, b) => a - b),
    ];
    for (const span of topRubberSpans) {
      for (let si = 0; si < span.length - 1; si++) {
        const x0 = span[si];
        const x1 = span[si + 1];
        if (Math.abs(x1 - x0) < 2) continue;
        const trGeo = trackGeo(
          buildThickPlanarQuad(
            roofPt(x0, -cantrailDrop - 19, -2),
            roofPt(x1, -cantrailDrop - 19, -2),
            roofPt(x1, -cantrailDrop + 2, -2),
            roofPt(x0, -cantrailDrop + 2, -2),
            horizOutNormal,
            22
          )
        );
        const trMesh = new THREE.Mesh(trGeo, matWindowRubber);
        trMesh.name = `escort-side-rubber-top-${sign === 1 ? 'left' : 'right'}`;
        group.add(trMesh);
      }
    }

    // 3. Lower waist EPDM weatherstrip / glass scraper rubber (18 mm bold rubber band along beltline)
    const sealXs = [cFBot.x, bPillarX, aRBot.x];
    for (let si = 0; si < sealXs.length - 1; si++) {
      const x0 = sealXs[si];
      const x1 = sealXs[si + 1];
      const waistSealGeo = trackGeo(
        buildThickPlanarQuad(
          beltPt(x0, -4, 1),
          beltPt(x1, -4, 1),
          beltPt(x1, 15, 1),
          beltPt(x0, 15, 1),
          horizOutNormal,
          24
        )
      );
      const wMesh = new THREE.Mesh(waistSealGeo, matWindowRubber);
      wMesh.name = `escort-side-rubber-waist-${sign === 1 ? 'left' : 'right'}`;
      group.add(wMesh);
    }

    // Subtle natural 2-door shut lines conforming to the curved side skin (leading, trailing & lower sill)
    {
      const doorFrontX = cowlEdgeX - 4;
      const doorRearX = bPillarX - 18;
      const doorColF = sampleSideColumn(doorFrontX);
      const doorColR = sampleSideColumn(doorRearX);
      const doorSideNormal = new THREE.Vector3(0, 0, -sign);
      const liftPt = (p: Pt3) => toScene(p.x, p.z, sign * (p.y + 1.4));
      addSubtlePanelGap(doorColF.map(liftPt), `escort-mk2-door-gap-front-${sign === 1 ? 'left' : 'right'}`, 1.7, doorSideNormal);
      addSubtlePanelGap(doorColR.map(liftPt), `escort-mk2-door-gap-rear-${sign === 1 ? 'left' : 'right'}`, 1.7, doorSideNormal);
      const botF = doorColF[doorColF.length - 1];
      const botR = doorColR[doorColR.length - 1];
      const sillZ = Math.max(botF.z, botR.z) + 28;
      const sillPts: THREE.Vector3[] = [];
      for (let i = 0; i <= 4; i++) {
        const sx = doorRearX + ((doorFrontX - doorRearX) * i) / 4;
        const sc = sampleSideColumn(sx);
        const midBot = sc[sc.length - 1];
        const midVal = sc[sc.length - 2];
        const tS = Math.max(0, Math.min(1, (sillZ - midBot.z) / Math.max(1, midVal.z - midBot.z)));
        sillPts.push(toScene(sx, sillZ, sign * (midBot.y + (midVal.y - midBot.y) * tS + 1.4)));
      }
      addSubtlePanelGap(sillPts, `escort-mk2-door-gap-sill-${sign === 1 ? 'left' : 'right'}`, 1.6, doorSideNormal);
    }

    // Curved roof rain drip rail following exact arched roofline from A-pillar to C-pillar
    const dripPts = [headerEdgeX, roofPeakX - 8, roofRearEdgeX].map((rx) => {
      const re = roofEdgeAtX(rx);
      return toScene(rx, re.z, sign * (re.y + 4));
    });
    const dripCurve = new THREE.CatmullRomCurve3(dripPts);
    const dripGeo = trackGeo(new THREE.TubeGeometry(dripCurve, 12, 7, 6, false));
    group.add(new THREE.Mesh(dripGeo, matTrimBlack));

    // Door handle & mirror
    const handle = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(110, 32, 18)), matTrimBlack);
    handle.position.copy(toScene(10, 610, sign * (bodyW + 14)));
    group.add(handle);

    const mirBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(72, 68, 120)), matTrimBlack);
    mirBody.position.copy(toScene(840, 738, sign * (bodyW + 62)));
    group.add(mirBody);

    // Works Rally door number (outward-facing exterior decal only — never bleeds inside cabin)
    if (livery === 'rally-livery' && doorNumTex) {
      const sideRotY = sign === 1 ? Math.PI : 0;
      const dnGeo = trackGeo(new THREE.PlaneGeometry(340, 340));
      dnGeo.rotateY(sideRotY);
      const dn = new THREE.Mesh(dnGeo, makeDecalMat(doorNumTex));
      dn.name = `escort-mk2-door-roundel-${sign === 1 ? 'left' : 'right'}`;
      dn.position.copy(toScene(220, 445, sign * (bodyW + 12)));
      group.add(dn);
    }

    // Rear quarter RS 1800 script badge (outward-facing exterior decal only — never bleeds inside cabin)
    if (livery === 'rally-livery' && rs1800Tex) {
      const sideRotY = sign === 1 ? Math.PI : 0;
      const badgeGeo = trackGeo(new THREE.PlaneGeometry(340, 82));
      badgeGeo.rotateY(sideRotY);
      const badge = new THREE.Mesh(badgeGeo, makeDecalMat(rs1800Tex));
      badge.name = `escort-mk2-rs1800-badge-${sign === 1 ? 'left' : 'right'}`;
      badge.position.copy(toScene(-1560, 520, sign * (bodyW + 12)));
      group.add(badge);
    }
  }

  // ------------------------------------------------------------------
  // 5. Iconic Mk2 RS1800 Front Fascia: Full-Width Grille, Twin 7" Headlamps,
  //    4 Cibie Oscar Spotlights & Group 4 Chin Air Dam
  // ------------------------------------------------------------------
  // Curved Mk2 full-width front grille conforming to the nose sweep (0 gap at corners)
  const noseFrontXAtY = (yAbs: number): number => {
    const u = Math.min(1, yAbs / bodyW);
    return noseCenterX - noseSweep * u * u;
  };
  {
    const grilleHalfW = bodyW - 60;
    const grilleH = 178;
    const grilleCols = 20;
    const gPos: number[] = [];
    const gUv: number[] = [];
    const gIdx: number[] = [];
    for (let i = 0; i <= grilleCols; i++) {
      const t = i / grilleCols;
      const yVal = -grilleHalfW + 2 * grilleHalfW * t;
      const gx = noseFrontXAtY(Math.abs(yVal)) + 4.5;
      const vBot = toScene(gx, 472 - grilleH * 0.5, yVal);
      const vTop = toScene(gx, 472 + grilleH * 0.5, yVal);
      gPos.push(vBot.x, vBot.y, vBot.z, vTop.x, vTop.y, vTop.z);
      gUv.push(1 - t, 0, 1 - t, 1);
    }
    for (let i = 0; i < grilleCols; i++) {
      const a = i * 2;
      const b = a + 1;
      const c = a + 2;
      const d = a + 3;
      gIdx.push(a, b, d, a, d, c);
    }
    const grilleGeo = trackGeo(new THREE.BufferGeometry());
    grilleGeo.setAttribute('position', new THREE.Float32BufferAttribute(gPos, 3));
    grilleGeo.setAttribute('uv', new THREE.Float32BufferAttribute(gUv, 2));
    grilleGeo.setIndex(gIdx);
    grilleGeo.computeVertexNormals();
    const grille = new THREE.Mesh(grilleGeo, matGrille);
    grille.name = 'escort-mk2-front-grille';
    group.add(grille);

    // Rounded satin-black outer grille surround moulding conforming smoothly to curved nose fascia
    // Evenly subdivides straight spans and uses chordal spline (0 mm overshoot, 0 fascia clipping)
    const frameW = grilleHalfW * 2 + 12;
    const frameH = grilleH + 12;
    const framePts2D = sampleRoundedRectPerimeter2D(frameW, frameH, 22, 60, 6);
    const framePts3D = framePts2D.map((p) => {
      const gx = noseFrontXAtY(Math.abs(p.x)) + 6.5;
      return toScene(gx, 472 + p.y, p.x);
    });
    const frameCurve = new THREE.CatmullRomCurve3(framePts3D, true, 'chordal', 0.0);
    const frameGeo = trackGeo(new THREE.TubeGeometry(frameCurve, 96, 6.5, 6, true));
    const frameMesh = new THREE.Mesh(frameGeo, matTrimBlack);
    frameMesh.name = 'escort-mk2-grille-surround';
    group.add(frameMesh);
  }

  // Selectable front chin spoiler: sculpted wrap-around RS Mexico / Gr.4 integrated bib,
  // low-profile satin-black Mexico chin lip, or clean bare valance
  if (frontSpoiler !== 'none') {
    const spGrp = new THREE.Group();
    spGrp.name = 'escort-mk2-front-spoiler';
    spGrp.userData.frontSpoiler = frontSpoiler;

    const isBib = frontSpoiler === 'gr4-airdam';
    const isStandardArch = archFlare === 'standard-steel';
    const xArchStop = isStandardArch ? frontAxleX + archR + 6 : frontAxleX + archR + 20;
    const yCornerStart = bodyW - 64; // 726 mm tracks real upper valance corner without cutting inside it
    const ySideBase = bodyW - 8; // 782 mm wraps cleanly outside the tucked lower wing skin
    const yArchEnd = isStandardArch
      ? bodyW - 10
      : Math.min(frontArchW - 18, bodyW + 34);

    // Build half plan-view curve (y = 0 centerline -> rounded front sweep -> corner arc -> tapered wing return)
    type PlanSample = { x: number; y: number; flareScale: number; centerT: number };
    const halfPlan: PlanSample[] = [];
    const frontSteps = 10;
    for (let i = 0; i <= frontSteps; i++) {
      const t = i / frontSteps;
      const y = t * yCornerStart;
      const uNose = y / ySideBase;
      const x = noseCenterX - (noseSweep + 4) * Math.pow(uNose, 2.05);
      halfPlan.push({ x, y, flareScale: 1.0, centerT: 1 - t * t });
    }

    const p0 = halfPlan[halfPlan.length - 1];
    const p1 = { x: noseCornerX + 6, y: ySideBase + 4 };
    const p2 = { x: noseCornerX - 48, y: ySideBase };
    const cornerSteps = 9;
    for (let i = 1; i <= cornerSteps; i++) {
      const t = i / cornerSteps;
      const omt = 1 - t;
      halfPlan.push({
        x: omt * omt * p0.x + 2 * omt * t * p1.x + t * t * p2.x,
        y: omt * omt * p0.y + 2 * omt * t * p1.y + t * t * p2.y,
        flareScale: 1.0 - 0.3 * (t * t * (3 - 2 * t)),
        centerT: 0,
      });
    }

    const sideSteps = 6;
    const endFlare = isStandardArch ? 0.08 : 0.22;
    for (let i = 1; i <= sideSteps; i++) {
      const t = i / sideSteps;
      const st = t * t * (3 - 2 * t);
      halfPlan.push({
        x: p2.x + (xArchStop - p2.x) * t,
        y: ySideBase + (yArchEnd - ySideBase) * st,
        flareScale: 0.7 + (endFlare - 0.7) * st,
        centerT: 0,
      });
    }

    // Mirror into one continuous U-shaped curve from right arch (-y) -> nose (0) -> left arch (+y)
    const fullPlan: PlanSample[] = [
      ...halfPlan
        .slice(1)
        .reverse()
        .map((pt) => ({ ...pt, y: -pt.y })),
      ...halfPlan,
    ];

    const planNormals = fullPlan.map((_, idx) => {
      const prev = fullPlan[Math.max(0, idx - 1)];
      const next = fullPlan[Math.min(fullPlan.length - 1, idx + 1)];
      const tx = next.x - prev.x;
      const ty = next.y - prev.y;
      const len = Math.hypot(tx, ty) || 1;
      return { nx: ty / len, ny: -tx / len };
    });

    // Authentic Repliglass / Alfa Motorsport RS Mexico & Gr.4 GRP cross-section:
    // lush rounded upper roll hugging the tucked-under lower valance -> deep concave waist
    // (strictly proud of the inward-curving steel valance at every Z!) -> bold chin lip -> closed return.
    // Tuple: [zMm, frontValanceOutMm, sideWingBaseOutMm, lipFlareOutMm, centerArchRiseMm]
    const profileSpec: Array<[number, number, number, number, number]> = isBib
      ? [
          [216, -6, -4, 0, 0], // embedded watertight inside front valance below quarter bumpers
          [206, 2, 3, 0, 0], // flush upper mounting lip
          [190, 6, 5, 0, 0], // full rounded upper bullnose roll peak
          [168, 2, 4, 0, 0], // smooth convex roll turning inward
          [144, -8, 2, 0, 0], // rounding down into recessed throat (valance is at -27 mm!)
          [120, -18, 1, 0, 0], // recessed concave waist / cove (24 mm behind roll, +19 mm proud of valance!)
          [100, -19, 1, 4, 0], // throat bottom turning crisply outward
          [80, -20, 2, 24, 0], // light-catching upper shelf of pronounced chin lip
          [56, -20, 2, 42, 2], // bold sweeping chin lip apron
          [34, -20, 2, 50, 4], // pronounced leading chin edge (+30 mm past nose datum!)
          [20, -20, 1, 48, 5], // radiused leading lip face
          [11, -22, 1, 36, 5], // rolled bottom chin radius
          [16, -96, -18, 0, 4], // solid underbody return behind tucked valance edge (x=1,891 mm)
        ]
      : [
          [152, -28, -4, 0, 0], // embedded watertight inside curved lower valance (-23.2 mm @ z=152)
          [140, -12, 2, 0, 0], // flush upper mounting flange (+16 mm proud of valance)
          [122, -16, 2, 0, 0], // rounded upper tuck
          [104, -20, 1, 2, 0], // concave throat (+27 mm proud of valance!)
          [76, -20, 2, 20, 0], // crisp upper lip shelf
          [44, -20, 2, 42, 2], // pronounced satin-black lower lip
          [22, -20, 1, 46, 3], // radiused leading edge (+26 mm past nose datum!)
          [13, -22, 1, 32, 3], // rolled bottom edge
          [16, -96, -18, 0, 2], // closed underbody return behind tucked valance edge
        ];

    const nPlan = fullPlan.length;
    const nProf = profileSpec.length;
    const posArr: number[] = [];
    const uvArr: number[] = [];
    const idxArr: number[] = [];

    for (let i = 0; i < nPlan; i++) {
      const pt = fullPlan[i];
      const { nx, ny } = planNormals[i];
      const frontW = Math.max(0, nx);
      const sideW = 1 - frontW;
      const u = i / (nPlan - 1);
      for (let k = 0; k < nProf; k++) {
        const [zBase, frontOut, sideBaseOut, flareOut, archRise] = profileSpec[k];
        const outD = frontW * frontOut + sideW * sideBaseOut + flareOut * pt.flareScale;
        const zVal = zBase + archRise * pt.centerT;
        const vScene = toScene(pt.x + nx * outD, zVal, pt.y + ny * outD);
        posArr.push(vScene.x, vScene.y, vScene.z);
        uvArr.push(u, k / (nProf - 1));
      }
    }

    // Winding (v00, v01, v11) & (v00, v11, v10) guarantees dK x dI strictly outward everywhere
    for (let i = 0; i < nPlan - 1; i++) {
      for (let k = 0; k < nProf - 1; k++) {
        const v00 = i * nProf + k;
        const v01 = i * nProf + (k + 1);
        const v10 = (i + 1) * nProf + k;
        const v11 = (i + 1) * nProf + (k + 1);
        idxArr.push(v00, v01, v11, v00, v11, v10);
      }
    }

    const spGeo = trackGeo(new THREE.BufferGeometry());
    spGeo.setAttribute('position', new THREE.Float32BufferAttribute(posArr, 3));
    spGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvArr, 2));
    spGeo.setIndex(idxArr);
    spGeo.computeVertexNormals();

    const spMat = isBib ? matBodySolid : matTrimBlack;
    const spMesh = new THREE.Mesh(spGeo, spMat);
    spMesh.name = 'escort-mk2-front-spoiler-shell';
    spMesh.castShadow = true;
    spMesh.receiveShadow = true;
    spGrp.add(spMesh);

    // Closed rear end-caps sealing both wheel-arch returns cleanly into the lower wings
    const capPos: number[] = [];
    const pushSpoilerEndCap = (ringIdx: number, flip: boolean) => {
      const ringPts: THREE.Vector3[] = [];
      for (let k = 0; k < nProf; k++) {
        const o = (ringIdx * nProf + k) * 3;
        ringPts.push(new THREE.Vector3(posArr[o], posArr[o + 1], posArr[o + 2]));
      }
      const c = new THREE.Vector3();
      for (const p of ringPts) c.add(p);
      c.multiplyScalar(1 / ringPts.length);
      for (let k = 0; k < ringPts.length - 1; k++) {
        const a = ringPts[k];
        const b = ringPts[k + 1];
        if (flip) {
          capPos.push(c.x, c.y, c.z, b.x, b.y, b.z, a.x, a.y, a.z);
        } else {
          capPos.push(c.x, c.y, c.z, a.x, a.y, a.z, b.x, b.y, b.z);
        }
      }
    };
    pushSpoilerEndCap(0, true);
    pushSpoilerEndCap(nPlan - 1, false);
    const capGeo = trackGeo(new THREE.BufferGeometry());
    capGeo.setAttribute('position', new THREE.Float32BufferAttribute(capPos, 3));
    capGeo.computeVertexNormals();
    const capMesh = new THREE.Mesh(capGeo, spMat);
    capMesh.name = 'escort-mk2-front-spoiler-endcaps';
    spGrp.add(capMesh);

    // Period Mk2 flush twin upper valance cooling slots (rounded stadium apertures with thin lip surrounds)
    if (isBib) {
      for (const slotSign of [1, -1] as const) {
        const slotY = slotSign * 136;
        const slotX = noseFrontXAtY(Math.abs(slotY));
        const slotShape = makeRoundedRectShape(178, 24, 11);
        const slotGeo = trackGeo(
          new THREE.ExtrudeGeometry(slotShape, {
            depth: 6,
            curveSegments: 5,
            bevelEnabled: true,
            bevelThickness: 2,
            bevelSize: 1.5,
            bevelSegments: 1,
          })
        );
        slotGeo.rotateY(Math.PI / 2);
        const slotMesh = new THREE.Mesh(slotGeo, matWheelWell);
        slotMesh.name = `escort-mk2-valance-slot-${slotSign > 0 ? 'left' : 'right'}`;
        slotMesh.position.copy(toScene(slotX - 2, 258, slotY));
        spGrp.add(slotMesh);

        const rimPts = sampleRoundedRectPerimeter2D(184, 30, 14, 28, 5).map((p) =>
          toScene(noseFrontXAtY(Math.abs(slotY + p.x)) + 2.8, 258 + p.y, slotY + p.x)
        );
        const rimCurve = new THREE.CatmullRomCurve3(rimPts, true, 'chordal', 0.0);
        const rimGeo = trackGeo(new THREE.TubeGeometry(rimCurve, 40, 2.8, 5, true));
        const rimMesh = new THREE.Mesh(rimGeo, matTrimBlack);
        spGrp.add(rimMesh);
      }
    }

    group.add(spGrp);
  }

  for (const sign of [1, -1] as const) {
    const sideTag = sign > 0 ? 'left' : 'right';

    // Selectable 7" round (RS1800 / Mexico / Works Gr.4) or rounded-rect square (GL / Sport / Ghia) headlamps
    const hlGrp = new THREE.Group();
    hlGrp.name = `escort-mk2-headlamp-${sideTag}`;
    hlGrp.userData.headlampStyle = headlampStyle;
    if (headlampStyle === 'square') {
      const hlY = sign * 576;
      const hlX = noseFrontXAtY(576);
      const sqBezelOuter = makeRoundedRectShape(212, 134, 20);
      sqBezelOuter.holes.push(new THREE.Path(makeRoundedRectShape(192, 114, 14).getPoints(16)));
      const sqBezelGeo = trackGeo(
        new THREE.ExtrudeGeometry(sqBezelOuter, {
          depth: 16,
          curveSegments: 5,
          bevelEnabled: true,
          bevelThickness: 3,
          bevelSize: 2.5,
          bevelSegments: 1,
        })
      );
      sqBezelGeo.rotateY(Math.PI / 2);
      const sqBezel = new THREE.Mesh(sqBezelGeo, matChrome);
      sqBezel.position.copy(toScene(hlX - 1, 472, hlY));
      hlGrp.add(sqBezel);

      const sqLensGeo = trackGeo(
        new THREE.ExtrudeGeometry(makeRoundedRectShape(192, 114, 14), {
          depth: 10,
          curveSegments: 5,
          bevelEnabled: true,
          bevelThickness: 3.5,
          bevelSize: 2,
          bevelSegments: 1,
        })
      );
      sqLensGeo.rotateY(Math.PI / 2);
      const sqLens = new THREE.Mesh(sqLensGeo, matHeadlampWarm);
      sqLens.position.copy(toScene(hlX + 3, 472, hlY));
      hlGrp.add(sqLens);
    } else {
      const hlY = sign * 580;
      const hlX = noseFrontXAtY(580);
      const hlBowl = trackGeo(new THREE.CylinderGeometry(84, 78, 22, 20, 1, true));
      hlBowl.rotateZ(Math.PI / 2);
      const hlBowlMesh = new THREE.Mesh(hlBowl, matTrimBlack);
      hlBowlMesh.position.copy(toScene(hlX + 1, 472, hlY));
      hlGrp.add(hlBowlMesh);

      const hlRing = trackGeo(new THREE.TorusGeometry(82, 10, 10, 22));
      hlRing.rotateY(Math.PI / 2);
      const hlRingMesh = new THREE.Mesh(hlRing, matChrome);
      hlRingMesh.position.copy(toScene(hlX + 11, 472, hlY));
      hlGrp.add(hlRingMesh);

      const hlLens = trackGeo(new THREE.SphereGeometry(79, 20, 8, 0, Math.PI * 2, 0, Math.PI * 0.42));
      hlLens.rotateZ(-Math.PI / 2);
      hlLens.scale(0.28, 1, 1);
      const hlLensMesh = new THREE.Mesh(hlLens, matHeadlampWarm);
      hlLensMesh.position.copy(toScene(hlX - 5, 472, hlY));
      hlGrp.add(hlLensMesh);
    }
    group.add(hlGrp);

    // Works Group 4 bumperless Mk2: rounded beveled amber indicator mounted on the curved front valance
    if (frontQuarterBumpers === 'none') {
      const indGrp = new THREE.Group();
      indGrp.name = `escort-mk2-front-indicator-${sideTag}`;
      indGrp.userData.mountLocation = 'valance';
      const indY = sign * 585;
      const indX = noseFrontXAtY(585);

      const bezelOuter = makeRoundedRectShape(156, 42, 12);
      bezelOuter.holes.push(new THREE.Path(makeRoundedRectShape(142, 30, 8).getPoints(12)));
      const bezelGeo = trackGeo(
        new THREE.ExtrudeGeometry(bezelOuter, {
          depth: 12,
          curveSegments: 4,
          bevelEnabled: true,
          bevelThickness: 2.5,
          bevelSize: 2,
          bevelSegments: 1,
        })
      );
      bezelGeo.rotateY(Math.PI / 2);
      const bezel = new THREE.Mesh(bezelGeo, matTrimBlack);
      bezel.position.copy(toScene(indX - 2, 304, indY));
      indGrp.add(bezel);

      const lensGeo = trackGeo(
        new THREE.ExtrudeGeometry(makeRoundedRectShape(142, 30, 8), {
          depth: 10,
          curveSegments: 4,
          bevelEnabled: true,
          bevelThickness: 3,
          bevelSize: 1.5,
          bevelSegments: 1,
        })
      );
      lensGeo.rotateY(Math.PI / 2);
      const lens = new THREE.Mesh(lensGeo, matAmber);
      lens.position.copy(toScene(indX + 2, 304, indY));
      indGrp.add(lens);

      group.add(indGrp);
    }

    // Selectable Cibie Oscar rally spotlights (4 quad, 2 upper pair, or none)
    const spotPositions: Array<[number, number, string]> =
      spotlightConfig === 'quad'
        ? [
            [195, 458, 'upper'],
            [355, 290, 'lower'],
          ]
        : spotlightConfig === 'pair-upper'
          ? [[210, 458, 'upper']]
          : [];

    for (const [spY, spZ, spotTier] of spotPositions) {
      const spotGrp = new THREE.Group();
      spotGrp.name = `escort-mk2-spotlight-${spotTier}-${sideTag}`;
      const spBody = trackGeo(new THREE.CylinderGeometry(84, 80, 56, 22));
      spBody.rotateZ(Math.PI / 2);
      const spMesh = new THREE.Mesh(spBody, matTrimBlack);
      spMesh.position.copy(toScene(frontNoseX + 36, spZ, sign * spY));
      spotGrp.add(spMesh);

      const spFace = trackGeo(new THREE.CircleGeometry(79, 22));
      spFace.rotateY(Math.PI / 2);
      const spFaceMesh = new THREE.Mesh(
        spFace,
        livery === 'rally-livery' ? matCibieCover : matHeadlampWarm
      );
      spFaceMesh.position.copy(toScene(frontNoseX + 65, spZ, sign * spY));
      spotGrp.add(spFaceMesh);
      group.add(spotGrp);
    }
  }

  // Period Ford Escort Mexico / RS Front Quarter Bumpers (Magnum / GRP4 spec:
  // ~55 mm tall × 32 mm pressed C-channel, short ~78 mm side return past wing corner,
  // molded rubber end caps, chrome coach bolts & recessed Mk2 bumper-mounted amber indicators)
  if (frontQuarterBumpers !== 'none') {
    const zBumper = 248;
    const xFrontSkin = frontNoseX - 10 * ((zBumper - 20) / (608 - 20)); // exact front fascia skin X at z = 248 mm
    const yInner = 468; // clears lower Cibie outer edge (355 + 84 = 439 mm) by +29 mm
    const yCornerStart = 748;
    const ySideSkin = bodyW + 4; // 794 mm side skin at bumper height
    const frontStandoff = 18;
    const sideStandoff = archFlare === 'standard-steel' ? 8 : 12;
    const xCornerRear = frontNoseX - 20;
    const xRearEnd = frontNoseX - 52; // authentic ~78 mm side return past wing corner, 181 mm clear of front arch

    const path2D: Array<{ x: number; y: number }> = [];
    const frontSteps = 4;
    for (let i = 0; i <= frontSteps; i++) {
      const y = yInner + ((yCornerStart - yInner) * i) / frontSteps;
      const tCorner = Math.max(0, (y - 680) / (yCornerStart - 680));
      path2D.push({ x: xFrontSkin + frontStandoff - 6 * tCorner * tCorner, y });
    }
    const p0Corner = path2D[path2D.length - 1];
    const ySideCorner = ySideSkin + sideStandoff;
    const p1Ctrl = { x: p0Corner.x - 3, y: ySideCorner };
    const p2Corner = { x: xCornerRear, y: ySideCorner };
    const arcSteps = 5;
    for (let i = 1; i <= arcSteps; i++) {
      const t = i / arcSteps;
      const omt = 1 - t;
      path2D.push({
        x: omt * omt * p0Corner.x + 2 * omt * t * p1Ctrl.x + t * t * p2Corner.x,
        y: omt * omt * p0Corner.y + 2 * omt * t * p1Ctrl.y + t * t * p2Corner.y,
      });
    }
    const sideSteps = 2;
    for (let i = 1; i <= sideSteps; i++) {
      const x = xCornerRear + ((xRearEnd - xCornerRear) * i) / sideSteps;
      path2D.push({ x, y: ySideCorner });
    }

    const pathNormals: Array<{ nx: number; ny: number }> = path2D.map((_, idx) => {
      const prev = path2D[Math.max(0, idx - 1)];
      const next = path2D[Math.min(path2D.length - 1, idx + 1)];
      const tx = next.x - prev.x;
      const ty = next.y - prev.y;
      const len = Math.hypot(tx, ty) || 1;
      return { nx: ty / len, ny: -tx / len };
    });

    const bumperMat =
      frontQuarterBumpers === 'chrome'
        ? trackMat(
            new THREE.MeshStandardMaterial({
              color: 0xeaf0f6,
              metalness: 0.96,
              roughness: 0.11,
              envMapIntensity: 1.7,
              side: THREE.DoubleSide,
            })
          )
        : trackMat(
            new THREE.MeshStandardMaterial({
              color: 0x1a1e25,
              metalness: 0.24,
              roughness: 0.48,
              side: THREE.DoubleSide,
            })
          );
    const rubberCapMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x14171d,
        metalness: 0.04,
        roughness: 0.86,
        side: THREE.DoubleSide,
      })
    );

    const profile: Array<[number, number]> = [
      [-12, 21.5],
      [14, 27.5],
      [20, 14],
      [20, -14],
      [14, -27.5],
      [-12, -21.5],
    ];
    const pCount = profile.length;

    for (const sign of [1, -1] as const) {
      const sideTag = sign > 0 ? 'left' : 'right';
      const qtrGrp = new THREE.Group();
      qtrGrp.name = `escort-front-qtr-bumper-${sideTag}`;
      qtrGrp.userData.bumperStyle = frontQuarterBumpers;

      const rings: THREE.Vector3[][] = path2D.map((pt, idx) => {
        const { nx, ny } = pathNormals[idx];
        return profile.map(([outD, zOff]) =>
          toScene(pt.x + nx * outD, zBumper + zOff, sign * (pt.y + ny * outD))
        );
      });

      const bladeVerts: number[] = [];
      for (let i = 0; i < rings.length - 1; i++) {
        const rA = rings[i];
        const rB = rings[i + 1];
        for (let k = 0; k < pCount; k++) {
          const kNext = (k + 1) % pCount;
          const v0 = rA[k];
          const v1 = rB[k];
          const v2 = rB[kNext];
          const v3 = rA[kNext];
          bladeVerts.push(v0.x, v0.y, v0.z, v1.x, v1.y, v1.z, v2.x, v2.y, v2.z);
          bladeVerts.push(v0.x, v0.y, v0.z, v2.x, v2.y, v2.z, v3.x, v3.y, v3.z);
        }
      }
      const bladeGeo = trackGeo(new THREE.BufferGeometry());
      bladeGeo.setAttribute('position', new THREE.Float32BufferAttribute(bladeVerts, 3));
      bladeGeo.computeVertexNormals();
      const bladeMesh = new THREE.Mesh(bladeGeo, bumperMat);
      bladeMesh.name = 'qtr-bumper-blade';
      bladeMesh.castShadow = true;
      bladeMesh.receiveShadow = true;
      qtrGrp.add(bladeMesh);

      const capVerts: number[] = [];
      const pushEndCap = (ring: THREE.Vector3[], offsetVec: THREE.Vector3) => {
        const shifted = ring.map((v) => v.clone().add(offsetVec));
        const center = new THREE.Vector3();
        for (const v of shifted) center.add(v);
        center.multiplyScalar(1 / shifted.length);
        for (let k = 0; k < shifted.length; k++) {
          const kNext = (k + 1) % shifted.length;
          capVerts.push(
            center.x,
            center.y,
            center.z,
            shifted[k].x,
            shifted[k].y,
            shifted[k].z,
            shifted[kNext].x,
            shifted[kNext].y,
            shifted[kNext].z
          );
          const a = ring[k];
          const b = ring[kNext];
          const c = shifted[kNext];
          const d = shifted[k];
          capVerts.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
          capVerts.push(a.x, a.y, a.z, c.x, c.y, c.z, d.x, d.y, d.z);
        }
      };
      pushEndCap(rings[0], new THREE.Vector3(0, 0, sign * 5));
      pushEndCap(rings[rings.length - 1], new THREE.Vector3(-5, 0, 0));

      const capGeo = trackGeo(new THREE.BufferGeometry());
      capGeo.setAttribute('position', new THREE.Float32BufferAttribute(capVerts, 3));
      capGeo.computeVertexNormals();
      const capMesh = new THREE.Mesh(capGeo, rubberCapMat);
      capMesh.name = 'qtr-bumper-endcaps';
      qtrGrp.add(capMesh);

      // Authentic Mk2 bumper-mounted rounded amber indicator recessed directly into the quarter bumper face
      const indMidY = 601;
      const indFaceX = xFrontSkin + frontStandoff + 18;
      const indGrp = new THREE.Group();
      indGrp.name = `escort-mk2-front-indicator-${sideTag}`;
      indGrp.userData.mountLocation = 'bumper';

      const indBezelOuter = makeRoundedRectShape(146, 34, 10);
      indBezelOuter.holes.push(new THREE.Path(makeRoundedRectShape(132, 24, 7).getPoints(12)));
      const indBezelGeo = trackGeo(
        new THREE.ExtrudeGeometry(indBezelOuter, {
          depth: 8,
          curveSegments: 4,
          bevelEnabled: true,
          bevelThickness: 2,
          bevelSize: 1.5,
          bevelSegments: 1,
        })
      );
      indBezelGeo.rotateY(Math.PI / 2);
      const indBezel = new THREE.Mesh(indBezelGeo, rubberCapMat);
      indBezel.position.copy(toScene(indFaceX - 4, zBumper, sign * indMidY));
      indGrp.add(indBezel);

      const indLensGeo = trackGeo(
        new THREE.ExtrudeGeometry(makeRoundedRectShape(132, 24, 7), {
          depth: 7,
          curveSegments: 4,
          bevelEnabled: true,
          bevelThickness: 2.5,
          bevelSize: 1.2,
          bevelSegments: 1,
        })
      );
      indLensGeo.rotateY(Math.PI / 2);
      const indLens = new THREE.Mesh(indLensGeo, matAmber);
      indLens.position.copy(toScene(indFaceX - 0.5, zBumper, sign * indMidY));
      indGrp.add(indLens);
      qtrGrp.add(indGrp);

      // Forged satin-black bumper mounting irons + flanking domed chrome coach bolts
      for (const by of [496, 716]) {
        const xCenterB = xFrontSkin + frontStandoff;
        const ironMesh = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(36, 16, 20)),
          matTrimBlack
        );
        ironMesh.position.copy(toScene(xCenterB - 14, zBumper, sign * by));
        qtrGrp.add(ironMesh);

        const boltMesh = new THREE.Mesh(
          trackGeo(new THREE.SphereGeometry(7, 12, 8)),
          matChrome
        );
        boltMesh.scale.set(0.45, 1, 1);
        boltMesh.position.copy(toScene(xCenterB + 20.5, zBumper, sign * by));
        qtrGrp.add(boltMesh);
      }

      // Trailing side-wing mounting standoff & chrome side bolt
      const sideBoltX = xRearEnd + 20;
      const sideBracket = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(16, 14, 20)),
        matTrimBlack
      );
      sideBracket.position.copy(toScene(sideBoltX, zBumper, sign * (ySideSkin + sideStandoff * 0.6)));
      qtrGrp.add(sideBracket);

      const sideBolt = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(6, 10, 8)),
        matChrome
      );
      sideBolt.scale.set(1, 1, 0.45);
      sideBolt.position.copy(toScene(sideBoltX, zBumper, sign * (ySideCorner + 20.5)));
      qtrGrp.add(sideBolt);

      group.add(qtrGrp);
    }
  }

  // ------------------------------------------------------------------
  // 6. Signature Mk2 Rear Fascia: Curved Black Tail Panel, Rounded Lamps,
  //    RS 1800 Plate, Sculpted Boot Lip Spoiler & Wrap-Around Curved Rear Bumper
  // ------------------------------------------------------------------
  const rearTailXAtY = (yAbs: number): number => {
    const u = Math.min(1, yAbs / bodyW);
    return tailCenterX - (tailCenterX - tailCornerX) * u * u;
  };
  {
    // Curved rear black tail band hugging the bowed rear transom contour
    const bandHalfW = bodyW - 22;
    const bandCols = 20;
    const bandProfile: Array<[number, number]> = [
      [10, 74],
      [-5, 76],
      [-10, 62],
      [-10, -62],
      [-5, -76],
      [10, -74],
    ];
    const bandRings: THREE.Vector3[][] = [];
    for (let i = 0; i <= bandCols; i++) {
      const t = i / bandCols;
      const yVal = -bandHalfW + 2 * bandHalfW * t;
      const rx = rearTailXAtY(Math.abs(yVal));
      bandRings.push(bandProfile.map(([dx, dz]) => toScene(rx + dx, 480 + dz, yVal)));
    }
    const bandGeo = trackGeo(
      makeOutwardSweptBladeGeo(bandRings, (_idx, p) => {
        const cy = p.y - 480;
        if (Math.abs(cy) > 65) return new THREE.Vector3(0, cy, 0);
        return new THREE.Vector3(-1, 0, 0);
      })
    );
    const tailBand = new THREE.Mesh(bandGeo, matTrimBlack);
    tailBand.name = 'escort-mk2-tail-band';
    group.add(tailBand);
  }

  // Magnum 25-19-98-0 rounded-corner lamp seal surrounds + curved lenses following rear panel sweep
  for (const sign of [1, -1] as const) {
    const ly = sign * 540;
    const lx = rearTailXAtY(540);
    const slope = (2 * (tailCenterX - tailCornerX) * 540) / (bodyW * bodyW);
    const yaw = sign * Math.atan(slope);

    const bezelShape = makeRoundedRectShape(374, 134, 16);
    bezelShape.holes.push(new THREE.Path(makeRoundedRectShape(356, 118, 11).getPoints(16)));
    const bezelGeo = trackGeo(
      new THREE.ExtrudeGeometry(bezelShape, {
        depth: 10,
        curveSegments: 5,
        bevelEnabled: true,
        bevelThickness: 2.5,
        bevelSize: 2,
        bevelSegments: 1,
      })
    );
    bezelGeo.rotateY(-Math.PI / 2);
    const bezel = new THREE.Mesh(bezelGeo, matTrimBlack);
    bezel.position.copy(toScene(lx - 4, 480, ly));
    bezel.rotation.y = yaw;
    group.add(bezel);

    const lampGeo = trackGeo(new THREE.PlaneGeometry(356, 118, 4, 2));
    lampGeo.rotateY(-Math.PI / 2);
    const lampMesh = new THREE.Mesh(lampGeo, sign > 0 ? matTailLeft : matTailRight);
    lampMesh.position.copy(toScene(lx - 13, 480, ly));
    lampMesh.rotation.y = yaw;
    group.add(lampMesh);
  }

  if (plateTex) {
    const pGeo = trackGeo(new THREE.PlaneGeometry(490, 108));
    pGeo.rotateY(-Math.PI / 2);
    const pMesh = new THREE.Mesh(pGeo, makeDecalMat(plateTex));
    pMesh.position.copy(toScene(tailCenterX - 11.5, 480, 0));
    group.add(pMesh);
  }

  // Sculpted swept RS bootlid lip spoiler (ducktail airfoil section hugging curved rear edge)
  {
    const lipHalfW = bodyW - 22;
    const lipCols = 22;
    // Closed rounded airfoil/ducktail cross-section in (dx from bootRearX, dz above 652 mm)
    const lipSection: Array<[number, number]> = [
      [58, -6],   // forward lower base seated flush on bootlid
      [62, 4],    // rounded leading edge
      [42, 16],   // smooth rising ramp
      [14, 28],   // sweeping upward toward rear kick
      [-12, 35],  // rounded ducktail crest
      [-24, 30],  // radiused trailing lip peak
      [-26, 18],  // subtle trailing bevel face
      [-18, 0],   // lower trailing edge tucking cleanly to rear transom
      [14, -8],   // closed bottom base
    ];
    const lipRings: THREE.Vector3[][] = [];
    for (let i = 0; i <= lipCols; i++) {
      const t = i / lipCols;
      const yVal = -lipHalfW + 2 * lipHalfW * t;
      const u = Math.abs(yVal) / bodyW;
      // Gently tapers down at outer corners for crisp molded factory RS look
      const tipTaper = 1 - 0.16 * Math.pow(Math.max(0, (u - 0.72) / 0.28), 1.6);
      const baseX = bootRearX + tailSweep * (1 - u * u);
      const baseZ = 650 + 6 * (1 - u * u);
      lipRings.push(
        lipSection.map(([dx, dz]) =>
          toScene(baseX + dx * tipTaper, baseZ + dz * tipTaper, yVal)
        )
      );
    }
    const lipGeo = trackGeo(
      makeOutwardSweptBladeGeo(lipRings, (_idx, p) =>
        new THREE.Vector3(p.x - (bootRearX + 16), p.y - 662, 0)
      )
    );
    const lipMat = rearSpoilerFinish === 'body-grp' ? matBodySolid : matTrimBlack;
    const lip = new THREE.Mesh(lipGeo, lipMat);
    lip.name = 'escort-mk2-rear-spoiler';
    lip.userData.spoilerFinish = rearSpoilerFinish;
    lip.castShadow = true;
    lip.receiveShadow = true;
    group.add(lip);

    // Molded rounded end-caps sealing both spoiler wing tips cleanly
    const capPos: number[] = [];
    const pushLipCap = (ring: THREE.Vector3[], outwardSign: number) => {
      const c = new THREE.Vector3();
      for (const v of ring) c.add(v);
      c.multiplyScalar(1 / ring.length);
      for (let k = 0; k < ring.length; k++) {
        const a = ring[k];
        const b = ring[(k + 1) % ring.length];
        const n = new THREE.Vector3().subVectors(a, c).cross(new THREE.Vector3().subVectors(b, c));
        // Left (+y in car coords) is -Z in scene coords; right (-y) is +Z
        if (n.z * outwardSign >= 0) {
          capPos.push(c.x, c.y, c.z, a.x, a.y, a.z, b.x, b.y, b.z);
        } else {
          capPos.push(c.x, c.y, c.z, b.x, b.y, b.z, a.x, a.y, a.z);
        }
      }
    };
    pushLipCap(lipRings[0], 1);
    pushLipCap(lipRings[lipRings.length - 1], -1);
    const capGeo = trackGeo(new THREE.BufferGeometry());
    capGeo.setAttribute('position', new THREE.Float32BufferAttribute(capPos, 3));
    capGeo.computeVertexNormals();
    const capMesh = new THREE.Mesh(capGeo, lipMat);
    capMesh.castShadow = true;
    lip.add(capMesh);
  }

  // Selectable wrap-around curved C-channel rear bumper bar (satin black, chrome, or bumperless)
  // Matches the pressed front quarter bumper profile; outer rear face sits at ~-1,980 mm (~3,984 mm overall)
  if (rearBumper !== 'none') {
    const zBumper = 250;
    const xRearCenter = tailCenterX - 40; // +20 mm outward C-channel face => -1,980 mm overall
    const yCornerStart = 736;
    const ySideCorner = bodyW + 16;
    const xCornerEnd = tailCornerX - 18;
    const xSideReturnEnd = tailCornerX + 86;

    const halfPath: Array<{ x: number; y: number }> = [];
    const rearSteps = 8;
    for (let i = 0; i <= rearSteps; i++) {
      const t = i / rearSteps;
      const y = t * yCornerStart;
      const u = y / bodyW;
      halfPath.push({ x: xRearCenter - (tailCenterX - tailCornerX) * u * u, y });
    }
    const rp0 = halfPath[halfPath.length - 1];
    const rp1 = { x: rp0.x + 2, y: ySideCorner };
    const rp2 = { x: xCornerEnd, y: ySideCorner };
    const arcSteps = 6;
    for (let i = 1; i <= arcSteps; i++) {
      const t = i / arcSteps;
      const omt = 1 - t;
      halfPath.push({
        x: omt * omt * rp0.x + 2 * omt * t * rp1.x + t * t * rp2.x,
        y: omt * omt * rp0.y + 2 * omt * t * rp1.y + t * t * rp2.y,
      });
    }
    halfPath.push({ x: xCornerEnd + (xSideReturnEnd - xCornerEnd) * 0.5, y: ySideCorner });
    halfPath.push({ x: xSideReturnEnd, y: ySideCorner });

    const fullPath = [
      ...halfPath
        .slice(1)
        .reverse()
        .map((p) => ({ x: p.x, y: -p.y })),
      ...halfPath,
    ];
    const normals = fullPath.map((_, idx) => {
      const prev = fullPath[Math.max(0, idx - 1)];
      const next = fullPath[Math.min(fullPath.length - 1, idx + 1)];
      const tx = next.x - prev.x;
      const ty = next.y - prev.y;
      const len = Math.hypot(tx, ty) || 1;
      return { nx: -ty / len, ny: tx / len };
    });

    const rbProfile: Array<[number, number]> = [
      [-12, 22],
      [14, 27.5],
      [20, 14],
      [20, -14],
      [14, -27.5],
      [-12, -22],
    ];
    const rbRings = fullPath.map((pt, idx) => {
      const { nx, ny } = normals[idx];
      return rbProfile.map(([outD, zOff]) =>
        toScene(pt.x + nx * outD, zBumper + zOff, pt.y + ny * outD)
      );
    });
    const rbGeo = trackGeo(
      makeOutwardSweptBladeGeo(rbRings, (idx, p) => {
        const pt = fullPath[Math.min(fullPath.length - 1, idx)];
        const { nx, ny } = normals[Math.min(normals.length - 1, idx)];
        const base = toScene(pt.x, zBumper, pt.y);
        return new THREE.Vector3(p.x - base.x, p.y - base.y, p.z - base.z).add(
          new THREE.Vector3(nx * 0.25, 0, -ny * 0.25)
        );
      })
    );
    const rBumper = new THREE.Mesh(
      rbGeo,
      rearBumper === 'chrome' ? matChrome : matTrimBlack
    );
    rBumper.name = 'escort-mk2-rear-bumper';
    rBumper.userData.bumperStyle = rearBumper;
    rBumper.castShadow = true;
    rBumper.receiveShadow = true;

    // Molded rubber end-caps sealing both side returns
    const capPos: number[] = [];
    const pushRbCap = (ring: THREE.Vector3[], shiftX: number) => {
      const shifted = ring.map((v) => new THREE.Vector3(v.x + shiftX, v.y, v.z));
      const c = new THREE.Vector3();
      for (const v of shifted) c.add(v);
      c.multiplyScalar(1 / shifted.length);
      for (let k = 0; k < shifted.length; k++) {
        const kn = (k + 1) % shifted.length;
        capPos.push(c.x, c.y, c.z, shifted[k].x, shifted[k].y, shifted[k].z, shifted[kn].x, shifted[kn].y, shifted[kn].z);
        const a = ring[k];
        const b = ring[kn];
        const d = shifted[k];
        const e = shifted[kn];
        capPos.push(a.x, a.y, a.z, b.x, b.y, b.z, e.x, e.y, e.z);
        capPos.push(a.x, a.y, a.z, e.x, e.y, e.z, d.x, d.y, d.z);
      }
    };
    pushRbCap(rbRings[0], 6);
    pushRbCap(rbRings[rbRings.length - 1], 6);
    const rbCapMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x14171d,
        metalness: 0.04,
        roughness: 0.86,
        side: THREE.DoubleSide,
      })
    );
    const rbCapGeo = trackGeo(new THREE.BufferGeometry());
    rbCapGeo.setAttribute('position', new THREE.Float32BufferAttribute(capPos, 3));
    rbCapGeo.computeVertexNormals();
    rBumper.add(new THREE.Mesh(rbCapGeo, rbCapMat));

    // Twin forged mounting irons & chrome coach bolts
    for (const sign of [1, -1] as const) {
      const by = sign * 505;
      const bx = rearTailXAtY(505);
      const iron = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(36, 16, 20)), matTrimBlack);
      iron.position.copy(toScene(bx - 16, zBumper, by));
      rBumper.add(iron);

      const bolt = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(7, 12, 8)), matChrome);
      bolt.scale.set(0.45, 1, 1);
      bolt.position.copy(toScene(xRearCenter - (tailCenterX - tailCornerX) * Math.pow(505 / bodyW, 2) - 20.5, zBumper, by));
      rBumper.add(bolt);

      const sBolt = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(6, 10, 8)), matChrome);
      sBolt.scale.set(1, 1, 0.45);
      sBolt.position.copy(toScene(xSideReturnEnd - 22, zBumper, sign * (ySideCorner + 20.5)));
      rBumper.add(sBolt);
    }

    group.add(rBumper);
  }

  // Single left-side brushed-chrome rally exhaust pipe (only for body-only/standalone previews without live exhaust hardware)
  if (showExhaustTip) {
    const exGeo = trackGeo(new THREE.CylinderGeometry(30, 30, 180, 14));
    exGeo.rotateZ(Math.PI / 2);
    const ex = new THREE.Mesh(exGeo, matChrome);
    ex.name = 'escort-mk2-static-exhaust-tip';
    ex.position.copy(toScene(rearTailX + 105, 132, 420));
    group.add(ex);
  }

  // ------------------------------------------------------------------
  // 7. Deep-Dish 8-Spoke Minilite Tarmac Rally Wheels
  //    (Parametric & staggered-ready when options.wheelTire is provided;
  //    defaults to exact legacy tireR = 300, rimR = 165, wheelW = 225, flush on y = 0)
  // ------------------------------------------------------------------
  const tireSpec = options.wheelTire ? computeTireGeometryMm(options.wheelTire) : null;
  const rearTireSpec = options.wheelTire ? computeRearTireGeometryMm(options.wheelTire) : null;
  const tireR = tireSpec ? tireSpec.tireRadiusMm : 300;
  const rimR = tireSpec ? tireSpec.rimRadiusMm : 165;
  const wheelW = tireSpec ? tireSpec.tireWidthMm : 225;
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
    const periodWheelMats = createPeriodWheelMaterials(trackMat);
    const dishFactor = getPeriodWheelDishFactor(wheelDesign);

    const buildAxleWheelGeos = (wTireR: number, wRimR: number, wWidth: number) => {
      const sidewallMm = Math.max(18, wTireR - wRimR);
      const halfW = wWidth * 0.5;
      const shoulderDrop = Math.min(18, sidewallMm * 0.28);
      const shoulderInset = Math.min(24, Math.max(12, halfW * 0.22));
      const lipInset = Math.min(10, Math.max(4, halfW * 0.09));
      const beadRise = Math.min(36, sidewallMm * 0.42);
      const barrelLipInset = Math.min(12, Math.max(6, halfW * 0.11));
      const barrelInnerR = Math.max(58, wRimR - 26);
      const rimInnerR = Math.max(20, wRimR - 15);
      const dishFaceAbs = Math.max(10, halfW * dishFactor);
      const spokeFaceDepth = Math.max(18, halfW - dishFaceAbs);
      const discR = tireSpec ? Math.max(92, Math.min(184, wRimR - 30)) : 132;
      const caliperW = Math.min(68, discR * 0.52);
      const caliperH = Math.min(108, discR * 0.82);

      const tireProfile: THREE.Vector2[] = [
        new THREE.Vector2(wRimR - 4, -halfW + lipInset),
        new THREE.Vector2(wRimR + beadRise, -halfW),
        new THREE.Vector2(wTireR - shoulderDrop, -halfW + Math.min(6, shoulderInset * 0.3)),
        new THREE.Vector2(wTireR, -halfW + shoulderInset),
        new THREE.Vector2(wTireR, halfW - shoulderInset),
        new THREE.Vector2(wTireR - shoulderDrop, halfW - Math.min(6, shoulderInset * 0.3)),
        new THREE.Vector2(wRimR + beadRise, halfW),
        new THREE.Vector2(wRimR - 4, halfW - lipInset),
        new THREE.Vector2(wRimR - 4, -halfW + lipInset),
      ];
      const tireGeo = trackGeo(new THREE.LatheGeometry(tireProfile, 32));
      tireGeo.rotateX(Math.PI / 2);

      // Stepped deep-dish alloy rim barrel with polished outer lip on +Z (rotated 180 deg around Y for left side)
      const rimProfile: THREE.Vector2[] = [
        new THREE.Vector2(barrelInnerR, -halfW + barrelLipInset),
        new THREE.Vector2(wRimR, -halfW + Math.min(8, barrelLipInset * 0.7)),
        new THREE.Vector2(wRimR, halfW - Math.min(8, barrelLipInset * 0.7)),
        new THREE.Vector2(wRimR - 10, halfW - Math.min(6, barrelLipInset * 0.5)),
        new THREE.Vector2(rimInnerR, halfW - spokeFaceDepth * 0.45),
        new THREE.Vector2(rimInnerR, dishFaceAbs),
        new THREE.Vector2(barrelInnerR, dishFaceAbs),
        new THREE.Vector2(barrelInnerR, -halfW + barrelLipInset),
      ];
      const barrelGeo = trackGeo(new THREE.LatheGeometry(rimProfile, 28));
      barrelGeo.rotateX(Math.PI / 2);

      const discGeo = trackGeo(new THREE.CylinderGeometry(discR, discR, 20, 24));
      discGeo.rotateX(Math.PI / 2);
      const caliperGeo = trackGeo(new THREE.BoxGeometry(caliperW, caliperH, 42));

      return {
        tireGeo,
        barrelGeo,
        discGeo,
        caliperGeo,
        halfW,
        wRimR,
        rimInnerR,
        dishFaceAbs,
        discR,
      };
    };

    const frontGeos = buildAxleWheelGeos(tireR, rimR, wheelW);
    const rearGeos = isStaggered
      ? buildAxleWheelGeos(rearTireR, rearRimR, rearWheelW)
      : frontGeos;

    const baseWheelHalfTrack = archFlare === 'standard-steel' ? 677 : 725;
    // Keep rear axle flush on y = 0 even when rear tyre radius differs slightly from front
    const rearWheelZ = wheelZ + (rearTireR - tireR);
    const wheelConfigs = [
      { axle: 'front' as const, side: 'left' as const, x: frontAxleX, y: baseWheelHalfTrack, z: wheelZ, offset: offsetDeltaMm, geos: frontGeos },
      { axle: 'front' as const, side: 'right' as const, x: frontAxleX, y: -baseWheelHalfTrack, z: wheelZ, offset: offsetDeltaMm, geos: frontGeos },
      { axle: 'rear' as const, side: 'left' as const, x: rearAxleX, y: baseWheelHalfTrack, z: rearWheelZ, offset: rearOffsetDeltaMm, geos: rearGeos },
      { axle: 'rear' as const, side: 'right' as const, x: rearAxleX, y: -baseWheelHalfTrack, z: rearWheelZ, offset: rearOffsetDeltaMm, geos: rearGeos },
    ];

    for (const wc of wheelConfigs) {
      const sign = wc.y >= 0 ? 1 : -1;
      // Engineering +Y (left) maps to scene -Z, so outboard face is outSign = -sign
      const outSign: 1 | -1 = sign > 0 ? -1 : 1;
      const g = wc.geos;
      const wg = new THREE.Group();
      wg.name = `escort-wheel-${wc.axle}-${wc.side}`;
      wg.userData.wheelDesign = wheelDesign;
      wg.userData.wheelCorner = { axle: wc.axle, side: wc.side, sign };
      wg.rotation.order = 'YXZ';
      wg.position.copy(toScene(wc.x, wc.z, wc.y + sign * wc.offset));

      const tireMesh = new THREE.Mesh(g.tireGeo, matTire);
      tireMesh.name = 'wheel-tire';
      tireMesh.castShadow = true;
      tireMesh.receiveShadow = true;
      wg.add(tireMesh);

      const barrelMesh = new THREE.Mesh(g.barrelGeo, periodWheelMats.lip);
      barrelMesh.name = 'wheel-rim-barrel';
      if (outSign < 0) {
        barrelMesh.rotation.y = Math.PI;
      }
      barrelMesh.castShadow = true;
      barrelMesh.receiveShadow = true;
      wg.add(barrelMesh);

      const dishFaceZ = outSign * g.dishFaceAbs;

      const disc = new THREE.Mesh(g.discGeo, matBrakeDisc);
      disc.position.z = dishFaceZ - outSign * 26;
      wg.add(disc);
      const caliper = new THREE.Mesh(g.caliperGeo, matCaliper);
      caliper.position.set(-(g.discR * 0.62), g.discR * 0.41, dishFaceZ - outSign * 24);
      wg.add(caliper);

      const spokeGroup = buildPeriodWheelFace({
        wheelDesign,
        wheelRadius: g.wRimR,
        rimInnerR: g.rimInnerR,
        dishFaceZ,
        outSign,
        mats: {
          ...periodWheelMats,
          center: wheelDesign === 'minilite' ? matMiniliteCenter : periodWheelMats.center,
        },
        trackGeo,
      });
      wg.add(spokeGroup);

      group.add(wg);
    }
  }

  // ------------------------------------------------------------------
  // 8. Grounded Radial Contact Shadow
  // ------------------------------------------------------------------
  if (showContactShadow) {
    const shTex = trackTex(makeContactShadow(anisotropy));
    if (shTex) {
      const maxOutOffset = Math.max(0, offsetDeltaMm, rearOffsetDeltaMm);
      const extraHalfW = Math.max(0, (Math.max(wheelW, rearWheelW) - 225) * 0.5);
      const shGeo = trackGeo(
        new THREE.PlaneGeometry(4450, 2180 + (maxOutOffset + extraHalfW) * 2)
      );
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
      shMesh.position.copy(toScene(22.5, -(tireR - wheelZ) + 1.5, 0));
      shMesh.userData.isGroundShadow = true;
      shMesh.name = 'contact-shadow';
      group.add(shMesh);
    }
  }

  return { group, geometries, materials, textures };
}
