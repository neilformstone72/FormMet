import * as THREE from 'three';
import { CageDimensions, CageTemplateId } from '../types/engineering';
import {
  ESCORT_MK2_SECTION_44_9,
  getEscortMk2DatumCoordinates,
} from '../data/escortMk2ChassisData';
import { VehicleWireframeModel } from './vehicleWireframes';

export interface VehicleInternalPanelsOptions {
  rideHeightMm: number;
  templateId?: CageTemplateId;
  isEscortPrep?: boolean;
  includeEngineBay?: boolean;
  includeCabin?: boolean;
  includeBoot?: boolean;
  /** Override vehicle default to force-show or hide the central transmission/propshaft tunnel. */
  includeTunnel?: boolean;
}

export interface VehicleInternalPanelsScene {
  group: THREE.Group;
  geometries: THREE.BufferGeometry[];
  materials: THREE.Material[];
}

interface PanelMetrics {
  isEscort: boolean;
  isMk1: boolean;
  isLocost: boolean;
  rearAxleX: number;
  frontAxleX: number;
  frontNoseX: number;
  frontCoreX: number;
  bulkheadX: number;
  firewallX: number;
  toeRearX: number;
  mainHoopX: number;
  rearSeatRiserX: number;
  rearBulkheadX: number;
  bootFrontX: number;
  bootRearX: number;
  bodyW: number;
  sillW: number;
  railZ: number;
  rearRailZ: number;
  cowlZ: number;
  waistZ: number;
  bayTopZ: number;
  wheelZ: number;
  archRadius: number;
  strutTowerX: number;
  strutTowerZ: number;
  strutTowerTopZ: number;
  strutTowerTiltRad?: number;
  hasStrutTowers: boolean;
  hasRearWheelTubs: boolean;
  hasSpareWell: boolean;
  hasCentralTunnel: boolean;
}

function resolvePanelMetrics(
  model: VehicleWireframeModel,
  dims: CageDimensions,
  unitScale: number,
  templateId?: CageTemplateId,
  isEscortPrep = false
): PanelMetrics {
  const L = dims.cabinLength * unitScale;
  const RL = dims.rearLength * unitScale;
  const FL = dims.frontLength * unitScale;
  const H = dims.height * unitScale;
  const W2 = dims.width * 0.5 * unitScale;

  if (model === 'escort-mk1' || model === 'escort-mk2') {
    const isMk1 = model === 'escort-mk1';
    const sec44 = ESCORT_MK2_SECTION_44_9;
    const rearAxleX = templateId === 'escort-gr4' ? -RL : -Math.max(RL, 1000);
    const frontAxleX = rearAxleX + sec44.wheelbaseNominalMm;
    const d44 = getEscortMk2DatumCoordinates(frontAxleX);
    // Match vehicleWireframes.ts verified bare-steel shell overhangs:
    // Mk1: +710 mm front / -845 mm rear; Mk2: +575 mm front / -930 mm rear.
    const frontNoseX = frontAxleX + (isMk1 ? 710 : 575);
    const rearTailX = rearAxleX - (isMk1 ? 845 : 930);
    return {
      isEscort: true,
      isMk1,
      isLocost: false,
      rearAxleX,
      frontAxleX,
      frontNoseX,
      frontCoreX: frontAxleX + (isMk1 ? 643 : 518),
      bulkheadX: L,
      firewallX: L + 45,
      toeRearX: L - 15,
      mainHoopX: 0,
      rearSeatRiserX: -280,
      rearBulkheadX: -620,
      bootFrontX: rearAxleX - 275,
      bootRearX: rearTailX + (isMk1 ? 60 : 74),
      bodyW: isMk1 ? 785 : 797.5,
      sillW: 685,
      railZ: isMk1 ? 380 : d44.yFrontBoltCenterHalfMm, // 327.2 mm (654.4 mm bolt CL)
      rearRailZ: isMk1 ? 450 : d44.yRearRailEndHalfMm, // 431.0 mm (862.0 mm rear boot rail)
      cowlZ: 688,
      waistZ: 660,
      bayTopZ: isMk1 ? 626 : 638,
      wheelZ: isMk1 ? 175 : 165,
      archRadius: 382,
      strutTowerX: frontAxleX,
      strutTowerZ: isMk1 ? 498 : d44.yStrutTopHalfMm, // 455.0 mm (910.0 mm Section A-A)
      strutTowerTopZ: isMk1 ? 556 : d44.zStrutTopFromFloorMm, // 565.80 mm (53.35 + 512.45)
      strutTowerTiltRad: isMk1 ? 0 : (sec44.strutInclinationDeg * Math.PI) / 180, // 9°15'
      hasStrutTowers: true,
      hasRearWheelTubs: true,
      hasSpareWell: true,
      hasCentralTunnel: !isEscortPrep,
    };
  }

  if (model === 'peugeot-205') {
    const frontAxleX = 1420;
    const rearAxleX = -1000;
    const frontNoseX = frontAxleX + 625;
    const rearTailX = rearAxleX - 660;
    return {
      isEscort: false,
      isMk1: false,
      isLocost: false,
      rearAxleX,
      frontAxleX,
      frontNoseX,
      frontCoreX: frontNoseX - 95,
      bulkheadX: L + 25,
      firewallX: L + 65,
      toeRearX: L - 10,
      mainHoopX: 0,
      rearSeatRiserX: -320,
      rearBulkheadX: -660,
      bootFrontX: rearAxleX - 110,
      bootRearX: rearTailX + 48,
      bodyW: 786,
      sillW: Math.max(650, W2 + 10),
      railZ: 390,
      rearRailZ: 460,
      cowlZ: 605,
      waistZ: 585,
      bayTopZ: 555,
      wheelZ: 170,
      archRadius: 365,
      strutTowerX: frontAxleX,
      strutTowerZ: 505,
      strutTowerTopZ: 545,
      hasStrutTowers: true,
      hasRearWheelTubs: true,
      hasSpareWell: false,
      hasCentralTunnel: true,
    };
  }

  if (model === 'miata-na-nb') {
    const rearAxleX = -765;
    const frontAxleX = rearAxleX + 2265;
    const frontNoseX = frontAxleX + 785;
    const rearTailX = rearAxleX - 900;
    return {
      isEscort: false,
      isMk1: false,
      isLocost: false,
      rearAxleX,
      frontAxleX,
      frontNoseX,
      frontCoreX: frontAxleX + 490,
      bulkheadX: L + 20,
      firewallX: L + 60,
      toeRearX: L - 15,
      mainHoopX: 0,
      rearSeatRiserX: -230,
      rearBulkheadX: -490,
      bootFrontX: rearAxleX - 140,
      bootRearX: rearTailX + 120,
      bodyW: 838,
      sillW: Math.max(640, W2 + 10),
      railZ: 365,
      rearRailZ: 440,
      cowlZ: 535,
      waistZ: 515,
      bayTopZ: 485,
      wheelZ: 165,
      archRadius: 362,
      strutTowerX: frontAxleX,
      strutTowerZ: 470,
      strutTowerTopZ: 465,
      hasStrutTowers: true,
      hasRearWheelTubs: true,
      hasSpareWell: true,
      hasCentralTunnel: true,
    };
  }

  if (model === 'rs200-groupb') {
    const frontAxleX = L + Math.min(FL - 180 * unitScale, 430 * unitScale);
    const rearAxleX = frontAxleX - 2530 * unitScale;
    const tubHalfW = Math.max(460, W2 * 0.76);
    const waistZ = Math.min(H * 0.48, Math.max(dims.harnessHeight * unitScale, 440));
    return {
      isEscort: false,
      isMk1: false,
      isLocost: true,
      rearAxleX,
      frontAxleX,
      frontNoseX: L + FL,
      frontCoreX: L + FL,
      bulkheadX: L,
      firewallX: L,
      toeRearX: L - 20,
      mainHoopX: 0,
      rearSeatRiserX: 0,
      rearBulkheadX: 0,
      bootFrontX: 0,
      bootRearX: -RL,
      bodyW: tubHalfW,
      sillW: tubHalfW,
      railZ: 320,
      rearRailZ: 320,
      cowlZ: Math.min(H * 0.62, waistZ + 185),
      waistZ,
      bayTopZ: 385,
      wheelZ: 195,
      archRadius: 365,
      strutTowerX: frontAxleX,
      strutTowerZ: 320,
      strutTowerTopZ: 520,
      hasStrutTowers: false,
      hasRearWheelTubs: false,
      hasSpareWell: false,
      hasCentralTunnel: true,
    };
  }

  // haynes-locost
  const bodyTopZ = Math.min(H * 0.65, Math.max(dims.harnessHeight * unitScale, 250));
  const frontAxleX = L + FL * 0.82;
  const rearAxleX = -RL * 0.44;
  return {
    isEscort: false,
    isMk1: false,
    isLocost: true,
    rearAxleX,
    frontAxleX,
    frontNoseX: L + FL + 180,
    frontCoreX: L + FL + 10,
    bulkheadX: L,
    firewallX: L + 18,
    toeRearX: L - 24,
    mainHoopX: 0,
    rearSeatRiserX: -85,
    rearBulkheadX: -120,
    bootFrontX: -120,
    bootRearX: -RL + 24,
    bodyW: W2,
    sillW: W2,
    railZ: W2 * 0.65,
    rearRailZ: W2 * 0.72,
    cowlZ: bodyTopZ + 145,
    waistZ: bodyTopZ,
    bayTopZ: 430,
    wheelZ: 170,
    archRadius: 340,
    strutTowerX: frontAxleX,
    strutTowerZ: W2 * 0.62,
    strutTowerTopZ: 410,
    hasStrutTowers: false,
    hasRearWheelTubs: false,
    hasSpareWell: false,
    hasCentralTunnel: true,
  };
}

