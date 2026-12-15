import * as THREE from 'three';
import {
  BracketDesignInput,
  BracketDesignResult,
  CageAssemblyInput,
  CageAssemblyResult,
  CageDimensions,
  PlateRollInput,
  PlateRollResult,
  SheetBendInput,
  SheetBendResult,
  TubeBendInput,
  TubeBendResult,
  UnitSystem,
} from '../types/engineering';
import { CarProfile } from './carProfileStorage';
import {
  buildVehicleWireframe,
  getDefaultVehicleForTemplate,
  VEHICLE_WIREFRAME_OPTIONS,
  VehicleStudioMaterials,
  VehicleWireframeModel,
} from './vehicleWireframes';
import { buildVehicleInternalPanels3D } from './vehicleInternalPanels3d';

export type StudioSubjectId =
  | 'car-concept'
  | 'cage'
  | 'tube'
  | 'bracket'
  | 'sheet'
  | 'rolling';

export type StudioEnvironmentId =
  | 'cyclorama'
  | 'showroom'
  | 'fab-bay'
  | 'tarmac';

export type PartFinishId =
  | 'chromoly-raw'
  | 'stainless-tig'
  | 'titanium-pie'
  | 'billet-6061'
  | 'satin-black'
  | 'fia-red'
  | 'gold-cad'
  | 'wrinkle-grey';

export type CarPaintId =
  | 'olympic-white'
  | 'signal-blue'
  | 'rally-red'
  | 'brg'
  | 'gunmetal'
  | 'gulf-blue'
  | 'sunburst-yellow'
  | 'raw-shell';

export type StudioCameraPresetId =
  | 'hero-34'
  | 'low-front'
  | 'side'
  | 'rear-34'
  | 'overhead'
  | 'closeup';

export interface PartFinishPreset {
  id: PartFinishId;
  label: string;
  swatch: string;
  color: number;
  metalness: number;
  roughness: number;
  clearcoat: number;
  clearcoatRoughness: number;
  anisotropy: number;
  iridescence?: number;
  useBrushedBump?: boolean;
  weldCollarColor: number;
  weldIridescence?: number;
}

export interface CarPaintPreset {
  id: CarPaintId;
  label: string;
  swatch: string;
  color: number;
  stripeColor: number;
  caliperColor: number;
  metalness: number;
  roughness: number;
  clearcoat: number;
  clearcoatRoughness: number;
  wheelColor: number;
}

export interface StudioEnvironmentPreset {
  id: StudioEnvironmentId;
  label: string;
  bgColor: number;
  fogColor: number;
  fogNear: number;
  fogFar: number;
  floorColor: number;
  floorRoughness: number;
  floorMetalness: number;
  floorStyle: 'cyclorama' | 'showroom' | 'epoxy' | 'tarmac';
  keyColor: number;
  keyIntensity: number;
  keyPos: [number, number, number];
  hemiSky: number;
  hemiGround: number;
  hemiIntensity: number;
  rimColor: number;
  rimIntensity: number;
  rimPos: [number, number, number];
  fillColor: number;
  fillIntensity: number;
  exposure: number;
  contactShadowOpacity: number;
}

export const PART_FINISH_PRESETS: PartFinishPreset[] = [
  {
    id: 'chromoly-raw',
    label: 'Raw 4130 Chromoly',
    swatch: '#6b7280',
    color: 0x737b86,
    metalness: 0.88,
    roughness: 0.32,
    clearcoat: 0.12,
    clearcoatRoughness: 0.35,
    anisotropy: 0.45,
    useBrushedBump: true,
    weldCollarColor: 0x8f7a5b,
    weldIridescence: 0.45,
  },
  {
    id: 'stainless-tig',
    label: 'Brushed Stainless',
    swatch: '#cbd5e1',
    color: 0xd4dbe3,
    metalness: 0.96,
    roughness: 0.2,
    clearcoat: 0.15,
    clearcoatRoughness: 0.2,
    anisotropy: 0.8,
    useBrushedBump: true,
    weldCollarColor: 0xb68d5c,
    weldIridescence: 0.72,
  },
  {
    id: 'titanium-pie',
    label: 'Heat-Tint Titanium',
    swatch: '#9ca3af',
    color: 0x9aa0a8,
    metalness: 0.94,
    roughness: 0.22,
    clearcoat: 0.25,
    clearcoatRoughness: 0.18,
    anisotropy: 0.75,
    iridescence: 0.38,
    useBrushedBump: true,
    weldCollarColor: 0x5c6bc0,
    weldIridescence: 1.0,
  },
  {
    id: 'billet-6061',
    label: 'Machined Billet',
    swatch: '#e2e8f0',
    color: 0xe2e8f0,
    metalness: 0.92,
    roughness: 0.16,
    clearcoat: 0.08,
    clearcoatRoughness: 0.25,
    anisotropy: 0.85,
    useBrushedBump: true,
    weldCollarColor: 0xcbd5e1,
    weldIridescence: 0.08,
  },
  {
    id: 'satin-black',
    label: 'Satin Black Coat',
    swatch: '#1e293b',
    color: 0x1c2128,
    metalness: 0.18,
    roughness: 0.44,
    clearcoat: 0.25,
    clearcoatRoughness: 0.42,
    anisotropy: 0.0,
    weldCollarColor: 0x181c22,
  },
  {
    id: 'fia-red',
    label: 'FIA Signal Red',
    swatch: '#dc2626',
    color: 0xc81e1e,
    metalness: 0.25,
    roughness: 0.22,
    clearcoat: 0.92,
    clearcoatRoughness: 0.09,
    anisotropy: 0.0,
    weldCollarColor: 0xb91c1c,
  },
  {
    id: 'gold-cad',
    label: 'Gold Zinc / Cad',
    swatch: '#ca8a04',
    color: 0xd4a238,
    metalness: 0.86,
    roughness: 0.26,
    clearcoat: 0.35,
    clearcoatRoughness: 0.2,
    anisotropy: 0.35,
    iridescence: 0.3,
    useBrushedBump: true,
    weldCollarColor: 0xb8862b,
  },
  {
    id: 'wrinkle-grey',
    label: 'Motorsport Grey',
    swatch: '#475569',
    color: 0x4b5563,
    metalness: 0.42,
    roughness: 0.48,
    clearcoat: 0.15,
    clearcoatRoughness: 0.45,
    anisotropy: 0.0,
    useBrushedBump: true,
    weldCollarColor: 0x3f4754,
  },
];

