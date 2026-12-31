import * as THREE from 'three';
import {
  CageDimensions,
  CageTemplateId,
  ComputedCageMember,
  EscortArchFlareType,
  EscortBrakeSystemType,
  EscortDrivelineAngleType,
  EscortEnginePreset,
  EscortExhaustFlexJointType,
  EscortExhaustMufflerType,
  EscortExhaustPlacementType,
  EscortExhaustRouteType,
  EscortFrontBumperStyle,
  EscortGearboxType,
  EscortPedalBoxType,
  EscortPropshaftSpecType,
  EscortRearLinkageType,
  EscortRearSpoilerFinish,
  EscortRearSpringType,
  SuggestedSolutionAction,
  UnitSystem,
  VehicleWheelDesign,
} from '../types/engineering';
import { resolveEscortGearboxType } from './escortEngineMockups3d';
import { getEscortArchFlareMetrics } from './escortMk2SolidRenderer3d';
import { calculateEscortPropshaftAnalysis } from './escortPropshaft3d';
import {
  buildPeriodWheelFace,
  getPeriodWheelDishFactor,
} from './periodWheels3d';

export type VehicleWireframeModel =
  | 'escort-mk1'
  | 'escort-mk2'
  | 'peugeot-205'
  | 'miata-na-nb'
  | 'haynes-locost'
  | 'rs200-groupb';

export interface VehicleWireframeOption {
  id: VehicleWireframeModel;
  name: string;
  badge: string;
  era: string;
  description: string;
  defaultForTemplates: CageTemplateId[];
}

export const VEHICLE_WIREFRAME_OPTIONS: VehicleWireframeOption[] = [
  {
    id: 'escort-mk1',
    name: 'Ford Escort Mk1 (Bubble Arch)',
    badge: 'Mk1 RS1600 / Mexico',
    era: '1968–1974',
    description: 'Iconic dogbone front grille, rounded bubble arches, classic coke-bottle coupe roofline',
    defaultForTemplates: [],
  },
  {
    id: 'escort-mk2',
    name: 'Ford Escort Mk2 (Group 4)',
    badge: 'Mk2 RS1800 Gr.4',
    era: '1975–1980',
    description: 'Boreham Works rally shell: slanted grille, boxy Gr.4 tarmac arches, RS ducktail spoiler',
    defaultForTemplates: ['escort-gr4', 'fia-6pt', 'street-4pt'],
  },
  {
    id: 'peugeot-205',
    name: 'Peugeot 205 GTI / Rallye (PTS)',
    badge: '205 PTS Group A',
    era: '1984–1994',
    description: 'PTS Works hot hatch: 3-slat lion grille, PTS wheel arch flares, flat roofline & tailgate spoiler',
    defaultForTemplates: ['peugeot-205-pts'],
  },
  {
    id: 'miata-na-nb',
    name: 'Mazda Miata / MX-5 (NA / NB)',
    badge: 'Spec Miata NA/NB',
    era: '1989–2005',
    description: 'Low roadster silhouette: pop-up/smooth hood, raked windshield frame, hardtop envelope & ducktail deck',
    defaultForTemplates: ['spec-miata', 'scca-6pt'],
  },
  {
    id: 'haynes-locost',
    name: 'Haynes Roadster / Locost 7',
    badge: 'Seven Spaceframe',
    era: 'Chris Gibbs / Champion',
    description: 'Minimalist roadster: tapered louvred bonnet, radiator nose cone, cycle wings & clamshell rear fenders',
    defaultForTemplates: ['haynes-roadster', 'locost-chassis'],
  },
  {
    id: 'rs200-groupb',
    name: 'RS200 Group B Clamshell Silhouette',
    badge: 'Mid-Engine Group B',
    era: '1984–1986 Homologation',
    description: 'Authentic Ghia/Evolution clamshell: flat bumper fascia with Hella lamps, raised twin headlamp pods, dual bonnet NACA ducts, flat Sierra glass & mirrors, twin-ear roof scoops & tall wrap-around spoiler (3,998 × 1,763 × 1,321 mm)',
    defaultForTemplates: ['rs200-spaceframe'],
  },
];

export function getDefaultVehicleForTemplate(templateId: CageTemplateId): VehicleWireframeModel {
  for (const opt of VEHICLE_WIREFRAME_OPTIONS) {
    if (opt.defaultForTemplates.includes(templateId)) {
      return opt.id;
    }
  }
  return 'escort-mk2';
}

export interface ClearanceZoneReport {
  zone: string;
  targetTube: string;
  clearanceMm: number;
  clearanceIn: number;
  status: 'clear' | 'tight' | 'interference';
  note: string;
  suggestedSolution?: SuggestedSolutionAction;
}

export interface VehicleClearanceReport {
  vehicleModel: VehicleWireframeModel;
  vehicleName: string;
  overallStatus: 'clear' | 'tight' | 'interference';
  minClearanceMm: number;
  minClearanceIn: number;
  zones: ClearanceZoneReport[];
}

export interface VehicleWireframeScene {
  group: THREE.Group;
  geometries: THREE.BufferGeometry[];
  materials: THREE.Material[];
}

export type OpaqueShellFinishId =
  | 'bare-steel'
  | 'black'
  | 'diamond-white'
  | 'signal-green-77'
  | 'java-green'
  | 'signal-green-76'
  | 'nordic-blue'
  | 'midnight-blue'
  | 'venetian-red'
  | 'signal-orange-77'
  | 'signal-orange-78'
  | 'terracotta-79'
  | 'signal-red-79'
  | 'signal-yellow-76'
  | 'cordoba-beige';

export interface OpaqueShellFinishSpec {
  id: OpaqueShellFinishId;
  label: string;
  hex: number;
  swatch: string;
  seamHex: number;
  metalness: number;
  roughness: number;
  isBareMetal?: boolean;
}

/**
 * Period-correct Ford UK Escort Mk2 (1975–80) RS2000 / RS1800 factory paint
 * palette (14 solid colours matching the period chart) plus Cold-Rolled Bare Steel.
 */
export const OPAQUE_SHELL_FINISH_OPTIONS: ReadonlyArray<OpaqueShellFinishSpec> = [
  {
    id: 'bare-steel',
    label: 'Bare Steel',
    hex: 0x9aa5b4,
    swatch: '#9aa5b4',
    seamHex: 0x334155,
    metalness: 0.76,
    roughness: 0.32,
    isBareMetal: true,
  },
  {
    id: 'black',
    label: 'Black',
    hex: 0x1a1e28,
    swatch: '#1a1e28',
    seamHex: 0x64748b,
    metalness: 0.1,
    roughness: 0.2,
  },
  {
    id: 'diamond-white',
    label: 'Diamond White',
    hex: 0xf4f6f8,
    swatch: '#f4f6f8',
    seamHex: 0x475569,
    metalness: 0.04,
    roughness: 0.22,
  },
  {
    id: 'signal-green-77',
    label: 'Signal Green 77',
    hex: 0x68c254,
    swatch: '#68c254',
    seamHex: 0x1b4014,
    metalness: 0.04,
    roughness: 0.22,
  },
  {
    id: 'java-green',
    label: 'Java Green',
    hex: 0x7b9c33,
    swatch: '#7b9c33',
    seamHex: 0x26330c,
    metalness: 0.04,
    roughness: 0.22,
  },
  {
    id: 'signal-green-76',
    label: 'Signal Green 76',
    hex: 0x649c26,
    swatch: '#649c26',
    seamHex: 0x1f330a,
    metalness: 0.04,
    roughness: 0.22,
  },
  {
    id: 'nordic-blue',
    label: 'Nordic Blue',
    hex: 0x8fb3cc,
    swatch: '#8fb3cc',
    seamHex: 0x2c4152,
    metalness: 0.06,
    roughness: 0.22,
  },
  {
    id: 'midnight-blue',
    label: 'Midnight Blue',
    hex: 0x222a33,
    swatch: '#222a33',
    seamHex: 0x64748b,
    metalness: 0.08,
    roughness: 0.22,
  },
  {
    id: 'venetian-red',
    label: 'Venetian Red',
    hex: 0xa62c24,
    swatch: '#a62c24',
    seamHex: 0x360c09,
    metalness: 0.05,
    roughness: 0.22,
  },
  {
    id: 'signal-orange-77',
    label: 'Signal Orange 77',
    hex: 0xf38118,
    swatch: '#f38118',
    seamHex: 0x4d2604,
    metalness: 0.04,
    roughness: 0.22,
  },
  {
    id: 'signal-orange-78',
    label: 'Signal Orange 78',
    hex: 0xf5a050,
    swatch: '#f5a050',
    seamHex: 0x523110,
    metalness: 0.04,
    roughness: 0.22,
  },
  {
    id: 'terracotta-79',
    label: 'Terracotta 79',
    hex: 0x973316,
    swatch: '#973316',
    seamHex: 0x361006,
    metalness: 0.05,
    roughness: 0.22,
  },
  {
    id: 'signal-red-79',
    label: 'Signal Red 79',
    hex: 0xea482f,
    swatch: '#ea482f',
    seamHex: 0x47120a,
    metalness: 0.04,
    roughness: 0.22,
  },
  {
    id: 'signal-yellow-76',
    label: 'Signal Yellow 76',
    hex: 0xf9eb30,
    swatch: '#f9eb30',
    seamHex: 0x4a4408,
    metalness: 0.04,
    roughness: 0.22,
  },
  {
    id: 'cordoba-beige',
    label: 'Cordoba Beige',
    hex: 0xbca98e,
    swatch: '#bca98e',
    seamHex: 0x3d352a,
    metalness: 0.04,
    roughness: 0.24,
  },
];

export function getOpaqueShellFinishSpec(
  id: OpaqueShellFinishId = 'bare-steel'
): OpaqueShellFinishSpec {
  return (
    OPAQUE_SHELL_FINISH_OPTIONS.find((opt) => opt.id === id) ??
    OPAQUE_SHELL_FINISH_OPTIONS[0]
  );
}

export type {
  EscortRearSpoilerFinish,
  EscortFrontBumperStyle,
  VehicleWheelDesign,
};

export interface EscortFrontBumperOption {
  id: EscortFrontBumperStyle;
  label: string;
  shortLabel: string;
}

export const ESCORT_FRONT_BUMPER_OPTIONS: EscortFrontBumperOption[] = [
  { id: 'none', label: 'None (Works Rally)', shortLabel: 'Off' },
  { id: 'satin-black', label: 'Mexico Satin Black', shortLabel: 'Black' },
  { id: 'chrome', label: 'Mexico Chrome', shortLabel: 'Chrome' },
];

export interface VehicleWheelDesignSpec {
  id: VehicleWheelDesign;
  label: string;
  shortLabel: string;
}

export const VEHICLE_WHEEL_DESIGN_OPTIONS: VehicleWheelDesignSpec[] = [
  { id: 'minilite', label: 'Minilite 8-Spoke', shortLabel: 'Minilite' },
  { id: 'rs-4spoke', label: 'Ford RS 4-Spoke', shortLabel: 'RS 4-Spoke' },
  { id: 'revolution-4spoke', label: 'Revolution 4-Spoke', shortLabel: 'Revolution' },
  { id: 'bbs-mesh', label: 'BBS Cross-Spoke', shortLabel: 'BBS Mesh' },
];

export type WheelWidthStaggerMode = 'square' | 'tarmac-stagger' | 'circuit-wide';

export const VEHICLE_WHEEL_STAGGER_OPTIONS: ReadonlyArray<{
  id: WheelWidthStaggerMode;
  label: string;
  shortLabel: string;
  description: string;
}> = [
  { id: 'square', label: 'Square (Equal F/R)', shortLabel: 'Square', description: 'Matching front and rear wheel widths for rally / neutral balance' },
  { id: 'tarmac-stagger', label: 'Tarmac Stagger (+Rear)', shortLabel: 'Stagger', description: 'Wider rear wheels & tyres tucked 10 mm inside arches (period RWD tarmac setup)' },
  { id: 'circuit-wide', label: 'Circuit Wide (++Rear)', shortLabel: 'Circuit', description: 'Aggressive extra-wide rear wheels & deep-dish lip for circuit / hillclimb' },
];

export interface EscortWheelTrackSpec {
  flareId: EscortArchFlareType;
  staggerMode: WheelWidthStaggerMode;
  tireRadiusMm: number;
  rimRadiusMm: number;
  tuckMm: number;
  archOuterHalfFrontMm: number;
  archOuterHalfRearMm: number;
  frontWheelWidthMm: number;
  rearWheelWidthMm: number;
  frontTrackHalfMm: number;
  rearTrackHalfMm: number;
}

/**
 * Single source of truth for Escort Mk1 / Mk2 wheel widths, arch-tucked tracks,
 * and wheel centerlines (mm). Exact 10 mm sidewall tuck inside the active arch flare.
 */
export function getEscortWheelTrackSpec(
  isMk1: boolean,
  archFlare: EscortArchFlareType = 'tarmac-1700',
  staggerMode: WheelWidthStaggerMode = 'tarmac-stagger'
): EscortWheelTrackSpec {
  const flareId: EscortArchFlareType = isMk1 ? 'forest-13' : archFlare;
  const tireRadiusMm = 310; // exact 620 mm rolling diameter (135 ride height + 175 = 310 -> y=0 ground)
  const rimRadiusMm = flareId === 'tarmac-wide' ? 190.5 : 165; // 15" on wide tarmac, 13" classic
  const archOuterHalfFrontMm =
    flareId === 'standard-steel' ? 797.5 : flareId === 'tarmac-wide' ? 867.5 : 850;
  const archOuterHalfRearMm =
    flareId === 'standard-steel' ? 797.5 : flareId === 'tarmac-wide' ? 937.5 : 850;
  const tuckMm = 10;

  let frontWheelWidthMm = 215;
  let rearWheelWidthMm = 215;
  if (flareId === 'standard-steel') {
    if (staggerMode === 'square') {
      frontWheelWidthMm = 195;
      rearWheelWidthMm = 195;
    } else if (staggerMode === 'circuit-wide') {
      frontWheelWidthMm = 185;
      rearWheelWidthMm = 215;
    } else {
      frontWheelWidthMm = 195;
      rearWheelWidthMm = 215;
    }
  } else if (flareId === 'tarmac-wide') {
    if (staggerMode === 'square') {
      frontWheelWidthMm = 245;
      rearWheelWidthMm = 245;
    } else if (staggerMode === 'circuit-wide') {
      frontWheelWidthMm = 255;
      rearWheelWidthMm = 315;
    } else {
      frontWheelWidthMm = 245;
      rearWheelWidthMm = 285;
    }
  } else {
    // Forest 13" / FIA Group 4 Tarmac 1,700 mm arches
    if (staggerMode === 'square') {
      frontWheelWidthMm = 215;
      rearWheelWidthMm = 215;
    } else if (staggerMode === 'circuit-wide') {
      frontWheelWidthMm = 205;
      rearWheelWidthMm = 265;
    } else {
      frontWheelWidthMm = 215;
      rearWheelWidthMm = 255;
    }
  }

  return {
    flareId,
    staggerMode,
    tireRadiusMm,
    rimRadiusMm,
    tuckMm,
    archOuterHalfFrontMm,
    archOuterHalfRearMm,
    frontWheelWidthMm,
    rearWheelWidthMm,
    frontTrackHalfMm: archOuterHalfFrontMm - tuckMm - frontWheelWidthMm * 0.5,
    rearTrackHalfMm: archOuterHalfRearMm - tuckMm - rearWheelWidthMm * 0.5,
  };
}

export interface VehicleWireframeStyle {
  wireColor?: number; // default cyan 0x38bdf8
  ghostPanelOpacity?: number; // 0 for pure wireframe, 0.08..0.15 for translucent panels
  opaqueSteel?: boolean; // true = 100% opaque bodyshell skin (not see-through)
  opaqueFinish?: OpaqueShellFinishId; // finish when opaqueSteel is true (bare steel or period Mk2 paint)
  showWheels?: boolean;
  wheelStyle?: 'wire' | 'solid'; // 'wire' = wireframe wheels, 'solid' = 3D rubber tyres & alloy wheels
  wheelDesign?: VehicleWheelDesign; // period alloy design when wheelStyle === 'solid'
  wheelStagger?: WheelWidthStaggerMode; // equal vs wider-rear tarmac/circuit wheel widths
  rearSpoilerFinish?: EscortRearSpoilerFinish; // Escort Mk2 ducktail: matte black rubber or body-coloured GRP
  frontQuarterBumpers?: EscortFrontBumperStyle; // Escort Mk1/Mk2 Mexico front quarter bumpers
  templateId?: CageTemplateId;
  escortArchFlare?: EscortArchFlareType;
}

/**
 * Coordinate mapping helper:
 * Vehicle local:
 *   xMm: +X forward towards front bumper, -X rearward towards boot/hatch
 *   zMm: +Z vertical height above floor datum
 *   yMm: +Y driver side (left), -Y passenger side (right)
 * Scene world:
 *   scene.x = xMm
 *   scene.y = rideHeightMm + zMm
 *   scene.z = -yMm
 */
function toScene(xMm: number, zMm: number, yMm: number, rideHeightMm = 0): THREE.Vector3 {
  return new THREE.Vector3(xMm, rideHeightMm + zMm, -yMm);
}

