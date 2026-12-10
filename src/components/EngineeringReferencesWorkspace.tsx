import React, { useEffect, useState } from 'react';
import {
  Activity,
  BookOpen,
  Compass,
  Disc,
  FileSpreadsheet,
  Flag,
  Flame,
  Gauge,
  Layers,
  Maximize2,
  MoveHorizontal,
  Printer,
  RotateCcw,
  Ruler,
  Scale,
  ShieldCheck,
  Sliders,
  SlidersHorizontal,
  Wind,
  Wrench,
  Zap,
} from 'lucide-react';
import { UnitSystem } from '../types/engineering';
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
  exportExtendedRaceRallyShopCardHTML,
  exportExtendedRaceRallyTableCSV,
  exportRaceRallyShopCardHTML,
  exportRaceRallyTableCSV,
  exportRefShopCardHTML,
  exportRefTableCSV,
} from '../utils/engineeringRefExporters';
import {
  exportExtended2ShopCardHTML,
  exportExtended2TableCSV,
} from '../utils/engineeringRefExporters2';
import {
  LimitsFitsPanel,
  ThreadsThreeWirePanel,
} from './EngineeringRefPanelsA';
import {
  MillingTurningPanel,
  PcdTapersPanel,
} from './EngineeringRefPanelsB';
import {
  BrakeBiasPanel,
  GearboxRatiosPanel,
  RideArbCornersPanel,
  SteeringRoseJointsPanel,
} from './RaceRallyRefPanelsA';
import {
  AnFuelExhaustPanel,
  CgHeightPanel,
  FiaHarnessCagePanel,
  TubeStiffnessPanel,
} from './RaceRallyRefPanelsB';
import {
  AeroBalancePanel,
  ConeTransitionPanel,
  ShaftsSplinesPanel,
  WheelOffsetScrubPanel,
} from './RaceRallyRefPanelsC';
import {
  BrakeThermalPanel,
  CornerNotchesPanel,
  DamperDynoPanel,
  PieCutsMergesPanel,
  SurgeTanksPanel,
} from './RaceRallyRefPanelsD';
import { WilwoodBrakeBellsPanel } from './WilwoodBrakeBellsPanel';
import { FloatingBobbinsPanel } from './FloatingBobbinsPanel';
import { RadialCaliperAdapterPanel } from './RadialCaliperAdapterPanel';
import {
  SuggestedBrakeCombination,
  VehiclePlatformPreset,
} from '../utils/brakeCombinationsAdvisor';

interface EngineeringReferencesWorkspaceProps {
  unit: UnitSystem;
  onUnitChange: (unit: UnitSystem) => void;
}

type CombinedRefToolId =
  | EngineeringRefToolId
  | RaceRallyRefToolId
  | ExtendedRaceRallyToolId
  | Extended2ToolId;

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

const REF_STORAGE_KEY = 'formmet.engineeringRefs.v4';

interface CombinedRefWorkspaceState {
  activeTool: CombinedRefToolId;
  handbook: EngineeringRefState;
  raceRally: RaceRallyRefState;
  extended: ExtendedRaceRallyState;
  extended2: Extended2State;
}

function createDefaultCombinedState(): CombinedRefWorkspaceState {
  return {
    activeTool: 'limits-fits',
    handbook: createDefaultEngineeringRefState(),
    raceRally: createDefaultRaceRallyRefState(),
    extended: createDefaultExtendedRaceRallyState(),
    extended2: createDefaultExtended2State(),
  };
}