export const CAR_PAINT_PRESETS: CarPaintPreset[] = [
  {
    id: 'olympic-white',
    label: 'Works White',
    swatch: '#f8fafc',
    color: 0xf1f5f9,
    stripeColor: 0x1d4ed8,
    caliperColor: 0xdc2626,
    metalness: 0.12,
    roughness: 0.18,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
    wheelColor: 0xd8dee6,
  },
  {
    id: 'signal-blue',
    label: 'Signal Blue',
    swatch: '#1d4ed8',
    color: 0x1947ba,
    stripeColor: 0xf8fafc,
    caliperColor: 0xeab308,
    metalness: 0.38,
    roughness: 0.22,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
    wheelColor: 0xe2e8f0,
  },
  {
    id: 'rally-red',
    label: 'Tarmac Red',
    swatch: '#dc2626',
    color: 0xc81d25,
    stripeColor: 0xf8fafc,
    caliperColor: 0xfacc15,
    metalness: 0.26,
    roughness: 0.2,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
    wheelColor: 0xe2e8f0,
  },
  {
    id: 'brg',
    label: 'Racing Green',
    swatch: '#14532d',
    color: 0x0f3d26,
    stripeColor: 0xd97706,
    caliperColor: 0xd97706,
    metalness: 0.48,
    roughness: 0.24,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
    wheelColor: 0xd4af37,
  },
  {
    id: 'gunmetal',
    label: 'Graphite Metallic',
    swatch: '#334155',
    color: 0x364152,
    stripeColor: 0xf97316,
    caliperColor: 0xf97316,
    metalness: 0.62,
    roughness: 0.24,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
    wheelColor: 0x262c36,
  },
  {
    id: 'gulf-blue',
    label: 'Heritage Blue',
    swatch: '#38bdf8',
    color: 0x57b5e7,
    stripeColor: 0xf97316,
    caliperColor: 0xf97316,
    metalness: 0.22,
    roughness: 0.2,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
    wheelColor: 0x1f2937,
  },
  {
    id: 'sunburst-yellow',
    label: 'Signal Yellow',
    swatch: '#eab308',
    color: 0xeab308,
    stripeColor: 0x111827,
    caliperColor: 0xdc2626,
    metalness: 0.18,
    roughness: 0.2,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
    wheelColor: 0x1e293b,
  },
  {
    id: 'raw-shell',
    label: 'Bare Steel Shell',
    swatch: '#94a3b8',
    color: 0x8f99a6,
    stripeColor: 0x334155,
    caliperColor: 0xdc2626,
    metalness: 0.9,
    roughness: 0.34,
    clearcoat: 0.1,
    clearcoatRoughness: 0.35,
    wheelColor: 0xcbd5e1,
  },
];

export const STUDIO_ENVIRONMENT_PRESETS: StudioEnvironmentPreset[] = [
  {
    id: 'showroom',
    label: 'Dark Showroom',
    bgColor: 0x0e131b,
    fogColor: 0x0e131b,
    fogNear: 12,
    fogFar: 36,
    floorColor: 0x171e29,
    floorRoughness: 0.28,
    floorMetalness: 0.22,
    floorStyle: 'showroom',
    keyColor: 0xfff3e0,
    keyIntensity: 2.8,
    keyPos: [6, 9, 7],
    hemiSky: 0x9ec5ff,
    hemiGround: 0x1b2230,
    hemiIntensity: 0.85,
    rimColor: 0x7dd3fc,
    rimIntensity: 2.0,
    rimPos: [-7, 5, -6],
    fillColor: 0xcbd5e1,
    fillIntensity: 0.9,
    exposure: 1.12,
    contactShadowOpacity: 0.62,
  },
  {
    id: 'cyclorama',
    label: 'White Studio Cove',
    bgColor: 0xe6ebf2,
    fogColor: 0xe6ebf2,
    fogNear: 14,
    fogFar: 38,
    floorColor: 0xf1f5f9,
    floorRoughness: 0.42,
    floorMetalness: 0.04,
    floorStyle: 'cyclorama',
    keyColor: 0xfffaf2,
    keyIntensity: 2.4,
    keyPos: [6, 10, 6],
    hemiSky: 0xffffff,
    hemiGround: 0xcbd5e1,
    hemiIntensity: 1.15,
    rimColor: 0xdbeafe,
    rimIntensity: 1.2,
    rimPos: [-6, 6, -6],
    fillColor: 0xf8fafc,
    fillIntensity: 0.85,
    exposure: 1.04,
    contactShadowOpacity: 0.38,
  },
  {
    id: 'fab-bay',
    label: 'Motorsport Fab Bay',
    bgColor: 0x1e2530,
    fogColor: 0x1e2530,
    fogNear: 13,
    fogFar: 36,
    floorColor: 0x3b4452,
    floorRoughness: 0.56,
    floorMetalness: 0.08,
    floorStyle: 'epoxy',
    keyColor: 0xfff0d4,
    keyIntensity: 2.5,
    keyPos: [5, 10, 4],
    hemiSky: 0xcfe2ff,
    hemiGround: 0x2c3340,
    hemiIntensity: 1.0,
    rimColor: 0x93c5fd,
    rimIntensity: 1.35,
    rimPos: [-6, 5, -5],
    fillColor: 0xe2e8f0,
    fillIntensity: 0.85,
    exposure: 1.08,
    contactShadowOpacity: 0.52,
  },
  {
    id: 'tarmac',
    label: 'Golden Tarmac',
    bgColor: 0x1f2533,
    fogColor: 0x272a36,
    fogNear: 14,
    fogFar: 42,
    floorColor: 0x292d34,
    floorRoughness: 0.84,
    floorMetalness: 0.04,
    floorStyle: 'tarmac',
    keyColor: 0xffcfa0,
    keyIntensity: 3.1,
    keyPos: [9, 5.5, 6],
    hemiSky: 0x8fb8ff,
    hemiGround: 0x332b26,
    hemiIntensity: 0.9,
    rimColor: 0x7dd3fc,
    rimIntensity: 1.45,
    rimPos: [-8, 4.5, -6],
    fillColor: 0xbfdbfe,
    fillIntensity: 0.65,
    exposure: 1.1,
    contactShadowOpacity: 0.6,
  },
];

export interface StudioTexturePack {
  brushedBump: THREE.CanvasTexture;
  tarmacAlbedo: THREE.CanvasTexture;
  tarmacBump: THREE.CanvasTexture;
  epoxyAlbedo: THREE.CanvasTexture;
  carbonAlbedo: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  dispose: () => void;
}