function makeSegmentsGeo(segments: Array<[THREE.Vector3, THREE.Vector3]>): THREE.BufferGeometry {
  const vertices: number[] = [];
  for (const [p1, p2] of segments) {
    vertices.push(p1.x, p1.y, p1.z, p2.x, p2.y, p2.z);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  return geo;
}

function makeWheelWireframe(
  center: THREE.Vector3,
  tireRadius: number,
  wheelRadius: number,
  tireWidth: number
): THREE.BufferGeometry {
  const segments: Array<[THREE.Vector3, THREE.Vector3]> = [];
  const steps = 28;
  const halfW = tireWidth * 0.5;
  const shoulderW = halfW * 0.84;
  const shoulderR = tireRadius * 0.965;
  const hubR = wheelRadius * 0.28;

  for (let i = 0; i < steps; i++) {
    const a1 = (i / steps) * Math.PI * 2;
    const a2 = ((i + 1) / steps) * Math.PI * 2;
    const cos1 = Math.cos(a1);
    const sin1 = Math.sin(a1);
    const cos2 = Math.cos(a2);
    const sin2 = Math.sin(a2);

    // Outer & inner tread crowns
    const tL1 = new THREE.Vector3(center.x + cos1 * shoulderR, center.y + sin1 * shoulderR, center.z + halfW);
    const tL2 = new THREE.Vector3(center.x + cos2 * shoulderR, center.y + sin2 * shoulderR, center.z + halfW);
    const tR1 = new THREE.Vector3(center.x + cos1 * shoulderR, center.y + sin1 * shoulderR, center.z - halfW);
    const tR2 = new THREE.Vector3(center.x + cos2 * shoulderR, center.y + sin2 * shoulderR, center.z - halfW);
    const cL1 = new THREE.Vector3(center.x + cos1 * tireRadius, center.y + sin1 * tireRadius, center.z + shoulderW);
    const cL2 = new THREE.Vector3(center.x + cos2 * tireRadius, center.y + sin2 * tireRadius, center.z + shoulderW);
    const cR1 = new THREE.Vector3(center.x + cos1 * tireRadius, center.y + sin1 * tireRadius, center.z - shoulderW);
    const cR2 = new THREE.Vector3(center.x + cos2 * tireRadius, center.y + sin2 * tireRadius, center.z - shoulderW);
    segments.push([tL1, tL2], [tR1, tR2], [cL1, cL2], [cR1, cR2]);

    if (i % 4 === 0) {
      segments.push([tL1, cL1], [cL1, cR1], [cR1, tR1]);
    }

    // Rim lip (both outer and inner barrel) + center hub ring
    const wL1 = new THREE.Vector3(center.x + cos1 * wheelRadius, center.y + sin1 * wheelRadius, center.z + halfW * 0.92);
    const wL2 = new THREE.Vector3(center.x + cos2 * wheelRadius, center.y + sin2 * wheelRadius, center.z + halfW * 0.92);
    const wR1 = new THREE.Vector3(center.x + cos1 * wheelRadius, center.y + sin1 * wheelRadius, center.z - halfW * 0.78);
    const wR2 = new THREE.Vector3(center.x + cos2 * wheelRadius, center.y + sin2 * wheelRadius, center.z - halfW * 0.78);
    segments.push([wL1, wL2], [wR1, wR2]);

    // 8-spoke Minilite / rally wheel star on outer face (toward +Z / -Z depending on side)
    const spokeSign = center.z >= 0 ? 1 : -1;
    const faceZ = center.z + spokeSign * halfW * 0.88;
    const h1 = new THREE.Vector3(center.x + cos1 * hubR, center.y + sin1 * hubR, faceZ);
    const h2 = new THREE.Vector3(center.x + cos2 * hubR, center.y + sin2 * hubR, faceZ);
    segments.push([h1, h2]);

    if (i % 3 === 0 && i < 24) {
      const sa = (i / 24) * Math.PI * 2;
      const sc = Math.cos(sa);
      const ss = Math.sin(sa);
      segments.push([
        new THREE.Vector3(center.x + sc * hubR, center.y + ss * hubR, faceZ),
        new THREE.Vector3(center.x + sc * wheelRadius, center.y + ss * wheelRadius, faceZ),
      ]);
    }
  }

  return makeSegmentsGeo(segments);
}

function makeHeadlampWireframe(
  center: THREE.Vector3,
  radius: number,
  depth: number
): THREE.BufferGeometry {
  const segments: Array<[THREE.Vector3, THREE.Vector3]> = [];
  const steps = 16;
  const halfD = depth * 0.5;

  for (let i = 0; i < steps; i++) {
    const a1 = (i / steps) * Math.PI * 2;
    const a2 = ((i + 1) / steps) * Math.PI * 2;
    const cos1 = Math.cos(a1);
    const sin1 = Math.sin(a1);
    const cos2 = Math.cos(a2);
    const sin2 = Math.sin(a2);

    const p1Front = new THREE.Vector3(center.x + halfD, center.y + sin1 * radius, center.z + cos1 * radius);
    const p2Front = new THREE.Vector3(center.x + halfD, center.y + sin2 * radius, center.z + cos2 * radius);
    segments.push([p1Front, p2Front]);

    const p1Rear = new THREE.Vector3(center.x - halfD, center.y + sin1 * radius, center.z + cos1 * radius);
    const p2Rear = new THREE.Vector3(center.x - halfD, center.y + sin2 * radius, center.z + cos2 * radius);
    segments.push([p1Rear, p2Rear]);

    if (i % 4 === 0) {
      segments.push([p1Front, p1Rear]);
    }
  }

  return makeSegmentsGeo(segments);
}

/**
 * Builds full 3D wireframe and ghosted skin for the chosen vehicle model.
 */
export function buildVehicleWireframe(
  model: VehicleWireframeModel,
  dims: CageDimensions,
  unitScale = 1.0,
  style: VehicleWireframeStyle = {}
): VehicleWireframeScene {
  const group = new THREE.Group();
  group.name = `vehicle-wireframe-${model}`;
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];

  const isOpaqueSteel = Boolean(style.opaqueSteel);
  const opaqueFinishSpec = getOpaqueShellFinishSpec(style.opaqueFinish ?? 'bare-steel');
  const wireColor = style.wireColor ?? (isOpaqueSteel ? opaqueFinishSpec.seamHex : 0x38bdf8);
  const panelOpacity = isOpaqueSteel ? 1.0 : (style.ghostPanelOpacity ?? 0.08);
  const showWheels = style.showWheels ?? true;
  const wheelStyle: 'wire' | 'solid' = style.wheelStyle ?? 'wire';
  const wheelDesign: VehicleWheelDesign = style.wheelDesign ?? 'minilite';
  const rearSpoilerFinish: EscortRearSpoilerFinish =
    style.rearSpoilerFinish ?? 'matte-black-rubber';
  const frontQuarterBumpers: EscortFrontBumperStyle =
    style.frontQuarterBumpers ?? 'satin-black';

  const wireMat = new THREE.LineBasicMaterial({
    color: wireColor,
    transparent: true,
    opacity: isOpaqueSteel ? 0.65 : 0.88,
    depthWrite: false,
  });
  const wheelWireMat = isOpaqueSteel
    ? new THREE.LineBasicMaterial({
        color: 0x334155,
        transparent: true,
        opacity: 0.78,
        depthWrite: false,
      })
    : wireMat;
  const ghostMat: THREE.Material = isOpaqueSteel
    ? opaqueFinishSpec.isBareMetal
      ? new THREE.MeshStandardMaterial({
          color: opaqueFinishSpec.hex,
          metalness: opaqueFinishSpec.metalness,
          roughness: opaqueFinishSpec.roughness,
          side: THREE.DoubleSide,
          transparent: false,
          opacity: 1.0,
          depthWrite: true,
          polygonOffset: true,
          polygonOffsetFactor: 1,
          polygonOffsetUnits: 1,
        })
      : new THREE.MeshPhysicalMaterial({
          color: opaqueFinishSpec.hex,
          metalness: opaqueFinishSpec.metalness,
          roughness: opaqueFinishSpec.roughness,
          clearcoat: 0.92,
          clearcoatRoughness: 0.1,
          side: THREE.DoubleSide,
          transparent: false,
          opacity: 1.0,
          depthWrite: true,
          polygonOffset: true,
          polygonOffsetFactor: 1,
          polygonOffsetUnits: 1,
        })
    : new THREE.MeshBasicMaterial({
        color: wireColor,
        transparent: true,
        opacity: panelOpacity,
        side: THREE.DoubleSide,
        depthWrite: false,
      });

  // Automotive tinted safety glass material so front/rear screens & side glazing stay transparent
  const glassMat: THREE.Material = isOpaqueSteel
    ? new THREE.MeshPhysicalMaterial({
        color: 0x102436,
        metalness: 0.08,
        roughness: 0.07,
        clearcoat: 1.0,
        clearcoatRoughness: 0.05,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.3,
        depthWrite: false,
      })
    : new THREE.MeshBasicMaterial({
        color: 0x7dd3fc,
        transparent: true,
        opacity: Math.min(0.24, Math.max(0.06, panelOpacity * 0.55)),
        side: THREE.DoubleSide,
        depthWrite: false,
      });
  materials.push(wireMat, ghostMat, glassMat);
  if (wheelWireMat !== wireMat) {
    materials.push(wheelWireMat);
  }

  // Shared PBR materials for optional solid 3D wheels & tyres (disposed via materials[])
  let solidWheelMats: {
    tire: THREE.MeshStandardMaterial;
    lip: THREE.MeshStandardMaterial;
    center: THREE.MeshStandardMaterial;
    machinedFace: THREE.MeshStandardMaterial;
    satinBlack: THREE.MeshStandardMaterial;
    bbsGold: THREE.MeshStandardMaterial;
    rotor: THREE.MeshStandardMaterial;
    caliper: THREE.MeshStandardMaterial;
    lug: THREE.MeshStandardMaterial;
  } | null = null;

  const ensureSolidWheelMats = () => {
    if (!solidWheelMats) {
      solidWheelMats = {
        tire: new THREE.MeshStandardMaterial({
          color: 0x0f1217,
          roughness: 0.92,
          metalness: 0.02,
          envMapIntensity: 0.25,
        }),
        lip: new THREE.MeshStandardMaterial({
          color: 0xe2e8f0,
          metalness: 0.91,
          roughness: 0.17,
        }),
        center: new THREE.MeshStandardMaterial({
          color: 0xbac4d1,
          metalness: 0.78,
          roughness: 0.28,
        }),
        machinedFace: new THREE.MeshStandardMaterial({
          color: 0xedf2f7,
          metalness: 0.93,
          roughness: 0.14,
        }),
        satinBlack: new THREE.MeshStandardMaterial({
          color: 0x181c23,
          metalness: 0.16,
          roughness: 0.54,
        }),
        bbsGold: new THREE.MeshStandardMaterial({
          color: 0xc8a44d,
          metalness: 0.84,
          roughness: 0.24,
        }),
        rotor: new THREE.MeshStandardMaterial({
          color: 0x475262,
          metalness: 0.78,
          roughness: 0.42,
        }),
        caliper: new THREE.MeshStandardMaterial({
          color: 0x262d38,
          metalness: 0.45,
          roughness: 0.5,
        }),
        lug: new THREE.MeshStandardMaterial({
          color: 0xf1f5f9,
          metalness: 0.94,
          roughness: 0.15,
        }),
      };
      materials.push(
        solidWheelMats.tire,
        solidWheelMats.lip,
        solidWheelMats.center,
        solidWheelMats.machinedFace,
        solidWheelMats.satinBlack,
        solidWheelMats.bbsGold,
        solidWheelMats.rotor,
        solidWheelMats.caliper,
        solidWheelMats.lug
      );
    }
    return solidWheelMats;
  };

  /**
   * Renders a wheel either as crisp CAD wireframe or a solid 3D rubber tyre + period-correct alloy wheel
   * (Minilite 8-Spoke, Ford RS 4-Spoke, Revolution 4-Spoke, or BBS Cross-Spoke).
   * Axle axis runs along scene Z; exact rolling radius = tireRadius (sits flush on y = 0).
   */
  const addWheel = (
    center: THREE.Vector3,
    tireRadius: number,
    wheelRadius: number,
    tireWidth: number,
    axleTag?: 'front' | 'rear'
  ) => {
    if (wheelStyle !== 'solid') {
      const wGeo = makeWheelWireframe(center, tireRadius, wheelRadius, tireWidth);
      geometries.push(wGeo);
      group.add(new THREE.LineSegments(wGeo, wheelWireMat));
      return;
    }

    const wMats = ensureSolidWheelMats();
    const wheelGroup = new THREE.Group();
    wheelGroup.name = 'vehicle-solid-wheel';
    wheelGroup.userData.wheelDesign = wheelDesign;
    wheelGroup.userData.tireWidthMm = tireWidth;
    if (axleTag) wheelGroup.userData.axle = axleTag;
    wheelGroup.position.copy(center);

    const halfW = tireWidth * 0.5;
    const outSign = center.z >= 0 ? 1 : -1;
    const sidewallH = Math.max(24, tireRadius - wheelRadius);
    const beadR = Math.max(20, wheelRadius - 3);
    const bulgeR = wheelRadius + sidewallH * 0.48;
    const shoulderR = tireRadius - Math.min(12, sidewallH * 0.14);

    // 1. Solid contoured rubber tyre carcass via LatheGeometry (axis Y rotated -> scene Z)
    const tireProfile = [
      new THREE.Vector2(beadR, -halfW * 0.84),
      new THREE.Vector2(bulgeR, -halfW * 1.015),
      new THREE.Vector2(shoulderR, -halfW * 0.88),
      new THREE.Vector2(tireRadius, -halfW * 0.7),
      new THREE.Vector2(tireRadius, halfW * 0.7),
      new THREE.Vector2(shoulderR, halfW * 0.88),
      new THREE.Vector2(bulgeR, halfW * 1.015),
      new THREE.Vector2(beadR, halfW * 0.84),
      new THREE.Vector2(beadR, -halfW * 0.84),
    ];
    const tireGeo = new THREE.LatheGeometry(tireProfile, 32);
    tireGeo.rotateX(Math.PI * 0.5);
    geometries.push(tireGeo);
    const tireMesh = new THREE.Mesh(tireGeo, wMats.tire);
    tireMesh.name = 'wheel-tire';
    tireMesh.castShadow = true;
    tireMesh.receiveShadow = true;
    wheelGroup.add(tireMesh);

    // 2. Stepped concave deep-dish alloy rim barrel & polished outer lip
    const outerLipZ = outSign * halfW * 0.92;
    const dishFactor = getPeriodWheelDishFactor(wheelDesign);
    const dishFaceZ = outSign * halfW * dishFactor;
    const innerLipZ = -outSign * halfW * 0.82;
    const rimOuterR = wheelRadius + 2;
    const rimStepR = Math.max(22, wheelRadius - 8);
    const rimInnerR = Math.max(20, wheelRadius - 15);
    const stepZ = dishFaceZ + (outerLipZ - dishFaceZ) * 0.48;
    const barrelPtsRaw = [
      new THREE.Vector2(rimInnerR - 6, innerLipZ),
      new THREE.Vector2(rimOuterR, innerLipZ),
      new THREE.Vector2(rimOuterR, outerLipZ),
      new THREE.Vector2(rimStepR, outerLipZ),
      new THREE.Vector2(rimStepR, stepZ),
      new THREE.Vector2(rimInnerR, stepZ - outSign * 4),
      new THREE.Vector2(rimInnerR, dishFaceZ),
      new THREE.Vector2(rimInnerR - 6, dishFaceZ),
      new THREE.Vector2(rimInnerR - 6, innerLipZ),
    ];
    const barrelPts = outSign < 0 ? barrelPtsRaw.reverse() : barrelPtsRaw;
    const barrelGeo = new THREE.LatheGeometry(barrelPts, 32);
    barrelGeo.rotateX(Math.PI * 0.5);
    geometries.push(barrelGeo);
    const barrelMesh = new THREE.Mesh(barrelGeo, wMats.lip);
    barrelMesh.name = 'wheel-rim-barrel';
    barrelMesh.castShadow = true;
    barrelMesh.receiveShadow = true;
    wheelGroup.add(barrelMesh);

    // 3. Recessed vented brake rotor disc + cast-iron caliper block for visual depth through spokes
    const rotorGeo = new THREE.CylinderGeometry(
      wheelRadius * 0.77,
      wheelRadius * 0.77,
      16,
      24
    );
    rotorGeo.rotateX(Math.PI * 0.5);
    geometries.push(rotorGeo);
    const rotorMesh = new THREE.Mesh(rotorGeo, wMats.rotor);
    rotorMesh.position.z = dishFaceZ - outSign * 28;
    wheelGroup.add(rotorMesh);

    const caliperGeo = new THREE.BoxGeometry(wheelRadius * 0.28, wheelRadius * 0.46, 26);
    geometries.push(caliperGeo);
    const caliperMesh = new THREE.Mesh(caliperGeo, wMats.caliper);
    caliperMesh.position.set(
      center.x >= 0 ? -wheelRadius * 0.54 : wheelRadius * 0.54,
      wheelRadius * 0.08,
      dishFaceZ - outSign * 26
    );
    wheelGroup.add(caliperMesh);

    const spokeGroup = buildPeriodWheelFace({
      wheelDesign,
      wheelRadius,
      rimInnerR,
      dishFaceZ,
      outSign,
      mats: wMats,
      trackGeo: (g) => {
        geometries.push(g);
        return g;
      },
    });
    wheelGroup.add(spokeGroup);

    group.add(wheelGroup);
  };

  // Lazy PBR optical lamp, grille, wire mesh & radiator materials
  let lampMats: {
    housingBlack: THREE.MeshStandardMaterial;
    chromeBezel: THREE.MeshStandardMaterial;
    reflectorSilver: THREE.MeshStandardMaterial;
    bulbGlow: THREE.MeshStandardMaterial;
    clearGlass: THREE.MeshPhysicalMaterial;
    lensFlute: THREE.MeshPhysicalMaterial;
    amberLens: THREE.MeshPhysicalMaterial;
    redLens: THREE.MeshPhysicalMaterial;
    reverseLens: THREE.MeshPhysicalMaterial;
    grilleBlack: THREE.MeshStandardMaterial;
    grilleSlat: THREE.MeshStandardMaterial;
    wireMeshSteel: THREE.MeshStandardMaterial;
    wireMeshDark: THREE.MeshStandardMaterial;
    radiatorCore: THREE.MeshStandardMaterial;
    radiatorTank: THREE.MeshStandardMaterial;
  } | null = null;

  const ensureLampMats = () => {
    if (!lampMats) {
      lampMats = {
        housingBlack: new THREE.MeshStandardMaterial({
          color: 0x161a20,
          metalness: 0.14,
          roughness: 0.68,
        }),
        chromeBezel: new THREE.MeshStandardMaterial({
          color: 0xe6edf5,
          metalness: 0.94,
          roughness: 0.14,
        }),
        reflectorSilver: new THREE.MeshStandardMaterial({
          color: 0xf1f5f9,
          metalness: 0.97,
          roughness: 0.07,
          side: THREE.DoubleSide,
        }),
        bulbGlow: new THREE.MeshStandardMaterial({
          color: 0xfff8dc,
          emissive: 0xffd27a,
          emissiveIntensity: 0.55,
          roughness: 0.2,
          metalness: 0.1,
        }),
        clearGlass: new THREE.MeshPhysicalMaterial({
          color: 0xf4f9ff,
          metalness: 0.04,
          roughness: 0.06,
          clearcoat: 1.0,
          clearcoatRoughness: 0.04,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.34,
          depthWrite: false,
        }),
        lensFlute: new THREE.MeshPhysicalMaterial({
          color: 0xe2eefc,
          metalness: 0.06,
          roughness: 0.16,
          clearcoat: 0.95,
          transparent: true,
          opacity: 0.22,
          depthWrite: false,
        }),
        amberLens: new THREE.MeshPhysicalMaterial({
          color: 0xf59e0b,
          emissive: 0x92400e,
          emissiveIntensity: 0.2,
          metalness: 0.04,
          roughness: 0.11,
          clearcoat: 0.96,
          clearcoatRoughness: 0.06,
          transparent: true,
          opacity: 0.85,
        }),
        redLens: new THREE.MeshPhysicalMaterial({
          color: 0xdc2626,
          emissive: 0x7f1d1d,
          emissiveIntensity: 0.24,
          metalness: 0.04,
          roughness: 0.1,
          clearcoat: 0.96,
          clearcoatRoughness: 0.06,
          transparent: true,
          opacity: 0.86,
        }),
        reverseLens: new THREE.MeshPhysicalMaterial({
          color: 0xf1f5f9,
          emissive: 0xcbd5e1,
          emissiveIntensity: 0.16,
          metalness: 0.04,
          roughness: 0.16,
          clearcoat: 0.95,
          clearcoatRoughness: 0.08,
          transparent: true,
          opacity: 0.8,
        }),
        grilleBlack: new THREE.MeshStandardMaterial({
          color: 0x11151c,
          metalness: 0.12,
          roughness: 0.82,
          side: THREE.DoubleSide,
        }),
        grilleSlat: new THREE.MeshStandardMaterial({
          color: 0x262d38,
          metalness: 0.26,
          roughness: 0.52,
          side: THREE.DoubleSide,
        }),
        wireMeshSteel: new THREE.MeshStandardMaterial({
          color: 0x8a97a8,
          metalness: 0.88,
          roughness: 0.28,
          side: THREE.DoubleSide,
        }),
        wireMeshDark: new THREE.MeshStandardMaterial({
          color: 0x3b4452,
          metalness: 0.78,
          roughness: 0.38,
          side: THREE.DoubleSide,
        }),
        radiatorCore: new THREE.MeshStandardMaterial({
          color: 0x626e7e,
          metalness: 0.82,
          roughness: 0.44,
        }),
        radiatorTank: new THREE.MeshStandardMaterial({
          color: 0x9aa6b5,
          metalness: 0.86,
          roughness: 0.28,
        }),
      };
      materials.push(
        lampMats.housingBlack,
        lampMats.chromeBezel,
        lampMats.reflectorSilver,
        lampMats.bulbGlow,
        lampMats.clearGlass,
        lampMats.lensFlute,
        lampMats.amberLens,
        lampMats.redLens,
        lampMats.reverseLens,
        lampMats.grilleBlack,
        lampMats.grilleSlat,
        lampMats.wireMeshSteel,
        lampMats.wireMeshDark,
        lampMats.radiatorCore,
        lampMats.radiatorTank
      );
    }
    return lampMats;
  };

  /**
   * Builds a genuine 3D see-through diagonal woven steel wire-mesh panel merged into a single BufferGeometry,
   * conforming accurately to any cambered/sloped surface sampler sampleX(yAbs, zMm).
   */
  const addWovenWireMeshPanel = (
    name: string,
    halfWidthMm: number,
    zBottomMm: number,
    zTopMm: number,
    sampleX: (yAbs: number, zMm: number) => number,
    options: {
      pitchMm?: number;
      wireWidthMm?: number;
      dark?: boolean;
      addPerimeterFrame?: boolean;
    } = {}
  ) => {
    const lm = ensureLampMats();
    const pitch = options.pitchMm ?? 16;
    const wireHalfW = (options.wireWidthMm ?? 2.2) * 0.5;
    const H = Math.max(10, zTopMm - zBottomMm);
    const W = Math.max(10, halfWidthMm);
    const invSqrt2 = Math.SQRT1_2;
    const verts: number[] = [];

    const pushRibbon = (
      y0: number,
      z0: number,
      y1: number,
      z1: number,
      ny: number,
      nz: number,
      xOff: number
    ) => {
      const segLen = Math.hypot(y1 - y0, z1 - z0);
      const steps = Math.max(1, Math.min(8, Math.ceil(segLen / 48)));
      for (let i = 0; i < steps; i++) {
        const tA = i / steps;
        const tB = (i + 1) / steps;
        const yA = y0 + (y1 - y0) * tA;
        const zA = z0 + (z1 - z0) * tA;
        const yB = y0 + (y1 - y0) * tB;
        const zB = z0 + (z1 - z0) * tB;
        const xA = sampleX(Math.abs(yA), zA) + xOff;
        const xB = sampleX(Math.abs(yB), zB) + xOff;

        const p0 = toScene(xA, zA + nz * wireHalfW, yA + ny * wireHalfW);
        const p1 = toScene(xA, zA - nz * wireHalfW, yA - ny * wireHalfW);
        const p2 = toScene(xB, zB - nz * wireHalfW, yB - ny * wireHalfW);
        const p3 = toScene(xB, zB + nz * wireHalfW, yB + ny * wireHalfW);
        verts.push(p0.x, p0.y, p0.z, p1.x, p1.y, p1.z, p2.x, p2.y, p2.z);
        verts.push(p0.x, p0.y, p0.z, p2.x, p2.y, p2.z, p3.x, p3.y, p3.z);
      }
    };

    // +45 deg diagonal wires: y - zRel = c
    for (let c = -W - H; c <= W + H; c += pitch) {
      const zRel0 = Math.max(0, -W - c);
      const zRel1 = Math.min(H, W - c);
      if (zRel1 - zRel0 > 3) {
        pushRibbon(
          c + zRel0,
          zBottomMm + zRel0,
          c + zRel1,
          zBottomMm + zRel1,
          -invSqrt2,
          invSqrt2,
          0
        );
      }
    }
    // -45 deg diagonal wires: y + zRel = d (offset +0.9 mm forward so weave never Z-fights)
    for (let d = -W - H; d <= W + H; d += pitch) {
      const zRel0 = Math.max(0, d - W);
      const zRel1 = Math.min(H, d + W);
      if (zRel1 - zRel0 > 3) {
        pushRibbon(
          d - zRel0,
          zBottomMm + zRel0,
          d - zRel1,
          zBottomMm + zRel1,
          invSqrt2,
          invSqrt2,
          0.9
        );
      }
    }

    const meshGeo = new THREE.BufferGeometry();
    meshGeo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
    meshGeo.computeVertexNormals();
    geometries.push(meshGeo);
    const wireMeshObj = new THREE.Mesh(
      meshGeo,
      options.dark ? lm.wireMeshDark : lm.wireMeshSteel
    );
    wireMeshObj.name = name;
    group.add(wireMeshObj);

    if (options.addPerimeterFrame) {
      const frameVerts: number[] = [];
      const fThick = 6;
      const emitBar = (
        yStart: number,
        yEnd: number,
        zLow: number,
        zHigh: number,
        segs: number
      ) => {
        for (let i = 0; i < segs; i++) {
          const yA = yStart + ((yEnd - yStart) * i) / segs;
          const yB = yStart + ((yEnd - yStart) * (i + 1)) / segs;
          const p0 = toScene(sampleX(Math.abs(yA), zHigh) + 1.6, zHigh, yA);
          const p1 = toScene(sampleX(Math.abs(yA), zLow) + 1.6, zLow, yA);
          const p2 = toScene(sampleX(Math.abs(yB), zLow) + 1.6, zLow, yB);
          const p3 = toScene(sampleX(Math.abs(yB), zHigh) + 1.6, zHigh, yB);
          frameVerts.push(p0.x, p0.y, p0.z, p1.x, p1.y, p1.z, p2.x, p2.y, p2.z);
          frameVerts.push(p0.x, p0.y, p0.z, p2.x, p2.y, p2.z, p3.x, p3.y, p3.z);
        }
      };
      emitBar(-W, W, zTopMm - fThick, zTopMm + 1, 12);
      emitBar(-W, W, zBottomMm - 1, zBottomMm + fThick, 12);
      emitBar(-W - 1, -W + fThick, zBottomMm, zTopMm, 2);
      emitBar(W - fThick, W + 1, zBottomMm, zTopMm, 2);
      const frameGeo = new THREE.BufferGeometry();
      frameGeo.setAttribute('position', new THREE.Float32BufferAttribute(frameVerts, 3));
      frameGeo.computeVertexNormals();
      geometries.push(frameGeo);
      const frameMesh = new THREE.Mesh(frameGeo, lm.housingBlack);
      group.add(frameMesh);
    }
  };

  /**
   * Builds a multi-layer 3D halogen reflector front lamp facing +X:
   * satin-black housing bowl + parabolic mirror-silver reflector + H4 bulb & glare cap +
   * chrome retaining bezel + domed clear glass lens with subtle refraction flutes.
   */
  const addHalogenReflectorLamp = (
    center: THREE.Vector3,
    radius: number,
    depth: number,
    options: {
      name?: string;
      includePodRear?: boolean;
      stalkBackMm?: number;
      footDropMm?: number;
    } = {}
  ) => {
    const lm = ensureLampMats();
    const lampGrp = new THREE.Group();
    lampGrp.name = options.name ?? 'vehicle-halogen-lamp';
    lampGrp.position.copy(center);

    const bowlDepth = Math.max(24, depth * 0.92);
    const lensBulge = Math.max(10, radius * 0.18);

    // 1. Satin-black outer shell / recessed bucket (revolved around Y -> rotateZ(-PI/2) faces +X)
    const shellPts: THREE.Vector2[] = [];
    const shellDepth = options.includePodRear ? Math.max(38, depth * 1.05) : bowlDepth + 8;
    for (let i = 0; i <= 8; i++) {
      const u = i / 8;
      const r = (radius + 3.5) * u;
      const ax = -shellDepth * (1 - u * u);
      shellPts.push(new THREE.Vector2(r, ax));
    }
    shellPts.push(new THREE.Vector2(radius + 3.5, 4));
    const shellGeo = new THREE.LatheGeometry(shellPts, 24);
    shellGeo.rotateZ(-Math.PI * 0.5);
    geometries.push(shellGeo);
    const shellMesh = new THREE.Mesh(shellGeo, lm.housingBlack);
    shellMesh.castShadow = true;
    lampGrp.add(shellMesh);

    // Optional rally spotlight lower mounting stem & valance bracket (terminates flush at front panel)
    if (options.stalkBackMm && options.stalkBackMm > 0) {
      const dropH = options.footDropMm ?? 18;
      const stemGeo = new THREE.CylinderGeometry(6, 7, dropH, 10);
      geometries.push(stemGeo);
      const stemMesh = new THREE.Mesh(stemGeo, lm.housingBlack);
      stemMesh.position.set(-shellDepth * 0.45, -radius - dropH * 0.35, 0);
      lampGrp.add(stemMesh);

      const bracketGeo = new THREE.BoxGeometry(options.stalkBackMm, 8, 22);
      geometries.push(bracketGeo);
      const bracketMesh = new THREE.Mesh(bracketGeo, lm.housingBlack);
      bracketMesh.position.set(
        -shellDepth * 0.45 - options.stalkBackMm * 0.42,
        -radius - dropH * 0.72,
        0
      );
      lampGrp.add(bracketMesh);
    }

    // 2. True parabolic mirror-silver halogen reflector dish
    const refPts: THREE.Vector2[] = [];
    for (let i = 0; i <= 10; i++) {
      const u = i / 10;
      const r = (radius - 2.5) * u;
      const ax = -bowlDepth * (1 - u * u) + 1.5;
      refPts.push(new THREE.Vector2(r, ax));
    }
    const refGeo = new THREE.LatheGeometry(refPts, 28);
    refGeo.rotateZ(-Math.PI * 0.5);
    geometries.push(refGeo);
    const refMesh = new THREE.Mesh(refGeo, lm.reflectorSilver);
    refMesh.name = 'halogen-reflector-dish';
    lampGrp.add(refMesh);

    // 3. H4 halogen bulb core & satin-chrome anti-glare bulb shield at parabolic focus
    const bulbGeo = new THREE.SphereGeometry(Math.max(8, radius * 0.145), 14, 10);
    geometries.push(bulbGeo);
    const bulbMesh = new THREE.Mesh(bulbGeo, lm.bulbGlow);
    bulbMesh.position.set(-bowlDepth * 0.5, 0, 0);
    lampGrp.add(bulbMesh);

    const capGeo = new THREE.SphereGeometry(
      Math.max(9.5, radius * 0.17),
      14,
      8,
      0,
      Math.PI * 2,
      0,
      Math.PI * 0.55
    );
    capGeo.rotateZ(-Math.PI * 0.5);
    geometries.push(capGeo);
    const capMesh = new THREE.Mesh(capGeo, lm.chromeBezel);
    capMesh.position.set(-bowlDepth * 0.34, 0, 0);
    lampGrp.add(capMesh);

    // 4. Polished chrome retaining bezel ring
    const bezelGeo = new THREE.TorusGeometry(radius, 4.2, 10, 28);
    bezelGeo.rotateY(Math.PI * 0.5);
    geometries.push(bezelGeo);
    const bezelMesh = new THREE.Mesh(bezelGeo, lm.chromeBezel);
    bezelMesh.position.set(3, 0, 0);
    lampGrp.add(bezelMesh);

    // 5. Domed clear glass outer lens + subtle optical refraction flutes
    const lensPts: THREE.Vector2[] = [];
    for (let i = 0; i <= 8; i++) {
      const u = i / 8;
      const r = (radius - 1.5) * u;
      const ax = 3 + lensBulge * Math.sqrt(Math.max(0, 1 - u * u));
      lensPts.push(new THREE.Vector2(r, ax));
    }
    const lensGeo = new THREE.LatheGeometry(lensPts, 28);
    lensGeo.rotateZ(-Math.PI * 0.5);
    geometries.push(lensGeo);
    const lensMesh = new THREE.Mesh(lensGeo, lm.clearGlass);
    lensMesh.name = 'halogen-glass-lens';
    lensMesh.renderOrder = 3;
    lampGrp.add(lensMesh);

    // Vertical & horizontal glass fluting ribs seated behind glass dome for authentic halogen look
    const fluteBarVGeo = new THREE.BoxGeometry(1.4, radius * 1.52, 2.2);
    const fluteBarHGeo = new THREE.BoxGeometry(1.4, 2.2, radius * 1.52);
    geometries.push(fluteBarVGeo, fluteBarHGeo);
    for (const off of [-0.42, 0, 0.42]) {
      const fv = new THREE.Mesh(fluteBarVGeo, lm.lensFlute);
      fv.position.set(5 + lensBulge * 0.35, 0, off * radius);
      fv.renderOrder = 3;
      lampGrp.add(fv);
    }
    const fh = new THREE.Mesh(fluteBarHGeo, lm.lensFlute);
    fh.position.set(5 + lensBulge * 0.35, -radius * 0.14, 0);
    fh.renderOrder = 3;
    lampGrp.add(fh);

    group.add(lampGrp);
  };

  /**
   * Builds a multi-segment plastic/acrylic lamp cluster (rear tail lamp or front indicator)
   * with black rubber gasket housing, internal silver reflector backing, translucent coloured
   * lens chambers (amber / red / reverse), and molded black chamber dividers.
   */
  const addMultiSegmentLampCluster = (
    name: string,
    facingSignX: 1 | -1, // +1 = front-facing (+X), -1 = rear-facing (-X)
    xFace: number,
    zCenter: number,
    heightMm: number,
    innerY: number,
    outerY: number,
    sideSign: 1 | -1, // +1 = LH (scene -Z), -1 = RH (scene +Z)
    segments: Array<{
      role: 'amber' | 'red' | 'reverse';
      fraction: number; // fraction of total width, ordered from innerY -> outerY
    }>,
    housingDepthMm = 24,
    options: { yawRad?: number; parent?: THREE.Group; mountLocation?: 'bumper' | 'valance' | 'rear' } = {}
  ) => {
    const lm = ensureLampMats();
    const clusterGrp = new THREE.Group();
    clusterGrp.name = name;
    if (options.mountLocation) clusterGrp.userData.mountLocation = options.mountLocation;

    const totalW = Math.abs(outerY - innerY);
    const midY = sideSign * ((innerY + outerY) * 0.5);
    const dirX = facingSignX;
    const yawRad = options.yawRad ?? 0;
    const useLocalPivot = Math.abs(yawRad) > 1e-6;
    const anchor = toScene(xFace, zCenter, midY);
    if (useLocalPivot) {
      clusterGrp.position.copy(anchor);
      clusterGrp.rotation.y = yawRad;
    }
    const place = (x: number, z: number, y: number): THREE.Vector3 => {
      const p = toScene(x, z, y);
      return useLocalPivot ? p.sub(anchor) : p;
    };

    // 1. Black molded rubber gasket / housing bezel embedded into the bodywork/bumper panel
    const housingGeo = new THREE.BoxGeometry(housingDepthMm, heightMm + 10, totalW + 12);
    geometries.push(housingGeo);
    const housingMesh = new THREE.Mesh(housingGeo, lm.housingBlack);
    housingMesh.position.copy(place(xFace - dirX * (housingDepthMm * 0.5 - 2), zCenter, midY));
    housingMesh.castShadow = true;
    clusterGrp.add(housingMesh);

    // 2. Internal bright silver reflector backing directly behind the translucent lenses
    const reflectorGeo = new THREE.BoxGeometry(2.5, heightMm - 4, totalW - 4);
    geometries.push(reflectorGeo);
    const reflectorMesh = new THREE.Mesh(reflectorGeo, lm.reflectorSilver);
    reflectorMesh.position.copy(place(xFace + dirX * 1.5, zCenter, midY));
    clusterGrp.add(reflectorMesh);

    // 3. Individual translucent plastic lens chambers ordered inner -> outer
    let cursor = 0;
    const lensThickness = 7;
    const dividerGap = 3.5;
    for (let s = 0; s < segments.length; s++) {
      const seg = segments[s];
      const segW = totalW * seg.fraction;
      const segStartY = innerY + cursor;
      const segMidY = sideSign * (segStartY + segW * 0.5);
      const lensW = Math.max(8, segW - dividerGap);
      const lensH = Math.max(10, heightMm - 6);

      const segMat =
        seg.role === 'amber'
          ? lm.amberLens
          : seg.role === 'red'
            ? lm.redLens
            : lm.reverseLens;

      const lensGeo = new THREE.BoxGeometry(lensThickness, lensH, lensW);
      geometries.push(lensGeo);
      const lensMesh = new THREE.Mesh(lensGeo, segMat);
      lensMesh.name = `lamp-lens-${seg.role}`;
      lensMesh.position.copy(place(xFace + dirX * (2.5 + lensThickness * 0.5), zCenter, segMidY));
      lensMesh.renderOrder = 3;
      clusterGrp.add(lensMesh);

      // Molded horizontal lens flutes across face of each plastic segment
      if (lensH >= 50) {
        const ribGeo = new THREE.BoxGeometry(1.5, 2.2, lensW - 2);
        geometries.push(ribGeo);
        for (const frac of [-0.26, 0, 0.26]) {
          const rib = new THREE.Mesh(ribGeo, lm.housingBlack);
          rib.position.copy(
            place(xFace + dirX * (2.5 + lensThickness + 0.5), zCenter + frac * lensH, segMidY)
          );
          clusterGrp.add(rib);
        }
      }

      // Black vertical molded gasket divider between adjacent lens chambers
      if (s < segments.length - 1) {
        const divY = sideSign * (segStartY + segW);
        const divGeo = new THREE.BoxGeometry(lensThickness + 2, lensH + 2, dividerGap);
        geometries.push(divGeo);
        const divMesh = new THREE.Mesh(divGeo, lm.housingBlack);
        divMesh.position.copy(place(xFace + dirX * (2.5 + lensThickness * 0.5), zCenter, divY));
        clusterGrp.add(divMesh);
      }

      cursor += segW;
    }

    (options.parent ?? group).add(clusterGrp);
  };

  const H = dims.height * unitScale;
  const RW2 = dims.roofWidth * 0.5 * unitScale;
  const L = dims.cabinLength * unitScale;
  const RL = dims.rearLength * unitScale;
  const FL = dims.frontLength * unitScale;
  const W2 = dims.width * 0.5 * unitScale;

  const lineSegments: Array<[THREE.Vector3, THREE.Vector3]> = [];
  const quadSurfaces: Array<[THREE.Vector3, THREE.Vector3, THREE.Vector3, THREE.Vector3]> = [];
  const glassSurfaces: Array<[THREE.Vector3, THREE.Vector3, THREE.Vector3, THREE.Vector3]> = [];

  const addQuad = (
    p0: THREE.Vector3,
    p1: THREE.Vector3,
    p2: THREE.Vector3,
    p3: THREE.Vector3,
    addWire = true
  ) => {
    if (addWire) {
      lineSegments.push([p0, p1], [p1, p2], [p2, p3], [p3, p0]);
    }
    if (panelOpacity > 0.005) {
      quadSurfaces.push([p0, p1, p2, p3]);
    }
  };

  const addGlassQuad = (
    p0: THREE.Vector3,
    p1: THREE.Vector3,
    p2: THREE.Vector3,
    p3: THREE.Vector3
  ) => {
    if (panelOpacity > 0.005) {
      glassSurfaces.push([p0, p1, p2, p3]);
    }
  };

  interface Pt3 {
    x: number;
    z: number;
    y: number;
  }

  const addCurve = (pts: Pt3[], closed = false) => {
    for (let i = 0; i < pts.length - 1; i++) {
      lineSegments.push([
        toScene(pts[i].x, pts[i].z, pts[i].y),
        toScene(pts[i + 1].x, pts[i + 1].z, pts[i + 1].y),
      ]);
    }
    if (closed && pts.length > 2) {
      lineSegments.push([
        toScene(pts[pts.length - 1].x, pts[pts.length - 1].z, pts[pts.length - 1].y),
        toScene(pts[0].x, pts[0].z, pts[0].y),
      ]);
    }
  };

  /**
   * Lofts a smooth half-car surface (y >= 0) and mirrors it onto the opposite side (y <= 0).
   * Each cross-section goes from centerline (y = 0) outward to beltline / rocker.
   * Only draws clean outer contour & longitudinal character lines so wireframe stays crisp.
   */
  const addMirroredLoft = (
    stations: Pt3[][],
    options: {
      drawLongitudinalIndices?: number[];
      drawStationIndices?: number[];
      glassSegmentIndices?: number[];
    } = {}
  ) => {
    const nStations = stations.length;
    if (nStations < 2) return;
    const nProfile = stations[0].length;
    const drawLong = new Set(options.drawLongitudinalIndices ?? [0, nProfile - 1]);
    const drawStat = new Set(options.drawStationIndices ?? []);
    const glassSegs = new Set(options.glassSegmentIndices ?? []);

    for (const sign of [1, -1]) {
      for (let i = 0; i < nStations; i++) {
        const st = stations[i];
        if (drawStat.has(i)) {
          for (let j = 0; j < nProfile - 1; j++) {
            lineSegments.push([
              toScene(st[j].x, st[j].z, sign * st[j].y),
              toScene(st[j + 1].x, st[j + 1].z, sign * st[j + 1].y),
            ]);
          }
        }
        if (i < nStations - 1) {
          const stNext = stations[i + 1];
          const targetSurfaces = glassSegs.has(i) ? glassSurfaces : quadSurfaces;
          for (let j = 0; j < nProfile; j++) {
            if (drawLong.has(j)) {
              lineSegments.push([
                toScene(st[j].x, st[j].z, sign * st[j].y),
                toScene(stNext[j].x, stNext[j].z, sign * stNext[j].y),
              ]);
            }
            if (j < nProfile - 1 && panelOpacity > 0.005) {
              targetSurfaces.push([
                toScene(st[j].x, st[j].z, sign * st[j].y),
                toScene(stNext[j].x, stNext[j].z, sign * stNext[j].y),
                toScene(stNext[j + 1].x, stNext[j + 1].z, sign * stNext[j + 1].y),
                toScene(st[j + 1].x, st[j + 1].z, sign * st[j + 1].y),
              ]);
            }
          }
        }
      }
    }
  };

  /**
   * Builds a wheel-arch cutout + outer flare where the attachment flange on the bodywork side (bodyY)
   * sits HIGHER and the arch lip drops LOWER as it flares outward away from the vehicle centerline (flareY).
   * Generates smooth circular contours without flat clipped brows.
   */
  const addWheelArch = (
    axX: number,
    axZ: number,
    cutRadius: number,
    bodyY: number,
    flareY: number,
    styleMode: 'bubble' | 'gr4-box' | 'pts-lip' | 'rolled',
    steps = 28,
    sampleBodyY?: (x: number, z: number) => number
  ) => {
    const startAng = -0.14; // slightly below axle height at front
    const endAng = Math.PI + 0.14; // slightly below axle height at rear

    for (const sign of [1, -1]) {
      const bodyPts: Pt3[] = [];
      const outerPts: Pt3[] = [];
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const a = startAng + (endAng - startAng) * t;
        const cosA = Math.cos(a);
        const sinA = Math.sin(a);

        const lipR = cutRadius;
        const ox = axX + cosA * lipR;
        const oz = Math.max(48, axZ + sinA * lipR);

        let bx = ox;
        let bz = oz;
        let flareFactor = Math.sin(t * Math.PI);

        if (styleMode === 'bubble') {
          const bodyR = cutRadius + 74;
          bx = axX + cosA * bodyR;
          bz = Math.max(55, axZ + sinA * bodyR);
          flareFactor = Math.sin(t * Math.PI);
        } else if (styleMode === 'gr4-box') {
          const bodyR = cutRadius + 68;
          bx = axX + cosA * bodyR;
          bz = Math.max(50, axZ + sinA * bodyR);
          flareFactor = Math.pow(Math.sin(t * Math.PI), 0.82);
        } else if (styleMode === 'pts-lip') {
          const bodyR = cutRadius + 52;
          bx = axX + cosA * bodyR;
          bz = Math.max(68, axZ + sinA * bodyR);
          flareFactor = Math.pow(Math.sin(t * Math.PI), 0.75);
        } else {
          const bodyR = cutRadius + 44;
          bx = axX + cosA * bodyR;
          bz = Math.max(80, axZ + sinA * bodyR);
          flareFactor = Math.sin(t * Math.PI);
        }

        const localBodyY = sampleBodyY ? sampleBodyY(bx, bz) : bodyY;
        const seatedBodyY = sampleBodyY ? localBodyY - 2 : localBodyY;
        const oy = localBodyY + Math.max(0, flareY - localBodyY) * flareFactor;

        bodyPts.push({ x: bx, z: bz, y: sign * seatedBodyY });
        outerPts.push({ x: ox, z: oz, y: sign * oy });
      }

      addCurve(bodyPts);
      addCurve(outerPts);
      for (let i = 0; i < steps; i++) {
        if (i % 3 === 0 || i === steps - 1) {
          lineSegments.push([
            toScene(bodyPts[i].x, bodyPts[i].z, bodyPts[i].y),
            toScene(outerPts[i].x, outerPts[i].z, outerPts[i].y),
          ]);
        }
        if (panelOpacity > 0.005) {
          quadSurfaces.push([
            toScene(bodyPts[i].x, bodyPts[i].z, bodyPts[i].y),
            toScene(bodyPts[i + 1].x, bodyPts[i + 1].z, bodyPts[i + 1].y),
            toScene(outerPts[i + 1].x, outerPts[i + 1].z, outerPts[i + 1].y),
            toScene(outerPts[i].x, outerPts[i].z, outerPts[i].y),
          ]);
        }
      }
    }
  };

  /**
   * Generates a smooth, rounded 7-point transverse cross-section from centerline (y = 0)
   * outward to half-width (y = halfWidth).
   * Uses convex parabolic crowning with horizontal tangent at centerline (dz/dy = 0)
   * and smooth outer corner sweepback for organic, rounded car contours.
   */
  const makeCamberedStation = (
    xCenter: number,
    zCrown: number,
    halfWidth: number,
    zEdge: number,
    xSweepBack = 0,
    crownPower = 2.0,
    sweepPower = 2.0
  ): Pt3[] => {
    const pts: Pt3[] = [];
    const N = 7;
    for (let i = 0; i < N; i++) {
      const t = i / (N - 1);
      const y = halfWidth * t;
      const z = zCrown - (zCrown - zEdge) * Math.pow(t, crownPower);
      const x = xCenter - xSweepBack * Math.pow(t, sweepPower);
      pts.push({ x, z, y });
    }
    return pts;
  };

  // -------------------------------------------------------------
  // Model 1 & 2: Ford Escort Mk1 (1968-74) & Mk2 RS1800 Group 4 (1975-80)
  // Authentic Proportions: Wheelbase 2,400 mm | Length ~3,980-4,000 mm | Swept C-pillar & short ~540 mm bootlid
  // -------------------------------------------------------------
  if (model === 'escort-mk1' || model === 'escort-mk2') {
    const isMk1 = model === 'escort-mk1';
    const bodyW = isMk1 ? 785 : 797.5; // Exact 1,595 mm factory Mk2 steel body width
    const mk2FlareSpec = getEscortArchFlareMetrics(style.escortArchFlare ?? 'tarmac-1700');
    const frontArchW = isMk1 ? 865 : mk2FlareSpec.frontHalfWidthMm;
    const rearArchW = isMk1 ? 865 : mk2FlareSpec.rearHalfWidthMm;
    const roofW = Math.max(555, RW2 + 25); // ~1,110 mm Escort roof width clear of cage halo
    const sillW = 685;
    const roofZ = H + 85; // ~1,205 mm above sill (+135 mm rideHeight = 1,340 mm factory height)

    const rearAxleX = style.templateId === 'escort-gr4' ? -RL : -Math.max(RL, 1000);
    const frontAxleX = rearAxleX + 2400; // Exact 2,400 mm Escort wheelbase
    // Escort Mk2 RS-1800 verified Dutkiewicz 1:15 blueprint steel overhangs (WB = 2,400 mm):
    // 575 mm front steel nose (+1,975 mm) & 930 mm rear steel tail (-1,930 mm) -> 3,905 mm bare steel shell.
    const frontNoseX = frontAxleX + (isMk1 ? 710 : 575);
    const rearTailX = rearAxleX - (isMk1 ? 845 : 930);

    // Authentic Escort Mk1/Mk2 bonnet trailing edge, scuttle plenum, windscreen & C-pillar stations:
    const bonnetRearCenterX = L + 95; // ~1,095 mm bonnet rear edge ahead of wiper scuttle
    const cowlCenterX = L - 10; // ~990 mm windscreen base center (flush over bulkhead/scuttle)
    const cowlSweep = 28; // Outer A-pillar lower corner sits at ~962 mm
    const cowlEdgeX = cowlCenterX - cowlSweep;
    const cowlCrownZ = 716;
    const cowlEdgeZ = 688;
    const headerEdgeZ = roofZ - 16;
    const headerSweep = 22;
    const rakeRad = (Math.min(55, Math.max(15, dims.windshieldRakeDeg)) * Math.PI) / 180;
    const headerEdgeX = Math.max(
      220,
      cowlEdgeX - (headerEdgeZ - cowlEdgeZ) * Math.tan(rakeRad)
    );
    const headerCenterX = headerEdgeX + headerSweep;

    const screenLerp = (t: number) => {
      const bow = Math.sin(t * Math.PI);
      return makeCamberedStation(
        cowlCenterX * (1 - t) + headerCenterX * t + 14 * bow,
        cowlCrownZ + (roofZ + 4 - cowlCrownZ) * t + 8 * bow,
        (bodyW - 14) * (1 - t) + roofW * t + 14 * bow,
        cowlEdgeZ + (headerEdgeZ - cowlEdgeZ) * t,
        cowlSweep * (1 - t) + headerSweep * t,
        1.95,
        1.85
      );
    };

    const roofPeakX = 10;
    const roofRearX = Math.max(rearAxleX + 510, -490); // Roof header cleanly ahead of rear axle
    const bootFrontX = rearAxleX - 275; // Backlight base well aft of rear axle centerline (~-1275 mm)
    const bootRearX = rearTailX + 42; // Trailing edge of bootlid (~-1813 mm -> ~538 mm decklid)
    const waistF = 656;
    const waistM = 682;
    const waistR = isMk1 ? 698 : 690;

    // 1. Multi-station upper body & cabin loft with smooth 7-point parabolic crowning & corner radii
    const upperStations: Pt3[][] = [
      // 0: Nose leading edge with aerodynamic rounded front corner sweep
      makeCamberedStation(
        frontNoseX + (isMk1 ? 30 : 16),
        isMk1 ? 614 : 640,
        bodyW - 36,
        isMk1 ? 580 : 620,
        isMk1 ? 48 : 34,
        2.2,
        2.4
      ),
      // 1: Forward bonnet contour
      makeCamberedStation(
        frontAxleX + (isMk1 ? 520 : 460),
        isMk1 ? 642 : 648,
        bodyW - 24,
        isMk1 ? 610 : 626,
        18,
        2.0
      ),
      // 2: Front wing crest ahead of wheel
      makeCamberedStation(
        frontAxleX + 340,
        658,
        bodyW - 14,
        632,
        12,
        2.0
      ),
      // 3: Crown over front wheel centerline
      makeCamberedStation(
        frontAxleX,
        686,
        bodyW - 8,
        658,
        0,
        2.0
      ),
      // 4: Bonnet trailing edge / front edge of scuttle plenum
      makeCamberedStation(
        bonnetRearCenterX,
        702,
        bodyW - 12,
        674,
        22,
        1.95,
        1.8
      ),
      // 5: Scuttle rear / windscreen lower seal with realistic swept cowl
      makeCamberedStation(
        cowlCenterX,
        cowlCrownZ,
        bodyW - 14,
        cowlEdgeZ,
        cowlSweep,
        1.9,
        1.8
      ),
      // 6: Lower windscreen curvature midpoint (35% height)
      screenLerp(0.35),
      // 7: Upper windscreen curvature midpoint (70% height)
      screenLerp(0.70),
      // 8: Windscreen top header (A-pillar top) with rounded cantrail wrap
      makeCamberedStation(
        headerCenterX,
        roofZ + 4,
        roofW,
        headerEdgeZ,
        headerSweep,
        2.1
      ),
      // 9: Forward roof transition
      makeCamberedStation(
        (headerCenterX + roofPeakX) * 0.5,
        roofZ + 16,
        roofW + 4,
        roofZ - 8,
        8,
        2.0
      ),
      // 10: Roof crown peak (B-pillar) with continuous rounded convex camber
      makeCamberedStation(
        roofPeakX,
        roofZ + 22,
        roofW + 6,
        roofZ + 2,
        0,
        2.0
      ),
      // 11: Aft roof transition
      makeCamberedStation(
        (roofPeakX + roofRearX) * 0.5,
        roofZ + 12,
        roofW + 2,
        roofZ - 6,
        -4,
        2.0
      ),
      // 12: Rear roof header (C-pillar top) with rounded gutter corners
      makeCamberedStation(
        roofRearX + 15,
        roofZ + 2,
        roofW - 8,
        roofZ - 18,
        -14,
        2.1
      ),
      // 13: Mid rear backlight / C-pillar sweep
      makeCamberedStation(
        (roofRearX + bootFrontX) * 0.5 - 14,
        (roofZ + waistR) * 0.5 + 14,
        (roofW + bodyW - 24) * 0.5,
        (roofZ - 18 + waistR - 8) * 0.5,
        -18,
        2.0
      ),
      // 14: Base of rear window / forward bootlid
      makeCamberedStation(
        bootFrontX - 14,
        waistR + 10,
        bodyW - 24,
        waistR - 8,
        -16,
        2.0
      ),
      // 15: Mid bootlid deck
      makeCamberedStation(
        (bootFrontX + bootRearX) * 0.5 - 6,
        isMk1 ? 626 : 652,
        bodyW - 36,
        isMk1 ? 608 : 638,
        -12,
        2.0
      ),
      // 16: Short bootlid trailing edge with rounded corner sweeps into rear quarters
      makeCamberedStation(
        bootRearX,
        isMk1 ? 614 : 642,
        bodyW - 46,
        isMk1 ? 598 : 630,
        -18,
        2.2,
        2.2
      ),
    ];

    addMirroredLoft(upperStations, {
      drawLongitudinalIndices: [0, 2, 4, 6],
      drawStationIndices: [0, 3, 4, 5, 8, 10, 12, 14, 16],
      glassSegmentIndices: [5, 6, 7, 12, 13], // Front windscreen (5->8) & rear backlight (12->14) as transparent glass
    });

    // 2. Watertight Continuous Body Side Skin + Exact-Boundary Front Nose/Air Dam & Rear Transom
    //    Shares exact (x, y, z) outer vertices with upperStations[0..5] and upperStations[14..16]
    //    so there are zero gaps at front wing-to-nose corners, wheel arch surrounds, or rear quarters.
    const escortWheelZ = isMk1 ? 175 : 165;
    const escortArchCutR = 360;

    const uEdge = (idx: number): Pt3 => upperStations[idx][upperStations[idx].length - 1];
    const u0 = uEdge(0);
    const u1 = uEdge(1);
    const u2 = uEdge(2);
    const u3 = uEdge(3);
    const u4 = uEdge(4);
    const u5 = uEdge(5);
    const u8 = uEdge(8);
    const u10 = uEdge(10);
    const u11 = uEdge(11);
    const u12 = uEdge(12);
    const u13 = uEdge(13);
    const u14 = uEdge(14);
    const u15 = uEdge(15);
    const u16 = uEdge(16);

    const lerpPt3 = (a: Pt3, b: Pt3, t: number): Pt3 => ({
      x: a.x + (b.x - a.x) * t,
      z: a.z + (b.z - a.z) * t,
      y: a.y + (b.y - a.y) * t,
    });

    // Front fascia + lower valance / Group 4 Mk2 front air dam (5 rows x 7 transverse pts).
    // Row 0 IS upperStations[0] verbatim -> 0.0 mm seam with bonnet & front wings.
    const frontFasciaStations: Pt3[][] = [
      upperStations[0],
      makeCamberedStation(
        frontNoseX + (isMk1 ? 28 : 16),
        isMk1 ? 520 : 535,
        bodyW - (isMk1 ? 37 : 35),
        isMk1 ? 500 : 525,
        isMk1 ? 42 : 30,
        2.1,
        2.3
      ),
      makeCamberedStation(
        frontNoseX + (isMk1 ? 25 : 15),
        410,
        bodyW - (isMk1 ? 40 : 36),
        410,
        isMk1 ? 36 : 25,
        2.0,
        2.2
      ),
      makeCamberedStation(
        frontNoseX + (isMk1 ? 22 : 14),
        isMk1 ? 225 : 230,
        bodyW - (isMk1 ? 48 : 40),
        isMk1 ? 225 : 230,
        isMk1 ? 30 : 20,
        2.0,
        2.1
      ),
      isMk1
        ? makeCamberedStation(frontNoseX + 18, 170, bodyW - 58, 185, 28, 2.0, 2.0)
        : makeCamberedStation(frontNoseX + 60, 52, bodyW - 22, 52, 8, 2.0, 2.0),
    ];

    // Rear tail transom (5 rows x 7 transverse pts).
    // Row 0 IS upperStations[16] verbatim -> 0.0 mm seam with bootlid & rear quarters.
    const rearTailStations: Pt3[][] = [
      upperStations[16],
      makeCamberedStation(
        bootRearX + 4,
        isMk1 ? 520 : 540,
        bodyW - 48,
        isMk1 ? 510 : 532,
        -16,
        2.1,
        2.1
      ),
      makeCamberedStation(
        bootRearX + 10,
        415,
        bodyW - 51,
        415,
        -14,
        2.0,
        2.0
      ),
      makeCamberedStation(
        bootRearX + (isMk1 ? 16 : 24),
        315,
        bodyW - 54,
        315,
        -12,
        2.0,
        2.0
      ),
      makeCamberedStation(
        bootRearX + (isMk1 ? 22 : 122),
        isMk1 ? 225 : 152,
        bodyW - 58,
        isMk1 ? 225 : 152,
        -10,
        2.0,
        2.0
      ),
    ];

    // Skin front fascia (with true open upper grille & lower air-dam intake apertures in opaque mode) and rear tail panel
    if (isOpaqueSteel && !isMk1) {
      // Exact watertight skinning of Mk2 front fascia around:
      //   1. Upper full-width grille & headlamp bay: z in [440, 590], |y| <= 688 mm
      //   2. Lower Group 4 air-dam intake mouth:     z in [92, 214],  |y| <= 319 mm
      // Shares 100% exact top vertices (upperStations[0]), bottom splitter vertices (row 4, z=52),
      // and outer wing column (frontSideEdge[0..4]) -> 0.0 mm seams.
      const fRow0 = frontFasciaStations[0];
      const fRow1 = frontFasciaStations[1];
      const fRow2 = frontFasciaStations[2];
      const fRow3 = frontFasciaStations[3];
      const fRow4 = frontFasciaStations[4];

      const gTopRow = fRow0.map((p, j) => lerpPt3(p, fRow1[j], 0.16));
      const gBotRow = fRow1.map((p, j) => lerpPt3(p, fRow2[j], 0.76));
      const vAirTop = (230 - 214) / (230 - 52);
      const vAirBot = (230 - 92) / (230 - 52);
      const airTopRow = fRow3.map((p, j) => lerpPt3(p, fRow4[j], vAirTop));
      const airBotRow = fRow3.map((p, j) => lerpPt3(p, fRow4[j], vAirBot));

      const emitSkinBand = (rA: Pt3[], rB: Pt3[], jStart = 0, jEnd = rA.length - 1) => {
        for (const sign of [1, -1]) {
          for (let j = jStart; j < jEnd; j++) {
            addQuad(
              toScene(rA[j].x, rA[j].z, sign * rA[j].y),
              toScene(rB[j].x, rB[j].z, sign * rB[j].y),
              toScene(rB[j + 1].x, rB[j + 1].z, sign * rB[j + 1].y),
              toScene(rA[j + 1].x, rA[j + 1].z, sign * rA[j + 1].y),
              false
            );
          }
        }
      };

      // Top bonnet slam strip (row0 -> gTopRow), lower grille valance (gBotRow -> row2), mid valance (row2 -> row3)
      emitSkinBand(fRow0, gTopRow);
      emitSkinBand(gBotRow, fRow2);
      emitSkinBand(fRow2, fRow3);

      // Outer wing flanks framing the open upper grille cavity (u = 0.42 -> 1.0 of cell j=5, |y| = 688..762 mm)
      const gFlankU = 0.42;
      const gTopIn = lerpPt3(gTopRow[5], gTopRow[6], gFlankU);
      const gMidIn = lerpPt3(fRow1[5], fRow1[6], gFlankU);
      const gBotIn = lerpPt3(gBotRow[5], gBotRow[6], gFlankU);
      for (const sign of [1, -1]) {
        addQuad(
          toScene(gTopIn.x, gTopIn.z, sign * gTopIn.y),
          toScene(gMidIn.x, gMidIn.z, sign * gMidIn.y),
          toScene(fRow1[6].x, fRow1[6].z, sign * fRow1[6].y),
          toScene(gTopRow[6].x, gTopRow[6].z, sign * gTopRow[6].y),
          false
        );
        addQuad(
          toScene(gMidIn.x, gMidIn.z, sign * gMidIn.y),
          toScene(gBotIn.x, gBotIn.z, sign * gBotIn.y),
          toScene(gBotRow[6].x, gBotRow[6].z, sign * gBotRow[6].y),
          toScene(fRow1[6].x, fRow1[6].z, sign * fRow1[6].y),
          false
        );
      }

      // Lower Group 4 front air dam: top lip (row3 -> airTopRow), bottom splitter lip (airBotRow -> row4),
      // and solid outer cheeks leaving |y| <= 319 mm, z in [92, 214] completely OPEN
      emitSkinBand(fRow3, airTopRow);
      emitSkinBand(airBotRow, fRow4);
      emitSkinBand(airTopRow, airBotRow, 3, airTopRow.length - 1);

      const airCutU = 0.5; // exact y ≈ 319 mm inside cell j=2 (255..383 mm)
      const airTopCut = lerpPt3(airTopRow[2], airTopRow[3], airCutU);
      const airBotCut = lerpPt3(airBotRow[2], airBotRow[3], airCutU);
      for (const sign of [1, -1]) {
        // Solid outer half of cell j=2 beside open intake mouth
        addQuad(
          toScene(airTopCut.x, airTopCut.z, sign * airTopCut.y),
          toScene(airBotCut.x, airBotCut.z, sign * airBotCut.y),
          toScene(airBotRow[3].x, airBotRow[3].z, sign * airBotRow[3].y),
          toScene(airTopRow[3].x, airTopRow[3].z, sign * airTopRow[3].y),
          false
        );

        // Painted body-colour inward duct walls (78 mm deep, tapering 10 mm inward) around the open lower intake
        const ductDepth = 78;
        const ductTaperZ = 7;
        const ductTaperY = 12;
        const aTopPts = [airTopRow[0], airTopRow[1], airTopRow[2], airTopCut];
        const aBotPts = [airBotRow[0], airBotRow[1], airBotRow[2], airBotCut];
        for (let k = 0; k < aTopPts.length - 1; k++) {
          const p0 = aTopPts[k];
          const p1 = aTopPts[k + 1];
          addQuad(
            toScene(p0.x, p0.z, sign * p0.y),
            toScene(p0.x - ductDepth, p0.z - ductTaperZ, sign * Math.max(0, p0.y - (k === 2 ? ductTaperY : 0))),
            toScene(p1.x - ductDepth, p1.z - ductTaperZ, sign * Math.max(0, p1.y - (k === 2 ? ductTaperY : 0))),
            toScene(p1.x, p1.z, sign * p1.y),
            false
          );
          const b0 = aBotPts[k];
          const b1 = aBotPts[k + 1];
          addQuad(
            toScene(b0.x, b0.z, sign * b0.y),
            toScene(b1.x, b1.z, sign * b1.y),
            toScene(b1.x - ductDepth, b1.z + ductTaperZ, sign * Math.max(0, b1.y - (k === 2 ? ductTaperY : 0))),
            toScene(b0.x - ductDepth, b0.z + ductTaperZ, sign * Math.max(0, b0.y - (k === 2 ? ductTaperY : 0))),
            false
          );
        }
        // Left & right inward side walls of the lower air-dam duct
        addQuad(
          toScene(airTopCut.x, airTopCut.z, sign * airTopCut.y),
          toScene(airTopCut.x - ductDepth, airTopCut.z - ductTaperZ, sign * (airTopCut.y - ductTaperY)),
          toScene(airBotCut.x - ductDepth, airBotCut.z + ductTaperZ, sign * (airBotCut.y - ductTaperY)),
          toScene(airBotCut.x, airBotCut.z, sign * airBotCut.y),
          false
        );

        // Painted body-colour inward sheet-metal return lip around upper grille aperture (36 mm deep)
        const gLipD = 36;
        const gTopEdge = [gTopRow[0], gTopRow[1], gTopRow[2], gTopRow[3], gTopRow[4], gTopRow[5], gTopIn];
        const gBotEdge = [gBotRow[0], gBotRow[1], gBotRow[2], gBotRow[3], gBotRow[4], gBotRow[5], gBotIn];
        for (let k = 0; k < gTopEdge.length - 1; k++) {
          addQuad(
            toScene(gTopEdge[k].x, gTopEdge[k].z, sign * gTopEdge[k].y),
            toScene(gTopEdge[k].x - gLipD, gTopEdge[k].z, sign * gTopEdge[k].y),
            toScene(gTopEdge[k + 1].x - gLipD, gTopEdge[k + 1].z, sign * gTopEdge[k + 1].y),
            toScene(gTopEdge[k + 1].x, gTopEdge[k + 1].z, sign * gTopEdge[k + 1].y),
            false
          );
          addQuad(
            toScene(gBotEdge[k].x, gBotEdge[k].z, sign * gBotEdge[k].y),
            toScene(gBotEdge[k + 1].x, gBotEdge[k + 1].z, sign * gBotEdge[k + 1].y),
            toScene(gBotEdge[k + 1].x - gLipD, gBotEdge[k + 1].z, sign * gBotEdge[k + 1].y),
            toScene(gBotEdge[k].x - gLipD, gBotEdge[k].z, sign * gBotEdge[k].y),
            false
          );
        }
        addQuad(
          toScene(gTopIn.x, gTopIn.z, sign * gTopIn.y),
          toScene(gTopIn.x - gLipD, gTopIn.z, sign * gTopIn.y),
          toScene(gMidIn.x - gLipD, gMidIn.z, sign * gMidIn.y),
          toScene(gMidIn.x, gMidIn.z, sign * gMidIn.y),
          false
        );
        addQuad(
          toScene(gMidIn.x, gMidIn.z, sign * gMidIn.y),
          toScene(gMidIn.x - gLipD, gMidIn.z, sign * gMidIn.y),
          toScene(gBotIn.x - gLipD, gBotIn.z, sign * gBotIn.y),
          toScene(gBotIn.x, gBotIn.z, sign * gBotIn.y),
          false
        );
      }
    } else if (isOpaqueSteel && isMk1) {
      // Escort Mk1 front fascia with true open lower valance cooling slot (z in [238, 306], |y| <= 300 mm)
      const fRow0 = frontFasciaStations[0];
      const fRow1 = frontFasciaStations[1];
      const fRow2 = frontFasciaStations[2];
      const fRow3 = frontFasciaStations[3];
      const fRow4 = frontFasciaStations[4];

      addMirroredLoft([fRow0, fRow1, fRow2], {
        drawLongitudinalIndices: [],
        drawStationIndices: [],
      });
      addMirroredLoft([fRow3, fRow4], {
        drawLongitudinalIndices: [],
        drawStationIndices: [],
      });

      const vTop = (410 - 306) / (410 - 225);
      const vBot = (410 - 238) / (410 - 225);
      const slotTop = fRow2.map((p, j) => lerpPt3(p, fRow3[j], vTop));
      const slotBot = fRow2.map((p, j) => lerpPt3(p, fRow3[j], vBot));
      const cutU = 0.36; // y ≈ 300 mm inside cell j=2
      const slotTopCut = lerpPt3(slotTop[2], slotTop[3], cutU);
      const slotBotCut = lerpPt3(slotBot[2], slotBot[3], cutU);

      for (const sign of [1, -1]) {
        for (let j = 0; j < fRow2.length - 1; j++) {
          addQuad(
            toScene(fRow2[j].x, fRow2[j].z, sign * fRow2[j].y),
            toScene(slotTop[j].x, slotTop[j].z, sign * slotTop[j].y),
            toScene(slotTop[j + 1].x, slotTop[j + 1].z, sign * slotTop[j + 1].y),
            toScene(fRow2[j + 1].x, fRow2[j + 1].z, sign * fRow2[j + 1].y),
            false
          );
          addQuad(
            toScene(slotBot[j].x, slotBot[j].z, sign * slotBot[j].y),
            toScene(fRow3[j].x, fRow3[j].z, sign * fRow3[j].y),
            toScene(fRow3[j + 1].x, fRow3[j + 1].z, sign * fRow3[j + 1].y),
            toScene(slotBot[j + 1].x, slotBot[j + 1].z, sign * slotBot[j + 1].y),
            false
          );
          if (j >= 3) {
            addQuad(
              toScene(slotTop[j].x, slotTop[j].z, sign * slotTop[j].y),
              toScene(slotBot[j].x, slotBot[j].z, sign * slotBot[j].y),
              toScene(slotBot[j + 1].x, slotBot[j + 1].z, sign * slotBot[j + 1].y),
              toScene(slotTop[j + 1].x, slotTop[j + 1].z, sign * slotTop[j + 1].y),
              false
            );
          }
        }
        addQuad(
          toScene(slotTopCut.x, slotTopCut.z, sign * slotTopCut.y),
          toScene(slotBotCut.x, slotBotCut.z, sign * slotBotCut.y),
          toScene(slotBot[3].x, slotBot[3].z, sign * slotBot[3].y),
          toScene(slotTop[3].x, slotTop[3].z, sign * slotTop[3].y),
          false
        );
        // Painted inward valance return lips (52 mm deep)
        const sD = 52;
        const sTopE = [slotTop[0], slotTop[1], slotTop[2], slotTopCut];
        const sBotE = [slotBot[0], slotBot[1], slotBot[2], slotBotCut];
        for (let k = 0; k < sTopE.length - 1; k++) {
          addQuad(
            toScene(sTopE[k].x, sTopE[k].z, sign * sTopE[k].y),
            toScene(sTopE[k].x - sD, sTopE[k].z, sign * sTopE[k].y),
            toScene(sTopE[k + 1].x - sD, sTopE[k + 1].z, sign * sTopE[k + 1].y),
            toScene(sTopE[k + 1].x, sTopE[k + 1].z, sign * sTopE[k + 1].y),
            false
          );
          addQuad(
            toScene(sBotE[k].x, sBotE[k].z, sign * sBotE[k].y),
            toScene(sBotE[k + 1].x, sBotE[k + 1].z, sign * sBotE[k + 1].y),
            toScene(sBotE[k + 1].x - sD, sBotE[k + 1].z, sign * sBotE[k + 1].y),
            toScene(sBotE[k].x - sD, sBotE[k].z, sign * sBotE[k].y),
            false
          );
        }
        addQuad(
          toScene(slotTopCut.x, slotTopCut.z, sign * slotTopCut.y),
          toScene(slotTopCut.x - sD, slotTopCut.z, sign * slotTopCut.y),
          toScene(slotBotCut.x - sD, slotBotCut.z, sign * slotBotCut.y),
          toScene(slotBotCut.x, slotBotCut.z, sign * slotBotCut.y),
          false
        );
      }
    } else {
      addMirroredLoft(frontFasciaStations, {
        drawLongitudinalIndices: [],
        drawStationIndices: [],
      });
    }
    addMirroredLoft(rearTailStations, {
      drawLongitudinalIndices: [],
      drawStationIndices: [],
    });

    // Exact outer columns of front fascia & rear transom to stitch directly into continuous side skin
    const frontSideEdge: Pt3[] = frontFasciaStations.map((st) => st[st.length - 1]);
    const rearSideEdge: Pt3[] = rearTailStations.map((st) => st[st.length - 1]);

    // Beltline / upper-wing control rail sorted strictly ascending in x (u16.x -> u0.x)
    const interiorWaistPts: Pt3[] = [
      { x: rearAxleX + 25, z: isMk1 ? 700 : 686, y: bodyW - 16 }, // exact qtrWinBotC
      { x: rearAxleX + 365, z: isMk1 ? 702 : 688, y: bodyW - 12 },
      { x: -135, z: waistM + 4, y: bodyW - 10 }, // exact B-pillar base
      { x: 350, z: waistM, y: bodyW - 10 },
    ].filter((p) => p.x > u14.x + 12 && p.x < u5.x - 12);

    const topRailPts: Pt3[] = [
      u16,
      u15,
      u14,
      ...interiorWaistPts,
      u5,
      u4,
      u3,
      u2,
      u1,
      u0,
    ].sort((a, b) => a.x - b.x);

    // Lower body side rail (rear valance -> rear sill -> front sill -> lower front wing/air dam)
    const botRailPts: Array<{ x: number; z: number; y: number }> = [
      { x: rearSideEdge[4].x, z: rearSideEdge[4].z, y: rearSideEdge[4].y },
      { x: rearAxleX - escortArchCutR - 2, z: 120, y: bodyW - 18 },
      { x: rearAxleX + escortArchCutR + 2, z: 0, y: sillW },
      { x: frontAxleX - escortArchCutR - 2, z: 0, y: sillW },
      {
        x: frontAxleX + escortArchCutR + 2,
        z: isMk1 ? 115 : 52,
        y: isMk1 ? bodyW - 16 : bodyW - 12,
      },
      { x: frontSideEdge[4].x, z: frontSideEdge[4].z, y: frontSideEdge[4].y },
    ].sort((a, b) => a.x - b.x);

    const sampleRail = (
      pts: Array<{ x: number; z: number; y: number }>,
      x: number
    ): { z: number; y: number } => {
      if (x <= pts[0].x) return { z: pts[0].z, y: pts[0].y };
      const last = pts[pts.length - 1];
      if (x >= last.x) return { z: last.z, y: last.y };
      for (let i = 0; i < pts.length - 1; i++) {
        const a = pts[i];
        const b = pts[i + 1];
        if (x >= a.x && x <= b.x) {
          const span = b.x - a.x;
          const t = span > 1e-6 ? (x - a.x) / span : 0;
          return {
            z: a.z + (b.z - a.z) * t,
            y: a.y + (b.y - a.y) * t,
          };
        }
      }
      return { z: last.z, y: last.y };
    };

    const buildInteriorSideStation = (x: number): Pt3[] => {
      const top = sampleRail(topRailPts, x);
      const baseBot = sampleRail(botRailPts, x);

      let botZ = baseBot.z;
      let botY = baseBot.y;

      // Lift lower edge along circular wheel-arch cutout (radius = escortArchCutR)
      const dF = Math.abs(x - frontAxleX);
      const dR = Math.abs(x - rearAxleX);
      if (dF < escortArchCutR - 0.5) {
        const archZ = escortWheelZ + Math.sqrt(Math.max(0, escortArchCutR * escortArchCutR - dF * dF));
        if (archZ > botZ) {
          botZ = archZ;
          botY = bodyW - 4;
        }
      } else if (dR < escortArchCutR - 0.5) {
        const archZ = escortWheelZ + Math.sqrt(Math.max(0, escortArchCutR * escortArchCutR - dR * dR));
        if (archZ > botZ) {
          botZ = archZ;
          botY = bodyW - 4;
        }
      }

      const spanZ = Math.max(8, top.z - botZ);
      const y0 = top.y;
      const y1 = top.y + (bodyW + 3 - top.y) * 0.68;
      const y2 = top.y + (bodyW + 9 - top.y) * 0.84;
      const y3 = y2 * 0.52 + botY * 0.48;
      const y4 = botY;

      return [
        { x, z: top.z, y: y0 },
        { x, z: top.z - spanZ * 0.25, y: y1 },
        { x, z: top.z - spanZ * 0.5, y: y2 },
        { x, z: top.z - spanZ * 0.75, y: y3 },
        { x, z: botZ, y: y4 },
      ];
    };

    // Sample surface Y at any (x, z) on the side skin so wheel-arch flanges seat flush with zero gap
    const sampleEscortSideY = (x: number, z: number): number => {
      const st = buildInteriorSideStation(x);
      if (z >= st[0].z) return st[0].y;
      if (z <= st[st.length - 1].z) return st[st.length - 1].y;
      for (let i = 0; i < st.length - 1; i++) {
        if (z <= st[i].z && z >= st[i + 1].z) {
          const dz = st[i].z - st[i + 1].z;
          const t = dz > 1e-6 ? (st[i].z - z) / dz : 0;
          return st[i].y + (st[i + 1].y - st[i].y) * t;
        }
      }
      return bodyW - 4;
    };

    // Build strictly ordered interior longitudinal stations covering every upper station & wheel arch arc
    const minInteriorX = u16.x + 24;
    const maxInteriorX = u0.x - 24;
    const interiorXSet = new Set<number>();
    const addInteriorX = (x: number) => {
      if (x > minInteriorX && x < maxInteriorX) {
        interiorXSet.add(Number(x.toFixed(2)));
      }
    };
    for (const p of topRailPts) addInteriorX(p.x);
    for (const ax of [rearAxleX, frontAxleX]) {
      addInteriorX(ax - escortArchCutR - 2);
      addInteriorX(ax + escortArchCutR + 2);
      const archSegs = 20;
      for (let i = 0; i <= archSegs; i++) {
        const a = (i / archSegs) * Math.PI;
        addInteriorX(ax + Math.cos(a) * escortArchCutR);
      }
    }
    const sortedInteriorXs = Array.from(interiorXSet).sort((a, b) => a - b);

    // Continuous watertight side skin:
    //   Station 0    = rearSideEdge (exact outer column of rearTailStations)
    //   Station 1..N = interior continuous stations (wrapping right down to both wheel arch arcs)
    //   Station N+1  = frontSideEdge (exact outer column of frontFasciaStations incl. Mk2 front air dam)
    const continuousSideStations: Pt3[][] = [
      rearSideEdge,
      ...sortedInteriorXs.map(buildInteriorSideStation),
      frontSideEdge,
    ];
    addMirroredLoft(continuousSideStations, {
      drawLongitudinalIndices: [],
      drawStationIndices: [],
    });

    // Clean wireframe body character lines (sill, door shut lines, lower wing edges — no dense triangulation clutter)
    for (const sign of [1, -1]) {
      // Rocker sill between wheel arches
      addCurve([
        { x: rearAxleX + escortArchCutR + 2, z: 0, y: sign * sillW },
        { x: frontAxleX - escortArchCutR - 2, z: 0, y: sign * sillW },
      ]);
      // Door beltline waist rail
      addCurve([
        { x: u5.x, z: u5.z, y: sign * u5.y },
        { x: 350, z: waistM, y: sign * (bodyW - 10) },
        { x: -135, z: waistM + 4, y: sign * (bodyW - 10) },
        { x: rearAxleX + 365, z: isMk1 ? 702 : 688, y: sign * (bodyW - 12) },
        { x: rearAxleX + 25, z: isMk1 ? 700 : 686, y: sign * (bodyW - 16) },
        { x: u14.x, z: u14.z, y: sign * u14.y },
      ]);
      // A-pillar & B-pillar door shut verticals
      const aShut = buildInteriorSideStation(cowlEdgeX - 4);
      const bShut = buildInteriorSideStation(-135);
      addCurve(aShut.map((p) => ({ x: p.x, z: p.z, y: sign * p.y })));
      addCurve(bShut.map((p) => ({ x: p.x, z: p.z, y: sign * p.y })));
      // Front wing leading vertical & rear quarter trailing vertical
      addCurve(frontSideEdge.map((p) => ({ x: p.x, z: p.z, y: sign * p.y })));
      addCurve(rearSideEdge.map((p) => ({ x: p.x, z: p.z, y: sign * p.y })));
      // Lower rear quarter return
      addCurve([
        { x: rearSideEdge[4].x, z: rearSideEdge[4].z, y: sign * rearSideEdge[4].y },
        { x: rearAxleX - escortArchCutR - 2, z: 120, y: sign * (bodyW - 18) },
      ]);
    }

    // 3. Detailed Side Glasshouse, B-Pillar Post, Watertight C-Pillar Sail Panel & Iconic Beltline Swage
    // Place B-pillar top cleanly on the u10 -> u11 roof edge and C-pillar top cleanly on u11 -> u12
    const bTopT = Math.max(0.05, Math.min(0.95, (u10.x - -95) / Math.max(1, u10.x - u11.x)));
    const bPillarTopRef = lerpPt3(u10, u11, bTopT);
    const bPillarBotRef = { x: -135, z: waistM + 4, y: bodyW - 10 };
    const qtrWinTopCRef = lerpPt3(u11, u12, 0.5);
    const qtrWinBotCRef = { x: rearAxleX + 25, z: isMk1 ? 700 : 686, y: bodyW - 16 };
    const cMidFrontRef = lerpPt3(qtrWinTopCRef, qtrWinBotCRef, 0.5);

    for (const sign of [1, -1]) {
      const doorFTop = { x: u5.x, z: u5.z, y: sign * u5.y };
      const winTopA = { x: u8.x, z: u8.z, y: sign * u8.y };
      const bPillarBot = { x: bPillarBotRef.x, z: bPillarBotRef.z, y: sign * bPillarBotRef.y };
      const bPillarTop = { x: bPillarTopRef.x, z: bPillarTopRef.z, y: sign * bPillarTopRef.y };
      const qtrWinTopC = { x: qtrWinTopCRef.x, z: qtrWinTopCRef.z, y: sign * qtrWinTopCRef.y };
      const qtrWinBotC = { x: qtrWinBotCRef.x, z: qtrWinBotCRef.z, y: sign * qtrWinBotCRef.y };

      addCurve([doorFTop, winTopA, bPillarTop]);
      addCurve([bPillarTop, bPillarBot]);
      addCurve([bPillarTop, qtrWinTopC, qtrWinBotC, bPillarBot]);

      // Watertight swept C-pillar sail panel: shares exact vertices with roof (qtrWinTopC -> u12),
      // rear backlight (u12 -> u13 -> u14), and rear quarter shoulder (qtrWinBotC -> u14)
      if (panelOpacity > 0.005) {
        addQuad(
          toScene(qtrWinTopCRef.x, qtrWinTopCRef.z, sign * qtrWinTopCRef.y),
          toScene(u12.x, u12.z, sign * u12.y),
          toScene(u13.x, u13.z, sign * u13.y),
          toScene(cMidFrontRef.x, cMidFrontRef.z, sign * cMidFrontRef.y),
          false
        );
        addQuad(
          toScene(cMidFrontRef.x, cMidFrontRef.z, sign * cMidFrontRef.y),
          toScene(u13.x, u13.z, sign * u13.y),
          toScene(u14.x, u14.z, sign * u14.y),
          toScene(qtrWinBotCRef.x, qtrWinBotCRef.z, sign * qtrWinBotCRef.y),
          false
        );

        // Narrow painted 2-door B-pillar post seated cleanly between roof cantrail and door waist
        const bTopF = lerpPt3(u10, u11, Math.max(0, bTopT - 0.06));
        const bTopR = lerpPt3(u10, u11, Math.min(1, bTopT + 0.06));
        const bBotF = sampleRail(topRailPts, bPillarBotRef.x + 16);
        const bBotR = sampleRail(topRailPts, bPillarBotRef.x - 16);
        addQuad(
          toScene(bTopF.x, bTopF.z, sign * bTopF.y),
          toScene(bTopR.x, bTopR.z, sign * bTopR.y),
          toScene(bPillarBotRef.x - 16, bBotR.z, sign * bBotR.y),
          toScene(bPillarBotRef.x + 16, bBotF.z, sign * bBotF.y),
          false
        );

        // Painted body-colour A-pillar posts framing the transparent front windscreen (stations 5 -> 8)
        for (const sIdx of [5, 6, 7]) {
          const stA = upperStations[sIdx];
          const stB = upperStations[sIdx + 1];
          const aOut0 = stA[stA.length - 1];
          const aIn0 = lerpPt3(stA[stA.length - 1], stA[stA.length - 2], 0.36);
          const aOut1 = stB[stB.length - 1];
          const aIn1 = lerpPt3(stB[stB.length - 1], stB[stB.length - 2], 0.36);
          addQuad(
            toScene(aOut0.x + 2, aOut0.z + 1, sign * (aOut0.y + 1)),
            toScene(aOut1.x + 2, aOut1.z + 1, sign * (aOut1.y + 1)),
            toScene(aIn1.x + 2, aIn1.z + 1, sign * aIn1.y),
            toScene(aIn0.x + 2, aIn0.z + 1, sign * aIn0.y),
            false
          );
        }

        // Transparent tinted side door glass & rear quarter glass matching the front/rear glazing
        addGlassQuad(
          toScene(u5.x, u5.z, sign * u5.y),
          toScene(u8.x, u8.z, sign * u8.y),
          toScene(bTopF.x, bTopF.z, sign * bTopF.y),
          toScene(bPillarBotRef.x + 16, bBotF.z, sign * bBotF.y)
        );
        addGlassQuad(
          toScene(bTopR.x, bTopR.z, sign * bTopR.y),
          toScene(qtrWinTopCRef.x, qtrWinTopCRef.z, sign * qtrWinTopCRef.y),
          toScene(qtrWinBotCRef.x, qtrWinBotCRef.z, sign * qtrWinBotCRef.y),
          toScene(bPillarBotRef.x - 16, bBotR.z, sign * bBotR.y)
        );
      }

      // Iconic Escort beltline character crease (Mk1 Coke-bottle kick-up vs Mk2 crisp full-length swage)
      if (isMk1) {
        addCurve([
          { x: frontSideEdge[1].x, z: 542, y: sign * (bodyW - 34) },
          { x: frontAxleX, z: 580, y: sign * (bodyW + 2) },
          { x: 200, z: 588, y: sign * (bodyW + 2) },
          { x: -240, z: 626, y: sign * (bodyW + 2) },
          { x: rearAxleX, z: 664, y: sign * (bodyW - 2) },
          { x: rearSideEdge[1].x, z: 584, y: sign * (bodyW - 46) },
        ]);
      } else {
        addCurve([
          { x: frontSideEdge[1].x, z: 608, y: sign * (bodyW - 34) },
          { x: frontAxleX, z: 626, y: sign * (bodyW + 2) },
          { x: 0, z: 634, y: sign * (bodyW + 2) },
          { x: rearAxleX, z: 642, y: sign * (bodyW - 2) },
          { x: rearSideEdge[1].x, z: 618, y: sign * (bodyW - 46) },
        ]);
      }
    }

    // Concentric Wheel Arch Cutouts + Wide Tarmac/Forest/Standard Flares seated flush onto side skin
    if (isMk1) {
      addWheelArch(
        frontAxleX,
        escortWheelZ,
        escortArchCutR,
        bodyW,
        frontArchW,
        'bubble',
        20,
        sampleEscortSideY
      );
      addWheelArch(
        rearAxleX,
        escortWheelZ,
        escortArchCutR,
        bodyW,
        rearArchW,
        'bubble',
        20,
        sampleEscortSideY
      );
    } else {
      // Escort Mk2 pressed-alloy wheel arch extensions matching Solid Studio:
      // broad almost-vertical outer skirt band around the wheel opening, rolled inner return lip,
      // smooth pressed shoulder bend into the upper return shelf, and lower spat feet.
      const addMk2PressedAlloyArch = (axleX: number, flareOutW: number) => {
        const isStandardSteel = style.escortArchFlare === 'standard-steel';
        const isForest = style.escortArchFlare === 'forest-13';
        const isWideTarmac = style.escortArchFlare === 'tarmac-wide';

        const radialBandMm = isStandardSteel ? 20 : isForest ? 50 : isWideTarmac ? 74 : 64;
        const shelfRadialMm = isStandardSteel ? 10 : isForest ? 18 : isWideTarmac ? 28 : 24;
        const lipReturnInMm = isStandardSteel ? 8 : 13;
        const crownMaxZ = isStandardSteel
          ? escortWheelZ + escortArchCutR + 30
          : isForest
            ? escortWheelZ + escortArchCutR + 62
            : isWideTarmac
              ? escortWheelZ + escortArchCutR + 104
              : escortWheelZ + escortArchCutR + 90;

        const frontEndX = axleX + escortArchCutR;
        const rearEndX = axleX - escortArchCutR;
        const frontFootZ = sampleRail(botRailPts, frontEndX).z;
        const rearFootZ = sampleRail(botRailPts, rearEndX).z;

        const innerLipReturn: Pt3[] = [];
        const lipEdge: Pt3[] = [];
        const skirtLow: Pt3[] = [];
        const skirtHigh: Pt3[] = [];
        const shoulderRound: Pt3[] = [];
        const shelfMid: Pt3[] = [];
        const bodyFlange: Pt3[] = [];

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
          const ptAtR = (rDist: number, yVal: number, zCap = crownMaxZ): Pt3 => {
            const px = ix + rx * rDist;
            const rawZ = iz + rz * rDist;
            const pz = rz > 0.1 ? Math.min(zCap, rawZ) : rawZ;
            return { x: px, z: pz, y: yVal };
          };

          const flangePos = ptAtR(band + shelf, bodyW, crownMaxZ);
          const localBodyY = sampleEscortSideY(flangePos.x, flangePos.z);
          const seatedBodyY = localBodyY - 4;
          const effFlareW = seatedBodyY + Math.max(4, flareOutW - seatedBodyY) * flareScale;
          const effFlareSpan = Math.max(4, effFlareW - seatedBodyY);
          const skirtInLean = isStandardSteel ? 2.0 : Math.min(5.5, effFlareSpan * 0.08);
          const shoulderIn = isStandardSteel ? 5.0 : Math.min(13.5, effFlareSpan * 0.2);

          innerLipReturn.push({
            x: ix + rx * 3,
            z: iz + rz * 3,
            y: Math.max(seatedBodyY - 6, effFlareW - lipReturnInMm),
          });
          lipEdge.push({ x: ix, z: iz, y: effFlareW - 1.2 });
          skirtLow.push(ptAtR(band * 0.26, effFlareW, crownMaxZ - 14));
          skirtHigh.push(ptAtR(band * 0.82, effFlareW - skirtInLean, crownMaxZ - 8));
          shoulderRound.push(ptAtR(band, effFlareW - shoulderIn, crownMaxZ - 4));
          shelfMid.push(
            ptAtR(
              band + shelf * 0.52,
              seatedBodyY + (effFlareW - shoulderIn - seatedBodyY) * 0.48,
              crownMaxZ - 1
            )
          );
          bodyFlange.push({ x: flangePos.x, z: flangePos.z, y: seatedBodyY });
        };

        const frontMidZ = frontFootZ + (escortWheelZ - frontFootZ) * 0.5;
        pushRadialStation(frontEndX, frontFootZ, 1, 0, 0.74, isStandardSteel ? 0.5 : 0.78);
        pushRadialStation(frontEndX, frontMidZ, 1, 0, 0.9, isStandardSteel ? 0.82 : 0.95);

        const archSamples = 22;
        for (let i = 0; i <= archSamples; i++) {
          const a = Math.PI * (i / archSamples);
          const ca = Math.cos(a);
          const sa = Math.sin(a);
          const cx = axleX + ca * escortArchCutR;
          const cz = Math.max(24, escortWheelZ + sa * escortArchCutR);
          const shoulderBoost = 1.0 + 0.08 * Math.sin(a * 2) * Math.sin(a * 2);
          pushRadialStation(cx, cz, ca, sa, shoulderBoost, 1.0);
        }

        const rearMidZ = rearFootZ + (escortWheelZ - rearFootZ) * 0.5;
        pushRadialStation(rearEndX, rearMidZ, -1, 0, 0.9, isStandardSteel ? 0.82 : 0.95);
        pushRadialStation(rearEndX, rearFootZ, -1, 0, 0.74, isStandardSteel ? 0.5 : 0.78);

        const rows = [
          innerLipReturn,
          lipEdge,
          skirtLow,
          skirtHigh,
          shoulderRound,
          shelfMid,
          bodyFlange,
        ];
        const nCols = lipEdge.length;

        for (const sign of [1, -1]) {
          // Crisp wireframe outlines along wheel opening, outer vertical shoulder crease, and body flange
          addCurve(lipEdge.map((p) => ({ x: p.x, z: p.z, y: sign * p.y })));
          addCurve(shoulderRound.map((p) => ({ x: p.x, z: p.z, y: sign * p.y })));
          addCurve(bodyFlange.map((p) => ({ x: p.x, z: p.z, y: sign * p.y })));

          for (let c = 0; c < nCols; c += 4) {
            lineSegments.push([
              toScene(lipEdge[c].x, lipEdge[c].z, sign * lipEdge[c].y),
              toScene(shoulderRound[c].x, shoulderRound[c].z, sign * shoulderRound[c].y),
            ]);
            lineSegments.push([
              toScene(shoulderRound[c].x, shoulderRound[c].z, sign * shoulderRound[c].y),
              toScene(bodyFlange[c].x, bodyFlange[c].z, sign * bodyFlange[c].y),
            ]);
          }

          if (panelOpacity > 0.005) {
            for (let r = 0; r < rows.length - 1; r++) {
              for (let c = 0; c < nCols - 1; c++) {
                const p00 = rows[r][c];
                const p01 = rows[r][c + 1];
                const p10 = rows[r + 1][c];
                const p11 = rows[r + 1][c + 1];
                quadSurfaces.push([
                  toScene(p00.x, p00.z, sign * p00.y),
                  toScene(p01.x, p01.z, sign * p01.y),
                  toScene(p11.x, p11.z, sign * p11.y),
                  toScene(p10.x, p10.z, sign * p10.y),
                ]);
              }
            }
            // Seal lower front & rear spat end-caps
            for (const epIdx of [0, nCols - 1]) {
              const capRing = [
                lipEdge[epIdx],
                skirtLow[epIdx],
                skirtHigh[epIdx],
                shoulderRound[epIdx],
                shelfMid[epIdx],
                bodyFlange[epIdx],
              ];
              const innerY = bodyFlange[epIdx].y;
              for (let k = 0; k < capRing.length - 1; k++) {
                const a = capRing[k];
                const b = capRing[k + 1];
                quadSurfaces.push([
                  toScene(a.x, a.z, sign * Math.min(a.y, innerY)),
                  toScene(b.x, b.z, sign * Math.min(b.y, innerY)),
                  toScene(b.x, b.z, sign * b.y),
                  toScene(a.x, a.z, sign * a.y),
                ]);
              }
            }
          }
        }
      };

      addMk2PressedAlloyArch(frontAxleX, frontArchW);
      addMk2PressedAlloyArch(rearAxleX, rearArchW);
    }

    // Front Grille, Lamps, Spoiler & Rear Tail Detailing
    if (isMk1) {
      if (!isOpaqueSteel) {
        for (const sign of [1, -1]) {
          const lampC = toScene(frontNoseX + 8, 515, sign * 530);
          const lampGeo = makeHeadlampWireframe(lampC, 78, 36);
          geometries.push(lampGeo);
          group.add(new THREE.LineSegments(lampGeo, wireMat));

          const dogbonePts: Pt3[] = [];
          for (let i = 0; i <= 12; i++) {
            const a = (i / 12) * Math.PI * 2;
            dogbonePts.push({
              x: frontNoseX + 12,
              z: 515 + Math.sin(a) * 95,
              y: sign * (505 + Math.cos(a) * 145),
            });
          }
          addCurve(dogbonePts);
          addCurve([
            { x: frontNoseX + 42, z: 325, y: sign * 290 },
            { x: frontNoseX + 42, z: 325, y: sign * (bodyW - 15) },
            { x: frontNoseX - 95, z: 320, y: sign * bodyW },
          ]);
        }
        for (const gz of [550, 515, 480]) {
          addCurve([
            { x: frontNoseX + 26, z: gz, y: 365 },
            { x: frontNoseX + 26, z: gz, y: -365 },
          ]);
        }
      }
      addCurve([
        { x: frontSideEdge[4].x, z: frontSideEdge[4].z, y: frontSideEdge[4].y },
        { x: frontNoseX + 18, z: 170, y: 0 },
        { x: frontSideEdge[4].x, z: frontSideEdge[4].z, y: -frontSideEdge[4].y },
      ]);
      addCurve([
        { x: bootRearX + 18, z: 305, y: bodyW - 48 },
        { x: bootRearX + 8, z: 305, y: 0 },
        { x: bootRearX + 18, z: 305, y: -(bodyW - 48) },
      ]);
      for (const sign of [1, -1]) {
        addCurve(
          [
            { x: bootRearX + 16, z: 475, y: sign * 675 },
            { x: bootRearX + 16, z: 475, y: sign * 440 },
            { x: bootRearX + 22, z: 400, y: sign * 440 },
            { x: bootRearX + 22, z: 400, y: sign * 675 },
          ],
          true
        );
      }

      if (isOpaqueSteel) {
        const lm = ensureLampMats();
        // Curved Mk1 dogbone front grille with dark recessed backing, 3D woven wire mesh & chrome horizontal bars
        const mk1SampleX = (yAbs: number) => {
          const t = Math.min(1, yAbs / (bodyW - 37));
          return frontNoseX + 31 - 42 * Math.pow(t, 2.3);
        };
        const mk1BackVerts: number[] = [];
        for (const sign of [1, -1]) {
          for (let s = 0; s < 8; s++) {
            const yA = (s / 8) * 395;
            const yB = ((s + 1) / 8) * 395;
            const p0 = toScene(mk1SampleX(yA) - 4, 574, sign * yA);
            const p1 = toScene(mk1SampleX(yA) - 4, 456, sign * yA);
            const p2 = toScene(mk1SampleX(yB) - 4, 456, sign * yB);
            const p3 = toScene(mk1SampleX(yB) - 4, 574, sign * yB);
            mk1BackVerts.push(p0.x, p0.y, p0.z, p1.x, p1.y, p1.z, p2.x, p2.y, p2.z);
            mk1BackVerts.push(p0.x, p0.y, p0.z, p2.x, p2.y, p2.z, p3.x, p3.y, p3.z);
          }
        }
        const mk1BackGeo = new THREE.BufferGeometry();
        mk1BackGeo.setAttribute('position', new THREE.Float32BufferAttribute(mk1BackVerts, 3));
        mk1BackGeo.computeVertexNormals();
        geometries.push(mk1BackGeo);
        const mk1Grille = new THREE.Mesh(mk1BackGeo, lm.grilleBlack);
        mk1Grille.name = 'escort-mk1-front-grille';
        group.add(mk1Grille);

        // 3D woven metallic mesh inside Mk1 dogbone grille + curved chrome horizontal bars
        addWovenWireMeshPanel(
          'escort-mk1-upper-grille-mesh',
          388,
          460,
          570,
          (yAbs) => mk1SampleX(yAbs),
          { pitchMm: 16, wireWidthMm: 2.0, dark: true, addPerimeterFrame: true }
        );
        const mk1BarVerts: number[] = [];
        for (const gz of [552, 515, 478]) {
          for (const sign of [1, -1]) {
            for (let s = 0; s < 8; s++) {
              const yA = (s / 8) * 385;
              const yB = ((s + 1) / 8) * 385;
              const xA = mk1SampleX(yA) + 4;
              const xB = mk1SampleX(yB) + 4;
              const p0 = toScene(xA, gz + 3.5, sign * yA);
              const p1 = toScene(xA, gz - 3.5, sign * yA);
              const p2 = toScene(xB, gz - 3.5, sign * yB);
              const p3 = toScene(xB, gz + 3.5, sign * yB);
              mk1BarVerts.push(p0.x, p0.y, p0.z, p1.x, p1.y, p1.z, p2.x, p2.y, p2.z);
              mk1BarVerts.push(p0.x, p0.y, p0.z, p2.x, p2.y, p2.z, p3.x, p3.y, p3.z);
            }
          }
        }
        const mk1BarGeo = new THREE.BufferGeometry();
        mk1BarGeo.setAttribute('position', new THREE.Float32BufferAttribute(mk1BarVerts, 3));
        mk1BarGeo.computeVertexNormals();
        geometries.push(mk1BarGeo);
        group.add(new THREE.Mesh(mk1BarGeo, lm.chromeBezel));

        // Open lower valance cooling intake: recessed finned alloy radiator + 3D woven steel wire mesh
        const mk1RadPlenumGeo = new THREE.BoxGeometry(10, 82, 620);
        geometries.push(mk1RadPlenumGeo);
        const mk1RadPlenum = new THREE.Mesh(mk1RadPlenumGeo, lm.grilleBlack);
        mk1RadPlenum.position.copy(toScene(frontNoseX - 28, 272, 0));
        group.add(mk1RadPlenum);

        const mk1RadCoreGeo = new THREE.BoxGeometry(16, 62, 540);
        geometries.push(mk1RadCoreGeo);
        const mk1RadCore = new THREE.Mesh(mk1RadCoreGeo, lm.radiatorCore);
        mk1RadCore.name = 'escort-mk1-lower-radiator-core';
        mk1RadCore.position.copy(toScene(frontNoseX - 12, 272, 0));
        group.add(mk1RadCore);

        addWovenWireMeshPanel(
          'escort-mk1-lower-intake-mesh',
          296,
          240,
          304,
          (yAbs) => frontNoseX + 12 - 32 * Math.pow(Math.min(1, yAbs / 740), 2.1),
          { pitchMm: 14, wireWidthMm: 2.1, dark: false, addPerimeterFrame: true }
        );

        for (const sign of [1, -1] as const) {
          const sideTag = sign > 0 ? 'left' : 'right';
          addHalogenReflectorLamp(toScene(frontNoseX + 10, 515, sign * 530), 78, 36, {
            name: `escort-mk1-headlamp-${sideTag}`,
          });
          // Front amber indicator under Mk1 headlamps
          addMultiSegmentLampCluster(
            `escort-mk1-front-indicator-${sideTag}`,
            1,
            frontNoseX + 10,
            385,
            34,
            490,
            595,
            sign,
            [{ role: 'amber', fraction: 1.0 }],
            20
          );
          // Classic Mk1 horizontal 3-segment rear tail lamp (inner clear reverse | red brake/tail | outer amber indicator)
          addMultiSegmentLampCluster(
            `escort-mk1-tail-lamp-${sideTag}`,
            -1,
            bootRearX + 4,
            438,
            78,
            440,
            675,
            sign,
            [
              { role: 'reverse', fraction: 0.2 },
              { role: 'red', fraction: 0.48 },
              { role: 'amber', fraction: 0.32 },
            ],
            26
          );
        }
      }
    } else {
      // Escort Mk2 RS1800 / Works Gr.4: Full-width grille, twin 7" recessed headlamps, 4 Cibie spotlights & Gr.4 air dam
      for (const sign of [1, -1]) {
        if (!isOpaqueSteel) {
          const headlampC = toScene(frontNoseX + 8, 518, sign * 575);
          const spotTopC = toScene(frontNoseX + 42, 515, sign * 245);
          const spotLowC = toScene(frontNoseX + 48, 345, sign * 320);

          const headlampGeo = makeHeadlampWireframe(headlampC, 76, 36);
          const spotTopGeo = makeHeadlampWireframe(spotTopC, 72, 42);
          const spotLowGeo = makeHeadlampWireframe(spotLowC, 72, 42);
          geometries.push(headlampGeo, spotTopGeo, spotLowGeo);
          group.add(new THREE.LineSegments(headlampGeo, wireMat));
          group.add(new THREE.LineSegments(spotTopGeo, wireMat));
          group.add(new THREE.LineSegments(spotLowGeo, wireMat));

          addCurve(
            [
              { x: frontNoseX + 8, z: 595, y: sign * 685 },
              { x: frontNoseX + 10, z: 595, y: sign * 440 },
              { x: frontNoseX + 8, z: 438, y: sign * 440 },
              { x: frontNoseX + 6, z: 438, y: sign * 685 },
            ],
            true
          );
        }

        // Deep Works Group 4 Front Air Dam / Chin Spoiler wireframe outline (solid body-colour skinned above)
        addCurve([
          { x: frontSideEdge[3].x, z: frontSideEdge[3].z, y: sign * frontSideEdge[3].y },
          { x: frontSideEdge[4].x, z: frontSideEdge[4].z, y: sign * frontSideEdge[4].y },
          { x: frontAxleX + escortArchCutR + 2, z: 52, y: sign * (bodyW - 12) },
        ]);
      }

      if (!isOpaqueSteel) {
        addCurve(
          [
            { x: frontNoseX + 12, z: 590, y: 425 },
            { x: frontNoseX + 12, z: 590, y: -425 },
            { x: frontNoseX + 10, z: 440, y: -425 },
            { x: frontNoseX + 10, z: 440, y: 425 },
          ],
          true
        );
        for (const gz of [542, 492]) {
          addCurve([
            { x: frontNoseX + 12, z: gz, y: 425 },
            { x: frontNoseX + 12, z: gz, y: -425 },
          ]);
        }
        addCurve(
          [
            { x: frontNoseX + 28, z: 240, y: 310 },
            { x: frontNoseX + 28, z: 240, y: -310 },
            { x: frontNoseX + 44, z: 105, y: -310 },
            { x: frontNoseX + 44, z: 105, y: 310 },
          ],
          true
        );
      }
      addCurve([
        { x: frontSideEdge[4].x, z: 52, y: frontSideEdge[4].y },
        { x: frontNoseX + 60, z: 52, y: 0 },
        { x: frontSideEdge[4].x, z: 52, y: -frontSideEdge[4].y },
      ]);

      // RS1800 Rear Ducktail Spoiler (selectable Matt Black Rubber or Body-Coloured GRP) & Mk2 Tail Lamps
      const ducktailBase = upperStations[16];
      const ducktailCrest = makeCamberedStation(bootRearX - 62, 702, bodyW - 54, 692, -12, 2.0, 2.0);
      const ducktailBackLip = makeCamberedStation(bootRearX - 66, 684, bodyW - 54, 676, -12, 2.0, 2.0);
      const ducktailUnder = makeCamberedStation(bootRearX - 2, 622, bodyW - 48, 612, -18, 2.1, 2.1);

      // Crisp wireframe contour on ducktail crest
      for (const sign of [1, -1]) {
        addCurve(ducktailCrest.map((p) => ({ x: p.x, z: p.z, y: sign * p.y })));
      }

      if (panelOpacity > 0.005) {
        const spoilerQuads: Array<[THREE.Vector3, THREE.Vector3, THREE.Vector3, THREE.Vector3]> = [];
        const spoilerRows = [ducktailBase, ducktailCrest, ducktailBackLip, ducktailUnder];
        for (const sign of [1, -1]) {
          for (let r = 0; r < spoilerRows.length - 1; r++) {
            const stA = spoilerRows[r];
            const stB = spoilerRows[r + 1];
            for (let j = 0; j < stA.length - 1; j++) {
              spoilerQuads.push([
                toScene(stA[j].x, stA[j].z, sign * stA[j].y),
                toScene(stB[j].x, stB[j].z, sign * stB[j].y),
                toScene(stB[j + 1].x, stB[j + 1].z, sign * stB[j + 1].y),
                toScene(stA[j + 1].x, stA[j + 1].z, sign * stA[j + 1].y),
              ]);
            }
          }
          // Close outer endcaps on both left/right ends of the ducktail wing
          const endIdx = ducktailBase.length - 1;
          spoilerQuads.push([
            toScene(ducktailBase[endIdx].x, ducktailBase[endIdx].z, sign * ducktailBase[endIdx].y),
            toScene(ducktailCrest[endIdx].x, ducktailCrest[endIdx].z, sign * ducktailCrest[endIdx].y),
            toScene(
              ducktailBackLip[endIdx].x,
              ducktailBackLip[endIdx].z,
              sign * ducktailBackLip[endIdx].y
            ),
            toScene(ducktailUnder[endIdx].x, ducktailUnder[endIdx].z, sign * ducktailUnder[endIdx].y),
          ]);
        }

        const spVerts: number[] = [];
        for (const [p0, p1, p2, p3] of spoilerQuads) {
          spVerts.push(p0.x, p0.y, p0.z, p1.x, p1.y, p1.z, p2.x, p2.y, p2.z);
          spVerts.push(p0.x, p0.y, p0.z, p2.x, p2.y, p2.z, p3.x, p3.y, p3.z);
        }
        const spoilerGeo = new THREE.BufferGeometry();
        spoilerGeo.setAttribute('position', new THREE.Float32BufferAttribute(spVerts, 3));
        spoilerGeo.computeVertexNormals();
        geometries.push(spoilerGeo);

        let spoilerMat: THREE.Material;
        if (rearSpoilerFinish === 'matte-black-rubber') {
          spoilerMat = isOpaqueSteel
            ? new THREE.MeshStandardMaterial({
                color: 0x1c2026,
                metalness: 0.03,
                roughness: 0.88,
                side: THREE.DoubleSide,
                transparent: false,
                opacity: 1.0,
                depthWrite: true,
                polygonOffset: true,
                polygonOffsetFactor: 1,
                polygonOffsetUnits: 1,
              })
            : new THREE.MeshBasicMaterial({
                color: 0x1e293b,
                transparent: true,
                opacity: Math.min(0.82, Math.max(0.28, panelOpacity * 1.25)),
                side: THREE.DoubleSide,
                depthWrite: false,
              });
          materials.push(spoilerMat);
        } else {
          // Body-coloured fibreglass (GRP) construction: uses exact painted body finish (or gloss GRP in Bare Steel)
          if (isOpaqueSteel && opaqueFinishSpec.isBareMetal) {
            spoilerMat = new THREE.MeshPhysicalMaterial({
              color: opaqueFinishSpec.hex,
              metalness: 0.06,
              roughness: 0.26,
              clearcoat: 0.85,
              clearcoatRoughness: 0.14,
              side: THREE.DoubleSide,
              transparent: false,
              opacity: 1.0,
              depthWrite: true,
              polygonOffset: true,
              polygonOffsetFactor: 1,
              polygonOffsetUnits: 1,
            });
            materials.push(spoilerMat);
          } else {
            spoilerMat = ghostMat;
          }
        }

        const spoilerMesh = new THREE.Mesh(spoilerGeo, spoilerMat);
        spoilerMesh.name = 'escort-rear-spoiler';
        spoilerMesh.userData.spoilerFinish = rearSpoilerFinish;
        if (isOpaqueSteel) {
          spoilerMesh.castShadow = true;
          spoilerMesh.receiveShadow = true;
        }
        group.add(spoilerMesh);
      }
      addCurve([
        { x: bootRearX + 22, z: 290, y: bodyW - 52 },
        { x: bootRearX + 14, z: 290, y: 0 },
        { x: bootRearX + 22, z: 290, y: -(bodyW - 52) },
      ]);
      for (const sign of [1, -1]) {
        addCurve(
          [
            { x: bootRearX + 14, z: 525, y: sign * 695 },
            { x: bootRearX + 14, z: 525, y: sign * 410 },
            { x: bootRearX + 20, z: 408, y: sign * 410 },
            { x: bootRearX + 20, z: 408, y: sign * 695 },
          ],
          true
        );
      }

      // Detailed Opaque-Mode Recessed Grille, Curved Louvres, Wire Mesh, Open Lower Air-Dam Intake & Lamp Optics
      if (isOpaqueSteel) {
        const lm = ensureLampMats();

        // Exact Mk2 nose camber sampler for upper grille (z in [440, 590])
        const sampleMk2GrilleX = (yAbs: number) => {
          const t = Math.min(1, yAbs / (bodyW - 35));
          return frontNoseX + 16 - 30 * Math.pow(t, 2.3);
        };

        // 1. Deep satin-black recessed full-width Mk2 grille & headlamp housing cavity (44 mm rearward)
        const cavityBackVerts: number[] = [];
        for (const sign of [1, -1]) {
          for (let s = 0; s < 10; s++) {
            const yA = (s / 10) * 692;
            const yB = ((s + 1) / 10) * 692;
            const xA = sampleMk2GrilleX(yA) - 38;
            const xB = sampleMk2GrilleX(yB) - 38;
            const p0 = toScene(xA, 594, sign * yA);
            const p1 = toScene(xA, 436, sign * yA);
            const p2 = toScene(xB, 436, sign * yB);
            const p3 = toScene(xB, 594, sign * yB);
            cavityBackVerts.push(p0.x, p0.y, p0.z, p1.x, p1.y, p1.z, p2.x, p2.y, p2.z);
            cavityBackVerts.push(p0.x, p0.y, p0.z, p2.x, p2.y, p2.z, p3.x, p3.y, p3.z);
          }
        }
        const cavityBackGeo = new THREE.BufferGeometry();
        cavityBackGeo.setAttribute('position', new THREE.Float32BufferAttribute(cavityBackVerts, 3));
        cavityBackGeo.computeVertexNormals();
        geometries.push(cavityBackGeo);
        const grilleMesh = new THREE.Mesh(cavityBackGeo, lm.grilleBlack);
        grilleMesh.name = 'escort-mk2-front-grille';
        group.add(grilleMesh);

        // Recessed upper alloy radiator core & end tanks visible through grille slats + wire-mesh stoneguard
        const upperRadGrp = new THREE.Group();
        upperRadGrp.name = 'escort-mk2-upper-radiator-core';
        const upRadCoreGeo = new THREE.BoxGeometry(14, 134, 720);
        geometries.push(upRadCoreGeo);
        const upRadCore = new THREE.Mesh(upRadCoreGeo, lm.radiatorCore);
        upRadCore.position.copy(toScene(frontNoseX - 24, 514, 0));
        upperRadGrp.add(upRadCore);
        for (const sign of [1, -1]) {
          const tankGeo = new THREE.BoxGeometry(20, 142, 34);
          geometries.push(tankGeo);
          const tank = new THREE.Mesh(tankGeo, lm.radiatorTank);
          tank.position.copy(toScene(frontNoseX - 23, 514, sign * 372));
          upperRadGrp.add(tank);
        }
        for (let r = 0; r < 6; r++) {
          const finGeo = new THREE.BoxGeometry(4, 3, 712);
          geometries.push(finGeo);
          const fin = new THREE.Mesh(finGeo, lm.housingBlack);
          fin.position.copy(toScene(frontNoseX - 16, 458 + r * 22, 0));
          upperRadGrp.add(fin);
        }
        group.add(upperRadGrp);

        // 3D woven dark-gunmetal wire-mesh stoneguard recessed behind curved Mk2 grille slats
        addWovenWireMeshPanel(
          'escort-mk2-upper-grille-mesh',
          422,
          444,
          584,
          (yAbs) => sampleMk2GrilleX(yAbs) - 7,
          { pitchMm: 16, wireWidthMm: 2.0, dark: true, addPerimeterFrame: false }
        );

        // Curved 3D Mk2 horizontal louvre slats (angled blades following exact nose camber) + vertical stanchions + bezel
        const slatVerts: number[] = [];
        const emitCamberedBlade = (
          yStart: number,
          yEnd: number,
          zFront: number,
          bladeH: number,
          bladeDepth: number,
          segs: number,
          xExtra = 2.5
        ) => {
          for (let i = 0; i < segs; i++) {
            const yA = yStart + ((yEnd - yStart) * i) / segs;
            const yB = yStart + ((yEnd - yStart) * (i + 1)) / segs;
            const xA = sampleMk2GrilleX(Math.abs(yA)) + xExtra;
            const xB = sampleMk2GrilleX(Math.abs(yB)) + xExtra;
            // Front face of louvre slat
            const f0 = toScene(xA, zFront + bladeH * 0.5, yA);
            const f1 = toScene(xA, zFront - bladeH * 0.5, yA);
            const f2 = toScene(xB, zFront - bladeH * 0.5, yB);
            const f3 = toScene(xB, zFront + bladeH * 0.5, yB);
            slatVerts.push(f0.x, f0.y, f0.z, f1.x, f1.y, f1.z, f2.x, f2.y, f2.z);
            slatVerts.push(f0.x, f0.y, f0.z, f2.x, f2.y, f2.z, f3.x, f3.y, f3.z);
            // Upper swept louvre depth shelf (gives authentic 3D thickness from elevated 3/4 view)
            const b0 = toScene(xA - bladeDepth, zFront + bladeH * 0.5 + 3, yA);
            const b3 = toScene(xB - bladeDepth, zFront + bladeH * 0.5 + 3, yB);
            slatVerts.push(f0.x, f0.y, f0.z, f3.x, f3.y, f3.z, b3.x, b3.y, b3.z);
            slatVerts.push(f0.x, f0.y, f0.z, b3.x, b3.y, b3.z, b0.x, b0.y, b0.z);
          }
        };

        // 6 curved horizontal louvre slats across center grille bay (|y| <= 426)
        for (const gz of [574, 551, 528, 505, 482, 459]) {
          emitCamberedBlade(-426, 426, gz, 4.8, 13, 14, 2.2);
        }
        // Full-width cambered top & bottom grille surround bezel rails (|y| <= 688)
        emitCamberedBlade(-688, 688, 588, 8.5, 18, 18, 3.2);
        emitCamberedBlade(-688, 688, 442, 8.5, 18, 18, 2.8);

        const slatGeo = new THREE.BufferGeometry();
        slatGeo.setAttribute('position', new THREE.Float32BufferAttribute(slatVerts, 3));
        slatGeo.computeVertexNormals();
        geometries.push(slatGeo);
        const slatMesh = new THREE.Mesh(slatGeo, lm.grilleSlat);
        slatMesh.name = 'escort-mk2-grille-slats';
        group.add(slatMesh);

        // Subtle bright-silver period Mk2 perimeter grille highlight trim bead
        const trimVerts: number[] = [];
        for (const gz of [591.5, 439]) {
          for (let i = 0; i < 18; i++) {
            const yA = -686 + (1372 * i) / 18;
            const yB = -686 + (1372 * (i + 1)) / 18;
            const xA = sampleMk2GrilleX(Math.abs(yA)) + 4.2;
            const xB = sampleMk2GrilleX(Math.abs(yB)) + 4.2;
            const p0 = toScene(xA, gz + 1.6, yA);
            const p1 = toScene(xA, gz - 1.6, yA);
            const p2 = toScene(xB, gz - 1.6, yB);
            const p3 = toScene(xB, gz + 1.6, yB);
            trimVerts.push(p0.x, p0.y, p0.z, p1.x, p1.y, p1.z, p2.x, p2.y, p2.z);
            trimVerts.push(p0.x, p0.y, p0.z, p2.x, p2.y, p2.z, p3.x, p3.y, p3.z);
          }
        }
        const trimGeo = new THREE.BufferGeometry();
        trimGeo.setAttribute('position', new THREE.Float32BufferAttribute(trimVerts, 3));
        trimGeo.computeVertexNormals();
        geometries.push(trimGeo);
        group.add(new THREE.Mesh(trimGeo, lm.chromeBezel));

        // Vertical grille support ribs (y = 0, ±212) & twin recessed headlamp-bay dividers (|y| = 430)
        for (const vy of [0, -212, 212]) {
          const ribGeo = new THREE.BoxGeometry(12, 146, 6);
          geometries.push(ribGeo);
          const rib = new THREE.Mesh(ribGeo, lm.grilleSlat);
          rib.position.copy(toScene(sampleMk2GrilleX(Math.abs(vy)) - 2, 515, vy));
          group.add(rib);
        }
        for (const sign of [1, -1]) {
          const divGeo = new THREE.BoxGeometry(26, 152, 12);
          geometries.push(divGeo);
          const divMesh = new THREE.Mesh(divGeo, lm.grilleSlat);
          divMesh.position.copy(toScene(sampleMk2GrilleX(430) - 8, 515, sign * 430));
          group.add(divMesh);

          // Satin-black recessed rectangular headlamp bezel surround cheek around 7" headlamp
          const outerBezelGeo = new THREE.BoxGeometry(24, 152, 10);
          geometries.push(outerBezelGeo);
          const outerBezel = new THREE.Mesh(outerBezelGeo, lm.grilleSlat);
          outerBezel.position.copy(toScene(sampleMk2GrilleX(684) - 8, 515, sign * 684));
          group.add(outerBezel);
        }

        // 2. Open Lower Air-Dam Cooling Intake: dark plenum + finned alloy oil cooler/radiator + 3D woven steel wire mesh
        const sampleLowerAirDamX = (yAbs: number, zMm: number) => {
          const v = Math.max(0, Math.min(1, (230 - zMm) / (230 - 52)));
          const tTop = Math.min(1, yAbs / (bodyW - 40));
          const tBot = Math.min(1, yAbs / (bodyW - 22));
          const xTop = frontNoseX + 14 - 20 * Math.pow(tTop, 2.1);
          const xBot = frontNoseX + 60 - 8 * Math.pow(tBot, 2.0);
          return xTop + (xBot - xTop) * v;
        };

        // Dark plenum backing at rear of lower air-dam duct (x = frontNoseX - 58)
        const lowerPlenumGeo = new THREE.BoxGeometry(12, 128, 636);
        geometries.push(lowerPlenumGeo);
        const lowerPlenum = new THREE.Mesh(lowerPlenumGeo, lm.grilleBlack);
        lowerPlenum.position.copy(toScene(frontNoseX - 54, 153, 0));
        group.add(lowerPlenum);

        // Recessed finned aluminium lower radiator & tarmac Group 4 oil-cooler core visible through the wire mesh
        const lowerRadGrp = new THREE.Group();
        lowerRadGrp.name = 'escort-mk2-lower-radiator-core';
        const lowCoreGeo = new THREE.BoxGeometry(18, 98, 536);
        geometries.push(lowCoreGeo);
        const lowCore = new THREE.Mesh(lowCoreGeo, lm.radiatorCore);
        lowCore.position.copy(toScene(frontNoseX - 28, 153, 0));
        lowerRadGrp.add(lowCore);
        for (const sign of [1, -1]) {
          const lowTankGeo = new THREE.BoxGeometry(24, 104, 30);
          geometries.push(lowTankGeo);
          const lowTank = new THREE.Mesh(lowTankGeo, lm.radiatorTank);
          lowTank.position.copy(toScene(frontNoseX - 27, 153, sign * 282));
          lowerRadGrp.add(lowTank);
        }
        // Horizontal radiator cooling fin louver rows across core face
        for (let r = 0; r < 6; r++) {
          const finGeo = new THREE.BoxGeometry(5, 3, 530);
          geometries.push(finGeo);
          const fin = new THREE.Mesh(finGeo, lm.housingBlack);
          fin.position.copy(toScene(frontNoseX - 18, 113 + r * 16, 0));
          lowerRadGrp.add(fin);
        }
        group.add(lowerRadGrp);

        // Genuine 3D see-through diagonal woven steel wire-mesh screen recessed 12 mm inside open lower air-dam mouth
        addWovenWireMeshPanel(
          'escort-mk2-lower-intake-mesh',
          314,
          94,
          212,
          (yAbs, zMm) => sampleLowerAirDamX(yAbs, zMm) - 12,
          { pitchMm: 15, wireWidthMm: 2.2, dark: false, addPerimeterFrame: true }
        );

        // 3. Twin 7" Halogen Reflector Headlamps + 4x Cibie Rally Spotlights + Front Amber Indicators
        for (const sign of [1, -1] as const) {
          const sideTag = sign > 0 ? 'left' : 'right';
          addHalogenReflectorLamp(toScene(sampleMk2GrilleX(575) + 3, 515, sign * 575), 76, 34, {
            name: `escort-mk2-headlamp-${sideTag}`,
          });
          addHalogenReflectorLamp(toScene(frontNoseX + 54, 515, sign * 245), 72, 38, {
            name: `escort-mk2-cibie-upper-${sideTag}`,
            includePodRear: true,
            stalkBackMm: 24,
            footDropMm: 18,
          });
          addHalogenReflectorLamp(toScene(frontNoseX + 58, 345, sign * 320), 72, 38, {
            name: `escort-mk2-cibie-lower-${sideTag}`,
            includePodRear: true,
            stalkBackMm: 26,
            footDropMm: 16,
          });

          // Works Group 4 bumperless Mk2: front amber turn-signal indicators relocated into the front valance
          // (When front quarter bumpers ARE fitted, the Mk2 indicators mount directly inside the bumpers below)
          if (frontQuarterBumpers === 'none') {
            addMultiSegmentLampCluster(
              `escort-mk2-front-indicator-${sideTag}`,
              1,
              frontNoseX + 8,
              382,
              36,
              525,
              665,
              sign,
              [{ role: 'amber', fraction: 1.0 }],
              20,
              { mountLocation: 'valance' }
            );
          }

          // 3. Authentic Mk2 Multi-Segment Rear Tail Lamp Cluster (Magnum 25-19-98-5/6):
          //    Inner Clear/White Reverse (22%) | Middle Red Brake/Tail (48%) | Outer Amber Indicator (30%)
          addMultiSegmentLampCluster(
            `escort-mk2-tail-lamp-${sideTag}`,
            -1,
            bootRearX + 2,
            466.5,
            117,
            410,
            695,
            sign,
            [
              { role: 'reverse', fraction: 0.22 },
              { role: 'red', fraction: 0.48 },
              { role: 'amber', fraction: 0.3 },
            ],
            26
          );
        }

        // Satin-black Mk2 rear bumper bar & rear number plate backing plaque
        const rearBumperGeo = new THREE.BoxGeometry(34, 48, (bodyW - 46) * 2);
        geometries.push(rearBumperGeo);
        const rearBumper = new THREE.Mesh(rearBumperGeo, lm.housingBlack);
        rearBumper.name = 'escort-mk2-rear-bumper';
        rearBumper.position.copy(toScene(bootRearX - 4, 290, 0));
        rearBumper.castShadow = true;
        group.add(rearBumper);

        const rearPlateGeo = new THREE.BoxGeometry(8, 102, 490);
        geometries.push(rearPlateGeo);
        const rearPlate = new THREE.Mesh(rearPlateGeo, lm.housingBlack);
        rearPlate.name = 'escort-mk2-rear-plate';
        rearPlate.position.copy(toScene(bootRearX + 4, 464, 0));
        group.add(rearPlate);
      }
    }

    // Period Ford Escort Mexico / RS Front Quarter Bumpers (Magnum / GRP4 spec: ~410 mm contour, ~78 mm side return, 55 mm height)
    if (frontQuarterBumpers !== 'none') {
      const zBumper = isMk1 ? 324 : 314;
      const yInner = isMk1 ? 355 : 424; // Mk2 clears lower Cibie outer edge (320 + 72 = 392 mm) by +32 mm
      const yCornerStart = isMk1 ? 705 : 720;
      const xCornerRear = frontNoseX - 18; // Tight wrap around the front wing corner
      const xRearEnd = frontNoseX - (isMk1 ? 50 : 52); // Real-world ~78 mm side return past corner bend (stops well ahead of front arch)
      const frontStandoff = 26;
      const sideStandoff = 12;

      const sampleValanceX = (yAbs: number) => {
        if (isMk1) {
          const t = Math.min(1, yAbs / 742);
          return frontNoseX + 23.6 - 33.2 * Math.pow(t, 2.05);
        }
        const t = Math.min(1, yAbs / 759.4);
        return frontNoseX + 14.5 - 22.4 * Math.pow(t, 2.15);
      };

      // Build ordered 2D wrap-around centerline path on +Y side (mirrored via sign = +1 | -1)
      const path2D: Array<{ x: number; y: number }> = [];
      const frontSteps = 4;
      for (let i = 0; i <= frontSteps; i++) {
        const y = yInner + ((yCornerStart - yInner) * i) / frontSteps;
        path2D.push({ x: sampleValanceX(y) + frontStandoff, y });
      }
      const p0Corner = path2D[path2D.length - 1];
      const ySideCorner = sampleEscortSideY(xCornerRear, zBumper) + sideStandoff;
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
        path2D.push({ x, y: sampleEscortSideY(x, zBumper) + sideStandoff });
      }

      // Compute smooth outward normals (nx, ny) in the horizontal vehicle plane
      const pathNormals: Array<{ nx: number; ny: number }> = path2D.map((_, idx) => {
        const prev = path2D[Math.max(0, idx - 1)];
        const next = path2D[Math.min(path2D.length - 1, idx + 1)];
        const tx = next.x - prev.x;
        const ty = next.y - prev.y;
        const len = Math.hypot(tx, ty) || 1;
        return { nx: ty / len, ny: -tx / len };
      });

      if (!isOpaqueSteel) {
        for (const sign of [1, -1]) {
          for (const zOff of [-22, 22]) {
            addCurve(
              path2D.map((p, idx) => ({
                x: p.x + pathNormals[idx].nx * 18,
                z: zBumper + zOff,
                y: sign * (p.y + pathNormals[idx].ny * 18),
              }))
            );
          }
        }
      } else {
        const lm = ensureLampMats();
        const bumperMat =
          frontQuarterBumpers === 'chrome'
            ? new THREE.MeshStandardMaterial({
                color: 0xeaf0f6,
                metalness: 0.96,
                roughness: 0.11,
                side: THREE.DoubleSide,
              })
            : new THREE.MeshStandardMaterial({
                color: 0x1a1e25,
                metalness: 0.24,
                roughness: 0.48,
                side: THREE.DoubleSide,
              });
        const rubberCapMat = new THREE.MeshStandardMaterial({
          color: 0x14171d,
          metalness: 0.04,
          roughness: 0.86,
          side: THREE.DoubleSide,
        });
        materials.push(bumperMat, rubberCapMat);

        // Pressed-steel C-channel blade cross-section (55 mm tall x 32 mm deep): [outwardOffsetMm, zOffsetMm]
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

          // 1. Swept C-channel blade mesh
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
          const bladeGeo = new THREE.BufferGeometry();
          bladeGeo.setAttribute('position', new THREE.Float32BufferAttribute(bladeVerts, 3));
          bladeGeo.computeVertexNormals();
          geometries.push(bladeGeo);
          const bladeMesh = new THREE.Mesh(bladeGeo, bumperMat);
          bladeMesh.name = 'qtr-bumper-blade';
          bladeMesh.castShadow = true;
          bladeMesh.receiveShadow = true;
          qtrGrp.add(bladeMesh);

          // 2. Molded black rubber end caps closing both inboard and rear wing tips
          const capVerts: number[] = [];
          const pushEndCap = (ring: THREE.Vector3[], offsetVec: THREE.Vector3) => {
            const shifted = ring.map((v) => v.clone().add(offsetVec));
            const center = new THREE.Vector3();
            for (const v of shifted) center.add(v);
            center.multiplyScalar(1 / shifted.length);
            for (let k = 0; k < shifted.length; k++) {
              const kNext = (k + 1) % shifted.length;
              // Outer end face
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
              // Short rubber collar sleeve bridging ring -> shifted
              const a = ring[k];
              const b = ring[kNext];
              const c = shifted[kNext];
              const d = shifted[k];
              capVerts.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
              capVerts.push(a.x, a.y, a.z, c.x, c.y, c.z, d.x, d.y, d.z);
            }
          };
          // Inboard end cap extends 5 mm toward centerline; trailing wing end cap extends 5 mm rearward (-X)
          pushEndCap(rings[0], new THREE.Vector3(0, 0, sign * 5));
          pushEndCap(rings[rings.length - 1], new THREE.Vector3(-5, 0, 0));

          const capGeo = new THREE.BufferGeometry();
          capGeo.setAttribute('position', new THREE.Float32BufferAttribute(capVerts, 3));
          capGeo.computeVertexNormals();
          geometries.push(capGeo);
          const capMesh = new THREE.Mesh(capGeo, rubberCapMat);
          capMesh.name = 'qtr-bumper-endcaps';
          qtrGrp.add(capMesh);

          // 3. Authentic Mk2 bumper-mounted front amber indicator recessed directly into the quarter bumper face
          if (!isMk1) {
            const indInY = 516;
            const indOutY = 654;
            const indMidY = (indInY + indOutY) * 0.5;
            const xIn = sampleValanceX(indInY) + frontStandoff;
            const xOut = sampleValanceX(indOutY) + frontStandoff;
            const xMidFace = sampleValanceX(indMidY) + frontStandoff + 20.5;
            const indYaw = sign * Math.atan2(xIn - xOut, indOutY - indInY);
            addMultiSegmentLampCluster(
              `escort-mk2-front-indicator-${sideTag}`,
              1,
              xMidFace,
              zBumper,
              28,
              indInY,
              indOutY,
              sign,
              [{ role: 'amber', fraction: 1.0 }],
              16,
              { yawRad: indYaw, parent: qtrGrp, mountLocation: 'bumper' }
            );
          }

          // 4. Forged satin-black bumper mounting irons + domed chrome coach bolts (flanking the Mk2 bumper indicator)
          const boltYs = isMk1 ? [410, 610] : [466, 694];
          for (const by of boltYs) {
            const xSkin = sampleValanceX(by);
            const xCenterB = xSkin + frontStandoff;
            const ironLen = 36;
            const ironGeo = new THREE.BoxGeometry(ironLen, 16, 20);
            geometries.push(ironGeo);
            const ironMesh = new THREE.Mesh(ironGeo, lm.housingBlack);
            ironMesh.position.copy(toScene(xCenterB - ironLen * 0.38, zBumper, sign * by));
            qtrGrp.add(ironMesh);

            // Domed chrome carriage bolt head on outer bumper face
            const boltGeo = new THREE.SphereGeometry(7, 12, 8);
            geometries.push(boltGeo);
            const boltMesh = new THREE.Mesh(boltGeo, lm.chromeBezel);
            boltMesh.scale.set(0.45, 1, 1);
            boltMesh.position.copy(toScene(xCenterB + 20.5, zBumper, sign * by));
            qtrGrp.add(boltMesh);
          }

          // Trailing side-wing mounting standoff & chrome side bolt
          const sideBoltX = xRearEnd + 20;
          const sideWingY = sampleEscortSideY(sideBoltX, zBumper);
          const sideBracketGeo = new THREE.BoxGeometry(16, 14, 20);
          geometries.push(sideBracketGeo);
          const sideBracket = new THREE.Mesh(sideBracketGeo, lm.housingBlack);
          sideBracket.position.copy(toScene(sideBoltX, zBumper, sign * (sideWingY + 9)));
          qtrGrp.add(sideBracket);

          const sideBoltGeo = new THREE.SphereGeometry(6, 10, 8);
          geometries.push(sideBoltGeo);
          const sideBolt = new THREE.Mesh(sideBoltGeo, lm.chromeBezel);
          sideBolt.scale.set(1, 1, 0.45);
          sideBolt.position.copy(toScene(sideBoltX, zBumper, sign * (sideWingY + sideStandoff + 20.5)));
          qtrGrp.add(sideBolt);

          group.add(qtrGrp);
        }
      }
    }

    if (showWheels) {
      const trackSpec = getEscortWheelTrackSpec(
        isMk1,
        style.escortArchFlare ?? 'tarmac-1700',
        style.wheelStagger ?? 'tarmac-stagger'
      );
      const wheelZ = 175; // 135 mm ride height + 175 mm = 310 mm = exact tire rolling radius
      for (const sign of [1, -1]) {
        const fCenter = toScene(frontAxleX, wheelZ, sign * trackSpec.frontTrackHalfMm);
        const rCenter = toScene(rearAxleX, wheelZ, sign * trackSpec.rearTrackHalfMm);
        addWheel(fCenter, trackSpec.tireRadiusMm, trackSpec.rimRadiusMm, trackSpec.frontWheelWidthMm, 'front');
        addWheel(rCenter, trackSpec.tireRadiusMm, trackSpec.rimRadiusMm, trackSpec.rearWheelWidthMm, 'rear');
      }
    }
  }

  // -------------------------------------------------------------
  // Model 3: Peugeot 205 GTI / Rallye (PTS Group A, 1984-1994)
  // Real Dimensions: Wheelbase 2,420 mm | Length 3,705 mm | Width 1,572 mm (1,635 mm PTS arches)
  // -------------------------------------------------------------
  else if (model === 'peugeot-205') {
    const bodyW = 786;
    const ptsArchW = 825;
    const roofW = Math.max(515, RW2 + 10);
    const sillW = Math.max(650, W2 + 10);
    const roofZ = Math.max(H + 40, 1206); // 1,206 + 18 crown + 130 rideHeight = 1,354 mm factory height
    const cowlZ = 560;
    const beltZ = 605;

    const frontAxleX = 1420;
    const rearAxleX = -1000; // Exact 2,420 mm Peugeot 205 wheelbase (trailing arm behind -650 torsion tube)
    const frontNoseX = frontAxleX + 625; // 2,045 mm
    const rearTailX = rearAxleX - 660; // -1,660 mm (exact 3,705 mm overall length)

    const stations: Pt3[][] = [
      // 0: Front bonnet leading edge above 3-slat grille
      [
        { x: frontNoseX - 15, z: 535, y: 0 },
        { x: frontNoseX - 25, z: 525, y: 460 },
        { x: frontNoseX - 60, z: 510, y: bodyW - 35 },
      ],
      // 1: Front wing crest over front axle
      [
        { x: frontAxleX + 40, z: 585, y: 0 },
        { x: frontAxleX + 40, z: 575, y: 520 },
        { x: frontAxleX + 40, z: 555, y: bodyW - 12 },
      ],
      // 2: Cowl / base of steeply raked 205 windscreen (convex crown, not inverted)
      [
        { x: L + 65, z: beltZ + 18, y: 0 },
        { x: L + 45, z: beltZ + 10, y: 520 },
        { x: L + 25, z: beltZ, y: bodyW - 14 },
      ],
      // 3: Front roof header honoring windshieldRakeDeg
      (() => {
        const rakeRad205 = (Math.min(55, Math.max(15, dims.windshieldRakeDeg)) * Math.PI) / 180;
        const hdrX = Math.max(L * 0.35, L + 25 - (roofZ - 12 - beltZ) * Math.tan(rakeRad205));
        return [
          { x: hdrX + 24, z: roofZ + 6, y: 0 },
          { x: hdrX + 14, z: roofZ - 2, y: roofW * 0.82 },
          { x: hdrX, z: roofZ - 12, y: roofW },
        ];
      })(),
      // 4: Roof center crown
      [
        { x: -120, z: roofZ + 16, y: 0 },
        { x: -120, z: roofZ + 8, y: roofW * 0.84 },
        { x: -120, z: roofZ, y: roofW + 5 },
      ],
      // 5: Rear tailgate roof spoiler peak
      [
        { x: rearAxleX - 120, z: roofZ + 18, y: 0 },
        { x: rearAxleX - 110, z: roofZ + 10, y: roofW * 0.82 },
        { x: rearAxleX - 100, z: roofZ - 2, y: roofW - 8 },
      ],
      // 6: Hatch glass base / tailgate waist
      [
        { x: rearTailX + 95, z: 625, y: 0 },
        { x: rearTailX + 90, z: 620, y: 540 },
        { x: rearTailX + 110, z: 605, y: bodyW - 30 },
      ],
      // 7: Tailgate bottom above bumper
      [
        { x: rearTailX + 15, z: 420, y: 0 },
        { x: rearTailX + 20, z: 420, y: 520 },
        { x: rearTailX + 40, z: 420, y: bodyW - 40 },
      ],
    ];

    addMirroredLoft(stations, {
      drawLongitudinalIndices: [0, 1, 2],
      drawStationIndices: [0, 2, 3, 5, 6, 7],
      glassSegmentIndices: [2, 5],
    });

    // 205 3-door side glass, thick C-pillar panel, bumper aprons & GTI body trim line
    for (const sign of [1, -1]) {
      const sillF = { x: frontAxleX - 345, z: 0, y: sign * sillW };
      const sillM = { x: 0, z: 0, y: sign * sillW };
      const sillR = { x: rearAxleX + 345, z: 0, y: sign * sillW };
      addCurve([sillF, sillM, sillR]);

      // Door shut, B-pillar & iconic forward-angled 205 C-pillar
      addCurve([
        { x: L + 10, z: beltZ, y: sign * (bodyW - 14) },
        { x: L - 20, z: 25, y: sign * sillW },
      ]);
      addCurve([
        { x: -160, z: roofZ, y: sign * (roofW + 4) },
        { x: -200, z: beltZ, y: sign * (bodyW - 8) },
        { x: -200, z: 10, y: sign * sillW },
      ]);
      // Side quarter glass & fluted C-pillar trailing edge
      addCurve([
        { x: -200, z: beltZ, y: sign * (bodyW - 8) },
        { x: rearAxleX + 210, z: beltZ + 5, y: sign * (bodyW - 18) },
        { x: rearAxleX + 55, z: roofZ - 6, y: sign * (roofW - 6) },
      ]);
      // GTI/Rallye red/body lower belt moulding strip
      addCurve([
        { x: frontAxleX - 350, z: 335, y: sign * (bodyW - 2) },
        { x: 0, z: 335, y: sign * (bodyW - 2) },
        { x: rearAxleX + 350, z: 335, y: sign * (bodyW - 2) },
      ]);
      // Deep GTI front valance/bumper wrap & rear bumper
      addCurve([
        { x: frontNoseX - 60, z: 510, y: sign * (bodyW - 35) },
        { x: frontNoseX + 20, z: 420, y: sign * (bodyW - 45) },
        { x: frontNoseX + 18, z: 155, y: sign * (bodyW - 50) },
        { x: frontAxleX + 340, z: 155, y: sign * bodyW },
      ]);
      addCurve([
        { x: rearAxleX - 340, z: 185, y: sign * bodyW },
        { x: rearTailX - 15, z: 205, y: sign * (bodyW - 48) },
        { x: rearTailX + 10, z: 415, y: sign * (bodyW - 40) },
      ]);

      // Wide trapezoidal 205 headlamps & amber turn indicators
      addCurve(
        [
          { x: frontNoseX - 15, z: 525, y: sign * 440 },
          { x: frontNoseX - 45, z: 510, y: sign * (bodyW - 45) },
          { x: frontNoseX - 35, z: 410, y: sign * (bodyW - 40) },
          { x: frontNoseX - 5, z: 420, y: sign * 440 },
        ],
        true
      );
      // Lower bumper foglamp pockets
      addCurve(
        [
          { x: frontNoseX + 22, z: 270, y: sign * 590 },
          { x: frontNoseX + 24, z: 270, y: sign * 435 },
          { x: frontNoseX + 22, z: 195, y: sign * 435 },
          { x: frontNoseX + 20, z: 195, y: sign * 590 },
        ],
        true
      );
      // Tail lamp clusters
      addCurve(
        [
          { x: rearTailX + 32, z: 575, y: sign * 710 },
          { x: rearTailX + 26, z: 575, y: sign * 510 },
          { x: rearTailX + 18, z: 425, y: sign * 510 },
          { x: rearTailX + 22, z: 425, y: sign * 710 },
        ],
        true
      );
    }

    // 3-slat Peugeot grille + bumper crossbars
    for (const gz of [500, 465, 430]) {
      addCurve([
        { x: frontNoseX - 4, z: gz, y: 420 },
        { x: frontNoseX + 6, z: gz, y: 0 },
        { x: frontNoseX - 4, z: gz, y: -420 },
      ]);
    }
    addCurve([
      { x: frontNoseX + 18, z: 155, y: bodyW - 50 },
      { x: frontNoseX + 28, z: 155, y: 0 },
      { x: frontNoseX + 18, z: 155, y: -(bodyW - 50) },
    ]);
    addCurve([
      { x: rearTailX - 15, z: 205, y: bodyW - 48 },
      { x: rearTailX - 24, z: 205, y: 0 },
      { x: rearTailX - 15, z: 205, y: -(bodyW - 48) },
    ]);

    addWheelArch(frontAxleX, 160, 342, bodyW, ptsArchW, 'pts-lip', 14);
    addWheelArch(rearAxleX, 160, 342, bodyW, ptsArchW, 'pts-lip', 14);

    if (showWheels) {
      const tireR = 290;
      const rimR = 185;
      const wheelW = 195;
      for (const sign of [1, -1]) {
        const fCenter = toScene(frontAxleX, 160, sign * 705);
        const rCenter = toScene(rearAxleX, 160, sign * 705);
        addWheel(fCenter, tireR, rimR, wheelW);
        addWheel(rCenter, tireR, rimR, wheelW);
      }
    }
  }

  // -------------------------------------------------------------
  // Model 4: Mazda Miata / MX-5 (NA / NB Roadster, 1989-2005)
  // Real Dimensions: Wheelbase 2,265 mm | Length 3,950 mm | Width 1,675 mm
  // -------------------------------------------------------------
  else if (model === 'miata-na-nb') {
    const bodyW = 838; // Half of 1,675 mm Miata width
    const archLipW = 855;
    const roofW = Math.max(510, RW2 + 10);
    const sillW = Math.max(640, W2 + 10);
    const roofZ = Math.max(H + 35, 1104); // 1,104 + 16 crown + 110 rideHeight = 1,230 mm factory height
    const cowlZ = 510;
    const waistZ = 535;

    const rearAxleX = -765; // Behind rear package shelf / shock tower plate (-640)
    const frontAxleX = rearAxleX + 2265; // Exact 2,265 mm NA/NB wheelbase (+1,500 mm)
    const frontNoseX = frontAxleX + 785; // +2,285 mm
    const rearTailX = rearAxleX - 900; // -1,665 mm (exact 3,950 mm overall length)

    const stations: Pt3[][] = [
      // 0: Curved rounded Miata nose tip
      [
        { x: frontNoseX, z: 345, y: 0 },
        { x: frontNoseX - 45, z: 335, y: 380 },
        { x: frontNoseX - 135, z: 315, y: bodyW - 95 },
      ],
      // 1: Front wing crest / pop-up headlamp zone
      [
        { x: frontAxleX + 120, z: 505, y: 0 },
        { x: frontAxleX + 110, z: 495, y: 505 },
        { x: frontAxleX + 90, z: 475, y: bodyW - 22 },
      ],
      // 2: Curved roadster cowl / scuttle (convex crown)
      [
        { x: L + 60, z: waistZ + 18, y: 0 },
        { x: L + 40, z: waistZ + 10, y: 515 },
        { x: L + 20, z: waistZ, y: bodyW - 48 },
      ],
      // 3: Raked windshield header honoring windshieldRakeDeg
      (() => {
        const rakeRadMx = (Math.min(55, Math.max(15, dims.windshieldRakeDeg)) * Math.PI) / 180;
        const hdrX = Math.max(L * 0.32, L + 20 - (roofZ - 14 - waistZ) * Math.tan(rakeRadMx));
        return [
          { x: hdrX + 26, z: roofZ + 4, y: 0 },
          { x: hdrX + 14, z: roofZ - 4, y: roofW * 0.8 },
          { x: hdrX, z: roofZ - 14, y: roofW },
        ];
      })(),
      // 4: Hardtop crown peak
      [
        { x: -10, z: roofZ + 16, y: 0 },
        { x: -10, z: roofZ + 8, y: roofW * 0.82 },
        { x: -10, z: roofZ - 4, y: roofW + 6 },
      ],
      // 5: Rear hardtop taper onto rear decklid
      [
        { x: rearAxleX + 150, z: waistZ + 52, y: 0 },
        { x: rearAxleX + 160, z: waistZ + 45, y: 550 },
        { x: rearAxleX + 180, z: waistZ + 32, y: bodyW - 45 },
      ],
      // 6: Rear quarter arch crown & bootlid mid
      [
        { x: rearAxleX - 240, z: waistZ + 58, y: 0 },
        { x: rearAxleX - 240, z: waistZ + 52, y: 530 },
        { x: rearAxleX - 230, z: waistZ + 42, y: bodyW - 35 },
      ],
      // 7: Classic Miata Kamm rear deck & lip spoiler
      [
        { x: rearTailX + 40, z: 545, y: 0 },
        { x: rearTailX + 55, z: 540, y: 470 },
        { x: rearTailX + 115, z: 525, y: bodyW - 115 },
      ],
    ];

    addMirroredLoft(stations, {
      drawLongitudinalIndices: [0, 1, 2],
      drawStationIndices: [0, 2, 3, 5, 7],
      glassSegmentIndices: [2, 4],
    });

    // Signature Miata smiling oval mouth, pop-up lamps, curved sills & oval tail lamps
    const mouthPts: Pt3[] = [];
    for (let i = 0; i <= 14; i++) {
      const a = (i / 14) * Math.PI * 2;
      mouthPts.push({
        x: frontNoseX - 18 - Math.pow(Math.cos(a), 2) * 35,
        z: 215 + Math.sin(a) * 68,
        y: Math.cos(a) * 295,
      });
    }
    addCurve(mouthPts);

    for (const sign of [1, -1]) {
      // Curved rocker sill (lowered Miata pinch-weld rail)
      const sillF = { x: frontAxleX - 335, z: 0, y: sign * sillW };
      const sillM = { x: 0, z: 0, y: sign * (sillW + 10) };
      const sillR = { x: rearAxleX + 335, z: 0, y: sign * sillW };
      addCurve([sillF, sillM, sillR]);

      // Pop-up headlamp lids on NA bonnet
      addCurve(
        [
          { x: frontNoseX - 210, z: 450, y: sign * 515 },
          { x: frontNoseX - 210, z: 450, y: sign * 300 },
          { x: frontNoseX - 410, z: 482, y: sign * 300 },
          { x: frontNoseX - 410, z: 482, y: sign * 515 },
        ],
        true
      );

      // Door cut & hardtop quarter glass outline
      addCurve([
        { x: L - 15, z: waistZ, y: sign * (bodyW - 45) },
        { x: L - 35, z: 25, y: sign * (sillW + 15) },
      ]);
      addCurve([
        { x: -165, z: waistZ + 25, y: sign * (bodyW - 42) },
        { x: -165, z: 20, y: sign * sillW },
      ]);
      addCurve([
        { x: -45, z: roofZ - 4, y: sign * (roofW + 4) },
        { x: -65, z: waistZ + 12, y: sign * (bodyW - 45) },
      ]);

      // Front chin lip & rounded rear bumper wrap + classic oval Miata tail lamps
      addCurve([
        { x: frontNoseX - 135, z: 315, y: sign * (bodyW - 95) },
        { x: frontNoseX - 130, z: 115, y: sign * (bodyW - 95) },
        { x: frontNoseX - 40, z: 120, y: sign * 360 },
      ]);
      addCurve([
        { x: frontNoseX - 130, z: 115, y: sign * (bodyW - 95) },
        { x: frontAxleX + 335, z: 125, y: sign * (bodyW - 25) },
      ]);
      addCurve([
        { x: rearAxleX - 335, z: 165, y: sign * (bodyW - 25) },
        { x: rearTailX + 45, z: 185, y: sign * (bodyW - 120) },
        { x: rearTailX + 100, z: 515, y: sign * (bodyW - 115) },
      ]);

      const tailPts: Pt3[] = [];
      for (let i = 0; i <= 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        tailPts.push({
          x: rearTailX + 35 + Math.pow(Math.cos(a), 2) * 28,
          z: 440 + Math.sin(a) * 52,
          y: sign * (520 + Math.cos(a) * 145),
        });
      }
      addCurve(tailPts);
    }

    addCurve([
      { x: rearTailX + 45, z: 185, y: bodyW - 120 },
      { x: rearTailX, z: 180, y: 0 },
      { x: rearTailX + 45, z: 185, y: -(bodyW - 120) },
    ]);

    addWheelArch(frontAxleX, 180, 342, bodyW - 15, archLipW, 'rolled', 14);
    addWheelArch(rearAxleX, 180, 342, bodyW - 15, archLipW, 'rolled', 14);

    if (showWheels) {
      const tireR = 290;
      const rimR = 190;
      const wheelW = 205;
      for (const sign of [1, -1]) {
        const fCenter = toScene(frontAxleX, 180, sign * 715);
        const rCenter = toScene(rearAxleX, 180, sign * 715);
        addWheel(fCenter, tireR, rimR, wheelW);
        addWheel(rCenter, tireR, rimR, wheelW);
      }
    }
  }

  // -------------------------------------------------------------
  // Model 5: Haynes Roadster / Locost 7 Spaceframe
  // True tapered GRP nose cone, louvered bonnet, curved scuttle, cycle wings & clamshell rear fenders
  // -------------------------------------------------------------
  else if (model === 'haynes-locost') {
    const tubW = W2; // ~535 mm half-width
    const rearTubW = W2 * 0.9;
    const scuttleZ = Math.min(H * 0.65, Math.max(dims.harnessHeight * unitScale, 250)) + 160;
    const bodyTopZ = Math.min(H * 0.65, Math.max(dims.harnessHeight * unitScale, 250));
    const noseZ = 445;

    const frontAxleX = L + FL * 0.82;
    const rearAxleX = -RL * 0.44;
    const scuttleX = L;
    const noseTipX = L + FL + 180;
    const rearTailX = -RL;

    // Tapered nose-to-scuttle loft
    const noseStations: Pt3[][] = [
      [
        { x: noseTipX, z: 390, y: 0 },
        { x: noseTipX - 30, z: noseZ - 15, y: 120 },
        { x: noseTipX - 65, z: noseZ - 30, y: 195 },
      ],
      [
        { x: frontAxleX, z: noseZ + 110, y: 0 },
        { x: frontAxleX, z: noseZ + 95, y: 210 },
        { x: frontAxleX, z: noseZ + 65, y: tubW * 0.62 },
      ],
      [
        { x: scuttleX + 35, z: scuttleZ + 22, y: 0 },
        { x: scuttleX + 20, z: scuttleZ + 10, y: tubW * 0.58 },
        { x: scuttleX, z: bodyTopZ, y: tubW },
      ],
    ];
    addMirroredLoft(noseStations, {
      drawLongitudinalIndices: [0, 1, 2],
      drawStationIndices: [0, 1, 2],
    });

    // Nose intake mouth + side round 7" chrome headlamps + curved cycle wings + clamshell rear arches
    const intakePts: Pt3[] = [];
    for (let i = 0; i <= 14; i++) {
      const a = (i / 14) * Math.PI * 2;
      intakePts.push({
        x: noseTipX - 8 - Math.pow(Math.cos(a), 2) * 18,
        z: 245 + Math.sin(a) * 85,
        y: Math.cos(a) * 145,
      });
    }
    addCurve(intakePts);

    for (const sign of [1, -1]) {
      // Side tub floor & upper rail + curved cockpit elbow cutout
      addCurve([
        { x: noseTipX - 65, z: 95, y: sign * 185 },
        { x: scuttleX, z: 0, y: sign * tubW },
        { x: 0, z: 0, y: sign * tubW },
        { x: rearTailX, z: 0, y: sign * rearTubW },
      ]);
      addCurve([
        { x: scuttleX, z: bodyTopZ, y: sign * tubW },
        { x: scuttleX - 210, z: bodyTopZ - 15, y: sign * tubW },
        { x: scuttleX * 0.45, z: bodyTopZ - 115, y: sign * tubW },
        { x: 110, z: bodyTopZ - 35, y: sign * tubW },
        { x: 0, z: bodyTopZ, y: sign * tubW },
        { x: rearTailX, z: bodyTopZ - 15, y: sign * rearTubW },
      ]);
      addCurve([
        { x: rearTailX, z: bodyTopZ - 15, y: sign * rearTubW },
        { x: rearTailX, z: 0, y: sign * rearTubW },
      ]);

      // Windscreen frame
      const pScreenTop = toScene(scuttleX - 45, scuttleZ + 205, sign * 405);
      lineSegments.push([toScene(scuttleX, scuttleZ, sign * (tubW - 60)), pScreenTop]);
      if (sign === 1) {
        lineSegments.push([pScreenTop, toScene(scuttleX - 45, scuttleZ + 205, -405)]);
      }

      // Twin 7" pod headlamps on front nose sides
      const lampC = toScene(frontAxleX + 115, 445, sign * 395);
      const lampGeo = makeHeadlampWireframe(lampC, 82, 55);
      geometries.push(lampGeo);
      group.add(new THREE.LineSegments(lampGeo, wireMat));

      // Curved front Cycle Wings hugging top 140° arc of each front wheel
      const cwInner: Pt3[] = [];
      const cwOuter: Pt3[] = [];
      const cwSteps = 10;
      for (let i = 0; i <= cwSteps; i++) {
        const a = Math.PI * 0.12 + (i / cwSteps) * Math.PI * 0.76;
        const cx = frontAxleX + Math.cos(a) * 332;
        const cz = 170 + Math.sin(a) * 332;
        cwInner.push({ x: cx, z: cz, y: sign * 610 });
        cwOuter.push({ x: cx, z: cz, y: sign * 830 });
      }
      addCurve(cwInner);
      addCurve(cwOuter);
      for (let i = 0; i <= cwSteps; i += 5) {
        lineSegments.push([
          toScene(cwInner[i].x, cwInner[i].z, cwInner[i].y),
          toScene(cwOuter[i].x, cwOuter[i].z, cwOuter[i].y),
        ]);
      }

      // Swept curved rear Clamshell Fenders hugging each rear tire
      const rcInner: Pt3[] = [];
      const rcOuter: Pt3[] = [];
      const rcSteps = 12;
      for (let i = 0; i <= rcSteps; i++) {
        const a = -0.05 + (i / rcSteps) * (Math.PI + 0.1);
        const rx = rearAxleX + Math.cos(a) * 355;
        const rz = Math.max(40, 170 + Math.sin(a) * 355);
        rcInner.push({ x: rx, z: rz, y: sign * (rearTubW - 5) });
        rcOuter.push({ x: rx, z: rz, y: sign * 825 });
      }
      addCurve(rcInner);
      addCurve(rcOuter);
      for (let i = 0; i <= rcSteps; i += 4) {
        lineSegments.push([
          toScene(rcInner[i].x, rcInner[i].z, rcInner[i].y),
          toScene(rcOuter[i].x, rcOuter[i].z, rcOuter[i].y),
        ]);
      }
    }

    if (showWheels) {
      const tireR = 295;
      const rimR = 185;
      const wheelW = 205;
      for (const sign of [1, -1]) {
        const fCenter = toScene(frontAxleX, 175, sign * 720);
        const rCenter = toScene(rearAxleX, 175, sign * 720);
        addWheel(fCenter, tireR, rimR, wheelW);
        addWheel(rCenter, tireR, rimR, wheelW);
      }
    }
  }

  // -------------------------------------------------------------
  // Model 6: RS200 Evolution Group B Mid-Engine Silhouette (FISA B-280)
  // Exact 2,530 mm WB, 1,502 / 1,497 mm track, 3,998 × 1,763 × 1,321 mm curb envelope
  // Modeled against authentic 1986 RS200 Evolution reference (flat bumper fascia + Hella pods,
  // raised circular headlamp cowls, dual bonnet NACA ducts, flat Sierra roof & D-glass + mirrors,
  // twin-ear roof intercooler scoops + bridge, lower side ducts & tall wrap-around wing buttresses)
  // -------------------------------------------------------------
  else if (model === 'rs200-groupb') {
    const frontAxleX = L + Math.min(FL - 180 * unitScale, 430 * unitScale); // 1550 mm
    const rearAxleX = frontAxleX - 2530 * unitScale; // -980 mm -> WB = 2530 mm exact
    const frontNoseX = frontAxleX + 679 * unitScale; // 2229 mm
    const rearTailX = rearAxleX - 789 * unitScale; // -1769 mm -> 3,998 mm overall length

    const archLipW = 881.5 * unitScale; // 1,763 mm exact FISA B-280 width
    const doorW = Math.max(805 * unitScale, W2 + 125 * unitScale); // 805 mm waist/door face
    const sillW = Math.max(775 * unitScale, W2 + 95 * unitScale); // wide flat Group-B rocker skirt
    const roofW = Math.max(548 * unitScale, RW2 + 28 * unitScale); // broad flat Sierra roof
    const roofZ = H + 51 * unitScale; // 1201 + 120 ride height = 1,321 mm exact curb height
    const doorBeltFrontZ = Math.max(668 * unitScale, H * 0.581); // 668 mm at A-pillar base
    const doorBeltRearZ = Math.max(718 * unitScale, H * 0.624); // 718 mm rising cleanly to B-pillar
    const cowlCrownZ = Math.max(706 * unitScale, doorBeltFrontZ + 38 * unitScale);
    const cowlEdgeZ = Math.max(672 * unitScale, doorBeltFrontZ + 4 * unitScale);
    const wheelZ = 195 * unitScale; // 195 + 120 ride height = 315 mm -> tire flush on y=0

    // Authentic Sierra-derived windscreen anchor points (clear of cage A-pillars)
    const rakeRad = (Math.min(55, Math.max(15, dims.windshieldRakeDeg)) * Math.PI) / 180;
    const cowlCenterX = L + 58 * unitScale; // 1178 mm
    const cowlSweep = 44 * unitScale;
    const cowlEdgeX = cowlCenterX - cowlSweep; // 1134 mm
    const headerEdgeZ = roofZ - 22 * unitScale; // 1179 mm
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

    // Smooth flat-topped rounded station builder (RS200 roof & bonnet are broad & flat, NOT pointy bubbles)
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
      const uSteps = [0, 0.24, 0.48, 0.72, 0.88, 0.96, 1.0];
      for (const u of uSteps) {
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

    // 1. Upper Clamshell Bonnet, Sierra Windscreen, Flat Broad Roof & Fastback Rear Deck
    const upperStations: Pt3[][] = [
      // 0: Blunt rounded front bumper shelf directly above amber indicators (NOT a drooping wedge!)
      makeBroadStation(frontNoseX - 18, 286, archLipW - 76, 272, 66, 3.6, 2.2),
      // 1: Nose bridge rising cleanly around twin circular headlamp bezels
      makeBroadStation(frontNoseX - 36, 405, archLipW - 58, 372, 72, 3.2, 2.2),
      // 2: Rounded front brow crest just above headlamps
      makeBroadStation(frontNoseX - 96, 512, archLipW - 38, 478, 62, 3.0, 2.1),
      // 3: Broad flat-domed clamshell bonnet over front wheel arch peak
      makeBroadStation(frontAxleX, 598, archLipW - 22, 566, 24, 3.0, 2.0),
      // 4: Rear bonnet rising gently to scuttle / wipers
      makeBroadStation(frontAxleX - 245, 658, doorW + 10, 632, 28, 3.0, 2.0),
      // 5: Base of windscreen / scuttle cowl
      makeBroadStation(cowlCenterX, cowlCrownZ, doorW - 8, cowlEdgeZ, cowlSweep, 3.1, 2.0),
      // 6-7: Smoothly bowed tall Sierra windscreen
      screenLerp(0.35),
      screenLerp(0.72),
      // 8: Flat broad windscreen top header
      makeBroadStation(headerCenterX, roofZ - 4, roofW, headerEdgeZ, headerSweep, 3.4, 2.0),
      // 9: Mid-roof crown (flat broad Sierra panel at 1,321 mm total height)
      makeBroadStation(roofPeakX, roofZ, roofW + 4, roofZ - 18, 0, 3.6, 2.0),
      // 10: Rear roof header directly under twin-ear intercooler bridge
      makeBroadStation(roofRearX, roofZ - 10, roofW - 4, roofZ - 26, -10, 3.4, 2.0),
      // 11: Fastback rear glass / engine-bay louvre slope
      makeBroadStation(cPillarBaseX, doorBeltRearZ + 225, doorW - 10, doorBeltRearZ + 96, -18, 2.8, 2.0),
      // 12: Rear deck over axle meeting rising tall wing buttresses
      makeBroadStation(rearAxleX, doorBeltRearZ + 148, archLipW - 36, doorBeltRearZ + 118, -14, 3.0, 2.0),
      // 13: Spoiler valley base at rear tail
      makeBroadStation(rearTailX + 210, doorBeltRearZ + 105, archLipW - 48, doorBeltRearZ + 150, -10, 2.6, 2.0),
      // 14: Rear spoiler transom edge ahead of wrap-around wall
      makeBroadStation(rearTailX + 52, doorBeltRearZ + 82, archLipW - 58, doorBeltRearZ + 195, -18, 2.4, 2.0),
    ];
    addMirroredLoft(upperStations, {
      drawLongitudinalIndices: [0, 3, 6],
      drawStationIndices: [0, 2, 5, 8, 9, 10, 12],
      glassSegmentIndices: [5, 6, 7, 10],
    });

    // 2. Three-Zone Lower Body (keeps both wheel-arch cutouts cleanly open around the 17" tires!)
    // 2a. Flat-Faced Vertical Front Bumper Fascia & Chin Air Dam (ahead of front wheel arch)
    addMirroredLoft(
      [
        [
          { x: frontNoseX - 8, z: 286, y: archLipW - 76 },
          { x: frontNoseX - 2, z: 215, y: archLipW - 64 },
          { x: frontNoseX, z: 75, y: archLipW - 72 },
          { x: frontNoseX, z: 2, y: archLipW - 92 },
          { x: frontNoseX, z: 2, y: 0 },
        ],
        [
          { x: frontAxleX + 358, z: 458, y: archLipW - 30 },
          { x: frontAxleX + 358, z: 280, y: archLipW - 14 },
          { x: frontAxleX + 358, z: 120, y: archLipW - 22 },
          { x: frontAxleX + 358, z: 12, y: archLipW - 56 },
          { x: frontAxleX + 358, z: 12, y: 0 },
        ],
      ],
      { drawLongitudinalIndices: [0, 1, 2, 3], drawStationIndices: [0, 1] }
    );

    // 2b. Flat Slab-Sided Doors & Low Rocker Skirt (strictly between wheel arches)
    addMirroredLoft(
      [
        [
          { x: frontAxleX - 355, z: doorBeltFrontZ, y: doorW - 2 },
          { x: frontAxleX - 355, z: 410, y: doorW + 18 },
          { x: frontAxleX - 355, z: 185, y: sillW + 10 },
          { x: frontAxleX - 355, z: 16, y: sillW },
          { x: frontAxleX - 355, z: 16, y: 0 },
        ],
        [
          { x: 480, z: doorBeltFrontZ + 22, y: doorW + 4 },
          { x: 480, z: 420, y: doorW + 24 },
          { x: 480, z: 188, y: sillW + 14 },
          { x: 480, z: 16, y: sillW },
          { x: 480, z: 16, y: 0 },
        ],
        [
          { x: bPillarX, z: doorBeltRearZ, y: doorW + 8 },
          { x: bPillarX, z: 430, y: doorW + 28 },
          { x: bPillarX, z: 192, y: sillW + 24 },
          { x: bPillarX, z: 16, y: sillW + 8 },
          { x: bPillarX, z: 16, y: 0 },
        ],
        [
          { x: rearAxleX + 365, z: doorBeltRearZ + 68, y: archLipW - 18 },
          { x: rearAxleX + 365, z: 455, y: archLipW - 2 },
          { x: rearAxleX + 365, z: 205, y: archLipW - 14 },
          { x: rearAxleX + 365, z: 24, y: archLipW - 36 },
          { x: rearAxleX + 365, z: 24, y: 0 },
        ],
      ],
      { drawLongitudinalIndices: [0, 1, 2, 3], drawStationIndices: [0, 3] }
    );

    // 2c. Rising Wedge Rear Quarter & Flat Rear Transom Bumper (behind rear wheel arch)
    addMirroredLoft(
      [
        [
          { x: rearAxleX - 355, z: doorBeltRearZ + 165, y: archLipW - 22 },
          { x: rearAxleX - 355, z: 540, y: archLipW - 18 },
          { x: rearAxleX - 355, z: 265, y: archLipW - 34 },
          { x: rearAxleX - 355, z: 96, y: archLipW - 60 },
          { x: rearAxleX - 355, z: 96, y: 0 },
        ],
        [
          { x: rearTailX + 46, z: 925, y: archLipW - 58 },
          { x: rearTailX + 42, z: 625, y: archLipW - 56 },
          { x: rearTailX + 48, z: 405, y: archLipW - 68 },
          { x: rearTailX + 68, z: 175, y: archLipW - 92 },
          { x: rearTailX + 68, z: 175, y: 0 },
        ],
      ],
      { drawLongitudinalIndices: [0, 1, 2, 3], drawStationIndices: [0, 1] }
    );

    // 3. Tall Integrated Wrap-Around Shark-Fin Rear Spoiler (unmistakable RS200 wedge rear!)
    // Side walls climb sharply from rear wheel-arch shoulder up to z=968 mm (1,088 mm curb height)
    const spoilerPeakZ = 968 * unitScale;
    addMirroredLoft(
      [
        // Forward anchor emerging seamlessly from rear quarter shoulder behind B-pillar
        [
          { x: rearAxleX + 260, z: doorBeltRearZ + 96, y: archLipW - 44 },
          { x: rearAxleX + 180, z: doorBeltRearZ + 116, y: archLipW - 115 },
          { x: rearAxleX + 180, z: doorBeltRearZ + 116, y: archLipW - 155 },
        ],
        // Tall upward-sweeping wing side buttress over rear wheel
        [
          { x: rearAxleX - 240, z: 895, y: archLipW - 26 },
          { x: rearAxleX - 260, z: 885, y: archLipW - 88 },
          { x: rearAxleX - 260, z: 815, y: archLipW - 140 },
        ],
        // Full-width trailing spoiler bridge wrapping crisply across the rear transom (x = -1769!)
        [
          { x: rearTailX + 28, z: spoilerPeakZ - 14, y: archLipW - 48 },
          { x: rearTailX + 16, z: spoilerPeakZ - 4, y: archLipW - 108 },
          { x: rearTailX, z: spoilerPeakZ, y: 0 },
        ],
      ],
      { drawLongitudinalIndices: [0, 1, 2], drawStationIndices: [1, 2] }
    );
    // Crisp lower trailing edge connecting wrap-around spoiler blade back to rear transom vents
    for (const sign of [1, -1]) {
      addCurve([
        { x: rearTailX + 46, z: 925, y: sign * (archLipW - 58) },
        { x: rearTailX + 28, z: spoilerPeakZ - 14, y: sign * (archLipW - 48) },
        { x: rearTailX, z: spoilerPeakZ, y: 0 },
      ]);
      // Side buttress outer ridge from C-pillar base straight up to tail tip
      addCurve([
        { x: cPillarBaseX, z: doorBeltRearZ + 96, y: sign * (doorW - 10) },
        { x: rearAxleX + 260, z: doorBeltRearZ + 96, y: sign * (archLipW - 44) },
        { x: rearAxleX - 240, z: 895, y: sign * (archLipW - 26) },
        { x: rearTailX + 28, z: spoilerPeakZ - 14, y: sign * (archLipW - 48) },
      ]);
    }

    // 4. Iconic Twin-"Ear" Roof Intercooler Scoops + Low-Profile Horizontal Roof Bridge
    // (Nestled tightly on rear roof corners just behind the door frame: max z = 1234 -> 1,354 mm curb height!)
    const bridgeBotZ = roofZ - 4;
    const bridgeTopZ = roofZ + 33; // 1234 mm (+120 = 1354 mm, matches sleek low-hug profile in photo)
    const earY = 445 * unitScale;
    const earX = -115 * unitScale;
    addMirroredLoft(
      [
        [
          { x: earX, z: bridgeTopZ, y: 0 },
          { x: earX, z: bridgeTopZ, y: earY - 38 },
          { x: earX, z: bridgeBotZ, y: earY - 38 },
        ],
        [
          { x: earX - 210, z: bridgeTopZ - 6, y: 0 },
          { x: earX - 210, z: bridgeTopZ - 6, y: earY - 30 },
          { x: earX - 210, z: bridgeBotZ - 14, y: earY - 30 },
        ],
      ],
      { drawLongitudinalIndices: [0, 1, 2], drawStationIndices: [0, 1] }
    );

    // Sculpted Forward-Facing Round/Oval "Ear" Intake Pods on Left & Right Roof Shoulders
    for (const sign of [1, -1]) {
      const podFrontPts: Pt3[] = [];
      const podInnerPts: Pt3[] = [];
      const podRearPts: Pt3[] = [];
      const podR = 38;
      const podCenterZ = roofZ - 6;
      const segs = 16;
      for (let i = 0; i <= segs; i++) {
        const a = (i / segs) * Math.PI * 2;
        const ca = Math.cos(a);
        const sa = Math.sin(a);
        const py = sign * (earY + ca * (podR * 1.15));
        const pz = Math.min(bridgeTopZ, podCenterZ + sa * podR);
        podFrontPts.push({ x: earX + 26, z: pz, y: py });
        podInnerPts.push({ x: earX + 18, z: podCenterZ + sa * (podR * 0.72), y: sign * (earY + ca * (podR * 0.85)) });
        podRearPts.push({
          x: earX - 315,
          z: Math.min(bridgeTopZ - 16, podCenterZ - 26 + sa * (podR * 0.62)),
          y: sign * (earY + ca * (podR * 0.82)),
        });
      }
      addCurve(podFrontPts);
      addCurve(podInnerPts);
      addCurve(podRearPts);
      for (let i = 0; i < segs; i += 4) {
        lineSegments.push([
          toScene(podFrontPts[i].x, podFrontPts[i].z, podFrontPts[i].y),
          toScene(podRearPts[i].x, podRearPts[i].z, podRearPts[i].y),
        ]);
      }
    }

    // 5. Crisp Front Fascia Details, Raised Semi-Shrouded Headlamp Pods, Bonnet NACA Ducts,
    //    Sierra Side Glass + Teardrop Mirrors, Quarter Vents, Side Intakes & Mudflaps
    const addCylinderForward = (cx: number, cy: number, cz: number, r: number, depth: number, segs = 18) => {
      const geo = makeHeadlampWireframe(toScene(cx, cz, cy), r, depth);
      geometries.push(geo);
      group.add(new THREE.LineSegments(geo, wireMat));
      if (segs > 0) {
        const ring: Pt3[] = [];
        for (let i = 0; i <= segs; i++) {
          const a = (i / segs) * Math.PI * 2;
          ring.push({ x: cx + depth * 0.5, z: cz + Math.cos(a) * (r * 0.76), y: cy + Math.sin(a) * (r * 0.76) });
        }
        addCurve(ring);
      }
    };

    // Central rectangular radiator mesh grille opening between Hella Rallye 1000 spotlights
    addCurve(
      [
        { x: frontNoseX - 2, z: 108, y: -380 },
        { x: frontNoseX - 2, z: 108, y: 380 },
        { x: frontNoseX - 2, z: 248, y: 380 },
        { x: frontNoseX - 2, z: 248, y: -380 },
      ],
      true
    );
    // Horizontal Ford bumper rub-strip / crossbar across front fascia
    addCurve([
      { x: frontNoseX - 10, z: 274, y: -(archLipW - 76) },
      { x: frontNoseX - 4, z: 274, y: -380 },
      { x: frontNoseX - 4, z: 274, y: 380 },
      { x: frontNoseX - 10, z: 274, y: archLipW - 76 },
    ]);
    // Lower chin splitter lip accent crease
    addCurve([
      { x: frontNoseX, z: 68, y: -(archLipW - 86) },
      { x: frontNoseX, z: 68, y: archLipW - 86 },
    ]);
    // Ford oval emblem outline on center nose bridge
    const badgePts: Pt3[] = [];
    for (let i = 0; i <= 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      badgePts.push({
        x: frontNoseX - 24,
        z: 356 + Math.sin(a) * 18,
        y: Math.cos(a) * 46,
      });
    }
    addCurve(badgePts);

    for (const sign of [1, -1]) {
      // Raised Circular Headlamp Pod + Semi-Shrouded Eyebrow Housing (faces straight forward!)
      const lampX = frontNoseX - 78; // 2151 mm
      const lampY = sign * 590;
      const lampZ = 415;
      addCylinderForward(lampX, lampY, lampZ, 84, 52, 16);

      // Smooth blended raised circular cowl fairing sweeping from headlamp bezel back into bonnet brow
      const cowlArcFront: Pt3[] = [];
      const cowlArcRear: Pt3[] = [];
      for (let i = 0; i <= 12; i++) {
        const a = -0.35 + (Math.PI + 0.7) * (i / 12);
        const dy = Math.cos(a) * 102;
        const dz = Math.sin(a) * 100;
        cowlArcFront.push({ x: lampX + 24, z: lampZ + dz, y: lampY + sign * dy });
        cowlArcRear.push({ x: frontAxleX + 255, z: lampZ + dz * 0.92 + 54, y: lampY + sign * dy * 1.04 });
      }
      addCurve(cowlArcFront);
      addCurve(cowlArcRear);
      for (let i = 0; i <= 12; i += 3) {
        lineSegments.push([
          toScene(cowlArcFront[i].x, cowlArcFront[i].z, cowlArcFront[i].y),
          toScene(cowlArcRear[i].x, cowlArcRear[i].z, cowlArcRear[i].y),
        ]);
      }

      // Twin iconic round Hella Rallye 1000 spotlights mounted in front of central grille (x <= 2227!)
      addCylinderForward(frontNoseX - 21, sign * 308, 190, 78, 38, 16);

      // Flush wrap-around amber front indicator strip directly below headlamp bezel
      addCurve(
        [
          { x: frontNoseX - 18, z: 222, y: sign * 475 },
          { x: frontNoseX - 58, z: 222, y: sign * 755 },
          { x: frontNoseX - 58, z: 266, y: sign * 755 },
          { x: frontNoseX - 18, z: 266, y: sign * 475 },
        ],
        true
      );

      // Outboard lower rectangular brake-cooling duct
      addCurve(
        [
          { x: frontNoseX - 12, z: 108, y: sign * 485 },
          { x: frontNoseX - 38, z: 108, y: sign * 695 },
          { x: frontNoseX - 38, z: 168, y: sign * 695 },
          { x: frontNoseX - 12, z: 168, y: sign * 485 },
        ],
        true
      );

      // Symmetrical Dual Recessed Bonnet Radiator-Exit NACA Ducts (seen above "Shell" in photo!)
      addCurve(
        [
          { x: frontAxleX + 185, z: 572, y: sign * 255 },
          { x: frontAxleX + 185, z: 564, y: sign * 470 },
          { x: frontAxleX - 95, z: 622, y: sign * 490 },
          { x: frontAxleX - 95, z: 634, y: sign * 245 },
        ],
        true
      );
      addCurve([
        { x: frontAxleX + 160, z: 556, y: sign * 270 },
        { x: frontAxleX + 160, z: 550, y: sign * 455 },
        { x: frontAxleX - 85, z: 624, y: sign * 475 },
      ]);

      // Sierra Windscreen Perimeter Frame & Wiper Blades
      addCurve([
        { x: cowlCenterX - 6, z: cowlCrownZ + 4, y: 0 },
        { x: cowlEdgeX + 18, z: cowlEdgeZ + 12, y: sign * (doorW - 22) },
        { x: headerEdgeX + 20, z: headerEdgeZ - 8, y: sign * (roofW - 14) },
        { x: headerCenterX - 4, z: roofZ - 8, y: 0 },
      ]);

      // Authentic Sierra D-Shaped Side Door Glass + Wide B-Pillar Shroud
      addCurve(
        [
          { x: cowlEdgeX - 8, z: doorBeltFrontZ + 12, y: sign * (doorW - 4) },
          { x: headerEdgeX + 16, z: headerEdgeZ - 14, y: sign * (roofW + 2) },
          { x: -125, z: roofZ - 18, y: sign * (roofW + 4) },
          { x: -155, z: doorBeltRearZ + 12, y: sign * (doorW + 6) },
        ],
        true
      );

      // Teardrop Sierra Door Mirror bolted to front glass corner (stays within 1,763 mm envelope!)
      addCurve(
        [
          { x: 1055, z: 696, y: sign * (doorW - 2) },
          { x: 1035, z: 718, y: sign * 876 },
          { x: 965, z: 742, y: sign * 876 },
          { x: 955, z: 780, y: sign * 845 },
          { x: 1015, z: 774, y: sign * (doorW - 2) },
        ],
        true
      );

      // Signature Triangular Dark Rear Quarter-Window / Louvred C-Pillar Vent
      addCurve(
        [
          { x: -245, z: roofZ - 28, y: sign * (roofW - 6) },
          { x: -670, z: doorBeltRearZ + 106, y: sign * (doorW - 8) },
          { x: -245, z: doorBeltRearZ + 22, y: sign * (doorW + 4) },
        ],
        true
      );

      // Front Clamshell & Door Shut Lines
      addCurve([
        { x: cowlEdgeX - 16, z: doorBeltFrontZ, y: sign * (doorW - 2) },
        { x: frontAxleX - 355, z: 410, y: sign * (doorW + 18) },
        { x: frontAxleX - 355, z: 16, y: sign * sillW },
      ]);
      addCurve([
        { x: -155, z: doorBeltRearZ + 12, y: sign * (doorW + 6) },
        { x: bPillarX - 110, z: 430, y: sign * (doorW + 26) },
        { x: bPillarX - 110, z: 16, y: sign * (sillW + 8) },
      ]);

      // Sculpted Rear-Flank Mid-Engine Cooling Intake Scoop ahead of rear blister
      addCurve(
        [
          { x: -210, z: 225, y: sign * (sillW + 20) },
          { x: -575, z: 210, y: sign * (archLipW - 20) },
          { x: -595, z: 455, y: sign * (archLipW - 14) },
          { x: -555, z: 655, y: sign * (archLipW - 24) },
          { x: -255, z: 560, y: sign * (doorW + 18) },
        ],
        true
      );
      // Horizontal splitter vane inside side intake scoop
      addCurve([
        { x: -235, z: 405, y: sign * (doorW + 22) },
        { x: -590, z: 425, y: sign * (archLipW - 16) },
      ]);

      // Twin Rear Engine Heat-Extraction Vents tucked directly under wrap-around spoiler
      addCurve(
        [
          { x: rearTailX + 46, z: 715, y: sign * 110 },
          { x: rearTailX + 46, z: 715, y: sign * 585 },
          { x: rearTailX + 34, z: 892, y: sign * 585 },
          { x: rearTailX + 34, z: 892, y: sign * 110 },
        ],
        true
      );

      // Twin Rectangular RS200 Tail-Lamp Clusters
      addCurve(
        [
          { x: rearTailX + 42, z: 515, y: sign * 425 },
          { x: rearTailX + 42, z: 515, y: sign * 725 },
          { x: rearTailX + 42, z: 635, y: sign * 725 },
          { x: rearTailX + 42, z: 635, y: sign * 425 },
        ],
        true
      );

      // Subtle Rally Mudflaps hanging behind front & rear wheel arches (z = -65 > -120 ground)
      addCurve(
        [
          { x: frontAxleX - 365, z: 165, y: sign * 625 },
          { x: frontAxleX - 365, z: 165, y: sign * 845 },
          { x: frontAxleX - 365, z: -65, y: sign * 845 },
          { x: frontAxleX - 365, z: -65, y: sign * 625 },
        ],
        true
      );
      addCurve(
        [
          { x: rearAxleX - 365, z: 165, y: sign * 620 },
          { x: rearAxleX - 365, z: 165, y: sign * 840 },
          { x: rearAxleX - 365, z: -65, y: sign * 840 },
          { x: rearAxleX - 365, z: -65, y: sign * 620 },
        ],
        true
      );
    }

    // 6. Muscular Flat-Rimmed Group-B Wheel Arch Blisters (exact 1,763 mm overall width!)
    //    (Using addWheelArch with wide muscular blister flare joining door/sill/bumper seamlessly)
    addWheelArch(frontAxleX, wheelZ, 358, doorW, archLipW, 'gr4-box', 30);
    addWheelArch(rearAxleX, wheelZ, 362, doorW + 10, archLipW, 'gr4-box', 30);

    // 7. 17" Tarmac Rally Wheels (rimR = 216 mm, tireR = 315 mm) resting flush on y=0 ground at 120 mm ride height
    if (showWheels) {
      const tireR = 315;
      const rimR = 216; // 17" Speedline/Compomotive rally wheel
      const wheelW = 235;
      for (const sign of [1, -1]) {
        const fCenter = toScene(frontAxleX, wheelZ, sign * 751); // Exact 1,502 mm front track
        const rCenter = toScene(rearAxleX, wheelZ, sign * 748.5); // Exact 1,497 mm rear track
        addWheel(fCenter, tireR, rimR, wheelW);
        addWheel(rCenter, tireR, rimR, wheelW);
      }
    }
  }

  if (lineSegments.length > 0) {
    const wireGeo = makeSegmentsGeo(lineSegments);
    geometries.push(wireGeo);
    const wireMesh = new THREE.LineSegments(wireGeo, wireMat);
    group.add(wireMesh);
  }

  if (quadSurfaces.length > 0 && panelOpacity > 0.005) {
    const vertices: number[] = [];
    for (const [p0, p1, p2, p3] of quadSurfaces) {
      vertices.push(p0.x, p0.y, p0.z, p1.x, p1.y, p1.z, p2.x, p2.y, p2.z);
      vertices.push(p0.x, p0.y, p0.z, p2.x, p2.y, p2.z, p3.x, p3.y, p3.z);
    }
    const ghostGeo = new THREE.BufferGeometry();
    ghostGeo.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
    ghostGeo.computeVertexNormals();
    geometries.push(ghostGeo);
    const ghostMesh = new THREE.Mesh(ghostGeo, ghostMat);
    ghostMesh.name = 'vehicle-shell-surface';
    if (isOpaqueSteel) {
      ghostMesh.castShadow = true;
      ghostMesh.receiveShadow = true;
    }
    group.add(ghostMesh);
  }

  if (glassSurfaces.length > 0 && panelOpacity > 0.005) {
    const glassVertices: number[] = [];
    for (const [p0, p1, p2, p3] of glassSurfaces) {
      glassVertices.push(p0.x, p0.y, p0.z, p1.x, p1.y, p1.z, p2.x, p2.y, p2.z);
      glassVertices.push(p0.x, p0.y, p0.z, p2.x, p2.y, p2.z, p3.x, p3.y, p3.z);
    }
    const glassGeo = new THREE.BufferGeometry();
    glassGeo.setAttribute('position', new THREE.Float32BufferAttribute(glassVertices, 3));
    glassGeo.computeVertexNormals();
    geometries.push(glassGeo);
    const glassMesh = new THREE.Mesh(glassGeo, glassMat);
    glassMesh.name = 'vehicle-shell-glass';
    glassMesh.renderOrder = 2;
    group.add(glassMesh);
  }

  return {
    group,
    geometries,
    materials,
  };
}

