import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  Box,
  Camera,
  Download,
  FileCheck2,
  Grid,
  Pause,
  Play,
  RotateCcw,
  SlidersHorizontal,
  Wrench,
  X,
} from 'lucide-react';
import { PanelCadExportSection } from './PanelCadExportSection';
import {
  CageAssemblyInput,
  CageAssemblyResult,
  ComputedCageMember,
  EscortArchFlareType,
  EscortFrontBumperStyle,
  EscortFrontSpoilerStyle,
  EscortHeadlampStyle,
  EscortMk2InnerWingHoleSpec,
  EscortRearSpoilerFinish,
  EscortSpotlightConfig,
  SuspensionAnalysisInput,
  UnitSystem,
  VehicleWheelDesign,
} from '../types/engineering';
import {
  calculateVehicleClearance,
  ESCORT_FRONT_BUMPER_OPTIONS,
  getDefaultVehicleForTemplate,
  VEHICLE_WHEEL_DESIGN_OPTIONS,
  VEHICLE_WIREFRAME_OPTIONS,
  VehicleWireframeModel,
} from '../utils/vehicleWireframes';
import {
  computeRearTireGeometryMm,
  computeTireGeometryMm,
  getDefaultWheelTireForVehicle,
  getWheelTirePresetsForVehicle,
  RS200_LIVERY_OPTIONS,
  Rs200LiveryId,
  ShowroomWheelTireSpec,
} from '../utils/rs200SolidRenderer3d';
import {
  buildShowroomScene,
  ShowroomBodyMode,
  ShowroomCageFinish,
  ShowroomSceneAssets,
  ShowroomStudioPreset,
} from '../utils/solidShowroomBuilder';
import {
  ESCORT_ARCH_FLARE_OPTIONS,
  getEscortArchFlareMetrics,
} from '../utils/escortMk2SolidRenderer3d';
import {
  ESCORT_MK1_ARCH_FLARE_OPTIONS,
  getEscortMk1ArchFlareMetrics,
} from '../utils/escortMk1SolidRenderer3d';
import {
  auditDxfContent,
  buildCageCutListCsv,
  buildCageOrthographicDxf,
  buildUnifiedStudioPacketZip,
} from '../utils/dxfAuditAndPacket';
import {
  ESCORT_MK2_DATUM_TABLE,
  ESCORT_MK2_MAGNUM_PANELS,
  getEscortMk2JigCheckDiagonals,
  getEscortMk2StrutTowerGeometry,
} from '../data/escortMk2ChassisData';
import { exportEscortMk2JigCheckPDF } from '../utils/escortMk2JigPdf';
import { CarProfile } from '../utils/carProfileStorage';
import {
  calculateArchFillOffsets,
  calculateWheelArticulationAndClearance,
  createDefaultWheelArticulationState,
  WheelArticulationState,
  WheelClearanceSummary,
} from '../utils/wheelClearanceMath';

type CameraAngleId =
  | 'front-3q'
  | 'rear-3q'
  | 'side'
  | 'front'
  | 'rear'
  | 'top'
  | 'low'
  | 'under';

type ClipAxis = 'off' | 'x' | 'y' | 'z';

interface CameraPresetMeta {
  id: CameraAngleId;
  label: string;
  keyHint: string;
  dir: [number, number, number];
  distMul: number;
  targetOffsetY?: number;
}

const CAMERA_PRESETS: CameraPresetMeta[] = [
  { id: 'front-3q', label: 'Front 3/4', keyHint: '1', dir: [0.76, 0.24, 0.61], distMul: 2.32 },
  { id: 'rear-3q', label: 'Rear 3/4', keyHint: '2', dir: [-0.78, 0.2, 0.59], distMul: 2.28 },
  { id: 'side', label: 'Side', keyHint: '3', dir: [0.02, 0.08, 1.0], distMul: 2.52 },
  { id: 'front', label: 'Front', keyHint: '4', dir: [1.0, 0.14, 0.04], distMul: 2.18 },
  { id: 'rear', label: 'Rear', keyHint: '5', dir: [-1.0, 0.15, 0.02], distMul: 2.18 },
  { id: 'top', label: 'Top', keyHint: '6', dir: [0.08, 1.0, 0.16], distMul: 2.65 },
  {
    id: 'low',
    label: 'Low',
    keyHint: '7',
    dir: [0.82, 0.04, 0.57],
    distMul: 2.1,
    targetOffsetY: -120,
  },
  {
    id: 'under',
    label: 'Under',
    keyHint: '8',
    dir: [0.35, -0.78, 0.52],
    distMul: 1.95,
  },
];

const STUDIO_CONFIG: Record<
  ShowroomStudioPreset,
  {
    label: string;
    bg: number;
    floor: number;
    floorRoughness: number;
    floorMetalness: number;
    gridMajor: number;
    gridMinor: number;
    hemiSky: number;
    hemiGround: number;
    hemiIntensity: number;
    keyColor: number;
    keyIntensity: number;
    fillColor: number;
    fillIntensity: number;
    rimColor: number;
    rimIntensity: number;
    exposure: number;
    isLight: boolean;
  }
> = {
  'dark-cyclorama': {
    label: 'Dark',
    bg: 0x131b2b,
    floor: 0x192233,
    floorRoughness: 0.42,
    floorMetalness: 0.18,
    gridMajor: 0x334155,
    gridMinor: 0x1e293b,
    hemiSky: 0xdbeafe,
    hemiGround: 0x1e293b,
    hemiIntensity: 1.05,
    keyColor: 0xfff8ee,
    keyIntensity: 2.25,
    fillColor: 0xbfdbfe,
    fillIntensity: 0.72,
    rimColor: 0x93c5fd,
    rimIntensity: 1.15,
    exposure: 1.2,
    isLight: false,
  },
  'light-studio': {
    label: 'Light',
    bg: 0xdce2ec,
    floor: 0xcfd6e2,
    floorRoughness: 0.52,
    floorMetalness: 0.06,
    gridMajor: 0x94a3b8,
    gridMinor: 0xb6c0cf,
    hemiSky: 0xffffff,
    hemiGround: 0x94a3b8,
    hemiIntensity: 1.18,
    keyColor: 0xfffbf4,
    keyIntensity: 1.9,
    fillColor: 0xe2e8f0,
    fillIntensity: 0.85,
    rimColor: 0xffffff,
    rimIntensity: 0.85,
    exposure: 1.05,
    isLight: true,
  },
  'pit-bay': {
    label: 'Pit Bay',
    bg: 0x1c1e22,
    floor: 0x26292f,
    floorRoughness: 0.68,
    floorMetalness: 0.08,
    gridMajor: 0x52525b,
    gridMinor: 0x33373d,
    hemiSky: 0xfef3c7,
    hemiGround: 0x27272a,
    hemiIntensity: 0.92,
    keyColor: 0xffeed6,
    keyIntensity: 2.3,
    fillColor: 0xcbd5e1,
    fillIntensity: 0.65,
    rimColor: 0xfde68a,
    rimIntensity: 0.85,
    exposure: 1.18,
    isLight: false,
  },
};

function detectSoftwareWebGL(): boolean {
  try {
    const c = document.createElement('canvas');
    const gl = c.getContext('webgl2') || c.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    if (ext) {
      const r = String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || '');
      return /swiftshader|llvmpipe|software|mesa|basic render/i.test(r);
    }
    return false;
  } catch {
    return true;
  }
}

