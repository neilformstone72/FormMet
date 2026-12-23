import {
  BroachPassStep,
  BroachWorkpieceAlloy,
  EnglishWheelActiveStation,
  EnglishWheelFrameType,
  EnglishWheelOptionId,
  HeatTreatSpec,
  JawFrameStandard,
  JawMaterialId,
  MachiningStepSpec,
  RingRollerDriveType,
  RingRollerProfileMode,
  SheetFolderAlloy,
  SheetFolderBraceType,
  SheetFolderStyle,
  ToolBillItem,
  ToolMakingInput,
  ToolMakingResult,
  ToolMakingToolId,
  TSlotClampStyle,
  TSlotTableStandard,
  TSlotWorkpieceAlloy,
  TSlotWorkpieceShape,
  TubeNotcherBearingType,
  TubeNotcherClampStyle,
  UnitSystem,
} from '../types/engineering';
import {
  CARTRIDGE_C_FRAME_TOOL_DEF,
  calculateExtendedToolMaking,
  convertExtendedParamsUnits,
  EXTENDED_TOOL_CATALOG,
  getDefaultExtendedParams,
  isExtendedToolId,
} from './toolMakingExtendedMath';
import {
  calculateEmergencySpanner,
  createDefaultEmergencySpannerInput,
} from './emergencySpannerMath';
import {
  calculateCornerTackJig,
  calculateOutriggerStand,
  createDefaultCornerTackJigInput,
  createDefaultOutriggerStandInput,
} from './everydayBenchJigsMath';
import {
  calculateFloorToolPost,
  createDefaultFloorToolPostInput,
} from './floorToolPostMath';
import {
  calculateCncPlasmaTable,
  createDefaultCncPlasmaTableInput,
} from './cncPlasmaTableMath';

export interface ToolCatalogEntry {
  id: ToolMakingToolId;
  name: string;
  shortName: string;
  category: string;
  summary: string;
  status: 'active';
}

const LEGACY_TOOL_MAP: Record<string, ToolCatalogEntry> = {
  'shrinker-stretcher-jaws': {
    id: 'shrinker-stretcher-jaws',
    name: 'Shrinker & Stretcher Jaws',
    shortName: 'Shrink / Stretch Jaws',
    category: 'Edge Gathering & Expanding',
    summary:
      'Split-wedge cartridge jaws with angled housings, return springs, and heat-treated working faces.',
    status: 'active',
  },
  'joggling-dies': {
    id: 'joggling-dies',
    name: 'Joggling Dies (Step Lap Offset)',
    shortName: 'Joggling Dies',
    category: 'Flush Lap Flange Step',
    summary:
      'Drop-in upper & lower stepped offset dies for the same frame cartridge to joggle straight or curved flanges.',
    status: 'active',
  },
  'bead-forming-dies': {
    id: 'bead-forming-dies',
    name: 'Bead Forming Dies (Swage / Rib)',
    shortName: 'Bead Forming Dies',
    category: 'Panel Stiffening & Flutes',
    summary:
      'Drop-in male punch & female channel swaging dies with alignment guide pins for the same frame cartridge.',
    status: 'active',
  },
  'broaching-guide': {
    id: 'broaching-guide',
    name: 'Broaching & Shim Pass Guide',
    shortName: 'Broaching Guide',
    category: 'Square, Hex & Keyway Holes',
    summary:
      'Square & hex hole pilot drill sizing, corner diagonal checks, keyway sagitta caliper targets, and shim pass schedules.',
    status: 'active',
  },
  't-slot-clamps': {
    id: 't-slot-clamps',
    name: 'T-Slot Clamps & Toe Dogs',
    shortName: 'T-Slot Clamps',
    category: 'Awkward-Work Mill Holding',
    summary:
      'Low-profile swivel toe dogs, eccentric hex-cam edge clamps, articulating V-jaw straps & matched T-nuts for odd shapes.',
    status: 'active',
  },
  'sheet-metal-folder': {
    id: 'sheet-metal-folder',
    name: 'Sheet Metal Folder (Box & Pan)',
    shortName: 'Sheet Folder',
    category: 'Shop Bending & Pan Brake',
    summary:
      'DIY welded angle-iron & truss-stiffened box/pan brake with modular clamping fingers, hinge offset & deflection check.',
    status: 'active',
  },
  'ring-roller': {
    id: 'ring-roller',
    name: '3-Roll Ring & Tube Roller',
    shortName: 'Ring Roller',
    category: 'Pyramid Roll Bender',
    summary:
      'Open-source 3-roll pyramid ring bender with chain-coupled lower drive rolls, Acme pinch screw & cheek plate BOM.',
    status: 'active',
  },
  'english-wheel': {
    id: 'english-wheel',
    name: 'English Wheel Planishing Frame',
    shortName: 'English Wheel',
    category: 'Compound Panel Shaping',
    summary:
      'Heavy-wall RHS C-frame with gussets, 150–200 mm upper wheel, lower anvil radius set & frame deflection audit.',
    status: 'active',
  },
  'tube-notcher': {
    id: 'tube-notcher',
    name: 'Hole-Saw Tube & Pipe Notcher',
    shortName: 'Tube Notcher',
    category: '0°–90° Compound Coping Jig',
    summary:
      'Adjustable 0°–90° swivel coper with optional 0°–90° compound pipe tilt cradle, sealed 4140 spindle & RPM guide.',
    status: 'active',
  },
  'emergency-spanner-maker': {
    id: 'emergency-spanner-maker',
    name: 'Emergency Spanner Maker (0.1 mm Plate Template)',
    shortName: 'Emergency Spanner',
    category: 'Scalable Flat-Plate Wrench',
    summary:
      'Scalable 0.1 mm increment flat-plate spanner & 6-pt ring template generator (ISO 691 jaws, relief drills, torque audit, 1:1 HTML/DXF; wood/cardboard not recommended).',
    status: 'active',
  },
  'everyday-bench-jigs': {
    id: 'everyday-bench-jigs',
    name: 'Everyday Bench Jigs & Vice Fixtures',
    shortName: 'Everyday Bench Jigs',
    category: 'Daily Welding, Sawing & Vice Jigs',
    summary:
      '90°/45° RHS corner tack jig (1:1 HTML & DXF), hacksaw/grinder square-cut saddle with half-kerf stop, folded soft jaws & copper weld backer, plus bench-height roller outrigger stand.',
    status: 'active',
  },
  'floor-tool-post': {
    id: 'floor-tool-post',
    name: 'Quick-Change Floor Tool Post',
    shortName: 'Floor Tool Post',
    category: 'Concrete-Anchored Pedestal & Swap Plates',
    summary:
      'Floor-bolted heavy steel pedestal with individual quick-change plates for bench vice, metal shear, roller, and rotary bender (bending, torsion, anchor tension & 1:1 DXF plates).',
    status: 'active',
  },
  'drop-on-cnc-plasma': {
    id: 'drop-on-cnc-plasma',
    name: 'Drop-On 600×600 CNC Plasma Table',
    shortName: 'Drop-On CNC Plasma',
    category: 'Welding-Table Lift-Off CNC Plasma & Water Tray',
    summary:
      'Space-saving two-piece lift-off water tray & pinned gantry sized for System-16 welding tables and UK non-HF blowback machines (GYS Cutter 45 CT / R-Tech P50CNC) with 1:1 DXF/HTML mounts.',
    status: 'active',
  },
};

const EXTENDED_TOOL_MAP: Record<string, ToolCatalogEntry> = Object.fromEntries(
  EXTENDED_TOOL_CATALOG.map((t) => [t.id, t])
);

const PINNED_LAST_TOOL_ID: ToolMakingToolId = 'cardboard-cad-template';

const ORDERED_TOOL_IDS: ToolMakingToolId[] = [
  // 1. Cartridge C-Frame & Drop-In Die Sets (Tools 01–04)
  'cartridge-c-frame',
  'shrinker-stretcher-jaws',
  'joggling-dies',
  'bead-forming-dies',

  // 2. Metal Bending & Rolling (Tools 05–10)
  'sheet-metal-folder',
  'press-brake-kit',
  'slip-roll',
  'ring-roller',
  'universal-compact-bender',
  'rotary-draw-bender',

  // 3. Panel Shaping, Swaging & Forming Presses (Tools 11–18)
  'bead-roller-frame',
  'english-wheel',
  'planishing-hammer',
  'louvre-press-frame',
  'dimple-die-set',
  'tube-beader',
  'sheet-punch-crimper',
  'matched-bending-seamers',
  'panel-slappers-dollies',
  'cleco-edge-pliers',
  'fluting-shrinking-pliers',
  'tube-saddle-protractor',

  // 4. Cutting, Sawing, Coping & Stock Removal (Tools 16–19)
  'power-hacksaw',
  'bench-lever-shear',
  'tube-notcher',
  'belt-grinder-2x72',

  // 5. Shop Presses, Benchtop Machines, Mill & Lathe Tooling (Tools 20–25)
  'h-frame-press',
  'mini-lathe',
  'mini-mill',
  'benchtop-vertical-mill',
  'fixed-bridge-cnc-mill',
  't-slot-clamps',
  'broaching-guide',
  'lathe-ball-turner',

  // 6. Welding Tables, Chassis Jigs & Automotive Stands (Tools 27–33)
  'fixture-welding-table',
  'chassis-datum-table',
  'weld-positioner',
  'vehicle-rotisserie',
  'axle-narrowing-jig',
  'engine-run-stand',
  'connector-pin-tool',
  'emergency-spanner-maker',
  'everyday-bench-jigs',
  'floor-tool-post',
  'drop-on-cnc-plasma',

  // Always keep the CAD joke last on the list
  PINNED_LAST_TOOL_ID,
];

export const TOOL_MAKING_CATALOG: ToolCatalogEntry[] = [
  ...ORDERED_TOOL_IDS.filter((id) => id !== PINNED_LAST_TOOL_ID),
  PINNED_LAST_TOOL_ID,
]
  .map((id) => {
    if (id === CARTRIDGE_C_FRAME_TOOL_DEF.id) return CARTRIDGE_C_FRAME_TOOL_DEF;
    return LEGACY_TOOL_MAP[id] ?? EXTENDED_TOOL_MAP[id];
  })
  .filter((entry): entry is ToolCatalogEntry => Boolean(entry));

export interface EnglishWheelOptionDef {
  id: EnglishWheelOptionId;
  group: 'frame' | 'edge' | 'bead' | 'shaping';
  label: string;
  shortLabel: string;
  description: string;
  massKg: number;
  wheelCountDelta: number;
  previewStation?: EnglishWheelActiveStation;
}

export const ENGLISH_WHEEL_OPTIONS_CATALOG: EnglishWheelOptionDef[] = [
  {
    id: 'rotatable-yokes-90',
    group: 'frame',
    label: '90°-Rotatable Upper & Lower Yokes',
    shortLabel: '90° Index Yokes',
    description: 'Index-pinned 90° turrets on upper fork & lower slider to wheel long sills/flanges sideways.',
    massKg: 2.4,
    wheelCountDelta: 0,
  },
  {
    id: 'removable-crank-fence',
    group: 'frame',
    label: 'Removable Upper Crank, Keyed Axle & Depth Fence',
    shortLabel: 'Crank + Depth Fence',
    description: 'Keyed upper spindle stub with bolt-on hand crank + adjustable lower edge guide for positive feed.',
    massKg: 2.1,
    wheelCountDelta: 0,
  },
  {
    id: 'urethane-soft-anvil',
    group: 'edge',
    label: 'Urethane Soft Lower Anvil (85A–90A)',
    shortLabel: 'Urethane Anvil',
    description: 'Cast polyurethane-tyred lower wheel for low-crown alu curves & zero track marks.',
    massKg: 0.9,
    wheelCountDelta: 1,
    previewStation: 'urethane-soft',
  },
  {
    id: 'tipping-flange-set',
    group: 'edge',
    label: 'Edge Tipping & Curved Flange Set',
    shortLabel: 'Tipping Set',
    description: 'Narrow stepped upper tipping wheel + 90° urethane anvil for curved arch & boot return flanges.',
    massKg: 2.6,
    wheelCountDelta: 2,
    previewStation: 'tipping-flange',
  },
  {
    id: 'step-joggle-dies',
    group: 'edge',
    label: 'Step / Joggle Offset Rollers (1.2 mm Lap)',
    shortLabel: 'Step Joggle Dies',
    description: 'Matched stepped upper & lower dies for flush lap-weld patch panels & quarter seams.',
    massKg: 2.8,
    wheelCountDelta: 2,
    previewStation: 'step-joggle',
  },
  {
    id: 'hemming-rollers',
    group: 'edge',
    label: '45° Pre-Hem & Edge-Folding Rollers',
    shortLabel: 'Hemming Rollers',
    description: '45° bevelled pre-hem upper wheel + flat closing anvil for door-skin & bonnet hems.',
    massKg: 2.2,
    wheelCountDelta: 2,
  },
  {
    id: 'bead-swage-dies',
    group: 'bead',
    label: 'Keyed Bead & Swage Roller Set (6 / 10 / 12 mm)',
    shortLabel: 'Bead / Swage Dies',
    description: '3× matched male/female round & ogee bead rollers turning the wheel into a deep-throat swager.',
    massKg: 4.2,
    wheelCountDelta: 6,
    previewStation: 'bead-swage',
  },
  {
    id: 'bodyline-creaser',
    group: 'bead',
    label: 'Body-Line / Feature-Line Creasing Anvil',
    shortLabel: 'Body-Line Creaser',
    description: 'Tight R12 / soft-V lower creasing anvil paired with urethane upper band for crisp wing peaks.',
    massKg: 1.8,
    wheelCountDelta: 2,
  },
  {
    id: 'narrow-reverse-set',
    group: 'shaping',
    label: 'Narrow High-Crown & Reverse-Curve Set',
    shortLabel: 'Narrow Reverse Set',
    description: '20 mm narrow upper wheel + 2× 25 mm tight-radius anvils (R25 & R40) for tight corners & tanks.',
    massKg: 2.9,
    wheelCountDelta: 3,
    previewStation: 'narrow-reverse',
  },
  {
    id: 'flat-planish-anvil',
    group: 'shaping',
    label: 'Flat-Center / Soft-Edge Planishing Anvil',
    shortLabel: 'Soft-Edge Planisher',
    description: '18 mm flat center band with generous blended shoulders to erase weld & hammer marks track-free.',
    massKg: 1.1,
    wheelCountDelta: 1,
  },
  {
    id: 'tucking-gather-wheel',
    group: 'shaping',
    label: 'Light Edge-Gathering / Tucking Roller',
    shortLabel: 'Tucking Roller',
    description: 'Stepped edge-gathering lower roller to put controlled light tucks along curved wheel-arch lips.',
    massKg: 1.3,
    wheelCountDelta: 1,
  },
];

export const ENGLISH_WHEEL_BODYWORK_OPTIONS: EnglishWheelOptionId[] = [
  'rotatable-yokes-90',
  'removable-crank-fence',
  'urethane-soft-anvil',
  'tipping-flange-set',
  'step-joggle-dies',
  'flat-planish-anvil',
];

export const ENGLISH_WHEEL_ALL_OPTIONS: EnglishWheelOptionId[] =
  ENGLISH_WHEEL_OPTIONS_CATALOG.map((o) => o.id);

export interface TSlotTableSpec {
  id: TSlotTableStandard;
  label: string;
  throatAMm: number;
  pocketBMm: number;
  landCMm: number;
  depthHMm: number;
  studDiaMm: number;
  threadLabel: string;
  defaultTorqueNm: number;
}

export const TSLOT_TABLE_STANDARDS: Record<TSlotTableStandard, TSlotTableSpec> = {
  'din650-10mm': {
    id: 'din650-10mm',
    label: '10 mm DIN 650 (Mini-Mill / M8)',
    throatAMm: 10.0,
    pocketBMm: 16.0,
    landCMm: 7.0,
    depthHMm: 16.0,
    studDiaMm: 8.0,
    threadLabel: 'M8 × 1.25',
    defaultTorqueNm: 24,
  },
  'din650-12mm-bport': {
    id: 'din650-12mm-bport',
    label: '5/8" / 12.7 mm Bridgeport (1/2"-13)',
    throatAMm: 12.7,
    pocketBMm: 20.6,
    landCMm: 8.5,
    depthHMm: 19.5,
    studDiaMm: 12.7,
    threadLabel: '1/2"-13 UNC (or M10)',
    defaultTorqueNm: 62,
  },
  'din650-14mm': {
    id: 'din650-14mm',
    label: '14 mm DIN 650 (Bridgeport / M12)',
    throatAMm: 14.0,
    pocketBMm: 23.0,
    landCMm: 9.0,
    depthHMm: 23.0,
    studDiaMm: 12.0,
    threadLabel: 'M12 × 1.75',
    defaultTorqueNm: 68,
  },
  'din650-16mm': {
    id: 'din650-16mm',
    label: '16 mm DIN 650 (Medium VMC / M14)',
    throatAMm: 16.0,
    pocketBMm: 26.0,
    landCMm: 11.0,
    depthHMm: 26.0,
    studDiaMm: 14.0,
    threadLabel: 'M14 × 2.0',
    defaultTorqueNm: 105,
  },
  'din650-18mm': {
    id: 'din650-18mm',
    label: '18 mm DIN 650 (Heavy Knee Mill / M16)',
    throatAMm: 18.0,
    pocketBMm: 30.0,
    landCMm: 12.0,
    depthHMm: 28.0,
    studDiaMm: 16.0,
    threadLabel: 'M16 × 2.0',
    defaultTorqueNm: 155,
  },
  'custom-tslot': {
    id: 'custom-tslot',
    label: 'Custom Table T-Slot Dimensions',
    throatAMm: 14.0,
    pocketBMm: 23.0,
    landCMm: 9.0,
    depthHMm: 23.0,
    studDiaMm: 12.0,
    threadLabel: 'M12 × 1.75',
    defaultTorqueNm: 65,
  },
};

export const TSLOT_WORKPIECE_SPECS: Record<
  TSlotWorkpieceAlloy,
  { label: string; frictionCoeff: number; marRiskNote: string }
> = {
  'mild-steel': {
    label: 'Mild Steel / Weldments',
    frictionCoeff: 0.24,
    marRiskNote: 'Serrated O1 jaw bites firmly; clean mill scale before clamping.',
  },
  'chromoly-4140': {
    label: '4130 / 4140 Tube & Forgings',
    frictionCoeff: 0.23,
    marRiskNote: 'Use articulating 120° V-jaw or bronze shim on thin-wall 4130 tubing to prevent ovaling.',
  },
  'aluminum-6061': {
    label: '6061-T6 / Cast Aluminum',
    frictionCoeff: 0.27,
    marRiskNote: 'High friction bite, but sharp steel teeth mark soft aluminum — use brass jaw pad on finished faces.',
  },
  'cast-iron': {
    label: 'Grey / Ductile Cast Iron',
    frictionCoeff: 0.22,
    marRiskNote: 'Draft-angled castings require swivel toe or spherical washer so clamp never point-loads an edge.',
  },
  'stainless-304': {
    label: '304 / 316 Stainless Steel',
    frictionCoeff: 0.19,
    marRiskNote: 'Lower surface friction — tighten to full rated torque and seat against a fixed T-slot stop dog.',
  },
};

export function getTSlotStandardPresetDims(
  std: TSlotTableStandard,
  unit: UnitSystem
): Pick<
  ToolMakingInput,
  | 'tslotWidthA'
  | 'tslotPocketWidthB'
  | 'tslotLandHeightC'
  | 'tslotTotalDepthH'
  | 'tslotStudDia'
  | 'tslotTorqueNm'
> {
  const spec = TSLOT_TABLE_STANDARDS[std] ?? TSLOT_TABLE_STANDARDS['din650-14mm'];
  const s = unit === 'in' ? 1 / 25.4 : 1;
  const r = (mm: number, dec = unit === 'in' ? 3 : 2) => Number((mm * s).toFixed(dec));
  return {
    tslotWidthA: r(spec.throatAMm),
    tslotPocketWidthB: r(spec.pocketBMm),
    tslotLandHeightC: r(spec.landCMm),
    tslotTotalDepthH: r(spec.depthHMm),
    tslotStudDia: r(spec.studDiaMm),
    tslotTorqueNm: spec.defaultTorqueNm,
  };
}

export const BROACH_WORKPIECE_SPECS: Record<
  BroachWorkpieceAlloy,
  { label: string; shearMPa: number; speedNote: string }
> = {
  'mild-steel': {
    label: 'Mild / 1018 / EN3 Steel',
    shearMPa: 310,
    speedNote: 'Heavy sulfurized cutting oil; inspect chips every pass.',
  },
  'chromoly-4140': {
    label: '4140 / 4130 Annealed Chromoly',
    shearMPa: 430,
    speedNote: 'EP sulfur cutting oil; check press tonnage & keep stroke plumb.',
  },
  'stainless-304': {
    label: '304 Stainless Steel',
    shearMPa: 460,
    speedNote: 'Work-hardens fast — use slow steady ram feed and flood EP lube.',
  },
  'aluminum-6061': {
    label: '6061-T6 / 7075 Aluminum',
    shearMPa: 205,
    speedNote: 'WD-40 or kerosene lube prevents galling on broach lands.',
  },
  'brass-c360': {
    label: 'C360 Brass / SAE 660 Bronze',
    shearMPa: 220,
    speedNote: 'Dry or light oil; minimal chip load springback.',
  },
};

const FRACTIONAL_DRILLS_64TH: Array<{ label: string; mm: number }> = (() => {
  const list: Array<{ label: string; mm: number }> = [];
  for (let n = 4; n <= 96; n++) {
    const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));
    const g = gcd(n, 64);
    const num = n / g;
    const den = 64 / g;
    const whole = Math.floor(num / den);
    const rem = num % den;
    const frac = rem === 0 ? `${whole}"` : whole > 0 ? `${whole}-${rem}/${den}"` : `${rem}/${den}"`;
    list.push({ label: frac, mm: (n / 64) * 25.4 });
  }
  return list;
})();

function findNearestMetricDrill(targetMm: number): string {
  // Standard 0.1 mm increments up to 13 mm, 0.25/0.5 mm above
  const snapped =
    targetMm <= 13
      ? Math.round(targetMm * 10) / 10
      : Math.round(targetMm * 4) / 4;
  return `${snapped.toFixed(targetMm <= 13 ? 1 : 2)} mm`;
}

function findNearestFractionalDrill(targetMm: number): string {
  let best = FRACTIONAL_DRILLS_64TH[0];
  let bestDiff = Infinity;
  for (const d of FRACTIONAL_DRILLS_64TH) {
    const diff = Math.abs(d.mm - targetMm);
    if (diff < bestDiff) {
      bestDiff = diff;
      best = d;
    }
  }
  return `${best.label} (${best.mm.toFixed(2)} mm)`;
}

export function getRecommendedDinKeywayForBore(
  boreMm: number
): { widthMm: number; depthMm: number; broachSeries: string } {
  if (boreMm <= 8) return { widthMm: 2, depthMm: 1.0, broachSeries: 'Series A (2 mm)' };
  if (boreMm <= 10) return { widthMm: 3, depthMm: 1.4, broachSeries: 'Series A (3 mm)' };
  if (boreMm <= 12) return { widthMm: 4, depthMm: 1.8, broachSeries: 'Series B (4 mm)' };
  if (boreMm <= 17) return { widthMm: 5, depthMm: 2.3, broachSeries: 'Series B (5 mm)' };
  if (boreMm <= 22) return { widthMm: 6, depthMm: 2.8, broachSeries: 'Series C (6 mm)' };
  if (boreMm <= 30) return { widthMm: 8, depthMm: 3.3, broachSeries: 'Series C (8 mm)' };
  if (boreMm <= 38) return { widthMm: 10, depthMm: 3.3, broachSeries: 'Series D (10 mm)' };
  if (boreMm <= 44) return { widthMm: 12, depthMm: 3.3, broachSeries: 'Series D (12 mm)' };
  return { widthMm: 14, depthMm: 3.8, broachSeries: 'Series D/E (14 mm)' };
}

interface JawMaterialInfo {
  id: JawMaterialId;
  label: string;
  shortLabel: string;
  densityKgM3: number;
  machinabilityNote: string;
  heatTreat: HeatTreatSpec;
}

export const JAW_MATERIAL_SPECS: Record<JawMaterialId, JawMaterialInfo> = {
  'o1-tool-steel': {
    id: 'o1-tool-steel',
    label: 'O1 Oil-Hardening Tool Steel',
    shortLabel: 'O1 Tool Steel',
    densityKgM3: 7850,
    machinabilityNote: 'Free-machining annealed (~212 HB); easy home-shop oil hardening.',
    heatTreat: {
      alloyName: 'AISI O1 (1.2510)',
      targetHrc: '58–60 HRC',
      preheatC: '650°C (soak 15 min)',
      austenitizeC: '790–815°C (soak 15 min per 25 mm)',
      quenchMedium: 'Warm agitated oil (50–65°C) until hand-warm',
      temperSchedule: 'Double temper 205°C × 1 hr each, air cool between cycles',
      distortionNote:
        'Leave +0.15 mm grind/lap stock on precision faces; cut teeth/radii prior to hardening.',
    },
  },
  'd2-tool-steel': {
    id: 'd2-tool-steel',
    label: 'D2 High-Wear Air-Hardening Tool Steel',
    shortLabel: 'D2 Tool Steel',
    densityKgM3: 7700,
    machinabilityNote: 'High carbide abrasion resistance; requires carbide tooling & foil heat-treat.',
    heatTreat: {
      alloyName: 'AISI D2 (1.2379)',
      targetHrc: '60–62 HRC',
      preheatC: '650°C → 815°C step preheat',
      austenitizeC: '1010–1025°C in stainless foil packet with paper getter',
      quenchMedium: 'Still air or aluminum quench plates to ≤ 50°C',
      temperSchedule: 'Double temper 220°C × 2 hr each (for maximum wear life)',
      distortionNote:
        'Ultra-low dimensional movement (< 0.03 mm); ideal for serrated jaws & step dies.',
    },
  },
  'chromoly-4140': {
    id: 'chromoly-4140',
    label: '4140 Chromoly (Pre-Hard / Q&T)',
    shortLabel: '4140 Alloy',
    densityKgM3: 7850,
    machinabilityNote: 'Tough shock-resistant body; can be used pre-hard (30 HRC) for aluminum.',
    heatTreat: {
      alloyName: 'AISI 4140 (1.7225)',
      targetHrc: '46–50 HRC (or 28–32 HRC pre-hard)',
      preheatC: '540°C optional stress relief',
      austenitizeC: '845°C (soak 20 min)',
      quenchMedium: 'Warm oil quench to 50°C',
      temperSchedule: 'Single or double temper 340–370°C × 1.5 hr',
      distortionNote:
        'Tougher than O1/D2 against shock chipping; preferred for housing forks, clevises & bead dies.',
    },
  },
  'bronze-sae660': {
    id: 'bronze-sae660',
    label: 'SAE 660 Bearing Bronze (Non-Marring)',
    shortLabel: 'SAE 660 Bronze',
    densityKgM3: 8930,
    machinabilityNote: 'Self-lubricating sliding wedge or aluminum forming die; zero steel galling.',
    heatTreat: {
      alloyName: 'SAE 660 / C93200 Leaded Tin Bronze',
      targetHrc: '65 HRB (As-Cast)',
      preheatC: 'None required',
      austenitizeC: 'Do NOT heat treat (use as machined)',
      quenchMedium: 'N/A',
      temperSchedule: 'None — stress-free as supplied',
      distortionNote:
        'Machines to finished size in one setup; ideal non-marring bead & aluminum forming face.',
    },
  },
};

export function getJawFramePresetDims(
  standard: JawFrameStandard,
  unit: UnitSystem
): Pick<
  ToolMakingInput,
  | 'cartridgeWidth'
  | 'cartridgeDepth'
  | 'cartridgeHeight'
  | 'jawBiteWidth'
  | 'jawBiteDepth'
  | 'wedgeRampAngleDeg'
  | 'verticalStroke'
  | 'targetSheetThickness'
  | 'partingGap'
  | 'serrationPitch'
  | 'serrationDepth'
  | 'drivePinDia'
  | 'springPocketDia'
  | 'joggleOffsetDepth'
  | 'joggleRampLength'
  | 'joggleLapWidth'
  | 'joggleEdgeRadius'
  | 'beadWidth'
  | 'beadDepth'
  | 'beadCornerRadius'
  | 'beadLeadCrownRadius'