export function createStudioTexturePack(maxAnisotropy = 4): StudioTexturePack {
  const safeAniso = Math.max(1, Math.min(8, maxAnisotropy));

  // 1) Brushed / CNC directional metal bump map (linear data space)
  const brushCanvas = document.createElement('canvas');
  brushCanvas.width = 256;
  brushCanvas.height = 256;
  const bCtx = brushCanvas.getContext('2d');
  if (bCtx) {
    bCtx.fillStyle = '#808080';
    bCtx.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y++) {
      const base = 112 + ((y * 37) % 31);
      bCtx.fillStyle = `rgb(${base},${base},${base})`;
      bCtx.fillRect(0, y, 256, 1);
      for (let s = 0; s < 5; s++) {
        const sx = (y * 53 + s * 61) % 256;
        const sw = 24 + ((y + s * 17) % 64);
        const v = 96 + ((y * 19 + s * 43) % 64);
        bCtx.fillStyle = `rgba(${v},${v},${v},0.45)`;
        bCtx.fillRect(sx, y, sw, 1);
      }
    }
  }
  const brushedBump = new THREE.CanvasTexture(brushCanvas);
  brushedBump.wrapS = THREE.RepeatWrapping;
  brushedBump.wrapT = THREE.RepeatWrapping;
  brushedBump.repeat.set(3, 3);
  brushedBump.anisotropy = safeAniso;

  // 2) Tarmac albedo & bump
  const tarmacCanvas = document.createElement('canvas');
  tarmacCanvas.width = 512;
  tarmacCanvas.height = 512;
  const tCtx = tarmacCanvas.getContext('2d');
  const tarmacBumpCanvas = document.createElement('canvas');
  tarmacBumpCanvas.width = 256;
  tarmacBumpCanvas.height = 256;
  const tbCtx = tarmacBumpCanvas.getContext('2d');
  if (tCtx && tbCtx) {
    tCtx.fillStyle = '#2b2f36';
    tCtx.fillRect(0, 0, 512, 512);
    tbCtx.fillStyle = '#808080';
    tbCtx.fillRect(0, 0, 256, 256);
    let seed = 1337;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    for (let i = 0; i < 6500; i++) {
      const x = Math.floor(rand() * 512);
      const y = Math.floor(rand() * 512);
      const sz = 1 + Math.floor(rand() * 2.4);
      const lum = Math.floor(30 + rand() * 38);
      tCtx.fillStyle = `rgb(${lum},${lum + 1},${lum + 3})`;
      tCtx.fillRect(x, y, sz, sz);
      if (i < 3500) {
        const bv = Math.floor(70 + rand() * 115);
        tbCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
        tbCtx.fillRect(x >> 1, y >> 1, 2, 2);
      }
    }
  }
  const tarmacAlbedo = new THREE.CanvasTexture(tarmacCanvas);
  tarmacAlbedo.colorSpace = THREE.SRGBColorSpace;
  tarmacAlbedo.wrapS = THREE.RepeatWrapping;
  tarmacAlbedo.wrapT = THREE.RepeatWrapping;
  tarmacAlbedo.repeat.set(10, 10);
  tarmacAlbedo.anisotropy = safeAniso;

  const tarmacBump = new THREE.CanvasTexture(tarmacBumpCanvas);
  tarmacBump.wrapS = THREE.RepeatWrapping;
  tarmacBump.wrapT = THREE.RepeatWrapping;
  tarmacBump.repeat.set(12, 12);
  tarmacBump.anisotropy = safeAniso;

  // 3) Motorsport epoxy shop floor with crisp expansion joint tiles
  const epoxyCanvas = document.createElement('canvas');
  epoxyCanvas.width = 512;
  epoxyCanvas.height = 512;
  const eCtx = epoxyCanvas.getContext('2d');
  if (eCtx) {
    eCtx.fillStyle = '#404a58';
    eCtx.fillRect(0, 0, 512, 512);
    let seed = 4242;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    for (let i = 0; i < 1800; i++) {
      const x = rand() * 512;
      const y = rand() * 512;
      const v = Math.floor(56 + rand() * 24);
      eCtx.fillStyle = `rgba(${v},${v + 6},${v + 12},0.35)`;
      eCtx.fillRect(x, y, 3, 3);
    }
    eCtx.strokeStyle = 'rgba(20, 26, 36, 0.55)';
    eCtx.lineWidth = 3;
    eCtx.strokeRect(1.5, 1.5, 509, 509);
    eCtx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
    eCtx.lineWidth = 1;
    eCtx.beginPath();
    eCtx.moveTo(256, 0);
    eCtx.lineTo(256, 512);
    eCtx.moveTo(0, 256);
    eCtx.lineTo(512, 256);
    eCtx.stroke();
  }
  const epoxyAlbedo = new THREE.CanvasTexture(epoxyCanvas);
  epoxyAlbedo.colorSpace = THREE.SRGBColorSpace;
  epoxyAlbedo.wrapS = THREE.RepeatWrapping;
  epoxyAlbedo.wrapT = THREE.RepeatWrapping;
  epoxyAlbedo.repeat.set(9, 9);
  epoxyAlbedo.anisotropy = safeAniso;

  // 4) 2x2 Twill Carbon Fiber weave
  const carbonCanvas = document.createElement('canvas');
  carbonCanvas.width = 64;
  carbonCanvas.height = 64;
  const cCtx = carbonCanvas.getContext('2d');
  if (cCtx) {
    cCtx.fillStyle = '#15181e';
    cCtx.fillRect(0, 0, 64, 64);
    for (let y = 0; y < 64; y += 8) {
      for (let x = 0; x < 64; x += 8) {
        const phase = ((x / 8 + y / 8) % 4 + 4) % 4;
        cCtx.fillStyle = phase < 2 ? '#272d38' : '#13161b';
        cCtx.fillRect(x, y, 7, 7);
        if (phase === 0) {
          cCtx.fillStyle = '#363e4d';
          cCtx.fillRect(x, y, 7, 3);
        }
      }
    }
  }
  const carbonAlbedo = new THREE.CanvasTexture(carbonCanvas);
  carbonAlbedo.colorSpace = THREE.SRGBColorSpace;
  carbonAlbedo.wrapS = THREE.RepeatWrapping;
  carbonAlbedo.wrapT = THREE.RepeatWrapping;
  carbonAlbedo.repeat.set(10, 10);
  carbonAlbedo.anisotropy = safeAniso;

  // 5) Soft radial contact shadow plane texture
  const shadowCanvas = document.createElement('canvas');
  shadowCanvas.width = 256;
  shadowCanvas.height = 256;
  const sCtx = shadowCanvas.getContext('2d');
  if (sCtx) {
    const grad = sCtx.createRadialGradient(128, 128, 12, 128, 128, 124);
    grad.addColorStop(0, 'rgba(0,0,0,0.88)');
    grad.addColorStop(0.55, 'rgba(0,0,0,0.44)');
    grad.addColorStop(0.82, 'rgba(0,0,0,0.12)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    sCtx.fillStyle = grad;
    sCtx.fillRect(0, 0, 256, 256);
  }
  const contactShadow = new THREE.CanvasTexture(shadowCanvas);

  return {
    brushedBump,
    tarmacAlbedo,
    tarmacBump,
    epoxyAlbedo,
    carbonAlbedo,
    contactShadow,
    dispose: () => {
      brushedBump.dispose();
      tarmacAlbedo.dispose();
      tarmacBump.dispose();
      epoxyAlbedo.dispose();
      carbonAlbedo.dispose();
      contactShadow.dispose();
    },
  };
}

export interface StudioBuildPayload {
  unit: UnitSystem;
  carProfile?: CarProfile;
  carArchetype: VehicleWireframeModel;
  partFinish: PartFinishId;
  carPaint: CarPaintId;
  showRacingStripe: boolean;
  showShutLines?: boolean;
  showInteriorPanels?: boolean;
  escortGr4Kit?: boolean;
  bodyOpacity: number; // 0..1 (1 = solid car body, 0.28 = x-ray cutaway, 0 = bare chassis/cage)
  showCageInCar: boolean;
  cageInput?: CageAssemblyInput;
  cageResult?: CageAssemblyResult;
  tubeInput?: TubeBendInput;
  tubeResult?: TubeBendResult;
  bracketInput?: BracketDesignInput;
  bracketResult?: BracketDesignResult;
  sheetInput?: SheetBendInput;
  sheetResult?: SheetBendResult;
  rollingInput?: PlateRollInput;
  rollingResult?: PlateRollResult;
}

export interface BuiltStudioSubject {
  group: THREE.Group;
  shadowScaleX: number;
  shadowScaleZ: number;
  boundsRadius: number;
  centerY: number;
  title: string;
  subtitle: string;
  dispose: () => void;
}