function loadSavedCombinedState(): CombinedRefWorkspaceState {
  const def = createDefaultCombinedState();
  try {
    const raw = window.localStorage.getItem(REF_STORAGE_KEY);
    if (!raw) return def;
    const parsed = JSON.parse(raw);
    return {
      activeTool: parsed.activeTool ?? def.activeTool,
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
];

const WILWOOD_BRAKE_CATALOG: CatalogCardItem[] = [
  {
    id: 'brake-bells-brackets',
    code: 'Ref 22 · Custom Brakes',
    title: 'Wilwood Disc Bells & Packaging',
    summary: 'Custom rotor bells (hats), Wilwood 8/12-bolt rings, hub PCDs, spoke/barrel clearance & caliper bracket DXF.',
    icon: <Disc className="w-4 h-4" />,
  },
  {
    id: 'floating-bobbins',
    code: 'Ref 23 · Floating Rotors',
    title: 'Floating Bobbin Drive & Float',
    summary: 'AP, Brembo & Wilwood bobbins, thermal radial expansion math (ΔR), anti-rattle spring clips & CNC slot DXF.',
    icon: <Zap className="w-4 h-4" />,
  },
  {
    id: 'radial-caliper-adapters',
    code: 'Ref 24 · Caliper Brackets',
    title: 'Radial Caliper Offset Adapters',
    summary: 'Axial knuckle to radial conversion & radial-to-radial upsize risers, plate thickness, bolt shear & CNC DXF.',
    icon: <Layers className="w-4 h-4" />,
  },
];

export const EngineeringReferencesWorkspace: React.FC<
  EngineeringReferencesWorkspaceProps
> = ({ unit, onUnitChange }) => {
  const [state, setState] = useState<CombinedRefWorkspaceState>(loadSavedCombinedState);

  useEffect(() => {
    try {
      window.localStorage.setItem(REF_STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [state]);

  const handleExportCSV = () => {
    if (isHandbookTool(state.activeTool)) {
      exportRefTableCSV({ ...state.handbook, activeTool: state.activeTool }, unit);
    } else if (isExtendedTool(state.activeTool)) {
      exportExtendedRaceRallyTableCSV(state.activeTool, state.extended, unit);
    } else if (isExtended2Tool(state.activeTool)) {
      exportExtended2TableCSV(state.activeTool, state.extended2, unit);
    } else {
      exportRaceRallyTableCSV(state.activeTool, state.raceRally, unit);
    }
  };

  const handlePrintCard = () => {
    if (isHandbookTool(state.activeTool)) {
      exportRefShopCardHTML({ ...state.handbook, activeTool: state.activeTool }, unit);
    } else if (isExtendedTool(state.activeTool)) {
      exportExtendedRaceRallyShopCardHTML(state.activeTool, state.extended, unit);
    } else if (isExtended2Tool(state.activeTool)) {
      exportExtended2ShopCardHTML(state.activeTool, state.extended2, unit);
    } else {
      exportRaceRallyShopCardHTML(state.activeTool, state.raceRally, unit);
    }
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

  const renderCard = (item: CatalogCardItem) => {
    const active = state.activeTool === item.id;
    return (
      <button
        key={item.id}
        type="button"
        onClick={() => setState({ ...state, activeTool: item.id })}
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
          <span className={active ? 'text-blue-600' : 'text-slate-400'}>{item.icon}</span>
        </div>
        <div className="text-xs sm:text-sm font-semibold text-slate-900">{item.title}</div>
        <p className="text-[11px] text-slate-600 mt-0.5 line-clamp-2">{item.summary}</p>
      </button>
    );
  };

  return (
    <div className="space-y-5">
      {/* Header & Categorized Reference Selector */}
      <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-md bg-blue-50 border border-blue-200 flex items-center justify-center text-blue-600 shrink-0">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-base sm:text-lg font-bold text-slate-900">
                Engineering References and Calculators
              </h1>
              <p className="text-xs text-slate-500">
                Machinery&apos;s Handbook standards (Refs 01–04), Motorsport Engineering (Refs 05–16) &amp; Advanced Fabrication, Thermal &amp; Wilwood Brakes (Refs 17–22).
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
            >
              <Printer className="w-3.5 h-3.5 text-slate-700" />
              Print Shop Card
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

        {/* Group 1: Machinery's Handbook */}
        <div className="space-y-1.5">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
            Machinery&apos;s Handbook Standards
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
            {HANDBOOK_CATALOG.map(renderCard)}
          </div>
        </div>

        {/* Group 2: Race & Rally Car Source Book */}
        <div className="space-y-1.5">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
            Race &amp; Rally Car Source Book — Motorsport Engineering
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
            {RACE_RALLY_CATALOG.map(renderCard)}
          </div>
        </div>

        {/* Group 3: Race & Rally Car Source Book — Fabrication, Drivetrain & Aerodynamics */}
        <div className="space-y-1.5">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
            Fabrication, Drivetrain &amp; Aerodynamics
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
            {MOTORSPORT_EXTENDED_CATALOG.map(renderCard)}
          </div>
        </div>

        {/* Group 4: Advanced Fabrication & Chassis Dynamics (Refs 17–21) */}
        <div className="space-y-1.5">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
            Advanced Fabrication &amp; Chassis Dynamics
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2">
            {MOTORSPORT_EXTENDED2_CATALOG.map(renderCard)}
          </div>
        </div>

        {/* Group 5: Custom Motorsport Brake Systems & Wilwood Components (Ref 22) */}
        <div className="space-y-1.5">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
            Custom Motorsport Brake Systems &amp; Wilwood Components
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
            {WILWOOD_BRAKE_CATALOG.map(renderCard)}
          </div>
        </div>
      </div>


      {/* Active Calculator Workspace */}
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
        <BrakeBiasPanel
          unit={unit}
          input={state.raceRally.brakes}
          onChange={(brakes) =>
            setState({ ...state, raceRally: { ...state.raceRally, brakes } })
          }
        />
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
    </div>
  );
};


