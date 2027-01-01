import * as THREE from 'three';
import {
  CageAssemblyResult,
  CageDimensions,
  CageNode,
  CageTemplateId,
  DoorBarMountType,
  EscortArchFlareType,
  EscortBrakeSystemType,
  EscortDrivelineAngleType,
  EscortEnginePreset,
  EscortExhaustFlexJointType,
  EscortExhaustMufflerType,
  EscortExhaustPlacementType,
  EscortExhaustRouteType,
  EscortFrontBumperStyle,
  EscortFrontLocateType,
  EscortFrontSpoilerStyle,
  EscortGearboxType,
  EscortHeadlampStyle,
  EscortIrsSpec,
  EscortMk2InnerWingHoleSpec,
  EscortPedalBoxType,
  EscortPropshaftSpecType,
  EscortRearSpoilerFinish,
  EscortRearSpringType,
  EscortRearTurretType,
  EscortSpotlightConfig,
  UnitSystem,
  VehicleWheelDesign,
} from '../types/engineering';
import {
  buildVehicleWireframe,
  VehicleWireframeModel,
} from './vehicleWireframes';
import {
  buildRs200SolidModel,
  computeRearTireGeometryMm,
  computeTireGeometryMm,
  Rs200LiveryId,
  ShowroomWheelTireSpec,
} from './rs200SolidRenderer3d';
import { buildEscortMk2SolidModel } from './escortMk2SolidRenderer3d';
import { buildEscortMk1SolidModel } from './escortMk1SolidRenderer3d';
import { buildEscortMk2ChassisDatum3d } from './escortMk2Chassis3d';
import { buildEscortHardware3D } from './escortHardware3d';
import { buildVehicleInternalPanels3D } from './vehicleInternalPanels3d';
import {
  CornerArticulationPose,
  WheelClearanceSummary,
} from './wheelClearanceMath';

export type ShowroomBodyMode = 'solid' | 'xray' | 'cage-wire' | 'cage-only' | 'body-only';
export type ShowroomCageFinish = 'chromoly' | 'amber' | 'cobalt';
export type ShowroomStudioPreset = 'dark-cyclorama' | 'light-studio' | 'pit-bay';

export interface ShowroomMemberEntry {
  memberId: string;
  code: string;
  group: THREE.Group;
  explodeDir: THREE.Vector3;
}

export interface ShowroomBuildOptions {
  vehicleModel: VehicleWireframeModel;
  dims: CageDimensions;
  unit: UnitSystem;
  templateId?: CageTemplateId;
  cageResult?: CageAssemblyResult | null;
  cageNodes?: CageNode[];
  bodyMode: ShowroomBodyMode;
  livery: Rs200LiveryId;
  cageFinish: ShowroomCageFinish;
  showFloorShadow?: boolean;
  isSoftwareGl?: boolean;
  maxAnisotropy?: number;
  highlightClearance?: boolean;
  clearanceStatusByCode?: Record<string, 'clear' | 'tight' | 'interference'>;
  selectedMemberId?: string | null;
  wheelTire?: ShowroomWheelTireSpec;
  showChassisDatum?: boolean;
  escortArchFlare?: EscortArchFlareType;
  wheelDesign?: VehicleWheelDesign;
  frontQuarterBumpers?: EscortFrontBumperStyle;
  rearSpoilerFinish?: EscortRearSpoilerFinish;
  headlampStyle?: EscortHeadlampStyle;
  mk2InnerWingHoleSpec?: EscortMk2InnerWingHoleSpec;
  spotlightConfig?: EscortSpotlightConfig;
  frontSpoiler?: EscortFrontSpoilerStyle;
  rearBumper?: EscortFrontBumperStyle;
  doorBarMount?: DoorBarMountType;
  doorBarsInstalled?: boolean;
  showHardware?: boolean;
  showStdTunnel?: boolean;
  matchRearAxleToWheels?: boolean;
  escortRearSpring?: EscortRearSpringType;
  escortRearTurret?: EscortRearTurretType;
  escortIrsSpec?: Partial<EscortIrsSpec>;
  escortFrontLocate?: EscortFrontLocateType;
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
}

export interface ShowroomSceneAssets {
  root: THREE.Group;
  center: THREE.Vector3;
  radius: number;
  rideHeightMm: number;
  geometries: THREE.BufferGeometry[];
  materials: THREE.Material[];
  textures: THREE.Texture[];
  memberEntries: ShowroomMemberEntry[];
  clickableMeshes: THREE.Object3D[];
  applyExplode: (pct: number) => void;
  setClippingPlane: (plane: THREE.Plane | null) => void;
  applyWheelArticulation: (summary: WheelClearanceSummary | null) => void;
  dispose: () => void;
}