export function inferArchetypeFromCarAndCage(
  carProfile?: CarProfile,
  cageInput?: CageAssemblyInput
): VehicleWireframeModel {
  const hay = `${carProfile?.name ?? ''} ${carProfile?.classOrSeries ?? ''}`.toLowerCase();
  if (hay.includes('mk1') || hay.includes('mexico') || hay.includes('bubble')) return 'escort-mk1';
  if (hay.includes('205') || hay.includes('peugeot') || hay.includes('pts')) return 'peugeot-205';
  if (hay.includes('miata') || hay.includes('mx-5') || hay.includes('mx5')) return 'miata-na-nb';
  if (hay.includes('locost') || hay.includes('haynes') || hay.includes('seven') || hay.includes('caterham')) {
    return 'haynes-locost';
  }
  if (hay.includes('escort') || hay.includes('mk2') || hay.includes('gr4') || hay.includes('group 4')) {
    return 'escort-mk2';
  }
  if (cageInput) {
    return getDefaultVehicleForTemplate(cageInput.templateId);
  }
  return 'escort-mk2';
}

function createPartMaterials(
  finishId: PartFinishId,
  textures: StudioTexturePack,
  trackMat: (m: THREE.Material) => void
) {
  const preset = PART_FINISH_PRESETS.find((p) => p.id === finishId) ?? PART_FINISH_PRESETS[0];
  const primary = new THREE.MeshPhysicalMaterial({
    color: preset.color,
    metalness: preset.metalness,
    roughness: preset.roughness,
    clearcoat: preset.clearcoat,
    clearcoatRoughness: preset.clearcoatRoughness,
    anisotropy: preset.anisotropy,
    iridescence: preset.iridescence ?? 0,
    iridescenceIOR: 1.35,
    ...(preset.useBrushedBump
      ? { bumpMap: textures.brushedBump, bumpScale: 0.008 }
      : {}),
  });

  const weldCollar = new THREE.MeshPhysicalMaterial({
    color: preset.weldCollarColor,
    metalness: Math.min(0.96, preset.metalness + 0.06),
    roughness: Math.max(0.18, preset.roughness - 0.05),
    iridescence: preset.weldIridescence ?? 0.25,
    iridescenceIOR: 1.4,
    clearcoat: 0.25,
    clearcoatRoughness: 0.2,
  });

  const darkAccent = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    metalness: 0.55,
    roughness: 0.48,
  });

  trackMat(primary);
  trackMat(weldCollar);
  trackMat(darkAccent);
  return { primary, weldCollar, darkAccent, preset };
}

/** Normalize a group so its largest span equals `targetSpan` and its bottom sits flush at Y = 0 */
function normalizeAndGroundGroup(group: THREE.Group, targetSpan: number): {
  shadowScaleX: number;
  shadowScaleZ: number;
  boundsRadius: number;
  centerY: number;
} {
  group.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(group);
  if (box.isEmpty()) {
    return { shadowScaleX: 2.2, shadowScaleZ: 2.2, boundsRadius: 1.6, centerY: 0.6 };
  }
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);

  const maxSpan = Math.max(size.x, size.y, size.z, 0.001);
  const scale = targetSpan / maxSpan;
  group.scale.multiplyScalar(scale);
  group.position.set(
    -center.x * scale,
    -box.min.y * scale,
    -center.z * scale
  );
  group.updateMatrixWorld(true);

  const normBox = new THREE.Box3().setFromObject(group);
  const normSize = new THREE.Vector3();
  const normCenter = new THREE.Vector3();
  normBox.getSize(normSize);
  normBox.getCenter(normCenter);

  return {
    shadowScaleX: Math.max(1.2, normSize.x * 1.42),
    shadowScaleZ: Math.max(1.2, normSize.z * 1.42),
    boundsRadius: Math.max(0.85, normSize.length() * 0.5),
    centerY: Math.max(0.18, normCenter.y),
  };
}

/** Build a live 3D rollcage mesh group in exact shared vehicle millimeter coordinates (+X forward, +Y up, -Z driver side) */
function buildCageGeometryGroup(
  cageResult: CageAssemblyResult,
  unit: UnitSystem,
  primaryMat: THREE.Material,
  weldMat: THREE.Material,
  plateMat: THREE.Material,
  trackGeo: (g: THREE.BufferGeometry) => void,
  rideHeightMm = 0
): THREE.Group {
  const scaleToMm = unit === 'in' ? 25.4 : 1;
  const g = new THREE.Group();
  const toScene = (p: { x: number; y: number; z: number }) =>
    new THREE.Vector3(p.x * scaleToMm, rideHeightMm + p.z * scaleToMm, -p.y * scaleToMm);

  for (const m of cageResult.members) {
    const rawPts = m.points3D;
    if (!rawPts || rawPts.length < 2) continue;
    const pts = rawPts.map(toScene);
    const radius = Math.max(6, (m.spec.outerDiameter * scaleToMm) / 2);

    // Build smooth segmented centerline with rounded bends
    if (pts.length === 2) {
      const dir = new THREE.Vector3().subVectors(pts[1], pts[0]);
      const len = dir.length();
      if (len < 1) continue;
      const cyl = new THREE.CylinderGeometry(radius, radius, len, 20, 1);
      trackGeo(cyl);
      const mesh = new THREE.Mesh(cyl, primaryMat);
      mesh.position.copy(pts[0]).add(pts[1]).multiplyScalar(0.5);
      mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      g.add(mesh);
    } else {
      const curvePath = new THREE.CurvePath<THREE.Vector3>();
      for (let i = 0; i < pts.length - 1; i++) {
        if (pts[i].distanceTo(pts[i + 1]) > 0.5) {
          curvePath.add(new THREE.LineCurve3(pts[i], pts[i + 1]));
        }
      }
      if (curvePath.curves.length > 0) {
        const segs = Math.max(24, pts.length * 8);
        const tubeGeo = new THREE.TubeGeometry(curvePath, segs, radius, 20, false);
        trackGeo(tubeGeo);
        const mesh = new THREE.Mesh(tubeGeo, primaryMat);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        g.add(mesh);
      }
    }

    // Add TIG weld collar rings at start and end junctions
    const startDir = new THREE.Vector3().subVectors(pts[1], pts[0]);
    if (startDir.length() > 1) {
      startDir.normalize();
      const ringGeo = new THREE.TorusGeometry(radius * 1.03, Math.max(1.8, radius * 0.14), 10, 20);
      trackGeo(ringGeo);
      const ringA = new THREE.Mesh(ringGeo, weldMat);
      ringA.position.copy(pts[0]).addScaledVector(startDir, radius * 0.55);
      ringA.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), startDir);
      ringA.castShadow = true;
      g.add(ringA);
    }

    const lastIdx = pts.length - 1;
    const endDir = new THREE.Vector3().subVectors(pts[lastIdx - 1], pts[lastIdx]);
    if (endDir.length() > 1) {
      endDir.normalize();
      const ringGeo = new THREE.TorusGeometry(radius * 1.03, Math.max(1.8, radius * 0.14), 10, 20);
      trackGeo(ringGeo);
      const ringB = new THREE.Mesh(ringGeo, weldMat);
      ringB.position.copy(pts[lastIdx]).addScaledVector(endDir, radius * 0.55);
      ringB.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), endDir);
      ringB.castShadow = true;
      g.add(ringB);
    }
  }

  // Add FIA mounting footplates under the lowest nodes
  const cageBox = new THREE.Box3().setFromObject(g);
  if (!cageBox.isEmpty()) {
    const floorY = cageBox.min.y;
    const placedFootplates: THREE.Vector3[] = [];
    for (const m of cageResult.members) {
      if (!m.points3D || m.points3D.length < 2) continue;
      for (const end of [m.points3D[0], m.points3D[m.points3D.length - 1]]) {
        const v = toScene(end);
        if (v.y <= floorY + 65) {
          const tooClose = placedFootplates.some((p) => p.distanceTo(v) < 120);
          if (!tooClose) {
            placedFootplates.push(v);
            const plateGeo = new THREE.BoxGeometry(115, 5, 115);
            trackGeo(plateGeo);
            const plate = new THREE.Mesh(plateGeo, plateMat);
            plate.position.set(v.x, floorY + 2.5, v.z);
            plate.castShadow = true;
            plate.receiveShadow = true;
            g.add(plate);
          }
        }
      }
    }
  }

  return g;
}

