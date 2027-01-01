import { ComponentType, lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { Header } from './components/Header';
import type { FolderSyncUiState, ProjectsModalMode } from './components/ProjectsModal';
import {
  computeSyncLibrarySignature,
  downloadSyncBundleFile,
  getFolderSyncCapabilities,
  inspectSavedSyncFolder,
  loadFolderAutoSyncPreference,
  loadLastFolderSyncTime,
  mergeSyncLibraries,
  parseSyncBundleJson,
  pickSyncFolder,
  readAllFromLinkedSyncFolder,
  reconnectSavedSyncFolder,
  saveFolderAutoSyncPreference,
  unlinkSyncFolder,
  writeAllToLinkedSyncFolder,
} from './utils/folderSyncStorage';
import { SheetBendingWorkspace } from './components/SheetBendingWorkspace';
import type { CoachbuildingWorkspaceState } from './components/CoachbuildingWorkspace';
import type { FestiveMetalcraftWorkspaceState } from './components/FestiveMetalcraftWorkspace';
import type { HydroformingWorkspaceState } from './components/HydroformingWorkspace';
import type { ShopGeometryWorkspaceState } from './components/ShopGeometryWorkspace';
import {
  createDefaultCompoundCurveInput,
  createDefaultEdgeSeamInput,
} from './utils/coachbuildingMath';
import { createDefaultPunchingDieInput } from './utils/punchingDieMath';
import {
  createDefaultFoldedStarInput,
  createDefaultPunchedBaubleInput,
  createDefaultSlottedTreeInput,
} from './utils/festiveMetalcraftMath';
import {
  createDefaultCavityDieHydroInput,
  createDefaultExhaustConeHydroInput,
  createDefaultPillowDomeHydroInput,
} from './utils/hydroformingMath';
import {
  createDefaultCircleCenterInput,
  createDefaultDiagonalRuleInput,
  createDefaultDividerPcdInput,
  createDefaultStringEllipseInput,
  createDefaultTrilaterationInput,
  createDefaultTubeReverseInput,
} from './utils/shopGeometryMath';
import {
  createDefaultLatheTurningInput,
  LatheTurningInput,
} from './utils/latheTurningMath';
import type { MotorsportFabToolId } from './components/MotorsportFabWorkspace';
import type { QuickSearchTarget } from './data/quickSearchItems';
import { OfflineIndicator } from './components/PWAInstallButton';
import { WorkspaceErrorBoundary } from './components/WorkspaceErrorBoundary';
import { attemptChunkErrorRecovery, isChunkLoadError } from './utils/chunkRecovery';

function lazyWithRetry<T extends ComponentType<any>>(
  loader: () => Promise<{ default: T }>
) {
  return lazy(async () => {
    try {
      return await loader();
    } catch (firstErr) {
      await new Promise((r) => setTimeout(r, 250));
      try {
        return await loader();
      } catch (secondErr) {
        if (isChunkLoadError(secondErr) || isChunkLoadError(firstErr)) {
          if (attemptChunkErrorRecovery()) {
            // Keep Suspense fallback active while browser reloads the fresh entry manifest
            return await new Promise<{ default: T }>(() => {});
          }
        }
        throw secondErr;
      }
    }
  });
}

const AboutModal = lazyWithRetry(() =>
  import('./components/AboutModal').then((m) => ({ default: m.AboutModal }))
);
const EscortSamplesModal = lazyWithRetry(() =>
  import('./components/EscortSamplesModal').then((m) => ({
    default: m.EscortSamplesModal,
  }))
);
const ExportModal = lazyWithRetry(() =>
  import('./components/ExportModal').then((m) => ({ default: m.ExportModal }))
);
const ProjectsModal = lazyWithRetry(() =>
  import('./components/ProjectsModal').then((m) => ({ default: m.ProjectsModal }))
);
const SaveFileAsModal = lazyWithRetry(() =>
  import('./components/SaveFileAsModal').then((m) => ({ default: m.SaveFileAsModal }))
);
const CarProfileModal = lazyWithRetry(() =>
  import('./components/CarProfileModal').then((m) => ({ default: m.CarProfileModal }))
);
const LiveCarOverviewModal = lazyWithRetry(() =>
  import('./components/LiveCarOverviewModal').then((m) => ({
    default: m.LiveCarOverviewModal,
  }))
);
const ShopMachineLibraryModal = lazyWithRetry(() =>
  import('./components/ShopMachineLibraryModal').then((m) => ({
    default: m.ShopMachineLibraryModal,
  }))
);
const QuickSearchModal = lazyWithRetry(() =>
  import('./components/QuickSearchModal').then((m) => ({
    default: m.QuickSearchModal,
  }))
);

const CageAssemblyWorkspace = lazyWithRetry(() =>
  import('./components/CageAssemblyWorkspace').then((m) => ({
    default: m.CageAssemblyWorkspace,
  }))
);
const JointProfilingWorkspace = lazyWithRetry(() =>
  import('./components/JointProfilingWorkspace').then((m) => ({
    default: m.JointProfilingWorkspace,
  }))
);
const MaterialSpecView = lazyWithRetry(() =>
  import('./components/MaterialSpecView').then((m) => ({
    default: m.MaterialSpecView,
  }))
);
const PanelFormingWorkspace = lazyWithRetry(() =>
  import('./components/PanelFormingWorkspace').then((m) => ({
    default: m.PanelFormingWorkspace,
  }))
);
const PlateRollingWorkspace = lazyWithRetry(() =>
  import('./components/PlateRollingWorkspace').then((m) => ({
    default: m.PlateRollingWorkspace,
  }))
);
const ShrinkStretchWorkspace = lazyWithRetry(() =>
  import('./components/ShrinkStretchWorkspace').then((m) => ({
    default: m.ShrinkStretchWorkspace,
  }))
);
const ToolMakingWorkspace = lazyWithRetry(() =>
  import('./components/ToolMakingWorkspace').then((m) => ({
    default: m.ToolMakingWorkspace,
  }))
);
const SolidRenderWorkspace = lazyWithRetry(() =>
  import('./components/SolidRenderWorkspace').then((m) => ({
    default: m.SolidRenderWorkspace,
  }))
);
const TorqueSpecWorkspace = lazyWithRetry(() =>
  import('./components/TorqueSpecWorkspace').then((m) => ({
    default: m.TorqueSpecWorkspace,
  }))
);
const TubeBendingWorkspace = lazyWithRetry(() =>
  import('./components/TubeBendingWorkspace').then((m) => ({
    default: m.TubeBendingWorkspace,
  }))
);
const WeldingWorkspace = lazyWithRetry(() =>
  import('./components/WeldingWorkspace').then((m) => ({
    default: m.WeldingWorkspace,
  }))
);
const DrillingWorkspace = lazyWithRetry(() =>
  import('./components/DrillingWorkspace').then((m) => ({
    default: m.DrillingWorkspace,
  }))
);
const WiringWorkspace = lazyWithRetry(() =>
  import('./components/WiringWorkspace').then((m) => ({
    default: m.WiringWorkspace,
  }))
);
const SuspensionWorkspace = lazyWithRetry(() =>
  import('./components/SuspensionWorkspace').then((m) => ({
    default: m.SuspensionWorkspace,
  }))
);
const TransmissionWorkspace = lazyWithRetry(() =>
  import('./components/TransmissionWorkspace').then((m) => ({
    default: m.TransmissionWorkspace,
  }))
);
const BrakeSystemWorkspace = lazyWithRetry(() =>
  import('./components/BrakeSystemWorkspace').then((m) => ({
    default: m.BrakeSystemWorkspace,
  }))
);
const PerformanceSimWorkspace = lazyWithRetry(() =>
  import('./components/PerformanceSimWorkspace').then((m) => ({
    default: m.PerformanceSimWorkspace,
  }))
);
const BracketDesignWorkspace = lazyWithRetry(() =>
  import('./components/BracketDesignWorkspace').then((m) => ({
    default: m.BracketDesignWorkspace,
  }))
);
const MotorsportFabWorkspace = lazyWithRetry(() =>
  import('./components/MotorsportFabWorkspace').then((m) => ({
    default: m.MotorsportFabWorkspace,
  }))
);
const EngineeringReferencesWorkspace = lazyWithRetry(() =>
  import('./components/EngineeringReferencesWorkspace').then((m) => ({
    default: m.EngineeringReferencesWorkspace,
  }))
);
const CoffeeArcadeWorkspace = lazyWithRetry(() =>
  import('./components/CoffeeArcadeWorkspace').then((m) => ({
    default: m.CoffeeArcadeWorkspace,
  }))
);
const LatheTurningWorkspace = lazyWithRetry(() =>
  import('./components/LatheTurningWorkspace').then((m) => ({
    default: m.LatheTurningWorkspace,
  }))
);
const CoachbuildingWorkspace = lazyWithRetry(() =>
  import('./components/CoachbuildingWorkspace').then((m) => ({
    default: m.CoachbuildingWorkspace,
  }))
);
const FestiveMetalcraftWorkspace = lazyWithRetry(() =>
  import('./components/FestiveMetalcraftWorkspace').then((m) => ({
    default: m.FestiveMetalcraftWorkspace,
  }))
);
const HydroformingWorkspace = lazyWithRetry(() =>
  import('./components/HydroformingWorkspace').then((m) => ({
    default: m.HydroformingWorkspace,
  }))
);
const ShopGeometryWorkspace = lazyWithRetry(() =>
  import('./components/ShopGeometryWorkspace').then((m) => ({
    default: m.ShopGeometryWorkspace,
  }))
);
const CleverTechniquesWorkspace = lazyWithRetry(() =>
  import('./components/CleverTechniquesWorkspace').then((m) => ({
    default: m.CleverTechniquesWorkspace,
  }))
);
import {
  DEFAULT_TOOLING_PROFILES,
  mergeTubeToolingProfiles,
  STANDARD_TUBE_PRESETS,
} from './data/materials';
import {
  BracketDesignInput,
  CageAssemblyInput,
  CageTemplateId,
  DrillSpeedInput,
  FastenerTorqueInput,
  JointProfileInput,
  PanelFormingInput,
  PlateRollInput,
  SheetBendInput,
  ShrinkStretchInput,
  SuspensionAnalysisInput,
  ToolMakingInput,
  TubeBendInput,
  TubeToolingProfile,
  UnitSystem,
  WeldingInput,
  WireSpecInput,
  WorkspaceTab,
} from './types/engineering';
import {
  calculateBracketDesign,
  createDefaultBracketInput,
} from './utils/bracketDesignMath';
import { calculateCageAssembly } from './utils/cageAssemblyMath';
import { extractMsukCageMetrics } from './utils/msukNcrCompliance';
import {
  buildCageGeometryFromTemplate,
  createDefaultCageDimensions,
  createDefaultCageInput,
  createDefaultEscortDimensions,
  createDefaultFiaPrimarySpec,
  createDefaultFiaSecondarySpec,
  createDefaultHaynesDimensions,
  createDefaultHaynesKitSpec,
  createDefaultHaynesSquareSpec,
  createDefaultLocostDimensions,
  createDefaultLocostKitSpec,
  createDefaultLocostSquareSpec,
  createDefaultMiataDomSpec,
  createDefaultPeugeot205Dimensions,
  createDefaultPrimarySpec,
  createDefaultRs200Dimensions,
  createDefaultRs200SquareSpec,
  createDefaultSecondarySpec,
  createDefaultSpecMiataDimensions,
  migrateLegacyEscortGr4FloorNodes,
} from './utils/cageTemplates';
import { calculateJointProfile } from './utils/jointProfileMath';
import {
  calculatePanelForming,
  createDefaultPanelFormingInput,
} from './utils/panelFormingMath';
import {
  calculatePlateRoll,
  createDefaultPlateRollInput,
} from './utils/plateRollMath';
import {
  clearLinkedProjectFile,
  downloadProjectFile,
  generateProjectId,
  getLinkedProjectFileName,
  loadActiveProjectId,
  loadProjectLibrary,
  openProjectFileDialog,
  parseUploadedProjectFile,
  readCageWorkbookChecksSnapshot,
  readEngineeringRefsSnapshot,
  readShopChecklistsSnapshot,
  readToolMakingPinsSnapshot,
  readWiringLoomSnapshot,
  safeStorageSet,
  saveActiveProjectId,
  saveProjectAsFileDialog,
  saveProjectLibrary,
  saveProjectToLinkedFile,
  SavedProjectRecord,
  writeCageWorkbookChecksSnapshot,
  writeEngineeringRefsSnapshot,
  writeShopChecklistsSnapshot,
  writeToolMakingPinsSnapshot,
  writeWiringLoomSnapshot,
} from './utils/projectStorage';
import { calculateSheetBend } from './utils/sheetBendMath';
import {
  calculateShrinkStretch,
  createDefaultShrinkStretchInput,
} from './utils/shrinkStretchMath';
import { calculateTubeBend } from './utils/tubeBendMath';
import {
  calculateToolMaking,
  convertToolMakingInputUnits,
  createDefaultToolMakingInput,
  selectToolMakingTool,
} from './utils/toolMakingMath';
import {
  calculateFastenerTorque,
  createDefaultTorqueInput,
  LUBE_COEFFICIENTS,
} from './utils/fastenerTorqueMath';
import { createDefaultWeldingInput } from './utils/weldingMath';
import { createDefaultDrillInput } from './utils/drillingMath';
import { createDefaultWireInput } from './utils/wiringMath';
import { createDefaultSuspensionInput } from './utils/suspensionMath';
import {
  createDefaultTransmissionInput,
  TransmissionWorkspaceInput,
} from './utils/transmissionMath';
import {
  createDefaultPerformanceSimInput,
  syncPerformanceInputFromCarAndTransmission,
  type PerformanceSimInput,
} from './utils/performanceSimMath';
import {
  calculateBrakeSystem,
  createDefaultBrakeSystemInput,
  syncBrakeInputFromCarProfile,
  type BrakeSystemInput,
} from './utils/brakeSystemMath';
import { buildSyncedCarSetupOverview } from './utils/carSetupOverviewMath';
import {
  applyCarProfileToCage,
  applyCarProfileToEngineeringRefs,
  applyCarProfileToSuspension,
  applyCarProfileToTransmission,
  bootstrapCarProfilesState,
  CarProfile,
  generateCarProfileId,
  saveActiveCarProfileId,
  saveCarProfileLibrary,
} from './utils/carProfileStorage';
import { createDefaultEngineeringRefState } from './utils/engineeringRefMath';
import { createDefaultRaceRallyRefState, type RaceRallyRefState } from './utils/raceRallyRefMath';
import { createDefaultExtendedRaceRallyState } from './utils/raceRallyExtendedMath';
import { createDefaultExtended2State } from './utils/raceRallyExtendedMath2';
import {
  calculateJobQuote,
  createDefaultWorkshopFabState,
} from './utils/workshopFabMath';
import { recordRecentToolId } from './utils/toolNavigationStorage';

const STORAGE_KEY = 'formmet.workspace.v4';
const REF_STORAGE_KEY = 'formmet.engineeringRefs.v4';
const TUBE_TOOLING_KEY = 'formmet.tubeTooling.v1';

function loadSavedTubeTooling(): TubeToolingProfile[] {
  try {
    const raw = window.localStorage.getItem(TUBE_TOOLING_KEY);
    if (!raw) return DEFAULT_TOOLING_PROFILES;
    return mergeTubeToolingProfiles(JSON.parse(raw));
  } catch {
    return DEFAULT_TOOLING_PROFILES;
  }
}

interface SavedWorkspaceState {
  activeTab?: WorkspaceTab;
  unit?: UnitSystem;
  sheetInput?: SheetBendInput;
  rollingInput?: PlateRollInput;
  shrinkStretchInput?: ShrinkStretchInput;
  panelFormingInput?: PanelFormingInput;
  bracketInput?: BracketDesignInput;
  toolMakingInput?: ToolMakingInput;
  torqueInput?: FastenerTorqueInput;
  weldingInput?: WeldingInput;
  drillInput?: DrillSpeedInput;
  latheTurningInput?: LatheTurningInput;
  coachbuildingState?: CoachbuildingWorkspaceState;
  festiveState?: FestiveMetalcraftWorkspaceState;
  hydroformingState?: HydroformingWorkspaceState;
  shopGeometryState?: ShopGeometryWorkspaceState;
  wireInput?: WireSpecInput;
  suspensionInput?: SuspensionAnalysisInput;
  transmissionInput?: TransmissionWorkspaceInput;
  performanceSimInput?: PerformanceSimInput;
  brakeSystemInput?: BrakeSystemInput;
  tubeInput?: TubeBendInput;
  jointInput?: JointProfileInput;
  cageInput?: CageAssemblyInput;
}

function createDefaultCoachbuildingState(): CoachbuildingWorkspaceState {
  return {
    mode: 'compound-curve',
    curveInput: createDefaultCompoundCurveInput(),
    seamInput: createDefaultEdgeSeamInput(),
    punchInput: createDefaultPunchingDieInput(),
  };
}

function normalizeCoachbuildingState(
  saved?: Partial<CoachbuildingWorkspaceState>
): CoachbuildingWorkspaceState {
  const base = createDefaultCoachbuildingState();
  if (!saved || typeof saved !== 'object') return base;
  return {
    mode:
      saved.mode === 'edge-seams' || saved.mode === 'punching-dies'
        ? saved.mode
        : 'compound-curve',
    curveInput: saved.curveInput
      ? { ...base.curveInput, ...saved.curveInput }
      : base.curveInput,
    seamInput: saved.seamInput
      ? { ...base.seamInput, ...saved.seamInput }
      : base.seamInput,
    punchInput: saved.punchInput
      ? { ...base.punchInput, ...saved.punchInput }
      : base.punchInput,
  };
}

function createDefaultFestiveState(): FestiveMetalcraftWorkspaceState {
  return {
    mode: 'folded-star',
    starInput: createDefaultFoldedStarInput(),
    treeInput: createDefaultSlottedTreeInput(),
    baubleInput: createDefaultPunchedBaubleInput(),
  };
}

function normalizeFestiveState(
  saved?: Partial<FestiveMetalcraftWorkspaceState>
): FestiveMetalcraftWorkspaceState {
  const base = createDefaultFestiveState();
  if (!saved || typeof saved !== 'object') return base;
  return {
    mode:
      saved.mode === 'slotted-tree' || saved.mode === 'punched-bauble'
        ? saved.mode
        : 'folded-star',
    starInput: saved.starInput
      ? { ...base.starInput, ...saved.starInput }
      : base.starInput,
    treeInput: saved.treeInput
      ? { ...base.treeInput, ...saved.treeInput }
      : base.treeInput,
    baubleInput: saved.baubleInput
      ? { ...base.baubleInput, ...saved.baubleInput }
      : base.baubleInput,
  };
}

function createDefaultHydroformingState(): HydroformingWorkspaceState {
  return {
    mode: 'exhaust-cone',
    coneInput: createDefaultExhaustConeHydroInput(),
    pillowInput: createDefaultPillowDomeHydroInput(),
    cavityInput: createDefaultCavityDieHydroInput(),
  };
}

function normalizeHydroformingState(
  saved?: Partial<HydroformingWorkspaceState>
): HydroformingWorkspaceState {
  const base = createDefaultHydroformingState();
  if (!saved || typeof saved !== 'object') return base;
  return {
    mode:
      saved.mode === 'pillow-dome' || saved.mode === 'cavity-die'
        ? saved.mode
        : 'exhaust-cone',
    coneInput: saved.coneInput
      ? { ...base.coneInput, ...saved.coneInput }
      : base.coneInput,
    pillowInput: saved.pillowInput
      ? { ...base.pillowInput, ...saved.pillowInput }
      : base.pillowInput,
    cavityInput: saved.cavityInput
      ? { ...base.cavityInput, ...saved.cavityInput }
      : base.cavityInput,
  };
}

function createDefaultShopGeometryState(): ShopGeometryWorkspaceState {
  return {
    mode: 'circle-center',
    circleInput: createDefaultCircleCenterInput(),
    trilatInput: createDefaultTrilaterationInput(),
    diagInput: createDefaultDiagonalRuleInput(),
    ellipseInput: createDefaultStringEllipseInput(),
    pcdInput: createDefaultDividerPcdInput(),
    tubeInput: createDefaultTubeReverseInput(),
  };
}

function normalizeShopGeometryState(
  saved?: Partial<ShopGeometryWorkspaceState>
): ShopGeometryWorkspaceState {
  const base = createDefaultShopGeometryState();
  if (!saved || typeof saved !== 'object') return base;
  const validMode =
    saved.mode === 'trilateration' ||
    saved.mode === 'diagonal-rule' ||
    saved.mode === 'string-ellipse' ||
    saved.mode === 'divider-pcd' ||
    saved.mode === 'tube-reverse' ||
    saved.mode === 'compound-mitre' ||
    saved.mode === 'check-gauges'
      ? saved.mode
      : 'circle-center';
  return {
    mode: validMode,
    circleInput: saved.circleInput
      ? { ...base.circleInput, ...saved.circleInput }
      : base.circleInput,
    trilatInput: saved.trilatInput
      ? {
          ...base.trilatInput,
          ...saved.trilatInput,
          holes: Array.isArray(saved.trilatInput.holes)
            ? saved.trilatInput.holes
            : base.trilatInput.holes,
        }
      : base.trilatInput,
    diagInput: saved.diagInput
      ? { ...base.diagInput, ...saved.diagInput }
      : base.diagInput,
    ellipseInput: saved.ellipseInput
      ? { ...base.ellipseInput, ...saved.ellipseInput }
      : base.ellipseInput,
    pcdInput: saved.pcdInput
      ? { ...base.pcdInput, ...saved.pcdInput }
      : base.pcdInput,
    tubeInput: saved.tubeInput
      ? { ...base.tubeInput, ...saved.tubeInput }
      : base.tubeInput,
    compoundInput: saved.compoundInput,
    checkGaugeInput: saved.checkGaugeInput,
  };
}

function normalizeLatheTurningInput(saved?: Partial<LatheTurningInput>): LatheTurningInput {
  const base = createDefaultLatheTurningInput();
  return saved && typeof saved === 'object' ? { ...base, ...saved } : base;
}

function loadSavedWorkspace(): SavedWorkspaceState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function createDefaultSheetInput(unit: UnitSystem): SheetBendInput {
  const s = unit === 'in' ? 1 / 25.4 : 1;
  const r = (mm: number, dec = unit === 'in' ? 3 : 2) => Number((mm * s).toFixed(dec));
  return {
    materialId: 'mild-steel-a36',
    customUtsMPa: 400,
    customYieldMPa: 250,
    customModulusGPa: 200,
    thickness: r(2.0),
    insideRadius: r(2.5),
    bendWidth: r(120, unit === 'in' ? 2 : 1),
    process: 'air',
    kFactorMode: 'auto',
    manualKFactor: 0.42,
    vDieOpening: r(16, unit === 'in' ? 2 : 1),
    autoVDie: true,
    dimensionRef: 'outside',
    flanges: [
      { id: 'f1', length: r(35, unit === 'in' ? 2 : 1), bendAngle: 90, direction: 'up' },
      { id: 'f2', length: r(70, unit === 'in' ? 2 : 1), bendAngle: 90, direction: 'up' },
      { id: 'f3', length: r(35, unit === 'in' ? 2 : 1), bendAngle: 90, direction: 'up' },
    ],
  };
}

function createDefaultTubeInput(unit: UnitSystem): TubeBendInput {
  const s = unit === 'in' ? 1 / 25.4 : 1;
  const r = (mm: number, dec = unit === 'in' ? 3 : 2) => Number((mm * s).toFixed(dec));
  const od = r(44.45);
  return {
    materialId: 'chromoly-4130',
    shape: 'round',
    outerDiameter: od,
    widthPerp: od,
    wallThickness: r(3.05),
    centerlineRadius: r(127.0, unit === 'in' ? 2 : 1),
    mandrelType: 'plug',
    bends: [
      { id: 'tb1', straightBefore: r(220, unit === 'in' ? 2 : 0), bendAngle: 90, rotationDeg: 0 },
      { id: 'tb2', straightBefore: r(180, unit === 'in' ? 2 : 0), bendAngle: 45, rotationDeg: 90 },
    ],
    trailingStraight: r(200, unit === 'in' ? 2 : 0),
    fabMethod: 'rotary-draw',
    preformed: {
      presetId: 'elbow-90-lr',
      stockAngleDeg: 90,
      stockClr: r(44.45 * 1.5),
      stockLegLength: 0,
      sawKerf: r(1.6),
      weldGap: r(1.0),
    },
    pieCut: {
      sizingMode: 'by-segments',
      segmentsPerBend: 6,
      targetAnglePerSegmentDeg: 15,
      cutStyle: 'symmetrical',
      pieClr: r(44.45 * 1.5),
      segmentTwistDeg: 0,
      sawKerf: r(1.6),
      weldGap: 0,
    },
    minClampStraight: 0,
    dieStartOffset: 0,
    springbackScale: 1.0,
    fixedStock: {
      enabled: false,
      stockLength: r(1000, unit === 'in' ? 2 : 0),
      mode: 'center',
      leftLegTarget: r(250, unit === 'in' ? 2 : 0),
    },
  };
}

function createDefaultJointInput(unit: UnitSystem): JointProfileInput {
  const s = unit === 'in' ? 1 / 25.4 : 1;
  const r = (mm: number, dec = unit === 'in' ? 3 : 2) => Number((mm * s).toFixed(dec));
  return {
    branch: {
      shape: 'round',
      height: r(44.45),
      width: r(44.45),
      wallThickness: r(3.05),
      cornerRadius: r(6),
      clockingDeg: 0,
    },
    main: {
      shape: 'round',
      height: r(50.8),
      width: r(50.8),
      wallThickness: r(3.05),
      cornerRadius: r(8),
      clockingDeg: 0,
    },
    intersectionAngleDeg: 55,
    lateralOffset: 0,
    rootGap: r(1.0),
    cutMode: 'saddle',
    weldBevelDeg: 30,
    rootLand: r(1.0),
    branchLength: r(150, unit === 'in' ? 2 : 0),
    mainLength: r(220, unit === 'in' ? 2 : 0),
    dualEndEnabled: false,
    endBRotationDeg: 90,
    overallLength: r(320, unit === 'in' ? 2 : 0),
    lengthRef: 'tip-to-tip',
    endB: {
      main: {
        shape: 'round',
        height: r(50.8),
        width: r(50.8),
        wallThickness: r(3.05),
        cornerRadius: r(8),
        clockingDeg: 0,
      },
      intersectionAngleDeg: 60,
      lateralOffset: 0,
      rootGap: r(1.0),
      cutMode: 'saddle',
      weldBevelDeg: 30,
      rootLand: r(1.0),
    },
  };
}

function normalizeSavedCageInput(
  cage: CageAssemblyInput | undefined,
  savedUnit: UnitSystem
): CageAssemblyInput {
  if (!cage) return createDefaultCageInput(savedUnit);
  const H = cage.dimensions?.height ?? (savedUnit === 'in' ? 44.1 : 1120);
  if (cage.templateId === 'escort-gr4') {
    const s = savedUnit === 'in' ? 1 / 25.4 : 1;
    const roundVal = (v: number) => Number(v.toFixed(savedUnit === 'in' ? 2 : 1));
    const targetZ = roundVal(H * 0.515);
    const axRef = cage.nodes.find((n) => n.id === 'AXB_L');
    const axleX = axRef ? axRef.x : roundVal(-(cage.dimensions?.rearLength ?? 1000 * s));
    const axleZ = axRef ? axRef.z : roundVal(175 * s);
    const rearClearX = roundVal(axleX - 155 * s);

    const needsStrutFix = cage.nodes.some(
      (n) => (n.id === 'STL' || n.id === 'STR') && n.z > H * 0.58
    );
    const needsPanhardFix = cage.nodes.some(
      (n) =>
        ((n.id === 'PR_CH' || n.id === 'PR_AX') && n.x > axleX - 130 * s) ||
        (n.id === 'PR_AX' && (n.y >= 0 || Math.abs(n.y) > 315 * s || Math.abs(n.y) < 220 * s))
    );
    const needsWattsFix = cage.nodes.some(
      (n) =>
        (n.id === 'WL_CH_L' ||
          n.id === 'WL_CH_R' ||
          n.id === 'WL_PIV' ||
          n.id === 'WL_TOP' ||
          n.id === 'WL_BOT') &&
        n.x > axleX - 135 * s
    );

    const floorMigration = migrateLegacyEscortGr4FloorNodes(cage, savedUnit);
    const baseNodes = floorMigration.nodes;

    const normalizedRearSpring = cage.escortRearSpring ?? 'coilover-4link';
    const normalizedFront = cage.escortFrontLocate ?? 'compression-strut';
    const normalizedEngine = cage.escortEnginePreset ?? 'ford-bda-zf';
    const normalizedGearbox = cage.escortGearboxOption ?? 'matched-default';
    const normalizedPedalBox = cage.escortPedalBox ?? 'floor-bias';
    const normalizedBrakeSystem = cage.escortBrakeSystem ?? 'twin-bias-cylinders';
    const normalizedExhaustRoute = cage.escortExhaustRoute ?? 'over-axle-lh';
    const normalizedExhaustMuffler = cage.escortExhaustMuffler ?? 'resonator-plus-rear';
    const normalizedExhaustPlacement = cage.escortExhaustPlacement ?? 'boot-recess-lh';
    const normalizedExhaustFlexJoint = cage.escortExhaustFlexJoint ?? 'none';
    const normalizedPropshaftSpec = cage.escortPropshaftSpec ?? 'one-piece-hd-steel';
    const normalizedDrivelineAngle = cage.escortDrivelineAngle ?? 'matched-parallel';
    if (
      floorMigration.changed ||
      needsStrutFix ||
      needsPanhardFix ||
      needsWattsFix ||
      cage.escortRearSpring !== normalizedRearSpring ||
      cage.escortFrontLocate !== normalizedFront ||
      cage.escortEnginePreset !== normalizedEngine ||
      cage.escortGearboxOption !== normalizedGearbox ||
      cage.escortPedalBox !== normalizedPedalBox ||
      cage.escortBrakeSystem !== normalizedBrakeSystem ||
      cage.escortExhaustRoute !== normalizedExhaustRoute ||
      cage.escortExhaustMuffler !== normalizedExhaustMuffler ||
      cage.escortExhaustPlacement !== normalizedExhaustPlacement ||
      cage.escortExhaustFlexJoint !== normalizedExhaustFlexJoint ||
      cage.escortPropshaftSpec !== normalizedPropshaftSpec ||
      cage.escortDrivelineAngle !== normalizedDrivelineAngle
    ) {
      return {
        ...cage,
        escortRearSpring: normalizedRearSpring,
        escortFrontLocate: normalizedFront,
        escortEnginePreset: normalizedEngine,
        escortGearboxOption: normalizedGearbox,
        escortPedalBox: normalizedPedalBox,
        escortBrakeSystem: normalizedBrakeSystem,
        escortExhaustRoute: normalizedExhaustRoute,
        escortExhaustMuffler: normalizedExhaustMuffler,
        escortExhaustPlacement: normalizedExhaustPlacement,
        escortExhaustFlexJoint: normalizedExhaustFlexJoint,
        escortPropshaftSpec: normalizedPropshaftSpec,
        escortDrivelineAngle: normalizedDrivelineAngle,
        nodes: baseNodes.map((n) => {
          if (needsStrutFix && (n.id === 'STL' || n.id === 'STR')) {
            return { ...n, z: targetZ };
          }
          if (needsPanhardFix && n.id === 'PR_CH') {
            return { ...n, x: rearClearX, y: roundVal(450 * s), z: roundVal(axleZ + 12 * s) };
          }
          if (needsPanhardFix && n.id === 'PR_AX') {
            return { ...n, x: rearClearX, y: roundVal(-265 * s), z: roundVal(axleZ + 4 * s) };
          }
          if (needsWattsFix) {
            if (n.id === 'WL_CH_L') return { ...n, x: rearClearX, z: roundVal(axleZ + 68 * s) };
            if (n.id === 'WL_CH_R') return { ...n, x: rearClearX, z: roundVal(axleZ - 68 * s) };
            if (n.id === 'WL_PIV' || n.id === 'WL_TOP' || n.id === 'WL_BOT') {
              return { ...n, x: rearClearX };
            }
          }
          return n;
        }),
      };
    }
  } else if (cage.templateId === 'peugeot-205-pts') {
    const targetZ = Number((H * 0.455).toFixed(savedUnit === 'in' ? 2 : 1));
    const needsFix = cage.nodes.some(
      (n) => (n.id === 'STL' || n.id === 'STR') && n.z > H * 0.50
    );
    if (needsFix) {
      return {
        ...cage,
        nodes: cage.nodes.map((n) =>
          n.id === 'STL' || n.id === 'STR' ? { ...n, z: targetZ } : n
        ),
      };
    }
  }
  return cage;
}

function createCageInputForTemplate(
  templateId: CageTemplateId,
  unit: UnitSystem,
  projectNameOverride?: string
): CageAssemblyInput {
  let dims = createDefaultEscortDimensions(unit);
  let primarySpec = createDefaultFiaPrimarySpec(unit);
  let secondarySpec = createDefaultFiaSecondarySpec(unit);
  let kitSpec: ReturnType<typeof createDefaultHaynesKitSpec> | undefined = undefined;
  let pClr = 135;
  let sClr = 120;

  if (templateId === 'peugeot-205-pts') {
    dims = createDefaultPeugeot205Dimensions(unit);
  } else if (templateId === 'spec-miata') {
    dims = createDefaultSpecMiataDimensions(unit);
    primarySpec = createDefaultMiataDomSpec(unit);
    secondarySpec = createDefaultMiataDomSpec(unit);
    pClr = 114.3;
    sClr = 114.3;
  } else if (templateId === 'haynes-roadster') {
    dims = createDefaultHaynesDimensions(unit);
    secondarySpec = createDefaultHaynesSquareSpec(unit);
    kitSpec = createDefaultHaynesKitSpec(unit);
    sClr = 65;
  } else if (templateId === 'locost-chassis') {
    dims = createDefaultLocostDimensions(unit);
    primarySpec = createDefaultPrimarySpec(unit);
    secondarySpec = createDefaultLocostSquareSpec(unit);
    kitSpec = createDefaultLocostKitSpec(unit);
    sClr = 65;
  } else if (templateId === 'rs200-spaceframe') {
    dims = createDefaultRs200Dimensions(unit);
    secondarySpec = createDefaultRs200SquareSpec(unit);
    sClr = 65;
  } else if (templateId === 'fia-6pt' || templateId === 'street-4pt') {
    dims = createDefaultCageDimensions(unit);
  } else if (templateId === 'scca-6pt' || templateId === 'offroad-buggy') {
    dims = createDefaultCageDimensions(unit);
    primarySpec = createDefaultPrimarySpec(unit);
    secondarySpec = createDefaultSecondarySpec(unit);
    pClr = 139.7;
    sClr = 114.3;
  }

  const built = buildCageGeometryFromTemplate(
    templateId,
    dims,
    primarySpec,
    secondarySpec,
    unit,
    pClr,
    sClr,
    kitSpec,
    templateId === 'escort-gr4' ? '5-link-panhard' : '5-link-panhard',
    templateId === 'escort-gr4' ? 'coilover-4link' : 'coilover-4link'
  );

  return {
    templateId,
    projectName: projectNameOverride?.trim() || built.projectName,
    ruleStandard: built.ruleStandard,
    primarySpec,
    secondarySpec,
    stockStickLength: unit === 'in' ? 240 : 6000,
    sawKerf: unit === 'in' ? 0.094 : 2.4,
    weldGap: unit === 'in' ? 0.04 : 1.0,
    dimensions: dims,
    nodes: built.nodes,
    members: built.members,
    kitSpec: built.kitSpec,
    escortRearSpring: templateId === 'escort-gr4' ? 'coilover-4link' : undefined,
    escortRearLinkage: templateId === 'escort-gr4' ? '5-link-panhard' : undefined,
    escortFrontLocate: templateId === 'escort-gr4' ? 'compression-strut' : undefined,
    escortEnginePreset: templateId === 'escort-gr4' ? 'ford-bda-zf' : undefined,
    escortGearboxOption: templateId === 'escort-gr4' ? 'matched-default' : undefined,
    escortPedalBox: templateId === 'escort-gr4' ? 'floor-bias' : undefined,
    escortBrakeSystem: templateId === 'escort-gr4' ? 'twin-bias-cylinders' : undefined,
    escortExhaustRoute: templateId === 'escort-gr4' ? 'over-axle-lh' : undefined,
    escortExhaustMuffler: templateId === 'escort-gr4' ? 'resonator-plus-rear' : undefined,
    escortExhaustPlacement: templateId === 'escort-gr4' ? 'boot-recess-lh' : undefined,
    escortExhaustFlexJoint: templateId === 'escort-gr4' ? 'none' : undefined,
    escortPropshaftSpec: templateId === 'escort-gr4' ? 'one-piece-hd-steel' : undefined,
    escortDrivelineAngle: templateId === 'escort-gr4' ? 'matched-parallel' : undefined,
  };
}

function bootstrapProjectsState(): {
  projects: SavedProjectRecord[];
  activeProjectId: string;
} {
  const existing = loadProjectLibrary();
  if (existing.length > 0) {
    const normalized = existing.map((proj) => ({
      ...proj,
      rollingInput: proj.rollingInput ?? createDefaultPlateRollInput(proj.unit),
      shrinkStretchInput:
        proj.shrinkStretchInput ?? createDefaultShrinkStretchInput(proj.unit),
      panelFormingInput:
        proj.panelFormingInput ?? createDefaultPanelFormingInput(proj.unit),
      bracketInput:
        proj.bracketInput ?? createDefaultBracketInput(proj.unit),
      toolMakingInput: (() => {
        const tm = proj.toolMakingInput ?? createDefaultToolMakingInput(proj.unit);
        if (tm.toolId === 'bench-lever-shear' && tm.extParams) {
          const lr = Number(tm.extParams.linkageRatio);
          if (lr === 2.2 || lr === 2.8) {
            return {
              ...tm,
              extParams: {
                ...tm.extParams,
                linkageRatio: lr === 2.8 ? 18.0 : 11.0,
              },
            };
          }
        }
        return tm;
      })(),
      weldingInput: proj.weldingInput ?? createDefaultWeldingInput(),
      drillInput: proj.drillInput ?? createDefaultDrillInput(),
      latheTurningInput: normalizeLatheTurningInput(proj.latheTurningInput),
      coachbuildingState: normalizeCoachbuildingState(proj.coachbuildingState),
      festiveState: normalizeFestiveState(proj.festiveState),
      hydroformingState: normalizeHydroformingState(proj.hydroformingState),
      shopGeometryState: normalizeShopGeometryState(proj.shopGeometryState),
      wireInput: proj.wireInput ?? createDefaultWireInput(),
      suspensionInput: proj.suspensionInput ?? createDefaultSuspensionInput(),
      transmissionInput: proj.transmissionInput ?? createDefaultTransmissionInput(),
      performanceSimInput: proj.performanceSimInput ?? createDefaultPerformanceSimInput(),
      brakeSystemInput: proj.brakeSystemInput ?? createDefaultBrakeSystemInput(),
      cageInput: normalizeSavedCageInput(proj.cageInput, proj.unit),
    }));
    const savedActiveId = loadActiveProjectId();
    const validActive =
      normalized.find((p) => p.id === savedActiveId)?.id ?? normalized[0].id;
    return { projects: normalized, activeProjectId: validActive };
  }

  const legacy = loadSavedWorkspace();
  const initialUnit: UnitSystem = legacy.unit === 'in' ? 'in' : 'mm';
  const initialCage = normalizeSavedCageInput(legacy.cageInput, initialUnit);
  const now = new Date().toISOString();
  const initialProject: SavedProjectRecord = {
    id: generateProjectId(),
    name: initialCage.projectName?.trim() || 'Escort Mk1/Mk2 Group 4',
    createdAt: now,
    updatedAt: now,
    activeTab: legacy.activeTab ?? 'sheet',
    unit: initialUnit,
    sheetInput: legacy.sheetInput ?? createDefaultSheetInput(initialUnit),
    rollingInput: legacy.rollingInput ?? createDefaultPlateRollInput(initialUnit),
    shrinkStretchInput:
      legacy.shrinkStretchInput ?? createDefaultShrinkStretchInput(initialUnit),
    panelFormingInput:
      legacy.panelFormingInput ?? createDefaultPanelFormingInput(initialUnit),
    bracketInput:
      legacy.bracketInput ?? createDefaultBracketInput(initialUnit),
    toolMakingInput:
      legacy.toolMakingInput ?? createDefaultToolMakingInput(initialUnit),
    weldingInput: legacy.weldingInput ?? createDefaultWeldingInput(),
    drillInput: legacy.drillInput ?? createDefaultDrillInput(),
    latheTurningInput: normalizeLatheTurningInput(legacy.latheTurningInput),
    coachbuildingState: normalizeCoachbuildingState(legacy.coachbuildingState),
    festiveState: normalizeFestiveState(legacy.festiveState),
    hydroformingState: normalizeHydroformingState(legacy.hydroformingState),
    shopGeometryState: normalizeShopGeometryState(legacy.shopGeometryState),
    wireInput: legacy.wireInput ?? createDefaultWireInput(),
    suspensionInput: legacy.suspensionInput ?? createDefaultSuspensionInput(),
    transmissionInput: legacy.transmissionInput ?? createDefaultTransmissionInput(),
    performanceSimInput: legacy.performanceSimInput ?? createDefaultPerformanceSimInput(),
    brakeSystemInput: legacy.brakeSystemInput ?? createDefaultBrakeSystemInput(),
    tubeInput: legacy.tubeInput ?? createDefaultTubeInput(initialUnit),
    jointInput: legacy.jointInput ?? createDefaultJointInput(initialUnit),
    cageInput: initialCage,
  };
  saveProjectLibrary([initialProject]);
  saveActiveProjectId(initialProject.id);
  return { projects: [initialProject], activeProjectId: initialProject.id };
}

export default function App() {
  const [initialBoot] = useState(() => bootstrapProjectsState());
  const [projects, setProjects] = useState<SavedProjectRecord[]>(initialBoot.projects);
  const [activeProjectId, setActiveProjectId] = useState<string>(initialBoot.activeProjectId);

  const initialActive =
    initialBoot.projects.find((p) => p.id === initialBoot.activeProjectId) ??
    initialBoot.projects[0];

  const [activeTab, setActiveTab] = useState<WorkspaceTab>(initialActive.activeTab);
  const [unit, setUnit] = useState<UnitSystem>(initialActive.unit);
  const [exportOpen, setExportOpen] = useState(false);
  const [escortSamplesOpen, setEscortSamplesOpen] = useState(false);
  const [aboutOpen, setAboutOpen] = useState(false);
  const [projectsModalMode, setProjectsModalMode] = useState<ProjectsModalMode | null>(null);
  const [saveAsModalOpen, setSaveAsModalOpen] = useState(false);
  const [fileBindVersion, setFileBindVersion] = useState(0);
  const [justSaved, setJustSaved] = useState(false);
  const saveTimerRef = useRef<number | null>(null);
  const quickOpenFileRef = useRef<HTMLInputElement | null>(null);
  const saveShortcutRef = useRef<(shiftKey: boolean) => void>(() => {});

  // Active Car Profile & Workshop Garage
  const [initialCarBoot] = useState(() => bootstrapCarProfilesState());
  const [carProfiles, setCarProfiles] = useState<CarProfile[]>(initialCarBoot.profiles);
  const [activeCarProfileId, setActiveCarProfileId] = useState<string>(initialCarBoot.activeId);
  const [carProfileOpen, setCarProfileOpen] = useState(false);
  const [carOverviewOpen, setCarOverviewOpen] = useState(false);
  const [shopLibraryOpen, setShopLibraryOpen] = useState(false);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const suppressDirtyRef = useRef(true);
  const suppressPersistTimestampRef = useRef(false);
  const [folderSyncState, setFolderSyncState] = useState<FolderSyncUiState>(() => {
    const caps = getFolderSyncCapabilities();
    return {
      mode: caps.mode,
      inCrossOriginIframe: caps.inCrossOriginIframe,
      permission: 'unlinked',
      folderName: null,
      folderPath: null,
      autoSync: loadFolderAutoSyncPreference(),
      isSyncing: false,
      lastSyncedAt: loadLastFolderSyncTime(),
      lastSummary: null,
      lastNotice: null,
      error: null,
    };
  });
  const folderSyncBusyRef = useRef(false);
  const lastFolderSyncSignatureRef = useRef<string>('');
  const projectsRef = useRef(projects);
  projectsRef.current = projects;
  const carProfilesRef = useRef(carProfiles);
  carProfilesRef.current = carProfiles;
  const activeProjectIdRef = useRef(activeProjectId);
  activeProjectIdRef.current = activeProjectId;
  const [carSyncVersion, setCarSyncVersion] = useState(0);
  const [carSyncToast, setCarSyncToast] = useState<string | null>(null);
  const [carSyncBackup, setCarSyncBackup] = useState<{
    profileName: string;
    summary: string;
    suspensionInput: SuspensionAnalysisInput;
    transmissionInput: TransmissionWorkspaceInput;
    performanceSimInput: PerformanceSimInput;
    brakeSystemInput: BrakeSystemInput;
    cageInput: CageAssemblyInput;
    refsSnapshot: Record<string, unknown> | undefined;
  } | null>(null);
  const [storageWarning, setStorageWarning] = useState<{ level: 'warning' | 'error'; message: string } | null>(null);
  const carToastTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const onStorageWarning = (e: Event) => {
      const detail = (e as CustomEvent<{ level: 'warning' | 'error'; message: string }>).detail;
      if (detail?.message) setStorageWarning(detail);
    };
    window.addEventListener('formmet:storage-warning', onStorageWarning);
    return () => window.removeEventListener('formmet:storage-warning', onStorageWarning);
  }, []);

  // Quick Search (Ctrl+K) & Ref Deep-Link Navigation
  const [quickSearchOpen, setQuickSearchOpen] = useState(false);
  const [requestedRefTool, setRequestedRefTool] = useState<{
    toolId: string;
    seq: number;
  } | null>(null);
  const [requestedFabTool, setRequestedFabTool] = useState<{
    toolId: MotorsportFabToolId;
    seq: number;
  } | null>(null);

  const activeCarProfile = useMemo(
    () => carProfiles.find((p) => p.id === activeCarProfileId) ?? carProfiles[0],
    [carProfiles, activeCarProfileId]
  );

  const [sheetInput, setSheetInput] = useState<SheetBendInput>(initialActive.sheetInput);
  const [rollingInput, setRollingInput] = useState<PlateRollInput>(
    initialActive.rollingInput ?? createDefaultPlateRollInput(initialActive.unit)
  );
  const [shrinkStretchInput, setShrinkStretchInput] = useState<ShrinkStretchInput>(
    initialActive.shrinkStretchInput ?? createDefaultShrinkStretchInput(initialActive.unit)
  );
  const [panelFormingInput, setPanelFormingInput] = useState<PanelFormingInput>(
    initialActive.panelFormingInput ?? createDefaultPanelFormingInput(initialActive.unit)
  );
  const [bracketInput, setBracketInput] = useState<BracketDesignInput>(
    initialActive.bracketInput ?? createDefaultBracketInput(initialActive.unit)
  );
  const [toolMakingInput, setToolMakingInput] = useState<ToolMakingInput>(
    initialActive.toolMakingInput ?? createDefaultToolMakingInput(initialActive.unit)
  );
  const [torqueInput, setTorqueInput] = useState<FastenerTorqueInput>(() => {
    const legacy = loadSavedWorkspace();
    return legacy.torqueInput ?? createDefaultTorqueInput(initialActive.unit === 'in' ? 'imperial' : 'metric');
  });
  const [weldingInput, setWeldingInput] = useState<WeldingInput>(() => {
    if (initialActive.weldingInput) return initialActive.weldingInput;
    const legacy = loadSavedWorkspace();
    return legacy.weldingInput ?? createDefaultWeldingInput();
  });
  const [drillInput, setDrillInput] = useState<DrillSpeedInput>(() => {
    if (initialActive.drillInput) return initialActive.drillInput;
    const legacy = loadSavedWorkspace();
    return legacy.drillInput ?? createDefaultDrillInput();
  });
  const [latheTurningInput, setLatheTurningInput] = useState<LatheTurningInput>(() => {
    if (initialActive.latheTurningInput) return normalizeLatheTurningInput(initialActive.latheTurningInput);
    const legacy = loadSavedWorkspace();
    return normalizeLatheTurningInput(legacy.latheTurningInput);
  });
  const [coachbuildingState, setCoachbuildingState] = useState<CoachbuildingWorkspaceState>(() => {
    if (initialActive.coachbuildingState) return normalizeCoachbuildingState(initialActive.coachbuildingState);
    const legacy = loadSavedWorkspace();
    return normalizeCoachbuildingState(legacy.coachbuildingState);
  });
  const [festiveState, setFestiveState] = useState<FestiveMetalcraftWorkspaceState>(() => {
    if (initialActive.festiveState) return normalizeFestiveState(initialActive.festiveState);
    const legacy = loadSavedWorkspace();
    return normalizeFestiveState(legacy.festiveState);
  });
  const [hydroformingState, setHydroformingState] = useState<HydroformingWorkspaceState>(() => {
    if (initialActive.hydroformingState) return normalizeHydroformingState(initialActive.hydroformingState);
    const legacy = loadSavedWorkspace();
    return normalizeHydroformingState(legacy.hydroformingState);
  });
  const [shopGeometryState, setShopGeometryState] = useState<ShopGeometryWorkspaceState>(() => {
    if (initialActive.shopGeometryState) return normalizeShopGeometryState(initialActive.shopGeometryState);
    const legacy = loadSavedWorkspace();
    return normalizeShopGeometryState(legacy.shopGeometryState);
  });
  const [wireInput, setWireInput] = useState<WireSpecInput>(() => {
    if (initialActive.wireInput) return initialActive.wireInput;
    const legacy = loadSavedWorkspace();
    return legacy.wireInput ?? createDefaultWireInput();
  });
  const [suspensionInput, setSuspensionInput] = useState<SuspensionAnalysisInput>(() => {
    if (initialActive.suspensionInput) return initialActive.suspensionInput;
    const legacy = loadSavedWorkspace();
    return legacy.suspensionInput ?? createDefaultSuspensionInput();
  });
  const [transmissionInput, setTransmissionInput] = useState<TransmissionWorkspaceInput>(() => {
    if (initialActive.transmissionInput) return initialActive.transmissionInput;
    const legacy = loadSavedWorkspace();
    return legacy.transmissionInput ?? createDefaultTransmissionInput();
  });
  const [performanceSimInput, setPerformanceSimInput] = useState<PerformanceSimInput>(() => {
    if (initialActive.performanceSimInput) return initialActive.performanceSimInput;
    const legacy = loadSavedWorkspace();
    return legacy.performanceSimInput ?? createDefaultPerformanceSimInput();
  });
  const [brakeSystemInput, setBrakeSystemInput] = useState<BrakeSystemInput>(() => {
    if (initialActive.brakeSystemInput) return initialActive.brakeSystemInput;
    const legacy = loadSavedWorkspace();
    return legacy.brakeSystemInput ?? createDefaultBrakeSystemInput();
  });
  const [tubeInput, setTubeInput] = useState<TubeBendInput>(initialActive.tubeInput);
  const [jointInput, setJointInput] = useState<JointProfileInput>(initialActive.jointInput);
  const [cageInput, setCageInput] = useState<CageAssemblyInput>(initialActive.cageInput);

  // Track unsaved workspace changes cleanly (reset on save or project switch)
  useEffect(() => {
    suppressDirtyRef.current = true;
    setHasUnsavedChanges(false);
  }, [activeProjectId]);

  useEffect(() => {
    if (suppressDirtyRef.current) {
      suppressDirtyRef.current = false;
      return;
    }
    setHasUnsavedChanges(true);
  }, [
    unit,
    sheetInput,
    rollingInput,
    shrinkStretchInput,
    panelFormingInput,
    bracketInput,
    toolMakingInput,
    torqueInput,
    weldingInput,
    drillInput,
    latheTurningInput,
    coachbuildingState,
    festiveState,
    hydroformingState,
    shopGeometryState,
    wireInput,
    suspensionInput,
    transmissionInput,
    performanceSimInput,
    brakeSystemInput,
    tubeInput,
    jointInput,
    cageInput,
  ]);

  const handleSelectTab = (tab: WorkspaceTab) => {
    setActiveTab(tab);
    recordRecentToolId(`tab-${tab}`);
  };

  // Per-workspace Undo / Redo history (Ctrl+Z / Ctrl+Y / Cmd+Shift+Z)
  const historyRef = useRef<
    Partial<Record<WorkspaceTab, { past: unknown[]; future: unknown[]; current: unknown }>>
  >({});
  const skipHistoryRef = useRef<Partial<Record<WorkspaceTab, boolean>>>({});
  const [, setHistoryTick] = useState(0);
  const undoShortcutRef = useRef<() => void>(() => {});
  const redoShortcutRef = useRef<() => void>(() => {});

  const getTabInputValue = (tab: WorkspaceTab): unknown => {
    switch (tab) {
      case 'sheet':
        return sheetInput;
      case 'rolling':
        return rollingInput;
      case 'shrink-stretch':
        return shrinkStretchInput;
      case 'panel-forming':
        return panelFormingInput;
      case 'coachbuilding':
        return coachbuildingState;
      case 'festive-fab':
        return festiveState;
      case 'hydroforming':
        return hydroformingState;
      case 'brackets':
        return bracketInput;
      case 'tool-making':
        return toolMakingInput;
      case 'torque':
        return torqueInput;
      case 'welding':
        return weldingInput;
      case 'drilling':
        return drillInput;
      case 'lathe-turning':
        return latheTurningInput;
      case 'shop-geometry':
        return shopGeometryState;
      case 'wiring':
        return wireInput;
      case 'suspension':
        return suspensionInput;
      case 'brakes':
        return brakeSystemInput;
      case 'transmission':
        return transmissionInput;
      case 'performance':
        return performanceSimInput;
      case 'tube':
        return tubeInput;
      case 'joint':
        return jointInput;
      case 'cage':
        return cageInput;
      default:
        return undefined;
    }
  };

  const applyTabInputValue = (tab: WorkspaceTab, value: unknown) => {
    switch (tab) {
      case 'sheet':
        setSheetInput(value as SheetBendInput);
        break;
      case 'rolling':
        setRollingInput(value as PlateRollInput);
        break;
      case 'shrink-stretch':
        setShrinkStretchInput(value as ShrinkStretchInput);
        break;
      case 'panel-forming':
        setPanelFormingInput(value as PanelFormingInput);
        break;
      case 'coachbuilding':
        setCoachbuildingState(value as CoachbuildingWorkspaceState);
        break;
      case 'festive-fab':
        setFestiveState(value as FestiveMetalcraftWorkspaceState);
        break;
      case 'hydroforming':
        setHydroformingState(value as HydroformingWorkspaceState);
        break;
      case 'brackets':
        setBracketInput(value as BracketDesignInput);
        break;
      case 'tool-making':
        setToolMakingInput(value as ToolMakingInput);
        break;
      case 'torque':
        setTorqueInput(value as FastenerTorqueInput);
        break;
      case 'welding':
        setWeldingInput(value as WeldingInput);
        break;
      case 'drilling':
        setDrillInput(value as DrillSpeedInput);
        break;
      case 'lathe-turning':
        setLatheTurningInput(value as LatheTurningInput);
        break;
      case 'shop-geometry':
        setShopGeometryState(value as ShopGeometryWorkspaceState);
        break;
      case 'wiring':
        setWireInput(value as WireSpecInput);
        break;
      case 'suspension':
        setSuspensionInput(value as SuspensionAnalysisInput);
        break;
      case 'brakes':
        setBrakeSystemInput(value as BrakeSystemInput);
        break;
      case 'transmission':
        setTransmissionInput(value as TransmissionWorkspaceInput);
        break;
      case 'performance':
        setPerformanceSimInput(value as PerformanceSimInput);
        break;
      case 'tube':
        setTubeInput(value as TubeBendInput);
        break;
      case 'joint':
        setJointInput(value as JointProfileInput);
        break;
      case 'cage':
        setCageInput(value as CageAssemblyInput);
        break;
      default:
        break;
    }
  };

  const currentActiveInputVal = getTabInputValue(activeTab);

  const pendingHistoryRef = useRef<{
    tab: WorkspaceTab;
    anchor: unknown;
    latest: unknown;
    timer: number;
  } | null>(null);

  const flushPendingHistory = (onlyTab?: WorkspaceTab) => {
    const pending = pendingHistoryRef.current;
    if (!pending) return;
    if (onlyTab && pending.tab !== onlyTab) return;
    window.clearTimeout(pending.timer);
    pendingHistoryRef.current = null;
    const entry = historyRef.current[pending.tab];
    if (!entry) return;
    try {
      if (JSON.stringify(pending.anchor) === JSON.stringify(pending.latest)) {
        entry.current = pending.latest;
        setHistoryTick((v) => v + 1);
        return;
      }
    } catch {
      // Fall through and record snapshot if stringify fails
    }
    entry.past = [...entry.past.slice(-29), pending.anchor];
    entry.future = [];
    entry.current = pending.latest;
    setHistoryTick((v) => v + 1);
  };

  useEffect(() => {
    flushPendingHistory();
  }, [activeTab]);

  useEffect(() => {
    if (currentActiveInputVal === undefined) return;
    const entry = historyRef.current[activeTab];
    if (!entry) {
      historyRef.current[activeTab] = {
        past: [],
        future: [],
        current: currentActiveInputVal,
      };
      setHistoryTick((v) => v + 1);
      return;
    }
    if (skipHistoryRef.current[activeTab]) {
      skipHistoryRef.current[activeTab] = false;
      if (pendingHistoryRef.current?.tab === activeTab) {
        window.clearTimeout(pendingHistoryRef.current.timer);
        pendingHistoryRef.current = null;
      }
      entry.current = currentActiveInputVal;
      setHistoryTick((v) => v + 1);
      return;
    }
    if (Object.is(entry.current, currentActiveInputVal)) return;
    if (
      pendingHistoryRef.current?.tab === activeTab &&
      Object.is(pendingHistoryRef.current.latest, currentActiveInputVal)
    ) {
      return;
    }

    const anchor =
      pendingHistoryRef.current?.tab === activeTab
        ? pendingHistoryRef.current.anchor
        : entry.current;
    if (pendingHistoryRef.current) {
      window.clearTimeout(pendingHistoryRef.current.timer);
    }
    const targetTab = activeTab;
    const latest = currentActiveInputVal;
    const timer = window.setTimeout(() => {
      pendingHistoryRef.current = null;
      const targetEntry = historyRef.current[targetTab];
      if (!targetEntry) return;
      try {
        if (JSON.stringify(anchor) === JSON.stringify(latest)) {
          targetEntry.current = latest;
          setHistoryTick((v) => v + 1);
          return;
        }
      } catch {
        // Fall through
      }
      targetEntry.past = [...targetEntry.past.slice(-29), anchor];
      targetEntry.future = [];
      targetEntry.current = latest;
      setHistoryTick((v) => v + 1);
    }, 350);

    pendingHistoryRef.current = {
      tab: targetTab,
      anchor,
      latest,
      timer,
    };
    setHistoryTick((v) => v + 1);
  }, [activeTab, currentActiveInputVal]);

  const handleUndo = (withToast = false) => {
    flushPendingHistory(activeTab);
    const entry = historyRef.current[activeTab];
    if (!entry || entry.past.length === 0) return;
    const previous = entry.past[entry.past.length - 1];
    entry.past = entry.past.slice(0, -1);
    entry.future = [entry.current, ...entry.future.slice(0, 29)];
    entry.current = previous;
    skipHistoryRef.current[activeTab] = true;
    applyTabInputValue(activeTab, previous);
    setHistoryTick((v) => v + 1);
    if (withToast) {
      setCarSyncBackup(null);
      showStatusToast('Undid change', 1500);
    }
  };

  const handleRedo = (withToast = false) => {
    flushPendingHistory(activeTab);
    const entry = historyRef.current[activeTab];
    if (!entry || entry.future.length === 0) return;
    const nextVal = entry.future[0];
    entry.future = entry.future.slice(1);
    entry.past = [...entry.past.slice(-29), entry.current];
    entry.current = nextVal;
    skipHistoryRef.current[activeTab] = true;
    applyTabInputValue(activeTab, nextVal);
    setHistoryTick((v) => v + 1);
    if (withToast) {
      setCarSyncBackup(null);
      showStatusToast('Redid change', 1500);
    }
  };

  undoShortcutRef.current = () => handleUndo(true);
  redoShortcutRef.current = () => handleRedo(true);

  const activeHistoryEntry = historyRef.current[activeTab];
  const canUndo = Boolean(
    (activeHistoryEntry && activeHistoryEntry.past.length > 0) ||
      pendingHistoryRef.current?.tab === activeTab
  );
  const canRedo = Boolean(activeHistoryEntry && activeHistoryEntry.future.length > 0);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && !e.altKey && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setQuickSearchOpen((prev) => !prev);
      } else if ((e.ctrlKey || e.metaKey) && !e.altKey && e.key.toLowerCase() === 's') {
        e.preventDefault();
        saveShortcutRef.current(e.shiftKey);
      } else if ((e.ctrlKey || e.metaKey) && !e.altKey) {
        const key = e.key.toLowerCase();
        if (key !== 'z' && key !== 'y') return;
        const activeEl = document.activeElement as HTMLElement | null;
        if (activeEl) {
          const tag = activeEl.tagName;
          const inputType = tag === 'INPUT' ? (activeEl as HTMLInputElement).type : '';
          if (
            tag === 'TEXTAREA' ||
            activeEl.isContentEditable ||
            (tag === 'INPUT' &&
              ['text', 'search', 'email', 'url', 'password'].includes(inputType))
          ) {
            return;
          }
        }
        e.preventDefault();
        if (key === 'y' || (key === 'z' && e.shiftKey)) {
          redoShortcutRef.current();
        } else {
          undoShortcutRef.current();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      if (saveTimerRef.current !== null) {
        window.clearTimeout(saveTimerRef.current);
      }
      if (carToastTimerRef.current !== null) {
        window.clearTimeout(carToastTimerRef.current);
      }
      if (pendingHistoryRef.current !== null) {
        window.clearTimeout(pendingHistoryRef.current.timer);
      }
    };
  }, []);

  const persistTimerRef = useRef<number | null>(null);
  const pendingPersistFnRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    const flushPersist = () => {
      if (persistTimerRef.current !== null) {
        window.clearTimeout(persistTimerRef.current);
        persistTimerRef.current = null;
        pendingPersistFnRef.current?.();
        pendingPersistFnRef.current = null;
      }
    };
    const onVisibilityChange = () => {
      if (document.visibilityState === 'hidden') flushPersist();
    };
    window.addEventListener('pagehide', flushPersist);
    window.addEventListener('beforeunload', flushPersist);
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      flushPersist();
      window.removeEventListener('pagehide', flushPersist);
      window.removeEventListener('beforeunload', flushPersist);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, []);

  useEffect(() => {
    const persistNow = () => {
      safeStorageSet(
        STORAGE_KEY,
        JSON.stringify({
          activeTab,
          unit,
          sheetInput,
          rollingInput,
          shrinkStretchInput,
          panelFormingInput,
          bracketInput,
          toolMakingInput,
          torqueInput,
          weldingInput,
          drillInput,
          latheTurningInput,
          coachbuildingState,
          festiveState,
          hydroformingState,
          shopGeometryState,
          wireInput,
          suspensionInput,
          transmissionInput,
          performanceSimInput,
          brakeSystemInput,
          tubeInput,
          jointInput,
          cageInput,
        }),
        'active workspace draft'
      );

      const preserveRemoteTimestamp = suppressPersistTimestampRef.current;
      suppressPersistTimestampRef.current = false;
      const now = new Date().toISOString();
      setProjects((prev) => {
        const idx = prev.findIndex((p) => p.id === activeProjectId);
        if (idx === -1) return prev;
        const next = prev.map((p) =>
          p.id === activeProjectId
            ? {
                ...p,
                updatedAt: preserveRemoteTimestamp ? p.updatedAt : now,
                activeTab,
                unit,
                sheetInput,
                rollingInput,
                shrinkStretchInput,
                panelFormingInput,
                bracketInput,
                toolMakingInput,
                torqueInput,
                weldingInput,
                drillInput,
                latheTurningInput,
                coachbuildingState,
                festiveState,
                hydroformingState,
                shopGeometryState,
                wireInput,
                suspensionInput,
                transmissionInput,
                performanceSimInput,
                brakeSystemInput,
                tubeInput,
                jointInput,
                cageInput,
              }
            : p
        );
        saveProjectLibrary(next);
        return next;
      });
      saveActiveProjectId(activeProjectId);
    };

    pendingPersistFnRef.current = persistNow;
    if (persistTimerRef.current !== null) {
      window.clearTimeout(persistTimerRef.current);
    }
    persistTimerRef.current = window.setTimeout(() => {
      persistTimerRef.current = null;
      pendingPersistFnRef.current = null;
      persistNow();
    }, 350);

    return () => {
      if (persistTimerRef.current !== null) {
        window.clearTimeout(persistTimerRef.current);
      }
    };
  }, [
    activeProjectId,
    activeTab,
    unit,
    sheetInput,
    rollingInput,
    shrinkStretchInput,
    panelFormingInput,
    bracketInput,
    toolMakingInput,
    torqueInput,
    weldingInput,
    drillInput,
    latheTurningInput,
    coachbuildingState,
    festiveState,
    hydroformingState,
    shopGeometryState,
    wireInput,
    suspensionInput,
    transmissionInput,
    performanceSimInput,
    brakeSystemInput,
    tubeInput,
    jointInput,
    cageInput,
  ]);

  const handleUnitChange = (nextUnit: UnitSystem) => {
    if (nextUnit === unit) return;
    const factor = nextUnit === 'in' ? 1 / 25.4 : 25.4;
    const dec = nextUnit === 'in' ? 3 : 2;
    const conv = (val: number) => Number((val * factor).toFixed(dec));

    setSheetInput((prev) => ({
      ...prev,
      thickness: conv(prev.thickness),
      insideRadius: conv(prev.insideRadius),
      bendWidth: conv(prev.bendWidth),
      vDieOpening: conv(prev.vDieOpening),
      flanges: prev.flanges.map((f) => ({
        ...f,
        length: conv(f.length),
        insideRadius: f.insideRadius !== undefined ? conv(f.insideRadius) : undefined,
      })),
    }));

    setRollingInput((prev) => ({
      ...prev,
      targetDiameter: conv(prev.targetDiameter),
      smallEndDiameter: conv(prev.smallEndDiameter),
      thickness: conv(prev.thickness),
      length: conv(prev.length),
      weldRootGap: conv(prev.weldRootGap),
      topRollDiameter: conv(prev.topRollDiameter),
      lowerRollCenterDist: conv(prev.lowerRollCenterDist),
    }));

    setShrinkStretchInput((prev) => ({
      ...prev,
      thickness: conv(prev.thickness),
      flangeWidth: conv(prev.flangeWidth),
      webHeight: conv(prev.webHeight),
      insideRadius: conv(prev.insideRadius),
      targetHeelRadius: conv(prev.targetHeelRadius),
      secondaryHeelRadius: conv(prev.secondaryHeelRadius),
      trimAllowancePerEnd: conv(prev.trimAllowancePerEnd),
      jawBiteWidth: conv(prev.jawBiteWidth),
      jawBiteDepth: conv(prev.jawBiteDepth),
      jawThroatDepth: conv(prev.jawThroatDepth),
    }));

    setPanelFormingInput((prev) => ({
      ...prev,
      panelWidth: conv(prev.panelWidth),
      panelLength: conv(prev.panelLength),
      thickness: conv(prev.thickness),
      beadWidth: conv(prev.beadWidth),
      beadDepth: conv(prev.beadDepth),
      beadPitch: conv(prev.beadPitch),
      beadEdgeMargin: conv(prev.beadEdgeMargin),
      beadEndSetback: conv(prev.beadEndSetback),
      dimpleHoleDia: conv(prev.dimpleHoleDia),
      dimpleDepth: conv(prev.dimpleDepth),
      dimplePitchX: conv(prev.dimplePitchX),
      dimplePitchY: conv(prev.dimplePitchY),
      joggleDepth: conv(prev.joggleDepth),
      joggleRampLength: conv(prev.joggleRampLength),
      joggleLapWidth: conv(prev.joggleLapWidth),
      joggleInsideRadius: conv(prev.joggleInsideRadius),
      plugHolePitch: conv(prev.plugHolePitch),
    }));

    setBracketInput((prev) => ({
      ...prev,
      thickness: conv(prev.thickness),
      insideBendRadius: conv(prev.insideBendRadius),
      width: conv(prev.width),
      height: conv(prev.height),
      clevisInsideGap: conv(prev.clevisInsideGap),
      baseLegLength: conv(prev.baseLegLength),
      matingTubeOD: conv(prev.matingTubeOD),
      secondaryTubeOD: conv(prev.secondaryTubeOD),
      weldReliefNotch: conv(prev.weldReliefNotch),
      scallopDepth: conv(prev.scallopDepth),
      flangeLipWidth: conv(prev.flangeLipWidth),
      boltHoleDia: conv(prev.boltHoleDia),
      holeCenterHeight: conv(prev.holeCenterHeight),
      holeSpacing: conv(prev.holeSpacing),
      cornerRadius: conv(prev.cornerRadius),
      lighteningHoleDia: conv(prev.lighteningHoleDia),
    }));

    setTubeInput((prev) => ({
      ...prev,
      outerDiameter: conv(prev.outerDiameter),
      widthPerp: conv(prev.widthPerp),
      wallThickness: conv(prev.wallThickness),
      centerlineRadius: conv(prev.centerlineRadius),
      trailingStraight: conv(prev.trailingStraight),
      bends: prev.bends.map((b) => ({
        ...b,
        straightBefore: conv(b.straightBefore),
        clrOverride: b.clrOverride !== undefined ? conv(b.clrOverride) : undefined,
      })),
      preformed: prev.preformed
        ? {
            ...prev.preformed,
            stockClr: conv(prev.preformed.stockClr),
            stockLegLength: conv(prev.preformed.stockLegLength),
            sawKerf: conv(prev.preformed.sawKerf),
            weldGap: conv(prev.preformed.weldGap),
          }
        : undefined,
      pieCut: prev.pieCut
        ? {
            ...prev.pieCut,
            pieClr: conv(prev.pieCut.pieClr),
            sawKerf: conv(prev.pieCut.sawKerf),
            weldGap: conv(prev.pieCut.weldGap),
          }
        : undefined,
      minClampStraight:
        prev.minClampStraight !== undefined ? conv(prev.minClampStraight) : undefined,
      dieStartOffset:
        prev.dieStartOffset !== undefined ? conv(prev.dieStartOffset) : undefined,
      fixedStock: prev.fixedStock
        ? {
            ...prev.fixedStock,
            stockLength: conv(prev.fixedStock.stockLength),
            leftLegTarget: conv(prev.fixedStock.leftLegTarget),
          }
        : undefined,
    }));

    setJointInput((prev) => ({
      ...prev,
      branch: {
        ...prev.branch,
        height: conv(prev.branch.height),
        width: conv(prev.branch.width),
        wallThickness: conv(prev.branch.wallThickness),
        cornerRadius: conv(prev.branch.cornerRadius),
      },
      main: {
        ...prev.main,
        height: conv(prev.main.height),
        width: conv(prev.main.width),
        wallThickness: conv(prev.main.wallThickness),
        cornerRadius: conv(prev.main.cornerRadius),
      },
      lateralOffset: conv(prev.lateralOffset),
      rootGap: conv(prev.rootGap),
      rootLand: conv(prev.rootLand),
      branchLength: conv(prev.branchLength),
      mainLength: conv(prev.mainLength),
      overallLength: prev.overallLength !== undefined ? conv(prev.overallLength) : undefined,
      endB: prev.endB
        ? {
            ...prev.endB,
            main: {
              ...prev.endB.main,
              height: conv(prev.endB.main.height),
              width: conv(prev.endB.main.width),
              wallThickness: conv(prev.endB.main.wallThickness),
              cornerRadius: conv(prev.endB.main.cornerRadius),
            },
            lateralOffset: conv(prev.endB.lateralOffset),
            rootGap: conv(prev.endB.rootGap),
            rootLand: conv(prev.endB.rootLand),
          }
        : undefined,
    }));

    setCageInput((prev) => {
      const convLen = (val: number) => Number((val * factor).toFixed(nextUnit === 'in' ? 2 : 0));
      return {
        ...prev,
        stockStickLength: convLen(prev.stockStickLength),
        sawKerf: conv(prev.sawKerf),
        weldGap: conv(prev.weldGap),
        primarySpec: {
          ...prev.primarySpec,
          outerDiameter: conv(prev.primarySpec.outerDiameter),
          wallThickness: conv(prev.primarySpec.wallThickness),
        },
        secondarySpec: {
          ...prev.secondarySpec,
          outerDiameter: conv(prev.secondarySpec.outerDiameter),
          wallThickness: conv(prev.secondarySpec.wallThickness),
        },
        dimensions: {
          ...prev.dimensions,
          width: convLen(prev.dimensions.width),
          roofWidth: convLen(prev.dimensions.roofWidth),
          height: convLen(prev.dimensions.height),
          cabinLength: convLen(prev.dimensions.cabinLength),
          frontLength: convLen(prev.dimensions.frontLength),
          rearLength: convLen(prev.dimensions.rearLength),
          harnessHeight: convLen(prev.dimensions.harnessHeight),
        },
        nodes: prev.nodes.map((n) => ({
          ...n,
          x: convLen(n.x),
          y: convLen(n.y),
          z: convLen(n.z),
        })),
        members: prev.members.map((m) => ({
          ...m,
          outerDiameter: conv(m.outerDiameter),
          wallThickness: conv(m.wallThickness),
          clr: conv(m.clr),
        })),
        kitSpec: prev.kitSpec
          ? {
              ...prev.kitSpec,
              frontTrack: convLen(prev.kitSpec.frontTrack),
              rearTrack: convLen(prev.kitSpec.rearTrack),
              rideHeight: convLen(prev.kitSpec.rideHeight),
            }
          : undefined,
      };
    });

    setToolMakingInput((prev) => convertToolMakingInputUnits(prev, nextUnit));

    setUnit(nextUnit);
  };

  const computeAllWorkspaces = exportOpen || carProfileOpen;
  const sheetResult = useMemo(
    () => (activeTab === 'sheet' || computeAllWorkspaces ? calculateSheetBend(sheetInput, unit) : null),
    [activeTab, computeAllWorkspaces, sheetInput, unit]
  );
  const rollingResult = useMemo(
    () => (activeTab === 'rolling' || computeAllWorkspaces ? calculatePlateRoll(rollingInput, unit) : null),
    [activeTab, computeAllWorkspaces, rollingInput, unit]
  );
  const shrinkStretchResult = useMemo(
    () =>
      activeTab === 'shrink-stretch' || exportOpen
        ? calculateShrinkStretch(shrinkStretchInput, unit)
        : null,
    [activeTab, exportOpen, shrinkStretchInput, unit]
  );
  const panelFormingResult = useMemo(
    () =>
      activeTab === 'panel-forming' || exportOpen
        ? calculatePanelForming(panelFormingInput, unit)
        : null,
    [activeTab, exportOpen, panelFormingInput, unit]
  );
  const bracketResult = useMemo(
    () =>
      activeTab === 'brackets' || computeAllWorkspaces
        ? calculateBracketDesign(bracketInput, unit)
        : null,
    [activeTab, computeAllWorkspaces, bracketInput, unit]
  );
  const toolMakingResult = useMemo(
    () =>
      activeTab === 'tool-making' || exportOpen
        ? calculateToolMaking(toolMakingInput, unit)
        : null,
    [activeTab, exportOpen, toolMakingInput, unit]
  );
  const tubeResult = useMemo(
    () => (activeTab === 'tube' || computeAllWorkspaces ? calculateTubeBend(tubeInput, unit) : null),
    [activeTab, computeAllWorkspaces, tubeInput, unit]
  );
  const jointResult = useMemo(
    () => (activeTab === 'joint' || exportOpen || carProfileOpen ? calculateJointProfile(jointInput) : null),
    [activeTab, exportOpen, carProfileOpen, jointInput]
  );
  const [savedTubeTooling, setSavedTubeTooling] = useState<TubeToolingProfile[]>(() =>
    loadSavedTubeTooling()
  );

  useEffect(() => {
    const syncTooling = () => setSavedTubeTooling(loadSavedTubeTooling());
    window.addEventListener('formmet-tube-tooling-updated', syncTooling);
    window.addEventListener('storage', syncTooling);
    return () => {
      window.removeEventListener('formmet-tube-tooling-updated', syncTooling);
      window.removeEventListener('storage', syncTooling);
    };
  }, []);

  const cageResult = useMemo(
    () =>
      activeTab === 'cage' ||
      activeTab === 'solid-studio' ||
      activeTab === 'engineering-ref' ||
      computeAllWorkspaces
        ? calculateCageAssembly(cageInput, unit, savedTubeTooling)
        : null,
    [activeTab, computeAllWorkspaces, cageInput, unit, savedTubeTooling]
  );

  const activeProjectRecord =
    projects.find((p) => p.id === activeProjectId) ?? projects[0];

  const currentProjectSnapshot: SavedProjectRecord = useMemo(
    () => ({
      id: activeProjectId,
      name: activeProjectRecord?.name || cageInput.projectName || 'Current Model',
      createdAt: activeProjectRecord?.createdAt ?? new Date().toISOString(),
      updatedAt: activeProjectRecord?.updatedAt ?? new Date().toISOString(),
      activeTab,
      unit,
      sheetInput,
      rollingInput,
      shrinkStretchInput,
      panelFormingInput,
      bracketInput,
      toolMakingInput,
      torqueInput,
      weldingInput,
      drillInput,
      latheTurningInput,
      coachbuildingState,
      festiveState,
      hydroformingState,
      shopGeometryState,
      wireInput,
      suspensionInput,
      transmissionInput,
      performanceSimInput,
      brakeSystemInput,
      tubeInput,
      jointInput,
      cageInput,
      carProfileId: activeProjectRecord?.carProfileId ?? activeCarProfileId,
      carProfile: activeCarProfile,
      engineeringRefsSnapshot: readEngineeringRefsSnapshot(),
      wiringLoomSnapshot: readWiringLoomSnapshot(),
      shopChecklistsSnapshot: readShopChecklistsSnapshot(),
      cageWorkbookChecksSnapshot: readCageWorkbookChecksSnapshot(),
      toolMakingPinsSnapshot: readToolMakingPinsSnapshot(),
    }),
    [
      activeProjectId,
      activeProjectRecord?.name,
      activeProjectRecord?.createdAt,
      activeProjectRecord?.updatedAt,
      activeProjectRecord?.carProfileId,
      activeCarProfileId,
      activeCarProfile,
      activeTab,
      unit,
      sheetInput,
      rollingInput,
      shrinkStretchInput,
      panelFormingInput,
      bracketInput,
      toolMakingInput,
      torqueInput,
      weldingInput,
      drillInput,
      latheTurningInput,
      coachbuildingState,
      festiveState,
      hydroformingState,
      shopGeometryState,
      wireInput,
      suspensionInput,
      transmissionInput,
      performanceSimInput,
      brakeSystemInput,
      tubeInput,
      jointInput,
      cageInput,
    ]
  );

  const showStatusToast = (message: string, durationMs = 2600) => {
    setCarSyncToast(message);
    if (carToastTimerRef.current !== null) {
      window.clearTimeout(carToastTimerRef.current);
    }
    carToastTimerRef.current = window.setTimeout(() => {
      setCarSyncToast(null);
      setCarSyncBackup(null);
    }, durationMs);
  };

  const linkedFileName = useMemo(() => {
    void fileBindVersion;
    return getLinkedProjectFileName(activeProjectId);
  }, [activeProjectId, fileBindVersion]);

  const triggerSavedFlash = () => {
    setJustSaved(true);
    if (saveTimerRef.current !== null) {
      window.clearTimeout(saveTimerRef.current);
    }
    saveTimerRef.current = window.setTimeout(() => {
      setJustSaved(false);
    }, 1800);
  };

  const handleSaveCurrentProject = (newName?: string) => {
    const trimmedName = newName?.trim();
    const nextCage =
      trimmedName && trimmedName !== cageInput.projectName
        ? { ...cageInput, projectName: trimmedName }
        : cageInput;
    if (nextCage !== cageInput) {
      setCageInput(nextCage);
    }
    const now = new Date().toISOString();
    const refsSnap = readEngineeringRefsSnapshot();
    const loomSnap = readWiringLoomSnapshot();
    const checklistsSnap = readShopChecklistsSnapshot();
    const cageChecksSnap = readCageWorkbookChecksSnapshot();
    const toolPinsSnap = readToolMakingPinsSnapshot();
    setProjects((prev) => {
      const next = prev.map((p) =>
        p.id === activeProjectId
          ? {
              ...p,
              name: trimmedName || p.name,
              updatedAt: now,
              activeTab,
              unit,
              sheetInput,
              rollingInput,
              shrinkStretchInput,
              panelFormingInput,
              bracketInput,
              toolMakingInput,
              torqueInput,
              weldingInput,
              drillInput,
              latheTurningInput,
              coachbuildingState,
              festiveState,
              hydroformingState,
              shopGeometryState,
              wireInput,
              suspensionInput,
              transmissionInput,
              performanceSimInput,
              brakeSystemInput,
              tubeInput,
              jointInput,
              cageInput: nextCage,
              carProfileId: activeCarProfileId,
              carProfile: activeCarProfile,
              engineeringRefsSnapshot: refsSnap,
              wiringLoomSnapshot: loomSnap,
              shopChecklistsSnapshot: checklistsSnap,
              cageWorkbookChecksSnapshot: cageChecksSnap,
              toolMakingPinsSnapshot: toolPinsSnap,
            }
          : p
      );
      saveProjectLibrary(next);
      return next;
    });
    saveActiveProjectId(activeProjectId);
    suppressDirtyRef.current = true;
    setHasUnsavedChanges(false);
    triggerSavedFlash();
  };

  const buildSnapshotForFile = (nameOverride?: string): SavedProjectRecord => {
    const trimmed = nameOverride?.trim();
    const freshSnapshot: SavedProjectRecord = {
      ...currentProjectSnapshot,
      carProfileId: activeCarProfileId,
      carProfile: activeCarProfile,
      engineeringRefsSnapshot: readEngineeringRefsSnapshot(),
      wiringLoomSnapshot: readWiringLoomSnapshot(),
      shopChecklistsSnapshot: readShopChecklistsSnapshot(),
      cageWorkbookChecksSnapshot: readCageWorkbookChecksSnapshot(),
      toolMakingPinsSnapshot: readToolMakingPinsSnapshot(),
    };
    if (!trimmed) return freshSnapshot;
    return {
      ...freshSnapshot,
      name: trimmed,
      cageInput: { ...freshSnapshot.cageInput, projectName: trimmed },
    };
  };

  const handleSaveProjectFile = async (newName?: string) => {
    handleSaveCurrentProject(newName);
    const snapshot = buildSnapshotForFile(newName);
    const res = await saveProjectToLinkedFile(snapshot);
    if (res.status === 'saved') {
      setFileBindVersion((v) => v + 1);
      triggerSavedFlash();
      showStatusToast(`Saved to ${res.fileName || snapshot.name}`);
    } else if (res.status === 'fallback-needed') {
      setSaveAsModalOpen(true);
    } else if (res.status === 'error') {
      showStatusToast(res.error || 'Unable to save project file.');
    }
  };

  const handleSaveAsFileDialog = async (newName?: string) => {
    const trimmed = newName?.trim();
    if (trimmed) {
      handleSaveCurrentProject(trimmed);
    }
    const snapshot = buildSnapshotForFile(trimmed);
    const res = await saveProjectAsFileDialog(snapshot, trimmed || snapshot.name);
    if (res.status === 'saved') {
      setFileBindVersion((v) => v + 1);
      const nextTitle =
        res.derivedProjectName && res.derivedProjectName !== snapshot.name
          ? res.derivedProjectName
          : trimmed;
      handleSaveCurrentProject(nextTitle);
      showStatusToast(`Saved file as ${res.fileName || snapshot.name}`);
    } else if (res.status === 'fallback-needed') {
      setSaveAsModalOpen(true);
    } else if (res.status === 'error') {
      showStatusToast(res.error || 'Unable to save project file.');
    }
  };

  const handleConfirmFallbackSaveAs = (
    finalFileName: string,
    nextProjectTitle: string
  ) => {
    handleSaveCurrentProject(nextProjectTitle);
    const snapshot = buildSnapshotForFile(nextProjectTitle);
    downloadProjectFile(snapshot, finalFileName);
    showStatusToast(`Saved ${finalFileName}`);
  };

  saveShortcutRef.current = (shiftKey: boolean) => {
    if (shiftKey) {
      void handleSaveAsFileDialog();
    } else if (getLinkedProjectFileName(activeProjectId)) {
      void handleSaveProjectFile();
    } else {
      handleSaveCurrentProject();
    }
  };

  const handleSaveAsNewProject = (name: string) => {
    const trimmed = name.trim() || `${currentProjectSnapshot.name} (Copy)`;
    const now = new Date().toISOString();
    const clonedCage: CageAssemblyInput = {
      ...JSON.parse(JSON.stringify(cageInput)),
      projectName: trimmed,
    };
    const newProj: SavedProjectRecord = {
      id: generateProjectId(),
      name: trimmed,
      createdAt: now,
      updatedAt: now,
      activeTab,
      unit,
      sheetInput: JSON.parse(JSON.stringify(sheetInput)),
      rollingInput: JSON.parse(JSON.stringify(rollingInput)),
      shrinkStretchInput: JSON.parse(JSON.stringify(shrinkStretchInput)),
      panelFormingInput: JSON.parse(JSON.stringify(panelFormingInput)),
      bracketInput: JSON.parse(JSON.stringify(bracketInput)),
      toolMakingInput: JSON.parse(JSON.stringify(toolMakingInput)),
      torqueInput: JSON.parse(JSON.stringify(torqueInput)),
      weldingInput: JSON.parse(JSON.stringify(weldingInput)),
      drillInput: JSON.parse(JSON.stringify(drillInput)),
      latheTurningInput: JSON.parse(JSON.stringify(latheTurningInput)),
      coachbuildingState: JSON.parse(JSON.stringify(coachbuildingState)),
      festiveState: JSON.parse(JSON.stringify(festiveState)),
      hydroformingState: JSON.parse(JSON.stringify(hydroformingState)),
      shopGeometryState: JSON.parse(JSON.stringify(shopGeometryState)),
      wireInput: JSON.parse(JSON.stringify(wireInput)),
      suspensionInput: JSON.parse(JSON.stringify(suspensionInput)),
      transmissionInput: JSON.parse(JSON.stringify(transmissionInput)),
      performanceSimInput: JSON.parse(JSON.stringify(performanceSimInput)),
      brakeSystemInput: JSON.parse(JSON.stringify(brakeSystemInput)),
      tubeInput: JSON.parse(JSON.stringify(tubeInput)),
      jointInput: JSON.parse(JSON.stringify(jointInput)),
      cageInput: clonedCage,
      carProfileId: activeCarProfileId,
      carProfile: activeCarProfile,
      engineeringRefsSnapshot: readEngineeringRefsSnapshot(),
      wiringLoomSnapshot: readWiringLoomSnapshot(),
      shopChecklistsSnapshot: readShopChecklistsSnapshot(),
      cageWorkbookChecksSnapshot: readCageWorkbookChecksSnapshot(),
      toolMakingPinsSnapshot: readToolMakingPinsSnapshot(),
    };
    setProjects((prev) => {
      const next = [newProj, ...prev];
      saveProjectLibrary(next);
      return next;
    });
    setCageInput(clonedCage);
    setActiveProjectId(newProj.id);
    saveActiveProjectId(newProj.id);
    triggerSavedFlash();
  };

  const handleCreateNewProject = (
    name: string,
    targetUnit: UnitSystem,
    templateId: CageTemplateId
  ) => {
    const trimmed = name.trim() || `Project ${projects.length + 1}`;
    const now = new Date().toISOString();
    const nextSheet = createDefaultSheetInput(targetUnit);
    const nextRolling = createDefaultPlateRollInput(targetUnit);
    const nextShrinkStretch = createDefaultShrinkStretchInput(targetUnit);
    const nextPanelForming = createDefaultPanelFormingInput(targetUnit);
    const nextBracket = createDefaultBracketInput(targetUnit);
    const nextToolMaking = createDefaultToolMakingInput(targetUnit);
    const nextWelding = createDefaultWeldingInput();
    const nextDrill = createDefaultDrillInput();
    const nextLatheTurning = createDefaultLatheTurningInput();
    const nextCoachbuilding = createDefaultCoachbuildingState();
    const nextFestive = createDefaultFestiveState();
    const nextHydroforming = createDefaultHydroformingState();
    const nextShopGeometry = createDefaultShopGeometryState();
    const nextWire = createDefaultWireInput();
    const nextSuspension = createDefaultSuspensionInput();
    const nextTransmission = createDefaultTransmissionInput();
    const nextPerformance = createDefaultPerformanceSimInput();
    const nextBrakes = createDefaultBrakeSystemInput();
    const nextTube = createDefaultTubeInput(targetUnit);
    const nextJoint = createDefaultJointInput(targetUnit);
    const nextCage = createCageInputForTemplate(templateId, targetUnit, trimmed);

    const newProj: SavedProjectRecord = {
      id: generateProjectId(),
      name: trimmed,
      createdAt: now,
      updatedAt: now,
      activeTab: 'cage',
      unit: targetUnit,
      sheetInput: nextSheet,
      rollingInput: nextRolling,
      shrinkStretchInput: nextShrinkStretch,
      panelFormingInput: nextPanelForming,
      bracketInput: nextBracket,
      toolMakingInput: nextToolMaking,
      torqueInput: createDefaultTorqueInput(targetUnit === 'in' ? 'imperial' : 'metric'),
      weldingInput: nextWelding,
      drillInput: nextDrill,
      latheTurningInput: nextLatheTurning,
      coachbuildingState: nextCoachbuilding,
      festiveState: nextFestive,
      hydroformingState: nextHydroforming,
      shopGeometryState: nextShopGeometry,
      wireInput: nextWire,
      suspensionInput: nextSuspension,
      transmissionInput: nextTransmission,
      performanceSimInput: nextPerformance,
      brakeSystemInput: nextBrakes,
      tubeInput: nextTube,
      jointInput: nextJoint,
      cageInput: nextCage,
      carProfileId: activeCarProfileId,
    };

    setProjects((prev) => {
      const persistedPrev = prev.map((p) =>
        p.id === activeProjectId
          ? {
              ...p,
              updatedAt: now,
              activeTab,
              unit,
              sheetInput,
              rollingInput,
              shrinkStretchInput,
              panelFormingInput,
              bracketInput,
              toolMakingInput,
              torqueInput,
              weldingInput,
              drillInput,
              latheTurningInput,
              coachbuildingState,
              festiveState,
              hydroformingState,
              shopGeometryState,
              wireInput,
              suspensionInput,
              transmissionInput,
              performanceSimInput,
              brakeSystemInput,
              tubeInput,
              jointInput,
              cageInput,
            }
          : p
      );
      const next = [newProj, ...persistedPrev];
      saveProjectLibrary(next);
      return next;
    });
    setActiveProjectId(newProj.id);
    saveActiveProjectId(newProj.id);
    setUnit(targetUnit);
    setSheetInput(nextSheet);
    setRollingInput(nextRolling);
    setShrinkStretchInput(nextShrinkStretch);
    setPanelFormingInput(nextPanelForming);
    setBracketInput(nextBracket);
    setToolMakingInput(nextToolMaking);
    setWeldingInput(nextWelding);
    setDrillInput(nextDrill);
    setLatheTurningInput(nextLatheTurning);
    setCoachbuildingState(nextCoachbuilding);
    setFestiveState(nextFestive);
    setHydroformingState(nextHydroforming);
    setShopGeometryState(nextShopGeometry);
    setWireInput(nextWire);
    setSuspensionInput(nextSuspension);
    setTransmissionInput(nextTransmission);
    setPerformanceSimInput(nextPerformance);
    setBrakeSystemInput(nextBrakes);
    setTubeInput(nextTube);
    setJointInput(nextJoint);
    setCageInput(nextCage);
    setActiveTab('cage');
  };

  const handleSwitchProject = (projectId: string) => {
    if (projectId === activeProjectId) return;
    const target = projects.find((p) => p.id === projectId);
    if (!target) return;
    const now = new Date().toISOString();
    setProjects((prev) => {
      const next = prev.map((p) =>
        p.id === activeProjectId
          ? {
              ...p,
              updatedAt: now,
              activeTab,
              unit,
              sheetInput,
              rollingInput,
              shrinkStretchInput,
              panelFormingInput,
              bracketInput,
              toolMakingInput,
              weldingInput,
              drillInput,
              latheTurningInput,
              coachbuildingState,
              festiveState,
              hydroformingState,
              shopGeometryState,
              wireInput,
              suspensionInput,
              transmissionInput,
              performanceSimInput,
              brakeSystemInput,
              tubeInput,
              jointInput,
              cageInput,
            }
          : p
      );
      saveProjectLibrary(next);
      return next;
    });

    const normalizedCage = normalizeSavedCageInput(target.cageInput, target.unit);
    setActiveProjectId(target.id);
    saveActiveProjectId(target.id);
    setUnit(target.unit);
    setSheetInput(target.sheetInput);
    setRollingInput(target.rollingInput ?? createDefaultPlateRollInput(target.unit));
    setShrinkStretchInput(
      target.shrinkStretchInput ?? createDefaultShrinkStretchInput(target.unit)
    );
    setPanelFormingInput(
      target.panelFormingInput ?? createDefaultPanelFormingInput(target.unit)
    );
    setBracketInput(target.bracketInput ?? createDefaultBracketInput(target.unit));
    setToolMakingInput(
      target.toolMakingInput ?? createDefaultToolMakingInput(target.unit)
    );
    setTorqueInput(
      target.torqueInput ?? createDefaultTorqueInput(target.unit === 'in' ? 'imperial' : 'metric')
    );
    setWeldingInput(target.weldingInput ?? createDefaultWeldingInput());
    setDrillInput(target.drillInput ?? createDefaultDrillInput());
    setLatheTurningInput(normalizeLatheTurningInput(target.latheTurningInput));
    setCoachbuildingState(normalizeCoachbuildingState(target.coachbuildingState));
    setFestiveState(normalizeFestiveState(target.festiveState));
    setHydroformingState(normalizeHydroformingState(target.hydroformingState));
    setShopGeometryState(normalizeShopGeometryState(target.shopGeometryState));
    setWireInput(target.wireInput ?? createDefaultWireInput());
    setSuspensionInput(target.suspensionInput ?? createDefaultSuspensionInput());
    setTransmissionInput(target.transmissionInput ?? createDefaultTransmissionInput());
    setPerformanceSimInput(target.performanceSimInput ?? createDefaultPerformanceSimInput());
    setBrakeSystemInput(target.brakeSystemInput ?? createDefaultBrakeSystemInput());
    setTubeInput(target.tubeInput);
    setJointInput(target.jointInput);
    setCageInput(normalizedCage);
    if (target.engineeringRefsSnapshot) {
      writeEngineeringRefsSnapshot(target.engineeringRefsSnapshot);
    }
    if (target.wiringLoomSnapshot) {
      writeWiringLoomSnapshot(target.wiringLoomSnapshot);
    }
    if (target.shopChecklistsSnapshot) {
      writeShopChecklistsSnapshot(target.shopChecklistsSnapshot);
    }
    if (target.cageWorkbookChecksSnapshot) {
      writeCageWorkbookChecksSnapshot(target.cageWorkbookChecksSnapshot);
    }
    if (target.toolMakingPinsSnapshot) {
      writeToolMakingPinsSnapshot(target.toolMakingPinsSnapshot);
    }
    if (target.carProfile) {
      setCarProfiles((prev) => {
        const exists = prev.some((c) => c.id === target.carProfile!.id);
        const next = exists ? prev : [target.carProfile!, ...prev];
        saveCarProfileLibrary(next);
        return next;
      });
      setActiveCarProfileId(target.carProfile.id);
      saveActiveCarProfileId(target.carProfile.id);
    } else if (target.carProfileId && carProfiles.some((c) => c.id === target.carProfileId)) {
      setActiveCarProfileId(target.carProfileId);
      saveActiveCarProfileId(target.carProfileId);
    }
    setActiveTab(target.activeTab);
  };

  const handleDuplicateProject = (projectId: string) => {
    const source =
      projectId === activeProjectId
        ? currentProjectSnapshot
        : projects.find((p) => p.id === projectId);
    if (!source) return;
    const now = new Date().toISOString();
    const copyName = `${source.name} (Copy)`;
    const cloned: SavedProjectRecord = {
      id: generateProjectId(),
      name: copyName,
      createdAt: now,
      updatedAt: now,
      activeTab: source.activeTab,
      unit: source.unit,
      sheetInput: JSON.parse(JSON.stringify(source.sheetInput)),
      rollingInput: JSON.parse(
        JSON.stringify(source.rollingInput ?? createDefaultPlateRollInput(source.unit))
      ),
      shrinkStretchInput: JSON.parse(
        JSON.stringify(
          source.shrinkStretchInput ?? createDefaultShrinkStretchInput(source.unit)
        )
      ),
      panelFormingInput: JSON.parse(
        JSON.stringify(
          source.panelFormingInput ?? createDefaultPanelFormingInput(source.unit)
        )
      ),
      bracketInput: JSON.parse(
        JSON.stringify(source.bracketInput ?? createDefaultBracketInput(source.unit))
      ),
      toolMakingInput: JSON.parse(
        JSON.stringify(
          source.toolMakingInput ?? createDefaultToolMakingInput(source.unit)
        )
      ),
      torqueInput: JSON.parse(
        JSON.stringify(
          source.torqueInput ??
            createDefaultTorqueInput(source.unit === 'in' ? 'imperial' : 'metric')
        )
      ),
      weldingInput: JSON.parse(
        JSON.stringify(source.weldingInput ?? createDefaultWeldingInput())
      ),
      drillInput: JSON.parse(
        JSON.stringify(source.drillInput ?? createDefaultDrillInput())
      ),
      latheTurningInput: JSON.parse(
        JSON.stringify(normalizeLatheTurningInput(source.latheTurningInput))
      ),
      coachbuildingState: JSON.parse(
        JSON.stringify(normalizeCoachbuildingState(source.coachbuildingState))
      ),
      festiveState: JSON.parse(
        JSON.stringify(normalizeFestiveState(source.festiveState))
      ),
      hydroformingState: JSON.parse(
        JSON.stringify(normalizeHydroformingState(source.hydroformingState))
      ),
      shopGeometryState: JSON.parse(
        JSON.stringify(normalizeShopGeometryState(source.shopGeometryState))
      ),
      wireInput: JSON.parse(
        JSON.stringify(source.wireInput ?? createDefaultWireInput())
      ),
      suspensionInput: JSON.parse(
        JSON.stringify(source.suspensionInput ?? createDefaultSuspensionInput())
      ),
      transmissionInput: JSON.parse(
        JSON.stringify(source.transmissionInput ?? createDefaultTransmissionInput())
      ),
      performanceSimInput: JSON.parse(
        JSON.stringify(source.performanceSimInput ?? createDefaultPerformanceSimInput())
      ),
      brakeSystemInput: JSON.parse(
        JSON.stringify(source.brakeSystemInput ?? createDefaultBrakeSystemInput())
      ),
      tubeInput: JSON.parse(JSON.stringify(source.tubeInput)),
      jointInput: JSON.parse(JSON.stringify(source.jointInput)),
      cageInput: {
        ...JSON.parse(JSON.stringify(source.cageInput)),
        projectName: copyName,
      },
      carProfileId: source.carProfileId,
    };
    setProjects((prev) => {
      const next = [cloned, ...prev];
      saveProjectLibrary(next);
      return next;
    });
  };

  const handleRenameProject = (projectId: string, name: string) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    const now = new Date().toISOString();
    if (projectId === activeProjectId) {
      setCageInput((prev) => ({ ...prev, projectName: trimmed }));
    }
    setProjects((prev) => {
      const next = prev.map((p) =>
        p.id === projectId
          ? {
              ...p,
              name: trimmed,
              updatedAt: now,
              cageInput: { ...p.cageInput, projectName: trimmed },
            }
          : p
      );
      saveProjectLibrary(next);
      return next;
    });
  };

  const handleDeleteProject = (projectId: string) => {
    if (projects.length <= 1) return;
    const remaining = projects.filter((p) => p.id !== projectId);
    if (remaining.length === 0) return;
    clearLinkedProjectFile(projectId);
    setFileBindVersion((v) => v + 1);
    saveProjectLibrary(remaining);
    setProjects(remaining);

    if (projectId === activeProjectId) {
      const fallback = remaining[0];
      const normalizedCage = normalizeSavedCageInput(fallback.cageInput, fallback.unit);
      setActiveProjectId(fallback.id);
      saveActiveProjectId(fallback.id);
      setUnit(fallback.unit);
      setSheetInput(fallback.sheetInput);
      setRollingInput(fallback.rollingInput ?? createDefaultPlateRollInput(fallback.unit));
      setShrinkStretchInput(
        fallback.shrinkStretchInput ?? createDefaultShrinkStretchInput(fallback.unit)
      );
      setPanelFormingInput(
        fallback.panelFormingInput ?? createDefaultPanelFormingInput(fallback.unit)
      );
      setBracketInput(fallback.bracketInput ?? createDefaultBracketInput(fallback.unit));
      setToolMakingInput(
        fallback.toolMakingInput ?? createDefaultToolMakingInput(fallback.unit)
      );
      setTorqueInput(
        fallback.torqueInput ??
          createDefaultTorqueInput(fallback.unit === 'in' ? 'imperial' : 'metric')
      );
      setWeldingInput(fallback.weldingInput ?? createDefaultWeldingInput());
      setDrillInput(fallback.drillInput ?? createDefaultDrillInput());
      setLatheTurningInput(normalizeLatheTurningInput(fallback.latheTurningInput));
      setCoachbuildingState(normalizeCoachbuildingState(fallback.coachbuildingState));
      setFestiveState(normalizeFestiveState(fallback.festiveState));
      setHydroformingState(normalizeHydroformingState(fallback.hydroformingState));
      setShopGeometryState(normalizeShopGeometryState(fallback.shopGeometryState));
      setWireInput(fallback.wireInput ?? createDefaultWireInput());
      setSuspensionInput(fallback.suspensionInput ?? createDefaultSuspensionInput());
      setTransmissionInput(fallback.transmissionInput ?? createDefaultTransmissionInput());
      setPerformanceSimInput(fallback.performanceSimInput ?? createDefaultPerformanceSimInput());
      setBrakeSystemInput(fallback.brakeSystemInput ?? createDefaultBrakeSystemInput());
      setTubeInput(fallback.tubeInput);
      setJointInput(fallback.jointInput);
      setCageInput(normalizedCage);
      setActiveTab(fallback.activeTab);
    }
  };

  const handleImportProject = (imported: SavedProjectRecord) => {
    const normalizedCage = normalizeSavedCageInput(imported.cageInput, imported.unit);
    const normalizedRolling =
      imported.rollingInput ?? createDefaultPlateRollInput(imported.unit);
    const normalizedShrinkStretch =
      imported.shrinkStretchInput ?? createDefaultShrinkStretchInput(imported.unit);
    const normalizedPanelForming =
      imported.panelFormingInput ?? createDefaultPanelFormingInput(imported.unit);
    const normalizedBracket =
      imported.bracketInput ?? createDefaultBracketInput(imported.unit);
    const normalizedToolMaking =
      imported.toolMakingInput ?? createDefaultToolMakingInput(imported.unit);
    const normalizedTorque =
      imported.torqueInput ??
      createDefaultTorqueInput(imported.unit === 'in' ? 'imperial' : 'metric');
    const normalizedWelding = imported.weldingInput ?? createDefaultWeldingInput();
    const normalizedDrill = imported.drillInput ?? createDefaultDrillInput();
    const normalizedLatheTurning = normalizeLatheTurningInput(imported.latheTurningInput);
    const normalizedCoachbuilding = normalizeCoachbuildingState(imported.coachbuildingState);
    const normalizedFestive = normalizeFestiveState(imported.festiveState);
    const normalizedHydroforming = normalizeHydroformingState(imported.hydroformingState);
    const normalizedShopGeometry = normalizeShopGeometryState(imported.shopGeometryState);
    const normalizedWire = imported.wireInput ?? createDefaultWireInput();
    const normalizedSuspension =
      imported.suspensionInput ?? createDefaultSuspensionInput();
    const normalizedTransmission =
      imported.transmissionInput ?? createDefaultTransmissionInput();
    const normalizedPerformance =
      imported.performanceSimInput ?? createDefaultPerformanceSimInput();
    const normalizedBrakes =
      imported.brakeSystemInput ?? createDefaultBrakeSystemInput();
    const normalizedImported: SavedProjectRecord = {
      ...imported,
      rollingInput: normalizedRolling,
      shrinkStretchInput: normalizedShrinkStretch,
      panelFormingInput: normalizedPanelForming,
      bracketInput: normalizedBracket,
      toolMakingInput: normalizedToolMaking,
      torqueInput: normalizedTorque,
      weldingInput: normalizedWelding,
      drillInput: normalizedDrill,
      latheTurningInput: normalizedLatheTurning,
      coachbuildingState: normalizedCoachbuilding,
      festiveState: normalizedFestive,
      hydroformingState: normalizedHydroforming,
      shopGeometryState: normalizedShopGeometry,
      wireInput: normalizedWire,
      suspensionInput: normalizedSuspension,
      transmissionInput: normalizedTransmission,
      performanceSimInput: normalizedPerformance,
      brakeSystemInput: normalizedBrakes,
      cageInput: normalizedCage,
    };
    setProjects((prev) => {
      const next = [normalizedImported, ...prev];
      saveProjectLibrary(next);
      return next;
    });
    setActiveProjectId(normalizedImported.id);
    saveActiveProjectId(normalizedImported.id);
    setUnit(normalizedImported.unit);
    setSheetInput(normalizedImported.sheetInput);
    setRollingInput(normalizedRolling);
    setShrinkStretchInput(normalizedShrinkStretch);
    setPanelFormingInput(normalizedPanelForming);
    setBracketInput(normalizedBracket);
    setToolMakingInput(normalizedToolMaking);
    setWeldingInput(normalizedWelding);
    setDrillInput(normalizedDrill);
    setLatheTurningInput(normalizedLatheTurning);
    setCoachbuildingState(normalizedCoachbuilding);
    setFestiveState(normalizedFestive);
    setHydroformingState(normalizedHydroforming);
    setShopGeometryState(normalizedShopGeometry);
    setWireInput(normalizedWire);
    setSuspensionInput(normalizedSuspension);
    setTransmissionInput(normalizedTransmission);
    setPerformanceSimInput(normalizedPerformance);
    setBrakeSystemInput(normalizedBrakes);
    setTubeInput(normalizedImported.tubeInput);
    setJointInput(normalizedImported.jointInput);
    setCageInput(normalizedCage);
    if (normalizedImported.engineeringRefsSnapshot) {
      writeEngineeringRefsSnapshot(normalizedImported.engineeringRefsSnapshot);
    }
    if (normalizedImported.wiringLoomSnapshot) {
      writeWiringLoomSnapshot(normalizedImported.wiringLoomSnapshot);
    }
    if (normalizedImported.shopChecklistsSnapshot) {
      writeShopChecklistsSnapshot(normalizedImported.shopChecklistsSnapshot);
    }
    if (normalizedImported.cageWorkbookChecksSnapshot) {
      writeCageWorkbookChecksSnapshot(normalizedImported.cageWorkbookChecksSnapshot);
    }
    if (normalizedImported.toolMakingPinsSnapshot) {
      writeToolMakingPinsSnapshot(normalizedImported.toolMakingPinsSnapshot);
    }
    if (normalizedImported.carProfile) {
      const embeddedCar = normalizedImported.carProfile;
      setCarProfiles((prev) => {
        const exists = prev.some((c) => c.id === embeddedCar.id);
        const next = exists
          ? prev.map((c) => (c.id === embeddedCar.id ? embeddedCar : c))
          : [embeddedCar, ...prev];
        saveCarProfileLibrary(next);
        return next;
      });
      setActiveCarProfileId(embeddedCar.id);
      saveActiveCarProfileId(embeddedCar.id);
    } else if (
      normalizedImported.carProfileId &&
      carProfiles.some((c) => c.id === normalizedImported.carProfileId)
    ) {
      setActiveCarProfileId(normalizedImported.carProfileId);
      saveActiveCarProfileId(normalizedImported.carProfileId);
    }
    setActiveTab(normalizedImported.activeTab);
    setFileBindVersion((v) => v + 1);
  };

  // ---------------------------------------------------------------------------
  // Local OneDrive Folder Sync Handlers (Zero Accounts, Zero Cloud Credentials)
  // ---------------------------------------------------------------------------
  const normalizeSyncedProject = (proj: SavedProjectRecord): SavedProjectRecord => ({
    ...proj,
    rollingInput: proj.rollingInput ?? createDefaultPlateRollInput(proj.unit),
    shrinkStretchInput: proj.shrinkStretchInput ?? createDefaultShrinkStretchInput(proj.unit),
    panelFormingInput: proj.panelFormingInput ?? createDefaultPanelFormingInput(proj.unit),
    bracketInput: proj.bracketInput ?? createDefaultBracketInput(proj.unit),
    toolMakingInput: proj.toolMakingInput ?? createDefaultToolMakingInput(proj.unit),
    torqueInput:
      proj.torqueInput ?? createDefaultTorqueInput(proj.unit === 'in' ? 'imperial' : 'metric'),
    weldingInput: proj.weldingInput ?? createDefaultWeldingInput(),
    drillInput: proj.drillInput ?? createDefaultDrillInput(),
    latheTurningInput: normalizeLatheTurningInput(proj.latheTurningInput),
    coachbuildingState: normalizeCoachbuildingState(proj.coachbuildingState),
    festiveState: normalizeFestiveState(proj.festiveState),
    hydroformingState: normalizeHydroformingState(proj.hydroformingState),
    shopGeometryState: normalizeShopGeometryState(proj.shopGeometryState),
    wireInput: proj.wireInput ?? createDefaultWireInput(),
    suspensionInput: proj.suspensionInput ?? createDefaultSuspensionInput(),
    transmissionInput: proj.transmissionInput ?? createDefaultTransmissionInput(),
    performanceSimInput: proj.performanceSimInput ?? createDefaultPerformanceSimInput(),
    brakeSystemInput: proj.brakeSystemInput ?? createDefaultBrakeSystemInput(),
    cageInput: normalizeSavedCageInput(proj.cageInput, proj.unit),
  });

  const hydrateActiveProjectFromSync = (proj: SavedProjectRecord) => {
    const normalized = normalizeSyncedProject(proj);
    suppressPersistTimestampRef.current = true;
    suppressDirtyRef.current = true;
    setUnit(normalized.unit);
    setSheetInput(normalized.sheetInput);
    setRollingInput(normalized.rollingInput!);
    setShrinkStretchInput(normalized.shrinkStretchInput!);
    setPanelFormingInput(normalized.panelFormingInput!);
    setBracketInput(normalized.bracketInput!);
    setToolMakingInput(normalized.toolMakingInput!);
    setWeldingInput(normalized.weldingInput!);
    setDrillInput(normalized.drillInput!);
    setLatheTurningInput(normalized.latheTurningInput!);
    setCoachbuildingState(normalized.coachbuildingState!);
    setFestiveState(normalized.festiveState!);
    setHydroformingState(normalized.hydroformingState!);
    setShopGeometryState(normalized.shopGeometryState!);
    setWireInput(normalized.wireInput!);
    setSuspensionInput(normalized.suspensionInput!);
    setTransmissionInput(normalized.transmissionInput!);
    setPerformanceSimInput(normalized.performanceSimInput!);
    setBrakeSystemInput(normalized.brakeSystemInput!);
    setTubeInput(normalized.tubeInput);
    setJointInput(normalized.jointInput);
    setCageInput(normalized.cageInput);
    if (normalized.engineeringRefsSnapshot) {
      writeEngineeringRefsSnapshot(normalized.engineeringRefsSnapshot);
    }
    if (normalized.wiringLoomSnapshot) {
      writeWiringLoomSnapshot(normalized.wiringLoomSnapshot);
    }
    if (normalized.shopChecklistsSnapshot) {
      writeShopChecklistsSnapshot(normalized.shopChecklistsSnapshot);
    }
    if (normalized.cageWorkbookChecksSnapshot) {
      writeCageWorkbookChecksSnapshot(normalized.cageWorkbookChecksSnapshot);
    }
    if (normalized.toolMakingPinsSnapshot) {
      writeToolMakingPinsSnapshot(normalized.toolMakingPinsSnapshot);
    }
  };

  const runBidirectionalFolderSync = async (noticeLabel?: string) => {
    if (folderSyncBusyRef.current) return;
    folderSyncBusyRef.current = true;
    setFolderSyncState((prev) => ({ ...prev, isSyncing: true, error: null }));

    try {
      const readRes = await readAllFromLinkedSyncFolder();
      if (!readRes.ok) {
        setFolderSyncState((prev) => ({
          ...prev,
          isSyncing: false,
          error: readRes.error || 'Unable to read linked OneDrive folder.',
        }));
        return;
      }

      const merge = mergeSyncLibraries(
        projectsRef.current,
        carProfilesRef.current,
        readRes.projects,
        readRes.carProfiles,
        {
          activeProjectId: activeProjectIdRef.current,
          skippedInvalidFiles: readRes.skippedInvalidFiles,
        }
      );

      const normalizedMergedProjects = merge.mergedProjects.map(normalizeSyncedProject);
      const nextSignature = computeSyncLibrarySignature(
        normalizedMergedProjects,
        merge.mergedCarProfiles
      );

      // Persist merged library locally
      setProjects(normalizedMergedProjects);
      saveProjectLibrary(normalizedMergedProjects);
      setCarProfiles(merge.mergedCarProfiles);
      saveCarProfileLibrary(merge.mergedCarProfiles);

      if (merge.summary.activeProjectUpdatedFromRemote) {
        const updatedActive = normalizedMergedProjects.find(
          (p) => p.id === activeProjectIdRef.current
        );
        if (updatedActive) {
          hydrateActiveProjectFromSync(updatedActive);
        }
      }

      // Push merged library back to OneDrive folder
      const writeRes = await writeAllToLinkedSyncFolder(
        normalizedMergedProjects,
        merge.mergedCarProfiles
      );
      if (!writeRes.ok) {
        setFolderSyncState((prev) => ({
          ...prev,
          isSyncing: false,
          error: writeRes.error || 'Merged locally, but unable to write back to OneDrive folder.',
        }));
        return;
      }

      lastFolderSyncSignatureRef.current = nextSignature;
      setFolderSyncState((prev) => ({
        ...prev,
        isSyncing: false,
        lastSyncedAt: writeRes.updatedAt,
        lastSummary: merge.summary,
        lastNotice: noticeLabel || 'OneDrive folder synced cleanly',
        error: null,
      }));
    } finally {
      folderSyncBusyRef.current = false;
    }
  };

  // Inspect saved OneDrive folder on startup (auto-sync immediately when permission is already granted)
  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const info = await inspectSavedSyncFolder();
      if (cancelled) return;
      setFolderSyncState((prev) => ({
        ...prev,
        mode: info.mode,
        permission: info.permission,
        folderName: info.folderName,
        folderPath: info.folderPath ?? null,
      }));
      if (info.permission === 'granted' && info.folderName) {
        await runBidirectionalFolderSync('Synced with OneDrive folder on startup');
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Debounced Auto-Sync to linked OneDrive folder when projects or car profiles change
  useEffect(() => {
    if (
      folderSyncState.permission !== 'granted' ||
      !folderSyncState.folderName ||
      !folderSyncState.autoSync
    ) {
      return;
    }
    const sig = computeSyncLibrarySignature(projects, carProfiles);
    if (sig === lastFolderSyncSignatureRef.current) return;

    const timer = window.setTimeout(() => {
      if (folderSyncBusyRef.current) return;
      const latestProjects = projectsRef.current;
      const latestCars = carProfilesRef.current;
      const latestSig = computeSyncLibrarySignature(latestProjects, latestCars);
      if (latestSig === lastFolderSyncSignatureRef.current) return;

      folderSyncBusyRef.current = true;
      setFolderSyncState((prev) => ({ ...prev, isSyncing: true }));
      void writeAllToLinkedSyncFolder(latestProjects, latestCars)
        .then((res) => {
          if (res.ok) {
            lastFolderSyncSignatureRef.current = latestSig;
            setFolderSyncState((prev) => ({
              ...prev,
              isSyncing: false,
              lastSyncedAt: res.updatedAt,
              error: null,
            }));
          } else {
            setFolderSyncState((prev) => ({
              ...prev,
              isSyncing: false,
              error: res.error || 'Auto-sync to OneDrive folder failed.',
            }));
          }
        })
        .finally(() => {
          folderSyncBusyRef.current = false;
        });
    }, 1800);

    return () => window.clearTimeout(timer);
  }, [
    projects,
    carProfiles,
    folderSyncState.permission,
    folderSyncState.folderName,
    folderSyncState.autoSync,
  ]);

  const handlePickSyncFolder = async () => {
    const res = await pickSyncFolder();
    if (res.status === 'cancelled') return;
    if (res.status === 'linked' && res.connection) {
      setFolderSyncState((prev) => ({
        ...prev,
        mode: res.connection!.mode,
        permission: res.connection!.permission,
        folderName: res.connection!.folderName,
        folderPath: res.connection!.folderPath ?? null,
        error: null,
      }));
      await runBidirectionalFolderSync(`Linked & synced "${res.connection.folderName}"`);
      return;
    }
    setFolderSyncState((prev) => ({
      ...prev,
      error: res.error || 'Unable to link OneDrive folder.',
    }));
  };

  const handleReconnectSyncFolder = async () => {
    const res = await reconnectSavedSyncFolder();
    if (res.status === 'granted' && res.connection) {
      setFolderSyncState((prev) => ({
        ...prev,
        permission: 'granted',
        folderName: res.connection!.folderName,
        folderPath: res.connection!.folderPath ?? prev.folderPath,
        error: null,
      }));
      await runBidirectionalFolderSync(`Reconnected & synced "${res.connection.folderName}"`);
      return;
    }
    setFolderSyncState((prev) => ({
      ...prev,
      permission: res.connection?.permission ?? prev.permission,
      error: res.error || 'Folder permission was not granted.',
    }));
  };

  const handleUnlinkSyncFolder = async () => {
    await unlinkSyncFolder();
    lastFolderSyncSignatureRef.current = '';
    setFolderSyncState((prev) => ({
      ...prev,
      permission: 'unlinked',
      folderName: null,
      folderPath: null,
      lastSyncedAt: null,
      lastSummary: null,
      lastNotice: null,
      error: null,
    }));
  };

  const handleToggleFolderAutoSync = (enabled: boolean) => {
    saveFolderAutoSyncPreference(enabled);
    setFolderSyncState((prev) => ({ ...prev, autoSync: enabled }));
  };

  const handleExportSyncBundle = () => {
    const fileName = downloadSyncBundleFile(projectsRef.current, carProfilesRef.current);
    setFolderSyncState((prev) => ({
      ...prev,
      error: null,
      lastNotice: `Exported full sync bundle: ${fileName}`,
      lastSummary: {
        totalProjects: projectsRef.current.length,
        totalCarProfiles: carProfilesRef.current.length,
        pulledNewProjects: 0,
        pulledUpdatedProjects: 0,
        pushedProjects: projectsRef.current.length,
        pulledNewCarProfiles: 0,
        pulledUpdatedCarProfiles: 0,
        pushedCarProfiles: carProfilesRef.current.length,
        skippedInvalidFiles: 0,
        activeProjectUpdatedFromRemote: false,
      },
    }));
  };

  const handleImportSyncBundleFile = (rawText: string) => {
    const parsed = parseSyncBundleJson(rawText);
    if (!parsed) {
      setFolderSyncState((prev) => ({
        ...prev,
        error:
          'Invalid OneDrive Sync Bundle. Choose a FormMet-OneDrive-Sync-*.json or .formmet.json file.',
      }));
      return;
    }
    const merge = mergeSyncLibraries(
      projectsRef.current,
      carProfilesRef.current,
      parsed.projects,
      parsed.carProfiles,
      {
        activeProjectId: activeProjectIdRef.current,
        skippedInvalidFiles: parsed.skippedInvalidFiles,
      }
    );
    const normalizedMergedProjects = merge.mergedProjects.map(normalizeSyncedProject);
    setProjects(normalizedMergedProjects);
    saveProjectLibrary(normalizedMergedProjects);
    setCarProfiles(merge.mergedCarProfiles);
    saveCarProfileLibrary(merge.mergedCarProfiles);
    if (merge.summary.activeProjectUpdatedFromRemote) {
      const updatedActive = normalizedMergedProjects.find(
        (p) => p.id === activeProjectIdRef.current
      );
      if (updatedActive) {
        hydrateActiveProjectFromSync(updatedActive);
      }
    }
    const nowIso = new Date().toISOString();
    setFolderSyncState((prev) => ({
      ...prev,
      lastSyncedAt: nowIso,
      lastSummary: merge.summary,
      lastNotice: 'Imported & merged OneDrive Sync Bundle',
      error: null,
    }));
  };

  const handleQuickOpenLocalFile = async () => {
    const res = await openProjectFileDialog();
    if (res.status === 'cancelled') return;
    if (res.status === 'error') {
      showStatusToast(res.error || 'Unable to open selected project file.');
      return;
    }
    if (res.status === 'opened' && res.project) {
      handleImportProject(res.project);
      showStatusToast(`Opened ${res.fileName || res.project.name}`);
      return;
    }
    quickOpenFileRef.current?.click();
  };

  const handleQuickOpenFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const imported = parseUploadedProjectFile(text);
      if (!imported) {
        showStatusToast('Invalid FormMet project file (.formmet.json).');
        return;
      }
      handleImportProject(imported);
      showStatusToast(`Opened ${file.name}`);
    } catch {
      showStatusToast('Unable to read the selected file.');
    }
  };

  const handleLoadGuideCage = (templateId: CageTemplateId) => {
    const builtCage = createCageInputForTemplate(templateId, unit);
    setCageInput((prev) => ({
      ...prev,
      templateId,
      projectName: builtCage.projectName,
      ruleStandard: builtCage.ruleStandard,
      primarySpec: builtCage.primarySpec,
      secondarySpec: builtCage.secondarySpec,
      dimensions: builtCage.dimensions,
      nodes: builtCage.nodes,
      members: builtCage.members,
      kitSpec: builtCage.kitSpec,
      escortRearSpring: builtCage.escortRearSpring,
      escortRearLinkage: builtCage.escortRearLinkage,
      escortFrontLocate: builtCage.escortFrontLocate,
    }));
    setActiveTab('cage');
  };

  // --- Active Car Profile Garage Handlers ---
  const handleUpdateCarProfile = (next: CarProfile) => {
    setCarProfiles((prev) => {
      const updated = prev.map((p) => (p.id === next.id ? next : p));
      saveCarProfileLibrary(updated);
      return updated;
    });
  };

  const handleSelectCarProfile = (id: string) => {
    setActiveCarProfileId(id);
    saveActiveCarProfileId(id);
  };

  const handleAddCarProfile = (profile: CarProfile) => {
    setCarProfiles((prev) => {
      const updated = [profile, ...prev];
      saveCarProfileLibrary(updated);
      return updated;
    });
    setActiveCarProfileId(profile.id);
    saveActiveCarProfileId(profile.id);
  };

  const handleDuplicateCarProfile = (id: string) => {
    const src = carProfiles.find((p) => p.id === id);
    if (!src) return;
    const copy: CarProfile = {
      ...src,
      id: generateCarProfileId(),
      name: `${src.name} (Copy)`,
      updatedAt: new Date().toISOString(),
    };
    handleAddCarProfile(copy);
  };

  const handleDeleteCarProfile = (id: string) => {
    if (carProfiles.length <= 1) return;
    const remaining = carProfiles.filter((p) => p.id !== id);
    if (remaining.length === 0) return;
    saveCarProfileLibrary(remaining);
    setCarProfiles(remaining);
    if (id === activeCarProfileId) {
      setActiveCarProfileId(remaining[0].id);
      saveActiveCarProfileId(remaining[0].id);
    }
  };

  const handleAssignProjectToCar = (projectId: string, carId: string | undefined) => {
    setProjects((prev) => {
      const next = prev.map((p) => (p.id === projectId ? { ...p, carProfileId: carId } : p));
      saveProjectLibrary(next);
      return next;
    });
    setCarProfiles((prev) => {
      const next = prev.map((c) => {
        const existing = c.linkedProjectIds ?? [];
        if (c.id === carId) {
          return existing.includes(projectId)
            ? c
            : { ...c, linkedProjectIds: [...existing, projectId], updatedAt: new Date().toISOString() };
        }
        return existing.includes(projectId)
          ? { ...c, linkedProjectIds: existing.filter((id) => id !== projectId) }
          : c;
      });
      saveCarProfileLibrary(next);
      return next;
    });
  };

  const handleAttachQuoteToCar = (carId: string) => {
    try {
      const raw = window.localStorage.getItem(REF_STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : null;
      const defFab = createDefaultWorkshopFabState();
      const jobQuote = {
        ...defFab.jobQuote,
        ...(parsed?.workshopFab?.jobQuote ?? {}),
      };
      const res = calculateJobQuote(jobQuote);
      const summary = {
        quoteRef: jobQuote.quoteRef || 'FM-QUOTE',
        jobTitle: jobQuote.jobTitle || 'Workshop Quote',
        grandTotal: res.grandTotal,
        currency: jobQuote.currency || '£',
        itemCount: jobQuote.items?.length ?? 0,
        updatedAt: new Date().toISOString(),
      };
      setCarProfiles((prev) => {
        const next = prev.map((c) =>
          c.id === carId
            ? { ...c, lastQuoteSummary: summary, updatedAt: new Date().toISOString() }
            : c
        );
        saveCarProfileLibrary(next);
        return next;
      });
      setCarSyncToast(`Attached Quote (${summary.currency}${summary.grandTotal.toFixed(2)}) to Car Profile`);
      if (carToastTimerRef.current !== null) window.clearTimeout(carToastTimerRef.current);
      carToastTimerRef.current = window.setTimeout(() => setCarSyncToast(null), 2600);
    } catch {
      // Ignore storage read errors
    }
  };

  const computeSyncedPerformanceExtras = (
    profile: CarProfile,
    targetBrakeIn: BrakeSystemInput
  ) => {
    const refsSnap = readEngineeringRefsSnapshot();
    const savedRaceRally = refsSnap?.raceRally as Partial<RaceRallyRefState> | undefined;
    const overview = buildSyncedCarSetupOverview(profile, savedRaceRally);
    const brakeRes = calculateBrakeSystem(targetBrakeIn);
    return {
      frontRollStiffnessPct: Number(overview.rideArb.frontRollStiffPct.toFixed(1)),
      frontBrakeBiasPct: Number(brakeRes.actualFrontBiasPct.toFixed(1)),
    };
  };

  const handleSyncCarToAll = (profile: CarProfile) => {
    // 0. Capture pre-sync backup for one-click revert
    const refsBefore = readEngineeringRefsSnapshot();
    const summary = `WB ${profile.wheelbaseMm}mm · Tracks ${profile.frontTrackMm}/${profile.rearTrackMm}mm · ${profile.vehicleMassKg}kg · ${profile.finalDrive}:1`;
    setCarSyncBackup({
      profileName: profile.name,
      summary,
      suspensionInput,
      transmissionInput,
      performanceSimInput,
      brakeSystemInput,
      cageInput,
      refsSnapshot: refsBefore,
    });

    // 1. Sync Suspension, Brake System, Transmission, Performance Simulator & Cage Track Widths
    const nextSyncedTx = applyCarProfileToTransmission(profile, transmissionInput);
    const nextSyncedBrakes = syncBrakeInputFromCarProfile(brakeSystemInput, profile);
    setSuspensionInput((prev) => applyCarProfileToSuspension(profile, prev));
    setBrakeSystemInput(nextSyncedBrakes);
    setTransmissionInput(nextSyncedTx);
    setCageInput((prev) => applyCarProfileToCage(profile, prev, unit));

    // 2. Sync Engineering References saved state via safeStorage (so it works even if unmounted)
    const parsed = refsBefore ?? null;
    const defFab = createDefaultWorkshopFabState();
    const existingQuote = {
      ...defFab.jobQuote,
      ...((parsed?.workshopFab as { jobQuote?: Record<string, unknown> } | undefined)?.jobQuote ?? {}),
    };
    const base = {
      activeTool: (typeof parsed?.activeTool === 'string' ? parsed.activeTool : 'limits-fits'),
      handbook: {
        ...createDefaultEngineeringRefState(),
        ...((parsed?.handbook as Record<string, unknown> | undefined) ?? {}),
      },
      raceRally: {
        ...createDefaultRaceRallyRefState(),
        ...((parsed?.raceRally as Record<string, unknown> | undefined) ?? {}),
      },
      extended: {
        ...createDefaultExtendedRaceRallyState(),
        ...((parsed?.extended as Record<string, unknown> | undefined) ?? {}),
      },
      extended2: {
        ...createDefaultExtended2State(),
        ...((parsed?.extended2 as Record<string, unknown> | undefined) ?? {}),
      },
      workshopFab: {
        ...defFab,
        ...((parsed?.workshopFab as Record<string, unknown> | undefined) ?? {}),
        jobQuote: {
          ...existingQuote,
          customerName: profile.customerOrDriver || existingQuote.customerName,
        },
      },
    };
    const syncedRefs = applyCarProfileToEngineeringRefs(profile, base);
    writeEngineeringRefsSnapshot(syncedRefs);

    const perfExtras = computeSyncedPerformanceExtras(profile, nextSyncedBrakes);
    setPerformanceSimInput((prev) =>
      syncPerformanceInputFromCarAndTransmission(prev, profile, nextSyncedTx, perfExtras)
    );

    // 3. Trigger live sync if EngineeringReferencesWorkspace is currently mounted
    setCarSyncVersion((v) => v + 1);

    // 4. Actionable confirmation toast with preview summary & one-click Revert
    setCarSyncToast(`Synced "${profile.name}" (${summary})`);
    if (carToastTimerRef.current !== null) {
      window.clearTimeout(carToastTimerRef.current);
    }
    carToastTimerRef.current = window.setTimeout(() => {
      setCarSyncToast(null);
      setCarSyncBackup(null);
    }, 6500);
  };

  const handleRevertCarSync = () => {
    if (!carSyncBackup) return;
    setSuspensionInput(carSyncBackup.suspensionInput);
    setTransmissionInput(carSyncBackup.transmissionInput);
    setPerformanceSimInput(carSyncBackup.performanceSimInput);
    setBrakeSystemInput(carSyncBackup.brakeSystemInput);
    setCageInput(carSyncBackup.cageInput);
    if (carSyncBackup.refsSnapshot) {
      writeEngineeringRefsSnapshot(carSyncBackup.refsSnapshot);
    }
    const revertedName = carSyncBackup.profileName;
    setCarSyncBackup(null);
    showStatusToast(`Reverted sync from "${revertedName}"`, 2200);
  };

  const handleQuickSearchSelect = (target: QuickSearchTarget) => {
    if (target.action === 'open-car-overview') {
      setCarOverviewOpen(true);
      return;
    }
    if (target.action === 'open-car-profile') {
      setCarProfileOpen(true);
      return;
    }
    if (target.action === 'open-export-hub') {
      setExportOpen(true);
      return;
    }
    if (target.action === 'export-cage-cut-sheet') {
      if (cageResult) {
        void import('./utils/cageShopCutSheetPdf').then(({ exportCageShopCutSheetPDF }) => {
          exportCageShopCutSheetPDF(cageInput, cageResult, unit);
          showStatusToast('Exported Shop Cut, Cope & Bend Sheet PDF');
        });
      }
      return;
    }
    if (target.action === 'toggle-units') {
      const nextUnit: UnitSystem = unit === 'mm' ? 'in' : 'mm';
      handleUnitChange(nextUnit);
      showStatusToast(`Switched workshop units to ${nextUnit === 'in' ? 'Imperial (in)' : 'Metric (mm)'}`);
      return;
    }
    if (target.action === 'open-projects') {
      setProjectsModalMode('library');
      return;
    }
    if (target.action === 'open-samples') {
      setEscortSamplesOpen(true);
      return;
    }
    if (target.action === 'save-as-file') {
      void handleSaveAsFileDialog();
      return;
    }
    if (target.action === 'open-local-file') {
      void handleQuickOpenLocalFile();
      return;
    }
    if (target.action === 'export-one-click-build-pack') {
      void import('./utils/carBuildPackExporter').then(({ exportCompleteCarBuildPackZip }) => {
        exportCompleteCarBuildPackZip(
          activeCarProfile,
          projects.filter((p) => p.carProfileId === activeCarProfile.id),
          {
            unit,
            sheetInput,
            sheetResult: sheetResult ?? undefined,
            rollingInput,
            rollingResult: rollingResult ?? undefined,
            shrinkStretchInput,
            shrinkStretchResult: shrinkStretchResult ?? undefined,
            panelFormingInput,
            panelFormingResult: panelFormingResult ?? undefined,
            bracketInput,
            bracketResult: bracketResult ?? undefined,
            tubeInput,
            tubeResult: tubeResult ?? undefined,
            jointInput,
            jointResult: jointResult ?? undefined,
            cageInput,
            cageResult: cageResult ?? undefined,
            performanceSimInput,
            brakeSystemInput,
          }
        );
      });
      return;
    }
    recordRecentToolId(target.id);
    if (target.toolMakingToolId) {
      const nextToolId = target.toolMakingToolId;
      setToolMakingInput((prev) => selectToolMakingTool(prev, nextToolId, unit));
    }
    setActiveTab(target.tab);
    if (target.id === 'wiring-cold-crank-pinout') {
      setTimeout(() => window.dispatchEvent(new CustomEvent('formmet:wiring-mode', { detail: 'cold-crank-pinout' })), 50);
    } else if (target.id === 'wiring-loom-pdm') {
      setTimeout(() => window.dispatchEvent(new CustomEvent('formmet:wiring-mode', { detail: 'whole-car-loom' })), 50);
    } else if (target.id === 'susp-front-kinematics') {
      setTimeout(() => window.dispatchEvent(new CustomEvent('formmet:suspension-mode', { detail: 'front-kinematics' })), 50);
    }
    if (target.refToolId) {
      setRequestedRefTool((prev) => ({
        toolId: target.refToolId!,
        seq: (prev?.seq ?? 0) + 1,
      }));
      if (target.id === 'ref-17c') {
        setTimeout(() => window.dispatchEvent(new CustomEvent('formmet:open-header-equalizer')), 60);
      }
    }
    if (target.fabToolId) {
      setRequestedFabTool((prev) => ({
        toolId: target.fabToolId!,
        seq: (prev?.seq ?? 0) + 1,
      }));
    }
  };

  const cageCutLengthsMm = useMemo(() => {
    if (!cageResult) return [];
    const scaleToMm = unit === 'in' ? 25.4 : 1;
    return cageResult.members.map((m) => ({
      label: `${m.spec.code} ${m.spec.name}`,
      lengthMm: m.cutLength * scaleToMm,
    }));
  }, [cageResult, unit]);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <Header
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        onOpenExport={() => setExportOpen(true)}
        onOpenEscortSamples={() => setEscortSamplesOpen(true)}
        onOpenAbout={() => setAboutOpen(true)}
        activeProjectName={currentProjectSnapshot.name}
        linkedFileName={linkedFileName}
        projectCount={projects.length}
        justSaved={justSaved}
        hasUnsavedChanges={hasUnsavedChanges}
        onSaveProject={() => {
          if (linkedFileName) {
            void handleSaveProjectFile();
          } else {
            handleSaveCurrentProject();
          }
        }}
        onSaveAsFile={() => void handleSaveAsFileDialog()}
        onOpenProjects={() => setProjectsModalMode('library')}
        onCreateNewProject={() => setProjectsModalMode('new')}
        activeCarName={activeCarProfile.name}
        onOpenCarProfile={() => setCarProfileOpen(true)}
        onOpenCarOverview={() => setCarOverviewOpen(true)}
        onOpenShopLibrary={() => setShopLibraryOpen(true)}
        onOpenQuickSearch={() => setQuickSearchOpen(true)}
        onSelectQuickSearchTarget={handleQuickSearchSelect}
        canUndo={canUndo}
        canRedo={canRedo}
        onUndo={() => handleUndo(false)}
        onRedo={() => handleRedo(false)}
      />

      <main className="flex-1 print-full">
        <WorkspaceErrorBoundary
          resetKey={activeTab}
          title="Workspace Render Error"
          onResetWorkspace={() => {
            if (activeTab === 'sheet') setSheetInput(createDefaultSheetInput(unit));
            else if (activeTab === 'rolling') setRollingInput(createDefaultPlateRollInput(unit));
            else if (activeTab === 'shrink-stretch')
              setShrinkStretchInput(createDefaultShrinkStretchInput(unit));
            else if (activeTab === 'panel-forming')
              setPanelFormingInput(createDefaultPanelFormingInput(unit));
            else if (activeTab === 'brackets') setBracketInput(createDefaultBracketInput(unit));
            else if (activeTab === 'tool-making')
              setToolMakingInput(createDefaultToolMakingInput(unit));
            else if (activeTab === 'tube') setTubeInput(createDefaultTubeInput(unit));
            else if (activeTab === 'joint') setJointInput(createDefaultJointInput(unit));
            else if (activeTab === 'cage') setCageInput(createDefaultCageInput(unit));
          }}
        >
        {activeTab === 'sheet' && sheetResult && (
          <SheetBendingWorkspace
            unit={unit}
            onUnitChange={handleUnitChange}
            input={sheetInput}
            onChange={setSheetInput}
            result={sheetResult}
            onReset={() => setSheetInput(createDefaultSheetInput(unit))}
            onOpenSheetNesting={() => {
              setActiveTab('fab-tools');
              setRequestedFabTool((prev) => ({
                toolId: 'sheet-nesting',
                seq: (prev?.seq ?? 0) + 1,
              }));
            }}
            onOpenJobQuote={() => {
              setActiveTab('engineering-ref');
              setRequestedRefTool((prev) => ({
                toolId: 'job-quote-estimator',
                seq: (prev?.seq ?? 0) + 1,
              }));
            }}
          />
        )}

        <Suspense
          fallback={
            <div className="max-w-[1600px] mx-auto px-6 py-14 text-center text-xs font-medium text-slate-500">
              Loading engineering workspace…
            </div>
          }
        >

        {activeTab === 'rolling' && rollingResult && (
          <PlateRollingWorkspace
            unit={unit}
            onUnitChange={handleUnitChange}
            input={rollingInput}
            onChange={setRollingInput}
            result={rollingResult}
            onReset={() => setRollingInput(createDefaultPlateRollInput(unit))}
            onOpenSheetNesting={() => {
              setActiveTab('fab-tools');
              setRequestedFabTool((prev) => ({
                toolId: 'sheet-nesting',
                seq: (prev?.seq ?? 0) + 1,
              }));
            }}
            onOpenJobQuote={() => {
              setActiveTab('engineering-ref');
              setRequestedRefTool((prev) => ({
                toolId: 'job-quote-estimator',
                seq: (prev?.seq ?? 0) + 1,
              }));
            }}
          />
        )}

        {activeTab === 'shrink-stretch' && shrinkStretchResult && (
          <ShrinkStretchWorkspace
            unit={unit}
            onUnitChange={handleUnitChange}
            input={shrinkStretchInput}
            onChange={setShrinkStretchInput}
            result={shrinkStretchResult}
            onReset={() => setShrinkStretchInput(createDefaultShrinkStretchInput(unit))}
          />
        )}

        {activeTab === 'panel-forming' && panelFormingResult && (
          <PanelFormingWorkspace
            unit={unit}
            onUnitChange={handleUnitChange}
            input={panelFormingInput}
            onChange={setPanelFormingInput}
            result={panelFormingResult}
            onReset={() => setPanelFormingInput(createDefaultPanelFormingInput(unit))}
            onOpenSheetNesting={() => {
              setActiveTab('fab-tools');
              setRequestedFabTool((prev) => ({
                toolId: 'sheet-nesting',
                seq: (prev?.seq ?? 0) + 1,
              }));
            }}
            onOpenJobQuote={() => {
              setActiveTab('engineering-ref');
              setRequestedRefTool((prev) => ({
                toolId: 'job-quote-estimator',
                seq: (prev?.seq ?? 0) + 1,
              }));
            }}
          />
        )}

        {activeTab === 'brackets' && bracketResult && (
          <BracketDesignWorkspace
            unit={unit}
            onUnitChange={handleUnitChange}
            input={bracketInput}
            onChange={setBracketInput}
            result={bracketResult}
            onReset={() => setBracketInput(createDefaultBracketInput(unit))}
            onOpenSheetNesting={() => {
              setActiveTab('fab-tools');
              setRequestedFabTool((prev) => ({
                toolId: 'sheet-nesting',
                seq: (prev?.seq ?? 0) + 1,
              }));
            }}
            onOpenJobQuote={() => {
              setActiveTab('engineering-ref');
              setRequestedRefTool((prev) => ({
                toolId: 'job-quote-estimator',
                seq: (prev?.seq ?? 0) + 1,
              }));
            }}
          />
        )}

        {activeTab === 'fab-tools' && (
          <MotorsportFabWorkspace
            unit={unit}
            onUnitChange={handleUnitChange}
            requestedTool={requestedFabTool}
          />
        )}

        {activeTab === 'tube' && tubeResult && (
          <TubeBendingWorkspace
            unit={unit}
            onUnitChange={handleUnitChange}
            input={tubeInput}
            onChange={setTubeInput}
            result={tubeResult}
            onReset={() => setTubeInput(createDefaultTubeInput(unit))}
            onOpenStockOptimizer={() => {
              setActiveTab('engineering-ref');
              setRequestedRefTool((prev) => ({
                toolId: 'stock-cut-optimizer',
                seq: (prev?.seq ?? 0) + 1,
              }));
            }}
            onOpenJobQuote={() => {
              setActiveTab('engineering-ref');
              setRequestedRefTool((prev) => ({
                toolId: 'job-quote-estimator',
                seq: (prev?.seq ?? 0) + 1,
              }));
            }}
          />
        )}

        {activeTab === 'joint' && jointResult && (
          <JointProfilingWorkspace
            unit={unit}
            onUnitChange={handleUnitChange}
            input={jointInput}
            onChange={setJointInput}
            result={jointResult}
            onReset={() => setJointInput(createDefaultJointInput(unit))}
          />
        )}

        {activeTab === 'cage' && cageResult && (
          <CageAssemblyWorkspace
            unit={unit}
            onUnitChange={handleUnitChange}
            input={cageInput}
            onChange={setCageInput}
            result={cageResult}
            onReset={() => setCageInput(createDefaultCageInput(unit))}
            onSendToTubeBender={(nextTube) => {
              setTubeInput(nextTube);
              setActiveTab('tube');
            }}
            onSendToJointNotcher={(nextJoint) => {
              setJointInput(nextJoint);
              setActiveTab('joint');
            }}
            onSendToSheetBender={(nextSheet) => {
              setSheetInput(nextSheet);
              setActiveTab('sheet');
            }}
            onOpenEscortSamples={() => setEscortSamplesOpen(true)}
          />
        )}

        {activeTab === 'solid-studio' && cageResult && (
          <SolidRenderWorkspace
            unit={unit}
            cageInput={cageInput}
            cageResult={cageResult}
            suspensionInput={suspensionInput}
            carProfile={activeCarProfile}
            onOpenCageWorkspace={() => setActiveTab('cage')}
            onUpdateEscortArchFlare={(escortArchFlare) =>
              setCageInput((prev) => ({ ...prev, escortArchFlare }))
            }
            onUpdateEscortWheelDesign={(escortWheelDesign) =>
              setCageInput((prev) => ({ ...prev, escortWheelDesign }))
            }
            onUpdateEscortFrontBumpers={(escortFrontBumpers) =>
              setCageInput((prev) => ({ ...prev, escortFrontBumpers }))
            }
            onUpdateEscortRearSpoilerFinish={(escortRearSpoilerFinish) =>
              setCageInput((prev) => ({ ...prev, escortRearSpoilerFinish }))
            }
            onUpdateEscortHeadlampStyle={(escortHeadlampStyle) =>
              setCageInput((prev) => ({ ...prev, escortHeadlampStyle }))
            }
            onUpdateEscortMk2InnerWingHoleSpec={(escortMk2InnerWingHoleSpec) =>
              setCageInput((prev) => ({ ...prev, escortMk2InnerWingHoleSpec }))
            }
            onUpdateEscortSpotlightConfig={(escortSpotlightConfig) =>
              setCageInput((prev) => ({ ...prev, escortSpotlightConfig }))
            }
            onUpdateEscortFrontSpoiler={(escortFrontSpoiler) =>
              setCageInput((prev) => ({ ...prev, escortFrontSpoiler }))
            }
            onUpdateEscortRearBumper={(escortRearBumper) =>
              setCageInput((prev) => ({ ...prev, escortRearBumper }))
            }
          />
        )}

        {activeTab === 'materials' && (
          <MaterialSpecView
            unit={unit}
            onUnitChange={handleUnitChange}
            onApplyMaterialToSheet={(materialId) => {
              setSheetInput((prev) => ({ ...prev, materialId }));
              setActiveTab('sheet');
            }}
            onApplyMaterialToRolling={(materialId) => {
              setRollingInput((prev) => ({ ...prev, materialId }));
              setActiveTab('rolling');
            }}
            onApplyMaterialToShrinkStretch={(materialId) => {
              setShrinkStretchInput((prev) => ({ ...prev, materialId }));
              setActiveTab('shrink-stretch');
            }}
            onApplyMaterialToPanelForming={(materialId) => {
              setPanelFormingInput((prev) => ({ ...prev, materialId }));
              setActiveTab('panel-forming');
            }}
            onApplyMaterialToBracket={(materialId) => {
              setBracketInput((prev) => ({ ...prev, materialId }));
              setActiveTab('brackets');
            }}
            onApplyMaterialToTube={(materialId) => {
              setTubeInput((prev) => ({ ...prev, materialId }));
              setActiveTab('tube');
            }}
            onApplyTubeToJoint={(presetIdx) => {
              const p = STANDARD_TUBE_PRESETS[presetIdx];
              if (!p) return;
              const sc = unit === 'in' ? 1 / 25.4 : 1;
              const dec = unit === 'in' ? 3 : 2;
              setJointInput((prev) => ({
                ...prev,
                branch: {
                  ...prev.branch,
                  shape: p.shape,
                  height: Number((p.height * sc).toFixed(dec)),
                  width: Number((p.width * sc).toFixed(dec)),
                  wallThickness: Number((p.wall * sc).toFixed(dec)),
                  cornerRadius: Number((p.radius * sc).toFixed(dec)),
                },
              }));
              setActiveTab('joint');
            }}
            onApplyTubeToolingProfile={(prof) => {
              const sc = unit === 'in' ? 1 / 25.4 : 1;
              const dec = unit === 'in' ? 3 : 2;
              setTubeInput((prev) => ({
                ...prev,
                toolingProfileId: prof.id,
                centerlineRadius: Number((prof.clrMm * sc).toFixed(dec)),
                minClampStraight: Number((prof.minClampStraightMm * sc).toFixed(dec)),
                dieStartOffset: Number((prof.dieStartOffsetMm * sc).toFixed(dec)),
                mandrelType: prof.mandrelType,
                springbackScale: prof.springbackScale,
                baseSpringbackOffsetDeg: prof.baseOffsetDeg ?? 0,
                materialId: prof.materialId ?? prev.materialId,
              }));
              setActiveTab('tube');
            }}
            onApplySheetToolingProfile={(prof) => {
              const sc = unit === 'in' ? 1 / 25.4 : 1;
              const dec = unit === 'in' ? 3 : 2;
              setSheetInput((prev) => ({
                ...prev,
                toolingProfileId: prof.id,
                process: prof.process,
                autoVDie: false,
                vDieOpening: Number((prof.vDieOpeningMm * sc).toFixed(dec)),
                insideRadius: Number((prof.insideRadiusMm * sc).toFixed(dec)),
                kFactorMode: prof.kFactorMode,
                manualKFactor: prof.manualKFactor,
                springbackScale: prof.springbackScale,
                materialId: prof.materialId ?? prev.materialId,
              }));
              setActiveTab('sheet');
            }}
          />
        )}
        {activeTab === 'tool-making' && toolMakingResult && (
          <ToolMakingWorkspace
            unit={unit}
            onUnitChange={handleUnitChange}
            input={toolMakingInput}
            onChange={setToolMakingInput}
            result={toolMakingResult}
            onReset={() => setToolMakingInput(createDefaultToolMakingInput(unit))}
            onOpenStockOptimizer={() => {
              setActiveTab('engineering-ref');
              setRequestedRefTool((prev) => ({
                toolId: 'stock-cut-optimizer',
                seq: (prev?.seq ?? 0) + 1,
              }));
            }}
            onOpenSheetNesting={() => {
              setActiveTab('fab-tools');
              setRequestedFabTool((prev) => ({
                toolId: 'sheet-nesting',
                seq: (prev?.seq ?? 0) + 1,
              }));
            }}
            onOpenJobQuote={() => {
              setActiveTab('engineering-ref');
              setRequestedRefTool((prev) => ({
                toolId: 'job-quote-estimator',
                seq: (prev?.seq ?? 0) + 1,
              }));
            }}
          />
        )}
        {activeTab === 'torque' && (
          <TorqueSpecWorkspace
            unit={unit}
            onUnitChange={handleUnitChange}
            input={torqueInput}
            onChange={setTorqueInput}
            onReset={() =>
              setTorqueInput(
                createDefaultTorqueInput(unit === 'in' ? 'imperial' : 'metric')
              )
            }
          />
        )}
        {activeTab === 'welding' && (
          <WeldingWorkspace
            unit={unit}
            onUnitChange={handleUnitChange}
            input={weldingInput}
            onChange={setWeldingInput}
            onReset={() => setWeldingInput(createDefaultWeldingInput())}
          />
        )}
        {activeTab === 'drilling' && (
          <DrillingWorkspace
            unit={unit}
            onUnitChange={handleUnitChange}
            input={drillInput}
            onChange={setDrillInput}
            onReset={() => setDrillInput(createDefaultDrillInput())}
          />
        )}
        {activeTab === 'lathe-turning' && (
          <LatheTurningWorkspace
            unit={unit}
            onUnitChange={handleUnitChange}
            input={latheTurningInput}
            onChange={setLatheTurningInput}
            onReset={() => setLatheTurningInput(createDefaultLatheTurningInput())}
          />
        )}
        {activeTab === 'coachbuilding' && (
          <CoachbuildingWorkspace
            unit={unit}
            onUnitChange={handleUnitChange}
            state={coachbuildingState}
            onChange={setCoachbuildingState}
            onReset={() =>
              setCoachbuildingState({
                mode: coachbuildingState.mode,
                curveInput: createDefaultCompoundCurveInput(),
                seamInput: createDefaultEdgeSeamInput(),
                punchInput: createDefaultPunchingDieInput(),
              })
            }
          />
        )}
        {activeTab === 'festive-fab' && (
          <FestiveMetalcraftWorkspace
            unit={unit}
            onUnitChange={handleUnitChange}
            state={festiveState}
            onChange={setFestiveState}
            onReset={() =>
              setFestiveState({
                mode: festiveState.mode,
                starInput: createDefaultFoldedStarInput(),
                treeInput: createDefaultSlottedTreeInput(),
                baubleInput: createDefaultPunchedBaubleInput(),
              })
            }
          />
        )}
        {activeTab === 'hydroforming' && (
          <HydroformingWorkspace
            unit={unit}
            onUnitChange={handleUnitChange}
            state={hydroformingState}
            onChange={setHydroformingState}
            onReset={() =>
              setHydroformingState({
                mode: hydroformingState.mode,
                coneInput: createDefaultExhaustConeHydroInput(),
                pillowInput: createDefaultPillowDomeHydroInput(),
                cavityInput: createDefaultCavityDieHydroInput(),
              })
            }
          />
        )}
        {activeTab === 'shop-geometry' && (
          <ShopGeometryWorkspace
            unit={unit}
            onUnitChange={handleUnitChange}
            state={shopGeometryState}
            onChange={setShopGeometryState}
            onReset={() =>
              setShopGeometryState({
                mode: shopGeometryState.mode,
                circleInput: createDefaultCircleCenterInput(),
                trilatInput: createDefaultTrilaterationInput(),
                diagInput: createDefaultDiagonalRuleInput(),
                ellipseInput: createDefaultStringEllipseInput(),
                pcdInput: createDefaultDividerPcdInput(),
                tubeInput: createDefaultTubeReverseInput(),
              })
            }
          />
        )}
        {activeTab === 'wiring' && (
          <WiringWorkspace
            unit={unit}
            onUnitChange={handleUnitChange}
            input={wireInput}
            onChange={setWireInput}
            onReset={() => setWireInput(createDefaultWireInput())}
          />
        )}
        {activeTab === 'suspension' && (
          <SuspensionWorkspace
            unit={unit}
            onUnitChange={handleUnitChange}
            input={suspensionInput}
            onChange={setSuspensionInput}
            onReset={() => setSuspensionInput(createDefaultSuspensionInput())}
            activeCarName={activeCarProfile.name}
            onSyncActiveCar={() => handleSyncCarToAll(activeCarProfile)}
          />
        )}
        {activeTab === 'transmission' && (
          <TransmissionWorkspace
            unit={unit}
            onUnitChange={handleUnitChange}
            input={transmissionInput}
            onChange={setTransmissionInput}
            onReset={() => setTransmissionInput(createDefaultTransmissionInput())}
            activeCarName={activeCarProfile.name}
            onSyncActiveCar={() => handleSyncCarToAll(activeCarProfile)}
          />
        )}
        {activeTab === 'brakes' && (
          <BrakeSystemWorkspace
            unit={unit}
            onUnitChange={handleUnitChange}
            input={brakeSystemInput}
            onChange={setBrakeSystemInput}
            onReset={() => setBrakeSystemInput(createDefaultBrakeSystemInput())}
            activeCarName={activeCarProfile.name}
            onSyncActiveCar={() => {
              setBrakeSystemInput((prev) =>
                syncBrakeInputFromCarProfile(prev, activeCarProfile)
              );
              showStatusToast(
                `Synced "${activeCarProfile.name}" mass, wheelbase, CG, discs & tyres into Brake System`
              );
            }}
            onApplyBiasToPerformance={(biasPct) => {
              setPerformanceSimInput((prev) => ({
                ...prev,
                frontBrakeBiasPct: Number(biasPct.toFixed(1)),
              }));
              showStatusToast(
                `Applied ${biasPct.toFixed(1)}% front hydraulic brake bias to Performance Simulator`
              );
            }}
          />
        )}
        {activeTab === 'performance' && (
          <PerformanceSimWorkspace
            unit={unit}
            onUnitChange={handleUnitChange}
            input={performanceSimInput}
            onChange={setPerformanceSimInput}
            onReset={() => setPerformanceSimInput(createDefaultPerformanceSimInput())}
            activeCarName={activeCarProfile.name}
            onSyncActiveCar={() => {
              const extras = computeSyncedPerformanceExtras(activeCarProfile, brakeSystemInput);
              setPerformanceSimInput((prev) =>
                syncPerformanceInputFromCarAndTransmission(
                  prev,
                  activeCarProfile,
                  transmissionInput,
                  extras
                )
              );
              showStatusToast(
                `Synced "${activeCarProfile.name}" chassis, gearbox, ${extras.frontRollStiffnessPct}% F roll stiffness & ${extras.frontBrakeBiasPct}% F brake bias`
              );
            }}
          />
        )}
        {activeTab === 'engineering-ref' && (
          <EngineeringReferencesWorkspace
            unit={unit}
            onUnitChange={handleUnitChange}
            activeCarProfile={activeCarProfile}
            carSyncVersion={carSyncVersion}
            onOpenCarProfile={() => setCarProfileOpen(true)}
            onSyncCarProfile={() => handleSyncCarToAll(activeCarProfile)}
            requestedRefTool={requestedRefTool}
            cageCutLengthsMm={cageCutLengthsMm}
            cageAuditBridge={extractMsukCageMetrics(cageInput, cageResult, unit)}
            torqueSpecSummary={(() => {
              const res = calculateFastenerTorque(torqueInput);
              return {
                fastener: `Active Torque Spec (${res.size.designation})`,
                boltSize: `${res.size.designation} · ${res.grade.shortLabel}`,
                condition: LUBE_COEFFICIENTS[torqueInput.lube]?.shortLabel ?? res.lubeLabel,
                specTorqueNm: res.finalTorqueNm,
              };
            })()}
          />
        )}
        {activeTab === 'clever-techniques' && (
          <CleverTechniquesWorkspace
            unit={unit}
            onUnitChange={handleUnitChange}
            onNavigateTab={(tab) => setActiveTab(tab)}
          />
        )}
        {activeTab === 'coffee-arcade' && <CoffeeArcadeWorkspace />}
        </Suspense>
        </WorkspaceErrorBoundary>
      </main>

      <footer className="border-t border-slate-200 bg-white py-3 px-6 text-xs text-slate-500 no-print">
        <div className="max-w-[1600px] mx-auto flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span>FormMetal - Metal Fabrication &amp; Motorsport Suite</span>
            <button
              type="button"
              onClick={() => setAboutOpen(true)}
              className="text-blue-600 hover:text-blue-700 font-medium underline underline-offset-2 cursor-pointer"
            >
              About &amp; Disclaimer
            </button>
          </div>
          <span className="font-mono">
            DIN 6935 K-Factor · Rotary Draw Wall Mechanics · 3D Parametric Tube &amp; Rollcage Assembly
          </span>
        </div>
      </footer>

      {exportOpen &&
        sheetResult &&
        rollingResult &&
        shrinkStretchResult &&
        panelFormingResult &&
        bracketResult &&
        toolMakingResult &&
        tubeResult &&
        jointResult &&
        cageResult && (
          <Suspense fallback={null}>
            <ExportModal
              isOpen={exportOpen}
              onClose={() => setExportOpen(false)}
              activeTab={activeTab}
              unit={unit}
              activeCarProfile={activeCarProfile}
              linkedProjects={projects.filter((p) => p.carProfileId === activeCarProfile.id)}
              sheetInput={sheetInput}
              sheetResult={sheetResult}
              rollingInput={rollingInput}
              rollingResult={rollingResult}
              shrinkStretchInput={shrinkStretchInput}
              shrinkStretchResult={shrinkStretchResult}
              panelFormingInput={panelFormingInput}
              panelFormingResult={panelFormingResult}
              bracketInput={bracketInput}
              bracketResult={bracketResult}
              toolMakingInput={toolMakingInput}
              toolMakingResult={toolMakingResult}
              tubeInput={tubeInput}
              tubeResult={tubeResult}
              jointInput={jointInput}
              jointResult={jointResult}
              cageInput={cageInput}
              cageResult={cageResult}
              performanceSimInput={performanceSimInput}
              brakeSystemInput={brakeSystemInput}
            />
          </Suspense>
        )}

      {escortSamplesOpen && (
        <Suspense fallback={null}>
          <EscortSamplesModal
            isOpen={escortSamplesOpen}
            onClose={() => setEscortSamplesOpen(false)}
            unit={unit}
            onLoadGuideCage={handleLoadGuideCage}
            onLoadSheetSample={(nextSheet) => {
              setSheetInput(nextSheet);
              setActiveTab('sheet');
            }}
            onLoadTubeSample={(nextTube) => {
              setTubeInput(nextTube);
              setActiveTab('tube');
            }}
            onLoadJointSample={(nextJoint) => {
              setJointInput(nextJoint);
              setActiveTab('joint');
            }}
          />
        </Suspense>
      )}

      {projectsModalMode !== null && (
        <Suspense fallback={null}>
          <ProjectsModal
            isOpen={projectsModalMode !== null}
            initialMode={projectsModalMode ?? 'library'}
            onClose={() => setProjectsModalMode(null)}
            projects={projects}
            activeProjectId={activeProjectId}
            currentProjectSnapshot={currentProjectSnapshot}
            linkedFileName={linkedFileName}
            onSaveCurrentProject={handleSaveCurrentProject}
            onSaveProjectFile={handleSaveProjectFile}
            onSaveAsFileDialog={handleSaveAsFileDialog}
            onSaveAsNewProject={handleSaveAsNewProject}
            onCreateNewProject={handleCreateNewProject}
            onSwitchProject={handleSwitchProject}
            onDuplicateProject={handleDuplicateProject}
            onRenameProject={handleRenameProject}
            onDeleteProject={handleDeleteProject}
            onImportProject={handleImportProject}
            carProfiles={carProfiles}
            activeCarProfileId={activeCarProfileId}
            onAssignProjectToCar={handleAssignProjectToCar}
            onOpenJobQuote={() => {
              handleSelectTab('engineering-ref');
              setRequestedRefTool((prev) => ({
                toolId: 'job-quote-estimator',
                seq: (prev?.seq ?? 0) + 1,
              }));
            }}
            folderSyncState={folderSyncState}
            onPickSyncFolder={handlePickSyncFolder}
            onReconnectSyncFolder={handleReconnectSyncFolder}
            onUnlinkSyncFolder={handleUnlinkSyncFolder}
            onSyncFolderNow={() => runBidirectionalFolderSync('Synced with OneDrive folder')}
            onToggleFolderAutoSync={handleToggleFolderAutoSync}
            onExportSyncBundle={handleExportSyncBundle}
            onImportSyncBundleFile={handleImportSyncBundleFile}
          />
        </Suspense>
      )}

      {saveAsModalOpen && (
        <Suspense fallback={null}>
          <SaveFileAsModal
            isOpen={saveAsModalOpen}
            defaultProjectName={currentProjectSnapshot.name}
            onClose={() => setSaveAsModalOpen(false)}
            onConfirmSaveAs={handleConfirmFallbackSaveAs}
          />
        </Suspense>
      )}

      <input
        ref={quickOpenFileRef}
        type="file"
        accept=".json,.formmet.json,application/json"
        onChange={handleQuickOpenFileChange}
        className="hidden"
      />

      {carProfileOpen && (
        <Suspense fallback={null}>
          <CarProfileModal
            isOpen={carProfileOpen}
            onClose={() => setCarProfileOpen(false)}
            unit={unit}
            profiles={carProfiles}
            activeProfile={activeCarProfile}
            onUpdateProfile={handleUpdateCarProfile}
            onSelectProfile={handleSelectCarProfile}
            onAddProfile={handleAddCarProfile}
            onDuplicateProfile={handleDuplicateCarProfile}
            onDeleteProfile={handleDeleteCarProfile}
            onSyncToAllCalculators={handleSyncCarToAll}
            projects={projects}
            activeProjectId={activeProjectId}
            onSwitchProject={handleSwitchProject}
            onAssignProjectToCar={handleAssignProjectToCar}
            onAttachActiveQuote={handleAttachQuoteToCar}
            onExportWorkshopPacket={(profile) => {
              void import('./utils/workshopBuildPacketPdf').then(
                ({ exportWorkshopBuildPacketPDF }) => {
                  exportWorkshopBuildPacketPDF({
                    carProfile: profile,
                    linkedProjects: projects.filter((p) => p.carProfileId === profile.id),
                    unit,
                    cageInput,
                    cageResult: cageResult ?? undefined,
                    tubeInput,
                    tubeResult: tubeResult ?? undefined,
                    jointInput,
                    jointResult: jointResult ?? undefined,
                    bracketInput,
                    bracketResult: bracketResult ?? undefined,
                    sheetInput,
                    sheetResult: sheetResult ?? undefined,
                    rollingInput,
                    rollingResult: rollingResult ?? undefined,
                  });
                }
              );
            }}
            onExportCompleteBuildPackZip={(profile) => {
              void import('./utils/carBuildPackExporter').then(
                ({ exportCompleteCarBuildPackZip }) => {
                  exportCompleteCarBuildPackZip(
                    profile,
                    projects.filter((p) => p.carProfileId === profile.id),
                    {
                      unit,
                      sheetInput,
                      sheetResult: sheetResult ?? undefined,
                      rollingInput,
                      rollingResult: rollingResult ?? undefined,
                      shrinkStretchInput,
                      shrinkStretchResult: shrinkStretchResult ?? undefined,
                      panelFormingInput,
                      panelFormingResult: panelFormingResult ?? undefined,
                      bracketInput,
                      bracketResult: bracketResult ?? undefined,
                      tubeInput,
                      tubeResult: tubeResult ?? undefined,
                      jointInput,
                      jointResult: jointResult ?? undefined,
                      cageInput,
                      cageResult: cageResult ?? undefined,
                      performanceSimInput,
                      brakeSystemInput,
                    }
                  );
                }
              );
            }}
          />
        </Suspense>
      )}

      {carOverviewOpen && (
        <Suspense fallback={null}>
          <LiveCarOverviewModal
            isOpen={carOverviewOpen}
            onClose={() => setCarOverviewOpen(false)}
            profiles={carProfiles}
            activeProfile={activeCarProfile}
            linkedProjectCount={projects.filter((p) => p.carProfileId === activeCarProfile.id).length}
            performanceSimInput={performanceSimInput}
            brakeSystemInput={brakeSystemInput}
            transmissionInput={transmissionInput}
            onSelectProfile={handleSelectCarProfile}
            onSyncProfile={handleSyncCarToAll}
            onOpenCarProfile={() => setCarProfileOpen(true)}
            onOpenProjects={() => setProjectsModalMode('library')}
            onNavigateTool={(tab, refToolId) => {
              handleSelectTab(tab);
              if (refToolId) {
                setRequestedRefTool((prev) => ({
                  toolId: refToolId,
                  seq: (prev?.seq ?? 0) + 1,
                }));
              }
            }}
          />
        </Suspense>
      )}

      {shopLibraryOpen && (
        <Suspense fallback={null}>
          <ShopMachineLibraryModal
            isOpen={shopLibraryOpen}
            onClose={() => setShopLibraryOpen(false)}
            unit={unit}
            onApplyPressBrake={(brake) => {
              const fromMm = (mm: number) =>
                Number((unit === 'in' ? mm / 25.4 : mm).toFixed(unit === 'in' ? 3 : 2));
              setSheetInput((prev) => ({
                ...prev,
                toolingProfileId: `shop::${brake.id}`,
                process: brake.process,
                autoVDie: false,
                vDieOpening: fromMm(brake.vDieOpeningMm),
                insideRadius: fromMm(brake.punchRadiusMm),
                kFactorMode: brake.kFactorMode,
                manualKFactor: brake.measuredKFactor,
                springbackScale: brake.springbackScale,
                materialId: brake.materialId ?? prev.materialId,
              }));
              setActiveTab('sheet');
              setShopLibraryOpen(false);
            }}
            onApplyRotaryBender={(bender) => {
              const fromMm = (mm: number) =>
                Number((unit === 'in' ? mm / 25.4 : mm).toFixed(unit === 'in' ? 3 : 2));
              setTubeInput((prev) => ({
                ...prev,
                toolingProfileId: bender.id,
                outerDiameter: fromMm(bender.tubeOdMm),
                wallThickness: fromMm(bender.wallThicknessMm),
                centerlineRadius: fromMm(bender.clrMm),
                minClampStraight: fromMm(bender.minClampStraightMm),
                mandrelType: bender.mandrelType,
                springbackScale: bender.springbackScale,
                baseSpringbackOffsetDeg: bender.slackOffsetDeg,
                materialId: bender.materialId ?? prev.materialId,
              }));
              setActiveTab('tube');
              setShopLibraryOpen(false);
            }}
            onApplyRemnantToNest={(rem) => {
              void import('./utils/workshopBridge').then(
                ({ loadSheetNestConfig, saveSheetNestConfig }) => {
                  const cfg = loadSheetNestConfig();
                  saveSheetNestConfig({
                    ...cfg,
                    sheetWidthMm: rem.widthMm,
                    sheetHeightMm: rem.heightMm,
                    thicknessMm: rem.thicknessMm,
                    materialLabel: rem.materialLabel,
                  });
                  window.dispatchEvent(new Event('formmet:sheet-nest-updated'));
                  setActiveTab('fab-tools');
                  setRequestedFabTool((prev) => ({
                    toolId: 'sheet-nesting',
                    seq: (prev?.seq ?? 0) + 1,
                  }));
                  setShopLibraryOpen(false);
                }
              );
            }}
          />
        </Suspense>
      )}

      {quickSearchOpen && (
        <Suspense fallback={null}>
          <QuickSearchModal
            isOpen={quickSearchOpen}
            onClose={() => setQuickSearchOpen(false)}
            onSelectTarget={handleQuickSearchSelect}
            activeCarName={activeCarProfile.name}
          />
        </Suspense>
      )}

      {aboutOpen && (
        <Suspense fallback={null}>
          <AboutModal isOpen={aboutOpen} onClose={() => setAboutOpen(false)} />
        </Suspense>
      )}

      <OfflineIndicator />

      {storageWarning && (
        <div
          role="alert"
          className={`fixed bottom-4 left-4 z-50 max-w-md rounded-lg px-4 py-3 text-xs shadow-lg border no-print flex items-start gap-3 ${
            storageWarning.level === 'error'
              ? 'bg-red-50 text-red-900 border-red-300'
              : 'bg-amber-50 text-amber-900 border-amber-300'
          }`}
        >
          <div className="flex-1 space-y-1.5">
            <div className="font-semibold">{storageWarning.message}</div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => void handleSaveAsFileDialog()}
                className="px-2.5 py-1 rounded bg-slate-900 text-white font-semibold hover:bg-slate-800 cursor-pointer"
              >
                Save .formmet.json File
              </button>
              <button
                type="button"
                onClick={() => setStorageWarning(null)}
                className="px-2 py-1 rounded border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                Dismiss
              </button>
            </div>
          </div>
        </div>
      )}

      {carSyncToast && (
        <div className="fixed bottom-4 right-4 z-50 rounded-md bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white shadow-lg border border-slate-700 no-print flex items-center gap-3 max-w-lg">
          <span className="truncate">{carSyncToast}</span>
          {carSyncBackup && (
            <button
              type="button"
              onClick={handleRevertCarSync}
              className="px-2 py-0.5 rounded bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-[11px] shrink-0 whitespace-nowrap cursor-pointer"
            >
              Revert Sync
            </button>
          )}
        </div>
      )}
    </div>
  );
}