function getSolidPaintHex(livery: Rs200LiveryId): { color: number; metalness: number } {
  switch (livery) {
    case 'diamond-white':
      return { color: 0xedf1f6, metalness: 0.08 };
    case 'ford-blue':
      return { color: 0x1a3e8c, metalness: 0.36 };
    case 'rosso-red':
      return { color: 0xb91c1c, metalness: 0.22 };
    case 'signal-yellow':
      return { color: 0xfcdb38, metalness: 0.08 };
    case 'signal-orange':
      return { color: 0xe8481d, metalness: 0.08 };
    case 'signal-red':
      return { color: 0xaa041a, metalness: 0.08 };
    case 'signal-green':
      return { color: 0x21774f, metalness: 0.08 };
    case 'signal-blue':
      return { color: 0x005387, metalness: 0.08 };
    case 'rally-livery':
    default:
      return { color: 0xf1f5f9, metalness: 0.1 };
  }
}

function createGenericContactShadow(
  anisotropy: number
): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.clearRect(0, 0, 512, 256);

  const grad = ctx.createRadialGradient(256, 128, 30, 256, 128, 224);
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.72)');
  grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.35)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.save();
  ctx.scale(1, 0.54);
  ctx.beginPath();
  ctx.arc(256, 128 / 0.54, 240, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.max(1, anisotropy);
  tex.needsUpdate = true;
  return tex;
}

export function getDefaultRideHeightMm(
  vehicleModel: VehicleWireframeModel,
  templateId?: CageTemplateId,
  cageResult?: CageAssemblyResult | null
): number {
  const isEscort =
    templateId === 'escort-gr4' ||
    vehicleModel === 'escort-mk1' ||
    vehicleModel === 'escort-mk2' ||
    Boolean(cageResult?.members.some((m) => m.spec.id === 'es22'));
  const isPeugeot =
    vehicleModel === 'peugeot-205' ||
    Boolean(cageResult?.members.some((m) => m.spec.id === 'p205-sg1'));
  const isMiata = vehicleModel === 'miata-na-nb';
  if (isEscort) return 135;
  if (isPeugeot) return 130;
  if (isMiata) return 110;
  return 120;
}

/**
 * Builds the complete game-quality solid vehicle body + tubular steel cage assembly
 * for the dedicated 3D Solid Renderer Workspace.
 */