export function calculateVehicleClearance(
  model: VehicleWireframeModel,
  dims: CageDimensions,
  members: ComputedCageMember[],
  unitScale = 1.0,
  unit: UnitSystem = 'mm',
  options?: {
    escortEnginePreset?: EscortEnginePreset;
    escortGearboxOption?: EscortGearboxType;
    escortPedalBox?: EscortPedalBoxType;
    escortBrakeSystem?: EscortBrakeSystemType;
    escortExhaustRoute?: EscortExhaustRouteType;
    escortExhaustMuffler?: EscortExhaustMufflerType;
    escortExhaustPlacement?: EscortExhaustPlacementType;
    escortExhaustFlexJoint?: EscortExhaustFlexJointType;
    escortPropshaftSpec?: EscortPropshaftSpecType;
    escortDrivelineAngle?: EscortDrivelineAngleType;
    escortRearSpring?: EscortRearSpringType;
    escortRearLinkage?: EscortRearLinkageType;
    isEscortPrep?: boolean;
  }
): VehicleClearanceReport {
  void unit;
  const opt = VEHICLE_WIREFRAME_OPTIONS.find((o) => o.id === model) ?? VEHICLE_WIREFRAME_OPTIONS[0];

  const H = dims.height * unitScale;
  const W2 = dims.width * 0.5 * unitScale;

  let expectedRoofSkinZ = H + 85;
  let expectedDoorSkinY = W2 + 15;
  let expectedScreenPillarOffset = 42;
  let expectedBackstaySkinOffset = 40;

  if (model === 'peugeot-205') {
    expectedRoofSkinZ = H + 40;
    expectedDoorSkinY = W2 + 20;
    expectedScreenPillarOffset = 32;
    expectedBackstaySkinOffset = 45;
  } else if (model === 'miata-na-nb') {
    expectedRoofSkinZ = H + 35;
    expectedDoorSkinY = W2 + 25;
    expectedScreenPillarOffset = 28;
    expectedBackstaySkinOffset = 30;
  } else if (model === 'haynes-locost') {
    expectedRoofSkinZ = H + 30;
    expectedDoorSkinY = W2 + 15;
    expectedScreenPillarOffset = 45;
    expectedBackstaySkinOffset = 50;
  } else if (model === 'rs200-groupb') {
    expectedRoofSkinZ = H + 51;
    expectedDoorSkinY = Math.max(W2 + 38, 810);
    expectedScreenPillarOffset = 34;
    expectedBackstaySkinOffset = 42;
  }

  let maxCageZ = 0;
  let topTubeCode = 'Main Hoop';
  for (const m of members) {
    for (const p of m.points3D) {
      const zMm = p.z * unitScale;
      if (zMm > maxCageZ) {
        maxCageZ = zMm;
        topTubeCode = m.spec.code + ' (' + m.spec.name + ')';
      }
    }
  }
  const roofClearanceMm = Math.max(0, Number((expectedRoofSkinZ - maxCageZ).toFixed(1)));

  let maxDoorY = 0;
  let doorBarCode = 'Door Bar';
  for (const m of members) {
    if (m.spec.role === 'door-bar' || m.spec.code.startsWith('D')) {
      for (const p of m.points3D) {
        const yMm = Math.abs(p.y) * unitScale + (m.spec.outerDiameter * unitScale * 0.5);
        if (yMm > maxDoorY) {
          maxDoorY = yMm;
          doorBarCode = m.spec.code;
        }
      }
    }
  }
  const doorBarClearanceMm = maxDoorY > 0
    ? Math.max(0, Number((expectedDoorSkinY - maxDoorY).toFixed(1)))
    : expectedDoorSkinY - W2;

  let aPillarMinDist = expectedScreenPillarOffset;
  let aPillarCode = 'A-Pillar / Front Leg';
  const refRakeDeg =
    model === 'escort-mk1' || model === 'escort-mk2'
      ? 36
      : model === 'rs200-groupb'
        ? 38
        : 32;
  for (const m of members) {
    if (m.spec.role === 'pillar' || m.spec.code.startsWith('A') || m.spec.code.startsWith('FH')) {
      aPillarCode = m.spec.code;
      aPillarMinDist = Math.max(12, expectedScreenPillarOffset - Math.abs(dims.windshieldRakeDeg - refRakeDeg) * 0.45);
      break;
    }
  }
  const aPillarClearanceMm = Number(aPillarMinDist.toFixed(1));

  let backstayClearance = expectedBackstaySkinOffset;
  let backstayCode = 'Rear Strut';
  for (const m of members) {
    if (m.spec.role === 'rear-strut' || m.spec.code.startsWith('B')) {
      backstayCode = m.spec.code;
      backstayClearance = Math.max(10, expectedBackstaySkinOffset);
      break;
    }
  }
  const rearBackstayClearanceMm = Number(backstayClearance.toFixed(1));

  const zones: ClearanceZoneReport[] = [
    {
      zone: 'Roof Skin & Rollbar Clearance',
      targetTube: topTubeCode,
      clearanceMm: roofClearanceMm,
      clearanceIn: Number((roofClearanceMm / 25.4).toFixed(2)),
      status: roofClearanceMm >= 25 ? 'clear' : roofClearanceMm >= 10 ? 'tight' : 'interference',
      note: roofClearanceMm >= 25
        ? 'Safe helmet & roof flex clearance (exceeds FIA Art. 253 25 mm rule)'
        : roofClearanceMm >= 10
          ? 'Tight fit to inner roof panel — use SCCA/FIA high-density padding'
          : 'INTERFERENCE ALERT: Hoop contacts inner roof skin',
      suggestedSolution:
        roofClearanceMm < 25
          ? {
              id: 'fix-roof-clearance',
              label: `Drop Roof Bars ${Math.ceil(28 - roofClearanceMm)} mm`,
              description: `Lowers upper hoop/roof bar nodes by ${Math.ceil(28 - roofClearanceMm)} mm inside the shell skin to achieve ≥25 mm FIA helmet/padding clearance.`,
              patch: {
                tuckEnvelopeNodes: {
                  zone: 'roof',
                  deltaMm: Math.ceil(28 - roofClearanceMm),
                },
              },
            }
          : undefined,
    },
    {
      zone: 'A-Pillar / Windshield Glass',
      targetTube: aPillarCode,
      clearanceMm: aPillarClearanceMm,
      clearanceIn: Number((aPillarClearanceMm / 25.4).toFixed(2)),
      status: aPillarClearanceMm >= 25 ? 'clear' : aPillarClearanceMm >= 10 ? 'tight' : 'interference',
      note: aPillarClearanceMm >= 25
        ? 'Ample clearance to front windshield and sunvisor rake line'
        : aPillarClearanceMm >= 10
          ? 'Close proximity to windshield pillar — verify dash pad clearance'
          : 'INTERFERENCE ALERT: Front leg hits windshield glass rake',
      suggestedSolution:
        aPillarClearanceMm < 25
          ? {
              id: 'fix-apillar-rake',
              label: `Align Windshield Rake to ${refRakeDeg}°`,
              description: `Matches cage A-pillar windshield rake to the ${opt.name} factory screen angle (${refRakeDeg}°).`,
              patch: {
                dimensionsMmPatch: {
                  windshieldRakeDeg: refRakeDeg,
                },
              },
            }
          : undefined,
    },
    {
      zone: 'Outer Door Skin & Rocker Sill',
      targetTube: doorBarCode,
      clearanceMm: doorBarClearanceMm,
      clearanceIn: Number((doorBarClearanceMm / 25.4).toFixed(2)),
      status: doorBarClearanceMm >= 20 ? 'clear' : doorBarClearanceMm >= 8 ? 'tight' : 'interference',
      note: doorBarClearanceMm >= 20
        ? 'Clear of door hinges, interior latches and window mechanisms'
        : doorBarClearanceMm >= 8
          ? 'NASCAR / X-bar sits inside door hollow — gutting door skin recommended'
          : 'INTERFERENCE ALERT: Door bar prevents door closure',
      suggestedSolution:
        doorBarClearanceMm < 20
          ? {
              id: 'fix-door-bar-tuck',
              label: `Tuck Door Bars Inward ${Math.ceil(22 - doorBarClearanceMm)} mm`,
              description: `Pulls door-bar nodes inboard by ${Math.ceil(22 - doorBarClearanceMm)} mm inside the rocker sill envelope so door skins & latches close cleanly.`,
              patch: {
                tuckEnvelopeNodes: {
                  zone: 'door',
                  deltaMm: Math.ceil(22 - doorBarClearanceMm),
                },
              },
            }
          : undefined,
    },
    {
      zone: 'Rear Window & Backstay Angle',
      targetTube: backstayCode,
      clearanceMm: rearBackstayClearanceMm,
      clearanceIn: Number((rearBackstayClearanceMm / 25.4).toFixed(2)),
      status: rearBackstayClearanceMm >= 20 ? 'clear' : rearBackstayClearanceMm >= 8 ? 'tight' : 'interference',
      note: rearBackstayClearanceMm >= 20
        ? 'Clean run from main hoop down to rear wheel arch / turret tops'
        : 'Tight clearance to rear hatch or package shelf glass',
      suggestedSolution:
        rearBackstayClearanceMm < 20
          ? {
              id: 'fix-rear-backstay-tuck',
              label: `Tuck Rear Struts ${Math.ceil(22 - rearBackstayClearanceMm)} mm`,
              description: `Adjusts rear backstay landing nodes inboard/downward for ≥22 mm rear window & parcel shelf clearance.`,
              patch: {
                tuckEnvelopeNodes: {
                  zone: 'rear',
                  deltaMm: Math.ceil(22 - rearBackstayClearanceMm),
                },
              },
            }
          : undefined,
    },
  ];

  if (options?.isEscortPrep) {
    const pedalBox = options.escortPedalBox ?? 'floor-bias';
    const brakeSys = options.escortBrakeSystem ?? 'twin-bias-cylinders';
    const eng = options.escortEnginePreset ?? 'none';

    zones.push({
      zone: 'Cockpit Bucket Seats vs Rollcage & Pedal Box',
      targetTube:
        pedalBox === 'bulkhead-hanging'
          ? 'M1 / M2 / M3 / Bulkhead Pedal Box'
          : 'M1 / M2 / M3 / Toe-Board',
      clearanceMm: 28,
      clearanceIn: Number((28 / 25.4).toFixed(2)),
      status: 'clear',
      note:
        pedalBox === 'bulkhead-hanging'
          ? 'Bucket seats (x=230/235 mm) clear cage bars; bulkhead-mounted top-hung pedal cradle bolts at y=+270..385 mm cleanly below the RHD steering column (y=+390 mm).'
          : 'Bucket seats (x=230/235 mm) clear M2 harness bar (~60 mm), M3 diagonal (28–73 mm), M1 hoop (~28.5 mm), and M9/M10 door bars (27–38 mm); floor pedal box & footrest clear sloped toe-board.',
    });

    const isDcoeOrCarbRh =
      eng === 'ford-xflow-rocket' ||
      eng === 'ford-pinto-t9' ||
      eng === 'ford-bda-zf' ||
      eng === 'ford-duratec-20-t9' ||
      eng === 'ford-duratec-nc6' ||
      eng === 'ford-millington-qbe60g' ||
      eng === 'rover-k18-t9' ||
      eng === 'rover-k19-vhpd-t9' ||
      eng === 'vauxhall-c20xe-t9';
    const isRhHeaderEngine =
      eng === 'ford-pinto-t9' ||
      eng === 'ford-zetec-t9' ||
      eng === 'ford-st170-t9' ||
      eng === 'ford-ecoboost-23-i4' ||
      eng === 'vag-18t-t5' ||
      eng === 'vag-20t-ea888-t5';

    let brakeClearMm = 54;
    let brakeStatus: 'clear' | 'tight' | 'interference' = 'clear';
    let brakeNote =
      'Individual front/rear bias cylinders & hydraulic clutch clear RHD column and engine-bay accessories.';
    let brakeSolution: SuggestedSolutionAction | undefined;

    if (brakeSys === 'vacuum-servo-tandem') {
      if (eng === 'gm-ls-60-t5') {
        brakeClearMm = -42;
        brakeStatus = 'interference';
        brakeNote =
          '8" bulkhead vacuum servo & tandem M/C (x=1049..1349, z=+223..+415) clash directly with GM LS RH cylinder head, valve cover & header primaries. Switch to floor/bulkhead non-servo bias cylinders.';
        brakeSolution = {
          id: 'fix-brake-ls-floor-bias',
          label: 'Switch to Floor Bias Pedal Box & Twin Cylinders',
          description:
            'Deletes the bulky 8" bulkhead servo tower and fits a floor-mounted twin bias cylinder pedal box (+64 mm clear).',
          patch: {
            escortBrakeSystem: 'twin-bias-cylinders',
            escortPedalBox: 'floor-bias',
          },
        };
      } else if (isDcoeOrCarbRh) {
        brakeClearMm = -24;
        brakeStatus = 'interference';
        brakeNote =
          '8" vacuum servo drum & tandem M/C (x=1107..1349, z=+223..+415) intrude into the RH #4 Weber DCOE / ITB trumpet & airbox envelope. Delete servo (twin bias or non-servo tandem M/C) or fit remote under-wing booster.';
        brakeSolution = {
          id: 'fix-brake-delete-servo-bias',
          label: 'Delete Vacuum Servo → Twin Bias Cylinders',
          description:
            'Removes the 8" servo drum and switches to compact twin balance-bar master cylinders, clearing RH DCOE/ITB trumpets.',
          patch: {
            escortBrakeSystem: 'twin-bias-cylinders',
          },
        };
      } else if (isRhHeaderEngine) {
        brakeClearMm = 14;
        brakeStatus = 'tight';
        brakeNote =
          '8" vacuum servo drum clears RH Zetec/ST170/Pinto exhaust header vertically, but requires exhaust heatshielding beside the bulkhead servo tower.';
        brakeSolution = {
          id: 'fix-brake-header-twin-bias',
          label: 'Delete Servo → Twin Bias Cylinders',
          description:
            'Replaces the bulkhead vacuum servo drum with compact twin bias master cylinders for full exhaust-header heat & bay clearance.',
          patch: {
            escortBrakeSystem: 'twin-bias-cylinders',
          },
        };
      } else if (eng === 'ford-yb-t5') {
        brakeClearMm = 10;
        brakeStatus = 'tight';
        brakeNote =
          '8" bulkhead vacuum servo & tandem M/C pass tightly behind/below the Cosworth YB RH inlet plenum (10 mm reserve); heatshield and angled vacuum check valve advised.';
        brakeSolution = {
          id: 'fix-brake-yb-twin-bias',
          label: 'Delete Servo → Twin Bias Cylinders',
          description:
            'Removes the bulkhead servo drum behind the Cosworth YB plenum and installs twin bias cylinders (+42–64 mm reserve).',
          patch: {
            escortBrakeSystem: 'twin-bias-cylinders',
          },
        };
      } else {
        brakeClearMm = 45;
        brakeStatus = 'clear';
        brakeNote =
          'Standard Mk2 8" vacuum brake booster & tandem M/C bolt onto bulkhead servo tower (x=1049..1349) with relay rod (if floor pedals) or direct pushrod (if hanging).';
      }
    } else if (brakeSys === 'tandem-mc-no-servo') {
      if (eng === 'gm-ls-60-t5' && pedalBox === 'bulkhead-hanging') {
        brakeClearMm = 14;
        brakeStatus = 'tight';
        brakeNote =
          'Compact bulkhead non-servo tandem M/C (x=1045..1219) squeezes behind LS RH rocker cover with ~14 mm reserve.';
        brakeSolution = {
          id: 'fix-brake-ls-tandem-floor',
          label: 'Switch to Floor-Mounted Bias Pedal Box',
          description:
            'Moves master cylinders down onto a floor-mounted bias cradle, leaving the upper RH LS firewall completely clear.',
          patch: {
            escortPedalBox: 'floor-bias',
            escortBrakeSystem: 'twin-bias-cylinders',
          },
        };
      } else {
        brakeClearMm = isDcoeOrCarbRh && pedalBox === 'bulkhead-hanging' ? 24 : 58;
        brakeStatus = 'clear';
        brakeNote =
          pedalBox === 'bulkhead-hanging'
            ? 'Compact bulkhead-mounted non-servo tandem M/C (x=1045..1219) clears RH DCOE trumpets and YB plenum cleanly.'
            : 'Floor-mounted non-servo tandem M/C clears toe-board, steering intermediate shaft, and all engine intake configurations.';
      }
    } else {
      if (eng === 'gm-ls-60-t5' && pedalBox === 'bulkhead-hanging') {
        brakeClearMm = 18;
        brakeStatus = 'tight';
        brakeNote =
          'Bulkhead-mounted twin bias cylinders (x=1045..1173) sit ~18 mm aft of LS RH cylinder head; keep remote fluid reservoirs on upper scuttle.';
        brakeSolution = {
          id: 'fix-brake-ls-floor-pedalbox',
          label: 'Switch to Floor-Mounted Bias Pedal Box',
          description:
            'Mounts twin bias cylinders inside the cockpit footwell (+64 mm clear from the LS RH cylinder head).',
          patch: {
            escortPedalBox: 'floor-bias',
          },
        };
      } else {
        brakeClearMm = pedalBox === 'bulkhead-hanging' ? 42 : 64;
        brakeStatus = 'clear';
        brakeNote =
          pedalBox === 'bulkhead-hanging'
            ? 'Bulkhead hanging bias box puts all 3 individual cylinders (x=1045..1173) high on the firewall, clearing steering shaft and RH DCOE trumpets.'
            : 'Floor-mounted twin bias cylinders + balance bar keep the upper RH bulkhead open for DCOE airboxes, YB plenum, or heatshielding.';
      }
    }

    zones.push({
      zone: 'Bulkhead / Pedal Box & Brake Master Cylinder Clearance',
      targetTube:
        brakeSys === 'vacuum-servo-tandem'
          ? '8" Servo & Tandem M/C (x=1049..1349)'
          : brakeSys === 'tandem-mc-no-servo'
            ? 'Tandem M/C (No Servo)'
            : 'Twin Bias M/Cs & Reservoirs',
      clearanceMm: brakeClearMm,
      clearanceIn: Number((brakeClearMm / 25.4).toFixed(2)),
      status: brakeStatus,
      note: brakeNote,
      suggestedSolution: brakeSolution,
    });

    const rearSpring = options.escortRearSpring ?? 'coilover-4link';
    const rawRearLinkage = options.escortRearLinkage ?? '5-link-panhard';
    const rearLinkage =
      rearSpring === 'coilover-4link' && rawRearLinkage === 'leaf-only'
        ? '5-link-panhard'
        : rawRearLinkage;

    if (rearSpring === 'standard-leaf') {
      const leafLateralClearMm = rearLinkage === 'leaf-only' ? 12 : 34;
      zones.push({
        zone: 'Standard Leaf Springs, Shackles & Boot Floor Clearance',
        targetTube:
          rearLinkage === 'leaf-only'
            ? '±450 Leaf Rails / Inclined Dampers'
            : `±450 Leaf Rails / ${rearLinkage === '6-link-watts' ? 'Watts' : 'Panhard'}`,
        clearanceMm: leafLateralClearMm,
        clearanceIn: Number((leafLateralClearMm / 25.4).toFixed(2)),
        status: rearLinkage === 'leaf-only' ? 'tight' : 'clear',
        note:
          rearLinkage === 'leaf-only'
            ? 'Flat boot floor preserved (no rear shock turrets); 4-leaf packs and inclined underfloor shocks clear arches cleanly, though rear shackles allow ~12 mm lateral compliance under rally cornering and axle wrap without anti-tramp bars.'
            : 'Flat boot floor preserved (no rear shock turrets); 4-leaf semi-elliptics, swinging shackles, inclined dampers, and lateral axle locator clear ±450 mm chassis rails cleanly.',
        suggestedSolution:
          rearLinkage === 'leaf-only'
            ? {
                id: 'fix-standard-leaf-slipper-panhard',
                label: 'Upgrade to Rally Slipper Leaf + Anti-Tramp + Panhard',
                description:
                  'Replaces swinging rear shackles with welded slipper roller boxes, adds TR1/TR2 anti-tramp bars, and adds a Panhard rod for zero rear steer.',
                patch: {
                  escortRearSpring: 'slipper-leaf',
                  escortRearLinkage: '5-link-panhard',
                },
              }
            : undefined,
      });
    } else if (rearSpring === 'slipper-leaf') {
      const slipperClearMm = rearLinkage === 'leaf-only' ? 14 : 30;
      zones.push({
        zone: 'Rally Slipper Springs, Roller Boxes, Anti-Tramp & Turrets',
        targetTube:
          rearLinkage === 'leaf-only'
            ? 'TR1/TR2 + Slipper Boxes / Sec 5.4 Turrets'
            : `TR1/TR2 + ${rearLinkage === '6-link-watts' ? 'Watts' : 'Panhard'} + Sec 5.4 Turrets`,
        clearanceMm: slipperClearMm,
        clearanceIn: Number((slipperClearMm / 25.4).toFixed(2)),
        status: rearLinkage === 'leaf-only' ? 'tight' : 'clear',
        note:
          rearLinkage === 'leaf-only'
            ? '2-leaf parabolic slippers slide smoothly in ±450 mm roller boxes and TR1/TR2 anti-tramp bars stop axle wrap, while ±539 mm turreted Bilstein dampers clear inner arches; add a Panhard or Watts linkage to eliminate lateral leaf flex on high-grip tarmac.'
            : '2-leaf parabolic slippers + ±450 mm welded roller boxes, TR1/TR2 anti-tramp bars, Sec 5.4 turrets, and lateral locator clear ±539 mm arches & Atlas axle throughout ±80 mm travel.',
        suggestedSolution:
          rearLinkage === 'leaf-only'
            ? {
                id: 'fix-slipper-add-panhard',
                label: 'Add 5th-Link Panhard Rod Locator',
                description:
                  'Adds a 28¼" Rose-jointed Panhard rod to lock Atlas axle lateral centering while keeping the slipper leaf + anti-tramp setup.',
                patch: {
                  escortRearLinkage: '5-link-panhard',
                },
              }
            : undefined,
      });
    } else if (rearSpring === 'chapman-irs') {
      zones.push({
        zone: 'Retropower-Style Chapman-Strut IRS & Sierra 7" Diff Subframe',
        targetTube: 'IRS Subframe / A-Frames / Nitron Struts / ±539 Turrets',
        clearanceMm: 24,
        clearanceIn: Number((24 / 25.4).toFixed(2)),
        status: 'clear',
        note: 'Bespoke tubular subframe, Sierra 7" diff (178 mm crown wheel / ~182 mm ear width), Mk1 Focus RS CV halfshafts, Freelander uprights w/ Mk1 Mondeo hubs, wide lower A-frames, and Nitron 3-way Chapman struts replace the live axle (no Panhard/Watts rod). Hardpoint defaults are conceptual and user-editable.',
      });
    } else {
      zones.push({
        zone: 'Gr.4 4-Link Boxes, Coilovers & Rear Arch Turrets',
        targetTube:
          rearLinkage === '6-link-watts'
            ? 'L1–L4 / WL1–WL2 / ±539 Turrets'
            : 'L1–L4 / PR1 / ±539 Turrets',
        clearanceMm: 28,
        clearanceIn: Number((28 / 25.4).toFixed(2)),
        status: 'clear',
        note: '23¼" parallel 4-link arms, cockpit boxes, Sec 5.4 ±539 mm coilover turrets, and lateral locator clear inner arches and Atlas casing across ±80 mm travel.',
      });
    }

    const exRoute = options.escortExhaustRoute ?? 'over-axle-lh';
    const exMuffler = options.escortExhaustMuffler ?? 'resonator-plus-rear';
    const exPlacement = options.escortExhaustPlacement ?? 'boot-recess-lh';
    if (exRoute !== 'none') {
      const isWatts = members.some((m) => m.spec.id === 'wl1' || m.spec.id === 'wl2');
      let exClearMm = 32;
      let exStatus: 'clear' | 'tight' | 'interference' = 'clear';
      let exNote =
        rearSpring === 'coilover-4link'
          ? 'Underfloor exhaust channel (z=-225 mm) clears Gr.4 tunnel, ±380 mm floor rail & 4-link boxes with heatshielding.'
          : 'Underfloor exhaust channel (z=-225 mm) clears Gr.4 tunnel, ±380 mm floor rail & leaf spring hangers with extra floor space (no 4-link pockets).';
      let exSolution: SuggestedSolutionAction | undefined;

      if (exRoute === 'under-axle-lh') {
        exClearMm = 14;
        exStatus = 'tight';
        exNote =
          'Under-axle straight pipe passes beneath Atlas axle tube (y=+76 mm above sill, ~182 mm ground clearance; leaves ~38 mm to axle at full 80 mm droop/stand drop).';
        exSolution = {
          id: 'fix-exhaust-route-under',
          label: isWatts ? 'Switch to LH Pre-Arch Side-Exit' : 'Switch to LH Over-Axle Swan Neck',
          description: isWatts
            ? 'Routes exhaust to a LH pre-arch side-exit, bypassing the rear axle & Watts linkage completely.'
            : 'Routes exhaust over the Atlas axle via a Gr.4 swan-neck bend, protecting ground clearance on droop.',
          patch: {
            escortExhaustRoute: isWatts ? 'side-exit-lh' : 'over-axle-lh',
          },
        };
      } else if (exRoute === 'dual-over-axle') {
        exClearMm = 11;
        exStatus = 'tight';
        exNote = isWatts
          ? 'Twin dual over-axle pipes (z=±235 mm) pass tightly above horizontal Watts upper/lower linkage rods at full +80 mm axle bump.'
          : rearLinkage === 'leaf-only'
            ? 'Twin dual over-axle pipes (z=±235 mm) clear the leaf-only Atlas axle cleanly with no Panhard or Watts rod obstruction.'
            : 'Twin dual over-axle pipes (z=±235 mm) pass ~15 mm above the RH end of the Panhard rod near PR_AX (+265 mm); check bump clearance on axle compression.';
        if (rearLinkage === 'leaf-only') {
          exClearMm = 26;
          exStatus = 'clear';
        }
        exSolution =
          exStatus !== 'clear'
            ? {
                id: 'fix-exhaust-route-dual',
                label: isWatts ? 'Switch to LH Pre-Arch Side-Exit' : 'Switch to Single LH Over-Axle Pipe',
                description: isWatts
                  ? 'Eliminates rear axle & Watts linkage pinch by routing to a LH pre-arch side-exit.'
                  : 'Consolidates into a single LH over-axle system, avoiding the RH Panhard rod arch pinch.',
                patch: {
                  escortExhaustRoute: isWatts ? 'side-exit-lh' : 'over-axle-lh',
                },
              }
            : undefined;
      } else if (exRoute === 'side-exit-lh') {
        exClearMm = 34;
        exStatus = 'clear';
        exNote =
          'LH pre-rear-arch side-exit (x=-460 mm, z=-692 mm) eliminates all rear axle, suspension & boot-floor clearance constraints; ground clearance ~63 mm at sill tip.';
      } else if (isWatts) {
        exClearMm = 16;
        exStatus = 'tight';
        exNote =
          'LH over-axle swan neck (y=+305 mm peak at z=-235 mm) clears Atlas tube by ~65 mm and static Watts upper rod WL1 by ~24 mm; verify boot-floor arch clearance at +80 mm full bump.';
        exSolution = {
          id: 'fix-exhaust-watts-side-exit',
          label: 'Switch to LH Pre-Arch Side-Exit',
          description:
            'Exits forward of the LH rear wheel arch, completely clearing the 6-link Watts linkage at full bump.',
          patch: {
            escortExhaustRoute: 'side-exit-lh',
          },
        };
      } else if (exPlacement === 'transverse-rear') {
        exClearMm = 28;
        exStatus = 'clear';
        exNote =
          'Transverse RS2000-style rear box (x=-1535 mm) sits cleanly inboard of ±450 mm rear frame rails and clears rear shackles / slipper boxes.';
      } else if (exPlacement === 'mid-floor-shifted') {
        exClearMm = 24;
        exStatus = 'clear';
        exNote =
          'Primary silencer shifted forward into underfloor channel (x=-35 mm) with 71 mm road clearance (matching sump guard plane) and open boot valance.';
      }

      const exFlexJoint = options.escortExhaustFlexJoint ?? 'none';
      if (exFlexJoint === 'flexi-100mm' || exFlexJoint === 'flexi-150mm') {
        const lenLabel = exFlexJoint === 'flexi-100mm' ? '4" (101.6 mm)' : '6" (152.4 mm)';
        exClearMm = Math.min(exClearMm, 12);
        if (exStatus === 'clear') exStatus = 'tight';
        exNote += ` Downpipe/collector ${lenLabel} T304 interlock flexi (~92 mm OD on 2.5") clears raised floorY+18 mm heatshield (+6 mm gap) but hangs 31 mm below ±380 mm rail bottom (floorY-82 mm).`;
      } else if (exFlexJoint === 'ball-and-socket') {
        exNote +=
          ' Downpipe/collector spherical ball-and-socket flange (±3°–5° swivel, 98 mm horizontal bolt ears) clears raised floorY+18 mm heatshield and keeps rally/anti-lag durability with zero bellows.';
      }

      zones.push({
        zone: 'Exhaust Pipe Routing, Resonator & Silencer Clearance',
        targetTube:
          exRoute === 'side-exit-lh'
            ? 'LH Sill & Pre-Arch Floor'
            : `${exRoute === 'under-axle-lh' ? 'Under-Axle' : 'Over-Axle Arch'} / ${exMuffler}`,
        clearanceMm: exClearMm,
        clearanceIn: Number((exClearMm / 25.4).toFixed(2)),
        status: exStatus,
        note: exNote,
        suggestedSolution: exSolution,
      });
    }

    const propSpec = options.escortPropshaftSpec ?? 'one-piece-hd-steel';
    const drivelineAng = options.escortDrivelineAngle ?? 'matched-parallel';
    const gearboxOpt = options.escortGearboxOption ?? 'matched-default';
    if (propSpec !== 'none') {
      const isWatts = members.some((m) => m.spec.id === 'wl1' || m.spec.id === 'wl2');
      const propReport = calculateEscortPropshaftAnalysis({
        enginePreset: eng,
        gearboxOption: gearboxOpt,
        propshaftSpec: propSpec,
        drivelineAngle: drivelineAng,
        isWattsLinkage: isWatts,
      });
      const propClearVal =
        propReport.criticalSpeedMarginPct < 0
          ? -Math.round(Math.abs(propReport.criticalSpeedMarginPct))
          : propReport.ujMismatchDeg > 1.5
            ? -Math.round((propReport.ujMismatchDeg - 1.5) * 10)
            : propReport.tunnelClearanceMm;
      zones.push({
        zone: 'Propshaft Length, UJ Angles & Critical Speed',
        targetTube: `${propReport.spec.shortLabel} (${propReport.ujToUjLengthMm} mm UJ-UJ)`,
        clearanceMm: propClearVal,
        clearanceIn: Number((propClearVal / 25.4).toFixed(2)),
        status: propReport.status,
        note: `${propReport.ujToUjLengthMm} mm (${propReport.ujToUjLengthIn}") UJ-UJ, Front/Rear UJ ${propReport.frontUjDeg}° / ${propReport.rearUjDeg}° (mismatch ${propReport.ujMismatchDeg}°, peak ±80 mm travel ${propReport.peakTravelUjDeg}°), ${propReport.slipYokePlungeMm} mm plunge, Crit ${propReport.criticalSpeedRpm.toLocaleString()} RPM (80% safe ${propReport.safeContinuousRpm.toLocaleString()} vs ${propReport.maxDrivelineRpm.toLocaleString()} peak, ${propReport.spec.balanceGrade}). ${propReport.criticalNotes[0] ?? ''}`,
        suggestedSolution: propReport.suggestedSolution,
      });
    }
  }

  if (options?.isEscortPrep && options?.escortEnginePreset && options.escortEnginePreset !== 'none') {
    const activeGearbox = resolveEscortGearboxType(
      options.escortEnginePreset,
      options.escortGearboxOption ?? 'matched-default'
    );
    const sb1Member = members.find((m) => m.spec.code === 'SB1');
    const sb1CenterZMm =
      sb1Member && sb1Member.points3D.length > 0
        ? sb1Member.points3D[0].z * unitScale
        : 577;
    const sb1RadiusMm = sb1Member ? sb1Member.spec.outerDiameter * unitScale * 0.5 : 19;
    const sb1BottomZMm = sb1CenterZMm - sb1RadiusMm;
    const isOctagonSb1 = members.some(
      (m) => m.spec.code === 'SB1_R' || m.spec.nodeIds?.includes('OCT1')
    );
    const sb1Label = isOctagonSb1 ? 'octagon SB1' : 'straight SB1';

    const presetZones: Array<{
      zone: string;
      targetTube: string;
      clearanceMm: number;
      status: 'clear' | 'tight' | 'interference';
      note: string;
      suggestedSolution?: SuggestedSolutionAction;
    }> =
      options.escortEnginePreset === 'gm-ls-60-t5'
        ? [
            {
              zone: 'LS2 Intake Plenum vs Front Strut Brace',
              targetTube: isOctagonSb1
                ? 'SB1 · Octagon Clearance Brace (x=1400)'
                : 'SB1 · Front Strut Brace (x=1400)',
              clearanceMm: Number((sb1BottomZMm - 630).toFixed(1)),
              status:
                sb1BottomZMm - 630 >= 20
                  ? 'clear'
                  : sb1BottomZMm - 630 >= 8
                    ? 'tight'
                    : 'interference',
              note: isOctagonSb1
                ? `LS2 intake crest (+630 mm) clears raised octagon SB1 bottom (+${sb1BottomZMm.toFixed(1)} mm) by +${(sb1BottomZMm - 630).toFixed(1)} mm (tube top +668.7 mm, 17.3 mm under +686 mm bonnet crown). Tall LQ4 truck intake (+745 mm) still protrudes above bonnet.`
                : `LS2 intake crest sits at +630 mm above floor vs straight SB1 bottom at +${sb1BottomZMm.toFixed(0)} mm (${(sb1BottomZMm - 630).toFixed(0)} mm clash). Escort bonnet crown (+686 mm) clears car intake by ~56 mm, whereas tall LQ4 truck intake (+745 mm) protrudes ~59 mm above bonnet. Switch to the raised Octagon Strut Brace (+643 mm bottom) or drop-in Ford Gr.4 engine.`,
              suggestedSolution: isOctagonSb1
                ? undefined
                : {
                    id: 'fix-ls-octagon-sb1',
                    label: 'Switch to Octagon Strut Brace (+79 mm clearance)',
                    description:
                      'Replaces the straight SB1 bar with a regular-octagon raised brace (bottom +643.3 mm, top +668.7 mm) clearing the LS2 intake plenum by +13.3 mm beneath the +686 mm bonnet.',
                    patch: { escortStrutBrace: 'octagon' },
                  },
            },
            {
              zone: 'LS Bellhousing & Heads vs Firewall / Tunnel Mouth',
              targetTube: 'Firewall (x=1045) & Gr.4 Bell Tunnel',
              clearanceMm: -73.5,
              status: 'interference',
              note: '395 mm LS-to-T5 bellhousing (±197.5 mm, x=950..1115) exceeds Group 4 tunnel mouth (±124 mm) by 73.5 mm/side and +120 mm height, with tight access behind rear heads (x=1100 vs firewall x=1045). Requires recessed/widened bellhousing tunnel.',
              suggestedSolution: {
                id: 'fix-ls-bell-millington',
                label: 'Switch to Drop-In Millington + QBE60G Gr.4 Spec',
                description:
                  'Uses a compact Ford Group 4 alloy bellhousing & Millington engine that clears the standard firewall & tunnel mouth.',
                patch: {
                  escortEnginePreset: 'ford-millington-qbe60g',
                  escortGearboxOption: 'quaife-qbe60g-6seq',
                },
              },
            },
            ...(activeGearbox === 't5'
              ? [
                  {
                    zone: 'Tremec T5 Main Case vs Gr.4 Tunnel Roof',
                    targetTube: 'Gr.4 Tunnel Spine (x=710..950)',
                    clearanceMm: -85,
                    status: 'interference' as const,
                    note: 'T5 top shift cover reaches +320 mm above floor vs +235 mm sloped Group 4 tunnel spine (-85 mm clash). T5 shifter turret (x=410) lands inside cutout (395..535 mm). Raise forward tunnel spine +95 mm or fit Quaife QBE60G 6-Seq.',
                    suggestedSolution: {
                      id: 'fix-ls-t5-qbe60g',
                      label: 'Fit Quaife QBE60G 6-Spd Sequential',
                      description:
                        'Replaces the tall T5 case with a Quaife QBE60G 6-speed sequential (500 bhp rated), clearing the Gr.4 tunnel spine cleanly.',
                      patch: {
                        escortGearboxOption: 'quaife-qbe60g-6seq' as const,
                      },
                    },
                  },
                ]
              : []),
            {
              zone: 'RHD Steering Shaft & Starter vs RH Header',
              targetTube: 'RHD Column & Lower RH Starter (z=+186)',
              clearanceMm: -25,
              status: 'interference',
              note: 'RHD steering intermediate shaft descending from firewall (z=+345) to WCXM rack crosses through RH (+Z) exhaust primaries and lower RH LS starter pocket. Requires multi-U-joint shaft routed along +380 mm chassis rail & compact starter.',
              suggestedSolution: {
                id: 'fix-ls-rhd-duratec',
                label: 'Switch to Reverse-Port Duratec HE (LH Exhaust)',
                description:
                  'All-alloy Duratec HE exits exhaust on the LH side, leaving the RHD steering column completely unobstructed.',
                patch: {
                  escortEnginePreset: 'ford-duratec-nc6',
                  escortGearboxOption: 'matched-default',
                },
              },
            },
            {
              zone: 'LS Exhaust Headers vs ±380 mm Frame Rails & WCXM',
              targetTube: 'Front Chassis Rails (±349 Inner) & WCXM',
              clearanceMm: -18,
              status: 'interference',
              note: 'Standard LS manifolds (±345..375 mm) foul inner ±349 mm frame rail faces by ~18 mm/side and pass above WCXM towers (x=1400, z=±245). Requires tight-tuck block-hugger headers (≤ ±315 mm) & offset LS swap WCXM mounts.',
              suggestedSolution: {
                id: 'fix-ls-rails-millington',
                label: 'Switch to Drop-In Millington + QBE60G Gr.4 Spec',
                description:
                  'Bolts onto standard Escort WCXM mounts with 4-2-1 rally headers inside the ±349 mm chassis rails.',
                patch: {
                  escortEnginePreset: 'ford-millington-qbe60g',
                  escortGearboxOption: 'quaife-qbe60g-6seq',
                },
              },
            },
            {
              zone: 'Rear-Sump Swap Pan vs Sump Guard Cradle SG2',
              targetTube: 'SG2 · Sump Guard Rear Cradle (x=1110)',
              clearanceMm: -45,
              status: 'interference',
              note: 'Deep rear sump bowl (x=1100..1340, bottom -10 mm below floor datum) fouls SG2 rear cradle (x=1110, z=±152). Front shallow sump (+100 mm) clears WCXM (+21 mm) & Fwd ARB; radiator needs recessed slim electric pusher fans.',
              suggestedSolution: {
                id: 'fix-ls-sump-millington',
                label: 'Switch to Dry-Sump Millington Gr.4 Spec',
                description:
                  'Uses a shallow alloy dry-sump tray that clears the SG2 sump guard cradle by +48 mm.',
                patch: {
                  escortEnginePreset: 'ford-millington-qbe60g',
                  escortGearboxOption: 'quaife-qbe60g-6seq',
                },
              },
            },
          ]
        : options.escortEnginePreset === 'ford-xflow-rocket'
          ? [
              {
                zone: 'Kent OHV Rocker Cover vs Front Strut Brace',
                targetTube: 'SB1 · Front Strut Brace (x=1400)',
                clearanceMm: 50,
                status: 'clear',
                note: 'Crossflow rocker cover top (+514 mm) sits comfortably below straight SB1 strut brace (+564 mm) and bonnet.',
              },
              {
                zone: 'Kent Bellhousing & Type-E Rocket 4-Spd vs Gr.4 Tunnel',
                targetTube: 'Gr.4 Tunnel Mouth & Shifter Cutout (x=395..535)',
                clearanceMm: 28,
                status: 'clear',
                note: 'Compact Kent bellhousing (±148 mm max ear) straddles firewall cleanly; slim Type-E Rocket 4-speed fits inside Gr.4 tunnel with shifter turret (x=493) centered in the factory cutout.',
              },
              {
                zone: 'RH Twin 40 DCOE & LH Header vs Steering & Sump',
                targetTube: 'RHD Steering Column & WCXM Front Bowl',
                clearanceMm: 22,
                status: 'clear',
                note: 'Block sits centered on WCXM towers (x=1400) with front-bowl Kent sump dropping cleanly ahead of WCXM and LH exhaust completely clear of RHD steering shaft.',
              },
            ]
          : options.escortEnginePreset === 'ford-pinto-t9'
            ? (() => {
                const pintoSb1ClearMm = Number((sb1BottomZMm - 540).toFixed(1));
                const pintoSb1Status: 'clear' | 'tight' | 'interference' =
                  pintoSb1ClearMm >= 25 ? 'clear' : pintoSb1ClearMm >= 10 ? 'tight' : 'interference';
                return [
                  {
                    zone: 'Pinto OHC Cam Cover vs Front Strut Brace',
                    targetTube: isOctagonSb1
                      ? 'SB1 · Octagon Clearance Brace (x=1400)'
                      : 'SB1 · Front Strut Brace (x=1400)',
                    clearanceMm: pintoSb1ClearMm,
                    status: pintoSb1Status,
                    note: `Tall OHC cam cover (+540–546 mm) clears ${sb1Label} (+${sb1BottomZMm.toFixed(0)} mm) by +${pintoSb1ClearMm.toFixed(0)} mm${isOctagonSb1 ? ' with wide 325 mm wrench access around the cam cover.' : '; watch engine mount rock under hard rally landings.'}`,
                    suggestedSolution:
                      pintoSb1Status !== 'clear' && !isOctagonSb1
                        ? {
                            id: 'fix-pinto-sb1-octagon',
                            label: 'Switch to Octagon Strut Brace (+79 mm clearance)',
                            description:
                              'Installs the raised regular-octagon clearance brace (bottom +643.3 mm) for >95 mm margin above the Pinto OHC cam cover & oil cap.',
                            patch: { escortStrutBrace: 'octagon' },
                          }
                        : undefined,
                  },
                  {
                    zone: 'RH 4-2-1 Exhaust Manifold vs RHD Steering Shaft',
                    targetTube: 'RHD Intermediate Shaft (z=+220..345)',
                    clearanceMm: 9,
                    status: 'tight',
                    note: 'Pinto exhaust exits on the RH (+Z) driver side directly beside the RHD steering column. Use dedicated Escort RHD 4-2-1 primaries & heatshield.',
                    suggestedSolution: {
                      id: 'fix-pinto-rhd-duratec',
                      label: 'Switch to Reverse-Port Duratec HE (LH Exhaust)',
                      description:
                        'All-alloy Duratec HE moves the 4-2-1 exhaust header to the LH side, giving +36 mm clear around the RHD steering column.',
                      patch: {
                        escortEnginePreset: 'ford-duratec-nc6',
                        escortGearboxOption: 'matched-default',
                      },
                    },
                  },
                  {
                    zone: 'RS2000 Alloy Bellhousing & Type-9 vs Gr.4 Tunnel',
                    targetTube: 'Gr.4 Tunnel & SG2 Sump Guard',
                    clearanceMm: 22,
                    status: 'clear',
                    note: 'RS2000 alloy bellhousing (±156 mm) and Type-9 5-speed fit inside Group 4 tunnel with shifter at x=426 mm; RS2000 rear sump bowl sits cleanly between SG2 (x=1110) and WCXM (x=1400).',
                  },
                ];
              })()
            : options.escortEnginePreset === 'ford-bda-zf'
              ? [
                  {
                    zone: 'BDA 16V Twin-Cam Cover vs Front Strut Brace',
                    targetTube: 'SB1 · Front Strut Brace (x=1400)',
                    clearanceMm: 39,
                    status: 'clear',
                    note: 'BDA twin-cam covers (+525 mm) clear straight SB1 strut brace (+564 mm) with ample room for 48 DCOE linkage & alloy airbox.',
                  },
                  {
                    zone: 'Gr.4 Alloy Bellhousing & ZF S5-18/3 vs Gr.4 Tunnel',
                    targetTube: 'Gr.4 Works Tunnel & Direct Turret',
                    clearanceMm: 20,
                    status: 'clear',
                    note: 'Block sits squarely on WCXM towers (x=1400); Gr.4 alloy bellhousing straddles firewall and finned ZF S5-18/3 5-speed dog-leg turret aligns inside the shifter cutout (x=504).',
                  },
                  {
                    zone: 'Alloy Dry-Sump Pan & LH Exhaust vs WCXM / SG2',
                    targetTube: 'WCXM (x=1400) & SG2 Cradle (x=1110)',
                    clearanceMm: 48,
                    status: 'clear',
                    note: 'Shallow dry-sump pan (+149 mm above floor) maximizes sump guard clearance; LH exhaust keeps RHD steering shaft completely clear.',
                  },
                ]
              : options.escortEnginePreset === 'ford-yb-t5'
                ? [
                    {
                      zone: 'Cosworth YB Bellhousing vs Gr.4 Tunnel Mouth',
                      targetTube: 'Firewall (x=1045) & Gr.4 Bell Tunnel',
                      clearanceMm: activeGearbox === 't5' ? -44 : 14,
                      status: activeGearbox === 't5' ? 'interference' : 'tight',
                      note:
                        activeGearbox === 't5'
                          ? 'Cosworth YB-to-T5 bellhousing (±168 mm, x=985..1155) exceeds standard Gr.4 tunnel cheeks (±124 mm) by ~44 mm/side at the firewall mouth. Requires widened YB bellhousing tunnel or Type-9 bellhousing + QBE60G.'
                          : 'Compact alloy Type-9 bellhousing pattern fits Gr.4 tunnel mouth with mild flange dressing (~14 mm).',
                      suggestedSolution:
                        activeGearbox === 't5'
                          ? {
                              id: 'fix-yb-bell-qbe60g',
                              label: 'Fit Quaife QBE60G 6-Seq (Type-9 Bellhousing)',
                              description:
                                'Pairs the Cosworth YB with a Type-9 pattern bellhousing & Quaife QBE60G 6-speed sequential (500 bhp rated), eliminating the wide T5 bellhousing & tunnel roof clash.',
                              patch: {
                                escortGearboxOption: 'quaife-qbe60g-6seq',
                              },
                            }
                          : undefined,
                    },
                    ...(activeGearbox === 't5'
                      ? [
                          {
                            zone: 'BorgWarner T5 Main Case vs Gr.4 Tunnel Roof',
                            targetTube: 'Gr.4 Tunnel Spine (x=745..985)',
                            clearanceMm: -85,
                            status: 'interference' as const,
                            note: '2WD T5 top cover (+320 mm above floor) exceeds the sloped Group 4 tunnel spine (+235 mm) by ~85 mm; shifter turret (x=435) aligns in cutout. Raise forward tunnel spine or fit Quaife QBE60G 6-Seq.',
                            suggestedSolution: {
                              id: 'fix-yb-t5-qbe60g',
                              label: 'Fit Quaife QBE60G 6-Spd Sequential',
                              description:
                                'Replaces the tall T5 transmission with a Quaife QBE60G 6-speed sequential (375–500 bhp capacity) that drops straight under the standard Gr.4 tunnel spine.',
                              patch: {
                                escortGearboxOption: 'quaife-qbe60g-6seq' as const,
                              },
                            },
                          },
                        ]
                      : []),
                    {
                      zone: 'LH Garrett T3/T34 Turbo & 3" Downpipe vs Bulkhead / Rail',
                      targetTube: 'LH (-380) Chassis Rail & Bulkhead Corner',
                      clearanceMm: 10,
                      status: 'tight',
                      note: '3" turbo downpipe sweeps tightly past the LH bulkhead footwell corner (x=1090) and -349 mm inner rail face; fit Inconel/nimbus heatshielding.',
                      suggestedSolution: {
                        id: 'fix-yb-turbo-millington',
                        label: 'Switch to NA Millington Diamond + QBE60G',
                        description:
                          'Replaces turbocharged downpipe & FMIC packaging with a naturally aspirated 300+ bhp Millington Diamond alloy twin-cam (+48 mm rail & guard clearance).',
                        patch: {
                          escortEnginePreset: 'ford-millington-qbe60g',
                          escortGearboxOption: 'quaife-qbe60g-6seq',
                        },
                      },
                    },
                    {
                      zone: 'YB Red-Top Cam Cover & RH Plenum vs SB1 Strut Brace',
                      targetTube: 'SB1 · Front Strut Brace (x=1400)',
                      clearanceMm: 26,
                      status: 'clear',
                      note: 'YB twin-cam cover (+538 mm) and RH Cosworth inlet plenum clear SB1 strut brace (+564 mm); twin 10" puller fan cowl leaves ~155 mm to timing cover.',
                    },
                    {
                      zone: 'RS500 Front-Mount Intercooler & 63 mm Boost Pipes vs Slam Panel',
                      targetTube: 'Front Grille / Slam Panel & ±380 Chassis Rails',
                      clearanceMm: 12,
                      status: 'tight',
                      note: '540×246×64 mm bar-and-plate FMIC (x=2002) and cast end tanks (±314 mm) tuck cleanly inside ±349 mm front rails ahead of radiator (x=1905); trim inner grille/spotlight brackets for 63 mm cold-side pipe.',
                      suggestedSolution: {
                        id: 'fix-yb-fmic-millington',
                        label: 'Switch to NA Millington Diamond (No FMIC)',
                        description:
                          'Eliminates front-mount intercooler & 63 mm boost pipe grille trimming by switching to the NA Millington Diamond package.',
                        patch: {
                          escortEnginePreset: 'ford-millington-qbe60g',
                          escortGearboxOption: 'quaife-qbe60g-6seq',
                        },
                      },
                    },
                  ]
                : options.escortEnginePreset === 'ford-zetec-t9'
                  ? [
                      {
                        zone: 'Zetec Blacktop Cam Cover & Water Rail vs Firewall / SB1',
                        targetTube: 'Firewall (x=1045) & SB1 Strut Brace',
                        clearanceMm: 34,
                        status: 'clear',
                        note: 'Zetec cam cover (+520 mm) clears SB1 (+564 mm); Retroford rear water rail blanks the stock FWD thermostat port so rear head clears Escort firewall (~113 mm to block).',
                      },
                      {
                        zone: 'RH 4-2-1 Exhaust Manifold vs RHD Steering Shaft',
                        targetTube: 'RHD Intermediate Shaft (z=+220..345)',
                        clearanceMm: 10,
                        status: 'tight',
                        note: 'Zetec exhaust exits RH (+Z) driver side right beside the RHD steering column. Use dedicated Escort Zetec RHD primaries & heatwrap.',
                        suggestedSolution: {
                          id: 'fix-zetec-rhd-duratec',
                          label: 'Switch to Reverse-Port Duratec HE (LH Exhaust)',
                          description:
                            'Duratec HE mirrors the ports so exhaust exits on the LH side, giving +36 mm clear around the RHD steering shaft.',
                          patch: {
                            escortEnginePreset: 'ford-duratec-nc6',
                            escortGearboxOption: 'matched-default',
                          },
                        },
                      },
                      {
                        zone: 'LH Twin Webers/ITBs, Retroford Sump & LH Starter vs WCXM',
                        targetTube: 'WCXM (x=1400) & SG2 Cradle (x=1110)',
                        clearanceMm: 24,
                        status: 'clear',
                        note: 'Shallow-bowl alloy RWD sump sits cleanly behind WCXM and ahead of SG2; LH-mounted starter clears RH exhaust primaries cleanly.',
                      },
                    ]
                  : options.escortEnginePreset === 'ford-st170-t9'
                    ? [
                        {
                          zone: 'ST170 VVT Cam Phaser Head vs SB1 Strut Brace & Firewall',
                          targetTube: 'SB1 Strut Brace & Water Rail',
                          clearanceMm: 22,
                          status: 'clear',
                          note: 'Front VVT cam-phaser & oil solenoid sit neatly under SB1 strut brace (+564 mm); rear water rail avoids bulkhead clash.',
                        },
                        {
                          zone: 'RH Big-Bore 4-2-1 Header vs RHD Steering Shaft',
                          targetTube: 'RHD Intermediate Shaft (z=+224..345)',
                          clearanceMm: 8,
                          status: 'tight',
                          note: 'High-flow ST170 RH 4-2-1 manifold passes tightly (~8 mm) beside the RHD steering shaft; requires custom Escort ST170 primaries & column heatshield.',
                          suggestedSolution: {
                            id: 'fix-st170-rhd-duratec',
                            label: 'Switch to Reverse-Port Duratec HE (LH Exhaust)',
                            description:
                              'Switches to the all-alloy Duratec HE with LH exhaust routing, completely clearing the RHD steering shaft (+36 mm).',
                            patch: {
                              escortEnginePreset: 'ford-duratec-nc6',
                              escortGearboxOption: 'matched-default',
                            },
                          },
                        },
                        {
                          zone: 'LH 45 mm Jenvey ITBs & Shallow RWD Sump vs Bay',
                          targetTube: 'LH Inner Wing & WCXM',
                          clearanceMm: 24,
                          status: 'clear',
                          note: '45 mm Jenvey ITBs on LH (-Z) stay clear of steering and brake master cylinders; shallow RWD sump clears WCXM.',
                        },
                      ]
                    : options.escortEnginePreset === 'ford-duratec-nc6' ||
                        options.escortEnginePreset === 'ford-duratec-20-t9'
                      ? (() => {
                          const duratecSb1ClearMm = Number((sb1BottomZMm - 529).toFixed(1));
                          const duratecSb1Status: 'clear' | 'tight' | 'interference' =
                            duratecSb1ClearMm >= 25 ? 'clear' : duratecSb1ClearMm >= 10 ? 'tight' : 'interference';
                          return [
                            {
                              zone: 'Duratec HE Tall Deck & Cover vs SB1 Strut Brace / Bonnet',
                              targetTube: isOctagonSb1
                                ? 'SB1 · Octagon Clearance Brace (x=1400)'
                                : 'SB1 · Front Strut Brace (x=1400)',
                              clearanceMm: duratecSb1ClearMm,
                              status: duratecSb1Status,
                              note: `All-alloy Duratec HE saves ~20 kg over iron blocks; cam cover (+529 mm) has +${duratecSb1ClearMm.toFixed(0)} mm under ${sb1Label} (+${sb1BottomZMm.toFixed(0)} mm).`,
                              suggestedSolution:
                                duratecSb1Status !== 'clear' && !isOctagonSb1
                                  ? {
                                      id: 'fix-duratec-sb1-octagon',
                                      label: 'Switch to Octagon Strut Brace (+79 mm clearance)',
                                      description:
                                        'Lifts the SB1 brace into a regular octagon (bottom +643.3 mm) for generous clearance above the Duratec cam cover.',
                                      patch: { escortStrutBrace: 'octagon' },
                                    }
                                  : undefined,
                            },
                            {
                              zone: 'LH 4-2-1 Exhaust vs RHD Steering & RH ITBs vs Brake Cylinders',
                              targetTube: 'RHD Steering Shaft & RH Footwell',
                              clearanceMm: 36,
                              status: 'clear',
                              note: 'Reversed Duratec ports exit exhaust on LH (-Z), leaving RHD steering completely free; RH ITBs sit above twin bias cylinders cleanly.',
                            },
                            {
                              zone: 'Side Water Rail & Raceline Shallow Wet Sump vs WCXM',
                              targetTube: 'WCXM (x=1400) & SG2 Cradle (x=1110)',
                              clearanceMm: 30,
                              status: 'clear',
                              note: 'Compact 468 mm chain-driven block clears firewall by 120 mm; shallow wet sump drops rear bowl between SG2 and WCXM.',
                            },
                          ];
                        })()
                      : options.escortEnginePreset === 'ford-millington-qbe60g'
                        ? [
                            {
                              zone: 'Millington All-Alloy Cam Covers & 50 mm Slide ITBs vs SB1',
                              targetTube: 'SB1 · Front Strut Brace (x=1400)',
                              clearanceMm: 32,
                              status: 'clear',
                              note: 'Clean-sheet billet/alloy Gr.4 block drops directly onto WCXM mounts; RH slide-throttle ITBs and tapered trumpets clear straight strut brace.',
                            },
                            {
                              zone: 'LH 4-2-1 Rally Header & Dry-Sump Tray vs WCXM / SG2',
                              targetTube: 'WCXM, SG2 Cradle & RHD Column',
                              clearanceMm: 48,
                              status: 'clear',
                              note: 'Shallow billet dry-sump tray + LH 3-stage scavenge pump maximize sump guard clearance; LH exhaust keeps RHD steering completely unobstructed.',
                            },
                          ]
                        : options.escortEnginePreset === 'ford-ecoboost-10-i3'
                          ? (() => {
                              const eb10Sb1ClearMm = Number((sb1BottomZMm - 531).toFixed(1));
                              const eb10Sb1Status: 'clear' | 'tight' | 'interference' =
                                eb10Sb1ClearMm >= 25 ? 'clear' : eb10Sb1ClearMm >= 10 ? 'tight' : 'interference';
                              return [
                                {
                                  zone: '1.0L EcoBoost I3 Height & Coil Packs vs SB1 Strut Brace',
                                  targetTube: isOctagonSb1
                                    ? 'SB1 · Octagon Clearance Brace (x=1400)'
                                    : 'SB1 · Front Strut Brace (x=1400)',
                                  clearanceMm: eb10Sb1ClearMm,
                                  status: eb10Sb1Status,
                                  note: `Ford 1.0L EcoBoost I3 (999 cc, 71.9×82.0 mm, 86–97 kg dry) sits compactly behind WCXM with 145 mm firewall gap; +${eb10Sb1ClearMm.toFixed(0)} mm under ${sb1Label} (+${sb1BottomZMm.toFixed(0)} mm).`,
                                  suggestedSolution:
                                    eb10Sb1Status !== 'clear' && !isOctagonSb1
                                      ? {
                                          id: 'fix-eb10-sb1-octagon',
                                          label: 'Switch to Octagon Strut Brace (+79 mm clearance)',
                                          description:
                                            'Replaces the straight SB1 bar with the raised regular-octagon brace (+643.3 mm bottom) clearing the 3-cyl cam cover & coil packs.',
                                          patch: { escortStrutBrace: 'octagon' },
                                        }
                                      : undefined,
                                },
                                {
                                  zone: 'Fox I3 Bellhousing Pattern vs RWD Type-9 Gearbox',
                                  targetTube: 'Engine-to-Bellhousing Flange (x=1190)',
                                  clearanceMm: 0,
                                  status: 'tight',
                                  note: 'No mass-market OEM RWD bellhousing exists for the transverse 1.0L Fox 3-cyl pattern (distinct from Zetec-E & Duratec HE). A custom CNC adapter plate / bellhousing is required; Type-9 clears Gr.4 tunnel once adapted.',
                                },
                                {
                                  zone: 'Pre-2018 Wet-Belt LH Turbo & Downpipe vs RHD Steering',
                                  targetTube: 'RHD Steering Shaft & LH Rail',
                                  clearanceMm: 42,
                                  status: 'clear',
                                  note: 'Rotating pre-2018 wet-belt head 90° CCW puts the integrated exhaust port, turbo & 57 mm downpipe on LH (-Z), leaving RHD steering completely free. (Note: 2018+ chain-cam heads reverse turbo to RH +Z.)',
                                },
                              ];
                            })()
                          : options.escortEnginePreset === 'ford-ecoboost-23-i4'
                            ? (() => {
                                const eb23Sb1ClearMm = Number((sb1BottomZMm - 543).toFixed(1));
                                const eb23Sb1Status: 'clear' | 'tight' | 'interference' =
                                  eb23Sb1ClearMm >= 25 ? 'clear' : eb23Sb1ClearMm >= 10 ? 'tight' : 'interference';
                                return [
                                  {
                                    zone: '2.3L EcoBoost RH Twin-Scroll Turbo & Downpipe vs RHD Steering',
                                    targetTube: 'RHD Steering Shaft & Brake Cylinders',
                                    clearanceMm: -18,
                                    status: 'interference',
                                    note: 'Mustang/Ranger longitudinal RWD 2.3L EcoBoost (2,261 cc, 87.5×94.0 mm, ~140–145 kg dry, 643×665×746 mm dressed) places the turbo & 68 mm downpipe on RH (+Z), clashing with the RHD Escort steering shaft. Requires double-U/offset steering shaft or LH conversion.',
                                    suggestedSolution: {
                                      id: 'fix-eb23-switch-eb10',
                                      label: 'Switch to 1.0L EcoBoost I3 (LH Turbo · RHD Clear)',
                                      description:
                                        'Switches to the pre-2018 1.0L EcoBoost I3 whose turbo sits on LH (-Z), completely clearing the RHD steering shaft.',
                                      patch: {
                                        escortEnginePreset: 'ford-ecoboost-10-i3',
                                        escortGearboxOption: 'matched-default',
                                      },
                                    },
                                  },
                                  {
                                    zone: '2.3L EcoBoost Tall Head / GDI Pump vs SB1 Strut Brace',
                                    targetTube: isOctagonSb1
                                      ? 'SB1 · Octagon Clearance Brace (x=1400)'
                                      : 'SB1 · Front Strut Brace (x=1400)',
                                    clearanceMm: eb23Sb1ClearMm,
                                    status: eb23Sb1Status,
                                    note: `Aluminum block + tall DOHC head + top GDI HPFP (~543 mm above floor datum); +${eb23Sb1ClearMm.toFixed(0)} mm under ${sb1Label} (+${sb1BottomZMm.toFixed(0)} mm).`,
                                    suggestedSolution:
                                      eb23Sb1Status !== 'clear' && !isOctagonSb1
                                        ? {
                                            id: 'fix-eb23-sb1-octagon',
                                            label: 'Switch to Octagon Strut Brace (+79 mm clearance)',
                                            description:
                                              'Switches to the raised regular-octagon strut brace (+643.3 mm bottom) for ~100 mm margin above the EcoBoost cam cover and HPFP.',
                                            patch: { escortStrutBrace: 'octagon' },
                                          }
                                        : undefined,
                                  },
                                  {
                                    zone: 'Duratec/MZR Bellhousing Pattern & FMIC Core Package',
                                    targetTube: 'Gr.4 Tunnel Mouth & Front Slam Panel',
                                    clearanceMm: 14,
                                    status: 'tight',
                                    note: 'Shares core Duratec HE / Mazda MZR rear bolt pattern (bolts directly to NC 6-spd vertical kit or Duratec-to-T9 / QuickTime bellhousings); twin-puller radiator + 540×240 mm FMIC fit tight behind front grille.',
                                  },
                                ];
                              })()
                            : options.escortEnginePreset === 'rover-k18-t9'
                              ? (() => {
                                  const k18Sb1ClearMm = Number((sb1BottomZMm - 507).toFixed(1));
                                  const k18Sb1Status: 'clear' | 'tight' | 'interference' =
                                    k18Sb1ClearMm >= 25 ? 'clear' : k18Sb1ClearMm >= 10 ? 'tight' : 'interference';
                                  return [
                                    {
                                      zone: 'Rover K-Series 1.8 Height vs SB1 Strut Brace / Bonnet',
                                      targetTube: 'SB1 · Front Strut Brace (x=1400)',
                                      clearanceMm: k18Sb1ClearMm,
                                      status: k18Sb1Status,
                                      note: 'Ultra-compact all-alloy LM25 block (1,796 cc, 80.0×89.3 mm, 133.1 mm rod, 88 mm bore spacing, ~93–110 kg dry, approx. 550–600×500–530×600 mm dressed) sits low (~507 mm cam cover datum) with 130 mm firewall gap.',
                                    },
                                    {
                                      zone: 'LH 4-2-1 Exhaust vs RHD Steering & RH ITBs vs Brake Cylinders',
                                      targetTube: 'RHD Steering Shaft & RH Footwell',
                                      clearanceMm: 42,
                                      status: 'clear',
                                      note: 'Matches verified UK RHD Caterham 7 orientation: 4-2-1 exhaust exits LH (-Z, nearside) completely clear of the RHD steering shaft; RH (+Z) roller-barrel ITBs clear twin bias cylinders cleanly.',
                                    },
                                    {
                                      zone: 'Caterham K-Series-to-Type-9 Bellhousing & Clutch Release',
                                      targetTube: 'Gr.4 Tunnel Mouth & Type-9 Input Shaft',
                                      clearanceMm: 16,
                                      status: 'tight',
                                      note: 'RWD conversions use a dedicated K-Series-to-Type-9 alloy bellhousing (long input shaft on Caterham). Top-exit clutch arm or hydraulic concentric slave clears tunnel; dry-sump tank-in-bellhousing castings hold ~4.5 L oil and require checking lower tunnel lip.',
                                    },
                                  ];
                                })()
                              : options.escortEnginePreset === 'rover-k19-vhpd-t9'
                                ? (() => {
                                    const k19Sb1ClearMm = Number((sb1BottomZMm - 509).toFixed(1));
                                    const k19Sb1Status: 'clear' | 'tight' | 'interference' =
                                      k19Sb1ClearMm >= 25 ? 'clear' : k19Sb1ClearMm >= 10 ? 'tight' : 'interference';
                                    return [
                                      {
                                        zone: 'Custom K-Series 1.9 VHPD (218 bhp @ 8,000 rpm) vs SB1',
                                        targetTube: 'SB1 · Front Strut Brace (x=1400)',
                                        clearanceMm: k19Sb1ClearMm,
                                        status: k19Sb1Status,
                                        note: '1,909.4 cc (82.5 × 89.3 mm Scholar EVO 4), 218 bhp (162.6 kW) @ 8,000 rpm — 114.2 bhp/L, 143.1 lb-ft / 194.0 N·m peak-power torque, 23.81 m/s mean piston speed. Same outer block envelope as K-Series 1.8 (~130 mm firewall gap, ~509 mm cam cover datum with vernier gears).',
                                      },
                                      {
                                        zone: 'RH Twin Jenvey 45 mm DTH & LH 4-2-1 2.5" Exhaust',
                                        targetTube: 'RHD Steering Shaft & RH Footwell',
                                        clearanceMm: 42,
                                        status: 'clear',
                                        note: 'VHPD head (31.5 mm inlet / 27.0 mm exhaust valves) with paired Jenvey DBRVK-45 DTH ITBs on RH (+Z) clears twin bias cylinders; 63.5 mm (2.5") 4-2-1 exhaust exits LH (-Z, nearside) completely clear of the RHD steering shaft.',
                                      },
                                      {
                                        zone: 'Dry-Sump Bellhousing & 8,000 rpm Gearbox Rating',
                                        targetTube: 'Gr.4 Tunnel Mouth & Type-9 Input Shaft',
                                        clearanceMm: 16,
                                        status: 'tight',
                                        note: 'Caterham tank-in-bellhousing dry-sump casting (~4.5 L oil) + top-exit clutch arm sits snug inside Gr.4 tunnel mouth. At 218 bhp / 8,000 rpm, BGH HD Close-Ratio Type-9 or Quaife QBE60G 6-Spd Sequential is recommended over a stock iron Type-9.',
                                        suggestedSolution: {
                                          id: 'fix-k19-qbe60g',
                                          label: 'Upgrade Gearbox to Quaife QBE60G 6-Spd Seq',
                                          description:
                                            'Pairs the 218 bhp @ 8,000 rpm VHPD 1.9 build with a 375–500 bhp rated dog sequential on the Ford Type-9 pattern.',
                                          patch: {
                                            escortGearboxOption: 'quaife-qbe60g-6seq',
                                          },
                                        },
                                      },
                                    ];
                                  })()
                                : options.escortEnginePreset === 'vag-18t-t5'
                                  ? (() => {
                                      const vag18Sb1ClearMm = Number((sb1BottomZMm - 525).toFixed(1));
                                      const vag18Sb1Status: 'clear' | 'tight' | 'interference' =
                                        vag18Sb1ClearMm >= 25 ? 'clear' : vag18Sb1ClearMm >= 10 ? 'tight' : 'interference';
                                      return [
                                        {
                                          zone: 'VAG 1.8T 20V RH Turbo & 2.5" Downpipe vs RHD Steering',
                                          targetTube: 'RHD Steering Shaft & Brake Cylinders',
                                          clearanceMm: -16,
                                          status: 'interference',
                                          note: 'Estimated outer mockup (verified 88.0 mm bore pitch, 220.0 mm deck, 1,781 cc, ~145–150 kg dressed). Longitudinal orientation puts K03/K04 turbo & downpipe on RH (+Z), clashing with the RHD Escort steering shaft. Requires tight tubular manifold, heat shielding, and double-UJ offset steering shaft.',
                                        },
                                        {
                                          zone: '1.8T 20V Cam Cover vs SB1 Strut Brace',
                                          targetTube: isOctagonSb1
                                            ? 'SB1 · Octagon Clearance Brace (x=1400)'
                                            : 'SB1 · Front Strut Brace (x=1400)',
                                          clearanceMm: vag18Sb1ClearMm,
                                          status: vag18Sb1Status,
                                          note: `Cast-iron 058/06A block + 20V head/coils (~525 mm est. datum); +${vag18Sb1ClearMm.toFixed(0)} mm under ${sb1Label} (+${sb1BottomZMm.toFixed(0)} mm).`,
                                          suggestedSolution:
                                            vag18Sb1Status !== 'clear' && !isOctagonSb1
                                              ? {
                                                  id: 'fix-vag18-sb1-octagon',
                                                  label: 'Switch to Octagon Strut Brace (+79 mm clearance)',
                                                  description:
                                                    'Lifts SB1 into a regular octagon (+643.3 mm bottom) for clear margin above the 20V cam cover and coils.',
                                                  patch: { escortStrutBrace: 'octagon' },
                                                }
                                              : undefined,
                                        },
                                        {
                                          zone: 'RWD Motorsport 190 mm T5 Bellhousing & Tunnel Roof',
                                          targetTube: 'Gr.4 Tunnel Spine (+235 mm) & A4 Sump Pattern',
                                          clearanceMm: -85,
                                          status: 'interference',
                                          note: 'Uses verified RWD Motorsport VAG 1.8T-to-T5 bellhousing (190 mm / 7.48 in, 0° upright, Audi A4 longitudinal starter/spigot, lower bolts match A4 sump). T5 top shift cover (+320 mm) clashes with standard Gr.4 tunnel (+235 mm) — raise tunnel +95 mm (factory T5 rated ~265–300 lb-ft).',
                                        },
                                      ];
                                    })()
                                  : options.escortEnginePreset === 'vag-20t-ea888-t5'
                                    ? (() => {
                                        const vag20Sb1ClearMm = Number((sb1BottomZMm - 541).toFixed(1));
                                        const vag20Sb1Status: 'clear' | 'tight' | 'interference' =
                                          vag20Sb1ClearMm >= 25 ? 'clear' : vag20Sb1ClearMm >= 10 ? 'tight' : 'interference';
                                        return [
                                          {
                                            zone: 'VAG 2.0T EA888 RH Turbo & 2.75" Downpipe vs RHD Steering',
                                            targetTube: 'RHD Steering Shaft & Brake Cylinders',
                                            clearanceMm: -18,
                                            status: 'interference',
                                            note: 'Estimated outer mockup (verified 88.0 mm bore pitch, 220.0 mm deck, 1,984 cc, ~132–148 kg dressed). Longitudinal orientation puts K03/IHI turbo & 68 mm downpipe on RH (+Z), clashing with the RHD Escort steering shaft. Requires tight tubular manifold, heatshielding, and offset UJ steering shaft.',
                                          },
                                          {
                                            zone: 'EA888 Tall Head & GDI HPFP vs SB1 Strut Brace',
                                            targetTube: isOctagonSb1
                                              ? 'SB1 · Octagon Clearance Brace (x=1400)'
                                              : 'SB1 · Front Strut Brace (x=1400)',
                                            clearanceMm: vag20Sb1ClearMm,
                                            status: vag20Sb1Status,
                                            note: `Closed-deck iron block + 16V head + top HPFP (~541 mm est. datum); +${vag20Sb1ClearMm.toFixed(0)} mm under ${sb1Label} (+${sb1BottomZMm.toFixed(0)} mm).`,
                                            suggestedSolution:
                                              vag20Sb1Status !== 'clear' && !isOctagonSb1
                                                ? {
                                                    id: 'fix-vag20-sb1-octagon',
                                                    label: 'Switch to Octagon Strut Brace (+79 mm clearance)',
                                                    description:
                                                      'Lifts SB1 into a regular octagon (+643.3 mm bottom) for clear margin above the EA888 cam cover and GDI pump.',
                                                    patch: { escortStrutBrace: 'octagon' },
                                                  }
                                                : undefined,
                                          },
                                          {
                                            zone: 'EA888 Custom T5 Bellhousing, Raised Tunnel & Torque',
                                            targetTube: 'Gr.4 Tunnel Spine (+235 mm) & Rear Bolt Pattern',
                                            clearanceMm: -85,
                                            status: 'interference',
                                            note: 'EA888 bolt pattern differs from classic 1.8T — requires custom adapter/bellhousing verification (190 mm nominal depth modeled). T5 top cover clashes with standard Gr.4 tunnel (+95 mm raise needed). Stock T5 rated ~265–300 lb-ft; tuned Stage 2+ EA888 (320+ lb-ft) needs an upgraded gearset or beefier box.',
                                          },
                                        ];
                                      })()
                                    : [
                            {
                              zone: 'C20XE Rear Cam Distributor vs Escort Bulkhead',
                              targetTube: 'Firewall Bulkhead (x=1045..1095)',
                              clearanceMm: -38,
                              status: 'interference',
                              note: 'Stock Vauxhall C20XE rear-mounted distributor & cap protrude ~95 mm aft from head (x=1145 -> x=1050) straight into Escort firewall/heater bowl (-38 mm clash). Convert to crank-triggered coilpack or fit rear-clearance Ford Duratec / Zetec.',
                              suggestedSolution: {
                                id: 'fix-c20xe-duratec',
                                label: 'Switch to Coilpack Duratec HE (Clear Firewall)',
                                description:
                                  'Replaces the rear-distributor C20XE with a distributor-less Ford Duratec HE (+120 mm firewall clearance, 0 shell cutting).',
                                patch: {
                                  escortEnginePreset: 'ford-duratec-nc6',
                                  escortGearboxOption: 'matched-default',
                                },
                              },
                            },
                            {
                              zone: '7° Upright C20XE Bellhousing vs Gr.4 Tunnel Mouth',
                              targetTube: 'Gr.4 Tunnel Mouth & Type-9 Case',
                              clearanceMm: -34,
                              status: 'interference',
                              note: 'SBD/Yukspeed 7° upright C20XE-to-Ford bellhousing (±158 mm) is tight/foul on lower Gr.4 tunnel cheeks (±124 mm); massage tunnel mouth lip ~25–35 mm/side. Type-9 5-speed clears tunnel.',
                              suggestedSolution: {
                                id: 'fix-c20xe-bell-zetec',
                                label: 'Switch to Ford Zetec + Type-9 (Clean Tunnel Fit)',
                                description:
                                  'Uses a compact Zetec-to-Type-9 alloy bellhousing that fits standard Gr.4 tunnel cheeks without panel beating.',
                                patch: {
                                  escortEnginePreset: 'ford-zetec-t9',
                                  escortGearboxOption: 'matched-default',
                                },
                              },
                            },
                            {
                              zone: 'RH Twin 45s / Jenveys vs RHD Steering & LH 4-2-1 Exhaust',
                              targetTube: 'RHD Column & WCXM Front Bowl',
                              clearanceMm: 16,
                              status: 'tight',
                              note: 'C20XE exhaust exits LH (-Z) completely clear of RHD steering shaft; RH carbs/throttle bodies sit ~16 mm above RHD column, Baffled RWD sump clears WCXM, and alloy rad + 12" puller fan cowl fit cleanly up front.',
                              suggestedSolution: {
                                id: 'fix-c20xe-itb-duratec',
                                label: 'Switch to Duratec HE (+36 mm RHD Reserve)',
                                description:
                                  'Provides clean LH exhaust & high-clearance RH ITBs/bias layout with +36 mm RHD column reserve.',
                                patch: {
                                  escortEnginePreset: 'ford-duratec-nc6',
                                  escortGearboxOption: 'matched-default',
                                },
                              },
                            },
                          ];

    for (const pz of presetZones) {
      zones.push({
        ...pz,
        clearanceIn: Number((pz.clearanceMm / 25.4).toFixed(2)),
      });
    }

    // Dynamic selected gearbox tunnel audit (especially for selectable MX-5 NC 6-Spd, Quaife QBE60G 6-Seq, T5)
    if (activeGearbox === 'quaife-qbe60g') {
      zones.push({
        zone: 'Quaife QBE60G 6-Spd Sequential vs Gr.4 Tunnel',
        targetTube: 'Gr.4 Tunnel Spine & Shifter Cutout',
        clearanceMm: 18,
        clearanceIn: Number((18 / 25.4).toFixed(2)),
        status: 'clear',
        note: 'Quaife QBE60G (80 mm shaft centers, Type-9 pattern) clears a standard Mk1/Mk2 Gr.4 tunnel cleanly without spine cutting; sequential lever lands inside shifter cutout.',
      });
    } else if (activeGearbox === 'mx5-nc6') {
      zones.push({
        zone: 'Mazda MX-5 NC 6-Spd & Vertical Adapter vs Gr.4 Tunnel',
        targetTube: 'Gr.4 Tunnel Cheeks & Extension Frame',
        clearanceMm: 8,
        clearanceIn: Number((8 / 25.4).toFixed(2)),
        status: 'tight',
        note: '30 mm CNC vertical adapter & ribbed MX-5 NC (AZ6) 6-speed case (±104 mm radius) are snug inside a standard Gr.4 tunnel; wide/automatic tunnel or QBE60G / BGH Type-9 gives extra clearance.',
        suggestedSolution: {
          id: 'fix-mx5-qbe60g',
          label: 'Fit Quaife QBE60G 6-Spd Sequential',
          description:
            'Keeps 6 speeds while slimming the main case to 80 mm shaft centers for +18 mm Gr.4 tunnel clearance.',
          patch: {
            escortGearboxOption: 'quaife-qbe60g-6seq',
          },
        },
      });
    } else if (
      activeGearbox === 't5' &&
      options.escortEnginePreset !== 'ford-yb-t5' &&
      options.escortEnginePreset !== 'vag-18t-t5' &&
      options.escortEnginePreset !== 'vag-20t-ea888-t5' &&
      options.escortEnginePreset !== 'gm-ls-60-t5'
    ) {
      zones.push({
        zone: 'Selected T5 5-Spd Case vs Gr.4 Tunnel Roof',
        targetTube: 'Gr.4 Tunnel Spine',
        clearanceMm: -85,
        clearanceIn: Number((-85 / 25.4).toFixed(2)),
        status: 'interference',
        note: 'Overridden BorgWarner/Tremec T5 top shift cover (+320 mm above floor) clashes with sloped Gr.4 tunnel spine (+235 mm). Raise forward tunnel +95 mm or pick QBE60G / BGH Type-9.',
        suggestedSolution: {
          id: 'fix-override-t5-qbe60g',
          label: 'Fit Quaife QBE60G 6-Spd Sequential',
          description:
            'Swaps the tall T5 override for a high-strength Quaife QBE60G 6-speed sequential that fits a standard Gr.4 tunnel.',
          patch: {
            escortGearboxOption: 'quaife-qbe60g-6seq',
          },
        },
      });
    } else if (activeGearbox === 'bgh-type9') {
      zones.push({
        zone: 'BGH Heavy-Duty Type-9 5-Spd vs Gr.4 Tunnel',
        targetTube: 'Gr.4 Tunnel & Alloy Top Cover',
        clearanceMm: 20,
        clearanceIn: Number((20 / 25.4).toFixed(2)),
        status: 'clear',
        note: 'BGH E6/E7/E8 HD Type-9 retains standard Ford Type-9 tunnel clearance with large-roller laygear, lubrication mods, and 260–280 bhp / 220–250 lb-ft HD ratings (E8 adds HD 3rd/4th synchros).',
      });
    }
  }

  const minClearanceMm = Math.min(...zones.map((z) => z.clearanceMm));
  const minClearanceIn = Number((minClearanceMm / 25.4).toFixed(2));
  const overallStatus = zones.some((z) => z.status === 'interference')
    ? 'interference'
    : zones.some((z) => z.status === 'tight')
      ? 'tight'
      : 'clear';

  return {
    vehicleModel: model,
    vehicleName: opt.name,
    overallStatus,
    minClearanceMm,
    minClearanceIn,
    zones,
  };
}
