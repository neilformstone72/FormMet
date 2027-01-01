import React, { lazy, Suspense, useEffect, useRef, useState } from 'react';
import {
  Activity,
  ArrowUp,
  BookOpen,
  Box,
  Calculator,
  Car,
  ChevronDown,
  ChevronUp,
  Clock,
  Compass,
  Disc,
  Droplets,
  FileSpreadsheet,
  Flag,
  Flame,
  Gauge,
  Layers,
  Maximize2,
  MoveHorizontal,
  Printer,
  RefreshCw,
  RotateCcw,
  Ruler,
  Scale,
  Scissors,
  ShieldCheck,
  Sliders,
  SlidersHorizontal,
  Star,
  Triangle,
  Wind,
  Wrench,
  Zap,
} from 'lucide-react';
import { QUICK_SEARCH_ITEMS } from '../data/quickSearchItems';
import {
  loadPinnedToolIds,
  loadRecentTools,
  NAV_PREFS_EVENT,
  recordRecentToolId,
  togglePinnedToolId,
} from '../utils/toolNavigationStorage';
import { UnitSystem } from '../types/engineering';
import { MsukNcrAuditInput } from '../utils/msukNcrCompliance';
import { safeStorageSetJson } from '../utils/safeStorage';
import {
  createDefaultEngineeringRefState,
  EngineeringRefState,
  EngineeringRefToolId,
} from '../utils/engineeringRefMath';
import {
  createDefaultRaceRallyRefState,
  RaceRallyRefState,
  RaceRallyRefToolId,
} from '../utils/raceRallyRefMath';
import {
  createDefaultExtendedRaceRallyState,
  ExtendedRaceRallyState,
  ExtendedRaceRallyToolId,
} from '../utils/raceRallyExtendedMath';
import {
  createDefaultExtended2State,
  Extended2State,
  Extended2ToolId,
} from '../utils/raceRallyExtendedMath2';
import {
  exportExtendedRaceRallyTableCSV,
  exportRaceRallyTableCSV,
  exportRefTableCSV,
} from '../utils/engineeringRefExporters';
import {
  exportExtended2TableCSV,
} from '../utils/engineeringRefExporters2';
import {
  exportExtended2ShopCardPDF,
  exportExtendedRaceRallyShopCardPDF,
  exportRaceRallyShopCardPDF,
  exportRefShopCardPDF,
} from '../utils/refShopCardPdf';
const LimitsFitsPanel = lazy(() =>
  import('./EngineeringRefPanelsA').then((m) => ({ default: m.LimitsFitsPanel }))
);
const ThreadsThreeWirePanel = lazy(() =>
  import('./EngineeringRefPanelsA').then((m) => ({ default: m.ThreadsThreeWirePanel }))
);
const MillingTurningPanel = lazy(() =>
  import('./EngineeringRefPanelsB').then((m) => ({ default: m.MillingTurningPanel }))
);
const PcdTapersPanel = lazy(() =>
  import('./EngineeringRefPanelsB').then((m) => ({ default: m.PcdTapersPanel }))
);
const BrakeBiasPanel = lazy(() =>
  import('./RaceRallyRefPanelsA').then((m) => ({ default: m.BrakeBiasPanel }))
);
const GearboxRatiosPanel = lazy(() =>
  import('./RaceRallyRefPanelsA').then((m) => ({ default: m.GearboxRatiosPanel }))
);
const RideArbCornersPanel = lazy(() =>
  import('./RaceRallyRefPanelsA').then((m) => ({ default: m.RideArbCornersPanel }))
);
const SteeringRoseJointsPanel = lazy(() =>
  import('./RaceRallyRefPanelsA').then((m) => ({ default: m.SteeringRoseJointsPanel }))
);
const AnFuelExhaustPanel = lazy(() =>
  import('./RaceRallyRefPanelsB').then((m) => ({ default: m.AnFuelExhaustPanel }))
);
const CgHeightPanel = lazy(() =>
  import('./RaceRallyRefPanelsB').then((m) => ({ default: m.CgHeightPanel }))
);
const FiaHarnessCagePanel = lazy(() =>
  import('./RaceRallyRefPanelsB').then((m) => ({ default: m.FiaHarnessCagePanel }))
);
const TubeStiffnessPanel = lazy(() =>
  import('./RaceRallyRefPanelsB').then((m) => ({ default: m.TubeStiffnessPanel }))
);
const AeroBalancePanel = lazy(() =>
  import('./RaceRallyRefPanelsC').then((m) => ({ default: m.AeroBalancePanel }))
);
const ConeTransitionPanel = lazy(() =>
  import('./RaceRallyRefPanelsC').then((m) => ({ default: m.ConeTransitionPanel }))
);
const ShaftsSplinesPanel = lazy(() =>
  import('./RaceRallyRefPanelsC').then((m) => ({ default: m.ShaftsSplinesPanel }))
);
const WheelOffsetScrubPanel = lazy(() =>
  import('./RaceRallyRefPanelsC').then((m) => ({ default: m.WheelOffsetScrubPanel }))
);
const BrakeThermalPanel = lazy(() =>
  import('./RaceRallyRefPanelsD').then((m) => ({ default: m.BrakeThermalPanel }))
);
const CornerNotchesPanel = lazy(() =>
  import('./RaceRallyRefPanelsD').then((m) => ({ default: m.CornerNotchesPanel }))
);
const DamperDynoPanel = lazy(() =>
  import('./RaceRallyRefPanelsD').then((m) => ({ default: m.DamperDynoPanel }))
);
const PieCutsMergesPanel = lazy(() =>
  import('./RaceRallyRefPanelsD').then((m) => ({ default: m.PieCutsMergesPanel }))
);
const SurgeTanksPanel = lazy(() =>
  import('./RaceRallyRefPanelsD').then((m) => ({ default: m.SurgeTanksPanel }))
);
import type { BrakeBiasTransferPayload } from './WilwoodBrakeBellsPanel';
const WilwoodBrakeBellsPanel = lazy(() =>
  import('./WilwoodBrakeBellsPanel').then((m) => ({ default: m.WilwoodBrakeBellsPanel }))
);
const FloatingBobbinsPanel = lazy(() =>
  import('./FloatingBobbinsPanel').then((m) => ({ default: m.FloatingBobbinsPanel }))
);
const RadialCaliperAdapterPanel = lazy(() =>
  import('./RadialCaliperAdapterPanel').then((m) => ({ default: m.RadialCaliperAdapterPanel }))
);
const DrySumpTankPanel = lazy(() =>
  import('./DrySumpTankPanel').then((m) => ({ default: m.DrySumpTankPanel }))
);
import {
  SuggestedBrakeCombination,
  VehiclePlatformPreset,
} from '../utils/brakeCombinationsAdvisor';
import {
  createDefaultWorkshopFabState,
  WorkshopFabState,
  WorkshopFabToolId,
} from '../utils/workshopFabMath';
import {
  exportWorkshopFabCSV,
  exportWorkshopFabShopCardPDF,
} from '../utils/workshopFabExporters';
const StockCutOptimizerPanel = lazy(() =>
  import('./WorkshopFabPanelsA').then((m) => ({ default: m.StockCutOptimizerPanel }))
);
const WishboneJigPanel = lazy(() =>
  import('./WorkshopFabPanelsA').then((m) => ({ default: m.WishboneJigPanel }))
);
const ChassisGussetPanel = lazy(() =>
  import('./WorkshopFabPanelsB').then((m) => ({ default: m.ChassisGussetPanel }))
);
const JobQuoteEstimatorPanel = lazy(() =>
  import('./WorkshopFabPanelsB').then((m) => ({ default: m.JobQuoteEstimatorPanel }))
);
const SquareToRoundPanel = lazy(() =>
  import('./WorkshopFabPanelsB').then((m) => ({ default: m.SquareToRoundPanel }))
);
const SheetNestingPanel = lazy(() =>
  import('./SheetNestingPanel').then((m) => ({ default: m.SheetNestingPanel }))
);
import type { ScrutineeringTorqueBridge } from './TracksideSetupPanel';
const BumpSteerShimPanel = lazy(() =>
  import('./TracksideSetupPanel').then((m) => ({ default: m.BumpSteerShimPanel }))
);
const ScrutineeringSignOffPanel = lazy(() =>
  import('./TracksideSetupPanel').then((m) => ({ default: m.ScrutineeringSignOffPanel }))
);
const TracksideCornerWeightPanel = lazy(() =>
  import('./TracksideSetupPanel').then((m) => ({ default: m.TracksideCornerWeightPanel }))
);
import {
  applyCarProfileToEngineeringRefs,
  CarProfile,
} from '../utils/carProfileStorage';
import {
  calculateBumpSteerAndShim,
  calculateCornerWeightSetup,
  createDefaultBumpSteerInput,
  createDefaultSetupForCar,
} from '../utils/tracksideSetupMath';
import {
  exportScrutineeringSignOffPDF,
  exportTracksideSetupSheetPDF,
  loadScrutineeringPack,
} from '../utils/tracksideSetupExporters';
import {
  createDefaultCustomWorkshopState,
  CustomWorkshopState,
  CustomWorkshopToolId,
} from '../utils/customWorkshopMathB';
import {
  exportCustomWorkshopCSV,
  exportCustomWorkshopShopCardPDF,
} from '../utils/customWorkshopExporters';
const CoolingSizingPanel = lazy(() =>
  import('./CustomWorkshopPanelsA').then((m) => ({ default: m.CoolingSizingPanel }))
);
const IntakePlenumPanel = lazy(() =>
  import('./CustomWorkshopPanelsA').then((m) => ({ default: m.IntakePlenumPanel }))
);
const PedalBoxClutchPanel = lazy(() =>
  import('./CustomWorkshopPanelsA').then((m) => ({ default: m.PedalBoxClutchPanel }))
);
const PropshaftSwapPanel = lazy(() =>
  import('./CustomWorkshopPanelsA').then((m) => ({ default: m.PropshaftSwapPanel }))
);
const CustomFuelTankPanel = lazy(() =>
  import('./CustomWorkshopPanelsB').then((m) => ({ default: m.CustomFuelTankPanel }))
);
const HardlineFlarePanel = lazy(() =>
  import('./CustomWorkshopPanelsB').then((m) => ({ default: m.HardlineFlarePanel }))
);
const LouvreLayoutPanel = lazy(() =>
  import('./CustomWorkshopPanelsB').then((m) => ({ default: m.LouvreLayoutPanel }))
);
const PlasmaOxyCuttingPanel = lazy(() =>
  import('./CustomWorkshopPanelsB').then((m) => ({ default: m.PlasmaOxyCuttingPanel }))
);
const WheelTubSweeperPanel = lazy(() =>
  import('./CustomWorkshopPanelsB').then((m) => ({ default: m.WheelTubSweeperPanel }))
);
import {
  createDefaultEngineChassisToolsState,
  EngineChassisToolId,
  EngineChassisToolsState,
} from '../utils/chassisHardwareMath';
import {
  exportEngineChassisCSV,
  exportEngineChassisShopCardPDF,
} from '../utils/engineChassisExporters';
const BellhousingAdapterPanel = lazy(() =>
  import('./EngineSwapPanels').then((m) => ({ default: m.BellhousingAdapterPanel }))
);
const CamValveShimPanel = lazy(() =>
  import('./EngineSwapPanels').then((m) => ({ default: m.CamValveShimPanel }))
);
const CompressionQuenchPanel = lazy(() =>
  import('./EngineSwapPanels').then((m) => ({ default: m.CompressionQuenchPanel }))
);
const InjectorFuelPumpPanel = lazy(() =>
  import('./EngineSwapPanels').then((m) => ({ default: m.InjectorFuelPumpPanel }))
);
const PulleyBeltDrivePanel = lazy(() =>
  import('./EngineSwapPanels').then((m) => ({ default: m.PulleyBeltDrivePanel }))
);
const CoiloverShockMountPanel = lazy(() =>
  import('./ChassisHardwarePanels').then((m) => ({ default: m.CoiloverShockMountPanel }))
);
const ExhaustHelmholtzPanel = lazy(() =>
  import('./ChassisHardwarePanels').then((m) => ({ default: m.ExhaustHelmholtzPanel }))
);
const HingeSwingClearancePanel = lazy(() =>
  import('./ChassisHardwarePanels').then((m) => ({ default: m.HingeSwingClearancePanel }))
);
const SteeringColumnUJointPanel = lazy(() =>
  import('./ChassisHardwarePanels').then((m) => ({ default: m.SteeringColumnUJointPanel }))
);
import {
  calculateShopAlignment,
  calculateTurboSizing,
  COATING_ALLOWANCE_DATABASE,
  createDefaultShopAlignmentInput,
  createDefaultTurboSizingInput,
  ShopAlignmentInput,
  TurboSizingInput,
  WorkshopProToolId,
} from '../utils/workshopProToolsMath';
const IvaCoatingsGuidePanel = lazy(() =>
  import('./WorkshopProToolsPanels').then((m) => ({ default: m.IvaCoatingsGuidePanel }))
);
const ShopAlignmentStringBoxPanel = lazy(() =>
  import('./WorkshopProToolsPanels').then((m) => ({ default: m.ShopAlignmentStringBoxPanel }))
);
const TurboForcedInductionPanel = lazy(() =>
  import('./WorkshopProToolsPanels').then((m) => ({ default: m.TurboForcedInductionPanel }))
);
const EscortMk2ReferenceDocsPanel = lazy(() =>
  import('./EscortMk2ReferenceDocsPanel').then((m) => ({ default: m.EscortMk2ReferenceDocsPanel }))
);
const SierraPintoReferenceDocsPanel = lazy(() =>
  import('./SierraPintoReferenceDocsPanel').then((m) => ({
    default: m.SierraPintoReferenceDocsPanel,
  }))
);
import { ESCORT_MK2_DATUM_TABLE } from '../data/escortMk2ChassisData';
import { exportEscortMk2JigCheckPDF } from '../utils/escortMk2JigPdf';
import { buildSierraPintoCsv } from '../data/sierraPintoData';