> {
  const s = unit === 'in' ? 1 / 25.4 : 1;
  const r = (mm: number, dec = unit === 'in' ? 3 : 2) => Number((mm * s).toFixed(dec));

  if (standard === 'heavy-cast-48') {
    return {
      cartridgeWidth: r(48.0, unit === 'in' ? 3 : 1),
      cartridgeDepth: r(28.0, unit === 'in' ? 3 : 1),
      cartridgeHeight: r(58.0, unit === 'in' ? 3 : 1),
      jawBiteWidth: r(26.0, unit === 'in' ? 3 : 1),
      jawBiteDepth: r(25.0, unit === 'in' ? 3 : 1),
      wedgeRampAngleDeg: 26,
      verticalStroke: r(3.2, unit === 'in' ? 3 : 2),
      targetSheetThickness: r(1.5, unit === 'in' ? 3 : 2),
      partingGap: r(0.8, unit === 'in' ? 3 : 2),
      serrationPitch: r(1.4, unit === 'in' ? 3 : 2),
      serrationDepth: r(0.45, unit === 'in' ? 3 : 2),
      drivePinDia: r(12.7, unit === 'in' ? 3 : 2),
      springPocketDia: r(8.5, unit === 'in' ? 3 : 2),
      joggleOffsetDepth: r(1.5, unit === 'in' ? 3 : 2),
      joggleRampLength: r(6.0, unit === 'in' ? 3 : 1),
      joggleLapWidth: r(18.0, unit === 'in' ? 3 : 1),
      joggleEdgeRadius: r(1.8, unit === 'in' ? 3 : 2),
      beadWidth: r(10.0, unit === 'in' ? 3 : 1),
      beadDepth: r(3.5, unit === 'in' ? 3 : 2),
      beadCornerRadius: r(2.0, unit === 'in' ? 3 : 2),
      beadLeadCrownRadius: r(2.5, unit === 'in' ? 3 : 2),
    };
  }

  if (standard === 'custom-cartridge') {
    return {
      cartridgeWidth: r(42.0, unit === 'in' ? 3 : 1),
      cartridgeDepth: r(25.0, unit === 'in' ? 3 : 1),
      cartridgeHeight: r(50.0, unit === 'in' ? 3 : 1),
      jawBiteWidth: r(22.0, unit === 'in' ? 3 : 1),
      jawBiteDepth: r(22.0, unit === 'in' ? 3 : 1),
      wedgeRampAngleDeg: 28,
      verticalStroke: r(2.8, unit === 'in' ? 3 : 2),
      targetSheetThickness: r(1.2, unit === 'in' ? 3 : 2),
      partingGap: r(0.7, unit === 'in' ? 3 : 2),
      serrationPitch: r(1.25, unit === 'in' ? 3 : 2),
      serrationDepth: r(0.4, unit === 'in' ? 3 : 2),
      drivePinDia: r(10.0, unit === 'in' ? 3 : 2),
      springPocketDia: r(7.0, unit === 'in' ? 3 : 2),
      joggleOffsetDepth: r(1.2, unit === 'in' ? 3 : 2),
      joggleRampLength: r(5.0, unit === 'in' ? 3 : 1),
      joggleLapWidth: r(15.0, unit === 'in' ? 3 : 1),
      joggleEdgeRadius: r(1.5, unit === 'in' ? 3 : 2),
      beadWidth: r(8.5, unit === 'in' ? 3 : 1),
      beadDepth: r(3.0, unit === 'in' ? 3 : 2),
      beadCornerRadius: r(1.6, unit === 'in' ? 3 : 2),
      beadLeadCrownRadius: r(2.0, unit === 'in' ? 3 : 2),
    };
  }

  // lancaster-standard (Lancaster / Eastwood / Woodward 18ga pattern)
  return {
    cartridgeWidth: r(38.0, unit === 'in' ? 3 : 1),
    cartridgeDepth: r(22.2, unit === 'in' ? 3 : 1),
    cartridgeHeight: r(46.0, unit === 'in' ? 3 : 1),
    jawBiteWidth: r(19.5, unit === 'in' ? 3 : 1),
    jawBiteDepth: r(20.0, unit === 'in' ? 3 : 1),
    wedgeRampAngleDeg: 28,
    verticalStroke: r(2.5, unit === 'in' ? 3 : 2),
    targetSheetThickness: r(1.2, unit === 'in' ? 3 : 2),
    partingGap: r(0.6, unit === 'in' ? 3 : 2),
    serrationPitch: r(1.2, unit === 'in' ? 3 : 2),
    serrationDepth: r(0.38, unit === 'in' ? 3 : 2),
    drivePinDia: r(9.52, unit === 'in' ? 3 : 2),
    springPocketDia: r(6.5, unit === 'in' ? 3 : 2),
    joggleOffsetDepth: r(1.2, unit === 'in' ? 3 : 2),
    joggleRampLength: r(4.5, unit === 'in' ? 3 : 1),
    joggleLapWidth: r(14.0, unit === 'in' ? 3 : 1),
    joggleEdgeRadius: r(1.5, unit === 'in' ? 3 : 2),
    beadWidth: r(8.0, unit === 'in' ? 3 : 1),
    beadDepth: r(2.6, unit === 'in' ? 3 : 2),
    beadCornerRadius: r(1.5, unit === 'in' ? 3 : 2),
    beadLeadCrownRadius: r(2.0, unit === 'in' ? 3 : 2),
  };
}

export function createDefaultToolMakingInput(unit: UnitSystem): ToolMakingInput {
  const s = unit === 'in' ? 1 / 25.4 : 1;
  const r = (mm: number, dec = unit === 'in' ? 3 : 2) => Number((mm * s).toFixed(dec));
  return {
    toolId: 'cartridge-c-frame',
    extParams: getDefaultExtendedParams('cartridge-c-frame', unit),
    jawAction: 'shrink',
    frameStandard: 'lancaster-standard',
    faceStyle: 'serrated-steel',
    materialId: 'o1-tool-steel',
    housingMaterialId: 'chromoly-4140',
    joggleStyle: 'straight-lap',
    beadProfileType: 'round-rib',
    ...getJawFramePresetDims('lancaster-standard', unit),
    broachType: 'square-hole',
    broachFlatSize: r(12.7, unit === 'in' ? 3 : 2), // 1/2" / 12.7mm square
    squarePilotMode: 'commercial-relieved',
    broachPilotOverride: 0,
    broachBoreDia: r(25.4, unit === 'in' ? 3 : 1),
    broachKeyWidth: r(6.0, unit === 'in' ? 3 : 1),
    broachKeyDepth: r(2.8, unit === 'in' ? 3 : 2),
    broachBossLength: r(25.0, unit === 'in' ? 3 : 1),
    broachHubOD: r(42.0, unit === 'in' ? 3 : 1),
    broachShimThickness: r(1.0, unit === 'in' ? 3 : 2),
    broachToothPitch: r(6.5, unit === 'in' ? 3 : 1),
    broachRisePerTooth: r(0.05, unit === 'in' ? 4 : 3),
    broachWorkAlloy: 'mild-steel',
    tslotClampStyle: 'swivel-toe-dog',
    tslotTableStandard: 'din650-14mm',
    ...getTSlotStandardPresetDims('din650-14mm', unit),
    tslotReachArmA: r(24.0, unit === 'in' ? 3 : 1),
    tslotHeelArmB: r(38.0, unit === 'in' ? 3 : 1),
    tslotBodyLength: r(82.0, unit === 'in' ? 3 : 1),
    tslotBodyWidth: r(28.0, unit === 'in' ? 3 : 1),
    tslotWorkpieceHeight: r(24.0, unit === 'in' ? 3 : 1),
    tslotWorkpieceShape: 'tapered-wedge-casting',
    tslotWorkpieceAlloy: 'mild-steel',
    // Sheet Metal Folder defaults (610mm / 24" 16ga Benchtop Box & Pan Brake)
    folderStyle: 'box-and-pan',
    folderBendWidth: r(610.0, unit === 'in' ? 2 : 0),
    folderMaxThickness: r(1.6, unit === 'in' ? 3 : 2),
    folderMaterialAlloy: 'mild-steel',
    folderBeamAngleSize: r(65.0, unit === 'in' ? 3 : 1),
    folderTrussDepth: r(65.0, unit === 'in' ? 3 : 1),
    folderHingePinDia: r(16.0, unit === 'in' ? 3 : 1),
    folderHandleLength: r(500.0, unit === 'in' ? 2 : 0),
    folderMinFingerWidth: r(40.0, unit === 'in' ? 2 : 0),
    folderBraceType: 'angle-iron-truss',
    folderBraceAngleSize: r(40.0, unit === 'in' ? 3 : 1),
    // Ring Roller defaults (3-Roll Pyramid Benchtop Bender)
    rollerProfileMode: 'flat-bar-rod',
    rollerShaftDia: r(25.0, unit === 'in' ? 3 : 1),
    rollerLowerSpan: r(200.0, unit === 'in' ? 2 : 0),
    rollerRollOD: r(70.0, unit === 'in' ? 3 : 1),
    rollerWorkWidth: r(40.0, unit === 'in' ? 3 : 1),
    rollerWorkThickness: r(6.0, unit === 'in' ? 3 : 1),
    rollerScrewDia: r(20.0, unit === 'in' ? 3 : 1),
    rollerDriveType: 'chain-coupled',
    // English Wheel defaults (600mm Throat 100×50×5 RHS C-Frame)
    wheelFrameType: 'benchtop-rhs',
    wheelThroatDepth: r(600.0, unit === 'in' ? 2 : 0),
    wheelThroatHeight: r(480.0, unit === 'in' ? 2 : 0),
    wheelSpineSize: r(100.0, unit === 'in' ? 3 : 1),
    wheelSpineWall: r(5.0, unit === 'in' ? 3 : 1),
    wheelUpperDia: r(180.0, unit === 'in' ? 3 : 1),
    wheelWidth: r(50.0, unit === 'in' ? 3 : 1),
    wheelClampLoadKN: 4.0,
    wheelOptions: [],
    wheelActiveStation: 'standard-crown',
    wheelYokeIndexed90: false,
    // Tube Notcher defaults (Up to 2.5" / 63.5mm Hole-Saw Coper)
    notcherMaxTubeOD: r(50.8, unit === 'in' ? 3 : 1),
    notcherAngleDeg: 45,
    notcherCompoundEnabled: false,
    notcherCompoundAngleDeg: 30,
    notcherSpindleDia: r(19.05, unit === 'in' ? 3 : 2),
    notcherWallOffset: r(25.0, unit === 'in' ? 3 : 1),
    notcherBearingType: 'sealed-6204-pair',
    notcherClampStyle: 'swing-bridge-vblock',
  };
}

export function convertToolMakingInputUnits(
  prev: ToolMakingInput,
  nextUnit: UnitSystem
): ToolMakingInput {
  const factor = nextUnit === 'in' ? 1 / 25.4 : 25.4;
  const dec = nextUnit === 'in' ? 3 : 2;
  const c = (v: number) => Number((v * factor).toFixed(dec));
  return {
    ...prev,
    cartridgeWidth: c(prev.cartridgeWidth),
    cartridgeDepth: c(prev.cartridgeDepth),
    cartridgeHeight: c(prev.cartridgeHeight),
    jawBiteWidth: c(prev.jawBiteWidth),
    jawBiteDepth: c(prev.jawBiteDepth),
    verticalStroke: c(prev.verticalStroke),
    targetSheetThickness: c(prev.targetSheetThickness),
    partingGap: c(prev.partingGap),
    serrationPitch: c(prev.serrationPitch),
    serrationDepth: c(prev.serrationDepth),
    drivePinDia: c(prev.drivePinDia),
    springPocketDia: c(prev.springPocketDia),
    joggleOffsetDepth: c(prev.joggleOffsetDepth),
    joggleRampLength: c(prev.joggleRampLength),
    joggleLapWidth: c(prev.joggleLapWidth),
    joggleEdgeRadius: c(prev.joggleEdgeRadius),
    beadWidth: c(prev.beadWidth),
    beadDepth: c(prev.beadDepth),
    beadCornerRadius: c(prev.beadCornerRadius),
    beadLeadCrownRadius: c(prev.beadLeadCrownRadius),
    broachFlatSize: prev.broachFlatSize !== undefined ? c(prev.broachFlatSize) : undefined,
    broachPilotOverride:
      prev.broachPilotOverride && prev.broachPilotOverride > 0
        ? c(prev.broachPilotOverride)
        : 0,
    broachBoreDia: prev.broachBoreDia !== undefined ? c(prev.broachBoreDia) : undefined,
    broachKeyWidth: prev.broachKeyWidth !== undefined ? c(prev.broachKeyWidth) : undefined,
    broachKeyDepth: prev.broachKeyDepth !== undefined ? c(prev.broachKeyDepth) : undefined,
    broachBossLength: prev.broachBossLength !== undefined ? c(prev.broachBossLength) : undefined,
    broachHubOD: prev.broachHubOD !== undefined ? c(prev.broachHubOD) : undefined,
    broachShimThickness:
      prev.broachShimThickness !== undefined ? c(prev.broachShimThickness) : undefined,
    broachToothPitch: prev.broachToothPitch !== undefined ? c(prev.broachToothPitch) : undefined,
    broachRisePerTooth:
      prev.broachRisePerTooth !== undefined
        ? Number((prev.broachRisePerTooth * factor).toFixed(nextUnit === 'in' ? 4 : 3))
        : undefined,
    tslotWidthA: prev.tslotWidthA !== undefined ? c(prev.tslotWidthA) : undefined,
    tslotPocketWidthB: prev.tslotPocketWidthB !== undefined ? c(prev.tslotPocketWidthB) : undefined,
    tslotLandHeightC: prev.tslotLandHeightC !== undefined ? c(prev.tslotLandHeightC) : undefined,
    tslotTotalDepthH: prev.tslotTotalDepthH !== undefined ? c(prev.tslotTotalDepthH) : undefined,
    tslotStudDia: prev.tslotStudDia !== undefined ? c(prev.tslotStudDia) : undefined,
    tslotReachArmA: prev.tslotReachArmA !== undefined ? c(prev.tslotReachArmA) : undefined,
    tslotHeelArmB: prev.tslotHeelArmB !== undefined ? c(prev.tslotHeelArmB) : undefined,
    tslotBodyLength: prev.tslotBodyLength !== undefined ? c(prev.tslotBodyLength) : undefined,
    tslotBodyWidth: prev.tslotBodyWidth !== undefined ? c(prev.tslotBodyWidth) : undefined,
    tslotWorkpieceHeight:
      prev.tslotWorkpieceHeight !== undefined ? c(prev.tslotWorkpieceHeight) : undefined,
    folderBendWidth: prev.folderBendWidth !== undefined ? c(prev.folderBendWidth) : undefined,
    folderMaxThickness: prev.folderMaxThickness !== undefined ? c(prev.folderMaxThickness) : undefined,
    folderBeamAngleSize: prev.folderBeamAngleSize !== undefined ? c(prev.folderBeamAngleSize) : undefined,
    folderTrussDepth: prev.folderTrussDepth !== undefined ? c(prev.folderTrussDepth) : undefined,
    folderHingePinDia: prev.folderHingePinDia !== undefined ? c(prev.folderHingePinDia) : undefined,
    folderHandleLength: prev.folderHandleLength !== undefined ? c(prev.folderHandleLength) : undefined,
    folderMinFingerWidth: prev.folderMinFingerWidth !== undefined ? c(prev.folderMinFingerWidth) : undefined,
    folderBraceAngleSize: prev.folderBraceAngleSize !== undefined ? c(prev.folderBraceAngleSize) : undefined,
    rollerShaftDia: prev.rollerShaftDia !== undefined ? c(prev.rollerShaftDia) : undefined,
    rollerLowerSpan: prev.rollerLowerSpan !== undefined ? c(prev.rollerLowerSpan) : undefined,
    rollerRollOD: prev.rollerRollOD !== undefined ? c(prev.rollerRollOD) : undefined,
    rollerWorkWidth: prev.rollerWorkWidth !== undefined ? c(prev.rollerWorkWidth) : undefined,
    rollerWorkThickness: prev.rollerWorkThickness !== undefined ? c(prev.rollerWorkThickness) : undefined,
    rollerScrewDia: prev.rollerScrewDia !== undefined ? c(prev.rollerScrewDia) : undefined,
    wheelThroatDepth: prev.wheelThroatDepth !== undefined ? c(prev.wheelThroatDepth) : undefined,
    wheelThroatHeight: prev.wheelThroatHeight !== undefined ? c(prev.wheelThroatHeight) : undefined,
    wheelSpineSize: prev.wheelSpineSize !== undefined ? c(prev.wheelSpineSize) : undefined,
    wheelSpineWall: prev.wheelSpineWall !== undefined ? c(prev.wheelSpineWall) : undefined,
    wheelUpperDia: prev.wheelUpperDia !== undefined ? c(prev.wheelUpperDia) : undefined,
    wheelWidth: prev.wheelWidth !== undefined ? c(prev.wheelWidth) : undefined,
    notcherMaxTubeOD: prev.notcherMaxTubeOD !== undefined ? c(prev.notcherMaxTubeOD) : undefined,
    notcherSpindleDia: prev.notcherSpindleDia !== undefined ? c(prev.notcherSpindleDia) : undefined,
    notcherWallOffset: prev.notcherWallOffset !== undefined ? c(prev.notcherWallOffset) : undefined,
    extParams: convertExtendedParamsUnits(prev.toolId, prev.extParams, nextUnit),
    extParamsByToolId: prev.extParamsByToolId
      ? Object.fromEntries(
          Object.entries(prev.extParamsByToolId).map(([tid, params]) => [
            tid,
            params
              ? convertExtendedParamsUnits(tid as ToolMakingToolId, params, nextUnit)
              : params,
          ])
        )
      : undefined,
  };
}

export function selectToolMakingTool(
  prev: ToolMakingInput,
  nextId: ToolMakingToolId,
  unit: UnitSystem
): ToolMakingInput {
  if (prev.toolId === nextId) return prev;
  const savedByTool = { ...(prev.extParamsByToolId ?? {}) };
  if (isExtendedToolId(prev.toolId) && prev.extParams) {
    savedByTool[prev.toolId] = { ...prev.extParams };
  }
  const nextExtParams = isExtendedToolId(nextId)
    ? savedByTool[nextId] ?? getDefaultExtendedParams(nextId, unit)
    : prev.extParams;
  return {
    ...prev,
    toolId: nextId,
    extParams: nextExtParams,
    extParamsByToolId: savedByTool,
  };
}

