import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { TrackballControls } from 'three/addons/controls/TrackballControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  AlertTriangle,
  Box,
  Camera,
  Car,
  CheckCircle2,
  Copy,
  Eye,
  EyeOff,
  Flame,
  Grid,
  Info,
  Layers,
  Magnet,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  Ruler,
  ShieldCheck,
  Trash2,
  User,
  Wrench,
  X,
} from 'lucide-react';
import {
  computeMeasurement3D,
  formatMeasureLength,
  formatSignedDelta,
  MeasuredPoint3D,
  Measurement3D,
  snapToNearestCageNode,
} from '../utils/measure3dMath';
import {
  CageAssemblyResult,
  CageDimensions,
  CageNode,
  CageTemplateId,
  ComputedCageMember,
  DoorBarMountType,
  EscortArchFlareType,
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
  EscortRearLinkageType,
  EscortRearSpringType,
  EscortRearTurretType,
  LocostKitSpec,
  SuggestedSolutionAction,
  UnitSystem,
} from '../types/engineering';
import { ESCORT_ARCH_FLARE_OPTIONS } from '../utils/escortMk2SolidRenderer3d';
import {
  ESCORT_BRAKE_SYSTEM_OPTIONS,
  ESCORT_PEDAL_BOX_OPTIONS,
} from '../utils/escortCockpit3d';
import {
  buildEscortHardware3D,
  computeEscortRearAxleSpec,
  EscortDynamicLinkRef,
  EscortHardwareController,
} from '../utils/escortHardware3d';
import {
  ESCORT_ENGINE_PRESET_OPTIONS,
  ESCORT_GEARBOX_OPTIONS,
} from '../utils/escortEngineMockups3d';
import {
  ESCORT_EXHAUST_FLEX_JOINT_OPTIONS,
  ESCORT_EXHAUST_MUFFLER_OPTIONS,
  ESCORT_EXHAUST_ROUTE_OPTIONS,
} from '../utils/escortExhaust3d';
import { ESCORT_PROPSHAFT_SPEC_OPTIONS } from '../utils/escortPropshaft3d';
import { buildLocostSubAssemblies } from '../utils/locost3dBuilder';
import {
  buildVehicleWireframe,
  calculateVehicleClearance,
  ESCORT_FRONT_BUMPER_OPTIONS,
  EscortFrontBumperStyle,
  EscortRearSpoilerFinish,
  getDefaultVehicleForTemplate,
  getEscortWheelTrackSpec,
  getOpaqueShellFinishSpec,
  OPAQUE_SHELL_FINISH_OPTIONS,
  OpaqueShellFinishId,
  VEHICLE_WHEEL_DESIGN_OPTIONS,
  VEHICLE_WHEEL_STAGGER_OPTIONS,
  VEHICLE_WIREFRAME_OPTIONS,
  VehicleWheelDesign,
  VehicleWireframeModel,
  WheelWidthStaggerMode,
} from '../utils/vehicleWireframes';
import { buildVehicleInternalPanels3D } from '../utils/vehicleInternalPanels3d';
import { CockpitErgoInput, CockpitErgoReport } from '../utils/cockpitErgoMath';
import { buildCockpitErgo3D } from '../utils/cockpitErgo3d';
import {
  buildRs200SolidModel,
  RS200_LIVERY_OPTIONS,
  Rs200LiveryId,
} from '../utils/rs200SolidRenderer3d';
import {
  buildEscortTubularFrontEnd3d,
  type TubularFrontEndMetrics,
  type TubularFrontLayout,
} from '../utils/escortTubularFrontEnd3d';

interface Cage3DViewportProps {
  result: CageAssemblyResult;
  nodes: CageNode[];
  unit: UnitSystem;
  templateId?: CageTemplateId;
  selectedMemberId: string | null;
  onSelectMember: (memberId: string | null) => void;
  onSelectWeldJoint?: (jointId: string) => void;
  activeStep: number | null; // null = show all steps finished; number = assembly step scrubbing
  kitSpec?: LocostKitSpec;
  dimensions?: CageDimensions;
  escortRearSpring?: EscortRearSpringType;
  onEscortRearSpringChange?: (spring: EscortRearSpringType) => void;
  escortRearTurret?: EscortRearTurretType;
  onEscortRearTurretChange?: (turret: EscortRearTurretType) => void;
  escortIrsSpec?: Partial<EscortIrsSpec>;
  escortArchFlare?: EscortArchFlareType;
  onEscortArchFlareChange?: (flare: EscortArchFlareType) => void;
  escortWheelDesign?: VehicleWheelDesign;
  onEscortWheelDesignChange?: (design: VehicleWheelDesign) => void;
  escortFrontBumpers?: EscortFrontBumperStyle;
  onEscortFrontBumpersChange?: (style: EscortFrontBumperStyle) => void;
  escortRearSpoilerFinish?: EscortRearSpoilerFinish;
  onEscortRearSpoilerFinishChange?: (finish: EscortRearSpoilerFinish) => void;
  escortRearLinkage?: EscortRearLinkageType;
  onEscortRearLinkageChange?: (linkage: EscortRearLinkageType) => void;
  escortFrontLocate?: EscortFrontLocateType;
  escortEnginePreset?: EscortEnginePreset;
  onEscortEngineChange?: (preset: EscortEnginePreset) => void;
  escortGearboxOption?: EscortGearboxType;
  onEscortGearboxChange?: (gearbox: EscortGearboxType) => void;
  escortPedalBox?: EscortPedalBoxType;
  onEscortPedalBoxChange?: (pedalBox: EscortPedalBoxType) => void;
  escortBrakeSystem?: EscortBrakeSystemType;
  onEscortBrakeSystemChange?: (brakeSystem: EscortBrakeSystemType) => void;
  escortExhaustRoute?: EscortExhaustRouteType;
  onEscortExhaustRouteChange?: (route: EscortExhaustRouteType) => void;
  escortExhaustMuffler?: EscortExhaustMufflerType;
  onEscortExhaustMufflerChange?: (muffler: EscortExhaustMufflerType) => void;
  escortExhaustPlacement?: EscortExhaustPlacementType;
  escortExhaustFlexJoint?: EscortExhaustFlexJointType;
  onEscortExhaustFlexJointChange?: (joint: EscortExhaustFlexJointType) => void;
  escortPropshaftSpec?: EscortPropshaftSpecType;
  onEscortPropshaftSpecChange?: (spec: EscortPropshaftSpecType) => void;
  escortDrivelineAngle?: EscortDrivelineAngleType;
  onApplySuggestedSolution?: (action: SuggestedSolutionAction) => void;
  onApplyAllSuggestedSolutions?: (actions: SuggestedSolutionAction[]) => void;
  cockpitErgoInput?: CockpitErgoInput;
  cockpitErgoReport?: CockpitErgoReport;
  showDriverErgo?: boolean;
  onToggleDriverErgo?: () => void;
  doorBarMount?: DoorBarMountType;
  doorBarsInstalled?: boolean;
}

type FutureVisibility = 'ghost' | 'solid' | 'hidden';
type CameraPreset = 'iso' | 'top' | 'bottom' | 'side' | 'front';
type ViewportDockTab = 'view' | 'layers' | 'inspect';

// Pre-allocated math helpers outside render/animation loops (zero GC churn)
const _vA = new THREE.Vector3();
const _vB = new THREE.Vector3();
const _vDir = new THREE.Vector3();
const _vUp = new THREE.Vector3(0, 1, 0);
const _quat = new THREE.Quaternion();
const _camTargetPos = new THREE.Vector3();
const _camTargetLook = new THREE.Vector3();
const _camTargetUp = new THREE.Vector3(0, 1, 0);

function detectSoftwareWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export const Cage3DViewport: React.FC<Cage3DViewportProps> = ({
  result,
  nodes,
  unit,
  templateId,
  selectedMemberId,
  onSelectMember,
  onSelectWeldJoint,
  activeStep,
  kitSpec,
  dimensions,
  escortRearSpring,
  onEscortRearSpringChange,
  escortRearTurret,
  onEscortRearTurretChange,
  escortIrsSpec,
  escortArchFlare,
  onEscortArchFlareChange,
  escortWheelDesign,
  onEscortWheelDesignChange,
  escortFrontBumpers,
  onEscortFrontBumpersChange,
  escortRearSpoilerFinish,
  onEscortRearSpoilerFinishChange,
  escortRearLinkage,
  onEscortRearLinkageChange,
  escortFrontLocate,
  escortEnginePreset,
  onEscortEngineChange,
  escortGearboxOption,
  onEscortGearboxChange,
  escortPedalBox,
  onEscortPedalBoxChange,
  escortBrakeSystem,
  onEscortBrakeSystemChange,
  escortExhaustRoute,
  onEscortExhaustRouteChange,
  escortExhaustMuffler,
  onEscortExhaustMufflerChange,
  escortExhaustPlacement,
  escortExhaustFlexJoint,
  onEscortExhaustFlexJointChange,
  escortPropshaftSpec,
  onEscortPropshaftSpecChange,
  escortDrivelineAngle,
  onApplySuggestedSolution,
  onApplyAllSuggestedSolutions,
  cockpitErgoInput,
  cockpitErgoReport,
  showDriverErgo = false,
  onToggleDriverErgo,
  doorBarMount = 'welded',
  doorBarsInstalled = true,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [explodePct, setExplodePct] = useState(0);
  const [futureMode, setFutureMode] = useState<FutureVisibility>('ghost');
  const [showFloorGrid, setShowFloorGrid] = useState(true);
  const [showWeldHeatmap, setShowWeldHeatmap] = useState(true);
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [dockTab, setDockTab] = useState<ViewportDockTab>('view');
  const [isFullWindow, setIsFullWindow] = useState(false);
  const [contextLost, setContextLost] = useState(false);

  // Interactive 3D Tape Measure state (exact Euclidean geometry in vehicle mm)
  const [measureMode, setMeasureMode] = useState(false);
  const [snapToNodes, setSnapToNodes] = useState(true);
  const [pendingMeasurePoint, setPendingMeasurePoint] = useState<MeasuredPoint3D | null>(null);
  const [measurements, setMeasurements] = useState<Measurement3D[]>([]);
  const [copiedMeasureId, setCopiedMeasureId] = useState<string | null>(null);

  const measureModeRef = useRef(measureMode);
  measureModeRef.current = measureMode;
  const snapToNodesRef = useRef(snapToNodes);
  snapToNodesRef.current = snapToNodes;
  const pendingMeasureRef = useRef<MeasuredPoint3D | null>(pendingMeasurePoint);
  pendingMeasureRef.current = pendingMeasurePoint;
  const latestNodesRef = useRef<CageNode[]>(nodes);
  latestNodesRef.current = nodes;
  const latestUnitRef = useRef<UnitSystem>(unit);
  latestUnitRef.current = unit;
  const latestRideHeightMmRef = useRef<number>(135);

  // Bodyshell wireframe & design clearance verification state
  const [selectedVehicleModel, setSelectedVehicleModel] = useState<VehicleWireframeModel>(() =>
    getDefaultVehicleForTemplate(templateId ?? 'escort-gr4')
  );
  const [vehicleDisplayMode, setVehicleDisplayMode] = useState<
    'opaque' | 'solid' | 'ghost' | 'wire' | 'off'
  >('ghost');
  const [opaqueFinish, setOpaqueFinish] = useState<OpaqueShellFinishId>('bare-steel');
  const [wheelDisplayStyle, setWheelDisplayStyle] = useState<'wire' | 'solid'>('wire');
  const [wheelDesign, setWheelDesign] = useState<VehicleWheelDesign>(
    () => escortWheelDesign ?? 'minilite'
  );
  const [wheelStagger, setWheelStagger] = useState<WheelWidthStaggerMode>('tarmac-stagger');
  const [matchRearAxleToWheels, setMatchRearAxleToWheels] = useState(false);
  const [rearSpoilerFinish, setRearSpoilerFinish] = useState<EscortRearSpoilerFinish>(
    () => escortRearSpoilerFinish ?? 'matte-black-rubber'
  );
  const [frontQuarterBumpers, setFrontQuarterBumpers] = useState<EscortFrontBumperStyle>(
    () => escortFrontBumpers ?? 'satin-black'
  );
  useEffect(() => {
    if (escortWheelDesign) setWheelDesign(escortWheelDesign);
  }, [escortWheelDesign]);
  useEffect(() => {
    if (escortFrontBumpers) setFrontQuarterBumpers(escortFrontBumpers);
  }, [escortFrontBumpers]);
  useEffect(() => {
    if (escortRearSpoilerFinish) setRearSpoilerFinish(escortRearSpoilerFinish);
  }, [escortRearSpoilerFinish]);

  const handleWheelDesignChange = (next: VehicleWheelDesign) => {
    setWheelDesign(next);
    onEscortWheelDesignChange?.(next);
  };
  const handleFrontQuarterBumpersChange = (next: EscortFrontBumperStyle) => {
    setFrontQuarterBumpers(next);
    onEscortFrontBumpersChange?.(next);
  };
  const handleRearSpoilerFinishChange = (next: EscortRearSpoilerFinish) => {
    setRearSpoilerFinish(next);
    onEscortRearSpoilerFinishChange?.(next);
  };
  const [rs200Livery, setRs200Livery] = useState<Rs200LiveryId>('rally-livery');
  const [showCageInSolid, setShowCageInSolid] = useState(false);
  const [showInternalPanels, setShowInternalPanels] = useState(true);
  const [showStdTunnel, setShowStdTunnel] = useState(false);
  const [internalZones, setInternalZones] = useState<{
    engineBay: boolean;
    cabin: boolean;
    boot: boolean;
  }>({ engineBay: true, cabin: true, boot: true });
  const [showClearanceDrawer, setShowClearanceDrawer] = useState(false);

  // Toggleable 3D Tubular Front-End Concept Overlay (Escort Mk2)
  const [showTubularFront, setShowTubularFront] = useState(false);
  const [tubularFrontLayout, setTubularFrontLayout] =
    useState<TubularFrontLayout>('macpherson-strut');
  const [tubularShowNose, setTubularShowNose] = useState(true);
  const [tubularTrackOnlyOverride, setTubularTrackOnlyOverride] = useState(false);
  const [tubularChecksOpen, setTubularChecksOpen] = useState(true);

  // Suspension bump/droop travel verification state (-80 mm droop .. +80 mm bump)
  const [suspensionTravelMm, setSuspensionTravelMm] = useState(0);
  const [isTravelPlaying, setIsTravelPlaying] = useState(false);
  const suspensionTravelRef = useRef(0);
  suspensionTravelRef.current = suspensionTravelMm;

  // Sync active vehicle wireframe model when user switches cage template
  useEffect(() => {
    if (templateId) {
      setSelectedVehicleModel(getDefaultVehicleForTemplate(templateId));
    }
  }, [templateId]);

  // Refs synced into Three.js without tearing down WebGL context
  const onSelectRef = useRef(onSelectMember);
  onSelectRef.current = onSelectMember;
  const onSelectJointRef = useRef(onSelectWeldJoint);
  onSelectJointRef.current = onSelectWeldJoint;

  const sceneApiRef = useRef<{
    rebuildCage: (
      res: CageAssemblyResult,
      nodeList: CageNode[],
      unitSystem: UnitSystem,
      selId: string | null,
      step: number | null,
      fut: FutureVisibility,
      floorVis: boolean,
      heatmapVis: boolean,
      activeKit?: LocostKitSpec,
      dims?: CageDimensions,
      vModel?: VehicleWireframeModel,
      vMode?: 'opaque' | 'solid' | 'ghost' | 'wire' | 'off',
      tplId?: CageTemplateId,
      rearSpringArg?: EscortRearSpringType,
      frontLocate?: EscortFrontLocateType,
      enginePreset?: EscortEnginePreset,
      gearboxOption?: EscortGearboxType,
      pedalBox?: EscortPedalBoxType,
      brakeSystem?: EscortBrakeSystemType,
      exhaustRoute?: EscortExhaustRouteType,
      exhaustMuffler?: EscortExhaustMufflerType,
      exhaustPlacement?: EscortExhaustPlacementType,
      exhaustFlexJoint?: EscortExhaustFlexJointType,
      propshaftSpec?: EscortPropshaftSpecType,
      drivelineAngle?: EscortDrivelineAngleType,
      internalVis?: boolean,
      internalZonesArg?: { engineBay: boolean; cabin: boolean; boot: boolean },
      driverErgoVis?: boolean,
      ergoReportArg?: CockpitErgoReport,
      wheelDiaMmArg?: number,
      liveryArg?: Rs200LiveryId,
      cageInSolidArg?: boolean,
      doorBarMountArg?: DoorBarMountType,
      doorBarsInstalledArg?: boolean,
      rearTurretArg?: EscortRearTurretType,
      archFlareArg?: EscortArchFlareType,
      opaqueFinishArg?: OpaqueShellFinishId,
      wheelStyleArg?: 'wire' | 'solid',
      wheelDesignArg?: VehicleWheelDesign,
      rearSpoilerFinishArg?: EscortRearSpoilerFinish,
      frontQuarterBumpersArg?: EscortFrontBumperStyle,
      wheelStaggerArg?: WheelWidthStaggerMode,
      showTubularFrontArg?: boolean,
      tubularFrontLayoutArg?: TubularFrontLayout,
      tubularShowNoseArg?: boolean,
      matchRearAxleToWheelsArg?: boolean,
      irsSpecArg?: Partial<EscortIrsSpec>,
      showStdTunnelArg?: boolean
    ) => void;
    setExplode: (pct: number) => void;
    setSuspensionTravel: (travelMm: number) => void;
    animateCameraTo: (preset: CameraPreset) => void;
    requestRender: () => void;
    exportSnapshotJpeg: (filename?: string) => void;
    setMeasurementsOverlay: (
      pending: MeasuredPoint3D | null,
      list: Measurement3D[]
    ) => void;
  } | null>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const width = Math.max(320, container.clientWidth);
    const height = Math.max(320, container.clientHeight);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0b1120);
    scene.fog = new THREE.FogExp2(0x0b1120, 0.00011);

    const camera = new THREE.PerspectiveCamera(40, width / height, 5, 25000);
    camera.position.set(2200, 1450, 2150);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: true,
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const canvas = renderer.domElement;
    canvas.style.display = 'block';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    container.appendChild(canvas);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const onContextRestored = () => {
      setContextLost(false);
    };
    canvas.addEventListener('webglcontextlost', onContextLost);
    canvas.addEventListener('webglcontextrestored', onContextRestored);

    // Studio Environment Reflection (mandatory for PBR metallic steel tubes)
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmremGenerator.dispose();

    // Three-point warm/cool studio lighting + underbody inspection fill light
    const hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x475569, 0.85);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfefcf9, 1.85);
    keyLight.position.set(2200, 3200, 1800);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 200;
    keyLight.shadow.camera.far = 9000;
    const d = 1800;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x93c5fd, 0.95);
    rimLight.position.set(-2400, 1400, -1900);
    scene.add(rimLight);

    const underLight = new THREE.DirectionalLight(0xe2e8f0, 0.85);
    underLight.position.set(1100, -2600, 900);
    scene.add(underLight);

    // Ground contact shadow + calibrated datum grid
    const floorGroup = new THREE.Group();
    const groundGeo = new THREE.PlaneGeometry(9000, 9000);
    groundGeo.rotateX(-Math.PI / 2);
    const groundMat = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      roughness: 0.92,
      metalness: 0.08,
      polygonOffset: true,
      polygonOffsetFactor: 1,
      polygonOffsetUnits: 1,
    });
    const groundMesh = new THREE.Mesh(groundGeo, groundMat);
    groundMesh.position.y = -2;
    groundMesh.receiveShadow = !isSoftwareGl;
    floorGroup.add(groundMesh);

    const gridHelper = new THREE.GridHelper(4800, 24, 0x334155, 0x1e293b);
    gridHelper.position.y = 0;
    floorGroup.add(gridHelper);

    // Subtle vehicle centerline datum arrow along +X (front of vehicle)
    const centerLineGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(-2200, 1.5, 0),
      new THREE.Vector3(2400, 1.5, 0),
    ]);
    const centerLineMat = new THREE.LineBasicMaterial({
      color: 0x3b82f6,
      transparent: true,
      opacity: 0.45,
    });
    const centerLine = new THREE.Line(centerLineGeo, centerLineMat);
    floorGroup.add(centerLine);
    scene.add(floorGroup);

    // Root container for cage members & node markers
    const cageRoot = new THREE.Group();
    scene.add(cageRoot);

    // Independent 3D tape-measure overlay container (always visible above tubes)
    const measureGroup = new THREE.Group();
    measureGroup.renderOrder = 20;
    scene.add(measureGroup);
    const measureGeos: THREE.BufferGeometry[] = [];
    const measureMats: THREE.Material[] = [];

    const clearMeasureOverlay = () => {
      while (measureGroup.children.length > 0) {
        measureGroup.remove(measureGroup.children[0]);
      }
      for (const g of measureGeos) g.dispose();
      for (const m of measureMats) m.dispose();
      measureGeos.length = 0;
      measureMats.length = 0;
    };

    const syncMeasurementsOverlay = (
      pending: MeasuredPoint3D | null,
      list: Measurement3D[]
    ) => {
      clearMeasureOverlay();
      if (!pending && list.length === 0) {
        requestRender();
        return;
      }

      const dotGeo = new THREE.SphereGeometry(14, 14, 12);
      const pendingMat = new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        depthTest: false,
      });
      const endMat = new THREE.MeshBasicMaterial({
        color: 0x2563eb,
        depthTest: false,
      });
      const lineMat = new THREE.LineBasicMaterial({
        color: 0x38bdf8,
        depthTest: false,
      });
      measureGeos.push(dotGeo);
      measureMats.push(pendingMat, endMat, lineMat);

      if (pending) {
        const m = new THREE.Mesh(dotGeo, pendingMat);
        m.position.set(pending.scenePos[0], pending.scenePos[1], pending.scenePos[2]);
        m.renderOrder = 22;
        measureGroup.add(m);
      }

      for (const item of list) {
        const pA = new THREE.Vector3(...item.start.scenePos);
        const pB = new THREE.Vector3(...item.end.scenePos);
        const lGeo = new THREE.BufferGeometry().setFromPoints([pA, pB]);
        measureGeos.push(lGeo);
        const line = new THREE.Line(lGeo, lineMat);
        line.renderOrder = 21;
        measureGroup.add(line);

        const sA = new THREE.Mesh(dotGeo, endMat);
        sA.position.copy(pA);
        sA.renderOrder = 22;
        measureGroup.add(sA);

        const sB = new THREE.Mesh(dotGeo, pendingMat);
        sB.position.copy(pB);
        sB.renderOrder = 22;
        measureGroup.add(sB);
      }
      requestRender();
    };

    // Unconstrained 360-degree TrackballControls (full pitch/yaw/roll including underneath & inverted views)
    const controls = new TrackballControls(camera, canvas);
    controls.rotateSpeed = 2.4;
    controls.zoomSpeed = 1.1;
    controls.panSpeed = 0.65;
    controls.staticMoving = isSoftwareGl;
    controls.dynamicDampingFactor = 0.14;
    controls.minDistance = 250;
    controls.maxDistance = 12000;
    controls.target.set(250, 520, 0);
    controls.handleResize();
    controls.update();

    // Shared materials (varied roughness/metalness for authentic fabrication finish)
    const matCompleted = new THREE.MeshStandardMaterial({
      color: 0x94a3b8, // Satin DOM / 4130 steel
      metalness: 0.82,
      roughness: 0.34,
    });
    const matActiveStep = new THREE.MeshStandardMaterial({
      color: 0x3b82f6, // Vibrant cobalt active build stage
      metalness: 0.45,
      roughness: 0.25,
      emissive: 0x1d4ed8,
      emissiveIntensity: 0.35,
    });
    const matSelected = new THREE.MeshStandardMaterial({
      color: 0xf59e0b, // High-visibility safety amber selected member
      metalness: 0.38,
      roughness: 0.22,
      emissive: 0xd97706,
      emissiveIntensity: 0.42,
    });
    const matFutureGhost = new THREE.MeshStandardMaterial({
      color: 0x64748b,
      metalness: 0.2,
      roughness: 0.7,
      transparent: true,
      opacity: 0.18,
      depthWrite: false,
    });
    const matPlinth = new THREE.MeshStandardMaterial({
      color: 0x475569,
      metalness: 0.85,
      roughness: 0.55,
    });
    const matWeldRing = new THREE.MeshStandardMaterial({
      color: 0xf97316,
      metalness: 0.25,
      roughness: 0.35,
      emissive: 0xea580c,
      emissiveIntensity: 0.5,
    });
    const matWeldOptimal = new THREE.MeshStandardMaterial({
      color: 0x10b981,
      metalness: 0.25,
      roughness: 0.35,
      emissive: 0x059669,
      emissiveIntensity: 0.35,
      transparent: true,
      opacity: 0.85,
    });
    const matWeldCaution = new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      metalness: 0.2,
      roughness: 0.25,
      emissive: 0xd97706,
      emissiveIntensity: 0.65,
    });
    const matWeldAlert = new THREE.MeshStandardMaterial({
      color: 0xef4444,
      metalness: 0.15,
      roughness: 0.2,
      emissive: 0xdc2626,
      emissiveIntensity: 0.9,
    });

    // Animation & software-WebGL pacing state
    let frameId = 0;
    let renderBusy = false;
    let renderDirty = false;
    let isDisposed = false;

    let currentExplode = 0;
    let targetExplode = 0;
    let camAnimating = false;
    let isControlsActive = false;
    let cageCenter = new THREE.Vector3(250, 520, 0);
    let cageRadius = 1500;
    let lastTime = performance.now();

    const memberEntries: Array<{
      group: THREE.Group;
      memberId: string;
      explodeDir: THREE.Vector3;
      stepOrder: number;
    }> = [];
    const clickableMeshes: THREE.Object3D[] = [];
    const disposableGeos: THREE.BufferGeometry[] = [];
    const disposableMats: THREE.Material[] = [];
    const disposableTextures: THREE.Texture[] = [];
    let escortController: EscortHardwareController | null = null;

    function afterDraw(cb: () => void) {
      if (isDisposed) return;
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
      gl.flush();
      if (!sync) {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const poll = () => {
        if (isDisposed) {
          gl.deleteSync(sync);
          return;
        }
        const state = gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function applyExplodePositions(frac: number) {
      const distScale = cageRadius * 0.26 * frac;
      for (const entry of memberEntries) {
        entry.group.position.copy(entry.explodeDir).multiplyScalar(distScale);
      }
    }

    function requestRender() {
      if (isDisposed) return;
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame(() => {
        if (isDisposed) return;
        renderDirty = false;
        const now = performance.now();
        const delta = Math.min(0.1, (now - lastTime) / 1000);
        lastTime = now;

        let needsMoreFrames = false;

        // Smooth explode damping
        if (Math.abs(currentExplode - targetExplode) > 0.001) {
          currentExplode = THREE.MathUtils.damp(currentExplode, targetExplode, 10, delta);
          applyExplodePositions(currentExplode);
          needsMoreFrames = true;
        } else if (currentExplode !== targetExplode) {
          currentExplode = targetExplode;
          applyExplodePositions(currentExplode);
        }

        // Smooth camera preset transition
        if (camAnimating) {
          camera.position.x = THREE.MathUtils.damp(
            camera.position.x,
            _camTargetPos.x,
            9,
            delta
          );
          camera.position.y = THREE.MathUtils.damp(
            camera.position.y,
            _camTargetPos.y,
            9,
            delta
          );
          camera.position.z = THREE.MathUtils.damp(
            camera.position.z,
            _camTargetPos.z,
            9,
            delta
          );
          controls.target.x = THREE.MathUtils.damp(
            controls.target.x,
            _camTargetLook.x,
            9,
            delta
          );
          controls.target.y = THREE.MathUtils.damp(
            controls.target.y,
            _camTargetLook.y,
            9,
            delta
          );
          controls.target.z = THREE.MathUtils.damp(
            controls.target.z,
            _camTargetLook.z,
            9,
            delta
          );
          camera.up.lerp(_camTargetUp, Math.min(1, 1 - Math.exp(-9 * delta))).normalize();
          if (
            camera.position.distanceTo(_camTargetPos) < 2 &&
            controls.target.distanceTo(_camTargetLook) < 2 &&
            camera.up.distanceTo(_camTargetUp) < 0.01
          ) {
            camera.position.copy(_camTargetPos);
            controls.target.copy(_camTargetLook);
            camera.up.copy(_camTargetUp);
            camAnimating = false;
          } else {
            needsMoreFrames = true;
          }
        }

        controls.update();
        renderer.render(scene, camera);

        const done = () => {
          renderBusy = false;
          if (renderDirty || needsMoreFrames || isControlsActive) requestRender();
        };
        if (isSoftwareGl) afterDraw(done);
        else done();
      });
    }

    const onWheelWake = () => {
      camAnimating = false;
      controls.handleResize();
      requestRender();
    };
    canvas.addEventListener('wheel', onWheelWake, { passive: true });
    controls.addEventListener('change', requestRender);
    controls.addEventListener('start', () => {
      camAnimating = false;
      isControlsActive = true;
      controls.handleResize();
      requestRender();
    });
    controls.addEventListener('end', () => {
      isControlsActive = false;
      requestRender();
    });

    const clearCageRoot = () => {
      while (cageRoot.children.length > 0) {
        cageRoot.remove(cageRoot.children[0]);
      }
      for (const g of disposableGeos) g.dispose();
      for (const m of disposableMats) m.dispose();
      for (const t of disposableTextures) t.dispose();
      disposableGeos.length = 0;
      disposableMats.length = 0;
      disposableTextures.length = 0;
      memberEntries.length = 0;
      clickableMeshes.length = 0;
      escortController = null;
    };

    const toSceneVec = (
      p: { x: number; y: number; z: number },
      scaleToMm: number,
      liftY = 0
    ) => new THREE.Vector3(p.x * scaleToMm, liftY + p.z * scaleToMm, -p.y * scaleToMm);

    const buildCageScene = (
      res: CageAssemblyResult,
      nodeList: CageNode[],
      unitSystem: UnitSystem,
      selId: string | null,
      step: number | null,
      fut: FutureVisibility,
      floorVis: boolean,
      heatmapVis: boolean,
      activeKit?: LocostKitSpec,
      dims?: CageDimensions,
      vModel: VehicleWireframeModel = selectedVehicleModel,
      vMode: 'opaque' | 'solid' | 'ghost' | 'wire' | 'off' = vehicleDisplayMode,
      tplId?: CageTemplateId,
      rearSpringArg?: EscortRearSpringType,
      frontLocate?: EscortFrontLocateType,
      enginePreset?: EscortEnginePreset,
      gearboxOption?: EscortGearboxType,
      pedalBox?: EscortPedalBoxType,
      brakeSystem?: EscortBrakeSystemType,
      exhaustRoute?: EscortExhaustRouteType,
      exhaustMuffler?: EscortExhaustMufflerType,
      exhaustPlacement?: EscortExhaustPlacementType,
      exhaustFlexJoint?: EscortExhaustFlexJointType,
      propshaftSpec?: EscortPropshaftSpecType,
      drivelineAngle?: EscortDrivelineAngleType,
      internalVis = false,
      internalZonesArg: { engineBay: boolean; cabin: boolean; boot: boolean } = {
        engineBay: true,
        cabin: true,
        boot: true,
      },
      driverErgoVis = false,
      ergoReportArg?: CockpitErgoReport,
      wheelDiaMmArg = 350,
      liveryArg: Rs200LiveryId = 'rally-livery',
      cageInSolidArg = false,
      doorBarMountArg: DoorBarMountType = 'welded',
      doorBarsInstalledArg = true,
      rearTurretArg?: EscortRearTurretType,
      archFlareArg?: EscortArchFlareType,
      opaqueFinishArg: OpaqueShellFinishId = 'bare-steel',
      wheelStyleArg: 'wire' | 'solid' = 'wire',
      wheelDesignArg: VehicleWheelDesign = 'minilite',
      rearSpoilerFinishArg: EscortRearSpoilerFinish = 'matte-black-rubber',
      frontQuarterBumpersArg: EscortFrontBumperStyle = 'satin-black',
      wheelStaggerArg: WheelWidthStaggerMode = 'tarmac-stagger',
      showTubularFrontArg = false,
      tubularFrontLayoutArg: TubularFrontLayout = 'macpherson-strut',
      tubularShowNoseArg = true,
      matchRearAxleToWheelsArg = false,
      irsSpecArg?: Partial<EscortIrsSpec>,
      showStdTunnelArg = false
    ) => {
      clearCageRoot();
      floorGroup.visible = floorVis;
      const isSolidRs200Showcase = vMode === 'solid' && vModel === 'rs200-groupb';
      const hideCageForSolid = isSolidRs200Showcase && !cageInSolidArg;
      if (isSolidRs200Showcase) {
        (scene.background as THREE.Color).setHex(0x162032);
        if (scene.fog instanceof THREE.FogExp2) scene.fog.color.setHex(0x162032);
        groundMat.color.setHex(0x1b2434);
        renderer.toneMappingExposure = 1.24;
        hemiLight.intensity = 1.1;
        keyLight.intensity = 2.25;
      } else {
        (scene.background as THREE.Color).setHex(0x0b1120);
        if (scene.fog instanceof THREE.FogExp2) scene.fog.color.setHex(0x0b1120);
        groundMat.color.setHex(0x0f172a);
        renderer.toneMappingExposure = 1.12;
        hemiLight.intensity = 0.85;
        keyLight.intensity = 1.85;
      }

      // Always convert scene geometry to millimeters using the active unit system
      const unitScale = unitSystem === 'in' ? 25.4 : 1;
      const escortCheck =
        tplId === 'escort-gr4' ||
        vModel === 'escort-mk1' ||
        vModel === 'escort-mk2' ||
        res.members.some((m) => m.spec.id === 'es22');
      const peugeotCheck = res.members.some((m) => m.spec.id === 'p205-sg1');
      const miataCheck = vModel === 'miata-na-nb';
      const defaultRideHeightMm = escortCheck ? 135 : peugeotCheck ? 130 : miataCheck ? 110 : 120;
      const rideHeightMm = activeKit ? Math.max(40, activeKit.rideHeight * unitScale) : defaultRideHeightMm;
      latestRideHeightMmRef.current = rideHeightMm;

      const bbox = new THREE.Box3();
      for (const m of res.members) {
        for (const p of m.points3D) {
          bbox.expandByPoint(toSceneVec(p, unitScale, rideHeightMm));
        }
      }
      if (!bbox.isEmpty()) {
        bbox.getCenter(cageCenter);
        const sizeVec = new THREE.Vector3();
        bbox.getSize(sizeVec);
        cageRadius = Math.max(600, sizeVec.length() * 0.55);
      }

      const activeStepNodes = new Set<string>();
      const _quatInv = new THREE.Quaternion();
      const _pWorld = new THREE.Vector3();
      const _pLocal = new THREE.Vector3();
      const _center = new THREE.Vector3();
      const DYNAMIC_LINK_IDS = new Set([
        'es16',
        'es17',
        'es18',
        'es19',
        'es20',
        'es24',
        'es25',
        'wl1',
        'wl2',
      ]);
      const dynamicLinks: EscortDynamicLinkRef[] = [];
      const rearAxleOffsetGroups: THREE.Group[] = [];

      const matClevisSteel =
        doorBarMountArg === 'bolt-in'
          ? new THREE.MeshStandardMaterial({
              color: 0x334155,
              metalness: 0.78,
              roughness: 0.34,
            })
          : null;
      const matClevisBolt =
        doorBarMountArg === 'bolt-in' && doorBarsInstalledArg
          ? new THREE.MeshStandardMaterial({
              color: 0xd9a441,
              metalness: 0.85,
              roughness: 0.28,
            })
          : null;
      if (matClevisSteel) disposableMats.push(matClevisSteel);
      if (matClevisBolt) disposableMats.push(matClevisBolt);

      for (const m of (hideCageForSolid ? [] : res.members)) {
        if (m.points3D.length < 2) continue;

        const isDoorBar = m.spec.role === 'door-bar';
        const isSelected = m.spec.id === selId;
        const isCurrentStep = step !== null && m.spec.stepOrder === step;
        const isFuture = step !== null && m.spec.stepOrder > step;

        if (isDoorBar && doorBarMountArg === 'bolt-in' && matClevisSteel && !(isFuture && fut === 'hidden')) {
          const dRadius = Math.max(6, m.spec.outerDiameter * unitScale * 0.5);
          const pS = toSceneVec(m.points3D[0], unitScale, rideHeightMm);
          const pE = toSceneVec(m.points3D[m.points3D.length - 1], unitScale, rideHeightMm);
          const dVec = _vDir.subVectors(pE, pS).clone().normalize();
          const cQuat = _quat.setFromUnitVectors(_vUp, dVec).clone();
          const bQuat = new THREE.Quaternion().setFromUnitVectors(_vUp, new THREE.Vector3(0, 0, 1));
          const collarGeo = new THREE.CylinderGeometry(dRadius * 1.24, dRadius * 1.24, 56, 16);
          disposableGeos.push(collarGeo);
          const boltGeo = matClevisBolt
            ? new THREE.CylinderGeometry(6.5, 6.5, dRadius * 2.9, 10)
            : null;
          if (boltGeo) disposableGeos.push(boltGeo);

          for (const [endPt, sign] of [
            [pS, 1],
            [pE, -1],
          ] as const) {
            const collar = new THREE.Mesh(collarGeo, matClevisSteel);
            collar.position.copy(endPt).addScaledVector(dVec, sign * 28);
            collar.quaternion.copy(cQuat);
            cageRoot.add(collar);

            if (boltGeo && matClevisBolt) {
              const bolt = new THREE.Mesh(boltGeo, matClevisBolt);
              bolt.position.copy(endPt).addScaledVector(dVec, sign * 40);
              bolt.quaternion.copy(bQuat);
              cageRoot.add(bolt);
            }
          }
        }

        if (isDoorBar && doorBarMountArg === 'bolt-in' && !doorBarsInstalledArg) continue;

        if (isFuture && fut === 'hidden') continue;

        if (isCurrentStep) {
          if (m.startCope) activeStepNodes.add(m.startCope.nodeId);
          if (m.endCope) activeStepNodes.add(m.endCope.nodeId);
        }

        const mat = isSelected
          ? matSelected
          : isCurrentStep
            ? matActiveStep
            : isFuture && fut === 'ghost'
              ? matFutureGhost
              : matCompleted;

        const memberGroup = new THREE.Group();
        const isAxleMountedMember = m.spec.id === 'es21';
        const memberTargetGroup = isAxleMountedMember ? new THREE.Group() : memberGroup;
        if (isAxleMountedMember) {
          memberGroup.add(memberTargetGroup);
          rearAxleOffsetGroups.push(memberTargetGroup);
        }
        const isSquare = m.spec.shape === 'square';
        const radius = Math.max(6, m.spec.outerDiameter * unitScale * 0.5);

        // Build straight + curved centerline segments with exact miter clipping against horizontal mounting plates
        const ptsScene = m.points3D.map((p) => toSceneVec(p, unitScale, rideHeightMm));
        let singleSegmentMesh: THREE.Mesh | null = null;
        for (let i = 0; i < ptsScene.length - 1; i++) {
          _vA.copy(ptsScene[i]);
          _vB.copy(ptsScene[i + 1]);
          _vDir.subVectors(_vB, _vA);
          const segLen = _vDir.length();
          if (segLen < 1.0) continue;

          const segGeo = isSquare
            ? new THREE.BoxGeometry(radius * 2, segLen, radius * 2)
            : new THREE.CylinderGeometry(radius, radius, segLen, 20, 1, false);
          _center.addVectors(_vA, _vB).multiplyScalar(0.5);
          _vDir.normalize();
          _quat.setFromUnitVectors(_vUp, _vDir);

          // Slice start/end face flush against horizontal backing plate plane y = ep.y
          const clipStartY =
            !activeKit && i === 0 && m.startPlateMiter ? ptsScene[0].y : null;
          const clipEndY =
            !activeKit && i === ptsScene.length - 2 && m.endPlateMiter
              ? ptsScene[ptsScene.length - 1].y
              : null;

          if ((clipStartY !== null || clipEndY !== null) && Math.abs(_vDir.y) > 0.12) {
            _quatInv.copy(_quat).invert();
            const posAttr = segGeo.getAttribute('position');
            for (let k = 0; k < posAttr.count; k++) {
              const ly = posAttr.getY(k);
              _pWorld
                .set(posAttr.getX(k), ly, posAttr.getZ(k))
                .applyQuaternion(_quat)
                .add(_center);
              if (clipStartY !== null && ly < 0) {
                const t = (clipStartY - _pWorld.y) / _vDir.y;
                _pWorld.addScaledVector(_vDir, t);
              }
              if (clipEndY !== null && ly > 0) {
                const t = (clipEndY - _pWorld.y) / _vDir.y;
                _pWorld.addScaledVector(_vDir, t);
              }
              _pLocal.copy(_pWorld).sub(_center).applyQuaternion(_quatInv);
              posAttr.setXYZ(k, _pLocal.x, _pLocal.y, _pLocal.z);
            }
            posAttr.needsUpdate = true;
            segGeo.computeVertexNormals();
            segGeo.computeBoundingSphere();
          }

          disposableGeos.push(segGeo);
          const segMesh = new THREE.Mesh(segGeo, mat);
          segMesh.position.copy(_center);
          segMesh.quaternion.copy(_quat);
          segMesh.castShadow = !isSoftwareGl && !isFuture;
          segMesh.receiveShadow = !isSoftwareGl;
          segMesh.userData.memberId = m.spec.id;
          memberTargetGroup.add(segMesh);
          clickableMeshes.push(segMesh);
          if (i === 0) singleSegmentMesh = segMesh;
        }

        if (
          DYNAMIC_LINK_IDS.has(m.spec.id) &&
          ptsScene.length === 2 &&
          m.spec.nodeIds.length === 2 &&
          singleSegmentMesh
        ) {
          dynamicLinks.push({
            id: m.spec.id,
            mesh: singleSegmentMesh,
            startNodeId: m.spec.nodeIds[0],
            endNodeId: m.spec.nodeIds[1],
            startStatic: ptsScene[0].clone(),
            endStatic: ptsScene[1].clone(),
            staticLen: Math.max(1, ptsScene[0].distanceTo(ptsScene[1])),
          });
        }

        // Smooth joint caps at interior vertices so bends appear continuous
        if (ptsScene.length > 2) {
          const jointGeo = isSquare
            ? new THREE.BoxGeometry(radius * 2.02, radius * 2.02, radius * 2.02)
            : new THREE.SphereGeometry(radius * 1.004, 16, 12);
          disposableGeos.push(jointGeo);
          for (let i = 1; i < ptsScene.length - 1; i++) {
            const sp = new THREE.Mesh(jointGeo, mat);
            sp.position.copy(ptsScene[i]);
            sp.userData.memberId = m.spec.id;
            memberTargetGroup.add(sp);
          }
        }

        // Flush mounting plinths & reinforcing plates seated cleanly beneath mitered tube faces
        if (!activeKit) {
          const endConfigs = [
            {
              idx: 0,
              miter: m.startPlateMiter,
              coped: Boolean(m.startCope || m.spec.copeStart),
            },
            {
              idx: ptsScene.length - 1,
              miter: m.endPlateMiter,
              coped: Boolean(m.endCope || m.spec.copeEnd),
            },
          ];
          for (const cfg of endConfigs) {
            if (!cfg.miter && (cfg.coped || ptsScene[cfg.idx].y > 8)) continue;
            const ep = ptsScene[cfg.idx];
            const plateThick = 8;
            const plateSize = Math.max(cfg.miter?.plateSizeMm ?? radius * 4.4, radius * 4.4);
            const plateGeo = new THREE.BoxGeometry(plateSize, plateThick, plateSize);
            disposableGeos.push(plateGeo);
            const plateMesh = new THREE.Mesh(plateGeo, matPlinth);
            plateMesh.position.set(ep.x, ep.y - plateThick * 0.5, ep.z);
            plateMesh.castShadow = !isSoftwareGl;
            plateMesh.receiveShadow = !isSoftwareGl;
            memberGroup.add(plateMesh);
          }
        }

        // Compute outward explode vector from cage center
        const midScene = toSceneVec(m.midpoint, unitScale, rideHeightMm);
        const explodeDir = midScene.clone().sub(cageCenter);
        explodeDir.y = Math.max(0.15, explodeDir.y * 0.75);
        if (explodeDir.lengthSq() < 1) explodeDir.set(0, 1, 0);
        explodeDir.normalize();

        cageRoot.add(memberGroup);
        memberEntries.push({
          group: memberGroup,
          memberId: m.spec.id,
          explodeDir,
          stepOrder: m.spec.stepOrder,
        });
      }

      // Ford Escort Group 4 Reference Hardware: Works 3/8" Dural Sump Guard, 4-Link Boxes/Brackets, 5-Link Panhard / 6-Link Watts, Shock Turrets & Coilovers
      const isEscortPrep = res.members.some((m) => m.spec.id === 'es22');
      if (isEscortPrep && !activeKit) {
        const isWattsLinkage = res.members.some((m) => m.spec.id === 'wl1' || m.spec.id === 'wl2');
        const escortTrack = getEscortWheelTrackSpec(
          vModel === 'escort-mk1',
          archFlareArg ?? 'tarmac-1700',
          wheelStaggerArg
        );
        escortController = buildEscortHardware3D({
          cageRoot,
          nodes: nodeList,
          unitScale,
          rideHeightMm,
          isWattsLinkage,
          rearSpringType: rearSpringArg ?? 'coilover-4link',
          rearTurretType: rearTurretArg ?? 'round-turrets',
          frontLocateType: frontLocate ?? 'compression-strut',
          enginePreset: enginePreset ?? 'none',
          gearboxOption: gearboxOption ?? 'matched-default',
          pedalBoxType: pedalBox ?? 'floor-bias',
          brakeSystemType: brakeSystem ?? 'twin-bias-cylinders',
          exhaustRoute: exhaustRoute ?? 'over-axle-lh',
          exhaustMuffler: exhaustMuffler ?? 'resonator-plus-rear',
          exhaustPlacement: exhaustPlacement ?? 'boot-recess-lh',
          exhaustFlexJoint: exhaustFlexJoint ?? 'none',
          propshaftSpec: propshaftSpec ?? 'one-piece-hd-steel',
          drivelineAngle: drivelineAngle ?? 'matched-parallel',
          isSoftwareGl,
          toSceneVec,
          disposableGeos,
          disposableMats,
          dynamicLinks,
          rearAxleOffsetGroups,
          initialTravelMm: suspensionTravelRef.current,
          matchRearAxleToWheels: matchRearAxleToWheelsArg,
          rearWheelTrackHalfMm: escortTrack.rearTrackHalfMm,
          escortIrsSpec: irsSpecArg,
        });
      }

      // Peugeot 205 PTS Group A Reference Hardware: 5 mm Alloy Sump Guard & Rear Torsion Beam Axle
      const isPeugeot205Prep = res.members.some((m) => m.spec.id === 'p205-sg1');
      if (isPeugeot205Prep && !activeKit) {
        const nodeById = new Map(nodeList.map((n) => [n.id, n]));
        const sgL = nodeById.get('SGF_L');
        const sgR = nodeById.get('SGF_R');
        const subL = nodeById.get('SUB_L');
        const rlNode = nodeById.get('RL');
        const rrNode = nodeById.get('RR');

        const matPtsGuard = new THREE.MeshStandardMaterial({
          color: 0xcbd5e1,
          metalness: 0.85,
          roughness: 0.28,
          transparent: true,
          opacity: 0.55,
        });
        const matTorsionBeam = new THREE.MeshStandardMaterial({
          color: 0x334155,
          metalness: 0.72,
          roughness: 0.48,
        });
        disposableMats.push(matPtsGuard, matTorsionBeam);

        if (sgL && sgR && subL) {
          const pF = toSceneVec(sgL, unitScale, 0);
          const pSub = toSceneVec(subL, unitScale, 0);
          const spanX = Math.max(360, Math.abs(pF.x - pSub.x) + 120);
          const guardGeo = new THREE.BoxGeometry(spanX, 8, 520);
          disposableGeos.push(guardGeo);
          const guardMesh = new THREE.Mesh(guardGeo, matPtsGuard);
          guardMesh.position.set((pF.x + pSub.x) * 0.5 + 35, pF.y - 12, 0);
          cageRoot.add(guardMesh);
        }

        if (rlNode && rrNode) {
          const pRL = toSceneVec(rlNode, unitScale, 0);
          const pRR = toSceneVec(rrNode, unitScale, 0);
          const beamW = Math.max(980, Math.abs(pRL.z - pRR.z) * 1.28);
          const beamGeo = new THREE.CylinderGeometry(34, 34, beamW, 18);
          beamGeo.rotateX(Math.PI * 0.5);
          const armGeo = new THREE.BoxGeometry(240, 48, 52);
          disposableGeos.push(beamGeo, armGeo);
          const beamMesh = new THREE.Mesh(beamGeo, matTorsionBeam);
          beamMesh.position.set(pRL.x, 70, 0);
          const armL = new THREE.Mesh(armGeo, matTorsionBeam);
          armL.position.set(pRL.x - 105, 70, beamW * 0.45);
          const armR = new THREE.Mesh(armGeo, matTorsionBeam);
          armR.position.set(pRR.x - 105, 70, -beamW * 0.45);
          cageRoot.add(beamMesh, armL, armR);
        }
      }

      // 3D Weld Heatmap Collars & Gap Alert Indicators
      if (!hideCageForSolid && heatmapVis && res.weldJoints.length > 0 && !activeKit) {
        const optimalGeo = new THREE.SphereGeometry(14, 12, 10);
        const cautionGeo = new THREE.SphereGeometry(20, 14, 12);
        const alertGeo = new THREE.SphereGeometry(27, 16, 12);
        const alertHaloGeo = new THREE.TorusGeometry(42, 5, 10, 24);
        disposableGeos.push(optimalGeo, cautionGeo, alertGeo, alertHaloGeo);

        for (const j of res.weldJoints) {
          if (step !== null) {
            const owner = res.members.find((m) => m.spec.id === j.memberId);
            if (owner && owner.spec.stepOrder > step && fut === 'hidden') continue;
          }
          const jp = toSceneVec(j.position, unitScale, rideHeightMm);
          const jGeo =
            j.severity === 'alert'
              ? alertGeo
              : j.severity === 'caution'
                ? cautionGeo
                : optimalGeo;
          const jMat =
            j.severity === 'alert'
              ? matWeldAlert
              : j.severity === 'caution'
                ? matWeldCaution
                : matWeldOptimal;
          const marker = new THREE.Mesh(jGeo, jMat);
          marker.position.copy(jp);
          marker.userData.memberId = j.memberId;
          marker.userData.weldJointId = j.id;
          cageRoot.add(marker);
          clickableMeshes.push(marker);

          if (j.severity === 'alert') {
            const halo = new THREE.Mesh(alertHaloGeo, matWeldAlert);
            halo.position.copy(jp);
            halo.rotation.x = Math.PI * 0.5;
            halo.userData.memberId = j.memberId;
            halo.userData.weldJointId = j.id;
            cageRoot.add(halo);
            clickableMeshes.push(halo);
          }
        }
      }

      // Highlight weld nodes for active step only (avoid floating raw bend-control dots outside curved hoops)
      if (!hideCageForSolid && activeStepNodes.size > 0 && nodeList.length > 0 && (!activeKit || activeStep !== null)) {
        const ringGeo = new THREE.TorusGeometry(32, 5, 10, 24);
        disposableGeos.push(ringGeo);
        for (const n of nodeList) {
          if (!activeStepNodes.has(n.id)) continue;
          const p = toSceneVec(n, unitScale, rideHeightMm);
          const ring = new THREE.Mesh(ringGeo, matWeldRing);
          ring.position.copy(p);
          ring.rotation.x = Math.PI * 0.5;
          cageRoot.add(ring);
        }
      }

      // Render Locost Seven full-car sub-assemblies (suspension, wheels, drivetrain, alloy skins, bodywork)
      if (activeKit) {
        const subEntries = buildLocostSubAssemblies({
          kitSpec: activeKit,
          nodes: nodeList,
          dimensions: dims,
          unitScale,
          rideHeightMm,
          isSoftwareGl,
          cageCenter,
          disposableGeos,
          disposableMats,
        });
        for (const se of subEntries) {
          cageRoot.add(se.group);
          memberEntries.push({
            group: se.group,
            memberId: '__locost_sub__',
            explodeDir: se.explodeDir,
            stepOrder: 99,
          });
        }
      }

      // Render Vehicle Bodyshell Wireframe / Silhouette Overlay for fitment & clearance verification
      const effectiveDims: CageDimensions = dims ?? {
        width: 1280,
        roofWidth: 1060,
        height: 1120,
        cabinLength: 1000,
        frontLength: 900,
        rearLength: 1000,
        windshieldRakeDeg: 36,
        harnessHeight: 460,
      };
      if (isSolidRs200Showcase) {
        const solidScene = buildRs200SolidModel(effectiveDims, unitScale, {
          livery: liveryArg,
          showWheels: !activeKit,
          showContactShadow: true,
          isSoftwareGl,
          maxAnisotropy: renderer.capabilities.getMaxAnisotropy(),
        });
        solidScene.group.position.y = rideHeightMm;
        cageRoot.add(solidScene.group);
        disposableGeos.push(...solidScene.geometries);
        disposableMats.push(...solidScene.materials);
        disposableTextures.push(...solidScene.textures);
      } else if (vMode !== 'off') {
        const isOpaqueSteel = vMode === 'opaque';
        const vfScene = buildVehicleWireframe(vModel, effectiveDims, unitScale, {
          wireColor: isOpaqueSteel ? undefined : 0x38bdf8,
          ghostPanelOpacity: isOpaqueSteel ? 1.0 : vMode === 'solid' ? 0.56 : vMode === 'ghost' ? 0.08 : 0,
          opaqueSteel: isOpaqueSteel,
          opaqueFinish: opaqueFinishArg,
          showWheels: !activeKit,
          wheelStyle: wheelStyleArg,
          wheelDesign: wheelDesignArg,
          wheelStagger: wheelStaggerArg,
          rearSpoilerFinish: rearSpoilerFinishArg,
          frontQuarterBumpers: frontQuarterBumpersArg,
          templateId: tplId,
          escortArchFlare: archFlareArg ?? 'tarmac-1700',
        });
        vfScene.group.position.y = rideHeightMm;
        cageRoot.add(vfScene.group);
        disposableGeos.push(...vfScene.geometries);
        disposableMats.push(...vfScene.materials);
      }

      // Render Internal Steel Panels / Bodywork (Engine Bay, Passenger Compartment & Boot)
      if (
        internalVis &&
        (internalZonesArg.engineBay || internalZonesArg.cabin || internalZonesArg.boot)
      ) {
        const internalScene = buildVehicleInternalPanels3D(vModel, effectiveDims, unitScale, {
          rideHeightMm,
          templateId: tplId,
          isEscortPrep: !activeKit && escortCheck,
          includeEngineBay: internalZonesArg.engineBay,
          includeCabin: internalZonesArg.cabin,
          includeBoot: internalZonesArg.boot,
          includeTunnel: showStdTunnelArg ? true : undefined,
        });
        cageRoot.add(internalScene.group);
        disposableGeos.push(...internalScene.geometries);
        disposableMats.push(...internalScene.materials);
      }

      // Toggleable 3D Tubular Front-End Concept Overlay (Escort Mk2, always mm coordinates -> unitScale: 1)
      if (showTubularFrontArg && vModel === 'escort-mk2' && !activeKit) {
        const tubular = buildEscortTubularFrontEnd3d({
          layout: tubularFrontLayoutArg,
          showRemovableNose: tubularShowNoseArg,
          enginePreset,
          archFlare: archFlareArg ?? 'tarmac-1700',
          wheelPokesOutsideArch: false,
          frontAxleXMm: 1400,
          unitScale: 1,
          rideHeightMm,
        });
        cageRoot.add(tubular.group);
        disposableGeos.push(...tubular.geometries);
        disposableMats.push(...tubular.materials);
      }

      if (driverErgoVis && ergoReportArg) {
        const ergoGroup = buildCockpitErgo3D({
          report: ergoReportArg,
          wheelDiaMm: wheelDiaMmArg,
          rideHeightMm,
          isSoftwareGl,
          toSceneVec,
          disposableGeos,
          disposableMats,
        });
        cageRoot.add(ergoGroup);
      }

      applyExplodePositions(currentExplode);
      requestRender();
    };

    const animateCameraTo = (preset: CameraPreset) => {
      const dist = cageRadius * 2.15;
      _camTargetLook.copy(cageCenter);
      if (preset === 'iso') {
        _camTargetPos.set(
          cageCenter.x + dist * 0.72,
          cageCenter.y + dist * 0.46,
          cageCenter.z + dist * 0.72
        );
        _camTargetUp.set(0, 1, 0);
      } else if (preset === 'top') {
        _camTargetPos.set(cageCenter.x, cageCenter.y + dist * 1.25, cageCenter.z + 25);
        _camTargetUp.set(0, 0, -1);
      } else if (preset === 'bottom') {
        _camTargetPos.set(cageCenter.x, cageCenter.y - dist * 1.15, cageCenter.z + 25);
        _camTargetUp.set(0, 0, 1);
      } else if (preset === 'side') {
        _camTargetPos.set(cageCenter.x, cageCenter.y + dist * 0.08, cageCenter.z + dist * 1.15);
        _camTargetUp.set(0, 1, 0);
      } else {
        // front (+X looking back)
        _camTargetPos.set(cageCenter.x + dist * 1.15, cageCenter.y + dist * 0.14, cageCenter.z);
        _camTargetUp.set(0, 1, 0);
      }
      camAnimating = true;
      requestRender();
    };

    const exportSnapshotJpeg = (filename?: string) => {
      try {
        renderer.render(scene, camera);
        const dataUrl = renderer.domElement.toDataURL('image/jpeg', 0.95);
        const link = document.createElement('a');
        link.download =
          filename ||
          `FormMet-${templateId ?? 'Chassis'}-Model-${new Date().toISOString().slice(0, 10)}.jpg`;
        link.href = dataUrl;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      } catch (err) {
        console.error('Failed to export 3D JPEG model:', err);
      }
    };

    (window as unknown as { __exportCage3DJpeg?: (filename?: string) => void }).__exportCage3DJpeg =
      exportSnapshotJpeg;

    sceneApiRef.current = {
      rebuildCage: buildCageScene,
      setExplode: (pct: number) => {
        targetExplode = Math.max(0, Math.min(1, pct / 100));
        requestRender();
      },
      setSuspensionTravel: (travelMm: number) => {
        escortController?.updateTravel(travelMm);
        requestRender();
      },
      animateCameraTo,
      requestRender,
      exportSnapshotJpeg,
      setMeasurementsOverlay: syncMeasurementsOverlay,
    };

    // Pointer raycasting (distinguish quick click from orbit drag)
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    let downX = 0;
    let downY = 0;

    const onPointerDown = (ev: PointerEvent) => {
      downX = ev.clientX;
      downY = ev.clientY;
    };
    const onPointerUp = (ev: PointerEvent) => {
      const moveDist = Math.hypot(ev.clientX - downX, ev.clientY - downY);
      if (moveDist > 5) return;
      const rect = canvas.getBoundingClientRect();
      pointerNdc.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(clickableMeshes, false);

      if (measureModeRef.current) {
        if (hits.length === 0) return;
        const pt = hits[0].point;
        const picked = snapToNearestCageNode(
          [pt.x, pt.y, pt.z],
          latestNodesRef.current,
          latestUnitRef.current,
          latestRideHeightMmRef.current,
          snapToNodesRef.current
        );
        const startPt = pendingMeasureRef.current;
        if (!startPt) {
          setPendingMeasurePoint(picked);
        } else {
          const nextMeasure = computeMeasurement3D(startPt, picked);
          setMeasurements((prev) => [nextMeasure, ...prev].slice(0, 8));
          setPendingMeasurePoint(null);
        }
        return;
      }

      if (hits.length > 0) {
        const hitId = hits[0].object.userData.memberId as string | undefined;
        const weldId = hits[0].object.userData.weldJointId as string | undefined;
        onSelectRef.current(hitId ?? null);
        if (weldId && onSelectJointRef.current) {
          onSelectJointRef.current(weldId);
        }
      } else {
        onSelectRef.current(null);
      }
    };
    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointerup', onPointerUp);

    // ResizeObserver for crisp responsive viewport
    const ro = new ResizeObserver(() => {
      if (!container || isDisposed) return;
      const w = Math.max(320, container.clientWidth);
      const h = Math.max(320, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      controls.handleResize();
      requestRender();
    });
    ro.observe(container);

    return () => {
      isDisposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      ro.disconnect();
      canvas.removeEventListener('wheel', onWheelWake);
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointerup', onPointerUp);
      canvas.removeEventListener('webglcontextlost', onContextLost);
      canvas.removeEventListener('webglcontextrestored', onContextRestored);
      clearMeasureOverlay();
      clearCageRoot();
      groundGeo.dispose();
      groundMat.dispose();
      centerLineGeo.dispose();
      centerLineMat.dispose();
      matCompleted.dispose();
      matActiveStep.dispose();
      matSelected.dispose();
      matFutureGhost.dispose();
      matPlinth.dispose();
      matWeldRing.dispose();
      matWeldOptimal.dispose();
      matWeldCaution.dispose();
      matWeldAlert.dispose();
      envTex.dispose();
      controls.dispose();
      renderer.dispose();
      if (canvas.parentNode === container) container.removeChild(canvas);
      delete (window as unknown as { __exportCage3DJpeg?: unknown }).__exportCage3DJpeg;
      sceneApiRef.current = null;
    };
  }, []);

  // Push cage data & highlight updates to WebGL scene without recreating renderer
  // Push cage data & highlight updates to WebGL scene without recreating renderer
  useEffect(() => {
    sceneApiRef.current?.rebuildCage(
      result,
      nodes,
      unit,
      selectedMemberId,
      activeStep,
      futureMode,
      showFloorGrid,
      showWeldHeatmap,
      kitSpec,
      dimensions,
      selectedVehicleModel,
      vehicleDisplayMode,
      templateId,
      escortRearSpring,
      escortFrontLocate,
      escortEnginePreset,
      escortGearboxOption,
      escortPedalBox,
      escortBrakeSystem,
      escortExhaustRoute,
      escortExhaustMuffler,
      escortExhaustPlacement,
      escortExhaustFlexJoint,
      escortPropshaftSpec,
      escortDrivelineAngle,
      showInternalPanels,
      internalZones,
      showDriverErgo,
      cockpitErgoReport,
      cockpitErgoInput?.wheelDiaMm,
      rs200Livery,
      showCageInSolid,
      doorBarMount,
      doorBarsInstalled,
      escortRearTurret,
      escortArchFlare,
      opaqueFinish,
      wheelDisplayStyle,
      wheelDesign,
      rearSpoilerFinish,
      frontQuarterBumpers,
      wheelStagger,
      showTubularFront,
      tubularFrontLayout,
      tubularShowNose,
      matchRearAxleToWheels,
      escortIrsSpec,
      showStdTunnel
    );
  }, [
    result,
    nodes,
    unit,
    selectedMemberId,
    activeStep,
    futureMode,
    showFloorGrid,
    showWeldHeatmap,
    kitSpec,
    dimensions,
    selectedVehicleModel,
    vehicleDisplayMode,
    templateId,
    escortRearSpring,
    escortFrontLocate,
    escortEnginePreset,
    escortGearboxOption,
    escortPedalBox,
    escortBrakeSystem,
    escortExhaustRoute,
    escortExhaustMuffler,
    escortExhaustPlacement,
    escortExhaustFlexJoint,
    escortPropshaftSpec,
    escortDrivelineAngle,
    showInternalPanels,
    internalZones,
    showDriverErgo,
    cockpitErgoReport,
    cockpitErgoInput?.wheelDiaMm,
    rs200Livery,
    showCageInSolid,
    doorBarMount,
    doorBarsInstalled,
    escortRearTurret,
    escortArchFlare,
    opaqueFinish,
    wheelDisplayStyle,
    wheelDesign,
    rearSpoilerFinish,
    frontQuarterBumpers,
    wheelStagger,
    showTubularFront,
    tubularFrontLayout,
    tubularShowNose,
    matchRearAxleToWheels,
    escortIrsSpec,
    showStdTunnel,
  ]);

  useEffect(() => {
    sceneApiRef.current?.setExplode(explodePct);
  }, [explodePct]);

  useEffect(() => {
    sceneApiRef.current?.setSuspensionTravel(suspensionTravelMm);
  }, [suspensionTravelMm]);

  useEffect(() => {
    sceneApiRef.current?.setMeasurementsOverlay(pendingMeasurePoint, measurements);
  }, [pendingMeasurePoint, measurements]);

  // Clear stale 3D measurements when switching cage templates
  useEffect(() => {
    setPendingMeasurePoint(null);
    setMeasurements([]);
  }, [templateId]);

  // Fast bench keyboard shortcuts (ignored while typing inside form inputs)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (e.key === '1') {
        sceneApiRef.current?.animateCameraTo('iso');
      } else if (e.key === '2') {
        sceneApiRef.current?.animateCameraTo('front');
      } else if (e.key === '3') {
        sceneApiRef.current?.animateCameraTo('side');
      } else if (e.key === '4') {
        sceneApiRef.current?.animateCameraTo('top');
      } else if (e.key === '5') {
        sceneApiRef.current?.animateCameraTo('bottom');
      } else if (e.key === 'r' || e.key === 'R') {
        setExplodePct(0);
        setIsTravelPlaying(false);
        setSuspensionTravelMm(0);
        sceneApiRef.current?.animateCameraTo('iso');
      } else if (e.key === 'm' || e.key === 'M') {
        setMeasureMode((prev) => {
          const next = !prev;
          if (next) {
            setDockCollapsed(false);
            setDockTab('inspect');
          } else {
            setPendingMeasurePoint(null);
          }
          return next;
        });
      } else if (e.key === 'h' || e.key === 'H') {
        setDockCollapsed((prev) => !prev);
      } else if (e.key === 'Escape') {
        if (pendingMeasureRef.current) {
          setPendingMeasurePoint(null);
        } else if (measureModeRef.current) {
          setMeasureMode(false);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const isEscortPrep = !kitSpec && result.members.some((m) => m.spec.id === 'es22');

  useEffect(() => {
    if (!isEscortPrep && isTravelPlaying) {
      setIsTravelPlaying(false);
    }
  }, [isEscortPrep, isTravelPlaying]);

  useEffect(() => {
    if (!isTravelPlaying || !isEscortPrep) return;
    let rafId = 0;
    const startTime = performance.now();
    const tick = (now: number) => {
      const elapsedSec = (now - startTime) / 1000;
      const nextTravel = Math.round(Math.sin(elapsedSec * 2.1) * 76);
      setSuspensionTravelMm(nextTravel);
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isTravelPlaying, isEscortPrep]);

  // Full-window model-only mode: Esc key exit + body scroll lock + immediate resize wake
  useEffect(() => {
    if (!isFullWindow) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsFullWindow(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    const rafId = requestAnimationFrame(() => {
      sceneApiRef.current?.requestRender();
    });
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
      cancelAnimationFrame(rafId);
    };
  }, [isFullWindow]);

  const selectedMember: ComputedCageMember | undefined = result.members.find(
    (m) => m.spec.id === selectedMemberId
  );

  const activeVehicleOption = useMemo(
    () =>
      VEHICLE_WIREFRAME_OPTIONS.find((v) => v.id === selectedVehicleModel) ??
      VEHICLE_WIREFRAME_OPTIONS[0],
    [selectedVehicleModel]
  );

  const clearanceReport = useMemo(() => {
    const effectiveDims: CageDimensions = dimensions ?? {
      width: 1280,
      roofWidth: 1060,
      height: 1120,
      cabinLength: 1000,
      frontLength: 900,
      rearLength: 1000,
      windshieldRakeDeg: 36,
      harnessHeight: 460,
    };
    const unitScale = unit === 'in' ? 25.4 : 1.0;
    return calculateVehicleClearance(
      selectedVehicleModel,
      effectiveDims,
      result.members,
      unitScale,
      unit,
      {
        escortRearSpring: escortRearSpring ?? 'coilover-4link',
        escortRearLinkage: escortRearLinkage ?? '5-link-panhard',
        escortEnginePreset: escortEnginePreset ?? 'none',
        escortGearboxOption: escortGearboxOption ?? 'matched-default',
        escortPedalBox: escortPedalBox ?? 'floor-bias',
        escortBrakeSystem: escortBrakeSystem ?? 'twin-bias-cylinders',
        escortExhaustRoute: escortExhaustRoute ?? 'over-axle-lh',
        escortExhaustMuffler: escortExhaustMuffler ?? 'resonator-plus-rear',
        escortExhaustPlacement: escortExhaustPlacement ?? 'boot-recess-lh',
        escortExhaustFlexJoint: escortExhaustFlexJoint ?? 'none',
        escortPropshaftSpec: escortPropshaftSpec ?? 'one-piece-hd-steel',
        escortDrivelineAngle: escortDrivelineAngle ?? 'matched-parallel',
        isEscortPrep,
      }
    );
  }, [
    selectedVehicleModel,
    dimensions,
    result.members,
    unit,
    escortRearSpring,
    escortRearLinkage,
    escortEnginePreset,
    escortGearboxOption,
    escortPedalBox,
    escortBrakeSystem,
    escortExhaustRoute,
    escortExhaustMuffler,
    escortExhaustPlacement,
    escortExhaustFlexJoint,
    escortPropshaftSpec,
    escortDrivelineAngle,
    isEscortPrep,
  ]);

  const tubularFrontMetrics: TubularFrontEndMetrics | null = useMemo(() => {
    if (!showTubularFront || selectedVehicleModel !== 'escort-mk2' || kitSpec) {
      return null;
    }
    const temp = buildEscortTubularFrontEnd3d({
      layout: tubularFrontLayout,
      showRemovableNose: tubularShowNose,
      enginePreset: escortEnginePreset ?? 'none',
      archFlare: escortArchFlare ?? 'tarmac-1700',
      wheelPokesOutsideArch: false,
      frontAxleXMm: 1400,
      unitScale: 1,
      rideHeightMm: 135,
    });
    const metrics = temp.metrics;
    for (const g of temp.geometries) g.dispose();
    for (const m of temp.materials) m.dispose();
    return metrics;
  }, [
    showTubularFront,
    selectedVehicleModel,
    kitSpec,
    tubularFrontLayout,
    tubularShowNose,
    escortEnginePreset,
    escortArchFlare,
  ]);

  const effectiveTubularStatus: 'iva-review' | 'track-only' =
    tubularTrackOnlyOverride || tubularFrontMetrics?.roadStatus === 'track-only'
      ? 'track-only'
      : 'iva-review';

  const escortRearTrackAndAxle = useMemo(() => {
    const track = getEscortWheelTrackSpec(
      selectedVehicleModel === 'escort-mk1',
      escortArchFlare ?? 'tarmac-1700',
      wheelStagger
    );
    const axle = computeEscortRearAxleSpec(matchRearAxleToWheels, track.rearTrackHalfMm);
    return { track, axle };
  }, [selectedVehicleModel, escortArchFlare, wheelStagger, matchRearAxleToWheels]);

  const hasTopRightOverlay = Boolean(
    measureMode || measurements.length > 0 || selectedMember || tubularFrontMetrics
  );

  return (
    <div
      className={
        isFullWindow
          ? 'fixed inset-0 z-[60] w-screen h-screen bg-slate-950 overflow-hidden flex flex-col select-none'
          : 'relative w-full bg-slate-950 rounded-lg overflow-hidden border border-slate-800 flex flex-col select-none'
      }
    >
      {/* 3D WebGL Canvas Stage (100% unobstructed by bottom controls) */}
      <div
        className={
          isFullWindow
            ? 'relative w-full flex-1 min-h-0 overflow-hidden'
            : 'relative w-full h-[440px] lg:h-[500px] shrink-0 overflow-hidden'
        }
      >
        {/* Isolated WebGL canvas container */}
        <div ref={mountRef} className="w-full h-full" />

        {/* Minimal corner exit control in Full-Window model-only mode */}
        {isFullWindow && (
          <button
            type="button"
            onClick={() => setIsFullWindow(false)}
            title="Exit Full-Window View (Esc)"
            className="absolute top-3 right-3 z-20 flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] font-medium text-slate-200 hover:text-white bg-slate-950/75 hover:bg-slate-900 border border-slate-700/80 rounded-md cursor-pointer transition-colors"
          >
            <Minimize2 className="w-3.5 h-3.5 text-sky-400" />
            <span>Exit Full View</span>
          </button>
        )}

        {/* Minimal top-left HUD legend (hidden in Full-Window mode) */}
        {!isFullWindow && (
          <div
            className={`pointer-events-none absolute top-3 left-3 z-10 flex flex-col gap-1.5 bg-slate-950/90 border border-slate-800 rounded-md px-3 py-2 text-xs text-slate-200 ${
              hasTopRightOverlay ? 'max-w-[calc(100%-290px)] min-w-[210px]' : 'max-w-[calc(100%-24px)]'
            }`}
          >
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 font-semibold text-white">
            <span>
              {activeStep !== null
                ? `Assembly Step ${activeStep} of ${result.steps.length}`
                : 'Complete Chassis Assembly'}
            </span>
            {!kitSpec && showWeldHeatmap && (
              <span
                className={`px-1.5 py-0.5 rounded text-[10px] font-mono ${
                  result.weldGapAlertCount > 0
                    ? 'bg-red-500/20 text-red-300 border border-red-500/50'
                    : result.weldCautionCount > 0
                      ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                      : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                }`}
              >
                {result.weldGapAlertCount > 0
                  ? `${result.weldGapAlertCount} WELD GAP ALERT${result.weldGapAlertCount > 1 ? 'S' : ''}`
                  : result.weldCautionCount > 0
                    ? `${result.weldCautionCount} TIGHT FIT`
                    : 'ALL JOINTS SEALED'}
              </span>
            )}
          </div>

          {/* Bodyshell & Clearance HUD row */}
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px]">
            <span className="inline-flex items-center gap-1 text-sky-400 font-medium">
              <Car className="w-3.5 h-3.5 shrink-0" />
              <span>{activeVehicleOption.name}</span>
            </span>
            <span className="text-slate-600">·</span>
            <span className="text-slate-400">Clearance:</span>
            <button
              type="button"
              onClick={() => setShowClearanceDrawer(true)}
              className={`pointer-events-auto px-1.5 py-0.5 rounded font-mono text-[10px] cursor-pointer flex items-center gap-1 transition-colors ${
                clearanceReport.overallStatus === 'clear'
                  ? 'text-emerald-300 bg-emerald-950/70 border border-emerald-500/40 hover:bg-emerald-900/80'
                  : clearanceReport.overallStatus === 'tight'
                    ? 'text-amber-300 bg-amber-950/70 border border-amber-500/40 hover:bg-amber-900/80'
                    : 'text-red-300 bg-red-950/70 border border-red-500/50 hover:bg-red-900/80'
              }`}
            >
              <span>Min {unit === 'in' ? `${clearanceReport.minClearanceIn}"` : `${clearanceReport.minClearanceMm} mm`}</span>
              <span className="capitalize">({clearanceReport.overallStatus})</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-400 pt-0.5 border-t border-slate-800/80">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-slate-400 inline-block" />
              Completed
            </span>
            {activeStep !== null && (
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-blue-500 inline-block" />
                Active Step
              </span>
            )}
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-amber-500 inline-block" />
              Selected
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-sky-400 inline-block" />
              Shell Wireframe
            </span>
            {showInternalPanels && (
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-slate-500 border border-slate-300/70 inline-block" />
                Internal Steel
              </span>
            )}
            {showTubularFront && selectedVehicleModel === 'escort-mk2' && !kitSpec && (
              <span className="inline-flex items-center gap-1.5 text-emerald-300">
                <span className="w-2.5 h-2.5 rounded-xs bg-emerald-500 inline-block" />
                Tubular Front
                {tubularShowNose && (
                  <>
                    <span className="w-2.5 h-2.5 rounded-xs bg-amber-500 inline-block ml-1" />
                    Nose
                  </>
                )}
              </span>
            )}
            {showDriverErgo && cockpitErgoReport && (
              <span className="inline-flex items-center gap-1.5 text-sky-300">
                <span
                  className={`w-2.5 h-2.5 rounded-full inline-block ${
                    cockpitErgoReport.overallStatus === 'clear'
                      ? 'bg-emerald-400'
                      : cockpitErgoReport.overallStatus === 'tight'
                        ? 'bg-amber-400'
                        : 'bg-red-500'
                  }`}
                />
                Driver &amp; Broomstick (
                {cockpitErgoReport.broomstickMarginMm !== null
                  ? `${cockpitErgoReport.broomstickMarginMm >= 0 ? '+' : ''}${cockpitErgoReport.broomstickMarginMm.toFixed(0)} mm`
                  : `Min ${cockpitErgoReport.minClearanceMm.toFixed(0)} mm`}
                )
              </span>
            )}
            {!kitSpec && showWeldHeatmap && (
              <span className="inline-flex items-center gap-2 border-l border-slate-700 pl-2.5">
                <span className="inline-flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block" />
                  Fit OK
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-amber-500 inline-block" />
                  Tight
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-red-500 inline-block" />
                  Gap Alert
                </span>
              </span>
            )}
          </div>
        </div>
        )}

        {/* Top-right context stack: 3D Tape Measure Readout or Selected Tube */}
        {!isFullWindow && hasTopRightOverlay && (
          <div className="absolute top-3 right-3 z-10 flex flex-col items-end gap-2 w-[264px] max-w-[calc(100%-24px)]">
          {(measureMode || measurements.length > 0) && (
            <div className="w-full bg-slate-950/95 border border-sky-500/60 rounded-md px-3 py-2 text-xs text-slate-100 shadow-lg">
              <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-slate-800">
                <span className="inline-flex items-center gap-1.5 font-semibold text-sky-300">
                  <Ruler className="w-3.5 h-3.5" />
                  <span>3D Tape Measure</span>
                </span>
                <div className="flex items-center gap-1">
                  {measurements.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setMeasurements([]);
                        setPendingMeasurePoint(null);
                      }}
                      title="Clear all 3D measurements"
                      className="p-1 text-slate-400 hover:text-red-300 rounded cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setMeasureMode(false);
                      setPendingMeasurePoint(null);
                    }}
                    title="Exit Tape Measure (Esc)"
                    className="p-1 text-slate-400 hover:text-white rounded cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {measureMode && (
                <div className="text-[11px] text-sky-200 mt-1.5">
                  {pendingMeasurePoint
                    ? `Point A set (${pendingMeasurePoint.label}) — click Point B on any tube or node.`
                    : `Click Point A on any tube or node (${snapToNodes ? 'Node Snap ON' : 'Surface Pt'}).`}
                </div>
              )}

              {measurements.length > 0 && (
                <div className="mt-2 space-y-1.5 max-h-[160px] overflow-y-auto">
                  {measurements.map((m) => (
                    <div
                      key={m.id}
                      className="rounded bg-slate-900 border border-slate-800 px-2 py-1.5 space-y-0.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[10.5px] text-slate-400 truncate">
                          {m.start.label} → {m.end.label}
                        </span>
                        <div className="flex items-center gap-1 shrink-0">
                          <span className="font-mono font-bold tabular-nums text-sky-300">
                            {formatMeasureLength(m.distanceMm, unit)}
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              const summary = `${m.start.label} -> ${m.end.label}: ${formatMeasureLength(m.distanceMm, unit)} (dX ${formatSignedDelta(m.dxMm, unit)}, dY ${formatSignedDelta(m.dyMm, unit)}, dZ ${formatSignedDelta(m.dzMm, unit)})`;
                              void navigator.clipboard?.writeText(summary);
                              setCopiedMeasureId(m.id);
                              setTimeout(() => setCopiedMeasureId(null), 1200);
                            }}
                            title="Copy measurement readout"
                            className="p-0.5 text-slate-400 hover:text-white cursor-pointer"
                          >
                            <Copy className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                      <div className="font-mono text-[10px] tabular-nums text-slate-400">
                        ΔX {formatSignedDelta(m.dxMm, unit)} · ΔY {formatSignedDelta(m.dyMm, unit)} · ΔZ {formatSignedDelta(m.dzMm, unit)}
                        {copiedMeasureId === m.id && (
                          <span className="ml-1.5 text-emerald-400">Copied</span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {selectedMember && (
            <div className="w-full bg-slate-950/95 border border-amber-500/50 rounded-md px-3 py-2 text-xs text-slate-100">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono font-bold text-amber-400">
                  {selectedMember.spec.code}
                </span>
                <span className="font-mono tabular-nums text-[11px] text-slate-400">
                  {selectedMember.cutLength.toFixed(1)} {unit}
                </span>
              </div>
              <div className="font-medium text-white truncate mt-0.5">
                {selectedMember.spec.name}
              </div>
              <div className="text-[11px] text-slate-400 mt-0.5 tabular-nums">
                {selectedMember.bends.length > 0
                  ? `${selectedMember.bends.length} bend(s)`
                  : 'Straight'}{' '}
                ·{' '}
                {(selectedMember.startCope ? 1 : 0) + (selectedMember.endCope ? 1 : 0)}{' '}
                coped end(s)
              </div>
            </div>
          )}

          {tubularFrontMetrics && (
            <div className="w-full bg-slate-950/95 border border-emerald-500/50 rounded-md px-3 py-2 text-xs text-slate-100 shadow-lg">
              <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-slate-800">
                <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-300">
                  <Wrench className="w-3.5 h-3.5" />
                  <span>Tubular Front Concept</span>
                </span>
                <button
                  type="button"
                  onClick={() => setShowTubularFront(false)}
                  title="Hide Tubular Front Concept overlay"
                  className="p-0.5 text-slate-400 hover:text-white rounded cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="mt-1.5 flex items-center justify-between gap-2">
                <span className="text-[10.5px] text-slate-400">
                  {tubularFrontMetrics.layout === 'macpherson-strut'
                    ? 'MacPherson (Sec 44-9)'
                    : 'Double Wishbone (SLA)'}
                </span>
                <span
                  className={`px-1.5 py-0.5 rounded text-[9.5px] font-mono font-bold uppercase tracking-wide border ${
                    effectiveTubularStatus === 'track-only'
                      ? 'bg-red-950 text-red-300 border-red-500/60'
                      : 'bg-amber-950 text-amber-300 border-amber-500/50'
                  }`}
                >
                  {effectiveTubularStatus === 'track-only' ? 'TRACK ONLY' : 'IVA REVIEW'}
                </span>
              </div>

              <div className="mt-1.5 grid grid-cols-2 gap-x-2 gap-y-1 text-[10.5px] font-mono tabular-nums text-slate-300">
                <div>
                  <span className="text-slate-500">Bay </span>
                  <span className="text-emerald-300 font-semibold">
                    {tubularFrontMetrics.clearBayWidthMm} mm
                  </span>
                </div>
                <div>
                  <span className="text-slate-500">LS Clr </span>
                  <span className="text-emerald-300 font-semibold">
                    +{tubularFrontMetrics.lsHeaderClearancePerSideMm.toFixed(1)}/side
                  </span>
                </div>
                <div>
                  <span className="text-slate-500">Nose </span>
                  <span>+{tubularFrontMetrics.noseMarginMm.toFixed(1)} mm</span>
                </div>
                <div>
                  <span className="text-slate-500">WB </span>
                  <span>{tubularFrontMetrics.wheelbaseMm} (Δ0)</span>
                </div>
                <div>
                  <span className="text-slate-500">Tube </span>
                  <span>{tubularFrontMetrics.totalTubeLengthM.toFixed(2)} m</span>
                </div>
                <div>
                  <span className="text-slate-500">Steel </span>
                  <span>{tubularFrontMetrics.estimatedSteelMassKg.toFixed(1)} kg</span>
                </div>
              </div>
              <div className="mt-1 text-[9.5px] font-mono text-slate-500">
                {tubularFrontMetrics.primaryTubeSpec} · {tubularFrontMetrics.secondaryTubeSpec}
              </div>

              <button
                type="button"
                onClick={() => setTubularChecksOpen((v) => !v)}
                className="mt-1.5 w-full flex items-center justify-between text-[10.5px] text-slate-300 hover:text-white pt-1 border-t border-slate-800 cursor-pointer"
              >
                <span>Checks &amp; UK IVA Flags ({tubularFrontMetrics.checks.length})</span>
                <span className="font-mono text-slate-500">{tubularChecksOpen ? '−' : '+'}</span>
              </button>

              {tubularChecksOpen && (
                <div className="mt-1.5 space-y-1 max-h-[165px] overflow-y-auto pr-0.5">
                  {tubularTrackOnlyOverride && (
                    <div className="rounded bg-red-950/70 border border-red-500/50 px-2 py-1 text-[10px] leading-snug text-red-200">
                      <span className="font-bold">TRACK ONLY FLAG:</span> Marked non-road-legal for circuit/hillclimb/stage-off-road use only.
                    </div>
                  )}
                  {tubularFrontMetrics.checks.map((chk) => (
                    <div
                      key={chk.id}
                      className={`rounded border px-2 py-1 text-[10px] leading-snug ${
                        chk.status === 'track-only'
                          ? 'bg-red-950/60 border-red-500/40 text-red-200'
                          : chk.status === 'warning'
                            ? 'bg-amber-950/40 border-amber-500/35 text-amber-200'
                            : 'bg-slate-900 border-slate-800 text-slate-300'
                      }`}
                    >
                      <div className="font-semibold flex items-center justify-between gap-1">
                        <span>{chk.label}</span>
                        <span
                          className={`font-mono text-[9px] uppercase ${
                            chk.status === 'track-only'
                              ? 'text-red-300'
                              : chk.status === 'warning'
                                ? 'text-amber-300'
                                : 'text-emerald-400'
                          }`}
                        >
                          {chk.status === 'track-only' ? 'TRACK' : chk.status === 'warning' ? 'IVA' : 'OK'}
                        </span>
                      </div>
                      <div className="text-[9.5px] opacity-85 mt-0.5">{chk.detail}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}

        {contextLost && (
          <div className="absolute inset-0 z-20 flex items-center justify-center bg-slate-950/90 text-sm text-slate-200">
            3D graphics context paused — restoring viewport…
          </div>
        )}
      </div>

      {/* Design Clearances & Interference Modal Drawer (spans full viewport + dock card) */}
      {!isFullWindow && showClearanceDrawer && (
        <div className="absolute inset-2 sm:inset-4 z-30 bg-slate-950 border border-slate-700 rounded-xl p-4 sm:p-5 flex flex-col text-slate-200 overflow-y-auto shadow-2xl">
          <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-800">
            <div>
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-sky-400" />
                <h3 className="font-bold text-white text-base">
                  {activeVehicleOption.name} · Design Clearance & Interference Audit
                </h3>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                Verifies critical clearance gaps between rollcage/spaceframe members and the vehicle body skin, windshield, doors & backstays per FIA Appendix J (Art. 253 §8.3) and SCCA GCR §9.4.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowClearanceDrawer(false)}
              className="p-1 text-slate-400 hover:text-white hover:bg-slate-800 rounded-md cursor-pointer"
              title="Close Clearance Audit"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Overall Clearance Status Banner */}
          <div
            className={`my-3 px-3 py-2.5 rounded-lg border flex items-center justify-between gap-3 text-xs ${
              clearanceReport.overallStatus === 'clear'
                ? 'bg-emerald-950/60 border-emerald-500/40 text-emerald-200'
                : clearanceReport.overallStatus === 'tight'
                  ? 'bg-amber-950/60 border-amber-500/40 text-amber-200'
                  : 'bg-red-950/60 border-red-500/50 text-red-200'
            }`}
          >
            <div className="flex items-center gap-2.5">
              {clearanceReport.overallStatus === 'clear' ? (
                <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
              ) : (
                <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0" />
              )}
              <div>
                <span className="font-bold uppercase tracking-wide">
                  {clearanceReport.overallStatus === 'clear'
                    ? 'ALL DESIGN CLEARANCES SAFE'
                    : clearanceReport.overallStatus === 'tight'
                      ? 'TIGHT CLEARANCE DETECTED (< 25 mm) — PADDING REQUIRED'
                      : 'INTERFERENCE ALERT DETECTED'}
                </span>
                <p className="text-[11px] opacity-90 mt-0.5">
                  Minimum calculated body gap: <strong className="font-mono">{unit === 'in' ? `${clearanceReport.minClearanceIn}"` : `${clearanceReport.minClearanceMm} mm`}</strong>
                </p>
              </div>
            </div>

            {/* Quick camera jump & bulk solution button */}
            <div className="flex flex-wrap items-center justify-end gap-2 shrink-0">
              {onApplyAllSuggestedSolutions &&
                clearanceReport.zones.some((z) => z.status !== 'clear' && z.suggestedSolution) && (
                  <button
                    type="button"
                    onClick={() =>
                      onApplyAllSuggestedSolutions(
                        clearanceReport.zones
                          .filter((z) => z.status !== 'clear' && z.suggestedSolution)
                          .map((z) => z.suggestedSolution!)
                      )
                    }
                    className="flex items-center gap-1.5 px-2.5 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-semibold cursor-pointer shadow-xs transition-colors"
                    title="Apply all recommended clearance fixes simultaneously"
                  >
                    <Wrench className="w-3.5 h-3.5" />
                    <span>Implement All Suggested Solutions</span>
                  </button>
                )}
              <div className="flex items-center gap-1.5">
                <span className="text-[10px] text-slate-400 hidden sm:inline">Camera:</span>
                {(['side', 'top', 'bottom', 'front', 'iso'] as CameraPreset[]).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => sceneApiRef.current?.animateCameraTo(p)}
                    className="px-2 py-0.5 bg-slate-900 border border-slate-700 hover:bg-slate-800 text-[10px] font-medium uppercase rounded cursor-pointer text-slate-200"
                  >
                    {p === 'bottom' ? 'Bot' : p}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Zone Clearance Breakdown Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 my-1">
            {clearanceReport.zones.map((z, idx) => (
              <div
                key={idx}
                className="bg-slate-900/80 border border-slate-800 rounded-lg p-3 flex flex-col justify-between gap-2.5"
              >
                <div>
                  <div className="flex items-start justify-between gap-2 pb-2 border-b border-slate-800/80">
                    <div>
                      <div className="font-semibold text-white text-xs">{z.zone}</div>
                      <div className="text-[10px] text-slate-400 font-mono mt-0.5">
                        Target: {z.targetTube}
                      </div>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase ${
                        z.status === 'clear'
                          ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                          : z.status === 'tight'
                            ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                            : 'bg-red-500/20 text-red-300 border border-red-500/40'
                      }`}
                    >
                      {unit === 'in' ? `${z.clearanceIn}"` : `${z.clearanceMm} mm`}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-300 mt-2 leading-relaxed">
                    {z.note}
                  </p>
                </div>
                {z.status !== 'clear' && z.suggestedSolution && onApplySuggestedSolution && (
                  <div className="pt-2 border-t border-slate-800/80 flex flex-col gap-1">
                    <button
                      type="button"
                      onClick={() => onApplySuggestedSolution(z.suggestedSolution!)}
                      title={z.suggestedSolution.description}
                      className={`w-full flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded text-[11px] font-semibold cursor-pointer transition-colors ${
                        z.status === 'interference'
                          ? 'bg-red-600 hover:bg-red-500 text-white'
                          : 'bg-amber-600 hover:bg-amber-500 text-white'
                      }`}
                    >
                      <Wrench className="w-3.5 h-3.5 shrink-0" />
                      <span>Implement Suggested Solution</span>
                    </button>
                    <div className="text-[10px] text-slate-400 text-center leading-tight">
                      {z.suggestedSolution.label}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Quick Model Selector within Drawer */}
          <div className="mt-4 pt-3 border-t border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2">
              <span className="text-slate-400 text-xs">Switch Vehicle Overlay:</span>
              <div className="flex flex-wrap items-center gap-1">
                {VEHICLE_WIREFRAME_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setSelectedVehicleModel(opt.id)}
                    className={`px-2 py-1 text-[11px] rounded cursor-pointer transition-colors ${
                      selectedVehicleModel === opt.id
                        ? 'bg-sky-600 text-white font-semibold'
                        : 'bg-slate-900 text-slate-300 hover:bg-slate-800 border border-slate-700'
                    }`}
                  >
                    {opt.name}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowClearanceDrawer(false)}
              className="px-3 py-1 bg-slate-800 hover:bg-slate-700 text-white text-xs font-medium rounded-md cursor-pointer ml-auto"
            >
              Done Inspecting
            </button>
          </div>
        </div>
      )}

      {/* Docked Multi-Row Control Bar Directly Beneath the 3D Model (Zero Model Occlusion & Clean Wrapping) */}
      {!isFullWindow && (
        <div className="w-full border-t border-slate-800 bg-slate-950 text-xs text-slate-200">
          {/* Dock Tab Strip + Quick Actions */}
          <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-1.5 bg-slate-950 border-b border-slate-800/80">
            <div className="flex flex-wrap items-center gap-1">
              {(
                [
                  { id: 'view', label: 'View' },
                  { id: 'layers', label: 'Layers & Shell' },
                  { id: 'inspect', label: 'Inspect & Measure' },
                ] as const
              ).map((t) => {
                const active = !dockCollapsed && dockTab === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      setDockTab(t.id);
                      setDockCollapsed(false);
                    }}
                    className={`px-2.5 py-1 text-[11px] font-semibold rounded cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                      active
                        ? 'bg-blue-600 text-white'
                        : 'text-slate-300 hover:text-white hover:bg-slate-800'
                    }`}
                  >
                    {t.label}
                    {t.id === 'inspect' && measureMode && (
                      <span className="ml-1 inline-block w-1.5 h-1.5 rounded-full bg-sky-300 align-middle" />
                    )}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setMeasureMode((prev) => {
                    const next = !prev;
                    if (next) {
                      setDockCollapsed(false);
                      setDockTab('inspect');
                    } else {
                      setPendingMeasurePoint(null);
                    }
                    return next;
                  });
                }}
                title="Toggle 3D Point-to-Point Tape Measure (Shortcut: M)"
                className={`inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold rounded cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                  measureMode
                    ? 'bg-sky-600 text-white'
                    : 'text-sky-300 hover:bg-slate-800'
                }`}
              >
                <Ruler className="w-3 h-3" />
                <span>Measure (M)</span>
              </button>

              <button
                type="button"
                onClick={() => sceneApiRef.current?.exportSnapshotJpeg()}
                title="Export clean 3D JPEG snapshot"
                className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-sky-200 hover:text-white bg-slate-900 hover:bg-slate-800 border border-slate-700/80 rounded cursor-pointer whitespace-nowrap shrink-0 transition-colors"
              >
                <Camera className="w-3 h-3 text-sky-400" />
                <span>JPEG</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setShowClearanceDrawer(false);
                  setIsFullWindow(true);
                }}
                title="Full-Window model-only view (Esc to exit)"
                className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-slate-200 hover:text-white bg-slate-900 hover:bg-slate-800 border border-slate-700/80 rounded cursor-pointer whitespace-nowrap shrink-0 transition-colors"
              >
                <Maximize2 className="w-3 h-3 text-sky-400" />
                <span>Full View</span>
              </button>

              <button
                type="button"
                onClick={() => setDockCollapsed((v) => !v)}
                title="Toggle 3D Control Dock (Shortcut: H)"
                className="px-2 py-1 text-[11px] font-medium text-slate-400 hover:text-white rounded cursor-pointer whitespace-nowrap shrink-0"
              >
                {dockCollapsed ? 'Show (H)' : 'Hide (H)'}
              </button>
            </div>
          </div>

          {!dockCollapsed && (
            <div className="px-3 py-2.5 bg-slate-900/95">
              {dockTab === 'view' && (
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-2">
                  {/* Camera Presets (Shortcuts 1–5) */}
                  <div className="flex flex-wrap items-center gap-1 bg-slate-950/75 border border-slate-800 rounded-md p-0.5">
                    {(
                      [
                        { id: 'iso', label: 'ISO', key: '1' },
                        { id: 'front', label: 'Front', key: '2' },
                        { id: 'side', label: 'Side', key: '3' },
                        { id: 'top', label: 'Top', key: '4' },
                        { id: 'bottom', label: 'Bot', key: '5' },
                      ] as const
                    ).map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => sceneApiRef.current?.animateCameraTo(p.id)}
                        title={`${p.label} view (Key ${p.key})`}
                        className="px-2 py-1 text-[11px] font-medium text-slate-200 hover:bg-slate-800 rounded cursor-pointer whitespace-nowrap shrink-0"
                      >
                        {p.label}
                        <span className="ml-1 font-mono text-[9.5px] text-slate-500">
                          {p.key}
                        </span>
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => {
                        setExplodePct(0);
                        setIsTravelPlaying(false);
                        setSuspensionTravelMm(0);
                        sceneApiRef.current?.animateCameraTo('iso');
                      }}
                      title="Reset Camera, Travel & Explode (Key R)"
                      className="p-1 text-slate-300 hover:text-white hover:bg-slate-800 rounded cursor-pointer shrink-0"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {/* Explode Slider */}
                  <label className="flex items-center gap-2 bg-slate-950/75 border border-slate-800 rounded-md px-2.5 py-1 cursor-pointer shrink-0">
                    <Layers className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                    <span className="text-[11px] text-slate-300 whitespace-nowrap">
                      Explode
                    </span>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={explodePct}
                      onChange={(e) => setExplodePct(Number(e.target.value))}
                      className="w-20 accent-blue-500 cursor-pointer"
                    />
                    <span className="font-mono text-[11px] tabular-nums w-8 text-right text-slate-300">
                      {explodePct}%
                    </span>
                  </label>

                  {/* Escort Suspension Travel Articulation Control */}
                  {isEscortPrep && (
                    <div className="flex items-center gap-1.5 bg-slate-950/75 border border-slate-800 rounded-md px-2 py-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => setIsTravelPlaying((v) => !v)}
                        title={isTravelPlaying ? 'Pause Bump/Droop Cycle' : 'Cycle Suspension Travel'}
                        className={`p-1 rounded cursor-pointer transition-colors ${
                          isTravelPlaying
                            ? 'bg-amber-600 text-white'
                            : 'bg-slate-800 text-amber-400 hover:bg-slate-700'
                        }`}
                      >
                        {isTravelPlaying ? (
                          <Pause className="w-3 h-3" />
                        ) : (
                          <Play className="w-3 h-3" />
                        )}
                      </button>
                      <span className="text-[11px] text-slate-300 whitespace-nowrap">
                        Travel
                      </span>
                      <input
                        type="range"
                        min={-80}
                        max={80}
                        step={1}
                        value={suspensionTravelMm}
                        onChange={(e) => {
                          if (isTravelPlaying) setIsTravelPlaying(false);
                          setSuspensionTravelMm(Number(e.target.value));
                        }}
                        title="Articulate suspension from -80 mm droop to +80 mm bump"
                        className="w-20 accent-amber-500 cursor-pointer"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          setIsTravelPlaying(false);
                          setSuspensionTravelMm(0);
                        }}
                        title="Click to reset to 0 static ride height"
                        className="font-mono text-[11px] tabular-nums min-w-[46px] text-right text-amber-300 hover:text-white cursor-pointer"
                      >
                        {unit === 'in'
                          ? `${suspensionTravelMm > 0 ? '+' : ''}${(suspensionTravelMm / 25.4).toFixed(1)}"`
                          : `${suspensionTravelMm > 0 ? '+' : ''}${suspensionTravelMm}mm`}
                      </button>
                    </div>
                  )}

                  {/* Future Steps Mode */}
                  {activeStep !== null && (
                    <div className="flex flex-wrap items-center gap-1 bg-slate-950/75 border border-slate-800 rounded-md p-0.5">
                      {(['ghost', 'hidden', 'solid'] as FutureVisibility[]).map((mode) => (
                        <button
                          key={mode}
                          type="button"
                          onClick={() => setFutureMode(mode)}
                          className={`flex items-center gap-1 px-2 py-1 text-[11px] rounded cursor-pointer whitespace-nowrap shrink-0 ${
                            futureMode === mode
                              ? 'bg-blue-600 text-white'
                              : 'text-slate-300 hover:bg-slate-800'
                          }`}
                        >
                          {mode === 'hidden' ? (
                            <EyeOff className="w-3 h-3" />
                          ) : (
                            <Eye className="w-3 h-3" />
                          )}
                          {mode === 'ghost' ? 'Ghost Next' : mode === 'hidden' ? 'Hide Next' : 'All'}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {dockTab === 'layers' && (
                <div className="flex flex-col gap-2">
                  {/* Row 1: Bodyshell Model, Finish, Wheels & Exterior Trim (wraps cleanly to extra lines) */}
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-2">
                    <div className="flex items-center gap-1.5 min-w-0 max-w-full">
                      <Car className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                      <select
                        value={selectedVehicleModel}
                        onChange={(e) => setSelectedVehicleModel(e.target.value as VehicleWireframeModel)}
                        className="bg-slate-800 text-sky-300 border border-slate-700 rounded px-2 py-1 text-[11px] font-medium cursor-pointer max-w-full"
                        title="Select Vehicle Bodyshell Wireframe"
                      >
                        {VEHICLE_WIREFRAME_OPTIONS.map((opt) => (
                          <option key={opt.id} value={opt.id}>
                            {opt.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="flex items-center gap-0.5 bg-slate-800 p-0.5 rounded border border-slate-700 shrink-0">
                      {(['opaque', 'solid', 'ghost', 'wire', 'off'] as const).map((mode) => (
                        <button
                          key={mode}
                          type="button"
                          onClick={() => setVehicleDisplayMode(mode)}
                          title={
                            mode === 'opaque'
                              ? '100% opaque painted/bare-steel bodyshell with transparent glass'
                              : undefined
                          }
                          className={`px-1.5 py-0.5 text-[10.5px] font-medium rounded cursor-pointer capitalize whitespace-nowrap transition-colors ${
                            vehicleDisplayMode === mode
                              ? 'bg-sky-600 text-white'
                              : 'text-slate-400 hover:text-slate-200'
                          }`}
                        >
                          {mode}
                        </button>
                      ))}
                    </div>

                    {vehicleDisplayMode === 'opaque' && (
                      <div className="flex items-center gap-1.5 shrink-0">
                        <span
                          className="w-3 h-3 rounded-full border border-slate-400 shrink-0"
                          style={{ backgroundColor: getOpaqueShellFinishSpec(opaqueFinish).swatch }}
                          aria-hidden="true"
                        />
                        <select
                          aria-label="Opaque bodyshell colour"
                          value={opaqueFinish}
                          onChange={(e) => setOpaqueFinish(e.target.value as OpaqueShellFinishId)}
                          className="bg-slate-800 text-slate-200 border border-slate-700 rounded px-2 py-1 text-[11px] font-medium cursor-pointer"
                          title="Select bare steel or period Ford Escort Mk2 paint finish"
                        >
                          {OPAQUE_SHELL_FINISH_OPTIONS.map((opt) => (
                            <option key={opt.id} value={opt.id}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}

                    {!kitSpec &&
                      vehicleDisplayMode !== 'off' &&
                      !(vehicleDisplayMode === 'solid' && selectedVehicleModel === 'rs200-groupb') && (
                        <div className="flex flex-wrap items-center gap-1.5">
                          <div
                            className="flex items-center gap-0.5 bg-slate-800 p-0.5 rounded border border-slate-700 shrink-0"
                            title="Toggle wheels & tyres between CAD wireframe and solid 3D rubber/alloy"
                          >
                            <span className="px-1.5 text-[10.5px] text-slate-400 select-none whitespace-nowrap">
                              Wheels
                            </span>
                            {(['wire', 'solid'] as const).map((wStyle) => (
                              <button
                                key={wStyle}
                                type="button"
                                onClick={() => setWheelDisplayStyle(wStyle)}
                                className={`px-1.5 py-0.5 text-[10.5px] font-medium rounded cursor-pointer capitalize whitespace-nowrap transition-colors ${
                                  wheelDisplayStyle === wStyle
                                    ? 'bg-sky-600 text-white'
                                    : 'text-slate-400 hover:text-slate-200'
                                }`}
                              >
                                {wStyle}
                              </button>
                            ))}
                          </div>
                          <select
                            aria-label="Period alloy wheel style"
                            value={wheelDesign}
                            onChange={(e) => {
                              handleWheelDesignChange(e.target.value as VehicleWheelDesign);
                              if (wheelDisplayStyle !== 'solid') setWheelDisplayStyle('solid');
                            }}
                            className="bg-slate-800 text-slate-200 border border-slate-700 rounded px-2 py-1 text-[11px] font-medium cursor-pointer"
                            title="Choose period alloy wheel style (auto-switches to Solid wheels)"
                          >
                            {VEHICLE_WHEEL_DESIGN_OPTIONS.map((opt) => (
                              <option key={opt.id} value={opt.id}>
                                {opt.label}
                              </option>
                            ))}
                          </select>
                          {(selectedVehicleModel === 'escort-mk2' ||
                            selectedVehicleModel === 'escort-mk1') && (
                            <div
                              className="flex items-center gap-0.5 bg-slate-800 p-0.5 rounded border border-slate-700 shrink-0"
                              title="Front / Rear wheel width stagger: Square (equal F/R), Tarmac Stagger (wider rear), or Circuit Wide (extra-wide deep-dish rear)"
                            >
                              <span className="px-1.5 text-[10.5px] text-slate-400 select-none whitespace-nowrap">
                                F/R
                              </span>
                              {VEHICLE_WHEEL_STAGGER_OPTIONS.map((opt) => (
                                <button
                                  key={opt.id}
                                  type="button"
                                  onClick={() => setWheelStagger(opt.id)}
                                  title={opt.description}
                                  className={`px-1.5 py-0.5 text-[10.5px] font-medium rounded cursor-pointer whitespace-nowrap transition-colors ${
                                    wheelStagger === opt.id
                                      ? 'bg-sky-600 text-white'
                                      : 'text-slate-400 hover:text-slate-200'
                                  }`}
                                >
                                  {opt.shortLabel}
                                </button>
                              ))}
                            </div>
                          )}
                          {(selectedVehicleModel === 'escort-mk2' ||
                            selectedVehicleModel === 'escort-mk1') &&
                            isEscortPrep && (
                              <button
                                type="button"
                                onClick={() => setMatchRearAxleToWheels((v) => !v)}
                                title={
                                  matchRearAxleToWheels
                                    ? `Rear axle resized to active ${escortRearTrackAndAxle.track.rearWheelWidthMm} mm rear wheel CL (ET0 ref): Atlas casing ${escortRearTrackAndAxle.axle.casingWidthMm.toFixed(1)} mm flange-to-flange (${escortRearTrackAndAxle.axle.closestAtlasRef}), hubs ${escortRearTrackAndAxle.axle.hubToHubWidthMm.toFixed(1)} mm, halfshaft reach ${escortRearTrackAndAxle.axle.halfshaftClToHubMm.toFixed(1)} mm/side from CL (excludes internal diff spline offset).`
                                    : `Resize Atlas axle casing tube, flanges, halfshaft stubs, hubs & brakes to match active ${escortRearTrackAndAxle.track.rearWheelWidthMm} mm rear wheel CL (currently fixed 50.0" / 1,270 mm Narrow Atlas, 1,408 mm hub-to-hub).`
                                }
                                className={`flex items-center gap-1 px-2 py-0.5 text-[10.5px] font-medium rounded border cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                                  matchRearAxleToWheels
                                    ? 'bg-emerald-600 text-white border-emerald-500'
                                    : 'bg-slate-800 text-slate-300 border-slate-700 hover:text-white hover:bg-slate-700'
                                }`}
                              >
                                <span>Match Axle</span>
                                {matchRearAxleToWheels && (
                                  <span className="font-mono text-[10px] opacity-95 tabular-nums">
                                    {escortRearTrackAndAxle.axle.casingWidthMm.toFixed(0)}mm
                                  </span>
                                )}
                              </button>
                            )}
                        </div>
                      )}

                    {(selectedVehicleModel === 'escort-mk2' ||
                      selectedVehicleModel === 'escort-mk1') &&
                      vehicleDisplayMode !== 'off' && (
                        <div
                          className="flex items-center gap-0.5 bg-slate-800 p-0.5 rounded border border-slate-700 shrink-0"
                          title="Choose Escort Mexico / RS front quarter bumpers (Off, Satin Black, or Chrome)"
                        >
                          <span className="px-1.5 text-[10.5px] text-slate-400 select-none whitespace-nowrap">
                            Qtr Bumpers
                          </span>
                          {ESCORT_FRONT_BUMPER_OPTIONS.map((opt) => (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() => handleFrontQuarterBumpersChange(opt.id)}
                              className={`px-1.5 py-0.5 text-[10.5px] font-medium rounded cursor-pointer whitespace-nowrap transition-colors ${
                                frontQuarterBumpers === opt.id
                                  ? 'bg-sky-600 text-white'
                                  : 'text-slate-400 hover:text-slate-200'
                              }`}
                            >
                              {opt.shortLabel}
                            </button>
                          ))}
                        </div>
                      )}

                    {selectedVehicleModel === 'escort-mk2' &&
                      (vehicleDisplayMode === 'opaque' ||
                        vehicleDisplayMode === 'solid' ||
                        vehicleDisplayMode === 'ghost') && (
                        <div
                          className="flex items-center gap-0.5 bg-slate-800 p-0.5 rounded border border-slate-700 shrink-0"
                          title="Choose RS1800 rear boot spoiler finish: Matt Black Rubber or Body-Coloured GRP Fibreglass"
                        >
                          <span className="px-1.5 text-[10.5px] text-slate-400 select-none whitespace-nowrap">
                            Spoiler
                          </span>
                          {(
                            [
                              { id: 'matte-black-rubber', label: 'Rubber' },
                              { id: 'body-grp', label: 'Body GRP' },
                            ] as const
                          ).map((sp) => (
                            <button
                              key={sp.id}
                              type="button"
                              onClick={() => handleRearSpoilerFinishChange(sp.id)}
                              className={`px-1.5 py-0.5 text-[10.5px] font-medium rounded cursor-pointer whitespace-nowrap transition-colors ${
                                rearSpoilerFinish === sp.id
                                  ? 'bg-sky-600 text-white'
                                  : 'text-slate-400 hover:text-slate-200'
                              }`}
                            >
                              {sp.label}
                            </button>
                          ))}
                        </div>
                      )}

                    {selectedVehicleModel === 'escort-mk2' && !kitSpec && showTubularFront && (
                      <div className="flex items-center gap-1 shrink-0">
                        <div
                          className="flex items-center gap-0.5 bg-slate-800 p-0.5 rounded border border-emerald-500/40 shrink-0"
                          title="Choose tubular front-end suspension layout: Ford Sec 44-9 MacPherson struts or blank-page Double Wishbone"
                        >
                          <span className="px-1.5 text-[10.5px] text-emerald-300 select-none whitespace-nowrap">
                            Front End
                          </span>
                          {(
                            [
                              { id: 'macpherson-strut', label: 'MacPherson' },
                              { id: 'double-wishbone', label: 'Wishbone' },
                            ] as const
                          ).map((opt) => (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() => setTubularFrontLayout(opt.id)}
                              className={`px-1.5 py-0.5 text-[10.5px] font-medium rounded cursor-pointer whitespace-nowrap transition-colors ${
                                tubularFrontLayout === opt.id
                                  ? 'bg-emerald-600 text-white'
                                  : 'text-slate-400 hover:text-slate-200'
                              }`}
                            >
                              {opt.label}
                            </button>
                          ))}
                        </div>
                        <button
                          type="button"
                          onClick={() => setTubularShowNose((v) => !v)}
                          title="Toggle removable bolt-on front slam-panel & radiator carrier frame"
                          className={`px-1.5 py-0.5 text-[10.5px] font-medium rounded border cursor-pointer whitespace-nowrap transition-colors ${
                            tubularShowNose
                              ? 'bg-amber-600 text-white border-amber-500'
                              : 'bg-slate-800 text-slate-400 border-slate-700 hover:text-slate-200'
                          }`}
                        >
                          Nose
                        </button>
                        <button
                          type="button"
                          onClick={() => setTubularTrackOnlyOverride((v) => !v)}
                          title="Flag build intent: UK road-legal IVA review vs clearly flagged Track-Only build"
                          className={`px-1.5 py-0.5 text-[10.5px] font-medium rounded border cursor-pointer whitespace-nowrap transition-colors ${
                            tubularTrackOnlyOverride
                              ? 'bg-red-700 text-white border-red-500'
                              : 'bg-slate-800 text-amber-300 border-amber-500/40 hover:text-amber-200'
                          }`}
                        >
                          {tubularTrackOnlyOverride ? 'Track Only' : 'Road / IVA'}
                        </button>
                      </div>
                    )}

                    {vehicleDisplayMode === 'solid' && selectedVehicleModel === 'rs200-groupb' && (
                      <div className="flex flex-wrap items-center gap-1.5">
                        <select
                          value={rs200Livery}
                          onChange={(e) => setRs200Livery(e.target.value as Rs200LiveryId)}
                          className="bg-slate-800 text-slate-200 border border-slate-700 rounded px-2 py-1 text-[11px] font-medium cursor-pointer"
                          title="Select RS200 Evolution finish / livery"
                        >
                          {RS200_LIVERY_OPTIONS.map((opt) => (
                            <option key={opt.id} value={opt.id}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          onClick={() => setShowCageInSolid((v) => !v)}
                          className={`px-2 py-1 text-[11px] font-medium rounded border cursor-pointer whitespace-nowrap shrink-0 ${
                            showCageInSolid
                              ? 'bg-amber-600 border-amber-400 text-white'
                              : 'bg-slate-800 border-slate-700 text-slate-300 hover:text-white'
                          }`}
                        >
                          {showCageInSolid ? 'Cage On' : 'Cage Off'}
                        </button>
                      </div>
                    )}

                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setShowInternalPanels((v) => !v)}
                        className={`flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded border cursor-pointer whitespace-nowrap shrink-0 ${
                          showInternalPanels
                            ? 'bg-slate-600 border-slate-400 text-white'
                            : 'bg-slate-800 border-slate-700 text-slate-300 hover:text-white'
                        }`}
                        title="Toggle internal steel panels: engine bay, cabin & boot"
                      >
                        <Box className="w-3 h-3" />
                        <span>Internal Steel</span>
                      </button>

                      {showInternalPanels && (
                        <div className="flex items-center gap-0.5 bg-slate-800 p-0.5 rounded border border-slate-700 shrink-0">
                          {(
                            [
                              { key: 'engineBay', label: 'Bay' },
                              { key: 'cabin', label: 'Cabin' },
                              { key: 'boot', label: 'Boot' },
                            ] as const
                          ).map(({ key, label }) => (
                            <button
                              key={key}
                              type="button"
                              onClick={() =>
                                setInternalZones((prev) => ({ ...prev, [key]: !prev[key] }))
                              }
                              className={`px-1.5 py-0.5 text-[10.5px] font-medium rounded cursor-pointer whitespace-nowrap ${
                                internalZones[key]
                                  ? 'bg-slate-500 text-white'
                                  : 'text-slate-400 hover:text-slate-200'
                              }`}
                            >
                              {label}
                            </button>
                          ))}
                          <button
                            type="button"
                            onClick={() => setShowStdTunnel((v) => !v)}
                            title="Un-hide the central gearbox & propshaft tunnel to inspect real-world fitment and clearance"
                            className={`px-1.5 py-0.5 text-[10.5px] font-medium rounded cursor-pointer whitespace-nowrap ${
                              showStdTunnel
                                ? 'bg-amber-600 text-white'
                                : 'text-slate-400 hover:text-slate-200'
                            }`}
                          >
                            Tunnel
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Row 2: Datum Grid, Weld Heatmap & Escort Chassis Hardware Selectors */}
                  <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-800/80">
                    <button
                      type="button"
                      onClick={() => setShowFloorGrid((v) => !v)}
                      className={`flex items-center gap-1 px-2 py-1 text-[11px] rounded cursor-pointer whitespace-nowrap shrink-0 ${
                        showFloorGrid
                          ? 'bg-slate-800 text-blue-300 border border-slate-600'
                          : 'text-slate-400 hover:bg-slate-800 border border-transparent'
                      }`}
                    >
                      <Grid className="w-3.5 h-3.5" />
                      Grid
                    </button>

                    {!kitSpec && (
                      <button
                        type="button"
                        onClick={() => setShowWeldHeatmap((v) => !v)}
                        className={`flex items-center gap-1 px-2 py-1 text-[11px] rounded cursor-pointer whitespace-nowrap shrink-0 ${
                          showWeldHeatmap
                            ? result.weldGapAlertCount > 0
                              ? 'bg-red-950 text-red-300 border border-red-500/50'
                              : 'bg-slate-800 text-emerald-300 border border-slate-600'
                            : 'text-slate-400 hover:bg-slate-800 border border-transparent'
                        }`}
                      >
                        <Flame className="w-3.5 h-3.5" />
                        Weld Heatmap
                      </button>
                    )}

                    {/* Escort Hardware Mockup Selectors */}
                    {isEscortPrep && onEscortRearSpringChange && (
                      <>
                        <select
                          aria-label="Escort Rear Springing"
                          value={escortRearSpring ?? 'coilover-4link'}
                          onChange={(e) =>
                            onEscortRearSpringChange(e.target.value as EscortRearSpringType)
                          }
                          className="px-2 py-1 text-[11px] font-semibold rounded cursor-pointer bg-slate-800 text-amber-200 border border-slate-700"
                        >
                          <option value="coilover-4link" className="bg-slate-900 text-slate-100">
                            4-Link Coilovers
                          </option>
                          <option value="slipper-leaf" className="bg-slate-900 text-slate-100">
                            Slipper Leaf
                          </option>
                          <option value="standard-leaf" className="bg-slate-900 text-slate-100">
                            Standard Leaf
                          </option>
                          <option value="chapman-irs" className="bg-slate-900 text-slate-100">
                            Chapman IRS (Retropower)
                          </option>
                        </select>
                        {onEscortRearTurretChange &&
                          (escortRearSpring ?? 'coilover-4link') !== 'standard-leaf' && (
                            <select
                              aria-label="Escort Rear Shock Turrets"
                              value={escortRearTurret ?? 'round-turrets'}
                              onChange={(e) =>
                                onEscortRearTurretChange(e.target.value as EscortRearTurretType)
                              }
                              className="px-2 py-1 text-[11px] font-semibold rounded cursor-pointer bg-slate-800 text-amber-200 border border-slate-700"
                            >
                              <option value="round-turrets" className="bg-slate-900 text-slate-100">
                                Round Ø120 Turrets
                              </option>
                              <option value="square-turrets" className="bg-slate-900 text-slate-100">
                                Square Box Turrets
                              </option>
                            </select>
                          )}
                        {onEscortArchFlareChange && (
                          <select
                            aria-label="Escort Arch Flare Width"
                            value={escortArchFlare ?? 'tarmac-1700'}
                            onChange={(e) =>
                              onEscortArchFlareChange(e.target.value as EscortArchFlareType)
                            }
                            className="px-2 py-1 text-[11px] font-semibold rounded cursor-pointer bg-slate-800 text-sky-200 border border-slate-700"
                          >
                            {ESCORT_ARCH_FLARE_OPTIONS.map((opt) => (
                              <option key={opt.id} value={opt.id} className="bg-slate-900 text-slate-100">
                                {opt.shortLabel}
                              </option>
                            ))}
                          </select>
                        )}
                        {onEscortRearLinkageChange &&
                          (escortRearSpring ?? 'coilover-4link') !== 'chapman-irs' && (
                          <select
                            aria-label="Escort Rear Axle Locator"
                            value={escortRearLinkage ?? '5-link-panhard'}
                            onChange={(e) =>
                              onEscortRearLinkageChange(e.target.value as EscortRearLinkageType)
                            }
                            className="px-2 py-1 text-[11px] font-semibold rounded cursor-pointer bg-slate-800 text-slate-200 border border-slate-700"
                          >
                            <option value="5-link-panhard" className="bg-slate-900 text-slate-100">
                              Panhard Rod
                            </option>
                            <option value="6-link-watts" className="bg-slate-900 text-slate-100">
                              Watts Linkage
                            </option>
                            {(escortRearSpring ?? 'coilover-4link') !== 'coilover-4link' && (
                              <option value="leaf-only" className="bg-slate-900 text-slate-100">
                                Leaf Only
                              </option>
                            )}
                          </select>
                        )}
                        {onEscortEngineChange && (
                          <select
                            aria-label="Escort Engine Mockup"
                            value={escortEnginePreset ?? 'none'}
                            onChange={(e) =>
                              onEscortEngineChange(e.target.value as EscortEnginePreset)
                            }
                            className="px-2 py-1 text-[11px] font-semibold rounded cursor-pointer bg-slate-800 text-slate-200 border border-slate-700"
                          >
                            {ESCORT_ENGINE_PRESET_OPTIONS.map((opt) => (
                              <option key={opt.id} value={opt.id} className="bg-slate-900 text-slate-100">
                                {opt.shortLabel}
                              </option>
                            ))}
                          </select>
                        )}
                        {onEscortGearboxChange && (escortEnginePreset ?? 'none') !== 'none' && (
                          <select
                            aria-label="Escort Gearbox Option"
                            value={escortGearboxOption ?? 'matched-default'}
                            onChange={(e) =>
                              onEscortGearboxChange(e.target.value as EscortGearboxType)
                            }
                            className="px-2 py-1 text-[11px] font-semibold rounded cursor-pointer bg-slate-800 text-slate-200 border border-slate-700"
                          >
                            {ESCORT_GEARBOX_OPTIONS.map((opt) => (
                              <option key={opt.id} value={opt.id} className="bg-slate-900 text-slate-100">
                                {opt.shortLabel}
                              </option>
                            ))}
                          </select>
                        )}
                        {onEscortPedalBoxChange && onEscortBrakeSystemChange && (
                          <>
                            <select
                              aria-label="Escort Pedal Box"
                              value={escortPedalBox ?? 'floor-bias'}
                              onChange={(e) =>
                                onEscortPedalBoxChange(e.target.value as EscortPedalBoxType)
                              }
                              className="px-2 py-1 text-[11px] font-semibold rounded cursor-pointer bg-slate-800 text-slate-200 border border-slate-700"
                            >
                              {ESCORT_PEDAL_BOX_OPTIONS.map((opt) => (
                                <option key={opt.id} value={opt.id} className="bg-slate-900 text-slate-100">
                                  {opt.shortLabel}
                                </option>
                              ))}
                            </select>
                            <select
                              aria-label="Escort Brake System"
                              value={escortBrakeSystem ?? 'twin-bias-cylinders'}
                              onChange={(e) =>
                                onEscortBrakeSystemChange(e.target.value as EscortBrakeSystemType)
                              }
                              className="px-2 py-1 text-[11px] font-semibold rounded cursor-pointer bg-slate-800 text-sky-200 border border-slate-700"
                            >
                              {ESCORT_BRAKE_SYSTEM_OPTIONS.map((opt) => (
                                <option key={opt.id} value={opt.id} className="bg-slate-900 text-slate-100">
                                  {opt.shortLabel}
                                </option>
                              ))}
                            </select>
                          </>
                        )}
                        {onEscortExhaustRouteChange &&
                          onEscortExhaustMufflerChange &&
                          onEscortPropshaftSpecChange && (
                            <>
                              <select
                                aria-label="Escort Exhaust Routing"
                                value={escortExhaustRoute ?? 'over-axle-lh'}
                                onChange={(e) =>
                                  onEscortExhaustRouteChange(e.target.value as EscortExhaustRouteType)
                                }
                                className="px-2 py-1 text-[11px] font-semibold rounded cursor-pointer bg-slate-800 text-amber-200 border border-slate-700"
                              >
                                {ESCORT_EXHAUST_ROUTE_OPTIONS.map((opt) => (
                                  <option key={opt.id} value={opt.id} className="bg-slate-900 text-slate-100">
                                    {opt.shortLabel}
                                  </option>
                                ))}
                              </select>
                              <select
                                aria-label="Escort Exhaust Silencer"
                                value={escortExhaustMuffler ?? 'resonator-plus-rear'}
                                onChange={(e) =>
                                  onEscortExhaustMufflerChange(e.target.value as EscortExhaustMufflerType)
                                }
                                className="px-2 py-1 text-[11px] font-semibold rounded cursor-pointer bg-slate-800 text-slate-200 border border-slate-700"
                              >
                                {ESCORT_EXHAUST_MUFFLER_OPTIONS.map((opt) => (
                                  <option key={opt.id} value={opt.id} className="bg-slate-900 text-slate-100">
                                    {opt.shortLabel}
                                  </option>
                                ))}
                              </select>
                              {onEscortExhaustFlexJointChange &&
                                (escortExhaustRoute ?? 'over-axle-lh') !== 'none' && (
                                  <select
                                    aria-label="Escort Exhaust Flex Joint"
                                    value={escortExhaustFlexJoint ?? 'none'}
                                    onChange={(e) =>
                                      onEscortExhaustFlexJointChange(
                                        e.target.value as EscortExhaustFlexJointType
                                      )
                                    }
                                    className="px-2 py-1 text-[11px] font-semibold rounded cursor-pointer bg-slate-800 text-cyan-200 border border-slate-700"
                                  >
                                    {ESCORT_EXHAUST_FLEX_JOINT_OPTIONS.map((opt) => (
                                      <option key={opt.id} value={opt.id} className="bg-slate-900 text-slate-100">
                                        {opt.shortLabel}
                                      </option>
                                    ))}
                                  </select>
                                )}
                              <select
                                aria-label="Escort Propshaft Spec"
                                value={escortPropshaftSpec ?? 'one-piece-hd-steel'}
                                onChange={(e) =>
                                  onEscortPropshaftSpecChange(e.target.value as EscortPropshaftSpecType)
                                }
                                className="px-2 py-1 text-[11px] font-semibold rounded cursor-pointer bg-slate-800 text-emerald-200 border border-slate-700"
                              >
                                {ESCORT_PROPSHAFT_SPEC_OPTIONS.map((opt) => (
                                  <option key={opt.id} value={opt.id} className="bg-slate-900 text-slate-100">
                                    {opt.shortLabel}
                                  </option>
                                ))}
                              </select>
                            </>
                          )}
                      </>
                    )}
                  </div>
                </div>
              )}

              {dockTab === 'inspect' && (
                <div className="flex flex-wrap items-center gap-2">
                  {/* 3D Tape Measure Controls */}
                  <button
                    type="button"
                    onClick={() => {
                      setMeasureMode((v) => {
                        if (v) setPendingMeasurePoint(null);
                        return !v;
                      });
                    }}
                    className={`flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-semibold rounded cursor-pointer whitespace-nowrap shrink-0 ${
                      measureMode
                        ? 'bg-sky-600 text-white'
                        : 'bg-slate-800 text-sky-300 hover:bg-slate-700 border border-slate-700'
                    }`}
                  >
                    <Ruler className="w-3.5 h-3.5" />
                    <span>{measureMode ? 'Measuring Active' : 'Start Tape Measure'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setSnapToNodes((v) => !v)}
                    title="Snap clicked points to nearest cage joint node within 38 mm"
                    className={`flex items-center gap-1 px-2 py-1 text-[11px] rounded cursor-pointer whitespace-nowrap shrink-0 border ${
                      snapToNodes
                        ? 'bg-slate-800 border-slate-700 text-emerald-300'
                        : 'border-slate-800 text-slate-400 hover:bg-slate-800'
                    }`}
                  >
                    <Magnet className="w-3.5 h-3.5" />
                    <span>{snapToNodes ? 'Snap Nodes: ON' : 'Snap Nodes: OFF'}</span>
                  </button>

                  {measurements.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setMeasurements([]);
                        setPendingMeasurePoint(null);
                      }}
                      className="flex items-center gap-1 px-2 py-1 text-[11px] text-slate-300 hover:text-red-300 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <Trash2 className="w-3 h-3" />
                      <span>Clear ({measurements.length})</span>
                    </button>
                  )}

                  {/* Clearance Audit */}
                  <button
                    type="button"
                    onClick={() => setShowClearanceDrawer((v) => !v)}
                    className={`flex items-center gap-1.5 px-2 py-1 text-[11px] rounded cursor-pointer whitespace-nowrap shrink-0 ${
                      showClearanceDrawer
                        ? 'bg-sky-600 text-white'
                        : clearanceReport.overallStatus === 'clear'
                          ? 'bg-slate-800 text-sky-300 hover:bg-slate-700 border border-slate-700'
                          : clearanceReport.overallStatus === 'tight'
                            ? 'bg-amber-950 text-amber-300 border border-amber-500/40'
                            : 'bg-red-950 text-red-300 border border-red-500/50'
                    }`}
                  >
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>Clearance</span>
                    <span className="font-mono text-[10px] opacity-90">
                      ({unit === 'in' ? `${clearanceReport.minClearanceIn}"` : `${clearanceReport.minClearanceMm} mm`})
                    </span>
                  </button>

                  {/* 3D Driver Ergonomics & Broomstick Toggle */}
                  {onToggleDriverErgo && cockpitErgoReport && (
                    <button
                      type="button"
                      onClick={onToggleDriverErgo}
                      title="Toggle 3D SAE J1100 occupant mannequin, helmet halo & FIA broomstick plane"
                      className={`flex items-center gap-1.5 px-2 py-1 text-[11px] rounded cursor-pointer whitespace-nowrap shrink-0 ${
                        showDriverErgo
                          ? cockpitErgoReport.overallStatus === 'clash'
                            ? 'bg-red-600 text-white'
                            : cockpitErgoReport.overallStatus === 'tight'
                              ? 'bg-amber-600 text-white'
                              : 'bg-emerald-600 text-white'
                          : 'bg-slate-800 text-slate-300 hover:bg-slate-700 border border-slate-700'
                      }`}
                    >
                      <User className="w-3.5 h-3.5" />
                      <span>Driver Ergo</span>
                      <span className="font-mono text-[10px] opacity-90">
                        {cockpitErgoReport.broomstickMarginMm !== null
                          ? `${cockpitErgoReport.broomstickMarginMm >= 0 ? '+' : ''}${cockpitErgoReport.broomstickMarginMm.toFixed(0)}mm`
                          : `${cockpitErgoReport.minClearanceMm.toFixed(0)}mm`}
                      </span>
                    </button>
                  )}

                  {/* Toggleable 3D Tubular Front-End Concept Overlay (Escort Mk2) */}
                  {selectedVehicleModel === 'escort-mk2' && !kitSpec && (
                    <button
                      type="button"
                      onClick={() => setShowTubularFront((v) => !v)}
                      title="Toggle 3D tubular front-end concept overlay (820 mm wide bay, MacPherson Sec 44-9 or Double Wishbone, UK IVA flags)"
                      className={`flex items-center gap-1.5 px-2 py-1 text-[11px] rounded cursor-pointer whitespace-nowrap shrink-0 border ${
                        showTubularFront
                          ? tubularTrackOnlyOverride
                            ? 'bg-red-700 text-white border-red-500'
                            : 'bg-emerald-600 text-white border-emerald-500'
                          : 'bg-slate-800 text-slate-300 hover:bg-slate-700 border-slate-700'
                      }`}
                    >
                      <Wrench className="w-3.5 h-3.5" />
                      <span>Tubular Front</span>
                    </button>
                  )}

                  <span className="ml-auto text-[10.5px] font-mono text-slate-500 whitespace-nowrap">
                    Keys: 1-5 Cam · M Measure · R Reset · H Dock
                  </span>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
