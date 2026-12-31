import * as THREE from 'three';
import {
  CageNode,
  EscortBrakeSystemType,
  EscortDrivelineAngleType,
  EscortEnginePreset,
  EscortExhaustFlexJointType,
  EscortExhaustMufflerType,
  EscortExhaustPlacementType,
  EscortExhaustRouteType,
  EscortFrontLocateType,
  EscortGearboxType,
  EscortIrsSpec,
  EscortPedalBoxType,
  EscortPropshaftSpecType,
  EscortRearSpringType,
  EscortRearTurretType,
} from '../types/engineering';
import { buildEscortBrakes3D } from './escortBrakes3d';
import { buildEscortCockpit3D } from './escortCockpit3d';
import { buildEscortEngineMockup3D } from './escortEngineMockups3d';
import { buildEscortExhaust3D } from './escortExhaust3d';
import { buildEscortIrs3D } from './escortIrs3d';
import { buildEscortPropshaft3D } from './escortPropshaft3d';

export interface EscortDynamicLinkRef {
  id: string;
  mesh: THREE.Object3D;
  startNodeId: string;
  endNodeId: string;
  startStatic: THREE.Vector3;
  endStatic: THREE.Vector3;
  staticLen: number;
}

export interface EscortHardwareController {
  updateTravel: (travelMm: number) => void;
}

export interface EscortHardware3DContext {
  cageRoot: THREE.Group;
  nodes: CageNode[];
  unitScale: number;
  rideHeightMm: number;
  isWattsLinkage: boolean;
  rearSpringType?: EscortRearSpringType;
  rearTurretType?: EscortRearTurretType;
  escortIrsSpec?: Partial<EscortIrsSpec>;
  frontLocateType?: EscortFrontLocateType;
  enginePreset?: EscortEnginePreset;
  gearboxOption?: EscortGearboxType;
  pedalBoxType?: EscortPedalBoxType;
  brakeSystemType?: EscortBrakeSystemType;
  exhaustRoute?: EscortExhaustRouteType;
  exhaustMuffler?: EscortExhaustMufflerType;
  exhaustPlacement?: EscortExhaustPlacementType;
  exhaustFlexJoint?: EscortExhaustFlexJointType;
  propshaftSpec?: EscortPropshaftSpecType;
  drivelineAngle?: EscortDrivelineAngleType;
  isSoftwareGl: boolean;
  toSceneVec: (p: { x: number; y: number; z: number }, unitScale: number, yLift?: number) => THREE.Vector3;
  disposableGeos: THREE.BufferGeometry[];
  disposableMats: THREE.Material[];
  dynamicLinks?: EscortDynamicLinkRef[];
  rearAxleOffsetGroups?: THREE.Group[];
  initialTravelMm?: number;
  /** Resize Atlas axle tube, casing flanges, halfshaft stubs, hubs & brakes to match active rear wheel CL (ET0 ref) */
  matchRearAxleToWheels?: boolean;
  /** Active rear wheel centerline half-track in mm (from getEscortWheelTrackSpec) */
  rearWheelTrackHalfMm?: number;
  /** Rear lower valance edge X datum (Mk2 = -1,930 mm, Mk1 = -1,853 mm) for exact exhaust exit alignment */
  rearTailX?: number;
}

export interface EscortRearAxleDimensions {
  matchedToWheels: boolean;
  /** Hub mounting face half-span from car centerline (mm, ET0 wheel CL reference when matched) */
  hubFlangeHalfMm: number;
  /** Total hub-face-to-hub-face width (mm) */
  hubToHubWidthMm: number;
  /** Atlas axle casing tube flange-to-flange half-span (mm) */
  casingHalfMm: number;
  /** Atlas axle casing tube flange-to-flange total width (mm) */
  casingWidthMm: number;
  /** Floating hub stub / outer halfshaft extension from casing end flange to hub face (mm per side) */
  hubStubLenMm: number;
  /** Exact centerline-to-hub-face halfshaft reach per side (mm; excludes unverified internal diff spline offset) */
  halfshaftClToHubMm: number;
  /** Rear brake rotor centerline half-span (mm) */
  rearDiscHalfMm: number;
  /** Rear weld-on caliper bracket half-span (mm) */
  rearCaliperBracketHalfMm: number;
  /** Delta vs standard 50.0" (1,270 mm) Narrow Atlas casing flange-to-flange width (mm) */
  deltaVsNarrowAtlasMm: number;
  /** Closest standard Ford Atlas casing label for reference */
  closestAtlasRef: string;
}

const STOCK_GR4_HUB_HALF_MM = 704.0; // 1,408 mm hub-to-hub baseline
const STOCK_NARROW_ATLAS_HALF_MM = 635.0; // 1,270 mm (50.0") flange-to-flange
const FLOATING_HUB_STACK_MM = STOCK_GR4_HUB_HALF_MM - STOCK_NARROW_ATLAS_HALF_MM; // 69.0 mm
const REAR_DISC_INBOARD_OFFSET_MM = STOCK_GR4_HUB_HALF_MM - 700.0; // 4.0 mm
const REAR_CALIPER_BRK_INBOARD_OFFSET_MM = STOCK_GR4_HUB_HALF_MM - 676.0; // 28.0 mm
const MIN_CASING_HALF_MM = 555.0; // clears fixed ±539 mm rear shock turrets

/**
 * Pure exact math for Escort Mk1 / Mk2 Atlas rear axle casing tube & halfshaft span.
 * Keeps the verified Gr.4 floating-hub stack (69 mm casing-to-hub, 4 mm disc, 28 mm bracket) constant.
 */
export function computeEscortRearAxleSpec(
  matchToWheels: boolean,
  rearWheelTrackHalfMm?: number
): EscortRearAxleDimensions {
  const matched = Boolean(matchToWheels && typeof rearWheelTrackHalfMm === 'number' && Number.isFinite(rearWheelTrackHalfMm));
  const hubFlangeHalfMm = matched ? rearWheelTrackHalfMm! : STOCK_GR4_HUB_HALF_MM;
  const casingHalfMm = matched
    ? Math.max(MIN_CASING_HALF_MM, hubFlangeHalfMm - FLOATING_HUB_STACK_MM)
    : STOCK_NARROW_ATLAS_HALF_MM;
  const casingWidthMm = casingHalfMm * 2;
  const hubToHubWidthMm = hubFlangeHalfMm * 2;

  const atlasRefs: Array<{ w: number; label: string }> = [
    { w: 1232, label: '48.5" Baby (1,232 mm)' },
    { w: 1270, label: '50.0" Narrow (1,270 mm)' },
    { w: 1321, label: '52.0" Capri (1,321 mm)' },
  ];
  let closestAtlasRef = 'Custom Wide Tube';
  let minDiff = Infinity;
  for (const ref of atlasRefs) {
    const diff = Math.abs(casingWidthMm - ref.w);
    if (diff < minDiff) {
      minDiff = diff;
      closestAtlasRef = diff <= 18 ? ref.label : casingWidthMm > 1321 ? 'Custom Wide Tube' : 'Custom Narrow Tube';
    }
  }

  return {
    matchedToWheels: matched,
    hubFlangeHalfMm,
    hubToHubWidthMm,
    casingHalfMm,
    casingWidthMm,
    hubStubLenMm: hubFlangeHalfMm - casingHalfMm,
    halfshaftClToHubMm: hubFlangeHalfMm,
    rearDiscHalfMm: hubFlangeHalfMm - REAR_DISC_INBOARD_OFFSET_MM,
    rearCaliperBracketHalfMm: hubFlangeHalfMm - REAR_CALIPER_BRK_INBOARD_OFFSET_MM,
    deltaVsNarrowAtlasMm: casingWidthMm - STOCK_NARROW_ATLAS_HALF_MM * 2,
    closestAtlasRef,
  };
}

interface RoseJointHandle {
  group: THREE.Group;
  update: (newPos: THREE.Vector3, newDir: THREE.Vector3) => void;
}

function makeRoundedRectShape(w: number, h: number, r: number): THREE.Shape {
  const s = new THREE.Shape();
  const hw = w * 0.5;
  const hh = h * 0.5;
  const rad = Math.min(r, hw * 0.45, hh * 0.45);
  s.moveTo(-hw + rad, -hh);
  s.lineTo(hw - rad, -hh);
  s.quadraticCurveTo(hw, -hh, hw, -hh + rad);
  s.lineTo(hw, hh - rad);
  s.quadraticCurveTo(hw, hh, hw - rad, hh);
  s.lineTo(-hw + rad, hh);
  s.quadraticCurveTo(-hw, hh, -hw, hh - rad);
  s.lineTo(-hw, -hh + rad);
  s.quadraticCurveTo(-hw, -hh, -hw + rad, -hh);
  return s;
}

const _upY = new THREE.Vector3(0, 1, 0);
const _tmpA = new THREE.Vector3();
const _tmpB = new THREE.Vector3();
const _tmpDir = new THREE.Vector3();
const _tmpQuat = new THREE.Quaternion();
const _tmpVec = new THREE.Vector3();
const _tmpMat4 = new THREE.Matrix4();