function triggerBlobDownload(data: Uint8Array | string, filename: string, mime: string) {
  const payload: BlobPart =
    typeof data === 'string'
      ? data
      : data.slice().buffer;
  const blob = new Blob([payload], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export interface SolidRenderWorkspaceProps {
  unit: UnitSystem;
  cageInput: CageAssemblyInput;
  cageResult: CageAssemblyResult;
  suspensionInput?: SuspensionAnalysisInput;
  carProfile?: CarProfile | null;
  onOpenCageWorkspace: () => void;
  onUpdateEscortArchFlare?: (flare: EscortArchFlareType) => void;
  onUpdateEscortWheelDesign?: (design: VehicleWheelDesign) => void;
  onUpdateEscortFrontBumpers?: (style: EscortFrontBumperStyle) => void;
  onUpdateEscortRearSpoilerFinish?: (finish: EscortRearSpoilerFinish) => void;
  onUpdateEscortHeadlampStyle?: (style: EscortHeadlampStyle) => void;
  onUpdateEscortMk2InnerWingHoleSpec?: (spec: EscortMk2InnerWingHoleSpec) => void;
  onUpdateEscortSpotlightConfig?: (config: EscortSpotlightConfig) => void;
  onUpdateEscortFrontSpoiler?: (spoiler: EscortFrontSpoilerStyle) => void;
  onUpdateEscortRearBumper?: (bumper: EscortFrontBumperStyle) => void;
}

export const SolidRenderWorkspace: React.FC<SolidRenderWorkspaceProps> = ({
  unit,
  cageInput,
  cageResult,
  suspensionInput,
  carProfile,
  onOpenCageWorkspace,
  onUpdateEscortArchFlare,
  onUpdateEscortWheelDesign,
  onUpdateEscortFrontBumpers,
  onUpdateEscortRearSpoilerFinish,
  onUpdateEscortHeadlampStyle,
  onUpdateEscortMk2InnerWingHoleSpec,
  onUpdateEscortSpotlightConfig,
  onUpdateEscortFrontSpoiler,
  onUpdateEscortRearBumper,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [vehicleModel, setVehicleModel] = useState<VehicleWireframeModel>(() =>
    getDefaultVehicleForTemplate(cageInput.templateId)
  );
  const [bodyMode, setBodyMode] = useState<ShowroomBodyMode>('solid');
  const [livery, setLivery] = useState<Rs200LiveryId>('rally-livery');
  const [cageFinish, setCageFinish] = useState<ShowroomCageFinish>('chromoly');
  const [studioPreset, setStudioPreset] = useState<ShowroomStudioPreset>('dark-cyclorama');
  const [activeAngle, setActiveAngle] = useState<CameraAngleId>('rear-3q');
  const [turntable, setTurntable] = useState(false);
  const [showGrid, setShowGrid] = useState(true);
  const [showHardware, setShowHardware] = useState(true);
  const [showStdTunnel, setShowStdTunnel] = useState(false);
  const [matchRearAxle, setMatchRearAxle] = useState(false);

  // Inspection & export controls (Priority 3 & 4)
  const [inspectOpen, setInspectOpen] = useState(false);
  const [sceneRevision, setSceneRevision] = useState(0);
  const [highlightClearance, setHighlightClearance] = useState(false);
  const [explodePct, setExplodePct] = useState(0);
  const [clipAxis, setClipAxis] = useState<ClipAxis>('off');
  const [clipOffset, setClipOffset] = useState(0);
  const [selectedMemberId, setSelectedMemberId] = useState<string | null>(null);
  const [packetNotice, setPacketNotice] = useState<string | null>(null);
  const [wheelTire, setWheelTire] = useState<ShowroomWheelTireSpec>(() =>
    getDefaultWheelTireForVehicle(getDefaultVehicleForTemplate(cageInput.templateId))
  );
  const [showChassisDatum, setShowChassisDatum] = useState(false);
  const [datumSubTab, setDatumSubTab] = useState<'dims' | 'diags' | 'panels'>('dims');
  const [archFlare, setArchFlare] = useState<EscortArchFlareType>(
    () => cageInput.escortArchFlare ?? 'tarmac-1700'
  );
  const [wheelDesign, setWheelDesign] = useState<VehicleWheelDesign>(
    () => cageInput.escortWheelDesign ?? 'minilite'
  );
  const [frontQuarterBumpers, setFrontQuarterBumpers] = useState<EscortFrontBumperStyle>(
    () => cageInput.escortFrontBumpers ?? 'satin-black'
  );
  const [rearSpoilerFinish, setRearSpoilerFinish] = useState<EscortRearSpoilerFinish>(
    () => cageInput.escortRearSpoilerFinish ?? 'matte-black-rubber'
  );
  const [headlampStyle, setHeadlampStyle] = useState<EscortHeadlampStyle>(
    () => cageInput.escortHeadlampStyle ?? 'round'
  );
  const [mk2InnerWingHoleSpec, setMk2InnerWingHoleSpec] = useState<EscortMk2InnerWingHoleSpec>(
    () => cageInput.escortMk2InnerWingHoleSpec ?? 'large-pre77'
  );
  const [spotlightConfig, setSpotlightConfig] = useState<EscortSpotlightConfig>(
    () => cageInput.escortSpotlightConfig ?? 'quad'
  );
  const [frontSpoiler, setFrontSpoiler] = useState<EscortFrontSpoilerStyle>(
    () => cageInput.escortFrontSpoiler ?? 'gr4-airdam'
  );
  const [rearBumper, setRearBumper] = useState<EscortFrontBumperStyle>(
    () => cageInput.escortRearBumper ?? 'satin-black'
  );
  // Live Suspension-to-3D Articulation & Wheel Clearance state
  const [articulation, setArticulation] = useState<WheelArticulationState>(
    createDefaultWheelArticulationState
  );
  const [splitAxleTravel, setSplitAxleTravel] = useState(false);
  useEffect(() => {
    if (cageInput.escortArchFlare) {
      setArchFlare(cageInput.escortArchFlare);
    }
  }, [cageInput.escortArchFlare]);
  useEffect(() => {
    if (cageInput.escortWheelDesign) {
      setWheelDesign(cageInput.escortWheelDesign);
    }
  }, [cageInput.escortWheelDesign]);
  useEffect(() => {
    if (cageInput.escortFrontBumpers) {
      setFrontQuarterBumpers(cageInput.escortFrontBumpers);
    }
  }, [cageInput.escortFrontBumpers]);
  useEffect(() => {
    if (cageInput.escortRearSpoilerFinish) {
      setRearSpoilerFinish(cageInput.escortRearSpoilerFinish);
    }
  }, [cageInput.escortRearSpoilerFinish]);
  useEffect(() => {
    if (cageInput.escortHeadlampStyle) {
      setHeadlampStyle(cageInput.escortHeadlampStyle);
    }
  }, [cageInput.escortHeadlampStyle]);
  useEffect(() => {
    if (cageInput.escortMk2InnerWingHoleSpec) {
      setMk2InnerWingHoleSpec(cageInput.escortMk2InnerWingHoleSpec);
    }
  }, [cageInput.escortMk2InnerWingHoleSpec]);
  useEffect(() => {
    if (cageInput.escortSpotlightConfig) {
      setSpotlightConfig(cageInput.escortSpotlightConfig);
    }
  }, [cageInput.escortSpotlightConfig]);
  useEffect(() => {
    if (cageInput.escortFrontSpoiler) {
      setFrontSpoiler(cageInput.escortFrontSpoiler);
    }
  }, [cageInput.escortFrontSpoiler]);
  useEffect(() => {
    if (cageInput.escortRearBumper) {
      setRearBumper(cageInput.escortRearBumper);
    }
  }, [cageInput.escortRearBumper]);
  const [autoFillArchOffset, setAutoFillArchOffset] = useState(true);
  const handleArchFlareChange = (next: EscortArchFlareType) => {
    setArchFlare(next);
    onUpdateEscortArchFlare?.(next);
    if (autoFillArchOffset) {
      setWheelTire((prev) => {
        const fill = calculateArchFillOffsets(vehicleModel, next, prev, 10);
        const staggered =
          prev.rearRimDiaIn !== undefined ||
          prev.rearTireWidthMm !== undefined ||
          prev.rearAspectRatioPct !== undefined ||
          prev.rearOffsetDeltaMm !== undefined ||
          fill.idealFrontOffsetDeltaMm !== fill.idealRearOffsetDeltaMm;
        return staggered
          ? {
              ...prev,
              offsetDeltaMm: fill.idealFrontOffsetDeltaMm,
              rearRimDiaIn: prev.rearRimDiaIn ?? prev.rimDiaIn,
              rearTireWidthMm: prev.rearTireWidthMm ?? prev.tireWidthMm,
              rearAspectRatioPct: prev.rearAspectRatioPct ?? prev.aspectRatioPct,
              rearOffsetDeltaMm: fill.idealRearOffsetDeltaMm,
            }
          : {
              ...prev,
              offsetDeltaMm: fill.idealFrontOffsetDeltaMm,
            };
      });
    }
  };
  const handleWheelDesignChange = (next: VehicleWheelDesign) => {
    setWheelDesign(next);
    onUpdateEscortWheelDesign?.(next);
  };
  const handleFrontQuarterBumpersChange = (next: EscortFrontBumperStyle) => {
    setFrontQuarterBumpers(next);
    onUpdateEscortFrontBumpers?.(next);
  };
  const handleRearSpoilerFinishChange = (next: EscortRearSpoilerFinish) => {
    setRearSpoilerFinish(next);
    onUpdateEscortRearSpoilerFinish?.(next);
  };
  const handleHeadlampStyleChange = (next: EscortHeadlampStyle) => {
    setHeadlampStyle(next);
    onUpdateEscortHeadlampStyle?.(next);
  };
  const handleMk2InnerWingHoleSpecChange = (next: EscortMk2InnerWingHoleSpec) => {
    setMk2InnerWingHoleSpec(next);
    onUpdateEscortMk2InnerWingHoleSpec?.(next);
  };
  const handleSpotlightConfigChange = (next: EscortSpotlightConfig) => {
    setSpotlightConfig(next);
    onUpdateEscortSpotlightConfig?.(next);
  };
  const handleFrontSpoilerChange = (next: EscortFrontSpoilerStyle) => {
    setFrontSpoiler(next);
    onUpdateEscortFrontSpoiler?.(next);
  };
  const handleRearBumperChange = (next: EscortFrontBumperStyle) => {
    setRearBumper(next);
    onUpdateEscortRearBumper?.(next);
  };
  const isEscortVehicle = vehicleModel === 'escort-mk2' || vehicleModel === 'escort-mk1';
  const activeArchOptions =
    vehicleModel === 'escort-mk1' ? ESCORT_MK1_ARCH_FLARE_OPTIONS : ESCORT_ARCH_FLARE_OPTIONS;
  const activeArchSpec = useMemo(
    () =>
      vehicleModel === 'escort-mk1'
        ? getEscortMk1ArchFlareMetrics(archFlare)
        : getEscortArchFlareMetrics(archFlare),
    [archFlare, vehicleModel]
  );
  const strutGeo = useMemo(() => getEscortMk2StrutTowerGeometry(), []);
  const jigDiagonals = useMemo(() => getEscortMk2JigCheckDiagonals(), []);
  const activeCageStrutSpanMm = useMemo(() => {
    const stl = cageInput.nodes.find((n) => n.id === 'STL');
    const str = cageInput.nodes.find((n) => n.id === 'STR');
    if (!stl || !str) return null;
    const scale = unit === 'in' ? 25.4 : 1;
    return Math.abs(stl.y - str.y) * scale;
  }, [cageInput.nodes, unit]);

  const [contextLost, setContextLost] = useState(false);
  const [webglFailed, setWebglFailed] = useState(false);

  useEffect(() => {
    setVehicleModel(getDefaultVehicleForTemplate(cageInput.templateId));
  }, [cageInput.templateId]);

  useEffect(() => {
    setWheelTire(getDefaultWheelTireForVehicle(vehicleModel));
  }, [vehicleModel]);

  const wheelTirePresets = useMemo(
    () => getWheelTirePresetsForVehicle(vehicleModel),
    [vehicleModel]
  );
  const defaultTireGeo = useMemo(
    () => computeTireGeometryMm(getDefaultWheelTireForVehicle(vehicleModel)),
    [vehicleModel]
  );
  const activeTireGeo = useMemo(
    () => computeTireGeometryMm(wheelTire),
    [wheelTire]
  );
  const activeRearTireGeo = useMemo(
    () => computeRearTireGeometryMm(wheelTire),
    [wheelTire]
  );
  const isStaggeredWheels =
    wheelTire.rearRimDiaIn !== undefined ||
    wheelTire.rearTireWidthMm !== undefined ||
    wheelTire.rearAspectRatioPct !== undefined ||
    wheelTire.rearOffsetDeltaMm !== undefined;
  const archFillInfo = useMemo(
    () => calculateArchFillOffsets(vehicleModel, archFlare, wheelTire, 10),
    [vehicleModel, archFlare, wheelTire]
  );
  const applyArchFillOffsets = () => {
    setWheelTire((prev) => {
      const fill = calculateArchFillOffsets(vehicleModel, archFlare, prev, 10);
      const needsRearOffset =
        prev.rearRimDiaIn !== undefined ||
        prev.rearTireWidthMm !== undefined ||
        prev.rearAspectRatioPct !== undefined ||
        prev.rearOffsetDeltaMm !== undefined ||
        fill.idealFrontOffsetDeltaMm !== fill.idealRearOffsetDeltaMm;
      return needsRearOffset
        ? {
            ...prev,
            offsetDeltaMm: fill.idealFrontOffsetDeltaMm,
            rearRimDiaIn: prev.rearRimDiaIn ?? prev.rimDiaIn,
            rearTireWidthMm: prev.rearTireWidthMm ?? prev.tireWidthMm,
            rearAspectRatioPct: prev.rearAspectRatioPct ?? prev.aspectRatioPct,
            rearOffsetDeltaMm: fill.idealRearOffsetDeltaMm,
          }
        : {
            ...prev,
            offsetDeltaMm: fill.idealFrontOffsetDeltaMm,
          };
    });
  };
  const matchedWheelPresetId = useMemo(() => {
    const found = wheelTirePresets.find(
      (preset) =>
        wheelTire.rimDiaIn === preset.spec.rimDiaIn &&
        wheelTire.tireWidthMm === preset.spec.tireWidthMm &&
        wheelTire.aspectRatioPct === preset.spec.aspectRatioPct &&
        (wheelTire.offsetDeltaMm ?? 0) === (preset.spec.offsetDeltaMm ?? 0) &&
        (wheelTire.rearRimDiaIn ?? wheelTire.rimDiaIn) ===
          (preset.spec.rearRimDiaIn ?? preset.spec.rimDiaIn) &&
        (wheelTire.rearTireWidthMm ?? wheelTire.tireWidthMm) ===
          (preset.spec.rearTireWidthMm ?? preset.spec.tireWidthMm) &&
        (wheelTire.rearAspectRatioPct ?? wheelTire.aspectRatioPct) ===
          (preset.spec.rearAspectRatioPct ?? preset.spec.aspectRatioPct) &&
        (wheelTire.rearOffsetDeltaMm ?? wheelTire.offsetDeltaMm ?? 0) ===
          (preset.spec.rearOffsetDeltaMm ?? preset.spec.offsetDeltaMm ?? 0)
    );
    return found ? found.id : '__custom__';
  }, [wheelTire, wheelTirePresets]);
  const rideDeltaMm = activeTireGeo.tireRadiusMm - defaultTireGeo.tireRadiusMm;
  const hasSolidWheelModel =
    vehicleModel === 'escort-mk2' ||
    vehicleModel === 'escort-mk1' ||
    vehicleModel === 'rs200-groupb';

  const maxBumpMm = Math.max(30, Math.min(130, Math.round(suspensionInput?.bumpTravelMm ?? 65)));
  const maxDroopMm = Math.max(30, Math.min(130, Math.round(suspensionInput?.droopTravelMm ?? 65)));

  const wheelClearance = useMemo(
    () =>
      calculateWheelArticulationAndClearance({
        vehicleModel,
        archFlare,
        wheelTire,
        articulation,
        suspensionInput,
        carProfile,
      }),
    [vehicleModel, archFlare, wheelTire, articulation, suspensionInput, carProfile]
  );

  const isArticulationActive =
    Math.abs(articulation.frontTravelMm) > 0.01 ||
    Math.abs(articulation.rearTravelMm) > 0.01 ||
    Math.abs(articulation.steeringAngleDeg) > 0.01 ||
    Math.abs(articulation.staticCamberDeg) > 0.01 ||
    Math.abs(articulation.rideHeightDeltaMm) > 0.01 ||
    articulation.syncCarProfileTrack;

  const activeVehicleMeta = useMemo(
    () =>
      VEHICLE_WIREFRAME_OPTIONS.find((v) => v.id === vehicleModel) ??
      VEHICLE_WIREFRAME_OPTIONS[0],
    [vehicleModel]
  );

  const unitScale = unit === 'in' ? 25.4 : 1;

  // Live exact clearance calculation between active car profile & cage assembly
  const clearanceReport = useMemo(
    () =>
      calculateVehicleClearance(
        vehicleModel,
        cageInput.dimensions,
        cageResult.members,
        unitScale,
        unit
      ),
    [vehicleModel, cageInput.dimensions, cageResult.members, unitScale, unit]
  );

  // Map target tube tokens in clearanceReport back to cage member codes for 3D highlighting
  const clearanceStatusByCode = useMemo(() => {
    const map: Record<string, 'clear' | 'tight' | 'interference'> = {};
    const rank = { clear: 0, tight: 1, interference: 2 };
    for (const z of clearanceReport.zones) {
      for (const m of cageResult.members) {
        const codeUpper = m.spec.code.toUpperCase();
        if (
          z.targetTube.toUpperCase().includes(codeUpper) ||
          z.zone.toUpperCase().includes(codeUpper)
        ) {
          const prev = map[codeUpper];
          if (!prev || rank[z.status] > rank[prev]) {
            map[codeUpper] = z.status;
          }
        }
      }
    }
    return map;
  }, [clearanceReport, cageResult.members]);

  // Live DXF audit summary (instant quality readout inside Inspect panel)
  const liveDxfAudit = useMemo(() => {
    const dxf = buildCageOrthographicDxf(
      cageResult,
      unit,
      cageInput.projectName || 'Cage Assembly',
      activeVehicleMeta.name
    );
    return auditDxfContent(dxf, unit);
  }, [cageResult, unit, cageInput.projectName, activeVehicleMeta.name]);

  const selectedMember: ComputedCageMember | null = useMemo(
    () =>
      selectedMemberId
        ? cageResult.members.find((m) => m.spec.id === selectedMemberId) ?? null
        : null,
    [selectedMemberId, cageResult.members]
  );

  const specLine = useMemo(() => {
    const isRs200 = vehicleModel === 'rs200-groupb';
    const isEscortMk2 = vehicleModel === 'escort-mk2';
    const isEscortMk1 = vehicleModel === 'escort-mk1';
    if (isEscortMk2 || isEscortMk1) {
      const widthLabel =
        activeArchSpec.frontOverallWidthMm === activeArchSpec.rearOverallWidthMm
          ? `${activeArchSpec.frontOverallWidthMm.toLocaleString()}`
          : `${activeArchSpec.frontOverallWidthMm}F/${activeArchSpec.rearOverallWidthMm}R`;
      const curbHeightLabel = isEscortMk1 ? '1,361' : '1,384';
      return `3,978 × ${widthLabel} × ${curbHeightLabel} mm · WB 2,400 mm · ${activeArchSpec.shortLabel} · ${cageResult.members.length} tubes`;
    }
    const wbMm = isRs200
      ? 2530
      : Math.round((cageInput.dimensions.cabinLength + 1150) * unitScale);
    const widthMm = isRs200
      ? 1763
      : Math.round(cageInput.dimensions.width * unitScale);
    const heightMm = isRs200
      ? 1321
      : Math.round((cageInput.dimensions.height + 150) * unitScale);
    return isRs200
      ? `3,998 × 1,763 × 1,321 mm · WB 2,530 mm · Track 1,502 / 1,497 mm · ${cageResult.members.length} tubes`
      : `${widthMm} W × ${heightMm} H mm · Span ${wbMm} mm · ${cageResult.members.length} tubes`;
  }, [activeArchSpec, cageInput.dimensions, cageResult.members.length, unitScale, vehicleModel]);

  const apiRef = useRef<{
    rebuild: (opts: {
      vehicleModel: VehicleWireframeModel;
      bodyMode: ShowroomBodyMode;
      livery: Rs200LiveryId;
      cageFinish: ShowroomCageFinish;
      cageInput: CageAssemblyInput;
      cageResult: CageAssemblyResult;
      unit: UnitSystem;
      highlightClearance: boolean;
      clearanceStatusByCode: Record<string, 'clear' | 'tight' | 'interference'>;
      selectedMemberId: string | null;
      explodePct: number;
      clipAxis: ClipAxis;
      clipOffset: number;
      wheelTire: ShowroomWheelTireSpec;
      showChassisDatum: boolean;
      escortArchFlare: EscortArchFlareType;
      wheelDesign: VehicleWheelDesign;
      frontQuarterBumpers: EscortFrontBumperStyle;
      rearSpoilerFinish: EscortRearSpoilerFinish;
      headlampStyle: EscortHeadlampStyle;
      mk2InnerWingHoleSpec: EscortMk2InnerWingHoleSpec;
      spotlightConfig: EscortSpotlightConfig;
      frontSpoiler: EscortFrontSpoilerStyle;
      rearBumper: EscortFrontBumperStyle;
      showHardware: boolean;
      showStdTunnel: boolean;
      matchRearAxleToWheels: boolean;
    }) => void;
    applyStudio: (preset: ShowroomStudioPreset, gridVis: boolean) => void;
    applyExplode: (pct: number) => void;
    applyClip: (axis: ClipAxis, offsetMm: number) => void;
    applyWheelArticulation: (summary: WheelClearanceSummary | null) => void;
    setAngle: (id: CameraAngleId, immediate?: boolean) => void;
    setTurntable: (enabled: boolean) => void;
    snapshot: () => void;
    getSceneRoot: () => THREE.Group | null;
    getRideHeightMm: () => number;
  } | null>(null);

  const onSelectMemberRef = useRef(setSelectedMemberId);
  onSelectMemberRef.current = setSelectedMemberId;
  const onSceneRebuiltRef = useRef(() => setSceneRevision((r) => r + 1));
  const wheelClearanceRef = useRef<WheelClearanceSummary | null>(null);
  wheelClearanceRef.current = isArticulationActive ? wheelClearance : null;

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
        preserveDrawingBuffer: true,
      });
    } catch {
      setWebglFailed(true);
      return;
    }

    const width = Math.max(320, container.clientWidth);
    const height = Math.max(320, container.clientHeight);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = STUDIO_CONFIG['dark-cyclorama'].exposure;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.localClippingEnabled = true;

    const canvas = renderer.domElement;
    canvas.style.display = 'block';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    container.appendChild(canvas);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const onContextRestored = () => setContextLost(false);
    canvas.addEventListener('webglcontextlost', onContextLost);
    canvas.addEventListener('webglcontextrestored', onContextRestored);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(STUDIO_CONFIG['dark-cyclorama'].bg);
    scene.fog = new THREE.FogExp2(STUDIO_CONFIG['dark-cyclorama'].bg, 0.000085);

    const camera = new THREE.PerspectiveCamera(36, width / height, 20, 35000);
    camera.position.set(-3400, 1280, 2650);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmrem.dispose();

    const hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x1e293b, 1.05);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff8ee, 2.25);
    keyLight.position.set(2800, 3900, 2400);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(2048, 2048);
    keyLight.shadow.camera.near = 400;
    keyLight.shadow.camera.far = 11000;
    const d = 2800;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    keyLight.shadow.bias = -0.0004;
    keyLight.shadow.normalBias = 0.03;
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0xbfdbfe, 0.72);
    fillLight.position.set(-2200, 1700, 3000);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(0x93c5fd, 1.15);
    rimLight.position.set(-3200, 1900, -2600);
    scene.add(rimLight);

    const underLight = new THREE.DirectionalLight(0xe2e8f0, 0.85);
    underLight.position.set(1100, -2600, 900);
    scene.add(underLight);

    const floorGeo = new THREE.CircleGeometry(18000, 64);
    floorGeo.rotateX(-Math.PI / 2);
    const floorMat = new THREE.MeshStandardMaterial({
      color: STUDIO_CONFIG['dark-cyclorama'].floor,
      roughness: STUDIO_CONFIG['dark-cyclorama'].floorRoughness,
      metalness: STUDIO_CONFIG['dark-cyclorama'].floorMetalness,
    });
    const floorMesh = new THREE.Mesh(floorGeo, floorMat);
    floorMesh.position.y = -2;
    floorMesh.receiveShadow = !isSoftwareGl;
    scene.add(floorMesh);

    let gridHelper = new THREE.GridHelper(
      8000,
      32,
      STUDIO_CONFIG['dark-cyclorama'].gridMajor,
      STUDIO_CONFIG['dark-cyclorama'].gridMinor
    );
    gridHelper.position.y = 0.5;
    scene.add(gridHelper);

    const ringGeo = new THREE.RingGeometry(2460, 2500, 96);
    ringGeo.rotateX(-Math.PI / 2);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x3b82f6,
      transparent: true,
      opacity: 0.24,
      side: THREE.DoubleSide,
    });
    const plinthRing = new THREE.Mesh(ringGeo, ringMat);
    plinthRing.position.set(200, 0.8, 0);
    scene.add(plinthRing);

    const controls = new OrbitControls(camera, canvas);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.rotateSpeed = 0.85;
    controls.zoomSpeed = 1.05;
    controls.panSpeed = 0.7;
    controls.minDistance = 1200;
    controls.maxDistance = 11500;
    controls.maxPolarAngle = Math.PI * 0.96;
    controls.autoRotateSpeed = 0.85;
    controls.target.set(200, 580, 0);
    controls.update();

    let currentAssets: ShowroomSceneAssets | null = null;
    let modelCenter = new THREE.Vector3(200, 580, 0);
    let modelRadius = 2150;
    let camAnimating = false;
    const camGoalPos = new THREE.Vector3();
    const camGoalTarget = new THREE.Vector3();

    const stopAnimOnUser = () => {
      camAnimating = false;
    };
    controls.addEventListener('start', stopAnimOnUser);

    // Click-to-inspect tube raycaster (distinguishes click vs orbit drag)
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    let downX = 0;
    let downY = 0;
    const onPointerDown = (e: PointerEvent) => {
      downX = e.clientX;
      downY = e.clientY;
    };
    const onPointerUp = (e: PointerEvent) => {
      if (Math.hypot(e.clientX - downX, e.clientY - downY) > 5) return;
      if (!currentAssets || currentAssets.clickableMeshes.length === 0) return;
      const rect = canvas.getBoundingClientRect();
      pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(currentAssets.clickableMeshes, false);
      if (hits.length > 0 && hits[0].object.userData.memberId) {
        onSelectMemberRef.current(String(hits[0].object.userData.memberId));
      } else {
        onSelectMemberRef.current(null);
      }
    };
    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointerup', onPointerUp);

    const makeClipPlane = (axis: ClipAxis, offsetMm: number): THREE.Plane | null => {
      if (axis === 'off') return null;
      if (axis === 'x') return new THREE.Plane(new THREE.Vector3(-1, 0, 0), offsetMm);
      if (axis === 'y') return new THREE.Plane(new THREE.Vector3(0, 0, -1), offsetMm);
      return new THREE.Plane(new THREE.Vector3(0, -1, 0), offsetMm);
    };

    const setAngle = (id: CameraAngleId, immediate = false) => {
      const preset = CAMERA_PRESETS.find((p) => p.id === id) ?? CAMERA_PRESETS[0];
      const dir = new THREE.Vector3(preset.dir[0], preset.dir[1], preset.dir[2]).normalize();
      const dist = modelRadius * preset.distMul;
      camGoalTarget.copy(modelCenter);
      if (preset.targetOffsetY) {
        camGoalTarget.y = Math.max(220, camGoalTarget.y + preset.targetOffsetY);
      }
      camGoalPos.copy(camGoalTarget).addScaledVector(dir, dist);
      if (preset.dir[1] >= 0 && camGoalPos.y < 180) camGoalPos.y = 180;

      if (immediate) {
        camera.position.copy(camGoalPos);
        controls.target.copy(camGoalTarget);
        controls.update();
        camAnimating = false;
      } else {
        camAnimating = true;
      }
    };

    const rebuild = (opts: {
      vehicleModel: VehicleWireframeModel;
      bodyMode: ShowroomBodyMode;
      livery: Rs200LiveryId;
      cageFinish: ShowroomCageFinish;
      cageInput: CageAssemblyInput;
      cageResult: CageAssemblyResult;
      unit: UnitSystem;
      highlightClearance: boolean;
      clearanceStatusByCode: Record<string, 'clear' | 'tight' | 'interference'>;
      selectedMemberId: string | null;
      explodePct: number;
      clipAxis: ClipAxis;
      clipOffset: number;
      wheelTire: ShowroomWheelTireSpec;
      showChassisDatum: boolean;
      escortArchFlare: EscortArchFlareType;
      wheelDesign: VehicleWheelDesign;
      frontQuarterBumpers: EscortFrontBumperStyle;
      rearSpoilerFinish: EscortRearSpoilerFinish;
      headlampStyle: EscortHeadlampStyle;
      mk2InnerWingHoleSpec: EscortMk2InnerWingHoleSpec;
      spotlightConfig: EscortSpotlightConfig;
      frontSpoiler: EscortFrontSpoilerStyle;
      rearBumper: EscortFrontBumperStyle;
      showHardware: boolean;
      showStdTunnel: boolean;
      matchRearAxleToWheels: boolean;
    }) => {
      const isFirst = currentAssets === null;
      if (currentAssets) {
        scene.remove(currentAssets.root);
        currentAssets.dispose();
        currentAssets = null;
      }
      const next = buildShowroomScene({
        vehicleModel: opts.vehicleModel,
        dims: opts.cageInput.dimensions,
        unit: opts.unit,
        templateId: opts.cageInput.templateId,
        cageResult: opts.cageResult,
        cageNodes: opts.cageInput.nodes,
        bodyMode: opts.bodyMode,
        livery: opts.livery,
        cageFinish: opts.cageFinish,
        showFloorShadow: true,
        isSoftwareGl,
        maxAnisotropy: renderer.capabilities.getMaxAnisotropy(),
        highlightClearance: opts.highlightClearance,
        clearanceStatusByCode: opts.clearanceStatusByCode,
        selectedMemberId: opts.selectedMemberId,
        wheelTire: opts.wheelTire,
        showChassisDatum: opts.showChassisDatum,
        escortArchFlare: opts.escortArchFlare,
        wheelDesign: opts.wheelDesign,
        frontQuarterBumpers: opts.frontQuarterBumpers,
        rearSpoilerFinish: opts.rearSpoilerFinish,
        headlampStyle: opts.headlampStyle,
        mk2InnerWingHoleSpec: opts.mk2InnerWingHoleSpec,
        spotlightConfig: opts.spotlightConfig,
        frontSpoiler: opts.frontSpoiler,
        rearBumper: opts.rearBumper,
        doorBarMount: opts.cageInput.doorBarMount,
        doorBarsInstalled: opts.cageInput.doorBarsInstalled,
        showHardware: opts.showHardware,
        showStdTunnel: opts.showStdTunnel,
        matchRearAxleToWheels: opts.matchRearAxleToWheels,
        escortRearSpring: opts.cageInput.escortRearSpring,
        escortRearTurret: opts.cageInput.escortRearTurret,
        escortIrsSpec: opts.cageInput.escortIrsSpec,
        escortFrontLocate: opts.cageInput.escortFrontLocate,
        escortEnginePreset: opts.cageInput.escortEnginePreset,
        escortGearboxOption: opts.cageInput.escortGearboxOption,
        escortPedalBox: opts.cageInput.escortPedalBox,
        escortBrakeSystem: opts.cageInput.escortBrakeSystem,
        escortExhaustRoute: opts.cageInput.escortExhaustRoute,
        escortExhaustMuffler: opts.cageInput.escortExhaustMuffler,
        escortExhaustPlacement: opts.cageInput.escortExhaustPlacement,
        escortExhaustFlexJoint: opts.cageInput.escortExhaustFlexJoint,
        escortPropshaftSpec: opts.cageInput.escortPropshaftSpec,
        escortDrivelineAngle: opts.cageInput.escortDrivelineAngle,
      });
      next.applyExplode(opts.explodePct);
      next.setClippingPlane(makeClipPlane(opts.clipAxis, opts.clipOffset));
      next.applyWheelArticulation(wheelClearanceRef.current);
      scene.add(next.root);
      currentAssets = next;
      modelCenter.copy(next.center);
      modelRadius = next.radius;
      plinthRing.position.set(next.center.x, 0.8, next.center.z);
      if (isFirst) setAngle('rear-3q', true);
      onSceneRebuiltRef.current();
    };

    const applyStudio = (preset: ShowroomStudioPreset, gridVis: boolean) => {
      const cfg = STUDIO_CONFIG[preset];
      (scene.background as THREE.Color).setHex(cfg.bg);
      if (scene.fog instanceof THREE.FogExp2) scene.fog.color.setHex(cfg.bg);
      floorMat.color.setHex(cfg.floor);
      floorMat.roughness = cfg.floorRoughness;
      floorMat.metalness = cfg.floorMetalness;
      hemiLight.color.setHex(cfg.hemiSky);
      hemiLight.groundColor.setHex(cfg.hemiGround);
      hemiLight.intensity = cfg.hemiIntensity;
      keyLight.color.setHex(cfg.keyColor);
      keyLight.intensity = cfg.keyIntensity;
      fillLight.color.setHex(cfg.fillColor);
      fillLight.intensity = cfg.fillIntensity;
      rimLight.color.setHex(cfg.rimColor);
      rimLight.intensity = cfg.rimIntensity;
      renderer.toneMappingExposure = cfg.exposure;
      ringMat.color.setHex(cfg.isLight ? 0x1e3a8a : 0x3b82f6);
      ringMat.opacity = cfg.isLight ? 0.18 : 0.24;

      scene.remove(gridHelper);
      gridHelper.geometry.dispose();
      (gridHelper.material as THREE.Material).dispose();
      gridHelper = new THREE.GridHelper(8000, 32, cfg.gridMajor, cfg.gridMinor);
      gridHelper.position.y = 0.5;
      gridHelper.visible = gridVis;
      scene.add(gridHelper);
    };

    const snapshot = () => {
      renderer.render(scene, camera);
      const dataUrl = canvas.toDataURL('image/jpeg', 0.92);
      const a = document.createElement('a');
      a.href = dataUrl;
      a.download = `${vehicleModel}-solid-render.jpg`;
      a.click();
    };

    apiRef.current = {
      rebuild,
      applyStudio,
      applyExplode: (pct: number) => currentAssets?.applyExplode(pct),
      applyClip: (axis: ClipAxis, offsetMm: number) =>
        currentAssets?.setClippingPlane(makeClipPlane(axis, offsetMm)),
      applyWheelArticulation: (summary: WheelClearanceSummary | null) =>
        currentAssets?.applyWheelArticulation(summary),
      setAngle,
      setTurntable: (enabled: boolean) => {
        controls.autoRotate = enabled;
      },
      snapshot,
      getSceneRoot: () => currentAssets?.root ?? null,
      getRideHeightMm: () => currentAssets?.rideHeightMm ?? 0,
    };

    rebuild({
      vehicleModel,
      bodyMode,
      livery,
      cageFinish,
      cageInput,
      cageResult,
      unit,
      highlightClearance,
      clearanceStatusByCode,
      selectedMemberId,
      explodePct,
      clipAxis,
      clipOffset,
      wheelTire,
      showChassisDatum,
      escortArchFlare: archFlare,
      wheelDesign,
      frontQuarterBumpers,
      rearSpoilerFinish,
      headlampStyle,
      mk2InnerWingHoleSpec,
      spotlightConfig,
      frontSpoiler,
      rearBumper,
      showHardware,
      showStdTunnel,
      matchRearAxleToWheels: matchRearAxle,
    });
    applyStudio(studioPreset, showGrid);

    const ro = new ResizeObserver(() => {
      const w = Math.max(320, container.clientWidth);
      const h = Math.max(320, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    ro.observe(container);

    let rafId = 0;
    let lastT = performance.now();
    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const now = performance.now();
      const dt = Math.min(0.05, (now - lastT) / 1000);
      lastT = now;

      if (camAnimating) {
        const k = 1 - Math.exp(-7.5 * dt);
        camera.position.lerp(camGoalPos, k);
        controls.target.lerp(camGoalTarget, k);
        if (
          camera.position.distanceTo(camGoalPos) < 8 &&
          controls.target.distanceTo(camGoalTarget) < 8
        ) {
          camera.position.copy(camGoalPos);
          controls.target.copy(camGoalTarget);
          camAnimating = false;
        }
      }

      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      controls.removeEventListener('start', stopAnimOnUser);
      controls.dispose();
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointerup', onPointerUp);
      canvas.removeEventListener('webglcontextlost', onContextLost);
      canvas.removeEventListener('webglcontextrestored', onContextRestored);
      if (currentAssets) currentAssets.dispose();
      floorGeo.dispose();
      floorMat.dispose();
      gridHelper.geometry.dispose();
      (gridHelper.material as THREE.Material).dispose();
      ringGeo.dispose();
      ringMat.dispose();
      envTex.dispose();
      renderer.dispose();
      if (canvas.parentNode === container) container.removeChild(canvas);
      apiRef.current = null;
    };
    // Mount once; updates stream via dedicated effects below
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    apiRef.current?.rebuild({
      vehicleModel,
      bodyMode,
      livery,
      cageFinish,
      cageInput,
      cageResult,
      unit,
      highlightClearance,
      clearanceStatusByCode,
      selectedMemberId,
      explodePct,
      clipAxis,
      clipOffset,
      wheelTire,
      showChassisDatum,
      escortArchFlare: archFlare,
      wheelDesign,
      frontQuarterBumpers,
      rearSpoilerFinish,
      headlampStyle,
      mk2InnerWingHoleSpec,
      spotlightConfig,
      frontSpoiler,
      rearBumper,
      showHardware,
      showStdTunnel,
      matchRearAxleToWheels: matchRearAxle,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    vehicleModel,
    bodyMode,
    livery,
    cageFinish,
    cageInput,
    cageResult,
    unit,
    highlightClearance,
    clearanceStatusByCode,
    selectedMemberId,
    wheelTire,
    showChassisDatum,
    archFlare,
    wheelDesign,
    frontQuarterBumpers,
    rearSpoilerFinish,
    headlampStyle,
    mk2InnerWingHoleSpec,
    spotlightConfig,
    frontSpoiler,
    rearBumper,
    showHardware,
    showStdTunnel,
    matchRearAxle,
  ]);

  useEffect(() => {
    apiRef.current?.applyExplode(explodePct);
  }, [explodePct]);

  useEffect(() => {
    apiRef.current?.applyClip(clipAxis, clipOffset);
  }, [clipAxis, clipOffset]);

  useEffect(() => {
    apiRef.current?.applyWheelArticulation(isArticulationActive ? wheelClearance : null);
  }, [wheelClearance, isArticulationActive]);

  useEffect(() => {
    apiRef.current?.applyStudio(studioPreset, showGrid);
  }, [studioPreset, showGrid]);

  useEffect(() => {
    apiRef.current?.setTurntable(turntable);
  }, [turntable]);

  const handleSelectAngle = (id: CameraAngleId) => {
    setActiveAngle(id);
    apiRef.current?.setAngle(id);
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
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
      const match = CAMERA_PRESETS.find((p) => p.keyHint === e.key);
      if (match) {
        e.preventDefault();
        handleSelectAngle(match.id);
      } else if (e.key === 'r' || e.key === 'R') {
        e.preventDefault();
        setTurntable(false);
        setExplodePct(0);
        setClipAxis('off');
        handleSelectAngle('rear-3q');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleExportPacket = () => {
    const pkg = buildUnifiedStudioPacketZip({
      cageInput,
      cageResult,
      unit,
      vehicleModel,
      vehicleName: activeVehicleMeta.name,
      clearanceReport,
    });
    triggerBlobDownload(pkg.zipBytes, pkg.filename, 'application/zip');
    setPacketNotice(
      `Exported ${pkg.fileCount} files · DXF ${pkg.audit.passed ? 'Pass' : 'Check issues'} (${pkg.audit.entityCount} entities)`
    );
    window.setTimeout(() => setPacketNotice(null), 5000);
  };

  const handleExportCutList = () => {
    const csv = buildCageCutListCsv(cageResult, unit);
    const slug = (cageInput.projectName || 'cage').toLowerCase().replace(/[^a-z0-9]+/g, '-');
    triggerBlobDownload(csv, `${slug}-cut-list.csv`, 'text/csv;charset=utf-8');
  };

  const clipBounds = useMemo(() => {
    if (clipAxis === 'x') return { min: -1800, max: 2300, step: 25 };
    if (clipAxis === 'y') return { min: -920, max: 920, step: 15 };
    return { min: 0, max: 1450, step: 15 };
  }, [clipAxis]);

  const isLight = STUDIO_CONFIG[studioPreset].isLight;
  const hudPanelCls = isLight
    ? 'bg-white/88 border-slate-300/80 text-slate-900'
    : 'bg-slate-950/78 border-white/10 text-slate-100';
  const hudMutedCls = isLight ? 'text-slate-600' : 'text-slate-400';
  const btnInactiveCls = isLight
    ? 'text-slate-700 hover:bg-slate-200/80'
    : 'text-slate-300 hover:bg-slate-800/80';
  const btnActiveCls = isLight ? 'bg-slate-900 text-white' : 'bg-sky-600 text-white';

  const flaggedCount = clearanceReport.zones.filter((z) => z.status !== 'clear').length;

  return (
    <div className="relative w-full h-[calc(100vh-84px)] min-h-[600px] overflow-hidden select-none bg-[#131b2b]">
      <div ref={mountRef} className="w-full h-full" />

      {(webglFailed || contextLost) && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-slate-950/95 p-8 text-center text-slate-100">
          {vehicleModel === 'rs200-groupb' && (
            <img
              src="/assets/aistudio/image_e456040c.png"
              alt="1986 Ford RS200 Evolution rear three-quarter reference"
              referrerPolicy="no-referrer"
              className="mb-5 max-h-72 rounded-lg border border-slate-700 object-contain"
            />
          )}
          <h2 className="text-lg font-semibold">
            {contextLost ? '3D graphics context paused' : 'WebGL 3D view unavailable'}
          </h2>
          <p className="mt-1 max-w-md text-sm text-slate-400">
            {contextLost
              ? 'Your browser reset the graphics context. Wait a moment or reload to resume.'
              : 'Hardware or software WebGL could not be initialized in this browser.'}
          </p>
        </div>
      )}

      {/* Top HUD Bar: Identity Summary + Compact Showroom & Inspection Toolbar (wraps cleanly with zero overlap) */}
      <div className="pointer-events-none absolute top-4 inset-x-4 z-10 flex flex-wrap items-start justify-between gap-2">
        <div className={`pointer-events-auto max-w-xl rounded-lg border px-4 py-2.5 backdrop-blur-sm ${hudPanelCls}`}>
          <h1 className="text-base font-semibold tracking-tight leading-snug">
            {activeVehicleMeta.name}
          </h1>
          <div className={`mt-0.5 flex flex-wrap items-center gap-x-2 text-xs tabular-nums ${hudMutedCls}`}>
            <span>{cageInput.projectName || 'Active Cage Assembly'}</span>
            <span aria-hidden="true">·</span>
            <span>{specLine}</span>
          </div>
        </div>

        <div className={`pointer-events-auto flex flex-wrap items-center justify-end gap-1.5 rounded-lg border px-2 py-1.5 backdrop-blur-sm max-w-full ${hudPanelCls}`}>
          <select
            value={vehicleModel}
            onChange={(e) => setVehicleModel(e.target.value as VehicleWireframeModel)}
            aria-label="Vehicle profile"
            className={`rounded border px-2 py-1 text-xs font-medium cursor-pointer focus:outline-none ${
              isLight ? 'bg-white border-slate-300 text-slate-900' : 'bg-slate-900 border-slate-700 text-slate-100'
            }`}
          >
            {VEHICLE_WIREFRAME_OPTIONS.map((opt) => (
              <option key={opt.id} value={opt.id}>
                {opt.name}
              </option>
            ))}
          </select>

          <div className={`flex items-center gap-0.5 rounded p-0.5 ${isLight ? 'bg-slate-200/70' : 'bg-slate-900/90'}`}>
            {(
              [
                { id: 'solid', label: 'Solid' },
                { id: 'xray', label: 'X-Ray' },
                { id: 'cage-wire', label: 'Wire' },
                { id: 'cage-only', label: 'Cage' },
                { id: 'body-only', label: 'Body' },
              ] as const
            ).map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setBodyMode(m.id)}
                className={`px-2 py-1 text-xs font-medium rounded cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
                  bodyMode === m.id ? btnActiveCls : btnInactiveCls
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          {bodyMode !== 'cage-only' && bodyMode !== 'cage-wire' && (
            <select
              value={livery}
              onChange={(e) => setLivery(e.target.value as Rs200LiveryId)}
              aria-label="Paint or livery finish"
              className={`rounded border px-2 py-1 text-xs font-medium cursor-pointer focus:outline-none ${
                isLight ? 'bg-white border-slate-300 text-slate-900' : 'bg-slate-900 border-slate-700 text-slate-100'
              }`}
            >
              {RS200_LIVERY_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {vehicleModel === 'rs200-groupb' ||
                  vehicleModel === 'escort-mk2' ||
                  vehicleModel === 'escort-mk1'
                    ? opt.label
                    : opt.id === 'rally-livery'
                      ? 'Pearl White'
                      : opt.label}
                </option>
              ))}
            </select>
          )}

          {bodyMode !== 'cage-only' && vehicleModel !== 'rs200-groupb' && (
            <select
              value={wheelDesign}
              onChange={(e) => handleWheelDesignChange(e.target.value as VehicleWheelDesign)}
              aria-label="Period alloy wheel style"
              className={`rounded border px-2 py-1 text-xs font-medium cursor-pointer focus:outline-none ${
                isLight ? 'bg-white border-slate-300 text-slate-900' : 'bg-slate-900 border-slate-700 text-slate-100'
              }`}
              title="Period alloy wheel style (synced with Cage 3D Viewport)"
            >
              {VEHICLE_WHEEL_DESIGN_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label}
                </option>
              ))}
            </select>
          )}

          {bodyMode !== 'cage-only' &&
            (vehicleModel === 'escort-mk2' || vehicleModel === 'escort-mk1') && (
              <div
                className={`flex items-center gap-0.5 rounded p-0.5 ${isLight ? 'bg-slate-200/70' : 'bg-slate-900/90'}`}
                title="Escort Mexico front quarter bumpers (Off moves Mk2 indicators to valance; synced with Cage 3D)"
              >
                <span className={`px-1.5 text-[11px] font-medium select-none whitespace-nowrap ${hudMutedCls}`}>
                  Qtr Bumpers
                </span>
                {ESCORT_FRONT_BUMPER_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => handleFrontQuarterBumpersChange(opt.id)}
                    className={`px-2 py-0.5 text-xs font-medium rounded cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
                      frontQuarterBumpers === opt.id ? btnActiveCls : btnInactiveCls
                    }`}
                  >
                    {opt.shortLabel}
                  </button>
                ))}
              </div>
            )}

          {bodyMode !== 'cage-only' && isEscortVehicle && (
            <>
              <select
                value={archFlare}
                onChange={(e) => handleArchFlareChange(e.target.value as EscortArchFlareType)}
                aria-label="Escort arch flare width"
                className={`rounded border px-2 py-1 text-xs font-medium cursor-pointer focus:outline-none ${
                  isLight ? 'bg-white border-slate-300 text-slate-900' : 'bg-slate-900 border-slate-700 text-slate-100'
                }`}
              >
                {activeArchOptions.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.label}
                  </option>
                ))}
              </select>
              <select
                value={matchedWheelPresetId}
                onChange={(e) => {
                  const chosen = wheelTirePresets.find((p) => p.id === e.target.value);
                  if (chosen) setWheelTire({ ...chosen.spec });
                }}
                aria-label="Escort wheel and tyre fitment"
                className={`rounded border px-2 py-1 text-xs font-medium cursor-pointer focus:outline-none ${
                  isLight ? 'bg-white border-slate-300 text-slate-900' : 'bg-slate-900 border-slate-700 text-slate-100'
                }`}
              >
                {wheelTirePresets.map((preset) => (
                  <option key={preset.id} value={preset.id}>
                    {preset.label}
                  </option>
                ))}
                {matchedWheelPresetId === '__custom__' && (
                  <option value="__custom__">
                    Custom ({activeTireGeo.label}
                    {isStaggeredWheels ? ` / ${activeRearTireGeo.label}` : ''})
                  </option>
                )}
              </select>
              {vehicleModel === 'escort-mk2' && (
                <div
                  className={`flex items-center gap-0.5 rounded p-0.5 ${isLight ? 'bg-slate-200/70' : 'bg-slate-900/90'}`}
                  title="RS1800 rear boot spoiler finish (synced with Cage 3D)"
                >
                  <span className={`px-1.5 text-[11px] font-medium select-none whitespace-nowrap ${hudMutedCls}`}>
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
                      className={`px-2 py-0.5 text-xs font-medium rounded cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
                        rearSpoilerFinish === sp.id ? btnActiveCls : btnInactiveCls
                      }`}
                    >
                      {sp.label}
                    </button>
                  ))}
                </div>
              )}
            </>
          )}

          {bodyMode !== 'body-only' && (
            <select
              value={cageFinish}
              onChange={(e) => setCageFinish(e.target.value as ShowroomCageFinish)}
              aria-label="Roll cage tube finish"
              className={`rounded border px-2 py-1 text-xs font-medium cursor-pointer focus:outline-none ${
                isLight ? 'bg-white border-slate-300 text-slate-900' : 'bg-slate-900 border-slate-700 text-slate-100'
              }`}
            >
              <option value="chromoly">Satin Steel</option>
              <option value="amber">Safety Amber</option>
              <option value="cobalt">Works Blue</option>
            </select>
          )}

          {bodyMode !== 'body-only' && isEscortVehicle && (
            <div className={`flex items-center gap-0.5 rounded p-0.5 ${isLight ? 'bg-slate-200/70' : 'bg-slate-900/90'}`}>
              <button
                type="button"
                onClick={() => setShowHardware((v) => !v)}
                title="Toggle engine, gearbox, seats, interior, Atlas rear axle, brakes, exhaust, and suspension hardware"
                className={`px-2 py-1 text-xs font-medium rounded cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
                  showHardware ? btnActiveCls : btnInactiveCls
                }`}
              >
                Hardware
              </button>
              {showHardware && (
                <button
                  type="button"
                  onClick={() => setMatchRearAxle((v) => !v)}
                  title="Resize Atlas rear axle casing tube & halfshaft span to match active rear wheel centerline (ET0 ref)"
                  className={`px-2 py-1 text-xs font-medium rounded cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
                    matchRearAxle ? btnActiveCls : btnInactiveCls
                  }`}
                >
                  Match Axle
                </button>
              )}
              {(vehicleModel === 'escort-mk2' ||
                vehicleModel === 'escort-mk1' ||
                bodyMode === 'cage-wire') && (
                <button
                  type="button"
                  onClick={() => setShowStdTunnel((v) => !v)}
                  title="Un-hide the standard gearbox & propshaft tunnel to inspect real-world fitment and clearance"
                  className={`px-2 py-1 text-xs font-medium rounded cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
                    showStdTunnel ? btnActiveCls : btnInactiveCls
                  }`}
                >
                  Tunnel
                </button>
              )}
            </div>
          )}

          <div className={`flex items-center gap-0.5 rounded p-0.5 ${isLight ? 'bg-slate-200/70' : 'bg-slate-900/90'}`}>
            {(['dark-cyclorama', 'light-studio', 'pit-bay'] as const).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setStudioPreset(p)}
                className={`px-2 py-1 text-xs font-medium rounded cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
                  studioPreset === p ? btnActiveCls : btnInactiveCls
                }`}
              >
                {STUDIO_CONFIG[p].label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => {
              setInspectOpen(true);
              window.setTimeout(() => {
                document.getElementById('panel-cad-export-section')?.scrollIntoView({
                  behavior: 'smooth',
                  block: 'start',
                });
              }, 80);
            }}
            title="Pick any visible 3D panel and export exact 1:1 STL, OBJ, 3D DXF, or GLB"
            className={`flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded cursor-pointer transition-colors whitespace-nowrap shrink-0 ${btnInactiveCls}`}
          >
            <Box className="w-3.5 h-3.5" />
            <span>Panel CAD</span>
          </button>

          <button
            type="button"
            onClick={() => setInspectOpen((v) => !v)}
            title="Open live clearance, explode, cross-section, and DXF audit packet drawer"
            className={`flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
              inspectOpen ? btnActiveCls : btnInactiveCls
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>Inspect & Export</span>
          </button>

          <button
            type="button"
            onClick={() => setTurntable((v) => !v)}
            title="Toggle turntable auto-rotation"
            className={`flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
              turntable ? btnActiveCls : btnInactiveCls
            }`}
          >
            {turntable ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            <span>Turntable</span>
          </button>

          <button
            type="button"
            onClick={() => setShowGrid((v) => !v)}
            title="Toggle studio floor grid"
            className={`p-1.5 rounded cursor-pointer transition-colors shrink-0 ${
              showGrid ? btnActiveCls : btnInactiveCls
            }`}
          >
            <Grid className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={() => apiRef.current?.snapshot()}
            title="Save JPEG snapshot of current angle"
            className={`flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded cursor-pointer transition-colors whitespace-nowrap shrink-0 ${btnInactiveCls}`}
          >
            <Camera className="w-3.5 h-3.5" />
            <span>Snapshot</span>
          </button>

          <button
            type="button"
            onClick={onOpenCageWorkspace}
            title="Return to Cage Assembly engineering workbook"
            className={`flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded cursor-pointer transition-colors whitespace-nowrap shrink-0 ${btnInactiveCls}`}
          >
            <Wrench className="w-3.5 h-3.5" />
            <span>Edit Cage</span>
          </button>
        </div>
      </div>

      {/* Collapsible Left Inspection & DXF Build Packet Drawer */}
      {inspectOpen && (
        <aside
          className={`absolute top-24 left-4 z-10 w-80 max-h-[calc(100%-175px)] overflow-y-auto rounded-lg border p-4 backdrop-blur-sm space-y-4 ${hudPanelCls}`}
        >
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold">Inspection & Exports</h2>
            <button
              type="button"
              onClick={() => setInspectOpen(false)}
              className={`p-1 rounded cursor-pointer ${btnInactiveCls}`}
              aria-label="Close inspection panel"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* 1. Live Clearance Highlights */}
          <div className={`border-t pt-3 space-y-2 ${isLight ? 'border-slate-200' : 'border-white/10'}`}>
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium">Clearance Highlights</span>
              <button
                type="button"
                onClick={() => {
                  setHighlightClearance((v) => !v);
                  if (!highlightClearance && bodyMode === 'solid') setBodyMode('xray');
                }}
                className={`px-2 py-0.5 text-xs font-medium rounded cursor-pointer ${
                  highlightClearance ? btnActiveCls : btnInactiveCls
                }`}
              >
                {highlightClearance ? 'On' : 'Off'}
              </button>
            </div>
            <div className={`text-xs tabular-nums ${hudMutedCls}`}>
              Status: {clearanceReport.overallStatus.toUpperCase()} · Min {clearanceReport.minClearanceMm.toFixed(1)} mm · {flaggedCount} flagged
            </div>
            <div className="max-h-32 overflow-y-auto space-y-1 pr-1">
              {clearanceReport.zones.map((z) => (
                <div
                  key={`${z.zone}-${z.targetTube}`}
                  className="flex items-center justify-between text-[11px] tabular-nums"
                >
                  <span className="truncate pr-2">{z.zone}</span>
                  <span
                    className={
                      z.status === 'interference'
                        ? 'text-red-500 font-medium shrink-0'
                        : z.status === 'tight'
                          ? 'text-amber-500 font-medium shrink-0'
                          : isLight
                            ? 'text-emerald-700 shrink-0'
                            : 'text-emerald-400 shrink-0'
                    }
                  >
                    {z.clearanceMm.toFixed(0)} mm ({z.status})
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* 2. Interactive Tube Explode Slider */}
          <div className={`border-t pt-3 space-y-1.5 ${isLight ? 'border-slate-200' : 'border-white/10'}`}>
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium">Tube Explode</span>
              <span className={`tabular-nums ${hudMutedCls}`}>{explodePct}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={explodePct}
              onChange={(e) => setExplodePct(Number(e.target.value))}
              className="w-full accent-sky-500 cursor-pointer"
            />
          </div>

          {/* 3. Cross-Section Clip Plane */}
          <div className={`border-t pt-3 space-y-2 ${isLight ? 'border-slate-200' : 'border-white/10'}`}>
            <div className="text-xs font-medium">Section Clip Plane</div>
            <div className="grid grid-cols-4 gap-1">
              {(
                [
                  { id: 'off', label: 'Off' },
                  { id: 'x', label: 'Length' },
                  { id: 'y', label: 'Width' },
                  { id: 'z', label: 'Height' },
                ] as const
              ).map((ax) => (
                <button
                  key={ax.id}
                  type="button"
                  onClick={() => {
                    setClipAxis(ax.id);
                    setClipOffset(ax.id === 'z' ? 920 : ax.id === 'x' ? 400 : 0);
                  }}
                  className={`px-1.5 py-1 text-xs font-medium rounded cursor-pointer ${
                    clipAxis === ax.id ? btnActiveCls : btnInactiveCls
                  }`}
                >
                  {ax.label}
                </button>
              ))}
            </div>
            {clipAxis !== 'off' && (
              <div className="space-y-1">
                <div className={`flex justify-between text-[11px] tabular-nums ${hudMutedCls}`}>
                  <span>Cut plane offset</span>
                  <span>{clipOffset} mm</span>
                </div>
                <input
                  type="range"
                  min={clipBounds.min}
                  max={clipBounds.max}
                  step={clipBounds.step}
                  value={clipOffset}
                  onChange={(e) => setClipOffset(Number(e.target.value))}
                  className="w-full accent-sky-500 cursor-pointer"
                />
              </div>
            )}
          </div>

          {/* 3b. Parametric Wheel & Tyre Size Controls */}
          <div className={`border-t pt-3 space-y-2.5 ${isLight ? 'border-slate-200' : 'border-white/10'}`}>
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium">Wheel &amp; Tyre Size</span>
              <button
                type="button"
                onClick={() => setWheelTire(getDefaultWheelTireForVehicle(vehicleModel))}
                className={`px-1.5 py-0.5 text-[11px] rounded cursor-pointer ${btnInactiveCls}`}
                title="Reset wheel and tyre size to vehicle default"
              >
                Reset
              </button>
            </div>

            <div className="flex flex-wrap gap-1">
              {wheelTirePresets.map((preset) => {
                const isActive = matchedWheelPresetId === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => setWheelTire({ ...preset.spec })}
                    className={`px-2 py-0.5 text-[11px] font-medium rounded cursor-pointer transition-colors ${
                      isActive ? btnActiveCls : btnInactiveCls
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center justify-between gap-1.5 pt-0.5">
              <button
                type="button"
                onClick={applyArchFillOffsets}
                className={`px-2 py-0.5 text-[10.5px] font-medium rounded cursor-pointer transition-colors ${btnInactiveCls}`}
                title="Set exact front & rear wheel offsets so outer tyre sidewalls sit 10 mm inside the arch lip"
              >
                Fill Arches (10 mm tuck)
              </button>
              <button
                type="button"
                onClick={() => setAutoFillArchOffset((v) => !v)}
                className={`px-2 py-0.5 text-[10.5px] font-medium rounded cursor-pointer transition-colors ${
                  autoFillArchOffset ? btnActiveCls : btnInactiveCls
                }`}
                title="Automatically shift wheel offset when changing tyre width or arch flares so wheels stay flush in the arches"
              >
                Auto-Match Offset: {autoFillArchOffset ? 'On' : 'Off'}
              </button>
            </div>

            <div className="space-y-2">
              <div className="space-y-0.5">
                <div className="flex items-center justify-between text-[11px]">
                  <span className={hudMutedCls}>
                    {isStaggeredWheels ? 'Front Rim Diameter' : 'Rim Diameter'}
                  </span>
                  <span className="tabular-nums font-medium">{wheelTire.rimDiaIn}&quot;</span>
                </div>
                <input
                  type="range"
                  min={13}
                  max={20}
                  step={1}
                  value={wheelTire.rimDiaIn}
                  onChange={(e) =>
                    setWheelTire((prev) => ({ ...prev, rimDiaIn: Number(e.target.value) }))
                  }
                  className="w-full accent-sky-500 cursor-pointer"
                />
              </div>

              <div className="space-y-0.5">
                <div className="flex items-center justify-between text-[11px]">
                  <span className={hudMutedCls}>
                    {isStaggeredWheels ? 'Front Tyre Width' : 'Tyre Width'}
                  </span>
                  <span className="tabular-nums font-medium">{wheelTire.tireWidthMm} mm</span>
                </div>
                <input
                  type="range"
                  min={165}
                  max={345}
                  step={5}
                  value={wheelTire.tireWidthMm}
                  onChange={(e) => {
                    const nextW = Number(e.target.value);
                    setWheelTire((prev) => {
                      const nextSpec: ShowroomWheelTireSpec = { ...prev, tireWidthMm: nextW };
                      if (!autoFillArchOffset) return nextSpec;
                      const fill = calculateArchFillOffsets(vehicleModel, archFlare, nextSpec, 10);
                      return {
                        ...nextSpec,
                        offsetDeltaMm: fill.idealFrontOffsetDeltaMm,
                      };
                    });
                  }}
                  className="w-full accent-sky-500 cursor-pointer"
                />
              </div>

              <div className="space-y-0.5">
                <div className="flex items-center justify-between text-[11px]">
                  <span className={hudMutedCls}>
                    {isStaggeredWheels ? 'Front Aspect Ratio' : 'Aspect Ratio'}
                  </span>
                  <span className="tabular-nums font-medium">{wheelTire.aspectRatioPct}%</span>
                </div>
                <input
                  type="range"
                  min={25}
                  max={75}
                  step={5}
                  value={wheelTire.aspectRatioPct}
                  onChange={(e) =>
                    setWheelTire((prev) => ({ ...prev, aspectRatioPct: Number(e.target.value) }))
                  }
                  className="w-full accent-sky-500 cursor-pointer"
                />
              </div>

              <div className="space-y-0.5">
                <div className="flex items-center justify-between text-[11px]">
                  <span className={hudMutedCls}>
                    {isStaggeredWheels ? 'Front Offset Δ (In / Out)' : 'Offset Δ (In / Out)'}
                  </span>
                  <span className="tabular-nums font-medium">
                    {(wheelTire.offsetDeltaMm ?? 0) >= 0 ? '+' : ''}
                    {wheelTire.offsetDeltaMm ?? 0} mm
                    <span className={`ml-1.5 text-[10px] ${archFillInfo.frontOuterTuckMm < 0 ? 'text-rose-400' : hudMutedCls}`}>
                      ({archFillInfo.frontOuterTuckMm >= 0
                        ? `${archFillInfo.frontOuterTuckMm} mm tuck`
                        : `${Math.abs(archFillInfo.frontOuterTuckMm)} mm poke`})
                    </span>
                  </span>
                </div>
                <input
                  type="range"
                  min={-60}
                  max={120}
                  step={1}
                  value={wheelTire.offsetDeltaMm ?? 0}
                  onChange={(e) =>
                    setWheelTire((prev) => ({ ...prev, offsetDeltaMm: Number(e.target.value) }))
                  }
                  className="w-full accent-sky-500 cursor-pointer"
                />
              </div>

              <div className="pt-1 space-y-2 border-t border-white/10">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-medium">Staggered Rear Fitment</span>
                  <button
                    type="button"
                    onClick={() =>
                      setWheelTire((prev) => {
                        if (isStaggeredWheels) {
                          return {
                            rimDiaIn: prev.rimDiaIn,
                            tireWidthMm: prev.tireWidthMm,
                            aspectRatioPct: prev.aspectRatioPct,
                            offsetDeltaMm: prev.offsetDeltaMm ?? 0,
                          };
                        }
                        const proposedRearWidth = Math.min(385, Math.max(prev.tireWidthMm + 50, 295));
                        const proposed: ShowroomWheelTireSpec = {
                          ...prev,
                          rearRimDiaIn: prev.rimDiaIn,
                          rearTireWidthMm: proposedRearWidth,
                          rearAspectRatioPct: Math.max(25, prev.aspectRatioPct - 5),
                        };
                        const fill = calculateArchFillOffsets(vehicleModel, archFlare, proposed, 10);
                        return {
                          ...proposed,
                          rearOffsetDeltaMm: fill.idealRearOffsetDeltaMm,
                        };
                      })
                    }
                    className={`px-2 py-0.5 text-[10.5px] font-medium rounded cursor-pointer ${
                      isStaggeredWheels ? btnActiveCls : btnInactiveCls
                    }`}
                  >
                    {isStaggeredWheels ? 'On' : 'Off'}
                  </button>
                </div>

                {isStaggeredWheels && (
                  <>
                    <div className="space-y-0.5">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className={hudMutedCls}>Rear Rim Diameter</span>
                        <span className="tabular-nums font-medium">
                          {wheelTire.rearRimDiaIn ?? wheelTire.rimDiaIn}&quot;
                        </span>
                      </div>
                      <input
                        type="range"
                        min={13}
                        max={20}
                        step={1}
                        value={wheelTire.rearRimDiaIn ?? wheelTire.rimDiaIn}
                        onChange={(e) =>
                          setWheelTire((prev) => ({
                            ...prev,
                            rearRimDiaIn: Number(e.target.value),
                          }))
                        }
                        className="w-full accent-sky-500 cursor-pointer"
                      />
                    </div>

                    <div className="space-y-0.5">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className={hudMutedCls}>Rear Tyre Width</span>
                        <span className="tabular-nums font-medium">
                          {wheelTire.rearTireWidthMm ?? wheelTire.tireWidthMm} mm
                        </span>
                      </div>
                      <input
                        type="range"
                        min={175}
                        max={385}
                        step={5}
                        value={wheelTire.rearTireWidthMm ?? wheelTire.tireWidthMm}
                        onChange={(e) => {
                          const nextRearW = Number(e.target.value);
                          setWheelTire((prev) => {
                            const nextSpec: ShowroomWheelTireSpec = {
                              ...prev,
                              rearTireWidthMm: nextRearW,
                            };
                            if (!autoFillArchOffset) return nextSpec;
                            const fill = calculateArchFillOffsets(vehicleModel, archFlare, nextSpec, 10);
                            return {
                              ...nextSpec,
                              rearOffsetDeltaMm: fill.idealRearOffsetDeltaMm,
                            };
                          });
                        }}
                        className="w-full accent-sky-500 cursor-pointer"
                      />
                    </div>

                    <div className="space-y-0.5">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className={hudMutedCls}>Rear Aspect Ratio</span>
                        <span className="tabular-nums font-medium">
                          {wheelTire.rearAspectRatioPct ?? wheelTire.aspectRatioPct}%
                        </span>
                      </div>
                      <input
                        type="range"
                        min={25}
                        max={75}
                        step={5}
                        value={wheelTire.rearAspectRatioPct ?? wheelTire.aspectRatioPct}
                        onChange={(e) =>
                          setWheelTire((prev) => ({
                            ...prev,
                            rearAspectRatioPct: Number(e.target.value),
                          }))
                        }
                        className="w-full accent-sky-500 cursor-pointer"
                      />
                    </div>

                    <div className="space-y-0.5">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className={hudMutedCls}>Rear Offset Δ (In / Out)</span>
                        <span className="tabular-nums font-medium">
                          {(wheelTire.rearOffsetDeltaMm ?? wheelTire.offsetDeltaMm ?? 0) >= 0 ? '+' : ''}
                          {wheelTire.rearOffsetDeltaMm ?? wheelTire.offsetDeltaMm ?? 0} mm
                          <span className={`ml-1.5 text-[10px] ${archFillInfo.rearOuterTuckMm < 0 ? 'text-rose-400' : hudMutedCls}`}>
                            ({archFillInfo.rearOuterTuckMm >= 0
                              ? `${archFillInfo.rearOuterTuckMm} mm tuck`
                              : `${Math.abs(archFillInfo.rearOuterTuckMm)} mm poke`})
                          </span>
                        </span>
                      </div>
                      <input
                        type="range"
                        min={-60}
                        max={120}
                        step={1}
                        value={wheelTire.rearOffsetDeltaMm ?? wheelTire.offsetDeltaMm ?? 0}
                        onChange={(e) =>
                          setWheelTire((prev) => ({
                            ...prev,
                            rearOffsetDeltaMm: Number(e.target.value),
                          }))
                        }
                        className="w-full accent-sky-500 cursor-pointer"
                      />
                    </div>
                  </>
                )}
              </div>
            </div>

            <div className={`text-[11px] leading-relaxed tabular-nums ${hudMutedCls}`}>
              {isStaggeredWheels ? (
                <>
                  <div>
                    <strong>F: {activeTireGeo.label}</strong> · Ø{activeTireGeo.tireDiaMm.toFixed(1)} mm
                  </div>
                  <div>
                    <strong>R: {activeRearTireGeo.label}</strong> · Ø{activeRearTireGeo.tireDiaMm.toFixed(1)} mm · Δ Ride{' '}
                    {rideDeltaMm >= 0 ? '+' : ''}
                    {rideDeltaMm.toFixed(1)} mm
                  </div>
                </>
              ) : (
                <>
                  <strong>{activeTireGeo.label}</strong> · Ø{activeTireGeo.tireDiaMm.toFixed(1)} mm · Circ{' '}
                  {(activeTireGeo.rollingCircMm / 1000).toFixed(3)} m · Δ Ride{' '}
                  {rideDeltaMm >= 0 ? '+' : ''}
                  {rideDeltaMm.toFixed(1)} mm
                </>
              )}
              {!hasSolidWheelModel && (
                <div className="mt-0.5 text-[10px] opacity-80">
                  Live 3D wheel geometry updates on Escort Mk1, Escort Mk2 Gr.4 &amp; RS200 Evolution.
                </div>
              )}
            </div>
          </div>

          {/* 3A. Escort Arch Flare Width & Period Trim Controls */}
          {isEscortVehicle && (
            <div className={`border-t pt-3 space-y-3 ${isLight ? 'border-slate-200' : 'border-white/10'}`}>
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="text-xs font-medium">
                    {vehicleModel === 'escort-mk1' ? 'Bubble Arch Width' : 'Arch Flare Width'}
                  </div>
                  <span className={`text-[11px] font-mono tabular-nums ${hudMutedCls}`}>
                    {activeArchSpec.frontOverallWidthMm === activeArchSpec.rearOverallWidthMm
                      ? `${activeArchSpec.frontOverallWidthMm.toLocaleString()} mm`
                      : `${activeArchSpec.frontOverallWidthMm}F / ${activeArchSpec.rearOverallWidthMm}R mm`}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-1">
                  {activeArchOptions.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => handleArchFlareChange(opt.id)}
                      className={`px-2 py-1 text-[11px] font-medium rounded cursor-pointer transition-colors ${
                        archFlare === opt.id ? btnActiveCls : btnInactiveCls
                      }`}
                    >
                      {opt.shortLabel}
                    </button>
                  ))}
                </div>
                <div className={`text-[11px] leading-snug ${hudMutedCls}`}>
                  {activeArchSpec.notes}
                  {activeArchSpec.frontFlarePerSideMm > 0 && (
                    <span className="block mt-0.5 tabular-nums">
                      Flare over {vehicleModel === 'escort-mk1' ? '1,570' : '1,595'} mm steel tub: +
                      {activeArchSpec.frontFlarePerSideMm} mm/side F · +
                      {activeArchSpec.rearFlarePerSideMm} mm/side R
                    </span>
                  )}
                </div>
              </div>

              {/* Period Escort Trim Options (Headlamps, Cibie Spots, Front Spoiler, Rear Bumper) */}
              <div className={`border-t pt-3 space-y-2.5 ${isLight ? 'border-slate-200' : 'border-white/10'}`}>
                <div className="text-xs font-medium">Period Escort Trim</div>

                <div className="space-y-1">
                  <div className={`text-[11px] ${hudMutedCls}`}>Headlamps</div>
                  <div className="grid grid-cols-2 gap-1">
                    {(
                      [
                        { id: 'round', label: 'Round 7"' },
                        { id: 'square', label: 'Square' },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => handleHeadlampStyleChange(opt.id)}
                        className={`px-2 py-1 text-[11px] font-medium rounded cursor-pointer transition-colors ${
                          headlampStyle === opt.id ? btnActiveCls : btnInactiveCls
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                {vehicleModel === 'escort-mk2' && (
                  <div className="space-y-1">
                    <div className={`text-[11px] ${hudMutedCls}`}>Inner Wing Strut Top</div>
                    <div className="grid grid-cols-2 gap-1">
                      {(
                        [
                          { id: 'large-pre77', label: 'Large (-77)' },
                          { id: 'small-post77', label: 'Small (77+)' },
                        ] as const
                      ).map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => handleMk2InnerWingHoleSpecChange(opt.id)}
                          className={`px-2 py-1 text-[11px] font-medium rounded cursor-pointer transition-colors ${
                            mk2InnerWingHoleSpec === opt.id ? btnActiveCls : btnInactiveCls
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div className="space-y-1">
                  <div className={`text-[11px] ${hudMutedCls}`}>Cibie Spotlights</div>
                  <div className="grid grid-cols-3 gap-1">
                    {(
                      [
                        { id: 'none', label: 'Off' },
                        { id: 'pair-upper', label: '2 Upper' },
                        { id: 'quad', label: '4 Quad' },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => handleSpotlightConfigChange(opt.id)}
                        className={`px-2 py-1 text-[11px] font-medium rounded cursor-pointer transition-colors ${
                          spotlightConfig === opt.id ? btnActiveCls : btnInactiveCls
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1">
                  <div className={`text-[11px] ${hudMutedCls}`}>Front Spoiler / Air Dam</div>
                  <div className="grid grid-cols-3 gap-1">
                    {(
                      [
                        { id: 'none', label: 'None' },
                        { id: 'mexico-lip', label: 'Mexico Lip' },
                        { id: 'gr4-airdam', label: 'Gr.4 Bib' },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => handleFrontSpoilerChange(opt.id)}
                        className={`px-1.5 py-1 text-[11px] font-medium rounded cursor-pointer transition-colors ${
                          frontSpoiler === opt.id ? btnActiveCls : btnInactiveCls
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1">
                  <div className={`text-[11px] ${hudMutedCls}`}>Rear Bumper</div>
                  <div className="grid grid-cols-3 gap-1">
                    {ESCORT_FRONT_BUMPER_OPTIONS.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => handleRearBumperChange(opt.id)}
                        className={`px-2 py-1 text-[11px] font-medium rounded cursor-pointer transition-colors ${
                          rearBumper === opt.id ? btnActiveCls : btnInactiveCls
                        }`}
                      >
                        {opt.shortLabel}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 3A-2. Live Suspension-to-3D Wheel Articulation & Clearance Check */}
          {hasSolidWheelModel && (
            <div className={`border-t pt-3 space-y-2.5 ${isLight ? 'border-slate-200' : 'border-white/10'}`}>
              <div className="flex items-center justify-between gap-2">
                <div className="text-xs font-medium">Suspension &amp; Wheel Clearance</div>
                <div className="flex items-center gap-1">
                  <span
                    className={`px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide rounded ${
                      wheelClearance.overallStatus === 'interference'
                        ? 'bg-red-500/20 text-red-400'
                        : wheelClearance.overallStatus === 'tight'
                          ? 'bg-amber-500/20 text-amber-400'
                          : isLight
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-emerald-500/20 text-emerald-400'
                    }`}
                  >
                    {wheelClearance.overallStatus === 'interference'
                      ? 'Clash'
                      : wheelClearance.overallStatus === 'tight'
                        ? 'Tight'
                        : 'Clear'}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setArticulation(createDefaultWheelArticulationState());
                      setSplitAxleTravel(false);
                    }}
                    className={`px-1.5 py-0.5 text-[10.5px] rounded cursor-pointer ${btnInactiveCls}`}
                    title="Reset bump/rebound, steering lock, camber and ride height"
                  >
                    Reset
                  </button>
                </div>
              </div>

              {carProfile && (
                <div className="flex items-center justify-between gap-2">
                  <span className={`text-[10.5px] truncate ${hudMutedCls}`} title={carProfile.name}>
                    Car Profile: {carProfile.frontTrackMm}/{carProfile.rearTrackMm} mm track
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      const nextSync = !articulation.syncCarProfileTrack;
                      setArticulation((prev) => ({
                        ...prev,
                        syncCarProfileTrack: nextSync,
                      }));
                      if (nextSync) {
                        setWheelTire((prev) => ({
                          ...prev,
                          rimDiaIn: carProfile.wheelRimDiaIn,
                          tireWidthMm: carProfile.tireWidthMm,
                          aspectRatioPct: carProfile.tireAspectPct,
                        }));
                      }
                    }}
                    className={`px-2 py-0.5 text-[10.5px] font-medium rounded cursor-pointer shrink-0 ${
                      articulation.syncCarProfileTrack ? btnActiveCls : btnInactiveCls
                    }`}
                  >
                    {articulation.syncCarProfileTrack ? 'Synced' : 'Sync Profile'}
                  </button>
                </div>
              )}

              {/* Quick Bump / Static / Droop Presets + Split F/R Toggle */}
              <div className="flex items-center gap-1">
                {(
                  [
                    { label: `Droop -${maxDroopMm}`, val: -maxDroopMm },
                    { label: 'Static 0', val: 0 },
                    { label: `Bump +${maxBumpMm}`, val: maxBumpMm },
                  ] as const
                ).map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() =>
                      setArticulation((prev) => ({
                        ...prev,
                        frontTravelMm: preset.val,
                        rearTravelMm: preset.val,
                      }))
                    }
                    className={`flex-1 py-1 text-[10.5px] font-medium rounded cursor-pointer transition-colors ${
                      articulation.frontTravelMm === preset.val &&
                      articulation.rearTravelMm === preset.val
                        ? btnActiveCls
                        : btnInactiveCls
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setSplitAxleTravel((v) => !v)}
                  className={`px-1.5 py-1 text-[10.5px] font-medium rounded cursor-pointer ${
                    splitAxleTravel ? btnActiveCls : btnInactiveCls
                  }`}
                  title="Split front and rear travel sliders to check dive/squat"
                >
                  F/R
                </button>
              </div>

              <div className="space-y-2">
                <div className="space-y-0.5">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className={hudMutedCls}>
                      {splitAxleTravel ? 'Front Bump / Rebound' : 'Bump / Rebound Travel'}
                    </span>
                    <span className="tabular-nums font-medium">
                      {articulation.frontTravelMm > 0 ? '+' : ''}
                      {articulation.frontTravelMm} mm
                    </span>
                  </div>
                  <input
                    type="range"
                    min={-maxDroopMm}
                    max={maxBumpMm}
                    step={1}
                    value={articulation.frontTravelMm}
                    onChange={(e) => {
                      const v = Number(e.target.value);
                      setArticulation((prev) => ({
                        ...prev,
                        frontTravelMm: v,
                        rearTravelMm: splitAxleTravel ? prev.rearTravelMm : v,
                      }));
                    }}
                    className="w-full accent-sky-500 cursor-pointer"
                  />
                </div>

                {splitAxleTravel && (
                  <div className="space-y-0.5">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className={hudMutedCls}>Rear Bump / Rebound</span>
                      <span className="tabular-nums font-medium">
                        {articulation.rearTravelMm > 0 ? '+' : ''}
                        {articulation.rearTravelMm} mm
                      </span>
                    </div>
                    <input
                      type="range"
                      min={-maxDroopMm}
                      max={maxBumpMm}
                      step={1}
                      value={articulation.rearTravelMm}
                      onChange={(e) =>
                        setArticulation((prev) => ({
                          ...prev,
                          rearTravelMm: Number(e.target.value),
                        }))
                      }
                      className="w-full accent-sky-500 cursor-pointer"
                    />
                  </div>
                )}

                <div className="space-y-0.5">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className={hudMutedCls}>Steering Lock (Ackermann)</span>
                    <span className="tabular-nums font-medium">
                      {articulation.steeringAngleDeg === 0
                        ? '0°'
                        : `${articulation.steeringAngleDeg > 0 ? 'L' : 'R'} ${Math.abs(articulation.steeringAngleDeg)}° (${wheelClearance.ackermannLeftDeg.toFixed(1)}°/${wheelClearance.ackermannRightDeg.toFixed(1)}°)`}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={-35}
                    max={35}
                    step={1}
                    value={articulation.steeringAngleDeg}
                    onChange={(e) =>
                      setArticulation((prev) => ({
                        ...prev,
                        steeringAngleDeg: Number(e.target.value),
                      }))
                    }
                    className="w-full accent-sky-500 cursor-pointer"
                  />
                </div>

                <div className="space-y-0.5">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className={hudMutedCls}>Static Camber (Dyn {wheelClearance.dynamicFrontCamberDeg.toFixed(2)}°)</span>
                    <span className="tabular-nums font-medium">
                      {articulation.staticCamberDeg.toFixed(1)}°
                    </span>
                  </div>
                  <input
                    type="range"
                    min={-5}
                    max={1}
                    step={0.25}
                    value={articulation.staticCamberDeg}
                    onChange={(e) =>
                      setArticulation((prev) => ({
                        ...prev,
                        staticCamberDeg: Number(e.target.value),
                      }))
                    }
                    className="w-full accent-sky-500 cursor-pointer"
                  />
                </div>

                <div className="space-y-0.5">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className={hudMutedCls}>Ride Height Δ</span>
                    <span className="tabular-nums font-medium">
                      {articulation.rideHeightDeltaMm > 0 ? '+' : ''}
                      {articulation.rideHeightDeltaMm} mm
                    </span>
                  </div>
                  <input
                    type="range"
                    min={-40}
                    max={40}
                    step={2}
                    value={articulation.rideHeightDeltaMm}
                    onChange={(e) =>
                      setArticulation((prev) => ({
                        ...prev,
                        rideHeightDeltaMm: Number(e.target.value),
                      }))
                    }
                    className="w-full accent-sky-500 cursor-pointer"
                  />
                </div>
              </div>

              {/* Exact mm Clearance Table */}
              <div
                className={`rounded border p-2 space-y-1 text-[11px] tabular-nums ${
                  isLight ? 'border-slate-200 bg-slate-50' : 'border-white/10 bg-slate-900/60'
                }`}
              >
                {(
                  [
                    {
                      label: 'Front Arch Lip',
                      mm: wheelClearance.frontArchLipMm,
                      status: wheelClearance.frontArchLipStatus,
                    },
                    {
                      label: 'Front Arch Crown',
                      mm: wheelClearance.frontArchCrownMm,
                      status: wheelClearance.frontArchCrownStatus,
                    },
                    {
                      label: 'Front Strut / 2.25" Spring',
                      mm: wheelClearance.frontStrutClearanceMm,
                      status: wheelClearance.frontStrutStatus,
                    },
                    {
                      label: 'Rear Arch Lip',
                      mm: wheelClearance.rearArchLipMm,
                      status: wheelClearance.rearArchLipStatus,
                    },
                    {
                      label: 'Rear Inner Wheel Tub',
                      mm: wheelClearance.rearInnerTubMm,
                      status: wheelClearance.rearInnerTubStatus,
                    },
                  ] as const
                ).map((row) => (
                  <div key={row.label} className="flex items-center justify-between gap-2">
                    <span className={hudMutedCls}>{row.label}</span>
                    <span
                      className={
                        row.status === 'interference'
                          ? 'text-red-500 font-semibold'
                          : row.status === 'tight'
                            ? 'text-amber-500 font-semibold'
                            : isLight
                              ? 'text-emerald-700 font-medium'
                              : 'text-emerald-400 font-medium'
                      }
                    >
                      {row.mm >= 0 ? `+${row.mm.toFixed(1)}` : row.mm.toFixed(1)} mm
                    </span>
                  </div>
                ))}
                <div className={`pt-1 mt-1 border-t text-[10px] leading-snug ${isLight ? 'border-slate-200 text-slate-600' : 'border-white/10 text-slate-400'}`}>
                  Track {wheelClearance.effectiveFrontTrackMm.toFixed(0)}F / {wheelClearance.effectiveRearTrackMm.toFixed(0)}R mm · LCA swing {wheelClearance.frontHalfTrackSwingMm >= 0 ? '+' : ''}{wheelClearance.frontHalfTrackSwingMm.toFixed(1)} mm
                  {Math.abs(wheelClearance.rearPanhardShiftMm) > 0.05 &&
                    ` · Panhard ${wheelClearance.rearPanhardShiftMm.toFixed(1)} mm`}
                </div>
              </div>
            </div>
          )}

          {/* 3B. Escort Mk2 Factory Frame Datum (Ford Section 44-9) & Magnum Panel Ref */}
          {vehicleModel === 'escort-mk2' && (
            <div className={`border-t pt-3 space-y-2.5 ${isLight ? 'border-slate-200' : 'border-white/10'}`}>
              <div className="flex items-center justify-between gap-2">
                <div className="text-xs font-medium">Chassis Datum (Ford 44-9)</div>
                <button
                  type="button"
                  onClick={() => {
                    const active = showChassisDatum || bodyMode === 'xray';
                    if (active) {
                      setShowChassisDatum(false);
                      if (bodyMode === 'xray') setBodyMode('solid');
                    } else {
                      setShowChassisDatum(true);
                      if (bodyMode === 'solid') setBodyMode('xray');
                    }
                  }}
                  className={`px-2 py-0.5 text-[10px] font-medium rounded border cursor-pointer transition-colors ${
                    showChassisDatum || bodyMode === 'xray'
                      ? 'bg-cyan-600 border-cyan-500 text-white'
                      : btnInactiveCls
                  }`}
                >
                  {showChassisDatum || bodyMode === 'xray' ? 'Shown in 3D' : 'Show in 3D'}
                </button>
              </div>
              <div className={`text-[10px] leading-snug tabular-nums ${hudMutedCls}`}>
                Struts (Sec A-A): <strong>{strutGeo.topWidthMm.toFixed(1)} mm</strong> top ·{' '}
                <strong>9°15&apos;</strong> tilt · <strong>{strutGeo.heightAboveDatumOMm.toFixed(2)} mm</strong> H ·
                O-proj <strong>{strutGeo.projectedWidthAtDatumOMm.toFixed(1)} mm</strong>
                {activeCageStrutSpanMm !== null && (
                  <div className="mt-0.5">
                    Cage STL↔STR: <strong>{activeCageStrutSpanMm.toFixed(1)} mm</strong>{' '}
                    <span
                      className={
                        Math.abs(activeCageStrutSpanMm - strutGeo.topWidthMm) <= 2
                          ? 'text-emerald-400'
                          : 'text-amber-400'
                      }
                    >
                      (Δ {activeCageStrutSpanMm - strutGeo.topWidthMm >= 0 ? '+' : ''}
                      {(activeCageStrutSpanMm - strutGeo.topWidthMm).toFixed(1)} mm)
                    </span>
                  </div>
                )}
              </div>
              <div className="flex gap-1">
                <button
                  type="button"
                  onClick={() => setDatumSubTab('dims')}
                  className={`flex-1 py-1 text-[10px] font-medium rounded border cursor-pointer ${
                    datumSubTab === 'dims' ? btnActiveCls : btnInactiveCls
                  }`}
                >
                  Datums (15)
                </button>
                <button
                  type="button"
                  onClick={() => setDatumSubTab('diags')}
                  className={`flex-1 py-1 text-[10px] font-medium rounded border cursor-pointer ${
                    datumSubTab === 'diags' ? btnActiveCls : btnInactiveCls
                  }`}
                >
                  Diag (5)
                </button>
                <button
                  type="button"
                  onClick={() => setDatumSubTab('panels')}
                  className={`flex-1 py-1 text-[10px] font-medium rounded border cursor-pointer ${
                    datumSubTab === 'panels' ? btnActiveCls : btnInactiveCls
                  }`}
                >
                  Parts (16)
                </button>
              </div>
              <div className={`max-h-44 overflow-y-auto rounded border p-1.5 space-y-1 text-[10px] tabular-nums ${isLight ? 'border-slate-200 bg-slate-50' : 'border-white/10 bg-slate-900/60'}`}>
                {datumSubTab === 'dims'
                  ? ESCORT_MK2_DATUM_TABLE.map((row) => (
                      <div key={row.id} className="flex items-start justify-between gap-2 leading-tight">
                        <span className={hudMutedCls}>
                          {row.label}
                          {row.binderConfirmed ? ' *' : ''}
                        </span>
                        <span className="font-medium shrink-0">
                          {row.unit === 'deg'
                            ? `${row.valueMm.toFixed(2)}°`
                            : `${row.valueMm.toFixed(row.valueMm % 1 === 0 ? 1 : 2)} ±${row.toleranceMm.toFixed(1)}`}
                        </span>
                      </div>
                    ))
                  : datumSubTab === 'diags'
                    ? jigDiagonals.map((d) => (
                        <div key={d.id} className="flex items-start justify-between gap-2 leading-tight">
                          <span className={hudMutedCls}>{d.label}</span>
                          <span className="font-medium shrink-0">{d.nominalMm.toFixed(1)} mm</span>
                        </div>
                      ))
                    : ESCORT_MK2_MAGNUM_PANELS.map((p) => (
                        <div key={p.partNumber} className="flex items-start justify-between gap-2 leading-tight">
                          <span className="font-mono text-sky-400 shrink-0">{p.partNumber}</span>
                          <span className={`text-right ${hudMutedCls}`}>
                            {p.name} (p.{p.brochurePage})
                          </span>
                        </div>
                      ))}
              </div>
              {datumSubTab === 'dims' && (
                <div className={`text-[9.5px] leading-tight ${hudMutedCls}`}>
                  * Confirmed from printed Ford Escort &apos;75+ manual copy (Nov 1974).
                </div>
              )}
              {datumSubTab === 'diags' && (
                <div className={`text-[9.5px] leading-tight ${hudMutedCls}`}>
                  Calculated from Section 44-9 nominal X/Y/Z (LH↔RH should match ≤3 mm).
                </div>
              )}
              <button
                type="button"
                onClick={exportEscortMk2JigCheckPDF}
                className={`flex items-center justify-center gap-1.5 w-full px-3 py-1.5 text-[11px] font-medium rounded-md border cursor-pointer transition-colors ${
                  isLight
                    ? 'border-cyan-600/40 bg-cyan-50 text-cyan-900 hover:bg-cyan-100'
                    : 'border-cyan-500/40 bg-cyan-950/50 text-cyan-200 hover:bg-cyan-900/60'
                }`}
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download Jig Check Sheet (.pdf)</span>
              </button>
            </div>
          )}

          {/* 4. 3D Panel CAD Exporter (exact 1:1 STL / OBJ / 3D DXF / GLB) */}
          <PanelCadExportSection
            getSceneRoot={() => apiRef.current?.getSceneRoot() ?? null}
            getRideHeightMm={() => apiRef.current?.getRideHeightMm() ?? 0}
            sceneRevision={sceneRevision}
            defaultUnit={unit}
            isLight={isLight}
            vehicleLabel={vehicleModel}
          />

          {/* 5. DXF Layer & Geometry Audit + Unified Build Packet */}
          <div className={`border-t pt-3 space-y-2.5 ${isLight ? 'border-slate-200' : 'border-white/10'}`}>
            <div className="flex items-center gap-1.5 text-xs font-medium">
              <FileCheck2 className="w-3.5 h-3.5 text-sky-400" />
              <span>DXF Audit & Build Packet</span>
            </div>
            <div className={`text-[11px] leading-relaxed tabular-nums ${hudMutedCls}`}>
              Audit: <strong className={liveDxfAudit.passed ? 'text-emerald-400' : 'text-red-400'}>
                {liveDxfAudit.passed ? 'Pass' : 'Review'}
              </strong>{' '}
              · {liveDxfAudit.entityCount} entities · {liveDxfAudit.zeroLengthLines} degenerate ·{' '}
              {liveDxfAudit.missingStandardLayers.length === 0
                ? 'All 4 CAM layers verified'
                : `${liveDxfAudit.missingStandardLayers.length} missing layer(s)`}
            </div>
            <div className="flex flex-col gap-1.5">
              <button
                type="button"
                onClick={handleExportPacket}
                className="flex items-center justify-center gap-1.5 w-full px-3 py-1.5 text-xs font-medium rounded-md bg-sky-600 text-white hover:bg-sky-500 cursor-pointer transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download Build Packet (.zip)</span>
              </button>
              <button
                type="button"
                onClick={handleExportCutList}
                className={`flex items-center justify-center gap-1.5 w-full px-3 py-1.5 text-xs font-medium rounded-md border cursor-pointer transition-colors ${
                  isLight
                    ? 'border-slate-300 text-slate-800 hover:bg-slate-100'
                    : 'border-white/15 text-slate-200 hover:bg-slate-800'
                }`}
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download Cut-List (.csv)</span>
              </button>
            </div>
            {packetNotice && (
              <div className="text-[11px] text-emerald-400 font-medium">{packetNotice}</div>
            )}
          </div>
        </aside>
      )}

      {/* Selected Cage Tube Inspector Card (click any tube in 3D!) */}
      {selectedMember && (
        <div
          className={`absolute bottom-20 right-4 z-10 w-72 rounded-lg border p-3.5 backdrop-blur-sm ${hudPanelCls}`}
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="text-xs font-semibold">
                {selectedMember.spec.code} · {selectedMember.spec.name}
              </div>
              <div className={`text-[11px] tabular-nums ${hudMutedCls}`}>
                {selectedMember.spec.outerDiameter.toFixed(1)} × {selectedMember.spec.wallThickness.toFixed(2)} {unit} · Step {selectedMember.spec.stepOrder}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setSelectedMemberId(null)}
              className={`p-0.5 rounded cursor-pointer ${btnInactiveCls}`}
              aria-label="Clear selected tube"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className={`mt-2.5 grid grid-cols-2 gap-x-3 gap-y-1 text-[11px] tabular-nums border-t pt-2 ${isLight ? 'border-slate-200' : 'border-white/10'}`}>
            <span className={hudMutedCls}>Cut length</span>
            <span className="text-right font-medium">{selectedMember.cutLength.toFixed(1)} {unit}</span>
            <span className={hudMutedCls}>Centerline</span>
            <span className="text-right">{selectedMember.centerlineLength.toFixed(1)} {unit}</span>
            <span className={hudMutedCls}>Bends</span>
            <span className="text-right">{selectedMember.bends.length}</span>
            <span className={hudMutedCls}>Start / End cope</span>
            <span className="text-right">
              {selectedMember.startCope ? `${selectedMember.startCope.intersectionAngleDeg.toFixed(1)}°` : '—'}
              {' / '}
              {selectedMember.endCope ? `${selectedMember.endCope.intersectionAngleDeg.toFixed(1)}°` : '—'}
            </span>
            <span className={hudMutedCls}>Clocking</span>
            <span className="text-right">{selectedMember.endBRotationDeg.toFixed(1)}°</span>
            <span className={hudMutedCls}>Mass</span>
            <span className="text-right">{selectedMember.weightKg.toFixed(2)} kg</span>
          </div>
        </div>
      )}

      {/* Bottom-Center Multi-Angle Camera Switcher + Quiet Controls Hint */}
      <div className="pointer-events-none absolute bottom-4 inset-x-4 z-10 flex flex-col items-center gap-1.5">
        <div className={`pointer-events-auto flex flex-wrap items-center justify-center gap-1 rounded-lg border p-1 backdrop-blur-sm max-w-full ${hudPanelCls}`}>
          {CAMERA_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => handleSelectAngle(preset.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
                activeAngle === preset.id ? btnActiveCls : btnInactiveCls
              }`}
              title={`${preset.label} camera view (key ${preset.keyHint})`}
            >
              {preset.label}
            </button>
          ))}
          <div className={`mx-1 h-4 w-px hidden sm:block ${isLight ? 'bg-slate-300' : 'bg-slate-700'}`} aria-hidden="true" />
          <button
            type="button"
            onClick={() => {
              setTurntable(false);
              setExplodePct(0);
              setClipAxis('off');
              handleSelectAngle('rear-3q');
            }}
            title="Reset camera, explode, and section clip (key R)"
            className={`flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md cursor-pointer transition-colors whitespace-nowrap shrink-0 ${btnInactiveCls}`}
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset</span>
          </button>
        </div>

        <div className={`hidden sm:block text-xs text-center ${hudMutedCls}`}>
          Drag to orbit · Scroll to zoom · Click any tube to inspect · Keys 1–7 views
        </div>
      </div>
    </div>
  );
};
