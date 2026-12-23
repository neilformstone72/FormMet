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

export interface VehicleWireframeStyle {
  wireColor?: number; // default cyan 0x38bdf8
  ghostPanelOpacity?: number; // 0 for pure wireframe, 0.08..0.15 for translucent panels
  showWheels?: boolean;
  templateId?: CageTemplateId;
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

  const wireColor = style.wireColor ?? 0x38bdf8;
  const panelOpacity = style.ghostPanelOpacity ?? 0.08;
  const showWheels = style.showWheels ?? true;

  const wireMat = new THREE.LineBasicMaterial({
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
  materials.push(wireMat, ghostMat);

  const H = dims.height * unitScale;
  const RW2 = dims.roofWidth * 0.5 * unitScale;
  const L = dims.cabinLength * unitScale;
  const RL = dims.rearLength * unitScale;
  const FL = dims.frontLength * unitScale;
  const W2 = dims.width * 0.5 * unitScale;

  const lineSegments: Array<[THREE.Vector3, THREE.Vector3]> = [];
  const quadSurfaces: Array<[THREE.Vector3, THREE.Vector3, THREE.Vector3, THREE.Vector3]> = [];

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
    const bodyW = 785; // Half of 1,570 mm steel bodyshell
    const archW = isMk1 ? 865 : 885; // Wide Gr.4 tarmac/bubble flares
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
    if (panelOpacity > 0.005) {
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
      if (panelOpacity > 0.005) {
        addQuad(
          toScene(qtrWinTopC.x, qtrWinTopC.z, qtrWinTopC.y),
          toScene(roofRearX - 18, roofZ - 18, sign * (roofW - 8)),
          toScene(bootFrontX, waistR - 8, sign * (bodyW - 24)),
          toScene(qtrWinBotC.x, qtrWinBotC.z, qtrWinBotC.y),
          false
        );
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

    if (panelOpacity > 0.005) {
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

    // Concentric Wheel Arch Cutouts + Wide Tarmac/Bubble Flares
    addWheelArch(frontAxleX, 175, 360, bodyW, archW, isMk1 ? 'bubble' : 'gr4-box', 16);
    addWheelArch(rearAxleX, 175, 360, bodyW, archW, isMk1 ? 'bubble' : 'gr4-box', 16);

    // Front Grille, Lamps, Spoiler & Rear Tail Detailing
    if (isMk1) {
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
      // Escort Mk2 RS1800 / Works Gr.4: Full-width grille, twin 7" recessed headlamps, 4 Cibie spotlights & Gr.4 air dam
      for (const sign of [1, -1]) {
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

        // Deep Works Group 4 Front Air Dam / Chin Spoiler meeting the front tarmac arch base cleanly
        addCurve([
          { x: frontNoseX - 2, z: 230, y: sign * (bodyW - 42) },
          { x: frontNoseX + 52, z: 52, y: sign * (bodyW - 22) },
          { x: frontAxleX + 428, z: 52, y: sign * bodyW },
          { x: frontAxleX + 428, z: 115, y: sign * bodyW },
        ]);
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
      const wheelW = 215;
      const wheelZ = 175; // 135 mm ride height + 175 mm = 310 mm = exact tire rolling radius
      for (const sign of [1, -1]) {
        const fCenter = toScene(frontAxleX, wheelZ, sign * 740);
        const rCenter = toScene(rearAxleX, wheelZ, sign * 740);
        const fWheelGeo = makeWheelWireframe(fCenter, tireR, rimR, wheelW);
        const rWheelGeo = makeWheelWireframe(rCenter, tireR, rimR, wheelW);
        geometries.push(fWheelGeo, rWheelGeo);
        group.add(new THREE.LineSegments(fWheelGeo, wireMat));
        group.add(new THREE.LineSegments(rWheelGeo, wireMat));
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
        const fWheelGeo = makeWheelWireframe(fCenter, tireR, rimR, wheelW);
        const rWheelGeo = makeWheelWireframe(rCenter, tireR, rimR, wheelW);
        geometries.push(fWheelGeo, rWheelGeo);
        group.add(new THREE.LineSegments(fWheelGeo, wireMat));
        group.add(new THREE.LineSegments(rWheelGeo, wireMat));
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
        const fWheelGeo = makeWheelWireframe(fCenter, tireR, rimR, wheelW);
        const rWheelGeo = makeWheelWireframe(rCenter, tireR, rimR, wheelW);
        geometries.push(fWheelGeo, rWheelGeo);
        group.add(new THREE.LineSegments(fWheelGeo, wireMat));
        group.add(new THREE.LineSegments(rWheelGeo, wireMat));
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
        const fWheelGeo = makeWheelWireframe(fCenter, tireR, rimR, wheelW);
        const rWheelGeo = makeWheelWireframe(rCenter, tireR, rimR, wheelW);
        geometries.push(fWheelGeo, rWheelGeo);
        group.add(new THREE.LineSegments(fWheelGeo, wireMat));
        group.add(new THREE.LineSegments(rWheelGeo, wireMat));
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
        const fWheelGeo = makeWheelWireframe(fCenter, tireR, rimR, wheelW);
        const rWheelGeo = makeWheelWireframe(rCenter, tireR, rimR, wheelW);
        geometries.push(fWheelGeo, rWheelGeo);
        group.add(new THREE.LineSegments(fWheelGeo, wireMat));
        group.add(new THREE.LineSegments(rWheelGeo, wireMat));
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
      eng === 'ford-duratec-nc6' ||
      eng === 'ford-millington-qbe60g' ||
      eng === 'rover-k18-t9' ||
      eng === 'rover-k19-vhpd-t9' ||
      eng === 'vauxhall-c20xe-t9';
    const isRhHeaderEngine =
      eng === 'ford-pinto-t9' ||
      eng === 'ford-zetec-t9' ||
      eng === 'ford-st170-t9' ||
      eng === 'ford-ecoboost-23-i4';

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
                    : options.escortEnginePreset === 'ford-duratec-nc6'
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
