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
  const waistFrontZ = 642;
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
    })
  );
  const matTrimBlack = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x171b22,
      roughness: 0.64,
      metalness: 0.14,
      envMapIntensity: 0.8,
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
      color: 0x171a20,
      roughness: 0.88,
      metalness: 0.04,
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
        side: THREE.DoubleSide,
      })
    );

  // Outward normal guides
  const upOut = () => new THREE.Vector3(0, 1, 0);
  const sideOut = (_p: Pt3, sign: 1 | -1) => new THREE.Vector3(0, 0.06, -sign);
  const fwdUpOut = () => new THREE.Vector3(0.72, 0.68, 0).normalize();
  const rearUpOut = () => new THREE.Vector3(-0.72, 0.68, 0).normalize();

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
    const steps = 8;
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

  // ------------------------------------------------------------------
  // 1. Upper Bonnet, Curved Mk1 Nose Lip, Scuttle, Roof & Rear Bootlid
  // ------------------------------------------------------------------
  const bonnetStations: Pt3[][] = [
    makeRow(frontNoseX + 8, 594, bodyW - 44, 570, 34, 2.2),
    makeRow(frontAxleX + 520, 650, bodyW - 24, 626, 18, 2.0),
    makeRow(frontAxleX + 180, 678, bodyW - 10, 652, 10, 2.0),
    makeRow(bonnetRearCenterX, 704, bodyW - 8, 674, 14, 2.0),
  ];
  addLoft(bonnetStations, matBodySolid, upOut, false);

  const scuttleStations: Pt3[][] = [
    makeRow(bonnetRearCenterX, 704, bodyW - 8, 674, 14, 2.0),
    makeRow(cowlCenterX, cowlCrownZ, bodyW - 14, cowlEdgeZ, 24, 2.0),
  ];
  addLoft(scuttleStations, matBodySolid, upOut, false);

  const scuttleVentGeo = trackGeo(new THREE.PlaneGeometry(1020, 82));
  scuttleVentGeo.rotateX(-Math.PI / 2);
  scuttleVentGeo.rotateZ(-0.08);
  const scuttleVent = new THREE.Mesh(scuttleVentGeo, matScuttle);
  scuttleVent.name = 'escort-mk1-scuttle-vents';
  scuttleVent.position.copy(
    toScene((bonnetRearCenterX + cowlCenterX) * 0.5, (704 + cowlCrownZ) * 0.5 + 3, 0)
  );
  group.add(scuttleVent);

  const wsStations: Pt3[][] = [
    makeRow(cowlCenterX, cowlCrownZ, bodyW - 54, cowlEdgeZ + 6, 22, 2.0),
    makeRow(headerCenterX, roofZ - 2, roofW - 34, headerEdgeZ, 18, 2.0),
  ];
  addLoft(wsStations, matGlass, fwdUpOut, false, false);

  // Rounded Mk1 roof panel
  const roofStations: Pt3[][] = [
    makeRow(headerCenterX, roofZ - 2, roofW, headerEdgeZ, 18, 2.0),
    makeRow(roofPeakX, roofZ + 15, roofW + 10, roofZ - 8, 8, 2.0),
    makeRow(bPillarX - 180, roofZ + 11, roofW + 8, roofZ - 12, 8, 2.0),
    makeRow(roofRearX, roofZ - 4, roofW - 12, roofZ - 24, 12, 2.0),
  ];
  addLoft(roofStations, matBodySolid, upOut, false);

  // Rear backlit screen
  const rwStations: Pt3[][] = [
    makeRow(roofRearX, roofZ - 4, roofW - 44, roofZ - 24, 12, 2.0),
    makeRow(bootFrontX, 688, bodyW - 64, 672, 16, 2.0),
  ];
  addLoft(rwStations, matGlass, rearUpOut, false, false);

  // Short Mk1 bootlid with subtle rounded duck-crest tail
  const bootStations: Pt3[][] = [
    makeRow(bootFrontX, 688, bodyW - 16, 672, 16, 2.0),
    makeRow((bootFrontX + bootRearX) * 0.5, 666, bodyW - 24, 650, 12, 2.0),
    makeRow(bootRearX, 634, bodyW - 36, 616, 14, 2.0),
    makeRow(rearTailX, 618, bodyW - 42, 602, 18, 2.0),
  ];
  addLoft(bootStations, matBodySolid, upOut, false);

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

  // Coke-bottle upper shoulder sweep (noticeable kick-up behind B-pillar)
  const topZPts: Array<[number, number]> = [
    [rearTailX, 602],
    [bootRearX, 616],
    [bootFrontX, 672],
    [rearAxleX + 180, waistRearZ],
    [bPillarX, waistMidZ],
    [450, 676],
    [cowlEdgeX, cowlEdgeZ],
    [bonnetRearCenterX, 674],
    [frontAxleX + 180, waistFrontZ],
    [frontAxleX + 520, 626],
    [frontNoseX, 570],
  ];
  const botZPts: Array<[number, number]> = [
    [rearTailX, 178],
    [rearAxleX - archR, 122],
    [rearAxleX + archR, 30],
    [frontAxleX - archR, 28],
    [frontAxleX + archR, 24],
    [frontNoseX, 24],
  ];

  const xSet = new Set<number>([
    rearTailX,
    bootRearX,
    bootFrontX,
    rearAxleX - archR,
    rearAxleX + archR,
    rearAxleX + 180,
    bPillarX,
    450,
    cowlEdgeX,
    frontAxleX - archR,
    frontAxleX + archR,
    frontNoseX - 14,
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
    const localW = sampleSideHalfW(x);
    const swageZ = Math.max(botZ + (topZ - botZ) * 0.6, topZ - 64);
    const midZ = botZ + (swageZ - botZ) * 0.48;
    const isSill = Math.abs(x) < 1000 && botZ < 60;
    const yBot = isSill ? sillW : localW - 18;
    const yMid = localW + 3;
    const ySwage = localW + 5; // 785 mm = 1,570 mm exact factory Mk1 width
    const yTop = localW - 14;
    return [
      { x, z: topZ, y: yTop },
      { x, z: swageZ, y: ySwage },
      { x, z: midZ, y: yMid },
      { x, z: botZ, y: yBot },
    ];
  });
  addLoft(sideStations, matBodyLivery, sideOut);

  // Curved Mk1 Front Nose Cap & Rear Transom Cap
  const noseHalfW = sampleSideHalfW(frontNoseX);
  const tailHalfW = sampleSideHalfW(rearTailX);
  const frontCap = trackGeo(
    buildQuadGeo(
      { x: frontNoseX, y: -noseHalfW + 14, z: 24 },
      { x: frontNoseX, y: noseHalfW - 14, z: 24 },
      { x: frontNoseX - 18, y: noseHalfW - 16, z: 572 },
      { x: frontNoseX - 18, y: -noseHalfW + 16, z: 572 }
    )
  );
  const rearCap = trackGeo(
    buildQuadGeo(
      { x: rearTailX, y: tailHalfW - 18, z: 604 },
      { x: rearTailX, y: -tailHalfW + 18, z: 604 },
      { x: rearTailX, y: -tailHalfW + 16, z: 178 },
      { x: rearTailX, y: tailHalfW - 16, z: 178 }
    )
  );
  const frontCapMesh = new THREE.Mesh(frontCap, matBodySolid);
  const rearCapMesh = new THREE.Mesh(rearCap, matBodySolid);
  frontCapMesh.castShadow = !isSoftwareGl;
  rearCapMesh.castShadow = !isSoftwareGl;
  frontCapMesh.receiveShadow = true;
  rearCapMesh.receiveShadow = true;
  group.add(frontCapMesh, rearCapMesh);

  // Sealed dark underbody floorpan
  const floorGeo = trackGeo(new THREE.BoxGeometry(frontNoseX - rearTailX - 240, 24, sillW * 2));
  const floor = new THREE.Mesh(floorGeo, matWheelWell);
  floor.position.copy(toScene((frontNoseX + rearTailX) * 0.5, 36, 0));
  group.add(floor);

  // ------------------------------------------------------------------
  // 3. Authentic Escort Mk1 Rounded Steel "Bubble Arches"
  //    (Smooth domed circular-arc flares vs Mk2 flat-top box arches!)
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

    for (let i = 0; i <= steps; i++) {
      const a = (i / steps) * Math.PI;
      const cx = axleX + Math.cos(a) * archLipR;
      const cz = Math.max(24, wheelZ + Math.sin(a) * archLipR);
      const localW = sampleSideHalfW(cx);
      const wingY = localW + 3;

      if (isStandard) {
        // Factory rolled Mk1 steel lip flush with 1,570 mm body
        const topEdgeZ = Math.min(556, cz + 20);
        archRows.push([
          { x: cx, y: localW, z: topEdgeZ },
          { x: cx, y: flareOutW, z: cz + 8 },
          { x: cx, y: flareOutW, z: cz },
          { x: cx, y: localW - 22, z: cz - 2 },
        ]);
      } else {
        // Domed semicircular Mk1 Bubble Arch profile blended cleanly into curved wing
        const sinA = Math.sin(a);
        const bubbleRise = (isFront ? 54 : 64) + Math.min(34, flarePerSideMm * 0.28);
        const rootZ = Math.min(isFront ? 606 : 630, cz + bubbleRise * (0.45 + 0.55 * sinA));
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
        { x: cx, y: localW - 245, z: cz - 2 },
      ]);
    }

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

    // Front & rear vertical wheel-well end bulkheads
    for (const sign of [1, -1] as const) {
      for (const endDir of [-1, 1] as const) {
        const endX = axleX + endDir * archLipR;
        const q = trackGeo(
          buildQuadGeo(
            { x: endX, y: sign * (bodyW - 245), z: 24 },
            { x: endX, y: sign * flareOutW, z: 24 },
            { x: endX, y: sign * flareOutW, z: wheelZ + 175 },
            { x: endX, y: sign * (bodyW - 245), z: wheelZ + 175 }
          )
        );
        const cap = new THREE.Mesh(q, matWheelWell);
        group.add(cap);
      }
    }
  };

  buildBubbleArch(frontAxleX, true, frontArchW, archSpec.frontFlarePerSideMm);
  buildBubbleArch(rearAxleX, false, rearArchW, archSpec.rearFlarePerSideMm);

  // ------------------------------------------------------------------
  // 4. Greenhouse Pillars, Side Windows, Chrome Door Handles & Bullet Mirrors
  // ------------------------------------------------------------------
  const pillarTube = (p1: Pt3, p2: Pt3, radius: number, mat: THREE.Material) => {
    for (const sign of [1, -1] as const) {
      const a = toScene(p1.x, p1.z, sign * p1.y);
      const b = toScene(p2.x, p2.z, sign * p2.y);
      const dir = new THREE.Vector3().subVectors(b, a);
      const len = dir.length();
      if (len < 1) continue;
      const geo = trackGeo(new THREE.CylinderGeometry(radius, radius, len, 10));
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.copy(a).addScaledVector(dir, 0.5);
      mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
      mesh.castShadow = !isSoftwareGl;
      group.add(mesh);
    }
  };

  pillarTube(
    { x: cowlEdgeX, y: bodyW - 24, z: cowlEdgeZ },
    { x: headerEdgeX, y: roofW - 4, z: headerEdgeZ },
    24,
    matBodySolid
  );
  pillarTube(
    { x: bPillarX, y: bodyW - 14, z: waistMidZ },
    { x: bPillarX - 24, y: roofW + 4, z: roofZ - 12 },
    26,
    matBodySolid
  );

  // Swept Mk1 C-pillar sail panel
  const cPillarStations: Pt3[][] = [
    [
      { x: roofRearX + 215, y: roofW + 2, z: roofZ - 15 },
      { x: roofRearX, y: roofW - 12, z: roofZ - 24 },
    ],
    [
      { x: bootFrontX + 270, y: bodyW - 18, z: waistRearZ - 8 },
      { x: bootFrontX, y: bodyW - 18, z: 672 },
    ],
  ];
  addLoft(cPillarStations, matBodySolid, sideOut);

  // Side glazing (front door + rear quarter glass)
  for (const sign of [1, -1] as const) {
    const frontWin = trackGeo(
      buildQuadGeo(
        { x: bPillarX + 16, y: sign * (bodyW - 30), z: waistMidZ + 6 },
        { x: cowlEdgeX - 18, y: sign * (bodyW - 30), z: cowlEdgeZ + 6 },
        { x: headerEdgeX - 18, y: sign * (roofW - 12), z: headerEdgeZ - 10 },
        { x: bPillarX - 10, y: sign * (roofW - 8), z: roofZ - 20 }
      )
    );
    const rearWin = trackGeo(
      buildQuadGeo(
        { x: bootFrontX + 275, y: sign * (bodyW - 30), z: waistRearZ - 6 },
        { x: bPillarX - 18, y: sign * (bodyW - 30), z: waistMidZ + 6 },
        { x: bPillarX - 34, y: sign * (roofW - 8), z: roofZ - 20 },
        { x: roofRearX + 210, y: sign * (roofW - 12), z: roofZ - 22 }
      )
    );
    group.add(new THREE.Mesh(frontWin, matGlass), new THREE.Mesh(rearWin, matGlass));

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

    // Classic white competition door roundel in Works Rally livery
    if (livery === 'rally-livery' && doorNumTex) {
      const sideRotY = sign === 1 ? Math.PI : 0;
      const dnGeo = trackGeo(new THREE.PlaneGeometry(330, 330));
      dnGeo.rotateY(sideRotY);
      const dn = new THREE.Mesh(dnGeo, makeDecalMat(doorNumTex));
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

  // Recessed black grille cavity backing
  const cavityGeo = trackGeo(
    new THREE.ExtrudeGeometry(makeDogBoneShape(-4), {
      depth: 12,
      bevelEnabled: false,
    })
  );
  cavityGeo.rotateY(Math.PI / 2);
  const cavityMesh = new THREE.Mesh(cavityGeo, matWheelWell);
  cavityMesh.position.copy(toScene(grilleX - 4, grilleCenterZ, 0));
  grilleGroup.add(cavityMesh);

  // Raised bright anodized-chrome dog-bone surround ring (outer minus inner cutout)
  const bezelShape = makeDogBoneShape(10);
  const innerCut = new THREE.Path(makeDogBoneShape(-6).getPoints(48));
  bezelShape.holes.push(innerCut);
  const bezelGeo = trackGeo(
    new THREE.ExtrudeGeometry(bezelShape, {
      depth: 18,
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

  // Horizontal bright anodized Mk1 grille slats across center span
  for (let s = -2; s <= 2; s++) {
    const slatGeo = trackGeo(new THREE.BoxGeometry(10, 6.5, 920));
    const slat = new THREE.Mesh(slatGeo, matAnodized);
    slat.position.copy(toScene(grilleX + 10, grilleCenterZ + s * 22, 0));
    grilleGroup.add(slat);
  }
  group.add(grilleGroup);

  // Headlamps (7" Round classic RS1600/Mexico OR Mk1 GT/1300E Rectangular Square)
  for (const sign of [1, -1] as const) {
    const sideTag = sign > 0 ? 'left' : 'right';
    const hlGroup = new THREE.Group();
    hlGroup.name = `escort-mk1-headlamp-${sideTag}`;
    hlGroup.userData.headlampStyle = headlampStyle;

    if (headlampStyle === 'square') {
      const sqBezel = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(18, 134, 206)),
        matChrome
      );
      sqBezel.position.copy(toScene(grilleX + 12, grilleCenterZ, sign * 565));
      hlGroup.add(sqBezel);

      const sqLens = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(14, 118, 188)),
        matHeadlampWarm
      );
      sqLens.position.copy(toScene(grilleX + 18, grilleCenterZ, sign * 565));
      hlGroup.add(sqLens);
    } else {
      const hlRing = trackGeo(new THREE.TorusGeometry(82, 10, 10, 24));
      hlRing.rotateY(Math.PI / 2);
      const hlRingMesh = new THREE.Mesh(hlRing, matChrome);
      hlRingMesh.position.copy(toScene(grilleX + 14, grilleCenterZ, sign * 565));
      hlGroup.add(hlRingMesh);

      const hlLens = trackGeo(new THREE.CircleGeometry(78, 24));
      hlLens.rotateY(Math.PI / 2);
      const hlLensMesh = new THREE.Mesh(hlLens, matHeadlampWarm);
      hlLensMesh.position.copy(toScene(grilleX + 16, grilleCenterZ, sign * 565));
      hlGroup.add(hlLensMesh);
    }
    group.add(hlGroup);

    // Classic Mk1 valance-mounted amber front indicators beneath headlamps (always on Mk1 valance)
    const indGrp = new THREE.Group();
    indGrp.name = `escort-mk1-front-indicator-${sideTag}`;
    indGrp.userData.mountLocation = 'valance';

    const indBezel = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(14, 34, 118)),
      matChrome
    );
    indBezel.position.copy(toScene(frontNoseX - 2, 314, sign * 568));
    indGrp.add(indBezel);

    const indLens = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(16, 26, 104)),
      matAmber
    );
    indLens.position.copy(toScene(frontNoseX + 2, 314, sign * 568));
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

  // Selectable Front Spoiler / Chin Air Dam (Gr.4 Air Dam | Mexico Lip | None)
  if (frontSpoiler !== 'none') {
    const spoilerGrp = new THREE.Group();
    spoilerGrp.name = 'escort-mk1-front-spoiler';
    spoilerGrp.userData.frontSpoiler = frontSpoiler;

    if (frontSpoiler === 'gr4-airdam') {
      const bibHalfW =
        archFlare === 'standard-steel'
          ? noseHalfW - 14
          : Math.min(frontArchW - 40, noseHalfW + 64);
      const bib = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(82, 114, bibHalfW * 2)),
        matBodySolid
      );
      bib.position.copy(toScene(frontNoseX + 16, 72, 0));
      bib.castShadow = !isSoftwareGl;
      spoilerGrp.add(bib);

      const lowVent = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(14, 54, 680)),
        matWheelWell
      );
      lowVent.position.copy(toScene(frontNoseX + 54, 84, 0));
      spoilerGrp.add(lowVent);
    } else {
      // Period Mk1 Mexico / RS1600 low-profile satin-black chin spoiler
      const lipHalfW = noseHalfW - 22;
      const chin = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(58, 66, lipHalfW * 2)),
        matTrimBlack
      );
      chin.position.copy(toScene(frontNoseX + 10, 56, 0));
      chin.castShadow = !isSoftwareGl;
      spoilerGrp.add(chin);
    }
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
  // 6. Classic Mk1 Rear Fascia: Vertical Tail Lamps, Chrome Boot Plinth,
  //    RS 1600 Plate, Selectable Rear Bumper & Chrome Side Exhaust
  // ------------------------------------------------------------------
  for (const sign of [1, -1] as const) {
    const sideTag = sign > 0 ? 'left' : 'right';
    const tailGrp = new THREE.Group();
    tailGrp.name = `escort-mk1-tail-lamp-${sideTag}`;

    const bezel = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(20, 248, 108)),
      matChrome
    );
    bezel.position.copy(toScene(rearTailX - 6, 468, sign * (tailHalfW - 88)));
    tailGrp.add(bezel);

    const lensGeo = trackGeo(new THREE.PlaneGeometry(92, 232));
    lensGeo.rotateY(-Math.PI / 2);
    const lensMesh = new THREE.Mesh(lensGeo, matTail);
    lensMesh.position.copy(toScene(rearTailX - 17, 468, sign * (tailHalfW - 88)));
    tailGrp.add(lensMesh);

    group.add(tailGrp);
  }

  // Chrome bootlid plinth & number plate lamp bar
  const plinth = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(22, 28, 340)),
    matChrome
  );
  plinth.position.copy(toScene(rearTailX - 8, 535, 0));
  group.add(plinth);

  if (plateTex) {
    const pGeo = trackGeo(new THREE.PlaneGeometry(460, 104));
    pGeo.rotateY(-Math.PI / 2);
    const pMesh = new THREE.Mesh(pGeo, makeDecalMat(plateTex));
    pMesh.position.copy(toScene(rearTailX - 10, 448, 0));
    group.add(pMesh);
  }

  // Selectable Rear Bumper (Chrome | Satin Black | Off)
  if (rearBumper !== 'none') {
    const rBumperMat = rearBumper === 'chrome' ? matChrome : matTrimBlack;
    const rBumper = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(72, 52, (tailHalfW + 8) * 2)),
      rBumperMat
    );
    rBumper.name = 'escort-mk1-rear-bumper';
    rBumper.userData.bumperStyle = rearBumper;
    rBumper.position.copy(toScene(rearTailX - 24, 242, 0));
    rBumper.castShadow = !isSoftwareGl;
    group.add(rBumper);
  }

  // Single left-side brushed-chrome rally exhaust tailpipe
  const exGeo = trackGeo(new THREE.CylinderGeometry(30, 30, 160, 14));
  exGeo.rotateZ(Math.PI / 2);
  const ex = new THREE.Mesh(exGeo, matChrome);
  ex.position.copy(toScene(rearTailX + 42, 125, 410));
  group.add(ex);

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