interface EngineeringReferencesWorkspaceProps {
  unit: UnitSystem;
  onUnitChange: (unit: UnitSystem) => void;
  activeCarProfile: CarProfile;
  carSyncVersion: number;
  onOpenCarProfile: () => void;
  onSyncCarProfile: () => void;
  requestedRefTool?: { toolId: string; seq: number } | null;
  cageCutLengthsMm?: Array<{ label: string; lengthMm: number }>;
  cageAuditBridge?: Partial<MsukNcrAuditInput>;
  torqueSpecSummary?: ScrutineeringTorqueBridge;
}

type TracksideToolId = 'trackside-setup' | 'bump-steer-shim' | 'scrutineering-pack';
type ReferenceDocToolId = 'escort-mk2-docs' | 'sierra-pinto-docs';

type CombinedRefToolId =
  | EngineeringRefToolId
  | RaceRallyRefToolId
  | ExtendedRaceRallyToolId
  | Extended2ToolId
  | WorkshopFabToolId
  | TracksideToolId
  | CustomWorkshopToolId
  | EngineChassisToolId
  | WorkshopProToolId
  | ReferenceDocToolId;

const HANDBOOK_IDS: EngineeringRefToolId[] = [
  'limits-fits',
  'threads-3wire',
  'pcd-tapers',
  'milling-turning',
];

const EXTENDED_IDS: ExtendedRaceRallyToolId[] = [
  'cone-transition',
  'shafts-splines',
  'wheel-offset-scrub',
  'aero-balance',
];

const EXTENDED2_IDS: Extended2ToolId[] = [
  'pie-cuts-merges',
  'corner-notches',
  'brake-thermal',
  'damper-dyno',
  'surge-tanks',
  'brake-bells-brackets',
  'floating-bobbins',
  'radial-caliper-adapters',
  'dry-sump-oil-tank',
];

const WORKSHOP_FAB_IDS: WorkshopFabToolId[] = [
  'stock-cut-optimizer',
  'wishbone-jig',
  'square-to-round',
  'chassis-gusset',
  'sheet-nesting',
  'job-quote-estimator',
];

function isHandbookTool(id: CombinedRefToolId): id is EngineeringRefToolId {
  return (HANDBOOK_IDS as string[]).includes(id);
}

function isExtendedTool(id: CombinedRefToolId): id is ExtendedRaceRallyToolId {
  return (EXTENDED_IDS as string[]).includes(id);
}

function isExtended2Tool(id: CombinedRefToolId): id is Extended2ToolId {
  return (EXTENDED2_IDS as string[]).includes(id);
}

const TRACKSIDE_IDS: TracksideToolId[] = [
  'trackside-setup',
  'bump-steer-shim',
  'scrutineering-pack',
];

function isWorkshopFabTool(id: CombinedRefToolId): id is WorkshopFabToolId {
  return (WORKSHOP_FAB_IDS as string[]).includes(id);
}

function isTracksideTool(id: CombinedRefToolId): id is TracksideToolId {
  return (TRACKSIDE_IDS as string[]).includes(id);
}

const CUSTOM_WORKSHOP_IDS: CustomWorkshopToolId[] = [
  'propshaft-driveline-swap',
  'cooling-intercooler-sizing',
  'intake-plenum-runner',
  'pedal-box-clutch',
  'louvre-layout-guide',
  'custom-fuel-tank',
  'wheel-tub-arch-sweeper',
  'hardline-flare-fittings',
  'plasma-oxy-cutting',
];

function isCustomWorkshopTool(id: CombinedRefToolId): id is CustomWorkshopToolId {
  return (CUSTOM_WORKSHOP_IDS as string[]).includes(id);
}

const ENGINE_CHASSIS_IDS: EngineChassisToolId[] = [
  'compression-quench',
  'injector-fuel-pump',
  'pulley-belt-drive',
  'cam-valve-shim',
  'bellhousing-adapter',
  'coilover-shock-mount',
  'exhaust-helmholtz-silencer',
  'steering-column-ujoint',
  'hinge-swing-clearance',
];

function isEngineChassisTool(id: CombinedRefToolId): id is EngineChassisToolId {
  return (ENGINE_CHASSIS_IDS as string[]).includes(id);
}

const WORKSHOP_PRO_IDS: WorkshopProToolId[] = [
  'shop-alignment-stringbox',
  'turbo-forced-induction',
  'iva-coatings-guide',
];

function isWorkshopProTool(id: CombinedRefToolId): id is WorkshopProToolId {
  return (WORKSHOP_PRO_IDS as string[]).includes(id);
}

const REF_STORAGE_KEY = 'formmet.engineeringRefs.v4';

interface CombinedRefWorkspaceState {
  activeTool: CombinedRefToolId;
  handbook: EngineeringRefState;
  raceRally: RaceRallyRefState;
  extended: ExtendedRaceRallyState;
  extended2: Extended2State;
  workshopFab: WorkshopFabState;
  customWorkshop: CustomWorkshopState;
  engineChassis: EngineChassisToolsState;
  workshopPro: {
    alignment: ShopAlignmentInput;
    turbo: TurboSizingInput;
  };
}

function createDefaultCombinedState(): CombinedRefWorkspaceState {
  return {
    activeTool: 'limits-fits',
    handbook: createDefaultEngineeringRefState(),
    raceRally: createDefaultRaceRallyRefState(),
    extended: createDefaultExtendedRaceRallyState(),
    extended2: createDefaultExtended2State(),
    workshopFab: createDefaultWorkshopFabState(),
    customWorkshop: createDefaultCustomWorkshopState(),
    engineChassis: createDefaultEngineChassisToolsState(),
    workshopPro: {
      alignment: createDefaultShopAlignmentInput(),
      turbo: createDefaultTurboSizingInput(),
    },
  };
}

function loadSavedCombinedState(): CombinedRefWorkspaceState {
  const def = createDefaultCombinedState();
  try {
    const raw = window.localStorage.getItem(REF_STORAGE_KEY);
    if (!raw) return def;
    const parsed = JSON.parse(raw);
    const rawActive = parsed.activeTool ?? def.activeTool;
    const normalizedActive: CombinedRefToolId =
      rawActive === 'wishbone-jig' ||
      rawActive === 'square-to-round' ||
      rawActive === 'chassis-gusset' ||
      rawActive === 'sheet-nesting'
        ? 'stock-cut-optimizer'
        : rawActive;
    return {
      activeTool: normalizedActive,
      handbook: {
        activeTool: parsed.handbook?.activeTool ?? def.handbook.activeTool,
        limits: { ...def.handbook.limits, ...(parsed.handbook?.limits ?? {}) },
        threads: { ...def.handbook.threads, ...(parsed.handbook?.threads ?? {}) },
        pcd: { ...def.handbook.pcd, ...(parsed.handbook?.pcd ?? {}) },
        machining: { ...def.handbook.machining, ...(parsed.handbook?.machining ?? {}) },
      },
      raceRally: {
        gearbox: { ...def.raceRally.gearbox, ...(parsed.raceRally?.gearbox ?? {}) },
        brakes: { ...def.raceRally.brakes, ...(parsed.raceRally?.brakes ?? {}) },
        rideArb: { ...def.raceRally.rideArb, ...(parsed.raceRally?.rideArb ?? {}) },
        steering: { ...def.raceRally.steering, ...(parsed.raceRally?.steering ?? {}) },
        cg: { ...def.raceRally.cg, ...(parsed.raceRally?.cg ?? {}) },
        tubeA: { ...def.raceRally.tubeA, ...(parsed.raceRally?.tubeA ?? {}) },
        tubeB: { ...def.raceRally.tubeB, ...(parsed.raceRally?.tubeB ?? {}) },
        fuelExhaust: { ...def.raceRally.fuelExhaust, ...(parsed.raceRally?.fuelExhaust ?? {}) },
        fiaHarness: { ...def.raceRally.fiaHarness, ...(parsed.raceRally?.fiaHarness ?? {}) },
      },
      extended: {
        cone: { ...def.extended.cone, ...(parsed.extended?.cone ?? {}) },
        shafts: { ...def.extended.shafts, ...(parsed.extended?.shafts ?? {}) },
        wheelOffset: {
          stockWheel: { ...def.extended.wheelOffset.stockWheel, ...(parsed.extended?.wheelOffset?.stockWheel ?? {}) },
          newWheel: { ...def.extended.wheelOffset.newWheel, ...(parsed.extended?.wheelOffset?.newWheel ?? {}) },
          kingpinAngleDeg: parsed.extended?.wheelOffset?.kingpinAngleDeg ?? def.extended.wheelOffset.kingpinAngleDeg,
          kingpinGroundXOffsetMm: parsed.extended?.wheelOffset?.kingpinGroundXOffsetMm ?? def.extended.wheelOffset.kingpinGroundXOffsetMm,
        },
        aero: { ...def.extended.aero, ...(parsed.extended?.aero ?? {}) },
      },
      extended2: {
        pieCuts: { ...def.extended2.pieCuts, ...(parsed.extended2?.pieCuts ?? {}) },
        cornerNotches: { ...def.extended2.cornerNotches, ...(parsed.extended2?.cornerNotches ?? {}) },
        brakeThermal: { ...def.extended2.brakeThermal, ...(parsed.extended2?.brakeThermal ?? {}) },
        damperDyno: { ...def.extended2.damperDyno, ...(parsed.extended2?.damperDyno ?? {}) },
        surgeTanks: { ...def.extended2.surgeTanks, ...(parsed.extended2?.surgeTanks ?? {}) },
        brakeBells: (() => {
          const bb = { ...def.extended2.brakeBells, ...(parsed.extended2?.brakeBells ?? {}) };
          const rim = bb.wheelRimDiaIn || 15;
          const minAcceptableBarrel = Math.round(rim * 25.4 - 38);
          if (!bb.wheelBarrelInnerDiaMm || bb.wheelBarrelInnerDiaMm < minAcceptableBarrel) {
            bb.wheelBarrelInnerDiaMm = Math.round(rim * 25.4 - 28);
          }
          return bb;
        })(),
        floatingBobbins: { ...def.extended2.floatingBobbins, ...(parsed.extended2?.floatingBobbins ?? {}) },
        radialAdapters: { ...def.extended2.radialAdapters, ...(parsed.extended2?.radialAdapters ?? {}) },
        drySumpTank: { ...def.extended2.drySumpTank, ...(parsed.extended2?.drySumpTank ?? {}) },
      },
      workshopFab: {
        stockCut: { ...def.workshopFab.stockCut, ...(parsed.workshopFab?.stockCut ?? {}) },
        wishbone: { ...def.workshopFab.wishbone, ...(parsed.workshopFab?.wishbone ?? {}) },
        squareToRound: { ...def.workshopFab.squareToRound, ...(parsed.workshopFab?.squareToRound ?? {}) },
        gusset: { ...def.workshopFab.gusset, ...(parsed.workshopFab?.gusset ?? {}) },
        jobQuote: { ...def.workshopFab.jobQuote, ...(parsed.workshopFab?.jobQuote ?? {}) },
      },
      customWorkshop: {
        propshaftSwap: { ...def.customWorkshop.propshaftSwap, ...(parsed.customWorkshop?.propshaftSwap ?? {}) },
        coolingSizing: { ...def.customWorkshop.coolingSizing, ...(parsed.customWorkshop?.coolingSizing ?? {}) },
        intakePlenum: { ...def.customWorkshop.intakePlenum, ...(parsed.customWorkshop?.intakePlenum ?? {}) },
        pedalBoxClutch: { ...def.customWorkshop.pedalBoxClutch, ...(parsed.customWorkshop?.pedalBoxClutch ?? {}) },
        louvreLayout: { ...def.customWorkshop.louvreLayout, ...(parsed.customWorkshop?.louvreLayout ?? {}) },
        customFuelTank: { ...def.customWorkshop.customFuelTank, ...(parsed.customWorkshop?.customFuelTank ?? {}) },
        wheelTubSweeper: { ...def.customWorkshop.wheelTubSweeper, ...(parsed.customWorkshop?.wheelTubSweeper ?? {}) },
        hardlineFlare: { ...def.customWorkshop.hardlineFlare, ...(parsed.customWorkshop?.hardlineFlare ?? {}) },
        plasmaOxy: { ...def.customWorkshop.plasmaOxy, ...(parsed.customWorkshop?.plasmaOxy ?? {}) },
      },
      engineChassis: {
        compressionQuench: { ...def.engineChassis.compressionQuench, ...(parsed.engineChassis?.compressionQuench ?? {}) },
        injectorFuelPump: { ...def.engineChassis.injectorFuelPump, ...(parsed.engineChassis?.injectorFuelPump ?? {}) },
        pulleyBeltDrive: {
          ...def.engineChassis.pulleyBeltDrive,
          ...(parsed.engineChassis?.pulleyBeltDrive ?? {}),
          pulleys: Array.isArray(parsed.engineChassis?.pulleyBeltDrive?.pulleys)
            ? parsed.engineChassis.pulleyBeltDrive.pulleys
            : def.engineChassis.pulleyBeltDrive.pulleys,
        },
        camValveShim: {
          ...def.engineChassis.camValveShim,
          ...(parsed.engineChassis?.camValveShim ?? {}),
          shimRows: Array.isArray(parsed.engineChassis?.camValveShim?.shimRows)
            ? parsed.engineChassis.camValveShim.shimRows
            : def.engineChassis.camValveShim.shimRows,
        },
        bellhousingAdapter: { ...def.engineChassis.bellhousingAdapter, ...(parsed.engineChassis?.bellhousingAdapter ?? {}) },
        coiloverShockMount: { ...def.engineChassis.coiloverShockMount, ...(parsed.engineChassis?.coiloverShockMount ?? {}) },
        exhaustHelmholtz: { ...def.engineChassis.exhaustHelmholtz, ...(parsed.engineChassis?.exhaustHelmholtz ?? {}) },
        steeringColumnUJoint: { ...def.engineChassis.steeringColumnUJoint, ...(parsed.engineChassis?.steeringColumnUJoint ?? {}) },
        hingeSwingClearance: { ...def.engineChassis.hingeSwingClearance, ...(parsed.engineChassis?.hingeSwingClearance ?? {}) },
      },
      workshopPro: {
        alignment: { ...def.workshopPro.alignment, ...(parsed.workshopPro?.alignment ?? {}) },
        turbo: { ...def.workshopPro.turbo, ...(parsed.workshopPro?.turbo ?? {}) },
      },
    };
  } catch {
    return def;
  }
}



