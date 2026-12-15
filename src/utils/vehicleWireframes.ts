import * as THREE from 'three';
import {
  CageDimensions,
  CageTemplateId,
  ComputedCageMember,
  EscortBrakeSystemType,
  EscortDrivelineAngleType,
  EscortEnginePreset,
  EscortExhaustMufflerType,
  EscortExhaustPlacementType,
  EscortExhaustRouteType,
  EscortGearboxType,
  EscortPedalBoxType,
  EscortPropshaftSpecType,
  EscortRearLinkageType,
  EscortRearSpringType,
  SuggestedSolutionAction,
  UnitSystem,
} from '../types/engineering';
import { resolveEscortGearboxType } from './escortEngineMockups3d';
import { calculateEscortPropshaftAnalysis } from './escortPropshaft3d';

export type VehicleWireframeModel =
  | 'escort-mk1'
  | 'escort-mk2'
  | 'peugeot-205'
  | 'miata-na-nb'
  | 'haynes-locost';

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

export interface VehicleStudioMaterials {
  paint: THREE.Material;
  glass: THREE.Material;
  trim: THREE.Material;
  chrome: THREE.Material;
  headlight: THREE.Material;
  taillight: THREE.Material;
  indicator: THREE.Material;
  stripe?: THREE.Material;
  tire: THREE.Material;
  wheelAlloy: THREE.Material;
  rimLip: THREE.Material;
  discSteel: THREE.Material;
  caliper: THREE.Material;
  shutLine?: THREE.LineBasicMaterial;
  showRacingStripe?: boolean;
  showShutLines?: boolean;
  escortGr4Kit?: boolean; // true = Works Group 4 tarmac arches + 4 Cibies + deep air dam; false = clean RS1800 factory rolled arches & quarter bumpers
  isBareShell?: boolean;
  castShadow?: boolean;
}

export interface VehicleWireframeStyle {
  wireColor?: number; // default cyan 0x38bdf8
  ghostPanelOpacity?: number; // 0 for pure wireframe, 0.08..0.15 for translucent panels
  showWheels?: boolean;
  templateId?: CageTemplateId;
  studioMaterials?: VehicleStudioMaterials;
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

/** Build a smooth, indexed BufferGeometry from a grid of 3D points (rows = stations, cols = profile) */
function buildIndexedGridGeo(
  grid: THREE.Vector3[][],
  flipWinding = false
): THREE.BufferGeometry {
  const rows = grid.length;
  const cols = rows > 0 ? grid[0].length : 0;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let r = 0; r < rows; r++) {
    const v = rows > 1 ? r / (rows - 1) : 0;
    for (let c = 0; c < cols; c++) {
      const p = grid[r][c];
      positions.push(p.x, p.y, p.z);
      uvs.push(cols > 1 ? c / (cols - 1) : 0, v);
    }
  }