export function buildEscortHardware3D(ctx: EscortHardware3DContext): EscortHardwareController {
  const {
    cageRoot,
    nodes,
    unitScale,
    rideHeightMm,
    isWattsLinkage,
    rearSpringType = 'coilover-4link',
    frontLocateType = 'compression-strut',
    enginePreset = 'none',
    gearboxOption = 'matched-default',
    pedalBoxType = 'floor-bias',
    brakeSystemType = 'twin-bias-cylinders',
    exhaustRoute = 'over-axle-lh',
    exhaustMuffler = 'resonator-plus-rear',
    exhaustPlacement = 'boot-recess-lh',
    exhaustFlexJoint = 'none',
    propshaftSpec = 'one-piece-hd-steel',
    drivelineAngle = 'matched-parallel',
    isSoftwareGl,
    toSceneVec,
    disposableGeos,
    disposableMats,
    dynamicLinks = [],
    rearAxleOffsetGroups = [],
    initialTravelMm = 0,
    matchRearAxleToWheels = false,
    rearWheelTrackHalfMm,
    rearTailX,
    escortIrsSpec,
  } = ctx;
  const isChapmanIrs = rearSpringType === 'chapman-irs';

  const rearAxleSpec = computeEscortRearAxleSpec(matchRearAxleToWheels, rearWheelTrackHalfMm);

  const nodeById = new Map(nodes.map((n) => [n.id, n]));
  const sgC = nodeById.get('SGC_BL');
  const sgR = nodeById.get('SGR_BL');
  const axLL = nodeById.get('AX_LL');
  const axLR = nodeById.get('AX_LR');
  const axUL = nodeById.get('AX_UL');
  const axUR = nodeById.get('AX_UR');
  const lkLL = nodeById.get('LK_LL');
  const lkLR = nodeById.get('LK_LR');
  const lkUL = nodeById.get('LK_UL');
  const lkUR = nodeById.get('LK_UR');
  const trAxL = nodeById.get('TR_AX_L');
  const trAxR = nodeById.get('TR_AX_R');
  const trChL = nodeById.get('TR_CH_L');
  const trChR = nodeById.get('TR_CH_R');
  const prCh = nodeById.get('PR_CH');
  const prAx = nodeById.get('PR_AX');
  const wlChL = nodeById.get('WL_CH_L');
  const wlChR = nodeById.get('WL_CH_R');
  const wlTop = nodeById.get('WL_TOP');
  const wlBot = nodeById.get('WL_BOT');
  const wlPiv = nodeById.get('WL_PIV');
  const axbL = nodeById.get('AXB_L');
  const axbR = nodeById.get('AXB_R');
  const axbD = nodeById.get('AXB_D');
  const stL = nodeById.get('STL');
  const stR = nodeById.get('STR');

  const matAlloyGuard = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    metalness: 0.86,
    roughness: 0.28,
    transparent: true,
    opacity: 0.68,
  });
  const matAxleCase = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    metalness: 0.72,
    roughness: 0.44,
  });
  const matBracketSteel = new THREE.MeshStandardMaterial({
    color: 0x64748b,
    metalness: 0.72,
    roughness: 0.36,
  });
  const matTurretSteel = new THREE.MeshStandardMaterial({
    color: 0x475569,
    metalness: 0.68,
    roughness: 0.4,
    transparent: true,
    opacity: 0.72,
  });
  const matDamperBody = new THREE.MeshStandardMaterial({
    color: 0x0284c7,
    metalness: 0.58,
    roughness: 0.32,
  });
  const matSpringBlue = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    metalness: 0.48,
    roughness: 0.34,
  });
  const matChrome = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    metalness: 0.94,
    roughness: 0.14,
  });
  const matGoldCad = new THREE.MeshStandardMaterial({
    color: 0xd97706,
    metalness: 0.78,
    roughness: 0.28,
  });
  const matBilletSilver = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    metalness: 0.85,
    roughness: 0.22,
  });
  // High-damping EPDM / nitrile elastomer bushings & dust seals
  const matRubberBush = new THREE.MeshStandardMaterial({
    color: 0x18202c,
    metalness: 0.06,
    roughness: 0.86,
  });
  // Progressive polyurethane bump stops
  const matPolyBump = new THREE.MeshStandardMaterial({
    color: 0xeab308,
    metalness: 0.15,
    roughness: 0.42,
  });
  const matLeafSteel = new THREE.MeshStandardMaterial({
    color: 0x334155,
    metalness: 0.78,
    roughness: 0.36,
  });
  const matBronzeRoller = new THREE.MeshStandardMaterial({
    color: 0xb45309,
    metalness: 0.84,
    roughness: 0.26,
  });

  disposableMats.push(
    matAlloyGuard,
    matAxleCase,
    matBracketSteel,
    matTurretSteel,
    matDamperBody,
    matSpringBlue,
    matChrome,
    matGoldCad,
    matBilletSilver,
    matRubberBush,
    matPolyBump,
    matLeafSteel,
    matBronzeRoller
  );

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    disposableGeos.push(g);
    return g;
  };

  // Movable sub-assembly groups anchored at (0,0,0) in static pose so travel articulation
  // translates hubs, calipers, discs, axle, clevises, and dampers cleanly with zero bind.
  const rearAxleParent = new THREE.Group();
  const frontLeftParent = new THREE.Group();
  const frontRightParent = new THREE.Group();
  cageRoot.add(rearAxleParent, frontLeftParent, frontRightParent);

  // Shared Rose-joint geometries with nitrile compliance dust seals (7/16" standard vs 1/2" HD Chrome-Moly)
  const rjEyeGeo = trackGeo(new THREE.CylinderGeometry(15, 15, 13, 16));
  const rjBallGeo = trackGeo(new THREE.CylinderGeometry(9.5, 9.5, 22, 14));
  const rjSealGeo = trackGeo(new THREE.CylinderGeometry(13, 13, 2.5, 14));
  const rjShankGeo = trackGeo(new THREE.CylinderGeometry(6.5, 6.5, 26, 10));
  const rjJamGeo = trackGeo(new THREE.CylinderGeometry(11, 11, 8, 6));

  const rjHdEyeGeo = trackGeo(new THREE.CylinderGeometry(16.7, 16.7, 15, 16));
  const rjHdBallGeo = trackGeo(new THREE.CylinderGeometry(10.8, 10.8, 24, 14));
  const rjHdSealGeo = trackGeo(new THREE.CylinderGeometry(14.2, 14.2, 2.5, 14));
  const rjHdShankGeo = trackGeo(new THREE.CylinderGeometry(7.8, 7.8, 28, 10));
  const rjHdJamGeo = trackGeo(new THREE.CylinderGeometry(12.6, 12.6, 9, 6));

  // Helper: add spherical Rose-joint rod end + nitrile dust seals + jam nut + clevis bolt
  const addRoseJointEnd = (
    pos: THREE.Vector3,
    rodDirToTarget: THREE.Vector3,
    pinAxis: 'z' | 'x',
    jawSpan = 44,
    parent: THREE.Group = cageRoot,
    size: 'standard' | 'hd-half-inch' = 'standard'
  ): RoseJointHandle => {
    const isHd = size === 'hd-half-inch';
    const grp = new THREE.Group();
    grp.position.copy(pos);

    const eyeGeo = (isHd ? rjHdEyeGeo : rjEyeGeo).clone();
    const ballGeo = (isHd ? rjHdBallGeo : rjBallGeo).clone();
    const sealGeo = (isHd ? rjHdSealGeo : rjSealGeo).clone();
    const spacerGeo = new THREE.CylinderGeometry(isHd ? 9.5 : 8.5, isHd ? 9.5 : 8.5, jawSpan - 4, 12);
    const boltGeo = new THREE.CylinderGeometry(isHd ? 6.35 : 5.8, isHd ? 6.35 : 5.8, jawSpan + 16, 10);
    const nutGeo = new THREE.CylinderGeometry(isHd ? 10.8 : 9.5, isHd ? 10.8 : 9.5, isHd ? 8 : 7, 6);
    trackGeo(eyeGeo);
    trackGeo(ballGeo);
    trackGeo(sealGeo);
    trackGeo(spacerGeo);
    trackGeo(boltGeo);
    trackGeo(nutGeo);

    if (pinAxis === 'z') {
      eyeGeo.rotateX(Math.PI * 0.5);
      ballGeo.rotateX(Math.PI * 0.5);
      sealGeo.rotateX(Math.PI * 0.5);
      spacerGeo.rotateX(Math.PI * 0.5);
      boltGeo.rotateX(Math.PI * 0.5);
      nutGeo.rotateX(Math.PI * 0.5);
    } else {
      eyeGeo.rotateZ(Math.PI * 0.5);
      ballGeo.rotateZ(Math.PI * 0.5);
      sealGeo.rotateZ(Math.PI * 0.5);
      spacerGeo.rotateZ(Math.PI * 0.5);
      boltGeo.rotateZ(Math.PI * 0.5);
      nutGeo.rotateZ(Math.PI * 0.5);
    }

    const eye = new THREE.Mesh(eyeGeo, matBilletSilver);
    const ball = new THREE.Mesh(ballGeo, matChrome);
    const spacer = new THREE.Mesh(spacerGeo, matBilletSilver);
    const bolt = new THREE.Mesh(boltGeo, matGoldCad);
    const nut = new THREE.Mesh(nutGeo, matGoldCad);
    const sealA = new THREE.Mesh(sealGeo, matRubberBush);
    const sealB = new THREE.Mesh(sealGeo, matRubberBush);
    const sealOff = isHd ? 9.2 : 8.2;
    if (pinAxis === 'z') {
      nut.position.z = jawSpan * 0.5 + 5;
      sealA.position.z = sealOff;
      sealB.position.z = -sealOff;
    } else {
      nut.position.x = jawSpan * 0.5 + 5;
      sealA.position.x = sealOff;
      sealB.position.x = -sealOff;
    }
    grp.add(eye, ball, spacer, bolt, nut, sealA, sealB);

    // Threaded shank & jam nut + articulating eye housing oriented along rod vector
    const shankGroup = new THREE.Group();
    const shank = new THREE.Mesh(isHd ? rjHdShankGeo : rjShankGeo, matChrome);
    shank.position.y = isHd ? 24 : 22;
    const jam = new THREE.Mesh(isHd ? rjHdJamGeo : rjJamGeo, matGoldCad);
    jam.position.y = isHd ? 27 : 25;
    shankGroup.add(shank, jam);

    const setShankDir = (dirVec: THREE.Vector3) => {
      _tmpDir.copy(dirVec);
      if (_tmpDir.lengthSq() > 1e-6) {
        _tmpDir.normalize();
        shankGroup.quaternion.setFromUnitVectors(_upY, _tmpDir);
      }
    };
    setShankDir(rodDirToTarget);
    grp.add(shankGroup);
    parent.add(grp);

    return {
      group: grp,
      update: (newPos: THREE.Vector3, newDir: THREE.Vector3) => {
        grp.position.copy(newPos);
        setShankDir(newDir);
      },
    };
  };

  // Dynamic updaters registered per side/link
  interface RearShockDyn {
    pLowStatic: THREE.Vector3;
    pHighFixed: THREE.Vector3;
    group: THREE.Group;
    shaft: THREE.Mesh;
    collarTop: THREE.Mesh | null;
    topBushingGroup: THREE.Group | null;
    spring: THREE.Mesh | null;
    springStaticLen: number;
    shaftOffsetFromHigh: number;
  }
  const rearShocks: RearShockDyn[] = [];

  interface FrontDyn {
    sign: 1 | -1;
    pTcaIn: THREE.Vector3;
    pBalljointStatic: THREE.Vector3;
    pStubStatic: THREE.Vector3;
    pBearingCenter: THREE.Vector3;
    tcaLen: number;
    dY0: number;
    strutStaticDir: THREE.Vector3;
    compMountPos: THREE.Vector3;
    tcaArm: THREE.Mesh;
    tcaStaticLen: number;
    compRod: THREE.Mesh | null;
    compStaticLen: number;
    compBushOuter: THREE.Mesh | null;
    arbPivotPos: THREE.Vector3 | null;
    arbArmGroup: THREE.Group | null;
    arbStaticDir: THREE.Vector3 | null;
    arbStaticLen: number;
    arbTcaBushGroup: THREE.Group | null;
    balljointBoot: THREE.Mesh;
    strutLowerGroup: THREE.Group;
    strutUpperGroup: THREE.Group;
    fSpring: THREE.Mesh;
    fSpringStaticLen: number;
    wheelParent: THREE.Group;
    pTieInner: THREE.Vector3;
    pTieOuterStatic: THREE.Vector3;
    tieRodArm: THREE.Mesh;
    tieRodStaticLen: number;
    tieOuterGroup: THREE.Group;
  }
  const frontSides: FrontDyn[] = [];

  const fourLinkHandles: Array<{
    axleHandle: RoseJointHandle;
    chassisHandle: RoseJointHandle;
    pAxleStatic: THREE.Vector3;
    pChassisFixed: THREE.Vector3;
  }> = [];

  let panhardHandles: {
    chHandle: RoseJointHandle;
    axHandle: RoseJointHandle;
    pChFixed: THREE.Vector3;
    pAxStatic: THREE.Vector3;
    staticLateralSpan: number;
  } | null = null;

  let wattsDyn: {
    rockerPivot: THREE.Group;
    chLHandle: RoseJointHandle;
    topHandle: RoseJointHandle;
    chRHandle: RoseJointHandle;
    botHandle: RoseJointHandle;
    pChLFixed: THREE.Vector3;
    pChRFixed: THREE.Vector3;
    pPivStatic: THREE.Vector3;
    pTopStatic: THREE.Vector3;
    pBotStatic: THREE.Vector3;
    armHalf: number;
    rodSpan: number;
  } | null = null;

  const antiTrampHandles: Array<{
    axleHandle: RoseJointHandle;
    chassisHandle: RoseJointHandle;
    pAxleStatic: THREE.Vector3;
    pChassisFixed: THREE.Vector3;
  }> = [];

  interface LeafPackDyn {
    mode: 'slipper-leaf' | 'standard-leaf';
    frontEyeX: number;
    frontEyeY: number;
    axlePadStaticX: number;
    axlePadStaticY: number;
    rearFixedX: number;
    rearFixedY: number;
    rearRollerY: number;
    rearSpan: number;
    shackleLen: number;
    shackleGroup: THREE.Group | null;
    rearEyeMesh: THREE.Mesh | null;
    leaves: Array<{
      geom: THREE.BufferGeometry;
      uMin: number;
      uMax: number;
      thick: number;
      yOffset: number;
    }>;
  }
  const leafPacks: LeafPackDyn[] = [];

  const LEAF_SEGMENTS = 16;
  const createLeafRibbonGeo = (): THREE.BufferGeometry => {
    const stations = LEAF_SEGMENTS + 1;
    const positions = new Float32Array(stations * 4 * 3);
    const indices: number[] = [];
    for (let i = 0; i < LEAF_SEGMENTS; i++) {
      const a = i * 4;
      const b = (i + 1) * 4;
      // Top face (0, 1)
      indices.push(a + 0, a + 1, b + 1, a + 0, b + 1, b + 0);
      // Bottom face (2, 3)
      indices.push(a + 2, a + 3, b + 3, a + 2, b + 3, b + 2);
      // Outer +Z side (0, 3)
      indices.push(a + 3, a + 0, b + 0, a + 3, b + 0, b + 3);
      // Inner -Z side (1, 2)
      indices.push(a + 1, a + 2, b + 2, a + 1, b + 2, b + 1);
    }
    // Front & rear end caps
    indices.push(0, 3, 2, 0, 2, 1);
    const last = LEAF_SEGMENTS * 4;
    indices.push(last + 0, last + 1, last + 2, last + 0, last + 2, last + 3);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    g.setIndex(indices);
    return trackGeo(g);
  };

  const updateLeafRibbonGeo = (
    geom: THREE.BufferGeometry,
    x0: number,
    y0: number,
    xAx: number,
    yAx: number,
    x1: number,
    y1: number,
    uMin: number,
    uMax: number,
    thick: number,
    yOffset: number,
    halfW = 30
  ) => {
    const posAttr = geom.getAttribute('position') as THREE.BufferAttribute;
    const arr = posAttr.array as Float32Array;
    const spanX = Math.max(10, Math.abs(x1 - x0));
    const uAx = THREE.MathUtils.clamp((x0 - xAx) / spanX, 0.15, 0.85);
    const d0 = (0 - uAx) * (0 - 1);
    const d1 = uAx * (uAx - 1);
    const d2 = 1 * (1 - uAx);

    const evalPt = (u: number): [number, number] => {
      const x = x0 + (x1 - x0) * u;
      const l0 = ((u - uAx) * (u - 1)) / d0;
      const l1 = (u * (u - 1)) / d1;
      const l2 = (u * (u - uAx)) / d2;
      const y = y0 * l0 + yAx * l1 + y1 * l2;
      return [x, y];
    };

    const ht = thick * 0.5;
    for (let i = 0; i <= LEAF_SEGMENTS; i++) {
      const frac = i / LEAF_SEGMENTS;
      const u = uMin + (uMax - uMin) * frac;
      const [cx, cy] = evalPt(u);
      const uNext = Math.min(1, u + 0.01);
      const uPrev = Math.max(0, u - 0.01);
      const [px, py] = evalPt(uPrev);
      const [nxPt, nyPt] = evalPt(uNext);
      const tx = nxPt - px;
      const ty = nyPt - py;
      const tLen = Math.hypot(tx, ty) || 1;
      // Curve runs +X -> -X, so upward normal is (+ty / tLen, -tx / tLen)
      const normX = ty / tLen;
      const normY = -tx / tLen;

      const baseX = cx + normX * yOffset;
      const baseY = cy + normY * yOffset;
      const topX = baseX + normX * ht;
      const topY = baseY + normY * ht;
      const botX = baseX - normX * ht;
      const botY = baseY - normY * ht;

      const idx = i * 12;
      arr[idx + 0] = topX;
      arr[idx + 1] = topY;
      arr[idx + 2] = halfW;

      arr[idx + 3] = topX;
      arr[idx + 4] = topY;
      arr[idx + 5] = -halfW;

      arr[idx + 6] = botX;
      arr[idx + 7] = botY;
      arr[idx + 8] = -halfW;

      arr[idx + 9] = botX;
      arr[idx + 10] = botY;
      arr[idx + 11] = halfW;
    }
    posAttr.needsUpdate = true;
    geom.computeVertexNormals();
  };

  // -------------------------------------------------------------------------
  // 1. Works 3/8" Duralumin Sump Guard (Sec 10.2) — Realistic Bent Skid Plate
  // -------------------------------------------------------------------------
  if (sgC && sgR) {
    const pC = toSceneVec(sgC, unitScale, rideHeightMm);
    const pR = toSceneVec(sgR, unitScale, rideHeightMm);
    const tailX = pR.x - 45;
    const bendX = pC.x - 20;
    const noseX = pC.x + 255;
    const bellyY = pC.y - 16;

    const skidShape = new THREE.Shape();
    skidShape.moveTo(tailX, bellyY);
    skidShape.lineTo(bendX, bellyY);
    skidShape.lineTo(noseX, bellyY + 42);
    skidShape.lineTo(noseX - 4, bellyY + 52);
    skidShape.lineTo(bendX - 2, bellyY + 10);
    skidShape.lineTo(tailX, bellyY + 10);
    skidShape.closePath();

    const skidGeo = trackGeo(
      new THREE.ExtrudeGeometry(skidShape, {
        depth: 560,
        bevelEnabled: false,
      })
    );
    skidGeo.translate(0, 0, -280);
    const skidMesh = new THREE.Mesh(skidGeo, matAlloyGuard);
    skidMesh.castShadow = !isSoftwareGl;
    cageRoot.add(skidMesh);

    const boltHeadGeo = trackGeo(new THREE.CylinderGeometry(9, 9, 5, 10));
    for (const bx of [pC.x + 10, pR.x + 10]) {
      for (const bz of [-220, 220]) {
        const b = new THREE.Mesh(boltHeadGeo, matChrome);
        b.position.set(bx, bellyY + 2, bz);
        cageRoot.add(b);
      }
    }
  }

  // -------------------------------------------------------------------------
  // 2. Heavy-Duty Atlas Rear Axle Casing, Diff Housing, Turrets & Coilovers
  // -------------------------------------------------------------------------
  const pAxleCenterRef = axbL
    ? toSceneVec(axbL, unitScale, rideHeightMm)
    : axLL
      ? toSceneVec(axLL, unitScale, rideHeightMm + 38)
      : null;

  if (pAxleCenterRef && isChapmanIrs) {
    buildEscortIrs3D({
      parent: cageRoot,
      rearAxleX: pAxleCenterRef.x,
      rearAxleY: pAxleCenterRef.y,
      rideHeightMm,
      wheelHalfTrackMm: rearAxleSpec.hubToHubWidthMm * 0.5,
      irsSpec: escortIrsSpec,
      rearTurretType: ctx.rearTurretType ?? 'round-turrets',
      isSoftwareGl,
      disposableGeos,
      disposableMats,
      matBracketSteel,
      matBilletSilver,
      matChrome,
      matGoldCad,
      matAxleCase,
    });
  } else if (pAxleCenterRef) {
    const axleCenterX = pAxleCenterRef.x;
    const axleCenterY = pAxleCenterRef.y;
    const defaultAxleW =
      axLL && axLR
        ? Math.max(
            1408,
            Math.abs(
              toSceneVec(axLL, unitScale, rideHeightMm).z -
                toSceneVec(axLR, unitScale, rideHeightMm).z
            ) * 1.9
          )
        : axbL && axbR
          ? Math.max(
              1408,
              Math.abs(
                toSceneVec(axbL, unitScale, rideHeightMm).z -
                  toSceneVec(axbR, unitScale, rideHeightMm).z
              ) * 1.45
            )
          : 1408;

    const axleW = rearAxleSpec.matchedToWheels ? rearAxleSpec.hubToHubWidthMm : defaultAxleW;
    const casingHalfW = rearAxleSpec.casingHalfMm;
    // When matched to wheels, dark Atlas casing tube spans cleanly flange-to-flange so the resized
    // billet halfshaft/floating-hub extensions read crisply right out to the wheel centerlines.
    const tubeSpanMm = rearAxleSpec.matchedToWheels ? casingHalfW * 2 : axleW;

    const tubeGeo = trackGeo(new THREE.CylinderGeometry(32, 32, tubeSpanMm, 20));
    tubeGeo.rotateX(Math.PI * 0.5);
    const diffGeo = trackGeo(new THREE.SphereGeometry(106, 18, 16));
    const diffRingGeo = trackGeo(new THREE.CylinderGeometry(114, 114, 16, 18));
    diffRingGeo.rotateZ(Math.PI * 0.5);

    const tubeMesh = new THREE.Mesh(tubeGeo, matAxleCase);
    tubeMesh.name = 'escort-rear-axle-tube';
    tubeMesh.userData.casingWidthMm = casingHalfW * 2;
    tubeMesh.userData.hubToHubWidthMm = axleW;
    tubeMesh.userData.matchedToWheels = rearAxleSpec.matchedToWheels;
    tubeMesh.position.set(axleCenterX, axleCenterY, 0);
    const diffMesh = new THREE.Mesh(diffGeo, matAxleCase);
    diffMesh.position.set(axleCenterX, axleCenterY, 0);
    const diffRing = new THREE.Mesh(diffRingGeo, matAxleCase);
    diffRing.position.set(axleCenterX - 38, axleCenterY, 0);
    rearAxleParent.add(tubeMesh, diffMesh, diffRing);

    // Atlas casing end flanges + outer fully-floating halfshaft/hub stubs & wheel hub flanges
    if (axbR) {
      const stubLen = Math.max(24, axleW * 0.5 - casingHalfW);
      const casingFlangeGeo = trackGeo(new THREE.CylinderGeometry(48, 48, 12, 16));
      casingFlangeGeo.rotateX(Math.PI * 0.5);
      const hubStubGeo = trackGeo(new THREE.CylinderGeometry(28, 30, stubLen, 16));
      hubStubGeo.rotateX(Math.PI * 0.5);
      const flangeGeo = trackGeo(new THREE.CylinderGeometry(54, 54, 18, 16));
      flangeGeo.rotateX(Math.PI * 0.5);
      for (const sign of [1, -1] as const) {
        const side = sign === -1 ? 'left' : 'right';
        const casingFlange = new THREE.Mesh(casingFlangeGeo, matBracketSteel);
        casingFlange.name = `escort-rear-casing-flange-${side}`;
        casingFlange.position.set(axleCenterX, axleCenterY, sign * casingHalfW);
        const hubStub = new THREE.Mesh(hubStubGeo, matBilletSilver);
        hubStub.name = `escort-rear-halfshaft-stub-${side}`;
        hubStub.userData.stubLengthMm = stubLen;
        hubStub.userData.halfshaftClToHubMm = axleW * 0.5;
        hubStub.position.set(
          axleCenterX,
          axleCenterY,
          sign * ((casingHalfW + axleW * 0.5) * 0.5)
        );
        const flange = new THREE.Mesh(flangeGeo, matBilletSilver);
        flange.name = `escort-rear-hub-flange-${side}`;
        flange.position.set(axleCenterX, axleCenterY, sign * (axleW * 0.5));
        rearAxleParent.add(casingFlange, hubStub, flange);
      }
    }

    // Spring-seat weld gussets on axle casing for Sec 6.2 Underslung Brace (AXB_L / AXB_R / AXB_D)
    if (axbL && axbR && axbD) {
      const pBL = toSceneVec(axbL, unitScale, rideHeightMm);
      const pBR = toSceneVec(axbR, unitScale, rideHeightMm);
      const pBD = toSceneVec(axbD, unitScale, rideHeightMm);
      const saddleGeo = trackGeo(new THREE.CylinderGeometry(39, 39, 44, 16, 1, false, 0, Math.PI));
      saddleGeo.rotateX(Math.PI * 0.5);
      for (const pEnd of [pBL, pBR]) {
        const sad = new THREE.Mesh(saddleGeo, matBracketSteel);
        sad.position.copy(pEnd);
        rearAxleParent.add(sad);
      }
      const cradleGeo = trackGeo(new THREE.BoxGeometry(52, 26, 95));
      const cradle = new THREE.Mesh(cradleGeo, matBracketSteel);
      cradle.position.copy(pBD);
      rearAxleParent.add(cradle);
    }

    if (rearSpringType === 'coilover-4link' || rearSpringType === 'slipper-leaf') {
      // Rear Shock Turrets (Later Works RS1800 Ø120 mm Round Angled Turrets vs. Early 75-76 Square Box Turrets)
      const rearTurretType: EscortRearTurretType = ctx.rearTurretType ?? 'round-turrets';
      const isRoundTurrets = rearTurretType === 'round-turrets';
      const shockSideZ = 539;
      const hasCoilSpring = rearSpringType === 'coilover-4link';

      // Early 75-76 Square Turret Geometries (136 mm base -> 108 mm top x 114 mm x 390 mm tall)
      const turretSideShape = new THREE.Shape();
      turretSideShape.moveTo(-68, 0);
      turretSideShape.lineTo(68, 0);
      turretSideShape.lineTo(54, 390);
      turretSideShape.lineTo(-54, 390);
      turretSideShape.closePath();

      const holePath = new THREE.Path();
      holePath.moveTo(-42, 42);
      holePath.lineTo(42, 42);
      holePath.lineTo(32, 345);
      holePath.lineTo(-32, 345);
      holePath.closePath();
      turretSideShape.holes.push(holePath);

      const turretCheekGeo = trackGeo(
        new THREE.ExtrudeGeometry(turretSideShape, { depth: 3, bevelEnabled: false })
      );
      const turretTopGeo = trackGeo(new THREE.BoxGeometry(114, 4, 114));
      const turretCarrierGeo = trackGeo(new THREE.CylinderGeometry(24, 24, 7, 16));
      const turretFlangeGeo = trackGeo(new THREE.BoxGeometry(16, 390, 118));

      // Later Works RS1800 Round Cylindrical Turret Geometries (Ø120 mm OD x 392 mm tall, 6° inward lean)
      const roundTurretHeight = 392;
      const roundTurretRadius = 60; // Exact Ø120 mm OD (midpoint of verified 115–125 mm Works spec)
      const roundTurretTiltRad = (6 * Math.PI) / 180;
      const matTurretTube = new THREE.MeshStandardMaterial({
        color: 0x64748b,
        metalness: 0.78,
        roughness: 0.34,
        side: THREE.DoubleSide,
      });
      disposableMats.push(matTurretTube);
      const roundTubeGeo = trackGeo(
        new THREE.CylinderGeometry(roundTurretRadius, roundTurretRadius + 1.5, roundTurretHeight, 24, 1, true)
      );
      const roundTopCapGeo = trackGeo(
        new THREE.CylinderGeometry(roundTurretRadius + 2, roundTurretRadius + 2, 5, 24)
      );
      const roundTopDoublerGeo = trackGeo(new THREE.CylinderGeometry(42, 44, 4, 20));
      const roundBaseFlangeGeo = trackGeo(
        new THREE.CylinderGeometry(roundTurretRadius + 8, roundTurretRadius + 10, 8, 24)
      );
      const roundGussetGeo = trackGeo(new THREE.BoxGeometry(4, 58, 26));

      // Lower U-clevis (4 mm double shear side ears wrapping axle bottom)
      const clevisEarShape = new THREE.Shape();
      clevisEarShape.moveTo(-36, -34);
      clevisEarShape.lineTo(34, -34);
      clevisEarShape.lineTo(34, 18);
      clevisEarShape.absarc(0, 0, 34, 0, Math.PI, false);
      clevisEarShape.lineTo(-36, -34);
      const clevisEarGeo = trackGeo(
        new THREE.ExtrudeGeometry(clevisEarShape, { depth: 4, bevelEnabled: false })
      );
      const clevisPinGeo = trackGeo(new THREE.CylinderGeometry(6.3, 6.3, 66, 12));
      clevisPinGeo.rotateX(Math.PI * 0.5);
      const clevisNutGeo = trackGeo(new THREE.CylinderGeometry(10, 10, 7, 6));
      clevisNutGeo.rotateX(Math.PI * 0.5);
      const clevisSpacerGeo = trackGeo(new THREE.CylinderGeometry(9, 9, 44, 12));
      clevisSpacerGeo.rotateX(Math.PI * 0.5);
      const clevisBallGeo = trackGeo(new THREE.SphereGeometry(12.5, 14, 12));

      // Lower welded damper Rose-joint eye ring & nitrile seals
      const lowerEyeGeo = trackGeo(new THREE.CylinderGeometry(17, 17, 15, 16));
      lowerEyeGeo.rotateX(Math.PI * 0.5);
      const lowerSealGeo = trackGeo(new THREE.CylinderGeometry(13.5, 13.5, 2.5, 14));
      lowerSealGeo.rotateX(Math.PI * 0.5);

      const damperBodyGeo = trackGeo(new THREE.CylinderGeometry(20, 20, 235, 16));
      const bumpStopGeo = trackGeo(new THREE.CylinderGeometry(15.5, 19, 28, 14));
      const shaftGeo = trackGeo(new THREE.CylinderGeometry(8.5, 8.5, 340, 12));
      const collarGeo = trackGeo(new THREE.CylinderGeometry(33, 33, 14, 16));
      const lockGeo = trackGeo(new THREE.CylinderGeometry(31, 31, 8, 16));

      // Upper turret compliant twin elastomer donut mount geometries
      const donutBushGeo = trackGeo(new THREE.CylinderGeometry(21, 21, 12, 16));
      const cupWasherLowGeo = trackGeo(new THREE.CylinderGeometry(24, 21, 4, 16));
      const cupWasherTopGeo = trackGeo(new THREE.CylinderGeometry(21, 24, 4, 16));
      const topSleeveGeo = trackGeo(new THREE.CylinderGeometry(12.5, 12.5, 28, 14));
      const topNylocGeo = trackGeo(new THREE.CylinderGeometry(14, 14, 9, 6));

      const springStaticLen = 261;
      let springGeo: THREE.TubeGeometry | null = null;
      if (hasCoilSpring) {
        const helixPts: THREE.Vector3[] = [];
        const turns = 8.5;
        const springR = 30;
        for (let i = 0; i <= 96; i++) {
          const t = i / 96;
          const a = t * turns * Math.PI * 2;
          helixPts.push(
            new THREE.Vector3(Math.cos(a) * springR, t * springStaticLen, Math.sin(a) * springR)
          );
        }
        springGeo = trackGeo(
          new THREE.TubeGeometry(new THREE.CatmullRomCurve3(helixPts), 96, 5.2, 7, false)
        );
      }

      for (const sideZ of [shockSideZ, -shockSideZ]) {
        const sideSign = sideZ > 0 ? 1 : -1;
        const sideTag = sideZ < 0 ? 'left' : 'right';
        const turretGroup = new THREE.Group();
        turretGroup.position.set(axleCenterX - 24, axleCenterY + 45, sideZ);

        let pHighFixed: THREE.Vector3;

        if (isRoundTurrets) {
          turretGroup.name = `escort-rear-turret-round-${sideTag}`;
          // Tilt top of cylinder inward toward vehicle Z=0 centreline (-sideSign around +X)
          turretGroup.rotation.x = -sideSign * roundTurretTiltRad;

          const tubeMesh = new THREE.Mesh(roundTubeGeo, matTurretTube);
          tubeMesh.position.y = roundTurretHeight * 0.5;
          const topCap = new THREE.Mesh(roundTopCapGeo, matBracketSteel);
          topCap.position.y = roundTurretHeight;
          const topDoubler = new THREE.Mesh(roundTopDoublerGeo, matBracketSteel);
          topDoubler.position.y = roundTurretHeight + 4;
          const topCarrier = new THREE.Mesh(turretCarrierGeo, matBracketSteel);
          topCarrier.position.y = roundTurretHeight + 5;
          const baseFlange = new THREE.Mesh(roundBaseFlangeGeo, matBracketSteel);
          baseFlange.position.y = 4;
          const gussetF = new THREE.Mesh(roundGussetGeo, matBracketSteel);
          gussetF.position.set(roundTurretRadius + 2, 29, 0);
          const gussetR = new THREE.Mesh(roundGussetGeo, matBracketSteel);
          gussetR.position.set(-(roundTurretRadius + 2), 29, 0);

          turretGroup.add(tubeMesh, topCap, topDoubler, topCarrier, baseFlange, gussetF, gussetR);

          pHighFixed = new THREE.Vector3(
            axleCenterX - 24,
            axleCenterY + 45 + roundTurretHeight * Math.cos(roundTurretTiltRad),
            sideZ - sideSign * roundTurretHeight * Math.sin(roundTurretTiltRad)
          );
        } else {
          turretGroup.name = `escort-rear-turret-square-${sideTag}`;
          const cheekL = new THREE.Mesh(turretCheekGeo, matTurretSteel);
          cheekL.position.z = 51;
          const cheekR = new THREE.Mesh(turretCheekGeo, matTurretSteel);
          cheekR.position.z = -54;
          const topCap = new THREE.Mesh(turretTopGeo, matBracketSteel);
          topCap.position.set(0, 392, 0);
          const topCarrier = new THREE.Mesh(turretCarrierGeo, matBracketSteel);
          topCarrier.position.set(0, 392, 0);
          const rearFlange = new THREE.Mesh(turretFlangeGeo, matTurretSteel);
          rearFlange.position.set(-60, 195, 0);
          turretGroup.add(cheekL, cheekR, topCap, topCarrier, rearFlange);

          pHighFixed = new THREE.Vector3(axleCenterX - 24, axleCenterY + 437, sideZ);
        }
        cageRoot.add(turretGroup);

        const pLowStatic = new THREE.Vector3(axleCenterX - 30, axleCenterY - 26, sideZ);

        const clevisGroup = new THREE.Group();
        clevisGroup.position.set(axleCenterX - 28, axleCenterY - 12, sideZ);
        const earL = new THREE.Mesh(clevisEarGeo, matBracketSteel);
        earL.position.z = 23;
        const earR = new THREE.Mesh(clevisEarGeo, matBracketSteel);
        earR.position.z = -27;
        const pin = new THREE.Mesh(clevisPinGeo, matGoldCad);
        pin.position.set(-2, -14, 0);
        const cNut = new THREE.Mesh(clevisNutGeo, matGoldCad);
        cNut.position.set(-2, -14, 29);
        const cSpacers = new THREE.Mesh(clevisSpacerGeo, matBilletSilver);
        cSpacers.position.set(-2, -14, 0);
        const cBall = new THREE.Mesh(clevisBallGeo, matChrome);
        cBall.position.set(-2, -14, 0);
        clevisGroup.add(earL, earR, pin, cNut, cSpacers, cBall);
        rearAxleParent.add(clevisGroup);

        const shockGroup = new THREE.Group();
        shockGroup.position.copy(pLowStatic);

        const lowerEye = new THREE.Mesh(lowerEyeGeo, matBilletSilver);
        const lowerSealA = new THREE.Mesh(lowerSealGeo, matRubberBush);
        lowerSealA.position.z = 8.6;
        const lowerSealB = new THREE.Mesh(lowerSealGeo, matRubberBush);
        lowerSealB.position.z = -8.6;
        shockGroup.add(lowerEye, lowerSealA, lowerSealB);

        const damperBody = new THREE.Mesh(damperBodyGeo, matDamperBody);
        damperBody.position.y = 134.5;
        const bumpStop = new THREE.Mesh(bumpStopGeo, matPolyBump);
        bumpStop.position.y = 266;
        shockGroup.add(damperBody, bumpStop);

        const staticDist = pHighFixed.distanceTo(pLowStatic);
        const shaft = new THREE.Mesh(shaftGeo, matChrome);
        shaft.position.y = staticDist - 152;
        shockGroup.add(shaft);

        let collarTop: THREE.Mesh | null = null;
        let spring: THREE.Mesh | null = null;
        if (hasCoilSpring && springGeo) {
          const lockRing = new THREE.Mesh(lockGeo, matGoldCad);
          lockRing.position.y = 136;
          const collarBot = new THREE.Mesh(collarGeo, matGoldCad);
          collarBot.position.y = 148;
          collarTop = new THREE.Mesh(collarGeo, matBilletSilver);
          collarTop.position.y = staticDist - 42;
          spring = new THREE.Mesh(springGeo, matSpringBlue);
          spring.position.y = 154;
          shockGroup.add(lockRing, collarBot, collarTop, spring);
        }

        const topBushingGroup = new THREE.Group();
        topBushingGroup.position.y = staticDist;
        const cupLow = new THREE.Mesh(cupWasherLowGeo, matGoldCad);
        cupLow.position.y = -22;
        const bushLow = new THREE.Mesh(donutBushGeo, matRubberBush);
        bushLow.position.y = -14;
        const crushSleeve = new THREE.Mesh(topSleeveGeo, matChrome);
        crushSleeve.position.y = -3;
        const bushTop = new THREE.Mesh(donutBushGeo, matRubberBush);
        bushTop.position.y = 8;
        const cupTop = new THREE.Mesh(cupWasherTopGeo, matGoldCad);
        cupTop.position.y = 15;
        const nyloc = new THREE.Mesh(topNylocGeo, matGoldCad);
        nyloc.position.y = 21;
        topBushingGroup.add(cupLow, bushLow, crushSleeve, bushTop, cupTop, nyloc);
        shockGroup.add(topBushingGroup);

        cageRoot.add(shockGroup);
        rearShocks.push({
          pLowStatic,
          pHighFixed,
          group: shockGroup,
          shaft,
          collarTop,
          topBushingGroup,
          spring,
          springStaticLen,
          shaftOffsetFromHigh: 152,
        });
      }
    } else {
      // Standard Escort Mk1/Mk2 Inclined Non-Coilover Rear Telescopic Dampers (no turrets)
      const stdTubeGeo = trackGeo(new THREE.CylinderGeometry(17, 17, 178, 14));
      const stdBumpGeo = trackGeo(new THREE.CylinderGeometry(13, 16, 18, 12));
      const stdShaftGeo = trackGeo(new THREE.CylinderGeometry(7.5, 7.5, 215, 10));
      const stdEyeGeo = trackGeo(new THREE.CylinderGeometry(14, 14, 24, 14));
      stdEyeGeo.rotateX(Math.PI * 0.5);
      const stdEyeBushGeo = trackGeo(new THREE.CylinderGeometry(10, 10, 26, 12));
      stdEyeBushGeo.rotateX(Math.PI * 0.5);
      const stdStudGeo = trackGeo(new THREE.CylinderGeometry(6.5, 6.5, 34, 10));
      stdStudGeo.rotateX(Math.PI * 0.5);
      const stdNutGeo = trackGeo(new THREE.CylinderGeometry(10, 10, 7, 6));
      stdNutGeo.rotateX(Math.PI * 0.5);
      const stdBootMountGeo = trackGeo(new THREE.BoxGeometry(62, 16, 62));
      const stdBootCheekGeo = trackGeo(new THREE.BoxGeometry(58, 36, 4));
      const donutBushGeo = trackGeo(new THREE.CylinderGeometry(18, 18, 10, 14));
      const topNylocGeo = trackGeo(new THREE.CylinderGeometry(12, 12, 8, 6));

      for (const sign of [1, -1] as const) {
        const pLowStatic = new THREE.Vector3(axleCenterX - 28, axleCenterY - 54, sign * 415);
        const pHighFixed = new THREE.Vector3(axleCenterX - 75, rideHeightMm + 415, sign * 365);

        // Underfloor / boot crossmember upper damper bracket
        const bootMount = new THREE.Group();
        bootMount.position.copy(pHighFixed);
        const topPlate = new THREE.Mesh(stdBootMountGeo, matBracketSteel);
        topPlate.position.y = 8;
        const cheekA = new THREE.Mesh(stdBootCheekGeo, matBracketSteel);
        cheekA.position.set(0, -10, 28);
        const cheekB = new THREE.Mesh(stdBootCheekGeo, matBracketSteel);
        cheekB.position.set(0, -10, -28);
        bootMount.add(topPlate, cheekA, cheekB);
        cageRoot.add(bootMount);

        // Lower shock stud welded on axle leaf-spring U-bolt plate
        const stud = new THREE.Mesh(stdStudGeo, matGoldCad);
        stud.position.set(pLowStatic.x, pLowStatic.y, pLowStatic.z + sign * 8);
        const studNut = new THREE.Mesh(stdNutGeo, matGoldCad);
        studNut.position.set(pLowStatic.x, pLowStatic.y, pLowStatic.z - sign * 15);
        rearAxleParent.add(stud, studNut);

        const shockGroup = new THREE.Group();
        shockGroup.position.copy(pLowStatic);
        const eye = new THREE.Mesh(stdEyeGeo, matDamperBody);
        const eyeBush = new THREE.Mesh(stdEyeBushGeo, matRubberBush);
        const body = new THREE.Mesh(stdTubeGeo, matDamperBody);
        body.position.y = 103;
        const bump = new THREE.Mesh(stdBumpGeo, matPolyBump);
        bump.position.y = 201;

        const staticDist = pHighFixed.distanceTo(pLowStatic);
        const shaft = new THREE.Mesh(stdShaftGeo, matChrome);
        shaft.position.y = staticDist - 108;

        const topBushingGroup = new THREE.Group();
        topBushingGroup.position.y = staticDist;
        const bushLow = new THREE.Mesh(donutBushGeo, matRubberBush);
        bushLow.position.y = -8;
        const bushTop = new THREE.Mesh(donutBushGeo, matRubberBush);
        bushTop.position.y = 16;
        const nyloc = new THREE.Mesh(topNylocGeo, matGoldCad);
        nyloc.position.y = 24;
        topBushingGroup.add(bushLow, bushTop, nyloc);

        shockGroup.add(eye, eyeBush, body, bump, shaft, topBushingGroup);
        cageRoot.add(shockGroup);

        rearShocks.push({
          pLowStatic,
          pHighFixed,
          group: shockGroup,
          shaft,
          collarTop: null,
          topBushingGroup,
          spring: null,
          springStaticLen: 1,
          shaftOffsetFromHigh: 108,
        });
      }
    }

    // Sec 5.5 Rear Semi-Elliptic Leaf Springs OR Rally Parabolic Slipper Springs + Roller Boxes + Anti-Tramp Bars
    if (rearSpringType === 'slipper-leaf' || rearSpringType === 'standard-leaf') {
      const isSlipper = rearSpringType === 'slipper-leaf';
      const frontEyeX = axleCenterX + 515;
      const frontEyeY = rideHeightMm + 125;
      const axlePadStaticX = axleCenterX;
      const axlePadStaticY = axleCenterY - 46;
      const rearSpan = 650;
      const rearEndX = axleCenterX - rearSpan;
      const rearRollerY = rideHeightMm + 216;
      const rearShackleTopX = axleCenterX - 650;
      const rearShackleTopY = rideHeightMm + 238;
      const shackleLen = 80;

      const fHangerCheekShape = new THREE.Shape();
      fHangerCheekShape.moveTo(-42, 46);
      fHangerCheekShape.lineTo(42, 46);
      fHangerCheekShape.lineTo(28, -22);
      fHangerCheekShape.absarc(0, 0, 24, Math.PI * 1.8, Math.PI * 1.2, true);
      fHangerCheekShape.lineTo(-42, 46);
      const fHangerCheekGeo = trackGeo(
        new THREE.ExtrudeGeometry(fHangerCheekShape, { depth: 4, bevelEnabled: false })
      );
      const fHangerTopGeo = trackGeo(new THREE.BoxGeometry(92, 5, 76));
      const springEyeGeo = trackGeo(new THREE.CylinderGeometry(19, 19, 60, 16));
      springEyeGeo.rotateX(Math.PI * 0.5);
      const eyeBushGeo = trackGeo(new THREE.CylinderGeometry(12, 12, 64, 14));
      eyeBushGeo.rotateX(Math.PI * 0.5);
      const eyeBoltGeo = trackGeo(new THREE.CylinderGeometry(6.5, 6.5, 92, 10));
      eyeBoltGeo.rotateX(Math.PI * 0.5);
      const eyeNutGeo = trackGeo(new THREE.CylinderGeometry(10.5, 10.5, 8, 6));
      eyeNutGeo.rotateX(Math.PI * 0.5);

      const uBoltSaddleGeo = trackGeo(new THREE.BoxGeometry(104, 12, 92));
      const uBoltTopCapGeo = trackGeo(new THREE.BoxGeometry(84, 14, 78));
      const uBoltLegGeo = trackGeo(new THREE.CylinderGeometry(5.5, 5.5, 96, 10));
      const uBoltNutGeo = trackGeo(new THREE.CylinderGeometry(9.5, 9.5, 7, 6));
      const clipStrapGeo = trackGeo(new THREE.BoxGeometry(20, 44, 68));

      // Slipper roller box geometries
      const slipperSideGeo = trackGeo(new THREE.BoxGeometry(132, 76, 4));
      const slipperTopGeo = trackGeo(new THREE.BoxGeometry(136, 5, 74));
      const slipperRollerGeo = trackGeo(new THREE.CylinderGeometry(15, 15, 62, 16));
      slipperRollerGeo.rotateX(Math.PI * 0.5);
      const rollerPinGeo = trackGeo(new THREE.CylinderGeometry(6, 6, 84, 10));
      rollerPinGeo.rotateX(Math.PI * 0.5);

      // Standard rear shackle geometries
      const shackleCheekGeo = trackGeo(new THREE.BoxGeometry(28, shackleLen + 26, 4));
      const shackleTopEarGeo = trackGeo(new THREE.BoxGeometry(58, 42, 4));

      for (const sign of [1, -1] as const) {
        const springZ = sign * 450;

        // A. Welded Front Chassis Spring Hanger Box + Eye + M12 Bolt
        const fhGrp = new THREE.Group();
        fhGrp.position.set(frontEyeX, frontEyeY, springZ);
        const fEarOut = new THREE.Mesh(fHangerCheekGeo, matBracketSteel);
        fEarOut.position.z = 34;
        const fEarIn = new THREE.Mesh(fHangerCheekGeo, matBracketSteel);
        fEarIn.position.z = -38;
        const fTop = new THREE.Mesh(fHangerTopGeo, matBracketSteel);
        fTop.position.set(0, 46, 0);
        const fEye = new THREE.Mesh(springEyeGeo, matLeafSteel);
        const fBush = new THREE.Mesh(eyeBushGeo, matRubberBush);
        const fBolt = new THREE.Mesh(eyeBoltGeo, matGoldCad);
        const fNut = new THREE.Mesh(eyeNutGeo, matGoldCad);
        fNut.position.z = sign * 43;
        fhGrp.add(fEarOut, fEarIn, fTop, fEye, fBush, fBolt, fNut);
        cageRoot.add(fhGrp);

        // B. Axle Underslung U-Bolt Saddle Plate + Top Pad + 4x M12 U-Bolt Legs (inside rearAxleParent)
        const saddle = new THREE.Mesh(uBoltSaddleGeo, matBracketSteel);
        saddle.position.set(axleCenterX, axlePadStaticY - 20, springZ);
        const topPad = new THREE.Mesh(uBoltTopCapGeo, matBracketSteel);
        topPad.position.set(axleCenterX, axleCenterY + 34, springZ);
        rearAxleParent.add(saddle, topPad);
        for (const ux of [-36, 36]) {
          for (const uz of [-36, 36]) {
            const leg = new THREE.Mesh(uBoltLegGeo, matGoldCad);
            leg.position.set(axleCenterX + ux, axleCenterY + 2, springZ + uz);
            const uNut = new THREE.Mesh(uBoltNutGeo, matGoldCad);
            uNut.position.set(axleCenterX + ux, axlePadStaticY - 29, springZ + uz);
            rearAxleParent.add(leg, uNut);
          }
        }

        // C. Rear Chassis Mount: Slipper Roller Box OR Twin-Plate Shackle Hanger
        let shackleGroup: THREE.Group | null = null;
        let rearEyeMesh: THREE.Mesh | null = null;
        if (isSlipper) {
          const boxGrp = new THREE.Group();
          boxGrp.position.set(rearEndX, rearRollerY, springZ);
          const sOut = new THREE.Mesh(slipperSideGeo, matTurretSteel);
          sOut.position.z = 34;
          const sIn = new THREE.Mesh(slipperSideGeo, matTurretSteel);
          sIn.position.z = -34;
          const sTop = new THREE.Mesh(slipperTopGeo, matBracketSteel);
          sTop.position.set(0, 38, 0);
          boxGrp.add(sOut, sIn, sTop);

          for (const rx of [-22, 22]) {
            const roller = new THREE.Mesh(slipperRollerGeo, matBronzeRoller);
            roller.position.set(rx, 0, 0);
            const rPin = new THREE.Mesh(rollerPinGeo, matGoldCad);
            rPin.position.set(rx, 0, 0);
            const rNut = new THREE.Mesh(eyeNutGeo, matGoldCad);
            rNut.position.set(rx, 0, sign * 40);
            boxGrp.add(roller, rPin, rNut);
          }
          cageRoot.add(boxGrp);
        } else {
          const topHanger = new THREE.Group();
          topHanger.position.set(rearShackleTopX, rearShackleTopY, springZ);
          const hOut = new THREE.Mesh(shackleTopEarGeo, matBracketSteel);
          hOut.position.z = 35;
          const hIn = new THREE.Mesh(shackleTopEarGeo, matBracketSteel);
          hIn.position.z = -35;
          const hBush = new THREE.Mesh(eyeBushGeo, matRubberBush);
          const hBolt = new THREE.Mesh(eyeBoltGeo, matGoldCad);
          const hNut = new THREE.Mesh(eyeNutGeo, matGoldCad);
          hNut.position.z = sign * 43;
          topHanger.add(hOut, hIn, hBush, hBolt, hNut);
          cageRoot.add(topHanger);

          shackleGroup = new THREE.Group();
          shackleGroup.position.set(rearShackleTopX, rearShackleTopY, springZ);
          const plOut = new THREE.Mesh(shackleCheekGeo, matBilletSilver);
          plOut.position.set(0, -shackleLen * 0.5, 34);
          const plIn = new THREE.Mesh(shackleCheekGeo, matBilletSilver);
          plIn.position.set(0, -shackleLen * 0.5, -34);
          const botBolt = new THREE.Mesh(eyeBoltGeo, matGoldCad);
          botBolt.position.set(0, -shackleLen, 0);
          const botNut = new THREE.Mesh(eyeNutGeo, matGoldCad);
          botNut.position.set(0, -shackleLen, sign * 43);
          const botBush = new THREE.Mesh(eyeBushGeo, matRubberBush);
          botBush.position.set(0, -shackleLen, 0);
          shackleGroup.add(plOut, plIn, botBolt, botNut, botBush);
          cageRoot.add(shackleGroup);

          rearEyeMesh = new THREE.Mesh(springEyeGeo, matLeafSteel);
          rearEyeMesh.position.set(rearShackleTopX, rearShackleTopY - shackleLen, springZ);
          cageRoot.add(rearEyeMesh);
        }

        // D. Multi-Leaf / 2-Leaf Parabolic Spring Pack Ribbons (Zero-GC in-place BufferGeometry)
        const leafDefs = isSlipper
          ? [
              { uMin: 0, uMax: 1, thick: 9.5, yOffset: 0 },
              { uMin: 0.14, uMax: 0.78, thick: 8.5, yOffset: -9.8 },
            ]
          : [
              { uMin: 0, uMax: 1, thick: 8.0, yOffset: 0 },
              { uMin: 0.1, uMax: 0.9, thick: 7.5, yOffset: -8.6 },
              { uMin: 0.22, uMax: 0.78, thick: 7.0, yOffset: -16.6 },
              { uMin: 0.34, uMax: 0.64, thick: 7.0, yOffset: -24.4 },
            ];

        const leaves: LeafPackDyn['leaves'] = [];
        for (const ld of leafDefs) {
          const lGeo = createLeafRibbonGeo();
          const lMesh = new THREE.Mesh(lGeo, matLeafSteel);
          lMesh.position.z = springZ;
          lMesh.castShadow = !isSoftwareGl;
          cageRoot.add(lMesh);
          leaves.push({ geom: lGeo, ...ld });
        }

        // Rebound strap clip on standard multi-leaf pack
        if (!isSlipper) {
          const clip = new THREE.Mesh(clipStrapGeo, matBilletSilver);
          clip.position.set(axleCenterX + 190, axlePadStaticY - 12, springZ);
          rearAxleParent.add(clip);
        }

        leafPacks.push({
          mode: isSlipper ? 'slipper-leaf' : 'standard-leaf',
          frontEyeX,
          frontEyeY,
          axlePadStaticX,
          axlePadStaticY,
          rearFixedX: isSlipper ? rearEndX : rearShackleTopX,
          rearFixedY: isSlipper ? rearRollerY - 19 : rearShackleTopY,
          rearRollerY: rearRollerY - 19,
          rearSpan,
          shackleLen,
          shackleGroup,
          rearEyeMesh,
          leaves,
        });
      }

      // E. Slipper Anti-Tramp Bars (TR1/TR2) Brackets & Articulating Rose-Joints
      if (isSlipper && trAxL && trAxR && trChL && trChR) {
        const trampPairs: Array<[CageNode, CageNode]> = [
          [trAxL, trChL],
          [trAxR, trChR],
        ];
        const chBrkGeo = trackGeo(new THREE.BoxGeometry(58, 52, 4));
        const axEarGeo = trackGeo(new THREE.BoxGeometry(54, 44, 4));

        for (const [aNode, cNode] of trampPairs) {
          const pA = toSceneVec(aNode, unitScale, rideHeightMm);
          const pC = toSceneVec(cNode, unitScale, rideHeightMm);

          // Forward chassis anti-tramp bracket hanging from chassis rail
          const cGrp = new THREE.Group();
          cGrp.position.copy(pC);
          const cOut = new THREE.Mesh(chBrkGeo, matBracketSteel);
          cOut.position.set(0, 12, 23);
          const cIn = new THREE.Mesh(chBrkGeo, matBracketSteel);
          cIn.position.set(0, 12, -23);
          cGrp.add(cOut, cIn);
          cageRoot.add(cGrp);

          // Axle lower anti-tramp bracket ears on U-bolt saddle
          const aGrp = new THREE.Group();
          aGrp.position.copy(pA);
          const aOut = new THREE.Mesh(axEarGeo, matBracketSteel);
          aOut.position.set(0, 6, 23);
          const aIn = new THREE.Mesh(axEarGeo, matBracketSteel);
          aIn.position.set(0, 6, -23);
          aGrp.add(aOut, aIn);
          rearAxleParent.add(aGrp);

          const axleHandle = addRoseJointEnd(pA, pC.clone().sub(pA), 'z', 44, cageRoot, 'standard');
          const chassisHandle = addRoseJointEnd(pC, pA.clone().sub(pC), 'z', 44, cageRoot, 'standard');
          antiTrampHandles.push({
            axleHandle,
            chassisHandle,
            pAxleStatic: pA,
            pChassisFixed: pC,
          });
        }
      }
    }
  }

  // -------------------------------------------------------------------------
  // 3. Sec 5.11 Profiled 4-Link Axle Brackets + Folded Cockpit Arm Boxes + Rose Joints
  // -------------------------------------------------------------------------
  if (axLL && axUL && axLR && axUR) {
    const sidePairs = [
      { low: toSceneVec(axLL, unitScale, rideHeightMm), up: toSceneVec(axUL, unitScale, rideHeightMm) },
      { low: toSceneVec(axLR, unitScale, rideHeightMm), up: toSceneVec(axUR, unitScale, rideHeightMm) },
    ];

    const pRefL = sidePairs[0].low;
    const pRefU = sidePairs[0].up;
    const dy = pRefU.y - pRefL.y;

    const cheekShape = new THREE.Shape();
    cheekShape.moveTo(-42, 38 - 34);
    cheekShape.lineTo(-10, -28);
    cheekShape.lineTo(28, -28);
    cheekShape.lineTo(30, dy + 26);
    cheekShape.lineTo(-8, dy + 28);
    cheekShape.lineTo(-40, 38 + 34);
    cheekShape.absarc(0, 38, 33, Math.PI * 0.6, Math.PI * 1.4, false);
    cheekShape.closePath();

    const cheekGeo = trackGeo(
      new THREE.ExtrudeGeometry(cheekShape, { depth: 4, bevelEnabled: false })
    );
    const bridgeGeo = trackGeo(new THREE.BoxGeometry(6, dy + 38, 46));

    for (const pair of sidePairs) {
      const grp = new THREE.Group();
      grp.position.set(pair.low.x, pair.low.y, pair.low.z);
      const cL = new THREE.Mesh(cheekGeo, matBracketSteel);
      cL.position.z = 23;
      const cR = new THREE.Mesh(cheekGeo, matBracketSteel);
      cR.position.z = -27;
      const frontWeb = new THREE.Mesh(bridgeGeo, matBracketSteel);
      frontWeb.position.set(-18, dy * 0.5, 0);
      grp.add(cL, cR, frontWeb);
      rearAxleParent.add(grp);
    }
  }

  // Folded 16 SWG 4-Link Cockpit Boxes (LK_LL/LK_UL & LK_LR/LK_UR)
  if (lkLL && lkUL && lkLR && lkUR) {
    const boxPairs = [
      { low: toSceneVec(lkLL, unitScale, rideHeightMm), up: toSceneVec(lkUL, unitScale, rideHeightMm) },
      { low: toSceneVec(lkLR, unitScale, rideHeightMm), up: toSceneVec(lkUR, unitScale, rideHeightMm) },
    ];
    const dy = boxPairs[0].up.y - boxPairs[0].low.y;
    const boxCheekShape = new THREE.Shape();
    boxCheekShape.moveTo(-48, -28);
    boxCheekShape.lineTo(145, -28);
    boxCheekShape.lineTo(155, 42);
    boxCheekShape.lineTo(28, dy + 32);
    boxCheekShape.lineTo(-48, dy + 28);
    boxCheekShape.closePath();

    const boxCheekGeo = trackGeo(
      new THREE.ExtrudeGeometry(boxCheekShape, { depth: 2.5, bevelEnabled: false })
    );
    const boxTopFlangeGeo = trackGeo(new THREE.BoxGeometry(165, 3, 72));
    const boxFrontPlateGeo = trackGeo(new THREE.BoxGeometry(3, dy + 54, 56));

    for (const bp of boxPairs) {
      const grp = new THREE.Group();
      grp.position.set(bp.low.x, bp.low.y, bp.low.z);
      const sideL = new THREE.Mesh(boxCheekGeo, matTurretSteel);
      sideL.position.z = 26;
      const sideR = new THREE.Mesh(boxCheekGeo, matTurretSteel);
      sideR.position.z = -28.5;
      const topFlange = new THREE.Mesh(boxTopFlangeGeo, matTurretSteel);
      topFlange.position.set(35, dy + 30, 0);
      const frontCap = new THREE.Mesh(boxFrontPlateGeo, matTurretSteel);
      frontCap.position.set(148, dy * 0.45, 0);
      grp.add(sideL, sideR, topFlange, frontCap);
      cageRoot.add(grp);
    }
  }

  // Rose-Joint Rod Ends at all 8 4-Link Attachment Nodes
  if (axLL && lkLL && axUL && lkUL && axLR && lkLR && axUR && lkUR) {
    const linkPairs: Array<[CageNode, CageNode]> = [
      [axLL, lkLL],
      [axUL, lkUL],
      [axLR, lkLR],
      [axUR, lkUR],
    ];
    for (const [aNode, fNode] of linkPairs) {
      const pA = toSceneVec(aNode, unitScale, rideHeightMm);
      const pF = toSceneVec(fNode, unitScale, rideHeightMm);
      const aToF = pF.clone().sub(pA);
      const fToA = pA.clone().sub(pF);
      const axleHandle = addRoseJointEnd(pA, aToF, 'z', 46, cageRoot, 'hd-half-inch');
      const chassisHandle = addRoseJointEnd(pF, fToA, 'z', 50, cageRoot, 'hd-half-inch');
      fourLinkHandles.push({
        axleHandle,
        chassisHandle,
        pAxleStatic: pA,
        pChassisFixed: pF,
      });
    }
  }

  // -------------------------------------------------------------------------
  // 4. Rear Lateral Locator Brackets: 6-Link Watts Linkage OR 5-Link Panhard
  // -------------------------------------------------------------------------
  const rearAxRef = pAxleCenterRef ? pAxleCenterRef.x : -1000;
  const getRearRailBottomY = (xPos: number): number => {
    const xCrown = rearAxRef - 95;
    const xTail = rearAxRef - 755;
    const t = THREE.MathUtils.clamp((xCrown - xPos) / Math.max(1, xCrown - xTail), 0, 1);
    const railCenterY = THREE.MathUtils.lerp(rideHeightMm + 320, rideHeightMm + 275, t);
    return railCenterY - 37;
  };

  if (isWattsLinkage && wlChL && wlChR && wlTop && wlBot && wlPiv) {
    const pChL = toSceneVec(wlChL, unitScale, rideHeightMm);
    const pChR = toSceneVec(wlChR, unitScale, rideHeightMm);
    const pTop = toSceneVec(wlTop, unitScale, rideHeightMm);
    const pBot = toSceneVec(wlBot, unitScale, rideHeightMm);
    const pPiv = toSceneVec(wlPiv, unitScale, rideHeightMm);

    // A. Central Atlas Diff Cover Watts Housing, Gussets & Bearing Carrier (all fixed parts sit >= +21 mm forward of pPiv.x so rocker pivots 360° collision-free)
    const diffBackX = rearAxRef - 102;
    const diffCoverGeo = trackGeo(new THREE.CylinderGeometry(102, 114, 18, 20));
    diffCoverGeo.rotateZ(Math.PI * 0.5);
    const diffCover = new THREE.Mesh(diffCoverGeo, matBracketSteel);
    diffCover.position.set(diffBackX + 4, pPiv.y, pPiv.z);
    rearAxleParent.add(diffCover);

    // Fixed bearing carrier housing centered at pPiv (y,z), spanning local x = +21..+43 (strictly forward of rocker)
    const carrierLen = Math.max(22, diffBackX - (pPiv.x + 21) + 4);
    const carrierGeo = trackGeo(new THREE.CylinderGeometry(22, 22, carrierLen, 16));
    carrierGeo.rotateZ(Math.PI * 0.5);
    const carrier = new THREE.Mesh(carrierGeo, matBracketSteel);
    carrier.position.set(pPiv.x + 21 + carrierLen * 0.5, pPiv.y, pPiv.z);
    rearAxleParent.add(carrier);

    // Twin gusset cheeks from diff cover back to bearing carrier (x = +24..diffBackX local, clear behind rocker)
    const gussetFrontX = Math.max(46, diffBackX - pPiv.x + 4);
    const pivCheekShape = new THREE.Shape();
    pivCheekShape.moveTo(24, -22);
    pivCheekShape.lineTo(gussetFrontX, -52);
    pivCheekShape.lineTo(gussetFrontX, 52);
    pivCheekShape.lineTo(24, 22);
    pivCheekShape.closePath();
    const pivCheekGeo = trackGeo(
      new THREE.ExtrudeGeometry(pivCheekShape, { depth: 5, bevelEnabled: false })
    );
    for (const dz of [-18, 13]) {
      const pc = new THREE.Mesh(pivCheekGeo, matBracketSteel);
      pc.position.set(pPiv.x, pPiv.y, pPiv.z + dz);
      rearAxleParent.add(pc);
    }

    // Hardened thrust washer separating fixed bearing housing (+21) from rotating rocker boss (+19)
    const thrustGeo = trackGeo(new THREE.CylinderGeometry(18, 18, 2, 16));
    thrustGeo.rotateZ(Math.PI * 0.5);
    const thrustWasher = new THREE.Mesh(thrustGeo, matChrome);
    thrustWasher.position.set(pPiv.x + 20, pPiv.y, pPiv.z);
    rearAxleParent.add(thrustWasher);

    // B. Articulating Billet Watts Bellcrank ("Propeller") centered at pPiv with Twin-Shear Top/Bottom Forks
    const armHalf = Math.max(55, Math.abs(pTop.y - pBot.y) * 0.5);
    const rockerShape = new THREE.Shape();
    rockerShape.moveTo(-22, 0);
    rockerShape.lineTo(-15, -armHalf);
    rockerShape.absarc(0, -armHalf, 15, Math.PI, Math.PI * 2, false);
    rockerShape.lineTo(22, 0);
    rockerShape.lineTo(15, armHalf);
    rockerShape.absarc(0, armHalf, 15, 0, Math.PI, false);
    rockerShape.closePath();

    // Main rocker spine sits at local x = +10..+19 (completely aft of fixed +21 carrier, forward of ±12 rod jaw)
    const rockerGeo = trackGeo(
      new THREE.ExtrudeGeometry(rockerShape, { depth: 9, bevelEnabled: false })
    );
    rockerGeo.rotateY(Math.PI * 0.5);

    const rockerBossGeo = trackGeo(new THREE.CylinderGeometry(20, 20, 12, 16));
    rockerBossGeo.rotateZ(Math.PI * 0.5);
    const spindleGeo = trackGeo(new THREE.CylinderGeometry(9.5, 9.5, 44, 14));
    spindleGeo.rotateZ(Math.PI * 0.5);
    const spindleNutGeo = trackGeo(new THREE.CylinderGeometry(14, 14, 8, 6));
    spindleNutGeo.rotateZ(Math.PI * 0.5);

    // Double-shear end fork cheeks straddling x = -12..+12 around WL_TOP / WL_BOT Rose joints
    const forkCheekGeo = trackGeo(new THREE.CylinderGeometry(15, 15, 5, 14));
    forkCheekGeo.rotateZ(Math.PI * 0.5);
    const forkBridgeGeo = trackGeo(new THREE.BoxGeometry(34, 8, 28));

    const rockerPivot = new THREE.Group();
    rockerPivot.position.copy(pPiv);

    const rocker = new THREE.Mesh(rockerGeo, matBilletSilver);
    rocker.position.set(10, 0, 0);
    const rockerBoss = new THREE.Mesh(rockerBossGeo, matBilletSilver);
    rockerBoss.position.set(13, 0, 0);
    const pivBolt = new THREE.Mesh(spindleGeo, matGoldCad);
    pivBolt.position.set(18, 0, 0);
    const pivNut = new THREE.Mesh(spindleNutGeo, matGoldCad);
    pivNut.position.set(3, 0, 0);
    rockerPivot.add(rocker, rockerBoss, pivBolt, pivNut);

    for (const endSign of [1, -1] as const) {
      const endY = endSign * armHalf;
      const earF = new THREE.Mesh(forkCheekGeo, matBilletSilver);
      earF.position.set(14.5, endY, 0);
      const earR = new THREE.Mesh(forkCheekGeo, matBilletSilver);
      earR.position.set(-14.5, endY, 0);
      // Outer tip bridge ties earF and earR around the outer end, keeping ±Z rod entry 100% open
      const bridge = new THREE.Mesh(forkBridgeGeo, matBilletSilver);
      bridge.position.set(0, endY + endSign * 14, 0);
      rockerPivot.add(earF, earR, bridge);
    }
    rearAxleParent.add(rockerPivot);

    // C. Left & Right Chassis Rail Watts Drop Towers
    const wTowerTopGeo = trackGeo(new THREE.BoxGeometry(66, 5, 92));
    for (const pTower of [pChL, pChR]) {
      const railBotY = getRearRailBottomY(pTower.x);
      const dropH = Math.max(42, railBotY - pTower.y);

      const towerSideShape = new THREE.Shape();
      towerSideShape.moveTo(-28, -28);
      towerSideShape.lineTo(28, -28);
      towerSideShape.lineTo(42, dropH);
      towerSideShape.lineTo(-42, dropH);
      towerSideShape.closePath();
      const wTowerGeo = trackGeo(
        new THREE.ExtrudeGeometry(towerSideShape, { depth: 3.5, bevelEnabled: false })
      );
      wTowerGeo.rotateY(Math.PI * 0.5);

      const grp = new THREE.Group();
      grp.position.copy(pTower);
      const tF = new THREE.Mesh(wTowerGeo, matBracketSteel);
      tF.position.x = 24;
      const tR = new THREE.Mesh(wTowerGeo, matBracketSteel);
      tR.position.x = -27.5;
      const tCap = new THREE.Mesh(wTowerTopGeo, matTurretSteel);
      tCap.position.y = dropH;
      grp.add(tF, tR, tCap);
      cageRoot.add(grp);
    }

    // D. Rose-Joint Rod Ends on WL1 & WL2 (24 mm inner jaw matching rocker end forks)
    const chLHandle = addRoseJointEnd(pChL, pTop.clone().sub(pChL), 'x', 46, cageRoot);
    const topHandle = addRoseJointEnd(pTop, pChL.clone().sub(pTop), 'x', 24, cageRoot);
    const chRHandle = addRoseJointEnd(pChR, pBot.clone().sub(pChR), 'x', 46, cageRoot);
    const botHandle = addRoseJointEnd(pBot, pChR.clone().sub(pBot), 'x', 24, cageRoot);

    wattsDyn = {
      rockerPivot,
      chLHandle,
      topHandle,
      chRHandle,
      botHandle,
      pChLFixed: pChL,
      pChRFixed: pChR,
      pPivStatic: pPiv,
      pTopStatic: pTop,
      pBotStatic: pBot,
      armHalf,
      rodSpan: Math.max(300, Math.abs(pChL.z - pTop.z)),
    };
  } else if (prCh && prAx) {
    // 5-Link Panhard Rod Drop Tower & Axle Clevis
    const pCh = toSceneVec(prCh, unitScale, rideHeightMm);
    const pAx = toSceneVec(prAx, unitScale, rideHeightMm);

    const railBotY = getRearRailBottomY(pCh.x);
    const panDropH = Math.max(58, railBotY - pCh.y);

    const panTowerShape = new THREE.Shape();
    panTowerShape.moveTo(30, panDropH);
    panTowerShape.lineTo(30, -24);
    panTowerShape.lineTo(0, -24);
    panTowerShape.absarc(0, 0, 24, -Math.PI * 0.5, -Math.PI - 0.32, true);
    panTowerShape.lineTo(-32, panDropH);
    panTowerShape.closePath();

    const panTowerCheekGeo = trackGeo(
      new THREE.ExtrudeGeometry(panTowerShape, { depth: 3.5, bevelEnabled: false })
    );
    panTowerCheekGeo.rotateY(Math.PI * 0.5);
    const panCapGeo = trackGeo(new THREE.BoxGeometry(66, 5, 74));
    const panWebGeo = trackGeo(new THREE.BoxGeometry(57, panDropH + 24, 4));

    const towerGrp = new THREE.Group();
    towerGrp.position.copy(pCh);
    const ptF = new THREE.Mesh(panTowerCheekGeo, matBracketSteel);
    ptF.position.x = 25;
    const ptR = new THREE.Mesh(panTowerCheekGeo, matBracketSteel);
    ptR.position.x = -28.5;
    const ptCap = new THREE.Mesh(panCapGeo, matTurretSteel);
    ptCap.position.set(0, panDropH + 2.5, 0);
    const ptWeb = new THREE.Mesh(panWebGeo, matTurretSteel);
    ptWeb.position.set(0, (panDropH - 24) * 0.5, -32);
    towerGrp.add(ptF, ptR, ptCap, ptWeb);
    cageRoot.add(towerGrp);

    // Axle Panhard Bracket inside rearAxleParent
    const dxAx = pAxleCenterRef ? pAxleCenterRef.x - pAx.x : 155;
    const dyAx = pAxleCenterRef ? pAxleCenterRef.y - pAx.y : -4;

    const axCheekShape = new THREE.Shape();
    axCheekShape.moveTo(-30, 24);
    axCheekShape.lineTo(-30, -24);
    axCheekShape.lineTo(0, -23);
    axCheekShape.absarc(0, 0, 23, -Math.PI * 0.5, Math.PI * 0.5, false);
    axCheekShape.lineTo(-30, 24);
    axCheekShape.closePath();
    const axCheekGeo = trackGeo(
      new THREE.ExtrudeGeometry(axCheekShape, { depth: 4, bevelEnabled: false })
    );
    axCheekGeo.rotateY(Math.PI * 0.5);

    const axSpineShape = new THREE.Shape();
    axSpineShape.moveTo(dxAx, dyAx + 33);
    axSpineShape.absarc(dxAx, dyAx, 33, Math.PI * 0.5, Math.PI * 1.5, false);
    axSpineShape.lineTo(-27, -24);
    axSpineShape.lineTo(-27, 24);
    axSpineShape.closePath();
    const axSpineGeo = trackGeo(
      new THREE.ExtrudeGeometry(axSpineShape, { depth: 5, bevelEnabled: false })
    );

    const axInnerArmShape = new THREE.Shape();
    axInnerArmShape.moveTo(dxAx, dyAx + 33);
    axInnerArmShape.absarc(dxAx, dyAx, 33, Math.PI * 0.5, Math.PI * 1.5, false);
    axInnerArmShape.lineTo(27, -23);
    axInnerArmShape.lineTo(27, 23);
    axInnerArmShape.closePath();
    const axInnerArmGeo = trackGeo(
      new THREE.ExtrudeGeometry(axInnerArmShape, { depth: 4, bevelEnabled: false })
    );

    const gussetSpan = Math.max(40, dxAx - 65);
    const axTopGussetGeo = trackGeo(new THREE.BoxGeometry(gussetSpan, 4, 48));

    const axClevisGrp = new THREE.Group();
    axClevisGrp.position.copy(pAx);
    const acFront = new THREE.Mesh(axCheekGeo, matBracketSteel);
    acFront.position.x = 23;
    const acRear = new THREE.Mesh(axCheekGeo, matBracketSteel);
    acRear.position.x = -27;
    const acSpine = new THREE.Mesh(axSpineGeo, matBracketSteel);
    acSpine.position.z = 26;
    const acInnerArm = new THREE.Mesh(axInnerArmGeo, matBracketSteel);
    acInnerArm.position.z = -18;
    const acWeb = new THREE.Mesh(axTopGussetGeo, matTurretSteel);
    acWeb.position.set(27 + gussetSpan * 0.5, 22 + (dyAx + 5) * 0.5, 6);
    acWeb.rotation.z = Math.atan2(dyAx + 9, Math.max(1, dxAx));
    axClevisGrp.add(acFront, acRear, acSpine, acInnerArm, acWeb);
    rearAxleParent.add(axClevisGrp);

    const chHandle = addRoseJointEnd(pCh, pAx.clone().sub(pCh), 'x', 50, cageRoot, 'hd-half-inch');
    const axHandle = addRoseJointEnd(pAx, pCh.clone().sub(pAx), 'x', 46, cageRoot, 'hd-half-inch');
    panhardHandles = {
      chHandle,
      axHandle,
      pChFixed: pCh,
      pAxStatic: pAx,
      staticLateralSpan: Math.max(400, Math.abs(pAx.z - pCh.z)),
    };
  }

  // -------------------------------------------------------------------------
  // 5. Front McPherson Strut Top Doubler Rings, Roller/Spherical Mounts & SB1 Clevises
  // -------------------------------------------------------------------------
  if (stL && stR) {
    const pSL = toSceneVec(stL, unitScale, rideHeightMm);
    const pSR = toSceneVec(stR, unitScale, rideHeightMm);

    const ringShape = new THREE.Shape();
    ringShape.absarc(0, 0, 68, 0, Math.PI * 2, false);
    const innerHole = new THREE.Path();
    innerHole.absarc(0, 0, 32, 0, Math.PI * 2, true);
    ringShape.holes.push(innerHole);

    const ringGeo = trackGeo(
      new THREE.ExtrudeGeometry(ringShape, { depth: 4, bevelEnabled: false })
    );
    ringGeo.rotateX(Math.PI * 0.5);

    const lugShape = new THREE.Shape();
    lugShape.moveTo(-24, 0);
    lugShape.lineTo(24, 0);
    lugShape.lineTo(14, 34);
    lugShape.lineTo(-14, 34);
    lugShape.closePath();
    const lugGeo = trackGeo(
      new THREE.ExtrudeGeometry(lugShape, { depth: 4, bevelEnabled: false })
    );
    lugGeo.rotateY(Math.PI * 0.5);

    const studGeo = trackGeo(new THREE.CylinderGeometry(5, 5, 18, 6));
    const nutCapGeo = trackGeo(new THREE.CylinderGeometry(8.5, 8.5, 7, 6));
    const boltGeo = trackGeo(new THREE.CylinderGeometry(5, 5, 42, 10));
    boltGeo.rotateZ(Math.PI * 0.5);

    const mountPlateShape = new THREE.Shape();
    mountPlateShape.absarc(0, 0, 64, 0, Math.PI * 2, false);
    const mountHole = new THREE.Path();
    mountHole.absarc(0, 0, 22, 0, Math.PI * 2, true);
    mountPlateShape.holes.push(mountHole);
    const mountPlateGeo = trackGeo(
      new THREE.ExtrudeGeometry(mountPlateShape, { depth: 12, bevelEnabled: false })
    );
    mountPlateGeo.rotateX(Math.PI * 0.5);

    const bearingRaceGeo = trackGeo(new THREE.CylinderGeometry(32, 32, 18, 20));
    const bearingInnerGeo = trackGeo(new THREE.CylinderGeometry(20, 20, 22, 16));
    const monoballCollarGeo = trackGeo(new THREE.SphereGeometry(18, 14, 12));
    const elastomerIsolatorGeo = trackGeo(new THREE.CylinderGeometry(38, 41, 9, 18));
    const rollerBallGeo = trackGeo(new THREE.SphereGeometry(3.8, 8, 6));
    const topStrutNutGeo = trackGeo(new THREE.CylinderGeometry(14, 14, 12, 6));

    for (const [idx, pS] of [pSL, pSR].entries()) {
      const grp = new THREE.Group();
      grp.position.copy(pS);

      const ring = new THREE.Mesh(ringGeo, matBracketSteel);
      ring.position.y = -20;
      grp.add(ring);

      const alloyMount = new THREE.Mesh(mountPlateGeo, matBilletSilver);
      alloyMount.position.y = -24;
      const raceRing = new THREE.Mesh(bearingRaceGeo, matAxleCase);
      raceRing.position.y = -26;
      const innerBoss = new THREE.Mesh(bearingInnerGeo, matChrome);
      innerBoss.position.y = -24;
      const monoball = new THREE.Mesh(monoballCollarGeo, matChrome);
      monoball.position.y = -24;
      const elastomerPad = new THREE.Mesh(elastomerIsolatorGeo, matRubberBush);
      elastomerPad.position.y = -34;
      const topNut = new THREE.Mesh(topStrutNutGeo, matGoldCad);
      topNut.position.y = -11;
      grp.add(alloyMount, raceRing, innerBoss, monoball, elastomerPad, topNut);

      for (let b = 0; b < 12; b++) {
        const ba = (b / 12) * Math.PI * 2;
        const ball = new THREE.Mesh(rollerBallGeo, matChrome);
        ball.position.set(Math.cos(ba) * 26, -18, Math.sin(ba) * 26);
        grp.add(ball);
      }

      for (let k = 0; k < 3; k++) {
        const ang = (k / 3) * Math.PI * 2 + 0.4;
        const sx = Math.cos(ang) * 51;
        const sz = Math.sin(ang) * 51;
        const st = new THREE.Mesh(studGeo, matGoldCad);
        st.position.set(sx, -22, sz);
        const nut = new THREE.Mesh(nutCapGeo, matChrome);
        nut.position.set(sx, -16, sz);
        grp.add(st, nut);
      }

      const lF = new THREE.Mesh(lugGeo, matBilletSilver);
      lF.position.set(14, -22, idx === 0 ? -18 : 18);
      const lR = new THREE.Mesh(lugGeo, matBilletSilver);
      lR.position.set(-18, -22, idx === 0 ? -18 : 18);
      const cBolt = new THREE.Mesh(boltGeo, matGoldCad);
      cBolt.position.set(0, 0, idx === 0 ? -18 : 18);
      grp.add(lF, lR, cBolt);
      cageRoot.add(grp);
    }
  }

  // -------------------------------------------------------------------------
  // 6. Rollcage 6"×6"×1/8" Rounded Corner Mounting Plinths & A-Pillar Tags
  // -------------------------------------------------------------------------
  const plinthShape = makeRoundedRectShape(152, 152, 24);
  const plinthGeo = trackGeo(
    new THREE.ExtrudeGeometry(plinthShape, { depth: 3.5, bevelEnabled: false })
  );
  plinthGeo.rotateX(Math.PI * 0.5);
  const m8Geo = trackGeo(new THREE.CylinderGeometry(5.5, 5.5, 8, 6));

  for (const id of ['ML', 'MR', 'FL', 'FR']) {
    const n = nodeById.get(id);
    if (!n) continue;
    const p = toSceneVec(n, unitScale, rideHeightMm);
    // ExtrudeGeometry rotated +PI/2 around X spans local y = -3.5..0, so +3.5 seats flush ON TOP of p.y
    const pMesh = new THREE.Mesh(plinthGeo, matBracketSteel);
    pMesh.name = `escort-cage-plinth-${id.toLowerCase()}`;
    pMesh.position.set(p.x, p.y + 3.5, p.z);
    cageRoot.add(pMesh);
    for (const dx of [-54, 54]) {
      for (const dz of [-54, 54]) {
        const b = new THREE.Mesh(m8Geo, matGoldCad);
        b.position.set(p.x + dx, p.y + 7.5, p.z + dz);
        cageRoot.add(b);
      }
    }
  }

  for (const id of ['RL', 'RR']) {
    const n = nodeById.get(id);
    if (!n) continue;
    const p = toSceneVec(n, unitScale, rideHeightMm);
    const pMesh = new THREE.Mesh(plinthGeo, matBracketSteel);
    pMesh.position.set(p.x, p.y, p.z);
    pMesh.rotation.z = -0.35;
    cageRoot.add(pMesh);
  }

  const tagGeo = trackGeo(new THREE.BoxGeometry(50, 26, 6));
  for (const id of ['ADL', 'ADR']) {
    const n = nodeById.get(id);
    if (!n) continue;
    const p = toSceneVec(n, unitScale, rideHeightMm);
    const tag = new THREE.Mesh(tagGeo, matBracketSteel);
    tag.position.set(p.x + 12, p.y, p.z + (n.y > 0 ? 18 : -18));
    cageRoot.add(tag);
  }

  // -------------------------------------------------------------------------
  // 7. Unibody Box-Section Chassis Rails (Front Engine Bay, Underfloor & Rear Kick-Up)
  // -------------------------------------------------------------------------
  const flNode = nodeById.get('FL');
  const mlNode = nodeById.get('ML');
  const frontAxleX = stL
    ? toSceneVec(stL, unitScale, rideHeightMm).x
    : flNode
      ? toSceneVec(flNode, unitScale, rideHeightMm).x + 400
      : 1400;
  const rearAxleX = pAxleCenterRef ? pAxleCenterRef.x : -1000;
  const frontRailEndX = frontAxleX + 525; // Swept +9 mm cap ends at +1,934 mm (Ford Sec 44-9 front lower crossmember datum)
  const bulkheadX = frontAxleX - 400; // Factory Escort bulkhead datum (+1,000 mm), independent of FL footplate
  const mainHoopX = mlNode ? toSceneVec(mlNode, unitScale, rideHeightMm).x : 0;
  const rearRailEndX = rearAxleX - 755;

  const matChassisRail = new THREE.MeshStandardMaterial({
    color: 0x334155,
    metalness: 0.62,
    roughness: 0.46,
    transparent: true,
    opacity: 0.86,
  });
  const matWcxmBeam = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    metalness: 0.76,
    roughness: 0.34,
  });
  disposableMats.push(matChassisRail, matWcxmBeam);

  const addBoxRailSweep = (
    pts: THREE.Vector3[],
    widthZ: number,
    heightY: number,
    mat: THREE.Material,
    namePrefix = 'escort-chassis-rail'
  ) => {
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i];
      const b = pts[i + 1];
      const segVec = b.clone().sub(a);
      const len = segVec.length();
      if (len < 1) continue;
      const segGeo = trackGeo(new THREE.BoxGeometry(len + 18, heightY, widthZ));
      const mesh = new THREE.Mesh(segGeo, mat);
      mesh.name = `${namePrefix}-${i}`;
      mesh.position.copy(a).add(b).multiplyScalar(0.5);
      const dir = segVec.normalize();
      const pitchZ = Math.atan2(dir.y, Math.hypot(dir.x, dir.z));
      const yawY = Math.atan2(-dir.z, dir.x);
      mesh.rotation.order = 'YXZ';
      mesh.rotation.y = yawY;
      mesh.rotation.z = pitchZ;
      mesh.castShadow = !isSoftwareGl;
      mesh.receiveShadow = !isSoftwareGl;
      cageRoot.add(mesh);
    }
  };

  for (const sign of [1, -1]) {
    const zFrontRail = sign * 380;
    const zRearRail = sign * 450;
    const railPts = [
      new THREE.Vector3(frontRailEndX, rideHeightMm + 165, zFrontRail),
      new THREE.Vector3(frontAxleX, rideHeightMm + 108, zFrontRail),
      new THREE.Vector3(bulkheadX + 70, rideHeightMm + 102, zFrontRail),
      new THREE.Vector3(bulkheadX - 85, rideHeightMm - 14, zFrontRail),
      new THREE.Vector3(mainHoopX - 280, rideHeightMm - 14, zFrontRail),
      new THREE.Vector3(rearAxleX + 275, rideHeightMm + 285, zRearRail),
      new THREE.Vector3(rearAxleX - 95, rideHeightMm + 320, zRearRail),
      new THREE.Vector3(rearRailEndX, rideHeightMm + 275, zRearRail),
    ];
    addBoxRailSweep(
      railPts,
      62,
      74,
      matChassisRail,
      `escort-chassis-rail-${sign > 0 ? 'right' : 'left'}`
    );

    const flitchGeo = trackGeo(new THREE.BoxGeometry(165, 110, 68));
    const flitch = new THREE.Mesh(flitchGeo, matTurretSteel);
    flitch.position.set(bulkheadX + 12, rideHeightMm + 56, zFrontRail);
    flitch.rotation.z = 0.56;
    cageRoot.add(flitch);
  }

  const frontLowerCrossGeo = trackGeo(new THREE.BoxGeometry(36, 42, 820));
  const frontLowerCross = new THREE.Mesh(frontLowerCrossGeo, matChassisRail);
  frontLowerCross.name = 'escort-front-lower-crossmember';
  frontLowerCross.position.set(frontRailEndX - 10, rideHeightMm + 165, 0);
  cageRoot.add(frontLowerCross);

  // -------------------------------------------------------------------------
  // 8. World Cup Crossmember (WCXM), Compliant Poly Bushings, TCAs & Strut Legs
  // -------------------------------------------------------------------------
  const wcxmRailTopY = rideHeightMm + 71;
  const wcxmBellyY = rideHeightMm - 6;

  const wcxmLeftDrop = new THREE.Vector3(frontAxleX, wcxmRailTopY - 8, 380);
  const wcxmLeftKnee = new THREE.Vector3(frontAxleX, wcxmBellyY, 270);
  const wcxmRightKnee = new THREE.Vector3(frontAxleX, wcxmBellyY, -270);
  const wcxmRightDrop = new THREE.Vector3(frontAxleX, wcxmRailTopY - 8, -380);

  const addWcxmSegment = (a: THREE.Vector3, b: THREE.Vector3, wX: number, hY: number) => {
    const vec = b.clone().sub(a);
    const len = vec.length();
    const geo = trackGeo(new THREE.BoxGeometry(wX, hY, len + 12));
    const mesh = new THREE.Mesh(geo, matWcxmBeam);
    mesh.position.copy(a).add(b).multiplyScalar(0.5);
    const dir = vec.normalize();
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), dir);
    mesh.castShadow = !isSoftwareGl;
    cageRoot.add(mesh);
  };

  addWcxmSegment(wcxmLeftDrop, wcxmLeftKnee, 88, 60);
  addWcxmSegment(wcxmLeftKnee, wcxmRightKnee, 92, 54);
  addWcxmSegment(wcxmRightKnee, wcxmRightDrop, 88, 60);

  const wcxmPadGeo = trackGeo(new THREE.BoxGeometry(126, 8, 86));
  const wcxmBoltGeo = trackGeo(new THREE.CylinderGeometry(5.5, 5.5, 92, 8));
  const engineTowerShape = new THREE.Shape();
  engineTowerShape.moveTo(-36, 0);
  engineTowerShape.lineTo(36, 0);
  engineTowerShape.lineTo(22, 74);
  engineTowerShape.lineTo(-22, 74);
  engineTowerShape.closePath();
  const engineTowerGeo = trackGeo(
    new THREE.ExtrudeGeometry(engineTowerShape, { depth: 56, bevelEnabled: false })
  );
  engineTowerGeo.translate(0, 0, -28);
  engineTowerGeo.rotateY(Math.PI * 0.5);

  const engMountBoltGeo = trackGeo(new THREE.CylinderGeometry(6, 6, 78, 10));
  engMountBoltGeo.rotateZ(Math.PI * 0.5);

  const tcaEarShape = new THREE.Shape();
  tcaEarShape.moveTo(-26, -26);
  tcaEarShape.lineTo(26, -26);
  tcaEarShape.lineTo(20, 22);
  tcaEarShape.lineTo(-20, 22);
  tcaEarShape.closePath();
  const tcaEarGeo = trackGeo(
    new THREE.ExtrudeGeometry(tcaEarShape, { depth: 4, bevelEnabled: false })
  );
  tcaEarGeo.rotateY(Math.PI * 0.5);
  const tcaBoltGeo = trackGeo(new THREE.CylinderGeometry(6.5, 6.5, 62, 10));
  tcaBoltGeo.rotateZ(Math.PI * 0.5);

  // Inner TCA compliant elastomer bush + crush tube + forged TCA inner eye
  const tcaBushGeo = trackGeo(new THREE.CylinderGeometry(13.5, 13.5, 38, 14));
  tcaBushGeo.rotateZ(Math.PI * 0.5);
  const tcaCrushGeo = trackGeo(new THREE.CylinderGeometry(8.5, 8.5, 42, 12));
  tcaCrushGeo.rotateZ(Math.PI * 0.5);
  const tcaEyeGeo = trackGeo(new THREE.CylinderGeometry(16.5, 16.5, 34, 14));
  tcaEyeGeo.rotateZ(Math.PI * 0.5);

  const compBracketGeo = trackGeo(new THREE.BoxGeometry(74, 48, 50));
  const compBushGeo = trackGeo(new THREE.CylinderGeometry(17, 17, 46, 14));
  const compWasherGeo = trackGeo(new THREE.CylinderGeometry(20, 20, 5, 14));
  const compOuterBushGeo = trackGeo(new THREE.CylinderGeometry(15, 15, 22, 14));

  const knuckleLugGeo = trackGeo(new THREE.BoxGeometry(36, 58, 32));
  const balljointHousingGeo = trackGeo(new THREE.CylinderGeometry(16, 14, 24, 14));
  const balljointBootGeo = trackGeo(new THREE.CylinderGeometry(10, 17, 16, 14));
  const pinchBoltGeo = trackGeo(new THREE.CylinderGeometry(5.5, 5.5, 40, 10));
  pinchBoltGeo.rotateZ(Math.PI * 0.5);

  const fBumpStopGeo = trackGeo(new THREE.CylinderGeometry(20, 23, 24, 14));

  // Shared Forward-Mounted Double-Width & Anti-Dive ARB Torsion Bar (when frontLocateType === 'double-width-arb')
  const arbX = frontAxleX + 345;
  const arbY = rideHeightMm + 40;
  const arbHalfBarSpan = 450;
  // Front rail bottom height at arbX (interpolated linearly from frontAxleX (+71) to frontRailEndX (+128))
  const arbRailT = THREE.MathUtils.clamp((arbX - frontAxleX) / Math.max(1, frontRailEndX - frontAxleX), 0, 1);
  const arbRailBotY = rideHeightMm + THREE.MathUtils.lerp(71, 128, arbRailT);
  const arbDropH = Math.max(36, arbRailBotY - (arbY + 14));

  if (frontLocateType === 'double-width-arb') {
    const arbBarGeo = trackGeo(new THREE.CylinderGeometry(12, 12, arbHalfBarSpan * 2, 18));
    arbBarGeo.rotateX(Math.PI * 0.5);
    const arbBar = new THREE.Mesh(arbBarGeo, matAxleCase);
    arbBar.position.set(arbX, arbY, 0);
    arbBar.castShadow = !isSoftwareGl;
    cageRoot.add(arbBar);
  }

  // Double-width & anti-dive bracketry geometries
  const arbDropBlockGeo = trackGeo(new THREE.BoxGeometry(74, arbDropH, 104));
  const arbTopSpreaderGeo = trackGeo(new THREE.BoxGeometry(92, 6, 108));
  const arbSaddleGeo = trackGeo(new THREE.BoxGeometry(78, 6, 108));
  const arbRailBoltGeo = trackGeo(new THREE.CylinderGeometry(5.2, 5.2, arbDropH + 88, 10));
  const arbGussetShape = new THREE.Shape();
  arbGussetShape.moveTo(-36, 0);
  arbGussetShape.lineTo(36, 0);
  arbGussetShape.lineTo(48, arbDropH);
  arbGussetShape.lineTo(-48, arbDropH);
  arbGussetShape.closePath();
  const arbGussetGeo = trackGeo(
    new THREE.ExtrudeGeometry(arbGussetShape, { depth: 4, bevelEnabled: false })
  );
  const arbPolyBushGeo = trackGeo(new THREE.BoxGeometry(34, 28, 32));
  const arbPolySleeveGeo = trackGeo(new THREE.CylinderGeometry(14, 14, 34, 14));
  arbPolySleeveGeo.rotateX(Math.PI * 0.5);
  const arbUClampShape = new THREE.Shape();
  arbUClampShape.moveTo(-36, 14);
  arbUClampShape.lineTo(-18, 14);
  arbUClampShape.lineTo(-18, 0);
  arbUClampShape.absarc(0, 0, 18, Math.PI, Math.PI * 2, false);
  arbUClampShape.lineTo(18, 14);
  arbUClampShape.lineTo(36, 14);
  arbUClampShape.lineTo(36, 9);
  arbUClampShape.lineTo(22, 9);
  arbUClampShape.lineTo(22, 0);
  arbUClampShape.absarc(0, 0, 22, 0, Math.PI, true);
  arbUClampShape.lineTo(-22, 9);
  arbUClampShape.lineTo(-36, 9);
  arbUClampShape.closePath();
  const arbUClampGeo = trackGeo(
    new THREE.ExtrudeGeometry(arbUClampShape, { depth: 34, bevelEnabled: false })
  );
  arbUClampGeo.translate(0, 0, -17);
  const arbClampBoltGeo = trackGeo(new THREE.CylinderGeometry(4.8, 4.8, 28, 8));
  const arbClampNutGeo = trackGeo(new THREE.CylinderGeometry(8.5, 8.5, 6, 6));
  const arbLockCollarGeo = trackGeo(new THREE.CylinderGeometry(18.5, 18.5, 12, 16));
  arbLockCollarGeo.rotateX(Math.PI * 0.5);

  const arbTcaLugGeo = trackGeo(new THREE.CylinderGeometry(16, 16, 12, 14));
  const arbTcaPolyGeo = trackGeo(new THREE.CylinderGeometry(17.5, 14.5, 13, 14));
  const arbTcaWasherGeo = trackGeo(new THREE.CylinderGeometry(19.5, 19.5, 3.5, 14));
  const arbTcaStemGeo = trackGeo(new THREE.CylinderGeometry(6.5, 6.5, 58, 10));
  const arbTcaNylocGeo = trackGeo(new THREE.CylinderGeometry(10.5, 10.5, 8, 6));
  const arbElbowSphereGeo = trackGeo(new THREE.SphereGeometry(12, 12, 10));

  for (const sign of [1, -1] as const) {
    const zRail = sign * 380;
    const wheelParent = sign < 0 ? frontLeftParent : frontRightParent;

    const pad = new THREE.Mesh(wcxmPadGeo, matBracketSteel);
    pad.position.set(frontAxleX, wcxmRailTopY - 3, zRail);
    cageRoot.add(pad);
    for (const bx of [-42, 42]) {
      for (const bz of [-22, 22]) {
        const bolt = new THREE.Mesh(wcxmBoltGeo, matGoldCad);
        bolt.position.set(frontAxleX + bx, wcxmRailTopY + 34, zRail + bz);
        cageRoot.add(bolt);
      }
    }

    const tower = new THREE.Mesh(engineTowerGeo, matBracketSteel);
    tower.position.set(frontAxleX, wcxmBellyY + 24, sign * 245);
    tower.rotation.x = sign * 0.24;
    const engBolt = new THREE.Mesh(engMountBoltGeo, matGoldCad);
    engBolt.position.set(frontAxleX, wcxmBellyY + 78, sign * 245);
    cageRoot.add(tower, engBolt);

    // Inner TCA Double-Shear Pickup Ears + Compliant Elastomer Bushing on WCXM
    const tcaInnerZ = sign * 290;
    const tcaInnerY = wcxmBellyY - 12;
    for (const dx of [-24, 20]) {
      const ear = new THREE.Mesh(tcaEarGeo, matBracketSteel);
      ear.position.set(frontAxleX + dx, tcaInnerY, tcaInnerZ);
      cageRoot.add(ear);
    }
    const pTcaIn = new THREE.Vector3(frontAxleX, tcaInnerY - 6, tcaInnerZ);
    const tcaPin = new THREE.Mesh(tcaBoltGeo, matGoldCad);
    tcaPin.position.copy(pTcaIn);
    const tcaBush = new THREE.Mesh(tcaBushGeo, matRubberBush);
    tcaBush.position.copy(pTcaIn);
    const tcaCrush = new THREE.Mesh(tcaCrushGeo, matChrome);
    tcaCrush.position.copy(pTcaIn);
    const tcaEye = new THREE.Mesh(tcaEyeGeo, matAxleCase);
    tcaEye.position.copy(pTcaIn);
    cageRoot.add(tcaPin, tcaBush, tcaCrush, tcaEye);

    // Forged / Adjustable Track Control Arm (TCA) from WCXM pickup to Front Balljoint
    const pBalljointStatic = new THREE.Vector3(frontAxleX, rideHeightMm + 118, sign * 675);
    const tcaVec = pBalljointStatic.clone().sub(pTcaIn);
    const tcaStaticLen = tcaVec.length();
    const dY0 = pBalljointStatic.y - pTcaIn.y;
    const tcaLen = Math.hypot(675 - 290, dY0);

    const tcaGeo = trackGeo(new THREE.CylinderGeometry(12, 14, tcaStaticLen, 12));
    const tcaArm = new THREE.Mesh(tcaGeo, matAxleCase);
    tcaArm.position.copy(pTcaIn).add(pBalljointStatic).multiplyScalar(0.5);
    tcaArm.quaternion.setFromUnitVectors(_upY, tcaVec.clone().normalize());
    cageRoot.add(tcaArm);

    // Sec 3.2 Front TCA Locating System: Rear Compression Strut OR Forward Double-Width & Anti-Dive ARB
    const compMountPos = new THREE.Vector3(frontAxleX - 310, rideHeightMm + 52, zRail);
    let compRod: THREE.Mesh | null = null;
    let compStaticLen = 1;
    let compBushOuter: THREE.Mesh | null = null;
    let arbPivotPos: THREE.Vector3 | null = null;
    let arbArmGroup: THREE.Group | null = null;
    let arbStaticDir: THREE.Vector3 | null = null;
    let arbStaticLen = 1;
    let arbTcaBushGroup: THREE.Group | null = null;

    if (frontLocateType === 'double-width-arb') {
      // A. Anti-Dive Chassis Drop Spacer Block bolted under ±380 mm front longitudinal rail
      const dropBlock = new THREE.Mesh(arbDropBlockGeo, matBracketSteel);
      dropBlock.position.set(arbX, arbY + 14 + arbDropH * 0.5, zRail);
      const topSpreader = new THREE.Mesh(arbTopSpreaderGeo, matBracketSteel);
      topSpreader.position.set(arbX, arbRailBotY - 1, zRail);
      const saddlePlate = new THREE.Mesh(arbSaddleGeo, matBracketSteel);
      saddlePlate.position.set(arbX, arbY + 14, zRail);
      cageRoot.add(dropBlock, topSpreader, saddlePlate);

      for (const gz of [-46, 42]) {
        const gusset = new THREE.Mesh(arbGussetGeo, matTurretSteel);
        gusset.position.set(arbX, arbY + 14, zRail + gz);
        cageRoot.add(gusset);
      }

      // 4× vertical M10 bolts passing through chassis rail & anti-dive drop block
      for (const bx of [-22, 22]) {
        for (const bz of [-18, 18]) {
          const rBolt = new THREE.Mesh(arbRailBoltGeo, matGoldCad);
          rBolt.position.set(arbX + bx, arbY + 14 + arbDropH * 0.5 + 36, zRail + bz);
          cageRoot.add(rBolt);
        }
      }

      // B. Double-Width Twin Poly D-Bushes, Steel U-Clamps & Billet Lateral Locking Collars
      for (const zClampOff of [-27, 27]) {
        const zC = zRail + zClampOff;
        const pBush = new THREE.Mesh(arbPolyBushGeo, matPolyBump);
        pBush.position.set(arbX, arbY + 2, zC);
        const pSleeve = new THREE.Mesh(arbPolySleeveGeo, matRubberBush);
        pSleeve.position.set(arbX, arbY, zC);
        const uClamp = new THREE.Mesh(arbUClampGeo, matBilletSilver);
        uClamp.position.set(arbX, arbY, zC);
        cageRoot.add(pBush, pSleeve, uClamp);

        for (const dx of [-27, 27]) {
          const cBolt = new THREE.Mesh(arbClampBoltGeo, matGoldCad);
          cBolt.position.set(arbX + dx, arbY + 10, zC);
          const cNut = new THREE.Mesh(arbClampNutGeo, matGoldCad);
          cNut.position.set(arbX + dx, arbY - 3, zC);
          cageRoot.add(cBolt, cNut);
        }
      }

      for (const zCollarOff of [-54, 54]) {
        const collar = new THREE.Mesh(arbLockCollarGeo, matBilletSilver);
        collar.position.set(arbX, arbY, zRail + zCollarOff);
        cageRoot.add(collar);
      }

      // C. Articulating Swept Spring-Steel ARB Arm from torsion bar end to outer TCA anti-dive pickup
      arbPivotPos = new THREE.Vector3(arbX, arbY, sign * arbHalfBarSpan);
      const pArbEyeStatic = pTcaIn.clone().lerp(pBalljointStatic, 0.8);
      const localEye = pArbEyeStatic.clone().sub(arbPivotPos);
      arbStaticLen = Math.max(1, localEye.length());
      arbStaticDir = localEye.clone().normalize();

      arbArmGroup = new THREE.Group();
      arbArmGroup.position.copy(arbPivotPos);

      const elbowBend = new THREE.Mesh(arbElbowSphereGeo, matAxleCase);
      arbArmGroup.add(elbowBend);

      const armCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(-42, 4, sign * 72),
        new THREE.Vector3(-190, localEye.y * 0.55, sign * 112),
        localEye.clone(),
      ]);
      const armTubeGeo = trackGeo(new THREE.TubeGeometry(armCurve, 26, 11.5, 12, false));
      const armMesh = new THREE.Mesh(armTubeGeo, matAxleCase);
      armMesh.castShadow = !isSoftwareGl;
      arbArmGroup.add(armMesh);
      cageRoot.add(arbArmGroup);

      // D. Forged TCA ARB Mounting Eye + Twin Poly Bushes + Cupped Gold Washers + M12 Nyloc Nut
      arbTcaBushGroup = new THREE.Group();
      arbTcaBushGroup.position.copy(pArbEyeStatic);
      const tcaLug = new THREE.Mesh(arbTcaLugGeo, matAxleCase);
      const bushTop = new THREE.Mesh(arbTcaPolyGeo, matPolyBump);
      bushTop.position.y = 13;
      const bushBot = new THREE.Mesh(arbTcaPolyGeo, matPolyBump);
      bushBot.position.y = -13;
      bushBot.rotation.x = Math.PI;
      const washTop = new THREE.Mesh(arbTcaWasherGeo, matGoldCad);
      washTop.position.y = 21;
      const washBot = new THREE.Mesh(arbTcaWasherGeo, matGoldCad);
      washBot.position.y = -21;
      const arbStem = new THREE.Mesh(arbTcaStemGeo, matChrome);
      const arbNut = new THREE.Mesh(arbTcaNylocGeo, matGoldCad);
      arbNut.position.y = 26;
      arbTcaBushGroup.add(tcaLug, bushTop, bushBot, washTop, washBot, arbStem, arbNut);
      cageRoot.add(arbTcaBushGroup);
    } else {
      const compBracket = new THREE.Mesh(compBracketGeo, matBracketSteel);
      compBracket.position.copy(compMountPos);
      cageRoot.add(compBracket);

      const compMid = pTcaIn.clone().lerp(pBalljointStatic, 0.765);
      const compVec = compMid.clone().sub(compMountPos);
      compStaticLen = compVec.length();
      const compDir = compVec.clone().normalize();
      const compQuat = new THREE.Quaternion().setFromUnitVectors(_upY, compDir);

      const compBushIn = new THREE.Mesh(compBushGeo, matRubberBush);
      compBushIn.position.copy(compMountPos);
      compBushIn.quaternion.copy(compQuat);
      const compWashIn = new THREE.Mesh(compWasherGeo, matGoldCad);
      compWashIn.position.copy(compMountPos).addScaledVector(compDir, 24);
      compWashIn.quaternion.copy(compQuat);
      cageRoot.add(compBushIn, compWashIn);

      const compGeo = trackGeo(new THREE.CylinderGeometry(9.5, 9.5, compStaticLen, 10));
      compRod = new THREE.Mesh(compGeo, matBilletSilver);
      compRod.position.copy(compMountPos).add(compMid).multiplyScalar(0.5);
      compRod.quaternion.copy(compQuat);
      cageRoot.add(compRod);

      compBushOuter = new THREE.Mesh(compOuterBushGeo, matRubberBush);
      compBushOuter.position.copy(compMid);
      compBushOuter.quaternion.copy(compQuat);
      cageRoot.add(compBushOuter);
    }

    // Front Bilstein McPherson Strut Leg, Forged Lower Knuckle & Balljoint Boot
    const pStubStatic = new THREE.Vector3(frontAxleX, rideHeightMm + 175, sign * 675);
    const pTopMount =
      sign > 0 && stR
        ? toSceneVec(stR, unitScale, rideHeightMm)
        : sign < 0 && stL
          ? toSceneVec(stL, unitScale, rideHeightMm)
          : new THREE.Vector3(frontAxleX, rideHeightMm + 575, sign * 499);
    const pBearingCenter = new THREE.Vector3(pTopMount.x, pTopMount.y - 24, pTopMount.z);
    const strutVec = pBearingCenter.clone().sub(pStubStatic);
    const strutStaticLen = strutVec.length();
    const strutStaticDir = strutVec.clone().normalize();
    const strutQuat = new THREE.Quaternion().setFromUnitVectors(_upY, strutStaticDir);

    // Lower articulating strut group (origin at moving pStub, oriented along current strutDir)
    const strutLowerGroup = new THREE.Group();
    strutLowerGroup.position.copy(pStubStatic);
    strutLowerGroup.quaternion.copy(strutQuat);

    // Forged lower stub knuckle bridging pStub (y=0) down to outer balljoint (y=-57)
    const knuckleLug = new THREE.Mesh(knuckleLugGeo, matAxleCase);
    knuckleLug.position.set(0, -29, 0);
    const balljointHousing = new THREE.Mesh(balljointHousingGeo, matBilletSilver);
    balljointHousing.position.set(0, -56, 0);
    const pinchBolt = new THREE.Mesh(pinchBoltGeo, matGoldCad);
    pinchBolt.position.set(0, -45, 0);
    strutLowerGroup.add(knuckleLug, balljointHousing, pinchBolt);

    // Inverted Bilstein 50 mm strut casing (0..240), progressive bump stop (240..264), coilover sleeve, perch & lock ring
    const strutTubeGeo = trackGeo(new THREE.CylinderGeometry(24, 26, 240, 16));
    const strutTube = new THREE.Mesh(strutTubeGeo, matDamperBody);
    strutTube.position.y = 120;

    const fBumpStop = new THREE.Mesh(fBumpStopGeo, matPolyBump);
    fBumpStop.position.y = 252;

    const sleeveGeo = trackGeo(new THREE.CylinderGeometry(28.5, 28.5, 160, 16));
    const sleeve = new THREE.Mesh(sleeveGeo, matBilletSilver);
    sleeve.position.y = 188;

    const perchGeo = trackGeo(new THREE.CylinderGeometry(44, 42, 12, 18));
    const lockRingGeo = trackGeo(new THREE.CylinderGeometry(40, 40, 8, 18));
    const perch = new THREE.Mesh(perchGeo, matGoldCad);
    perch.position.y = 148;
    const lockRing = new THREE.Mesh(lockRingGeo, matGoldCad);
    lockRing.position.y = 136;

    // 2¼" helical front coil spring anchored on lower perch (y=154), scaling smoothly to upper topHat
    const fSpringStaticLen = Math.max(120, strutStaticLen - 38 - 154);
    const fHelixPts: THREE.Vector3[] = [];
    const fTurns = 8.5;
    const fSpringR = 37;
    for (let i = 0; i <= 108; i++) {
      const t = i / 108;
      const a = t * fTurns * Math.PI * 2;
      fHelixPts.push(
        new THREE.Vector3(Math.cos(a) * fSpringR, t * fSpringStaticLen, Math.sin(a) * fSpringR)
      );
    }
    const fSpringGeo = trackGeo(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(fHelixPts), 108, 6.0, 8, false)
    );
    const fSpring = new THREE.Mesh(fSpringGeo, matSpringBlue);
    fSpring.position.y = 154;

    strutLowerGroup.add(strutTube, fBumpStop, sleeve, perch, lockRing, fSpring);
    cageRoot.add(strutLowerGroup);

    // Upper articulating strut insert rod & spring topHat (origin at fixed pBearingCenter, pointing -strutDir)
    const strutUpperGroup = new THREE.Group();
    strutUpperGroup.position.copy(pBearingCenter);
    strutUpperGroup.quaternion.copy(strutQuat);

    const strutRodGeo = trackGeo(new THREE.CylinderGeometry(16, 16, 305, 14));
    const strutRod = new THREE.Mesh(strutRodGeo, matChrome);
    strutRod.position.y = -152.5;
    const topHatGeo = trackGeo(new THREE.CylinderGeometry(42, 44, 14, 18));
    const topHat = new THREE.Mesh(topHatGeo, matBilletSilver);
    topHat.position.y = -32;
    strutUpperGroup.add(strutRod, topHat);
    cageRoot.add(strutUpperGroup);

    // Compliant dark elastomer dust boot sealing pBalljoint to outer TCA
    const balljointBoot = new THREE.Mesh(balljointBootGeo, matRubberBush);
    balljointBoot.position.copy(pBalljointStatic).add(new THREE.Vector3(0, 6, 0));
    cageRoot.add(balljointBoot);

    // Front wheel hub mounted inside wheelParent so hub + rotor + caliper articulate together
    const hubGeo = trackGeo(new THREE.CylinderGeometry(48, 48, 22, 16));
    hubGeo.rotateX(Math.PI * 0.5);
    const hub = new THREE.Mesh(hubGeo, matBilletSilver);
    hub.position.set(frontAxleX, rideHeightMm + 175, sign * 712);
    wheelParent.add(hub);

    // Forged/Billet Group 4 Strut Steering Arm (sweeping rearward & inboard for Ackermann)
    const rackX = frontAxleX - 58;
    const rackY = rideHeightMm + 64;
    const pSteerRoot = new THREE.Vector3(frontAxleX, rideHeightMm + 122, sign * 675);
    const pTieOuterStatic = new THREE.Vector3(rackX - 36, rideHeightMm + 92, sign * 628);
    const steerArmVec = pTieOuterStatic.clone().sub(pSteerRoot);
    const steerArmLen = steerArmVec.length();
    const steerArm = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(20, 18, steerArmLen)),
      matAxleCase
    );
    steerArm.position.copy(pSteerRoot).add(pTieOuterStatic).multiplyScalar(0.5);
    steerArm.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), steerArmVec.normalize());
    const steerArmBoss = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(16, 16, 20, 14)),
      matAxleCase
    );
    steerArmBoss.position.copy(pTieOuterStatic);
    wheelParent.add(steerArm, steerArmBoss);

    // Inner Steering Rack Balljoint -> Outer Track Rod End (articulates with bump/droop)
    const pTieInner = new THREE.Vector3(rackX, rackY, sign * 295);
    const tieVec = pTieOuterStatic.clone().sub(pTieInner);
    const tieRodStaticLen = tieVec.length();
    const tieRodArm = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(8.5, 8.5, tieRodStaticLen, 12)),
      matChrome
    );
    tieRodArm.position.copy(pTieInner).add(pTieOuterStatic).multiplyScalar(0.5);
    tieRodArm.quaternion.setFromUnitVectors(_upY, tieVec.clone().normalize());
    cageRoot.add(tieRodArm);

    const tieOuterGroup = new THREE.Group();
    tieOuterGroup.position.copy(pTieOuterStatic);
    const treHead = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(16, 15, 22, 14)),
      matBilletSilver
    );
    treHead.position.y = -12;
    const treBoot = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(11, 16, 12, 14)),
      matRubberBush
    );
    treBoot.position.y = -3;
    const treNut = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(10, 10, 10, 6)),
      matGoldCad
    );
    treNut.position.y = 14;
    const treLockNut = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(12, 12, 14, 6)),
      matGoldCad
    );
    treLockNut.rotation.x = Math.PI * 0.5;
    treLockNut.position.set(0, -12, -sign * 28);
    tieOuterGroup.add(treHead, treBoot, treNut, treLockNut);
    cageRoot.add(tieOuterGroup);

    frontSides.push({
      sign,
      pTcaIn,
      pBalljointStatic,
      pStubStatic,
      pBearingCenter,
      tcaLen,
      dY0,
      strutStaticDir,
      compMountPos,
      tcaArm,
      tcaStaticLen,
      compRod,
      compStaticLen,
      compBushOuter,
      arbPivotPos,
      arbArmGroup,
      arbStaticDir,
      arbStaticLen,
      arbTcaBushGroup,
      balljointBoot,
      strutLowerGroup,
      strutUpperGroup,
      fSpring,
      fSpringStaticLen,
      wheelParent,
      pTieInner,
      pTieOuterStatic,
      tieRodArm,
      tieRodStaticLen,
      tieOuterGroup,
    });
  }

  // -------------------------------------------------------------------------
  // 8a. WCXM Quick-Ratio Steering Rack, Pinion Tower, Gaiters & RHD Intermediate Shaft
  // -------------------------------------------------------------------------
  const rackX = frontAxleX - 58; // 1342 (nestled behind WCXM beam @ 1400)
  const rackY = rideHeightMm + 64;

  const rackBarrel = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(19, 19, 480, 16)),
    matBilletSilver
  );
  rackBarrel.rotation.x = Math.PI * 0.5;
  rackBarrel.position.set(rackX, rackY, 0);
  cageRoot.add(rackBarrel);

  // Twin Billet WCXM Steering Rack Clamp Saddles & U-Bolt Bridges (z = ±175)
  for (const cz of [-175, 175]) {
    const clampRing = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(25, 25, 32, 14)),
      matBracketSteel
    );
    clampRing.rotation.x = Math.PI * 0.5;
    clampRing.position.set(rackX, rackY, cz);

    const bridge = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(58, 34, 30)),
      matBracketSteel
    );
    bridge.position.set(rackX + 28, rackY - 12, cz);

    const clampBolt = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(5, 5, 52, 8)),
      matGoldCad
    );
    clampBolt.position.set(rackX + 18, rackY - 10, cz);
    cageRoot.add(clampRing, bridge, clampBolt);
  }

  // Convoluted Black Rubber Steering Rack Gaiter Boots (LH & RH)
  for (const sign of [1, -1] as const) {
    for (let b = 0; b < 4; b++) {
      const bz = sign * (248 + b * 16);
      const rB = 22 - b * 2.8;
      const bellows = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(rB, rB - 2, 13, 14)),
        matRubberBush
      );
      bellows.rotation.x = sign * (Math.PI * 0.5);
      bellows.position.set(rackX, rackY, bz);
      cageRoot.add(bellows);
    }
  }

  // RHD Steering Pinion Housing (+Z side @ z=+222), Lower U-Joint, Intermediate Shaft & Upper U-Joint
  const pRackBase = new THREE.Vector3(rackX, rackY, 222);
  const pRackPinionJoint = new THREE.Vector3(frontAxleX - 78, rideHeightMm + 124, 234);
  const pFirewallExit = new THREE.Vector3(bulkheadX + 35, rideHeightMm + 390, 345);
  const pUpperUJ = new THREE.Vector3(bulkheadX + 74, rideHeightMm + 372, 336);

  const pinionVec = pRackPinionJoint.clone().sub(pRackBase);
  const pinionGeo = trackGeo(new THREE.CylinderGeometry(18, 25, pinionVec.length(), 14));
  const pinionHousing = new THREE.Mesh(pinionGeo, matBilletSilver);
  pinionHousing.position.copy(pRackBase).add(pRackPinionJoint).multiplyScalar(0.5);
  pinionHousing.quaternion.setFromUnitVectors(_upY, pinionVec.clone().normalize());
  cageRoot.add(pinionHousing);

  const preloadNut = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(16, 16, 14, 6)),
    matGoldCad
  );
  preloadNut.position.set(rackX + 4, rackY - 24, 220);
  cageRoot.add(preloadNut);

  const addSteeringUJ = (pos: THREE.Vector3, dir: THREE.Vector3) => {
    const uj = new THREE.Group();
    uj.position.copy(pos);
    uj.quaternion.setFromUnitVectors(_upY, dir.clone().normalize());
    const yoke = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(26, 36, 22)), matAxleCase);
    const spider = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(12, 10, 10)), matGoldCad);
    uj.add(yoke, spider);
    cageRoot.add(uj);
  };

  // Stub shaft exiting firewall boot -> Upper U-Joint
  const stubVec = pUpperUJ.clone().sub(pFirewallExit);
  const stubShaft = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(11, 11, stubVec.length(), 12)),
    matChrome
  );
  stubShaft.position.copy(pFirewallExit).add(pUpperUJ).multiplyScalar(0.5);
  stubShaft.quaternion.setFromUnitVectors(_upY, stubVec.clone().normalize());
  cageRoot.add(stubShaft);

  // 3/4" Chromoly Intermediate Shaft + Collapsible Slip Collar
  const interVec = pRackPinionJoint.clone().sub(pUpperUJ);
  const interDir = interVec.clone().normalize();
  const interShaft = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(10.5, 10.5, interVec.length(), 12)),
    matChrome
  );
  interShaft.position.copy(pUpperUJ).add(pRackPinionJoint).multiplyScalar(0.5);
  interShaft.quaternion.setFromUnitVectors(_upY, interDir);
  const slipCollar = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(15, 15, 72, 12)),
    matAxleCase
  );
  slipCollar.position.copy(pUpperUJ).lerp(pRackPinionJoint, 0.45);
  slipCollar.quaternion.copy(interShaft.quaternion);
  cageRoot.add(interShaft, slipCollar);

  addSteeringUJ(pUpperUJ, interDir);
  addSteeringUJ(pRackPinionJoint, interDir);

  // -------------------------------------------------------------------------
  // 8b. Sec 7 Group 4 Brake Discs & AP Racing 4-Pot / 2-Pot Calipers
  // -------------------------------------------------------------------------
  buildEscortBrakes3D({
    cageRoot,
    rearAxleParent,
    frontLeftParent,
    frontRightParent,
    frontAxleX,
    rearAxleX,
    hubY: rideHeightMm + 175,
    isSoftwareGl,
    disposableGeos,
    disposableMats,
    matBracketSteel,
    matGoldCad,
    matBilletSilver,
    matChrome,
    rearDiscZMm: rearAxleSpec.rearDiscHalfMm,
    rearCaliperBracketZMm: rearAxleSpec.rearCaliperBracketHalfMm,
    skipRear: isChapmanIrs,
  });

  // -------------------------------------------------------------------------
  // 9–13. Rally Cockpit: Transmission Tunnel, Shifter Cut-Out, FIA Seat Crossmembers,
  //       Twin Rally Bucket Seats, 6-Point Harnesses & Eyebolts, Steering & Pedal Box
  // -------------------------------------------------------------------------
  buildEscortCockpit3D({
    cageRoot,
    nodeById,
    unitScale,
    rideHeightMm,
    pedalBoxType,
    brakeSystemType,
    isSoftwareGl,
    toSceneVec,
    disposableGeos,
    disposableMats,
    matBracketSteel,
    matAxleCase,
    matChrome,
    matGoldCad,
    matBilletSilver,
  });

  if (enginePreset && enginePreset !== 'none') {
    buildEscortEngineMockup3D(enginePreset, {
      cageRoot,
      rideHeightMm,
      frontAxleX,
      bulkheadX,
      hasFullExhaust: exhaustRoute !== 'none',
      gearboxOption,
      hasOctagonStrutBrace: nodeById.has('OCT1') && nodeById.has('OCT5'),
      isSoftwareGl,
      disposableGeos,
      disposableMats,
      matBracketSteel,
      matBilletSilver,
      matChrome,
      matAxleCase,
    });
  }

  buildEscortExhaust3D({
    cageRoot,
    rideHeightMm,
    frontAxleX,
    rearAxleX,
    bulkheadX,
    enginePreset: enginePreset ?? 'none',
    exhaustRoute,
    exhaustMuffler,
    exhaustPlacement,
    exhaustFlexJoint,
    isWattsLinkage,
    isSoftwareGl,
    rearTailX,
    disposableGeos,
    disposableMats,
    matBracketSteel,
    matBilletSilver,
    matChrome,
  });

  const propshaftDyn = buildEscortPropshaft3D({
    cageRoot,
    rearAxleParent,
    rideHeightMm,
    frontAxleX,
    rearAxleX,
    enginePreset: enginePreset ?? 'none',
    gearboxOption,
    propshaftSpec,
    drivelineAngle,
    isSoftwareGl,
    disposableGeos,
    disposableMats,
    matBracketSteel,
    matAxleCase,
    matBilletSilver,
    matChrome,
    matGoldCad,
  });

  // -------------------------------------------------------------------------
  // Live Kinematic Travel Solver (-80 mm droop .. +80 mm bump)
  // -------------------------------------------------------------------------
  const L_REAR_ARC = rearSpringType === 'coilover-4link' ? 620 : 515;
  const _pLowNow = new THREE.Vector3();
  const _pAxNow = new THREE.Vector3();
  const _pTopNow = new THREE.Vector3();
  const _pBotNow = new THREE.Vector3();
  const _pBjNow = new THREE.Vector3();
  const _pStubNow = new THREE.Vector3();
  const _pCompNow = new THREE.Vector3();

  const updateDynamicNodePos = (
    nodeId: string,
    staticPos: THREE.Vector3,
    dxRear: number,
    travelMm: number,
    dzRear: number,
    out: THREE.Vector3
  ) => {
    if (wattsDyn && nodeId === 'WL_TOP') {
      const angle = wattsDyn.rockerPivot.rotation.x;
      out.set(
        staticPos.x + dxRear,
        wattsDyn.pPivStatic.y + travelMm + wattsDyn.armHalf * Math.cos(angle),
        wattsDyn.pPivStatic.z + wattsDyn.armHalf * Math.sin(angle)
      );
      return;
    }
    if (wattsDyn && nodeId === 'WL_BOT') {
      const angle = wattsDyn.rockerPivot.rotation.x;
      out.set(
        staticPos.x + dxRear,
        wattsDyn.pPivStatic.y + travelMm - wattsDyn.armHalf * Math.cos(angle),
        wattsDyn.pPivStatic.z - wattsDyn.armHalf * Math.sin(angle)
      );
      return;
    }
    if (
      nodeId === 'AX_LL' ||
      nodeId === 'AX_LR' ||
      nodeId === 'AX_UL' ||
      nodeId === 'AX_UR' ||
      nodeId === 'TR_AX_L' ||
      nodeId === 'TR_AX_R' ||
      nodeId === 'PR_AX'
    ) {
      out.set(staticPos.x + dxRear, staticPos.y + travelMm, staticPos.z + dzRear);
      return;
    }
    out.copy(staticPos);
  };

  const updateTravel = (rawTravelMm: number) => {
    const travelMm = THREE.MathUtils.clamp(rawTravelMm, -80, 80);

    // 1. Rear Axle Arc & Lateral Track Kinematics
    const dxRear =
      Math.sqrt(Math.max(1000, L_REAR_ARC * L_REAR_ARC - travelMm * travelMm)) - L_REAR_ARC;
    let dzRear = 0;

    if (wattsDyn) {
      dzRear = 0;
      const rodPull =
        wattsDyn.rodSpan -
        Math.sqrt(Math.max(1000, wattsDyn.rodSpan * wattsDyn.rodSpan - travelMm * travelMm));
      // When axle travels vertically, upper & lower rods pull bellcrank symmetrically around X
      const sinTheta = THREE.MathUtils.clamp(-rodPull / Math.max(1, wattsDyn.armHalf), -0.85, 0.85);
      wattsDyn.rockerPivot.rotation.x = Math.asin(sinTheta);
    } else if (panhardHandles) {
      const span = panhardHandles.staticLateralSpan;
      const signLateral = panhardHandles.pAxStatic.z >= panhardHandles.pChFixed.z ? 1 : -1;
      dzRear = signLateral * (Math.sqrt(Math.max(10000, span * span - travelMm * travelMm)) - span);
    }

    rearAxleParent.position.set(dxRear, travelMm, dzRear);
    for (const grp of rearAxleOffsetGroups) {
      grp.position.set(dxRear, travelMm, dzRear);
    }
    propshaftDyn?.updateTravel(dxRear, travelMm, dzRear);

    // 2. Update Watts or Panhard Rose-Joint Rod Ends
    if (wattsDyn) {
      const angle = wattsDyn.rockerPivot.rotation.x;
      _pTopNow.set(
        wattsDyn.pTopStatic.x + dxRear,
        wattsDyn.pPivStatic.y + travelMm + wattsDyn.armHalf * Math.cos(angle),
        wattsDyn.pPivStatic.z + wattsDyn.armHalf * Math.sin(angle)
      );
      _pBotNow.set(
        wattsDyn.pBotStatic.x + dxRear,
        wattsDyn.pPivStatic.y + travelMm - wattsDyn.armHalf * Math.cos(angle),
        wattsDyn.pPivStatic.z - wattsDyn.armHalf * Math.sin(angle)
      );

      _tmpDir.subVectors(_pTopNow, wattsDyn.pChLFixed);
      wattsDyn.chLHandle.update(wattsDyn.pChLFixed, _tmpDir);
      _tmpDir.negate();
      wattsDyn.topHandle.update(_pTopNow, _tmpDir);

      _tmpDir.subVectors(_pBotNow, wattsDyn.pChRFixed);
      wattsDyn.chRHandle.update(wattsDyn.pChRFixed, _tmpDir);
      _tmpDir.negate();
      wattsDyn.botHandle.update(_pBotNow, _tmpDir);
    } else if (panhardHandles) {
      _pAxNow.set(
        panhardHandles.pAxStatic.x + dxRear,
        panhardHandles.pAxStatic.y + travelMm,
        panhardHandles.pAxStatic.z + dzRear
      );
      _tmpDir.subVectors(_pAxNow, panhardHandles.pChFixed);
      panhardHandles.chHandle.update(panhardHandles.pChFixed, _tmpDir);
      _tmpDir.negate();
      panhardHandles.axHandle.update(_pAxNow, _tmpDir);
    }

    // 3. Update 4-Link & Anti-Tramp Rose-Joint Rod Ends
    for (const fl of fourLinkHandles) {
      _pAxNow.set(
        fl.pAxleStatic.x + dxRear,
        fl.pAxleStatic.y + travelMm,
        fl.pAxleStatic.z + dzRear
      );
      _tmpDir.subVectors(fl.pChassisFixed, _pAxNow);
      fl.axleHandle.update(_pAxNow, _tmpDir);
      _tmpDir.negate();
      fl.chassisHandle.update(fl.pChassisFixed, _tmpDir);
    }
    for (const tr of antiTrampHandles) {
      _pAxNow.set(
        tr.pAxleStatic.x + dxRear,
        tr.pAxleStatic.y + travelMm,
        tr.pAxleStatic.z + dzRear
      );
      _tmpDir.subVectors(tr.pChassisFixed, _pAxNow);
      tr.axleHandle.update(_pAxNow, _tmpDir);
      _tmpDir.negate();
      tr.chassisHandle.update(tr.pChassisFixed, _tmpDir);
    }

    // 3b. Update Multi-Leaf & Rally Slipper Spring Camber + Rear Shackle Articulation
    for (const lp of leafPacks) {
      const axX = lp.axlePadStaticX + dxRear;
      const axY = lp.axlePadStaticY + travelMm;
      let rearX = lp.rearFixedX;
      let rearY = lp.rearFixedY;

      if (lp.mode === 'slipper-leaf') {
        const dyRear = rearY - axY;
        const projX = Math.sqrt(Math.max(10000, lp.rearSpan * lp.rearSpan - dyRear * dyRear));
        rearX = axX - projX;
      } else if (lp.shackleGroup && lp.rearEyeMesh) {
        const dyEst = lp.rearFixedY - lp.shackleLen - axY;
        const projX = Math.sqrt(Math.max(10000, lp.rearSpan * lp.rearSpan - dyEst * dyEst));
        const targetEyeX = axX - projX;
        const dxSh = THREE.MathUtils.clamp(targetEyeX - lp.rearFixedX, -lp.shackleLen * 0.72, lp.shackleLen * 0.72);
        const dySh = -Math.sqrt(Math.max(100, lp.shackleLen * lp.shackleLen - dxSh * dxSh));
        rearX = lp.rearFixedX + dxSh;
        rearY = lp.rearFixedY + dySh;
        lp.shackleGroup.rotation.z = Math.atan2(dxSh, -dySh);
        lp.rearEyeMesh.position.x = rearX;
        lp.rearEyeMesh.position.y = rearY;
      }

      for (const leaf of lp.leaves) {
        updateLeafRibbonGeo(
          leaf.geom,
          lp.frontEyeX,
          lp.frontEyeY,
          axX,
          axY,
          rearX,
          rearY,
          leaf.uMin,
          leaf.uMax,
          leaf.thick,
          leaf.yOffset
        );
      }
    }

    // 4. Update Structural Suspension Tube Links (L1..L4, TR1..TR2, PR1, WL1..WL2) in Cage3DViewport
    for (const link of dynamicLinks) {
      updateDynamicNodePos(link.startNodeId, link.startStatic, dxRear, travelMm, dzRear, _tmpA);
      updateDynamicNodePos(link.endNodeId, link.endStatic, dxRear, travelMm, dzRear, _tmpB);
      _tmpDir.subVectors(_tmpB, _tmpA);
      const len = _tmpDir.length();
      if (len < 1) continue;
      link.mesh.position.copy(_tmpA).add(_tmpB).multiplyScalar(0.5);
      _tmpDir.normalize();
      link.mesh.quaternion.setFromUnitVectors(_upY, _tmpDir);
      link.mesh.scale.set(1, len / Math.max(1, link.staticLen), 1);
    }

    // 5. Update Rear Dampers (Coilovers, Slipper Gas Dampers, or Standard Inclined Dampers)
    for (const rs of rearShocks) {
      _pLowNow.set(
        rs.pLowStatic.x + dxRear,
        rs.pLowStatic.y + travelMm,
        rs.pLowStatic.z + dzRear
      );
      _tmpDir.subVectors(rs.pHighFixed, _pLowNow);
      const dist = _tmpDir.length();
      if (dist < 10) continue;

      rs.group.position.copy(_pLowNow);
      _tmpDir.normalize();
      rs.group.quaternion.setFromUnitVectors(_upY, _tmpDir);

      rs.shaft.position.y = dist - rs.shaftOffsetFromHigh;
      if (rs.topBushingGroup) {
        rs.topBushingGroup.position.y = dist;
      }
      if (rs.collarTop && rs.spring) {
        rs.collarTop.position.y = dist - 42;
        const curSpringLen = Math.max(40, dist - 48 - 154);
        rs.spring.scale.set(1, curSpringLen / rs.springStaticLen, 1);
      }
    }

    // 6. Update Front McPherson Struts, TCAs, Compression Struts, Balljoints & Hub/Brakes
    for (const fs of frontSides) {
      const dy = fs.dY0 + travelMm;
      const dzAbs = Math.sqrt(Math.max(10000, fs.tcaLen * fs.tcaLen - dy * dy));
      const bjZ = fs.sign * (290 + dzAbs);
      const dzBj = bjZ - fs.pBalljointStatic.z;

      _pBjNow.set(fs.pBalljointStatic.x, fs.pBalljointStatic.y + travelMm, bjZ);
      _pStubNow.set(fs.pStubStatic.x, fs.pStubStatic.y + travelMm, fs.pStubStatic.z + dzBj);

      // Track Control Arm pivots around inner WCXM compliant bush
      _tmpDir.subVectors(_pBjNow, fs.pTcaIn);
      const curTcaLen = _tmpDir.length();
      fs.tcaArm.position.copy(fs.pTcaIn).add(_pBjNow).multiplyScalar(0.5);
      _tmpDir.normalize();
      fs.tcaArm.quaternion.setFromUnitVectors(_upY, _tmpDir);
      fs.tcaArm.scale.set(1, curTcaLen / Math.max(1, fs.tcaStaticLen), 1);

      // Compression strut OR Forward Double-Width Anti-Dive ARB arm articulation
      if (fs.compRod && fs.compBushOuter) {
        _pCompNow.copy(fs.pTcaIn).lerp(_pBjNow, 0.765);
        _tmpDir.subVectors(_pCompNow, fs.compMountPos);
        const curCompLen = _tmpDir.length();
        fs.compRod.position.copy(fs.compMountPos).add(_pCompNow).multiplyScalar(0.5);
        _tmpDir.normalize();
        fs.compRod.quaternion.setFromUnitVectors(_upY, _tmpDir);
        fs.compRod.scale.set(1, curCompLen / Math.max(1, fs.compStaticLen), 1);
        fs.compBushOuter.position.copy(_pCompNow);
        fs.compBushOuter.quaternion.copy(fs.compRod.quaternion);
      } else if (fs.arbArmGroup && fs.arbPivotPos && fs.arbStaticDir && fs.arbTcaBushGroup) {
        _pCompNow.copy(fs.pTcaIn).lerp(_pBjNow, 0.8);
        _tmpDir.subVectors(_pCompNow, fs.arbPivotPos);
        const curArmLen = _tmpDir.length();
        if (curArmLen > 1) {
          _tmpDir.normalize();
          fs.arbArmGroup.quaternion.setFromUnitVectors(fs.arbStaticDir, _tmpDir);
          fs.arbArmGroup.scale.setScalar(curArmLen / Math.max(1, fs.arbStaticLen));
        }
        fs.arbTcaBushGroup.position.copy(_pCompNow);
        // Align bushing sleeve slightly normal to TCA camber plane
        _tmpDir.subVectors(_pBjNow, fs.pTcaIn).normalize();
        fs.arbTcaBushGroup.quaternion.setFromAxisAngle(
          new THREE.Vector3(1, 0, 0),
          fs.sign * -Math.atan2(_tmpDir.y, Math.abs(_tmpDir.z)) * 0.65
        );
      }

      // Balljoint rubber boot tracks moving balljoint
      fs.balljointBoot.position.copy(_pBjNow).add(_tmpVec.set(0, 6, 0));

      // Strut telescoping between moving pStub and fixed upper spherical monoball pBearingCenter
      _tmpDir.subVectors(fs.pBearingCenter, _pStubNow);
      const strutDist = _tmpDir.length();
      _tmpDir.normalize();
      _tmpQuat.setFromUnitVectors(_upY, _tmpDir);

      fs.strutLowerGroup.position.copy(_pStubNow);
      fs.strutLowerGroup.quaternion.copy(_tmpQuat);

      fs.strutUpperGroup.position.copy(fs.pBearingCenter);
      fs.strutUpperGroup.quaternion.copy(_tmpQuat);

      const curFSpringLen = Math.max(40, strutDist - 38 - 154);
      fs.fSpring.scale.set(1, curFSpringLen / Math.max(1, fs.fSpringStaticLen), 1);

      // Hub, rotor, and AP caliper follow pStub + exact McPherson camber arc around X
      _tmpQuat.setFromUnitVectors(fs.strutStaticDir, _tmpDir);
      fs.wheelParent.quaternion.copy(_tmpQuat);
      _tmpVec.copy(fs.pStubStatic).applyQuaternion(_tmpQuat);
      fs.wheelParent.position.copy(_pStubNow).sub(_tmpVec);

      // Articulating Steering Track Rod & Outer Track Rod End track the knuckle steering arm
      _tmpVec
        .copy(fs.pTieOuterStatic)
        .sub(fs.pStubStatic)
        .applyQuaternion(_tmpQuat)
        .add(_pStubNow);
      _tmpDir.subVectors(_tmpVec, fs.pTieInner);
      const curTieLen = _tmpDir.length();
      fs.tieRodArm.position.copy(fs.pTieInner).add(_tmpVec).multiplyScalar(0.5);
      _tmpDir.normalize();
      fs.tieRodArm.quaternion.setFromUnitVectors(_upY, _tmpDir);
      fs.tieRodArm.scale.set(1, curTieLen / Math.max(1, fs.tieRodStaticLen), 1);
      fs.tieOuterGroup.position.copy(_tmpVec);
    }

    void _tmpMat4;
  };

  updateTravel(initialTravelMm);

  return {
    updateTravel,
  };
}
