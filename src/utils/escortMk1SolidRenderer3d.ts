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
import { buildEscortFrontToMidShellPanels } from './escortFrontToMidShell3d';
import { buildEscortMidToRearShellPanels } from './escortMidToRearShell3d';
import { buildEscortFrontRallyReinforcements } from './escortFrontRallyReinforcements3d';
import { buildEscortMidCabinRallyReinforcements } from './escortMidCabinRallyReinforcements3d';
import { buildEscortRearRallyReinforcements } from './escortRearRallyReinforcements3d';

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
  /** Force-render the stamped standard gearbox & propshaft tunnel even when live hardware is mounted (clearance inspection). */
  showStdTunnel?: boolean;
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
    showStdTunnel = false,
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

  // Subtle natural Mk1 bonnet opening shut lines (inner wing seams at t=±0.875, rear cowl & front nose lip)
  {
    const idxL = 15;
    const idxR = 1;
    addSubtlePanelGap(
      bonnetStations.map((st) => toScene(st[idxL].x, st[idxL].z + 1.2, st[idxL].y)),
      'escort-mk1-bonnet-gap-left',
      1.7
    );
    addSubtlePanelGap(
      bonnetStations.map((st) => toScene(st[idxR].x, st[idxR].z + 1.2, st[idxR].y)),
      'escort-mk1-bonnet-gap-right',
      1.7
    );
    const bRear = bonnetStations[bonnetStations.length - 1];
    addSubtlePanelGap(
      bRear.slice(idxR, idxL + 1).map((p) => toScene(p.x, p.z + 1.2, p.y)),
      'escort-mk1-bonnet-gap-rear',
      1.7
    );
    const bFront = bonnetStations[0];
    addSubtlePanelGap(
      bFront.slice(idxR, idxL + 1).map((p) => toScene(p.x + 1.1, p.z + 0.8, p.y)),
      'escort-mk1-bonnet-gap-front',
      1.6,
      new THREE.Vector3(1, 0.7, 0).normalize()
    );
  }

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

  // Subtle natural Mk1 bootlid opening shut lines (inner quarter seams at t=±0.875, front & rear lip)
  {
    const idxL = 15;
    const idxR = 1;
    addSubtlePanelGap(
      bootStations.map((st) => toScene(st[idxL].x, st[idxL].z + 1.2, st[idxL].y)),
      'escort-mk1-boot-gap-left',
      1.65
    );
    addSubtlePanelGap(
      bootStations.map((st) => toScene(st[idxR].x, st[idxR].z + 1.2, st[idxR].y)),
      'escort-mk1-boot-gap-right',
      1.65
    );
    const btFront = bootStations[0];
    addSubtlePanelGap(
      btFront.slice(idxR, idxL + 1).map((p) => toScene(p.x, p.z + 1.2, p.y)),
      'escort-mk1-boot-gap-front',
      1.65
    );
    const btRear = bootStations[bootStations.length - 1];
    addSubtlePanelGap(
      btRear.slice(idxR, idxL + 1).map((p) => toScene(p.x - 1.1, p.z + 0.8, p.y)),
      'escort-mk1-boot-gap-rear',
      1.55,
      new THREE.Vector3(-1, 0.7, 0).normalize()
    );
  }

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

  const sampleSideColumn = (x: number): Pt3[] => {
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
      const topCapZ = Math.min(sampleLinear(topZPts, cx) - 18, isFront ? 606 : 630);
      const localLipW = sampleSideSkinY(cx, cz);

      if (isStandard) {
        const topEdgeZ = Math.min(topCapZ, cz + 20);
        const rootW = sampleSideSkinY(cx, topEdgeZ) - 10;
        archRows.push([
          { x: cx, y: rootW, z: topEdgeZ },
          { x: cx, y: flareOutW, z: cz + 8 },
          { x: cx, y: flareOutW, z: cz },
          { x: cx, y: localLipW - 22, z: cz - 2 },
        ]);
      } else {
        const bubbleRise = (isFront ? 54 : 64) + Math.min(34, flarePerSideMm * 0.28);
        const rootZ = Math.min(topCapZ, cz + bubbleRise * (0.45 + 0.55 * sinA));
        const rootSkinW = sampleSideSkinY(cx, rootZ);
        const wingY = localLipW + 3;
        const domeW = wingY + (flareOutW - wingY) * 0.72;
        const domeZ = cz + (rootZ - cz) * 0.56;
        const shoulderW = wingY + (flareOutW - wingY) * 0.96;
        const shoulderZ = cz + (rootZ - cz) * 0.24;

        archRows.push([
          { x: cx, y: rootSkinW - 12, z: rootZ },
          { x: cx, y: domeW, z: domeZ },
          { x: cx, y: shoulderW, z: shoulderZ },
          { x: cx, y: flareOutW, z: cz + 4 },
          { x: cx, y: flareOutW - 14, z: cz - 2 },
          { x: cx, y: localLipW - 22, z: cz - 2 },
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
        const pz = topZ + (baseZ - topZ) * t;
        return { x: endX, y: Math.min(baseY, sampleSideSkinY(endX, pz) - 16), z: pz };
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
        const botEmbedY = sampleSideSkinY(endX, footZ) - 18;
        const topEmbedY = sampleSideSkinY(endX, wheelZ + 20) - 18;
        const q = trackGeo(
          buildQuadGeo(
            { x: endX, y: sign * inboardWallY, z: footZ },
            { x: endX, y: sign * botEmbedY, z: footZ },
            { x: endX, y: sign * topEmbedY, z: wheelZ + 20 },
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

  // Stamped Escort Mk1 bare floor panel, standard gearbox/propshaft tunnel & rear seat crossmember
  // Matched to user's black e-coat OEM/Magnum top-view photo:
  //   - Exact LH/RH structural bounds preserved (x: [-640, 1000], |y|: [215, bodyW-125], z: [29, 43] mm)
  //     so central bay stays open for live powertrain & cage plinths seat 100% flush on z = 43.0 mm
  const mk1FloorGroup = new THREE.Group();
  mk1FloorGroup.name = 'escort-mk1-cabin-floor-pan';
  const mk1TunnelHalfMm = 215;
  const mk1OuterY = bodyW - 125;
  const mk1SidePanW = Math.max(200, mk1OuterY - mk1TunnelHalfMm);
  const mk1FloorMinX = 180 - 820; // -640 mm
  const mk1FloorMaxX = 180 + 820; // +1,000 mm
  const mk1FloorLen = mk1FloorMaxX - mk1FloorMinX; // 1,640 mm
  const mk1FloorTopZ = 43;
  const mk1FloorBotZ = 29;

  {
    const cl01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
    const sm = (e0: number, e1: number, x: number) => {
      const t = cl01((x - e0) / Math.max(1e-6, e1 - e0));
      return t * t * (3 - 2 * t);
    };

    // Normalized coords: u = 0 (rear -640) .. 1 (front +1000), s = 0 (inner ±215) .. 1 (sill ±outerY)
    const evalMk1FloorRel = (u: number, s: number, isLeft: boolean): number => {
      let h = -5.5;

      // Turned-up outer sill flange lip flush at 0 (= 43 mm)
      const sillLip = sm(0.89, 0.96, s);
      h = h * (1 - sillLip);

      // Front footwell recessed sump + bulkhead step (u = 0.72..0.96)
      if (u > 0.68 && u < 0.98) {
        const fwU = sm(0.71, 0.76, u) * (1 - sm(0.92, 0.96, u));
        const fwS = sm(0.08, 0.16, s) * (1 - sm(0.78, 0.86, s));
        h -= 5.0 * fwU * fwS;
        // Front seat crossmember perimeter groove & transverse bar
        for (const ru of [0.80, 0.89]) {
          h += 4.3 * (1 - sm(0.012, 0.030, Math.abs(u - ru))) * fwS;
        }
        // Small rectangular front-corner datum slot embossments near bulkhead
        const cornerSlotU = 1 - sm(0.014, 0.028, Math.abs(u - 0.935));
        const cornerSlotS = 1 - sm(0.03, 0.06, Math.abs(s - 0.34));
        h -= 3.0 * cornerSlotU * cornerSlotS;
      }

      // Front seat mounting box ridge & small rectangular runner pocket (u = 0.56..0.72)
      const seatBand = (1 - sm(0.036, 0.075, Math.abs(u - 0.64))) * (1 - sillLip);
      h += 5.1 * seatBand;
      const runnerU = 1 - sm(0.018, 0.036, Math.abs(u - 0.60));
      const runnerS = 1 - sm(0.04, 0.085, Math.abs(s - 0.45));
      h -= 4.0 * runnerU * runnerS;

      // Distinctive Mk1 triple horizontal transverse swage ribs across mid-floor waist (u = 0.455..0.525)
      if (u > 0.43 && u < 0.55) {
        const waistS = sm(0.06, 0.14, s) * (1 - sm(0.80, 0.88, s));
        for (const ru of [0.46, 0.49, 0.52]) {
          h += 4.6 * (1 - sm(0.008, 0.020, Math.abs(u - ru))) * waistS;
        }
      }

      // Rear footwell recessed pan (u = 0.16..0.43) + 3 longitudinal ribs + cross-ridge
      const rfU = sm(0.16, 0.21, u) * (1 - sm(0.40, 0.44, u));
      const rfS = sm(0.07, 0.14, s) * (1 - sm(0.80, 0.87, s));
      h -= 5.5 * rfU * rfS;
      for (const rs of [0.25, 0.48, 0.71]) {
        h += 5.0 * (1 - sm(0.024, 0.062, Math.abs(s - rs))) * rfU;
      }
      // Transverse rear cross-ridge at u = 0.26
      h += 4.2 * (1 - sm(0.014, 0.034, Math.abs(u - 0.26))) * rfS;

      // Two stacked oval drainage/bung embossments near outer rear corner (visible in Mk1 photo)
      for (const ou of [0.105, 0.23]) {
        const ovalR = Math.hypot((u - ou) / 0.026, (s - 0.76) / 0.055);
        const ring = Math.exp(-Math.pow((ovalR - 0.82) / 0.24, 2));
        h += 2.6 * ring - 2.4 * (1 - sm(0.35, 0.9, ovalR));
      }

      // Asymmetric rear heel-board corner transitions (u = 0.02..0.15)
      if (isLeft) {
        // Car LEFT (image-left): curved rounded stepped clearance pocket
        const pkR = Math.hypot((u - 0.085) / 0.065, (s - 0.40) / 0.24);
        h += 4.8 * (1 - sm(0.62, 1.0, pkR));
      } else {
        // Car RIGHT (image-right): crisp square H-ribbed tank/exhaust clearance pressing
        const sqU = sm(0.03, 0.06, u) * (1 - sm(0.12, 0.15, u));
        const sqS = sm(0.18, 0.24, s) * (1 - sm(0.58, 0.64, s));
        h += 4.5 * sqU * sqS;
        h -= 3.0 * (1 - sm(0.015, 0.03, Math.abs(u - 0.085))) * sqS;
      }

      // Front footwell sump touches exact floorBotZ = 29.0 mm underside datum
      if (u > 0.78 && u < 0.86 && s > 0.36 && s < 0.50) return mk1FloorBotZ - mk1FloorTopZ;
      return Math.max(mk1FloorBotZ - mk1FloorTopZ, Math.min(0, h));
    };

    const makeMk1FloorTextures = (isLeft: boolean) => {
      const cA = createCanvas(256, 512);
      const cB = createCanvas(256, 512);
      if (!cA) return { map: null as THREE.CanvasTexture | null, bump: null as THREE.CanvasTexture | null };
      const imgA = cA.ctx.getImageData(0, 0, 256, 512);
      const imgB = cB?.ctx.getImageData(0, 0, 256, 512);
      for (let py = 0; py < 512; py++) {
        const u = 1 - py / 511;
        for (let px = 0; px < 256; px++) {
          const s = isLeft ? 1 - px / 255 : px / 255;
          const hr = evalMk1FloorRel(u, s, isLeft);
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
      // Slotted sill-edge mounting holes & rear oval drain outlines
      cA.ctx.fillStyle = 'rgba(28,34,42,0.58)';
      const sillPx = isLeft ? 14 : 242;
      for (let i = 0; i < 7; i++) {
        const wy = 48 + i * 68;
        cA.ctx.beginPath();
        cA.ctx.ellipse(sillPx, wy, 2.5, 5.5, 0, 0, Math.PI * 2);
        cA.ctx.fill();
      }
      for (const ou of [0.105, 0.23]) {
        const ox = (isLeft ? 1 - 0.76 : 0.76) * 255;
        const oy = (1 - ou) * 511;
        cA.ctx.strokeStyle = 'rgba(28,34,42,0.55)';
        cA.ctx.lineWidth = 2;
        cA.ctx.beginPath();
        cA.ctx.ellipse(ox, oy, 7, 11, 0, 0, Math.PI * 2);
        cA.ctx.stroke();
      }
      const map = trackTex(finalizeTexture(cA.canvas, true, anisotropy));
      let bump: THREE.CanvasTexture | null = null;
      if (cB && imgB) {
        cB.ctx.putImageData(imgB, 0, 0);
        bump = trackTex(finalizeTexture(cB.canvas, false, anisotropy));
      }
      return { map, bump };
    };

    const buildMk1SideFloorGeo = (sign: 1 | -1): THREE.BufferGeometry => {
      const isLeft = sign === 1;
      const segU = 38;
      const segS = 14;
      const pos: number[] = [];
      const uv: number[] = [];
      const idx: number[] = [];
      for (let iu = 0; iu <= segU; iu++) {
        const u = iu / segU;
        const x = mk1FloorMinX + mk1FloorLen * u;
        for (let is = 0; is <= segS; is++) {
          const s = is / segS;
          const y = sign * (mk1TunnelHalfMm + mk1SidePanW * s);
          const z = mk1FloorTopZ + evalMk1FloorRel(u, s, isLeft);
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
      const tex = makeMk1FloorTextures(isLeft);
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
      const pan = new THREE.Mesh(buildMk1SideFloorGeo(sign), matPan);
      pan.name = `escort-mk1-cabin-floor-pan-${isLeft ? 'left' : 'right'}`;
      pan.receiveShadow = true;
      mk1FloorGroup.add(pan);
    }

    // Stamped Standard Mk1 Gearbox & Propshaft Tunnel (body-only/standalone previews or Tunnel toggle)
    // Includes horizontal weld-in floor skirt flanges extending to ±218 mm so zero gap appears beside the
    // propshaft tunnel where it tapers narrower than the ±215 mm central tunnel bay.
    if (showStaticInteriorProps || showStdTunnel) {
      const tSegU = 38;
      const tArchSegs = 16;
      const tTotalSegs = tArchSegs + 2;
      const tPos: number[] = [];
      const tUv: number[] = [];
      const tIdx: number[] = [];
      const isTunnelHole = (u: number, aNorm: number): boolean => {
        if (Math.hypot((u - 0.63) / 0.042, (aNorm - 0.5) / 0.12) < 0.85) return true;
        if (u > 0.39 && u < 0.465 && aNorm > 0.49 && aNorm < 0.60) return true;
        return false;
      };
      for (let iu = 0; iu <= tSegU; iu++) {
        const u = iu / tSegU;
        const x = mk1FloorMinX + mk1FloorLen * u;
        const bell = sm(0.58, 0.92, u);
        const halfW = 128 + 84 * bell;
        const crownH = 112 + 88 * bell;
        for (let ic = 0; ic <= tTotalSegs; ic++) {
          let y: number;
          let z: number;
          let aNorm: number;
          if (ic === 0) {
            y = -(mk1TunnelHalfMm + 3);
            z = mk1FloorTopZ - 4.5;
            aNorm = 0;
          } else if (ic === tTotalSegs) {
            y = mk1TunnelHalfMm + 3;
            z = mk1FloorTopZ - 4.5;
            aNorm = 1;
          } else {
            aNorm = (ic - 1) / tArchSegs;
            const theta = Math.PI * (1 - aNorm);
            y = Math.cos(theta) * halfW;
            const sinT = Math.sin(theta);
            const crownShape = Math.pow(Math.max(0, sinT), 0.92 - 0.14 * bell);
            z = mk1FloorTopZ - 4.5 + (crownH + 4.5) * crownShape;
            // Zigzag diagonal reinforcement swages stamped down the bellhousing top crest
            if (u > 0.69 && u < 0.94 && Math.abs(aNorm - 0.5) < 0.22) {
              const zig = Math.sin((u - 0.69) * 52 + (aNorm - 0.5) * 14);
              z += 5.5 * Math.max(0, zig) * (1 - sm(0.14, 0.22, Math.abs(aNorm - 0.5)));
            }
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
      tunnelMesh.name = 'escort-mk1-std-tunnel';
      tunnelMesh.receiveShadow = true;
      group.add(tunnelMesh);
    }

    // Separate stamped Mk1 Rear Seat Crossmember (bottom of Mk1 photo):
    // Seated 100% flush on mk1FloorTopZ (43 mm) across full floorpan width (±650 mm), arching cleanly
    // over the propshaft tunnel (158 mm underside vs 155 mm tunnel crest = +3 mm clearance) with
    // row of 5 recessed rectangular stiffening pockets per wing.
    {
      const xmHalfW = 650;
      const xmCols = 32;
      const xmX = mk1FloorMinX - 8; // sits right at rear edge (-648 mm)
      const xmShape = new THREE.Shape();
      for (let i = 0; i <= xmCols; i++) {
        const y = -xmHalfW + (2 * xmHalfW * i) / xmCols;
        const ay = Math.abs(y);
        const topArch = Math.exp(-Math.pow(ay / 162, 2.6));
        const endTaper = sm(605, xmHalfW, ay);
        const topZ = mk1FloorTopZ + 52 + 102 * topArch - 10 * endTaper;
        if (i === 0) xmShape.moveTo(y, topZ);
        else xmShape.lineTo(y, topZ);
      }
      for (let i = xmCols; i >= 0; i--) {
        const y = -xmHalfW + (2 * xmHalfW * i) / xmCols;
        const ay = Math.abs(y);
        const botArch = Math.exp(-Math.pow(ay / 138, 2.8));
        const botZ = mk1FloorTopZ + 115 * botArch;
        xmShape.lineTo(y, botZ);
      }
      // 5 rectangular lightening/stiffening pockets stamped along each wing
      for (const side of [-1, 1] as const) {
        for (let k = 0; k < 5; k++) {
          const cy = side * (232 + k * 78);
          const hw = 22;
          const hole = new THREE.Path();
          hole.moveTo(cy - hw, mk1FloorTopZ + 16);
          hole.lineTo(cy + hw, mk1FloorTopZ + 16);
          hole.lineTo(cy + hw, mk1FloorTopZ + 36);
          hole.lineTo(cy - hw, mk1FloorTopZ + 36);
          hole.closePath();
          xmShape.holes.push(hole);
        }
      }
      xmShape.closePath();
      const xmGeo = trackGeo(
        new THREE.ExtrudeGeometry(xmShape, {
          depth: 38,
          bevelEnabled: true,
          bevelThickness: 2.5,
          bevelSize: 2.0,
          bevelSegments: 1,
        })
      );
      xmGeo.rotateY(Math.PI / 2);
      const matXm = trackMat(
        new THREE.MeshStandardMaterial({
          color: 0x9aa3ae,
          roughness: 0.44,
          metalness: 0.56,
        })
      );
      const xmMesh = new THREE.Mesh(xmGeo, matXm);
      xmMesh.name = 'escort-mk1-rear-seat-crossmember';
      xmMesh.position.copy(toScene(xmX - 19, 0, 0));
      group.add(xmMesh);
    }
  }
  group.add(mk1FloorGroup);

  // Stamped Escort Mk1 Front Bulkhead / Firewall, mirrored to RHD layout and adapted to Mk1 datums:
  //   - bodyW=780 (10 mm narrower/side vs Mk2 -> fwHalfW=695), cowlCrownZ=706 (10 mm lower -> top 572..644)
  //   - Steering/master-cylinder cutouts & upper cluster placed on car right (-Y, RHD)
  //   - Attached directly to `group` so mk1FloorGroup keeps max.y < 80 contract untouched
  {
    const fwBaseX = mk1FloorMaxX; // +1,000 mm mating flush with Mk1 floorpan front edge
    const fwHalfW = 695; // 10 mm narrower per side than Mk2 (bodyW=780 vs 790)
    const fwBotZ = mk1FloorTopZ; // 43 mm flush with Mk1 floorpan top datum
    const fwSegY = 44;
    const fwSegZ = 28;

    const cl01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
    const sm = (e0: number, e1: number, x: number) => {
      const tt = cl01((x - e0) / Math.max(1e-6, e1 - e0));
      return tt * tt * (3 - 2 * tt);
    };

    const evalTopZAtY = (y: number): number => {
      const ay = Math.abs(y) / fwHalfW;
      return 572 + 72 * Math.pow(ay, 1.45); // 10 mm lower than Mk2 to match Mk1 cowlCrownZ=706
    };

    // True open cutouts mirrored to RHD (my = -y places steering/master-cylinder cutouts on car right -Y)
    const isFwCutout = (y: number, z: number): boolean => {
      const my = -y;
      const ay = Math.abs(my);
      if (z < 268) {
        const archHalfW = z < 165 ? 192 - (z - fwBotZ) * 0.14 : 175 * Math.sqrt(Math.max(0, 1 - Math.pow((z - 165) / 103, 2)));
        if (ay < archHalfW) return true;
      }
      if (my > 106 && my < 144 && z > 452 && z < 538) return true;
      if (Math.hypot((my - 232) / 36, (z - 252) / 36) < 0.92) return true;
      if (Math.hypot((my - 344) / 22, (z - 418) / 22) < 0.9) return true;
      if (Math.hypot((my - 340) / 16, (z - 546) / 16) < 0.9) return true;
      if (my > 262 && my < 288 && z > 400 && z < 438) return true;
      for (const side of [-1, 1] as const) {
        for (const oz of [125, 220]) {
          if (Math.hypot((my - side * 315) / 18, (z - oz) / 28) < 0.88) return true;
        }
      }
      return false;
    };

    const evalFwXRel = (y: number, z: number): number => {
      const my = -y;
      const ay = Math.abs(my);
      const tH = cl01((z - fwBotZ) / Math.max(1, 640 - fwBotZ));
      let dx = 44 * sm(0.0, 0.42, tH);
      const cheek = sm(0.70, 0.94, ay / fwHalfW);
      dx += 74 * cheek * sm(0.08, 0.92, tH);
      const sideRib = 1 - sm(0.025, 0.055, Math.abs(ay / fwHalfW - 0.88));
      dx -= 14 * sideRib * sm(0.28, 0.78, tH);
      const cornerR = Math.hypot((ay - 628) / 38, (z - 115) / 38);
      dx -= 16 * (1 - sm(0.55, 1.0, cornerR));
      const domeR = Math.hypot((ay - 485) / 116, (z - 220) / 160);
      dx -= 48 * (1 - sm(0.25, 1.0, domeR));
      const boxY = 1 - sm(0.78, 1.0, Math.abs(my + 8) / 106);
      const boxZ = 1 - sm(0.72, 1.0, Math.abs(z - 484) / 48);
      dx += 16 * boxY * boxZ;
      const vRibY = 1 - sm(0.012, 0.028, Math.abs(ay / fwHalfW - 0.36));
      const vRibZ = sm(0.11, 0.16, tH) * (1 - sm(0.32, 0.38, tH));
      dx += 12 * vRibY * vRibZ;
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
        const z = fwBotZ + (evalTopZAtY(y) - fwBotZ) * t;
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
    fwMesh.name = 'escort-mk1-bulkhead-firewall';
    fwMesh.receiveShadow = true;
    fwMesh.castShadow = true;
    group.add(fwMesh);
  }

  // Stamped Escort Mk1 Front Upper Bulkhead / Scuttle Area Panel, mirrored to RHD layout:
  //   - Adapted to Mk1 cowlCenterX=988, cowlCrownZ=706, cowlEdgeZ=678, bodyW=780 (ubHalfW=695)
  //   - Exact factory upper-scuttle depth / aperture diameters pending user measurement
  {
    const ubHalfW = 695;
    const ubSegY = 84;
    const ubSegT = 40;

    const cl01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
    const sm = (e0: number, e1: number, x: number) => {
      const tt = cl01((x - e0) / Math.max(1e-6, e1 - e0));
      return tt * tt * (3 - 2 * tt);
    };

    const evalBaseRearX = (y: number): number => {
      const ay = Math.abs(y) / ubHalfW;
      return 988 - 44 * Math.pow(ay, 2.2); // 988 centre curving rearward to 944 at A-pillars
    };
    const evalBaseRearZ = (y: number): number => {
      const ay = Math.abs(y) / ubHalfW;
      return 678 - 22 * Math.pow(ay, 1.8); // 678 centre (14 mm clear under Mk1 cowl 706) -> 656 outer
    };
    const evalBaseFrontX = (y: number): number => {
      const ay = Math.abs(y) / ubHalfW;
      return 1193 - 75 * Math.pow(ay, 1.55); // meets Mk1 firewall outer cheeks (1118)
    };
    const evalBaseFrontZ = (y: number): number => {
      const ay = Math.abs(y) / ubHalfW;
      return 572 + 72 * Math.pow(ay, 1.45); // matches Mk1 lower bulkhead top edge (572..644)
    };

    const centerSlantMm = Math.hypot(
      evalBaseFrontX(0) - evalBaseRearX(0),
      evalBaseRearZ(0) - evalBaseFrontZ(0)
    );

    // True pierced cutouts mirrored to RHD (ms = -s)
    const isUbCutout = (s: number, t: number): boolean => {
      const ms = -s;
      const my = ms * ubHalfW;
      const bowlArcMm = (t - 0.36) * centerSlantMm;
      if (Math.hypot(my / 58, bowlArcMm / 58) < 0.96) return true;
      if (Math.hypot((my + 542) / 11, ((t - 0.80) * 195) / 11) < 0.92) return true;
      if (Math.hypot((my - 55) / 11, ((t - 0.78) * 195) / 11) < 0.92) return true;
      if (Math.hypot((my + 584) / 21, ((t - 0.14) * 195) / 21) < 0.92) return true;
      if (ms > -0.52 && ms < -0.39 && t > 0.155 && t < 0.205) return true;
      if (ms > 0.42 && ms < 0.58 && t > 0.12 && t < 0.225) return true;
      return false;
    };

    const evalUbRelief = (s: number, t: number): number => {
      const as = Math.abs(s);
      let dz = 16 * sm(0.86, 0.95, t);
      dz -= 6 * sm(0.66, 0.72, t) * (1 - sm(0.86, 0.91, t));
      const wingSlope = sm(0.66, 0.96, as);
      dz += 12 * wingSlope * (1 - sm(0.0, 0.14, t));
      const troughS = 1 - sm(0.24, 0.36, as);
      const troughT = sm(0.55, 0.63, t) * (1 - sm(0.75, 0.82, t));
      dz -= 20 * troughS * troughT;
      const bowlHalfS = 0.28 + 0.05 * sm(0.22, 0.56, t);
      const bowlEdgeS = 1 - sm(bowlHalfS * 0.76, bowlHalfS, as);
      const bowlBottomT = 0.07 + 0.08 * Math.pow(Math.min(1, as / bowlHalfS), 2.2);
      const bowlEdgeT = sm(bowlBottomT, bowlBottomT + 0.08, t) * (1 - sm(0.56, 0.64, t));
      dz -= 28 * bowlEdgeS * bowlEdgeT;
      const ribS = 1 - sm(0.025, 0.065, Math.abs(as - 0.38 - (0.58 - t) * 0.18));
      const ribT = sm(0.28, 0.36, t) * (1 - sm(0.64, 0.74, t));
      dz += 10 * ribS * ribT;
      const gusS = 1 - sm(0.035, 0.07, Math.abs(as - 0.52));
      const gusT = 1 - sm(0.045, 0.085, Math.abs(t - 0.46));
      dz -= 12 * gusS * gusT;
      const padS = sm(0.32, 0.36, as) * (1 - sm(0.63, 0.68, as));
      const padT = sm(0.07, 0.11, t) * (1 - sm(0.24, 0.29, t));
      dz += 8 * padS * padT;
      const cDish = 1 - sm(0.032, 0.06, Math.hypot((as - 0.84) * 1.15, (t - 0.14) * 0.52));
      dz -= 10 * cDish;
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
        const tz = Math.pow(t, 0.85);
        const x0 = xF + (xR - xF) * t;
        const z0 = zF + (zR - zF) * tz;
        const tx = xR - xF;
        const tzz = zR - zF;
        const tLen = Math.hypot(tx, tzz) || 1;
        const nx = -tzz / tLen;
        const nz = tx / tLen;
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
    ubMesh.name = 'escort-mk1-upper-bulkhead-scuttle';
    ubMesh.receiveShadow = true;
    ubMesh.castShadow = true;
    group.add(ubMesh);
  }

  // Stamped Escort Mk1 Heater Bowl / Plenum Chamber ("Heater Bubble" — Magnum 25-16-43-1)
  // Matched directly to user's Heater Bowl photo & seated directly at the centre of the upper bulkhead (10 mm lower Mk1 cowl):
  //   - Top straight 510 mm flange (x=1,010, z=676 mm) sits directly beneath windscreen heater/air inlet louvres
  //   - 45-deg triangular flanks & semicircular bottom rim mate flush onto the central dish of escort-mk1-upper-bulkhead-scuttle
  //     (enclosing the Ø116 mm central heater-blower aperture) down to the front upper bulkhead lip (x=1,176, z=558 mm)
  //   - Deep domed forward plenum cavity projects smoothly forward/upward into the top-centre engine bay
  {
    const hbPos: number[] = [];
    const hbIdx: number[] = [];
    const cl01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
    const sm = (e0: number, e1: number, x: number) => {
      const tt = cl01((x - e0) / Math.max(1e-6, e1 - e0));
      return tt * tt * (3 - 2 * tt);
    };

    const topHalfW = 255;
    const xTop = 1010;
    const zTop = 676; // 10 mm lower Mk1 cowl datum, safely beneath exterior Mk1 scuttle (706 mm)
    const xBot = 1176;
    const zBot = 558;
    const hbSlantH = Math.hypot(xBot - xTop, zTop - zBot);

    const evalOuterHalfW = (v: number): number => {
      const flankW = topHalfW - (1 - v) * 182;
      const arcV = Math.min(1, v / 0.52);
      const arcW = 192 * Math.sqrt(Math.max(0, 1 - Math.pow(1 - arcV, 2)));
      const k = 28;
      const h = cl01(0.5 + (0.5 * (arcW - flankW)) / k);
      return arcW * (1 - h) + flankW * h - k * h * (1 - h);
    };

    const dirX = xTop - xBot;
    const dirZ = zTop - zBot;
    const dirLen = Math.hypot(dirX, dirZ) || 1;
    const normX = dirZ / dirLen;
    const normZ = -dirX / dirLen;

    const segU = 44;
    const segV = 24;
    const stride = segV + 1;
    for (let iu = 0; iu <= segU; iu++) {
      const s = -1 + (2 * iu) / segU;
      for (let iv = 0; iv <= segV; iv++) {
        const v = iv / segV;
        const outerHW = evalOuterHalfW(v);
        const y = s * outerHW;
        const ay = Math.abs(y);

        const cornerRise = 14 * Math.pow(ay / topHalfW, 1.5) * (1 - v * 0.5);
        const xBase = xBot + (xTop - xBot) * v - 14 * Math.pow(ay / topHalfW, 1.6);
        const zBase = zBot + (zTop - zBot) * v + cornerRise;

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

        const maxProj = 74 * bowlMask * domeProfile;
        const drainBoss = (1 - sm(8, 20, ay)) * (1 - sm(0.02, 0.08, Math.abs(v - 0.06))) * 9;
        const proj = maxProj + drainBoss;

        const x = xBase + normX * proj;
        const z = Math.min(680, zBase + normZ * proj);
        const pt = toScene(x, z, y);
        hbPos.push(pt.x, pt.y, pt.z);
      }
    }
    for (let iu = 0; iu < segU; iu++) {
      const sM = -1 + (2 * (iu + 0.5)) / segU;
      for (let iv = 0; iv < segV; iv++) {
        const vM = (iv + 0.5) / segV;
        const yM = sM * evalOuterHalfW(vM);
        if (Math.hypot(yM, (vM - 0.045) * hbSlantH) < 9.5) continue;
        if (Math.hypot(yM - 236, (vM - 0.93) * hbSlantH) < 5) continue;
        const a = iu * stride + iv;
        const b = a + 1;
        const c = a + stride;
        const d = c + 1;
        hbIdx.push(a, b, d, a, d, c);
      }
    }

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
    hbMesh.name = 'escort-mk1-heater-bowl-plenum';
    hbMesh.receiveShadow = true;
    hbMesh.castShadow = true;
    group.add(hbMesh);
  }

  // Stamped Escort Mk1 Inner Front Panel (matched directly to user's Mk1 front-elevation photo):
  //   - Gently crowned Mk1 top slam panel (z=568 centre dipping to 556, rising to 566 wing tabs, >= 9.6 mm below bonnet)
  //   - Completely open central radiator aperture (NO central Mk2 vertical stay bar!) flanked by
  //     deep-return inward radiator flanges with square slot + round hole pairs (upper & lower)
  //   - Asymmetric stepped side cheeks:
  //       * Photo-right (+Y, car left): large rounded-rectangle upper cutout + outer waist notch
  //       * Photo-left (-Y, car right): closed upper square recess with single hole + twin vertically stacked lower holes
  //   - Distinctive Mk1 lower front crossmember: gull-winged top lip, flat central apron plate with
  //     two vertical pairs of mounting holes, two large recessed circular holes flanking centre & outer rail dimples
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

    const xMain = 2044; // clears Mk1 exterior fascia (2120 centre / 2106 outer) & valance (2056 @ z=100) cleanly
    const slamHalfW = 695;
    const zSlamShoulder = 556;
    const zDeckBot = 198;

    // 1. Gently Crowned Mk1 Top Slam Panel + Raised Outer Wing-Mounting Tabs + Smooth Header Lip
    const evalSlamTopZ = (y: number): number => {
      const ay = Math.abs(y);
      // Smooth Mk1 bonnet nose crown (+12 mm at centre), dipping to 556 at |y|~440, rising to 566 at outer wing tabs
      const centerCrown = 12 * Math.cos(Math.min(1, ay / 430) * Math.PI * 0.5);
      const wingTabRise = 10 * sm(465, 530, ay);
      return zSlamShoulder + centerCrown + wingTabRise;
    };
    const evalSlamFrontX = (y: number): number => {
      const ay = Math.abs(y);
      // Follows Mk1 rounded nose sweep cleanly behind front fascia (2120 -> 2106)
      return 2088 - 20 * Math.pow(ay / slamHalfW, 2.0);
    };
    const evalSlamRearX = (y: number): number => {
      const ay = Math.abs(y);
      return 1986 + 24 * sm(485, 555, ay);
    };

    // 1a. Horizontal Top Slam Deck (with centre bonnet-catch opening)
    appendGrid(
      56,
      8,
      (u, v) => {
        const y = (-1 + 2 * u) * slamHalfW;
        const xR = evalSlamRearX(y);
        const xF = evalSlamFrontX(y);
        const x = xR + (xF - xR) * v;
        let z = evalSlamTopZ(y);
        // Subtle recessed step along centre bonnet latch tray
        const tray = sm(0.25, 0.38, v) * (1 - sm(0.76, 0.88, v));
        z -= 3.5 * tray * (1 - sm(450, 495, Math.abs(y)));
        return [x, z, y];
      },
      (uM, vM) => {
        const yM = (-1 + 2 * uM) * slamHalfW;
        if (Math.abs(yM) < 26 && vM > 0.38 && vM < 0.70) return true;
        return false;
      }
    );

    // 1b. Smooth Front Turned-Down Mk1 Header Lip (no Mk2 5-slot strip)
    appendGrid(52, 4, (u, v) => {
      const y = (-1 + 2 * u) * 505;
      const x = evalSlamFrontX(y) - 6 * v;
      const z = evalSlamTopZ(y) - 24 * v;
      return [x, z, y];
    });

    // 1c. Rear Downward Stiffening Flange along engine-bay edge of top slam panel
    appendGrid(36, 2, (u, v) => {
      const y = (-1 + 2 * u) * 495;
      const x = evalSlamRearX(y);
      const z = evalSlamTopZ(y) - 18 * v;
      return [x, z, y];
    });

    // 2. Asymmetric Left (+Y, photo-right) & Right (-Y, photo-left) Stepped Side Cheeks + Radiator Flanges
    const evalCheekOuterAbsY = (z: number): number => {
      // Wide upper cheek (492 mm) sweeping smoothly down diagonally (z=270..380) to narrower lower leg (422 mm)
      return 422 + 70 * sm(270, 380, z);
    };

    for (const sign of [-1, 1] as const) {
      // 2a. Main Side Cheek Web (|y| from 300 mm inner edge to evalCheekOuterAbsY(z), z = 198..556 mm)
      appendGrid(
        20,
        34,
        (u, v) => {
          const z = zDeckBot + (zSlamShoulder - zDeckBot) * v;
          const outAbsY = evalCheekOuterAbsY(z);
          const absY = 300 + (outAbsY - 300) * u;
          const y = sign * absY;
          let x = xMain;

          // Turned-back outer wing flange lip
          x -= 12 * sm(0.88, 1.0, u);
          // Bold horizontal waist crease across mid-cheek (z ~ 396 mm)
          const waistCrease = 1 - sm(0.0, 18, Math.abs(z - 396));
          x += 9 * waistCrease * sm(0.08, 0.25, u) * (1 - sm(0.82, 0.96, u));
          // Sculpted vertical recessed lower cheek pocket (z = 215..382 mm)
          const lowY = 1 - sm(0.68, 1.0, Math.abs(absY - 365) / 52);
          const lowZ = sm(218, 245, z) * (1 - sm(355, 384, z));
          x -= 10 * lowY * lowZ;

          if (sign === 1) {
            // Photo-right (+Y, car left): raised crisp rectangular surround around large upper aperture
            const frameY = 1 - sm(0.75, 1.0, Math.abs(absY - 396) / 58);
            const frameZ = 1 - sm(0.75, 1.0, Math.abs(z - 476) / 42);
            x += 8 * frameY * frameZ;
          } else {
            // Photo-left (-Y, car right): closed flat square upper recess
            const recY = 1 - sm(0.75, 1.0, Math.abs(absY - 392) / 52);
            const recZ = 1 - sm(0.75, 1.0, Math.abs(z - 482) / 40);
            x -= 9 * recY * recZ;
          }
          return [x, z, y];
        },
        (uM, vM) => {
          const zM = zDeckBot + (zSlamShoulder - zDeckBot) * vM;
          const absYM = 300 + (evalCheekOuterAbsY(zM) - 300) * uM;
          if (sign === 1) {
            // Photo-right (+Y): large rounded-rectangle upper cutout + small outer waist hole/notch
            if (absYM > 362 && absYM < 432 && zM > 450 && zM < 502) return true;
            if (Math.hypot(absYM - 474, zM - 426) < 11) return true;
          } else {
            // Photo-left (-Y): single small hole in upper recess + two vertically stacked round lower holes
            if (Math.hypot(absYM - 362, zM - 488) < 7) return true;
            if (Math.hypot(absYM - 382, zM - 282) < 11) return true;
            if (Math.hypot(absYM - 382, zM - 246) < 11) return true;
          }
          return false;
        }
      );

      // 2b. Deep Fore-Aft Side Return Web (40 mm deep, xMain -> xMain - 40) with vertical side drain holes
      appendGrid(
        5,
        28,
        (u, v) => {
          const z = zDeckBot + (542 - zDeckBot) * v;
          const x = xMain - 40 * u;
          return [x, z, sign * 300];
        },
        (uM, vM) => {
          const zM = zDeckBot + (542 - zDeckBot) * vM;
          if (uM > 0.35 && uM < 0.70) {
            for (const hz of [318, 376, 434]) {
              if (Math.abs(zM - hz) < 8) return true;
            }
          }
          return false;
        }
      );

      // 2c. Inward Vertical Radiator Mounting Flange (|y| = 266..300 mm, z = 198..542 mm)
      //     Each side has upper & lower pairs of [larger square cutout + smaller round bolt hole below]
      appendGrid(
        6,
        34,
        (u, v) => {
          const z = zDeckBot + (542 - zDeckBot) * v;
          const absY = 266 + 34 * u;
          return [xMain - 40, z, sign * absY];
        },
        (uM, vM) => {
          const zM = zDeckBot + (542 - zDeckBot) * vM;
          const absYM = 266 + 34 * uM;
          if (absYM > 272 && absYM < 292) {
            // Upper square slot (z=486..504) + round hole below (z=468)
            if (zM > 486 && zM < 504) return true;
            if (Math.hypot(absYM - 282, zM - 468) < 7.5) return true;
            // Lower square slot (z=254..272) + round hole below (z=236)
            if (zM > 254 && zM < 272) return true;
            if (Math.hypot(absYM - 282, zM - 236) < 7.5) return true;
          }
          return false;
        }
      );
    }

    // 3. Distinctive Mk1 Lower Front Crossmember (|y| <= 430 mm, z = 114..206 mm — NO 4 Mk2 flutes!)
    const xmHalfW = 430;
    const xXmFront = 2056; // >= 26 mm behind Mk1 exterior fascia (2083 @ z=150) & >= 16 mm behind valance (2056 @ z=100)
    const xXmRear = 1996;

    // 3a. Gull-Winged Top Lip Flange along top of lower crossmember (dips slightly at centre & curves down at tips)
    appendGrid(48, 5, (u, v) => {
      const y = (-1 + 2 * u) * (xmHalfW + 6);
      const ay = Math.abs(y);
      const x = xXmRear + (xXmFront + 4 - xXmRear) * v;
      // Subtle centre dip (-5 mm at y=0) and downward outer corner roll-off (|y| > 370)
      const centerDip = -5 * Math.exp(-Math.pow(ay / 48, 2));
      const tipDrop = -12 * sm(365, xmHalfW + 6, ay);
      const z = zDeckBot + 6 * sm(0.65, 1.0, v) + centerDip + tipDrop;
      return [x, z, y];
    });

    // 3b. Flat Mk1 Lower Crossmember Front Face (z = 124..198 mm) with:
    //     - Slightly proud central apron panel (|y| <= 148 mm) + two vertical pairs of small mounting holes
    //     - Two large circular towing-eye / bumper-bolt holes flanking centre (|y| = 212 mm, r = 17 mm)
    //     - Two outer bumper-bracket embossments/holes (|y| = 348 mm)
    appendGrid(
      56,
      12,
      (u, v) => {
        const y = (-1 + 2 * u) * xmHalfW;
        const ay = Math.abs(y);
        // Central plate drops 8 mm lower than outer wings (matching photo silhouette!)
        const zBot = 124 - 8 * (1 - sm(138, 156, ay));
        const z = zBot + (zDeckBot - zBot) * v;
        let x = xXmFront - 4 * (1 - v);
        // Raised central flat plate (|y| <= 148 mm)
        x += 6 * (1 - sm(140, 154, ay));
        // Subtle recessed ring boss around the two large circular apertures (|y| ~ 212, z ~ 162)
        const ringR = Math.hypot((ay - 212) / 30, (z - 162) / 26);
        x -= 5 * (1 - sm(0.62, 1.0, ringR));
        // Outer raised bumper-bracket dimple at |y| ~ 348, z ~ 174
        const outerR = Math.hypot((ay - 348) / 18, (z - 174) / 14);
        x += 6 * (1 - sm(0.45, 1.0, outerR));
        return [x, z, y];
      },
      (uM, vM) => {
        const yM = (-1 + 2 * uM) * xmHalfW;
        const ayM = Math.abs(yM);
        const zBot = 124 - 8 * (1 - sm(138, 156, ayM));
        const zM = zBot + (zDeckBot - zBot) * vM;
        // 1. Two large circular apertures flanking centre plate (|y| = 212, z = 162, r = 15 mm)
        if (Math.hypot(ayM - 212, zM - 162) < 15) return true;
        // 2. Two vertical pairs of small round holes right inside edges of central plate (|y| = 136, z = 176 & 150)
        if (Math.hypot(ayM - 136, zM - 176) < 6) return true;
        if (Math.hypot(ayM - 136, zM - 150) < 6) return true;
        // 3. Outer rail/bumper fastener hole (|y| = 348, z = 174)
        if (Math.hypot(ayM - 348, zM - 174) < 6.5) return true;
        return false;
      }
    );

    // 3c. Clean Folded Bottom Lip & Underside Return (z = 116..124 mm, tucked rearward to x = 2040 -> 1996 mm)
    appendGrid(40, 3, (u, v) => {
      const y = (-1 + 2 * u) * xmHalfW;
      const ay = Math.abs(y);
      const zBot = 124 - 8 * (1 - sm(138, 156, ay));
      const x = xXmRear + (2040 - xXmRear) * v;
      return [x, zBot, y];
    });

    // 3d. Rear Vertical Closing Web of Lower Crossmember (x = 1996 mm, z = 124..198 mm)
    appendGrid(32, 4, (u, v) => {
      const y = (-1 + 2 * u) * xmHalfW;
      const z = 124 + (zDeckBot - 124) * v;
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
    ipMesh.name = 'escort-mk1-inner-front-panel';
    ipMesh.receiveShadow = true;
    ipMesh.castShadow = true;
    group.add(ipMesh);
  }

  // Stamped Escort Mk1 Front Inner Wings / Flitch Panels — L/H (+Y) & Mirrored R/H (-Y)
  // Matched directly to user's Mk1 L/H engine-bay-side photo (with R/H as exact mirror image):
  //   - Spans flush from front bulkhead (x=1,048, heel sweep to 1,012) to inner front panel (x=2,044)
  //   - Horizontal strut-top deck with raised double-skin reinforcement plate, Ø108 strut hole & 3 stud holes
  //     centred at exact Mk1 front axle datum (x=1,400 mm, |y|=498 mm)
  //   - Outer wing-mounting rail + upturned bonnet drip channel sloping 640 mm -> 566 mm under Mk1 bonnet
  //   - Engine-bay flitch wall (|y|=345..408 mm, clear of front wheelhouse |y|=535 mm) with full-height
  //     vertical stiffening swage, rear flute, upper-front circular dimple, top bracket & lower-front hole cluster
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
      evalPt: (u: number, v: number) => [number, number, number], // [engX, engZ, engY]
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

    const xRearBase = 1048; // mates into Mk1 bulkhead outer cheek
    const xFrontBase = 2044; // mates flush onto Mk1 inner front panel side cheek (x=2,044)
    const xStrut = frontAxleX; // 1,400.0 mm exact
    const yStrutAbs = 498; // exact Mk1 strut-top lateral centreline

    // Top shoulder Z slopes smoothly down toward Mk1 nose (630 rear -> 596 @ strut -> 556 front inner panel)
    const evalShoulderZ = (x: number): number => {
      const t = cl01((x - xRearBase) / (xFrontBase - xRearBase));
      return 628 - 72 * Math.pow(t, 1.15);
    };
    // Outer wing-mounting rail Z (slightly above inner shoulder, sloping 640 -> 566 to meet wing tabs)
    const evalWingRailZ = (x: number): number => {
      const t = cl01((x - xRearBase) / (xFrontBase - xRearBase));
      return 640 - 74 * Math.pow(t, 1.12);
    };
    // Outer wing rail |Y| stays safely inside outer painted wing skin (695 rear -> 665 front)
    const evalWingRailAbsY = (x: number): number => {
      const t = cl01((x - xRearBase) / (xFrontBase - xRearBase));
      return 692 - 26 * Math.pow(t, 1.4);
    };
    // Bottom edge Z contour along front chassis rail (128 rear -> 142 mid -> gentle rise to 198 front crossmember)
    const evalBotZ = (x: number): number => {
      const t = cl01((x - xRearBase) / (xFrontBase - xRearBase));
      const rearDrop = -12 * (1 - sm(0.0, 0.14, t));
      const midStep = -8 * sm(0.55, 0.64, t) * (1 - sm(0.76, 0.86, t));
      const frontRise = 56 * sm(0.84, 1.0, t);
      return 142 + rearDrop + midStep + frontRise;
    };

    // 1. Main Engine-Bay Flitch Wall (vertical stamped web from chassis rail up to strut-top shoulder)
    //    Includes bottom-left rear heel sweep (x -> 1010) and right-front stepped cutout notch (below z=320)
    appendGrid(
      54,
      32,
      (u, v) => {
        // Longitudinal span varies with height v to match exact silhouette in photo:
        //   - Rear edge kicks back below v=0.35 (heel sweep to bulkhead corner)
        //   - Front edge has stepped protruding lower nose tab below v=0.45
        const xR = xRearBase - 38 * Math.pow(1 - sm(0.0, 0.36, v), 1.4);
        const xF = xFrontBase - 42 * sm(0.42, 0.48, v) + 42 * sm(0.48, 0.92, v) * 0.25;
        const x = xR + (xF - xR) * u;
        const zBot = evalBotZ(x);
        const zTop = evalShoulderZ(x);
        const z = zBot + (zTop - zBot) * v;

        // Lateral |Y|: sits at 344 mm on chassis rail bottom, sweeping gently outward to 406 mm at upper shoulder
        let absY = 344 + 62 * sm(0.05, 0.92, v);

        // Full-height vertical stiffening swage / channel rib ahead of strut tower (x ~ 1,685 mm)
        const swageR = 1 - sm(10, 28, Math.abs(x - 1685));
        absY -= 12 * swageR * sm(0.04, 0.14, v) * (1 - sm(0.94, 1.0, v));

        // Secondary rear vertical stiffening flute behind strut tower (x ~ 1,148 mm)
        const rearFlute = 1 - sm(12, 34, Math.abs(x - 1148));
        absY -= 10 * rearFlute * sm(0.06, 0.22, v) * (1 - sm(0.90, 0.98, v));

        // Rolled reinforcement lip of the strut-top doubler plate wrapping down onto upper flitch (x=1,245..1,555, v>0.78)
        const doublerX = sm(1235, 1260, x) * (1 - sm(1540, 1565, x));
        const doublerV = sm(0.76, 0.84, v);
        absY -= 9 * doublerX * doublerV;

        // Subtle wheelhouse dish contour below strut tower (x=1,230..1,560, mid-height)
        const dishR = Math.hypot((x - 1400) / 145, (v - 0.56) / 0.28);
        absY += 8 * (1 - sm(0.35, 1.0, dishR));

        // Circular pressed dimple/boss on upper-front web (x ~ 1,815 mm, z ~ 430 mm)
        const dimpR = Math.hypot((x - 1815) / 26, (z - 432) / 26);
        absY += 7 * (1 - sm(0.45, 1.0, dimpR));

        // Front edge slight outward turn toward inner front panel cheek (x > 1,920)
        absY += 16 * sm(1900, xFrontBase, x);

        return [x, z, sign * absY];
      },
      (uM, vM) => {
        const xR = xRearBase - 38 * Math.pow(1 - sm(0.0, 0.36, vM), 1.4);
        const xF = xFrontBase - 42 * sm(0.42, 0.48, vM) + 42 * sm(0.48, 0.92, vM) * 0.25;
        const xM = xR + (xF - xR) * uM;
        const zBot = evalBotZ(xM);
        const zTop = evalShoulderZ(xM);
        const zM = zBot + (zTop - zBot) * vM;
        // Lower-front chassis-rail / brake-pipe / steering-mount hole cluster (bottom-right of photo!)
        if (Math.hypot(xM - 1715, zM - 168) < 14) return true;
        if (Math.hypot(xM - 1756, zM - 182) < 9.5) return true;
        if (Math.hypot(xM - 1796, zM - 228) < 15.5) return true;
        if (Math.hypot(xM - 1868, zM - 196) < 14) return true;
        // Small mid-flitch & lower-mid wiring/coil mounting holes
        if (Math.hypot(xM - 1358, zM - 236) < 6) return true;
        if (Math.hypot(xM - 1425, zM - 210) < 6) return true;
        if (Math.hypot(xM - 1532, zM - 332) < 6) return true;
        return false;
      }
    );

    // 2. Horizontal Strut-Top Deck & Upper Inner Wing Shelf (|y| = 406 -> wingRailAbsY ~ 665..692 mm)
    //    Includes raised spot-welded reinforcement strut top plate + Ø108 strut hole + 3 mounting stud holes
    appendGrid(
      52,
      16,
      (u, v) => {
        const x = xRearBase + (xFrontBase - 32 - xRearBase) * u;
        const yIn = 406 + 16 * sm(1900, xFrontBase, x);
        const yOut = evalWingRailAbsY(x);
        const absY = yIn + (yOut - yIn) * v;
        const zIn = evalShoulderZ(x);
        const zOut = evalWingRailZ(x);
        let z = zIn + (zOut - zIn) * v;

        // Raised double-skin MacPherson strut top reinforcement plate (x=1,245..1,555, |y|=408..620)
        const plateX = sm(1235, 1255, x) * (1 - sm(1545, 1565, x));
        const plateY = sm(0.02, 0.08, v) * (1 - sm(0.76, 0.84, v));
        z += 6.5 * plateX * plateY;

        // Subtle continuation of the vertical stiffening swage across the top shelf (x ~ 1,685 mm)
        const swageTop = 1 - sm(10, 26, Math.abs(x - 1685));
        z -= 7 * swageTop * (1 - sm(0.80, 0.92, v));

        // Stamped bonnet-hinge / wing-stay mounting bracket boss near top-front (x ~ 1,835 mm, v ~ 0.62)
        const brkX = 1 - sm(18, 28, Math.abs(x - 1835));
        const brkV = 1 - sm(0.08, 0.16, Math.abs(v - 0.64));
        z += 12 * brkX * brkV;

        return [x, z, sign * absY];
      },
      (uM, vM) => {
        const xM = xRearBase + (xFrontBase - 32 - xRearBase) * uM;
        const yIn = 406 + 16 * sm(1900, xFrontBase, xM);
        const yOut = evalWingRailAbsY(xM);
        const absYM = yIn + (yOut - yIn) * vM;
        // Large circular MacPherson strut-top centre aperture (Ø108 mm -> r = 54 mm @ x=1,400, |y|=498)
        if (Math.hypot(xM - xStrut, absYM - yStrutAbs) < 54) return true;
        // 3 MacPherson strut-top stud mounting holes (120 deg pattern on Ø146 mm PCD -> r = 73 mm)
        for (const angDeg of [90, 210, 330]) {
          const rad = (angDeg * Math.PI) / 180;
          const hx = xStrut + Math.cos(rad) * 73;
          const hy = yStrutAbs + Math.sin(rad) * 73;
          if (Math.hypot(xM - hx, absYM - hy) < 7.5) return true;
        }
        return false;
      }
    );

    // 3. Upturned Outer Wing-Mounting Flange & Bonnet Drip-Channel Rail along top edge
    appendGrid(42, 4, (u, v) => {
      const x = xRearBase + (xFrontBase - 40 - xRearBase) * u;
      const yOut = evalWingRailAbsY(x);
      const zOut = evalWingRailZ(x);
      // L-shaped upturned bonnet drip channel (+14 mm vertical lip, then 16 mm outward wing flange)
      const lipZ = zOut + 14 * Math.min(1, v * 2);
      const lipY = yOut + 16 * Math.max(0, v * 2 - 1);
      return [x, lipZ, sign * lipY];
    });

    // 4. Lower Chassis-Rail Mounting Flange Lip along bottom edge (inward 22 mm weld flange)
    appendGrid(36, 2, (u, v) => {
      const x = xRearBase - 18 + (xFrontBase - 24 - (xRearBase - 18)) * u;
      const zBot = evalBotZ(x);
      const absY = 344 - 22 * v;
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
    iwMesh.name = `escort-mk1-front-inner-wing-${sign === 1 ? 'left' : 'right'}`;
    iwMesh.receiveShadow = true;
    iwMesh.castShadow = true;
    group.add(iwMesh);
  }

  // Stamped Escort Mk1 Front Inner Wing Mounting Rails — L/H (+Y) & Mirrored R/H (-Y)
  // Matched directly to user's front inner wing mounting rail photo:
  //   - Full-length stepped Z-channel bonnet drip gutter & outer front-wing weld rail (x = 1,016..2,048 mm, 1,032 mm long)
  //   - Bridges flush from rear A-post / upper bulkhead corner (twisted upturned triangular cowl tab at x=1,016..1,050)
  //     along top outboard flange of Mk1 inner wing forward to chamfered front nose tab landing on Mk1 slam panel ear (x=2,048)
  //   - Includes the vertical relief notch ~30% forward of the rear A-post end (x ~ 1,320 mm),
  //     deeper forward outer stiffening flange with twin contour joggles, and 7 outer-wing mounting holes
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

    const xRear = 1016; // rear A-post / upper bulkhead corner tab
    const xFront = 2048; // front nose tab landing onto Mk1 slam panel outer wing ear
    const xNotch = 1320; // vertical relief notch ~30% forward of rear A-post end

    const evalRailZ = (x: number): number => {
      const tIw = cl01((x - 1048) / (2044 - 1048));
      // Sits cleanly over Mk1 inner wing top rail (640 -> 566) while staying strictly below Mk1 outer wing top (674 -> 580)
      const iwZ = 640 - 74 * Math.pow(tIw, 1.12) + 12 * (1 - 0.85 * tIw);
      const rearLift = 4 * (1 - sm(xRear, 1064, x));
      return iwZ + rearLift;
    };
    const evalRailAbsY = (x: number): number => {
      const tIw = cl01((x - 1048) / (2044 - 1048));
      return 692 - 26 * Math.pow(tIw, 1.4);
    };

    appendGrid(
      88,
      10,
      (u, v) => {
        const x = xRear + (xFront - xRear) * u;
        const z0 = evalRailZ(x);
        const y0 = evalRailAbsY(x);

        const noseTaper = sm(xFront - 30, xFront, x);
        const isFwdOfNotch = sm(xNotch - 6, xNotch + 10, x);
        const fwdBulge = 7 * sm(1560, 1650, x) * (1 - 0.55 * noseTaper);
        const joggle1 = 3.5 * Math.exp(-Math.pow((x - 1700) / 24, 2));
        const joggle2 = 3.5 * Math.exp(-Math.pow((x - 1895) / 26, 2));
        const outerDropH = 12 + 8 * isFwdOfNotch + fwdBulge + joggle1 + joggle2;
        const cowlTab = 1 - sm(xRear, xRear + 34, x);

        let dY = 0;
        let dZ = 0;
        if (v <= 0.2) {
          const s = v / 0.2;
          dY = -4;
          dZ = -15 * (1 - s);
        } else if (v <= 0.4) {
          const s = (v - 0.2) / 0.2;
          dY = -4 + 16 * s;
          dZ = 0;
        } else if (v <= 0.6) {
          const s = (v - 0.4) / 0.2;
          dY = 12 + 3 * s;
          dZ = (9 - 3 * noseTaper) * s;
        } else if (v <= 0.8) {
          const s = (v - 0.6) / 0.2;
          const landW = (23 - 4 * (1 - isFwdOfNotch)) * (1 - 0.35 * noseTaper);
          dY = 15 + landW * s;
          dZ = (9 - 3 * noseTaper) + 10 * cowlTab * s;
        } else {
          const s = (v - 0.8) / 0.2;
          const landW = (23 - 4 * (1 - isFwdOfNotch)) * (1 - 0.35 * noseTaper);
          dY = 15 + landW + 2 * s;
          dZ = (9 - 3 * noseTaper) + 10 * cowlTab - outerDropH * s * (1 - 0.85 * cowlTab);
        }

        const xFinal = x - (v > 0.6 ? 14 * noseTaper * ((v - 0.6) / 0.4) : 0);
        return [xFinal, z0 + dZ, sign * (y0 + dY)];
      },
      (uM, vM) => {
        const xM = xRear + (xFront - xRear) * uM;
        if (Math.abs(xM - xNotch) < 7 && vM > 0.66) return true;
        if (vM > 0.64 && vM < 0.77) {
          for (const hx of [1100, 1235, 1410, 1560, 1715, 1865, 1995]) {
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
    wrMesh.name = `escort-mk1-wing-mounting-rail-${sign === 1 ? 'left' : 'right'}`;
    wrMesh.receiveShadow = true;
    wrMesh.castShadow = true;
    group.add(wrMesh);
  }

  // Stamped Escort Mk1 Front Chassis Legs — L/H (+Y) & Mirrored R/H (-Y)
  // Matched directly to user's front chassis leg photo & Ford Section 44-9 datums:
  //   - Engine-facing INBOARD side (|y| = 307.7 mm exact Ford Sec 44-9) = CLOSED continuous vertical web (top photo: LH)
  //   - Inner-wing-facing OUTBOARD side (|y| = 355.7 mm, 48 mm box, CL = 331.7 mm) = OPEN U-channel along engine bay
  //     welding directly onto the front inner wing flitch, closed by rear trapezoidal toeboard knee gusset & boxed front nose (bottom photo: RH)
  //   - Exact vertical profile (photo rests upside-down on flat top edge):
  //     rear floorpan tail (z=0..42) -> diagonal toeboard kick-up -> straight engine-bay beam (zBot=53.35 mm Datum O-O, zTop=142 mm flush under inner wing) -> tapered boxed nose landing into Mk1 inner front panel
  //   - Twin welded engine crossmember captive-nut cages + square nuts seated inside bottom wall (zBot) at |y|=327.2 mm (654.4 mm bolt CL), x = 1,408.8 ± 48 mm, straddling central access hole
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

    const xRear = 760; // rear floorpan tail under cabin floor (Bracket a = 792.8 mm)
    const xFront = 2044; // front nose landing flush into Mk1 inner front panel lower crossmember
    const xCrossmember = frontAxleX + 8.8; // 1,408.8 mm exact Ford Sec 44-9 crossmember datum O
    const yInboard = 307.7; // exact Ford Sec 44-9 engine-facing closed web (615.4 mm clear inner span)
    const yOutboard = 355.7; // inner-wing-facing open channel face (48 mm box, CL = 331.7 mm)
    const yBoltCL = 327.2; // exact Ford Sec 44-9 crossmember bolt CL (654.4 mm centre-to-centre)

    // True upright vertical profile (note: photo rests upside-down on its dead-straight top edge!):
    //   - Rear tail: zBot = 0.0 mm (floor underside), zTop = 42.0 mm (flush under cabin floorpan)
    //   - Diagonal toeboard kick-up (x = 945..1,150): rises smoothly into engine bay
    //   - Straight engine-bay beam (x = 1,150..1,780): zBot = 53.35 mm (exact Ford Datum O-O), zTop = 142.0 mm (flush under inner wing!)
    //   - Tapered boxed nose (x = 1,780..2,044): underside sweeps up to 94 mm, top stays clean/flat rising gently to 152 mm
    const evalRailZ = (x: number): { zBot: number; zTop: number } => {
      const kick = sm(945, 1150, x);
      const noseRise = sm(1780, xFront, x);
      const zBot = 0 + 53.35 * kick + 40.65 * noseRise;
      const zTop = 42 + 100 * kick + 10 * noseRise;
      return { zBot, zTop };
    };

    // Side-wall cutout pattern matching top (engine-facing) & bottom (inner-wing-facing) photo views
    const isSideHole = (x: number, z: number, zBot: number, zTop: number, isOutboard: boolean): boolean => {
      const h = Math.max(1e-3, zTop - zBot);
      // 1. Rear tail circular alignment hole (x = 890 mm, visible on both rails)
      if (Math.hypot(x - 890, z - (zBot + h * 0.54)) < 11.5) return true;
      // 2. Central engine crossmember station large circular hole (x = 1,408.8 mm, between the 2 captive nuts)
      if (!isOutboard && Math.hypot(x - xCrossmember, z - (zBot + h * 0.34)) < 14) return true;
      // 3. Twin small staggered diagonal holes ahead of crossmember on engine-facing web (top photo)
      if (!isOutboard) {
        if (Math.hypot(x - 1570, z - (zBot + h * 0.34)) < 5) return true;
        if (Math.hypot(x - 1592, z - (zBot + h * 0.58)) < 5) return true;
      }
      // 4. Front boxed nose hole cluster: upper-rear small hole, large central alignment hole, front bumper-iron hole
      if (Math.hypot(x - 1855, z - (zBot + h * 0.28)) < 6) return true;
      if (Math.hypot(x - 1916, z - (zBot + h * 0.50)) < 13) return true;
      if (Math.hypot(x - 2002, z - (zBot + h * 0.66)) < 6.5) return true;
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

    // 2. Top Wall (zTop) + Upturned Outboard Spot-Weld Flange (mates flush against front inner wing flitch)
    appendGrid(70, 5, (u, v) => {
      const x = xRear + (xFront - xRear) * u;
      const { zTop } = evalRailZ(x);
      const absY = yInboard + (yOutboard - yInboard) * v;
      return [x, zTop, sign * absY];
    });
    // Upturned vertical spot-weld lip along outboard top edge (x = 1,105..1,825 mm, inner-wing weld seam)
    appendGrid(38, 2, (u, v) => {
      const x = 1105 + (1825 - 1105) * u;
      const { zTop } = evalRailZ(x);
      return [x, zTop + 14 * v, sign * yOutboard];
    });

    // 3. Bottom Wall (zBot = 53.35 mm Datum O-O) with TWO Ø14 mm Crossmember Bolt Clearance Holes
    //    directly beneath the two welded captive nuts (x = 1,408.8 ± 48 mm, |y| = 327.2 mm)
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
    // Downturned bottom outboard weld flange lip along engine bay (keeps >= 0 above floor datum)
    appendGrid(38, 2, (u, v) => {
      const x = 1140 + (1825 - 1140) * u;
      const { zBot } = evalRailZ(x);
      return [x, zBot - 11 * v, sign * yOutboard];
    });
    // Rear floorpan tail horizontal outboard weld flange (x = 760..955 mm, top-left shelf in photo)
    appendGrid(14, 2, (u, v) => {
      const x = xRear + (955 - xRear) * u;
      const { zBot } = evalRailZ(x);
      return [x, zBot, sign * (yOutboard + 16 * v)];
    });

    // 4. OUTBOARD (Inner-Wing-Facing) Welded Closing Plates (|y| = 355.7 mm, bottom photo: RH rail):
    //    4a. Rear tail & trapezoidal toeboard knee closing plate (x = 760..1,195 mm)
    //        Diagonal forward trim extends farther forward along car-bottom (photo-top) than car-top (photo-bottom)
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

    //    4b. Front boxed nose welded closing plate (x = 1,815..2,044 mm, right end of bottom photo)
    appendGrid(
      18,
      8,
      (u, v) => {
        const x = 1815 + (xFront - 1815) * u;
        const { zBot, zTop } = evalRailZ(x);
        const z = zBot + (zTop - zBot) * v;
        return [x, z, sign * yOutboard];
      },
      (uM, vM) => {
        const xM = 1815 + (xFront - 1815) * uM;
        const { zBot, zTop } = evalRailZ(xM);
        const zM = zBot + (zTop - zBot) * vM;
        return isSideHole(xM, zM, zBot, zTop, true);
      }
    );

    //    4c. Internal Engine Crossmember Reinforcement Strap + TWO Welded Captive-Nut Cages & Square Nuts
    //        Visible inside open mid-channel on bottom wall (zBot = 53.35 mm) at x = 1,408.8 ± 48 mm, |y| = 327.2 mm
    const zBaseXmem = evalRailZ(xCrossmember).zBot;
    // Internal stiffening plate along bottom wall spanning both captive nuts
    appendBox(xCrossmember - 84, xCrossmember + 84, zBaseXmem + 0.5, zBaseXmem + 3.0, yInboard + 3, yOutboard - 3);
    for (const dxNut of [-48, 48]) {
      const nx = xCrossmember + dxNut;
      // Welded steel U-retaining cage brackets (fore/aft walls + top retainer strap)
      appendBox(nx - 14, nx - 10.5, zBaseXmem + 3.0, zBaseXmem + 16.5, yBoltCL - 13, yBoltCL + 13);
      appendBox(nx + 10.5, nx + 14, zBaseXmem + 3.0, zBaseXmem + 16.5, yBoltCL - 13, yBoltCL + 13);
      appendBox(nx - 14, nx + 14, zBaseXmem + 14.5, zBaseXmem + 17.0, yBoltCL - 13, yBoltCL + 13);
      // Square heavy captive nut seated inside cage directly concentric with bottom bolt hole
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
    clMesh.name = `escort-mk1-front-chassis-leg-${sign === 1 ? 'left' : 'right'}`;
    clMesh.receiveShadow = true;
    clMesh.castShadow = true;
    group.add(clMesh);
  }

  // Stamped Escort Mk1 Rear Chassis Rails — L/H (+Y) & Mirrored R/H (-Y) (Magnum 25-16-81-5/6)
  // Matched directly to user's rear chassis rail photo & shared Mk1/Mk2 rear underbody datums:
  //   - Open-top hat-section U-channel (48 mm box + twin 14 mm top weld flanges)
  //   - Forward cabin-floor leg (x = -280..-540 mm, z = 0..44 mm, |y| = 514.8 mm) w/ 2 floor holes & front spring-hanger tube (x = -509.25 mm)
  //   - Smooth over-axle arch peaking over x = -1,000 mm (z = 232..284 mm) sweeping inward to |y| = 431.0 mm
  //   - Rear sloping leg descending through rear leaf-spring shackle hanging tube (x = -1,664.20 mm, z = 154.85 mm, |y| = 431.0 mm)
  const mk1RearRailEndX = -1748; // cleanly inside Mk1 rear lower valance (-1,781 mm)
  const evalMk1RearRailCenterY = (x: number): number => {
    const tt = Math.max(0, Math.min(1, (-555 - x) / (-555 - -1060)));
    const s = tt * tt * (3 - 2 * tt);
    return 514.8 * (1 - s) + 431.0 * s;
  };
  const evalMk1RearRailZ = (x: number): { zBot: number; zTop: number } => {
    const cl01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
    const sm = (e0: number, e1: number, xv: number) => {
      const tt = cl01((xv - e0) / Math.max(1e-6, e1 - e0));
      return tt * tt * (3 - 2 * tt);
    };
    const rise = sm(460, 890, -x);
    const fall = sm(1095, 1664.2, -x);
    const tailDrop = 4 * sm(1664.2, -mk1RearRailEndX, -x);
    const zBot = 232 * rise - 96 * fall - tailDrop;
    const h = 44 + 8 * rise + 4 * fall;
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

    const appendTransverseTube = (
      cx: number,
      cz: number,
      yCenterAbs: number,
      halfLenY: number,
      rOuter: number,
      rInner: number,
      segAng = 22
    ) => {
      appendGrid(segAng, 2, (u, v) => {
        const a = u * Math.PI * 2;
        const absY = yCenterAbs + (-1 + 2 * v) * halfLenY;
        return [cx + Math.cos(a) * rOuter, cz + Math.sin(a) * rOuter, sign * absY];
      });
      appendGrid(segAng, 2, (u, v) => {
        const a = u * Math.PI * 2;
        const absY = yCenterAbs + (-1 + 2 * v) * halfLenY;
        return [cx + Math.cos(a) * rInner, cz + Math.sin(a) * rInner, sign * absY];
      });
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
    const xRear = mk1RearRailEndX;
    const halfBoxW = 24;
    const flangeW = 14;

    appendGrid(
      96,
      10,
      (u, v) => {
        const x = xFront + (xRear - xFront) * u;
        const yC = evalMk1RearRailCenterY(x);
        const { zBot, zTop } = evalMk1RearRailZ(x);
        const flg = flangeW + 3 * (1 - sm(-480, -340, x));

        let dY = 0;
        let z = zTop;
        if (v <= 0.2) {
          const s = v / 0.2;
          dY = -(halfBoxW + flg) + flg * s;
          z = zTop;
        } else if (v <= 0.4) {
          const s = (v - 0.2) / 0.2;
          dY = -halfBoxW;
          z = zTop - (zTop - zBot) * s;
        } else if (v <= 0.6) {
          const s = (v - 0.4) / 0.2;
          dY = -halfBoxW + 2 * halfBoxW * s;
          z = zBot;
        } else if (v <= 0.8) {
          const s = (v - 0.6) / 0.2;
          dY = halfBoxW;
          z = zBot + (zTop - zBot) * s;
        } else {
          const s = (v - 0.8) / 0.2;
          dY = halfBoxW + flg * s;
          z = zTop;
        }
        return [x, z, sign * (yC + dY)];
      },
      (uM, vM) => {
        const xM = xFront + (xRear - xFront) * uM;
        if (vM > 0.44 && vM < 0.56 && (Math.abs(xM - -308) < 8 || Math.abs(xM - -402) < 6)) return true;
        if ((vM > 0.24 && vM < 0.38) || (vM > 0.62 && vM < 0.76)) {
          if (Math.abs(xM - -509.25) < 11) return true;
          if (Math.abs(xM - -1664.2) < 14) return true;
        }
        return false;
      }
    );

    const zFrontTube = evalMk1RearRailZ(-509.25);
    appendTransverseTube(-509.25, zFrontTube.zBot + 22, evalMk1RearRailCenterY(-509.25), 31, 14, 8.5, 20);
    appendTransverseTube(-1664.2, 154.85, 431.0, 34, 17, 11, 24);

    appendGrid(16, 4, (u, v) => {
      const x = -1585 + (-1718 - -1585) * u;
      const yC = 431.0;
      const { zBot, zTop } = evalMk1RearRailZ(x);
      const z = zBot + 3 + (zTop - zBot - 10) * Math.min(1, Math.abs(v - 0.5) * 2.2);
      const dY = (-1 + 2 * v) * (halfBoxW - 3);
      return [x, z, sign * (yC + dY)];
    });

    const zEnd = evalMk1RearRailZ(xRear);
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
    rrMesh.name = `escort-mk1-rear-chassis-rail-${sign === 1 ? 'left' : 'right'}`;
    rrMesh.receiveShadow = true;
    rrMesh.castShadow = true;
    group.add(rrMesh);
  }

  // Front-to-Mid Standard Mk1 Bodyshell Structure (Magnum Vol. 1 & Ford Sec 44-9):
  //   Under-wing strut supports (25-16-45-0), splash shields (25-16-39-1/2), A-post door jambs & inner screen pillars
  //   (25-16-40-1..8), full boxed 2-door sills & closing panels (25-16-00-1/2, 25-16-06-1/2, 25-16-76-5/6),
  //   S-curved centre chassis rails + Sec 44-9 spring hangers (25-16-81-1R/2R, 25-16-81-20), & OEM front seat mounts (25-16-76-0)
  buildEscortFrontToMidShellPanels({
    variant: 'mk1',
    group,
    toScene,
    sampleSideSkinY,
    trackGeo,
    trackMat,
    frontAxleX,
    yStrutAbs: 498.0,
    zPanFloor: 583.5,
    strutHoleR: 54.0,
    strutStudPcdR: 73.0,
    floorOuterY: mk1OuterY,
    beltZ: 670,
    aPillarTop: { xFront: 588, xRear: 540, yOut: 536, z: 1192 },
    bPostX: -112,
    includeStdSeatCrossmembers: showStaticInteriorProps || showStdTunnel,
  });

  // Mid-to-Rear Standard Mk1 Upper Cabin & Boot Structure (Magnum Vol. 1):
  //   Inner rear quarters + B/C-pillar inner frames & cant rail (25-16-51-7/8),
  //   front/mid/rear roof braces (25-16-80-3/4), boot hinge support panels (25-16-88-15/16),
  //   and rear corner infill + inner tail-lamp & boot-floor gusset brackets (25-16-51-20, 25-16-88-11)
  buildEscortMidToRearShellPanels({
    variant: 'mk1',
    group,
    toScene,
    sampleSideSkinY,
    trackGeo,
    trackMat,
    beltZ: 670,
    floorOuterY: mk1OuterY,
    bPostX: -112,
    bPillarTopX: { xFront: -86, xRear: -140 },
    aPillarTop: { xFront: 588, xRear: 540, yOut: 536, z: 1192 },
    cPillar: {
      xTopFront: -263,
      xTopRear: -473,
      xBeltFront: -989,
      xBeltRear: -1254,
      yTopOut: 536,
      zTop: 1188,
    },
    roof: {
      xFront: 580,
      xRear: -475,
      yCantMax: 552,
      zCrownFront: 1208,
      zCrownMid: 1226,
      zCrownRear: 1207,
      zEdgeFront: 1194,
      zEdgeMid: 1200,
      zEdgeRear: 1187,
    },
    bootDeck: {
      xFront: -1254,
      xRear: -1840,
      zFrontEdge: 672,
      zRearEdge: 602,
      yGap: 658,
    },
    rearRailEndX: -1748,
    rearBackPanelInnerX: -1775,
    rearBackPanelMaxY: 720,
    rearAxleX: -1000,
    rearAxleZ: 165,
  });

  // Phase 1 Front-End Rally Preparation Reinforcements (Ford Escort Rally Preparation Manual):
  //   Type 49 H/D strut kit (1421044/45, 1421040/41, 1421038/39), exact 16 swg bulkhead-to-chassis gussets (p.6),
  //   Works tubular strut brace (905 0562, pp.13-14), strengthened radiator saddle & top fillets (p.14),
  //   double-width ARB rail reinforcement plates & crush sleeves (905 1304, p.32), & 16 swg chassis skids (p.96)
  buildEscortFrontRallyReinforcements({
    variant: 'mk1',
    group,
    toScene,
    trackGeo,
    trackMat,
    frontAxleX,
    yStrutAbs: 498.0,
    zPanFloor: 583.5,
    strutHoleR: 54.0,
    strutStudPcdR: 73.0,
    floorOuterY: mk1OuterY,
    radFlangeX: 2020,
    radTopZ: 548,
    radBotZ: 198,
  });

  // Phase 2 Mid-Body, Roof, Sill & Cabin Rally Preparation Reinforcements (Boreham Manual Ch.1, Ch.2, Ch.12):
  //   Inside roof cant-rail 'L'-strips & C-pillar vent blanks (§1.3 p.9), A-pillar screen-base/top kink doublers (§1.2 p.8),
  //   navigator's structural footrest tube (§1.4 pp.9-10), rollcage floor spreader & 14-pt shell-tie plates (§2.3-2.4 pp.18-20),
  //   through-sill Bilstein/VW jacking blades (§12.3 pp.134-135), & longitudinal floor rail stitch-weld/seat crossmember ties (§1.1 p.7)
  buildEscortMidCabinRallyReinforcements({
    variant: 'mk1',
    group,
    toScene,
    sampleSideSkinY,
    trackGeo,
    trackMat,
    beltZ: 670,
    floorOuterY: mk1OuterY,
    bPostX: -112,
    bPillarTopX: { xFront: -86, xRear: -140 },
    aPillarTop: { xFront: 588, xRear: 540, yOut: 536, z: 1192 },
    cPillar: {
      xTopFront: -263,
      xTopRear: -473,
      xBeltFront: -989,
      xBeltRear: -1254,
      yTopOut: 536,
      zTop: 1188,
    },
    roof: {
      xFront: 580,
      xRear: -475,
      yCantMax: 552,
      zCrownFront: 1208,
      zCrownMid: 1226,
      zCrownRear: 1207,
      zEdgeFront: 1194,
      zEdgeMid: 1200,
      zEdgeRear: 1187,
    },
  });

  // Phase 3 Rear-End Boreham Rally Preparation Reinforcements (Boreham Manual Ch.2, Ch.5, Ch.10):
  //   4-link cockpit inside covers & double-skinned floor brackets (§5.11 pp.43–45), rear rollcage-to-turret 'L'-bracket
  //   & triangulation plate (§2.4 p.20), Works slipper-spring rear roller boxes & front hanger gussets (§5.9 pp.39–40),
  //   Panhard body drop-tower gussets & boot-floor 1/8" spreader (§5.13 pp.47–48), welded rear silencer hanger brackets
  //   & rear-axle line stone shields (§10.3–10.5 pp.96–98), and Ford Export / Gr.1–4 rear valance skid plate (144 4450)
  buildEscortRearRallyReinforcements({
    variant: 'mk1',
    group,
    toScene,
    sampleSideSkinY,
    evalRearRailCenterY: evalMk1RearRailCenterY,
    evalRearRailZ: evalMk1RearRailZ,
    evalRearValanceInnerX: (absY, z) => {
      const u = Math.min(1, absY / Math.max(1, tailHalfW));
      const xCenter = rearTailX + 4;
      const xOuter = xCenter + (tailCornerX - xCenter) * u * u;
      const lowSweep = z < 265 ? 36 * Math.pow((265 - z) / 77, 1.35) : 0;
      return xOuter + 14 + lowSweep;
    },
    trackGeo,
    trackMat,
    rearRailEndX: mk1RearRailEndX,
    valanceLipZ: 188,
    floorTopZ: 41,
    zShelf: 646,
    bodyHalfW: bodyW,
  });

  // Stamped Escort Mk1 Boot Floor (Magnum 25-16-88-0)
  // Matched directly to user's bare-steel Boot Floor photo & seated flush on top of Mk1 Rear Chassis Rails (zTop + 2 mm)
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

    const xFront = -650;
    const xRear = mk1RearRailEndX; // -1,748 mm flush with Mk1 rear chassis rails & inside Mk1 rear valance

    const evalBootHalfW = (x: number): number => {
      const frontCorner = 18 * (1 - sm(650, 740, -x));
      const rearWingFlare = 108 * sm(1405, 1465, -x);
      const rearChamfer = -36 * sm(1698, -xRear, -x);
      return 518 + frontCorner + rearWingFlare + rearChamfer;
    };

    const evalBootRailZ = (x: number): number => {
      const railTop = evalMk1RearRailZ(x).zTop + 2;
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

        const diffDome = (1 - sm(665, 885, -x)) * Math.exp(-Math.pow(ay / 128, 2));
        z += 42 * diffDome;
        const axleRelief = sm(680, 745, -x) * (1 - sm(820, 885, -x)) * sm(165, 225, ay) * (1 - sm(380, 440, ay));
        z -= 12 * axleRelief;

        const xPanFront = y < -45 ? -1220 : -1145;
        const panFrontMask = sm(-xPanFront - 18, -xPanFront + 18, -x);
        const panRearMask = 1 - sm(1690, 1718, -x);
        const panHalfW = 380 - 58 * sm(1525, 1605, -x);
        const panLatMask = 1 - sm(panHalfW - 22, panHalfW + 14, ay);
        const panMask = panFrontMask * panRearMask * panLatMask;
        z -= 18 * panMask;

        const fluteSpanX = sm(-xPanFront + 24, -xPanFront + 54, -x) * (1 - sm(1600, 1640, -x));
        let fluteBump = 0;
        for (const fy of [-248, -124, 0, 124, 248]) {
          const fEnd = Math.abs(fy) > 200 ? 1 - sm(1515, 1555, -x) : 1;
          fluteBump = Math.max(fluteBump, (1 - sm(8, 22, Math.abs(y - fy))) * fEnd);
        }
        const xCrossRib = (1 - sm(9, 24, Math.abs(x - -1435))) * (1 - sm(265, 298, ay));
        z += 7.5 * Math.max(fluteBump * fluteSpanX, xCrossRib) * panMask;

        for (const by of [-185, 185]) {
          const rB = Math.hypot(x - -1650, y - by);
          const bungRing = Math.exp(-Math.pow((rB - 38) / 8, 2));
          const bungDish = 1 - sm(26, 36, rB);
          z += (4 * bungRing - 5.5 * bungDish) * panMask;
        }
        for (const dy of [-292, 292]) {
          const rD = Math.hypot(x - -1590, y - dy);
          z += 3.5 * (1 - sm(6, 14, rD)) * panMask;
        }

        for (const ix of [-780, -1105, -1350, -1525, -1650]) {
          const sq = (1 - sm(12, 22, Math.abs(x - ix))) * (1 - sm(12, 22, Math.abs(ay - 465)));
          z -= 4.5 * sq;
        }

        const wingDrop = sm(518, 554, ay) * sm(1415, 1475, -x);
        z -= 14 * wingDrop;

        const edgeRim = sm(0.95, 1.0, ay / Math.max(1, maxY));
        z -= 8 * edgeRim;

        return [x, z, y];
      },
      (uM, vM) => {
        const xM = xFront + (xRear - xFront) * uM;
        const maxYM = evalBootHalfW(xM);
        const yM = (-1 + 2 * vM) * maxYM;
        const ayM = Math.abs(yM);
        if (xM < -945 && xM > -1075 && ayM > 325 && ayM < 425) return true;
        if (Math.hypot(xM - -1090, yM) < 9) return true;
        if (Math.hypot(xM - -1585, ayM - 586) < 12) return true;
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
    bfMesh.name = 'escort-mk1-boot-floor';
    bfMesh.receiveShadow = true;
    bfMesh.castShadow = true;
    group.add(bfMesh);
  }

  // Fabricated Group 4 / Rally Custom Rear Wheel Tubs — L/H (+Y) & Mirrored R/H (-Y)
  // Engineered to replace standard narrow Mk1 road tubs for race/rally builds & tie directly into
  // the rear shock absorber / coilover turrets (Works Ø120 mm Round & Square Box turrets)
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

    const tubR = 364; // concentric with rearAxleX = -1,000, wheelZ = 175 -> crown z = 539 mm
    const yInboard = 472;
    const yOuter = bodyW - 24; // 761 mm — seals cleanly inside Mk1 steel rear quarter across all arch options
    const xTurret = rearAxleX - 24; // -1,024 mm exact match to rear shock/coilover turrets
    const yTurretCrown = 514;
    const aStart = -0.08;
    const aEnd = Math.PI + 0.04;

    const evalTubFloorZ = (x: number): number => {
      const railZ = evalMk1RearRailZ(x).zTop + 2;
      const endDrop = 1 - sm(680, 790, -x);
      return Math.max(135, railZ - 55 * endDrop);
    };

    appendGrid(
      54,
      18,
      (u, v) => {
        const a = aStart + (aEnd - aStart) * u;
        const absY = yInboard + (yOuter - yInboard) * v;
        const rib1 = 1 - sm(8, 20, Math.abs(absY - (yInboard + 84)));
        const rib2 = 1 - sm(8, 20, Math.abs(absY - (yOuter - 68)));
        const rSwage = 5 * Math.max(rib1, rib2) * sm(0.08, 0.16, u) * (1 - sm(0.84, 0.92, u));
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
        if (Math.sin(aM) > 0.7 && Math.hypot(xM - xTurret, absYM - yTurretCrown) < 62) return true;
        return false;
      }
    );

    appendGrid(
      44,
      14,
      (u, v) => {
        const a = aStart + (aEnd - aStart) * u;
        const x = rearAxleX + Math.cos(a) * tubR;
        const zBot = evalTubFloorZ(x);
        const zTop = Math.max(zBot + 4, wheelZ + Math.sin(a) * tubR);
        const z = zBot + (zTop - zBot) * v;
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
        if (Math.abs(xM - xTurret) < 58 && zM > zTop - 44) return true;
        return false;
      }
    );

    const zCrown = wheelZ + tubR;
    const collarR = 64;
    const tiltRad = (6 * Math.PI) / 180;
    appendGrid(28, 4, (u, v) => {
      const ang = u * Math.PI * 2;
      const h = -12 + 54 * v;
      const x = xTurret + Math.cos(ang) * collarR;
      const absY = yTurretCrown - h * Math.sin(tiltRad) + Math.sin(ang) * collarR;
      const z = zCrown + h * Math.cos(tiltRad);
      return [x, z, sign * Math.max(yInboard - 4, absY)];
    });
    appendGrid(28, 2, (u, v) => {
      const ang = u * Math.PI * 2;
      const r = collarR + 18 * v;
      const x = xTurret + Math.cos(ang) * r;
      const absY = Math.max(yInboard, Math.min(yOuter - 6, yTurretCrown + Math.sin(ang) * r));
      const dx = x - rearAxleX;
      const z = wheelZ + Math.sqrt(Math.max(100, tubR * tubR - dx * dx)) + 2;
      return [x, z, sign * absY];
    });
    for (const dir of [-1, 1] as const) {
      appendGrid(8, 4, (u, v) => {
        const x = xTurret + dir * (collarR + 72 * u);
        const dx = x - rearAxleX;
        const zDrum = wheelZ + Math.sqrt(Math.max(100, tubR * tubR - dx * dx));
        const zTop = zDrum + 40 * (1 - u);
        const z = zDrum + (zTop - zDrum) * v;
        return [x, z, sign * yTurretCrown];
      });
    }

    appendGrid(36, 2, (u, v) => {
      const a = aStart + (aEnd - aStart) * u;
      const x = rearAxleX + Math.cos(a) * tubR;
      const zBot = evalTubFloorZ(x);
      return [x, zBot, sign * (yInboard - 22 * v)];
    });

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
    wtMesh.name = `escort-mk1-rear-wheel-tub-${sign === 1 ? 'left' : 'right'}`;
    wtMesh.receiveShadow = true;
    wtMesh.castShadow = true;
    group.add(wtMesh);
  }

  const dashGeo = trackGeo(new THREE.BoxGeometry(190, 56, (bodyW - 115) * 2));
  const dash = new THREE.Mesh(dashGeo, matWheelWell);
  dash.name = 'escort-mk1-dash-top-pad';
  dash.position.copy(toScene(cowlEdgeX - 110, 660, 0));
  group.add(dash);

  // Fabricated Group 4 / Rally Rear Fireproof Bulkhead & Parcel Shelf (Ford Rally Prep Manual Sec 2.7, p.22)
  //   - Single-fold 18 SWG bare soft dural/aluminium diaphragm sheet (RS Finis 9051811 / 9051812) with one brake-press fold
  //     at x = -895 mm, cut between the inward-leaning rear shock absorber turrets, with stepped lower edge & Avdel rivets.
  //   - Left & right fabricated steel turret-encircling side box sections + outer wheel-arch-to-quarter closing plates.
  {
    const cl01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
    const sm = (e0: number, e1: number, xv: number) => {
      const tt = cl01((xv - e0) / Math.max(1e-6, e1 - e0));
      return tt * tt * (3 - 2 * tt);
    };

    const xFold = rearAxleX + 105; // -895 mm
    const xShelfRear = bootFrontCornerX + 22; // -1,232 mm — cleanly below Mk1 backlight base (-1,254 mm)
    const zShelf = 646; // +14 mm above turret top nut & -26 mm below Mk1 backlight seal (672 mm)
    const bendR = 6;
    const tubR = 364; // matches escort-mk1-rear-wheel-tub-left/right

    const evalBootZ = (x: number): number => {
      const railTop = evalMk1RearRailZ(x).zTop + 2;
      const frontApronBlend = 1 - sm(650, 865, -x);
      const frontApronZ = 198 + 88 * sm(650, 865, -x);
      return railTop * (1 - frontApronBlend) + frontApronZ * frontApronBlend;
    };

    const zFloorAtFold = evalBootZ(xFold);
    const evalYBoxIn = (z: number): number => {
      const t = cl01((z - zFloorAtFold) / Math.max(1, zShelf - zFloorAtFold));
      return 466 + (428 - 466) * t;
    };
    const evalFirewallBotZ = (absY: number): number => {
      return zFloorAtFold + 40 * sm(245, 420, absY);
    };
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

    // A. Single-Fold 18 SWG Bare Dural/Aluminium Rear Firewall & Parcel Shelf (RS 9051811 / 9051812)
    const fwPos: number[] = [];
    const fwIdx: number[] = [];

    appendSurface(fwPos, fwIdx, 32, 22, (u, v) => {
      const sY = -1 + 2 * u;
      const zApprox = zFloorAtFold + (zShelf - bendR - zFloorAtFold) * v;
      const halfW = evalYBoxIn(zApprox) + 18;
      const y = sY * halfW;
      const zBot = evalFirewallBotZ(Math.abs(y));
      const zTop = zShelf - bendR;
      const z = zBot + (zTop - zBot) * v;
      const oilCan =
        1.2 *
        Math.sin(sY * Math.PI * 2.5) *
        Math.sin(v * Math.PI) *
        (1 - sm(0.75, 0.98, Math.abs(sY)));
      return [xFold + oilCan, z, y];
    });

    appendSurface(fwPos, fwIdx, 32, 6, (u, v) => {
      const sY = -1 + 2 * u;
      const halfW = evalYBoxIn(zShelf) + 18;
      const y = sY * halfW;
      const ang = v * (Math.PI * 0.5);
      const x = xFold - bendR + Math.cos(ang) * bendR;
      const z = zShelf - bendR + Math.sin(ang) * bendR;
      return [x, z, y];
    });

    const evalShelfHalfW = (x: number): number => {
      const frontStepOut = sm(898, 922, -x);
      const rearTaper = sm(1070, 1232, -x);
      const turretNotch =
        18 * sm(955, 978, -x) * (1 - sm(1082, 1105, -x));
      return 446 + 198 * frontStepOut - 20 * rearTaper - turretNotch;
    };
    appendSurface(fwPos, fwIdx, 28, 28, (u, v) => {
      const x = xFold - bendR + (xShelfRear - (xFold - bendR)) * v;
      const halfW = evalShelfHalfW(x);
      const y = (-1 + 2 * u) * halfW;
      const oilCan = 0.8 * Math.sin(u * Math.PI * 3) * Math.sin(v * Math.PI);
      return [x, zShelf + oilCan, y];
    });

    appendSurface(fwPos, fwIdx, 24, 2, (u, v) => {
      const halfW = evalShelfHalfW(xShelfRear);
      const y = (-1 + 2 * u) * halfW;
      return [xShelfRear, zShelf + 12 * v, y];
    });

    appendSurface(fwPos, fwIdx, 28, 2, (u, v) => {
      const halfW = evalYBoxIn(zFloorAtFold) + 18;
      const y = (-1 + 2 * u) * halfW;
      const zBot = evalFirewallBotZ(Math.abs(y));
      return [xFold + 18 * v, zBot, y];
    });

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
        color: 0xcbd2da,
        roughness: 0.34,
        metalness: 0.76,
        side: THREE.DoubleSide,
      })
    );
    const fwMesh = new THREE.Mesh(fwGeo, matDural);
    fwMesh.name = 'escort-mk1-rear-firewall-bulkhead';
    fwMesh.receiveShadow = true;
    fwMesh.castShadow = true;
    group.add(fwMesh);

    // B. Left & Right Fabricated Steel Turret-Encircling Box Sections + Outer Wing Closing Plates
    const xBoxFront = xFold - 2;
    const xBoxRear = -1140;
    const yOuterClose = bodyW - 28; // 752 mm — seals cleanly inside Mk1 steel rear quarter panel

    for (const sign of [1, -1] as const) {
      const bxPos: number[] = [];
      const bxIdx: number[] = [];

      appendSurface(bxPos, bxIdx, 14, 14, (u, v) => {
        const x = xBoxFront + (xBoxRear - xBoxFront) * u;
        const zBot = evalBootZ(x);
        const zTop = zShelf - 2;
        const z = zBot + (zTop - zBot) * v;
        const absY = evalYBoxIn(z);
        return [x, z, sign * absY];
      });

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
          const zTop = zShelf - 2 - 12 * sm(642, yOuterClose, absY);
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
          const zTopM = zShelf - 2 - 12 * sm(642, yOuterClose, absYM);
          const zM = zBotM + (zTopM - zBotM) * vM;
          if (Math.hypot(absYM - 533, zM - 622) < 27) return true;
          return false;
        }
      );

      appendSurface(bxPos, bxIdx, 14, 10, (u, v) => {
        const absY = evalYBoxIn(zShelf - 2) + (yOuterClose - evalYBoxIn(zShelf - 2)) * u;
        const zBot =
          absY < 474
            ? evalBootZ(xBoxRear)
            : Math.max(evalBootZ(xBoxRear), evalTubDrumZ(xBoxRear) - 6);
        const zTop = zShelf - 2 - 12 * sm(642, yOuterClose, absY);
        const z = zBot + (zTop - zBot) * v;
        const yClamped = Math.max(evalYBoxIn(z), absY);
        return [xBoxRear, z, sign * yClamped];
      });

      appendSurface(bxPos, bxIdx, 12, 12, (u, v) => {
        const x = xBoxFront + (xBoxRear - xBoxFront) * u;
        const yIn = evalYBoxIn(zShelf - 2);
        const absY = yIn + (646 - yIn) * v;
        return [x, zShelf - 2, sign * absY];
      });

      appendSurface(bxPos, bxIdx, 16, 6, (u, v) => {
        const x = xBoxFront + (-1185 - xBoxFront) * u;
        const absY = 642 + (yOuterClose - 642) * v;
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
          color: 0x646e7c,
          roughness: 0.46,
          metalness: 0.56,
          side: THREE.DoubleSide,
        })
      );
      const bxMesh = new THREE.Mesh(bxGeo, matBx);
      bxMesh.name = `escort-mk1-rear-turret-box-${sign === 1 ? 'left' : 'right'}`;
      bxMesh.receiveShadow = true;
      bxMesh.castShadow = true;
      group.add(bxMesh);
    }
  }

  // Stamped Escort Mk1 Complete Rear Back Panel — Full Inner & Outer Stamping
  // Adapted to Mk1 rear transom profile (rearTailX = -1,853 mm, tailCornerX = -1,835 mm, mk1RearRailEndX = -1,748 mm)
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

    const zBotMin = 188;
    const zTopBase = 590;
    const mk1MaxHalfW = tailHalfW - 36;

    // Mk1 bowed rear transom X + 14 mm strict inboard nesting + lower valance inward sweep
    const evalBackBaseX = (absY: number, z: number): number => {
      const u = Math.min(1, absY / Math.max(1, tailHalfW));
      const xCenter = rearTailX + 4; // -1,849 mm
      const xOuter = xCenter + (tailCornerX - xCenter) * u * u;
      const lowSweep = z < 265 ? 36 * Math.pow((265 - z) / 77, 1.35) : 0;
      return xOuter + 14 + lowSweep;
    };

    const evalHalfWAtZ = (z: number): number => {
      return mk1MaxHalfW - 20 + 20 * sm(188, 330, z);
    };

    const evalTopZAtY = (absY: number): number => {
      return zTopBase + 8 * sm(610, 700, absY);
    };

    // 1. Main Stamped Outer Back Panel Skin
    appendSurface(
      92,
      50,
      (u, v) => {
        const sY = -1 + 2 * u;
        const absYApprox = Math.abs(sY) * mk1MaxHalfW;
        const zTop = evalTopZAtY(absYApprox);
        const z = zBotMin + (zTop - zBotMin) * v;
        const halfW = evalHalfWAtZ(z);
        const y = sY * halfW;
        const ay = Math.abs(y);

        let x = evalBackBaseX(ay, z);

        const upperBrow = sm(564, 580, z) * (1 - sm(592, 600, z));
        x += 10 * upperBrow;

        // Left & Right Recessed Tail-Lamp Pockets (aligned with Mk1 tail lamps at |y| = 600, z = 468 mm)
        const lampY = sm(534, 556, ay) * (1 - sm(678, 702, ay));
        const lampZ = sm(396, 414, z) * (1 - sm(528, 546, z));
        const lampBridge = (1 - sm(10, 22, Math.abs(ay - 614))) * lampZ;
        x += 26 * lampY * lampZ - 9 * lampBridge;

        // Central Wide Trapezoidal Recessed Number-Plate Well
        const wellHalfWAtZ = 296 + 32 * cl01((z - 390) / (548 - 390));
        const plateWellY = 1 - sm(wellHalfWAtZ - 16, wellHalfWAtZ + 12, ay);
        const plateWellZ = sm(384, 400, z) * (1 - sm(540, 556, z));
        const plateBoss =
          (1 - sm(166, 182, ay)) * sm(420, 432, z) * (1 - sm(508, 520, z));
        x += 16 * plateWellY * plateWellZ - 4 * plateBoss;

        // Bumper crease & twin rectangular rear bumper-iron pockets
        const bumperCrease = sm(332, 346, z) * (1 - sm(366, 380, z));
        x += 5.5 * bumperCrease;

        const bIronY = sm(420, 432, ay) * (1 - sm(522, 536, ay));
        const bIronZ = sm(254, 264, z) * (1 - sm(294, 306, z));
        x += 22 * bIronY * bIronZ;

        // Lower swept corner valance facets
        const cornerSlopeY = sm(405, 480, ay) * (1 - sm(695, 720, ay));
        const cornerSlopeZ = 1 - sm(242, 264, z);
        const diagCrease = sm(0, 1, ((ay - 425) / 280) * 0.75 + ((256 - z) / 68) * 0.45);
        x += 20 * cornerSlopeY * cornerSlopeZ * (0.45 + 0.55 * diagCrease);

        return [x, z, y];
      },
      (uM, vM) => {
        const sYM = -1 + 2 * uM;
        const absYApprox = Math.abs(sYM) * mk1MaxHalfW;
        const zTopM = evalTopZAtY(absYApprox);
        const zM = zBotMin + (zTopM - zBotMin) * vM;
        const halfWM = evalHalfWAtZ(zM);
        const yM = sYM * halfWM;
        const ayM = Math.abs(yM);

        if (zM > 432 && zM < 508) {
          if ((ayM > 562 && ayM < 596) || (ayM > 634 && ayM < 670)) return true;
        }
        if (ayM > 464 && ayM < 496 && zM > 270 && zM < 290) return true;
        if (Math.hypot(ayM - 138, zM - 472) < 6) return true;
        return false;
      }
    );

    // 2. Inside Face: Upper Folded Bootlid Weatherstrip Gutter Channel
    appendSurface(52, 4, (u, v) => {
      const sY = -1 + 2 * u;
      const y = sY * (mk1MaxHalfW - 4);
      const ay = Math.abs(y);
      const zTop = evalTopZAtY(ay);
      const x0 = evalBackBaseX(ay, zTop) + 10;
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

    // 3. Inside Face: Upper Boxed Inner Slam Cross-Rail with 6 Oval Lightening Slots
    appendSurface(
      70,
      10,
      (u, v) => {
        const sY = -1 + 2 * u;
        const y = sY * (mk1MaxHalfW - 12);
        const ay = Math.abs(y);
        const lampDrop = 34 * sm(500, 548, ay);
        const zBot = 538 - lampDrop;
        const zTop = 586 - 10 * sm(515, 565, ay) + 8 * sm(635, 700, ay);
        const z = zBot + (zTop - zBot) * v;
        const standOff = sm(0.0, 0.2, v) * (1 - sm(0.82, 1.0, v));
        const lockBulge = 12 * (1 - sm(45, 82, ay));
        const x = evalBackBaseX(ay, z) + 12 + (30 + lockBulge) * standOff;
        return [x, z, y];
      },
      (uM, vM) => {
        const yM = (-1 + 2 * uM) * (mk1MaxHalfW - 12);
        const ayM = Math.abs(yM);
        if (vM > 0.34 && vM < 0.68) {
          for (const slotY of [176, 304, 434]) {
            if (Math.abs(ayM - slotY) < 40) return true;
          }
          if (ayM > 580 && ayM < 640) return true;
        }
        return false;
      }
    );

    // 4. Inside Face: Central Boot-Lock Striker Housing & Inverted-V / Teardrop Stiffener
    appendSurface(
      18,
      24,
      (u, v) => {
        const sY = -1 + 2 * u;
        const z = 376 + (586 - 376) * v;
        const halfW = 24 + 50 * Math.pow(v, 1.15);
        const y = sY * halfW;
        const ay = Math.abs(y);
        const wallStand = (1 - sm(0.68, 1.0, Math.abs(sY))) * sm(0.0, 0.14, v);
        const depth = 24 + 20 * sm(0.64, 0.86, v);
        const x = evalBackBaseX(ay, z) + 16 + depth * wallStand;
        return [x, z, y];
      },
      (uM, vM) => {
        const sYM = -1 + 2 * uM;
        if (vM > 0.16 && vM < 0.62 && Math.abs(sYM) < 0.44) return true;
        return false;
      }
    );

    // 5. Lower Forward Boot-Floor Seam Weld Flange mating flush with escort-mk1-boot-floor (x = -1,748 mm)
    appendSurface(46, 3, (u, v) => {
      const sY = -1 + 2 * u;
      const y = sY * 618;
      const ay = Math.abs(y);
      const zSeam = 214 - 10 * sm(435, 550, ay);
      const xStart = evalBackBaseX(ay, zSeam) + 12;
      const xEnd = mk1RearRailEndX;
      const x = xStart + (xEnd - xStart) * v;
      return [x, zSeam, y];
    });

    const bpGeo = trackGeo(new THREE.BufferGeometry());
    bpGeo.setAttribute('position', new THREE.Float32BufferAttribute(bpPos, 3));
    bpGeo.setIndex(bpIdx);
    bpGeo.computeVertexNormals();
    const matBp = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x87909c,
        roughness: 0.4,
        metalness: 0.58,
        side: THREE.DoubleSide,
      })
    );
    const bpMesh = new THREE.Mesh(bpGeo, matBp);
    bpMesh.name = 'escort-mk1-rear-back-panel';
    bpMesh.receiveShadow = true;
    bpMesh.castShadow = true;
    group.add(bpMesh);
  }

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

    // Subtle natural 2-door shut lines conforming to the curved Coke-bottle side skin
    {
      const doorFrontX = cowlEdgeX - 4;
      const doorRearX = bPillarX - 18;
      const doorColF = sampleSideColumn(doorFrontX);
      const doorColR = sampleSideColumn(doorRearX);
      const doorSideNormal = new THREE.Vector3(0, 0, -sign);
      const liftPt = (p: Pt3) => toScene(p.x, p.z, sign * (p.y + 1.4));
      addSubtlePanelGap(
        doorColF.map(liftPt),
        `escort-mk1-door-gap-front-${sign === 1 ? 'left' : 'right'}`,
        1.65,
        doorSideNormal
      );
      addSubtlePanelGap(
        doorColR.map(liftPt),
        `escort-mk1-door-gap-rear-${sign === 1 ? 'left' : 'right'}`,
        1.65,
        doorSideNormal
      );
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
      addSubtlePanelGap(
        sillPts,
        `escort-mk1-door-gap-sill-${sign === 1 ? 'left' : 'right'}`,
        1.55,
        doorSideNormal
      );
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