  for (let r = 0; r < rows - 1; r++) {
    for (let c = 0; c < cols - 1; c++) {
      const a = r * cols + c;
      const b = (r + 1) * cols + c;
      const d = (r + 1) * cols + (c + 1);
      const e = r * cols + (c + 1);
      if (flipWinding) {
        indices.push(a, d, b, a, e, d);
      } else {
        indices.push(a, b, d, a, d, e);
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

/** Build a detailed solid 3D motorsport wheel (Minilite / Compomotive 8-spoke + vented disc + 4-pot caliper) */
function addSolidMotorsportWheel(
  parent: THREE.Group,
  geometries: THREE.BufferGeometry[],
  center: THREE.Vector3,
  tireRadius: number,
  rimRadius: number,
  tireWidth: number,
  sideSign: number, // +1 = driver (-Z), -1 = passenger (+Z)
  isFront: boolean,
  mats: VehicleStudioMaterials
) {
  const wg = new THREE.Group();
  wg.position.copy(center);
  // Outer wheel face points toward -Z when sideSign === +1, +Z when sideSign === -1
  const outZ = -sideSign;
  const cast = mats.castShadow ?? true;

  // 1) Sculpted tire carcass + dual rounded sidewall shoulders (oriented along Z axle)
  const treadGeo = new THREE.CylinderGeometry(tireRadius, tireRadius, tireWidth * 0.78, 36);
  treadGeo.rotateX(Math.PI / 2);
  geometries.push(treadGeo);
  const tread = new THREE.Mesh(treadGeo, mats.tire);
  tread.castShadow = cast;
  tread.receiveShadow = true;
  wg.add(tread);

  const sidewallTubeR = Math.max(12, (tireRadius - rimRadius) * 0.52);
  const sidewallMajorR = rimRadius + sidewallTubeR * 0.96;
  for (const sz of [-1, 1]) {
    const shGeo = new THREE.TorusGeometry(sidewallMajorR, sidewallTubeR * 0.95, 14, 36);
    geometries.push(shGeo);
    const sh = new THREE.Mesh(shGeo, mats.tire);
    sh.position.z = sz * (tireWidth * 0.31);
    sh.scale.set(1, 1, 0.54);
    sh.castShadow = cast;
    wg.add(sh);
  }

  // 2) Polished deep-dish outer rim lip & barrel
  const lipGeo = new THREE.TorusGeometry(rimRadius, 12, 12, 36);
  geometries.push(lipGeo);
  const lip = new THREE.Mesh(lipGeo, mats.rimLip);
  lip.position.z = outZ * (tireWidth * 0.42);
  wg.add(lip);

  const barrelGeo = new THREE.CylinderGeometry(rimRadius * 0.96, rimRadius * 0.96, tireWidth * 0.84, 32, 1, true);
  barrelGeo.rotateX(Math.PI / 2);
  geometries.push(barrelGeo);
  const barrel = new THREE.Mesh(barrelGeo, mats.wheelAlloy);
  wg.add(barrel);

  // 3) 8 sculpted Minilite / Compomotive spokes
  const spokeCount = 8;
  const spokeLen = rimRadius * 0.86;
  for (let s = 0; s < spokeCount; s++) {
    const ang = (s / spokeCount) * Math.PI * 2;
    const spGeo = new THREE.BoxGeometry(24, spokeLen, 18);
    geometries.push(spGeo);
    const sp = new THREE.Mesh(spGeo, mats.wheelAlloy);
    sp.position.set(
      Math.cos(ang) * spokeLen * 0.46,
      Math.sin(ang) * spokeLen * 0.46,
      outZ * (tireWidth * 0.2)
    );
    sp.rotation.z = ang - Math.PI / 2;
    wg.add(sp);
  }

  // 4) Center boss + 4 motorsport lug nuts
  const hubGeo = new THREE.CylinderGeometry(rimRadius * 0.3, rimRadius * 0.33, 34, 20);
  hubGeo.rotateX(Math.PI / 2);
  geometries.push(hubGeo);
  const hub = new THREE.Mesh(hubGeo, mats.wheelAlloy);
  hub.position.z = outZ * (tireWidth * 0.22);
  wg.add(hub);

  const lugR = rimRadius * 0.2;
  for (let l = 0; l < 4; l++) {
    const la = (l / 4) * Math.PI * 2 + Math.PI / 4;
    const lugGeo = new THREE.CylinderGeometry(6.5, 6.5, 16, 6);
    lugGeo.rotateX(Math.PI / 2);
    geometries.push(lugGeo);
    const lug = new THREE.Mesh(lugGeo, mats.chrome);
    lug.position.set(Math.cos(la) * lugR, Math.sin(la) * lugR, outZ * (tireWidth * 0.3));
    wg.add(lug);
  }

  // 5) Vented Steel Brake Disc Rotor + Painted 4-Pot Radial Caliper
  const discR = rimRadius * (isFront ? 0.8 : 0.72);
  const discGeo = new THREE.CylinderGeometry(discR, discR, 22, 32);
  discGeo.rotateX(Math.PI / 2);
  geometries.push(discGeo);
  const disc = new THREE.Mesh(discGeo, mats.discSteel);
  disc.position.z = outZ * (tireWidth * 0.02);
  wg.add(disc);

  const calGeo = new THREE.BoxGeometry(discR * 0.42, discR * 0.62, 52);
  geometries.push(calGeo);
  const cal = new THREE.Mesh(calGeo, mats.caliper);
  cal.position.set((isFront ? -1 : 1) * discR * 0.72, discR * 0.24, outZ * (tireWidth * 0.02));
  wg.add(cal);

  parent.add(wg);
}

/** Build a solid 3D round headlamp or Cibie rally spotlight facing +X */
function addSolidLampPod(
  parent: THREE.Group,
  geometries: THREE.BufferGeometry[],
  center: THREE.Vector3,
  radius: number,
  depth: number,
  mats: VehicleStudioMaterials,
  isSpotlight = false
) {
  const halfD = depth * 0.5;
  const bodyGeo = new THREE.CylinderGeometry(radius * 1.02, radius * (isSpotlight ? 0.78 : 0.96), depth, 24);
  bodyGeo.rotateZ(-Math.PI / 2);
  geometries.push(bodyGeo);
  const body = new THREE.Mesh(bodyGeo, isSpotlight ? mats.trim : mats.chrome);
  body.position.copy(center);
  parent.add(body);

  const bezelGeo = new THREE.TorusGeometry(radius, Math.max(5, radius * 0.11), 10, 24);
  bezelGeo.rotateY(Math.PI / 2);
  geometries.push(bezelGeo);
  const bezel = new THREE.Mesh(bezelGeo, mats.chrome);
  bezel.position.set(center.x + halfD, center.y, center.z);
  parent.add(bezel);

  const lensGeo = new THREE.CircleGeometry(radius * 0.94, 24);
  lensGeo.rotateY(Math.PI / 2);
  geometries.push(lensGeo);
  const lens = new THREE.Mesh(lensGeo, mats.headlight);
  lens.position.set(center.x + halfD + 1.5, center.y, center.z);
  parent.add(lens);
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

  const studio = style.studioMaterials;
  const isStudio = Boolean(studio);
  const isStudioSolidBody = Boolean(studio && !studio.isBareShell);
  const wireColor = style.wireColor ?? 0x38bdf8;
  const panelOpacity = isStudio ? 0 : (style.ghostPanelOpacity ?? 0.08);
  const showWheels = style.showWheels ?? true;

  const wireMat =
    studio?.shutLine ??
    new THREE.LineBasicMaterial({
      color: wireColor,
      transparent: true,
      opacity: 0.88,
      depthWrite: false,
    });
  const ghostMat = new THREE.MeshBasicMaterial({
    color: wireColor,
    transparent: true,
    opacity: panelOpacity,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  if (!studio?.shutLine) materials.push(wireMat);
  materials.push(ghostMat);

  const H = dims.height * unitScale;
  const RW2 = dims.roofWidth * 0.5 * unitScale;
  const L = dims.cabinLength * unitScale;
  const RL = dims.rearLength * unitScale;
  const FL = dims.frontLength * unitScale;
  const W2 = dims.width * 0.5 * unitScale;

  const lineSegments: Array<[THREE.Vector3, THREE.Vector3]> = [];
  const quadSurfaces: Array<[THREE.Vector3, THREE.Vector3, THREE.Vector3, THREE.Vector3]> = [];
  type StudioBucket = 'paint' | 'glass' | 'trim' | 'chrome' | 'headlight' | 'taillight' | 'indicator' | 'stripe';
  const studioQuads: Record<StudioBucket, Array<[THREE.Vector3, THREE.Vector3, THREE.Vector3, THREE.Vector3]>> = {
    paint: [],
    glass: [],
    trim: [],
    chrome: [],
    headlight: [],
    taillight: [],
    indicator: [],
    stripe: [],
  };

  const addStudioQuad = (
    bucket: StudioBucket,
    p0: THREE.Vector3,
    p1: THREE.Vector3,
    p2: THREE.Vector3,
    p3: THREE.Vector3
  ) => {
    if (isStudioSolidBody) {
      studioQuads[bucket].push([p0, p1, p2, p3]);
    }
  };

  const addQuad = (
    p0: THREE.Vector3,
    p1: THREE.Vector3,
    p2: THREE.Vector3,
    p3: THREE.Vector3,
    addWire = true,
    studioBucket: StudioBucket = 'paint'
  ) => {
    if (addWire) {
      lineSegments.push([p0, p1], [p1, p2], [p2, p3], [p3, p0]);
    }
    if (panelOpacity > 0.005) {
      quadSurfaces.push([p0, p1, p2, p3]);
    }
    if (isStudioSolidBody) {
      studioQuads[studioBucket].push([p0, p1, p2, p3]);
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

  const emitSmoothMirroredLoftMesh = (
    stations: Pt3[][],
    startIdx: number,
    endIdx: number,
    mat: THREE.Material,
    renderOrder = 0
  ) => {
    if (!isStudioSolidBody || endIdx <= startIdx) return;
    const slice = stations.slice(startIdx, endIdx + 1);
    if (slice.length < 2) return;
    const cast = studio?.castShadow ?? true;
    for (const sign of [1, -1]) {
      const grid = slice.map((st) =>
        st.map((pt) => toScene(pt.x, pt.z, sign * pt.y))
      );
      const geo = buildIndexedGridGeo(grid, sign === -1);
      geometries.push(geo);
      const mesh = new THREE.Mesh(geo, mat);
      mesh.castShadow = cast && renderOrder === 0;
      mesh.receiveShadow = true;
      if (renderOrder > 0) mesh.renderOrder = renderOrder;
      group.add(mesh);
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
      glassStationRanges?: Array<[number, number]>;
      studioBucket?: StudioBucket;
      addRacingStripes?: boolean;
    } = {}
  ) => {
    const nStations = stations.length;
    if (nStations < 2) return;
    const nProfile = stations[0].length;
    const drawLong = new Set(options.drawLongitudinalIndices ?? [0, nProfile - 1]);
    const drawStat = new Set(options.drawStationIndices ?? []);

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
          for (let j = 0; j < nProfile; j++) {
            if (drawLong.has(j)) {
              lineSegments.push([
                toScene(st[j].x, st[j].z, sign * st[j].y),
                toScene(stNext[j].x, stNext[j].z, sign * stNext[j].y),
              ]);
            }
            if (j < nProfile - 1 && panelOpacity > 0.005) {
              quadSurfaces.push([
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

    // In Concept Photo Studio mode, emit smooth indexed meshes split cleanly by paint vs glass ranges
    if (isStudioSolidBody && studio) {
      const glassRanges = options.glassStationRanges ?? [];
      const baseMat =
        options.studioBucket === 'trim'
          ? studio.trim
          : options.studioBucket === 'glass'
            ? studio.glass
            : studio.paint;

      if (glassRanges.length === 0) {
        emitSmoothMirroredLoftMesh(stations, 0, nStations - 1, baseMat);
      } else {
        const isGlassSpan = (idx: number) =>
          glassRanges.some(([s, e]) => idx >= s && idx < e);
        let runStart = 0;
        let runGlass = isGlassSpan(0);
        for (let i = 1; i < nStations; i++) {
          const nextGlass = i < nStations - 1 ? isGlassSpan(i) : !runGlass;
          if (i === nStations - 1 || nextGlass !== runGlass) {
            emitSmoothMirroredLoftMesh(
              stations,
              runStart,
              i,
              runGlass ? studio.glass : baseMat,
              runGlass ? 4 : 0
            );
            // Optional twin Works racing stripes on painted upper body spans (bonnet, roof, boot)
            if (
              !runGlass &&
              options.addRacingStripes &&
              studio.showRacingStripe &&
              studio.stripe
            ) {
              const stripeSlice: Pt3[][] = [];
              for (let k = runStart; k <= i; k++) {
                const st = stations[k];
                const sampleAtY = (targetY: number): Pt3 => {
                  for (let p = 0; p < st.length - 1; p++) {
                    if (targetY >= st[p].y && targetY <= st[p + 1].y) {
                      const f =
                        (targetY - st[p].y) / Math.max(0.001, st[p + 1].y - st[p].y);
                      return {
                        x: st[p].x + (st[p + 1].x - st[p].x) * f,
                        z: st[p].z + (st[p + 1].z - st[p].z) * f + 3.0,
                        y: targetY,
                      };
                    }
                  }
                  const last = st[st.length - 1];
                  return { x: last.x, z: last.z + 3.0, y: Math.min(targetY, last.y) };
                };
                stripeSlice.push([sampleAtY(68), sampleAtY(172)]);
              }
              emitSmoothMirroredLoftMesh(stripeSlice, 0, stripeSlice.length - 1, studio.stripe, 1);
            }
            runStart = i;
            runGlass = nextGlass;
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
    steps = 28
  ) => {
    const effSteps = isStudioSolidBody ? Math.max(steps, 28) : steps;
    const startAng = -0.14; // slightly below axle height at front
    const endAng = Math.PI + 0.14; // slightly below axle height at rear
    const archMat =
      isStudioSolidBody && studio
        ? styleMode === 'pts-lip'
          ? studio.trim
          : studio.paint
        : null;

    for (const sign of [1, -1]) {
      const bodyPts: Pt3[] = [];
      const outerPts: Pt3[] = [];
      const lipReturnPts: Pt3[] = [];
      for (let i = 0; i <= effSteps; i++) {
        const t = i / effSteps;
        const a = startAng + (endAng - startAng) * t;
        const cosA = Math.cos(a);
        const sinA = Math.sin(a);

        const lipR = cutRadius;
        const ox = axX + cosA * lipR;
        const oz = Math.max(48, axZ + sinA * lipR);

        let oy = bodyY;
        let bx = ox;
        let bz = oz;

        if (styleMode === 'bubble') {
          const bodyR = cutRadius + 74;
          bx = axX + cosA * bodyR;
          bz = Math.max(55, axZ + sinA * bodyR);
          oy = bodyY + (flareY - bodyY) * Math.sin(t * Math.PI);
        } else if (styleMode === 'gr4-box') {
          const bodyR = cutRadius + 68;
          bx = axX + cosA * bodyR;
          bz = Math.max(50, axZ + sinA * bodyR);
          const roundProfile = Math.sin(t * Math.PI);
          oy = bodyY + (flareY - bodyY) * Math.pow(roundProfile, 0.82);
        } else if (styleMode === 'pts-lip') {
          const bodyR = cutRadius + 52;
          bx = axX + cosA * bodyR;
          bz = Math.max(68, axZ + sinA * bodyR);
          oy = bodyY + (flareY - bodyY) * Math.pow(Math.sin(t * Math.PI), 0.75);
        } else {
          const bodyR = cutRadius + 44;
          bx = axX + cosA * bodyR;
          bz = Math.max(80, axZ + sinA * bodyR);
          oy = bodyY + (flareY - bodyY) * Math.sin(t * Math.PI);
        }

        bodyPts.push({ x: bx, z: bz, y: sign * bodyY });
        outerPts.push({ x: ox, z: oz, y: sign * oy });
        lipReturnPts.push({
          x: axX + cosA * (lipR - 14),
          z: Math.max(48, axZ + sinA * (lipR - 14)),
          y: sign * (oy - 22),
        });
      }

      addCurve(bodyPts);
      addCurve(outerPts);
      for (let i = 0; i < effSteps; i++) {
        if (i % 3 === 0 || i === effSteps - 1) {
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

      // Smooth indexed arch flare surface + inner rolled wheel-lip return for studio solidity
      if (archMat) {
        const grid: THREE.Vector3[][] = [];
        for (let i = 0; i <= effSteps; i++) {
          const midX = (bodyPts[i].x + outerPts[i].x) * 0.5;
          const midZ = (bodyPts[i].z + outerPts[i].z) * 0.5 + (styleMode === 'bubble' ? 14 : 8);
          const midY = (bodyPts[i].y + outerPts[i].y) * 0.5 + sign * 8;
          grid.push([
            toScene(bodyPts[i].x, bodyPts[i].z, bodyPts[i].y),
            toScene(midX, midZ, midY),
            toScene(outerPts[i].x, outerPts[i].z, outerPts[i].y),
            toScene(lipReturnPts[i].x, lipReturnPts[i].z, lipReturnPts[i].y),
          ]);
        }
        const archGeo = buildIndexedGridGeo(grid, sign === -1);
        geometries.push(archGeo);
        const archMesh = new THREE.Mesh(archGeo, archMat);
        archMesh.castShadow = studio?.castShadow ?? true;
        archMesh.receiveShadow = true;
        group.add(archMesh);

        // Dark recessed inner wheelhouse liner drum so there is never empty daylight behind the tires
        if (studio) {
          const wellGrid: THREE.Vector3[][] = [];
          const innerY = Math.max(260, bodyY - 270);
          for (let i = 0; i <= effSteps; i++) {
            const p = lipReturnPts[i];
            wellGrid.push([
              toScene(p.x, p.z, p.y),
              toScene(p.x, p.z, sign * innerY),
              toScene(axX, Math.max(48, axZ - 35), sign * innerY),
            ]);
          }
          const wellGeo = buildIndexedGridGeo(wellGrid, sign === -1);
          geometries.push(wellGeo);
          const wellMesh = new THREE.Mesh(wellGeo, studio.trim);
          wellMesh.receiveShadow = true;
          group.add(wellMesh);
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
    const useGr4Kit = isStudio ? (studio?.escortGr4Kit ?? true) : true;
    const bodyW = 785; // Half of 1,570 mm steel bodyshell
    const archW = isMk1 ? (useGr4Kit ? 865 : bodyW + 22) : (useGr4Kit ? 885 : bodyW + 18); // Factory rolled lip vs wide Gr.4 tarmac flares
    const roofW = Math.max(555, RW2 + 25); // ~1,110 mm Escort roof width clear of cage halo
    const sillW = 685;
    const roofZ = H + 85; // ~1,205 mm above sill (+135 mm rideHeight = 1,340 mm factory height)

    const rearAxleX = style.templateId === 'escort-gr4' ? -RL : -Math.max(RL, 1000);
    const frontAxleX = rearAxleX + 2400; // Exact 2,400 mm Escort wheelbase
    const frontNoseX = frontAxleX + (isMk1 ? 710 : 725); // ~725 mm front overhang
    const rearTailX = rearAxleX - (isMk1 ? 845 : 855); // ~855 mm rear overhang (~3,980 mm overall)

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
        frontAxleX + 520,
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
      glassStationRanges: [
        [5, 8],
        [12, 14],
      ],
      addRacingStripes: isMk1, // Mk2 uses the iconic RS lower side stripe instead of bonnet stripes
    });

    // 2. Sculpted Body Side Loft (Shoulder -> Mid-Door Swage -> Lower Tumblehome Sill) between wheel arches
    const makeSideStation = (x: number, waistZ: number, midZ: number, sillZ: number, outerY: number) => [
      { x, z: waistZ, y: outerY - 10 },
      { x, z: (waistZ + midZ) * 0.5 + 4, y: outerY + 4 },
      { x, z: midZ, y: outerY + 10 },
      { x, z: (midZ + sillZ) * 0.5, y: outerY - 8 },
      { x, z: sillZ, y: sillW },
    ];

    const sideBodyStations: Pt3[][] = [
      // Front arch aft lip
      makeSideStation(frontAxleX - 365, waistF + 18, 420, 0, bodyW - 4),
      // A-pillar shut line (aligned cleanly beneath lower windscreen corner)
      makeSideStation(cowlEdgeX - 4, cowlEdgeZ, 430, 0, bodyW - 2),
      // Door midpoint (subtle tumblehome bulge)
      makeSideStation(350, waistM, 435, 0, bodyW),
      // B-pillar / rear door trailing edge
      makeSideStation(-135, waistM + 4, 440, 0, bodyW),
      // Rear arch forward lip
      makeSideStation(rearAxleX + 365, isMk1 ? 702 : 688, 445, 0, bodyW - 2),
    ];
    addMirroredLoft(sideBodyStations, {
      drawLongitudinalIndices: [0, 1, 2, 3, 4],
      drawStationIndices: [1, 3],
    });

    // 2b. Continuous Front Wing & Rear Quarter Side Skinning (eliminates open gaps ahead/behind wheel arches)
    const frontWingFlank: Pt3[][] = [
      [
        { x: frontNoseX - (isMk1 ? 26 : 6), z: isMk1 ? 580 : 620, y: bodyW - 36 },
        { x: frontNoseX - (isMk1 ? 16 : 4), z: 420, y: bodyW - 38 },
        { x: frontNoseX - (isMk1 ? 10 : 2), z: isMk1 ? 225 : 230, y: bodyW - (isMk1 ? 52 : 42) },
      ],
      [
        { x: frontAxleX + 425, z: 626, y: bodyW - 18 },
        { x: frontAxleX + 425, z: 380, y: bodyW - 6 },
        { x: frontAxleX + 425, z: 120, y: bodyW - 8 },
      ],
    ];
    addMirroredLoft(frontWingFlank, {
      drawLongitudinalIndices: [0, 1, 2],
      drawStationIndices: [0],
    });

    const rearQuarterFlank: Pt3[][] = [
      [
        { x: rearAxleX - 425, z: isMk1 ? 662 : 668, y: bodyW - 14 },
        { x: rearAxleX - 425, z: 395, y: bodyW - 4 },
        { x: rearAxleX - 425, z: 125, y: bodyW - 8 },
      ],
      [
        { x: bootRearX + 12, z: isMk1 ? 598 : 630, y: bodyW - 46 },
        { x: bootRearX + 22, z: 410, y: bodyW - 52 },
        { x: bootRearX + 32, z: 225, y: bodyW - 58 },
      ],
    ];
    addMirroredLoft(rearQuarterFlank, {
      drawLongitudinalIndices: [0, 1, 2],
      drawStationIndices: [1],
    });

    // Upper wing & quarter infill above front and rear wheel arches
    if (panelOpacity > 0.005 || isStudioSolidBody) {
      if (isStudioSolidBody && studio) {
        // Smooth continuous arched wing bridge hugging the arch flange cleanly up to the wing crest (zero gaps)
        const emitWingBridge = (
          axX: number,
          axZ: number,
          bodyR: number,
          zCrestF: number,
          zCrestMid: number,
          zCrestR: number
        ) => {
          const steps = 20;
          for (const sign of [1, -1]) {
            const grid: THREE.Vector3[][] = [];
            for (let i = 0; i <= steps; i++) {
              const t = i / steps;
              const a = -0.08 + (Math.PI + 0.16) * t;
              const bx = axX + Math.cos(a) * bodyR;
              const bz = Math.max(52, axZ + Math.sin(a) * bodyR);
              const crestZ =
                t < 0.5
                  ? zCrestF + (zCrestMid - zCrestF) * (t * 2)
                  : zCrestMid + (zCrestR - zCrestMid) * ((t - 0.5) * 2);
              const topZ = Math.max(bz + 12, crestZ);
              grid.push([
                toScene(bx, topZ, sign * (bodyW - 12)),
                toScene(bx, (topZ + bz) * 0.5, sign * (bodyW - 2)),
                toScene(bx, bz, sign * bodyW),
              ]);
            }
            const gGeo = buildIndexedGridGeo(grid, sign === -1);
            geometries.push(gGeo);
            const gMesh = new THREE.Mesh(gGeo, studio.paint);
            gMesh.castShadow = studio.castShadow ?? true;
            gMesh.receiveShadow = true;
            group.add(gMesh);
          }
        };
        const fBodyR = 360 + (useGr4Kit ? (isMk1 ? 74 : 68) : 44);
        emitWingBridge(frontAxleX, 175, fBodyR, isMk1 ? 610 : 628, 658, cowlEdgeZ);
        emitWingBridge(rearAxleX, 175, fBodyR, isMk1 ? 700 : 688, 686, waistR - 8);
      } else {
        for (const sign of [1, -1]) {
          addQuad(
            toScene(frontAxleX + 340, 632, sign * (bodyW - 14)),
            toScene(frontAxleX, 658, sign * (bodyW - 8)),
            toScene(frontAxleX, 593, sign * bodyW),
            toScene(frontAxleX + 425, 320, sign * bodyW),
            false
          );
          addQuad(
            toScene(frontAxleX, 658, sign * (bodyW - 8)),
            toScene(cowlEdgeX, cowlEdgeZ, sign * (bodyW - 14)),
            toScene(frontAxleX - 425, 320, sign * bodyW),
            toScene(frontAxleX, 593, sign * bodyW),
            false
          );
          addQuad(
            toScene(rearAxleX + 365, isMk1 ? 702 : 688, sign * (bodyW - 10)),
            toScene(rearAxleX, 686, sign * (bodyW - 12)),
            toScene(rearAxleX, 593, sign * bodyW),
            toScene(rearAxleX + 425, 320, sign * bodyW),
            false
          );
          addQuad(
            toScene(rearAxleX, 686, sign * (bodyW - 12)),
            toScene(bootFrontX, waistR - 8, sign * (bodyW - 24)),
            toScene(rearAxleX - 425, 320, sign * bodyW),
            toScene(rearAxleX, 593, sign * bodyW),
            false
          );
        }
      }
    }

    // 3. Detailed Side Glasshouse, B/C-Pillar Lines & Iconic Beltline Swage
    for (const sign of [1, -1]) {
      // Escort 2-door glasshouse: front door glass + rear quarter glass + wide swept C-pillar sail panel
      const doorFTop = { x: cowlEdgeX - 8, z: cowlEdgeZ, y: sign * (bodyW - 14) };
      const bPillarBot = { x: -135, z: waistM + 4, y: sign * (bodyW - 6) };
      const bPillarTop = { x: -95, z: roofZ - 4, y: sign * (roofW + 3) };
      const winTopA = { x: headerEdgeX - 10, z: headerEdgeZ - 2, y: sign * (roofW - 4) };
      const winTopB = { x: -105, z: roofZ - 6, y: sign * (roofW - 4) };
      const qtrWinTopC = { x: roofRearX - 65, z: roofZ - 52, y: sign * (roofW + 16) };
      const qtrWinBotC = { x: rearAxleX + 25, z: isMk1 ? 700 : 686, y: sign * (bodyW - 16) };

      addCurve([doorFTop, winTopA, winTopB, bPillarTop]);
      addCurve([bPillarTop, bPillarBot]);
      addCurve([bPillarTop, qtrWinTopC, qtrWinBotC, bPillarBot]);

      // Solid swept C-pillar sail panel infill (between quarter window trailing edge & rear backlight edge)
      if (panelOpacity > 0.005 || isStudioSolidBody) {
        addQuad(
          toScene(qtrWinTopC.x, qtrWinTopC.z, qtrWinTopC.y),
          toScene(roofRearX - 18, roofZ - 18, sign * (roofW - 8)),
          toScene(bootFrontX, waistR - 8, sign * (bodyW - 24)),
          toScene(qtrWinBotC.x, qtrWinBotC.z, qtrWinBotC.y),
          false
        );
      }

      // Studio Mode: Tinted 2-door side glass, painted A-pillars, windscreen rubber seal, mirrors, handles & RS side stripe
      if (isStudioSolidBody && studio) {
        addStudioQuad(
          'glass',
          toScene(doorFTop.x, doorFTop.z, doorFTop.y),
          toScene(winTopA.x, winTopA.z, winTopA.y),
          toScene(winTopB.x, winTopB.z, winTopB.y),
          toScene(bPillarBot.x, bPillarBot.z, bPillarBot.y)
        );
        addStudioQuad(
          'glass',
          toScene(bPillarBot.x, bPillarBot.z, bPillarBot.y),
          toScene(bPillarTop.x, bPillarTop.z, bPillarTop.y),
          toScene(qtrWinTopC.x, qtrWinTopC.z, qtrWinTopC.y),
          toScene(qtrWinBotC.x, qtrWinBotC.z, qtrWinBotC.y)
        );
        // Painted outer A-pillar frame strip + black windscreen rubber surround
        for (let sIdx = 5; sIdx < 8; sIdx++) {
          const stA = upperStations[sIdx];
          const stB = upperStations[sIdx + 1];
          const aOut = stA[stA.length - 1];
          const bOut = stB[stB.length - 1];
          const aIn = { x: aOut.x + 8, z: aOut.z + 6, y: Math.max(0, aOut.y - 54) };
          const bIn = { x: bOut.x + 8, z: bOut.z + 6, y: Math.max(0, bOut.y - 54) };
          const aRub = { x: aIn.x + 4, z: aIn.z + 3, y: Math.max(0, aIn.y - 22) };
          const bRub = { x: bIn.x + 4, z: bIn.z + 3, y: Math.max(0, bIn.y - 22) };
          addStudioQuad(
            'paint',
            toScene(aOut.x + 2, aOut.z + 2, sign * aOut.y),
            toScene(bOut.x + 2, bOut.z + 2, sign * bOut.y),
            toScene(bIn.x + 2, bIn.z + 2, sign * bIn.y),
            toScene(aIn.x + 2, aIn.z + 2, sign * aIn.y)
          );
          addStudioQuad(
            'trim',
            toScene(aIn.x + 2, aIn.z + 2, sign * aIn.y),
            toScene(bIn.x + 2, bIn.z + 2, sign * bIn.y),
            toScene(bRub.x + 2, bRub.z + 2, sign * bRub.y),
            toScene(aRub.x + 2, aRub.z + 2, sign * aRub.y)
          );
        }
        // Windscreen top & bottom black rubber weatherstrip + chrome door window frame trim
        addStudioQuad(
          'trim',
          toScene(cowlCenterX + 4, cowlCrownZ + 22, sign * (bodyW - 60)),
          toScene(cowlCenterX + 4, cowlCrownZ + 22, 0),
          toScene(cowlCenterX + 10, cowlCrownZ - 4, 0),
          toScene(cowlCenterX + 10, cowlCrownZ - 4, sign * (bodyW - 60))
        );
        addStudioQuad(
          'trim',
          toScene(headerCenterX + 8, roofZ + 6, sign * (roofW - 50)),
          toScene(headerCenterX + 8, roofZ + 6, 0),
          toScene(headerCenterX + 14, roofZ - 20, 0),
          toScene(headerCenterX + 14, roofZ - 20, sign * (roofW - 50))
        );
        // Slim B-pillar divider + chrome door frame upper rail
        addStudioQuad(
          'trim',
          toScene(bPillarBot.x + 12, bPillarBot.z, bPillarBot.y + sign * 3),
          toScene(bPillarTop.x + 12, bPillarTop.z, bPillarTop.y + sign * 3),
          toScene(bPillarTop.x - 16, bPillarTop.z, bPillarTop.y + sign * 3),
          toScene(bPillarBot.x - 16, bPillarBot.z, bPillarBot.y + sign * 3)
        );
        addStudioQuad(
          'paint',
          toScene(winTopA.x, winTopA.z + 22, sign * (roofW - 8)),
          toScene(qtrWinTopC.x, qtrWinTopC.z + 24, sign * (roofW + 8)),
          toScene(qtrWinTopC.x, qtrWinTopC.z, sign * (roofW + 16)),
          toScene(winTopA.x, winTopA.z - 2, sign * (roofW - 2))
        );
        // Door wing mirror (classic Mk2 rectangular mirror on black stalk)
        const mirrorHeadGeo = new THREE.BoxGeometry(42, 78, 128);
        geometries.push(mirrorHeadGeo);
        const mirrorHead = new THREE.Mesh(mirrorHeadGeo, studio.trim);
        mirrorHead.position.copy(toScene(cowlEdgeX - 115, cowlEdgeZ + 44, sign * (bodyW + 74)));
        group.add(mirrorHead);

        const mirrorStalkGeo = new THREE.BoxGeometry(26, 26, 85);
        geometries.push(mirrorStalkGeo);
        const mirrorStalk = new THREE.Mesh(mirrorStalkGeo, studio.trim);
        mirrorStalk.position.copy(toScene(cowlEdgeX - 105, cowlEdgeZ + 12, sign * (bodyW + 25)));
        group.add(mirrorStalk);

        // Flush black Mk2 door handle
        const handleGeo = new THREE.BoxGeometry(115, 22, 18);
        geometries.push(handleGeo);
        const handle = new THREE.Mesh(handleGeo, studio.trim);
        handle.position.copy(toScene(-40, 612, sign * (bodyW + 6)));
        group.add(handle);

        // Satin-black rubber rally/RS mudflaps behind front and rear tires
        for (const mAxX of [frontAxleX, rearAxleX]) {
          const flapGeo = new THREE.BoxGeometry(12, 220, 210);
          geometries.push(flapGeo);
          const flap = new THREE.Mesh(flapGeo, studio.trim);
          flap.position.copy(toScene(mAxX - 355, 85, sign * (useGr4Kit ? 730 : 700)));
          group.add(flap);
        }

        // Iconic Escort Mk2 RS1800 lower horizontal body side stripe (front wing -> door -> rear quarter)
        if (!isMk1 && studio.showRacingStripe && studio.stripe) {
          const stripeZTop = 328;
          const stripeZBot = 252;
          const stripeY = bodyW + 7;
          // Front wing nose-to-arch stripe
          addStudioQuad(
            'stripe',
            toScene(frontNoseX - 8, stripeZTop, sign * (bodyW - 32)),
            toScene(frontAxleX + 410, stripeZTop, sign * (bodyW - 2)),
            toScene(frontAxleX + 410, stripeZBot, sign * (bodyW - 2)),
            toScene(frontNoseX - 6, stripeZBot, sign * (bodyW - 35))
          );
          // Main door & sill side stripe between arches
          addStudioQuad(
            'stripe',
            toScene(frontAxleX - 368, stripeZTop, sign * stripeY),
            toScene(rearAxleX + 368, stripeZTop, sign * stripeY),
            toScene(rearAxleX + 368, stripeZBot, sign * stripeY),
            toScene(frontAxleX - 368, stripeZBot, sign * stripeY)
          );
          // Rear quarter aft-of-arch stripe
          addStudioQuad(
            'stripe',
            toScene(rearAxleX - 412, stripeZTop, sign * (bodyW - 2)),
            toScene(bootRearX + 26, stripeZTop, sign * (bodyW - 50)),
            toScene(bootRearX + 28, stripeZBot, sign * (bodyW - 52)),
            toScene(rearAxleX - 412, stripeZBot, sign * (bodyW - 2))
          );
        }
      }

      // Iconic Escort beltline character crease (Mk1 Coke-bottle kick-up vs Mk2 crisp full-length swage)
      if (isMk1) {
        addCurve([
          { x: frontNoseX - 22, z: 542, y: sign * (bodyW - 32) },
          { x: frontAxleX, z: 580, y: sign * (bodyW - 4) },
          { x: 200, z: 588, y: sign * (bodyW - 6) },
          { x: -240, z: 626, y: sign * (bodyW - 2) },
          { x: rearAxleX, z: 664, y: sign * (bodyW - 4) },
          { x: bootRearX + 18, z: 584, y: sign * (bodyW - 46) },
        ]);
      } else {
        addCurve([
          { x: frontNoseX - 6, z: 608, y: sign * (bodyW - 34) },
          { x: frontAxleX, z: 626, y: sign * (bodyW - 4) },
          { x: 0, z: 634, y: sign * (bodyW - 4) },
          { x: rearAxleX, z: 642, y: sign * (bodyW - 8) },
          { x: bootRearX + 16, z: 618, y: sign * (bodyW - 46) },
        ]);
      }
    }

    if (panelOpacity > 0.005 || isStudioSolidBody) {
      // Front nose / grille panel
      addQuad(
        toScene(frontNoseX - (isMk1 ? 26 : 6), isMk1 ? 580 : 620, bodyW - 36),
        toScene(frontNoseX - (isMk1 ? 26 : 6), isMk1 ? 580 : 620, -(bodyW - 36)),
        toScene(frontNoseX - (isMk1 ? 10 : 2), isMk1 ? 225 : 230, -(bodyW - (isMk1 ? 52 : 42))),
        toScene(frontNoseX - (isMk1 ? 10 : 2), isMk1 ? 225 : 230, bodyW - (isMk1 ? 52 : 42)),
        false
      );
      // Rear tail panel (tucking cleanly forward toward lower rear valance)
      addQuad(
        toScene(bootRearX + 12, isMk1 ? 598 : 630, bodyW - 46),
        toScene(bootRearX + 32, 225, bodyW - 58),
        toScene(bootRearX + 32, 225, -(bodyW - 58)),
        toScene(bootRearX + 12, isMk1 ? 598 : 630, -(bodyW - 46)),
        false
      );
    }

    // Concentric Wheel Arch Cutouts + Factory Rolled Lips or Works Tarmac/Bubble Flares
    const archStyle = isMk1 ? (useGr4Kit ? 'bubble' : 'rolled') : (useGr4Kit ? 'gr4-box' : 'rolled');
    addWheelArch(frontAxleX, 175, 360, bodyW, archW, archStyle, 16);
    addWheelArch(rearAxleX, 175, 360, bodyW, archW, archStyle, 16);

    // Front Grille, Lamps, Spoiler & Rear Tail Detailing
    if (isMk1) {
      for (const sign of [1, -1]) {
        const lampC = toScene(frontNoseX + 8, 515, sign * 530);
        if (isStudioSolidBody && studio) {
          addSolidLampPod(group, geometries, lampC, 78, 36, studio, false);
        } else if (!isStudio) {
          const lampGeo = makeHeadlampWireframe(lampC, 78, 36);
          geometries.push(lampGeo);
          group.add(new THREE.LineSegments(lampGeo, wireMat));
        }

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

        if (isStudioSolidBody) {
          // Mk1 Chrome quarter bumper blade + amber front indicator
          addStudioQuad(
            'chrome',
            toScene(frontNoseX + 44, 345, sign * 285),
            toScene(frontNoseX + 44, 345, sign * (bodyW - 15)),
            toScene(frontNoseX + 44, 298, sign * (bodyW - 15)),
            toScene(frontNoseX + 44, 298, sign * 285)
          );
          addStudioQuad(
            'indicator',
            toScene(frontNoseX + 18, 392, sign * 620),
            toScene(frontNoseX + 18, 392, sign * 475),
            toScene(frontNoseX + 18, 355, sign * 475),
            toScene(frontNoseX + 18, 355, sign * 620)
          );
          // Mk1 Tail lamp cluster (ruby + outer amber)
          addStudioQuad(
            'taillight',
            toScene(bootRearX + 11, 475, sign * 595),
            toScene(bootRearX + 11, 475, sign * 440),
            toScene(bootRearX + 17, 400, sign * 440),
            toScene(bootRearX + 17, 400, sign * 595)
          );
          addStudioQuad(
            'indicator',
            toScene(bootRearX + 11, 475, sign * 675),
            toScene(bootRearX + 11, 475, sign * 595),
            toScene(bootRearX + 17, 400, sign * 595),
            toScene(bootRearX + 17, 400, sign * 675)
          );
        }
      }
      if (isStudioSolidBody && studio) {
        // Mk1 dark recessed dogbone grille backing + chrome slats + chrome rear bumper
        addStudioQuad(
          'trim',
          toScene(frontNoseX + 4, 580, 645),
          toScene(frontNoseX + 4, 580, -645),
          toScene(frontNoseX + 4, 445, -645),
          toScene(frontNoseX + 4, 445, 645)
        );
        for (const gz of [550, 515, 480]) {
          addStudioQuad(
            'chrome',
            toScene(frontNoseX + 24, gz + 6, 365),
            toScene(frontNoseX + 24, gz + 6, -365),
            toScene(frontNoseX + 24, gz - 6, -365),
            toScene(frontNoseX + 24, gz - 6, 365)
          );
        }
        addStudioQuad(
          'chrome',
          toScene(bootRearX - 4, 326, bodyW - 44),
          toScene(bootRearX - 4, 326, -(bodyW - 44)),
          toScene(bootRearX - 4, 278, -(bodyW - 44)),
          toScene(bootRearX - 4, 278, bodyW - 44)
        );
        // Stainless rally exhaust tailpipe
        const exhGeo = new THREE.CylinderGeometry(32, 32, 220, 18);
        exhGeo.rotateZ(Math.PI / 2);
        geometries.push(exhGeo);
        const exh = new THREE.Mesh(exhGeo, studio.chrome);
        exh.position.copy(toScene(bootRearX - 35, 130, 440));
        group.add(exh);
      }
      for (const gz of [550, 515, 480]) {
        addCurve([
          { x: frontNoseX + 26, z: gz, y: 365 },
          { x: frontNoseX + 26, z: gz, y: -365 },
        ]);
      }
      addCurve([
        { x: frontNoseX - 10, z: 185, y: bodyW - 60 },
        { x: frontNoseX + 18, z: 170, y: 0 },
        { x: frontNoseX - 10, z: 185, y: -(bodyW - 60) },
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
    } else {
      // Escort Mk2 RS1800 / Works Gr.4: Full-width chrome-framed black slatted grille, twin 7" recessed headlamps,
      // twin black split quarter bumpers with recessed amber indicators, optional 4 Cibie spotlights & Gr.4 air dam
      for (const sign of [1, -1]) {
        const headlampC = toScene(frontNoseX + 8, 518, sign * 575);
        const spotTopC = toScene(frontNoseX + 42, 515, sign * 245);
        const spotLowC = toScene(frontNoseX + 48, 345, sign * 320);

        if (isStudioSolidBody && studio) {
          addSolidLampPod(group, geometries, headlampC, 74, 34, studio, false);
          if (useGr4Kit) {
            addSolidLampPod(group, geometries, spotTopC, 72, 42, studio, true);
            addSolidLampPod(group, geometries, spotLowC, 72, 42, studio, true);
          }
        } else if (!isStudio) {
          const headlampGeo = makeHeadlampWireframe(headlampC, 76, 36);
          const spotTopGeo = makeHeadlampWireframe(spotTopC, 72, 42);
          const spotLowGeo = makeHeadlampWireframe(spotLowC, 72, 42);
          geometries.push(headlampGeo, spotTopGeo, spotLowGeo);
          group.add(new THREE.LineSegments(headlampGeo, wireMat));
          group.add(new THREE.LineSegments(spotTopGeo, wireMat));
          group.add(new THREE.LineSegments(spotLowGeo, wireMat));
        }

        addCurve(
          [
            { x: frontNoseX + 8, z: 595, y: sign * 685 },
            { x: frontNoseX + 10, z: 595, y: sign * 440 },
            { x: frontNoseX + 8, z: 438, y: sign * 440 },
            { x: frontNoseX + 6, z: 438, y: sign * 685 },
          ],
          true
        );

        // Deep Works Group 4 Front Air Dam / Chin Spoiler meeting the front tarmac arch base cleanly
        if (useGr4Kit || !isStudio) {
          addCurve([
            { x: frontNoseX - 2, z: 230, y: sign * (bodyW - 42) },
            { x: frontNoseX + 52, z: 52, y: sign * (bodyW - 22) },
            { x: frontAxleX + 428, z: 52, y: sign * bodyW },
            { x: frontAxleX + 428, z: 115, y: sign * bodyW },
          ]);
        }

        if (isStudioSolidBody && studio) {
          // Twin satin-black split Mk2 RS quarter bumpers (matching KPR 111P) wrapping cleanly around front corners
          const qbFrontGeo = new THREE.BoxGeometry(58, 50, 470);
          geometries.push(qbFrontGeo);
          const qbFront = new THREE.Mesh(qbFrontGeo, studio.trim);
          qbFront.position.copy(toScene(frontNoseX + 26, 382, sign * 525));
          qbFront.castShadow = studio.castShadow ?? true;
          group.add(qbFront);

          const qbSideGeo = new THREE.BoxGeometry(105, 50, 42);
          geometries.push(qbSideGeo);
          const qbSide = new THREE.Mesh(qbSideGeo, studio.trim);
          qbSide.position.copy(toScene(frontNoseX - 18, 382, sign * 752));
          group.add(qbSide);

          // Recessed rectangular amber turn indicator directly below each quarter bumper
          const indGeo = new THREE.BoxGeometry(24, 34, 155);
          geometries.push(indGeo);
          const ind = new THREE.Mesh(indGeo, studio.indicator);
          ind.position.copy(toScene(frontNoseX + 16, 336, sign * 555));
          group.add(ind);

          // Amber side repeater pip on front wing (ahead of front wheel arch)
          const repGeo = new THREE.SphereGeometry(15, 10, 10);
          geometries.push(repGeo);
          const rep = new THREE.Mesh(repGeo, studio.indicator);
          rep.position.copy(toScene(frontAxleX + 455, 455, sign * (bodyW - 6)));
          group.add(rep);

          // Lower front valance side return (Gr.4 air dam vs clean factory RS1800 rolled valance)
          if (useGr4Kit) {
            addStudioQuad(
              'paint',
              toScene(frontNoseX - 2, 230, sign * (bodyW - 42)),
              toScene(frontNoseX + 52, 52, sign * (bodyW - 22)),
              toScene(frontAxleX + 428, 52, sign * bodyW),
              toScene(frontAxleX + 428, 125, sign * (bodyW - 8))
            );
          } else {
            addStudioQuad(
              'paint',
              toScene(frontNoseX - 2, 230, sign * (bodyW - 42)),
              toScene(frontNoseX - 28, 148, sign * (bodyW - 55)),
              toScene(frontAxleX + 425, 120, sign * (bodyW - 8)),
              toScene(frontAxleX + 425, 230, sign * (bodyW - 8))
            );
          }

          // Mk2 Multi-lens Tail Lamp Cluster (ruby main + amber outer indicator + satin black bezel)
          addStudioQuad(
            'trim',
            toScene(bootRearX + 12, 532, sign * 702),
            toScene(bootRearX + 12, 532, sign * 402),
            toScene(bootRearX + 18, 400, sign * 402),
            toScene(bootRearX + 18, 400, sign * 702)
          );
          addStudioQuad(
            'taillight',
            toScene(bootRearX + 7, 522, sign * 598),
            toScene(bootRearX + 7, 522, sign * 412),
            toScene(bootRearX + 13, 412, sign * 412),
            toScene(bootRearX + 13, 412, sign * 598)
          );
          addStudioQuad(
            'indicator',
            toScene(bootRearX + 7, 522, sign * 692),
            toScene(bootRearX + 7, 522, sign * 602),
            toScene(bootRearX + 13, 412, sign * 602),
            toScene(bootRearX + 13, 412, sign * 692)
          );
        }
      }

      if (isStudioSolidBody && studio) {
        // Full-width continuous matte-black Mk2 recessed grille + bright chrome outer surround frame
        addStudioQuad(
          'trim',
          toScene(frontNoseX + 4, 594, 692),
          toScene(frontNoseX + 4, 594, -692),
          toScene(frontNoseX + 2, 438, -692),
          toScene(frontNoseX + 2, 438, 692)
        );
        // Crisp bright chrome outer grille bezel (top, bottom, left, right rails)
        addStudioQuad(
          'chrome',
          toScene(frontNoseX + 10, 602, 700),
          toScene(frontNoseX + 10, 602, -700),
          toScene(frontNoseX + 10, 590, -700),
          toScene(frontNoseX + 10, 590, 700)
        );
        addStudioQuad(
          'chrome',
          toScene(frontNoseX + 8, 444, 700),
          toScene(frontNoseX + 8, 444, -700),
          toScene(frontNoseX + 8, 432, -700),
          toScene(frontNoseX + 8, 432, 700)
        );
        for (const s of [1, -1]) {
          addStudioQuad(
            'chrome',
            toScene(frontNoseX + 9, 602, s * 700),
            toScene(frontNoseX + 9, 602, s * 688),
            toScene(frontNoseX + 7, 432, s * 688),
            toScene(frontNoseX + 7, 432, s * 700)
          );
        }
        // Horizontal Mk2 slatted grille ribs + centered chrome FORD badge bar
        for (const gz of [564, 534, 502, 470]) {
          const slatGeo = new THREE.BoxGeometry(14, 7, 940);
          geometries.push(slatGeo);
          const slat = new THREE.Mesh(slatGeo, studio.trim);
          slat.position.copy(toScene(frontNoseX + 10, gz, 0));
          group.add(slat);
        }
        const badgeGeo = new THREE.BoxGeometry(16, 26, 128);
        geometries.push(badgeGeo);
        const badge = new THREE.Mesh(badgeGeo, studio.chrome);
        badge.position.copy(toScene(frontNoseX + 14, 518, 0));
        group.add(badge);

        // Twin matte-black windscreen wipers resting on the scuttle
        for (const wy of [-220, 260]) {
          const wiperGeo = new THREE.BoxGeometry(14, 12, 340);
          geometries.push(wiperGeo);
          const wiper = new THREE.Mesh(wiperGeo, studio.trim);
          wiper.position.copy(toScene(cowlCenterX + 14, cowlCrownZ + 12, wy));
          wiper.rotation.y = 0.08;
          group.add(wiper);
        }

        if (useGr4Kit) {
          // Solid front face of deep Works Gr.4 Front Air Dam (sweeping from valance to z = 52)
          addStudioQuad(
            'paint',
            toScene(frontNoseX - 2, 230, bodyW - 42),
            toScene(frontNoseX - 2, 230, -(bodyW - 42)),
            toScene(frontNoseX + 52, 52, -(bodyW - 22)),
            toScene(frontNoseX + 52, 52, bodyW - 22)
          );
          // Recessed dark radiator air-dam mouth
          addStudioQuad(
            'trim',
            toScene(frontNoseX + 26, 224, 315),
            toScene(frontNoseX + 26, 224, -315),
            toScene(frontNoseX + 48, 92, -315),
            toScene(frontNoseX + 48, 92, 315)
          );
        } else {
          // Clean factory RS1800 sloping lower front valance + crisp UK front license plate plinth
          addStudioQuad(
            'paint',
            toScene(frontNoseX - 2, 230, bodyW - 42),
            toScene(frontNoseX - 2, 230, -(bodyW - 42)),
            toScene(frontNoseX - 28, 148, -(bodyW - 55)),
            toScene(frontNoseX - 28, 148, bodyW - 55)
          );
          const plateGeo = new THREE.BoxGeometry(14, 102, 510);
          geometries.push(plateGeo);
          const plate = new THREE.Mesh(plateGeo, studio.chrome);
          plate.position.copy(toScene(frontNoseX + 10, 272, 0));
          group.add(plate);
        }

        // Solid RS1800 Rubber Rear Ducktail Spoiler (sculpted upper ramp + rear lip)
        addStudioQuad(
          'trim',
          toScene(bootRearX + 16, 634, bodyW - 46),
          toScene(bootRearX + 16, 634, -(bodyW - 46)),
          toScene(bootRearX - 60, 700, -(bodyW - 56)),
          toScene(bootRearX - 60, 700, bodyW - 56)
        );
        addStudioQuad(
          'trim',
          toScene(bootRearX - 60, 700, bodyW - 56),
          toScene(bootRearX - 60, 700, -(bodyW - 56)),
          toScene(bootRearX + 8, 622, -(bodyW - 46)),
          toScene(bootRearX + 8, 622, bodyW - 46)
        );
        // Satin-black Mk2 rear bumper bar
        const rbGeo = new THREE.BoxGeometry(52, 48, (bodyW - 44) * 2);
        geometries.push(rbGeo);
        const rb = new THREE.Mesh(rbGeo, studio.trim);
        rb.position.copy(toScene(bootRearX - 4, 292, 0));
        group.add(rb);

        // Polished stainless Group 4 rally exhaust tailpipe
        const exhGeo = new THREE.CylinderGeometry(34, 34, 240, 18);
        exhGeo.rotateZ(Math.PI / 2);
        geometries.push(exhGeo);
        const exh = new THREE.Mesh(exhGeo, studio.chrome);
        exh.position.copy(toScene(bootRearX - 35, 130, 440));
        group.add(exh);
      }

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
      if (useGr4Kit || !isStudio) {
        addCurve([
          { x: frontNoseX + 52, z: 52, y: bodyW - 22 },
          { x: frontNoseX + 60, z: 52, y: 0 },
          { x: frontNoseX + 52, z: 52, y: -(bodyW - 22) },
        ]);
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

      // RS1800 Rubber Rear Ducktail Spoiler & Mk2 Multi-lens Tail Lamp Clusters
      addCurve([
        { x: bootRearX + 2, z: 638, y: bodyW - 46 },
        { x: bootRearX - 58, z: 696, y: bodyW - 56 },
        { x: bootRearX - 66, z: 704, y: 0 },
        { x: bootRearX - 58, z: 696, y: -(bodyW - 56) },
        { x: bootRearX + 2, z: 638, y: -(bodyW - 46) },
      ]);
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
    }

    if (showWheels) {
      const tireR = 310; // 13" minilite tarmac rally tire (~620mm dia)
      const rimR = 165; // 13" rim radius
      const wheelW = useGr4Kit ? 215 : 185;
      const wheelTrackHalf = useGr4Kit ? 740 : 688;
      const wheelZ = 175; // 135 mm ride height + 175 mm = 310 mm = exact tire rolling radius
      for (const sign of [1, -1]) {
        const fCenter = toScene(frontAxleX, wheelZ, sign * wheelTrackHalf);
        const rCenter = toScene(rearAxleX, wheelZ, sign * wheelTrackHalf);
        if (isStudio && studio) {
          addSolidMotorsportWheel(group, geometries, fCenter, tireR, rimR, wheelW, sign, true, studio);
          addSolidMotorsportWheel(group, geometries, rCenter, tireR, rimR, wheelW, sign, false, studio);
        } else {
          const fWheelGeo = makeWheelWireframe(fCenter, tireR, rimR, wheelW);
          const rWheelGeo = makeWheelWireframe(rCenter, tireR, rimR, wheelW);
          geometries.push(fWheelGeo, rWheelGeo);
          group.add(new THREE.LineSegments(fWheelGeo, wireMat));
          group.add(new THREE.LineSegments(rWheelGeo, wireMat));
        }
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
    const roofZ = H + 40;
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
      glassStationRanges: [
        [2, 3],
        [5, 6],
      ],
      addRacingStripes: true,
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

    // Studio solid-body side flanks, glasshouse, GTI bumpers, lamps & spoiler for Peugeot 205
    if (isStudioSolidBody && studio) {
      const hdr205 = stations[3][2];
      // Sculpted lower body sides between arches
      const side205: Pt3[][] = [
        [
          { x: frontAxleX - 345, z: 575, y: bodyW - 14 },
          { x: frontAxleX - 345, z: 335, y: bodyW },
          { x: frontAxleX - 345, z: 0, y: sillW },
        ],
        [
          { x: L + 25, z: beltZ, y: bodyW - 14 },
          { x: L + 25, z: 335, y: bodyW },
          { x: L - 20, z: 0, y: sillW },
        ],
        [
          { x: -200, z: beltZ, y: bodyW - 8 },
          { x: -200, z: 335, y: bodyW },
          { x: -200, z: 0, y: sillW },
        ],
        [
          { x: rearAxleX + 345, z: beltZ + 5, y: bodyW - 14 },
          { x: rearAxleX + 345, z: 335, y: bodyW },
          { x: rearAxleX + 345, z: 0, y: sillW },
        ],
      ];
      emitSmoothMirroredLoftMesh(side205, 0, side205.length - 1, studio.paint);

      // Front wing & rear quarter flanks + nose/tail closing panels
      for (const sign of [1, -1]) {
        // Front wing ahead of front arch + above arch
        addStudioQuad(
          'paint',
          toScene(frontNoseX - 60, 510, sign * (bodyW - 35)),
          toScene(frontAxleX + 340, 555, sign * (bodyW - 12)),
          toScene(frontAxleX + 340, 155, sign * bodyW),
          toScene(frontNoseX + 18, 155, sign * (bodyW - 50))
        );
        addStudioQuad(
          'paint',
          toScene(frontAxleX + 340, 555, sign * (bodyW - 12)),
          toScene(frontAxleX - 345, 575, sign * (bodyW - 14)),
          toScene(frontAxleX - 345, 480, sign * bodyW),
          toScene(frontAxleX + 340, 480, sign * bodyW)
        );
        // Rear quarter above & aft of rear arch
        addStudioQuad(
          'paint',
          toScene(rearAxleX + 345, beltZ + 5, sign * (bodyW - 14)),
          toScene(rearTailX + 110, 605, sign * (bodyW - 30)),
          toScene(rearTailX + 10, 415, sign * (bodyW - 40)),
          toScene(rearAxleX - 340, 485, sign * bodyW)
        );
        addStudioQuad(
          'paint',
          toScene(rearAxleX - 340, 485, sign * bodyW),
          toScene(rearTailX + 10, 415, sign * (bodyW - 40)),
          toScene(rearTailX - 15, 205, sign * (bodyW - 48)),
          toScene(rearAxleX - 340, 185, sign * bodyW)
        );
        // Side door & quarter glass + fluted 205 C-pillar sail panel
        addStudioQuad(
          'glass',
          toScene(L + 25, beltZ, sign * (bodyW - 14)),
          toScene(hdr205.x, hdr205.z, sign * hdr205.y),
          toScene(-160, roofZ, sign * (roofW + 4)),
          toScene(-200, beltZ, sign * (bodyW - 8))
        );
        addStudioQuad(
          'glass',
          toScene(-200, beltZ, sign * (bodyW - 8)),
          toScene(-160, roofZ, sign * (roofW + 4)),
          toScene(rearAxleX + 55, roofZ - 6, sign * (roofW - 6)),
          toScene(rearAxleX + 210, beltZ + 5, sign * (bodyW - 18))
        );
        addStudioQuad(
          'paint',
          toScene(rearAxleX + 210, beltZ + 5, sign * (bodyW - 18)),
          toScene(rearAxleX + 55, roofZ - 6, sign * (roofW - 6)),
          toScene(rearAxleX - 100, roofZ - 2, sign * (roofW - 8)),
          toScene(rearTailX + 110, 605, sign * (bodyW - 30))
        );
        // Trapezoidal 205 headlamp + bumper foglamp + tail lamp
        addStudioQuad(
          'headlight',
          toScene(frontNoseX - 12, 525, sign * 440),
          toScene(frontNoseX - 42, 510, sign * (bodyW - 45)),
          toScene(frontNoseX - 32, 410, sign * (bodyW - 40)),
          toScene(frontNoseX - 2, 420, sign * 440)
        );
        addStudioQuad(
          'indicator',
          toScene(frontNoseX + 25, 270, sign * 590),
          toScene(frontNoseX + 27, 270, sign * 435),
          toScene(frontNoseX + 25, 195, sign * 435),
          toScene(frontNoseX + 23, 195, sign * 590)
        );
        addStudioQuad(
          'taillight',
          toScene(rearTailX + 26, 575, sign * 710),
          toScene(rearTailX + 20, 575, sign * 510),
          toScene(rearTailX + 12, 425, sign * 510),
          toScene(rearTailX + 16, 425, sign * 710)
        );
      }
      // Front 3-slat grille + deep GTI front & rear bumpers + hatch roof spoiler
      addStudioQuad(
        'trim',
        toScene(frontNoseX - 2, 525, 435),
        toScene(frontNoseX - 2, 525, -435),
        toScene(frontNoseX + 4, 415, -435),
        toScene(frontNoseX + 4, 415, 435)
      );
      addStudioQuad(
        'trim',
        toScene(frontNoseX + 18, 415, bodyW - 42),
        toScene(frontNoseX + 18, 415, -(bodyW - 42)),
        toScene(frontNoseX + 22, 155, -(bodyW - 48)),
        toScene(frontNoseX + 22, 155, bodyW - 48)
      );
      addStudioQuad(
        'trim',
        toScene(rearTailX + 10, 415, bodyW - 40),
        toScene(rearTailX - 18, 205, bodyW - 48),
        toScene(rearTailX - 18, 205, -(bodyW - 48)),
        toScene(rearTailX + 10, 415, -(bodyW - 40))
      );
      addStudioQuad(
        'trim',
        toScene(rearAxleX - 100, roofZ + 12, roofW - 8),
        toScene(rearAxleX - 100, roofZ + 12, -(roofW - 8)),
        toScene(rearAxleX - 190, roofZ + 28, -(roofW - 14)),
        toScene(rearAxleX - 190, roofZ + 28, roofW - 14)
      );
    }

    addWheelArch(frontAxleX, 170, 342, bodyW, ptsArchW, 'pts-lip', 14);
    addWheelArch(rearAxleX, 170, 342, bodyW, ptsArchW, 'pts-lip', 14);

    if (showWheels) {
      const tireR = 290;
      const rimR = 185;
      const wheelW = 195;
      for (const sign of [1, -1]) {
        const fCenter = toScene(frontAxleX, 170, sign * 705);
        const rCenter = toScene(rearAxleX, 170, sign * 705);
        if (isStudio && studio) {
          addSolidMotorsportWheel(group, geometries, fCenter, tireR, rimR, wheelW, sign, true, studio);
          addSolidMotorsportWheel(group, geometries, rCenter, tireR, rimR, wheelW, sign, false, studio);
        } else {
          const fWheelGeo = makeWheelWireframe(fCenter, tireR, rimR, wheelW);
          const rWheelGeo = makeWheelWireframe(rCenter, tireR, rimR, wheelW);
          geometries.push(fWheelGeo, rWheelGeo);
          group.add(new THREE.LineSegments(fWheelGeo, wireMat));
          group.add(new THREE.LineSegments(rWheelGeo, wireMat));
        }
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
    const roofZ = H + 35;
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
      glassStationRanges: [
        [2, 3],
        [4, 5],
      ],
      addRacingStripes: true,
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

    // Studio solid-body side flanks, hardtop side glass, smiling front nose & oval tail lamps for Miata NA/NB
    if (isStudioSolidBody && studio) {
      const hdrMx = stations[3][2];
      const sideMx: Pt3[][] = [
        [
          { x: frontAxleX - 335, z: 505, y: bodyW - 35 },
          { x: frontAxleX - 335, z: 270, y: bodyW },
          { x: frontAxleX - 335, z: 0, y: sillW },
        ],
        [
          { x: L + 20, z: waistZ, y: bodyW - 48 },
          { x: L, z: 280, y: bodyW - 8 },
          { x: L - 35, z: 0, y: sillW + 10 },
        ],
        [
          { x: -165, z: waistZ + 25, y: bodyW - 42 },
          { x: -165, z: 280, y: bodyW - 6 },
          { x: -165, z: 0, y: sillW },
        ],
        [
          { x: rearAxleX + 335, z: waistZ + 32, y: bodyW - 40 },
          { x: rearAxleX + 335, z: 290, y: bodyW - 4 },
          { x: rearAxleX + 335, z: 0, y: sillW },
        ],
      ];
      emitSmoothMirroredLoftMesh(sideMx, 0, sideMx.length - 1, studio.paint);

      for (const sign of [1, -1]) {
        // Front nose flank + rear quarter flank
        addStudioQuad(
          'paint',
          toScene(frontNoseX - 135, 315, sign * (bodyW - 95)),
          toScene(frontAxleX + 335, 475, sign * (bodyW - 22)),
          toScene(frontAxleX + 335, 125, sign * (bodyW - 25)),
          toScene(frontNoseX - 130, 115, sign * (bodyW - 95))
        );
        addStudioQuad(
          'paint',
          toScene(rearAxleX - 335, waistZ + 42, sign * (bodyW - 35)),
          toScene(rearTailX + 115, 525, sign * (bodyW - 115)),
          toScene(rearTailX + 45, 185, sign * (bodyW - 120)),
          toScene(rearAxleX - 335, 165, sign * (bodyW - 25))
        );
        // Hardtop side glass + C-pillar sail
        addStudioQuad(
          'glass',
          toScene(L + 20, waistZ, sign * (bodyW - 48)),
          toScene(hdrMx.x, hdrMx.z, sign * hdrMx.y),
          toScene(-45, roofZ - 4, sign * (roofW + 4)),
          toScene(-65, waistZ + 12, sign * (bodyW - 45))
        );
        addStudioQuad(
          'paint',
          toScene(-65, waistZ + 12, sign * (bodyW - 45)),
          toScene(-45, roofZ - 4, sign * (roofW + 4)),
          toScene(-10, roofZ - 4, sign * (roofW + 6)),
          toScene(rearAxleX + 180, waistZ + 32, sign * (bodyW - 45))
        );
        // Oval Miata tail lamp lens
        addStudioQuad(
          'taillight',
          toScene(rearTailX + 30, 488, sign * 645),
          toScene(rearTailX + 24, 488, sign * 395),
          toScene(rearTailX + 24, 392, sign * 395),
          toScene(rearTailX + 30, 392, sign * 645)
        );
      }
      // Front bumper face + dark oval smiling radiator mouth + rear valance
      addStudioQuad(
        'paint',
        toScene(frontNoseX - 45, 335, bodyW - 95),
        toScene(frontNoseX - 45, 335, -(bodyW - 95)),
        toScene(frontNoseX - 40, 120, -(bodyW - 95)),
        toScene(frontNoseX - 40, 120, bodyW - 95)
      );
      addStudioQuad(
        'trim',
        toScene(frontNoseX - 10, 275, 290),
        toScene(frontNoseX - 10, 275, -290),
        toScene(frontNoseX - 12, 155, -290),
        toScene(frontNoseX - 12, 155, 290)
      );
      addStudioQuad(
        'paint',
        toScene(rearTailX + 55, 540, bodyW - 115),
        toScene(rearTailX + 45, 185, bodyW - 120),
        toScene(rearTailX + 45, 185, -(bodyW - 120)),
        toScene(rearTailX + 55, 540, -(bodyW - 115))
      );
    }

    addWheelArch(frontAxleX, 165, 342, bodyW - 15, archLipW, 'rolled', 14);
    addWheelArch(rearAxleX, 165, 342, bodyW - 15, archLipW, 'rolled', 14);

    if (showWheels) {
      const tireR = 290;
      const rimR = 190;
      const wheelW = 205;
      for (const sign of [1, -1]) {
        const fCenter = toScene(frontAxleX, 165, sign * 715);
        const rCenter = toScene(rearAxleX, 165, sign * 715);
        if (isStudio && studio) {
          addSolidMotorsportWheel(group, geometries, fCenter, tireR, rimR, wheelW, sign, true, studio);
          addSolidMotorsportWheel(group, geometries, rCenter, tireR, rimR, wheelW, sign, false, studio);
        } else {
          const fWheelGeo = makeWheelWireframe(fCenter, tireR, rimR, wheelW);
          const rWheelGeo = makeWheelWireframe(rCenter, tireR, rimR, wheelW);
          geometries.push(fWheelGeo, rWheelGeo);
          group.add(new THREE.LineSegments(fWheelGeo, wireMat));
          group.add(new THREE.LineSegments(rWheelGeo, wireMat));
        }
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
      addRacingStripes: true,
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

      // Studio Mode: Solid GRP/aluminium nose sides & cockpit tub flank panels
      if (isStudioSolidBody) {
        addStudioQuad(
          'paint',
          toScene(noseTipX - 65, noseZ - 30, sign * 195),
          toScene(frontAxleX, noseZ + 65, sign * (tubW * 0.62)),
          toScene(frontAxleX, 45, sign * (tubW * 0.62)),
          toScene(noseTipX - 65, 95, sign * 185)
        );
        addStudioQuad(
          'paint',
          toScene(frontAxleX, noseZ + 65, sign * (tubW * 0.62)),
          toScene(scuttleX, bodyTopZ, sign * tubW),
          toScene(scuttleX, 0, sign * tubW),
          toScene(frontAxleX, 45, sign * (tubW * 0.62))
        );
        addStudioQuad(
          'paint',
          toScene(scuttleX, bodyTopZ, sign * tubW),
          toScene(scuttleX * 0.45, bodyTopZ - 115, sign * tubW),
          toScene(scuttleX * 0.45, 0, sign * tubW),
          toScene(scuttleX, 0, sign * tubW)
        );
        addStudioQuad(
          'paint',
          toScene(scuttleX * 0.45, bodyTopZ - 115, sign * tubW),
          toScene(0, bodyTopZ, sign * tubW),
          toScene(0, 0, sign * tubW),
          toScene(scuttleX * 0.45, 0, sign * tubW)
        );
        addStudioQuad(
          'paint',
          toScene(0, bodyTopZ, sign * tubW),
          toScene(rearTailX, bodyTopZ - 15, sign * rearTubW),
          toScene(rearTailX, 0, sign * rearTubW),
          toScene(0, 0, sign * tubW)
        );
      }

      // Windscreen frame
      const pScreenTop = toScene(scuttleX - 45, scuttleZ + 205, sign * 405);
      lineSegments.push([toScene(scuttleX, scuttleZ, sign * (tubW - 60)), pScreenTop]);
      if (sign === 1) {
        lineSegments.push([pScreenTop, toScene(scuttleX - 45, scuttleZ + 205, -405)]);
        if (isStudioSolidBody) {
          addStudioQuad(
            'glass',
            toScene(scuttleX, scuttleZ, tubW - 60),
            toScene(scuttleX, scuttleZ, -(tubW - 60)),
            toScene(scuttleX - 45, scuttleZ + 205, -405),
            toScene(scuttleX - 45, scuttleZ + 205, 405)
          );
          // Rear boot top & rear transom panel + dark nose radiator intake
          addStudioQuad(
            'paint',
            toScene(0, bodyTopZ, tubW),
            toScene(0, bodyTopZ, -tubW),
            toScene(rearTailX, bodyTopZ - 15, -rearTubW),
            toScene(rearTailX, bodyTopZ - 15, rearTubW)
          );
          addStudioQuad(
            'paint',
            toScene(rearTailX, bodyTopZ - 15, rearTubW),
            toScene(rearTailX, 0, rearTubW),
            toScene(rearTailX, 0, -rearTubW),
            toScene(rearTailX, bodyTopZ - 15, -rearTubW)
          );
          addStudioQuad(
            'trim',
            toScene(noseTipX - 4, 330, 145),
            toScene(noseTipX - 4, 330, -145),
            toScene(noseTipX - 12, 160, -145),
            toScene(noseTipX - 12, 160, 145)
          );
        }
      }

      // Twin 7" pod headlamps on front nose sides
      const lampC = toScene(frontAxleX + 115, 445, sign * 395);
      if (isStudioSolidBody && studio) {
        addSolidLampPod(group, geometries, lampC, 82, 55, studio, false);
      } else if (!isStudio) {
        const lampGeo = makeHeadlampWireframe(lampC, 82, 55);
        geometries.push(lampGeo);
        group.add(new THREE.LineSegments(lampGeo, wireMat));
      }

      // Curved front Cycle Wings hugging top 140° arc of each front wheel
      const cwInner: Pt3[] = [];
      const cwOuter: Pt3[] = [];
      const cwSteps = isStudioSolidBody ? 18 : 10;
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
      if (isStudioSolidBody && studio) {
        const cwGrid = cwInner.map((pt, idx) => [
          toScene(pt.x, pt.z, pt.y),
          toScene(cwOuter[idx].x, cwOuter[idx].z, cwOuter[idx].y),
        ]);
        const cwGeo = buildIndexedGridGeo(cwGrid, sign === -1);
        geometries.push(cwGeo);
        const cwMesh = new THREE.Mesh(cwGeo, studio.paint);
        cwMesh.castShadow = studio.castShadow ?? true;
        cwMesh.receiveShadow = true;
        group.add(cwMesh);
      }

      // Swept curved rear Clamshell Fenders hugging each rear tire
      const rcInner: Pt3[] = [];
      const rcOuter: Pt3[] = [];
      const rcSteps = isStudioSolidBody ? 20 : 12;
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
      if (isStudioSolidBody && studio) {
        const rcGrid = rcInner.map((pt, idx) => [
          toScene(pt.x, pt.z, pt.y),
          toScene(rcOuter[idx].x, rcOuter[idx].z, rcOuter[idx].y),
        ]);
        const rcGeo = buildIndexedGridGeo(rcGrid, sign === -1);
        geometries.push(rcGeo);
        const rcMesh = new THREE.Mesh(rcGeo, studio.paint);
        rcMesh.castShadow = studio.castShadow ?? true;
        rcMesh.receiveShadow = true;
        group.add(rcMesh);
      }
    }

    if (showWheels) {
      const tireR = 295;
      const rimR = 185;
      const wheelW = 205;
      for (const sign of [1, -1]) {
        const fCenter = toScene(frontAxleX, 170, sign * 720);
        const rCenter = toScene(rearAxleX, 170, sign * 720);
        if (isStudio && studio) {
          addSolidMotorsportWheel(group, geometries, fCenter, tireR, rimR, wheelW, sign, true, studio);
          addSolidMotorsportWheel(group, geometries, rCenter, tireR, rimR, wheelW, sign, false, studio);
        } else {
          const fWheelGeo = makeWheelWireframe(fCenter, tireR, rimR, wheelW);
          const rWheelGeo = makeWheelWireframe(rCenter, tireR, rimR, wheelW);
          geometries.push(fWheelGeo, rWheelGeo);
          group.add(new THREE.LineSegments(fWheelGeo, wireMat));
          group.add(new THREE.LineSegments(rWheelGeo, wireMat));
        }
      }
    }
  }

  if (lineSegments.length > 0 && (!isStudio || (studio?.showShutLines && !studio?.isBareShell))) {
    const wireGeo = makeSegmentsGeo(lineSegments);
    geometries.push(wireGeo);
    const wireMesh = new THREE.LineSegments(wireGeo, wireMat);
    group.add(wireMesh);
  }

  if (isStudioSolidBody && studio) {
    const bucketMaterials: Record<StudioBucket, THREE.Material | undefined> = {
      paint: studio.paint,
      glass: studio.glass,
      trim: studio.trim,
      chrome: studio.chrome,
      headlight: studio.headlight,
      taillight: studio.taillight,
      indicator: studio.indicator ?? studio.taillight,
      stripe: studio.stripe,
    };
    const cast = studio.castShadow ?? true;
    for (const bucket of Object.keys(studioQuads) as StudioBucket[]) {
      const quads = studioQuads[bucket];
      const mat = bucketMaterials[bucket];
      if (!mat || quads.length === 0) continue;
      const vertices: number[] = [];
      for (const [p0, p1, p2, p3] of quads) {
        vertices.push(p0.x, p0.y, p0.z, p1.x, p1.y, p1.z, p2.x, p2.y, p2.z);
        vertices.push(p0.x, p0.y, p0.z, p2.x, p2.y, p2.z, p3.x, p3.y, p3.z);
      }
      const bGeo = new THREE.BufferGeometry();
      bGeo.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
      bGeo.computeVertexNormals();
      geometries.push(bGeo);
      const bMesh = new THREE.Mesh(bGeo, mat);
      bMesh.castShadow = cast && bucket !== 'glass';
      bMesh.receiveShadow = true;
      if (bucket === 'glass') bMesh.renderOrder = 4;
      group.add(bMesh);
    }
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
    group.add(ghostMesh);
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
  const refRakeDeg = model === 'escort-mk1' || model === 'escort-mk2' ? 36 : 32;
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
      eng === 'ford-duratec-nc6' ||
      eng === 'ford-millington-qbe60g' ||
      eng === 'vauxhall-c20xe-t9';
    const isRhHeaderEngine =
      eng === 'ford-pinto-t9' ||
      eng === 'ford-zetec-t9' ||
      eng === 'ford-st170-t9';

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
    const sb1RaiseDeltaMm = Math.max(0, Math.min(35, Math.round(622 - sb1CenterZMm)));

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
              targetTube: 'SB1 · Front Strut Brace (x=1400)',
              clearanceMm: Number((sb1BottomZMm - 630).toFixed(1)),
              status: sb1BottomZMm - 630 >= 20 ? 'clear' : sb1BottomZMm - 630 >= 8 ? 'tight' : 'interference',
              note: 'LS2 intake crest sits at +630 mm above floor vs straight SB1 bottom at +564 mm (-66 mm clash). Escort bonnet crown (+686 mm) clears car intake by ~56 mm, whereas tall LQ4 truck intake (+745 mm) protrudes ~59 mm above bonnet. Needs cranked/arched strut brace or drop-in Ford Gr.4 engine.',
              suggestedSolution: {
                id: 'fix-ls-dropin-millington',
                label: 'Switch to Drop-In Millington + QBE60G Gr.4 Spec',
                description:
                  'Replaces the LS V8 swap with a drop-in all-alloy Millington Diamond + Quaife QBE60G 6-speed sequential that clears the standard Gr.4 shell, SB1 brace & WCXM.',
                patch: {
                  escortEnginePreset: 'ford-millington-qbe60g',
                  escortGearboxOption: 'quaife-qbe60g-6seq',
                  escortBrakeSystem: 'twin-bias-cylinders',
                },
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
                    targetTube: 'SB1 · Front Strut Brace (x=1400)',
                    clearanceMm: pintoSb1ClearMm,
                    status: pintoSb1Status,
                    note: 'Tall OHC cam cover (+546 mm) clears straight SB1 strut brace (+564 mm) by ~18 mm; watch engine mount rock under hard rally landings.',
                    suggestedSolution:
                      pintoSb1Status !== 'clear' && sb1RaiseDeltaMm >= 8
                        ? {
                            id: 'fix-pinto-sb1-raise',
                            label: `Raise SB1 Strut Brace +${Math.min(20, sb1RaiseDeltaMm)} mm`,
                            description: `Elevates SB1 strut tower brace nodes within the 686 mm bonnet envelope for ≥30 mm OHC cam cover clearance.`,
                            patch: { raiseStrutBraceMm: Math.min(20, sb1RaiseDeltaMm) },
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
                    : options.escortEnginePreset === 'ford-duratec-nc6'
                      ? (() => {
                          const duratecSb1ClearMm = Number((sb1BottomZMm - 529).toFixed(1));
                          const duratecSb1Status: 'clear' | 'tight' | 'interference' =
                            duratecSb1ClearMm >= 25 ? 'clear' : duratecSb1ClearMm >= 10 ? 'tight' : 'interference';
                          return [
                            {
                              zone: 'Duratec HE Tall Deck & Cover vs SB1 Strut Brace / Bonnet',
                              targetTube: 'SB1 · Front Strut Brace (x=1400)',
                              clearanceMm: duratecSb1ClearMm,
                              status: duratecSb1Status,
                              note: 'All-alloy Duratec HE saves ~20 kg over iron blocks; taller deck puts cam cover at +529 mm (~24–29 mm under SB1 strut brace / generous bonnet clearance).',
                              suggestedSolution:
                                duratecSb1Status !== 'clear' && sb1RaiseDeltaMm >= 6
                                  ? {
                                      id: 'fix-duratec-sb1-raise',
                                      label: `Raise SB1 Strut Brace +${Math.min(16, sb1RaiseDeltaMm)} mm`,
                                      description: `Lifts SB1 strut brace nodes safely beneath the Escort bonnet to open ≥35 mm above the Duratec cam cover.`,
                                      patch: { raiseStrutBraceMm: Math.min(16, sb1RaiseDeltaMm) },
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
    } else if (activeGearbox === 't5' && options.escortEnginePreset !== 'ford-yb-t5' && options.escortEnginePreset !== 'gm-ls-60-t5') {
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
        note: 'BGH E6/E7 HD Type-9 retains standard Ford Type-9 tunnel clearance with upgraded billet alloy top lid and closer 1st–3rd ratios (~250 lb-ft rating).',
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