function getVehicleRideHeightMm(arch: VehicleWireframeModel): number {
  switch (arch) {
    case 'escort-mk1':
    case 'escort-mk2':
      return 135;
    case 'peugeot-205':
      return 130;
    case 'miata-na-nb':
      return 110;
    case 'haynes-locost':
      return 120;
  }
}

const DEFAULT_STUDIO_CAGE_DIMS: CageDimensions = {
  width: 1260,
  roofWidth: 1050,
  height: 1120,
  cabinLength: 1000,
  frontLength: 900,
  rearLength: 1000,
  windshieldRakeDeg: 36,
  harnessHeight: 460,
};

/**
 * Build a millimeter-accurate motorsport concept car directly from the sculpted
 * `vehicleWireframes.ts` coachwork geometry + `vehicleInternalPanels3d.ts` steel tub
 * + exact millimeter-aligned live 3D Rollcage.
 */
function buildCarConceptSubject(
  payload: StudioBuildPayload,
  textures: StudioTexturePack,
  trackGeo: (g: THREE.BufferGeometry) => void,
  trackMat: (m: THREE.Material) => void
): BuiltStudioSubject {
  const root = new THREE.Group();
  const profile = payload.carProfile;
  const arch = payload.carArchetype;
  const paintPreset = CAR_PAINT_PRESETS.find((p) => p.id === payload.carPaint) ?? CAR_PAINT_PRESETS[0];

  const rideHeightMm = getVehicleRideHeightMm(arch);
  const hasCageDims = Boolean(payload.cageInput?.dimensions);
  const effectiveDims: CageDimensions = payload.cageInput?.dimensions ?? DEFAULT_STUDIO_CAGE_DIMS;
  const effectiveUnitScale = hasCageDims && payload.unit === 'in' ? 25.4 : 1.0;

  const isCutaway = payload.bodyOpacity < 0.98;
  const isBareShell = payload.bodyOpacity <= 0.04;

  // PBR Studio Coachwork Materials (DoubleSide for crisp lofted sheet-metal panels)
  const bodyPaintMat = new THREE.MeshPhysicalMaterial({
    color: paintPreset.color,
    metalness: paintPreset.metalness,
    roughness: paintPreset.roughness,
    clearcoat: paintPreset.clearcoat,
    clearcoatRoughness: paintPreset.clearcoatRoughness,
    side: THREE.DoubleSide,
    transparent: isCutaway,
    opacity: Math.max(0.06, payload.bodyOpacity),
    depthWrite: !isCutaway,
    ...(paintPreset.id === 'raw-shell'
      ? { bumpMap: textures.brushedBump, bumpScale: 0.006 }
      : {}),
  });

  const stripeMat = new THREE.MeshPhysicalMaterial({
    color: paintPreset.stripeColor,
    metalness: 0.16,
    roughness: 0.2,
    clearcoat: 0.92,
    clearcoatRoughness: 0.08,
    side: THREE.DoubleSide,
    transparent: isCutaway,
    opacity: Math.max(0.08, payload.bodyOpacity),
    depthWrite: !isCutaway,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });

  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x0b1320,
    metalness: 0.12,
    roughness: 0.05,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: isCutaway ? Math.min(0.24, payload.bodyOpacity * 0.58) : 0.62,
    depthWrite: false,
  });

  const trimBlackMat = new THREE.MeshStandardMaterial({
    color: 0x161b23,
    metalness: 0.22,
    roughness: 0.54,
    side: THREE.DoubleSide,
  });

  const tireMat = new THREE.MeshStandardMaterial({
    color: 0x181a1f,
    metalness: 0.04,
    roughness: 0.86,
  });

  const wheelAlloyMat = new THREE.MeshPhysicalMaterial({
    color: paintPreset.wheelColor,
    metalness: 0.9,
    roughness: 0.2,
    clearcoat: 0.45,
    clearcoatRoughness: 0.12,
  });

  const rimLipMat = new THREE.MeshPhysicalMaterial({
    color: 0xe6ecf5,
    metalness: 0.96,
    roughness: 0.12,
    clearcoat: 0.5,
  });

  const discSteelMat = new THREE.MeshPhysicalMaterial({
    color: 0xaab3be,
    metalness: 0.92,
    roughness: 0.28,
    bumpMap: textures.brushedBump,
    bumpScale: 0.006,
  });

  const caliperMat = new THREE.MeshPhysicalMaterial({
    color: paintPreset.caliperColor,
    metalness: 0.4,
    roughness: 0.24,
    clearcoat: 0.9,
  });

  const headlightMat = new THREE.MeshStandardMaterial({
    color: 0xfff9ea,
    emissive: 0xfff0c8,
    emissiveIntensity: 1.15,
    roughness: 0.1,
    metalness: 0.1,
    side: THREE.DoubleSide,
  });

  const taillightMat = new THREE.MeshStandardMaterial({
    color: 0xb91c1c,
    emissive: 0xdc2626,
    emissiveIntensity: 0.85,
    roughness: 0.18,
    metalness: 0.1,
    side: THREE.DoubleSide,
  });

  const indicatorMat = new THREE.MeshStandardMaterial({
    color: 0xd97706,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.65,
    roughness: 0.2,
    metalness: 0.08,
    side: THREE.DoubleSide,
  });

  const chromeMat = new THREE.MeshPhysicalMaterial({
    color: 0xe6edf6,
    metalness: 0.98,
    roughness: 0.08,
    clearcoat: 0.4,
    side: THREE.DoubleSide,
  });

  const shutLineMat = new THREE.LineBasicMaterial({
    color: 0x0a0f18,
    transparent: true,
    opacity: isCutaway ? 0.42 : 0.24,
    depthWrite: false,
  });

  [
    bodyPaintMat,
    stripeMat,
    glassMat,
    trimBlackMat,
    tireMat,
    wheelAlloyMat,
    rimLipMat,
    discSteelMat,
    caliperMat,
    headlightMat,
    taillightMat,
    indicatorMat,
    chromeMat,
    shutLineMat,
  ].forEach(trackMat);

  const studioMaterials: VehicleStudioMaterials = {
    paint: bodyPaintMat,
    stripe: stripeMat,
    glass: glassMat,
    trim: trimBlackMat,
    chrome: chromeMat,
    headlight: headlightMat,
    taillight: taillightMat,
    indicator: indicatorMat,
    tire: tireMat,
    wheelAlloy: wheelAlloyMat,
    rimLip: rimLipMat,
    discSteel: discSteelMat,
    caliper: caliperMat,
    shutLine: shutLineMat,
    showShutLines: payload.showShutLines ?? true,
    showRacingStripe: payload.showRacingStripe,
    escortGr4Kit: payload.escortGr4Kit ?? true,
    isBareShell,
    castShadow: !isCutaway,
  };

  // --- PART 1: Exact Millimeter Sculpted Coachwork, Glass, Lamps, Arches & Wheels ---
  const bodyScene = buildVehicleWireframe(arch, effectiveDims, effectiveUnitScale, {
    showWheels: true,
    templateId: payload.cageInput?.templateId,
    studioMaterials,
  });
  bodyScene.group.position.y = rideHeightMm;
  root.add(bodyScene.group);
  bodyScene.geometries.forEach(trackGeo);
  bodyScene.materials.forEach(trackMat);

  // --- PART 2: Authentic Internal Steel Floorpan, Bulkheads, Tunnel & Engine Bay ---
  const showInterior = payload.showInteriorPanels ?? true;
  if (showInterior || isBareShell) {
    const internalScene = buildVehicleInternalPanels3D(
      arch,
      effectiveDims,
      effectiveUnitScale,
      {
        rideHeightMm,
        templateId: payload.cageInput?.templateId,
        isEscortPrep: false,
        includeEngineBay: true,
        includeCabin: true,
        includeBoot: true,
      }
    );
    root.add(internalScene.group);
    internalScene.geometries.forEach(trackGeo);
    internalScene.materials.forEach(trackMat);
  }

  // --- PART 3: Exact Millimeter-Aligned Live 3D Rollcage Inside the Cabin ---
  if (payload.showCageInCar && payload.cageResult && payload.cageResult.members.length > 0) {
    const { primary, weldCollar, darkAccent } = createPartMaterials(
      payload.partFinish,
      textures,
      trackMat
    );
    const cageGroup = buildCageGeometryGroup(
      payload.cageResult,
      payload.unit,
      primary,
      weldCollar,
      darkAccent,
      trackGeo,
      rideHeightMm
    );
    root.add(cageGroup);
  }

  const metrics = normalizeAndGroundGroup(root, 4.1);
  const archInfo = VEHICLE_WIREFRAME_OPTIONS.find((o) => o.id === arch);
  return {
    group: root,
    ...metrics,
    title: profile?.name || archInfo?.name || 'Motorsport Concept Build',
    subtitle: `${archInfo?.badge ?? arch.toUpperCase()} · ${paintPreset.label}${payload.showCageInCar && payload.cageResult ? ` · ${payload.cageResult.members.length}-Tube Cage` : ''}`,
    dispose: () => {},
  };
}