interface CatalogCardItem {
  id: CombinedRefToolId;
  code: string;
  title: string;
  summary: string;
  icon: React.ReactNode;
}

const HANDBOOK_CATALOG: CatalogCardItem[] = [
  {
    id: 'limits-fits',
    code: 'Ref 01 · ISO 286 / ANSI',
    title: 'ISO / ANSI Limits & Fits',
    summary: 'Hole/shaft tolerance limits, clearance/interference extremes, shrink-fit temp & press force.',
    icon: <Ruler className="w-4 h-4" />,
  },
  {
    id: 'threads-3wire',
    code: 'Ref 02 · ISO / UN / Pipe',
    title: 'Threads, Tap Drills & 3-Wire',
    summary: 'Metric, UNC/UNF, NPT, BSPP, ACME & Tr thread tables, engagement % tap drills & 3-wire M limits.',
    icon: <SlidersHorizontal className="w-4 h-4" />,
  },
  {
    id: 'pcd-tapers',
    code: 'Ref 03 · Geometry & Layout',
    title: 'Bolt Circle (PCD), Sine Bar & Tapers',
    summary: 'DRO X/Y hole coordinates, chord check, 2D DXF pattern, sine bar stack & MT/R8/JT/CAT tapers.',
    icon: <Compass className="w-4 h-4" />,
  },
  {
    id: 'milling-turning',
    code: 'Ref 04 · Machinability',
    title: 'Milling & Turning Feeds & Power',
    summary: 'RPM, radial chip thinning (RCTF), MRR, turning Ra finish, spindle kW/HP load & torque audit.',
    icon: <Gauge className="w-4 h-4" />,
  },
];

const RACE_RALLY_CATALOG: CatalogCardItem[] = [
  {
    id: 'gearbox-ratios',
    code: 'Ref 05 · Drivetrain',
    title: 'Gearbox Ratios & Speed-in-Gear',
    summary: 'Type 9, SCCR, Rocket, 60G & T5 presets, diff ratios, sawtooth chart & shift-drop RPM.',
    icon: <Flag className="w-4 h-4" />,
  },
  {
    id: 'brake-bias',
    code: 'Ref 06 · Braking System',
    title: 'Brake Bias & Dual Master Cylinders',
    summary: 'Pedal ratio, balance bar, twin MC bore sizing, line pressure & dynamic lock-up curve.',
    icon: <Disc className="w-4 h-4" />,
  },
  {
    id: 'ride-arb-corners',
    code: 'Ref 07 · Chassis Setup',
    title: 'Ride Frequency, ARB & Corner Weights',
    summary: 'Wheel rates, rally/race Hz targets, hollow/solid ARB roll stiffness & diagonal cross-weight %.',
    icon: <Activity className="w-4 h-4" />,
  },
  {
    id: 'steering-rosejoints',
    code: 'Ref 08 · Steering & Links',
    title: 'Ackermann & Rose Joint Reference',
    summary: 'Ackermann inner/outer angles, rack turns lock-to-lock & Aurora/FK rod-end load/misalignment table.',
    icon: <Compass className="w-4 h-4" />,
  },
  {
    id: 'cg-weight-balance',
    code: 'Ref 09 · Scales & Balance',
    title: 'Workshop CG Height & Weight Transfer',
    summary: 'Staniforth raised-axle scale formula for true CG height plus braking & launch transfer.',
    icon: <Scale className="w-4 h-4" />,
  },
  {
    id: 'tube-stiffness',
    code: 'Ref 10 · Spaceframe',
    title: 'Chassis Tube Stiffness-to-Weight',
    summary: 'Head-to-head CDS / T45 / 4130 / RHS bending (EI/kg) & torsional (GJ/kg) comparator.',
    icon: <Layers className="w-4 h-4" />,
  },
  {
    id: 'an-fuel-exhaust',
    code: 'Ref 11 · Plumbing & Engine',
    title: 'AN Fittings, Fuel & Header Sizing',
    summary: 'AN -3 to -16 JIC 37° thread chart, injector/pump sizer & tuned exhaust primary dimensions.',
    icon: <Flame className="w-4 h-4" />,
  },
  {
    id: 'fia-harness-cage',
    code: 'Ref 12 · FIA Compliance',
    title: 'FIA Harness Angles & Cage Spec',
    summary: 'Shoulder/lap/anti-sub angle corridor check, FIA CDS/T45 cage minimums & AN/12.9 bolt shear.',
    icon: <ShieldCheck className="w-4 h-4" />,
  },
];

const MOTORSPORT_EXTENDED_CATALOG: CatalogCardItem[] = [
  {
    id: 'cone-transition',
    code: 'Ref 13 · Fabrication',
    title: 'Sheet Metal Cones & Megaphones',
    summary: 'Exhaust collector megaphones, 2-stroke diffusers, flat pattern blank wrapper arc & 2D DXF export.',
    icon: <Maximize2 className="w-4 h-4" />,
  },
  {
    id: 'shafts-splines',
    code: 'Ref 14 · Drivetrain',
    title: 'Halfshafts, Whirling & Splines',
    summary: 'Torsional shear stress & twist, propshaft whirling resonance speed margin & 8 motorsport splines.',
    icon: <Zap className="w-4 h-4" />,
  },
  {
    id: 'wheel-offset-scrub',
    code: 'Ref 15 · Suspension',
    title: 'Wheel Offset (ET) & Scrub Radius',
    summary: 'Stock vs new rim comparison, backspacing, fender poke, KPI steering axis & scrub radius vector.',
    icon: <MoveHorizontal className="w-4 h-4" />,
  },
  {
    id: 'aero-balance',
    code: 'Ref 16 · Aerodynamics',
    title: 'Downforce, Drag & CoP Balance',
    summary: 'Front splitter ground effect, rear GT wing, dynamic pressure, CoP vs wheelbase & drag HP penalty.',
    icon: <Wind className="w-4 h-4" />,
  },
];

const MOTORSPORT_EXTENDED2_CATALOG: CatalogCardItem[] = [
  {
    id: 'pie-cuts-merges',
    code: 'Ref 17 · Fabrication',
    title: 'Exhaust Pie-Cuts & Merges',
    summary: 'Segment cut angles, miter lengths, CLR, 4-into-1 merge collectors & flat 2D DXF unrolled wrappers.',
    icon: <Flame className="w-4 h-4" />,
  },
  {
    id: 'corner-notches',
    code: 'Ref 18 · Sheet Metal',
    title: 'Corner Notches & Pan Blanks',
    summary: '45° miter & punch relief corner cutouts, setback, bend deduction & folded box 2D DXF blank generator.',
    icon: <Layers className="w-4 h-4" />,
  },
  {
    id: 'brake-thermal',
    code: 'Ref 19 · Braking System',
    title: 'Brake Rotor Thermal Load',
    summary: 'Kinetic energy (kJ), rotor temperature rise per stop, peak HP & stopping distance from high speed.',
    icon: <Gauge className="w-4 h-4" />,
  },
  {
    id: 'damper-dyno',
    code: 'Ref 20 · Suspension',
    title: 'Damper Valving & Shock Dyno',
    summary: 'Digressive/linear shim valving, knee velocity, critical damping ratio & force vs velocity curve matrix.',
    icon: <Sliders className="w-4 h-4" />,
  },
  {
    id: 'surge-tanks',
    code: 'Ref 21 · Fuel & Fluids',
    title: 'Fuel Surge Tanks & Swirl Pots',
    summary: 'Usable volume, full-throttle buffer seconds before cavitation, centrifugal separation & AN line sizing.',
    icon: <Maximize2 className="w-4 h-4" />,
  },
  {
    id: 'dry-sump-oil-tank',
    code: 'Ref 25 · Oiling & Fluid',
    title: 'Dry-Sump Oil Tank & Catch Can',
    summary: 'Tall de-aeration swirl tanks & FIA 2L/3L catch cans, perforated baffles, flat wrapper DXF & 1:1 PDF.',
    icon: <Droplets className="w-4 h-4" />,
  },
];

const WILWOOD_BRAKE_CATALOG: CatalogCardItem[] = [
  {
    id: 'brake-bells-brackets',
    code: 'Ref 22 · Custom Brakes',
    title: 'Brake Disc Bells & Packaging',
    summary: 'AP Racing, Brembo, Alcon & Wilwood rotor bells (hats), 6/8/10/12-bolt rings, spoke/barrel clearance & CNC DXF.',
    icon: <Disc className="w-4 h-4" />,
  },
  {
    id: 'floating-bobbins',
    code: 'Ref 23 · Floating Rotors',
    title: 'Floating Bobbin Drive & Float',
    summary: 'AP Racing, Brembo, Alcon & Wilwood bobbins, thermal radial expansion (ΔR), anti-rattle clips & CNC slot DXF.',
    icon: <Zap className="w-4 h-4" />,
  },
  {
    id: 'radial-caliper-adapters',
    code: 'Ref 24 · Caliper Brackets',
    title: 'Radial Caliper Offset Adapters',
    summary: '152mm & 180mm radial adapters for AP Racing, Brembo, Alcon & Wilwood, plate thickness, bolt shear & CNC DXF.',
    icon: <Layers className="w-4 h-4" />,
  },
];

const WORKSHOP_FAB_CATALOG: CatalogCardItem[] = [
  {
    id: 'stock-cut-optimizer',
    code: 'Ref 26 · Tube Nesting & LRA',
    title: '1D Stock Cut-List & LRA Bender Sheet',
    summary: 'First-Fit Decreasing 3m/6m/20ft stick nesting, waste audit, rollcage cut import & rotary-draw LRA chart.',
    icon: <Scissors className="w-4 h-4" />,
  },
  {
    id: 'job-quote-estimator',
    code: 'Ref 30 · Shop Admin',
    title: 'Material Order & Job Quote Estimator',
    summary: 'Editable BOM, tube/sheet/hardware pricing, markup %, shop labour hours, VAT & printable Customer Quote PDF.',
    icon: <Calculator className="w-4 h-4" />,
  },
];