/**
 * Builds detailed internal steel bodywork panels for Engine Bay, Passenger Compartment, and Boot:
 *  - Engine Bay: Radiator core support & slam panel, inner wing flitch aprons, strut towers, front wheelhouse tubs, firewall wing cheeks
 *  - Passenger Compartment: Pressed floor pans with bead-rolled stiffener ribs, box-section sills, heel-board riser, rear FIA bulkhead & parcel shelf
 *  - Boot: Rear inner wheelhouse tubs, stepped boot floor pan with recessed tank/spare well, rear tail slam panel & lamp pockets
 */
export function buildVehicleInternalPanels3D(
  model: VehicleWireframeModel,
  dims: CageDimensions,
  unitScale = 1.0,
  options: VehicleInternalPanelsOptions
): VehicleInternalPanelsScene {
  const {
    rideHeightMm,
    templateId,
    isEscortPrep = false,
    includeEngineBay = true,
    includeCabin = true,
    includeBoot = true,
    includeTunnel,
  } = options;

  const group = new THREE.Group();
  group.name = `vehicle-internal-steel-${model}`;
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };

  // Translucent satin sheet-steel materials so rollcage, chassis rails, engine, exhaust & propshaft stay clearly readable
  const matEngineSteel = new THREE.MeshStandardMaterial({
    color: 0x64748b,
    metalness: 0.72,
    roughness: 0.36,
    transparent: true,
    opacity: 0.36,
    side: THREE.DoubleSide,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: 1,
    polygonOffsetUnits: 1,
  });
  const matCabinSteel = new THREE.MeshStandardMaterial({
    color: 0x475569,
    metalness: 0.68,
    roughness: 0.42,
    transparent: true,
    opacity: 0.38,
    side: THREE.DoubleSide,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: 1,
    polygonOffsetUnits: 1,
  });
  const matBootSteel = new THREE.MeshStandardMaterial({
    color: 0x526072,
    metalness: 0.7,
    roughness: 0.4,
    transparent: true,
    opacity: 0.38,
    side: THREE.DoubleSide,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: 1,
    polygonOffsetUnits: 1,
  });
  const matFlangeSteel = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    metalness: 0.8,
    roughness: 0.28,
    transparent: true,
    opacity: 0.56,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const matSeamLine = new THREE.LineBasicMaterial({
    color: 0xcbd5e1,
    transparent: true,
    opacity: 0.52,
    depthWrite: false,
  });

  materials.push(matEngineSteel, matCabinSteel, matBootSteel, matFlangeSteel, matSeamLine);

  const m = resolvePanelMetrics(model, dims, unitScale, templateId, isEscortPrep);
  const floorY = rideHeightMm;

  // Vehicle local (x, z_up, y_left_right) -> Scene (x, floorY + z_up, -y_left_right)
  const vPt = (x: number, zUp: number, yLat: number) =>
    new THREE.Vector3(x, floorY + zUp, -yLat);

  const seamSegments: Array<[THREE.Vector3, THREE.Vector3]> = [];
  const engineQuads: Array<[THREE.Vector3, THREE.Vector3, THREE.Vector3, THREE.Vector3]> = [];
  const cabinQuads: Array<[THREE.Vector3, THREE.Vector3, THREE.Vector3, THREE.Vector3]> = [];
  const bootQuads: Array<[THREE.Vector3, THREE.Vector3, THREE.Vector3, THREE.Vector3]> = [];

  const pushQuad = (
    bucket: Array<[THREE.Vector3, THREE.Vector3, THREE.Vector3, THREE.Vector3]>,
    p0: THREE.Vector3,
    p1: THREE.Vector3,
    p2: THREE.Vector3,
    p3: THREE.Vector3,
    edgeMask: [boolean, boolean, boolean, boolean] = [true, true, true, true]
  ) => {
    bucket.push([p0, p1, p2, p3]);
    if (edgeMask[0]) seamSegments.push([p0, p1]);
    if (edgeMask[1]) seamSegments.push([p1, p2]);
    if (edgeMask[2]) seamSegments.push([p2, p3]);
    if (edgeMask[3]) seamSegments.push([p3, p0]);
  };

  const addRibMesh = (
    xCenter: number,
    zCenterUp: number,
    yLat: number,
    lenX: number,
    heightZ: number,
    widthY: number
  ) => {
    const geo = trackGeo(new THREE.BoxGeometry(lenX, heightZ, widthY));
    const mesh = new THREE.Mesh(geo, matFlangeSteel);
    mesh.position.set(xCenter, floorY + zCenterUp, -yLat);
    group.add(mesh);

    const edges = trackGeo(new THREE.EdgesGeometry(geo, 28));
    const lines = new THREE.LineSegments(edges, matSeamLine);
    lines.position.copy(mesh.position);
    group.add(lines);
  };

  const addExtrudedWithEdges = (
    shape: THREE.Shape,
    depth: number,
    mat: THREE.Material,
    setup: (msh: THREE.Object3D) => void
  ) => {
    const geo = trackGeo(
      new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false })
    );
    const mesh = new THREE.Mesh(geo, mat);
    setup(mesh);
    group.add(mesh);

    const edges = trackGeo(new THREE.EdgesGeometry(geo, 24));
    const lineMesh = new THREE.LineSegments(edges, matSeamLine);
    lineMesh.position.copy(mesh.position);
    lineMesh.rotation.copy(mesh.rotation);
    group.add(lineMesh);
  };

  // =========================================================================
  // 1. ENGINE BAY STEEL PANELS (Slam Panel, Radiator Core, Inner Wings, Strut Towers & Tubs)
  // =========================================================================
  if (includeEngineBay) {
    if (m.isLocost) {
      // Locost / Haynes: Aluminium-clad engine bay side walls, nose bulkhead & firewall
      const baySideH = m.waistZ;
      for (const sign of [1, -1]) {
        const yFront = sign * 245;
        const yBack = sign * m.sillW;
        pushQuad(
          engineQuads,
          vPt(m.frontCoreX, 85, yFront),
          vPt(m.firewallX, 0, yBack),
          vPt(m.firewallX, baySideH, yBack),
          vPt(m.frontCoreX, m.bayTopZ, yFront)
        );
      }
      // Radiator core bulkhead & firewall
      pushQuad(
        engineQuads,
        vPt(m.firewallX, 0, -m.sillW),
        vPt(m.firewallX, 0, m.sillW),
        vPt(m.firewallX, m.cowlZ, m.sillW * 0.92),
        vPt(m.firewallX, m.cowlZ, -m.sillW * 0.92)
      );
      pushQuad(
        engineQuads,
        vPt(m.frontCoreX, 85, -245),
        vPt(m.frontCoreX, 85, 245),
        vPt(m.frontCoreX, m.bayTopZ, 245),
        vPt(m.frontCoreX, m.bayTopZ, -245)
      );
    } else {
      const wingHalfW = m.bodyW - 56;
      const slamTopZ = m.isEscort ? (m.isMk1 ? 566 : 596) : m.bayTopZ - 48;
      const slamLowZ = 205;
      const radW = 315;
      const radBotZ = 248;
      const radTopZ = Math.min(slamTopZ - 58, 520);

      // A. Front Radiator Core Support Panel with centered radiator aperture
      const coreShape = new THREE.Shape();
      coreShape.moveTo(-wingHalfW + 32, slamLowZ);
      coreShape.lineTo(wingHalfW - 32, slamLowZ);
      coreShape.lineTo(wingHalfW - 12, slamTopZ);
      coreShape.lineTo(-wingHalfW + 12, slamTopZ);
      coreShape.closePath();

      const radHole = new THREE.Path();
      radHole.moveTo(-radW, radBotZ);
      radHole.lineTo(radW, radBotZ);
      radHole.lineTo(radW, radTopZ);
      radHole.lineTo(-radW, radTopZ);
      radHole.closePath();
      coreShape.holes.push(radHole);

      addExtrudedWithEdges(coreShape, 4, matEngineSteel, (obj) => {
        obj.rotation.y = Math.PI * 0.5;
        obj.position.set(m.frontCoreX, floorY, 0);
      });

      // Folded Top Slam Panel Shelf spanning behind front grille
      const slamDepth = 105;
      pushQuad(
        engineQuads,
        vPt(m.frontCoreX + 18, slamTopZ, -(wingHalfW - 18)),
        vPt(m.frontCoreX + 18, slamTopZ, wingHalfW - 18),
        vPt(m.frontCoreX - slamDepth, slamTopZ - 4, wingHalfW - 8),
        vPt(m.frontCoreX - slamDepth, slamTopZ - 4, -(wingHalfW - 8))
      );
      // Lower front core apron between chassis rails (tucked safely behind front valance)
      pushQuad(
        engineQuads,
        vPt(m.frontCoreX + 4, slamLowZ, -(m.railZ + 120)),
        vPt(m.frontCoreX + 4, slamLowZ, m.railZ + 120),
        vPt(m.frontNoseX - 32, 152, m.railZ + 90),
        vPt(m.frontNoseX - 32, 152, -(m.railZ + 90))
      );

      // B. LH & RH Inner Wing Flitch Aprons, Upper Wing Rails, Strut Towers & Front Wheelhouse Tubs
      const archX = m.frontAxleX;
      const archCenterZ = m.wheelZ;
      const archR = m.archRadius;
      const flitchOuterY = m.bodyW - 48;
      const flitchInnerY = m.railZ + 32; // Just outboard of longitudinal chassis rail

      for (const sign of [1, -1]) {
        // Forward flitch panel (frontCoreX -> frontAxleX + 345)
        pushQuad(
          engineQuads,
          vPt(m.frontCoreX, slamLowZ, sign * flitchInnerY),
          vPt(archX + 345, 130, sign * flitchInnerY),
          vPt(archX + 345, m.bayTopZ - 14, sign * flitchOuterY),
          vPt(m.frontCoreX, slamTopZ, sign * (wingHalfW - 12))
        );

        // Mid/Aft flitch wall running along chassis rail past strut tower to firewall
        pushQuad(
          engineQuads,
          vPt(archX + 345, 130, sign * flitchInnerY),
          vPt(m.firewallX, 118, sign * flitchInnerY),
          vPt(m.firewallX, m.cowlZ - 22, sign * (m.bodyW - 36)),
          vPt(archX + 345, m.bayTopZ - 14, sign * flitchOuterY)
        );

        // Upper wing-bolt ledge flange along top of inner wing (strictly inboard of outer wing skin)
        pushQuad(
          engineQuads,
          vPt(m.frontCoreX - 10, slamTopZ, sign * (wingHalfW - 34)),
          vPt(m.firewallX + 30, m.cowlZ - 22, sign * (m.bodyW - 58)),
          vPt(m.firewallX + 30, m.cowlZ - 26, sign * (m.bodyW - 26)),
          vPt(m.frontCoreX - 10, slamTopZ - 6, sign * (wingHalfW - 4))
        );

        // Rear-of-arch A-post closing flitch sealing front wheelhouse from footwell
        pushQuad(
          engineQuads,
          vPt(archX - archR + 18, 22, sign * (m.sillW - 20)),
          vPt(m.firewallX - 18, 24, sign * (m.bodyW - 22)),
          vPt(m.firewallX - 18, m.cowlZ - 22, sign * (m.bodyW - 26)),
          vPt(archX - archR + 18, 490, sign * flitchInnerY)
        );

        // McPherson Strut Tower / Suspension Top Dome (Section A-A: 9°15' inward lean on Mk2)
        if (m.hasStrutTowers) {
          const towerBaseZ = 148;
          const towerH = Math.max(240, m.strutTowerTopZ - towerBaseZ);
          const tiltRad = m.strutTowerTiltRad ?? 0;
          const towerGroup = new THREE.Group();
          towerGroup.name = `internal-strut-tower-${sign === 1 ? 'left' : 'right'}`;
          towerGroup.position.set(
            m.strutTowerX,
            floorY + m.strutTowerTopZ,
            -sign * m.strutTowerZ
          );
          // For Left (sign=+1 at -Z), inward top tilt means bottom swings toward -Z => rotate X by -tiltRad
          towerGroup.rotation.x = -sign * tiltRad;

          const towerGeo = trackGeo(
            new THREE.CylinderGeometry(78, 114, towerH, 18, 1, true)
          );
          const towerMesh = new THREE.Mesh(towerGeo, matEngineSteel);
          towerMesh.position.set(0, -towerH * 0.5, 0);
          towerGroup.add(towerMesh);

          const collarGeo = trackGeo(
            new THREE.RingGeometry(36, 86, 18)
          );
          collarGeo.rotateX(-Math.PI * 0.5);
          const collar = new THREE.Mesh(collarGeo, matFlangeSteel);
          collar.name = `internal-strut-collar-${sign === 1 ? 'left' : 'right'}`;
          towerGroup.add(collar);

          const towerEdges = trackGeo(new THREE.EdgesGeometry(towerGeo, 28));
          const towerLines = new THREE.LineSegments(towerEdges, matSeamLine);
          towerLines.position.copy(towerMesh.position);
          towerGroup.add(towerLines);

          group.add(towerGroup);
        }

        // Concentric Front Inner Wheelhouse Arch Tub
        const tubSteps = 14;
        const startA = -0.06;
        const endA = Math.PI + 0.06;
        const tubInnerY = m.strutTowerZ - 16;
        const tubOuterY = m.bodyW - 24;
        for (let i = 0; i < tubSteps; i++) {
          const a1 = startA + ((endA - startA) * i) / tubSteps;
          const a2 = startA + ((endA - startA) * (i + 1)) / tubSteps;
          const x1 = archX + Math.cos(a1) * archR;
          const z1 = Math.max(45, archCenterZ + Math.sin(a1) * archR);
          const x2 = archX + Math.cos(a2) * archR;
          const z2 = Math.max(45, archCenterZ + Math.sin(a2) * archR);
          pushQuad(
            engineQuads,
            vPt(x1, z1, sign * tubInnerY),
            vPt(x2, z2, sign * tubInnerY),
            vPt(x2, z2 - 12, sign * tubOuterY),
            vPt(x1, z1 - 12, sign * tubOuterY),
            [true, i === tubSteps - 1, true, i === 0]
          );
        }
      }

      // C. Bulkhead Firewall Wing-Cheek Extensions & Heater Plenum Wall
      // When Escort cockpit is already active, avoid Z-fighting at x = firewallX on central |y| < 635
      if (m.isEscort && isEscortPrep) {
        for (const sign of [1, -1]) {
          pushQuad(
            engineQuads,
            vPt(m.firewallX - 4, 215, sign * 635),
            vPt(m.firewallX - 4, 215, sign * (m.bodyW - 26)),
            vPt(m.firewallX - 4, m.cowlZ - 20, sign * (m.bodyW - 26)),
            vPt(m.firewallX - 4, m.cowlZ - 14, sign * 635)
          );
        }
        // Forward heater-bowl / wiper-motor plenum front closing wall (tucked cleanly under bonnet trailing edge)
        pushQuad(
          engineQuads,
          vPt(m.firewallX + 58, 565, -440),
          vPt(m.firewallX + 58, 565, 440),
          vPt(m.firewallX + 58, 668, 460),
          vPt(m.firewallX + 58, 668, -460)
        );
      } else {
        // Complete firewall + toe-boards + scuttle tray for non-Escort models
        const fwHalfW = m.bodyW - 35;
        const fwShape = new THREE.Shape();
        fwShape.moveTo(-fwHalfW, 210);
        fwShape.lineTo(-115, 210);
        fwShape.quadraticCurveTo(0, 270, 115, 210);
        fwShape.lineTo(fwHalfW, 210);
        fwShape.lineTo(fwHalfW, m.cowlZ - 18);
        fwShape.quadraticCurveTo(0, m.cowlZ + 24, -fwHalfW, m.cowlZ - 18);
        fwShape.closePath();

        addExtrudedWithEdges(fwShape, 4, matEngineSteel, (obj) => {
          obj.rotation.y = Math.PI * 0.5;
          obj.position.set(m.firewallX, floorY, 0);
        });

        for (const sign of [1, -1]) {
          pushQuad(
            engineQuads,
            vPt(m.toeRearX, 0, sign * 115),
            vPt(m.toeRearX, 0, sign * (m.sillW - 20)),
            vPt(m.firewallX, 210, sign * fwHalfW),
            vPt(m.firewallX, 210, sign * 115)
          );
        }
      }
    }
  }

  // =========================================================================
  // 2. PASSENGER COMPARTMENT STEEL PANELS (Floor Pans, Sills, Heel-Board, Rear Bulkhead)
  // =========================================================================
  if (includeCabin) {
    const panInnerY = m.isLocost ? 95 : 112;
    const panOuterY = Math.max(panInnerY + 120, m.sillW - 22);
    const panZ = m.isEscort && isEscortPrep ? -4 : 0; // Seat cleanly beneath plinth plates

    // A. LH & RH Main Cabin Floor Pans + Bead-Rolled Stiffener Channels
    for (const sign of [1, -1]) {
      pushQuad(
        cabinQuads,
        vPt(m.rearSeatRiserX, panZ, sign * panInnerY),
        vPt(m.toeRearX, panZ, sign * panInnerY),
        vPt(m.toeRearX, panZ, sign * panOuterY),
        vPt(m.rearSeatRiserX, panZ, sign * panOuterY)
      );

      // 3 pressed longitudinal floor stiffening ribs per side
      const ribLen = Math.max(240, m.toeRearX - m.rearSeatRiserX - 110);
      const ribMidX = (m.toeRearX + m.rearSeatRiserX) * 0.5;
      for (const frac of [0.24, 0.52, 0.78]) {
        const ribY = panInnerY + (panOuterY - panInnerY) * frac;
        addRibMesh(ribMidX, panZ + 6, sign * ribY, ribLen, 9, 34);
      }

      // B. Box-Section Door Sills (Inner vertical web, top tread sill, outer rocker wall)
      const sillFrontX = m.isLocost ? m.bulkheadX : m.cowlZ > 640 ? m.bulkheadX - 38 : m.bulkheadX;
      const sillRearX = m.isLocost ? m.rearBulkheadX : m.rearAxleX + 365;
      const sillIn = m.sillW - 22;
      const sillOut = m.sillW + 26;
      const sillH = m.isLocost ? m.waistZ : 132;
      const sillBot = m.isLocost ? 0 : -24;

      if (!m.isLocost) {
        pushQuad(
          cabinQuads,
          vPt(sillRearX, sillBot, sign * sillIn),
          vPt(sillFrontX, sillBot, sign * sillIn),
          vPt(sillFrontX, sillH, sign * sillIn),
          vPt(sillRearX, sillH, sign * sillIn)
        );
        pushQuad(
          cabinQuads,
          vPt(sillRearX, sillH, sign * sillIn),
          vPt(sillFrontX, sillH, sign * sillIn),
          vPt(sillFrontX, sillH, sign * sillOut),
          vPt(sillRearX, sillH, sign * sillOut)
        );
        pushQuad(
          cabinQuads,
          vPt(sillRearX, sillBot, sign * sillOut),
          vPt(sillFrontX, sillBot, sign * sillOut),
          vPt(sillFrontX, sillH, sign * sillOut),
          vPt(sillRearX, sillH, sign * sillOut)
        );

        // Footwell A-pillar kick panel & rear quarter interior panel
        pushQuad(
          cabinQuads,
          vPt(m.bulkheadX - 240, 132, sign * (m.bodyW - 42)),
          vPt(m.firewallX - 8, 132, sign * (m.bodyW - 38)),
          vPt(m.firewallX - 8, m.cowlZ - 28, sign * (m.bodyW - 38)),
          vPt(m.bulkheadX - 240, m.cowlZ - 32, sign * (m.bodyW - 42))
        );
        pushQuad(
          cabinQuads,
          vPt(m.rearBulkheadX - 40, 132, sign * (m.bodyW - 36)),
          vPt(-140, 132, sign * (m.bodyW - 22)),
          vPt(-140, m.waistZ - 16, sign * (m.bodyW - 22)),
          vPt(m.rearBulkheadX - 40, m.waistZ - 14, sign * (m.bodyW - 36))
        );
      }
    }

    // C. Central Transmission Tunnel (respects explicit includeTunnel override for clearance inspection)
    if (includeTunnel ?? m.hasCentralTunnel) {
      const tunH = m.isLocost ? 215 : 225;
      const tunHalf = m.isLocost ? 95 : 108;
      const tunShape = new THREE.Shape();
      tunShape.moveTo(-tunHalf, 0);
      tunShape.lineTo(-tunHalf * 0.78, tunH * 0.8);
      tunShape.quadraticCurveTo(0, tunH, tunHalf * 0.78, tunH * 0.8);
      tunShape.lineTo(tunHalf, 0);
      tunShape.lineTo(tunHalf - 6, 0);
      tunShape.lineTo(tunHalf * 0.78 - 5, tunH * 0.78);
      tunShape.quadraticCurveTo(0, tunH - 7, -tunHalf * 0.78 + 5, tunH * 0.78);
      tunShape.lineTo(-tunHalf + 6, 0);
      tunShape.closePath();

      const tunLen = Math.max(200, m.firewallX - m.rearSeatRiserX);
      addExtrudedWithEdges(tunShape, tunLen, matCabinSteel, (obj) => {
        obj.rotation.y = Math.PI * 0.5;
        obj.position.set(m.rearSeatRiserX, floorY, 0);
      });
    }

    // D. Rear Seat Heel-Board (Vertical Riser) + Rear Under-Seat Deck + FIA Rear Bulkhead / Parcel Shelf
    if (!m.isLocost) {
      const riserH = 295;
      const riserW = panOuterY;
      const heelShape = new THREE.Shape();
      heelShape.moveTo(-riserW, 0);
      heelShape.lineTo(-118, 0);
      heelShape.quadraticCurveTo(0, 232, 118, 0);
      heelShape.lineTo(riserW, 0);
      heelShape.lineTo(riserW, riserH);
      heelShape.lineTo(-riserW, riserH);
      heelShape.closePath();

      addExtrudedWithEdges(heelShape, 4, matCabinSteel, (obj) => {
        obj.rotation.y = Math.PI * 0.5;
        obj.position.set(m.rearSeatRiserX, floorY, 0);
      });

      // Stepped Under-Seat Deck (between heel-board and rear bulkhead)
      for (const sign of [1, -1]) {
        pushQuad(
          cabinQuads,
          vPt(m.rearBulkheadX, riserH, sign * 116),
          vPt(m.rearSeatRiserX, riserH, sign * 116),
          vPt(m.rearSeatRiserX, riserH, sign * (m.bodyW - 44)),
          vPt(m.rearBulkheadX, riserH, sign * (m.bodyW - 44))
        );
      }

      // Rear Cabin Seat-Back FIA Firewall & Parcel Shelf
      const shelfZ = m.waistZ - 18;
      const shelfTopX = m.rearBulkheadX - 55;
      pushQuad(
        cabinQuads,
        vPt(m.rearBulkheadX, riserH, -(m.bodyW - 44)),
        vPt(m.rearBulkheadX, riserH, m.bodyW - 44),
        vPt(shelfTopX, shelfZ, m.bodyW - 42),
        vPt(shelfTopX, shelfZ, -(m.bodyW - 42))
      );

      // Parcel shelf narrowed cleanly inboard of rear wheelhouse tubs/turrets aft of -780
      const parcelInboardW = Math.min(m.bodyW - 44, m.rearRailZ + 22);
      pushQuad(
        cabinQuads,
        vPt(m.bootFrontX, shelfZ, -parcelInboardW),
        vPt(m.bootFrontX, shelfZ, parcelInboardW),
        vPt(shelfTopX, shelfZ, m.bodyW - 42),
        vPt(shelfTopX, shelfZ, -(m.bodyW - 42))
      );
    } else {
      // Locost / Haynes rear cockpit bulkhead behind driver/passenger seats
      pushQuad(
        cabinQuads,
        vPt(m.rearBulkheadX, 0, -m.sillW),
        vPt(m.rearBulkheadX, 0, m.sillW),
        vPt(m.rearBulkheadX, m.waistZ, m.sillW * 0.94),
        vPt(m.rearBulkheadX, m.waistZ, -m.sillW * 0.94)
      );
    }
  }

  // =========================================================================
  // 3. BOOT / TRUNK STEEL PANELS (Rear Wheelhouse Tubs, Stepped Boot Floor, Well & Slam Panel)
  // =========================================================================
  if (includeBoot) {
    if (m.isLocost) {
      // Locost / Haynes rear boot & fuel tank tray + side skins
      const rW = m.sillW * 0.9;
      pushQuad(
        bootQuads,
        vPt(m.bootRearX, 20, -rW),
        vPt(m.bootFrontX, 20, -rW),
        vPt(m.bootFrontX, 20, rW),
        vPt(m.bootRearX, 20, rW)
      );
      pushQuad(
        bootQuads,
        vPt(m.bootRearX, 20, -rW),
        vPt(m.bootRearX, 20, rW),
        vPt(m.bootRearX, m.waistZ - 15, rW),
        vPt(m.bootRearX, m.waistZ - 15, -rW)
      );
      for (const sign of [1, -1]) {
        pushQuad(
          bootQuads,
          vPt(m.bootRearX, 20, sign * rW),
          vPt(m.bootFrontX, 20, sign * m.sillW),
          vPt(m.bootFrontX, m.waistZ, sign * m.sillW),
          vPt(m.bootRearX, m.waistZ - 15, sign * rW)
        );
      }
    } else {
      const bootFloorFrontX = m.rearAxleX + 185;
      const bootCenterHalfW = m.rearRailZ + 22; // ~472 mm clear between rear wheel tubs
      const bootSideHalfW = m.bodyW - 64;
      const bootFrontZ = 295;
      const bootTailZ = 264;

      // A. LH & RH Rear Inner Wheelhouse Tubs + Inboard Drum Cheeks
      if (m.hasRearWheelTubs) {
        const tubR = m.archRadius;
        const tubInnerY = bootCenterHalfW;
        const tubOuterY = m.bodyW - 18;
        const tubSteps = 14;
        const startA = -0.05;
        const endA = Math.PI + 0.05;

        for (const sign of [1, -1]) {
          const drumPts: THREE.Vector2[] = [];
          for (let i = 0; i <= tubSteps; i++) {
            const a = startA + ((endA - startA) * i) / tubSteps;
            const px = m.rearAxleX + Math.cos(a) * tubR;
            const pz = Math.max(125, m.wheelZ + Math.sin(a) * tubR);
            drumPts.push(new THREE.Vector2(px, pz));
          }
          for (let i = 0; i < tubSteps; i++) {
            const p1 = drumPts[i];
            const p2 = drumPts[i + 1];
            pushQuad(
              bootQuads,
              vPt(p1.x, p1.y, sign * tubInnerY),
              vPt(p2.x, p2.y, sign * tubInnerY),
              vPt(p2.x, p2.y - 10, sign * tubOuterY),
              vPt(p1.x, p1.y - 10, sign * tubOuterY),
              [true, i === tubSteps - 1, true, i === 0]
            );
          }

          // Vertical inboard circular drum closing cheek trimmed cleanly at boot floor height
          const sinCut = Math.max(-0.98, Math.min(0.98, (bootFrontZ - m.wheelZ) / tubR));
          const aStart = Math.asin(sinCut);
          const aEnd = Math.PI - aStart;
          const cheekShape = new THREE.Shape();
          const cheekSteps = 14;
          for (let i = 0; i <= cheekSteps; i++) {
            const a = aStart + ((aEnd - aStart) * i) / cheekSteps;
            const cx = m.rearAxleX + Math.cos(a) * tubR;
            const cz = m.wheelZ + Math.sin(a) * tubR;
            if (i === 0) {
              cheekShape.moveTo(cx, bootFrontZ);
            } else {
              cheekShape.lineTo(cx, cz);
            }
          }
          cheekShape.lineTo(m.rearAxleX + Math.cos(aEnd) * tubR, bootFrontZ);
          cheekShape.closePath();

          addExtrudedWithEdges(cheekShape, 3, matBootSteel, (obj) => {
            obj.position.set(0, floorY, -sign * tubInnerY - 1.5);
          });
        }
      }

      // B. Stepped Boot Floor Pan + Recessed Fuel Tank / Spare Wheel Well + Side Quarter Drop Wells
      if (m.hasSpareWell) {
        const wellFrontX = m.rearAxleX - 205; // -1205
        const wellRearX = Math.max(m.bootRearX + 160, m.rearAxleX - 650); // -1650
        const wellHalfW = 245;
        const wellFloorZ = 212;

        // Forward boot pan (ahead of well)
        pushQuad(
          bootQuads,
          vPt(wellFrontX, bootFrontZ - 6, -bootCenterHalfW),
          vPt(bootFloorFrontX, bootFrontZ, -bootCenterHalfW),
          vPt(bootFloorFrontX, bootFrontZ, bootCenterHalfW),
          vPt(wellFrontX, bootFrontZ - 6, bootCenterHalfW)
        );
        // LH & RH strips flanking the central tank/spare well
        for (const sign of [1, -1]) {
          pushQuad(
            bootQuads,
            vPt(wellRearX, bootTailZ + 4, sign * wellHalfW),
            vPt(wellFrontX, bootFrontZ - 6, sign * wellHalfW),
            vPt(wellFrontX, bootFrontZ - 6, sign * bootCenterHalfW),
            vPt(wellRearX, bootTailZ + 4, sign * bootCenterHalfW)
          );
        }
        const bootFloorRearX = m.isEscort && !m.isMk1 ? m.bootRearX + 62 : m.bootRearX;
        // Aft tail strip behind well
        pushQuad(
          bootQuads,
          vPt(bootFloorRearX, bootTailZ, -bootCenterHalfW),
          vPt(wellRearX, bootTailZ + 4, -bootCenterHalfW),
          vPt(wellRearX, bootTailZ + 4, bootCenterHalfW),
          vPt(bootFloorRearX, bootTailZ, bootCenterHalfW)
        );

        // Recessed tank/spare well pan + 4 sloped walls
        const wInF = wellFrontX - 22;
        const wInR = wellRearX + 22;
        const wInW = wellHalfW - 20;
        pushQuad(
          bootQuads,
          vPt(wInR, wellFloorZ, -wInW),
          vPt(wInF, wellFloorZ, -wInW),
          vPt(wInF, wellFloorZ, wInW),
          vPt(wInR, wellFloorZ, wInW)
        );
        pushQuad(
          bootQuads,
          vPt(wellFrontX, bootFrontZ - 6, -wellHalfW),
          vPt(wellFrontX, bootFrontZ - 6, wellHalfW),
          vPt(wInF, wellFloorZ, wInW),
          vPt(wInF, wellFloorZ, -wInW)
        );
        pushQuad(
          bootQuads,
          vPt(wInR, wellFloorZ, -wInW),
          vPt(wInR, wellFloorZ, wInW),
          vPt(wellRearX, bootTailZ + 4, wellHalfW),
          vPt(wellRearX, bootTailZ + 4, -wellHalfW)
        );
        for (const sign of [1, -1]) {
          pushQuad(
            bootQuads,
            vPt(wellRearX, bootTailZ + 4, sign * wellHalfW),
            vPt(wellFrontX, bootFrontZ - 6, sign * wellHalfW),
            vPt(wInF, wellFloorZ, sign * wInW),
            vPt(wInR, wellFloorZ, sign * wInW)
          );
        }
      } else {
        const bootFloorRearX = m.isEscort && !m.isMk1 ? m.bootRearX + 62 : m.bootRearX;
        pushQuad(
          bootQuads,
          vPt(bootFloorRearX, bootTailZ, -bootCenterHalfW),
          vPt(bootFloorFrontX, bootFrontZ, -bootCenterHalfW),
          vPt(bootFloorFrontX, bootFrontZ, bootCenterHalfW),
          vPt(bootFloorRearX, bootTailZ, bootCenterHalfW)
        );
      }

      // Rear Quarter Side Drop Wells (behind rear wheel tubs) & Stiffener Ribs
      const tailBotX = m.isEscort && !m.isMk1 ? m.bootRearX + 62 : m.bootRearX;
      const sideWellFrontX = m.rearAxleX - m.archRadius - 12;
      if (sideWellFrontX > tailBotX + 40) {
        for (const sign of [1, -1]) {
          pushQuad(
            bootQuads,
            vPt(tailBotX, bootTailZ - 18, sign * bootCenterHalfW),
            vPt(sideWellFrontX, bootTailZ - 14, sign * bootCenterHalfW),
            vPt(sideWellFrontX, bootTailZ - 14, sign * bootSideHalfW),
            vPt(tailBotX, bootTailZ - 18, sign * (bootSideHalfW - 20))
          );
          // Rear quarter interior wall above side drop well
          pushQuad(
            bootQuads,
            vPt(tailBotX, bootTailZ - 18, sign * (bootSideHalfW - 20)),
            vPt(sideWellFrontX, bootTailZ - 14, sign * bootSideHalfW),
            vPt(sideWellFrontX, m.waistZ - 32, sign * (m.bodyW - 36)),
            vPt(m.bootRearX, m.waistZ - 42, sign * (m.bodyW - 56))
          );
        }
      }
      for (const ry of [-220, 0, 220]) {
        addRibMesh((bootFloorFrontX + (m.rearAxleX - 185)) * 0.5, bootFrontZ + 4, ry, 280, 8, 32);
      }

      // C. Rear Tail Slam Closing Panel + Boot Gutter Lip + Inner Tail-Lamp Pockets
      const tailTopZ = m.isEscort ? (m.isMk1 ? 592 : 622) : m.waistZ - 45;
      pushQuad(
        bootQuads,
        vPt(tailBotX, bootTailZ - 26, -(bootSideHalfW - 18)),
        vPt(tailBotX, bootTailZ - 26, bootSideHalfW - 18),
        vPt(m.bootRearX - 10, tailTopZ, m.bodyW - 56),
        vPt(m.bootRearX - 10, tailTopZ, -(m.bodyW - 56))
      );
      // Folded bootlid weatherstrip gutter lip
      pushQuad(
        bootQuads,
        vPt(m.bootRearX - 10, tailTopZ, -(m.bodyW - 56)),
        vPt(m.bootRearX - 10, tailTopZ, m.bodyW - 56),
        vPt(m.bootRearX + 44, tailTopZ - 6, m.bodyW - 60),
        vPt(m.bootRearX + 44, tailTopZ - 6, -(m.bodyW - 60))
      );
      // Inner rear tail-lamp pocket housings
      for (const sign of [1, -1]) {
        const lampBox = trackGeo(new THREE.BoxGeometry(36, 95, 225));
        const lampMesh = new THREE.Mesh(lampBox, matFlangeSteel);
        lampMesh.position.set(m.bootRearX + 12, floorY + tailTopZ - 135, -sign * 545);
        group.add(lampMesh);
      }
    }
  }

  // Commit batched quad buckets for ultra-fast rendering
  const flushQuads = (
    quads: Array<[THREE.Vector3, THREE.Vector3, THREE.Vector3, THREE.Vector3]>,
    mat: THREE.Material
  ) => {
    if (quads.length === 0) return;
    const verts: number[] = [];
    for (const [p0, p1, p2, p3] of quads) {
      verts.push(p0.x, p0.y, p0.z, p1.x, p1.y, p1.z, p2.x, p2.y, p2.z);
      verts.push(p0.x, p0.y, p0.z, p2.x, p2.y, p2.z, p3.x, p3.y, p3.z);
    }
    const geo = trackGeo(new THREE.BufferGeometry());
    geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
    geo.computeVertexNormals();
    group.add(new THREE.Mesh(geo, mat));
  };

  flushQuads(engineQuads, matEngineSteel);
  flushQuads(cabinQuads, matCabinSteel);
  flushQuads(bootQuads, matBootSteel);

  if (seamSegments.length > 0) {
    const seamVerts: number[] = [];
    for (const [p1, p2] of seamSegments) {
      seamVerts.push(p1.x, p1.y, p1.z, p2.x, p2.y, p2.z);
    }
    const seamGeo = trackGeo(new THREE.BufferGeometry());
    seamGeo.setAttribute('position', new THREE.Float32BufferAttribute(seamVerts, 3));
    group.add(new THREE.LineSegments(seamGeo, matSeamLine));
  }

  return {
    group,
    geometries,
    materials,
  };
}
