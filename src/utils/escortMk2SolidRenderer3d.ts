import * as THREE from 'three';
import {
  CageDimensions,
  EscortArchFlareType,
  EscortFrontBumperStyle,
  EscortFrontSpoilerStyle,
  EscortHeadlampStyle,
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

function makePlanarSideQuad(
  p0: Pt3,
  p1: Pt3,
  p2: Pt3,
  p3Approx: { x: number; z: number },
  sign: 1 | -1
): { geo: THREE.BufferGeometry; normal: THREE.Vector3; p3: Pt3 } {
  const v0 = toScene(p0.x, p0.z, p0.y);
  const v1 = toScene(p1.x, p1.z, p1.y);
  const v2 = toScene(p2.x, p2.z, p2.y);
  const n = new THREE.Vector3()
    .crossVectors(new THREE.Vector3().subVectors(v1, v0), new THREE.Vector3().subVectors(v2, v0))
    .normalize();
  if ((sign === 1 && n.z > 0) || (sign === -1 && n.z < 0)) n.negate();
  const z3 =
    Math.abs(n.z) > 1e-6
      ? v0.z - (n.x * (p3Approx.x - v0.x) + n.y * (p3Approx.z - v0.y)) / n.z
      : v0.z;
  const p3: Pt3 = { x: p3Approx.x, y: -z3, z: p3Approx.z };
  return { geo: buildQuadGeo(p0, p1, p2, p3), normal: n, p3 };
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
  const frontNoseX = frontAxleX + 725; // +2,125
  const rearTailX = rearAxleX - 853; // -1,853 (exact 3,978 mm overall length)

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
      side: THREE.DoubleSide,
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
      color: 0x171a20,
      roughness: 0.88,
      metalness: 0.04,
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
        side: THREE.DoubleSide,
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
    xSweep = 16
  ): Pt3[] => {
    const pts: Pt3[] = [];
    for (const u of [0, 0.35, 0.7, 1.0]) {
      pts.push({
        x: xCenter - xSweep * u * u,
        z: zCenter - (zCenter - zEdge) * u * u,
        y: halfW * u,
      });
    }
    return pts;
  };

  const addLoft = (
    stations: Pt3[][],
    mat: THREE.Material,
    outRef: (p: Pt3, sign: 1 | -1) => THREE.Vector3,
    castShadow = true
  ) => {
    for (const sign of [1, -1] as const) {
      const geo = trackGeo(buildOrientedLoft(stations, sideUV, outRef, sign, true));
      const mesh = new THREE.Mesh(geo, mat);
      mesh.castShadow = castShadow;
      mesh.receiveShadow = true;
      group.add(mesh);
    }
  };

  const upOut = () => new THREE.Vector3(0, 1, 0);
  const sideOut = (_p: Pt3, sign: 1 | -1) => new THREE.Vector3(0, 0.08, -sign).normalize();

  // ------------------------------------------------------------------
  // 1. Upper Boxy Mk2 Shell: Flat Bonnet, Slotted Scuttle (25-19-32-0/1),
  //    Windscreen, Roof, Backlight, Bootlid
  // ------------------------------------------------------------------
  // Bonnet + scuttle deck (flat crisp 1970s Escort Mk2 hood from upright nose to cowl)
  addLoft(
    [
      makeCrownStation(frontNoseX - 10, 622, bodyW - 14, 608, 12),
      makeCrownStation(frontAxleX, 668, bodyW - 4, 656, 12),
      makeCrownStation(bonnetRearCenterX, 704, bodyW - 8, 678, 20),
      makeCrownStation(cowlCenterX, cowlCrownZ, bodyW - 8, cowlEdgeZ, 24),
    ],
    matBodySolid,
    upOut
  );

  // Authentic Magnum 25-19-32-0/1 Slotted Scuttle Fresh-Air Vent Panel (x = 1,004..1,088 mm)
  {
    const scFront = makeCrownStation(bonnetRearCenterX - 6, 706, 610, 690, 16);
    const scRear = makeCrownStation(cowlCenterX + 12, cowlCrownZ + 2, 600, 698, 20);
    // Build full left-to-right slotted scuttle strip with direct [0..1] UVs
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

  // Windscreen
  addLoft(
    [
      makeCrownStation(cowlCenterX, cowlCrownZ, bodyW - 12, cowlEdgeZ, 24),
      makeCrownStation(headerCenterX, roofZ, roofW, headerEdgeZ, 20),
    ],
    matGlass,
    () => new THREE.Vector3(0.75, 0.66, 0).normalize(),
    false
  );

  // Flat Crisp Mk2 Roof (1,234 edge / 1,249 crown -> 1,384 mm curb height exact!)
  addLoft(
    [
      makeCrownStation(headerCenterX, roofZ, roofW, headerEdgeZ, 20),
      makeCrownStation(roofPeakX, roofZ + 15, roofW + 4, roofZ - 4, 8),
      makeCrownStation(roofRearX, roofZ + 6, roofW, roofZ - 14, 14),
    ],
    matBodySolid,
    upOut
  );

  // Rear Backlight Window (clean slope from roof rear down to bootlid front)
  addLoft(
    [
      makeCrownStation(roofRearX, roofZ + 6, roofW - 10, roofZ - 14, 14),
      makeCrownStation(bootFrontX, waistRearZ + 16, bodyW - 22, waistRearZ, 12),
    ],
    matGlass,
    () => new THREE.Vector3(-0.75, 0.66, 0).normalize(),
    false
  );

  // Short Upright Mk2 Bootlid (~554 mm deck)
  addLoft(
    [
      makeCrownStation(bootFrontX, waistRearZ + 16, bodyW - 8, waistRearZ, 12),
      makeCrownStation(bootRearX, 646, bodyW - 18, 636, 10),
    ],
    matBodySolid,
    upOut
  );

  // ------------------------------------------------------------------
  // 2. Continuous Watertight Side Body Skins (rearTail -> frontNose,
  //    zero seam gaps above front/rear wheels!)
  // ------------------------------------------------------------------
  const topZPts: Array<[number, number]> = [
    [rearTailX, 636],
    [bootFrontX, waistRearZ],
    [bPillarX, waistMidZ],
    [cowlEdgeX, cowlEdgeZ],
    [frontAxleX, 656],
    [frontNoseX - 10, 608],
    [frontNoseX, 606],
  ];
  const botZPts: Array<[number, number]> = [
    [rearTailX, 175],
    [rearAxleX - archR, 120],
    [rearAxleX + archR, 30],
    [frontAxleX - archR, 28],
    [frontAxleX + archR, 24],
    [frontNoseX, 20],
  ];

  const xSet = new Set<number>([
    rearTailX,
    bootRearX,
    bootFrontX,
    rearAxleX - archR,
    rearAxleX + archR,
    bPillarX,
    450,
    cowlEdgeX,
    frontAxleX - archR,
    frontAxleX + archR,
    frontNoseX - 10,
    frontNoseX,
  ]);
  for (const ax of [rearAxleX, frontAxleX]) {
    for (let i = 0; i <= 16; i++) {
      xSet.add(ax + Math.cos((i / 16) * Math.PI) * archR);
    }
  }
  const skinXs = Array.from(xSet).sort((a, b) => a - b);

  const sideStations: Pt3[][] = skinXs.map((x) => {
    const topZ = sampleLinear(topZPts, x);
    let botZ = sampleLinear(botZPts, x);
    const dF = Math.abs(x - frontAxleX);
    const dR = Math.abs(x - rearAxleX);
    if (dF < archR - 0.5) {
      botZ = Math.max(botZ, wheelZ + Math.sqrt(Math.max(0, archR * archR - dF * dF)));
    } else if (dR < archR - 0.5) {
      botZ = Math.max(botZ, wheelZ + Math.sqrt(Math.max(0, archR * archR - dR * dR)));
    }
    // Signature crisp Escort Mk2 upper shoulder swage crease (Magnum 25-19-31/11/51)
    const swageZ = Math.max(botZ + (topZ - botZ) * 0.62, topZ - 58);
    const midZ = botZ + (swageZ - botZ) * 0.5;
    const isSill = Math.abs(x) < 1000 && botZ < 60;
    const yBot = isSill ? sillW : bodyW - 14;
    const yMid = bodyW + 4;
    const ySwage = bodyW + 7.5; // crisp shoulder crease peak (797.5 mm = 1,595 mm exact Mk2 body width)
    const yTop = bodyW - 8;
    return [
      { x, z: topZ, y: yTop },
      { x, z: swageZ, y: ySwage },
      { x, z: midZ, y: yMid },
      { x, z: botZ, y: yBot },
    ];
  });
  addLoft(sideStations, matBodyLivery, sideOut);

  // Upright Flat Front Nose Fascia & Rear Transom Cap (zero holes!)
  const frontCap = trackGeo(
    buildQuadGeo(
      { x: frontNoseX, y: -bodyW + 14, z: 20 },
      { x: frontNoseX, y: bodyW - 14, z: 20 },
      { x: frontNoseX - 10, y: bodyW - 14, z: 608 },
      { x: frontNoseX - 10, y: -bodyW + 14, z: 608 }
    )
  );
  const rearCap = trackGeo(
    buildQuadGeo(
      { x: rearTailX, y: bodyW - 18, z: 636 },
      { x: rearTailX, y: -bodyW + 18, z: 636 },
      { x: rearTailX, y: -bodyW + 14, z: 175 },
      { x: rearTailX, y: bodyW - 14, z: 175 }
    )
  );
  const frontCapMesh = new THREE.Mesh(frontCap, matBodySolid);
  const rearCapMesh = new THREE.Mesh(rearCap, matBodySolid);
  frontCapMesh.castShadow = true;
  rearCapMesh.castShadow = true;
  frontCapMesh.receiveShadow = true;
  rearCapMesh.receiveShadow = true;
  group.add(frontCapMesh, rearCapMesh);

  // Dark Solid Underbody Floorpan sealed right between sills
  const floorGeo = trackGeo(new THREE.BoxGeometry(frontNoseX - rearTailX - 240, 24, sillW * 2));
  const floor = new THREE.Mesh(floorGeo, matWheelWell);
  floor.position.copy(toScene((frontNoseX + rearTailX) * 0.5, 36, 0));
  group.add(floor);

  // ------------------------------------------------------------------
  // 3. Configurable Wheel Arch Extensions (Standard Steel 1,595 mm,
  //    Forest 13" 1,700 mm, FIA Gr.4 Tarmac 1,700 mm, or Wide 15" Tarmac)
  //    with closed inner wheel-well liners & vertical bulkheads
  // ------------------------------------------------------------------
  const buildBoxGr4Arch = (axleX: number, flareOutW: number, axleTag: 'front' | 'rear') => {
    const segs = 18;
    const outerArc: Pt3[] = [];
    const lipTop: Pt3[] = [];
    const innerTop: Pt3[] = [];
    const wellInner: Pt3[] = [];

    const isStandardSteel = archFlare === 'standard-steel';
    const isForest = archFlare === 'forest-13';
    const isWideTarmac = archFlare === 'tarmac-wide';

    for (let i = 0; i <= segs; i++) {
      const a = Math.PI * (i / segs);
      const cx = axleX + Math.cos(a) * archR;
      const cz = Math.max(24, wheelZ + Math.sin(a) * archR);
      if (isStandardSteel) {
        // Subtle rolled factory steel wheel-arch lip flush with 797.5 mm swage
        const topZ = Math.min(540, cz + 26);
        outerArc.push({ x: cx, y: flareOutW, z: cz });
        lipTop.push({ x: cx, y: flareOutW - 1.5, z: cz + 14 });
        innerTop.push({ x: cx, y: bodyW - 6, z: topZ });
      } else if (isForest) {
        // Forest 13" gravel profile: rounded shoulder seated below/at the upper swage line
        const boxTopZ = Math.min(542, wheelZ + archR + 36);
        const topZ = Math.max(cz + 26, boxTopZ - Math.pow(Math.cos(a), 2) * 78);
        outerArc.push({ x: cx, y: flareOutW, z: cz });
        lipTop.push({ x: cx, y: flareOutW - 12, z: topZ });
        innerTop.push({ x: cx, y: bodyW - 6, z: topZ + 14 });
      } else {
        // Iconic square-shouldered flat Gr.4 tarmac box arch mounted above the swage line
        const boxTopZ = isWideTarmac
          ? Math.min(602, wheelZ + archR + 88)
          : Math.min(585, wheelZ + archR + 72);
        const topZ = Math.max(cz + 30, boxTopZ - Math.pow(Math.cos(a), 4) * 90);
        outerArc.push({ x: cx, y: flareOutW, z: cz });
        lipTop.push({ x: cx, y: flareOutW - 4, z: topZ });
        innerTop.push({ x: cx, y: bodyW - 6, z: topZ + 12 });
      }
      wellInner.push({ x: cx, y: bodyW - 245, z: cz });
    }

    for (const sign of [1, -1] as const) {
      const sideTag = sign === 1 ? 'left' : 'right';
      // Arch outer wall + top shelf joining seamlessly into steel body wall
      const flareGeo = trackGeo(
        buildOrientedLoft(
          [outerArc, lipTop, innerTop],
          sideUV,
          (_p, s) => new THREE.Vector3(0, 0.4, -s * 0.92).normalize(),
          sign,
          true
        )
      );
      const flareMesh = new THREE.Mesh(flareGeo, matBodySolid);
      flareMesh.name = `escort-arch-${axleTag}-${sideTag}`;
      flareMesh.castShadow = true;
      flareMesh.receiveShadow = true;
      group.add(flareMesh);

      // Dark inner wheel-well drum
      const wellGeo = trackGeo(
        buildOrientedLoft(
          [wellInner, outerArc],
          sideUV,
          () => new THREE.Vector3(0, -1, 0),
          sign,
          true
        )
      );
      group.add(new THREE.Mesh(wellGeo, matWheelWell));

      // Front & rear vertical wheel-well end caps
      for (const endX of [axleX + archR, axleX - archR]) {
        const cap = trackGeo(
          buildQuadGeo(
            { x: endX, y: sign * (bodyW - 245), z: 24 },
            { x: endX, y: sign * flareOutW, z: 24 },
            { x: endX, y: sign * flareOutW, z: wheelZ + 180 },
            { x: endX, y: sign * (bodyW - 245), z: wheelZ + 180 }
          )
        );
        group.add(new THREE.Mesh(cap, matWheelWell));
      }
    }
  };
  buildBoxGr4Arch(frontAxleX, frontArchW, 'front');
  buildBoxGr4Arch(rearAxleX, rearArchW, 'rear');

  // ------------------------------------------------------------------
  // 4. Planar Side Glass (door + quarter glass), B-pillar, C-pillar,
  //    Interior Dark Cabin, RHD Steering Wheel, Door Mirrors & Handles
  // ------------------------------------------------------------------
  const tub = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1180, 560, 1220)), matInteriorDark);
  tub.position.copy(toScene(180, 390, 0));
  group.add(tub);

  const steerGeo = trackGeo(new THREE.TorusGeometry(165, 18, 10, 22));
  steerGeo.rotateY(Math.PI / 2 + 0.25);
  const steer = new THREE.Mesh(steerGeo, matSteerRed);
  steer.position.copy(toScene(680, 680, -330));
  group.add(steer);

  const aBaseW = 62;
  const aTopW = 52;
  const bBaseW = 72;
  const bTopW = 58;
  const cBaseW = 310;
  const cTopW = 145;
  const trimW = 8;

  for (const sign of [1, -1] as const) {
    // Shared exact glasshouse side plane so A/B/C pillars and glass align with 0 mm seam gap
    const planeRef0: Pt3 = { x: cowlEdgeX, y: sign * (bodyW - 8), z: cowlEdgeZ };
    const planeRef1: Pt3 = { x: bPillarX, y: sign * (bodyW - 6), z: waistMidZ };
    const planeRef2: Pt3 = { x: bPillarX, y: sign * (roofW + 2), z: roofZ - 14 };
    const planeV0 = toScene(planeRef0.x, planeRef0.z, planeRef0.y);
    const planeV1 = toScene(planeRef1.x, planeRef1.z, planeRef1.y);
    const planeV2 = toScene(planeRef2.x, planeRef2.z, planeRef2.y);
    const sideNormal = new THREE.Vector3()
      .crossVectors(
        new THREE.Vector3().subVectors(planeV1, planeV0),
        new THREE.Vector3().subVectors(planeV2, planeV0)
      )
      .normalize();
    if ((sign === 1 && sideNormal.z > 0) || (sign === -1 && sideNormal.z < 0)) {
      sideNormal.negate();
    }

    const onSidePlane = (x: number, z: number, outOffsetMm = 0): Pt3 => {
      const zScene =
        Math.abs(sideNormal.z) > 1e-6
          ? planeV0.z - (sideNormal.x * (x - planeV0.x) + sideNormal.y * (z - planeV0.y)) / sideNormal.z
          : planeV0.z;
      const v = new THREE.Vector3(x, z, zScene).addScaledVector(sideNormal, outOffsetMm);
      return { x: v.x, y: -v.z, z: v.y };
    };

    const aFBot = onSidePlane(cowlEdgeX, cowlEdgeZ);
    const aRBot = onSidePlane(cowlEdgeX - aBaseW, cowlEdgeZ + 2);
    const aRTop = onSidePlane(headerEdgeX - (aTopW - 2), headerEdgeZ - 8);
    const aFTop = onSidePlane(headerEdgeX + 2, headerEdgeZ);

    const bFBot = onSidePlane(bPillarX + bBaseW * 0.5, waistMidZ + 4);
    const bRBot = onSidePlane(bPillarX - bBaseW * 0.5, waistMidZ + 5);
    const bRTop = onSidePlane(bPillarX - bTopW * 0.5, roofZ - 14);
    const bFTop = onSidePlane(bPillarX + bTopW * 0.5, roofZ - 14);

    const cFBot = onSidePlane(bootFrontX + cBaseW, waistRearZ + 6);
    const cRBot = onSidePlane(bootFrontX, waistRearZ);
    const cRTop = onSidePlane(roofRearX, roofZ - 14);
    const cFTop = onSidePlane(roofRearX + cTopW, roofZ - 14);

    // Door glass (strictly planar, seated cleanly between A- and B-pillar inner faces)
    const dgGeo = trackGeo(
      buildQuadGeo(
        onSidePlane(aRBot.x + 2, aRBot.z - 2, -6),
        onSidePlane(bFBot.x - 2, bFBot.z - 2, -6),
        onSidePlane(bFTop.x - 2, bFTop.z, -6),
        onSidePlane(aRTop.x + 2, aRTop.z, -6)
      )
    );
    group.add(new THREE.Mesh(dgGeo, matGlass));

    // Rear quarter glass (strictly planar, seated between B-pillar and wide swept C-pillar)
    const qgGeo = trackGeo(
      buildQuadGeo(
        onSidePlane(bRBot.x + 2, bRBot.z - 2, -6),
        onSidePlane(cFBot.x - 2, cFBot.z - 2, -6),
        onSidePlane(cFTop.x - 2, cFTop.z, -6),
        onSidePlane(bRTop.x + 2, bRTop.z, -6)
      )
    );
    group.add(new THREE.Mesh(qgGeo, matGlass));

    // Substantial boxed A-pillar (62 mm base -> 52 mm top, 28 mm deep solid body section)
    const aGeo = trackGeo(
      buildThickPlanarQuad(aRBot, aFBot, aFTop, aRTop, sideNormal, 28)
    );
    const aMesh = new THREE.Mesh(aGeo, matBodySolid);
    aMesh.name = sign === 1 ? 'escort-a-pillar-left' : 'escort-a-pillar-right';
    aMesh.castShadow = true;
    aMesh.receiveShadow = true;
    group.add(aMesh);

    // Substantial boxed B-pillar (72 mm base -> 58 mm top, 24 mm deep solid body section)
    const bGeo = trackGeo(
      buildThickPlanarQuad(bRBot, bFBot, bFTop, bRTop, sideNormal, 24)
    );
    const bMesh = new THREE.Mesh(bGeo, matBodySolid);
    bMesh.name = sign === 1 ? 'escort-b-pillar-left' : 'escort-b-pillar-right';
    bMesh.castShadow = true;
    bMesh.receiveShadow = true;
    group.add(bMesh);

    // Satin-black rubber window gaskets framing the B-pillar leading & trailing edges
    for (const [edgeBot, edgeTop] of [
      [bFBot, bFTop],
      [bRBot, bRTop],
    ] as const) {
      const gGeo = trackGeo(
        buildThickPlanarQuad(
          onSidePlane(edgeBot.x - trimW * 0.5, edgeBot.z, 1),
          onSidePlane(edgeBot.x + trimW * 0.5, edgeBot.z, 1),
          onSidePlane(edgeTop.x + trimW * 0.5, edgeTop.z, 1),
          onSidePlane(edgeTop.x - trimW * 0.5, edgeTop.z, 1),
          sideNormal,
          12
        )
      );
      group.add(new THREE.Mesh(gGeo, matTrimBlack));
    }

    // Iconic wide swept Escort Mk2 C-pillar sail panel (310 mm base -> 145 mm top, 26 mm deep)
    const cGeo = trackGeo(
      buildThickPlanarQuad(cRBot, cFBot, cFTop, cRTop, sideNormal, 26)
    );
    const cMesh = new THREE.Mesh(cGeo, matBodySolid);
    cMesh.name = sign === 1 ? 'escort-c-pillar-left' : 'escort-c-pillar-right';
    cMesh.castShadow = true;
    cMesh.receiveShadow = true;
    group.add(cMesh);

    // Black waist rubber weatherstrips along door & rear quarter window sills
    const waistSealGeo = trackGeo(
      buildThickPlanarQuad(
        onSidePlane(cFBot.x, cFBot.z - 5, 1),
        onSidePlane(aRBot.x, aRBot.z - 5, 1),
        onSidePlane(aRBot.x, aRBot.z + 5, 1),
        onSidePlane(cFBot.x, cFBot.z + 5, 1),
        sideNormal,
        12
      )
    );
    group.add(new THREE.Mesh(waistSealGeo, matTrimBlack));

    // Crisp 2-door shut lines (Magnum 25-19-11-1/2 door leading & trailing edges)
    for (const shutX of [cowlEdgeX - 4, bPillarX - 18]) {
      const shutMesh = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(5, 590, 8)),
        matTrimBlack
      );
      shutMesh.position.copy(toScene(shutX, 368, sign * (bodyW + 5)));
      group.add(shutMesh);
    }

    // Chrome/black rain drip rail along roof edge
    const dripGeo = trackGeo(
      new THREE.TubeGeometry(
        new THREE.LineCurve3(
          toScene(headerEdgeX, headerEdgeZ, sign * (roofW + 6)),
          toScene(roofRearX, roofZ - 14, sign * (roofW + 6))
        ),
        2,
        7,
        6,
        false
      )
    );
    group.add(new THREE.Mesh(dripGeo, matTrimBlack));

    // Door handle & mirror
    const handle = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(110, 32, 18)), matTrimBlack);
    handle.position.copy(toScene(10, 610, sign * (bodyW + 14)));
    group.add(handle);

    const mirBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(72, 68, 120)), matTrimBlack);
    mirBody.position.copy(toScene(840, 738, sign * (bodyW + 62)));
    group.add(mirBody);

    // Works Rally door number (readable both sides!)
    if (livery === 'rally-livery' && doorNumTex) {
      const sideRotY = sign === 1 ? Math.PI : 0;
      const dnGeo = trackGeo(new THREE.PlaneGeometry(340, 340));
      dnGeo.rotateY(sideRotY);
      const dn = new THREE.Mesh(dnGeo, makeDecalMat(doorNumTex));
      dn.position.copy(toScene(220, 445, sign * (bodyW + 12)));
      group.add(dn);
    }

    // Rear quarter RS 1800 script badge
    if (livery === 'rally-livery' && rs1800Tex) {
      const sideRotY = sign === 1 ? Math.PI : 0;
      const badgeGeo = trackGeo(new THREE.PlaneGeometry(340, 82));
      badgeGeo.rotateY(sideRotY);
      const badge = new THREE.Mesh(badgeGeo, makeDecalMat(rs1800Tex));
      badge.position.copy(toScene(-1490, 520, sign * (bodyW + 12)));
      group.add(badge);
    }
  }

  // ------------------------------------------------------------------
  // 5. Iconic Mk2 RS1800 Front Fascia: Full-Width Grille, Twin 7" Headlamps,
  //    4 Cibie Oscar Spotlights & Group 4 Chin Air Dam
  // ------------------------------------------------------------------
  const grilleGeo = trackGeo(new THREE.PlaneGeometry(bodyW * 2 - 120, 178));
  grilleGeo.rotateY(Math.PI / 2);
  const grille = new THREE.Mesh(grilleGeo, matGrille);
  grille.position.copy(toScene(frontNoseX + 4, 472, 0));
  group.add(grille);

  // Selectable front chin spoiler: deep Gr.4 competition air dam, slim Mexico/RS lip, or none
  if (frontSpoiler !== 'none') {
    const spGrp = new THREE.Group();
    spGrp.name = 'escort-mk2-front-spoiler';
    spGrp.userData.frontSpoiler = frontSpoiler;

    if (frontSpoiler === 'gr4-airdam') {
      const bibHalfW =
        archFlare === 'standard-steel'
          ? bodyW - 20
          : Math.min(frontArchW - 35, bodyW + 65);
      const bibGeo = trackGeo(new THREE.BoxGeometry(85, 118, bibHalfW * 2));
      const bib = new THREE.Mesh(bibGeo, matBodySolid);
      bib.position.copy(toScene(frontNoseX + 18, 72, 0));
      bib.castShadow = true;
      spGrp.add(bib);

      // Lower brake duct opening in front air dam
      const lowVentGeo = trackGeo(new THREE.BoxGeometry(14, 58, 720));
      const lowVent = new THREE.Mesh(lowVentGeo, matWheelWell);
      lowVent.position.copy(toScene(frontNoseX + 58, 86, 0));
      spGrp.add(lowVent);
    } else {
      // Period Mk2 Mexico / RS2000 slim matte-black polyurethane chin lip
      const lipGeo = trackGeo(new THREE.BoxGeometry(58, 68, (bodyW - 22) * 2));
      const lipMesh = new THREE.Mesh(lipGeo, matTrimBlack);
      lipMesh.position.copy(toScene(frontNoseX + 10, 56, 0));
      lipMesh.castShadow = true;
      spGrp.add(lipMesh);
    }
    group.add(spGrp);
  }

  for (const sign of [1, -1] as const) {
    const sideTag = sign > 0 ? 'left' : 'right';

    // Selectable 7" round (RS1800 / Mexico / Works Gr.4) or rectangular square (GL / Sport / Ghia) headlamps
    const hlGrp = new THREE.Group();
    hlGrp.name = `escort-mk2-headlamp-${sideTag}`;
    hlGrp.userData.headlampStyle = headlampStyle;
    if (headlampStyle === 'square') {
      const sqBezel = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(16, 134, 212)),
        matChrome
      );
      sqBezel.position.copy(toScene(frontNoseX + 6, 472, sign * 576));
      hlGrp.add(sqBezel);

      const sqLens = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(14, 118, 194)),
        matHeadlampWarm
      );
      sqLens.position.copy(toScene(frontNoseX + 10, 472, sign * 576));
      hlGrp.add(sqLens);
    } else {
      const hlRing = trackGeo(new THREE.TorusGeometry(82, 10, 10, 22));
      hlRing.rotateY(Math.PI / 2);
      const hlRingMesh = new THREE.Mesh(hlRing, matChrome);
      hlRingMesh.position.copy(toScene(frontNoseX + 8, 472, sign * 580));
      hlGrp.add(hlRingMesh);

      const hlLens = trackGeo(new THREE.CircleGeometry(78, 22));
      hlLens.rotateY(Math.PI / 2);
      const hlLensMesh = new THREE.Mesh(hlLens, matHeadlampWarm);
      hlLensMesh.position.copy(toScene(frontNoseX + 10, 472, sign * 580));
      hlGrp.add(hlLensMesh);
    }
    group.add(hlGrp);

    // Works Group 4 bumperless Mk2: front amber indicator mounts on the front valance under headlamps
    // (When front quarter bumpers ARE fitted, the Mk2 indicator mounts recessed inside each bumper below)
    if (frontQuarterBumpers === 'none') {
      const indGrp = new THREE.Group();
      indGrp.name = `escort-mk2-front-indicator-${sideTag}`;
      indGrp.userData.mountLocation = 'valance';

      const bezel = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(14, 42, 156)),
        matTrimBlack
      );
      bezel.position.copy(toScene(frontNoseX + 4, 304, sign * 585));
      indGrp.add(bezel);

      const lens = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(16, 34, 144)),
        matAmber
      );
      lens.position.copy(toScene(frontNoseX + 8, 304, sign * 585));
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
    const frontStandoff = 26;
    const sideStandoff = archFlare === 'standard-steel' ? 8 : 12;
    const xCornerRear = frontNoseX - 20;
    const xRearEnd = frontNoseX - 52; // authentic ~78 mm side return past wing corner, 331 mm clear of front arch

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

      // Authentic Mk2 bumper-mounted front amber indicator recessed directly into the quarter bumper face
      const indMidY = 601;
      const indFaceX = xFrontSkin + frontStandoff + 20.5;
      const indGrp = new THREE.Group();
      indGrp.name = `escort-mk2-front-indicator-${sideTag}`;
      indGrp.userData.mountLocation = 'bumper';

      const indBezel = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(10, 34, 146)),
        rubberCapMat
      );
      indBezel.position.copy(toScene(indFaceX - 1, zBumper, sign * indMidY));
      indGrp.add(indBezel);

      const indLens = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(10, 26, 134)),
        matAmber
      );
      indLens.position.copy(toScene(indFaceX + 3.5, zBumper, sign * indMidY));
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
  // 6. Signature Mk2 Rear Fascia: Black Tail Panel, Rectangular Lamps,
  //    RS 1800 Plate, Rubber Boot Lip Spoiler & Single Side Exhaust
  // ------------------------------------------------------------------
  const tailBand = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(14, 152, (bodyW - 22) * 2)),
    matTrimBlack
  );
  tailBand.position.copy(toScene(rearTailX - 4, 480, 0));
  group.add(tailBand);

  // Magnum 25-19-98-0 rubber lamp seal surrounds + 25-19-98-5/6 rectangular lenses
  for (const sign of [1, -1] as const) {
    const bezel = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(16, 134, 374)), matTrimBlack);
    bezel.position.copy(toScene(rearTailX - 6, 480, sign * 540));
    group.add(bezel);
  }

  const lLampGeo = trackGeo(new THREE.PlaneGeometry(360, 122));
  lLampGeo.rotateY(-Math.PI / 2);
  const lLamp = new THREE.Mesh(lLampGeo, matTailLeft);
  lLamp.position.copy(toScene(rearTailX - 15, 480, 540));
  group.add(lLamp);

  const rLampGeo = trackGeo(new THREE.PlaneGeometry(360, 122));
  rLampGeo.rotateY(-Math.PI / 2);
  const rLamp = new THREE.Mesh(rLampGeo, matTailRight);
  rLamp.position.copy(toScene(rearTailX - 15, 480, -540));
  group.add(rLamp);

  if (plateTex) {
    const pGeo = trackGeo(new THREE.PlaneGeometry(490, 108));
    pGeo.rotateY(-Math.PI / 2);
    const pMesh = new THREE.Mesh(pGeo, makeDecalMat(plateTex));
    pMesh.position.copy(toScene(rearTailX - 13, 480, 0));
    group.add(pMesh);
  }

  // Classic RS bootlid lip spoiler (matte-black rubber or body-coloured GRP)
  const lipGeo = trackGeo(new THREE.BoxGeometry(82, 42, (bodyW - 22) * 2));
  const lip = new THREE.Mesh(
    lipGeo,
    rearSpoilerFinish === 'body-grp' ? matBodySolid : matTrimBlack
  );
  lip.name = 'escort-mk2-rear-spoiler';
  lip.userData.spoilerFinish = rearSpoilerFinish;
  lip.position.copy(toScene(bootRearX + 20, 666, 0));
  lip.castShadow = true;
  group.add(lip);

  // Selectable rear bumper bar (satin black, chrome, or bumperless)
  if (rearBumper !== 'none') {
    const rBumper = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(82, 54, (bodyW - 14) * 2)),
      rearBumper === 'chrome' ? matChrome : matTrimBlack
    );
    rBumper.name = 'escort-mk2-rear-bumper';
    rBumper.userData.bumperStyle = rearBumper;
    rBumper.position.copy(toScene(rearTailX - 24, 240, 0));
    group.add(rBumper);
  }

  // Single left-side brushed-chrome rally exhaust pipe
  const exGeo = trackGeo(new THREE.CylinderGeometry(32, 32, 160, 14));
  exGeo.rotateZ(Math.PI / 2);
  const ex = new THREE.Mesh(exGeo, matChrome);
  ex.position.copy(toScene(rearTailX + 40, 125, 420));
  group.add(ex);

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
      const discR = tireSpec ? Math.max(92, Math.min(156, wRimR - 30)) : 132;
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
      shMesh.position.copy(toScene(136, -(tireR - wheelZ) + 1.5, 0));
      shMesh.userData.isGroundShadow = true;
      shMesh.name = 'contact-shadow';
      group.add(shMesh);
    }
  }

  return { group, geometries, materials, textures };
}