const TRACKSIDE_CATALOG: CatalogCardItem[] = [
  {
    id: 'trackside-setup',
    code: 'Ref 32 · Paddock Scales',
    title: 'Trackside Corner-Weight & Setup Sheet',
    summary: 'FL/FR/RL/RR scales, cross-weight %, exact coilover perch turns per corner, session log & Setup PDF.',
    icon: <Scale className="w-4 h-4" />,
  },
  {
    id: 'bump-steer-shim',
    code: 'Ref 33 · Front Geometry',
    title: 'Bump Steer & Tie-Rod Shim Solver',
    summary: 'Plots ±60 mm wheel travel toe curve (deg/mm) & solves optimal steering arm / rack shim height (mm).',
    icon: <Sliders className="w-4 h-4" />,
  },
  {
    id: 'scrutineering-pack',
    code: 'Ref 34 · Pre-Event Safety',
    title: 'Torque Witness & Scrutineering Pack',
    summary: 'Paint-pen fastener torque witness log, FIA/MSUK cage/harness/extinguisher audit & Sign-Off PDF.',
    icon: <ShieldCheck className="w-4 h-4" />,
  },
];

const CUSTOM_SWAP_CATALOG: CatalogCardItem[] = [
  {
    id: 'propshaft-driveline-swap',
    code: 'Ref 35 · Engine Swap',
    title: 'Universal Propshaft & Driveline Swap',
    summary: 'Tube cut length, compound U-joint phasing, pinion-shim wedge angle & critical whirling RPM check.',
    icon: <Zap className="w-4 h-4" />,
  },
  {
    id: 'cooling-intercooler-sizing',
    code: 'Ref 36 · Thermal Systems',
    title: 'Radiator, Intercooler & Oil Cooler',
    summary: 'Heat rejection (kW), core area & fan CFM margins, charge-air temp drop, ΔP & oil cooler row sizer.',
    icon: <Flame className="w-4 h-4" />,
  },
  {
    id: 'intake-plenum-runner',
    code: 'Ref 37 · Induction',
    title: 'Intake Plenum, Velocity Stack & Runners',
    summary: '2nd/3rd/4th harmonic runner length, port velocity, bellmouth lip OD, plenum volume & TB/ITB bore.',
    icon: <Wind className="w-4 h-4" />,
  },
  {
    id: 'pedal-box-clutch',
    code: 'Ref 38 · Controls',
    title: 'Pedal Box & Hydraulic Clutch Sizing',
    summary: 'Master bore matrix, CSC/fork stroke, pedal effort, line pressure & mechanical over-stroke stop bolt.',
    icon: <Sliders className="w-4 h-4" />,
  },
];

const CUSTOM_BODY_SHOP_CATALOG: CatalogCardItem[] = [
  {
    id: 'louvre-layout-guide',
    code: 'Ref 39 · Coachbuilding',
    title: 'Bonnet / Fender Louvre Layout & Punch',
    summary: 'Center-punch coordinates, stagger & bonnet taper fan, free vent area (cm²), tonnage & 1:1 DXF.',
    icon: <Layers className="w-4 h-4" />,
  },
  {
    id: 'custom-fuel-tank',
    code: 'Ref 40 · Alloy Fab',
    title: 'Custom Alloy Fuel Tank / Boot Cell',
    summary: 'Sloped boot or FIA box volume, internal slosh baffles, wet mass, TIG seam length & flat panels DXF.',
    icon: <Box className="w-4 h-4" />,
  },
  {
    id: 'wheel-tub-arch-sweeper',
    code: 'Ref 41 · Clearance',
    title: 'Wheel-Tub & Arch Clearance Sweeper',
    summary: 'Full steering lock + bump camber tire sweep, mini-tub notch/arch flare width & rolled tub blank arc.',
    icon: <MoveHorizontal className="w-4 h-4" />,
  },
  {
    id: 'hardline-flare-fittings',
    code: 'Ref 42 · Plumbing',
    title: 'Brake & Fuel Hardline Flare Reference',
    summary: 'SAE 45° double vs DIN bubble vs 37° AN/JIC safety audit, burst pressure, cut length & thread chart.',
    icon: <Wrench className="w-4 h-4" />,
  },
  {
    id: 'plasma-oxy-cutting',
    code: 'Ref 43 · Thermal Cut',
    title: 'Plasma / Oxy-Fuel Cutting & Kerf Guide',
    summary: 'Air plasma & oxy-fuel kerf width, CAD offset, travel speed, pierce delay, tip/amps & thickness chart.',
    icon: <Flame className="w-4 h-4" />,
  },
];

const ENGINE_BUILDING_CATALOG: CatalogCardItem[] = [
  {
    id: 'compression-quench',
    code: 'Ref 44 · Engine CR',
    title: 'Compression Ratio, Quench & Dynamic CR',
    summary: 'Static & dynamic CR (IVC), squish/quench clearance, gasket/deck stack & fuel knock margin.',
    icon: <Gauge className="w-4 h-4" />,
  },
  {
    id: 'injector-fuel-pump',
    code: 'Ref 45 · EFI Fuel',
    title: 'Fuel Injector & Pump Sizing (Petrol/E85)',
    summary: 'Injector cc/min & duty cycle, rail pressure scaling, boost-referenced pump LPH & AN line sizing.',
    icon: <Droplets className="w-4 h-4" />,
  },
  {
    id: 'pulley-belt-drive',
    code: 'Ref 46 · Belt Drive',
    title: 'Pulley Ratio, RPM & Serpentine Belt',
    summary: 'Multi-pulley belt pitch length, 6PK/8PK order code, wrap angle & accessory redline RPM audit.',
    icon: <RefreshCw className="w-4 h-4" />,
  },
  {
    id: 'cam-valve-shim',
    code: 'Ref 47 · Valvetrain',
    title: 'Cam Degreeing & Valve-Lash Shim Helper',
    summary: 'IVO/IVC/EVO/EVC timing events, overlap & DOHC bucket/shim replacement size calculator.',
    icon: <SlidersHorizontal className="w-4 h-4" />,
  },
  {
    id: 'bellhousing-adapter',
    code: 'Ref 48 · Swap Plate',
    title: 'Bellhousing Adapter & Flywheel Spacer',
    summary: 'Engine-to-gearbox bolt overlap check, flywheel spacer/spigot reach & 1:1 CNC adapter DXF.',
    icon: <Disc className="w-4 h-4" />,
  },
];

const CHASSIS_HARDWARE_CATALOG: CatalogCardItem[] = [
  {
    id: 'coilover-shock-mount',
    code: 'Ref 49 · Suspension',
    title: 'Coilover / Shock Mount & Bump-Stop',
    summary: 'Ride eye-to-eye tab target, bump/droop stroke split, bump-stop clearance & coil-bind audit.',
    icon: <Activity className="w-4 h-4" />,
  },
  {
    id: 'exhaust-helmholtz-silencer',
    code: 'Ref 50 · Exhaust',
    title: 'Helmholtz Anti-Drone J-Pipe & Silencer',
    summary: 'Quarter-wave branch length for cruise drone RPM plus perforated silencer acoustic wool weight.',
    icon: <Wind className="w-4 h-4" />,
  },
  {
    id: 'steering-column-ujoint',
    code: 'Ref 51 · Steering',
    title: 'Steering Column U-Joint Phasing & Cuts',
    summary: '2-joint & 3-joint header-clearance shaft angles, heim support placement & DD shaft cut lengths.',
    icon: <Compass className="w-4 h-4" />,
  },
  {
    id: 'hinge-swing-clearance',
    code: 'Ref 52 · Coachwork',
    title: 'Door / Bonnet Hinge Swing-Arc Checker',
    summary: 'Concealed, swan-neck & suicide hinge leading-edge sweep against fender/A-pillar lip.',
    icon: <Triangle className="w-4 h-4" />,
  },
];

const WORKSHOP_PRO_CATALOG: CatalogCardItem[] = [
  {
    id: 'shop-alignment-stringbox',
    code: 'Ref 53 · Alignment Bench',
    title: 'Shop Alignment, String-Box & Caster Sweep',
    summary: 'Rim-edge toe (mm/in ↔ °), tie-rod turns, ±20° caster sweep, string-box track offsets, Ackermann & camber shims.',
    icon: <Compass className="w-4 h-4" />,
  },
  {
    id: 'turbo-forced-induction',
    code: 'Ref 54 · Forced Induction',
    title: 'Turbocharger Sizing, Charge-Pipe & Oil Plumbing',
    summary: 'Airflow (lb/min), pressure ratio, frame/A/R match, charge-pipe air velocity, wastegate & oil restrictor/drain specs.',
    icon: <Flame className="w-4 h-4" />,
  },
  {
    id: 'iva-coatings-guide',
    code: 'Ref 55 · Compliance & Finish',
    title: 'UK IVA / MOT, Coatings & Metal-Finishing Guide',
    summary: 'Interactive UK IVA checklist, anodize/powder-coat/zinc machining fit allowances & bare-metal bodywork/PWHT handbook.',
    icon: <ShieldCheck className="w-4 h-4" />,
  },
  {
    id: 'escort-mk2-docs',
    code: 'Ref 56 · Books, Manuals & Scans',
    title: 'Escort Mk1/Mk2 Complete Reference Library — Books, Brochures & Scans',
    summary: 'Complete 151-pp. Boreham Rally Prep Manual, 56-pp. Magnum Brochure, Haynes Sierra Manual, Ford Section 44-9, Series X / Zakspeed & 28 uploaded scans.',
    icon: <BookOpen className="w-4 h-4" />,
  },
  {
    id: 'sierra-pinto-docs',
    code: 'Ref 57 · Engine & Gearbox Docs',
    title: 'Haynes Ford Sierra Manual — SOHC "Pinto" & Gearbox Service',
    summary: 'Verified 1.3–2.0 SOHC specs, torques, clearances, Weber 32/36 jetting, fluid specs & 340-page PDF (notes Ch. 6–9 absent).',
    icon: <BookOpen className="w-4 h-4" />,
  },
];

type RefCategoryFilter =
  | 'all'
  | 'pinned'
  | 'escort'
  | 'machining'
  | 'brakes'
  | 'chassis'
  | 'fabrication'
  | 'engine'
  | 'shop';

const REF_CATEGORY_TABS: Array<{ id: RefCategoryFilter; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'pinned', label: 'Pinned' },
  { id: 'escort', label: 'Escort Build' },
  { id: 'brakes', label: 'Brakes' },
  { id: 'chassis', label: 'Chassis & Susp' },
  { id: 'fabrication', label: 'Fabrication' },
  { id: 'machining', label: 'Machining' },
  { id: 'engine', label: 'Engine & Swap' },
  { id: 'shop', label: 'Shop & Track' },
];

const ESCORT_CORE_REF_IDS = new Set<CombinedRefToolId>([
  'gearbox-ratios',
  'brake-bias',
  'ride-arb-corners',
  'fia-harness-cage',
  'wheel-offset-scrub',
  'brake-bells-brackets',
  'radial-caliper-adapters',
  'stock-cut-optimizer',
  'trackside-setup',
  'bump-steer-shim',
  'scrutineering-pack',
  'shop-alignment-stringbox',
  'escort-mk2-docs',
  'sierra-pinto-docs',
]);

const REF_TOOL_TO_SEARCH_ID = new Map<string, string>(
  QUICK_SEARCH_ITEMS.filter((item) => item.refToolId).map((item) => [
    item.refToolId!,
    item.id,
  ])
);

function getRefPinId(toolId: CombinedRefToolId): string {
  return REF_TOOL_TO_SEARCH_ID.get(toolId) ?? `ref-tool:${toolId}`;
}

export const EngineeringReferencesWorkspace: React.FC<
  EngineeringReferencesWorkspaceProps