function buildTubeSubject(
  payload: StudioBuildPayload,
  textures: StudioTexturePack,
  trackGeo: (g: THREE.BufferGeometry) => void,
  trackMat: (m: THREE.Material) => void
): BuiltStudioSubject {
  const root = new THREE.Group();
  const { primary, weldCollar, preset } = createPartMaterials(
    payload.partFinish,
    textures,
    trackMat
  );

  const input = payload.tubeInput;
  const res = payload.tubeResult;
  if (input && res && res.centerline3D.length >= 2) {
    const pts = res.centerline3D.map((p) => new THREE.Vector3(p.x, p.z, p.y));
    const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal', 0.15);
    const radius = Math.max(1, input.outerDiameter * 0.5);
    const segs = Math.max(64, pts.length * 4);
    const tubeGeo = new THREE.TubeGeometry(curve, segs, radius, 28, false);
    trackGeo(tubeGeo);
    const tubeMesh = new THREE.Mesh(tubeGeo, primary);
    tubeMesh.castShadow = true;
    tubeMesh.receiveShadow = true;
    root.add(tubeMesh);

    // Hollow dark bore end caps for realism
    const boreMat = new THREE.MeshStandardMaterial({ color: 0x0b0f16, roughness: 0.9, metalness: 0.2 });
    trackMat(boreMat);
    const innerR = Math.max(0.5, radius - input.wallThickness);
    for (const [pA, pB] of [
      [pts[0], pts[1]],
      [pts[pts.length - 1], pts[pts.length - 2]],
    ]) {
      const d = new THREE.Vector3().subVectors(pB, pA).normalize();
      const ringGeo = new THREE.RingGeometry(innerR, radius, 28);
      trackGeo(ringGeo);
      const cap = new THREE.Mesh(ringGeo, primary);
      cap.position.copy(pA);
      cap.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), d.clone().negate());
      root.add(cap);

      const boreGeo = new THREE.CircleGeometry(innerR * 0.98, 24);
      trackGeo(boreGeo);
      const bore = new THREE.Mesh(boreGeo, boreMat);
      bore.position.copy(pA).addScaledVector(d, 0.2);
      bore.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), d.clone().negate());
      root.add(bore);
    }

    // Add authentic TIG weld seam rings for pie-cut or preformed-weld runners!
    const weldStations =
      res.pieCutPlan?.weldSeamStations ?? res.preformedPlan?.weldSeamStations ?? [];
    for (const st of weldStations) {
      const pos = new THREE.Vector3(st.pos.x, st.pos.z, st.pos.y);
      const tan = new THREE.Vector3(st.tangent.x, st.tangent.z, st.tangent.y).normalize();
      const ringGeo = new THREE.TorusGeometry(radius * 1.015, Math.max(0.8, input.wallThickness * 0.42), 10, 28);
      trackGeo(ringGeo);
      const ring = new THREE.Mesh(ringGeo, weldCollar);
      ring.position.copy(pos);
      ring.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), tan);
      ring.castShadow = true;
      root.add(ring);
    }
  }

  const metrics = normalizeAndGroundGroup(root, 3.2);
  return {
    group: root,
    ...metrics,
    title: `3D Bent Tube — ${preset.label}`,
    subtitle: input && res
      ? `Ø${input.outerDiameter.toFixed(1)} × ${input.wallThickness.toFixed(1)} ${payload.unit} · ${res.bends.length} Bends · Cut ${res.totalCutLength.toFixed(1)} ${payload.unit}`
      : 'Tube Routing Studio Render',
    dispose: () => {},
  };
}

