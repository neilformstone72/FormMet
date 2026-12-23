import * as THREE from 'three';
import { CageDimensions } from '../types/engineering';
import {
  computeTireGeometryMm,
  Rs200LiveryId,
  ShowroomWheelTireSpec,
} from './rs200SolidRenderer3d';

export interface EscortMk2SolidBuildOptions {
  livery?: Rs200LiveryId;
  showWheels?: boolean;
  showContactShadow?: boolean;
  isSoftwareGl?: boolean;
  maxAnisotropy?: number;
  wheelTire?: ShowroomWheelTireSpec;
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
  kind: 'grille' | 'tail-left' | 'tail-right' | 'plate' | 'cibie' | 'rs1800' | 'door-num',
  anisotropy: number
): THREE.CanvasTexture | null {
  const dims: Record<typeof kind, [number, number]> = {
    grille: [1024, 160],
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
    ctx.fillStyle = '#0d1015';
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = '#262d38';
    ctx.lineWidth = 8;
    for (let y = 26; y < H; y += 26) {
      ctx.beginPath();
      ctx.moveTo(14, y);
      ctx.lineTo(W - 14, y);
      ctx.stroke();
    }
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 6;
    ctx.strokeRect(4, 4, W - 8, H - 8);
    // Subtle silver Ford script oval center badge
    ctx.fillStyle = '#1d4ed8';
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.ellipse(W * 0.5, H * 0.5, 62, 26, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (kind === 'tail-left' || kind === 'tail-right') {
    // Classic Mk2 rectangular tail-lamp: Amber outer | Red stop/tail | White reverse inner
    const isLeft = kind === 'tail-left';
    const amber = '#d97706';
    const red = '#b91c1c';
    const rev = '#e2e8f0';
    ctx.fillStyle = isLeft ? amber : rev;
    ctx.fillRect(0, 0, W * 0.28, H);
    ctx.fillStyle = red;
    ctx.fillRect(W * 0.28, 0, W * 0.44, H);
    ctx.fillStyle = isLeft ? rev : amber;
    ctx.fillRect(W * 0.72, 0, W * 0.28, H);
    ctx.strokeStyle = '#0b0e12';
    ctx.lineWidth = 10;
    ctx.strokeRect(5, 5, W - 10, H - 10);
    ctx.beginPath();
    ctx.moveTo(W * 0.28, 0);
    ctx.lineTo(W * 0.28, H);
    ctx.moveTo(W * 0.72, 0);
    ctx.lineTo(W * 0.72, H);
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
  } = options;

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

  // Exact FIA Group 4 Tarmac Escort Mk2 RS1800 Dimensions (mm)
  const L = dims.cabinLength * unitScale; // 1,000 mm
  const RW2 = dims.roofWidth * unitScale * 0.5; // 530 mm
  const H = dims.height * unitScale; // 1,120 mm

  const rearAxleX = -1000 * unitScale;
  const frontAxleX = rearAxleX + 2400 * unitScale; // +1,400 (exact 2,400 mm WB)
  const frontNoseX = frontAxleX + 725 * unitScale; // +2,125
  const rearTailX = rearAxleX - 853 * unitScale; // -1,853 (exact 3,978 mm overall length)

  const bodyW = 785 * unitScale; // 1,570 mm steel bodyshell
  const archW = 850 * unitScale; // 1,700 mm exact FIA Gr.4 tarmac arch width
  const sillW = 695 * unitScale;
  const roofW = Math.max(555 * unitScale, RW2 + 25 * unitScale); // 555 mm
  const roofZ = Math.max(H + 100 * unitScale, 1234 * unitScale); // 1,234 + 15 crown + 135 rideH = 1,384 mm exact!
  const wheelZ = 165 * unitScale; // 135 rideH + 165 = 300 mm tireR -> flush on y = 0!
  const archR = 342 * unitScale;

  const waistFrontZ = 656 * unitScale;
  const waistMidZ = 682 * unitScale;
  const waistRearZ = 694 * unitScale;
  const cowlCenterX = (L - 10 * unitScale);
  const cowlEdgeX = cowlCenterX - 24 * unitScale;
  const cowlCrownZ = 716 * unitScale;
  const cowlEdgeZ = 688 * unitScale;
  const headerEdgeZ = roofZ - 16 * unitScale;
  const rakeRad = (Math.min(52, Math.max(18, dims.windshieldRakeDeg)) * Math.PI) / 180;
  const headerEdgeX = Math.max(
    220 * unitScale,
    cowlEdgeX - (headerEdgeZ - cowlEdgeZ) * Math.tan(rakeRad)
  );
  const headerCenterX = headerEdgeX + 20 * unitScale;
  const roofPeakX = 10 * unitScale;
  const roofRearX = -490 * unitScale;
  const bPillarX = -95 * unitScale;
  const bootFrontX = rearAxleX - 275 * unitScale; // -1,275 mm
  const bootRearX = rearTailX + 24 * unitScale; // -1,829 mm

  const sideUV = (p: Pt3): [number, number] => [
    Math.max(0, Math.min(1, (p.x - rearTailX) / (frontNoseX - rearTailX))),
    Math.max(0, Math.min(1, p.z / (1300 * unitScale))),
  ];

  // Textures
  const liveryTex = trackTex(makeEscortSideLivery(livery, anisotropy));
  const grilleTex = trackTex(makeEscortDecal('grille', anisotropy));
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
    xSweep = 16 * unitScale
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
  // 1. Upper Boxy Mk2 Shell: Flat Bonnet, Windscreen, Roof, Backlight, Bootlid
  // ------------------------------------------------------------------
  // Bonnet (flat crisp 1970s Escort Mk2 hood from upright nose to scuttle)
  addLoft(
    [
      makeCrownStation(frontNoseX - 10, 622, bodyW - 14, 608, 12),
      makeCrownStation(frontAxleX, 668, bodyW - 4, 656, 12),
      makeCrownStation(cowlCenterX, cowlCrownZ, bodyW - 8, cowlEdgeZ, 24),
    ],
    matBodySolid,
    upOut
  );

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
      makeCrownStation(roofPeakX, roofZ + 15 * unitScale, roofW + 4, roofZ - 4, 8),
      makeCrownStation(roofRearX, roofZ + 6 * unitScale, roofW, roofZ - 14, 14),
    ],
    matBodySolid,
    upOut
  );

  // Rear Backlight Window (clean slope from roof rear down to bootlid front)
  addLoft(
    [
      makeCrownStation(roofRearX, roofZ + 6 * unitScale, roofW - 10, roofZ - 14, 14),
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
    const midZ = botZ + (topZ - botZ) * 0.5;
    const isSill = Math.abs(x) < 1000 && botZ < 60;
    const yBot = isSill ? sillW : bodyW - 14;
    const yMid = bodyW + 6;
    const yTop = bodyW - 8;
    return [
      { x, z: topZ, y: yTop },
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
  // 3. Signature Gr.4 Tarmac Box-Arch Extensions (flat-sided ±850 mm = 1,700 mm exact!)
  //    with closed inner wheel-well liners & vertical bulkheads
  // ------------------------------------------------------------------
  const buildBoxGr4Arch = (axleX: number) => {
    const segs = 18;
    const outerArc: Pt3[] = [];
    const lipTop: Pt3[] = [];
    const innerTop: Pt3[] = [];
    const wellInner: Pt3[] = [];

    for (let i = 0; i <= segs; i++) {
      const a = Math.PI * (i / segs);
      const cx = axleX + Math.cos(a) * archR;
      const cz = Math.max(24, wheelZ + Math.sin(a) * archR);
      // Iconic square-shouldered flat Gr.4 tarmac box arch top
      const flareOut = archW;
      const boxTopZ = Math.min(585 * unitScale, wheelZ + archR + 72 * unitScale);
      const topZ = Math.max(cz + 30, boxTopZ - Math.pow(Math.cos(a), 4) * 90);
      outerArc.push({ x: cx, y: flareOut, z: cz });
      lipTop.push({ x: cx, y: flareOut - 4, z: topZ });
      innerTop.push({ x: cx, y: bodyW - 6, z: topZ + 12 });
      wellInner.push({ x: cx, y: bodyW - 245, z: cz });
    }

    for (const sign of [1, -1] as const) {
      // Box arch outer wall + flat top shelf joining seamlessly into steel body wall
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
            { x: endX, y: sign * archW, z: 24 },
            { x: endX, y: sign * archW, z: wheelZ + 180 },
            { x: endX, y: sign * (bodyW - 245), z: wheelZ + 180 }
          )
        );
        group.add(new THREE.Mesh(cap, matWheelWell));
      }
    }
  };
  buildBoxGr4Arch(frontAxleX);
  buildBoxGr4Arch(rearAxleX);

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

  const aBaseW = 62 * unitScale;
  const aTopW = 52 * unitScale;
  const bBaseW = 72 * unitScale;
  const bTopW = 58 * unitScale;
  const cBaseW = 310 * unitScale;
  const cTopW = 145 * unitScale;
  const trimW = 8 * unitScale;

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
    const aRTop = onSidePlane(headerEdgeX - (aTopW - 2 * unitScale), headerEdgeZ - 8);
    const aFTop = onSidePlane(headerEdgeX + 2 * unitScale, headerEdgeZ);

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
        onSidePlane(aRBot.x + 2, aRBot.z - 2, -6 * unitScale),
        onSidePlane(bFBot.x - 2, bFBot.z - 2, -6 * unitScale),
        onSidePlane(bFTop.x - 2, bFTop.z, -6 * unitScale),
        onSidePlane(aRTop.x + 2, aRTop.z, -6 * unitScale)
      )
    );
    group.add(new THREE.Mesh(dgGeo, matGlass));

    // Rear quarter glass (strictly planar, seated between B-pillar and wide swept C-pillar)
    const qgGeo = trackGeo(
      buildQuadGeo(
        onSidePlane(bRBot.x + 2, bRBot.z - 2, -6 * unitScale),
        onSidePlane(cFBot.x - 2, cFBot.z - 2, -6 * unitScale),
        onSidePlane(cFTop.x - 2, cFTop.z, -6 * unitScale),
        onSidePlane(bRTop.x + 2, bRTop.z, -6 * unitScale)
      )
    );
    group.add(new THREE.Mesh(qgGeo, matGlass));

    // Substantial boxed A-pillar (62 mm base -> 52 mm top, 28 mm deep solid body section)
    const aGeo = trackGeo(
      buildThickPlanarQuad(aRBot, aFBot, aFTop, aRTop, sideNormal, 28 * unitScale)
    );
    const aMesh = new THREE.Mesh(aGeo, matBodySolid);
    aMesh.name = sign === 1 ? 'escort-a-pillar-left' : 'escort-a-pillar-right';
    aMesh.castShadow = true;
    aMesh.receiveShadow = true;
    group.add(aMesh);

    // Substantial boxed B-pillar (72 mm base -> 58 mm top, 24 mm deep solid body section)
    const bGeo = trackGeo(
      buildThickPlanarQuad(bRBot, bFBot, bFTop, bRTop, sideNormal, 24 * unitScale)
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
          onSidePlane(edgeBot.x - trimW * 0.5, edgeBot.z, 1 * unitScale),
          onSidePlane(edgeBot.x + trimW * 0.5, edgeBot.z, 1 * unitScale),
          onSidePlane(edgeTop.x + trimW * 0.5, edgeTop.z, 1 * unitScale),
          onSidePlane(edgeTop.x - trimW * 0.5, edgeTop.z, 1 * unitScale),
          sideNormal,
          12 * unitScale
        )
      );
      group.add(new THREE.Mesh(gGeo, matTrimBlack));
    }

    // Iconic wide swept Escort Mk2 C-pillar sail panel (310 mm base -> 145 mm top, 26 mm deep)
    const cGeo = trackGeo(
      buildThickPlanarQuad(cRBot, cFBot, cFTop, cRTop, sideNormal, 26 * unitScale)
    );
    const cMesh = new THREE.Mesh(cGeo, matBodySolid);
    cMesh.name = sign === 1 ? 'escort-c-pillar-left' : 'escort-c-pillar-right';
    cMesh.castShadow = true;
    cMesh.receiveShadow = true;
    group.add(cMesh);

    // Black waist rubber weatherstrips along door & rear quarter window sills
    const waistSealGeo = trackGeo(
      buildThickPlanarQuad(
        onSidePlane(cFBot.x, cFBot.z - 5 * unitScale, 1 * unitScale),
        onSidePlane(aRBot.x, aRBot.z - 5 * unitScale, 1 * unitScale),
        onSidePlane(aRBot.x, aRBot.z + 5 * unitScale, 1 * unitScale),
        onSidePlane(cFBot.x, cFBot.z + 5 * unitScale, 1 * unitScale),
        sideNormal,
        12 * unitScale
      )
    );
    group.add(new THREE.Mesh(waistSealGeo, matTrimBlack));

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

  // Gr.4 front bib spoiler / air dam lip
  const bibGeo = trackGeo(new THREE.BoxGeometry(85, 118, (archW - 35) * 2));
  const bib = new THREE.Mesh(bibGeo, matBodySolid);
  bib.position.copy(toScene(frontNoseX + 18, 72, 0));
  bib.castShadow = true;
  group.add(bib);

  // Lower brake duct opening in front air dam
  const lowVentGeo = trackGeo(new THREE.BoxGeometry(14, 58, 720));
  const lowVent = new THREE.Mesh(lowVentGeo, matWheelWell);
  lowVent.position.copy(toScene(frontNoseX + 58, 86, 0));
  group.add(lowVent);

  for (const sign of [1, -1] as const) {
    // Recessed 7" round headlamps
    const hlRing = trackGeo(new THREE.TorusGeometry(82, 10, 10, 22));
    hlRing.rotateY(Math.PI / 2);
    const hlRingMesh = new THREE.Mesh(hlRing, matChrome);
    hlRingMesh.position.copy(toScene(frontNoseX + 8, 472, sign * 580));
    group.add(hlRingMesh);

    const hlLens = trackGeo(new THREE.CircleGeometry(78, 22));
    hlLens.rotateY(Math.PI / 2);
    const hlLensMesh = new THREE.Mesh(hlLens, matHeadlampWarm);
    hlLensMesh.position.copy(toScene(frontNoseX + 10, 472, sign * 580));
    group.add(hlLensMesh);

    // Front amber indicator under grille corners
    const ind = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(16, 40, 148)), matAmber);
    ind.position.copy(toScene(frontNoseX + 6, 304, sign * 585));
    group.add(ind);

    // Twin pairs of Cibie Oscar rally spotlights (4 total across nose!)
    for (const [spY, spZ] of [
      [195, 458],
      [355, 290],
    ]) {
      const spBody = trackGeo(new THREE.CylinderGeometry(84, 80, 56, 22));
      spBody.rotateZ(Math.PI / 2);
      const spMesh = new THREE.Mesh(spBody, matTrimBlack);
      spMesh.position.copy(toScene(frontNoseX + 36, spZ, sign * spY));
      group.add(spMesh);

      const spFace = trackGeo(new THREE.CircleGeometry(79, 22));
      spFace.rotateY(Math.PI / 2);
      const spFaceMesh = new THREE.Mesh(
        spFace,
        livery === 'rally-livery' ? matCibieCover : matHeadlampWarm
      );
      spFaceMesh.position.copy(toScene(frontNoseX + 65, spZ, sign * spY));
      group.add(spFaceMesh);
    }

    // Black front corner quarter-bumperette
    const fbGeo = trackGeo(new THREE.BoxGeometry(85, 46, 250));
    const fb = new THREE.Mesh(fbGeo, matTrimBlack);
    fb.position.copy(toScene(frontNoseX + 12, 245, sign * (bodyW - 115)));
    group.add(fb);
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

  const lLampGeo = trackGeo(new THREE.PlaneGeometry(360, 122));
  lLampGeo.rotateY(-Math.PI / 2);
  const lLamp = new THREE.Mesh(lLampGeo, matTailLeft);
  lLamp.position.copy(toScene(rearTailX - 13, 480, 540));
  group.add(lLamp);

  const rLampGeo = trackGeo(new THREE.PlaneGeometry(360, 122));
  rLampGeo.rotateY(-Math.PI / 2);
  const rLamp = new THREE.Mesh(rLampGeo, matTailRight);
  rLamp.position.copy(toScene(rearTailX - 13, 480, -540));
  group.add(rLamp);

  if (plateTex) {
    const pGeo = trackGeo(new THREE.PlaneGeometry(490, 108));
    pGeo.rotateY(-Math.PI / 2);
    const pMesh = new THREE.Mesh(pGeo, makeDecalMat(plateTex));
    pMesh.position.copy(toScene(rearTailX - 13, 480, 0));
    group.add(pMesh);
  }

  // Classic matte-black rubber RS bootlid lip spoiler
  const lipGeo = trackGeo(new THREE.BoxGeometry(82, 42, (bodyW - 22) * 2));
  const lip = new THREE.Mesh(lipGeo, matTrimBlack);
  lip.position.copy(toScene(bootRearX + 20, 666, 0));
  lip.castShadow = true;
  group.add(lip);

  // Rear chrome/black bumper bar
  const rBumper = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(82, 54, (bodyW - 14) * 2)),
    matTrimBlack
  );
  rBumper.position.copy(toScene(rearTailX - 24, 240, 0));
  group.add(rBumper);

  // Single left-side brushed-chrome rally exhaust pipe
  const exGeo = trackGeo(new THREE.CylinderGeometry(32, 32, 160, 14));
  exGeo.rotateZ(Math.PI / 2);
  const ex = new THREE.Mesh(exGeo, matChrome);
  ex.position.copy(toScene(rearTailX + 40, 125, 420));
  group.add(ex);

  // ------------------------------------------------------------------
  // 7. Deep-Dish 8-Spoke Minilite Tarmac Rally Wheels
  //    (Parametric when options.wheelTire is provided; defaults to exact
  //    legacy tireR = 300, rimR = 165, wheelW = 225, flush on y = 0)
  // ------------------------------------------------------------------
  const tireSpec = options.wheelTire ? computeTireGeometryMm(options.wheelTire) : null;
  const tireR = tireSpec ? tireSpec.tireRadiusMm : 300;
  const rimR = tireSpec ? tireSpec.rimRadiusMm : 165;
  const wheelW = tireSpec ? tireSpec.tireWidthMm : 225;
  const offsetDeltaMm = tireSpec ? tireSpec.offsetDeltaMm : 0;

  if (showWheels) {
    const sidewallMm = Math.max(18, tireR - rimR);
    const halfW = wheelW * 0.5;
    const shoulderDrop = Math.min(18, sidewallMm * 0.28);
    const shoulderInset = Math.min(24, Math.max(12, halfW * 0.22));
    const lipInset = Math.min(10, Math.max(4, halfW * 0.09));
    const beadRise = Math.min(36, sidewallMm * 0.42);
    const barrelLipInset = Math.min(12, Math.max(6, halfW * 0.11));
    const barrelInnerR = Math.max(58, rimR - 26);
    const spokeFaceDepth = Math.min(58, Math.max(24, halfW * 0.52));
    const discR = tireSpec ? Math.max(92, Math.min(156, rimR - 30)) : 132;
    const caliperW = Math.min(68, discR * 0.52);
    const caliperH = Math.min(108, discR * 0.82);
    const hubR = Math.min(46, rimR * 0.28);
    const spokeLen = Math.max(42, rimR - Math.max(42, hubR + 2));

    const tireProfile: THREE.Vector2[] = [
      new THREE.Vector2(rimR - 4, -halfW + lipInset),
      new THREE.Vector2(rimR + beadRise, -halfW),
      new THREE.Vector2(tireR - shoulderDrop, -halfW + Math.min(6, shoulderInset * 0.3)),
      new THREE.Vector2(tireR, -halfW + shoulderInset),
      new THREE.Vector2(tireR, halfW - shoulderInset),
      new THREE.Vector2(tireR - shoulderDrop, halfW - Math.min(6, shoulderInset * 0.3)),
      new THREE.Vector2(rimR + beadRise, halfW),
      new THREE.Vector2(rimR - 4, halfW - lipInset),
      new THREE.Vector2(rimR - 4, -halfW + lipInset),
    ];
    const sharedTireGeo = trackGeo(new THREE.LatheGeometry(tireProfile, 32));
    sharedTireGeo.rotateX(Math.PI / 2);

    const rimProfile: THREE.Vector2[] = [
      new THREE.Vector2(barrelInnerR, -halfW + barrelLipInset),
      new THREE.Vector2(rimR, -halfW + Math.min(8, barrelLipInset * 0.7)),
      new THREE.Vector2(rimR, halfW - Math.min(8, barrelLipInset * 0.7)),
      new THREE.Vector2(rimR - 14, halfW - Math.min(6, barrelLipInset * 0.5)),
      new THREE.Vector2(rimR - 22, halfW - spokeFaceDepth),
      new THREE.Vector2(barrelInnerR, -halfW + barrelLipInset),
    ];
    const sharedBarrelGeo = trackGeo(new THREE.LatheGeometry(rimProfile, 28));
    sharedBarrelGeo.rotateX(Math.PI / 2);

    const sharedDiscGeo = trackGeo(new THREE.CylinderGeometry(discR, discR, 24, 24));
    sharedDiscGeo.rotateX(Math.PI / 2);
    const sharedHubGeo = trackGeo(new THREE.CylinderGeometry(hubR, hubR + 8, 58, 18));
    sharedHubGeo.rotateX(Math.PI / 2);
    const sharedSpokeGeo = trackGeo(new THREE.BoxGeometry(Math.min(30, rimR * 0.18), spokeLen, 24));
    const sharedCaliperGeo = trackGeo(new THREE.BoxGeometry(caliperW, caliperH, 48));

    const wheelCoords = [
      { x: frontAxleX, y: 725 },
      { x: frontAxleX, y: -725 },
      { x: rearAxleX, y: 725 },
      { x: rearAxleX, y: -725 },
    ];

    for (const wc of wheelCoords) {
      const sign = wc.y >= 0 ? 1 : -1;
      const wg = new THREE.Group();
      wg.position.copy(toScene(wc.x, wheelZ, wc.y + sign * offsetDeltaMm));

      const tireMesh = new THREE.Mesh(sharedTireGeo, matTire);
      tireMesh.castShadow = true;
      tireMesh.receiveShadow = true;
      wg.add(tireMesh);
      wg.add(new THREE.Mesh(sharedBarrelGeo, matAlloy));

      const disc = new THREE.Mesh(sharedDiscGeo, matBrakeDisc);
      disc.position.z = -sign * 16;
      wg.add(disc);
      const caliper = new THREE.Mesh(sharedCaliperGeo, matCaliper);
      caliper.position.set(-(discR * 0.62), discR * 0.41, -sign * 16);
      wg.add(caliper);

      const faceZ = -sign * Math.max(18, halfW - spokeFaceDepth - 6);
      const hub = new THREE.Mesh(sharedHubGeo, matMiniliteCenter);
      hub.position.z = faceZ;
      wg.add(hub);

      const cap = new THREE.Mesh(sharedHubGeo, matChrome);
      cap.scale.set(0.42, 0.42, 0.55);
      cap.position.z = faceZ - sign * 18;
      wg.add(cap);

      // 8 classic Minilite spokes
      const midR = hubR * 0.82 + spokeLen * 0.5;
      for (let i = 0; i < 8; i++) {
        const ang = (i / 8) * Math.PI * 2;
        const spoke = new THREE.Mesh(sharedSpokeGeo, matMiniliteCenter);
        spoke.position.set(Math.cos(ang) * midR, Math.sin(ang) * midR, faceZ);
        spoke.rotation.z = ang - Math.PI / 2;
        wg.add(spoke);
      }
      group.add(wg);
    }
  }

  // ------------------------------------------------------------------
  // 8. Grounded Radial Contact Shadow
  // ------------------------------------------------------------------
  if (showContactShadow) {
    const shTex = trackTex(makeContactShadow(anisotropy));
    if (shTex) {
      const shGeo = trackGeo(new THREE.PlaneGeometry(4450, 2180 + Math.max(0, offsetDeltaMm) * 2));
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