> = ({
  unit,
  onUnitChange,
  activeCarProfile,
  carSyncVersion,
  onOpenCarProfile,
  onSyncCarProfile,
  requestedRefTool,
  cageCutLengthsMm,
  cageAuditBridge,
  torqueSpecSummary,
}) => {
  const [state, setState] = useState<CombinedRefWorkspaceState>(loadSavedCombinedState);
  const [brakeTransferBanner, setBrakeTransferBanner] = useState<string | null>(null);
  const [carSyncBanner, setCarSyncBanner] = useState<string | null>(null);
  const [refQuery, setRefQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<RefCategoryFilter>('all');
  const [showDirectory, setShowDirectory] = useState(true);
  const [scrollSeq, setScrollSeq] = useState(0);
  const [pinnedIds, setPinnedIds] = useState<string[]>(() => loadPinnedToolIds());
  const [recentIds, setRecentIds] = useState<string[]>(() =>
    loadRecentTools().map((r) => r.id)
  );
  const activeWorkspaceRef = useRef<HTMLDivElement>(null);
  const directoryTopRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const syncPrefs = () => {
      setPinnedIds(loadPinnedToolIds());
      setRecentIds(loadRecentTools().map((r) => r.id));
    };
    window.addEventListener(NAV_PREFS_EVENT, syncPrefs);
    return () => window.removeEventListener(NAV_PREFS_EVENT, syncPrefs);
  }, []);

  const scrollToActiveWorkspace = () => {
    setScrollSeq((n) => n + 1);
  };

  useEffect(() => {
    if (scrollSeq === 0) return;
    const id = window.requestAnimationFrame(() => {
      activeWorkspaceRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
    return () => window.cancelAnimationFrame(id);
  }, [scrollSeq]);

  const selectRefTool = (id: CombinedRefToolId, shouldScroll = true) => {
    setState((prev) => ({ ...prev, activeTool: id }));
    recordRecentToolId(getRefPinId(id));
    if (shouldScroll) {
      scrollToActiveWorkspace();
    }
  };

  const handleTogglePinTool = (toolId: CombinedRefToolId) => {
    setPinnedIds(togglePinnedToolId(getRefPinId(toolId)));
  };

  useEffect(() => {
    safeStorageSetJson(REF_STORAGE_KEY, state, 'engineering references');
  }, [state]);

  useEffect(() => {
    if (carSyncVersion > 0) {
      setState((prev) => applyCarProfileToEngineeringRefs(activeCarProfile, prev));
      setCarSyncBanner(
        `Synced Active Car "${activeCarProfile.name}" (${activeCarProfile.vehicleMassKg} kg · WB ${activeCarProfile.wheelbaseMm} mm · ${activeCarProfile.hubNumStuds}×${activeCarProfile.hubPcdMm} PCD · ${activeCarProfile.targetHp} HP) across all engineering calculators.`
      );
    }
  }, [carSyncVersion, activeCarProfile]);

  useEffect(() => {
    if (requestedRefTool?.toolId) {
      setState((prev) => ({
        ...prev,
        activeTool: requestedRefTool.toolId as CombinedRefToolId,
      }));
      scrollToActiveWorkspace();
    }
  }, [requestedRefTool]);

  useEffect(() => {
    const handleBridgeRefresh = () => {
      setState(loadSavedCombinedState());
    };
    window.addEventListener('formmet:refs-updated', handleBridgeRefresh);
    return () => window.removeEventListener('formmet:refs-updated', handleBridgeRefresh);
  }, []);

  const handleExportCSV = () => {
    if (isHandbookTool(state.activeTool)) {
      exportRefTableCSV({ ...state.handbook, activeTool: state.activeTool }, unit);
    } else if (isExtendedTool(state.activeTool)) {
      exportExtendedRaceRallyTableCSV(state.activeTool, state.extended, unit);
    } else if (isExtended2Tool(state.activeTool)) {
      exportExtended2TableCSV(state.activeTool, state.extended2, unit);
    } else if (isWorkshopFabTool(state.activeTool)) {
      exportWorkshopFabCSV(state.activeTool, state.workshopFab, unit);
    } else if (isTracksideTool(state.activeTool)) {
      const downloadCsv = (filename: string, content: string) => {
        const blob = new Blob([content], { type: 'text/csv;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      };
      if (state.activeTool === 'trackside-setup') {
        const setup = createDefaultSetupForCar(activeCarProfile);
        const res = calculateCornerWeightSetup(setup);
        downloadCsv(
          `formmetal-trackside-setup-${activeCarProfile.chassisNo || 'car'}.csv`,
          [
            'Corner,Weight_kg,Perch_Turns',
            `FL,${setup.flKg},${res.perchTurnsToBalance.fl}`,
            `FR,${setup.frKg},${res.perchTurnsToBalance.fr}`,
            `RL,${setup.rlKg},${res.perchTurnsToBalance.rl}`,
            `RR,${setup.rrKg},${res.perchTurnsToBalance.rr}`,
            `Cross_Weight_Pct,${res.crossWeightPct.toFixed(2)},`,
          ].join('\n')
        );
      } else if (state.activeTool === 'bump-steer-shim') {
        const res = calculateBumpSteerAndShim(createDefaultBumpSteerInput());
        downloadCsv(
          'formmetal-bump-steer-sweep.csv',
          [
            'Travel_mm,Toe_Deg,Toe_Rim_mm,Optimal_Toe_Deg',
            ...res.points.map((p) => `${p.travelMm},${p.toeDeg},${p.toeMmOnRim},${p.optToeDeg}`),
          ].join('\n')
        );
      } else {
        const pack = loadScrutineeringPack(activeCarProfile.id);
        downloadCsv(
          `formmetal-scrutineering-${activeCarProfile.chassisNo || 'car'}.csv`,
          [
            'Fastener,Spec_Nm,Witness_Painted,Verified_By',
            ...pack.torqueItems.map(
              (t) => `"${t.fastener}",${t.specTorqueNm},${t.witnessPainted ? 'YES' : 'NO'},"${t.verifiedBy}"`
            ),
          ].join('\n')
        );
      }
    } else if (isCustomWorkshopTool(state.activeTool)) {
      exportCustomWorkshopCSV(state.activeTool, state.customWorkshop, unit);
    } else if (isEngineChassisTool(state.activeTool)) {
      exportEngineChassisCSV(state.activeTool, state.engineChassis, unit);
    } else if (isWorkshopProTool(state.activeTool)) {
      const downloadCsv = (filename: string, content: string) => {
        const blob = new Blob([content], { type: 'text/csv;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      };
      if (state.activeTool === 'shop-alignment-stringbox') {
        const r = calculateShopAlignment(state.workshopPro.alignment);
        downloadCsv(
          'formmetal-shop-alignment.csv',
          [
            'Metric,Value',
            `Total_Toe_Deg,${r.totalToeDeg}`,
            `Total_Toe_mm,${r.totalToeMm}`,
            `TieRod_Turns_Per_Side,${r.tieRodTurnsPerSide}`,
            `Caster_Deg,${r.casterAngleDeg}`,
            `Front_Hub_To_String_mm,${r.frontHubStringClearanceMm}`,
            `Rear_Hub_To_String_mm,${r.rearHubStringClearanceMm}`,
            `Ackermann_Pct,${r.ackermannPct}`,
            `Camber_Shim_mm,${r.camberShimThicknessMm}`,
          ].join('\n')
        );
      } else if (state.activeTool === 'turbo-forced-induction') {
        const r = calculateTurboSizing(state.workshopPro.turbo);
        downloadCsv(
          'formmetal-turbo-sizing.csv',
          [
            'Metric,Value',
            `Est_Crank_HP,${r.estimatedCrankHp}`,
            `Total_Airflow_lb_min,${r.totalAirflowLbMin}`,
            `Pressure_Ratio,${r.pressureRatio}`,
            `Compressor_Exit_C,${r.compressorOutletTempC}`,
            `Post_Intercooler_C,${r.postIntercoolerTempC}`,
            `Recommended_Class,"${r.recommendedFrameClass}"`,
            `Charge_Pipe_Velocity_ms,${r.chargeAirVelocityMs}`,
            `Recommended_Pipe_OD_mm,${r.recommendedChargePipeOdMm}`,
            `Wastegate_mm,${r.wastegateDiaMm}`,
          ].join('\n')
        );
      } else {
        downloadCsv(
          'formmetal-coatings-allowances.csv',
          [
            'Process,Build_Min_um,Build_Max_um,Bore_Shrink_mm,Bake_Temp',
            ...COATING_ALLOWANCE_DATABASE.map(
              (c) => `"${c.process}",${c.thicknessPerFaceUm[0]},${c.thicknessPerFaceUm[1]},${c.boreShrinkMm},"${c.bakeTempC}"`
            ),
          ].join('\n')
        );
      }
    } else if (state.activeTool === 'escort-mk2-docs') {
      const csvRows = [
        'Datum,View,Nominal,Tolerance_mm,Binder_Confirmed,Note',
        ...ESCORT_MK2_DATUM_TABLE.map(
          (r) =>
            `"${r.label}",${r.view},${r.valueMm},${r.toleranceMm},${r.binderConfirmed ? 'YES' : 'NO'},"${r.note ?? ''}"`
        ),
      ].join('\n');
      const blob = new Blob([csvRows], { type: 'text/csv;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'escort-mk2-section-44-9-datums.csv';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } else if (state.activeTool === 'sierra-pinto-docs') {
      const csv = buildSierraPintoCsv();
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'haynes-sierra-pinto-and-gearbox-specs.csv';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } else {
      exportRaceRallyTableCSV(state.activeTool, state.raceRally, unit);
    }
  };

  const handlePrintCard = () => {
    if (isHandbookTool(state.activeTool)) {
      exportRefShopCardPDF({ ...state.handbook, activeTool: state.activeTool }, unit);
    } else if (isExtendedTool(state.activeTool)) {
      exportExtendedRaceRallyShopCardPDF(state.activeTool, state.extended, unit);
    } else if (isExtended2Tool(state.activeTool)) {
      exportExtended2ShopCardPDF(state.activeTool, state.extended2, unit);
    } else if (isWorkshopFabTool(state.activeTool)) {
      exportWorkshopFabShopCardPDF(state.activeTool, state.workshopFab, unit);
    } else if (isTracksideTool(state.activeTool)) {
      if (state.activeTool === 'trackside-setup') {
        const setup = createDefaultSetupForCar(activeCarProfile);
        exportTracksideSetupSheetPDF(activeCarProfile, setup, calculateCornerWeightSetup(setup));
      } else if (state.activeTool === 'scrutineering-pack') {
        exportScrutineeringSignOffPDF(activeCarProfile, loadScrutineeringPack(activeCarProfile.id), unit);
      } else {
        exportRaceRallyShopCardPDF('steering-rosejoints', state.raceRally, unit);
      }
    } else if (isCustomWorkshopTool(state.activeTool)) {
      exportCustomWorkshopShopCardPDF(state.activeTool, state.customWorkshop, unit);
    } else if (isEngineChassisTool(state.activeTool)) {
      exportEngineChassisShopCardPDF(state.activeTool, state.engineChassis, unit);
    } else if (isWorkshopProTool(state.activeTool)) {
      window.print();
    } else if (state.activeTool === 'escort-mk2-docs') {
      exportEscortMk2JigCheckPDF();
    } else if (state.activeTool === 'sierra-pinto-docs') {
      window.print();
    } else {
      exportRaceRallyShopCardPDF(state.activeTool, state.raceRally, unit);
    }
  };

  const handlePullCageCuts = () => {
    if (!cageCutLengthsMm || cageCutLengthsMm.length === 0) return;
    // Group identical cut labels/lengths (rounded to 1 mm)
    const grouped = new Map<string, { label: string; lengthMm: number; qty: number }>();
    for (const item of cageCutLengthsMm) {
      const lenRounded = Math.max(50, Math.round(item.lengthMm));
      const key = `${item.label}__${lenRounded}`;
      const existing = grouped.get(key);
      if (existing) {
        existing.qty += 1;
      } else {
        grouped.set(key, { label: item.label, lengthMm: lenRounded, qty: 1 });
      }
    }
    const cuts = Array.from(grouped.values()).map((c, idx) => ({
      id: `cage_${idx}_${Date.now().toString(36)}`,
      label: c.label,
      lengthMm: c.lengthMm,
      qty: c.qty,
    }));
    setState((prev) => ({
      ...prev,
      workshopFab: {
        ...prev.workshopFab,
        stockCut: {
          ...prev.workshopFab.stockCut,
          cuts,
        },
      },
    }));
  };

  const handleApplyFullBrakePackage = (pkg: SuggestedBrakeCombination, platform: VehiclePlatformPreset) => {
    setState((prev) => ({
      ...prev,
      extended2: {
        ...prev.extended2,
        brakeBells: {
          ...prev.extended2.brakeBells,
          rotorPresetId: pkg.rotorPresetId,
          caliperPresetId: pkg.caliperPresetId,
          hubPcdMm: platform.hubPcdMm,
          hubNumStuds: platform.hubNumStuds,
          hubSpigotDiaMm: platform.hubSpigotDiaMm,
          hubFlangeDiaMm: platform.hubFlangeDiaMm,
          hubStudHoleDiaMm: platform.hubStudHoleDiaMm,
          knuckleLugsCentersMm: platform.knuckleLugsCentersMm,
          knuckleBoltDiaMm: platform.knuckleBoltDiaMm,
          knuckleRadiusFromAxleMm: platform.knuckleRadiusFromAxleMm,
          wheelRimDiaIn: pkg.wheelSizeIn,
          wheelBarrelInnerDiaMm: Math.round(pkg.wheelSizeIn * 25.4 - 28),
          wheelSpokeXClearanceMm: platform.defaultSpokeXClearanceMm,
          rotorCenterOffsetFromHubMm: platform.defaultRotorCenterOffsetMm,
        },
        floatingBobbins: {
          ...prev.extended2.floatingBobbins,
          rotorDiaMm: pkg.rotorDiaMm,
          rotorMountPcdMm: pkg.rotorBoltPcdMm,
          numBobbins: pkg.numRotorBolts,
          rotorTabThicknessMm: pkg.rotorThicknessMm > 25 ? 7.0 : 6.35,
        },
        radialAdapters: {
          ...prev.extended2.radialAdapters,
          targetRotorDiaMm: pkg.rotorDiaMm,
          knuckleLugsCentersMm: platform.knuckleLugsCentersMm,
          knuckleBoltDiaMm: platform.knuckleBoltDiaMm,
          knuckleRadiusFromAxleMm: platform.knuckleRadiusFromAxleMm,
          caliperPresetId: pkg.caliperType === 'radial' ? pkg.caliperPresetId : 'superlite-180',
          rotorCenterOffsetFromKnuckleFaceMm: platform.defaultRotorCenterOffsetMm,
        },
        brakeThermal: {
          ...prev.extended2.brakeThermal,
          vehicleMassKg: platform.typicalWeightKg,
          frontRotorDiaMm: pkg.rotorDiaMm,
          frontRotorThickMm: pkg.rotorThicknessMm,
          frontBrakeBiasPct: platform.defaultFrontBiasPct,
        },
      },
    }));
  };

  const handleSendToBrakeBias = (payload: BrakeBiasTransferPayload) => {
    setState((prev) => ({
      ...prev,
      activeTool: 'brake-bias',
      raceRally: {
        ...prev.raceRally,
        brakes: {
          ...prev.raceRally.brakes,
          ...(payload.axle === 'front'
            ? {
                frontPistonsPerSide: payload.pistonsPerSide,
                frontPistonDiaMm: Number(payload.pistonDiaMm.toFixed(1)),
                frontDiscDiaMm: Number(payload.discDiaMm.toFixed(1)),
              }
            : {
                rearPistonsPerSide: payload.pistonsPerSide,
                rearPistonDiaMm: Number(payload.pistonDiaMm.toFixed(1)),
                rearDiscDiaMm: Number(payload.discDiaMm.toFixed(1)),
              }),
        },
      },
    }));
    setBrakeTransferBanner(
      `Loaded ${payload.axle.toUpperCase()} axle from Ref 22: ${payload.caliperName} (${payload.pistonsPerSide * 2}-pot Ø${payload.pistonDiaMm.toFixed(1)}mm) on Ø${payload.discDiaMm.toFixed(1)}mm disc.`
    );
  };

  const allCatalogItems: CatalogCardItem[] = [
    ...HANDBOOK_CATALOG,
    ...RACE_RALLY_CATALOG,
    ...MOTORSPORT_EXTENDED_CATALOG,
    ...MOTORSPORT_EXTENDED2_CATALOG,
    ...WILWOOD_BRAKE_CATALOG,
    ...WORKSHOP_FAB_CATALOG,
    ...TRACKSIDE_CATALOG,
    ...CUSTOM_SWAP_CATALOG,
    ...CUSTOM_BODY_SHOP_CATALOG,
    ...ENGINE_BUILDING_CATALOG,
    ...CHASSIS_HARDWARE_CATALOG,
    ...WORKSHOP_PRO_CATALOG,
  ];
  const activeCatalogMeta = allCatalogItems.find((item) => item.id === state.activeTool);
  const pinnedSet = new Set(pinnedIds);
  const pinnedCatalogItems = allCatalogItems.filter((item) =>
    pinnedSet.has(getRefPinId(item.id))
  );
  const recentCatalogItems = recentIds
    .map((searchId) => allCatalogItems.find((item) => getRefPinId(item.id) === searchId))
    .filter(
      (item): item is CatalogCardItem =>
        item !== undefined && !pinnedSet.has(getRefPinId(item.id))
    )
    .slice(0, 5);

  const matchesCategory = (item: CatalogCardItem): boolean => {
    if (categoryFilter === 'all') return true;
    if (categoryFilter === 'pinned') return pinnedSet.has(getRefPinId(item.id));
    if (categoryFilter === 'escort') return ESCORT_CORE_REF_IDS.has(item.id);
    if (categoryFilter === 'machining') {
      return HANDBOOK_CATALOG.some((c) => c.id === item.id);
    }
    if (categoryFilter === 'brakes') {
      return (
        item.id === 'brake-bias' ||
        item.id === 'brake-thermal' ||
        item.id === 'pedal-box-clutch' ||
        item.id === 'hardline-flare-fittings' ||
        WILWOOD_BRAKE_CATALOG.some((c) => c.id === item.id)
      );
    }
    if (categoryFilter === 'chassis') {
      return (
        item.id === 'ride-arb-corners' ||
        item.id === 'steering-rosejoints' ||
        item.id === 'cg-weight-balance' ||
        item.id === 'tube-stiffness' ||
        item.id === 'fia-harness-cage' ||
        item.id === 'wheel-offset-scrub' ||
        item.id === 'aero-balance' ||
        item.id === 'damper-dyno' ||
        item.id === 'bump-steer-shim' ||
        item.id === 'coilover-shock-mount' ||
        item.id === 'steering-column-ujoint' ||
        item.id === 'shop-alignment-stringbox' ||
        item.id === 'escort-mk2-docs'
      );
    }
    if (categoryFilter === 'fabrication') {
      return (
        item.id === 'cone-transition' ||
        item.id === 'pie-cuts-merges' ||
        item.id === 'corner-notches' ||
        item.id === 'surge-tanks' ||
        item.id === 'dry-sump-oil-tank' ||
        item.id === 'stock-cut-optimizer' ||
        CUSTOM_BODY_SHOP_CATALOG.some((c) => c.id === item.id) ||
        item.id === 'exhaust-helmholtz-silencer' ||
        item.id === 'hinge-swing-clearance'
      );
    }
    if (categoryFilter === 'engine') {
      return (
        item.id === 'gearbox-ratios' ||
        item.id === 'an-fuel-exhaust' ||
        item.id === 'shafts-splines' ||
        item.id === 'turbo-forced-induction' ||
        item.id === 'sierra-pinto-docs' ||
        CUSTOM_SWAP_CATALOG.some((c) => c.id === item.id) ||
        ENGINE_BUILDING_CATALOG.some((c) => c.id === item.id)
      );
    }
    if (categoryFilter === 'shop') {
      return (
        item.id === 'job-quote-estimator' ||
        item.id === 'stock-cut-optimizer' ||
        item.id === 'iva-coatings-guide' ||
        TRACKSIDE_CATALOG.some((c) => c.id === item.id)
      );
    }
    return true;
  };

  const renderCard = (item: CatalogCardItem) => {
    const active = state.activeTool === item.id;
    const isPinned = pinnedSet.has(getRefPinId(item.id));
    return (
      <div
        key={item.id}
        role="button"
        tabIndex={0}
        onClick={() => selectRefTool(item.id, true)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            selectRefTool(item.id, true);
          }
        }}
        className={`text-left p-2.5 rounded-md border transition-colors cursor-pointer ${
          active
            ? 'bg-blue-50/70 border-blue-500 ring-1 ring-blue-500'
            : 'bg-slate-50/60 border-slate-200 hover:bg-slate-100/80'
        }`}
      >
        <div className="flex items-center justify-between gap-2 mb-0.5">
          <span
            className={`text-[10.5px] font-bold uppercase tracking-wide ${
              active ? 'text-blue-700' : 'text-slate-500'
            }`}
          >
            {item.code}
          </span>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                handleTogglePinTool(item.id);
              }}
              title={isPinned ? 'Unpin favorite' : 'Pin to favorites'}
              aria-label={isPinned ? `Unpin ${item.title}` : `Pin ${item.title}`}
              className={`p-0.5 rounded transition-colors cursor-pointer ${
                isPinned
                  ? 'text-amber-500 hover:text-amber-600'
                  : 'text-slate-300 hover:text-slate-600'
              }`}
            >
              <Star className={`w-3.5 h-3.5 ${isPinned ? 'fill-amber-400' : ''}`} />
            </button>
            <span className={active ? 'text-blue-600' : 'text-slate-400'}>{item.icon}</span>
          </div>
        </div>
        <div className="text-xs sm:text-sm font-semibold text-slate-900">{item.title}</div>
        <p className="text-[11px] text-slate-600 mt-0.5 line-clamp-2">{item.summary}</p>
      </div>
    );
  };

  return (
    <div ref={directoryTopRef} className="space-y-4">
      {/* Header & Categorized Reference Selector */}
      <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-md bg-blue-50 border border-blue-200 flex items-center justify-center text-blue-600 shrink-0">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-base sm:text-lg font-bold text-slate-900">
                Engineering References &amp; Calculators
              </h1>
              <p className="text-xs text-slate-500">
                {allCatalogItems.length} verified workshop calculators, tables, and service manuals · Pin daily tools for instant access.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-md border border-slate-300 bg-slate-50 p-0.5">
              {(['mm', 'in'] as UnitSystem[]).map((u) => (
                <button
                  key={u}
                  type="button"
                  onClick={() => onUnitChange(u)}
                  className={`px-2.5 py-1 text-xs font-semibold rounded cursor-pointer ${
                    unit === u
                      ? 'bg-blue-600 text-white'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {u === 'mm' ? 'Metric (mm)' : 'Imperial (in)'}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={handleExportCSV}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 rounded-md cursor-pointer"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
              Export CSV
            </button>

            <button
              type="button"
              onClick={handlePrintCard}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 rounded-md cursor-pointer"
              title="Download formatted Shop Reference Card as PDF"
            >
              <Printer className="w-3.5 h-3.5 text-amber-600" />
              Shop Card PDF
            </button>

            <button
              type="button"
              onClick={() =>
                setState({
                  ...createDefaultCombinedState(),
                  activeTool: state.activeTool,
                })
              }
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 rounded-md cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset
            </button>
          </div>
        </div>

        {/* Active Car Profile Sync Strip */}
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-md bg-slate-50 border border-slate-200 px-3 py-2">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-700">
            <span className="inline-flex items-center gap-1.5 font-semibold text-slate-900">
              <Car className="w-3.5 h-3.5 text-blue-600" />
              {activeCarProfile.name}
            </span>
            <span className="font-mono tabular-nums text-[11px] text-slate-500">
              {activeCarProfile.vehicleMassKg} kg ({activeCarProfile.staticFrontPct}% F) · WB {activeCarProfile.wheelbaseMm} mm · {activeCarProfile.hubNumStuds}×{activeCarProfile.hubPcdMm} · {activeCarProfile.wheelRimDiaIn}&quot; · {activeCarProfile.targetHp} HP
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onSyncCarProfile}
              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded cursor-pointer"
            >
              <RefreshCw className="w-3 h-3" />
              Sync Car to All Refs
            </button>
            <button
              type="button"
              onClick={onOpenCarProfile}
              className="px-2.5 py-1 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-100 border border-slate-300 rounded cursor-pointer"
            >
              Edit Car / Garage
            </button>
          </div>
        </div>

        {carSyncBanner && (
          <div className="bg-emerald-50 border border-emerald-200 rounded-md px-3 py-2 flex items-center justify-between gap-3 text-xs text-emerald-900">
            <span className="font-medium">{carSyncBanner}</span>
            <button
              type="button"
              onClick={() => setCarSyncBanner(null)}
              className="text-emerald-700 hover:text-emerald-900 font-semibold shrink-0 cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Pinned Favorites & Recent Quick-Access Bar */}
        {(pinnedCatalogItems.length > 0 || recentCatalogItems.length > 0) && (
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-y border-slate-100 py-2 text-xs">
            {pinnedCatalogItems.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500">
                  <Star className="w-3 h-3 text-amber-500 fill-amber-400" />
                  Pinned:
                </span>
                {pinnedCatalogItems.map((item) => (
                  <button
                    key={`pin-${item.id}`}
                    type="button"
                    onClick={() => selectRefTool(item.id, true)}
                    className={`px-2 py-0.5 rounded border text-xs font-medium transition-colors cursor-pointer ${
                      state.activeTool === item.id
                        ? 'bg-blue-600 text-white border-blue-600'
                        : 'bg-white text-slate-700 border-slate-200 hover:border-blue-300 hover:text-blue-700'
                    }`}
                  >
                    {item.code.split('·')[0].trim()} · {item.title}
                  </button>
                ))}
              </div>
            )}
            {recentCatalogItems.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500">
                  <Clock className="w-3 h-3 text-slate-400" />
                  Recent:
                </span>
                {recentCatalogItems.map((item) => (
                  <button
                    key={`rec-${item.id}`}
                    type="button"
                    onClick={() => selectRefTool(item.id, true)}
                    className={`px-2 py-0.5 rounded border text-xs font-medium transition-colors cursor-pointer ${
                      state.activeTool === item.id
                        ? 'bg-blue-600 text-white border-blue-600'
                        : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-white hover:text-slate-900'
                    }`}
                  >
                    {item.code.split('·')[0].trim()} · {item.title}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Search + Category Tabs */}
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 w-full sm:w-auto sm:flex-1 sm:max-w-lg">
              <input
                type="text"
                value={refQuery}
                onChange={(e) => {
                  setRefQuery(e.target.value);
                  if (!showDirectory) setShowDirectory(true);
                }}
                placeholder="Filter 57 references… e.g. brake bias, gearbox, alignment, escort, pinto, quotes"
                className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-md bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <button
                type="button"
                onClick={() => setShowDirectory((prev) => !prev)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-300 rounded-md whitespace-nowrap cursor-pointer"
              >
                {showDirectory ? (
                  <>
                    <ChevronUp className="w-3.5 h-3.5" />
                    Hide Directory
                  </>
                ) : (
                  <>
                    <ChevronDown className="w-3.5 h-3.5" />
                    All Refs ({allCatalogItems.length})
                  </>
                )}
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-1">
              {REF_CATEGORY_TABS.map((tab) => {
                const isSelected = categoryFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      setCategoryFilter(tab.id);
                      if (!showDirectory) setShowDirectory(true);
                    }}
                    className={`px-2.5 py-1 text-xs font-medium rounded border transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-blue-600 text-white border-blue-600'
                        : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50 hover:text-slate-900'
                    }`}
                  >
                    {tab.label}
                    {tab.id === 'pinned' && pinnedCatalogItems.length > 0 && (
                      <span className="ml-1 font-mono text-[10.5px] opacity-85">
                        ({pinnedCatalogItems.length})
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {showDirectory && (() => {
          const q = refQuery.trim().toLowerCase();
          const filterItems = (items: CatalogCardItem[]) =>
            items.filter((it) => {
              if (!matchesCategory(it)) return false;
              if (!q) return true;
              return (
                it.title.toLowerCase().includes(q) ||
                it.code.toLowerCase().includes(q) ||
                it.summary.toLowerCase().includes(q) ||
                it.id.toLowerCase().includes(q)
              );
            });

          const groups: Array<{ title: string; cols: string; items: CatalogCardItem[] }> = [
            { title: 'Standards', cols: 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4', items: filterItems(HANDBOOK_CATALOG) },
            { title: 'Race & Rally Car Source Book — Motorsport Engineering', cols: 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4', items: filterItems(RACE_RALLY_CATALOG) },
            { title: 'Fabrication, Drivetrain & Aerodynamics', cols: 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4', items: filterItems(MOTORSPORT_EXTENDED_CATALOG) },
            { title: 'Advanced Fabrication, Oiling & Chassis Dynamics', cols: 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3', items: filterItems(MOTORSPORT_EXTENDED2_CATALOG) },
            { title: 'Custom Motorsport Brake Systems (AP Racing · Brembo · Alcon · Wilwood)', cols: 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4', items: filterItems(WILWOOD_BRAKE_CATALOG) },
            { title: '1D Tube Stock Cut-List & Job Quoting (Refs 26 & 30)', cols: 'grid-cols-1 sm:grid-cols-2', items: filterItems(WORKSHOP_FAB_CATALOG) },
            { title: 'Trackside Setup, Bump Steer Solver & Pre-Event Scrutineering (Refs 32–34)', cols: 'grid-cols-1 sm:grid-cols-3', items: filterItems(TRACKSIDE_CATALOG) },
            { title: 'Engine Swap, Driveline, Cooling & Controls (Refs 35–38)', cols: 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4', items: filterItems(CUSTOM_SWAP_CATALOG) },
            { title: 'Coachbuilding, Alloy Tanks, Clearance, Hardlines & Thermal Cutting (Refs 39–43)', cols: 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-5', items: filterItems(CUSTOM_BODY_SHOP_CATALOG) },
            { title: 'Engine Building & Custom Swap Mechanicals (Refs 44–48)', cols: 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-5', items: filterItems(ENGINE_BUILDING_CATALOG) },
            { title: 'Custom Steering, Exhaust & Body Hardware (Refs 49–52)', cols: 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4', items: filterItems(CHASSIS_HARDWARE_CATALOG) },
            { title: 'Shop Alignment, Forced Induction, UK IVA & Service Manuals (Refs 53–57)', cols: 'grid-cols-1 sm:grid-cols-3', items: filterItems(WORKSHOP_PRO_CATALOG) },
          ];
          const nonEmpty = groups.filter((g) => g.items.length > 0);
          if (nonEmpty.length === 0) {
            return (
              <div className="text-xs text-slate-500 py-4 text-center">
                {categoryFilter === 'pinned'
                  ? 'No pinned references yet — click the star icon on any calculator card to pin it here.'
                  : `No reference calculators match "${refQuery}".`}
              </div>
            );
          }
          return nonEmpty.map((g) => (
            <div key={g.title} className="space-y-1.5">
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                {g.title}
              </div>
              <div className={`grid ${g.cols} gap-2`}>
                {g.items.map(renderCard)}
              </div>
            </div>
          ));
        })()}
      </div>

      {/* Active Calculator Anchor & Context Bar */}
      <div ref={activeWorkspaceRef} className="scroll-mt-4 space-y-4">
        {activeCatalogMeta && (
          <div className="bg-slate-900 text-white rounded-lg px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="text-blue-400 shrink-0">{activeCatalogMeta.icon}</span>
              <div className="min-w-0">
                <span className="text-[11px] font-mono font-semibold uppercase tracking-wide text-blue-300 mr-2">
                  {activeCatalogMeta.code}
                </span>
                <span className="text-sm font-semibold text-white">
                  {activeCatalogMeta.title}
                </span>
              </div>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => handleTogglePinTool(activeCatalogMeta.id)}
                className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded border cursor-pointer ${
                  pinnedSet.has(getRefPinId(activeCatalogMeta.id))
                    ? 'bg-amber-500/20 text-amber-200 border-amber-400/50'
                    : 'text-slate-300 hover:text-white bg-slate-800 hover:bg-slate-700 border-slate-700'
                }`}
              >
                <Star
                  className={`w-3.5 h-3.5 ${
                    pinnedSet.has(getRefPinId(activeCatalogMeta.id))
                      ? 'text-amber-400 fill-amber-400'
                      : ''
                  }`}
                />
                {pinnedSet.has(getRefPinId(activeCatalogMeta.id)) ? 'Pinned' : 'Pin'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowDirectory(true);
                  window.requestAnimationFrame(() => {
                    directoryTopRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                  });
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-200 hover:text-white bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded cursor-pointer"
              >
                <ArrowUp className="w-3.5 h-3.5" />
                Directory
              </button>
            </div>
          </div>
        )}

      {/* Active Calculator Workspace */}
      <Suspense
        fallback={
          <div className="bg-white border border-slate-200 rounded-lg p-8 text-center text-xs font-medium text-slate-500">
            Loading calculator module…
          </div>
        }
      >
      {state.activeTool === 'limits-fits' && (
        <LimitsFitsPanel
          unit={unit}
          input={state.handbook.limits}
          onChange={(limits) =>
            setState({ ...state, handbook: { ...state.handbook, limits } })
          }
        />
      )}
      {state.activeTool === 'threads-3wire' && (
        <ThreadsThreeWirePanel
          unit={unit}
          input={state.handbook.threads}
          onChange={(threads) =>
            setState({ ...state, handbook: { ...state.handbook, threads } })
          }
        />
      )}
      {state.activeTool === 'pcd-tapers' && (
        <PcdTapersPanel
          unit={unit}
          input={state.handbook.pcd}
          onChange={(pcd) =>
            setState({ ...state, handbook: { ...state.handbook, pcd } })
          }
        />
      )}
      {state.activeTool === 'milling-turning' && (
        <MillingTurningPanel
          unit={unit}
          input={state.handbook.machining}
          onChange={(machining) =>
            setState({ ...state, handbook: { ...state.handbook, machining } })
          }
        />
      )}

      {state.activeTool === 'gearbox-ratios' && (
        <GearboxRatiosPanel
          unit={unit}
          input={state.raceRally.gearbox}
          onChange={(gearbox) =>
            setState({ ...state, raceRally: { ...state.raceRally, gearbox } })
          }
        />
      )}
      {state.activeTool === 'brake-bias' && (
        <div className="space-y-3">
          {brakeTransferBanner && (
            <div className="bg-blue-50 border border-blue-200 rounded-lg px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs text-blue-900">
              <span className="font-medium">{brakeTransferBanner}</span>
              <button
                type="button"
                onClick={() => setBrakeTransferBanner(null)}
                className="text-blue-700 hover:text-blue-900 font-semibold shrink-0 cursor-pointer"
              >
                Dismiss
              </button>
            </div>
          )}
          <BrakeBiasPanel
            unit={unit}
            input={state.raceRally.brakes}
            onChange={(brakes) =>
              setState({ ...state, raceRally: { ...state.raceRally, brakes } })
            }
          />
        </div>
      )}
      {state.activeTool === 'ride-arb-corners' && (
        <RideArbCornersPanel
          unit={unit}
          input={state.raceRally.rideArb}
          onChange={(rideArb) =>
            setState({ ...state, raceRally: { ...state.raceRally, rideArb } })
          }
        />
      )}
      {state.activeTool === 'steering-rosejoints' && (
        <SteeringRoseJointsPanel
          unit={unit}
          input={state.raceRally.steering}
          onChange={(steering) =>
            setState({ ...state, raceRally: { ...state.raceRally, steering } })
          }
        />
      )}
      {state.activeTool === 'cg-weight-balance' && (
        <CgHeightPanel
          unit={unit}
          input={state.raceRally.cg}
          onChange={(cg) =>
            setState({ ...state, raceRally: { ...state.raceRally, cg } })
          }
        />
      )}
      {state.activeTool === 'tube-stiffness' && (
        <TubeStiffnessPanel
          unit={unit}
          tubeA={state.raceRally.tubeA}
          tubeB={state.raceRally.tubeB}
          onChangeA={(tubeA) =>
            setState({ ...state, raceRally: { ...state.raceRally, tubeA } })
          }
          onChangeB={(tubeB) =>
            setState({ ...state, raceRally: { ...state.raceRally, tubeB } })
          }
        />
      )}
      {state.activeTool === 'an-fuel-exhaust' && (
        <AnFuelExhaustPanel
          unit={unit}
          input={state.raceRally.fuelExhaust}
          onChange={(fuelExhaust) =>
            setState({ ...state, raceRally: { ...state.raceRally, fuelExhaust } })
          }
        />
      )}
      {state.activeTool === 'fia-harness-cage' && (
        <FiaHarnessCagePanel
          unit={unit}
          input={state.raceRally.fiaHarness}
          onChange={(fiaHarness) =>
            setState({ ...state, raceRally: { ...state.raceRally, fiaHarness } })
          }
        />
      )}

      {/* Extended Fabrication, Drivetrain & Aerodynamics (Refs 13–16) */}
      {state.activeTool === 'cone-transition' && (
        <ConeTransitionPanel
          unit={unit}
          input={state.extended.cone}
          onChange={(cone) =>
            setState({ ...state, extended: { ...state.extended, cone } })
          }
        />
      )}
      {state.activeTool === 'shafts-splines' && (
        <ShaftsSplinesPanel
          unit={unit}
          input={state.extended.shafts}
          onChange={(shafts) =>
            setState({ ...state, extended: { ...state.extended, shafts } })
          }
        />
      )}
      {state.activeTool === 'wheel-offset-scrub' && (
        <WheelOffsetScrubPanel
          unit={unit}
          input={state.extended.wheelOffset}
          onChange={(wheelOffset) =>
            setState({ ...state, extended: { ...state.extended, wheelOffset } })
          }
        />
      )}
      {state.activeTool === 'aero-balance' && (
        <AeroBalancePanel
          unit={unit}
          input={state.extended.aero}
          onChange={(aero) =>
            setState({ ...state, extended: { ...state.extended, aero } })
          }
        />
      )}

      {/* Advanced Fabrication & Chassis Dynamics (Refs 17–21) */}
      {state.activeTool === 'pie-cuts-merges' && (
        <PieCutsMergesPanel
          unit={unit}
          input={state.extended2.pieCuts}
          onChange={(pieCuts) =>
            setState({ ...state, extended2: { ...state.extended2, pieCuts } })
          }
        />
      )}
      {state.activeTool === 'corner-notches' && (
        <CornerNotchesPanel
          unit={unit}
          input={state.extended2.cornerNotches}
          onChange={(cornerNotches) =>
            setState({ ...state, extended2: { ...state.extended2, cornerNotches } })
          }
        />
      )}
      {state.activeTool === 'brake-thermal' && (
        <BrakeThermalPanel
          unit={unit}
          input={state.extended2.brakeThermal}
          onChange={(brakeThermal) =>
            setState({ ...state, extended2: { ...state.extended2, brakeThermal } })
          }
        />
      )}
      {state.activeTool === 'damper-dyno' && (
        <DamperDynoPanel
          unit={unit}
          input={state.extended2.damperDyno}
          onChange={(damperDyno) =>
            setState({ ...state, extended2: { ...state.extended2, damperDyno } })
          }
        />
      )}
      {state.activeTool === 'surge-tanks' && (
        <SurgeTanksPanel
          unit={unit}
          input={state.extended2.surgeTanks}
          onChange={(surgeTanks) =>
            setState({ ...state, extended2: { ...state.extended2, surgeTanks } })
          }
        />
      )}

      {/* Wilwood Brake Disc Bells & Caliper Brackets (Ref 22) */}
      {state.activeTool === 'brake-bells-brackets' && (
        <WilwoodBrakeBellsPanel
          unit={unit}
          input={state.extended2.brakeBells}
          onChange={(brakeBells) =>
            setState({ ...state, extended2: { ...state.extended2, brakeBells } })
          }
          onNavigateToBobbins={() => setState({ ...state, activeTool: 'floating-bobbins' })}
          onNavigateToAdapters={() => setState({ ...state, activeTool: 'radial-caliper-adapters' })}
          onApplyFullPackage={handleApplyFullBrakePackage}
          onSendToBrakeBias={handleSendToBrakeBias}
        />
      )}

      {/* Floating Rotor Bobbin Drive & Thermal Float (Ref 23) */}
      {state.activeTool === 'floating-bobbins' && (
        <FloatingBobbinsPanel
          unit={unit}
          input={state.extended2.floatingBobbins}
          onChange={(floatingBobbins) =>
            setState({ ...state, extended2: { ...state.extended2, floatingBobbins } })
          }
          onNavigateToBells={() => setState({ ...state, activeTool: 'brake-bells-brackets' })}
          onNavigateToAdapters={() => setState({ ...state, activeTool: 'radial-caliper-adapters' })}
        />
      )}

      {/* Radial Caliper Offset Adapter Plates (Ref 24) */}
      {state.activeTool === 'radial-caliper-adapters' && (
        <RadialCaliperAdapterPanel
          unit={unit}
          input={state.extended2.radialAdapters}
          onChange={(radialAdapters) =>
            setState({ ...state, extended2: { ...state.extended2, radialAdapters } })
          }
          onNavigateToBells={() => setState({ ...state, activeTool: 'brake-bells-brackets' })}
          onNavigateToBobbins={() => setState({ ...state, activeTool: 'floating-bobbins' })}
        />
      )}

      {/* Baffled Dry-Sump Oil Tank & Crankcase Catch Can Designer (Ref 25) */}
      {state.activeTool === 'dry-sump-oil-tank' && (
        <DrySumpTankPanel
          unit={unit}
          input={state.extended2.drySumpTank}
          onChange={(drySumpTank) =>
            setState({ ...state, extended2: { ...state.extended2, drySumpTank } })
          }
        />
      )}

      {/* Ref 26: 1D Tube Stock Cut-List & LRA Bender Sheet Optimizer */}
      {state.activeTool === 'stock-cut-optimizer' && (
        <StockCutOptimizerPanel
          unit={unit}
          input={state.workshopFab.stockCut}
          onChange={(stockCut) =>
            setState({ ...state, workshopFab: { ...state.workshopFab, stockCut } })
          }
          onPullCageCuts={
            cageCutLengthsMm && cageCutLengthsMm.length > 0 ? handlePullCageCuts : undefined
          }
        />
      )}

      {/* Ref 27: Wishbone / A-Arm & 4-Link Jig Designer */}
      {state.activeTool === 'wishbone-jig' && (
        <WishboneJigPanel
          unit={unit}
          input={state.workshopFab.wishbone}
          onChange={(wishbone) =>
            setState({ ...state, workshopFab: { ...state.workshopFab, wishbone } })
          }
        />
      )}

      {/* Ref 28: Square-to-Round Transition Flat Pattern Generator */}
      {state.activeTool === 'square-to-round' && (
        <SquareToRoundPanel
          unit={unit}
          input={state.workshopFab.squareToRound}
          onChange={(squareToRound) =>
            setState({ ...state, workshopFab: { ...state.workshopFab, squareToRound } })
          }
        />
      )}

      {/* Ref 29: Chassis Gusset & Dimple-Die Designer */}
      {state.activeTool === 'chassis-gusset' && (
        <ChassisGussetPanel
          unit={unit}
          input={state.workshopFab.gusset}
          onChange={(gusset) =>
            setState({ ...state, workshopFab: { ...state.workshopFab, gusset } })
          }
        />
      )}

      {/* Ref 31: Multi-Part 2D Sheet Nesting DXF */}
      {state.activeTool === 'sheet-nesting' && <SheetNestingPanel unit={unit} />}

      {/* Ref 30: Material Order & Job Quote Estimator */}
      {state.activeTool === 'job-quote-estimator' && (
        <JobQuoteEstimatorPanel
          unit={unit}
          input={state.workshopFab.jobQuote}
          onChange={(jobQuote) =>
            setState({ ...state, workshopFab: { ...state.workshopFab, jobQuote } })
          }
          activeCarName={activeCarProfile.name}
        />
      )}

      {/* Refs 32–34: Trackside Setup Sheet, Bump Steer Solver & Scrutineering Sign-Off */}
      {state.activeTool === 'trackside-setup' && (
        <TracksideCornerWeightPanel unit={unit} activeCarProfile={activeCarProfile} />
      )}
      {state.activeTool === 'bump-steer-shim' && <BumpSteerShimPanel unit={unit} />}
      {state.activeTool === 'scrutineering-pack' && (
        <ScrutineeringSignOffPanel
          unit={unit}
          activeCarProfile={activeCarProfile}
          fiaHarness={state.raceRally.fiaHarness}
          torqueSpecSummary={torqueSpecSummary}
          cageAuditBridge={cageAuditBridge}
        />
      )}

      {/* Refs 35–43: Custom Car Workshop Engine Swap, Coachbuilding & Thermal Cutting */}
      {state.activeTool === 'propshaft-driveline-swap' && (
        <PropshaftSwapPanel
          unit={unit}
          input={state.customWorkshop.propshaftSwap}
          onChange={(propshaftSwap) =>
            setState({ ...state, customWorkshop: { ...state.customWorkshop, propshaftSwap } })
          }
        />
      )}
      {state.activeTool === 'cooling-intercooler-sizing' && (
        <CoolingSizingPanel
          unit={unit}
          input={state.customWorkshop.coolingSizing}
          onChange={(coolingSizing) =>
            setState({ ...state, customWorkshop: { ...state.customWorkshop, coolingSizing } })
          }
        />
      )}
      {state.activeTool === 'intake-plenum-runner' && (
        <IntakePlenumPanel
          unit={unit}
          input={state.customWorkshop.intakePlenum}
          onChange={(intakePlenum) =>
            setState({ ...state, customWorkshop: { ...state.customWorkshop, intakePlenum } })
          }
        />
      )}
      {state.activeTool === 'pedal-box-clutch' && (
        <PedalBoxClutchPanel
          unit={unit}
          input={state.customWorkshop.pedalBoxClutch}
          onChange={(pedalBoxClutch) =>
            setState({ ...state, customWorkshop: { ...state.customWorkshop, pedalBoxClutch } })
          }
        />
      )}
      {state.activeTool === 'louvre-layout-guide' && (
        <LouvreLayoutPanel
          unit={unit}
          input={state.customWorkshop.louvreLayout}
          onChange={(louvreLayout) =>
            setState({ ...state, customWorkshop: { ...state.customWorkshop, louvreLayout } })
          }
        />
      )}
      {state.activeTool === 'custom-fuel-tank' && (
        <CustomFuelTankPanel
          unit={unit}
          input={state.customWorkshop.customFuelTank}
          onChange={(customFuelTank) =>
            setState({ ...state, customWorkshop: { ...state.customWorkshop, customFuelTank } })
          }
        />
      )}
      {state.activeTool === 'wheel-tub-arch-sweeper' && (
        <WheelTubSweeperPanel
          unit={unit}
          input={state.customWorkshop.wheelTubSweeper}
          onChange={(wheelTubSweeper) =>
            setState({ ...state, customWorkshop: { ...state.customWorkshop, wheelTubSweeper } })
          }
        />
      )}
      {state.activeTool === 'hardline-flare-fittings' && (
        <HardlineFlarePanel
          unit={unit}
          input={state.customWorkshop.hardlineFlare}
          onChange={(hardlineFlare) =>
            setState({ ...state, customWorkshop: { ...state.customWorkshop, hardlineFlare } })
          }
        />
      )}
      {state.activeTool === 'plasma-oxy-cutting' && (
        <PlasmaOxyCuttingPanel
          unit={unit}
          input={state.customWorkshop.plasmaOxy}
          onChange={(plasmaOxy) =>
            setState({ ...state, customWorkshop: { ...state.customWorkshop, plasmaOxy } })
          }
        />
      )}

      {/* Refs 44–52: Engine Building, Custom Swap Mechanicals & Chassis Hardware */}
      {state.activeTool === 'compression-quench' && (
        <CompressionQuenchPanel
          unit={unit}
          input={state.engineChassis.compressionQuench}
          onChange={(compressionQuench) =>
            setState({ ...state, engineChassis: { ...state.engineChassis, compressionQuench } })
          }
        />
      )}
      {state.activeTool === 'injector-fuel-pump' && (
        <InjectorFuelPumpPanel
          input={state.engineChassis.injectorFuelPump}
          onChange={(injectorFuelPump) =>
            setState({ ...state, engineChassis: { ...state.engineChassis, injectorFuelPump } })
          }
        />
      )}
      {state.activeTool === 'pulley-belt-drive' && (
        <PulleyBeltDrivePanel
          unit={unit}
          input={state.engineChassis.pulleyBeltDrive}
          onChange={(pulleyBeltDrive) =>
            setState({ ...state, engineChassis: { ...state.engineChassis, pulleyBeltDrive } })
          }
        />
      )}
      {state.activeTool === 'cam-valve-shim' && (
        <CamValveShimPanel
          input={state.engineChassis.camValveShim}
          onChange={(camValveShim) =>
            setState({ ...state, engineChassis: { ...state.engineChassis, camValveShim } })
          }
        />
      )}
      {state.activeTool === 'bellhousing-adapter' && (
        <BellhousingAdapterPanel
          unit={unit}
          input={state.engineChassis.bellhousingAdapter}
          onChange={(bellhousingAdapter) =>
            setState({ ...state, engineChassis: { ...state.engineChassis, bellhousingAdapter } })
          }
        />
      )}
      {state.activeTool === 'coilover-shock-mount' && (
        <CoiloverShockMountPanel
          unit={unit}
          input={state.engineChassis.coiloverShockMount}
          onChange={(coiloverShockMount) =>
            setState({ ...state, engineChassis: { ...state.engineChassis, coiloverShockMount } })
          }
        />
      )}
      {state.activeTool === 'exhaust-helmholtz-silencer' && (
        <ExhaustHelmholtzPanel
          unit={unit}
          input={state.engineChassis.exhaustHelmholtz}
          onChange={(exhaustHelmholtz) =>
            setState({ ...state, engineChassis: { ...state.engineChassis, exhaustHelmholtz } })
          }
        />
      )}
      {state.activeTool === 'steering-column-ujoint' && (
        <SteeringColumnUJointPanel
          unit={unit}
          input={state.engineChassis.steeringColumnUJoint}
          onChange={(steeringColumnUJoint) =>
            setState({ ...state, engineChassis: { ...state.engineChassis, steeringColumnUJoint } })
          }
        />
      )}
      {state.activeTool === 'hinge-swing-clearance' && (
        <HingeSwingClearancePanel
          unit={unit}
          input={state.engineChassis.hingeSwingClearance}
          onChange={(hingeSwingClearance) =>
            setState({ ...state, engineChassis: { ...state.engineChassis, hingeSwingClearance } })
          }
        />
      )}
      {state.activeTool === 'shop-alignment-stringbox' && (
        <ShopAlignmentStringBoxPanel
          unit={unit}
          input={state.workshopPro.alignment}
          onChange={(alignment) =>
            setState({ ...state, workshopPro: { ...state.workshopPro, alignment } })
          }
        />
      )}
      {state.activeTool === 'turbo-forced-induction' && (
        <TurboForcedInductionPanel
          unit={unit}
          input={state.workshopPro.turbo}
          onChange={(turbo) =>
            setState({ ...state, workshopPro: { ...state.workshopPro, turbo } })
          }
        />
      )}
      {state.activeTool === 'iva-coatings-guide' && <IvaCoatingsGuidePanel />}
      {state.activeTool === 'escort-mk2-docs' && <EscortMk2ReferenceDocsPanel />}
      {state.activeTool === 'sierra-pinto-docs' && <SierraPintoReferenceDocsPanel />}
      </Suspense>
      </div>
    </div>
  );
};


