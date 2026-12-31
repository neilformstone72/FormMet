import * as THREE from 'three';
import {
  CageDimensions,
  EscortArchFlareType,
  EscortFrontBumperStyle,
  EscortFrontSpoilerStyle,
  EscortHeadlampStyle,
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
import type { EscortArchFlareSpec } from './escortMk2SolidRenderer3d';

/**
 * Verified Ford Escort Mk1 (1968–1974) arch flare profiles referenced to the
 * 1,570 mm (±785 mm) factory steel bodyshell width.
 */
export const ESCORT_MK1_ARCH_FLARE_OPTIONS: ReadonlyArray<EscortArchFlareSpec> = [
  {
    id: 'standard-steel',
    label: 'Standard Steel (1,570 mm)',
    shortLabel: 'Std 1570',
    frontHalfWidthMm: 785,
    rearHalfWidthMm: 785,
    frontOverallWidthMm: 1570,
    rearOverallWidthMm: 1570,
    frontFlarePerSideMm: 0,
    rearFlarePerSideMm: 0,
    mountsAboveSwage: false,
    notes: 'Factory un-arched Mk1 steel wings (1,570 mm overall width).',
  },
  {
    id: 'forest-13',
    label: 'AVO Steel Bubble (1,680 mm)',
    shortLabel: 'AVO 1680',
    frontHalfWidthMm: 840,
    rearHalfWidthMm: 840,
    frontOverallWidthMm: 1680,
    rearOverallWidthMm: 1680,
    frontFlarePerSideMm: 55,
    rearFlarePerSideMm: 55,
    mountsAboveSwage: false,
    notes: 'AVO / Forest 13" rounded steel bubble arches (+55 mm/side over 1,570 mm tub).',
  },
  {
    id: 'tarmac-1700',
    label: 'Works Gr.4 Bubble (1,720 mm)',
    shortLabel: 'Bubble 1720',
    frontHalfWidthMm: 860,
    rearHalfWidthMm: 860,
    frontOverallWidthMm: 1720,
    rearOverallWidthMm: 1720,
    frontFlarePerSideMm: 75,
    rearFlarePerSideMm: 75,
    mountsAboveSwage: true,
    notes: 'Works RS1600 Gr.4 rounded steel bubble arches (+75 mm/side, 1,720 mm overall).',
  },
  {
    id: 'tarmac-wide',
    label: 'Wide 15" Bubble (1,740F / 1,820R)',
    shortLabel: 'Wide 15"',
    frontHalfWidthMm: 870,
    rearHalfWidthMm: 910,
    frontOverallWidthMm: 1740,
    rearOverallWidthMm: 1820,
    frontFlarePerSideMm: 85,
    rearFlarePerSideMm: 125,
    mountsAboveSwage: true,
    notes: 'Wide tarmac competition bubble arches (+85 mm/side front, +125 mm/side rear).',
  },
];

export function getEscortMk1ArchFlareMetrics(
  archFlare: EscortArchFlareType = 'tarmac-1700'
): EscortArchFlareSpec {
  return (
    ESCORT_MK1_ARCH_FLARE_OPTIONS.find((opt) => opt.id === archFlare) ??
    ESCORT_MK1_ARCH_FLARE_OPTIONS[2]
  );
}

export interface EscortMk1SolidBuildOptions {
  livery?: Rs200LiveryId;
  showWheels?: boolean;
  showContactShadow?: boolean;
  isSoftwareGl?: boolean;
  maxAnisotropy?: number;
  wheelTire?: ShowroomWheelTireSpec;
  archFlare?: EscortArchFlareType;
  wheelDesign?: VehicleWheelDesign;
  frontQuarterBumpers?: EscortFrontBumperStyle;
  headlampStyle?: EscortHeadlampStyle;
  spotlightConfig?: EscortSpotlightConfig;
  frontSpoiler?: EscortFrontSpoilerStyle;
  rearBumper?: EscortFrontBumperStyle;
  /** Render standalone decorative rear tailpipe (disable when live mechanical exhaust hardware is mounted). */
  showExhaustTip?: boolean;
  /** Render simplified standalone interior placeholder props such as block seats (disable when live cockpit hardware is mounted). */
  showStaticInteriorProps?: boolean;
}

export interface EscortMk1SolidSceneResult {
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
      const p = stations[r][c];
      const y = useSideMirror ? sign * p.y : p.y;
      const v = toScene(p.x, p.z, y);
      positions.push(v.x, v.y, v.z);
      const [u, tv] = uvFn({ x: p.x, y, z: p.z });
      uvs.push(u, tv);
    }
  }

  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  const c = new THREE.Vector3();
  const ab = new THREE.Vector3();
  const ac = new THREE.Vector3();
  const n = new THREE.Vector3();

  const pushTri = (i0: number, i1: number, i2: number, pRef: Pt3) => {
    a.set(positions[i0 * 3], positions[i0 * 3 + 1], positions[i0 * 3 + 2]);
    b.set(positions[i1 * 3], positions[i1 * 3 + 1], positions[i1 * 3 + 2]);
    c.set(positions[i2 * 3], positions[i2 * 3 + 1], positions[i2 * 3 + 2]);
    ab.subVectors(b, a);
    ac.subVectors(c, a);
    n.crossVectors(ab, ac);
    if (n.lengthSq() < 1e-8) return;
    const desired = outwardRef(pRef, sign);
    if (n.dot(desired) >= 0) {
      indices.push(i0, i1, i2);
    } else {
      indices.push(i0, i2, i1);
    }
  };

  for (let r = 0; r < rows - 1; r++) {
    for (let col = 0; col < cols - 1; col++) {
      const i00 = r * cols + col;
      const i10 = (r + 1) * cols + col;
      const i01 = r * cols + (col + 1);
      const i11 = (r + 1) * cols + (col + 1);
      const p0 = stations[r][col];
      const p1 = stations[r + 1][col + 1];
      const mid: Pt3 = {
        x: (p0.x + p1.x) * 0.5,
        y: (useSideMirror ? sign : 1) * ((p0.y + p1.y) * 0.5),
        z: (p0.z + p1.z) * 0.5,
      };
      pushTri(i00, i10, i11, mid);
      pushTri(i00, i11, i01, mid);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function buildQuadGeo(p0: Pt3, p1: Pt3, p2: Pt3, p3: Pt3): THREE.BufferGeometry {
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
  geo.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2));
  geo.setIndex([0, 1, 2, 0, 2, 3]);
  geo.computeVertexNormals();
  return geo;
}

function makeMk1SideLivery(
  livery: Rs200LiveryId,
  anisotropy: number
): THREE.CanvasTexture | null {
  const cv = createCanvas(1024, 512);
  if (!cv) return null;
  const { canvas, ctx } = cv;

  const baseHex =
    livery === 'ford-blue'
      ? '#1a3f8f'
      : livery === 'rosso-red'
        ? '#b91c1c'
        : livery === 'signal-yellow'
          ? '#fcdb38'
          : livery === 'signal-orange'
            ? '#e8481d'
            : livery === 'signal-red'
              ? '#aa041a'
              : livery === 'signal-green'
                ? '#21774f'
                : livery === 'signal-blue'
                  ? '#005387'
                  : '#f2f5f9';

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 1024, 512);

  // Subtle vertical body-curve shading
  const shade = ctx.createLinearGradient(0, 0, 0, 512);
  shade.addColorStop(0, 'rgba(255,255,255,0.09)');
  shade.addColorStop(0.45, 'rgba(255,255,255,0)');
  shade.addColorStop(1, 'rgba(0,0,0,0.14)');
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, 1024, 512);

  if (livery === 'rally-livery') {
    // Classic Ford AVO Escort Mk1 RS1600 / Mexico side hockey-stick motorsport stripe
    // Pure geometric (zero mirrored text) so both flanks match cleanly!
    ctx.fillStyle = '#0f3078';
    ctx.fillRect(42, 314, 940, 28);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(42, 300, 940, 10);
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(42, 344, 940, 9);

    // Classic Mk1 Mexico/RS front wing vertical drop accent ahead of front wheel
    ctx.fillStyle = '#0f3078';
    ctx.fillRect(884, 314, 24, 118);
  }

  // Crisp door shut-line seam
  ctx.strokeStyle = 'rgba(15,23,42,0.48)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(418, 175);
  ctx.lineTo(418, 490);
  ctx.moveTo(690, 175);
  ctx.lineTo(690, 490);
  ctx.stroke();

  return finalizeTexture(canvas, true, anisotropy);
}