function buildBracketSubject(
  payload: StudioBuildPayload,
  textures: StudioTexturePack,
  trackGeo: (g: THREE.BufferGeometry) => void,
  trackMat: (m: THREE.Material) => void
): BuiltStudioSubject {
  const root = new THREE.Group();
  const { primary, preset } = createPartMaterials(payload.partFinish, textures, trackMat);
  const input = payload.bracketInput;
  const res = payload.bracketResult;

  if (input && res && res.flatOutlinePts.length >= 3) {
    const t = Math.max(0.8, input.thickness);
    const makePlateShape = (
      pts: Array<{ x: number; y: number }>,
      holes: Array<{ x: number; y: number; dia: number }>
    ) => {
      const sh = new THREE.Shape();
      sh.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i++) sh.lineTo(pts[i].x, pts[i].y);
      sh.closePath();
      for (const h of holes) {
        if (h.dia > 0.2) {
          const hp = new THREE.Path();
          hp.absarc(h.x, h.y, h.dia * 0.5, 0, Math.PI * 2, true);
          sh.holes.push(hp);
        }
      }
      return sh;
    };

    const bevel = Math.min(t * 0.16, 0.8);

    if (input.bracketType === 'clevis-u') {
      // Base plate + two folded upright ears with exact bolt holes
      const w = input.clevisInsideGap;
      const baseLen = input.width;
      const earH = input.height;
      const baseGeo = new THREE.BoxGeometry(w + 2 * t, t, baseLen);
      trackGeo(baseGeo);
      const base = new THREE.Mesh(baseGeo, primary);
      base.position.set(0, t * 0.5, 0);
      base.castShadow = true;
      base.receiveShadow = true;
      root.add(base);

      // Upright ear shape with rounded top & bolt hole
      const halfBase = baseLen * 0.5;
      const earShape = new THREE.Shape();
      earShape.moveTo(-halfBase, 0);
      earShape.lineTo(halfBase, 0);
      earShape.lineTo(halfBase, Math.max(t, earH - halfBase * 0.65));
      earShape.absarc(0, Math.max(t, earH - halfBase * 0.65), halfBase, 0, Math.PI, false);
      earShape.closePath();

      const boltR = Math.max(1, input.boltHoleDia * 0.5);
      const holeCy = Math.max(boltR + t, earH - halfBase * 0.65);
      const holePath = new THREE.Path();
      holePath.absarc(0, holeCy, boltR, 0, Math.PI * 2, true);
      earShape.holes.push(holePath);

      const earGeo = new THREE.ExtrudeGeometry(earShape, {
        depth: t,
        bevelEnabled: true,
        bevelThickness: bevel,
        bevelSize: bevel,
        bevelSegments: 2,
      });
      earGeo.rotateY(Math.PI / 2);
      earGeo.computeVertexNormals();
      trackGeo(earGeo);

      for (const side of [-1, 1]) {
        const ear = new THREE.Mesh(earGeo, primary);
        ear.position.set(side * (w * 0.5 + (side > 0 ? 0 : t)), t, 0);
        ear.castShadow = true;
        ear.receiveShadow = true;
        root.add(ear);
      }
    } else if (input.bracketType === 'l-bracket') {
      // Base flange + 90-deg upright flange
      const legW = input.width;
      const baseLen = input.baseLegLength;
      const earH = input.height;
      const baseShape = makePlateShape(
        [
          { x: -legW * 0.5, y: 0 },
          { x: legW * 0.5, y: 0 },
          { x: legW * 0.5, y: baseLen },
          { x: -legW * 0.5, y: baseLen },
        ],
        res.flatHoles
          .filter((h) => h.y < baseLen)
          .map((h) => ({
            x: h.x - res.flatBlankWidth * 0.5,
            y: h.y,
            dia: h.dia,
          }))
      );
      const baseGeo = new THREE.ExtrudeGeometry(baseShape, {
        depth: t,
        bevelEnabled: true,
        bevelThickness: bevel,
        bevelSize: bevel,
        bevelSegments: 2,
      });
      baseGeo.rotateX(Math.PI / 2);
      trackGeo(baseGeo);
      const baseMesh = new THREE.Mesh(baseGeo, primary);
      baseMesh.position.y = t;
      baseMesh.castShadow = true;
      baseMesh.receiveShadow = true;
      root.add(baseMesh);

      const wallShape = makePlateShape(
        [
          { x: -legW * 0.5, y: 0 },
          { x: legW * 0.5, y: 0 },
          { x: legW * 0.5, y: earH },
          { x: -legW * 0.5, y: earH },
        ],
        [{ x: 0, y: earH * 0.55, dia: input.boltHoleDia }]
      );
      const wallGeo = new THREE.ExtrudeGeometry(wallShape, {
        depth: t,
        bevelEnabled: true,
        bevelThickness: bevel,
        bevelSize: bevel,
        bevelSegments: 2,
      });
      trackGeo(wallGeo);
      const wallMesh = new THREE.Mesh(wallGeo, primary);
      wallMesh.position.set(0, 0, -t);
      wallMesh.castShadow = true;
      wallMesh.receiveShadow = true;
      root.add(wallMesh);
    } else {
      // Extruded flat / tab / corner-gusset / saddle-gusset directly from exact computed outline + holes
      const sh = makePlateShape(res.flatOutlinePts, res.flatHoles);
      const plateGeo = new THREE.ExtrudeGeometry(sh, {
        depth: t,
        bevelEnabled: true,
        bevelThickness: bevel,
        bevelSize: bevel,
        bevelSegments: 3,
      });
      plateGeo.computeVertexNormals();
      trackGeo(plateGeo);
      const mesh = new THREE.Mesh(plateGeo, primary);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      root.add(mesh);
    }
  }

  const metrics = normalizeAndGroundGroup(root, 2.5);
  return {
    group: root,
    ...metrics,
    title: `3D Bracket — ${preset.label}`,
    subtitle: input && res
      ? `${input.bracketType.replace(/-/g, ' ').toUpperCase()} · T=${input.thickness}${payload.unit} · ${res.flatHoles.length} Holes`
      : 'Bracket Studio Render',
    dispose: () => {},
  };
}

function buildSheetSubject(
  payload: StudioBuildPayload,
  textures: StudioTexturePack,
  trackGeo: (g: THREE.BufferGeometry) => void,
  trackMat: (m: THREE.Material) => void
): BuiltStudioSubject {
  const root = new THREE.Group();
  const { primary, preset } = createPartMaterials(payload.partFinish, textures, trackMat);
  const input = payload.sheetInput;
  const res = payload.sheetResult;

  if (input && res && res.formedOuterProfile.length >= 2 && res.formedInnerProfile.length >= 2) {
    const sh = new THREE.Shape();
    sh.moveTo(res.formedOuterProfile[0].x, res.formedOuterProfile[0].y);
    for (let i = 1; i < res.formedOuterProfile.length; i++) {
      sh.lineTo(res.formedOuterProfile[i].x, res.formedOuterProfile[i].y);
    }
    for (let i = res.formedInnerProfile.length - 1; i >= 0; i--) {
      sh.lineTo(res.formedInnerProfile[i].x, res.formedInnerProfile[i].y);
    }
    sh.closePath();

    const width = Math.max(input.thickness * 4, input.bendWidth);
    const bevel = Math.min(input.thickness * 0.14, 0.5);
    const geo = new THREE.ExtrudeGeometry(sh, {
      depth: width,
      bevelEnabled: true,
      bevelThickness: bevel,
      bevelSize: bevel,
      bevelSegments: 2,
    });
    geo.computeVertexNormals();
    trackGeo(geo);

    const mesh = new THREE.Mesh(geo, primary);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    root.add(mesh);
  }

  const metrics = normalizeAndGroundGroup(root, 3.0);
  return {
    group: root,
    ...metrics,
    title: `Folded Sheet Metal — ${preset.label}`,
    subtitle: input && res
      ? `T=${input.thickness}${payload.unit} × W=${input.bendWidth}${payload.unit} · ${res.bends.length} Bends · Flat ${res.totalFlatLength.toFixed(1)}${payload.unit}`
      : 'Sheet Metal Studio Render',
    dispose: () => {},
  };
}