export function calculateToolMaking(
  input: ToolMakingInput,
  unit: UnitSystem
): ToolMakingResult {
  if (input.toolId === 'emergency-spanner-maker') {
    const sp = calculateEmergencySpanner(createDefaultEmergencySpannerInput(), unit);
    const matHeat = JAW_MATERIAL_SPECS['chromoly-4140'].heatTreat;
    return {
      toolId: input.toolId,
      cartridgeCount: 1,
      totalSlidingBlocks: 0,
      housingBlockWidth: sp.minBlankLengthMm,
      housingBlockHeight: sp.minBlankWidthMm,
      housingBlockDepth: sp.plateThicknessMm,
      jawHalfWidth: sp.head1.cheekWidthMm,
      jawHalfHeight: sp.head1.headDiaMm,
      jawHalfDepth: sp.plateThicknessMm,
      wedgeRampRun: 0,
      wedgeRampRise: 0,
      wedgeSlopeRatio: 0,
      mechanicalAdvantage: 1,
      horizontalSlidePerStroke: 0,
      recommendedRamForceKN: 0,
      recommendedRamForceTons: 0,
      effectiveJawClampKN: 0,
      serrationToothCountPerHalf: 0,
      springWireDia: 0,
      springFreeLength: 0,
      springSolidLength: 0,
      springCompressionTravel: 0,
      springBindClearance: 0,
      slidingFitClearance: `ISO 691 +${sp.head1.targetClearanceMm.toFixed(2)} mm`,
      pinFitSpec: `Relief Ø${sp.head1.reliefDrillDiaMm.toFixed(1)} mm`,
      joggleHorizontalClearance: 0,
      joggleTransitionAngleDeg: 0,
      joggleArcAllowance: 0,
      beadFemaleWidth: 0,
      beadFemaleDepth: 0,
      beadDrawStrainPct: 0,
      beadGuidePinDia: 0,
      totalFinishedMassKg: sp.finishedPartMassKg,
      totalRawStockMassKg: sp.rawBlankMassKg,
      heatTreatJaw: matHeat,
      heatTreatHousing: matHeat,
      bom: [
        {
          itemNo: 1,
          partName: `${sp.head1.nominalAfMm.toFixed(1)} mm AF Emergency Spanner Blank`,
          qty: 1,
          material: sp.material.name,
          rawStockSize: `${sp.minBlankLengthMm} × ${sp.minBlankWidthMm} × ${sp.plateThicknessMm.toFixed(1)} mm plate`,
          finishedSize: `${sp.overallLengthMm.toFixed(1)} × ${sp.overallWidthMm.toFixed(1)} mm · Jaw ${sp.head1.cutJawOpeningMm.toFixed(2)} mm`,
          toleranceSpec: `ISO 691 +${sp.head1.targetClearanceMm.toFixed(2)} mm · Relief Ø${sp.head1.reliefDrillDiaMm.toFixed(1)} mm`,
          notes: 'Flat steel/metal plate only (wood/cardboard not recommended for torque).',
        },
      ],
      machiningOps: sp.fabricationSteps.map((instruction, idx) => ({
        opNumber: `OP ${(idx + 1) * 10}`,
        operation: `Step ${idx + 1}`,
        machine: 'Drill Press / Hacksaw / Bastard File',
        workholding: 'Bench Vise (soft jaws)',
        datumAndTolerance: `Cut Jaw ${sp.head1.cutJawOpeningMm.toFixed(2)} mm`,
        instruction,
      })),
      warnings: sp.warnings,
    };
  }
  if (input.toolId === 'everyday-bench-jigs') {
    const cornerIn = createDefaultCornerTackJigInput();
    const corner = calculateCornerTackJig(cornerIn, unit);
    const stand = calculateOutriggerStand(createDefaultOutriggerStandInput(), unit);
    const matHeat = JAW_MATERIAL_SPECS['chromoly-4140'].heatTreat;
    return {
      toolId: input.toolId,
      cartridgeCount: 1,
      totalSlidingBlocks: 0,
      housingBlockWidth: corner.plateOverallWidthMm,
      housingBlockHeight: corner.plateOverallHeightMm,
      housingBlockDepth: cornerIn.plateThicknessMm,
      jawHalfWidth: cornerIn.stockWidthMm,
      jawHalfHeight: cornerIn.stockHeightMm,
      jawHalfDepth: cornerIn.plateThicknessMm,
      wedgeRampRun: 0,
      wedgeRampRise: 0,
      wedgeSlopeRatio: 0,
      mechanicalAdvantage: 1,
      horizontalSlidePerStroke: 0,
      recommendedRamForceKN: 0,
      recommendedRamForceTons: 0,
      effectiveJawClampKN: 0,
      serrationToothCountPerHalf: 0,
      springWireDia: 0,
      springFreeLength: 0,
      springSolidLength: 0,
      springCompressionTravel: 0,
      springBindClearance: 0,
      slidingFitClearance: `Telescope Δ ${stand.telescopeClearanceMm.toFixed(2)} mm`,
      pinFitSpec: `Corner Diag ${corner.diagonalCheckMm.toFixed(2)} mm @ ${corner.referenceCheckDistMm} mm`,
      joggleHorizontalClearance: 0,
      joggleTransitionAngleDeg: 0,
      joggleArcAllowance: 0,
      beadFemaleWidth: 0,
      beadFemaleDepth: 0,
      beadDrawStrainPct: 0,
      beadGuidePinDia: 0,
      totalFinishedMassKg: corner.plateMassKg,
      totalRawStockMassKg: Number((corner.plateMassKg * 1.15).toFixed(2)),
      heatTreatJaw: matHeat,
      heatTreatHousing: matHeat,
      bom: [
        {
          itemNo: 1,
          partName: '90°/45° RHS Corner Tack-Welding Baseplate + Fences',
          qty: 1,
          material: 'Mild Steel Plate + 20×20 Keysteel',
          rawStockSize: `${corner.plateOverallWidthMm} × ${corner.plateOverallHeightMm} × ${cornerIn.plateThicknessMm.toFixed(1)} mm plate`,
          finishedSize: `L-Plate + Ø${cornerIn.weldReliefDiaMm} mm corner relief · Diag ${corner.diagonalCheckMm.toFixed(2)} mm`,
          toleranceSpec: `Fence setback ${corner.fenceSetbackMm.toFixed(2)} mm`,
          notes: 'Export 1:1 printable HTML or DXF template from the Corner Tack Jig tab.',
        },
        {
          itemNo: 2,
          partName: 'Bench-Height Outrigger Roller Support Stand',
          qty: 1,
          material: '40×40×3 & 30×30×2.5 RHS + Ø48.3 Tube',
          rawStockSize: `Outer ${stand.outerColumnCutLenMm} mm + Inner ${stand.innerStemCutLenMm} mm`,
          finishedSize: `Height ${stand.minHeightMm}–${stand.maxHeightMm} mm · SF ${stand.bucklingSafetyFactor.toFixed(1)}×`,
          toleranceSpec: `Telescope gap ${stand.telescopeClearanceMm.toFixed(2)} mm (clears weld seam)`,
          notes: 'Matched to twin corner-vice jaw height with 20 mm pin spacing.',
        },
      ],
      machiningOps: corner.buildSteps.map((instruction, idx) => ({
        opNumber: `OP ${(idx + 1) * 10}`,
        operation: `Jig Build Step ${idx + 1}`,
        machine: 'Drilling / Folder / Welder / Grinder',
        workholding: 'Bench Vice & F-Clamps',
        datumAndTolerance: `Diag ${corner.diagonalCheckMm.toFixed(2)} mm`,
        instruction,
      })),
      warnings: [...corner.warnings, ...stand.warnings],
    };
  }
  if (input.toolId === 'floor-tool-post') {
    const ftpIn = createDefaultFloorToolPostInput();
    const ftp = calculateFloorToolPost(ftpIn, unit);
    const matHeat = JAW_MATERIAL_SPECS['chromoly-4140'].heatTreat;
    return {
      toolId: input.toolId,
      cartridgeCount: 1,
      totalSlidingBlocks: 0,
      housingBlockWidth: ftpIn.basePlateWidthMm,
      housingBlockHeight: ftpIn.postHeightMm,
      housingBlockDepth: ftpIn.basePlateThicknessMm,
      jawHalfWidth: ftpIn.toolPlateWidthMm,
      jawHalfHeight: ftpIn.toolPlateDepthMm,
      jawHalfDepth: ftpIn.swapPlateThicknessMm,
      wedgeRampRun: 0,
      wedgeRampRise: 0,
      wedgeSlopeRatio: 0,
      mechanicalAdvantage: 1,
      horizontalSlidePerStroke: 0,
      recommendedRamForceKN: Number(ftp.peakAnchorTensionKN.toFixed(2)),
      recommendedRamForceTons: Number((ftp.peakAnchorTensionKN / 9.80665).toFixed(2)),
      effectiveJawClampKN: Number(ftp.anchorShearPerBoltKN.toFixed(2)),
      serrationToothCountPerHalf: 0,
      springWireDia: 0,
      springFreeLength: 0,
      springSolidLength: 0,
      springCompressionTravel: 0,
      springBindClearance: 0,
      slidingFitClearance: `SF ${ftp.columnSafetyFactor.toFixed(2)}× · Defl ${ftp.tipDeflectionMm.toFixed(2)} mm`,
      pinFitSpec: `${ftpIn.anchorPattern} ${ftpIn.anchorSize} (Ø${ftp.anchorSteelHoleMm} mm plate / Ø${ftp.anchorConcreteHoleMm} mm concrete)`,
      joggleHorizontalClearance: 0,
      joggleTransitionAngleDeg: 0,
      joggleArcAllowance: 0,
      beadFemaleWidth: 0,
      beadFemaleDepth: 0,
      beadDrawStrainPct: 0,
      beadGuidePinDia: 0,
      totalFinishedMassKg: ftp.totalPostMassKg,
      totalRawStockMassKg: Number((ftp.totalPostMassKg * 1.12).toFixed(1)),
      heatTreatJaw: matHeat,
      heatTreatHousing: matHeat,
      bom: ftp.cutList.map((row) => ({
        itemNo: row.itemNo,
        partName: row.partName,
        qty: row.qty,
        material: row.material,
        rawStockSize: row.dimensionsMm,
        finishedSize: row.dimensionsMm,
        toleranceSpec: `${ftpIn.anchorSize} concrete anchor spec`,
        notes: row.notes,
      })),
      machiningOps: ftp.buildSteps.map((instruction, idx) => ({
        opNumber: `OP ${(idx + 1) * 10}`,
        operation: `Pedestal Step ${idx + 1}`,
        machine: 'Welder / Drill Press / Hammer Drill',
        workholding: 'Square & Plumb Datum Floor Check',
        datumAndTolerance: `Pitch ${ftp.anchorPitchMm} mm · SF ${ftp.columnSafetyFactor.toFixed(2)}×`,
        instruction,
      })),
      warnings: ftp.warnings,
    };
  }
  if (input.toolId === 'drop-on-cnc-plasma') {
    const cncIn = createDefaultCncPlasmaTableInput();
    const cnc = calculateCncPlasmaTable(cncIn, unit);
    const matHeat = JAW_MATERIAL_SPECS['chromoly-4140'].heatTreat;
    return {
      toolId: input.toolId,
      cartridgeCount: 1,
      totalSlidingBlocks: 0,
      housingBlockWidth: cnc.gantryOuterFootprintXMm,
      housingBlockHeight: cnc.waterTrayHeightMm,
      housingBlockDepth: cnc.gantryOuterFootprintYMm,
      jawHalfWidth: cncIn.cutWidthMm,
      jawHalfHeight: cncIn.cutDepthMm,
      jawHalfDepth: cncIn.zTravelMm,
      wedgeRampRun: 0,
      wedgeRampRise: 0,
      wedgeSlopeRatio: 0,
      mechanicalAdvantage: 1,
      horizontalSlidePerStroke: 0,
      recommendedRamForceKN: Number((cnc.accelForceN / 1000).toFixed(2)),
      recommendedRamForceTons: Number((cnc.accelForceN / 9806.65).toFixed(3)),
      effectiveJawClampKN: Number(cnc.requiredPulleyTorqueNm.toFixed(3)),
      serrationToothCountPerHalf: 0,
      springWireDia: 0,
      springFreeLength: 0,
      springSolidLength: 0,
      springCompressionTravel: 0,
      springBindClearance: 0,
      slidingFitClearance: `Flex ${cnc.bridgeDeflectionMm.toFixed(3)} mm · Step ${cnc.stepResolutionMm.toFixed(4)} mm`,
      pinFitSpec: `${cnc.locatorPinSpanXMm}×${cnc.locatorPinSpanYMm} mm (${cnc.gridSpec.label})`,
      joggleHorizontalClearance: 0,
      joggleTransitionAngleDeg: 0,
      joggleArcAllowance: 0,
      beadFemaleWidth: 0,
      beadFemaleDepth: 0,
      beadDrawStrainPct: 0,
      beadGuidePinDia: 0,
      totalFinishedMassKg: Number((cnc.gantryLiftMassKg + cnc.trayDryMassKg).toFixed(1)),
      totalRawStockMassKg: Number(((cnc.gantryLiftMassKg + cnc.trayDryMassKg) * 1.12).toFixed(1)),
      heatTreatJaw: matHeat,
      heatTreatHousing: matHeat,
      bom: cnc.cutList.map((row) => ({
        itemNo: row.itemNo,
        partName: row.partName,
        qty: row.qty,
        material: row.material,
        rawStockSize: row.dimensionsMm,
        finishedSize: row.dimensionsMm,
        toleranceSpec: `${cnc.locatorPinSpanXMm}×${cnc.locatorPinSpanYMm} mm grid`,
        notes: row.notes,
      })),
      machiningOps: cnc.buildSteps.map((instruction, idx) => ({
        opNumber: `OP ${(idx + 1) * 10}`,
        operation: `CNC Build Step ${idx + 1}`,
        machine: 'Welder / Drill / Sheet Folder',
        workholding: 'Welding Fixture Table Datum Pins',
        datumAndTolerance: `${cnc.plasmaSpec.shortName} · ${cnc.airHeadroomPct >= 0 ? '+' : ''}${cnc.airHeadroomPct}% Air FAD`,
        instruction,
      })),
      warnings: cnc.warnings,
    };
  }
  if (isExtendedToolId(input.toolId)) {
    return calculateExtendedToolMaking(input, unit);
  }
  const toMm = unit === 'in' ? 25.4 : 1;
  const fromMm = unit === 'in' ? 1 / 25.4 : 1;
  const dec = unit === 'in' ? 3 : 2;
  const rnd = (val: number, d = dec) => Number(val.toFixed(d));
  const fmtDim = (mmVal: number, decimals = unit === 'in' ? 3 : 1) =>
    `${(mmVal * fromMm).toFixed(decimals)}${unit}`;

  const W_mm = Math.max(24, input.cartridgeWidth * toMm);
  const D_mm = Math.max(12, input.cartridgeDepth * toMm);
  const H_mm = Math.max(28, input.cartridgeHeight * toMm);
  const biteW_mm = Math.min(W_mm - 4, Math.max(10, input.jawBiteWidth * toMm));
  const biteD_mm = Math.min(D_mm, Math.max(10, input.jawBiteDepth * toMm));
  const thetaDeg = Math.min(38, Math.max(18, input.wedgeRampAngleDeg));
  const thetaRad = (thetaDeg * Math.PI) / 180;
  const stroke_mm = Math.max(0.5, input.verticalStroke * toMm);
  const sheetT_mm = Math.max(0.4, input.targetSheetThickness * toMm);
  const gap_mm = Math.max(0.25, input.partingGap * toMm);
  const pitch_mm = Math.max(0.6, input.serrationPitch * toMm);
  const toothD_mm = Math.max(0.15, input.serrationDepth * toMm);
  const pinDia_mm = Math.max(4, input.drivePinDia * toMm);
  const springDia_mm = Math.max(3, input.springPocketDia * toMm);

  const jawMat = JAW_MATERIAL_SPECS[input.materialId];
  const housingMat = JAW_MATERIAL_SPECS[input.housingMaterialId];

  // Shared solid die block geometry helpers
  const solidDieHeightMm = H_mm * 0.47;
  const guidePinDiaMm = Math.max(4.0, Math.min(6.0, W_mm * 0.13));

  // Joggle geometry
  const joggleDepthMm = Math.max(0.5, input.joggleOffsetDepth * toMm);
  const joggleRampMm = Math.max(2.0, input.joggleRampLength * toMm);
  const joggleLapMm = Math.max(6.0, Math.min(W_mm - joggleRampMm - 6, input.joggleLapWidth * toMm));
  const joggleRadMm = Math.max(0.4, input.joggleEdgeRadius * toMm);
  const joggleHorizontalClearanceMm = sheetT_mm + 0.15;
  const joggleTransitionAngleDeg =
    (Math.atan2(joggleDepthMm, joggleRampMm) * 180) / Math.PI;
  const joggleArcAllowanceMm =
    Math.hypot(joggleRampMm, joggleDepthMm) - joggleRampMm;

  // Bead forming geometry
  const beadW_mm = Math.max(4.0, Math.min(W_mm - 12, input.beadWidth * toMm));
  const beadD_mm = Math.max(1.0, input.beadDepth * toMm);
  const beadCornerR_mm = Math.max(0.5, input.beadCornerRadius * toMm);
  const beadLeadR_mm = Math.max(0.5, input.beadLeadCrownRadius * toMm);
  const beadClearancePerSideMm = sheetT_mm + 0.14;
  const beadFemaleWidthMm = beadW_mm + 2 * beadClearancePerSideMm;
  const beadFemaleDepthMm = beadD_mm + 0.25;
  // Draw arc vs chord strain across bead
  const beadProfileLengthMm =
    input.beadProfileType === 'round-rib'
      ? Math.PI * Math.sqrt(((beadW_mm * 0.5) ** 2 + beadD_mm ** 2) * 0.5)
      : beadW_mm - 2 * beadD_mm * 0.35 + 2 * Math.hypot(beadD_mm * 0.45, beadD_mm);
  const beadDrawStrainPct = Math.max(
    0,
    ((beadProfileLengthMm - beadFemaleWidthMm) / Math.max(4, beadFemaleWidthMm)) * 100
  );

  // =========================================================================
  // BRANCH 0: BROACHING & SHIM PASS GUIDE (SQUARE / HEX / KEYWAY)
  // =========================================================================
  if (input.toolId === 'broaching-guide') {
    const warnings: string[] = [];
    const bType = input.broachType ?? 'square-hole';
    const flatMm = Math.max(3.0, (input.broachFlatSize ?? (unit === 'in' ? 0.5 : 12.7)) * toMm);
    const pilotMode = input.squarePilotMode ?? 'commercial-relieved';
    const manualPilotMm =
      (input.broachPilotOverride ?? 0) > 0 ? (input.broachPilotOverride ?? 0) * toMm : 0;
    const boreMm = Math.max(5.0, (input.broachBoreDia ?? (unit === 'in' ? 1.0 : 25.4)) * toMm);
    const keyWidthMm = Math.max(2.0, (input.broachKeyWidth ?? (unit === 'in' ? 0.25 : 6.0)) * toMm);
    const keyDepthMm = Math.max(0.8, (input.broachKeyDepth ?? (unit === 'in' ? 0.125 : 2.8)) * toMm);
    const bossLenMm = Math.max(4.0, (input.broachBossLength ?? (unit === 'in' ? 1.0 : 25.0)) * toMm);
    const hubOdMm = Math.max(10.0, (input.broachHubOD ?? (unit === 'in' ? 1.75 : 42.0)) * toMm);
    const shimThickMm = Math.max(0.25, (input.broachShimThickness ?? (unit === 'in' ? 0.04 : 1.0)) * toMm);
    const pitchMm = Math.max(2.5, (input.broachToothPitch ?? (unit === 'in' ? 0.25 : 6.5)) * toMm);
    const risePerToothMm = Math.max(0.015, (input.broachRisePerTooth ?? (unit === 'in' ? 0.002 : 0.05)) * toMm);
    const alloySpec = BROACH_WORKPIECE_SPECS[input.broachWorkAlloy ?? 'mild-steel'];

    const activeTeeth = Math.max(2, Math.floor(bossLenMm / pitchMm));
    if (bossLenMm < pitchMm * 2) {
      warnings.push(
        `Part thickness (${fmtDim(bossLenMm, 1)}) engages fewer than 2 broach teeth at ${fmtDim(pitchMm, 1)} pitch; stack two parts or brace against a sacrificial backing collar to avoid tooth chatter.`
      );
    }

    let diagonalMm = flatMm * Math.SQRT2;
    let recPilotMm = flatMm;
    let cornerCutDepthMm = 0;
    let leadChamferMm = 0;
    let minHubWallMm = 0;
    let sagittaMm = 0;
    let caliperFinalMm = 0;
    let bushingLabel = '';
    const passes: BroachPassStep[] = [];

    if (bType === 'square-hole') {
      diagonalMm = flatMm * Math.SQRT2;
      const autoPilotMm =
        pilotMode === 'precision-full-flat'
          ? flatMm + Math.min(0.18, Math.max(0.06, flatMm * 0.008))
          : flatMm * 1.032; // Classic Hassay Savage / DuMont commercial ~3% oversized pilot
      recPilotMm = manualPilotMm > 0 ? manualPilotMm : autoPilotMm;
      cornerCutDepthMm = Math.max(0, (diagonalMm - recPilotMm) * 0.5);
      leadChamferMm = diagonalMm + 0.8;
      minHubWallMm = (hubOdMm - diagonalMm) * 0.5;
      bushingLabel = `Piloted to Ø${fmtDim(recPilotMm, 2)} bore`;

      if (recPilotMm < flatMm - 0.01) {
        warnings.push(
          `Pilot drill (${fmtDim(recPilotMm, 2)}) is smaller than the square A/F flat size (${fmtDim(flatMm, 2)}). Broach will cut all 4 full flat walls at once — expect extreme press load and galling.`
        );
      }
      if (recPilotMm >= diagonalMm - 0.3) {
        warnings.push(
          `Pilot drill (${fmtDim(recPilotMm, 2)}) approaches corner diagonal (${fmtDim(diagonalMm, 2)}); corner engagement may be too shallow for drive torque.`
        );
      }
      if (minHubWallMm < flatMm * 0.25) {
        warnings.push(
          `Remaining hub wall at square corners is thin (${fmtDim(minHubWallMm, 2)}). Increase hub OD to ≥ ${fmtDim(diagonalMm + flatMm * 0.6, 1)} to prevent splitting.`
        );
      }

      // Shim / Multi-Pass progression (Base Pass + Shim Step Schedule for stepped corner broaching or adjustable shimmed pass)
      const baseCutMm = Math.min(cornerCutDepthMm, Math.max(shimThickMm, cornerCutDepthMm * 0.45));
      const remainingCornerMm = Math.max(0, cornerCutDepthMm - baseCutMm);
      const shimStepsCount =
        remainingCornerMm > 0.05 ? Math.ceil(remainingCornerMm / shimThickMm) : 0;
      const totalPasses = 1 + shimStepsCount;

      let cumDepth = 0;
      let cumShim = 0;
      for (let p = 1; p <= totalPasses; p++) {
        const isFirst = p === 1;
        const cutThis = isFirst
          ? baseCutMm
          : p === totalPasses
            ? Math.max(0.05, cornerCutDepthMm - cumDepth)
            : Math.min(shimThickMm, cornerCutDepthMm - cumDepth);
        const shimAdd = isFirst ? 0 : cutThis;
        cumShim += shimAdd;
        cumDepth += cutThis;

        // Cutting perimeter: 4 corners * average chord engaged * activeTeeth
        const cornerArcWidth = Math.max(0.8, 2 * Math.sqrt(Math.max(0.1, recPilotMm * cumDepth)) * 0.55);
        const forceKN =
          0.001 * (4 * cornerArcWidth * risePerToothMm * activeTeeth * alloySpec.shearMPa * 1.25);
        const calCheck = recPilotMm + 2 * cumDepth;

        passes.push({
          passNumber: p,
          label: isFirst ? 'Pass 1 (Pilot Alignment / Initial Cut)' : `Pass ${p} (+Shim Step)`,
          shimAdded: rnd(shimAdd * fromMm, dec),
          cumulativeShim: rnd(cumShim * fromMm, dec),
          cutDepthThisPass: rnd(cutThis * fromMm, dec),
          cumulativeDepth: rnd(cumDepth * fromMm, dec),
          caliperCheckDim: rnd(calCheck * fromMm, dec),
          passForceKN: Number(forceKN.toFixed(1)),
          passForceTons: Number((forceKN * 0.1124).toFixed(2)),
          shimStackLabel:
            isFirst
              ? 'No Shim (0)'
              : `${(cumShim * fromMm).toFixed(dec)} ${unit}`,
        });
      }
      caliperFinalMm = diagonalMm;
    } else if (bType === 'hex-hole') {
      diagonalMm = flatMm * (2 / Math.sqrt(3)); // 1.1547 * A/F
      const autoPilotMm =
        pilotMode === 'precision-full-flat'
          ? flatMm + 0.08
          : flatMm * 1.022;
      recPilotMm = manualPilotMm > 0 ? manualPilotMm : autoPilotMm;
      cornerCutDepthMm = Math.max(0, (diagonalMm - recPilotMm) * 0.5);
      leadChamferMm = diagonalMm + 0.6;
      minHubWallMm = (hubOdMm - diagonalMm) * 0.5;
      bushingLabel = `Piloted to Ø${fmtDim(recPilotMm, 2)} bore`;

      if (recPilotMm < flatMm - 0.01) {
        warnings.push(
          `Pilot drill (${fmtDim(recPilotMm, 2)}) is smaller than hex A/F (${fmtDim(flatMm, 2)}); broach will bind.`
        );
      }

      const baseCutMm = Math.min(cornerCutDepthMm, Math.max(shimThickMm * 0.8, cornerCutDepthMm * 0.5));
      const remMm = Math.max(0, cornerCutDepthMm - baseCutMm);
      const steps = remMm > 0.05 ? Math.ceil(remMm / shimThickMm) : 0;
      const totalPasses = 1 + steps;
      let cumD = 0;
      let cumShim = 0;
      for (let p = 1; p <= totalPasses; p++) {
        const isFirst = p === 1;
        const cutThis = isFirst
          ? baseCutMm
          : p === totalPasses
            ? Math.max(0.05, cornerCutDepthMm - cumD)
            : Math.min(shimThickMm, cornerCutDepthMm - cumD);
        const shimAdd = isFirst ? 0 : cutThis;
        cumShim += shimAdd;
        cumD += cutThis;
        const forceKN =
          0.001 * (6 * (flatMm * 0.28) * risePerToothMm * activeTeeth * alloySpec.shearMPa * 1.2);
        passes.push({
          passNumber: p,
          label: isFirst ? 'Pass 1 (Initial Hex Lead)' : `Pass ${p} (+Shim Step)`,
          shimAdded: rnd(shimAdd * fromMm, dec),
          cumulativeShim: rnd(cumShim * fromMm, dec),
          cutDepthThisPass: rnd(cutThis * fromMm, dec),
          cumulativeDepth: rnd(cumD * fromMm, dec),
          caliperCheckDim: rnd((recPilotMm + 2 * cumD) * fromMm, dec),
          passForceKN: Number(forceKN.toFixed(1)),
          passForceTons: Number((forceKN * 0.1124).toFixed(2)),
          shimStackLabel: isFirst ? 'No Shim (0)' : `${(cumShim * fromMm).toFixed(dec)} ${unit}`,
        });
      }
      caliperFinalMm = diagonalMm;
    } else {
      // KEYWAY BROACH WITH SLOTTED BUSHING & SHIM STACK
      const radiusMm = boreMm * 0.5;
      const halfKey = Math.min(radiusMm - 0.2, keyWidthMm * 0.5);
      sagittaMm = radiusMm - Math.sqrt(Math.max(0, radiusMm * radiusMm - halfKey * halfKey));
      // Broach travels from bore side-corner (R - sagitta) up to crest + keyDepth (R + keyDepth)
      const totalBroachCutFromCornerMm = sagittaMm + keyDepthMm;
      caliperFinalMm = boreMm + keyDepthMm;
      diagonalMm = boreMm + keyDepthMm;
      recPilotMm = boreMm;
      cornerCutDepthMm = keyDepthMm;
      leadChamferMm = boreMm + 1.0;
      minHubWallMm = (hubOdMm - boreMm) * 0.5 - keyDepthMm;
      bushingLabel = `Slotted Bushing Ø${fmtDim(boreMm, 2)} × ${fmtDim(keyWidthMm, 2)} slot`;

      if (keyWidthMm >= boreMm * 0.45) {
        warnings.push(
          `Keyway width (${fmtDim(keyWidthMm, 2)}) exceeds 45% of bore Ø (${fmtDim(boreMm, 1)}); verify standard DIN/ANSI key selection.`
        );
      }
      if (minHubWallMm < keyDepthMm * 1.5) {
        warnings.push(
          `Remaining hub wall above keyway roof is thin (${fmtDim(minHubWallMm, 2)}); increase hub OD to avoid radial fracture under torque.`
        );
      }

      // Base tooth stroke capacity (~1.35 mm standard push broach first pass, scaled by broach size)
      const firstPassCutMm = Math.min(totalBroachCutFromCornerMm, Math.max(1.0, keyWidthMm * 0.28));
      const remainingKeyCutMm = Math.max(0, totalBroachCutFromCornerMm - firstPassCutMm);
      const shimSteps =
        remainingKeyCutMm > 0.04 ? Math.ceil(remainingKeyCutMm / shimThickMm) : 0;
      const totalPasses = 1 + shimSteps;

      let cumDepthFromCorner = 0;
      let cumShim = 0;
      for (let p = 1; p <= totalPasses; p++) {
        const isFirst = p === 1;
        const cutThis = isFirst
          ? firstPassCutMm
          : p === totalPasses
            ? Math.max(0.05, totalBroachCutFromCornerMm - cumDepthFromCorner)
            : Math.min(shimThickMm, totalBroachCutFromCornerMm - cumDepthFromCorner);
        const shimAdd = isFirst ? 0 : cutThis;
        cumShim += shimAdd;
        cumDepthFromCorner += cutThis;

        // Opposite bore wall to keyway roof caliper check:
        // At cumDepthFromCorner above side corner: M = (D - sagitta) + cumDepthFromCorner
        const calM = boreMm - sagittaMm + cumDepthFromCorner;
        const forceKN =
          0.001 * (keyWidthMm * risePerToothMm * activeTeeth * alloySpec.shearMPa * 1.3);

        passes.push({
          passNumber: p,
          label: isFirst ? 'Pass 1 (No Shim)' : `Pass ${p} (+${(shimAdd * fromMm).toFixed(dec)} ${unit} shim)`,
          shimAdded: rnd(shimAdd * fromMm, dec),
          cumulativeShim: rnd(cumShim * fromMm, dec),
          cutDepthThisPass: rnd(cutThis * fromMm, dec),
          cumulativeDepth: rnd(cumDepthFromCorner * fromMm, dec),
          caliperCheckDim: rnd(calM * fromMm, dec),
          passForceKN: Number(forceKN.toFixed(1)),
          passForceTons: Number((forceKN * 0.1124).toFixed(2)),
          shimStackLabel:
            isFirst ? 'No Shim (0)' : `Total ${(cumShim * fromMm).toFixed(dec)} ${unit}`,
        });
      }
    }

    const peakForceKN = passes.reduce((m, p) => Math.max(m, p.passForceKN), 0);
    const peakForceTons = Number((peakForceKN * 0.1124).toFixed(2));
    const metricBit = findNearestMetricDrill(recPilotMm);
    const fracBit = findNearestFractionalDrill(recPilotMm);

    const bom: ToolBillItem[] = [
      {
        itemNo: 1,
        partName:
          bType === 'keyway'
            ? `Keyway Push Broach (${fmtDim(keyWidthMm, 2)} wide)`
            : bType === 'hex-hole'
              ? `Hex Push Broach (${fmtDim(flatMm, 2)} A/F)`
              : `Square Hole Push Broach (${fmtDim(flatMm, 2)} A/F)`,
        qty: 1,
        material: 'M2 / T15 HSS (63–65 HRC)',
        rawStockSize: `Boss Cut L = ${fmtDim(bossLenMm, 1)}`,
        finishedSize:
          bType === 'keyway'
            ? `${fmtDim(keyWidthMm, 2)} × ${fmtDim(keyDepthMm, 2)} depth`
            : `${fmtDim(flatMm, 2)} A/F (Diag ${fmtDim(diagonalMm, 2)})`,
        toleranceSpec: 'H7 / ±0.02 mm profile',
        notes: 'Check teeth clean of chips before each stroke; press strictly plumb.',
      },
      {
        itemNo: 2,
        partName:
          bType === 'keyway'
            ? `Slotted Guide Bushing (${fmtDim(boreMm, 2)} Bore)`
            : `Pilot Guide Collar / Drill (${metricBit})`,
        qty: 1,
        material: '4140 / Case-Hardened Tool Steel',
        rawStockSize: `OD ${fmtDim(hubOdMm, 1)} × L ${fmtDim(bossLenMm, 1)}`,
        finishedSize: `Pilot Ø${fmtDim(recPilotMm, 2)} (${fracBit})`,
        toleranceSpec: `Lead chamfer Ø${fmtDim(leadChamferMm, 1)} × 45°`,
        notes: 'Ream or precision-drill pilot square to press bed.',
      },
      {
        itemNo: 3,
        partName: `Hardened Shim Pack (${fmtDim(shimThickMm, 2)} steps)`,
        qty: Math.max(1, passes.length - 1),
        material: 'Blue Tempered Spring Steel (1095)',
        rawStockSize: `Thickness ${fmtDim(shimThickMm, 2)} per shim`,
        finishedSize: `Max Stack ${passes[passes.length - 1]?.shimStackLabel ?? '0'}`,
        toleranceSpec: '±0.01 mm ground flatness',
        notes:
          bType === 'keyway'
            ? 'Slide shims behind broach back inside bushing slot between passes.'
            : 'Used for stepped corner-broach passes or height adjustment.',
      },
      {
        itemNo: 4,
        partName: 'Sulfurized EP Broaching Cutting Oil',
        qty: 1,
        material: 'Heavy Threading / Broaching Oil',
        rawStockSize: 'Flood tooth gullets each pass',
        finishedSize: `${alloySpec.label}`,
        toleranceSpec: `Peak ${peakForceKN} kN (${peakForceTons} Tons)`,
        notes: alloySpec.speedNote,
      },
    ];

    const machiningOps: MachiningStepSpec[] = [
      {
        opNumber: 'OP 10',
        operation: `Drill & Ream Pilot Bore (${metricBit} / ${fracBit})`,
        machine: 'Lathe / Vertical Mill / Drill Press',
        workholding: 'Collet chuck or precision vise on parallels',
        datumAndTolerance: `Ø${fmtDim(recPilotMm, 2)} (+0.03 / -0.00 mm) · Lead chamfer Ø${fmtDim(leadChamferMm, 1)}`,
        instruction:
          bType === 'keyway'
            ? `Bore or ream hub ID cleanly to Ø${fmtDim(boreMm, 2)} and break the top entry corner with a light 45° chamfer.`
            : `Spot and drill pilot hole to Ø${fmtDim(recPilotMm, 2)} (${metricBit} or ${fracBit}), then cut a 45° entry chamfer slightly larger than corner diagonal Ø${fmtDim(leadChamferMm, 1)} so the broach starts square without chip tearing.`,
      },
      {
        opNumber: 'OP 20',
        operation: 'Set Up Bushing & Plumb Alignment on Arbor Press',
        machine: 'Arbor Press or Hydraulic Shop Press',
        workholding: 'Parallel press plate with drop-through clearance hole',
        datumAndTolerance: `Arbor ram square within 0.05 mm over broach length`,
        instruction: `Ensure the press bed opening cleanly clears the exit of the ${bType === 'keyway' ? 'keyway broach + bushing' : 'broach diagonal ' + fmtDim(diagonalMm, 1)}. Place a brass/aluminum catch tray below.`,
      },
      {
        opNumber: 'OP 30',
        operation: `Pass 1 — Initial Cut (No Shim) & Flood Lube`,
        machine: 'Arbor Press',
        workholding: 'Flood tooth gullets with heavy cutting oil',
        datumAndTolerance: `Pass 1 load ≈ ${passes[0]?.passForceKN ?? 0} kN (${passes[0]?.passForceTons ?? 0} Tons)`,
        instruction: `Push broach smoothly through the ${fmtDim(bossLenMm, 1)} bore in one steady stroke without stopping mid-cut. Wipe all chips from gullets after exit.`,
      },
      {
        opNumber: 'OP 40',
        operation: `Incremental Shim Passes (${Math.max(0, passes.length - 1)} stepped pass${passes.length - 1 === 1 ? '' : 'es'})`,
        machine: 'Arbor Press + Ground Shim Pack',
        workholding: `Step size ${fmtDim(shimThickMm, 2)} per pass`,
        datumAndTolerance: `Final Target Check: ${rnd(caliperFinalMm * fromMm, dec)} ${unit}`,
        instruction:
          passes.length > 1
            ? `Insert ${fmtDim(shimThickMm, 2)} shim(s) between each subsequent pass up to total stack ${passes[passes.length - 1].shimStackLabel}. Check caliper dimension ${rnd(caliperFinalMm * fromMm, dec)} ${unit} after final pass.`
            : `Single full-form stroke reaches target dimension ${rnd(caliperFinalMm * fromMm, dec)} ${unit}.`,
      },
      {
        opNumber: 'OP 50',
        operation: 'Deburr Exit Face & Gauge Fit',
        machine: 'Bench / Pin & Key Gauge',
        workholding: 'Hand deburr / file',
        datumAndTolerance: `${bType === 'keyway' ? `Bore-to-Roof M = ${rnd((boreMm + keyDepthMm) * fromMm, dec)} ${unit}` : `A/F = ${fmtDim(flatMm, 2)} · Diag = ${fmtDim(diagonalMm, 2)}`}`,
        instruction: `Lightly stone/chamfer the exit burr on the bottom face and verify snug sliding fit with the mating shaft key or square bar.`,
      },
    ];

    return {
      toolId: input.toolId,
      cartridgeCount: 1,
      totalSlidingBlocks: 0,
      housingBlockWidth: rnd(hubOdMm * fromMm),
      housingBlockHeight: rnd(bossLenMm * fromMm),
      housingBlockDepth: rnd(hubOdMm * fromMm),
      jawHalfWidth: rnd(flatMm * fromMm),
      jawHalfHeight: rnd(bossLenMm * fromMm),
      jawHalfDepth: rnd(recPilotMm * fromMm),
      wedgeRampRun: 0,
      wedgeRampRise: 0,
      wedgeSlopeRatio: 0,
      mechanicalAdvantage: 1,
      horizontalSlidePerStroke: 0,
      recommendedRamForceKN: peakForceKN,
      recommendedRamForceTons: peakForceTons,
      effectiveJawClampKN: peakForceKN,
      serrationToothCountPerHalf: activeTeeth,
      springWireDia: 0,
      springFreeLength: 0,
      springSolidLength: 0,
      springCompressionTravel: 0,
      springBindClearance: 0,
      slidingFitClearance: bushingLabel,
      pinFitSpec: `Pilot ${metricBit}`,
      joggleHorizontalClearance: 0,
      joggleTransitionAngleDeg: 0,
      joggleArcAllowance: 0,
      beadFemaleWidth: 0,
      beadFemaleDepth: 0,
      beadDrawStrainPct: 0,
      beadGuidePinDia: 0,
      broachSummary: {
        broachType: bType,
        flatSize: rnd(flatMm * fromMm, dec),
        diagonalSize: rnd(diagonalMm * fromMm, dec),
        recommendedPilotDia: rnd(recPilotMm * fromMm, dec),
        nearestMetricDrill: metricBit,
        nearestFractionalDrill: fracBit,
        cornerCutDepth: rnd(cornerCutDepthMm * fromMm, dec),
        leadChamferDia: rnd(leadChamferMm * fromMm, dec),
        minHubWallAtCorner: rnd(minHubWallMm * fromMm, dec),
        chordSagittaDrop: rnd(sagittaMm * fromMm, dec),
        caliperBoreToKeyRoof: rnd((boreMm + keyDepthMm) * fromMm, dec),
        activeTeethEngaged: activeTeeth,
        totalPasses: passes.length,
        recommendedBaseCutPerPass: rnd((passes[0]?.cutDepthThisPass ?? 0), dec),
        peakArborForceKN: peakForceKN,
        peakArborForceTons: peakForceTons,
        bushingSizeLabel: bushingLabel,
        passes,
      },
      totalFinishedMassKg: Number(
        ((((Math.PI * (hubOdMm * 0.5) ** 2 - Math.PI * (recPilotMm * 0.5) ** 2) * bossLenMm) / 1e9) * 7850).toFixed(3)
      ),
      totalRawStockMassKg: Number(
        (((Math.PI * (hubOdMm * 0.5) ** 2 * bossLenMm) / 1e9) * 7850).toFixed(3)
      ),
      heatTreatJaw: {
        alloyName: 'M2 / T15 High Speed Steel (Broach)',
        targetHrc: '63–65 HRC',
        preheatC: 'Commercial pre-ground HSS',
        austenitizeC: 'N/A (supplied hardened)',
        quenchMedium: 'N/A',
        temperSchedule: 'Do not regrind gullet heat-affected zone dry',
        distortionNote: alloySpec.speedNote,
      },
      heatTreatHousing: housingMat.heatTreat,
      bom,
      machiningOps,
      warnings,
    };
  }

  // =========================================================================
  // BRANCH 0B: T-SLOT AWKWARD-WORK CLAMPS, TOE DOGS & T-NUTS
  // =========================================================================
  if (input.toolId === 't-slot-clamps') {
    const warnings: string[] = [];
    const clampStyle: TSlotClampStyle = input.tslotClampStyle ?? 'swivel-toe-dog';
    const stdId: TSlotTableStandard = input.tslotTableStandard ?? 'din650-14mm';
    const stdSpec = TSLOT_TABLE_STANDARDS[stdId] ?? TSLOT_TABLE_STANDARDS['din650-14mm'];

    const slotAMm = Math.max(6, (input.tslotWidthA ?? stdSpec.throatAMm * fromMm) * toMm);
    const slotBMm = Math.max(slotAMm + 3, (input.tslotPocketWidthB ?? stdSpec.pocketBMm * fromMm) * toMm);
    const slotCMm = Math.max(4, (input.tslotLandHeightC ?? stdSpec.landCMm * fromMm) * toMm);
    const slotHMm = Math.max(slotCMm + 5, (input.tslotTotalDepthH ?? stdSpec.depthHMm * fromMm) * toMm);
    const studDiaMm = Math.max(5, (input.tslotStudDia ?? stdSpec.studDiaMm * fromMm) * toMm);

    const reachAMm = Math.max(10, (input.tslotReachArmA ?? 24 * fromMm) * toMm);
    const heelBMm = Math.max(12, (input.tslotHeelArmB ?? 38 * fromMm) * toMm);
    const bodyLenMm = Math.max(reachAMm + heelBMm + 14, (input.tslotBodyLength ?? 82 * fromMm) * toMm);
    const bodyWidthMm = Math.max(slotAMm + 10, (input.tslotBodyWidth ?? 28 * fromMm) * toMm);
    const workHeightMm = Math.max(8, (input.tslotWorkpieceHeight ?? 24 * fromMm) * toMm);
    const workShape: TSlotWorkpieceShape = input.tslotWorkpieceShape ?? 'tapered-wedge-casting';
    const workAlloy: TSlotWorkpieceAlloy = input.tslotWorkpieceAlloy ?? 'mild-steel';
    const workSpec = TSLOT_WORKPIECE_SPECS[workAlloy];

    const torqueNm = Math.max(10, input.tslotTorqueNm ?? stdSpec.defaultTorqueNm);
    const torqueFtLb = Number((torqueNm * 0.73756).toFixed(1));

    // Machined T-Nut sizing with real table shoulder & bed clearance
    const tnutNeckWidthMm = Math.max(4, slotAMm - 0.35);
    const tnutWingWidthMm = Math.max(slotAMm + 2, slotBMm - 0.8);
    const undercutHeightMm = Math.max(3, slotHMm - slotCMm);
    const tnutTotalHeightMm = Math.max(6, slotHMm - 1.0); // 1.0mm below table deck!
    const tnutWingHeightMm = Math.max(2.5, undercutHeightMm - 0.9);
    const tnutShoulderClearanceMm = Math.max(0.3, undercutHeightMm - tnutWingHeightMm);
    const tnutLengthMm = Math.max(22, Math.round(studDiaMm * 2.1));
    const minThreadEngagementMm = Math.max(studDiaMm * 1.15, tnutTotalHeightMm - 1.5);

    // Validation checks for T-Nut & Stud fitment
    if (studDiaMm >= tnutNeckWidthMm - 0.8) {
      warnings.push(
        `Stud Ø${fmtDim(studDiaMm, 2)} leaves thin thread wall in ${fmtDim(tnutNeckWidthMm, 2)} T-nut neck. Drop one thread size (e.g. M10 in 12mm slot) or check neck shear.`
      );
    }
    if (reachAMm > heelBMm * 1.15 && clampStyle === 'articulating-v-strap') {
      warnings.push(
        `Front reach arm A (${fmtDim(reachAMm, 1)}) exceeds rear heel B (${fmtDim(heelBMm, 1)}), dropping mechanical leverage below 47%. Move T-nut closer to the workpiece!`
      );
    }

    // Torque -> Stud Axial Preload: T = K * d * F (K = 0.18 lightly oiled blackened stud)
    const nutFactorK = 0.18;
    const studAxialTensionKN = Math.min(
      85,
      Math.max(2.5, torqueNm / (nutFactorK * (studDiaMm / 1000)) / 1000)
    );

    // Clamp-Style Force Transfer Physics
    let downwardToeAngleDeg = 7.0;
    let leverageRatio = 0.61;
    let noseClampForceKN = 0;
    let horizontalEdgeBiteKN = 0;
    let verticalPulldownForceKN = 0;

    if (clampStyle === 'swivel-toe-dog') {
      downwardToeAngleDeg = 7.5;
      const rampAngleRad = (18 * Math.PI) / 180;
      leverageRatio = Number((1 / Math.tan(rampAngleRad) * 0.42).toFixed(2)); // ~1.29x wedge edge gain
      horizontalEdgeBiteKN = studAxialTensionKN * leverageRatio * 0.78;
      verticalPulldownForceKN =
        horizontalEdgeBiteKN * Math.sin((downwardToeAngleDeg * Math.PI) / 180) +
        studAxialTensionKN * 0.25;
      noseClampForceKN = Math.hypot(horizontalEdgeBiteKN, verticalPulldownForceKN);
    } else if (clampStyle === 'eccentric-cam-edge') {
      downwardToeAngleDeg = 5.0;
      leverageRatio = 1.45; // 1.4mm cam lobe rise over 120deg hex turn
      const camRadialKN = Math.min(studAxialTensionKN * 1.45, (torqueNm / 0.011) * 0.34 / 1000);
      horizontalEdgeBiteKN = camRadialKN;
      verticalPulldownForceKN = camRadialKN * Math.sin((downwardToeAngleDeg * Math.PI) / 180) + 0.6;
      noseClampForceKN = Math.hypot(horizontalEdgeBiteKN, verticalPulldownForceKN);
    } else if (clampStyle === 'articulating-v-strap') {
      downwardToeAngleDeg = 3.5;
      leverageRatio = Number((heelBMm / (reachAMm + heelBMm)).toFixed(2));
      noseClampForceKN = studAxialTensionKN * leverageRatio;
      verticalPulldownForceKN = noseClampForceKN * 0.94;
      horizontalEdgeBiteKN = noseClampForceKN * 0.36;
    } else {
      // step-finger-wedge
      downwardToeAngleDeg = 6.0;
      leverageRatio = 1.55; // 30° cone screw spreading split serrated side jaws
      horizontalEdgeBiteKN = studAxialTensionKN * leverageRatio * 0.55;
      verticalPulldownForceKN =
        horizontalEdgeBiteKN * Math.sin((downwardToeAngleDeg * Math.PI) / 180) + 0.4;
      noseClampForceKN = Math.hypot(horizontalEdgeBiteKN, verticalPulldownForceKN);
    }

    const safeCuttingResistanceKN =
      horizontalEdgeBiteKN * 0.72 + verticalPulldownForceKN * workSpec.frictionCoeff;
    const referenceMillCutKN = 3.2; // typical manual Bridgeport roughing endmill cut load
    const safetyFactorVsCut = Number((safeCuttingResistanceKN / referenceMillCutKN).toFixed(2));

    if (safetyFactorVsCut < 1.5) {
      warnings.push(
        `Lateral cut resistance (${safeCuttingResistanceKN.toFixed(1)} kN) gives low safety margin (${safetyFactorVsCut}×) for roughing cuts. Increase torque, pair two clamps, or butt part against a solid T-slot stop block.`
      );
    }
    if (workShape === 'round-tube-bar' && clampStyle === 'step-finger-wedge') {
      warnings.push(
        `Flat split wedge jaws make only two tangent point contacts on round tube — switch to Articulating V-Jaw Strap or cut a 120° V-notch into the wedge jaw faces.`
      );
    }

    const bodyThickMm = Math.max(18, Math.round(studDiaMm * 1.75));
    const clampMassKg = Number(
      (((bodyLenMm * bodyWidthMm * bodyThickMm * 0.72) / 1e9) * 7850).toFixed(3)
    );
    const tnutMassKg = Number(
      (((tnutLengthMm * tnutWingWidthMm * tnutTotalHeightMm * 0.65) / 1e9) * 7850).toFixed(3)
    );

    const antiLiftNote =
      clampStyle === 'articulating-v-strap'
        ? `Keep strap level or heel ≤ ${fmtDim(1.5, 1)} higher than nose (Step Heel H = ${fmtDim(workHeightMm, 1)}); never clamp uphill.`
        : `${downwardToeAngleDeg.toFixed(1)}° downward-canted serrations convert horizontal bite (${horizontalEdgeBiteKN.toFixed(1)} kN) into ${verticalPulldownForceKN.toFixed(1)} kN pull-down against parallels.`;

    const bom: ToolBillItem[] = [
      {
        itemNo: 1,
        partName:
          clampStyle === 'swivel-toe-dog'
            ? 'Slotted Toe Clamp Body (18° Wedge Ramp)'
            : clampStyle === 'eccentric-cam-edge'
              ? 'T-Slot Eccentric Cam Riser Base'
              : clampStyle === 'articulating-v-strap'
                ? 'Gooseneck Slotted Strap Beam'
                : 'Split Wedge Clamp Body (30° Cone Bore)',
        qty: 1,
        material: housingMat.shortLabel,
        rawStockSize: `${fmtDim(bodyLenMm + 4, 0)} × ${fmtDim(bodyWidthMm + 3, 0)} × ${fmtDim(bodyThickMm + 3, 0)}`,
        finishedSize: `${fmtDim(bodyLenMm, 1)} × ${fmtDim(bodyWidthMm, 1)} × ${fmtDim(bodyThickMm, 1)}`,
        toleranceSpec: `Slot ${fmtDim(studDiaMm + 1.0, 2)} wide`,
        notes: 'Black oxide or Q&T to 42–46 HRC for shock & thread toughness.',
      },
      {
        itemNo: 2,
        partName:
          clampStyle === 'swivel-toe-dog'
            ? '7° Serrated Swivel Toe Jaw + Brass Pivot'
            : clampStyle === 'eccentric-cam-edge'
              ? 'Offset Hex Eccentric Cam Puck (1.4mm Throw)'
              : clampStyle === 'articulating-v-strap'
                ? 'Self-Aligning 120° V-Nose Rocker Pad'
                : 'Twin Outward-Biting Serrated Wedge Fingers',
        qty: clampStyle === 'step-finger-wedge' ? 2 : 1,
        material: jawMat.shortLabel,
        rawStockSize: `${fmtDim(bodyWidthMm + 4, 0)} × ${fmtDim(bodyWidthMm * 0.9, 0)} × ${fmtDim(18, 0)}`,
        finishedSize: `Matches ${fmtDim(bodyWidthMm, 1)} width`,
        toleranceSpec: `${downwardToeAngleDeg}° face / 0.05 mm pivot fit`,
        notes: `Hardened to ${jawMat.heatTreat.targetHrc}; add brass shim pad for aluminum.`,
      },
      {
        itemNo: 3,
        partName: `Machined T-Nut (${stdSpec.threadLabel})`,
        qty: 2,
        material: '4140 Chromoly (Q&T 42–46 HRC)',
        rawStockSize: `${fmtDim(tnutLengthMm + 4, 0)} × ${fmtDim(slotBMm + 2, 0)} × ${fmtDim(slotHMm + 2, 0)}`,
        finishedSize: `${fmtDim(tnutLengthMm, 1)}L × ${fmtDim(tnutWingWidthMm, 2)}W × ${fmtDim(tnutTotalHeightMm, 2)}H`,
        toleranceSpec: `Neck ${fmtDim(tnutNeckWidthMm, 2)} (-0.15 mm)`,
        notes: 'CRITICAL: Leave bottom 1.5 threads un-tapped/staked so stud cannot jack T-nut through cast-iron table!',
      },
      {
        itemNo: 4,
        partName:
          clampStyle === 'articulating-v-strap'
            ? 'Step-Block / Adjustable Heel Support'
            : 'Opposing Solid T-Slot Backstop Dog',
        qty: 1,
        material: '4140 / 1045 Steel',
        rawStockSize: `${fmtDim(42, 0)} × ${fmtDim(bodyWidthMm + 2, 0)} × ${fmtDim(workHeightMm + 4, 0)}`,
        finishedSize: `${fmtDim(workHeightMm, 1)} H`,
        toleranceSpec: 'Parallel within 0.03 mm',
        notes: 'Absorbs lateral cutter force so clamp only has to hold against fixed datum.',
      },
      {
        itemNo: 5,
        partName: `Class 10.9 / Grade 8 Clamp Stud, Spherical Washer & Flange Nut`,
        qty: 2,
        material: 'Alloy Steel (Black Oxide)',
        rawStockSize: `${stdSpec.threadLabel} × ${fmtDim(workHeightMm + bodyThickMm + slotHMm, 0)}L`,
        finishedSize: stdSpec.threadLabel,
        toleranceSpec: 'Min engagement ' + fmtDim(minThreadEngagementMm, 1),
        notes: 'Spherical washer pair eliminates stud bending on tilted straps.',
      },
    ];

    const machiningOps: MachiningStepSpec[] = [
      {
        opNumber: 'OP 10',
        operation: 'Mill Matched Table T-Nuts to Undercut Clearances',
        machine: 'Vertical Mill + Side/Dovetail or T-Slot Cutter',
        workholding: 'Machinist vise on parallels',
        datumAndTolerance: `Neck ${fmtDim(tnutNeckWidthMm, 2)} · Total H ${fmtDim(tnutTotalHeightMm, 2)} (1.0mm under deck)`,
        instruction: `Square blank to ${fmtDim(tnutWingWidthMm, 2)} × ${fmtDim(tnutTotalHeightMm, 2)} × ${fmtDim(tnutLengthMm, 1)}. Step-mill shoulders leaving wing thickness ${fmtDim(tnutWingHeightMm, 2)} and neck ${fmtDim(tnutNeckWidthMm, 2)}. Drill & tap ${stdSpec.threadLabel}, leaving the bottom 1.5 threads incomplete/staked as a stud stop.`,
      },
      {
        opNumber: 'OP 20',
        operation: 'Machine Clamp Body, Clearance Slot & Angled Ramp',
        machine: 'Vertical Mill (Manual / CNC)',
        workholding: 'Precision vise + angle sine bar / tilt head',
        datumAndTolerance: `Slot ${fmtDim(studDiaMm + 1.0, 2)} wide × ${fmtDim(bodyLenMm, 1)}L`,
        instruction:
          clampStyle === 'eccentric-cam-edge'
            ? `Mill stepped T-slot locator key (${fmtDim(tnutNeckWidthMm, 2)}) on bottom of riser base. Bore counterbored off-center cam journal and broach/mill 17mm or 19mm external hex onto the eccentric cam puck (1.4mm radial offset).`
            : `Plunge and mill ${fmtDim(studDiaMm + 1.0, 2)} elongated T-bolt slot. Tilt head to ${downwardToeAngleDeg}° / 18° wedge angle to cut mating ramp and drill pivot dowel bore Ø${fmtDim(Math.max(5, studDiaMm * 0.5), 2)} H7.`,
      },
      {
        opNumber: 'OP 30',
        operation:
          clampStyle === 'articulating-v-strap'
            ? 'Cut 120° Self-Aligning V-Jaw Cradle & Rocker Radius'
            : 'Cut 7° Downward-Biting Jaw Serrations (45° Dovetail / V-Mill)',
        machine: 'Vertical Mill + 60° or 90° Double-Angle Cutter',
        workholding: 'Tilted sine vise at ' + downwardToeAngleDeg + '°',
        datumAndTolerance: `Pitch ${fmtDim(1.5, 2)} · Depth ${fmtDim(0.6, 2)}`,
        instruction:
          clampStyle === 'articulating-v-strap'
            ? `Mill 120° V-groove across the hardened swivel nose pad so round tubing & uneven castings seat at two crisp tangent lines, then machine spherical rocker seat under the pivot pin.`
            : `Tilt jaw block ${downwardToeAngleDeg}° and step-cut horizontal bite serrations so every tooth drives the workpiece downward onto parallels as the clamp tightens.`,
      },
      {
        opNumber: 'OP 40',
        operation: 'Heat Treat T-Nuts (42–46 HRC) & Jaw Faces (' + jawMat.heatTreat.targetHrc + ')',
        machine: 'Heat-Treat Kiln & Agitated Oil Quench',
        workholding: 'Wire basket / stainless foil',
        datumAndTolerance: `T-Nut 42–46 HRC (tough) · Jaw ${jawMat.heatTreat.targetHrc}`,
        instruction: `Austenitize and quench per ${jawMat.heatTreat.alloyName} schedule; temper immediately. Chase T-nut threads with a plug tap after temper (do not clear the bottom safety stop thread!).`,
      },
      {
        opNumber: 'OP 50',
        operation: 'Test Fit in Table Slot & Torque Verification',
        machine: 'Mill Table Inspection',
        workholding: 'Direct T-slot assembly',
        datumAndTolerance: `Zero rock · Tightens cleanly at ${torqueNm} Nm (${torqueFtLb} ft·lb)`,
        instruction: `Slide T-nut down the mill slot by hand to confirm smooth travel with no drag. Seat awkward workpiece against Opposing Backstop Dog and tighten to ${torqueNm} Nm to verify zero part lift.`,
      },
    ];

    return {
      toolId: input.toolId,
      cartridgeCount: 1,
      totalSlidingBlocks: clampStyle === 'step-finger-wedge' ? 2 : 1,
      housingBlockWidth: rnd(bodyLenMm * fromMm),
      housingBlockHeight: rnd(bodyThickMm * fromMm),
      housingBlockDepth: rnd(bodyWidthMm * fromMm),
      jawHalfWidth: rnd(tnutWingWidthMm * fromMm),
      jawHalfHeight: rnd(tnutTotalHeightMm * fromMm),
      jawHalfDepth: rnd(tnutLengthMm * fromMm),
      wedgeRampRun: rnd(reachAMm * fromMm),
      wedgeRampRise: rnd(heelBMm * fromMm),
      wedgeSlopeRatio: leverageRatio,
      mechanicalAdvantage: leverageRatio,
      horizontalSlidePerStroke: rnd(1.4 * fromMm),
      recommendedRamForceKN: Number(noseClampForceKN.toFixed(2)),
      recommendedRamForceTons: Number((noseClampForceKN * 0.1124).toFixed(2)),
      effectiveJawClampKN: Number(horizontalEdgeBiteKN.toFixed(2)),
      serrationToothCountPerHalf: 6,
      springWireDia: 0,
      springFreeLength: 0,
      springSolidLength: 0,
      springCompressionTravel: 0,
      springBindClearance: 0,
      slidingFitClearance: `Neck ${fmtDim(tnutNeckWidthMm, 2)} in ${fmtDim(slotAMm, 2)} slot`,
      pinFitSpec: `${stdSpec.threadLabel} · ${torqueNm} Nm`,
      joggleHorizontalClearance: 0,
      joggleTransitionAngleDeg: downwardToeAngleDeg,
      joggleArcAllowance: 0,
      beadFemaleWidth: 0,
      beadFemaleDepth: 0,
      beadDrawStrainPct: 0,
      beadGuidePinDia: 0,
      tslotSummary: {
        clampStyle,
        tableStandardLabel: stdSpec.label,
        slotThroatA: rnd(slotAMm * fromMm, dec),
        slotUndercutWidthB: rnd(slotBMm * fromMm, dec),
        slotLandHeightC: rnd(slotCMm * fromMm, dec),
        slotTotalDepthH: rnd(slotHMm * fromMm, dec),
        tnutNeckWidth: rnd(tnutNeckWidthMm * fromMm, dec),
        tnutWingWidth: rnd(tnutWingWidthMm * fromMm, dec),
        tnutWingHeight: rnd(tnutWingHeightMm * fromMm, dec),
        tnutTotalHeight: rnd(tnutTotalHeightMm * fromMm, dec),
        tnutLength: rnd(tnutLengthMm * fromMm, dec),
        tnutShoulderClearance: rnd(tnutShoulderClearanceMm * fromMm, dec),
        studThreadLabel: stdSpec.threadLabel,
        minThreadEngagement: rnd(minThreadEngagementMm * fromMm, dec),
        leverageRatio,
        studAxialTensionKN: Number(studAxialTensionKN.toFixed(1)),
        noseClampForceKN: Number(noseClampForceKN.toFixed(1)),
        horizontalEdgeBiteKN: Number(horizontalEdgeBiteKN.toFixed(1)),
        verticalPulldownForceKN: Number(verticalPulldownForceKN.toFixed(1)),
        downwardToeAngleDeg,
        recommendedTighteningTorqueNm: torqueNm,
        recommendedTighteningTorqueFtLb: torqueFtLb,
        safeCuttingResistanceKN: Number(safeCuttingResistanceKN.toFixed(1)),
        safetyFactorVsCut,
        recommendedStepHeelHeight: rnd(workHeightMm * fromMm, dec),
        antiLiftCheckNote: antiLiftNote,
        marProtectionNote: workSpec.marRiskNote,
      },
      totalFinishedMassKg: Number((clampMassKg + tnutMassKg * 2).toFixed(3)),
      totalRawStockMassKg: Number(((clampMassKg + tnutMassKg * 2) * 1.38).toFixed(3)),
      heatTreatJaw: jawMat.heatTreat,
      heatTreatHousing: JAW_MATERIAL_SPECS['chromoly-4140'].heatTreat,
      bom,
      machiningOps,
      warnings,
    };
  }

  // =========================================================================
  // BRANCH 0C: SHEET METAL FOLDER / BOX & PAN BRAKE
  // =========================================================================
  if (input.toolId === 'sheet-metal-folder') {
    const warnings: string[] = [];
    const style: SheetFolderStyle = input.folderStyle ?? 'box-and-pan';
    const alloy: SheetFolderAlloy = input.folderMaterialAlloy ?? 'mild-steel';
    const bendW_mm = Math.max(250, Math.min(1850, (input.folderBendWidth ?? 610 * fromMm) * toMm));
    const maxT_mm = Math.max(0.6, Math.min(4.0, (input.folderMaxThickness ?? 1.6 * fromMm) * toMm));
    const angleLegMm = Math.max(40, Math.min(110, (input.folderBeamAngleSize ?? 65 * fromMm) * toMm));
    const angleThickMm = Math.max(6, Math.round(angleLegMm * 0.12));
    const trussDropMm = Math.max(25, Math.min(140, (input.folderTrussDepth ?? 65 * fromMm) * toMm));
    const pinDiaMm = Math.max(12, Math.min(30, (input.folderHingePinDia ?? 16 * fromMm) * toMm));
    const handleLenMm = Math.max(300, Math.min(900, (input.folderHandleLength ?? 500 * fromMm) * toMm));
    const braceType: SheetFolderBraceType = input.folderBraceType ?? 'angle-iron-truss';
    const braceAngleLegMm = Math.max(25, Math.min(80, (input.folderBraceAngleSize ?? 40 * fromMm) * toMm));
    const braceAngleThickMm = Math.max(4, Math.round(braceAngleLegMm * 0.125));
    const braceAreaMm2 = 2 * braceAngleLegMm * braceAngleThickMm - braceAngleThickMm * braceAngleThickMm;

    const utsMPa = alloy === 'stainless-304' ? 585 : alloy === 'aluminum-5052' ? 215 : 400;
    const matLabel =
      alloy === 'stainless-304'
        ? '304 Stainless Steel'
        : alloy === 'aluminum-5052'
          ? '5052-H32 Aluminum'
          : 'CR4 / 1018 Mild Steel';

    const effectiveArmMm = Math.max(10, 7.5 * maxT_mm);
    const bendForceKN = (1.33 * utsMPa * bendW_mm * maxT_mm * maxT_mm) / (1000 * effectiveArmMm);
    const setbackMm = maxT_mm * 1.6;

    // Un-trussed equal-angle beam Ixx (~0.135 * a^3 * t) vs trussed leaf & braced upper clamp beam
    const iAngleMm4 = 0.135 * Math.pow(angleLegMm, 3) * angleThickMm;
    const trussRodDiaMm = bendW_mm > 900 ? 16 : 12;
    const rodAreaMm2 = Math.PI * (trussRodDiaMm * 0.5) ** 2;
    const iTrussMm4 =
      braceType === 'angle-iron-truss'
        ? iAngleMm4 + braceAreaMm2 * trussDropMm * trussDropMm * 0.92
        : iAngleMm4 + rodAreaMm2 * trussDropMm * trussDropMm * 0.85;

    const clampCarrierW_mm = angleLegMm * 0.7;
    const clampCarrierH_mm = angleLegMm * 0.65;
    const iClampBaseMm4 = (clampCarrierW_mm * Math.pow(clampCarrierH_mm, 3)) / 12;
    const upperTrussH_mm = trussDropMm * 0.9;
    const iClampBracedMm4 =
      braceType === 'angle-iron-truss'
        ? iClampBaseMm4 + braceAreaMm2 * upperTrussH_mm * upperTrussH_mm * 0.92
        : iClampBaseMm4;

    const steelE = 205000;
    const spanMm = bendW_mm + 40;
    const loadN = bendForceKN * 1000;
    const untrussDeflMm = (5 * loadN * Math.pow(spanMm, 3)) / (384 * steelE * iAngleMm4);
    const trussDeflMm = (5 * loadN * Math.pow(spanMm, 3)) / (384 * steelE * iTrussMm4);
    const unbracedClampDeflMm = (5 * loadN * 0.85 * Math.pow(spanMm, 3)) / (384 * steelE * iClampBaseMm4);
    const clampDeflMm = (5 * loadN * 0.85 * Math.pow(spanMm, 3)) / (384 * steelE * iClampBracedMm4);

    // Handle pull force (two lift handles splitting torque)
    const bendMomentNmm = loadN * effectiveArmMm * 0.5;
    const handlePullN = Math.round(bendMomentNmm / handleLenMm / 2);

    // Hinge pin shear (2 pins, double shear = 4 planes in 4140 pin)
    const pinAreaMm2 = Math.PI * (pinDiaMm * 0.5) ** 2;
    const pinShearCapN = 4 * pinAreaMm2 * 360;
    const pinShearFos = Number((pinShearCapN / Math.max(500, loadN * 0.7)).toFixed(1));

    const minFingerMm = Math.max(25, Math.min(120, (input.folderMinFingerWidth ?? 40 * fromMm) * toMm));

    // Graduated Box & Pan finger breakdown with varied sizes >= minFingerMm
    // Maximizes combinable pan widths while preserving clamping bolt edge distance & anti-twist stiffness
    const roundStep5 = (v: number) => Math.max(Math.round(minFingerMm), Math.round(v / 5) * 5);
    const fingersMm: number[] = [];
    if (style === 'box-and-pan') {
      const ratios = [1.0, 1.25, 1.625, 2.0, 2.5, 3.125, 3.75, 5.0, 6.25];
      const candidatesMm: number[] = [];
      for (const ratio of ratios) {
        const val =
          unit === 'in'
            ? Math.max(minFingerMm, Math.round((minFingerMm * fromMm * ratio) * 4) / 4 * 25.4)
            : roundStep5(minFingerMm * ratio);
        const rVal = Math.round(val);
        if (!candidatesMm.includes(rVal)) candidatesMm.push(rVal);
      }

      let rem = Math.round(bendW_mm);
      for (const w of candidatesMm) {
        if (Math.abs(rem - w) <= 3) {
          fingersMm.push(rem);
          rem = 0;
          break;
        }
        if (rem - w >= minFingerMm - 1) {
          fingersMm.push(w);
          rem -= w;
        }
      }
      // Fill any large remaining span (e.g. 900-1850mm brakes) without dropping below minFingerMm
      let guard = 0;
      while (rem >= minFingerMm * 2 && guard < 24) {
        guard++;
        let placed = false;
        for (const w of candidatesMm.slice().reverse()) {
          if (rem - w >= minFingerMm - 1 || Math.abs(rem - w) <= 3) {
            const take = Math.abs(rem - w) <= 3 ? rem : w;
            fingersMm.push(take);
            rem -= take;
            placed = true;
            break;
          }
        }
        if (!placed) break;
      }
      if (rem >= minFingerMm - 1) {
        fingersMm.push(rem);
      } else if (rem > 0) {
        if (fingersMm.length > 0) {
          fingersMm[fingersMm.length - 1] += rem;
        } else {
          fingersMm.push(rem);
        }
      }
      fingersMm.sort((a, b) => a - b);
    } else {
      fingersMm.push(Math.round(bendW_mm));
    }

    const fingerWidths = fingersMm.map((f) => rnd(f * fromMm, unit === 'in' ? 2 : 0));
    const fingerLayoutLabel =
      style === 'box-and-pan'
        ? fingerWidths.map((w) => `${w}`).join(' + ') + ` ${unit} (${fingersMm.length} varied fingers)`
        : `1× Full ${fmtDim(bendW_mm, 0)} Solid Nose Bar`;

    const narrowFingers = fingersMm.filter((f) => f < 55).length;
    const fingerClampingNote =
      style === 'box-and-pan'
        ? narrowFingers > 0
          ? `${narrowFingers} narrow finger${narrowFingers > 1 ? 's' : ''} (<${fmtDim(55, 0)}): 1× M12 bolt + rear carrier step shoulder · ≥${fmtDim(55, 0)}: 2× M10 cap screws`
          : `All ${fingersMm.length} fingers ≥${fmtDim(55, 0)} accept twin M10 cap screws (zero rotational twist)`
        : 'Continuous clamp bar bolted every 150 mm along top carrier';

    if (style === 'box-and-pan' && minFingerMm < 38) {
      warnings.push(
        `Minimum finger width (${fmtDim(minFingerMm, 1)}) is below the practical 40 mm clamp floor; single-bolt fingers narrower than 40 mm twist under corner folds unless seated in a milled keyway shoulder.`
      );
    }
    if (style === 'box-and-pan' && maxT_mm >= 2.0 && minFingerMm < 45) {
      warnings.push(
        `Folding ${fmtDim(maxT_mm, 2)} thick sheet on a narrow ${fmtDim(minFingerMm, 0)} finger concentrates >${((bendForceKN / bendW_mm) * minFingerMm).toFixed(1)} kN on one clamp bolt; use 45–50 mm minimum width or heat-treated 4140 fingers.`
      );
    }

    if (trussDeflMm > 0.65) {
      warnings.push(
        `Midspan leaf bow reaches ${fmtDim(trussDeflMm, 2)} under full ${fmtDim(maxT_mm, 2)} load; increase truss depth above ${fmtDim(trussDropMm, 0)} or step up angle iron leg size.`
      );
    }
    if (braceType === 'tension-rod' && clampDeflMm > 0.6) {
      warnings.push(
        `Unbraced upper clamp beam deflects ${fmtDim(clampDeflMm, 2)} upward at midspan; switch to the Angle-Iron Triangular Brace + Central Vertical Strut to eliminate center clamp lift.`
      );
    }
    if (handlePullN > 280) {
      warnings.push(
        `Handle pull effort (${handlePullN} N per arm) is heavy for manual folding; lengthen lift handles to ≥ ${fmtDim(handleLenMm * 1.25, 0)} or add rear counterweight.`
      );
    }
    if (pinShearFos < 3.0) {
      warnings.push(
        `Hinge pin safety factor (${pinShearFos}×) is low for shock folding; upgrade hinge pins to Ø${fmtDim(pinDiaMm + 4, 0)} 4140.`
      );
    }

    const bedBeamSpec = `${fmtDim(angleLegMm + 10, 0)}×${fmtDim(angleLegMm + 10, 0)}×${fmtDim(angleThickMm, 0)} Angle + ${fmtDim(angleLegMm + 15, 0)}×${fmtDim(Math.round(angleLegMm * 0.55), 0)} Channel`;
    const braceSpec =
      braceType === 'angle-iron-truss'
        ? `${fmtDim(braceAngleLegMm, 0)}×${fmtDim(braceAngleLegMm, 0)}×${fmtDim(braceAngleThickMm, 0)} Angle Triangle + Center Vertical Strut`
        : `Ø${fmtDim(trussRodDiaMm, 0)} Tension Rod + Kingpost (Leaf Only)`;
    const leafBeamSpec =
      braceType === 'angle-iron-truss'
        ? `${fmtDim(angleLegMm, 0)}×${fmtDim(angleLegMm, 0)}×${fmtDim(angleThickMm, 0)} Angle + Welded Angle-Iron Triangle`
        : `${fmtDim(angleLegMm, 0)}×${fmtDim(angleLegMm, 0)}×${fmtDim(angleThickMm, 0)} Angle + Ø${fmtDim(trussRodDiaMm, 0)} Truss`;
    const maxBoxReturnMm = Math.round(angleLegMm * 1.15);

    const braceMassKg =
      braceType === 'angle-iron-truss'
        ? (bendW_mm * 2.2 * braceAreaMm2 * 7.85e-6)
        : 1.4;
    const massBaseKg = ((bendW_mm * angleLegMm * 2 * angleThickMm * 2.2) / 1e9) * 7850;
    const massTotalKg = Number((massBaseKg + braceMassKg + (style === 'box-and-pan' ? bendW_mm * 0.018 : bendW_mm * 0.012) + 8.5).toFixed(1));

    const diagBraceLenMm = Math.round(Math.hypot(bendW_mm * 0.48, trussDropMm));

    const bom: ToolBillItem[] = [
      {
        itemNo: 1,
        partName: 'Stationary Bed Angle & Backing Spine Channel',
        qty: 1,
        material: 'Mild Steel S355 / A36',
        rawStockSize: `${fmtDim(bendW_mm + 90, 0)}L × ${bedBeamSpec}`,
        finishedSize: `Working span ${fmtDim(bendW_mm, 0)} + 45mm hinge ears`,
        toleranceSpec: '±0.25 mm top edge straightness',
        notes: 'Stitch-weld channel behind angle iron alternating sides to avoid thermal banana bow',
      },
      {
        itemNo: 2,
        partName:
          braceType === 'angle-iron-truss'
            ? 'Folding Leaf Angle + Under-Leaf Angle-Iron Triangular Brace'
            : 'Folding Leaf Angle + Under-Leaf Tension Truss Rod',
        qty: 1,
        material:
          braceType === 'angle-iron-truss'
            ? `A36 Angle + ${fmtDim(braceAngleLegMm, 0)}×${fmtDim(braceAngleLegMm, 0)}×${fmtDim(braceAngleThickMm, 0)} Angle Triangle`
            : 'A36 Angle + Ø' + fmtDim(trussRodDiaMm, 0) + ' Threaded Truss',
        rawStockSize:
          braceType === 'angle-iron-truss'
            ? `${fmtDim(bendW_mm + 40, 0)}L leaf + 2×${fmtDim(diagBraceLenMm, 0)}L diagonals + ${fmtDim(trussDropMm, 0)} center strut`
            : `${fmtDim(bendW_mm + 40, 0)}L × ${fmtDim(angleLegMm, 0)}×${fmtDim(angleThickMm, 0)} + ${fmtDim(trussDropMm, 0)} kingpost`,
        finishedSize: `Clear gap ${fmtDim(setbackMm, 2)} behind hinge axis`,
        toleranceSpec: 'Top edge coplanar to bed within 0.20 mm',
        notes:
          braceType === 'angle-iron-truss'
            ? `Triangular angle-iron truss + vertical center brace cuts leaf bow from ${fmtDim(untrussDeflMm, 2)} to ${fmtDim(trussDeflMm, 2)}`
            : `Center kingpost turnbuckle preloads leaf flat; cuts bow from ${fmtDim(untrussDeflMm, 2)} to ${fmtDim(trussDeflMm, 2)}`,
      },
      {
        itemNo: 3,
        partName: style === 'box-and-pan' ? 'Segmented Beveled Clamping Fingers' : 'Full-Length Beveled Clamp Blade',
        qty: style === 'box-and-pan' ? fingersMm.length : 1,
        material: '4140 Pre-Hard (28–32 HRC) or 1045 Steel',
        rawStockSize: `${fmtDim(bendW_mm, 0)} total × ${fmtDim(55, 0)}W × ${fmtDim(12, 0)}T`,
        finishedSize: `${fingerLayoutLabel} (45° nose bevel, R${fmtDim(Math.max(0.8, maxT_mm), 1)} edge)`,
        toleranceSpec: 'Coplanar clamping lip ±0.10 mm',
        notes: style === 'box-and-pan' ? 'M10/M12 slotted cap screws let fingers slide out for 4-sided box returns' : 'Reinforce top with bolted RHS clamp carrier bar',
      },
      {
        itemNo: 4,
        partName: 'Precision Weld-On Hinge Sleeves & 4140 Pivot Pins',
        qty: 2,
        material: '4140 Pin + 1020 DOM Bushing Sleeve',
        rawStockSize: `Pin Ø${fmtDim(pinDiaMm, 1)} × ${fmtDim(65, 0)}L · Sleeve ID H7`,
        finishedSize: 'Coaxial with bed corner edge',
        toleranceSpec: 'Align on common Ø' + fmtDim(pinDiaMm, 1) + ' ground rod before tacking!',
        notes: 'CRITICAL: Pivot centerline must lie tangent to top bed corner + 0.5×T clearance',
      },
      {
        itemNo: 5,
        partName: 'Dual Lift Handles & Eccentric Hold-Down Cam Levers',
        qty: 2,
        material: '25×4 mm Tube Handles + M16 Clamp Screws',
        rawStockSize: `Handles ${fmtDim(handleLenMm, 0)}L + 2× Hold-Down Cams`,
        finishedSize: 'Welded to outer leaf gussets',
        toleranceSpec: '125° max fold arc',
        notes: 'Optional bolted counterweights reduce lifting effort on 16ga full-width bends',
      },
      {
        itemNo: 6,
        partName:
          braceType === 'angle-iron-truss'
            ? 'Upper Clamp Carrier + Angle-Iron Triangular Truss & Center Strut'
            : 'Upper Clamp Carrier Beam (Unbraced)',
        qty: 1,
        material:
          braceType === 'angle-iron-truss'
            ? `S355 Carrier + ${fmtDim(braceAngleLegMm, 0)}×${fmtDim(braceAngleLegMm, 0)}×${fmtDim(braceAngleThickMm, 0)} Angle Truss`
            : 'S355 Heavy Bar / Channel',
        rawStockSize:
          braceType === 'angle-iron-truss'
            ? `${fmtDim(bendW_mm + 30, 0)}L carrier + 2×${fmtDim(diagBraceLenMm, 0)}L angle diagonals + ${fmtDim(upperTrussH_mm, 0)} vertical brace`
            : `${fmtDim(bendW_mm + 30, 0)}L × ${fmtDim(clampCarrierH_mm, 0)}×${fmtDim(clampCarrierW_mm, 0)} bar`,
        finishedSize:
          braceType === 'angle-iron-truss'
            ? `Triangular bridge height ${fmtDim(upperTrussH_mm, 0)} (bow ${fmtDim(clampDeflMm, 2)})`
            : `Single span beam (bow ${fmtDim(clampDeflMm, 2)})`,
        toleranceSpec: 'Stitch-weld diagonals symmetrically from center vertical strut outward',
        notes:
          braceType === 'angle-iron-truss'
            ? `Cuts upper clamp center lift from ${fmtDim(unbracedClampDeflMm, 2)} to ${fmtDim(clampDeflMm, 2)} without blocking box returns`
            : 'Consider adding an angle-iron triangle brace on top to stop middle finger lift',
      },
    ];

    const machiningOps: MachiningStepSpec[] = [
      {
        opNumber: 'OP 10',
        operation: 'Weld Bed Beam, Leaf & Angle-Iron Triangular Truss Braces',
        machine: 'MIG/Stick Welder + Straightedge',
        workholding: 'Clamp beams flat on welding table; tack vertical center struts at 90° first',
        datumAndTolerance: `Straightness ≤ 0.25 mm over ${fmtDim(bendW_mm, 0)}`,
        instruction:
          braceType === 'angle-iron-truss'
            ? `Stitch-weld the backing channel to the bed angle. On both the upper clamp carrier and under-leaf, weld the central vertical ${fmtDim(braceAngleLegMm, 0)}×${fmtDim(braceAngleLegMm, 0)} angle-iron brace at midspan, then miter-fit and weld the two diagonal angle-iron legs from the apex down to each end to lock a rigid triangular truss.`
            : `Stitch-weld the backing channel to the stationary bed angle alternating short 50 mm runs center-outward. Add the ${fmtDim(trussDropMm, 0)} center kingpost and tension rod under the folding leaf.`,
      },
      {
        opNumber: 'OP 20',
        operation: 'Line-Bore & Align Twin End Hinge Ears on Common Bar',
        machine: 'Drill Press / Mill + Long Ground Alignment Rod',
        workholding: 'Slide both left & right hinge bushings onto one full-length Ø' + fmtDim(pinDiaMm, 1) + ' rod',
        datumAndTolerance: 'Coaxiality ≤ 0.15 mm end-to-end',
        instruction: `Clamp a ${fmtDim(maxT_mm, 2)} shim between the bed face and leaf face, run one continuous alignment rod through all 4 hinge ears so pivot center aligns flush with bed corner, then tack and weld.`,
      },
      {
        opNumber: 'OP 30',
        operation: style === 'box-and-pan' ? 'Bevel & Segment Box-and-Pan Clamping Fingers' : 'Machine 45° Clamp Nose Bevel & Slot Carrier',
        machine: 'Vertical Mill / Angle Grinder + Bandsaw',
        workholding: '45° sine vise or tilting fixture',
        datumAndTolerance: `45° nose bevel · R${fmtDim(Math.max(0.8, maxT_mm), 1)} bend radius`,
        instruction: style === 'box-and-pan'
          ? `Mill the 45° front relief bevel along one full bar first so all fingers match height, drill & tap M10/M12 mounting holes, then saw into ${fingerLayoutLabel}.`
          : `Mill a continuous 45° nose clearance angle on the clamp bar and stone a smooth R${fmtDim(Math.max(0.8, maxT_mm), 1)} radius along the bending lip.`,
      },
      {
        opNumber: 'OP 40',
        operation: 'Assemble Clamping Cam Hold-Downs & Setback Adjusters',
        machine: 'Bench Assembly',
        workholding: 'Bolted end towers with slotted M12 setback adjusters',
        datumAndTolerance: `Setback ${fmtDim(setbackMm, 2)} behind fold line`,
        instruction:
          braceType === 'angle-iron-truss'
            ? `Set clamp blade setback to ${fmtDim(setbackMm, 2)} (1.6× sheet gauge) for crisp 90° folds; verify upper and lower triangular angle-iron trusses keep middle and end bend angles identical.`
            : `Set clamp blade setback to ${fmtDim(setbackMm, 2)} (1.6× sheet gauge) for crisp 90° folds, tighten leaf truss turnbuckle until a test bend checks identical angle at ends and center.`,
      },
    ];

    return {
      toolId: input.toolId,
      cartridgeCount: 1,
      totalSlidingBlocks: style === 'box-and-pan' ? fingersMm.length : 1,
      housingBlockWidth: rnd(bendW_mm * fromMm, 1),
      housingBlockHeight: rnd((angleLegMm + trussDropMm) * fromMm, 1),
      housingBlockDepth: rnd(angleLegMm * 2.5 * fromMm, 1),
      jawHalfWidth: rnd(bendW_mm * fromMm, 1),
      jawHalfHeight: rnd(angleLegMm * fromMm, 1),
      jawHalfDepth: rnd(trussDropMm * fromMm, 1),
      wedgeRampRun: rnd(setbackMm * fromMm, dec),
      wedgeRampRise: rnd(trussDeflMm * fromMm, dec),
      wedgeSlopeRatio: Number((untrussDeflMm / Math.max(0.01, trussDeflMm)).toFixed(1)),
      mechanicalAdvantage: Number((handleLenMm / effectiveArmMm).toFixed(1)),
      horizontalSlidePerStroke: rnd(setbackMm * fromMm, dec),
      recommendedRamForceKN: Number(bendForceKN.toFixed(1)),
      recommendedRamForceTons: Number((bendForceKN * 0.1124).toFixed(2)),
      effectiveJawClampKN: Number((bendForceKN * 1.15).toFixed(1)),
      serrationToothCountPerHalf: fingersMm.length,
      springWireDia: 0,
      springFreeLength: 0,
      springSolidLength: 0,
      springCompressionTravel: 0,
      springBindClearance: 0,
      slidingFitClearance: `Setback ${fmtDim(setbackMm, 2)}`,
      pinFitSpec: `Ø${fmtDim(pinDiaMm, 1)} 4140 Hinge Pins`,
      joggleHorizontalClearance: 0,
      joggleTransitionAngleDeg: 125,
      joggleArcAllowance: 0,
      beadFemaleWidth: 0,
      beadFemaleDepth: 0,
      beadDrawStrainPct: 0,
      beadGuidePinDia: 0,
      sheetFolderSummary: {
        folderStyle: style,
        bendWidth: rnd(bendW_mm * fromMm, unit === 'in' ? 2 : 0),
        maxSheetThickness: rnd(maxT_mm * fromMm, dec),
        materialLabel: matLabel,
        bedBeamSpec,
        leafBeamSpec,
        braceType,
        braceSpec,
        fingerCount: style === 'box-and-pan' ? fingersMm.length : 1,
        minFingerWidth: rnd(minFingerMm * fromMm, unit === 'in' ? 2 : 0),
        fingerWidths,
        fingerLayoutLabel,
        fingerClampingNote,
        setbackOffset: rnd(setbackMm * fromMm, dec),
        estimatedBendForceKN: Number(bendForceKN.toFixed(1)),
        leafCenterDeflection: rnd(trussDeflMm * fromMm, unit === 'in' ? 3 : 2),
        untrussedDeflection: rnd(untrussDeflMm * fromMm, unit === 'in' ? 3 : 2),
        clampCenterDeflection: rnd(clampDeflMm * fromMm, unit === 'in' ? 3 : 2),
        unbracedClampDeflection: rnd(unbracedClampDeflMm * fromMm, unit === 'in' ? 3 : 2),
        handlePullForceN: handlePullN,
        hingePinShearSafety: pinShearFos,
        maxBoxReturnDepth: rnd(maxBoxReturnMm * fromMm, 1),
      },
      totalFinishedMassKg: massTotalKg,
      totalRawStockMassKg: Number((massTotalKg * 1.12).toFixed(1)),
      heatTreatJaw: {
        alloyName: '4140 Pre-Hard (28–32 HRC Fingers)',
        targetHrc: '28–32 HRC (Pre-Hard)',
        preheatC: 'None required',
        austenitizeC: 'Use pre-hardened 4140 or normalize A36',
        quenchMedium: 'N/A',
        temperSchedule: 'Stress-free structural weldment',
        distortionNote: 'Stitch-weld bed & leaf beams symmetrically to maintain < 0.25 mm straightness.',
      },
      heatTreatHousing: JAW_MATERIAL_SPECS['chromoly-4140'].heatTreat,
      bom,
      machiningOps,
      warnings,
    };
  }

  // =========================================================================
  // BRANCH 0D: MANUAL 3-ROLL RING, BAR & TUBE ROLLER
  // =========================================================================
  if (input.toolId === 'ring-roller') {
    const warnings: string[] = [];
    const profileMode: RingRollerProfileMode = input.rollerProfileMode ?? 'flat-bar-rod';
    const driveType: RingRollerDriveType = input.rollerDriveType ?? 'chain-coupled';
    const shaftDiaMm = Math.max(16, Math.min(45, (input.rollerShaftDia ?? 25 * fromMm) * toMm));
    const spanMm = Math.max(120, Math.min(360, (input.rollerLowerSpan ?? 200 * fromMm) * toMm));
    const rollOD_mm = Math.max(shaftDiaMm + 24, Math.min(115, (input.rollerRollOD ?? 70 * fromMm) * toMm));
    const workW_mm = Math.max(10, Math.min(75, (input.rollerWorkWidth ?? 40 * fromMm) * toMm));
    const workT_mm = Math.max(1.2, Math.min(16, (input.rollerWorkThickness ?? 6 * fromMm) * toMm));
    const screwDiaMm = Math.max(14, Math.min(36, (input.rollerScrewDia ?? 20 * fromMm) * toMm));

    // Geometric minimum ring diameter based on pyramid roll collision clearance
    const halfSpan = spanMm * 0.5;
    const rollR = rollOD_mm * 0.5;
    const workH_mm = profileMode === 'flat-bar-rod' ? workT_mm : workW_mm;
    const y0 = rollOD_mm + workH_mm;

    let minNeutralRadMm = Math.max(spanMm * 0.65, rollOD_mm * 1.4, workH_mm * 4.5);
    let bestTravelMm = 30;
    for (let R = rollOD_mm * 1.2; R <= spanMm * 3; R += 1) {
      const outerC = R + workH_mm * 0.5 + rollR;
      const innerC = R - workH_mm * 0.5 - rollR;
      if (outerC <= halfSpan + 1 || innerC <= 5) continue;
      const yc = Math.sqrt(outerC * outerC - halfSpan * halfSpan);
      const yTop = yc - innerC;
      const centerDist = Math.hypot(halfSpan, yTop);
      if (centerDist >= rollOD_mm + 4) {
        minNeutralRadMm = R;
        bestTravelMm = Math.max(12, y0 - yTop);
        break;
      }
    }
    const minRingOD_mm = minNeutralRadMm * 2 + workH_mm;

    // Section plastic modulus & pinch force
    let zpMm3 = 0;
    if (profileMode === 'flat-bar-rod') {
      zpMm3 = (workW_mm * workT_mm * workT_mm) / 4;
    } else if (profileMode === 'square-tube') {
      const inner = Math.max(2, workW_mm - 2 * workT_mm);
      zpMm3 = (Math.pow(workW_mm, 3) - Math.pow(inner, 3)) / 4;
    } else {
      const ro = workW_mm * 0.5;
      const ri = Math.max(1, ro - workT_mm);
      zpMm3 = (4 / 3) * (Math.pow(ro, 3) - Math.pow(ri, 3));
    }
    const sigmaY = 310; // MPa mild structural steel / ERW tube
    const plasticMomentNmm = sigmaY * zpMm3;
    const pinchForceKN = Math.max(1.8, (4 * plasticMomentNmm * 1.25) / (1000 * spanMm));

    // Shaft bending stress check (cheek-to-cheek span = workW_mm + 46mm bearing spacing)
    const bearingSpanMm = workW_mm + 46;
    const shaftMomentNmm = (pinchForceKN * 1000 * bearingSpanMm) / 4;
    const shaftSectionMod = (Math.PI * Math.pow(shaftDiaMm, 3)) / 32;
    const shaftStressMPa = shaftMomentNmm / shaftSectionMod;
    const shaftSafety = Number((520 / Math.max(10, shaftStressMPa)).toFixed(2));

    // Manual crank torque at lower roll drive shaft
    const crankTorqueNm = Number(
      Math.max(12, (pinchForceKN * 1000 * 0.08 * (rollR / 1000)) + (plasticMomentNmm / 1000) * 0.65).toFixed(1)
    );
    const cheekThickMm = shaftDiaMm >= 30 ? 15 : 12;
    const bearingSpec =
      shaftDiaMm <= 20
        ? 'UCF204 (20mm) 4-Bolt Flange × 6'
        : shaftDiaMm <= 25.5
          ? 'UCF205 (25mm / 1") 4-Bolt Flange × 6'
          : shaftDiaMm <= 30.5
            ? 'UCF206 (30mm) 4-Bolt Flange × 6'
            : 'UCF207 (35mm / 1-1/4") Flange × 6';
    const sprocketSpec =
      driveType === 'chain-coupled'
        ? '2× 15T #40 (08B) Sprockets + Tension Idler'
        : '2× Mod-3 18T Spur Gears + Idler Pinion';

    if (shaftSafety < 1.8) {
      warnings.push(
        `Drive shaft safety factor (${shaftSafety}×) is marginal under ${pinchForceKN.toFixed(1)} kN pinch load; upgrade shafting to Ø${fmtDim(shaftDiaMm + 5, 0)} 4140 or reduce stock thickness.`
      );
    }
    if (profileMode !== 'flat-bar-rod' && workT_mm / workW_mm < 0.06) {
      warnings.push(
        `Thin-wall tube (${fmtDim(workT_mm, 1)} wall on ${fmtDim(workW_mm, 1)}) may wrinkle inside the bend unless using closely fitted grooved rolls.`
      );
    }
    if (crankTorqueNm > 95) {
      warnings.push(
        `Cranking torque (${crankTorqueNm} Nm) exceeds comfortable single-arm effort; add a 2:1 chain reduction or ≥ ${fmtDim(350, 0)} crank handle radius.`
      );
    }

    const massKg = Number(
      (
        (2 * (spanMm + 110) * 190 * cheekThickMm * 7850) / 1e9 +
        (3 * Math.PI * rollR * rollR * (workW_mm + 16) * 7850) / 1e9 +
        8.5
      ).toFixed(1)
    );

    const bom: ToolBillItem[] = [
      {
        itemNo: 1,
        partName: 'Open-Top Stepped Side Cheek Plates + Narrow Bolted Acme Bridge',
        qty: 2,
        material: 'Mild Steel Plate',
        rawStockSize: `${fmtDim(spanMm + 120, 0)} × ${fmtDim(210, 0)} × ${fmtDim(cheekThickMm, 0)}`,
        finishedSize: `Lower centers ${fmtDim(spanMm, 0)} · Open outer shoulders · Center tower slot ${fmtDim(bestTravelMm + 20, 0)}`,
        toleranceSpec: 'Match-drill both plates clamped together (±0.15 mm)',
        notes: 'Keep outer shoulders low & bridge narrow at center tower so full 360° rings sweep clear; unbolt bridge to lift off closed rings',
      },
      {
        itemNo: 2,
        partName: 'Precision Ground Drive & Pinch Roll Shafts (Keyed)',
        qty: 3,
        material: '1045 TG&P or 4140 Shafting',
        rawStockSize: `Ø${fmtDim(shaftDiaMm, 1)} × ${fmtDim(workW_mm + 160, 0)}L`,
        finishedSize: `Keyway + snap-ring grooves for ${bearingSpec.split(' ')[0]}`,
        toleranceSpec: 'h6 bearing fit · Safety factor ' + shaftSafety + '×',
        notes: 'Extend 1 lower shaft +90 mm for hand crank / 2:1 drive hub',
      },
      {
        itemNo: 3,
        partName:
          profileMode === 'flat-bar-rod'
            ? 'Turned Flat-Bar & Rod Work Rolls (With Edge Collars)'
            : profileMode === 'square-tube'
              ? 'Grooved Square-Tube Rollers (3-Piece Split Dies)'
              : 'Radiused Round-Tube Grooved Rollers',
        qty: 3,
        material: '4140 Pre-Hard or EN8 (1045) Case-Hard',
        rawStockSize: `Ø${fmtDim(rollOD_mm + 4, 0)} × ${fmtDim(workW_mm + 22, 0)}L`,
        finishedSize: `OD ${fmtDim(rollOD_mm, 1)} · Bore Ø${fmtDim(shaftDiaMm, 1)} H7`,
        toleranceSpec: 'Knurl drive rolls lightly for flat bar grip',
        notes:
          profileMode === 'square-tube'
            ? 'Side flange discs keep square tube walls from buckling outward'
            : 'Leave 0.5 mm lateral side clearance for springback',
      },
      {
        itemNo: 4,
        partName: '4-Bolt Flange Pillow Block Bearings + Sliding Pinch Blocks',
        qty: 6,
        material: 'Cast Iron Housing + 52100 Bearing',
        rawStockSize: bearingSpec,
        finishedSize: `Lower span ${fmtDim(spanMm, 0)} c-c`,
        toleranceSpec: 'Top 2 bearings ride in 50×25 guide channels',
        notes: 'Grease zerks facing outward for easy shop maintenance',
      },
      {
        itemNo: 5,
        partName: `Acme Pinch Screw Tr${Math.round(screwDiaMm)} + ${sprocketSpec}`,
        qty: 1,
        material:
          driveType === 'chain-coupled'
            ? '4140 Acme Screw + Bronze Nut + #40 Roller Chain & Sprockets'
            : '4140 Acme Screw + Bronze Nut + Hardened Mod-3 Spur Gears',
        rawStockSize: `Screw Ø${fmtDim(screwDiaMm, 0)} × ${fmtDim(bestTravelMm + 110, 0)}L + ${sprocketSpec}`,
        finishedSize: `Pinch thrust ${pinchForceKN.toFixed(1)} kN`,
        toleranceSpec: 'Include thrust bearing washer under screw collar',
        notes: 'Index top screw handle with 1/4-turn witness marks for repeatable passes',
      },
    ];

    const machiningOps: MachiningStepSpec[] = [
      {
        opNumber: 'OP 10',
        operation: 'Match-Drill Side Cheek Plates & Top Slide Guides',
        machine: 'Vertical Mill / Drill Press',
        workholding: 'Clamp both cheek plates together with tack-pins',
        datumAndTolerance: `Lower roll span ${fmtDim(spanMm, 0)} ±0.15 mm parallel`,
        instruction: `Clamp both ${fmtDim(cheekThickMm, 0)} cheek plates together and drill all 8 flange-bearing holes + vertical slot for the upper sliding bearing blocks in one setup so shafts sit dead parallel.`,
      },
      {
        opNumber: 'OP 20',
        operation: 'Turn Working Rolls & Cut Keyways',
        machine: 'Engine Lathe + Broach / Keyway Cutter',
        workholding: '3-jaw chuck + live center',
        datumAndTolerance: `OD ${fmtDim(rollOD_mm, 1)} · Bore Ø${fmtDim(shaftDiaMm, 1)} H7`,
        instruction: `Face, bore to Ø${fmtDim(shaftDiaMm, 1)} H7, broach keyway, and turn ${profileMode === 'flat-bar-rod' ? 'flat face + knurled drive grip on lower rolls' : `${fmtDim(workW_mm, 1)} tube groove`}.`,
      },
      {
        opNumber: 'OP 30',
        operation: 'Weld Base Channel & Bolt Narrow Center Acme Nut Bridge',
        machine: 'MIG Welder + Machinist Square',
        workholding: 'Bolt shafts through bearings before final base tacking',
        datumAndTolerance: 'Twist < 0.25 mm across base plate',
        instruction: `Assemble the open-top cheek plates with lower tie spacers and bearings on temporary dummy shafts so plates stay square while welding the base channel. Bolt the narrow removable Acme nut bridge across the central guide towers only, leaving both outer roll shoulders completely open for full-circle rolling.`,
      },
      {
        opNumber: 'OP 40',
        operation:
          driveType === 'chain-coupled'
            ? 'Install Drive Sprockets, #40 Roller Chain, Tension Idler & Acme Screw'
            : 'Install Meshing Mod-3 Spur Gears, Center Idler Pinion & Acme Screw',
        machine: 'Bench Assembly',
        workholding: 'Welded frame on heavy bench',
        datumAndTolerance: `Min ring Ø${fmtDim(minRingOD_mm, 0)} in ${Math.max(4, Math.round(bestTravelMm / 6))}–${Math.max(6, Math.round(bestTravelMm / 4))} passes`,
        instruction:
          driveType === 'chain-coupled'
            ? `Key ${sprocketSpec} onto the front-extended lower shafts, wrap the #40 roller chain loop, and set the slotted bottom tensioner idler for ~6 mm mid-span play. Step top pinch roll down 1/4 turn per pass — never attempt tight bends in a single pass.`
            : `Key ${sprocketSpec} onto the front-extended lower shafts and mount the hardened 16T center idler stub shaft so both lower rolls turn in the same direction with ~0.15 mm gear backlash. Step top pinch roll down 1/4 turn per pass — never attempt tight bends in a single pass.`,
      },
    ];

    return {
      toolId: input.toolId,
      cartridgeCount: 1,
      totalSlidingBlocks: 2,
      housingBlockWidth: rnd((spanMm + 120) * fromMm, 1),
      housingBlockHeight: rnd(260 * fromMm, 1),
      housingBlockDepth: rnd((workW_mm + 120) * fromMm, 1),
      jawHalfWidth: rnd(rollOD_mm * fromMm, 1),
      jawHalfHeight: rnd(bestTravelMm * fromMm, 1),
      jawHalfDepth: rnd(workW_mm * fromMm, 1),
      wedgeRampRun: rnd(spanMm * fromMm, 1),
      wedgeRampRise: rnd(bestTravelMm * fromMm, 1),
      wedgeSlopeRatio: Number((spanMm / rollOD_mm).toFixed(2)),
      mechanicalAdvantage: Number((350 / rollR).toFixed(1)),
      horizontalSlidePerStroke: rnd(bestTravelMm * fromMm, dec),
      recommendedRamForceKN: Number(pinchForceKN.toFixed(1)),
      recommendedRamForceTons: Number((pinchForceKN * 0.1124).toFixed(2)),
      effectiveJawClampKN: Number(pinchForceKN.toFixed(1)),
      serrationToothCountPerHalf: 3,
      springWireDia: 0,
      springFreeLength: 0,
      springSolidLength: 0,
      springCompressionTravel: 0,
      springBindClearance: 0,
      slidingFitClearance: `Min Ring Ø${fmtDim(minRingOD_mm, 0)}`,
      pinFitSpec: `Ø${fmtDim(shaftDiaMm, 1)} Drive Shafts`,
      joggleHorizontalClearance: 0,
      joggleTransitionAngleDeg: 0,
      joggleArcAllowance: 0,
      beadFemaleWidth: 0,
      beadFemaleDepth: 0,
      beadDrawStrainPct: 0,
      beadGuidePinDia: 0,
      ringRollerSummary: {
        profileMode,
        shaftDia: rnd(shaftDiaMm * fromMm, dec),
        lowerRollSpan: rnd(spanMm * fromMm, 1),
        rollOD: rnd(rollOD_mm * fromMm, 1),
        minAchievableRingDia: rnd(minRingOD_mm * fromMm, 0),
        pinchTravelRequired: rnd(bestTravelMm * fromMm, 1),
        pinchForceKN: Number(pinchForceKN.toFixed(1)),
        shaftBendingSafety: shaftSafety,
        crankTorqueNm,
        cheekPlateThickness: rnd(cheekThickMm * fromMm, 1),
        bearingSpec,
        sprocketSpec,
        recommendedPasses: Math.max(5, Math.round(bestTravelMm / 4.5)),
      },
      totalFinishedMassKg: massKg,
      totalRawStockMassKg: Number((massKg * 1.15).toFixed(1)),
      heatTreatJaw: JAW_MATERIAL_SPECS['chromoly-4140'].heatTreat,
      heatTreatHousing: JAW_MATERIAL_SPECS['chromoly-4140'].heatTreat,
      bom,
      machiningOps,
      warnings,
    };
  }

  // =========================================================================
  // BRANCH 0E: ENGLISH WHEEL PLANISHING FRAME (RHS C-FRAME)
  // =========================================================================
  if (input.toolId === 'english-wheel') {
    const warnings: string[] = [];
    const frameType: EnglishWheelFrameType = input.wheelFrameType ?? 'benchtop-rhs';
    const throatD_mm = Math.max(300, Math.min(1150, (input.wheelThroatDepth ?? 600 * fromMm) * toMm));
    const throatH_mm = Math.max(280, Math.min(800, (input.wheelThroatHeight ?? 480 * fromMm) * toMm));
    const spineH_mm = Math.max(65, Math.min(160, (input.wheelSpineSize ?? 100 * fromMm) * toMm));
    const spineW_mm = Math.round(spineH_mm * 0.55);
    const spineWallMm = Math.max(3.0, Math.min(10.0, (input.wheelSpineWall ?? 5 * fromMm) * toMm));
    const upperDiaMm = Math.max(120, Math.min(250, (input.wheelUpperDia ?? 180 * fromMm) * toMm));
    const wheelW_mm = Math.max(35, Math.min(75, (input.wheelWidth ?? 50 * fromMm) * toMm));
    const clampLoadKN = Math.max(1.5, Math.min(10.0, input.wheelClampLoadKN ?? 4.0));

    // RHS Second Moment of Area Ixx (mm^4)
    const innerH = Math.max(10, spineH_mm - 2 * spineWallMm);
    const innerW = Math.max(10, spineW_mm - 2 * spineWallMm);
    const iSpineMm4 = (spineW_mm * Math.pow(spineH_mm, 3) - innerW * Math.pow(innerH, 3)) / 12;
    const steelE = 205000;
    const pN = clampLoadKN * 1000;

    // Combined C-Frame tip deflection with 8mm inner corner gussets (0.78 stiffness factor)
    const gussetFactor = 0.78;
    const dUpper = (pN * Math.pow(throatD_mm, 3)) / (3 * steelE * iSpineMm4);
    const dLower = (pN * Math.pow(throatD_mm, 3)) / (3 * steelE * iSpineMm4);
    const dCol = (pN * Math.pow(throatD_mm, 2) * throatH_mm) / (steelE * iSpineMm4);
    const totalDeflMm = (dUpper + dLower + dCol) * gussetFactor;

    const lowerAnvilDiaMm = Math.round(Math.max(50, upperDiaMm * 0.36));
    const anvilRadiiSetLabel =
      unit === 'in'
        ? 'Flat, 2", 3", 5", 8", 12" (6 Anvil Set)'
        : 'Flat, R50, R75, R125, R200, R300 mm';
    const rating =
      totalDeflMm <= 0.45
        ? 'High-Rigidity Planishing Frame'
        : totalDeflMm <= 0.9
          ? 'Standard DIY Mild-Curve Frame'
          : 'Excessive Flex — Upgrade RHS Wall/Depth';

    if (totalDeflMm > 0.85) {
      warnings.push(
        `C-frame tip spread (${fmtDim(totalDeflMm, 2)} @ ${clampLoadKN} kN) will unload tracking on steel panels. Increase RHS section to ${fmtDim(spineH_mm + 25, 0)} mm or add diagonal rear spine brace.`
      );
    }
    if (throatD_mm > 760 && spineH_mm < 115) {
      warnings.push(
        `Deep ${fmtDim(throatD_mm, 0)} throat needs ≥ 125×75×6 mm RHS or external truss brace to hold consistent wheel pressure.`
      );
    }

    const enabledSet = new Set<EnglishWheelOptionId>(input.wheelOptions ?? []);
    const enabledOptionDefs = ENGLISH_WHEEL_OPTIONS_CATALOG.filter((o) => enabledSet.has(o.id));
    const enabledOptions = enabledOptionDefs.map((o) => o.id);
    const enabledOptionLabels = enabledOptionDefs.map((o) => o.shortLabel);
    const hasRotatableYokes = enabledSet.has('rotatable-yokes-90');
    const hasCrankFence = enabledSet.has('removable-crank-fence');
    const hasUrethane = enabledSet.has('urethane-soft-anvil');
    const hasTipping = enabledSet.has('tipping-flange-set');
    const hasJoggle = enabledSet.has('step-joggle-dies');
    const hasHemming = enabledSet.has('hemming-rollers');
    const hasBeadSwage = enabledSet.has('bead-swage-dies');
    const hasCreaser = enabledSet.has('bodyline-creaser');
    const hasNarrowReverse = enabledSet.has('narrow-reverse-set');
    const hasFlatPlanish = enabledSet.has('flat-planish-anvil');
    const hasTucking = enabledSet.has('tucking-gather-wheel');

    const stationAllowed = (st: EnglishWheelActiveStation): boolean => {
      if (st === 'standard-crown') return true;
      if (st === 'urethane-soft') return hasUrethane;
      if (st === 'tipping-flange') return hasTipping;
      if (st === 'step-joggle') return hasJoggle;
      if (st === 'bead-swage') return hasBeadSwage;
      if (st === 'narrow-reverse') return hasNarrowReverse;
      return false;
    };
    const requestedStation: EnglishWheelActiveStation = input.wheelActiveStation ?? 'standard-crown';
    const activeStation: EnglishWheelActiveStation = stationAllowed(requestedStation)
      ? requestedStation
      : 'standard-crown';
    const STATION_LABELS: Record<EnglishWheelActiveStation, string> = {
      'standard-crown': 'Standard Crowned Anvil',
      'urethane-soft': 'Urethane Soft Anvil (85A–90A)',
      'tipping-flange': 'Edge Tipping & 90° Urethane Set',
      'step-joggle': 'Step / Joggle 1.2 mm Lap Dies',
      'bead-swage': 'Keyed Bead / Swage Rollers',
      'narrow-reverse': 'Narrow Reverse-Curve Set',
    };
    const activeStationLabel = STATION_LABELS[activeStation];
    const yokeIndexed90 = hasRotatableYokes && Boolean(input.wheelYokeIndexed90);

    // Smart warnings for optional tooling combinations
    if ((hasBeadSwage || hasJoggle || hasTipping) && !hasCrankFence) {
      warnings.push(
        `Bead/joggle/tipping rollers generate high tangential feed drag — add the "Removable Upper Crank, Keyed Axle & Depth Fence" option for positive drive and straight edge tracking.`
      );
    }
    if ((hasJoggle || hasTipping || hasHemming) && !hasRotatableYokes) {
      warnings.push(
        `Tip: Enable "90°-Rotatable Upper & Lower Yokes" to feed long sills, wing lips, and bonnet hems parallel to the C-frame throat without hitting the spine.`
      );
    }
    if (hasBeadSwage && totalDeflMm > 0.65) {
      warnings.push(
        `Deep bead swaging concentrates load onto a narrow rib; current frame spread (${fmtDim(totalDeflMm, 2)}) may soften bead depth on 18 ga steel — increase RHS wall or spine depth.`
      );
    }

    const auxiliaryMassKg = Number(
      enabledOptionDefs.reduce((sum, o) => sum + o.massKg, 0).toFixed(1)
    );
    const totalWheelCount =
      7 + enabledOptionDefs.reduce((sum, o) => sum + o.wheelCountDelta, 0);

    const spineSpec = `${fmtDim(spineH_mm, 0)}×${fmtDim(spineW_mm, 0)}×${fmtDim(spineWallMm, 1)} RHS + 8mm Gussets`;
    const totalTubeLenMm = throatD_mm * 2 + throatH_mm + (frameType === 'floor-cframe' ? 750 : 200);
    const areaSpineMm2 = spineW_mm * spineH_mm - innerW * innerH;
    const frameMassKg = ((totalTubeLenMm * areaSpineMm2) / 1e9) * 7850;
    const wheelMassKg = ((Math.PI * (upperDiaMm * 0.5) ** 2 * wheelW_mm) / 1e9) * 7850;
    const totalMassKg = Number((frameMassKg + wheelMassKg + 9.5 + auxiliaryMassKg).toFixed(1));

    const upperAxleSpec = hasCrankFence
      ? '2× 6204-2RS + Keyed Ø20 mm Spindle + Crank Stub'
      : '2× 6204-2RS Sealed on M20 Axle';
    const jackSpec = hasRotatableYokes
      ? 'Tr24×5 Acme + 90° Index Turret Yokes + Quick Cam'
      : 'Tr24×5 Acme + 40×40 Slider + Quick Cam';

    const bom: ToolBillItem[] = [
      {
        itemNo: 1,
        partName: 'Heavy-Wall RHS C-Frame Spine (Upper, Lower & Column)',
        qty: 1,
        material: 'S355 / A500 Grade B RHS Steel',
        rawStockSize: `${fmtDim(totalTubeLenMm + 120, 0)}L × ${fmtDim(spineH_mm, 0)}×${fmtDim(spineW_mm, 0)}×${fmtDim(spineWallMm, 1)}`,
        finishedSize: `Throat ${fmtDim(throatD_mm, 0)} deep × ${fmtDim(throatH_mm, 0)} high`,
        toleranceSpec: '45° miters; upper & lower axles coaxial ±0.25 mm',
        notes: 'Keep upper & lower arms dead in the same vertical plane while tacking',
      },
      {
        itemNo: 2,
        partName: 'Inner Throat Corner Triangular Reinforcement Gussets',
        qty: 4,
        material: '8–10 mm Mild Steel Plate',
        rawStockSize: `${fmtDim(spineH_mm * 1.4, 0)} × ${fmtDim(spineH_mm * 1.4, 0)} × ${fmtDim(8, 0)}`,
        finishedSize: 'Welded to both inner throat corners',
        toleranceSpec: '35% throat stiffener',
        notes: `Reduces C-frame tip spread to ${fmtDim(totalDeflMm, 2)} @ ${clampLoadKN} kN`,
      },
      {
        itemNo: 3,
        partName: `Hardened Upper Tension Wheel (Ø${fmtDim(upperDiaMm, 0)} × ${fmtDim(wheelW_mm, 0)})`,
        qty: 1,
        material: hasCrankFence
          ? '4140 Q&T (48–52 HRC) + 2× 6204-2RS + 6 mm Keyway Hub'
          : '4140 Q&T (48–52 HRC) + 2× 6204-2RS',
        rawStockSize: `Ø${fmtDim(upperDiaMm + 5, 0)} × ${fmtDim(wheelW_mm + 5, 0)}`,
        finishedSize: `Flat crown with R3mm edge blend · Ø20mm axle`,
        toleranceSpec: 'Runout ≤ 0.02 mm TIR; mirror polish 800-grit',
        notes: hasCrankFence
          ? 'Includes removable drive pin / key dog so upper wheel can free-spin OR lock to crank'
          : 'Twin sealed 6204 bearings separated by hardened inner spacer sleeve',
      },
      {
        itemNo: 4,
        partName: `Interchangeable Lower Anvil Rollers (${anvilRadiiSetLabel})`,
        qty: 6,
        material: '4140 Alloy Steel (48–52 HRC)',
        rawStockSize: `Ø${fmtDim(lowerAnvilDiaMm + 4, 0)} × ${fmtDim(wheelW_mm + 4, 0)} each`,
        finishedSize: `Ø${fmtDim(lowerAnvilDiaMm, 0)} × ${fmtDim(wheelW_mm, 0)} (Ø20mm axle bore)`,
        toleranceSpec: 'Crown radii ground & polished to 1200-grit',
        notes: 'Radiused edges prevent sharp "tracking" grooves when wheeling 3003 aluminum',
      },
      {
        itemNo: 5,
        partName: hasRotatableYokes
          ? 'Telescoping Jack, 90°-Indexing Turret Yokes & Quick-Release Cam'
          : 'Telescoping Anvil Yoke, Tr24×5 Jack Screw & Cam Quick-Release',
        qty: 1,
        material: hasRotatableYokes
          ? '40×40 Bar + 50×50×5 Sleeve + Ø50 mm Index Turrets + Ø10 mm Lock Pins'
          : '40×40 Solid Bar inside 50×50×5 Sleeve + Brass Shims',
        rawStockSize: hasRotatableYokes
          ? `Slider 40×40×240 + Tr24×5 Screw + 2× Ø50×65 Turret Hubs`
          : `Slider 40×40×240 + Tr24×5 Screw + Fork Yoke`,
        finishedSize: hasRotatableYokes
          ? '75 mm travel + 0°/90° positive-pin yoke rotation + 4 mm cam drop'
          : '75 mm vertical travel + quick-release cam lever',
        toleranceSpec: 'Zero rotational slop via brass wear pads & H7 index pins',
        notes: 'Cam quick-release drops lower anvil 4 mm to inspect/remove deep panels without losing tension setting',
      },
    ];

    let nextItemNo = 6;
    if (hasCrankFence) {
      bom.push({
        itemNo: nextItemNo++,
        partName: 'Removable Upper Axle Crank Handle, Keyed Spindle & Adjustable Depth Fence',
        qty: 1,
        material: '4140 Keyed Ø20 mm Spindle + 10 mm Crank Arm + 6 mm Fence Plate',
        rawStockSize: `Ø22 × ${fmtDim(wheelW_mm + 95, 0)} Shaft + 210 × 32 × 10 mm Arm + 180 × 70 × 6 mm Fence`,
        finishedSize: `6 mm DIN 6885 keyway + 180 mm throw crank + 0–${fmtDim(110, 0)} slotted edge guide`,
        toleranceSpec: 'Sliding dog clutch / quick-pin crank removal in <5 sec',
        notes: 'Positive torque drive for bead rolling, step joggling & flange tipping without sheet slip',
      });
    }
    if (hasUrethane) {
      bom.push({
        itemNo: nextItemNo++,
        partName: `Urethane Soft Lower Anvil Wheel (85A–90A Cast Sleeve)`,
        qty: 1,
        material: 'Steel Hub + 85A/90A Cast Polyurethane Tyre + 2× 6204-2RS',
        rawStockSize: `Ø${fmtDim(lowerAnvilDiaMm + 6, 0)} × ${fmtDim(wheelW_mm, 0)} Urethane Tube on Ø${fmtDim(Math.round(lowerAnvilDiaMm * 0.65), 0)} Hub`,
        finishedSize: `Ø${fmtDim(lowerAnvilDiaMm + 4, 0)} × ${fmtDim(wheelW_mm, 0)} (12 mm elastomer wall)`,
        toleranceSpec: 'Bond with Chemlok / key-grooved hub; turn OD concentric',
        notes: 'Forms gentle curves & works against tipping/creasing uppers without thinning soft aluminum',
      });
    }
    if (hasTipping) {
      bom.push({
        itemNo: nextItemNo++,
        partName: 'Edge Tipping Upper Wheel (14 mm Nose) + 90° Urethane Lower Anvil',
        qty: 2,
        material: '4140 Q&T (50 HRC) Upper + 90A Polyurethane Lower Wheel',
        rawStockSize: `Ø${fmtDim(Math.min(upperDiaMm, 150), 0)} × 18 mm Steel + Ø${fmtDim(lowerAnvilDiaMm + 4, 0)} × ${fmtDim(wheelW_mm, 0)} 90A Urethane`,
        finishedSize: `R1.5 mm tipping nose (with 2× side spacers) + flat 90A anvil`,
        toleranceSpec: 'Center spacer bushings match standard yoke width',
        notes: 'Turns crisp curved 90° return flanges on wheel arches & boot lids in 3–4 progressive passes',
      });
    }
    if (hasJoggle) {
      bom.push({
        itemNo: nextItemNo++,
        partName: 'Matched Step / Joggle Offset Die Wheels (1.2 mm Flush Lap Step)',
        qty: 2,
        material: '4140 / O1 Tool Steel (52–56 HRC) + Spacer Collars',
        rawStockSize: `Ø${fmtDim(Math.min(upperDiaMm, 140), 0)} × 36 mm Upper + Ø${fmtDim(lowerAnvilDiaMm + 12, 0)} × 36 mm Lower`,
        finishedSize: `1.2 mm (0.047") step shoulder · R2.0 mm smooth blend radii`,
        toleranceSpec: 'Clearance gap 1.3× sheet gauge between vertical step faces',
        notes: 'Forms continuous straight or curved flush lap seams on 18–20 ga patch panels',
      });
    }
    if (hasHemming) {
      bom.push({
        itemNo: nextItemNo++,
        partName: '45° Pre-Hem Bevel Upper Wheel & Flat Hem-Closing Lower Anvil',
        qty: 2,
        material: '4140 Alloy Steel (48–52 HRC) + 6204-2RS Bearings',
        rawStockSize: `Ø${fmtDim(Math.min(upperDiaMm, 150), 0)} × 32 mm Upper + Ø${fmtDim(lowerAnvilDiaMm, 0)} × 40 mm Flat Lower`,
        finishedSize: `45° tapered closing bevel + zero-crown flat backing roller`,
        toleranceSpec: 'Mirror-lapped faces to protect outer door-skin paint surface',
        notes: 'Folds tipped 90° door & bonnet flanges down to 135° then flat 180° without hammer marks',
      });
    }
    if (hasBeadSwage) {
      bom.push({
        itemNo: nextItemNo++,
        partName: 'Keyed Bead & Swage Roller Kit (6 mm, 10 mm Round & 12 mm Ogee Pairs)',
        qty: 6,
        material: '4140 / EN19 Alloy Steel (48–52 HRC) + 6 mm Keyed Bores',
        rawStockSize: `6× Ø${fmtDim(Math.max(lowerAnvilDiaMm + 14, 78), 0)} × 28 mm Blanks + Centering Spacers`,
        finishedSize: `3× matched male/female die pairs (6, 10 & 12 mm beads · 1.5 mm groove clearance)`,
        toleranceSpec: 'Keyed Ø20 mm bore (6 mm key) on upper dies; 6204 bearings on lowers',
        notes: 'Turns the English wheel into a deep-throat floor-pan & firewall bead roller using the crank drive',
      });
    }
    if (hasCreaser) {
      bom.push({
        itemNo: nextItemNo++,
        partName: 'Body-Line / Feature-Line Creasing Anvil (R12 / Soft-V) + Urethane Band',
        qty: 2,
        material: '4140 Hardened Lower Anvil + 85A Urethane Upper Band',
        rawStockSize: `Ø${fmtDim(lowerAnvilDiaMm, 0)} × 32 mm Anvil + Ø${fmtDim(upperDiaMm, 0)} × 32 mm Band`,
        finishedSize: `R12 mm sharp crown ridge + cushioned upper sleeve`,
        toleranceSpec: 'Polished 1200-grit apex for crisp fender swage lines',
        notes: 'Raises defined character/peak lines on wings and bonnets cleanly along a layout scribe line',
      });
    }
    if (hasNarrowReverse) {
      bom.push({
        itemNo: nextItemNo++,
        partName: 'Narrow High-Crown & Reverse-Curve Set (20 mm Upper + R25 & R40 Anvils)',
        qty: 3,
        material: '4140 Alloy Steel (50–54 HRC) + 6204-2RS + Yoke Spacers',
        rawStockSize: `Ø${fmtDim(Math.min(upperDiaMm, 150), 0)} × 24 mm Upper + 2× Ø${fmtDim(lowerAnvilDiaMm, 0)} × 28 mm Anvils`,
        finishedSize: `20 mm wide upper + 25 mm wide R25 & R40 tight-crown anvils`,
        toleranceSpec: 'Includes machined side spacer sleeves to fill main yoke width',
        notes: 'Reaches tight headlight buckets, cowl valleys & motorcycle tank recesses where 50 mm wheels bridge',
      });
    }
    if (hasFlatPlanish) {
      bom.push({
        itemNo: nextItemNo++,
        partName: 'Flat-Center / Soft-Edge Planishing Anvil (18 mm Flat + R25 Shoulders)',
        qty: 1,
        material: '4140 Q&T (50–52 HRC) + 2× 6204-2RS',
        rawStockSize: `Ø${fmtDim(lowerAnvilDiaMm + 4, 0)} × ${fmtDim(wheelW_mm + 4, 0)}`,
        finishedSize: `18 mm dead-flat center band smoothly blended into soft outer edge radii`,
        toleranceSpec: '1200-grit mirror finish; tangent blend without step',
        notes: 'Ideal finishing anvil to planish TIG weld seams & shrinking marks smooth without tramlines',
      });
    }
    if (hasTucking) {
      bom.push({
        itemNo: nextItemNo++,
        partName: 'Light Edge-Gathering / Tucking Lower Roller (Stepped Shrink Groove)',
        qty: 1,
        material: '4140 Alloy Steel (48–52 HRC) + 2× 6204-2RS',
        rawStockSize: `Ø${fmtDim(lowerAnvilDiaMm + 4, 0)} × 34 mm`,
        finishedSize: `Offset 3 mm recessed gather band along outboard shoulder`,
        toleranceSpec: 'Smooth R4 mm transition edges to avoid creasing sheet',
        notes: 'Puts light, controlled pre-tucks along curved arch lips before final planishing',
      });
    }

    const machiningOps: MachiningStepSpec[] = [
      {
        opNumber: 'OP 10',
        operation: 'Miter-Cut & Weld RHS C-Frame + 8mm Corner Gussets',
        machine: 'Cold Saw / Bandsaw + MIG Welder',
        workholding: 'Flat welding table with diagonal clamp alignment',
        datumAndTolerance: `Throat ${fmtDim(throatD_mm, 0)} × ${fmtDim(throatH_mm, 0)} · Zero twist`,
        instruction: `Cut 45° miters on the ${fmtDim(spineH_mm, 0)}×${fmtDim(spineW_mm, 0)}×${fmtDim(spineWallMm, 1)} RHS spine, weld full penetration, and stitch-weld 8mm inner corner gussets to limit frame spring to ${fmtDim(totalDeflMm, 2)}.`,
      },
      {
        opNumber: 'OP 20',
        operation: hasRotatableYokes
          ? 'Machine 90°-Indexing Yoke Turrets, Jack Sleeve & Plumb Alignment'
          : 'Fabricate Telescoping Lower Jack Sleeve & Upper Fork',
        machine: 'Milling Machine / Lathe + Welder',
        workholding: 'Align upper & lower forks with a plumb bob / long laser shaft',
        datumAndTolerance: 'Upper wheel & anvil centered within ±0.20 mm · 0°/90° H7 index pin',
        instruction: hasRotatableYokes
          ? `Turn twin Ø50 mm rotary turret stems for the upper fork and lower jack slider, ream perpendicular 0° and 90° Ø10 mm lock-pin cross-bores on an indexer, and shim the 40×40 lower slider with brass wear pads.`
          : `Fit UHMW or brass wear shims inside the lower 50×50 RHS jack sleeve so the 40×40 solid slider moves smoothly with zero twist. Weld upper clevis fork plates coaxially directly above.`,
      },
      {
        opNumber: 'OP 30',
        operation: 'Turn Upper Wheel & 6-Radius Lower Anvil Set',
        machine: 'Engine Lathe + Radius Template Gauge',
        workholding: 'Mandrel arbor between centers',
        datumAndTolerance: 'Concentricity ≤ 0.02 mm TIR',
        instruction: `Turn the Ø${fmtDim(upperDiaMm, 0)} upper wheel with a flat face and soft edge radii, and form the 6 lower anvil crowns (${anvilRadiiSetLabel}). Counterbore both sides for 6204-2RS sealed bearings.`,
      },
      {
        opNumber: 'OP 40',
        operation: 'Heat Treat, Polish to 1200-Grit & Assemble Quick-Release Cam',
        machine: 'Kiln + Lathe Polishing',
        workholding: 'Spin wheel on lathe while stoning 400→800→1200 grit',
        datumAndTolerance: '48–52 HRC mirror finish',
        instruction: `Any tiny pit or lathe tool mark on an English wheel transfers directly into soft aluminum skin — mirror polish all working wheel surfaces before fitting the cam quick-release handle.`,
      },
    ];

    let opSeq = 50;
    if (hasCrankFence) {
      machiningOps.push({
        opNumber: `OP ${opSeq}`,
        operation: 'Broach/Mill Keyed Upper Drive Spindle, Detachable Crank & Depth Fence',
        machine: 'Vertical Mill + Keyway Broach',
        workholding: 'V-blocks on mill table',
        datumAndTolerance: '6 mm DIN 6885 keyway · ±0.03 mm sliding fit',
        instruction: `Mill a 6 mm keyway along the extended Ø20 mm upper spindle stub, fit a quick-pin removable crank hub, and tap two M8 mounting holes on the lower yoke cheeks for the slotted depth-guide fence.`,
      });
      opSeq += 10;
    }
    if (hasTipping || hasJoggle || hasHemming || hasBeadSwage || hasCreaser || hasTucking) {
      const selectedDieNames = [
        hasTipping && 'Tipping',
        hasJoggle && 'Step Joggle',
        hasHemming && '45° Hemming',
        hasBeadSwage && 'Bead/Swage',
        hasCreaser && 'Body-Line Creaser',
        hasTucking && 'Tucking',
      ]
        .filter(Boolean)
        .join(', ');
      machiningOps.push({
        opNumber: `OP ${opSeq}`,
        operation: `Turn Matched Auxiliary Forming Rollers (${selectedDieNames})`,
        machine: 'Engine Lathe + Form Tools + Spacer Collars',
        workholding: 'Expandable Ø20 mm arbor + matched side spacers',
        datumAndTolerance: 'Matched spacer stack = exact yoke width ±0.05 mm',
        instruction: `Turn each narrow auxiliary upper/lower die set with matching side spacer sleeves so every profile centers automatically on the C-frame plane. Broach 6 mm keyways in driven bead/joggle upper wheels and polish all forming radii to 800+ grit.`,
      });
      opSeq += 10;
    }
    if (hasUrethane || hasNarrowReverse || hasFlatPlanish) {
      machiningOps.push({
        opNumber: `OP ${opSeq}`,
        operation: 'Turn Urethane Anvil Sleeve & Narrow/Soft-Edge Specialty Anvils',
        machine: 'Engine Lathe (High-Rake HSS Tool for Urethane)',
        workholding: 'Arbor mandrel between centers',
        datumAndTolerance: 'Concentric ≤ 0.05 mm · Smooth tangent blends',
        instruction: `Freeze 85A–90A polyurethane sleeves briefly (or use a razor-sharp positive-rake HSS bit at high RPM) for a glass-smooth OD finish, and blend the narrow reverse-curve & soft-edge planishing shoulders completely free of steps.`,
      });
    }

    return {
      toolId: input.toolId,
      cartridgeCount: 1,
      totalSlidingBlocks: totalWheelCount,
      housingBlockWidth: rnd(throatD_mm * fromMm, 0),
      housingBlockHeight: rnd(throatH_mm * fromMm, 0),
      housingBlockDepth: rnd(spineW_mm * fromMm, 0),
      jawHalfWidth: rnd(upperDiaMm * fromMm, 0),
      jawHalfHeight: rnd(lowerAnvilDiaMm * fromMm, 0),
      jawHalfDepth: rnd(wheelW_mm * fromMm, 0),
      wedgeRampRun: rnd(throatD_mm * fromMm, 0),
      wedgeRampRise: rnd(totalDeflMm * fromMm, dec),
      wedgeSlopeRatio: Number((throatD_mm / spineH_mm).toFixed(2)),
      mechanicalAdvantage: hasCrankFence ? 2.4 : 1.0,
      horizontalSlidePerStroke: rnd(totalDeflMm * fromMm, dec),
      recommendedRamForceKN: clampLoadKN,
      recommendedRamForceTons: Number((clampLoadKN * 0.1124).toFixed(2)),
      effectiveJawClampKN: clampLoadKN,
      serrationToothCountPerHalf: totalWheelCount,
      springWireDia: 0,
      springFreeLength: 0,
      springSolidLength: 0,
      springCompressionTravel: 0,
      springBindClearance: 0,
      slidingFitClearance: `${fmtDim(totalDeflMm, 2)} spread @ ${clampLoadKN}kN`,
      pinFitSpec: hasCrankFence ? 'Keyed Ø20 mm + 6204-2RS' : 'M20 Axle + 6204-2RS',
      joggleHorizontalClearance: hasJoggle ? rnd(1.2 * fromMm, 3) : 0,
      joggleTransitionAngleDeg: hasHemming ? 45 : 0,
      joggleArcAllowance: 0,
      beadFemaleWidth: hasBeadSwage ? rnd(12 * fromMm, 2) : 0,
      beadFemaleDepth: hasBeadSwage ? rnd(4.5 * fromMm, 2) : 0,
      beadDrawStrainPct: 0,
      beadGuidePinDia: hasRotatableYokes ? rnd(10 * fromMm, 2) : 0,
      englishWheelSummary: {
        frameType,
        throatDepth: rnd(throatD_mm * fromMm, 0),
        throatHeight: rnd(throatH_mm * fromMm, 0),
        spineSectionSpec: spineSpec,
        upperWheelDia: rnd(upperDiaMm * fromMm, 0),
        upperWheelWidth: rnd(wheelW_mm * fromMm, 0),
        lowerAnvilDia: rnd(lowerAnvilDiaMm * fromMm, 0),
        anvilRadiiSetLabel,
        frameTipDeflection: rnd(totalDeflMm * fromMm, unit === 'in' ? 3 : 2),
        deflectionRating: rating,
        jackScrewSpec: jackSpec,
        upperBearingSpec: upperAxleSpec,
        recommendedSheetMax: totalDeflMm <= 0.5 ? '1.2 mm (18ga) Steel / 2.0 mm Alu' : '1.0 mm (20ga) Steel / 1.6 mm Alu',
        enabledOptions,
        enabledOptionLabels,
        activeStation,
        activeStationLabel,
        yokeIndexed90,
        totalWheelCount,
        auxiliaryMassKg,
      },
      totalFinishedMassKg: totalMassKg,
      totalRawStockMassKg: Number((totalMassKg * 1.08).toFixed(1)),
      heatTreatJaw: JAW_MATERIAL_SPECS['chromoly-4140'].heatTreat,
      heatTreatHousing: JAW_MATERIAL_SPECS['chromoly-4140'].heatTreat,
      bom,
      machiningOps,
      warnings,
    };
  }

  // =========================================================================
  // BRANCH 0F: HOLE-SAW TUBE & PIPE NOTCHER (0-90° SWIVEL + 0-90° COMPOUND)
  // =========================================================================
  if (input.toolId === 'tube-notcher') {
    const warnings: string[] = [];
    const maxOD_mm = Math.max(25, Math.min(89, (input.notcherMaxTubeOD ?? 50.8 * fromMm) * toMm));
    const cutAngleDeg = Math.max(0, Math.min(90, input.notcherAngleDeg ?? 45));
    const compoundEnabled = Boolean(input.notcherCompoundEnabled);
    const compoundAngleDeg = compoundEnabled
      ? Math.max(0, Math.min(90, input.notcherCompoundAngleDeg ?? 30))
      : 0;
    const spindleDiaMm = Math.max(15, Math.min(25.4, (input.notcherSpindleDia ?? 19.05 * fromMm) * toMm));
    const wallOffsetMm = Math.max(0, Math.min(40, (input.notcherWallOffset ?? 25 * fromMm) * toMm));
    const bearingType: TubeNotcherBearingType = input.notcherBearingType ?? 'sealed-6204-pair';
    const clampStyle: TubeNotcherClampStyle = input.notcherClampStyle ?? 'swing-bridge-vblock';

    const alphaRad = (cutAngleDeg * Math.PI) / 180;
    const betaRad = (compoundAngleDeg * Math.PI) / 180;
    const ux = Math.sin(alphaRad);
    const uy = -Math.cos(alphaRad) * Math.sin(betaRad);
    const uz = Math.cos(alphaRad) * Math.cos(betaRad);
    // True 3D angle between spindle (1,0,0) and tube
    const cosEff = Math.min(1, Math.abs(uz));
    const effectiveCompoundAngleDeg = Number(((Math.acos(cosEff) * 180) / Math.PI).toFixed(1));
    const sinEff = Math.sin((effectiveCompoundAngleDeg * Math.PI) / 180);
    const notchLenMm =
      effectiveCompoundAngleDeg < 2 ? maxOD_mm * 2.5 : maxOD_mm / Math.max(0.22, sinEff);

    // Front & rear clearance physics: size bearing-to-pivot setback so the retracted hole saw
    // + arbor clears the angled tube stub without bottoming out against the bearing housing.
    const halfCutSweepMm = Math.min(95, notchLenMm * 0.5);
    const frontStubMm = Math.max(halfCutSweepMm + 18, maxOD_mm * 0.75);
    const frontTubeReachMm = (maxOD_mm * 0.5) * Math.hypot(ux, uy) + frontStubMm * uz;
    const sawCupLenMm = Math.min(95, Math.max(56, Math.ceil((notchLenMm * 0.78 + 16) / 5) * 5));
    const bearingSetbackMm = Math.max(135, Math.ceil((frontTubeReachMm + sawCupLenMm + 16) / 5) * 5);
    const basePlateLenMm = Math.max(335, bearingSetbackMm + 200);
    const sawFarReachMm = (maxOD_mm * 0.5) * Math.hypot(ux, uy) + halfCutSweepMm * uz + 10;
    const overhangMm = Math.max(85, Math.min(280, Math.round(bearingSetbackMm + sawFarReachMm - sawCupLenMm + 20)));
    const spindleLenMm = Math.max(310, Math.ceil((overhangMm + 185) / 5) * 5);

    // Bi-metal HSS surface speed: 18 m/min in chromoly/mild steel, 52 m/min in aluminum
    const rpmSteel = Math.round((18 * 1000) / (Math.PI * maxOD_mm));
    const rpmAlu = Math.round((52 * 1000) / (Math.PI * maxOD_mm));

    // Clamp & Cut-Zone Interference Physics:
    // Offset the 90° angle-iron V-trough clear behind the hole-saw half-notch sweep along the tube tail
    const clampSetbackMm = Math.round(halfCutSweepMm + 16);
    const clampClearanceToSawMm = Math.max(12, clampSetbackMm - halfCutSweepMm);

    // 4-line 90° V-trough + top V-shoe contact amplifies screw preload (1/sin45° = 1.414 on V-faces)
    const clampForceKN =
      clampStyle === 'dual-screw-yoke'
        ? 11.2
        : clampStyle === 'swing-bridge-vblock'
          ? 7.8
          : 5.4;
    // Snag torque on bi-metal hole saw at steel feed ~0.85 kN tangential @ R = maxOD/2
    const sawTangentialForceKN = 0.55 + (maxOD_mm / 50.8) * 0.45;
    const vWedgeGain = clampStyle === 'twin-ubolt-cradle' ? 1.55 : 2.15; // 90° V-groove + top V-shoe friction lock
    const antiSlipCapacityKN = clampForceKN * 0.24 * vWedgeGain;
    const clampSafetyFactor = Number((antiSlipCapacityKN / sawTangentialForceKN).toFixed(2));

    const clampStyleLabel =
      clampStyle === 'dual-screw-yoke'
        ? 'Dual-Stud Heavy Box Yoke + V-Trough'
        : clampStyle === 'twin-ubolt-cradle'
          ? 'Twin M10 U-Bolt + Angle-Iron V-Trough (No-Weld)'
          : 'Swing-Pin Bridge + 90° Angle V-Trough + V-Shoe';
    const clampFabNote =
      clampStyle === 'dual-screw-yoke'
        ? '65×65×6 angle V-trough + 2× M12 tie-studs + 12 mm crossbar bridge (zero CNC milling; drill + hacksaw/bandsaw + MIG weld).'
        : clampStyle === 'twin-ubolt-cradle'
          ? 'Bolt 65×65×6 angle iron V-down and drill 4× Ø11 mm holes for twin M10 square U-bolts—complete clamp built in <30 min with only a drill.'
          : '65×65×6 angle iron V-trough + 2× 50×8 upright plates + Ø10 hitch-pin swing bridge + welded M14 coupler nut & 40×40 V-shoe (drop-in bent tube access).';

    if (effectiveCompoundAngleDeg < 5) {
      warnings.push(
        `Near-coaxial ${effectiveCompoundAngleDeg}° effective intersection aligns the pipe parallel to the hole saw (axial end boring); set horizontal swivel or compound tilt ≥ 15° for side-wall saddle coping.`
      );
    } else if (effectiveCompoundAngleDeg < 22) {
      warnings.push(
        `Shallow ${effectiveCompoundAngleDeg}° effective coping increases saddle length (${fmtDim(notchLenMm, 0)}) and requires ${fmtDim(bearingSetbackMm, 0)} bearing-to-pivot setback (use deep-cut ≥ ${fmtDim(sawCupLenMm, 0)} hole saw and set V-trough ≥ ${fmtDim(clampSetbackMm, 0)} behind cut CL).`
      );
    }
    if (clampSafetyFactor < 1.8) {
      warnings.push(
        `Anti-roll clamp safety factor is ${clampSafetyFactor}× on Ø${fmtDim(maxOD_mm, 0)} tube; switch to Swing-Pin V-Bridge or Dual-Stud Yoke with a top 40×40 V-shoe to prevent tube spin on hole-saw breakthrough.`
      );
    }
    if (compoundEnabled && compoundAngleDeg >= 60) {
      warnings.push(
        `Steep ${compoundAngleDeg}° compound tilt pitches the pipe near vertical; tighten both trunnion lock bolts and seat the pipe firmly in the 4-line V-shoe saddle.`
      );
    }
    if (spindleDiaMm < 18 && maxOD_mm >= 55) {
      warnings.push(
        `Hole saws ≥ ${fmtDim(maxOD_mm, 0)} impose high torsional chatter on Ø${fmtDim(spindleDiaMm, 1)} shaft; use Ø19–20 mm (3/4") 4140 shafting.`
      );
    }

    const bearingSpec =
      bearingType === 'sealed-6204-pair'
        ? '2× 6204-2RS Sealed Ball (20mm ID) + Circlips'
        : '2× Drawn-Cup Needle Bearings + Thrust Washers';
    const housingSpec = `50×50×85 mm ${bearingType === 'sealed-6204-pair' ? '6061-T6 / Steel' : '4140'} Block @ ${fmtDim(bearingSetbackMm, 0)} Setback`;
    const baseSpec = compoundEnabled
      ? `${Math.round(basePlateLenMm)}×135×10 mm Baseplate + Dual 0–90° Quadrants`
      : `${Math.round(basePlateLenMm)}×135×10 mm Baseplate + 8 mm Degree Quadrant`;
    const clampMountSpec = compoundEnabled
      ? `Compound Pitch Trunnion (${compoundAngleDeg}° from Horizontal)`
      : 'Horizontal V-Saddle on 0–90° Swivel';
    const massKg = compoundEnabled ? 9.4 : 8.2;

    const bom: ToolBillItem[] = [
      {
        itemNo: 1,
        partName: 'Extended Swivel Baseplate & 0°–90° Laser Degree Quadrant',
        qty: 1,
        material: 'Mild Steel Plate (10 mm + 8 mm)',
        rawStockSize: `${Math.round(basePlateLenMm)} × 135 × 10 mm Base + 150 × 150 × 8 mm Quadrant`,
        finishedSize: `${fmtDim(bearingSetbackMm, 0)} bearing-to-pivot setback · ±${fmtDim(wallOffsetMm, 0)} vertical offset`,
        toleranceSpec: '±0.2° pivot arc slot (0–90°)',
        notes: 'Extended setback lets deep hole saws retract completely clear of angled tube stubs',
      },
      {
        itemNo: 2,
        partName: 'Bearing Housing Block & Height-Offset Column',
        qty: 1,
        material: '6061-T6 Billet or 1018 Steel',
        rawStockSize: `50 × 50 × 85 mm Block + Ø25mm Offset Post`,
        finishedSize: `Line-bored Ø47mm H7 pockets (for 6204-2RS)`,
        toleranceSpec: 'Coaxial bearing bores ±0.02 mm',
        notes: 'Set screw collar on offset post allows exact off-center tube coping',
      },
      {
        itemNo: 3,
        partName: 'Hardened Ground Drive Spindle (Threaded Hole-Saw Nose)',
        qty: 1,
        material: '4140 Ground & Polished Shafting',
        rawStockSize: `Ø${fmtDim(spindleDiaMm, 2)} × ${spindleLenMm} mm`,
        finishedSize: '5/8"-18 UNF / 1/2"-20 nose + 3 flats for drill chuck',
        toleranceSpec: 'Runout ≤ 0.03 mm TIR',
        notes: `Supports full ${fmtDim(overhangMm, 0)} plunge reach across ${fmtDim(bearingSetbackMm, 0)} setback`,
      },
      {
        itemNo: 4,
        partName: `90° Angle-Iron V-Trough & ${clampStyle === 'twin-ubolt-cradle' ? 'Twin M10 U-Bolt Clamp' : clampStyle === 'dual-screw-yoke' ? 'Dual-Stud Box Yoke' : 'Swing-Pin Bridge + V-Shoe'}`,
        qty: 1,
        material:
          clampStyle === 'twin-ubolt-cradle'
            ? '65×65×6 mm Angle Iron + 2× M10 Heavy U-Bolts'
            : clampStyle === 'dual-screw-yoke'
              ? '65×65×6 Angle + 50×10 Bridge + 2× M12 Tie Studs + M14 Screw'
              : '65×65×6 Angle V-Trough + 50×8 Uprights + Ø10 Hitch Pin + M14 Weld Nut + 40×40 V-Shoe',
        rawStockSize: `V-Trough 95mm long @ ${fmtDim(clampSetbackMm, 0)} behind cut CL · ${fmtDim(19, 0)}–${fmtDim(maxOD_mm, 0)}`,
        finishedSize: `4-line self-centering clamp · SF ${clampSafetyFactor}× (${clampForceKN} kN)`,
        toleranceSpec: 'No milling required — bandsaw/drill/MIG weld fabrication',
        notes: clampFabNote,
      },
      ...(compoundEnabled
        ? [
            {
              itemNo: 5,
              partName: 'Compound Pipe Tilt Trunnion & 0°–90° Pitch Quadrant',
              qty: 1,
              material: '8 mm Laser-Cut Steel Plate + Ø12 mm Pivot Bolt',
              rawStockSize: '2× 130 × 115 × 8 mm Side Cheeks + 140 × 140 × 8 mm Pitch Arc',
              finishedSize: `0° (Level) to 90° (Vertical Plumb) tilt cradle`,
              toleranceSpec: '±0.2° engraved pitch scale from horizontal',
              notes: 'Pins V-cradle above swivel table with dual M10 pinch bolts for rigid compound cuts',
            },
          ]
        : []),
    ];

    const machiningOps: MachiningStepSpec[] = [
      {
        opNumber: 'OP 10',
        operation: 'Line-Bore Bearing Housing Block Pockets',
        machine: 'Lathe 4-Jaw Chuck / Vertical Mill Boring Head',
        workholding: 'Square block in 4-jaw chuck or vise',
        datumAndTolerance: 'Ø47.00 mm H7 (6204-2RS light press)',
        instruction: `Bore front and rear bearing pockets coaxially in one clamp setup so the ${fmtDim(spindleDiaMm, 2)} shaft spins freely without binding.`,
      },
      {
        opNumber: 'OP 20',
        operation: 'Turn & Thread 4140 Spindle Nose (5/8"-18 UNF)',
        machine: 'Engine Lathe',
        workholding: 'Collet / 3-jaw + steady rest',
        datumAndTolerance: 'Runout ≤ 0.03 mm · 5/8"-18 UNF-2A',
        instruction: `Turn bearing journals to 20.00 mm g6 slip fit (or Ø${fmtDim(spindleDiaMm, 2)}) on the ${spindleLenMm} mm shaft, cut snap-ring grooves, thread 5/8"-18 UNF on the nose, and mill 3 drive flats on the rear chuck shank.`,
      },
      {
        opNumber: 'OP 30',
        operation: compoundEnabled
          ? 'Weld 90° Angle V-Trough, Swing Bridge & Dual 0°–90° Quadrants'
          : 'Weld 90° Angle V-Trough, Swing Bridge & 0°–90° Swivel Quadrant',
        machine: 'Bandsaw / Drill Press + MIG Welder',
        workholding: 'Flat bench + welding magnets',
        datumAndTolerance: `Bearing face ${fmtDim(bearingSetbackMm, 0)} from pivot · Clamp +${fmtDim(clampClearanceToSawMm, 0)} behind cut sweep`,
        instruction: `${
          clampStyle === 'twin-ubolt-cradle'
            ? `Mount the bearing tower ${fmtDim(bearingSetbackMm, 0)} ahead of the swivel pivot on the ${Math.round(basePlateLenMm)} mm baseplate, bolt the 65×65×6 angle V-trough ${fmtDim(clampSetbackMm, 0)} behind the cut centerline, and drill 4× Ø11 mm holes for twin M10 U-bolts.`
            : `Mount the bearing tower ${fmtDim(bearingSetbackMm, 0)} ahead of the swivel pivot on the ${Math.round(basePlateLenMm)} mm baseplate, weld the 65×65×6 angle V-trough ${fmtDim(clampSetbackMm, 0)} behind the cut centerline, and tack the 50×8 uprights, bridge, hitch-pin, and 40×40 V-shoe.`
        }`,
      },
      {
        opNumber: 'OP 40',
        operation: 'Speed Calibration & Pilot Coping Test',
        machine: 'Corded Low-RPM Drill / Drill Press',
        workholding: 'Vise or bench bolts',
        datumAndTolerance: `${rpmSteel} RPM (Steel) / ${rpmAlu} RPM (Alu) @ Ø${fmtDim(maxOD_mm, 0)}`,
        instruction: `Run bi-metal hole saws slow with steady light feed and sulfur cutting oil — never exceed ${rpmSteel} RPM on Ø${fmtDim(maxOD_mm, 0)} steel/chromoly tubing.`,
      },
    ];

    return {
      toolId: input.toolId,
      cartridgeCount: 1,
      totalSlidingBlocks: 1,
      housingBlockWidth: rnd(basePlateLenMm * fromMm, 1),
      housingBlockHeight: rnd((compoundEnabled ? 175 : 145) * fromMm, 1),
      housingBlockDepth: rnd(135 * fromMm, 1),
      jawHalfWidth: rnd(maxOD_mm * fromMm, 1),
      jawHalfHeight: rnd(spindleDiaMm * fromMm, 2),
      jawHalfDepth: rnd(notchLenMm * fromMm, 1),
      wedgeRampRun: rnd(overhangMm * fromMm, 1),
      wedgeRampRise: rnd(wallOffsetMm * fromMm, 1),
      wedgeSlopeRatio: Number((1 / Math.max(0.22, sinEff)).toFixed(2)),
      mechanicalAdvantage: 1.0,
      horizontalSlidePerStroke: rnd(notchLenMm * fromMm, 1),
      recommendedRamForceKN: 1.4,
      recommendedRamForceTons: 0.16,
      effectiveJawClampKN: clampForceKN,
      serrationToothCountPerHalf: 1,
      springWireDia: 0,
      springFreeLength: 0,
      springSolidLength: 0,
      springCompressionTravel: 0,
      springBindClearance: 0,
      slidingFitClearance: `±${fmtDim(wallOffsetMm, 1)} Offset`,
      pinFitSpec: `Ø${fmtDim(spindleDiaMm, 2)} 4140 Spindle`,
      joggleHorizontalClearance: 0,
      joggleTransitionAngleDeg: effectiveCompoundAngleDeg,
      joggleArcAllowance: 0,
      beadFemaleWidth: 0,
      beadFemaleDepth: 0,
      beadDrawStrainPct: 0,
      beadGuidePinDia: 0,
      tubeNotcherSummary: {
        maxTubeOD: rnd(maxOD_mm * fromMm, dec),
        cutAngleDeg,
        compoundEnabled,
        compoundAngleDeg,
        effectiveCompoundAngleDeg,
        spindleDia: rnd(spindleDiaMm * fromMm, dec),
        bearingSpec,
        housingBlockSpec: housingSpec,
        basePlateSpec: baseSpec,
        clampMountSpec,
        clampStyle,
        clampStyleLabel,
        clampForceKN,
        clampSafetyFactor,
        clampClearanceToSaw: rnd(clampClearanceToSawMm * fromMm, 1),
        clampFabNote,
        recommendedHoleSawRpmSteel: rpmSteel,
        recommendedHoleSawRpmAlu: rpmAlu,
        spindleOverhang: rnd(overhangMm * fromMm, 1),
        notchLengthAlongAxis: rnd(notchLenMm * fromMm, 1),
        vClampCapacityLabel: `${fmtDim(19, 0)} – ${fmtDim(maxOD_mm, 1)} OD Tube`,
      },
      totalFinishedMassKg: massKg,
      totalRawStockMassKg: Number((massKg * 1.15).toFixed(1)),
      heatTreatJaw: JAW_MATERIAL_SPECS['chromoly-4140'].heatTreat,
      heatTreatHousing: JAW_MATERIAL_SPECS['chromoly-4140'].heatTreat,
      bom,
      machiningOps,
      warnings,
    };
  }

  // =========================================================================
  // BRANCH 1: JOGGLING DIES FOR SHRINKER / STRETCHER CARTRIDGE
  // =========================================================================
  if (input.toolId === 'joggling-dies') {
    const warnings: string[] = [];
    const joggleRamForceKN =
      0.001 * (D_mm * sheetT_mm * 420 * 2.2) +
      0.001 * (D_mm * joggleDepthMm * 180);
    const joggleRamForceTons = joggleRamForceKN * 0.1124;

    if (joggleTransitionAngleDeg > 48) {
      warnings.push(
        `Steep joggle ramp (${joggleTransitionAngleDeg.toFixed(1)}°) risks shearing or cracking ${fmtDim(sheetT_mm, 2)} sheet; increase ramp length to ≥ ${fmtDim(joggleDepthMm * 1.6, 1)}.`
      );
    }
    if (joggleRadMm < sheetT_mm * 0.9) {
      warnings.push(
        `Die step corner radius (${fmtDim(joggleRadMm, 2)}) is tighter than 0.9× sheet thickness; increase to ≥ ${fmtDim(sheetT_mm, 2)} to avoid crack lines.`
      );
    }
    if (joggleDepthMm < sheetT_mm * 0.85) {
      warnings.push(
        `Joggle depth (${fmtDim(joggleDepthMm, 2)}) is shallower than target sheet gauge (${fmtDim(sheetT_mm, 2)}), so mated lap panels won't sit completely flush.`
      );
    }
    if (W_mm < joggleLapMm + joggleRampMm + 12) {
      warnings.push(
        `Cartridge width (${fmtDim(W_mm)}) is tight for ${fmtDim(joggleLapMm)} lap + guide pin clearance; reduce lap width or choose the Heavy 48 mm cartridge.`
      );
    }

    const singleDieVolM3 = (W_mm * D_mm * solidDieHeightMm * 0.85) / 1e9;
    const totalFinishedMassKg = 2 * singleDieVolM3 * jawMat.densityKgM3;
    const totalRawStockMassKg =
      2 * (((W_mm + 4) * (D_mm + 4) * (solidDieHeightMm + 4)) / 1e9) * jawMat.densityKgM3;

    const bom: ToolBillItem[] = [
      {
        itemNo: 1,
        partName: 'Upper Stepped Joggle Punch Die (Clevis Mounted)',
        qty: 1,
        material: jawMat.shortLabel,
        rawStockSize: `${fmtDim(W_mm + 4)} × ${fmtDim(D_mm + 4)} × ${fmtDim(solidDieHeightMm + 4)}`,
        finishedSize: `${fmtDim(W_mm)} × ${fmtDim(D_mm)} × ${fmtDim(solidDieHeightMm)}`,
        toleranceSpec: `Step ${fmtDim(joggleDepthMm, 2)} ±0.03 mm · R${fmtDim(joggleRadMm, 2)}`,
        notes:
          input.joggleStyle === 'curved-flange-walk'
            ? 'Relieved 1.5 mm nose crown front/back for walking curved door/arch flanges'
            : 'Full-width crisp step face for straight patch & sill lap joints',
      },
      {
        itemNo: 2,
        partName: 'Lower Mating Joggle Anvil Die (Clevis Mounted)',
        qty: 1,
        material: jawMat.shortLabel,
        rawStockSize: `${fmtDim(W_mm + 4)} × ${fmtDim(D_mm + 4)} × ${fmtDim(solidDieHeightMm + 4)}`,
        finishedSize: `${fmtDim(W_mm)} × ${fmtDim(D_mm)} × ${fmtDim(solidDieHeightMm)}`,
        toleranceSpec: `Step gap ${fmtDim(joggleHorizontalClearanceMm, 2)} (T + relief)`,
        notes: 'Offset step face matched to upper punch minus horizontal sheet clearance',
      },
      {
        itemNo: 3,
        partName: 'Hardened Alignment Guide Pin & Bronze Bushing Set',
        qty: 2,
        material: 'Hardened O1 Dowel + SAE 660 Bush',
        rawStockSize: `Ø${fmtDim(guidePinDiaMm, 2)} × ${fmtDim(solidDieHeightMm * 0.9, 1)}`,
        finishedSize: 'Press-fit lower die, slip-fit upper die',
        toleranceSpec: 'H7 / g6 anti-twist alignment',
        notes: 'Prevents die jaws rotating relative to each other on clevis pin',
      },
      {
        itemNo: 4,
        partName: 'Main Ram / Anvil Drive Pins (Shared Frame Pins)',
        qty: 2,
        material: '4140 / 12.9 Socket Shoulder Pin',
        rawStockSize: `Ø${fmtDim(pinDia_mm, 2)} × ${fmtDim(D_mm + 16, 1)}`,
        finishedSize: `Ø${fmtDim(pinDia_mm, 2)} clevis bore`,
        toleranceSpec: 'H7 slip-fit in cartridge tang',
        notes: 'Reuses existing shrinker/stretcher cartridge frame pins',
      },
    ];

    const machiningOps: MachiningStepSpec[] = [
      {
        opNumber: 'OP 10',
        operation: 'Square Upper & Lower Die Blanks',
        machine: 'Bandsaw + Vertical Mill',
        workholding: 'Mill vise on ground parallels',
        datumAndTolerance: `Envelope ${fmtDim(W_mm)} × ${fmtDim(D_mm)} ±0.03 mm`,
        instruction: `Cut two matching blanks (${jawMat.shortLabel}) with +0.5 mm cleanup allowance and square all 6 faces.`,
      },
      {
        opNumber: 'OP 20',
        operation: 'Machine Frame Mounting Tangs & Cross-Pin Bores',
        machine: 'Vertical Mill / 3-Axis CNC',
        workholding: 'Mill vise against fixed stop',
        datumAndTolerance: `Ø${fmtDim(pinDia_mm, 2)} H7 bore centered on tang`,
        instruction: `Step-mill clevis fork tangs identically to your shrinker/stretcher housings so dies drop straight into the machine throat, then drill & ream Ø${fmtDim(pinDia_mm, 2)}.`,
      },
      {
        opNumber: 'OP 30',
        operation: 'Match-Ream Anti-Rotation Guide Pin Bores',
        machine: 'Vertical Mill',
        workholding: 'Clamp upper & lower dies face-to-face in vise',
        datumAndTolerance: `Ø${fmtDim(guidePinDiaMm, 2)} H7 coaxial within 0.015 mm`,
        instruction: `Stack both dies aligned, spot/drill/ream the rear corner Ø${fmtDim(guidePinDiaMm, 2)} alignment dowel bore through the lower die and into the upper die pocket.`,
      },
      {
        opNumber: 'OP 40',
        operation: `Mill ${fmtDim(joggleDepthMm, 2)} Step Profile & ${joggleTransitionAngleDeg.toFixed(0)}° Ramp`,
        machine: 'Vertical Mill + Corner-Rounding Endmill',
        workholding: 'Mill vise on parallels',
        datumAndTolerance: `Step height ${fmtDim(joggleDepthMm, 2)} ±0.02 mm · Ramp ${fmtDim(joggleRampMm, 1)}`,
        instruction: `Mill the ${fmtDim(joggleLapMm)} lap shelf ${fmtDim(joggleDepthMm, 2)} deep on both upper and lower faces, leaving ${fmtDim(joggleHorizontalClearanceMm, 2)} horizontal transition clearance. Blend step corners to R${fmtDim(joggleRadMm, 2)}.`,
      },
      {
        opNumber: 'OP 50',
        operation: 'Lead-In Relief & Heat Treatment',
        machine: 'Surface Grinder / Kiln + Oil Quench',
        workholding: 'Foil wrap or anti-scale coating',
        datumAndTolerance: `${jawMat.heatTreat.targetHrc} · polished step radii`,
        instruction: `${input.joggleStyle === 'curved-flange-walk' ? 'Crown front/back edges slightly to prevent witness marks while walking curved flanges. ' : ''}${jawMat.heatTreat.austenitizeC} → ${jawMat.heatTreat.quenchMedium} → ${jawMat.heatTreat.temperSchedule}. Polish step transitions to 600 grit.`,
      },
    ];

    return {
      toolId: input.toolId,
      cartridgeCount: 1,
      totalSlidingBlocks: 0,
      housingBlockWidth: rnd(W_mm * fromMm),
      housingBlockHeight: rnd(solidDieHeightMm * fromMm),
      housingBlockDepth: rnd(D_mm * fromMm),
      jawHalfWidth: rnd(joggleLapMm * fromMm),
      jawHalfHeight: rnd(solidDieHeightMm * fromMm),
      jawHalfDepth: rnd(D_mm * fromMm),
      wedgeRampRun: rnd(joggleRampMm * fromMm),
      wedgeRampRise: rnd(joggleDepthMm * fromMm),
      wedgeSlopeRatio: Number((joggleDepthMm / joggleRampMm).toFixed(3)),
      mechanicalAdvantage: 1.0,
      horizontalSlidePerStroke: 0,
      recommendedRamForceKN: Number(joggleRamForceKN.toFixed(1)),
      recommendedRamForceTons: Number(joggleRamForceTons.toFixed(2)),
      effectiveJawClampKN: Number(joggleRamForceKN.toFixed(1)),
      serrationToothCountPerHalf: 0,
      springWireDia: 0,
      springFreeLength: 0,
      springSolidLength: 0,
      springCompressionTravel: 0,
      springBindClearance: 0,
      slidingFitClearance: 'Rigid Guide Pin (H7/g6)',
      pinFitSpec: `Ø${fmtDim(pinDia_mm, 2)} H7`,
      joggleHorizontalClearance: rnd(joggleHorizontalClearanceMm * fromMm, dec),
      joggleTransitionAngleDeg: Number(joggleTransitionAngleDeg.toFixed(1)),
      joggleArcAllowance: rnd(joggleArcAllowanceMm * fromMm, unit === 'in' ? 4 : 2),
      beadFemaleWidth: 0,
      beadFemaleDepth: 0,
      beadDrawStrainPct: 0,
      beadGuidePinDia: rnd(guidePinDiaMm * fromMm, dec),
      totalFinishedMassKg: Number(totalFinishedMassKg.toFixed(3)),
      totalRawStockMassKg: Number(totalRawStockMassKg.toFixed(3)),
      heatTreatJaw: jawMat.heatTreat,
      heatTreatHousing: jawMat.heatTreat,
      bom,
      machiningOps,
      warnings,
    };
  }

  // =========================================================================
  // BRANCH 2: BEAD FORMING DIES FOR SHRINKER / STRETCHER CARTRIDGE
  // =========================================================================
  if (input.toolId === 'bead-forming-dies') {
    const warnings: string[] = [];
    const beadRamForceKN =
      0.001 * (D_mm * sheetT_mm * 390 * 2.5) +
      0.001 * (beadW_mm * beadD_mm * 140);
    const beadRamForceTons = beadRamForceKN * 0.1124;

    if (beadFemaleWidthMm > W_mm - guidePinDiaMm * 2 - 4) {
      warnings.push(
        `Female channel width (${fmtDim(beadFemaleWidthMm, 1)}) encroaches on rear guide pins inside ${fmtDim(W_mm)} cartridge; narrow bead width or select Heavy 48 mm cartridge.`
      );
    }
    if (beadDrawStrainPct > 28) {
      warnings.push(
        `High bead stretch (${beadDrawStrainPct.toFixed(1)}%) for a single-hit bite; shallow bead depth or widen bead profile to avoid edge splitting in steel.`
      );
    }
    if (beadCornerR_mm < sheetT_mm * 1.0) {
      warnings.push(
        `Female shoulder radius (${fmtDim(beadCornerR_mm, 2)}) should be ≥ 1.0× sheet thickness (${fmtDim(sheetT_mm, 2)}) to let sheet draw into the cavity without galling.`
      );
    }

    const singleDieVolM3 = (W_mm * D_mm * solidDieHeightMm * 0.84) / 1e9;
    const totalFinishedMassKg = 2 * singleDieVolM3 * jawMat.densityKgM3;
    const totalRawStockMassKg =
      2 * (((W_mm + 4) * (D_mm + 4) * (solidDieHeightMm + 4)) / 1e9) * jawMat.densityKgM3;

    const profileTitle =
      input.beadProfileType === 'round-rib'
        ? 'Semi-Round Stiffening Rib'
        : input.beadProfileType === 'flat-top-hat'
          ? 'Trapezoidal Flat-Top Channel'
          : 'Tapered Edge Flute / Louver';

    const bom: ToolBillItem[] = [
      {
        itemNo: 1,
        partName: `Upper Male Bead Punch Die (${profileTitle})`,
        qty: 1,
        material: jawMat.shortLabel,
        rawStockSize: `${fmtDim(W_mm + 4)} × ${fmtDim(D_mm + 4)} × ${fmtDim(solidDieHeightMm + 4)}`,
        finishedSize: `${fmtDim(W_mm)} × ${fmtDim(D_mm)} × ${fmtDim(solidDieHeightMm)}`,
        toleranceSpec: `Nose W ${fmtDim(beadW_mm, 1)} × H ${fmtDim(beadD_mm, 2)}`,
        notes: `Front/back lead-in crown R${fmtDim(beadLeadR_mm, 1)} for smooth continuous walking bites`,
      },
      {
        itemNo: 2,
        partName: `Lower Female Bead Channel Die (${profileTitle})`,
        qty: 1,
        material: jawMat.shortLabel,
        rawStockSize: `${fmtDim(W_mm + 4)} × ${fmtDim(D_mm + 4)} × ${fmtDim(solidDieHeightMm + 4)}`,
        finishedSize: `${fmtDim(W_mm)} × ${fmtDim(D_mm)} × ${fmtDim(solidDieHeightMm)}`,
        toleranceSpec: `Cavity ${fmtDim(beadFemaleWidthMm, 2)} × ${fmtDim(beadFemaleDepthMm, 2)} (R${fmtDim(beadCornerR_mm, 2)} shoulders)`,
        notes: `Clearance ${fmtDim(beadClearancePerSideMm, 2)}/side prevents pinching on ${fmtDim(sheetT_mm, 2)} sheet`,
      },
      {
        itemNo: 3,
        partName: 'Precision Alignment Guide Dowels + Return Springs',
        qty: 2,
        material: 'Hardened O1 Pins + Music Wire Springs',
        rawStockSize: `Ø${fmtDim(guidePinDiaMm, 2)} × ${fmtDim(solidDieHeightMm * 0.9, 1)}`,
        finishedSize: 'Outboard corner guide bores',
        toleranceSpec: 'H7 / g6 slip alignment',
        notes: 'Keeps male punch dead-centered over female channel during every bite',
      },
      {
        itemNo: 4,
        partName: 'Main Ram / Anvil Drive Pins (Shared Frame Pins)',
        qty: 2,
        material: '4140 / 12.9 Socket Shoulder Pin',
        rawStockSize: `Ø${fmtDim(pinDia_mm, 2)} × ${fmtDim(D_mm + 16, 1)}`,
        finishedSize: `Ø${fmtDim(pinDia_mm, 2)} clevis bore`,
        toleranceSpec: 'H7 slip-fit in cartridge tang',
        notes: 'Reuses existing shrinker/stretcher cartridge frame pins',
      },
    ];

    const machiningOps: MachiningStepSpec[] = [
      {
        opNumber: 'OP 10',
        operation: 'Prep Square Die Blocks & Clevis Tangs',
        machine: 'Bandsaw + Vertical Mill',
        workholding: 'Mill vise on parallels',
        datumAndTolerance: `Envelope ${fmtDim(W_mm)} × ${fmtDim(D_mm)} · Ø${fmtDim(pinDia_mm, 2)} H7 bore`,
        instruction: `Square blanks and mill identical clevis mounting tangs & Ø${fmtDim(pinDia_mm, 2)} pin bores to drop directly into your shrinker/stretcher frame.`,
      },
      {
        opNumber: 'OP 20',
        operation: 'Drill & Ream Coaxial Alignment Guide Pin Bores',
        machine: 'Vertical Mill',
        workholding: 'Clamp upper & lower dies centered together',
        datumAndTolerance: `Ø${fmtDim(guidePinDiaMm, 2)} H7 coaxial within 0.015 mm`,
        instruction: `Match-ream two outboard Ø${fmtDim(guidePinDiaMm, 2)} alignment holes in the rear corners so the bead punch always enters the female channel centered.`,
      },
      {
        opNumber: 'OP 30',
        operation: `Mill Female Bead Channel (${fmtDim(beadFemaleWidthMm, 2)} wide)`,
        machine: 'Vertical Mill (Ball Endmill / Taper Mill)',
        workholding: 'Mill vise aligned to centerline datum',
        datumAndTolerance: `Width ${fmtDim(beadFemaleWidthMm, 2)} × Depth ${fmtDim(beadFemaleDepthMm, 2)}`,
        instruction: `Cut the lower female channel centered in X. Break both upper channel entry lips with a R${fmtDim(beadCornerR_mm, 2)} corner-rounding cutter so sheet draws smoothly without scoring.`,
      },
      {
        opNumber: 'OP 40',
        operation: `Machine Upper Male Bead Nose (${fmtDim(beadW_mm, 1)} wide)`,
        machine: 'Vertical Mill + Form Fly-Cutter / Ball Mill',
        workholding: 'Mill vise on centerline datum',
        datumAndTolerance: `Centered within ±0.03 mm of guide bores`,
        instruction: `Step back the upper die shoulders leaving the ${fmtDim(beadW_mm, 1)} × ${fmtDim(beadD_mm, 2)} ${profileTitle} punch proud on centerline. Blend the entry/exit ends longitudinally with a R${fmtDim(beadLeadR_mm, 1)} crown so step-walking leaves zero overlap ridges.`,
      },
      {
        opNumber: 'OP 50',
        operation: 'Heat Treat & Polish Forming Faces',
        machine: 'Kiln + Quench + 600-Grit Abrasive Stone',
        workholding: 'Foil packet (D2) or anti-scale (O1)',
        datumAndTolerance: `${jawMat.heatTreat.targetHrc} · Mirror draw shoulders`,
        instruction: `${jawMat.heatTreat.austenitizeC} → ${jawMat.heatTreat.quenchMedium} → ${jawMat.heatTreat.temperSchedule}. Polish the female draw shoulders and male crown to a mirror finish before assembling guide dowels.`,
      },
    ];

    return {
      toolId: input.toolId,
      cartridgeCount: 1,
      totalSlidingBlocks: 0,
      housingBlockWidth: rnd(W_mm * fromMm),
      housingBlockHeight: rnd(solidDieHeightMm * fromMm),
      housingBlockDepth: rnd(D_mm * fromMm),
      jawHalfWidth: rnd(beadW_mm * fromMm),
      jawHalfHeight: rnd(solidDieHeightMm * fromMm),
      jawHalfDepth: rnd(D_mm * fromMm),
      wedgeRampRun: rnd(beadFemaleWidthMm * fromMm),
      wedgeRampRise: rnd(beadD_mm * fromMm),
      wedgeSlopeRatio: Number((beadD_mm / beadW_mm).toFixed(3)),
      mechanicalAdvantage: 1.0,
      horizontalSlidePerStroke: 0,
      recommendedRamForceKN: Number(beadRamForceKN.toFixed(1)),
      recommendedRamForceTons: Number(beadRamForceTons.toFixed(2)),
      effectiveJawClampKN: Number(beadRamForceKN.toFixed(1)),
      serrationToothCountPerHalf: 0,
      springWireDia: 0,
      springFreeLength: 0,
      springSolidLength: 0,
      springCompressionTravel: 0,
      springBindClearance: 0,
      slidingFitClearance: 'Rigid Guide Pin (H7/g6)',
      pinFitSpec: `Ø${fmtDim(pinDia_mm, 2)} H7`,
      joggleHorizontalClearance: rnd(beadClearancePerSideMm * fromMm, dec),
      joggleTransitionAngleDeg: 0,
      joggleArcAllowance: 0,
      beadFemaleWidth: rnd(beadFemaleWidthMm * fromMm, dec),
      beadFemaleDepth: rnd(beadFemaleDepthMm * fromMm, dec),
      beadDrawStrainPct: Number(beadDrawStrainPct.toFixed(1)),
      beadGuidePinDia: rnd(guidePinDiaMm * fromMm, dec),
      totalFinishedMassKg: Number(totalFinishedMassKg.toFixed(3)),
      totalRawStockMassKg: Number(totalRawStockMassKg.toFixed(3)),
      heatTreatJaw: jawMat.heatTreat,
      heatTreatHousing: jawMat.heatTreat,
      bom,
      machiningOps,
      warnings,
    };
  }

  // =========================================================================
  // BRANCH 3: SHRINKER & STRETCHER JAWS (SPLIT-WEDGE CARTRIDGE)
  // =========================================================================
  const cartridgeCount = input.jawAction === 'paired-set' ? 2 : 1;
  const totalSlidingBlocks = cartridgeCount * 4;

  const housingBlockHeightMm = H_mm * 0.44;
  const jawHalfWidthMm = (W_mm - gap_mm - 3.0) * 0.46;
  const jawHalfHeightMm = H_mm * 0.24;
  const jawHalfDepthMm = biteD_mm;

  const wedgeRampRunMm = jawHalfWidthMm;
  const wedgeSlopeRatio = Math.tan(thetaRad);
  const wedgeRampRiseMm = wedgeRampRunMm * wedgeSlopeRatio;

  const effectiveVerticalDriveMm = stroke_mm * 0.5;
  const horizontalSlidePerHalfMm = effectiveVerticalDriveMm * wedgeSlopeRatio;
  const mechanicalAdvantage = 1 / Math.max(0.25, wedgeSlopeRatio);

  const contactAreaMm2 = biteW_mm * Math.min(biteD_mm, 12);
  const targetFlowStressMPa = sheetT_mm > 1.2 ? 360 : 280;
  const recommendedRamForceKN =
    0.001 * (biteW_mm * sheetT_mm * targetFlowStressMPa * (1 + wedgeSlopeRatio * 0.35));
  const recommendedRamForceTons = recommendedRamForceKN * 0.1124;
  const effectiveJawClampKN = recommendedRamForceKN * (1 / (1 + 0.15 * mechanicalAdvantage));

  const serrationToothCountPerHalf =
    input.faceStyle === 'serrated-steel'
      ? Math.max(3, Math.floor((jawHalfWidthMm - 1.2) / pitch_mm))
      : 0;

  const springPocketCountPerCartridge = input.jawAction === 'stretch' ? 4 : 2;
  const springWireDiaMm = Math.max(0.65, Math.min(1.4, springDia_mm * 0.14));
  const springFreeLengthMm =
    input.jawAction === 'stretch'
      ? Math.max(10, (W_mm - 2 * jawHalfWidthMm) * 0.5 + 8)
      : Math.max(12, jawHalfWidthMm * 0.85);
  const springCompressionTravelMm =
    horizontalSlidePerHalfMm * (input.jawAction === 'stretch' ? 1.0 : 2.0);
  const activeCoils = Math.max(5, Math.floor((springFreeLengthMm * 0.45) / springWireDiaMm));
  const springSolidLengthMm = (activeCoils + 2) * springWireDiaMm;
  const compressedLengthMm = springFreeLengthMm - springCompressionTravelMm - 2.0;
  const springBindClearanceMm = compressedLengthMm - springSolidLengthMm;

  const singleHousingVolM3 = (W_mm * D_mm * housingBlockHeightMm * 0.72) / 1e9;
  const singleJawVolM3 = (jawHalfWidthMm * jawHalfDepthMm * jawHalfHeightMm * 0.78) / 1e9;

  const finishedMassOneCartridgeKg =
    2 * singleHousingVolM3 * housingMat.densityKgM3 +
    4 * singleJawVolM3 * jawMat.densityKgM3;
  const totalFinishedMassKg = finishedMassOneCartridgeKg * cartridgeCount;

  const rawHousingVolM3 = ((W_mm + 4) * (D_mm + 3) * (housingBlockHeightMm + 4)) / 1e9;
  const rawJawBarVolM3 =
    ((jawHalfWidthMm * 2 + 10) * (jawHalfDepthMm + 3) * (jawHalfHeightMm + 4)) / 1e9;
  const totalRawStockMassKg =
    cartridgeCount *
    (2 * rawHousingVolM3 * housingMat.densityKgM3 + 2 * rawJawBarVolM3 * jawMat.densityKgM3);

  const warnings: string[] = [];
  if (thetaDeg < 22) {
    warnings.push(
      `Shallow wedge angle (${thetaDeg}° from vertical) reduces horizontal gather/stretch stroke per press cycle and increases wedge binding risk.`
    );
  }
  if (thetaDeg > 33) {
    warnings.push(
      `Steep wedge angle (${thetaDeg}° from vertical) reduces clamping force ratio and can allow sheet slip before upset.`
    );
  }
  if (springBindClearanceMm < 1.0) {
    warnings.push(
      `Return spring pocket bind margin is tight (${fmtDim(springBindClearanceMm, 2)}). Increase pocket diameter/depth or reduce stroke.`
    );
  }
  if (input.faceStyle === 'serrated-steel' && input.materialId === 'bronze-sae660') {
    warnings.push(
      'Fine serrated teeth on SAE 660 bronze wear rapidly on steel sheet. Use Smooth Radius faces for bronze or switch to O1/D2 for serrated steel jaws.'
    );
  }
  if (input.faceStyle === 'polyurethane-95a' && sheetT_mm > 1.25) {
    warnings.push(
      '95A polyurethane pads are rated up to ~1.2 mm (18ga) aluminum or light mild steel; heavier gauges will shear the elastomer face.'
    );
  }
  if (jawHalfDepthMm < 10) {
    warnings.push(
      'Jaw bite depth is under 10 mm; narrow working face may limit flange engagement.'
    );
  }
  if (contactAreaMm2 < 100) {
    warnings.push(
      'Small jaw contact footprint concentrates stress; verify cartridge pin shear strength.'
    );
  }

  const isPaired = input.jawAction === 'paired-set';
  const bom: ToolBillItem[] = [
    {
      itemNo: 1,
      partName: isPaired
        ? 'Upper & Lower Cartridge Housings (Shrink + Stretch)'
        : `Upper & Lower Cartridge Housings (${input.jawAction === 'shrink' ? 'Shrinker' : 'Stretcher'})`,
      qty: 2 * cartridgeCount,
      material: housingMat.shortLabel,
      rawStockSize: `${fmtDim(W_mm + 4)} × ${fmtDim(D_mm + 3)} × ${fmtDim(housingBlockHeightMm + 4)}`,
      finishedSize: `${fmtDim(W_mm)} × ${fmtDim(D_mm)} × ${fmtDim(housingBlockHeightMm)}`,
      toleranceSpec: '±0.05 mm body / ±0.15° ramp',
      notes: 'Clevis tang thickness matched to frame fork + H7 cross-pin bore',
    },
    {
      itemNo: 2,
      partName: 'Split Sliding Jaw Blocks (Left & Right Halves)',
      qty: totalSlidingBlocks,
      material: jawMat.shortLabel,
      rawStockSize: `${fmtDim(jawHalfWidthMm * 2 + 8)} × ${fmtDim(jawHalfDepthMm + 3)} × ${fmtDim(jawHalfHeightMm + 3)} (cut 2× per bar)`,
      finishedSize: `${fmtDim(jawHalfWidthMm)} × ${fmtDim(jawHalfDepthMm)} × ${fmtDim(jawHalfHeightMm)}`,
      toleranceSpec: '0.02–0.04 mm slide clearance',
      notes:
        input.faceStyle === 'serrated-steel'
          ? `${serrationToothCountPerHalf} teeth @ ${fmtDim(pitch_mm, 2)} pitch, ${fmtDim(toothD_mm, 2)} deep`
          : input.faceStyle === 'polyurethane-95a'
            ? 'Recessed 3.0 mm pocket for bonded 95A urethane insert'
            : 'Ground smooth face with R0.6 mm non-marring lead-in',
    },
    {
      itemNo: 3,
      partName: 'Compression Return Springs (Music Wire ASTM A228)',
      qty: springPocketCountPerCartridge * cartridgeCount,
      material: 'Spring Steel (Music Wire)',
      rawStockSize: `OD ${fmtDim(springDia_mm - 0.5, 2)} × Wire ${fmtDim(springWireDiaMm, 2)} × Free ${fmtDim(springFreeLengthMm, 1)}`,
      finishedSize: `Fits Ø${fmtDim(springDia_mm, 2)} pocket`,
      toleranceSpec: `Solid ht ≤ ${fmtDim(springSolidLengthMm, 1)}`,
      notes:
        input.jawAction === 'stretch'
          ? 'Installed in outboard retaining pockets (pulls halves together)'
          : 'Installed in center parting pockets (pushes halves apart)',
    },
    {
      itemNo: 4,
      partName: 'Hardened Retaining Roll / Dowel Pins',
      qty: 4 * cartridgeCount,
      material: 'Alloy Spring Steel (DIN 1481 / ISO 8752)',
      rawStockSize: `Ø${fmtDim(Math.max(3, springDia_mm * 0.45), 2)} × ${fmtDim(D_mm - 2, 1)}`,
      finishedSize: 'Press-fit in housing cheek walls',
      toleranceSpec: 'H7 / m6 housing cheek fit',
      notes: 'Retains sliding jaw halves inside wedge pocket via slotted relief',
    },
    {
      itemNo: 5,
      partName: 'Main Ram / Anvil Drive Pins',
      qty: 2 * cartridgeCount,
      material: '4140 / 12.9 Socket Shoulder Pin',
      rawStockSize: `Ø${fmtDim(pinDia_mm, 2)} × ${fmtDim(D_mm + 16, 1)}`,
      finishedSize: `Ø${fmtDim(pinDia_mm, 2)} clevis bore`,
      toleranceSpec: 'H7 slip-fit in cartridge tang',
      notes: 'Grease lightly with MoS2 assembly paste before installation',
    },
  ];

  if (input.faceStyle === 'polyurethane-95a') {
    bom.push({
      itemNo: 6,
      partName: '95A Polyurethane Grip Face Pads',
      qty: totalSlidingBlocks,
      material: '95A Shore Cast Urethane',
      rawStockSize: `${fmtDim(jawHalfWidthMm, 1)} × ${fmtDim(jawHalfDepthMm, 1)} × ${fmtDim(4.0, 1)}`,
      finishedSize: 'Bonded / pinned 1.0 mm proud of carrier pocket',
      toleranceSpec: '±0.10 mm flush trim',
      notes: 'Use 3M DP420 or cyanoacrylate + 2 mm blind alignment pins',
    });
  }

  const faceNote =
    input.faceStyle === 'serrated-steel'
      ? `Single-point fly-cut or index-mill ${serrationToothCountPerHalf} serrations per jaw half at ${fmtDim(pitch_mm, 2)} pitch × ${fmtDim(toothD_mm, 2)} deep, canted 15° toward ${input.jawAction === 'stretch' ? 'outer edges (pull grip)' : 'centerline (gather grip)'}.`
      : input.faceStyle === 'polyurethane-95a'
        ? `End-mill a 3.0 mm deep recessed pocket leaving a 1.5 mm front containment rim on each jaw face to key the 95A urethane pad.`
        : `Finish-mill working face square, then hand-stone a smooth R0.6 mm radius along leading & parting edges so aluminum skin never scores.`;

  const machiningOps: MachiningStepSpec[] = [
    {
      opNumber: 'OP 10',
      operation: 'Saw & Square Bar Stock Blanks',
      machine: 'Horizontal Bandsaw + Vertical Mill',
      workholding: 'Precision Kurt-style mill vise + parallels',
      datumAndTolerance: 'All 6 faces perpendicular within 0.02 mm / 25 mm',
      instruction: `Cut ${2 * cartridgeCount} housing blanks (${housingMat.shortLabel}) and ${2 * cartridgeCount} double-length jaw blanks (${jawMat.shortLabel}) with +0.5 mm stock. Fly-cut and finish-square to final outer envelope (${fmtDim(W_mm)} × ${fmtDim(D_mm)}).`,
    },
    {
      opNumber: 'OP 20',
      operation: 'Machine Clevis / Drive Tang & Pin Bores',
      machine: 'Vertical Mill / CNC 3-Axis',
      workholding: 'Mill vise against fixed stop',
      datumAndTolerance: `Ø${fmtDim(pinDia_mm, 2)} H7 (+0.015 / -0.000)`,
      instruction: `Step-mill top & bottom mounting tangs to match your machine fork slot width, then spot, drill, and ream the Ø${fmtDim(pinDia_mm, 2)} drive pin bores cleanly on centerline.`,
    },
    {
      opNumber: 'OP 30',
      operation: `Mill ${thetaDeg}° V-Wedge Pocket in Housings`,
      machine: 'Vertical Mill + Sine Vise / Tilting Angle Plate',
      workholding: `Set housing at ${thetaDeg}° from vertical datum`,
      datumAndTolerance: `Ramp angle ${thetaDeg}° ±0.15° (matched pair symmetry)`,
      instruction:
        input.jawAction === 'shrink'
          ? `Mill converging /\\ V-ramps into the housing face so closing the cartridge forces both jaw blocks inward toward centerline.`
          : input.jawAction === 'stretch'
            ? `Mill diverging \\/ V-ramps into the housing face so closing the cartridge forces both jaw blocks outward apart from centerline.`
            : `Machine one upper/lower housing pair with converging /\\ Shrink ramps and the second pair with diverging \\/ Stretch ramps.`,
    },
    {
      opNumber: 'OP 40',
      operation: `Cut Matching ${thetaDeg}° Back Slope on Jaw Blanks`,
      machine: 'Vertical Mill + Sine Vise',
      workholding: 'Same sine setup as OP 30 to guarantee identical angle',
      datumAndTolerance: 'Blue-check contact ≥ 85% across full ramp face',
      instruction: `Machine the jaw blank backs to match the housing wedge angle before splitting. Cut a shallow 0.4 mm oil/grease retention groove across the sliding back face.`,
    },
    {
      opNumber: 'OP 50',
      operation: 'Working Face Profile (Serrations / Smooth / Pocket)',
      machine: 'Vertical Mill / Surface Grinder',
      workholding: 'Mill vise on parallels',
      datumAndTolerance: 'Coplanar jaw faces within 0.02 mm across pair',
      instruction: faceNote,
    },
    {
      opNumber: 'OP 60',
      operation: 'Slitting Saw Split & Return Spring Pockets',
      machine: 'Vertical Mill + Arbors / Drills',
      workholding: 'Vise clamping full jaw width cleanly',
      datumAndTolerance: `Center parting gap ${fmtDim(gap_mm, 2)} + Ø${fmtDim(springDia_mm, 2)} pocket`,
      instruction: `Part each full jaw blank into Left & Right halves using a thin slitting saw (adjust width for ${fmtDim(gap_mm, 2)} parting clearance). Spot and drill blind Ø${fmtDim(springDia_mm, 2)} spring pockets and retaining pin clearance slots.`,
    },
    {
      opNumber: 'OP 70',
      operation: 'Heat Treat, Temper & Final Lapping',
      machine: 'Kiln / Torch + Oil Quench + Surface Plate',
      workholding: 'Stainless foil wrap (D2) or anti-scale coating (O1)',
      datumAndTolerance: `${jawMat.heatTreat.targetHrc} · final lap 600-grit`,
      instruction: `${jawMat.heatTreat.austenitizeC} → ${jawMat.heatTreat.quenchMedium} → ${jawMat.heatTreat.temperSchedule}. Stone/lap sliding wedge backs on granite plate with 400–600 grit SiC paper and assemble with molybdenum disulfide grease.`,
    },
  ];

  return {
    toolId: input.toolId,
    cartridgeCount,
    totalSlidingBlocks,
    housingBlockWidth: rnd(W_mm * fromMm),
    housingBlockHeight: rnd(housingBlockHeightMm * fromMm),
    housingBlockDepth: rnd(D_mm * fromMm),
    jawHalfWidth: rnd(jawHalfWidthMm * fromMm),
    jawHalfHeight: rnd(jawHalfHeightMm * fromMm),
    jawHalfDepth: rnd(jawHalfDepthMm * fromMm),
    wedgeRampRun: rnd(wedgeRampRunMm * fromMm),
    wedgeRampRise: rnd(wedgeRampRiseMm * fromMm),
    wedgeSlopeRatio: Number(wedgeSlopeRatio.toFixed(3)),
    mechanicalAdvantage: Number(mechanicalAdvantage.toFixed(2)),
    horizontalSlidePerStroke: rnd(horizontalSlidePerHalfMm * fromMm, unit === 'in' ? 4 : 2),
    recommendedRamForceKN: Number(recommendedRamForceKN.toFixed(1)),
    recommendedRamForceTons: Number(recommendedRamForceTons.toFixed(2)),
    effectiveJawClampKN: Number(effectiveJawClampKN.toFixed(1)),
    serrationToothCountPerHalf,
    springWireDia: rnd(springWireDiaMm * fromMm, unit === 'in' ? 3 : 2),
    springFreeLength: rnd(springFreeLengthMm * fromMm, unit === 'in' ? 3 : 1),
    springSolidLength: rnd(springSolidLengthMm * fromMm, unit === 'in' ? 3 : 1),
    springCompressionTravel: rnd(springCompressionTravelMm * fromMm, unit === 'in' ? 4 : 2),
    springBindClearance: rnd(springBindClearanceMm * fromMm, unit === 'in' ? 3 : 2),
    slidingFitClearance: unit === 'in' ? '0.0008"–0.0015" (H7/g6)' : '0.02–0.04 mm (H7/g6)',
    pinFitSpec: `Ø${fmtDim(pinDia_mm, 2)} H7`,
    joggleHorizontalClearance: 0,
    joggleTransitionAngleDeg: 0,
    joggleArcAllowance: 0,
    beadFemaleWidth: 0,
    beadFemaleDepth: 0,
    beadDrawStrainPct: 0,
    beadGuidePinDia: 0,
    totalFinishedMassKg: Number(totalFinishedMassKg.toFixed(3)),
    totalRawStockMassKg: Number(totalRawStockMassKg.toFixed(3)),
    heatTreatJaw: jawMat.heatTreat,
    heatTreatHousing: housingMat.heatTreat,
    bom,
    machiningOps,
    warnings,
  };
}