function makeMk1Decal(
  kind: 'tail' | 'plate' | 'cibie' | 'door-num' | 'scuttle',
  anisotropy: number
): THREE.CanvasTexture | null {
  if (kind === 'tail') {
    // Classic vertical Ford Escort Mk1 tail lamp cluster (Red top / Amber mid / Clear reverse bottom)
    const cv = createCanvas(128, 320);
    if (!cv) return null;
    const { canvas, ctx } = cv;
    ctx.fillStyle = '#14171d';
    ctx.fillRect(0, 0, 128, 320);

    // Top Red Brake/Tail lens
    const redGrad = ctx.createLinearGradient(12, 14, 116, 152);
    redGrad.addColorStop(0, '#dc2626');
    redGrad.addColorStop(0.5, '#ef4444');
    redGrad.addColorStop(1, '#991b1b');
    ctx.fillStyle = redGrad;
    ctx.fillRect(14, 14, 100, 134);

    // Middle Amber Turn-Signal lens
    const ambGrad = ctx.createLinearGradient(12, 156, 116, 240);
    ambGrad.addColorStop(0, '#f59e0b');
    ambGrad.addColorStop(0.5, '#fbbf24');
    ambGrad.addColorStop(1, '#b45309');
    ctx.fillStyle = ambGrad;
    ctx.fillRect(14, 156, 100, 82);

    // Bottom Clear Reverse lens
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(14, 246, 100, 60);

    // Fresnel horizontal lens ribs
    ctx.strokeStyle = 'rgba(0,0,0,0.22)';
    ctx.lineWidth = 2;
    for (let y = 22; y < 304; y += 9) {
      ctx.beginPath();
      ctx.moveTo(14, y);
      ctx.lineTo(114, y);
      ctx.stroke();
    }
    return finalizeTexture(canvas, true, anisotropy);
  }

  if (kind === 'plate') {
    const cv = createCanvas(512, 128);
    if (!cv) return null;
    const { canvas, ctx } = cv;
    ctx.fillStyle = '#111827';
    ctx.fillRect(0, 0, 512, 128);
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 6;
    ctx.strokeRect(8, 8, 496, 112);
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 74px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('RS 1600', 256, 68);
    return finalizeTexture(canvas, true, anisotropy);
  }

  if (kind === 'cibie') {
    const cv = createCanvas(256, 256);
    if (!cv) return null;
    const { canvas, ctx } = cv;
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.arc(128, 128, 124, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#1e3a8a';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(128, 128, 114, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#1e3a8a';
    ctx.font = 'bold 48px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('CIBIE', 128, 130);
    return finalizeTexture(canvas, true, anisotropy);
  }

  if (kind === 'door-num') {
    const cv = createCanvas(256, 256);
    if (!cv) return null;
    const { canvas, ctx } = cv;
    ctx.clearRect(0, 0, 256, 256);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(128, 128, 116, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 7;
    ctx.stroke();
    return finalizeTexture(canvas, true, anisotropy);
  }

  const cv = createCanvas(512, 96);
  if (!cv) return null;
  const { canvas, ctx } = cv;
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(0, 0, 512, 96);
  ctx.fillStyle = '#070a0f';
  for (const bankStart of [44, 286]) {
    for (let i = 0; i < 16; i++) {
      ctx.fillRect(bankStart + i * 11.2, 20, 6.2, 56);
    }
  }
  return finalizeTexture(canvas, true, anisotropy);
}

function makeContactShadow(anisotropy: number): THREE.CanvasTexture | null {
  const cv = createCanvas(512, 256);
  if (!cv) return null;
  const { canvas, ctx } = cv;
  ctx.clearRect(0, 0, 512, 256);
  const grad = ctx.createRadialGradient(256, 128, 36, 256, 128, 228);
  grad.addColorStop(0, 'rgba(0,0,0,0.78)');
  grad.addColorStop(0.55, 'rgba(0,0,0,0.44)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.save();
  ctx.scale(1, 0.52);
  ctx.beginPath();
  ctx.arc(256, 128 / 0.52, 240, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  return finalizeTexture(canvas, true, anisotropy);
}

/**
 * Builds a dedicated, solid PBR Ford Escort Mk1 (1968–1974) Mexico / RS1600
 * showroom model with verified factory proportions:
 *   Length:     3,978 mm (frontNoseX +2,125, rearTailX -1,853)
 *   Wheelbase:  2,400 mm (frontAxle +1,400, rearAxle -1,000)
 *   Width:      1,570 mm standard steel (±785 mm) or 1,680–1,820 mm rounded bubble arches
 *   Height:     1,361 mm curb (roof crown 1,226 + 135 mm ride height)
 *   Signature:  Coke-bottle waist sweep, 3D dog-bone grille, vertical Mk1 tail lamps,
 *               rounded bubble arches, period wheels & Mexico front quarter bumpers.
 */
export function buildEscortMk1SolidModel(
  dims: CageDimensions,
  unitScale: number,
  options: EscortMk1SolidBuildOptions = {}
): EscortMk1SolidSceneResult {
  const {
    livery = 'rally-livery',
    showWheels = true,
    showContactShadow = true,
    isSoftwareGl = false,
    maxAnisotropy = 4,
    archFlare = 'tarmac-1700',
    wheelDesign = 'minilite',
    frontQuarterBumpers = 'chrome',
    headlampStyle = 'round',
    spotlightConfig = 'quad',
    frontSpoiler = 'mexico-lip',
    rearBumper = 'chrome',
    showExhaustTip = true,
    showStaticInteriorProps = true,
  } = options;

  const archSpec = getEscortMk1ArchFlareMetrics(archFlare);
  const anisotropy = isSoftwareGl ? 1 : Math.max(1, maxAnisotropy);

  const group = new THREE.Group();
  group.name = 'escort-mk1-solid-model';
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

  // Verified Ford Escort Mk1 dimensions (mm)
  const L = dims.cabinLength * unitScale; // 1,000 mm
  const RW2 = dims.roofWidth * unitScale * 0.5; // 530 mm
  const H = dims.height * unitScale; // 1,120 mm

  const rearAxleX = -1000;
  const frontAxleX = rearAxleX + 2400; // +1,400 mm (exact 2,400 mm wheelbase)
  const frontNoseX = frontAxleX + 725; // +2,125 mm
  const rearTailX = rearAxleX - 853; // -1,853 mm (exact 3,978 mm overall shell length)

  const bodyW = 780; // 1,570 mm exact Mk1 factory width at shoulder crown (780 + 5 = 785 mm)
  const frontArchW = archSpec.frontHalfWidthMm;
  const rearArchW = archSpec.rearHalfWidthMm;
  const sillW = 684;
  const roofW = Math.max(548, RW2 + 18); // slightly rounder Mk1 roof tumblehome
  const roofZ = Math.max(H + 91, 1211); // 1,211 + 15 crown + 135 rideHeight = 1,361 mm (in 1,346-1,384 mm factory spec)
  const wheelZ = 165; // 135 rideH + 165 = 300 mm tireR -> flush on y = 0
  const archR = 338;

  // Signature Mk1 Coke-bottle waist sweep (higher kick-up over rear haunch)
  const waistFrontZ = 652;
  const waistMidZ = 672;
  const waistRearZ = 706;
  const bonnetRearCenterX = L + 90;
  const cowlCenterX = L - 12;
  const cowlEdgeX = cowlCenterX - 24;
  const cowlCrownZ = 706;
  const cowlEdgeZ = 678;
  const headerEdgeZ = roofZ - 16;
  const rakeRad = (Math.min(52, Math.max(18, dims.windshieldRakeDeg)) * Math.PI) / 180;
  const headerEdgeX = Math.max(
    220,
    cowlEdgeX - (headerEdgeZ - cowlEdgeZ) * Math.tan(rakeRad)
  );
  const headerCenterX = headerEdgeX + 20;
  const roofPeakX = 15;
  const roofRearX = -485;
  const bPillarX = -92;
  const bootFrontX = rearAxleX - 270;
  const bootRearX = rearTailX + 28;

  const sideUV = (p: Pt3): [number, number] => [
    Math.max(0, Math.min(1, (p.x - rearTailX) / (frontNoseX - rearTailX))),
    Math.max(0, Math.min(1, p.z / 1300)),
  ];

  // Procedural textures
  const liveryTex = trackTex(makeMk1SideLivery(livery, anisotropy));
  const tailTex = trackTex(makeMk1Decal('tail', anisotropy));
  const plateTex = trackTex(makeMk1Decal('plate', anisotropy));
  const cibieTex = trackTex(makeMk1Decal('cibie', anisotropy));
  const doorNumTex = trackTex(makeMk1Decal('door-num', anisotropy));
  const scuttleTex = trackTex(makeMk1Decal('scuttle', anisotropy));

  const paintBaseHex =
    livery === 'ford-blue'
      ? 0x1a3f8f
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
                  : 0xf2f5f9;
  const paintMetalness =
    livery === 'ford-blue' ? 0.34 : livery === 'rosso-red' ? 0.2 : 0.08;

  // PBR Materials
  const matBodySolid = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: paintBaseHex,
      metalness: paintMetalness,
      roughness: 0.22,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
      envMapIntensity: 1.38,
      side: THREE.DoubleSide,
    })
  );
  const matBodyLivery = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: liveryTex ?? undefined,
      metalness: paintMetalness * 0.6,
      roughness: 0.22,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
      envMapIntensity: 1.38,
      side: THREE.FrontSide,
    })
  );
  // Plain solid-paint interior liner for livery side skins so exterior stripes/graphics never bleed inside
  const matBodyLiveryInner = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: paintBaseHex,
      metalness: paintMetalness * 0.6,
      roughness: 0.38,
      clearcoat: 0.18,
      clearcoatRoughness: 0.4,
      envMapIntensity: 0.65,
      side: THREE.BackSide,
    })
  );
  const matTrimBlack = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x171b22,
      roughness: 0.64,
      metalness: 0.14,
      envMapIntensity: 0.8,
      side: THREE.DoubleSide,
    })
  );
  // Matte EPDM period window sealing rubber (high roughness contrast against paint & glass)
  const matWindowRubber = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x15181d,
      roughness: 0.88,
      metalness: 0.04,
      side: THREE.DoubleSide,
    })
  );
  const matWheelWell = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x0b0d12,
      roughness: 0.94,
      metalness: 0.04,
      side: THREE.DoubleSide,
    })
  );
  const matGlass = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x1a2c3d,
      roughness: 0.05,
      metalness: 0.12,
      clearcoat: 1.0,
      clearcoatRoughness: 0.03,
      transparent: true,
      opacity: 0.6,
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
  const matChrome = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf1f5f9,
      roughness: 0.11,
      metalness: 0.96,
      envMapIntensity: 1.75,
    })
  );
  const matAnodized = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xdbe3ee,
      roughness: 0.22,
      metalness: 0.9,
      envMapIntensity: 1.45,
    })
  );
  const matMiniliteCenter = trackMat(
    new THREE.MeshStandardMaterial({
      color: livery === 'ford-blue' ? 0xd9dee7 : 0xa3acb8,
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
      emissiveIntensity: 0.24,
      roughness: 0.16,
      clearcoat: 1.0,
    })
  );
  const matTail = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: tailTex ?? undefined,
      roughness: 0.16,
      clearcoat: 1.0,
    })
  );
  const matScuttle = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: scuttleTex ?? undefined,
      roughness: 0.58,
      metalness: 0.22,
      side: THREE.DoubleSide,
    })
  );
  const matCibieCover = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: cibieTex ?? undefined,
      roughness: 0.4,
      metalness: 0.05,
    })
  );
  const makeDecalMat = (tex: THREE.CanvasTexture | null) =>
    trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: tex ?? undefined,
        transparent: true,
        roughness: 0.26,
        metalness: 0.06,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
        side: THREE.FrontSide,
      })
    );

  // Outward normal guides
  const upOut = () => new THREE.Vector3(0, 1, 0);
  const sideOut = (_p: Pt3, sign: 1 | -1) => new THREE.Vector3(0, 0.06, -sign);

  const addLoft = (
    stations: Pt3[][],
    mat: THREE.Material,
    outwardFn: (p: Pt3, sign: 1 | -1) => THREE.Vector3,
    mirrored = true,
    castShadow = true,
    uvFn: (p: Pt3) => [number, number] = sideUV,
    namePrefix?: string
  ) => {
    const signs: Array<1 | -1> = mirrored ? [1, -1] : [1];
    for (const s of signs) {
      const geo = trackGeo(buildOrientedLoft(stations, uvFn, outwardFn, s, mirrored));
      const mesh = new THREE.Mesh(geo, mat);
      if (namePrefix) {
        mesh.name = mirrored ? `${namePrefix}-${s > 0 ? 'left' : 'right'}` : namePrefix;
      }
      mesh.castShadow = castShadow && !isSoftwareGl;
      mesh.receiveShadow = true;
      group.add(mesh);
    }
  };

  const makeRow = (
    xCenter: number,
    zCenter: number,
    halfW: number,
    zEdge: number,
    xSweep = 0,
    power = 2.0
  ): Pt3[] => {
    const pts: Pt3[] = [];
    const steps = 16;
    for (let i = 0; i <= steps; i++) {
      const t = -1 + (2 * i) / steps;
      const a = Math.pow(Math.abs(t), power);
      pts.push({
        x: xCenter - xSweep * a,
        y: t * halfW,
        z: zCenter + (zEdge - zCenter) * a,
      });
    }
    return pts;
  };

  // Gently tapered Mk1 nose/tail planform width factor
  const sampleSideHalfW = (x: number): number => {
    if (x > frontAxleX + 260) {
      const t = Math.min(1, (x - (frontAxleX + 260)) / (frontNoseX - (frontAxleX + 260)));
      return bodyW - 28 * t * t; // softer rounded Mk1 front wing taper
    }
    if (x < rearAxleX - 240) {
      const t = Math.min(1, (rearAxleX - 240 - x) / (rearAxleX - 240 - rearTailX));
      return bodyW - 24 * t * t; // softer Mk1 tapered rear wing fin
    }
    return bodyW;
  };

  // Shared upper wing shoulder width so bonnet, scuttle, bootlid, side skins, and fascias share exact boundary vertices
  const yTopAt = (x: number): number => sampleSideHalfW(x) - 14;

  // Shared corner X anchors (exact 0 mm seam match between decks, side skins, and curved fascias)
  const noseCornerX = frontNoseX - 24;
  const tailCornerX = rearTailX + 18;
  const bonnetMidFrontCornerX = frontAxleX + 520 - 18;
  const bonnetMidRearCornerX = frontAxleX + 180 - 10;
  const bonnetRearCornerX = bonnetRearCenterX - 14;
  const headerRoofEdgeX = headerCenterX - 18;
  const roofPeakEdgeX = roofPeakX - 8;
  const roofMidRearEdgeX = bPillarX - 180 - 8;
  const roofRearEdgeX = roofRearX + 12;
  const bootFrontCornerX = bootFrontX + 16;
  const bootMidCenterX = (bootFrontX + bootRearX) * 0.5;
  const bootMidCornerX = bootMidCenterX + 14;
  const bootRearCornerX = bootRearX + 16;

  // ------------------------------------------------------------------
  // 1. Upper Bonnet, Curved Mk1 Nose Lip, Scuttle, Roof & Rear Bootlid
  // ------------------------------------------------------------------
  // Compound-curved Mk1 bonnet: smooth longitudinal arch + transverse dome & shoulder roll
  const bonnetNoseRow = makeRow(frontNoseX - 4, 592, yTopAt(noseCornerX), 570, 20, 2.2);
  const bonnetEdgeMidPts: Array<[number, number]> = [];
  const bonnetStations: Pt3[][] = [bonnetNoseRow];
  {
    const bSteps = 6;
    for (let i = 1; i < bSteps; i++) {
      const t = i / bSteps;
      const omt = 1 - t;
      // Smooth quadratic Bezier arching gracefully over the Mk1 wing line into the nose lip
      const xC = omt * omt * (frontNoseX - 4) + 2 * omt * t * (frontAxleX + 340) + t * t * bonnetRearCenterX;
      const zC = omt * omt * 592 + 2 * omt * t * 692 + t * t * 704;
      const zE = omt * omt * 570 + 2 * omt * t * 664 + t * t * 674;
      const xSw = omt * omt * 20 + 2 * omt * t * 14 + t * t * 14;
      const edgeX = xC - xSw;
      const halfW = yTopAt(edgeX);
      const cp = 2.05 + 0.25 * Math.sin(Math.PI * t);
      bonnetStations.push(makeRow(xC, zC, halfW, zE, xSw, cp));
      bonnetEdgeMidPts.push([edgeX, zE]);
    }
    bonnetStations.push(makeRow(bonnetRearCenterX, 704, yTopAt(bonnetRearCornerX), 674, 14, 2.0));
  }
  addLoft(bonnetStations, matBodySolid, upOut, false, true, sideUV, 'escort-mk1-bonnet');

  const scuttleStations: Pt3[][] = [
    makeRow(bonnetRearCenterX, 704, yTopAt(bonnetRearCornerX), 674, 14, 2.0),
    makeRow(cowlCenterX, cowlCrownZ, yTopAt(cowlEdgeX), cowlEdgeZ, 24, 2.0),
  ];
  addLoft(scuttleStations, matBodySolid, upOut, false, true, sideUV, 'escort-mk1-scuttle');

  const scuttleVentGeo = trackGeo(new THREE.PlaneGeometry(1020, 82));
  scuttleVentGeo.rotateX(-Math.PI / 2);
  scuttleVentGeo.rotateZ(-0.08);
  const scuttleVent = new THREE.Mesh(scuttleVentGeo, matScuttle);
  scuttleVent.name = 'escort-mk1-scuttle-vents';
  scuttleVent.position.copy(
    toScene((bonnetRearCenterX + cowlCenterX) * 0.5, (704 + cowlCrownZ) * 0.5 + 3, 0)
  );
  group.add(scuttleVent);

  // Helper: period-correct recessed Mk1 windscreen/backlight glass + 3D EPDM H-seal rubber
  // + classic 1968-74 slim chrome locking filler insert strip around all 4 edges
  const addRubberFramedScreen = (
    botRow: Pt3[],
    topRow: Pt3[],
    outNormEng: { x: number; z: number },
    glassName: string,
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

    const slantH = Math.hypot(topRow[0].x - botRow[0].x, topRow[0].z - botRow[0].z);
    const dv = Math.min(0.11, Math.max(0.038, sealWidthMm / Math.max(120, slantH)));
    const avgHalfW = (botRow[botRow.length - 1].y + topRow[topRow.length - 1].y) * 0.5;
    const du = Math.min(0.11, Math.max(0.036, sealWidthMm / Math.max(200, avgHalfW)));
    const lipProud = 2.5;

    const uSamples = [0, 0.2, 0.4, 0.6, 0.8, 1 - du, 1];
    const uInnerSamples = [0, 0.2, 0.4, 0.6, 0.8, 1 - du * 0.72];

    // 1. Deeply recessed glass pane tucked cleanly inside rubber seal channel
    const glassBot = uInnerSamples.map((u) => surfacePt(u, dv * 0.68, -recessMm));
    const glassTop = uInnerSamples.map((u) => surfacePt(u, 1 - dv * 0.68, -recessMm));
    addLoft([glassBot, glassTop], matGlass, outVec, false, false, sideUV, glassName);

    // 2. Bottom & Top EPDM rubber weatherstrips (outer face + 3D inner step wall)
    addLoft(
      [
        uSamples.map((u) => surfacePt(u, 0, lipProud)),
        uSamples.map((u) => surfacePt(u, dv, lipProud)),
        uSamples.map((u) => surfacePt(u, dv, -recessMm - 1)),
      ],
      matWindowRubber,
      outVec,
      false,
      true,
      sideUV,
      `${rubberPrefix}-bot`
    );
    addLoft(
      [
        uSamples.map((u) => surfacePt(u, 1 - dv, -recessMm - 1)),
        uSamples.map((u) => surfacePt(u, 1 - dv, lipProud)),
        uSamples.map((u) => surfacePt(u, 1, lipProud)),
      ],
      matWindowRubber,
      outVec,
      false,
      true,
      sideUV,
      `${rubberPrefix}-top`
    );

    // 3. Left & Right vertical EPDM rubber weatherstrips
    const vSamples = [0, dv, 0.35, 0.65, 1 - dv, 1];
    addLoft(
      [
        vSamples.map((v) => surfacePt(1 - du, v, -recessMm - 1)),
        vSamples.map((v) => surfacePt(1 - du, v, lipProud)),
        vSamples.map((v) => surfacePt(1, v, lipProud)),
      ],
      matWindowRubber,
      outVec,
      true,
      true,
      sideUV,
      `${rubberPrefix}-side`
    );

    // 4. Classic Mk1 slim chrome locking filler insert running down the center of the black rubber
    const chromeHalfV = dv * 0.14;
    const chromeHalfU = du * 0.14;
    const uChrome = [0, 0.25, 0.5, 0.75, 1 - du * 0.5];
    addLoft(
      [
        uChrome.map((u) => surfacePt(u, dv * 0.5 - chromeHalfV, lipProud + 1.2)),
        uChrome.map((u) => surfacePt(u, dv * 0.5 + chromeHalfV, lipProud + 1.2)),
      ],
      matChrome,
      outVec,
      false,
      false,
      sideUV
    );
    addLoft(
      [
        uChrome.map((u) => surfacePt(u, 1 - dv * 0.5 - chromeHalfV, lipProud + 1.2)),
        uChrome.map((u) => surfacePt(u, 1 - dv * 0.5 + chromeHalfV, lipProud + 1.2)),
      ],
      matChrome,
      outVec,
      false,
      false,
      sideUV
    );
    const vChrome = [dv * 0.5, 0.35, 0.65, 1 - dv * 0.5];
    addLoft(
      [
        vChrome.map((v) => surfacePt(1 - du * 0.5 - chromeHalfU, v, lipProud + 1.2)),
        vChrome.map((v) => surfacePt(1 - du * 0.5 + chromeHalfU, v, lipProud + 1.2)),
      ],
      matChrome,
      outVec,
      true,
      false,
      sideUV
    );
  };

  // Period rubber-mounted Mk1 Windscreen (28 mm EPDM H-seal + chrome lockstrip + 12 mm recessed glass)
  addRubberFramedScreen(
    makeRow(cowlCenterX, cowlCrownZ, yTopAt(cowlEdgeX) - 6, cowlEdgeZ + 2, 24, 2.0),
    makeRow(headerCenterX, roofZ - 2, roofW - 4, headerEdgeZ, 18, 2.0),
    { x: 0.72, z: 0.69 },
    'escort-mk1-windscreen',
    'escort-mk1-windscreen-rubber',
    28,
    12
  );

  // Compound-curved domed Mk1 roof panel (smooth arch front-to-back & rounded cantrail shoulders)
  // Peak stays exact at roofZ + 15 (1,226 mm crown -> 1,361 mm curb height exact!)
  const roofStations: Pt3[][] = [];
  {
    const rSteps = 6;
    for (let i = 0; i <= rSteps; i++) {
      const t = i / rSteps;
      const omt = 1 - t;
      const xC = omt * omt * headerCenterX + 2 * omt * t * (roofPeakX * 2 - 0.5 * (headerCenterX + roofRearX)) + t * t * roofRearX;
      const zC = omt * omt * (roofZ - 2) + 2 * omt * t * (roofZ + 33) + t * t * (roofZ - 4);
      const zE = omt * omt * headerEdgeZ + 2 * omt * t * (roofZ - 2) + t * t * (roofZ - 24);
      const wE = omt * omt * roofW + 2 * omt * t * (roofW + 24) + t * t * (roofW - 12);
      const xSw = omt * omt * 18 + 2 * omt * t * 14 + t * t * -12;
      const cp = 2.0 + 0.3 * Math.sin(Math.PI * t);
      roofStations.push(makeRow(xC, zC, wE, zE, xSw, cp));
    }
  }
  addLoft(roofStations, matBodySolid, upOut, false, true, sideUV, 'escort-mk1-roof');

  // Period rubber-mounted Mk1 Rear Backlight (28 mm EPDM H-seal + chrome lockstrip + 12 mm recessed glass)
  addRubberFramedScreen(
    makeRow(bootFrontX, 688, yTopAt(bootFrontCornerX) - 6, 672, -16, 2.0),
    makeRow(roofRearX, roofZ - 4, roofW - 14, roofZ - 24, -12, 2.0),
    { x: -0.72, z: 0.69 },
    'escort-mk1-rear-screen',
    'escort-mk1-rear-screen-rubber',
    28,
    12
  );

  // Compound-curved Mk1 bootlid with smooth dome rolling down into the rounded duck-crest tail
  const bootTailRow = makeRow(rearTailX, 618, yTopAt(tailCornerX), 602, -18, 2.0);
  const bootEdgeMidPts: Array<[number, number]> = [];
  const bootStations: Pt3[][] = [
    makeRow(bootFrontX, 688, yTopAt(bootFrontCornerX), 672, -16, 2.0),
  ];
  {
    const btSteps = 5;
    for (let i = 1; i < btSteps; i++) {
      const t = i / btSteps;
      const omt = 1 - t;
      const xC = omt * omt * bootFrontX + 2 * omt * t * bootMidCenterX + t * t * rearTailX;
      const zC = omt * omt * 688 + 2 * omt * t * 676 + t * t * 618;
      const zE = omt * omt * 672 + 2 * omt * t * 660 + t * t * 602;
      const xSw = omt * omt * -16 + 2 * omt * t * -14 + t * t * -18;
      const edgeX = xC - xSw;
      const halfW = yTopAt(edgeX);
      const cp = 2.0 + 0.28 * Math.sin(Math.PI * t);
      bootStations.push(makeRow(xC, zC, halfW, zE, xSw, cp));
      bootEdgeMidPts.push([edgeX, zE]);
    }
  }
  bootStations.push(bootTailRow);
  addLoft(bootStations, matBodySolid, upOut, false, true, sideUV, 'escort-mk1-bootlid');

  // ------------------------------------------------------------------
  // 2. Continuous Watertight Coke-Bottle Side Skins + Wheel Arch Cutouts
  // ------------------------------------------------------------------
  const sampleLinear = (pts: Array<[number, number]>, x: number): number => {
    if (x <= pts[0][0]) return pts[0][1];
    if (x >= pts[pts.length - 1][0]) return pts[pts.length - 1][1];
    for (let i = 0; i < pts.length - 1; i++) {
      if (x >= pts[i][0] && x <= pts[i + 1][0]) {
        const t = (x - pts[i][0]) / (pts[i + 1][0] - pts[i][0]);
        return pts[i][1] + (pts[i + 1][1] - pts[i][1]) * t;
      }
    }
    return pts[0][1];
  };

  // Coke-bottle upper shoulder sweep matching exact compound-curved deck outer-corner stations
  const topZPts: Array<[number, number]> = [
    [tailCornerX, 602],
    ...bootEdgeMidPts.slice().sort((a, b) => a[0] - b[0]),
    [bootFrontCornerX, 672],
    [rearAxleX + 180, waistRearZ],
    [bPillarX, waistMidZ],
    [450, 676],
    [cowlEdgeX, cowlEdgeZ],
    [bonnetRearCornerX, 674],
    ...bonnetEdgeMidPts.slice().sort((a, b) => a[0] - b[0]),
    [noseCornerX, 570],
  ];
  const botZPts: Array<[number, number]> = [
    [tailCornerX, 178],
    [rearAxleX - archR, 122],
    [rearAxleX + archR, 30],
    [frontAxleX - archR, 28],
    [frontAxleX + archR, 24],
    [noseCornerX, 50],
  ];
  const botYPts: Array<[number, number]> = [
    [tailCornerX, sampleSideHalfW(tailCornerX) - 18],
    [rearAxleX - archR, sampleSideHalfW(rearAxleX - archR) - 18],
    [rearAxleX + archR, sillW],
    [frontAxleX - archR, sillW],
    [frontAxleX + archR, sampleSideHalfW(frontAxleX + archR) - 18],
    [noseCornerX, sampleSideHalfW(noseCornerX) - 18],
  ];

  const xSet = new Set<number>([
    tailCornerX,
    bootRearCornerX,
    bootMidCornerX,
    bootFrontCornerX,
    rearAxleX - archR,
    rearAxleX - (archR - 0.6),
    rearAxleX + (archR - 0.6),
    rearAxleX + archR,
    rearAxleX + 180,
    bPillarX,
    450,
    cowlEdgeX,
    bonnetRearCornerX,
    frontAxleX - archR,
    frontAxleX - (archR - 0.6),
    frontAxleX + (archR - 0.6),
    frontAxleX + archR,
    bonnetMidRearCornerX,
    bonnetMidFrontCornerX,
    noseCornerX,
  ]);
  for (const ax of [rearAxleX, frontAxleX]) {
    for (let i = 1; i < 16; i++) {
      xSet.add(ax + Math.cos((i / 16) * Math.PI) * archR);
    }
  }
  const skinXs = Array.from(xSet)
    .filter((x) => x >= tailCornerX - 1e-6 && x <= noseCornerX + 1e-6)
    .sort((a, b) => a - b);

  // Smooth compound inward curve of the standard Mk1 lower front valance below bumper height (z < 252 mm)
  // Curves inward in BOTH planes (X-Z elevation sweep + X-Y plan-view corner wrap & lateral taper).
  const frontArchEndX = frontAxleX + archR;
  const mk1ValanceCenterTuckAtZ = (z: number): number => {
    if (z >= 252) return 0;
    const t = Math.max(0, Math.min(1, (252 - z) / (252 - 50)));
    return -80 * Math.pow(t, 1.8);
  };
  const mk1ValanceCornerExtraSweepAtZ = (z: number): number => {
    if (z >= 252) return 0;
    const t = Math.max(0, Math.min(1, (252 - z) / (252 - 50)));
    return 32 * Math.pow(t, 1.55);
  };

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
    const localW = sampleSideHalfW(x);
    const swageZ = Math.max(botZ + (topZ - botZ) * 0.66, topZ - 64);
    const upperMidZ = botZ + (swageZ - botZ) * 0.56;
    const valTopZ = botZ + (upperMidZ - botZ) * 0.72;
    const valUpperMidZ = botZ + (valTopZ - botZ) * 0.68;
    const valMidZ = botZ + (valTopZ - botZ) * 0.4;
    const valLowZ = botZ + (valTopZ - botZ) * 0.17;

    const noseRampRaw =
      x > frontArchEndX ? Math.max(0, Math.min(1, (x - frontArchEndX) / (noseCornerX - frontArchEndX))) : 0;
    const noseRamp = noseRampRaw * noseRampRaw * (3 - 2 * noseRampRaw);

    const yBot = sampleLinear(botYPts, x);
    const yMid = localW + 3;
    const ySwage = localW + 5; // 785 mm = 1,570 mm exact factory Mk1 width
    const yTop = yTopAt(x);
    const yValTop = yBot + (yMid - yBot) * 0.78;
    const yValUpperMid = yBot + (yMid - yBot) * 0.54;
    const yValMid = yBot + (yMid - yBot) * 0.32;
    const yValLow = yBot + (yMid - yBot) * 0.14;

    const ptAt = (z: number, y: number): Pt3 => {
      const dx = (mk1ValanceCenterTuckAtZ(z) - mk1ValanceCornerExtraSweepAtZ(z)) * noseRamp;
      const lowerRoundY = z < 252 ? Math.max(0, Math.min(1, (252 - z) / (252 - 50))) : 0;
      const yRounded = y - 30 * Math.pow(lowerRoundY, 1.65) * noseRamp;
      return { x: x + dx, z, y: yRounded };
    };

    return [
      ptAt(topZ, yTop),
      ptAt(swageZ, ySwage),
      ptAt(upperMidZ, yMid),
      ptAt(valTopZ, yValTop),
      ptAt(valUpperMidZ, yValUpperMid),
      ptAt(valMidZ, yValMid),
      ptAt(valLowZ, yValLow),
      ptAt(botZ, yBot),
    ];
  });
  addLoft(sideStations, matBodyLivery, sideOut, true, true, sideUV, 'escort-mk1-side-skin');
  for (const sLabel of ['left', 'right'] as const) {
    const outerSkin = group.getObjectByName(`escort-mk1-side-skin-${sLabel}`) as THREE.Mesh | undefined;
    if (outerSkin) {
      const innerSkin = new THREE.Mesh(outerSkin.geometry, matBodyLiveryInner);
      innerSkin.name = `escort-mk1-side-skin-inner-${sLabel}`;
      group.add(innerSkin);
    }
  }

  // Curved, Rounded-Valance Mk1 Front Fascia & Rear Transom (outward normals + 0 mm corner seams)
  const noseHalfW = sampleSideHalfW(noseCornerX);
  const tailHalfW = sampleSideHalfW(tailCornerX);
  const noseEdgePts = sideStations[sideStations.length - 1];
  const tailEdgePts = sideStations[0];

  const frontFasciaStations: Pt3[][] = [
    bonnetNoseRow,
    ...noseEdgePts.slice(1).map((edgePt, idx) => {
      const rowIdx = idx + 1;
      const zCrownDelta = rowIdx === 1 ? 6 : rowIdx === 2 ? 4 : rowIdx === 3 ? 2 : 0;
      const xCenterUpper = rowIdx === 1 ? frontNoseX - 10 : rowIdx === 2 ? frontNoseX - 2 : frontNoseX;
      const xCenter = xCenterUpper + mk1ValanceCenterTuckAtZ(edgePt.z);
      const xSweep = xCenter - edgePt.x;
      const lowT = edgePt.z < 252 ? Math.max(0, Math.min(1, (252 - edgePt.z) / (252 - 50))) : 0;
      const sweepPow = 2.15 - 0.55 * lowT;
      return makeRow(xCenter, edgePt.z + zCrownDelta, edgePt.y, edgePt.z, xSweep, sweepPow);
    }),
  ];
  addLoft(
    frontFasciaStations,
    matBodySolid,
    () => new THREE.Vector3(1, 0, 0),
    false,
    true,
    sideUV,
    'escort-mk1-front-fascia'
  );

  const rearFasciaStations: Pt3[][] = [
    bootTailRow,
    ...tailEdgePts.slice(1).map((edgePt, idx) => {
      const rowIdx = idx + 1;
      const zCrownDelta = rowIdx === 1 ? 10 : rowIdx === 2 ? 6 : rowIdx === 3 ? 2 : 0;
      const xCenter = rowIdx === 1 ? rearTailX - 2 : rowIdx === 2 ? rearTailX : rearTailX + 4;
      const xSweep = xCenter - edgePt.x;
      return makeRow(xCenter, edgePt.z + zCrownDelta, edgePt.y, edgePt.z, xSweep, 2.0);
    }),
  ];
  addLoft(
    rearFasciaStations,
    matBodySolid,
    () => new THREE.Vector3(-1, 0, 0),
    false,
    true,
    sideUV,
    'escort-mk1-rear-fascia'
  );

  // Authentic Shaped Escort Mk1 Underside Metalwork (replaces obscuring flat tray):
  //   - LH/RH outer sill & valance return flanges sealed nose-to-tail along the flanks
  //   - Open engine bay, central transmission/propshaft tunnel, and rear axle bay
  //   - Raised rear boot floor pan sitting above the rear axle clearance box
  const mk1NoseBotPt = noseEdgePts[noseEdgePts.length - 1];
  const mk1UnderGroup = new THREE.Group();
  mk1UnderGroup.name = 'escort-mk1-underbody-tray';
  const underbodyXs = [
    tailCornerX,
    rearAxleX - archR,
    rearAxleX + archR,
    frontAxleX - archR,
    frontAxleX + archR,
    mk1NoseBotPt.x,
  ];
  const mk1InnerEdgeYForX = (ux: number): number => {
    if (ux >= frontAxleX - archR) return 440;
    if (ux >= rearAxleX + archR) return 495;
    if (ux >= rearAxleX - archR) return 585;
    return 470;
  };
  for (const sign of [1, -1] as const) {
    const stripStations: Pt3[][] = underbodyXs.map((x, idx) => {
      const isFront = idx === underbodyXs.length - 1;
      const z = isFront ? mk1NoseBotPt.z + 4 : sampleLinear(botZPts, x) + 4;
      const outerY = isFront ? mk1NoseBotPt.y - 6 : sampleLinear(botYPts, x) - 6;
      const innerY = Math.min(outerY - 24, mk1InnerEdgeYForX(x));
      const a: Pt3 = { x, y: sign * innerY, z };
      const b: Pt3 = { x, y: sign * outerY, z };
      return sign === 1 ? [a, b] : [b, a];
    });
    addLoft(
      stripStations,
      matWheelWell,
      () => new THREE.Vector3(0, -1, 0),
      false,
      false,
      sideUV,
      `escort-mk1-underbody-sill-return-${sign === 1 ? 'left' : 'right'}`
    );
    const added = group.getObjectByName(`escort-mk1-underbody-sill-return-${sign === 1 ? 'left' : 'right'}`);
    if (added) {
      group.remove(added);
      mk1UnderGroup.add(added);
    }
  }
  const mk1BootRearX = tailCornerX + 28;
  const mk1BootFrontX = rearAxleX - 275;
  const mk1BootFloor = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(Math.max(120, mk1BootFrontX - mk1BootRearX), 14, 900)),
    matWheelWell
  );
  mk1BootFloor.name = 'escort-mk1-raised-boot-floor';
  mk1BootFloor.position.copy(toScene((mk1BootRearX + mk1BootFrontX) * 0.5, 265, 0));
  mk1UnderGroup.add(mk1BootFloor);
  group.add(mk1UnderGroup);

  // ------------------------------------------------------------------
  // 3. Authentic Escort Mk1 Rounded Steel "Bubble Arches"
  //    (Full-height closed ends + sealed inboard wheelhouses!)
  // ------------------------------------------------------------------
  const buildBubbleArch = (
    axleX: number,
    isFront: boolean,
    flareOutW: number,
    flarePerSideMm: number
  ) => {
    const isStandard = flarePerSideMm <= 1;
    const steps = 18;
    const archRows: Pt3[][] = [];
    const innerRows: Pt3[][] = [];
    const archLipR = archR + 4;
    const frontFootZ = sampleLinear(botZPts, axleX + archLipR);
    const rearFootZ = sampleLinear(botZPts, axleX - archLipR);
    // Deepen rear wheelhouse tub wall so staggered wide rear tyres (up to 385 mm) never clip
    const inboardWallY = bodyW - (isFront ? 245 : 295);

    const pushProfile = (cx: number, cz: number, sinA: number) => {
      const localW = sampleSideHalfW(cx);
      const wingY = localW + 3;
      const topCapZ = Math.min(sampleLinear(topZPts, cx) - 18, isFront ? 606 : 630);

      if (isStandard) {
        const topEdgeZ = Math.min(topCapZ, cz + 20);
        archRows.push([
          { x: cx, y: localW, z: topEdgeZ },
          { x: cx, y: flareOutW, z: cz + 8 },
          { x: cx, y: flareOutW, z: cz },
          { x: cx, y: localW - 22, z: cz - 2 },
        ]);
      } else {
        const bubbleRise = (isFront ? 54 : 64) + Math.min(34, flarePerSideMm * 0.28);
        const rootZ = Math.min(topCapZ, cz + bubbleRise * (0.45 + 0.55 * sinA));
        const domeW = wingY + (flareOutW - wingY) * 0.72;
        const domeZ = cz + (rootZ - cz) * 0.56;
        const shoulderW = wingY + (flareOutW - wingY) * 0.96;
        const shoulderZ = cz + (rootZ - cz) * 0.24;

        archRows.push([
          { x: cx, y: localW + 2, z: rootZ },
          { x: cx, y: domeW, z: domeZ },
          { x: cx, y: shoulderW, z: shoulderZ },
          { x: cx, y: flareOutW, z: cz + 4 },
          { x: cx, y: flareOutW - 14, z: cz - 2 },
          { x: cx, y: localW - 22, z: cz - 2 },
        ]);
      }

      innerRows.push([
        { x: cx, y: flareOutW - 14, z: cz - 2 },
        { x: cx, y: inboardWallY, z: cz - 2 },
      ]);
    };

    // Start at front sill/valance foot, trace full semicircular arch, end at rear sill/valance foot
    pushProfile(axleX + archLipR, frontFootZ, 0);
    for (let i = 0; i <= steps; i++) {
      const a = (i / steps) * Math.PI;
      const cx = axleX + Math.cos(a) * archLipR;
      const cz = wheelZ + Math.sin(a) * archLipR;
      pushProfile(cx, cz, Math.sin(a));
    }
    pushProfile(axleX - archLipR, rearFootZ, 0);

    const archOut = (p: Pt3, sign: 1 | -1) =>
      new THREE.Vector3((p.x - axleX) * 0.0014, 0.32, -sign).normalize();
    addLoft(
      archRows,
      matBodySolid,
      archOut,
      true,
      true,
      sideUV,
      `escort-arch-${isFront ? 'front' : 'rear'}`
    );
    addLoft(innerRows, matWheelWell, () => new THREE.Vector3(0, -1, 0), true, false);

    // Painted front & rear arch end-caps closing the full flared bubble cross-section
    const buildArchEndCap = (row: Pt3[], outXDir: 1 | -1) => {
      const endX = row[0].x;
      const baseY = row[row.length - 1].y;
      const baseZ = row[row.length - 1].z;
      const topZ = row[0].z;
      const innerSpan = row.map((_, idx) => {
        const t = idx / Math.max(1, row.length - 1);
        return { x: endX, y: baseY, z: topZ + (baseZ - topZ) * t };
      });
      addLoft(
        [row, innerSpan],
        matBodySolid,
        () => new THREE.Vector3(outXDir, 0, 0),
        true,
        true,
        sideUV,
        `escort-arch-${isFront ? 'front' : 'rear'}-endcap-${outXDir > 0 ? 'front' : 'rear'}`
      );
    };
    buildArchEndCap(archRows[0], 1);
    buildArchEndCap(archRows[archRows.length - 1], -1);

    // Solid dark inboard wheelhouse closing wall + lower splash bulkheads
    for (const sign of [1, -1] as const) {
      const wallVerts: number[] = [];
      const hubV = toScene(axleX, Math.min(frontFootZ, rearFootZ), sign * inboardWallY);
      const wallOutline: THREE.Vector3[] = innerRows.map((r) =>
        toScene(r[1].x, r[1].z, sign * inboardWallY)
      );
      for (let i = 0; i < wallOutline.length - 1; i++) {
        const v1 = wallOutline[i];
        const v2 = wallOutline[i + 1];
        wallVerts.push(hubV.x, hubV.y, hubV.z, v1.x, v1.y, v1.z, v2.x, v2.y, v2.z);
      }
      const wallGeo = trackGeo(new THREE.BufferGeometry());
      wallGeo.setAttribute('position', new THREE.Float32BufferAttribute(wallVerts, 3));
      wallGeo.computeVertexNormals();
      const wallMesh = new THREE.Mesh(wallGeo, matWheelWell);
      wallMesh.name = `escort-mk1-wheelhouse-${isFront ? 'front' : 'rear'}-${sign > 0 ? 'left' : 'right'}`;
      group.add(wallMesh);

      for (const endDir of [-1, 1] as const) {
        const endX = axleX + endDir * archLipR;
        const footZ = endDir > 0 ? frontFootZ : rearFootZ;
        const localW = sampleSideHalfW(endX);
        const q = trackGeo(
          buildQuadGeo(
            { x: endX, y: sign * inboardWallY, z: footZ },
            { x: endX, y: sign * (localW - 22), z: footZ },
            { x: endX, y: sign * (localW - 22), z: wheelZ + 20 },
            { x: endX, y: sign * inboardWallY, z: wheelZ + 20 }
          )
        );
        group.add(new THREE.Mesh(q, matWheelWell));
      }
    }
  };

  buildBubbleArch(frontAxleX, true, frontArchW, archSpec.frontFlarePerSideMm);
  buildBubbleArch(rearAxleX, false, rearArchW, archSpec.rearFlarePerSideMm);

  // ------------------------------------------------------------------
  // 4. Watertight Greenhouse: Closed-Section Pillars, Roof-Conforming
  //    Side Glass, Chrome Drip Rail, Dark Cabin Tub, Handles & Mirrors
  // ------------------------------------------------------------------
  // Exact single-source-of-truth roof outer edge profile matching roofStations outer column 1-to-1
  const roofEdgePts: Array<[number, number, number]> = roofStations
    .map((st) => {
      const p = st[st.length - 1];
      return [p.x, p.y, p.z] as [number, number, number];
    })
    .sort((a, b) => a[0] - b[0]);
  const roofEdgeAtX = (x: number): { y: number; z: number } => {
    if (x <= roofEdgePts[0][0]) return { y: roofEdgePts[0][1], z: roofEdgePts[0][2] };
    if (x >= roofEdgePts[roofEdgePts.length - 1][0]) {
      const last = roofEdgePts[roofEdgePts.length - 1];
      return { y: last[1], z: last[2] };
    }
    for (let i = 0; i < roofEdgePts.length - 1; i++) {
      const [x0, y0, z0] = roofEdgePts[i];
      const [x1, y1, z1] = roofEdgePts[i + 1];
      if (x >= x0 && x <= x1) {
        const t = (x - x0) / (x1 - x0);
        return { y: y0 + (y1 - y0) * t, z: z0 + (z1 - z0) * t };
      }
    }
    return { y: roofW, z: headerEdgeZ };
  };

  const addSolidPillar = (
    botFront: Pt3,
    botRear: Pt3,
    topFront: Pt3,
    topRear: Pt3,
    thicknessMm: number,
    mat: THREE.Material,
    namePrefix: string
  ) => {
    const outerStations: Pt3[][] = [
      [botFront, botRear],
      [topFront, topRear],
    ];
    const innerStations: Pt3[][] = [
      [
        { ...botFront, y: botFront.y - thicknessMm },
        { ...botRear, y: botRear.y - thicknessMm },
      ],
      [
        { ...topFront, y: topFront.y - thicknessMm },
        { ...topRear, y: topRear.y - thicknessMm },
      ],
    ];
    addLoft(outerStations, mat, sideOut, true, true, sideUV, namePrefix);
    addLoft(
      innerStations,
      mat,
      (_p, s) => new THREE.Vector3(0, 0, s),
      true,
      false
    );
    addLoft(
      [
        [botFront, { ...botFront, y: botFront.y - thicknessMm }],
        [topFront, { ...topFront, y: topFront.y - thicknessMm }],
      ],
      mat,
      () => new THREE.Vector3(1, 0, 0),
      true,
      true
    );
    addLoft(
      [
        [botRear, { ...botRear, y: botRear.y - thicknessMm }],
        [topRear, { ...topRear, y: topRear.y - thicknessMm }],
      ],
      mat,
      () => new THREE.Vector3(-1, 0, 0),
      true,
      true
    );
  };

  // Solid closed-section A-pillar embedded -5 mm into beltline and +3 mm into roof edge
  const aBotF: Pt3 = { x: cowlEdgeX, y: yTopAt(cowlEdgeX), z: cowlEdgeZ - 5 };
  const aBotR: Pt3 = { x: cowlEdgeX - 54, y: yTopAt(cowlEdgeX - 54), z: sampleLinear(topZPts, cowlEdgeX - 54) - 5 };
  const aTopF: Pt3 = { x: headerRoofEdgeX, y: roofW, z: headerEdgeZ + 3 };
  const aTopRRoof = roofEdgeAtX(headerRoofEdgeX - 52);
  const aTopR: Pt3 = { x: headerRoofEdgeX - 52, y: aTopRRoof.y, z: aTopRRoof.z + 3 };
  addSolidPillar(aBotF, aBotR, aTopF, aTopR, 26, matBodySolid, 'escort-mk1-a-pillar');

  // Solid closed-section B-pillar
  const bBotFX = bPillarX + 28;
  const bBotRX = bPillarX - 28;
  const bTopFX = bPillarX + 6;
  const bTopRX = bPillarX - 48;
  const bTopFRoof = roofEdgeAtX(bTopFX);
  const bTopRRoof = roofEdgeAtX(bTopRX);
  addSolidPillar(
    { x: bBotFX, y: yTopAt(bBotFX), z: sampleLinear(topZPts, bBotFX) - 5 },
    { x: bBotRX, y: yTopAt(bBotRX), z: sampleLinear(topZPts, bBotRX) - 5 },
    { x: bTopFX, y: bTopFRoof.y, z: bTopFRoof.z + 3 },
    { x: bTopRX, y: bTopRRoof.y, z: bTopRRoof.z + 3 },
    24,
    matBodySolid,
    'escort-mk1-b-pillar'
  );

  // Solid closed-section swept Mk1 C-pillar locked 1-for-1 onto rear roof & bootlid corners
  const cTopFX = roofRearEdgeX + 210;
  const cTopFRoof = roofEdgeAtX(cTopFX);
  const cBotFX = bootFrontCornerX + 265;
  addSolidPillar(
    { x: cBotFX, y: yTopAt(cBotFX), z: sampleLinear(topZPts, cBotFX) - 5 },
    { x: bootFrontCornerX, y: yTopAt(bootFrontCornerX), z: 672 - 5 },
    { x: cTopFX, y: cTopFRoof.y, z: cTopFRoof.z + 3 },
    { x: roofRearEdgeX, y: roofW - 12, z: roofZ - 24 + 3 },
    26,
    matBodySolid,
    'escort-mk1-c-pillar'
  );

  // Deeply recessed side glazing tucked cleanly behind 4-sided period EPDM window rubbers (-16 mm inset)
  const cantrailDrop = 22;
  const sideGlassInsetY = 16;
  const buildSideWindow = (xBotRear: number, xBotFront: number, xTopRear: number, xTopFront: number, namePrefix: string) => {
    const segs = 8;
    const rows: Pt3[][] = [];
    for (let i = 0; i <= segs; i++) {
      const t = i / segs;
      const xb = xBotRear + (xBotFront - xBotRear) * t;
      const xt = xTopRear + (xTopFront - xTopRear) * t;
      const zb = sampleLinear(topZPts, xb) - 4;
      const yb = yTopAt(xb) - sideGlassInsetY;
      const topRoof = roofEdgeAtX(xt);
      rows.push([
        { x: xt, y: topRoof.y - sideGlassInsetY, z: topRoof.z - cantrailDrop + 8 },
        { x: xb, y: yb, z: zb },
      ]);
    }
    addLoft(rows, matGlass, sideOut, true, false, sideUV, namePrefix);
  };
  buildSideWindow(bBotFX - 10, aBotR.x + 12, bTopFX - 8, aTopR.x + 10, 'escort-mk1-front-window');
  buildSideWindow(cBotFX - 12, bBotRX + 10, cTopFX - 10, bTopRX + 8, 'escort-mk1-rear-window');

  // Painted curved Mk1 roof cantrail / upper door frame dropping 22 mm below drip rail
  {
    const segs = 12;
    const xStart = roofRearEdgeX;
    const xEnd = headerRoofEdgeX;
    const outerRows: Pt3[][] = [];
    const botRows: Pt3[][] = [];
    for (let i = 0; i <= segs; i++) {
      const x = xStart + (xEnd - xStart) * (i / segs);
      const re = roofEdgeAtX(x);
      outerRows.push([
        { x, y: re.y, z: re.z + 2 },
        { x, y: re.y - 1, z: re.z - cantrailDrop },
      ]);
      botRows.push([
        { x, y: re.y - 1, z: re.z - cantrailDrop },
        { x, y: re.y - 22, z: re.z - cantrailDrop },
      ]);
    }
    addLoft(outerRows, matBodySolid, sideOut, true, true, sideUV, 'escort-mk1-cantrail');
    addLoft(botRows, matBodySolid, () => new THREE.Vector3(0, -1, 0), true, false, sideUV);
  }

  // Full 4-sided period black EPDM rubber window seals framing BOTH Mk1 door & rear quarter windows
  const addCurvedRubberBand = (
    xRear: number,
    xFront: number,
    zOffsetTop: number,
    zOffsetBot: number,
    yInset: number,
    depthMm: number,
    isRoofBand: boolean,
    namePrefix: string
  ) => {
    const segs = 8;
    const outerRows: Pt3[][] = [];
    const innerStepRows: Pt3[][] = [];
    for (let i = 0; i <= segs; i++) {
      const x = xRear + (xFront - xRear) * (i / segs);
      const refY = isRoofBand ? roofEdgeAtX(x).y : yTopAt(x);
      const refZ = isRoofBand ? roofEdgeAtX(x).z : sampleLinear(topZPts, x);
      const yOut = refY - yInset;
      const yIn = yOut - depthMm;
      outerRows.push([
        { x, y: yOut, z: refZ + zOffsetTop },
        { x, y: yOut, z: refZ + zOffsetBot },
      ]);
      const stepZ = isRoofBand ? refZ + zOffsetBot : refZ + zOffsetTop;
      innerStepRows.push([
        { x, y: yOut, z: stepZ },
        { x, y: yIn, z: stepZ },
      ]);
    }
    addLoft(outerRows, matWindowRubber, sideOut, true, true, sideUV, namePrefix);
    addLoft(
      innerStepRows,
      matWindowRubber,
      () => new THREE.Vector3(0, isRoofBand ? -1 : 1, 0),
      true,
      false,
      sideUV
    );
  };

  // Top cantrail EPDM rubber channels (20 mm tall band below painted cantrail)
  addCurvedRubberBand(bTopFX, aTopR.x, -cantrailDrop + 2, -cantrailDrop - 19, 2, 20, true, 'escort-mk1-side-rubber-top-front');
  addCurvedRubberBand(cTopFX, bTopRX, -cantrailDrop + 2, -cantrailDrop - 19, 2, 20, true, 'escort-mk1-side-rubber-top-rear');

  // Lower beltline EPDM waist weatherstrips (18 mm bold rubber band along sill/beltline)
  addCurvedRubberBand(bBotFX, aBotR.x, 15, -4, 0, 22, false, 'escort-mk1-side-rubber-waist-front');
  addCurvedRubberBand(cBotFX, bBotRX, 15, -4, 0, 22, false, 'escort-mk1-side-rubber-waist-rear');

  // Vertical pillar EPDM rubber channels (A-pillar rear, B-pillar front & rear, C-pillar front)
  const addVerticalWindowRubber = (xBot: number, xTop: number, widthMm: number, namePrefix: string) => {
    const hw = widthMm * 0.5;
    const bf: Pt3 = { x: xBot + hw, y: yTopAt(xBot + hw) - 2, z: sampleLinear(topZPts, xBot + hw) - 2 };
    const br: Pt3 = { x: xBot - hw, y: yTopAt(xBot - hw) - 2, z: sampleLinear(topZPts, xBot - hw) - 2 };
    const tfRoof = roofEdgeAtX(xTop + hw);
    const trRoof = roofEdgeAtX(xTop - hw);
    const tf: Pt3 = { x: xTop + hw, y: tfRoof.y - 2, z: tfRoof.z - cantrailDrop + 3 };
    const tr: Pt3 = { x: xTop - hw, y: trRoof.y - 2, z: trRoof.z - cantrailDrop + 3 };
    addSolidPillar(bf, br, tf, tr, 20, matWindowRubber, namePrefix);
  };
  addVerticalWindowRubber(aBotR.x - 9, aTopR.x - 9, 20, 'escort-mk1-side-rubber-a');
  addVerticalWindowRubber(bBotFX + 9, bTopFX + 9, 20, 'escort-mk1-side-rubber-bf');
  addVerticalWindowRubber(bBotRX - 9, bTopRX - 9, 20, 'escort-mk1-side-rubber-br');
  addVerticalWindowRubber(cBotFX + 9, cTopFX + 9, 20, 'escort-mk1-side-rubber-c');

  // Split LH/RH recessed cabin floorpans flanking the open central transmission/propshaft tunnel
  const mk1FloorGroup = new THREE.Group();
  mk1FloorGroup.name = 'escort-mk1-cabin-floor-pan';
  const mk1TunnelHalfMm = 215;
  const mk1OuterY = bodyW - 125;
  const mk1SidePanW = Math.max(200, mk1OuterY - mk1TunnelHalfMm);
  const mk1SidePanGeo = trackGeo(new THREE.BoxGeometry(1640, 14, mk1SidePanW));
  for (const sign of [1, -1] as const) {
    const pan = new THREE.Mesh(mk1SidePanGeo, matWheelWell);
    pan.name = `escort-mk1-cabin-floor-pan-${sign === 1 ? 'left' : 'right'}`;
    pan.position.copy(toScene(180, 36, sign * (mk1TunnelHalfMm + mk1SidePanW * 0.5)));
    mk1FloorGroup.add(pan);
  }
  group.add(mk1FloorGroup);

  const dashGeo = trackGeo(new THREE.BoxGeometry(190, 56, (bodyW - 115) * 2));
  const dash = new THREE.Mesh(dashGeo, matWheelWell);
  dash.name = 'escort-mk1-dash-top-pad';
  dash.position.copy(toScene(cowlEdgeX - 110, 660, 0));
  group.add(dash);

  const rearShelfGeo = trackGeo(new THREE.BoxGeometry(270, 18, (bodyW - 125) * 2));
  const rearShelf = new THREE.Mesh(rearShelfGeo, matWheelWell);
  rearShelf.name = 'escort-mk1-rear-parcel-shelf';
  rearShelf.position.copy(toScene(bootFrontCornerX + 140, 650, 0));
  group.add(rearShelf);

  // Curved chrome Mk1 roof drip rail, chrome door handles & classic bullet wing mirrors
  for (const sign of [1, -1] as const) {
    const dripPts = roofEdgePts.map(([rx, ry, rz]) => toScene(rx, rz + 2, sign * (ry + 3)));
    const dripCurve = new THREE.CatmullRomCurve3(dripPts);
    const dripGeo = trackGeo(new THREE.TubeGeometry(dripCurve, 18, 6, 8, false));
    group.add(new THREE.Mesh(dripGeo, matChrome));

    if (showStaticInteriorProps) {
      const seatGeo = trackGeo(new THREE.BoxGeometry(110, 490, 360));
      const seat = new THREE.Mesh(seatGeo, matWheelWell);
      seat.name = `escort-mk1-static-seat-${sign === 1 ? 'left' : 'right'}`;
      seat.position.copy(toScene(-10, 665, sign * 305));
      seat.rotation.z = 0.22;
      group.add(seat);
    }

    // Bright chrome Mk1 push-button door handle & classic bullet/flag wing mirror
    const handle = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(106, 20, 22)), matChrome);
    handle.position.copy(toScene(bPillarX + 125, 616, sign * (bodyW + 10)));
    group.add(handle);

    const mirrorStem = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(7, 9, 44, 10)),
      matChrome
    );
    mirrorStem.position.copy(toScene(cowlEdgeX - 82, 706, sign * (bodyW + 6)));
    mirrorStem.rotation.x = sign * 0.52;
    group.add(mirrorStem);

    const mirrorPod = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(42, 16, 12)),
      matChrome
    );
    mirrorPod.scale.set(1.55, 0.72, 0.78);
    mirrorPod.position.copy(toScene(cowlEdgeX - 78, 722, sign * (bodyW + 46)));
    group.add(mirrorPod);

    // Classic white competition door roundel in Works Rally livery (outward-facing exterior decal only)
    if (livery === 'rally-livery' && doorNumTex) {
      const sideRotY = sign === 1 ? Math.PI : 0;
      const dnGeo = trackGeo(new THREE.PlaneGeometry(330, 330));
      dnGeo.rotateY(sideRotY);
      const dn = new THREE.Mesh(dnGeo, makeDecalMat(doorNumTex));
      dn.name = `escort-mk1-door-roundel-${sign === 1 ? 'left' : 'right'}`;
      dn.position.copy(toScene(215, 440, sign * (bodyW + 10)));
      group.add(dn);
    }
  }

  // ------------------------------------------------------------------
  // 5. Signature Mk1 "Dog-Bone" Front Grille, Round or Square Headlamps,
  //    Selectable Cibie Spotlights (0 / 2 / 4), Front Spoiler & Quarter Bumpers
  // ------------------------------------------------------------------
  const grilleGroup = new THREE.Group();
  grilleGroup.name = 'escort-mk1-dogbone-grille';
  const grilleX = frontNoseX - 8;
  const grilleCenterZ = 468;

  // Build authentic Mk1 "Dog-Bone" 2D outer contour (wider rounded loops at ±565 mm around headlamps, narrower waist at center)
  const makeDogBoneShape = (expandMm = 0): THREE.Shape => {
    const sh = new THREE.Shape();
    const halfSpan = 682 + expandMm;
    const endR = 104 + expandMm;
    const centerHalfH = 66 + expandMm;
    const waistX = 435;
    sh.moveTo(-waistX, centerHalfH);
    sh.lineTo(waistX, centerHalfH);
    sh.quadraticCurveTo(510, centerHalfH, 565, endR);
    sh.absarc(565, 0, endR, Math.PI * 0.5, -Math.PI * 0.5, true);
    sh.quadraticCurveTo(510, -centerHalfH, waistX, -centerHalfH);
    sh.lineTo(-waistX, -centerHalfH);
    sh.quadraticCurveTo(-510, -centerHalfH, -565, -endR);
    sh.absarc(-565, 0, endR, -Math.PI * 0.5, Math.PI * 0.5, true);
    sh.quadraticCurveTo(-510, centerHalfH, -waistX, centerHalfH);
    // Keep halfSpan referenced cleanly
    if (halfSpan < 0) sh.closePath();
    return sh;
  };

  // Recessed black grille cavity backing embedded into curved nose fascia
  const cavityGeo = trackGeo(
    new THREE.ExtrudeGeometry(makeDogBoneShape(-4), {
      depth: 22,
      bevelEnabled: false,
    })
  );
  cavityGeo.rotateY(Math.PI / 2);
  const cavityMesh = new THREE.Mesh(cavityGeo, matWheelWell);
  cavityMesh.position.copy(toScene(grilleX - 14, grilleCenterZ, 0));
  grilleGroup.add(cavityMesh);

  // Raised bright anodized-chrome dog-bone surround ring (outer minus inner cutout)
  const bezelShape = makeDogBoneShape(10);
  const innerCut = new THREE.Path(makeDogBoneShape(-6).getPoints(48));
  bezelShape.holes.push(innerCut);
  const bezelGeo = trackGeo(
    new THREE.ExtrudeGeometry(bezelShape, {
      depth: 20,
      bevelEnabled: true,
      bevelThickness: 2.5,
      bevelSize: 2.5,
      bevelSegments: 2,
    })
  );
  bezelGeo.rotateY(Math.PI / 2);
  const bezelMesh = new THREE.Mesh(bezelGeo, matAnodized);
  bezelMesh.position.copy(toScene(grilleX, grilleCenterZ, 0));
  grilleGroup.add(bezelMesh);

  // Gently bowed rounded-profile bright anodized Mk1 grille slats conforming to curved nose
  for (let s = -2; s <= 2; s++) {
    const sz = grilleCenterZ + s * 22;
    const slatCurve = new THREE.CatmullRomCurve3([
      toScene(grilleX + 6, sz, -460),
      toScene(grilleX + 15, sz, -180),
      toScene(grilleX + 18, sz, 0),
      toScene(grilleX + 15, sz, 180),
      toScene(grilleX + 6, sz, 460),
    ]);
    const slatGeo = trackGeo(new THREE.TubeGeometry(slatCurve, 18, 4.2, 5, false));
    const slat = new THREE.Mesh(slatGeo, matAnodized);
    grilleGroup.add(slat);
  }
  group.add(grilleGroup);

  // Headlamps (7" Round classic RS1600/Mexico OR rounded-rect beveled GT/1300E Square)
  for (const sign of [1, -1] as const) {
    const sideTag = sign > 0 ? 'left' : 'right';
    const hlGroup = new THREE.Group();
    hlGroup.name = `escort-mk1-headlamp-${sideTag}`;
    hlGroup.userData.headlampStyle = headlampStyle;

    if (headlampStyle === 'square') {
      const sqOuter = makeRoundedRectShape(206, 134, 22);
      sqOuter.holes.push(new THREE.Path(makeRoundedRectShape(186, 114, 15).getPoints(16)));
      const sqBezelGeo = trackGeo(
        new THREE.ExtrudeGeometry(sqOuter, {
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
      sqBezel.position.copy(toScene(grilleX + 4, grilleCenterZ, sign * 565));
      hlGroup.add(sqBezel);

      const sqLensGeo = trackGeo(
        new THREE.ExtrudeGeometry(makeRoundedRectShape(186, 114, 15), {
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
      sqLens.position.copy(toScene(grilleX + 10, grilleCenterZ, sign * 565));
      hlGroup.add(sqLens);
    } else {
      const hlBowl = trackGeo(new THREE.CylinderGeometry(84, 78, 22, 20, 1, true));
      hlBowl.rotateZ(Math.PI / 2);
      const hlBowlMesh = new THREE.Mesh(hlBowl, matTrimBlack);
      hlBowlMesh.position.copy(toScene(grilleX + 5, grilleCenterZ, sign * 565));
      hlGroup.add(hlBowlMesh);

      const hlRing = trackGeo(new THREE.TorusGeometry(82, 10, 10, 22));
      hlRing.rotateY(Math.PI / 2);
      const hlRingMesh = new THREE.Mesh(hlRing, matChrome);
      hlRingMesh.position.copy(toScene(grilleX + 14, grilleCenterZ, sign * 565));
      hlGroup.add(hlRingMesh);

      const hlLens = trackGeo(new THREE.SphereGeometry(79, 20, 8, 0, Math.PI * 2, 0, Math.PI * 0.42));
      hlLens.rotateZ(-Math.PI / 2);
      hlLens.scale(0.28, 1, 1);
      const hlLensMesh = new THREE.Mesh(hlLens, matHeadlampWarm);
      hlLensMesh.position.copy(toScene(grilleX - 2, grilleCenterZ, sign * 565));
      hlGroup.add(hlLensMesh);
    }
    group.add(hlGroup);

    // Classic Mk1 valance-mounted rounded amber front indicators beneath headlamps
    const indGrp = new THREE.Group();
    indGrp.name = `escort-mk1-front-indicator-${sideTag}`;
    indGrp.userData.mountLocation = 'valance';

    const indBezelOuter = makeRoundedRectShape(118, 34, 11);
    indBezelOuter.holes.push(new THREE.Path(makeRoundedRectShape(102, 24, 8).getPoints(12)));
    const indBezelGeo = trackGeo(
      new THREE.ExtrudeGeometry(indBezelOuter, {
        depth: 18,
        curveSegments: 4,
        bevelEnabled: true,
        bevelThickness: 2.5,
        bevelSize: 2,
        bevelSegments: 1,
      })
    );
    indBezelGeo.rotateY(Math.PI / 2);
    const indBezel = new THREE.Mesh(indBezelGeo, matChrome);
    indBezel.position.copy(toScene(frontNoseX - 18, 314, sign * 568));
    indBezel.rotation.y = sign * -0.05;
    indGrp.add(indBezel);

    const indLensGeo = trackGeo(
      new THREE.ExtrudeGeometry(makeRoundedRectShape(102, 24, 8), {
        depth: 10,
        curveSegments: 4,
        bevelEnabled: true,
        bevelThickness: 3,
        bevelSize: 1.5,
        bevelSegments: 1,
      })
    );
    indLensGeo.rotateY(Math.PI / 2);
    const indLens = new THREE.Mesh(indLensGeo, matAmber);
    indLens.position.copy(toScene(frontNoseX - 6, 314, sign * 568));
    indLens.rotation.y = sign * -0.05;
    indGrp.add(indLens);
    group.add(indGrp);

    // Selectable Cibie Oscar Rally Spotlights (0 = none, 2 = pair-upper, 4 = quad)
    const spotCoords: Array<[number, number]> =
      spotlightConfig === 'quad'
        ? [
            [195, 452],
            [348, 290],
          ]
        : spotlightConfig === 'pair-upper'
          ? [[210, 452]]
          : [];

    for (let idx = 0; idx < spotCoords.length; idx++) {
      const [spY, spZ] = spotCoords[idx];
      const spGrp = new THREE.Group();
      spGrp.name = `escort-mk1-spotlight-${idx === 0 ? 'upper' : 'lower'}-${sideTag}`;

      const spBody = trackGeo(new THREE.CylinderGeometry(82, 78, 54, 22));
      spBody.rotateZ(Math.PI / 2);
      const spMesh = new THREE.Mesh(spBody, matTrimBlack);
      spMesh.position.copy(toScene(frontNoseX + 34, spZ, sign * spY));
      spGrp.add(spMesh);

      const spFace = trackGeo(new THREE.CircleGeometry(77, 22));
      spFace.rotateY(Math.PI / 2);
      const spFaceMesh = new THREE.Mesh(
        spFace,
        livery === 'rally-livery' ? matCibieCover : matHeadlampWarm
      );
      spFaceMesh.position.copy(toScene(frontNoseX + 62, spZ, sign * spY));
      spGrp.add(spFaceMesh);

      group.add(spGrp);
    }
  }

  // Selectable Front Spoiler / Chin Air Dam (Integrated Gr.4 Bib | Mexico Lip | None)
  if (frontSpoiler !== 'none') {
    const spoilerGrp = new THREE.Group();
    spoilerGrp.name = 'escort-mk1-front-spoiler';
    spoilerGrp.userData.frontSpoiler = frontSpoiler;

    const isBib = frontSpoiler === 'gr4-airdam';
    const isStandardArch = archFlare === 'standard-steel';
    const xArchStop = isStandardArch ? frontAxleX + archR + 6 : frontAxleX + archR + 18;
    const ySideCorner = noseHalfW - 8;
    const yCornerStart = noseHalfW - 60;
    const mk1NoseSweep = frontNoseX - noseCornerX + 4; // matches real Mk1 rounded valance corner

    type PlanSample = { x: number; y: number; flareScale: number; centerT: number };
    const halfPlan: PlanSample[] = [];
    const frontSteps = 10;
    for (let i = 0; i <= frontSteps; i++) {
      const t = i / frontSteps;
      const y = t * yCornerStart;
      const uNose = y / Math.max(1, ySideCorner);
      const x = frontNoseX - mk1NoseSweep * Math.pow(uNose, 2.05);
      halfPlan.push({ x, y, flareScale: 1.0, centerT: 1 - t * t });
    }

    const p0 = halfPlan[halfPlan.length - 1];
    const p1 = { x: noseCornerX + 6, y: ySideCorner + 4 };
    const xCornerEnd = noseCornerX - 54;
    const yCornerEnd = sampleSideHalfW(xCornerEnd) - 8;
    const p2 = { x: xCornerEnd, y: yCornerEnd };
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
    const yArchExtra = isStandardArch ? 0 : Math.min(34, Math.max(0, frontArchW - sampleSideHalfW(xArchStop) - 18));
    for (let i = 1; i <= sideSteps; i++) {
      const t = i / sideSteps;
      const st = t * t * (3 - 2 * t);
      const sx = p2.x + (xArchStop - p2.x) * t;
      const sy = sampleSideHalfW(sx) - 8 + yArchExtra * st;
      halfPlan.push({
        x: sx,
        y: sy,
        flareScale: 0.7 + (endFlare - 0.7) * st,
        centerT: 0,
      });
    }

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

    // Sculpted rounded-upper + deep concave waist (strictly proud of the inward-curving Mk1 valance!)
    // + pronounced-lower-lip GRP chin spoiler + deep closed underbody return
    // Tuple: [zMm, frontValanceOutMm, sideWingBaseOutMm, lipFlareOutMm, centerArchRiseMm]
    const profileSpec: Array<[number, number, number, number, number]> = isBib
      ? [
          [208, -8, -4, 0, 0], // embedded watertight in Mk1 lower valance
          [198, 2, 3, 0, 0], // flush upper mounting lip
          [184, 7, 5, 0, 0], // full rounded upper bullnose roll peak
          [164, 3, 4, 0, 0], // convex roll curving smoothly inward
          [142, -6, 2, 0, 0], // rounding into recessed throat (valance at -27 mm!)
          [118, -16, 1, 0, 0], // recessed concave waist / cove (+22 mm proud of valance!)
          [98, -17, 1, 4, 0], // throat bottom turning crisply outward
          [78, -18, 2, 26, 0], // light-catching upper lip shelf
          [56, -18, 2, 47, 2], // bold sweeping chin lip apron
          [34, -18, 2, 56, 4], // pronounced leading chin edge (+38 mm past nose datum!)
          [22, -18, 1, 54, 5], // radiused leading lip face
          [13, -20, 1, 40, 5], // rolled bottom chin radius
          [16, -92, -18, 0, 4], // closed underbody return behind tucked Mk1 valance edge
        ]
      : [
          [150, -28, -4, 0, 0], // embedded watertight in rounded lower valance (-23.4 mm @ z=150)
          [138, -10, 2, 0, 0], // flush upper mounting flange (+19 mm proud of valance!)
          [120, -14, 2, 0, 0], // rounded upper tuck
          [102, -18, 1, 2, 0], // concave throat (+29 mm proud of valance!)
          [76, -18, 2, 22, 0], // crisp upper lip shelf
          [46, -18, 2, 45, 2], // pronounced satin-black lower lip
          [24, -18, 1, 49, 3], // radiused leading edge (+31 mm past nose datum!)
          [15, -20, 1, 35, 3], // rolled bottom edge
          [17, -92, -18, 0, 2], // closed underbody return behind tucked Mk1 valance edge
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
    spMesh.name = 'escort-mk1-front-spoiler-shell';
    spMesh.castShadow = !isSoftwareGl;
    spMesh.receiveShadow = true;
    spoilerGrp.add(spMesh);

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
    capMesh.name = 'escort-mk1-front-spoiler-endcaps';
    spoilerGrp.add(capMesh);

    group.add(spoilerGrp);
  }

  // Period Escort Mk1 Mexico Front Quarter Bumpers (short ~78 mm side return, chrome or satin-black)
  if (frontQuarterBumpers !== 'none') {
    const zBumper = 248;
    const xFrontSkin = frontNoseX - 18 * ((zBumper - 24) / (572 - 24));
    const yInner = 462; // clears lower Cibie outer edge (348 + 82 = 430 mm) by +32 mm
    const yCornerStart = 720;
    const ySideSkin = sampleSideHalfW(frontNoseX - 24) + 3;
    const frontStandoff = 26;
    const sideStandoff = archFlare === 'standard-steel' ? 8 : 11;
    const xCornerRear = frontNoseX - 20;
    const xRearEnd = frontNoseX - 50; // authentic ~76 mm side return, stops well clear of front arch

    const path2D: Array<{ x: number; y: number }> = [];
    const frontSteps = 4;
    for (let i = 0; i <= frontSteps; i++) {
      const y = yInner + ((yCornerStart - yInner) * i) / frontSteps;
      const tCorner = Math.max(0, (y - 640) / (yCornerStart - 640));
      path2D.push({ x: xFrontSkin + frontStandoff - 10 * tCorner * tCorner, y });
    }
    const p0Corner = path2D[path2D.length - 1];
    const ySideCorner = ySideSkin + sideStandoff;
    const p1Ctrl = { x: p0Corner.x - 4, y: ySideCorner };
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
      path2D.push({ x, y: sampleSideHalfW(x) + 3 + sideStandoff });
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
        ? matChrome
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
      bladeMesh.castShadow = !isSoftwareGl;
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

      // Forged mounting irons + chrome coach bolts
      for (const by of [500, 650]) {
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

      group.add(qtrGrp);
    }
  }

  // ------------------------------------------------------------------
  // 6. Classic Mk1 Rear Fascia: Iconic Rounded-Stadium Tail Lamps,
  //    Beveled Chrome Boot Plinth, RS 1600 Plate & Wrap-Around Curved Rear Bumper
  // ------------------------------------------------------------------
  for (const sign of [1, -1] as const) {
    const sideTag = sign > 0 ? 'left' : 'right';
    const tailGrp = new THREE.Group();
    tailGrp.name = `escort-mk1-tail-lamp-${sideTag}`;
    const ly = sign * (tailHalfW - 88);
    const tailOuter = makeRoundedRectShape(108, 248, 34);
    tailOuter.holes.push(new THREE.Path(makeRoundedRectShape(88, 226, 26).getPoints(18)));
    const bezelGeo = trackGeo(
      new THREE.ExtrudeGeometry(tailOuter, {
        depth: 22,
        curveSegments: 6,
        bevelEnabled: true,
        bevelThickness: 4,
        bevelSize: 3,
        bevelSegments: 1,
      })
    );
    bezelGeo.rotateY(-Math.PI / 2);
    const bezel = new THREE.Mesh(bezelGeo, matChrome);
    bezel.position.copy(toScene(rearTailX + 10, 468, ly));
    tailGrp.add(bezel);

    const lensShape = makeRoundedRectShape(88, 226, 26);
    const lensGeo = trackGeo(
      new THREE.ExtrudeGeometry(lensShape, {
        depth: 10,
        curveSegments: 6,
        bevelEnabled: true,
        bevelThickness: 4,
        bevelSize: 2,
        bevelSegments: 1,
      })
    );
    // Normalize ExtrudeGeometry UVs so matTail maps crisply edge-to-edge across the rounded lens
    const lPos = lensGeo.attributes.position as THREE.BufferAttribute;
    const lUv = lensGeo.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < lPos.count; i++) {
      lUv.setXY(i, (lPos.getX(i) + 46) / 92, (lPos.getY(i) + 115) / 230);
    }
    lUv.needsUpdate = true;
    lensGeo.rotateY(-Math.PI / 2);
    const lensMesh = new THREE.Mesh(lensGeo, matTail);
    lensMesh.position.copy(toScene(rearTailX - 5, 468, ly));
    tailGrp.add(lensMesh);

    group.add(tailGrp);
  }

  // Rounded chrome bootlid plinth bar & twin subtle number-plate lamp pods
  {
    const plinthGeo = trackGeo(
      new THREE.ExtrudeGeometry(makeRoundedRectShape(340, 26, 11), {
        depth: 18,
        curveSegments: 5,
        bevelEnabled: true,
        bevelThickness: 3,
        bevelSize: 2,
        bevelSegments: 1,
      })
    );
    plinthGeo.rotateY(-Math.PI / 2);
    const plinth = new THREE.Mesh(plinthGeo, matChrome);
    plinth.position.copy(toScene(rearTailX + 4, 535, 0));
    group.add(plinth);

    for (const ps of [-1, 1] as const) {
      const podGeo = trackGeo(new THREE.SphereGeometry(12, 12, 8));
      podGeo.scale(0.85, 0.72, 1.35);
      const pod = new THREE.Mesh(podGeo, matChrome);
      pod.position.copy(toScene(rearTailX - 15, 528, ps * 112));
      group.add(pod);
    }
  }

  if (plateTex) {
    const pGeo = trackGeo(new THREE.PlaneGeometry(460, 104));
    pGeo.rotateY(-Math.PI / 2);
    const pMesh = new THREE.Mesh(pGeo, makeDecalMat(plateTex));
    pMesh.position.copy(toScene(rearTailX - 6, 448, 0));
    group.add(pMesh);
  }

  // Selectable wrap-around curved C-channel Rear Bumper (Chrome | Satin Black | Off)
  if (rearBumper !== 'none') {
    const zBumper = 242;
    const xRearCenter = rearTailX - 38;
    const yCornerStart = tailHalfW - 46;
    const ySideCorner = tailHalfW + 18;
    const xCornerEnd = tailCornerX - 18;
    const xSideReturnEnd = tailCornerX + 82;

    const halfPath: Array<{ x: number; y: number }> = [];
    const rearSteps = 8;
    for (let i = 0; i <= rearSteps; i++) {
      const t = i / rearSteps;
      const y = t * yCornerStart;
      const u = y / tailHalfW;
      halfPath.push({ x: xRearCenter + 14 * u * u, y });
    }
    const rp0 = halfPath[halfPath.length - 1];
    const rp1 = { x: rp0.x + 2, y: ySideCorner };
    const rp2 = { x: xCornerEnd, y: ySideCorner };
    for (let i = 1; i <= 6; i++) {
      const t = i / 6;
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
      [-12, 21],
      [14, 26.5],
      [20, 13.5],
      [20, -13.5],
      [14, -26.5],
      [-12, -21],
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
    const rBumperMat = rearBumper === 'chrome' ? matChrome : matTrimBlack;
    const rBumper = new THREE.Mesh(rbGeo, rBumperMat);
    rBumper.name = 'escort-mk1-rear-bumper';
    rBumper.userData.bumperStyle = rearBumper;
    rBumper.castShadow = !isSoftwareGl;
    rBumper.receiveShadow = true;

    // Molded rubber end-caps sealing both side wing returns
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

    // Twin mounting irons & chrome coach bolts
    for (const sign of [1, -1] as const) {
      const by = sign * 490;
      const u = 490 / tailHalfW;
      const bx = xRearCenter + 14 * u * u;
      const iron = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(36, 16, 20)), matTrimBlack);
      iron.position.copy(toScene(bx + 24, zBumper, by));
      rBumper.add(iron);

      const bolt = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(7, 12, 8)), matChrome);
      bolt.scale.set(0.45, 1, 1);
      bolt.position.copy(toScene(bx - 20.5, zBumper, by));
      rBumper.add(bolt);

      const sBolt = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(6, 10, 8)), matChrome);
      sBolt.scale.set(1, 1, 0.45);
      sBolt.position.copy(toScene(xSideReturnEnd - 22, zBumper, sign * (ySideCorner + 20.5)));
      rBumper.add(sBolt);
    }

    group.add(rBumper);
  }

  // Single left-side brushed-chrome rally exhaust tailpipe (only for body-only/standalone previews without live exhaust hardware)
  if (showExhaustTip) {
    const exGeo = trackGeo(new THREE.CylinderGeometry(30, 30, 160, 14));
    exGeo.rotateZ(Math.PI / 2);
    const ex = new THREE.Mesh(exGeo, matChrome);
    ex.name = 'escort-mk1-static-exhaust-tip';
    ex.position.copy(toScene(rearTailX + 42, 125, 410));
    group.add(ex);
  }

  // ------------------------------------------------------------------
  // 7. Shared 4-Style Period Alloy Wheels (Minilite / RS 4-Spoke /
  //    Revolution 4-Spoke / BBS Cross-Spoke) with Parametric Staggered Tyres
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

    const baseWheelHalfTrack = archFlare === 'standard-steel' ? 662 : 724;
    const rearWheelZ = wheelZ + (rearTireR - tireR);
    const wheelConfigs = [
      { axle: 'front' as const, side: 'left' as const, x: frontAxleX, y: baseWheelHalfTrack, z: wheelZ, offset: offsetDeltaMm, geos: frontGeos },
      { axle: 'front' as const, side: 'right' as const, x: frontAxleX, y: -baseWheelHalfTrack, z: wheelZ, offset: offsetDeltaMm, geos: frontGeos },
      { axle: 'rear' as const, side: 'left' as const, x: rearAxleX, y: baseWheelHalfTrack, z: rearWheelZ, offset: rearOffsetDeltaMm, geos: rearGeos },
      { axle: 'rear' as const, side: 'right' as const, x: rearAxleX, y: -baseWheelHalfTrack, z: rearWheelZ, offset: rearOffsetDeltaMm, geos: rearGeos },
    ];

    for (const wc of wheelConfigs) {
      const sign = wc.y >= 0 ? 1 : -1;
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
      tireMesh.castShadow = !isSoftwareGl;
      tireMesh.receiveShadow = true;
      wg.add(tireMesh);

      const barrelMesh = new THREE.Mesh(g.barrelGeo, periodWheelMats.lip);
      barrelMesh.name = 'wheel-rim-barrel';
      if (outSign < 0) {
        barrelMesh.rotation.y = Math.PI;
      }
      barrelMesh.castShadow = !isSoftwareGl;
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
        new THREE.PlaneGeometry(4450, 2140 + (maxOutOffset + extraHalfW) * 2)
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