function buildRollingSubject(
  payload: StudioBuildPayload,
  textures: StudioTexturePack,
  trackGeo: (g: THREE.BufferGeometry) => void,
  trackMat: (m: THREE.Material) => void
): BuiltStudioSubject {
  const root = new THREE.Group();
  const { primary, preset } = createPartMaterials(payload.partFinish, textures, trackMat);
  const input = payload.rollingInput;
  const res = payload.rollingResult;

  if (input && res) {
    const t = Math.max(0.5, input.thickness);
    const h = Math.max(t * 2, input.length);
    const rOuterBot = res.majorOD * 0.5;
    const rInnerBot = Math.max(0.5, res.majorID * 0.5);
    const rOuterTop = input.profileType === 'cone' ? res.minorOD * 0.5 : rOuterBot;
    const rInnerTop = input.profileType === 'cone' ? Math.max(0.5, res.minorID * 0.5) : rInnerBot;

    const sweepRad =
      input.profileType === 'arc-segment'
        ? (Math.min(358, Math.max(20, input.sweepAngleDeg)) * Math.PI) / 180
        : input.weldRootGap > 0.01
          ? Math.max(0.4, Math.PI * 2 - input.weldRootGap / Math.max(rOuterBot, 1))
          : Math.PI * 2;

    // Build exact hollow frustum / rolled cylinder wall as a LatheGeometry cross-section!
    const profilePts = [
      new THREE.Vector2(rInnerBot, 0),
      new THREE.Vector2(rOuterBot, 0),
      new THREE.Vector2(rOuterTop, h),
      new THREE.Vector2(rInnerTop, h),
      new THREE.Vector2(rInnerBot, 0),
    ];
    const latheGeo = new THREE.LatheGeometry(profilePts, 56, 0, sweepRad);
    latheGeo.computeVertexNormals();
    trackGeo(latheGeo);
    const mesh = new THREE.Mesh(latheGeo, primary);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    root.add(mesh);

    // If open seam, cap the two longitudinal cut faces so wall thickness looks completely solid
    if (sweepRad < Math.PI * 2 - 0.005) {
      for (const ang of [0, sweepRad]) {
        const capShape = new THREE.Shape();
        capShape.moveTo(rInnerBot, 0);
        capShape.lineTo(rOuterBot, 0);
        capShape.lineTo(rOuterTop, h);
        capShape.lineTo(rInnerTop, h);
        capShape.closePath();
        const capGeo = new THREE.ShapeGeometry(capShape);
        trackGeo(capGeo);
        const capMat = primary.clone();
        capMat.side = THREE.DoubleSide;
        trackMat(capMat);
        const capMesh = new THREE.Mesh(capGeo, capMat);
        capMesh.rotation.y = -ang + Math.PI / 2;
        root.add(capMesh);
      }
    }
  }

  const metrics = normalizeAndGroundGroup(root, 2.8);
  return {
    group: root,
    ...metrics,
    title: `Rolled ${input?.profileType === 'cone' ? 'Conical Reducer' : input?.profileType === 'arc-segment' ? 'Arc Shell' : 'Cylinder'} — ${preset.label}`,
    subtitle: input && res
      ? `Ø${res.majorOD.toFixed(1)}${input.profileType === 'cone' ? ` → Ø${res.minorOD.toFixed(1)}` : ''} × L=${input.length}${payload.unit} · T=${input.thickness}${payload.unit}`
      : 'Plate Rolling Studio Render',
    dispose: () => {},
  };
}

export function buildStudioSubject(
  subjectId: StudioSubjectId,
  payload: StudioBuildPayload,
  textures: StudioTexturePack
): BuiltStudioSubject {
  const trackedGeos: THREE.BufferGeometry[] = [];
  const trackedMats: THREE.Material[] = [];
  const trackGeo = (g: THREE.BufferGeometry) => trackedGeos.push(g);
  const trackMat = (m: THREE.Material) => trackedMats.push(m);

  let built: BuiltStudioSubject;
  switch (subjectId) {
    case 'car-concept':
      built = buildCarConceptSubject(payload, textures, trackGeo, trackMat);
      break;
    case 'cage': {
      const root = new THREE.Group();
      const { primary, weldCollar, darkAccent, preset } = createPartMaterials(
        payload.partFinish,
        textures,
        trackMat
      );
      if (payload.cageResult) {
        const g = buildCageGeometryGroup(
          payload.cageResult,
          payload.unit,
          primary,
          weldCollar,
          darkAccent,
          trackGeo
        );
        root.add(g);
      }
      const metrics = normalizeAndGroundGroup(root, 3.4);
      built = {
        group: root,
        ...metrics,
        title: `3D Rollcage Assembly — ${preset.label}`,
        subtitle: payload.cageResult
          ? `${payload.cageResult.members.length} Tubes · ${payload.cageResult.totalBends} Bends · ${payload.cageResult.totalWeightKg.toFixed(1)} kg`
          : 'Rollcage Studio Render',
        dispose: () => {},
      };
      break;
    }
    case 'tube':
      built = buildTubeSubject(payload, textures, trackGeo, trackMat);
      break;
    case 'bracket':
      built = buildBracketSubject(payload, textures, trackGeo, trackMat);
      break;
    case 'sheet':
      built = buildSheetSubject(payload, textures, trackGeo, trackMat);
      break;
    case 'rolling':
      built = buildRollingSubject(payload, textures, trackGeo, trackMat);
      break;
  }

  built.dispose = () => {
    for (const g of trackedGeos) g.dispose();
    for (const m of trackedMats) m.dispose();
  };
  return built;
}

export function getStudioCameraPreset(
  preset: StudioCameraPresetId,
  boundsRadius: number,
  centerY: number,
  subject: StudioSubjectId = 'car-concept'
): { position: [number, number, number]; target: [number, number, number] } {
  const d = Math.max(2.6, boundsRadius * 2.48);
  const tgt: [number, number, number] = [0, centerY, 0];
  const isVehicleOriented = subject === 'car-concept' || subject === 'cage';

  if (isVehicleOriented) {
    // Vehicle & Rollcage face +X (front nose = +X, driver side = -Z, passenger side = +Z)
    switch (preset) {
      case 'hero-34':
        return { position: [d * 0.86, centerY + d * 0.28, d * 0.72], target: tgt };
      case 'low-front':
        return { position: [d * 1.06, Math.max(0.28, centerY * 0.62), d * 0.36], target: tgt };
      case 'side':
        return { position: [0.02, centerY + d * 0.06, d * 1.18], target: tgt };
      case 'rear-34':
        return { position: [-d * 0.86, centerY + d * 0.28, -d * 0.74], target: tgt };
      case 'overhead':
        return { position: [d * 0.42, centerY + d * 1.16, d * 0.26], target: tgt };
      case 'closeup':
        return { position: [d * 0.56, centerY + d * 0.2, d * 0.48], target: tgt };
    }
  }

  switch (preset) {
    case 'hero-34':
      return { position: [d * 0.78, centerY + d * 0.34, d * 0.86], target: tgt };
    case 'low-front':
      return { position: [d * 0.38, Math.max(0.32, centerY * 0.65), d * 1.05], target: tgt };
    case 'side':
      return { position: [d * 1.18, centerY + d * 0.08, 0.02], target: tgt };
    case 'rear-34':
      return { position: [-d * 0.78, centerY + d * 0.32, -d * 0.88], target: tgt };
    case 'overhead':
      return { position: [d * 0.2, centerY + d * 1.18, d * 0.42], target: tgt };
    case 'closeup':
      return { position: [d * 0.52, centerY + d * 0.24, d * 0.56], target: tgt };
  }
}
