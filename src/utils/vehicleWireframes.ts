import * as THREE from 'three';
import {
  CageDimensions,
  CageTemplateId,
  ComputedCageMember,
  EscortEnginePreset,
  UnitSystem,
} from '../types/engineering';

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
    options: { drawLongitudinalIndices?: number[]; drawStationIndices?: number[] } = {}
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
   */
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

        // Outer wheel-opening lip (flared outward away from centerline -> LOWER Z / smaller radius)
        const lipR = cutRadius;
        const ox = axX + cosA * lipR;
        const oz = Math.max(48, axZ + sinA * lipR);

        let oy = bodyY;
        let bx = ox;
        let bz = oz;

        if (styleMode === 'bubble') {
          // Classic Mk1 RS1600 rounded bubble flare (fully rounded dome contour)
          const bodyR = cutRadius + 74;
          bx = axX + cosA * bodyR;
          bz = Math.max(55, axZ + sinA * bodyR);
          oy = bodyY + (flareY - bodyY) * Math.sin(t * Math.PI);
        } else if (styleMode === 'gr4-box') {
          // Authentic Works Group 4 rally flare with rounded aerodynamic brow (smooth continuous curvature)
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
    const archW = isMk1 ? 865 : 885; // Mk1 rounded bubble arches vs Mk2 Gr.4 tarmac flares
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

    // Upper wing & quarter ghost infill above front and rear wheel arches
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

      // Solid swept C-pillar sail panel ghost infill (between quarter window trailing edge & rear backlight edge)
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

    // Concentric Wheel Arch Cutouts + Bubble (Mk1) / Works Tarmac Box (Mk2) Flares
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
      // Escort Mk2 Works RS1800: Flat-front slatted grille, twin 7" headlamps, 4 Cibie spotlights, deep Gr.4 air dam, RS ducktail
      for (const sign of [1, -1]) {
        const headlampC = toScene(frontNoseX + 10, 520, sign * 565);
        const headlampGeo = makeHeadlampWireframe(headlampC, 76, 36);
        geometries.push(headlampGeo);
        group.add(new THREE.LineSegments(headlampGeo, wireMat));

        const spotTopC = toScene(frontNoseX + 38, 515, sign * 245);
        const spotTopGeo = makeHeadlampWireframe(spotTopC, 72, 42);
        const spotLowC = toScene(frontNoseX + 44, 345, sign * 320);
        const spotLowGeo = makeHeadlampWireframe(spotLowC, 72, 42);
        geometries.push(spotTopGeo, spotLowGeo);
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

    addWheelArch(frontAxleX, 170, 342, bodyW, ptsArchW, 'pts-lip', 14);
    addWheelArch(rearAxleX, 170, 342, bodyW, ptsArchW, 'pts-lip', 14);

    if (showWheels) {
      const tireR = 290;
      const rimR = 185;
      const wheelW = 195;
      for (const sign of [1, -1]) {
        const fCenter = toScene(frontAxleX, 170, sign * 705);
        const rCenter = toScene(rearAxleX, 170, sign * 705);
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

    addWheelArch(frontAxleX, 165, 342, bodyW - 15, archLipW, 'rolled', 14);
    addWheelArch(rearAxleX, 165, 342, bodyW - 15, archLipW, 'rolled', 14);

    if (showWheels) {
      const tireR = 290;
      const rimR = 190;
      const wheelW = 205;
      for (const sign of [1, -1]) {
        const fCenter = toScene(frontAxleX, 165, sign * 715);
        const rCenter = toScene(rearAxleX, 165, sign * 715);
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
      for (let i = 0; i <= 10; i++) {
        const a = Math.PI * 0.12 + (i / 10) * Math.PI * 0.76;
        const cx = frontAxleX + Math.cos(a) * 332;
        const cz = 170 + Math.sin(a) * 332;
        cwInner.push({ x: cx, z: cz, y: sign * 610 });
        cwOuter.push({ x: cx, z: cz, y: sign * 830 });
      }
      addCurve(cwInner);
      addCurve(cwOuter);
      for (let i = 0; i <= 10; i += 5) {
        lineSegments.push([
          toScene(cwInner[i].x, cwInner[i].z, cwInner[i].y),
          toScene(cwOuter[i].x, cwOuter[i].z, cwOuter[i].y),
        ]);
      }

      // Swept curved rear Clamshell Fenders hugging each rear tire
      const rcInner: Pt3[] = [];
      const rcOuter: Pt3[] = [];
      for (let i = 0; i <= 12; i++) {
        const a = -0.05 + (i / 12) * (Math.PI + 0.1);
        const rx = rearAxleX + Math.cos(a) * 355;
        const rz = Math.max(40, 170 + Math.sin(a) * 355);
        rcInner.push({ x: rx, z: rz, y: sign * (rearTubW - 5) });
        rcOuter.push({ x: rx, z: rz, y: sign * 825 });
      }
      addCurve(rcInner);
      addCurve(rcOuter);
      for (let i = 0; i <= 12; i += 4) {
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
        const fCenter = toScene(frontAxleX, 170, sign * 720);
        const rCenter = toScene(rearAxleX, 170, sign * 720);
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
    },
  ];

  if (options?.isEscortPrep) {
    zones.push({
      zone: 'Cockpit Bucket Seats vs Rollcage & Pedal Box',
      targetTube: 'M1 / M2 / M3 / Toe-Board',
      clearanceMm: 28,
      clearanceIn: Number((28 / 25.4).toFixed(2)),
      status: 'clear',
      note: 'Bucket seats (x=230/235 mm) clear M2 harness bar (~60 mm), M3 diagonal (28–73 mm), M1 hoop (~28.5 mm), and M9/M10 door bars (27–38 mm); pedal box & footrest clear sloped toe-board.',
    });
  }

  if (options?.isEscortPrep && options?.escortEnginePreset === 'gm-ls-60-t5') {
    const lsZones: Array<{
      zone: string;
      targetTube: string;
      clearanceMm: number;
      status: 'clear' | 'tight' | 'interference';
      note: string;
    }> = [
      {
        zone: 'LS2 Intake Plenum vs Front Strut Brace',
        targetTube: 'SB1 · Front Strut Brace (x=1400)',
        clearanceMm: -66,
        status: 'interference',
        note: 'LS2 intake crest sits at +630 mm above floor vs straight SB1 bottom at +564 mm (-66 mm clash). Escort bonnet crown (+686 mm) clears car intake by ~56 mm, whereas tall LQ4 truck intake (+745 mm) protrudes ~59 mm above bonnet. Needs cranked/arched strut brace.',
      },
      {
        zone: 'LS Bellhousing & Heads vs Firewall / Tunnel Mouth',
        targetTube: 'Firewall (x=1045) & Gr.4 Bell Tunnel',
        clearanceMm: -73.5,
        status: 'interference',
        note: '395 mm LS-to-T5 bellhousing (±197.5 mm) exceeds Group 4 tunnel mouth (±124 mm) by 73.5 mm/side and +120 mm height, with <5 mm behind rear cylinder heads at x=1045. Requires 50–75 mm recessed bulkhead & widened bellhousing tunnel.',
      },
      {
        zone: 'Tremec T5 Main Case vs Gr.4 Tunnel Roof',
        targetTube: 'Gr.4 Tunnel Spine (x=660..900)',
        clearanceMm: -85,
        status: 'interference',
        note: 'T5 top shift cover reaches +320 mm above floor vs +235 mm sloped Group 4 tunnel spine (-85 mm clash). T5 shifter turret (x=385) aligns ~10 mm aft of cutout (395..535 mm). Raise forward tunnel spine +95 mm.',
      },
      {
        zone: 'RHD Steering Shaft & Starter vs RH Header',
        targetTube: 'RHD Column & Lower RH Starter (z=+186)',
        clearanceMm: -25,
        status: 'interference',
        note: 'RHD steering intermediate shaft descending from firewall (z=+345) to WCXM rack crosses through RH (+Z) exhaust primaries and lower RH LS starter pocket. Requires multi-U-joint shaft routed along +380 mm chassis rail & compact starter.',
      },
      {
        zone: 'LS Exhaust Headers vs ±380 mm Frame Rails & WCXM',
        targetTube: 'Front Chassis Rails (±349 Inner) & WCXM',
        clearanceMm: -18,
        status: 'interference',
        note: 'Standard LS manifolds (±345..375 mm) foul inner ±349 mm frame rail faces by ~18 mm/side and pass above WCXM towers (x=1400, z=±245). Requires tight-tuck block-hugger headers (≤ ±315 mm) & offset LS swap WCXM mounts.',
      },
      {
        zone: 'Rear-Sump Swap Pan vs Sump Guard Cradle SG2',
        targetTube: 'SG2 · Sump Guard Rear Cradle (x=1110)',
        clearanceMm: -45,
        status: 'interference',
        note: 'Deep rear sump bowl (x=1075..1315, bottom -10 mm below floor datum) hits SG2 rear cradle (x=1110, z=±152). Front shallow sump (+100 mm) clears WCXM (+21 mm) & Fwd ARB; radiator needs recessed slim electric pusher fans.',
      },
    ];
    for (const lz of lsZones) {
      zones.push({
        ...lz,
        clearanceIn: Number((lz.clearanceMm / 25.4).toFixed(2)),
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