export function buildShowroomScene(options: ShowroomBuildOptions): ShowroomSceneAssets {
  const {
    vehicleModel,
    dims,
    unit,
    templateId,
    cageResult,
    cageNodes = [],
    bodyMode,
    livery,
    cageFinish,
    showFloorShadow = true,
    isSoftwareGl = false,
    maxAnisotropy = 4,
    highlightClearance = false,
    clearanceStatusByCode = {},
    selectedMemberId = null,
    wheelTire,
    showChassisDatum,
  } = options;

  const unitScale = unit === 'in' ? 25.4 : 1;
  const defaultRideHeightMm = getDefaultRideHeightMm(vehicleModel, templateId, cageResult);
  const tireGeo = wheelTire ? computeTireGeometryMm(wheelTire) : null;
  const rideHeightMm =
    tireGeo && (vehicleModel === 'escort-mk2' || vehicleModel === 'escort-mk1')
      ? Math.max(0, tireGeo.tireRadiusMm - 165)
      : tireGeo && vehicleModel === 'rs200-groupb'
        ? Math.max(0, tireGeo.tireRadiusMm - 195)
        : defaultRideHeightMm;

  const root = new THREE.Group();
  root.name = 'solid-showroom-root';
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];
  const memberEntries: ShowroomMemberEntry[] = [];
  const clickableMeshes: THREE.Object3D[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  const showBody = bodyMode !== 'cage-only';
  const showCage = bodyMode !== 'body-only';
  const isXray = bodyMode === 'xray';
  const isCageWire = bodyMode === 'cage-wire';

  const isEscortShowroom =
    templateId === 'escort-gr4' ||
    vehicleModel === 'escort-mk1' ||
    vehicleModel === 'escort-mk2' ||
    Boolean(cageResult?.members.some((m) => m.spec.id === 'es22'));

  const willMountEscortHardware =
    options.showHardware !== false &&
    bodyMode !== 'body-only' &&
    isEscortShowroom &&
    cageNodes.length > 0 &&
    Boolean(cageResult?.members.some((m) => m.spec.id === 'es22'));

  // ------------------------------------------------------------------
  // 1. Solid Game-Quality Vehicle Bodywork (or Wireframe Shell + Internal Steel Panels)
  // ------------------------------------------------------------------
  if (showBody) {
    if (isCageWire) {
      const wf = buildVehicleWireframe(vehicleModel, dims, unitScale, {
        wireColor: 0x38bdf8,
        ghostPanelOpacity: 0.08,
        opaqueSteel: false,
        showWheels: true,
        wheelStyle: 'solid',
        wheelDesign: options.wheelDesign ?? 'minilite',
        frontQuarterBumpers: options.frontQuarterBumpers ?? 'satin-black',
        rearSpoilerFinish: options.rearSpoilerFinish ?? 'matte-black-rubber',
        escortArchFlare: options.escortArchFlare ?? 'tarmac-1700',
        templateId,
      });
      wf.group.position.y = rideHeightMm;
      root.add(wf.group);
      geometries.push(...wf.geometries);
      materials.push(...wf.materials);

      const internalScene = buildVehicleInternalPanels3D(vehicleModel, dims, unitScale, {
        rideHeightMm,
        templateId,
        isEscortPrep: willMountEscortHardware,
        includeEngineBay: true,
        includeCabin: true,
        includeBoot: true,
        includeTunnel: options.showStdTunnel ? true : undefined,
      });
      root.add(internalScene.group);
      geometries.push(...internalScene.geometries);
      materials.push(...internalScene.materials);

      if (showFloorShadow) {
        const shTex = createGenericContactShadow(isSoftwareGl ? 1 : maxAnisotropy);
        if (shTex) {
          textures.push(shTex);
          const shGeo = trackGeo(new THREE.PlaneGeometry(4400, 2200));
          shGeo.rotateX(-Math.PI / 2);
          shGeo.userData.isGroundShadow = true;
          const shMat = trackMat(
            new THREE.MeshBasicMaterial({
              map: shTex,
              transparent: true,
              opacity: 0.52,
              depthWrite: false,
            })
          );
          const shMesh = new THREE.Mesh(shGeo, shMat);
          shMesh.position.set(220, 1.5, 0);
          shMesh.userData.isGroundShadow = true;
          root.add(shMesh);
        }
      }
    } else if (
      vehicleModel === 'rs200-groupb' ||
      vehicleModel === 'escort-mk2' ||
      vehicleModel === 'escort-mk1'
    ) {
      const solidResult =
        vehicleModel === 'rs200-groupb'
          ? buildRs200SolidModel(dims, unitScale, {
              livery,
              showWheels: true,
              showContactShadow: showFloorShadow,
              isSoftwareGl,
              maxAnisotropy,
              wheelTire,
            })
          : vehicleModel === 'escort-mk1'
            ? buildEscortMk1SolidModel(dims, unitScale, {
                livery,
                showWheels: true,
                showContactShadow: showFloorShadow,
                isSoftwareGl,
                maxAnisotropy,
                wheelTire,
                archFlare: options.escortArchFlare ?? 'tarmac-1700',
                wheelDesign: options.wheelDesign ?? 'minilite',
                frontQuarterBumpers: options.frontQuarterBumpers ?? 'chrome',
                headlampStyle: options.headlampStyle ?? 'round',
                spotlightConfig: options.spotlightConfig ?? 'quad',
                frontSpoiler: options.frontSpoiler ?? 'mexico-lip',
                rearBumper: options.rearBumper ?? 'chrome',
                showExhaustTip: !willMountEscortHardware,
                showStaticInteriorProps: !willMountEscortHardware,
                showStdTunnel: Boolean(options.showStdTunnel),
              })
            : buildEscortMk2SolidModel(dims, unitScale, {
                livery,
                showWheels: true,
                showContactShadow: showFloorShadow,
                isSoftwareGl,
                maxAnisotropy,
                wheelTire,
                archFlare: options.escortArchFlare ?? 'tarmac-1700',
                wheelDesign: options.wheelDesign ?? 'minilite',
                frontQuarterBumpers: options.frontQuarterBumpers ?? 'satin-black',
                rearSpoilerFinish: options.rearSpoilerFinish ?? 'matte-black-rubber',
                headlampStyle: options.headlampStyle ?? 'round',
                spotlightConfig: options.spotlightConfig ?? 'quad',
                frontSpoiler: options.frontSpoiler ?? 'gr4-airdam',
                rearBumper: options.rearBumper ?? 'satin-black',
                showExhaustTip: !willMountEscortHardware,
                showStaticInteriorProps: !willMountEscortHardware,
                showStdTunnel: Boolean(options.showStdTunnel),
                innerWingHoleSpec: options.mk2InnerWingHoleSpec ?? 'large-pre77',
              });
      solidResult.group.position.y = rideHeightMm;

      if (isXray) {
        const clonedMap = new Map<THREE.Material, THREE.Material>();
        solidResult.group.traverse((obj) => {
          if (obj.userData.isGroundShadow) return;
          const mesh = obj as THREE.Mesh;
          if (!mesh.isMesh || !mesh.material) return;
          const origMat = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material;
          if (!(origMat instanceof THREE.MeshPhysicalMaterial)) return;
          if (origMat.transparent) return; // keep tinted glass & decals as-is

          let ghost = clonedMap.get(origMat);
          if (!ghost) {
            const c = origMat.clone();
            c.transparent = true;
            c.opacity = 0.24;
            c.depthWrite = false;
            c.clearcoat = 0.65;
            c.needsUpdate = true;
            ghost = trackMat(c);
            clonedMap.set(origMat, ghost);
          }
          mesh.material = ghost;
          mesh.castShadow = false;
        });
      }

      root.add(solidResult.group);
      geometries.push(...solidResult.geometries);
      materials.push(...solidResult.materials);
      textures.push(...solidResult.textures);
    } else {
      // Upgrade any other vehicle profile's wireframe shell into a glossy clearcoat solid body + seam lines
      const wf = buildVehicleWireframe(vehicleModel, dims, unitScale, {
        wireColor: isXray ? 0x38bdf8 : 0x1e293b,
        ghostPanelOpacity: isXray ? 0.22 : 1.0,
        opaqueSteel: !isXray,
        showWheels: true,
        wheelStyle: 'solid',
        wheelDesign: options.wheelDesign ?? 'minilite',
        frontQuarterBumpers: options.frontQuarterBumpers ?? 'satin-black',
        rearSpoilerFinish: options.rearSpoilerFinish ?? 'matte-black-rubber',
        escortArchFlare: options.escortArchFlare ?? 'tarmac-1700',
        templateId,
      });
      const paint = getSolidPaintHex(livery);
      const solidShellMat = trackMat(
        new THREE.MeshPhysicalMaterial({
          color: paint.color,
          metalness: paint.metalness,
          roughness: 0.24,
          clearcoat: 1.0,
          clearcoatRoughness: 0.08,
          envMapIntensity: 1.32,
          transparent: isXray,
          opacity: isXray ? 0.26 : 1.0,
          depthWrite: !isXray,
          side: THREE.DoubleSide,
        })
      );
      const seamLineMat = trackMat(
        new THREE.LineBasicMaterial({
          color: isXray ? 0x38bdf8 : 0x0f172a,
          transparent: true,
          opacity: isXray ? 0.55 : 0.35,
        })
      );

      const isDedicatedDetailMesh = (node: THREE.Object3D): boolean => {
        let cur: THREE.Object3D | null = node;
        while (cur) {
          if (
            cur.name.startsWith('vehicle-solid-wheel') ||
            cur.name.startsWith('wheel-') ||
            cur.name.startsWith('escort-front-qtr-bumper') ||
            cur.name.startsWith('qtr-bumper-') ||
            cur.name.startsWith('escort-mk1-') ||
            cur.name.startsWith('escort-mk2-')
          ) {
            return true;
          }
          cur = cur.parent;
        }
        return false;
      };

      wf.group.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const m = obj as THREE.Mesh;
          const origMat = Array.isArray(m.material) ? m.material[0] : m.material;
          const keepOwnPbr = isDedicatedDetailMesh(m) || Boolean(origMat?.transparent);
          if (!keepOwnPbr) {
            m.material = solidShellMat;
          }
          m.castShadow = !isXray && !isSoftwareGl && !origMat?.transparent;
          m.receiveShadow = true;
        } else if ((obj as THREE.LineSegments).isLineSegments) {
          (obj as THREE.LineSegments).material = seamLineMat;
        }
      });
      wf.group.position.y = rideHeightMm;
      root.add(wf.group);
      geometries.push(...wf.geometries);
      materials.push(...wf.materials);

      if (showFloorShadow) {
        const shTex = createGenericContactShadow(isSoftwareGl ? 1 : maxAnisotropy);
        if (shTex) {
          textures.push(shTex);
          const shGeo = trackGeo(new THREE.PlaneGeometry(4400, 2200));
          shGeo.rotateX(-Math.PI / 2);
          shGeo.userData.isGroundShadow = true;
          const shMat = trackMat(
            new THREE.MeshBasicMaterial({
              map: shTex,
              transparent: true,
              opacity: 0.65,
              depthWrite: false,
            })
          );
          const shMesh = new THREE.Mesh(shGeo, shMat);
          shMesh.position.set(220, 1.5, 0);
          shMesh.userData.isGroundShadow = true;
          root.add(shMesh);
        }
      }
    }
  }

  // ------------------------------------------------------------------
  // 1B. Escort Mk2 Factory Chassis Datum & Strut Towers (Ford Section 44-9)
  // ------------------------------------------------------------------
  const shouldShowChassisDatum =
    vehicleModel === 'escort-mk2' && (Boolean(showChassisDatum) || isXray);
  if (shouldShowChassisDatum) {
    // Showroom scene is always in millimetres regardless of display unit preference
    const chassis = buildEscortMk2ChassisDatum3d(1, 1400);
    chassis.group.position.y = rideHeightMm;
    root.add(chassis.group);
    geometries.push(...chassis.geometries);
    materials.push(...chassis.materials);
  }

  // ------------------------------------------------------------------
  // 2. Active Tubular Steel Roll Cage / Spaceframe Assembly
  // ------------------------------------------------------------------
  if (showCage && cageResult && cageResult.members.length > 0) {
    const cageGroup = new THREE.Group();
    cageGroup.name = 'solid-showroom-cage';

    const finishProps =
      cageFinish === 'amber'
        ? { color: 0xf59e0b, metalness: 0.42, roughness: 0.24, emissive: 0x78350f, emissiveIntensity: 0.16 }
        : cageFinish === 'cobalt'
          ? { color: 0x2563eb, metalness: 0.46, roughness: 0.22, emissive: 0x1e3a8a, emissiveIntensity: 0.16 }
          : { color: 0xb9c4d2, metalness: 0.88, roughness: 0.26, emissive: 0x000000, emissiveIntensity: 0 };

    const matTube = trackMat(
      new THREE.MeshStandardMaterial({
        ...finishProps,
        envMapIntensity: 1.35,
      })
    );
    const matSelected = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        metalness: 0.42,
        roughness: 0.2,
        emissive: 0x0284c7,
        emissiveIntensity: 0.45,
      })
    );
    const matTight = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xf59e0b,
        metalness: 0.36,
        roughness: 0.25,
        emissive: 0xd97706,
        emissiveIntensity: 0.38,
      })
    );
    const matInterference = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xef4444,
        metalness: 0.3,
        roughness: 0.24,
        emissive: 0xb91c1c,
        emissiveIntensity: 0.55,
      })
    );

    const vUp = new THREE.Vector3(0, 1, 0);
    const vA = new THREE.Vector3();
    const vB = new THREE.Vector3();
    const vDir = new THREE.Vector3();
    const quat = new THREE.Quaternion();
    const mid = new THREE.Vector3();
    const cageCentroid = new THREE.Vector3();
    let centroidCount = 0;

    const toSceneVec = (p: { x: number; y: number; z: number }, out: THREE.Vector3) =>
      out.set(p.x * unitScale, rideHeightMm + p.z * unitScale, -p.y * unitScale);

    for (const m of cageResult.members) {
      if (m.points3D.length === 0) continue;
      cageCentroid.x += m.midpoint.x * unitScale;
      cageCentroid.y += rideHeightMm + m.midpoint.z * unitScale;
      cageCentroid.z += -m.midpoint.y * unitScale;
      centroidCount++;
    }
    if (centroidCount > 0) cageCentroid.divideScalar(centroidCount);

    const sharedUnitCyl = trackGeo(new THREE.CylinderGeometry(1, 1, 1, 16, 1, false));
    const sharedUnitBox = trackGeo(new THREE.BoxGeometry(2, 1, 2));
    const isBoltInDoorBar = options.doorBarMount === 'bolt-in';
    const areDoorBarsInstalled = options.doorBarsInstalled !== false;
    const matClevisSteel = isBoltInDoorBar
      ? trackMat(
          new THREE.MeshStandardMaterial({
            color: 0x334155,
            metalness: 0.78,
            roughness: 0.34,
          })
        )
      : null;
    const matClevisBolt =
      isBoltInDoorBar && areDoorBarsInstalled
        ? trackMat(
            new THREE.MeshStandardMaterial({
              color: 0xd9a441,
              metalness: 0.85,
              roughness: 0.28,
            })
          )
        : null;

    for (const m of cageResult.members) {
      if (m.points3D.length < 2) continue;
      const isDoorBar = m.spec.role === 'door-bar';
      const radius = Math.max(6, m.spec.outerDiameter * unitScale * 0.5);

      if (isDoorBar && isBoltInDoorBar && matClevisSteel) {
        const pStart = toSceneVec(m.points3D[0], new THREE.Vector3());
        const pEnd = toSceneVec(m.points3D[m.points3D.length - 1], new THREE.Vector3());
        const dir = new THREE.Vector3().subVectors(pEnd, pStart).normalize();
        const collarQuat = new THREE.Quaternion().setFromUnitVectors(vUp, dir);
        const boltDir = new THREE.Vector3(0, 0, 1);
        const boltQuat = new THREE.Quaternion().setFromUnitVectors(vUp, boltDir);

        for (const [endPt, sign] of [
          [pStart, 1],
          [pEnd, -1],
        ] as const) {
          const collar = new THREE.Mesh(sharedUnitCyl, matClevisSteel);
          collar.position.copy(endPt).addScaledVector(dir, sign * 28);
          collar.quaternion.copy(collarQuat);
          collar.scale.set(radius * 1.24, 56, radius * 1.24);
          collar.name = `doorbar-clevis-${m.spec.code}`;
          cageGroup.add(collar);

          if (matClevisBolt) {
            const bolt = new THREE.Mesh(sharedUnitCyl, matClevisBolt);
            bolt.position.copy(endPt).addScaledVector(dir, sign * 40);
            bolt.quaternion.copy(boltQuat);
            bolt.scale.set(6.5, radius * 2.9, 6.5);
            cageGroup.add(bolt);
          }
        }
      }

      if (isDoorBar && isBoltInDoorBar && !areDoorBarsInstalled) continue;

      const isSquare = m.spec.shape === 'square';
      const isSel = selectedMemberId !== null && m.spec.id === selectedMemberId;
      const cStatus = highlightClearance
        ? clearanceStatusByCode[m.spec.code] ?? clearanceStatusByCode[m.spec.code.toUpperCase()]
        : undefined;
      const memberMat = isSel
        ? matSelected
        : cStatus === 'interference'
          ? matInterference
          : cStatus === 'tight'
            ? matTight
            : matTube;

      const memberGroup = new THREE.Group();
      memberGroup.name = `cage-member-${m.spec.code}`;
      const memberMid = new THREE.Vector3(
        m.midpoint.x * unitScale,
        rideHeightMm + m.midpoint.z * unitScale,
        -m.midpoint.y * unitScale
      );
      const explodeDir = memberMid.clone().sub(cageCentroid);
      if (explodeDir.lengthSq() < 1) explodeDir.set(0, 1, 0);
      explodeDir.normalize();

      for (let i = 0; i < m.points3D.length - 1; i++) {
        toSceneVec(m.points3D[i], vA);
        toSceneVec(m.points3D[i + 1], vB);
        vDir.subVectors(vB, vA);
        const len = vDir.length();
        if (len < 1) continue;

        mid.addVectors(vA, vB).multiplyScalar(0.5);
        vDir.normalize();
        quat.setFromUnitVectors(vUp, vDir);

        const seg = new THREE.Mesh(isSquare ? sharedUnitBox : sharedUnitCyl, memberMat);
        seg.position.copy(mid);
        seg.quaternion.copy(quat);
        seg.scale.set(radius, len, radius);
        seg.castShadow = !isSoftwareGl;
        seg.receiveShadow = true;
        seg.userData.memberId = m.spec.id;
        seg.userData.memberCode = m.spec.code;
        memberGroup.add(seg);
        clickableMeshes.push(seg);
      }

      cageGroup.add(memberGroup);
      memberEntries.push({
        memberId: m.spec.id,
        code: m.spec.code,
        group: memberGroup,
        explodeDir,
      });
    }

    root.add(cageGroup);
  }

  // ------------------------------------------------------------------
  // 3. Escort Mechanical Hardware (Engine, Gearbox, Interior/Seats,
  //    Pedal Box, Atlas Rear Axle, AP Brakes, Suspension, Propshaft & Exhaust)
  // ------------------------------------------------------------------
  if (willMountEscortHardware) {
    const hardwareGroup = new THREE.Group();
    hardwareGroup.name = 'solid-showroom-escort-hardware';

    const rearTireGeo = wheelTire ? computeRearTireGeometryMm(wheelTire) : null;
    const rearOffsetDeltaMm = rearTireGeo ? rearTireGeo.offsetDeltaMm : 0;
    const baseWheelHalfTrack =
      vehicleModel === 'escort-mk1'
        ? options.escortArchFlare === 'standard-steel'
          ? 662
          : 724
        : options.escortArchFlare === 'standard-steel'
          ? 677
          : 725;
    const rearWheelTrackHalfMm = baseWheelHalfTrack + rearOffsetDeltaMm;
    const isWattsLinkage =
      options.escortRearSpring !== 'chapman-irs' &&
      Boolean(cageResult?.members.some((m) => m.spec.id === 'wl1' || m.spec.id === 'wl2'));

    buildEscortHardware3D({
      cageRoot: hardwareGroup,
      nodes: cageNodes,
      unitScale,
      rideHeightMm,
      isWattsLinkage,
      rearSpringType: options.escortRearSpring ?? 'coilover-4link',
      rearTurretType: options.escortRearTurret ?? 'round-turrets',
      escortIrsSpec: options.escortIrsSpec,
      frontLocateType: options.escortFrontLocate ?? 'compression-strut',
      enginePreset: options.escortEnginePreset ?? 'none',
      gearboxOption: options.escortGearboxOption ?? 'matched-default',
      pedalBoxType: options.escortPedalBox ?? 'floor-bias',
      brakeSystemType: options.escortBrakeSystem ?? 'twin-bias-cylinders',
      exhaustRoute: options.escortExhaustRoute ?? 'over-axle-lh',
      exhaustMuffler: options.escortExhaustMuffler ?? 'resonator-plus-rear',
      exhaustPlacement: options.escortExhaustPlacement ?? 'boot-recess-lh',
      exhaustFlexJoint: options.escortExhaustFlexJoint ?? 'none',
      propshaftSpec: options.escortPropshaftSpec ?? 'one-piece-hd-steel',
      drivelineAngle: options.escortDrivelineAngle ?? 'matched-parallel',
      isSoftwareGl,
      toSceneVec: (p, s, yLift = 0) => new THREE.Vector3(p.x * s, yLift + p.z * s, -p.y * s),
      disposableGeos: geometries,
      disposableMats: materials,
      matchRearAxleToWheels: Boolean(options.matchRearAxleToWheels),
      rearWheelTrackHalfMm,
      rearTailX: vehicleModel === 'escort-mk1' ? -1853 : -1930,
    });

    root.add(hardwareGroup);
  }

  // Compute exact framing center & bounding radius (ignoring contact shadow plane)
  root.updateMatrixWorld(true);
  const box = new THREE.Box3();
  const tempBox = new THREE.Box3();
  root.traverse((obj) => {
    if (obj.userData.isGroundShadow) return;
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh || !mesh.geometry) return;
    if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox();
    if (!mesh.geometry.boundingBox) return;
    tempBox.copy(mesh.geometry.boundingBox).applyMatrix4(mesh.matrixWorld);
    box.union(tempBox);
  });

  const center = new THREE.Vector3(230, 620, 0);
  let radius = 2100;
  if (!box.isEmpty()) {
    box.getCenter(center);
    const sz = new THREE.Vector3();
    box.getSize(sz);
    radius = Math.max(950, sz.length() * 0.5);
  }

  const applyExplode = (pct: number) => {
    const dist = Math.max(0, Math.min(100, pct)) * 6.5;
    for (const entry of memberEntries) {
      entry.group.position.copy(entry.explodeDir).multiplyScalar(dist);
    }
  };

  const setClippingPlane = (plane: THREE.Plane | null) => {
    const planes = plane ? [plane] : [];
    root.traverse((obj) => {
      if (obj.userData.isGroundShadow) return;
      const mesh = obj as THREE.Mesh;
      if (!mesh.isMesh || !mesh.material) return;
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const m of mats) {
        m.clippingPlanes = planes;
        m.clipShadows = Boolean(plane);
        m.needsUpdate = true;
      }
    });
  };

  // Capture wheel assemblies, ground shadows & top-level chassis groups for zero-rebuild 60fps articulation
  interface ArticulatedWheelEntry {
    group: THREE.Object3D;
    axle: 'front' | 'rear';
    side: 'left' | 'right';
    sign: 1 | -1;
    basePos: THREE.Vector3;
    tireMat: THREE.MeshStandardMaterial | null;
  }
  const wheelEntries: ArticulatedWheelEntry[] = [];
  const groundShadows: Array<{ obj: THREE.Object3D; baseY: number }> = [];
  const chassisRootChildren = root.children.map((child) => ({
    obj: child,
    baseY: child.position.y,
  }));

  root.traverse((obj) => {
    if (obj.userData.isGroundShadow) {
      groundShadows.push({ obj, baseY: obj.position.y });
      return;
    }
    const wc = obj.userData.wheelCorner as
      | { axle: 'front' | 'rear'; side: 'left' | 'right'; sign: 1 | -1 }
      | undefined;
    if (!wc) return;
    let tireMat: THREE.MeshStandardMaterial | null = null;
    const tireMesh = obj.getObjectByName('wheel-tire') as THREE.Mesh | undefined;
    if (tireMesh && tireMesh.material instanceof THREE.MeshStandardMaterial) {
      tireMat = trackMat(tireMesh.material.clone());
      tireMesh.material = tireMat;
    }
    wheelEntries.push({
      group: obj,
      axle: wc.axle,
      side: wc.side,
      sign: wc.sign,
      basePos: obj.position.clone(),
      tireMat,
    });
  });

  const DEG2RAD = Math.PI / 180;
  const applyWheelArticulation = (summary: WheelClearanceSummary | null) => {
    const bodyShiftY = summary ? summary.bodyVerticalShiftMm : 0;
    for (const c of chassisRootChildren) {
      c.obj.position.y = c.baseY + bodyShiftY;
    }
    for (const s of groundShadows) {
      // Keep contact shadow glued to studio floor y ≈ 1 mm regardless of body lift/drop
      s.obj.position.y = s.baseY - bodyShiftY;
    }

    for (const w of wheelEntries) {
      if (!summary) {
        w.group.position.copy(w.basePos);
        w.group.rotation.set(0, 0, 0, 'YXZ');
        if (w.tireMat) {
          w.tireMat.emissive.setHex(0x000000);
          w.tireMat.emissiveIntensity = 0;
        }
        continue;
      }

      const corner: CornerArticulationPose =
        w.axle === 'front'
          ? w.side === 'left'
            ? summary.corners.frontLeft
            : summary.corners.frontRight
          : w.side === 'left'
            ? summary.corners.rearLeft
            : summary.corners.rearRight;

      // Vertical displacement (+ = bump up into wheel arch)
      w.group.position.x = w.basePos.x;
      w.group.position.y = w.basePos.y + corner.verticalDeltaMm;
      // Engineering +Y (left) maps to Three.js -Z: moving outboard shifts Z by -sign * lateralDeltaOutboardMm
      w.group.position.z = w.basePos.z - w.sign * corner.lateralDeltaOutboardMm;

      // Exact rigid-body Euler (YXZ): Ackermann steering yaw first around +Y, then camber tilt around +X
      // Right-hand rule: +rotation.y turns front (+X) toward -Z (left turn);
      //                  -sign * camberRad tilts top (+Y) inward toward Z = 0 when camberDeg < 0
      w.group.rotation.order = 'YXZ';
      w.group.rotation.y = corner.steerDeg * DEG2RAD;
      w.group.rotation.x = -w.sign * corner.camberDeg * DEG2RAD;
      w.group.rotation.z = 0;

      // Keep tyres strictly matte black (clearance status is shown in the Fitment HUD without tinting rubber brown/red)
      if (w.tireMat) {
        w.tireMat.emissive.setHex(0x000000);
        w.tireMat.emissiveIntensity = 0;
      }
    }
  };

  const dispose = () => {
    for (const g of geometries) g.dispose();
    for (const m of materials) m.dispose();
    for (const t of textures) t.dispose();
    geometries.length = 0;
    materials.length = 0;
    textures.length = 0;
  };

  return {
    root,
    center,
    radius,
    rideHeightMm,
    geometries,
    materials,
    textures,
    memberEntries,
    clickableMeshes,
    applyExplode,
    setClippingPlane,
    applyWheelArticulation,
    dispose,
  };
}
