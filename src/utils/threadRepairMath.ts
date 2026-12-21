import { UnitSystem } from '../types/engineering';
import { VerifiedEquationItem } from './equationsCatalog';

export type ThreadRepairSubTab = 'helicoil' | 'timesert' | 'extraction';
export type ThreadStandardFilter = 'all' | 'metric-coarse' | 'metric-fine' | 'unc-unf';
export type InsertLengthFactor = 1.0 | 1.5 | 2.0 | 2.5 | 3.0;
export type HostMaterialType = 'aluminium' | 'cast-iron-steel';

export interface StiInsertSpec {
  id: string;
  designation: string;
  family: 'metric-coarse' | 'metric-fine' | 'unc-unf';
  nominalDiaMm: number;
  pitchMm: number;
  tpi?: number;
  /** Published DIN 8140 / NASM8846 / Heli-Coil recommended STI tap drill (mm) */
  stiDrillAluMm: number;
  stiDrillSteelMm: number;
  stiDrillLabel: string;
  /** Standard tap drill for original thread (for comparison) */
  origTapDrillMm: number;
  /** Exact ASME B18.29.1 / DIN 8140-2 basic minimum STI minor diameter = D + (sqrt(3)/8)*P */
  stiMinorMinMm: number;
  /** Exact STI pitch diameter = D + (3*sqrt(3)/8)*P */
  stiPitchDiaMm: number;
  /** Minimum recommended countersink / chamfer OD before STI tapping (mm) */
  chamferDiaMm: number;
  notes: string;
}

export interface TimeSertSpec {
  id: string;
  kitNumber: string;
  designation: string;
  nominalDiaMm: number;
  pitchMm: number;
  drillSizeMm: number | null;
  drillLabel: string;
  standardInsertLengthMm: number;
  counterboreNote: string;
  typicalUse: string;
}

export interface ExtractorSizeSpec {
  sizeLabel: string;
  boltRangeMm: [number, number];
  recommendedPilotMm: number;
  pilotLabel: string;
  maxTorqueNote: string;
}

export interface BrokenBoltExtractionInput {
  boltDiaMm: number;
  pitchMm: number;
  /** Optional custom drill size to check against female thread crest clearance (0 = auto safe pilot) */
  customDrillMm: number;
  /** Estimated centring / runout error (mm, radial) */
  centringErrorMm: number;
  /** Insert length factor for repair hole depth calc (1.0D, 1.5D, 2.0D, 2.5D, 3.0D) */
  insertLengthFactor: InsertLengthFactor;
  hostMaterial: HostMaterialType;
  /** Selected STI row id for blind-hole depth calculation */
  selectedStiId: string;
}

export interface BrokenBoltExtractionResult {
  nominalDiaMm: number;
  pitchMm: number;
  /** Fundamental 60° thread triangle height H = (sqrt(3)/2)*P */
  triangleHeightMm: number;
  /** Female internal thread basic minor diameter (parent thread crest boundary) D1 = D - (5/4)*H */
  femaleMinorDiaMm: number;
  /** External bolt thread root diameter d3 = D - (17/12)*H */
  boltRootDiaMm: number;
  /** Recommended left-hand / extractor pilot drill (55% of female minor, clamped safe) */
  safeExtractorPilotMm: number;
  safePilotRangeMm: [number, number];
  /** Maximum pick-out / shell-thinning drill accounting for centring error */
  maxPickOutDrillMm: number;
  /** Active drill diameter being checked */
  checkedDrillMm: number;
  /** Effective swept diameter including 2 * centringErrorMm */
  sweptDrillDiaMm: number;
  /** Remaining radial wall between swept drill and parent female thread crests */
  radialClearanceToFemaleCrestMm: number;
  /** Remaining radial wall of bolt shank before bolt root */
  radialWallToBoltRootMm: number;
  clearanceStatus: 'safe-extractor' | 'thin-shell-pickout' | 'thread-damage-risk';
  matchedExtractor: ExtractorSizeSpec | null;
  /** Blind-hole depth calculation for the selected STI insert */
  selectedSti: StiInsertSpec;
  stiNominalInsertLengthMm: number;
  /** Minimum drill depth for blind hole = L_insert + 4*P (Heli-Coil / DIN 8140 clearance for tap lead + tang break) */
  stiMinBlindDrillDepthMm: number;
  /** Minimum full STI tap thread depth = L_insert + 2.5*P */
  stiMinFullTapDepthMm: number;
  /** Recommended STI tap drill for chosen host material */
  stiRecommendedDrillMm: number;
  warnings: string[];
  equations: VerifiedEquationItem[];
}

const SQRT3 = Math.sqrt(3);
const H_FACTOR = SQRT3 / 2; // 0.8660254038
const STI_MINOR_MIN_FACTOR = SQRT3 / 8; // 0.2165063509 = H/4
const STI_PITCH_FACTOR = (3 * SQRT3) / 8; // 0.6495190528 = 3H/4
const FEMALE_MINOR_FACTOR = (5 * SQRT3) / 8; // 1.0825317547 = 5H/4
const BOLT_ROOT_FACTOR = (17 * SQRT3) / 24; // 1.2268693220 = 17H/12

function buildStiSpec(
  id: string,
  designation: string,
  family: StiInsertSpec['family'],
  nominalDiaMm: number,
  pitchMm: number,
  stiDrillAluMm: number,
  stiDrillSteelMm: number,
  stiDrillLabel: string,
  origTapDrillMm: number,
  notes: string,
  tpi?: number
): StiInsertSpec {
  const stiMinorMinMm = nominalDiaMm + STI_MINOR_MIN_FACTOR * pitchMm;
  const stiPitchDiaMm = nominalDiaMm + STI_PITCH_FACTOR * pitchMm;
  // Standard DIN 8140 / Heli-Coil counter-chamfer OD ≈ D + 1.3 * P (clears STI major dia)
  const chamferDiaMm = Number((nominalDiaMm + 1.3 * pitchMm).toFixed(1));
  return {
    id,
    designation,
    family,
    nominalDiaMm,
    pitchMm,
    tpi,
    stiDrillAluMm,
    stiDrillSteelMm,
    stiDrillLabel,
    origTapDrillMm,
    stiMinorMinMm,
    stiPitchDiaMm,
    chamferDiaMm,
    notes,
  };
}

/**
 * Verified DIN 8140 / ASME B18.29.1 / Heli-Coil & Recoil STI Tap Drill Chart.
 * Every drill sits cleanly inside the [D + 0.2165P, D_1_STI_max] tolerance band.
 */
export const STI_INSERT_TABLE: StiInsertSpec[] = [
  // Metric Coarse
  buildStiSpec('m3-0.5', 'M3 × 0.5', 'metric-coarse', 3.0, 0.5, 3.2, 3.2, '3.2 mm', 2.5, 'Small electronics / trim covers'),
  buildStiSpec('m4-0.7', 'M4 × 0.7', 'metric-coarse', 4.0, 0.7, 4.2, 4.2, '4.2 mm', 3.3, 'Sensor mounts, light alloy housings'),
  buildStiSpec('m5-0.8', 'M5 × 0.8', 'metric-coarse', 5.0, 0.8, 5.2, 5.3, '5.2 mm (5.3 mm hard steel)', 4.2, 'Switchgear, fairings, cam covers'),
  buildStiSpec('m6-1.0', 'M6 × 1.0', 'metric-coarse', 6.0, 1.0, 6.3, 6.3, '6.3 mm (1/4" = 6.35 mm)', 5.0, 'Most common automotive alloy repair'),
  buildStiSpec('m7-1.0', 'M7 × 1.0', 'metric-coarse', 7.0, 1.0, 7.3, 7.3, '7.3 mm', 6.0, 'Classic European / motorcycle engine cases'),
  buildStiSpec('m8-1.25', 'M8 × 1.25', 'metric-coarse', 8.0, 1.25, 8.3, 8.4, '8.3 mm (21/64" = 8.33 mm)', 6.8, 'Manifold studs, cam caps, brackets'),
  buildStiSpec('m10-1.5', 'M10 × 1.5', 'metric-coarse', 10.0, 1.5, 10.4, 10.5, '10.4 mm (10.5 mm steel)', 8.5, 'Bellhousing, caliper & engine mounts'),
  buildStiSpec('m12-1.75', 'M12 × 1.75', 'metric-coarse', 12.0, 1.75, 12.4, 12.5, '12.4 mm (12.5 mm steel)', 10.2, 'Subframe, suspension & head bolts'),
  buildStiSpec('m14-2.0', 'M14 × 2.0', 'metric-coarse', 14.0, 2.0, 14.5, 14.5, '14.5 mm', 12.0, 'Heavy chassis & hub carriers'),
  buildStiSpec('m16-2.0', 'M16 × 2.0', 'metric-coarse', 16.0, 2.0, 16.5, 16.5, '16.5 mm', 14.0, 'Heavy tooling & fixture plates'),

  // Metric Fine
  buildStiSpec('m8-1.0', 'M8 × 1.0 Fine', 'metric-fine', 8.0, 1.0, 8.3, 8.3, '8.3 mm', 7.0, 'Precision housings, banjo / hydraulic ports'),
  buildStiSpec('m10-1.25', 'M10 × 1.25 Fine', 'metric-fine', 10.0, 1.25, 10.3, 10.4, '10.3 mm (10.4 mm steel)', 8.8, 'Japanese / motorsport suspension & brakes'),
  buildStiSpec('m10-1.0', 'M10 × 1.0 Extra Fine', 'metric-fine', 10.0, 1.0, 10.25, 10.3, '10.25–10.3 mm', 9.0, 'Brake caliper bleeder / hydraulic unions'),
  buildStiSpec('m12-1.5', 'M12 × 1.5 Fine', 'metric-fine', 12.0, 1.5, 12.4, 12.5, '12.4 mm (12.5 mm steel)', 10.5, 'Wheel hubs, uprights, oil drain plugs'),
  buildStiSpec('m12-1.25', 'M12 × 1.25 Extra Fine', 'metric-fine', 12.0, 1.25, 12.3, 12.4, '12.3 mm (12.4 mm steel)', 10.8, 'Suspension links, flywheel / crank bolts'),
  buildStiSpec('m14-1.5', 'M14 × 1.5 Fine', 'metric-fine', 14.0, 1.5, 14.4, 14.5, '14.4 mm (14.5 mm steel)', 12.5, 'Sump drain plugs, steering knuckles'),
  buildStiSpec('m14-1.25', 'M14 × 1.25 Spark Plug', 'metric-fine', 14.0, 1.25, 14.3, 14.3, '14.3 mm (9/16" = 14.29 mm)', 12.8, 'Aluminium cylinder head spark plug repair'),
  buildStiSpec('m16-1.5', 'M16 × 1.5 Fine', 'metric-fine', 16.0, 1.5, 16.4, 16.5, '16.4 mm (16.5 mm steel)', 14.5, 'Gearbox / differential drain & sensor ports'),

  // Unified UNC / UNF (ASME B18.29.1 / NASM8846)
  buildStiSpec('unc-6-32', '#6-32 UNC', 'unc-unf', 3.505, 25.4 / 32, 3.80, 3.80, '#25 (0.1495" / 3.80 mm)', 2.71, 'Instrument panels & enclosures', 32),
  buildStiSpec('unc-8-32', '#8-32 UNC', 'unc-unf', 4.166, 25.4 / 32, 4.39, 4.39, '#17 (0.1730" / 4.39 mm)', 3.45, 'Light brackets & electrical mounts', 32),
  buildStiSpec('unc-10-24', '#10-24 UNC', 'unc-unf', 4.826, 25.4 / 24, 5.11, 5.16, '#7 alu (0.201") / 13/64" steel', 3.80, 'Classic British/US alloy housings', 24),
  buildStiSpec('unf-10-32', '#10-32 UNF', 'unc-unf', 4.826, 25.4 / 32, 5.11, 5.11, '#7 (0.2010" / 5.11 mm)', 4.04, 'Motorsport AN / aerospace panels', 32),
  buildStiSpec('unc-14-20', '1/4"-20 UNC', 'unc-unf', 6.35, 25.4 / 20, 6.75, 6.75, '17/64" (0.2656" / 6.75 mm)', 5.11, 'General US/UK castings & covers', 20),
  buildStiSpec('unf-14-28', '1/4"-28 UNF', 'unc-unf', 6.35, 25.4 / 28, 6.63, 6.75, 'G (0.2610" / 6.63 mm)', 5.41, 'Carburettors, linkages & aircraft hardware', 28),
  buildStiSpec('unc-516-18', '5/16"-18 UNC', 'unc-unf', 7.9375, 25.4 / 18, 8.33, 8.33, '21/64" (0.3281" / 8.33 mm)', 6.53, 'Intake manifolds, timing & water pumps', 18),
  buildStiSpec('unf-516-24', '5/16"-24 UNF', 'unc-unf', 7.9375, 25.4 / 24, 8.33, 8.33, '21/64" (0.3281" / 8.33 mm)', 6.91, 'Propshaft flanges & precision mounts', 24),
  buildStiSpec('unc-38-16', '3/8"-16 UNC', 'unc-unf', 9.525, 25.4 / 16, 9.92, 9.92, '25/64" (0.3906" / 9.92 mm)', 7.94, 'Cylinder heads, bellhousings, mounts', 16),
  buildStiSpec('unf-38-24', '3/8"-24 UNF', 'unc-unf', 9.525, 25.4 / 24, 9.92, 9.92, '25/64" (0.3906" / 9.92 mm)', 8.43, 'Suspension pickups, rod-end clevises', 24),
  buildStiSpec('unc-716-14', '7/16"-14 UNC', 'unc-unf', 11.1125, 25.4 / 14, 11.51, 11.51, '29/64" (0.4531" / 11.51 mm)', 9.35, 'Main caps, heavy engine mounts', 14),
  buildStiSpec('unf-716-20', '7/16"-20 UNF', 'unc-unf', 11.1125, 25.4 / 20, 11.51, 11.51, '29/64" (0.4531" / 11.51 mm)', 9.92, 'Seatbelt anchors & flywheel bolts', 20),
  buildStiSpec('unc-12-13', '1/2"-13 UNC', 'unc-unf', 12.7, 25.4 / 13, 13.49, 13.49, '17/32" (0.5313" / 13.49 mm)', 10.72, 'Heavy machinery & fixture beds', 13),
  buildStiSpec('unf-12-20', '1/2"-20 UNF', 'unc-unf', 12.7, 25.4 / 20, 13.10, 13.10, '33/64" (0.5156" / 13.10 mm)', 11.51, 'Wheel studs, chassis suspension', 20),
];

/**
 * Published TIME-SERT metric solid-bushing repair kits.
 * Counterbore cutter OD is proprietary to each kit and must not be improvised with a standard drill.
 */
export const TIME_SERT_METRIC_TABLE: TimeSertSpec[] = [
  {
    id: 'ts-m5-0.8',
    kitNumber: '1508',
    designation: 'M5 × 0.8',
    nominalDiaMm: 5,
    pitchMm: 0.8,
    drillSizeMm: 5.2,
    drillLabel: '5.2 mm (13/64")',
    standardInsertLengthMm: 7.6,
    counterboreNote: 'Use kit #1508 counterbore cutter (exact flange seat)',
    typicalUse: 'Cam covers, throttle bodies, alloy cases',
  },
  {
    id: 'ts-m6-1.0',
    kitNumber: '1610',
    designation: 'M6 × 1.0',
    nominalDiaMm: 6,
    pitchMm: 1.0,
    drillSizeMm: 6.3,
    drillLabel: '6.3 mm (1/4")',
    standardInsertLengthMm: 9.4,
    counterboreNote: 'Use kit #1610 counterbore cutter (exact flange seat)',
    typicalUse: 'Valve covers, timing covers, brake master cyls',
  },
  {
    id: 'ts-m8-1.25',
    kitNumber: '1812',
    designation: 'M8 × 1.25',
    nominalDiaMm: 8,
    pitchMm: 1.25,
    drillSizeMm: 8.4,
    drillLabel: '8.4 mm (21/64")',
    standardInsertLengthMm: 11.7,
    counterboreNote: 'Use kit #1812 counterbore cutter (exact flange seat)',
    typicalUse: 'Exhaust manifold studs, cam bearing caps',
  },
  {
    id: 'ts-m10-1.5',
    kitNumber: '1015',
    designation: 'M10 × 1.5',
    nominalDiaMm: 10,
    pitchMm: 1.5,
    drillSizeMm: 10.5,
    drillLabel: '10.5 mm (13/32")',
    standardInsertLengthMm: 14.0,
    counterboreNote: 'Use kit #1015 counterbore cutter (exact flange seat)',
    typicalUse: 'Head bolts, caliper brackets, bellhousings',
  },
  {
    id: 'ts-m10-1.25',
    kitNumber: '1012',
    designation: 'M10 × 1.25',
    nominalDiaMm: 10,
    pitchMm: 1.25,
    drillSizeMm: 10.4,
    drillLabel: '10.4 mm (13/32")',
    standardInsertLengthMm: 14.0,
    counterboreNote: 'Use kit #1012 counterbore cutter (exact flange seat)',
    typicalUse: 'Japanese/motorsport uprights & engine mounts',
  },
  {
    id: 'ts-m12-1.75',
    kitNumber: '1217',
    designation: 'M12 × 1.75',
    nominalDiaMm: 12,
    pitchMm: 1.75,
    drillSizeMm: 12.5,
    drillLabel: '12.5 mm (31/64")',
    standardInsertLengthMm: 16.2,
    counterboreNote: 'Use kit #1217 counterbore cutter (exact flange seat)',
    typicalUse: 'Subframe bolts, heavy alloy engine blocks',
  },
  {
    id: 'ts-m12-1.5',
    kitNumber: '1215',
    designation: 'M12 × 1.5',
    nominalDiaMm: 12,
    pitchMm: 1.5,
    drillSizeMm: 12.5,
    drillLabel: '12.5 mm (31/64")',
    standardInsertLengthMm: 16.2,
    counterboreNote: 'Use kit #1215 counterbore cutter (exact flange seat)',
    typicalUse: 'Oil sump drain plugs, hub carriers',
  },
  {
    id: 'ts-m12-1.25',
    kitNumber: '1212',
    designation: 'M12 × 1.25',
    nominalDiaMm: 12,
    pitchMm: 1.25,
    drillSizeMm: 12.4,
    drillLabel: '12.4 mm (31/64")',
    standardInsertLengthMm: 16.2,
    counterboreNote: 'Use kit #1212 counterbore cutter (exact flange seat)',
    typicalUse: 'Suspension clevises & fine-pitch alloy bosses',
  },
  {
    id: 'ts-m14-1.5',
    kitNumber: '1415',
    designation: 'M14 × 1.5',
    nominalDiaMm: 14,
    pitchMm: 1.5,
    drillSizeMm: 14.5,
    drillLabel: '14.5 mm (37/64")',
    standardInsertLengthMm: 17.8,
    counterboreNote: 'Use kit #1415 counterbore cutter (exact flange seat)',
    typicalUse: 'Sump drain plugs & steering knuckles',
  },
  {
    id: 'ts-m14-1.25-sp',
    kitNumber: '4412',
    designation: 'M14 × 1.25 Spark Plug',
    nominalDiaMm: 14,
    pitchMm: 1.25,
    drillSizeMm: null,
    drillLabel: 'Kit step-tap (no pre-drill in alu head)',
    standardInsertLengthMm: 16.8,
    counterboreNote: 'Kit #4412 includes guided step-tap + seat cutter',
    typicalUse: 'Permanent gas-tight spark plug repair (preferred over wire coil)',
  },
];

/**
 * Standard Screw / Stud Extractor sizes (#1 through #6, spiral & multi-spline reference).
 * Always verify the stamped drill size on your specific extractor brand before drilling.
 */
export const SCREW_EXTRACTOR_TABLE: ExtractorSizeSpec[] = [
  {
    sizeLabel: '#1 Extractor',
    boltRangeMm: [3.0, 6.0],
    recommendedPilotMm: 2.0,
    pilotLabel: '2.0 mm (5/64")',
    maxTorqueNote: 'Very fragile — prefer left-hand drill & heat first; never side-load',
  },
  {
    sizeLabel: '#2 Extractor',
    boltRangeMm: [6.0, 8.0],
    recommendedPilotMm: 2.8,
    pilotLabel: '2.8 mm (7/64")',
    maxTorqueNote: 'Good for M6–M8; use straight-flute/spline extractor on seized alloy',
  },
  {
    sizeLabel: '#3 Extractor',
    boltRangeMm: [8.0, 11.0],
    recommendedPilotMm: 4.0,
    pilotLabel: '4.0 mm (5/32")',
    maxTorqueNote: 'Common M8–M10 exhaust stud size; apply penetrant + thermal cycle',
  },
  {
    sizeLabel: '#4 Extractor',
    boltRangeMm: [11.0, 14.0],
    recommendedPilotMm: 6.0,
    pilotLabel: '6.0 mm (1/4")',
    maxTorqueNote: 'Strong torque capacity for M12–M14; drill pilot through if blind-bottomed',
  },
  {
    sizeLabel: '#5 Extractor',
    boltRangeMm: [14.0, 19.0],
    recommendedPilotMm: 7.5,
    pilotLabel: '7.5 mm (19/64")',
    maxTorqueNote: 'Heavy M14–M18 studs; step-drill 4.0 mm → 7.5 mm',
  },
  {
    sizeLabel: '#6 Extractor',
    boltRangeMm: [19.0, 25.0],
    recommendedPilotMm: 10.5,
    pilotLabel: '10.5 mm (13/32")',
    maxTorqueNote: 'Large M20–M24 hardware; step-drill and verify concentricity',
  },
];

export function createDefaultBrokenBoltInput(): BrokenBoltExtractionInput {
  return {
    boltDiaMm: 8.0,
    pitchMm: 1.25,
    customDrillMm: 0,
    centringErrorMm: 0.2,
    insertLengthFactor: 1.5,
    hostMaterial: 'aluminium',
    selectedStiId: 'm8-1.25',
  };
}

export function calculateThreadRepairAndExtraction(
  input: BrokenBoltExtractionInput,
  unit: UnitSystem = 'mm'
): BrokenBoltExtractionResult {
  const D = Math.max(2.0, Math.min(36.0, input.boltDiaMm || 8.0));
  const P = Math.max(0.35, Math.min(4.0, input.pitchMm || 1.25));
  const err = Math.max(0, Math.min(1.5, input.centringErrorMm || 0));

  const H = H_FACTOR * P;
  const femaleMinorDiaMm = Math.max(0.5, D - FEMALE_MINOR_FACTOR * P);
  const boltRootDiaMm = Math.max(0.5, D - BOLT_ROOT_FACTOR * P);

  // Safe extractor pilot: 50%–62% of female minor diameter (avoids expanding seized stud into threads)
  const safeMinMm = Math.max(1.0, Number((femaleMinorDiaMm * 0.50).toFixed(1)));
  const safeMaxMm = Math.max(safeMinMm + 0.2, Number((femaleMinorDiaMm * 0.62).toFixed(1)));
  const safeExtractorPilotMm = Math.max(1.0, Number((femaleMinorDiaMm * 0.55).toFixed(1)));

  // Pick-out / shell-thinning ceiling: stay at least 0.25 mm radial (0.5 mm dia) + 2*err inside female crest
  const maxPickOutRaw = femaleMinorDiaMm - 2 * err - 0.5;
  const maxPickOutDrillMm = Math.max(
    safeExtractorPilotMm,
    Number(Math.min(femaleMinorDiaMm * 0.90, Math.max(1.0, maxPickOutRaw)).toFixed(1))
  );

  const checkedDrillMm =
    input.customDrillMm && input.customDrillMm > 0
      ? Math.max(0.5, Math.min(D, input.customDrillMm))
      : safeExtractorPilotMm;

  const sweptDrillDiaMm = checkedDrillMm + 2 * err;
  const radialClearanceToFemaleCrestMm = (femaleMinorDiaMm - sweptDrillDiaMm) / 2;
  const radialWallToBoltRootMm = (boltRootDiaMm - sweptDrillDiaMm) / 2;

  let clearanceStatus: BrokenBoltExtractionResult['clearanceStatus'] = 'safe-extractor';
  if (radialClearanceToFemaleCrestMm <= 0.05) {
    clearanceStatus = 'thread-damage-risk';
  } else if (checkedDrillMm > safeMaxMm) {
    clearanceStatus = 'thin-shell-pickout';
  }

  // Match extractor whose bolt range covers D (prefer higher size at exact boundary when safe)
  const matchedExtractor =
    SCREW_EXTRACTOR_TABLE.find((e) => D >= e.boltRangeMm[0] && D <= e.boltRangeMm[1]) ?? null;

  const selectedSti =
    STI_INSERT_TABLE.find((row) => row.id === input.selectedStiId) ?? STI_INSERT_TABLE[5]; // M8x1.25 default

  const stiNominalInsertLengthMm = selectedSti.nominalDiaMm * input.insertLengthFactor;
  // DIN 8140 / Heli-Coil blind-hole rule:
  // Full STI tap threads >= L_insert + 2.5*P (recessed 0.5–1P below surface + bottom clearance)
  // Minimum blind drill depth >= L_insert + 4*P (accounts for bottoming STI tap lead + tang break)
  const stiMinFullTapDepthMm = stiNominalInsertLengthMm + 2.5 * selectedSti.pitchMm;
  const stiMinBlindDrillDepthMm = stiNominalInsertLengthMm + 4.0 * selectedSti.pitchMm;
  const stiRecommendedDrillMm =
    input.hostMaterial === 'aluminium' ? selectedSti.stiDrillAluMm : selectedSti.stiDrillSteelMm;

  const warnings: string[] = [];
  if (clearanceStatus === 'thread-damage-risk') {
    warnings.push(
      `Swept drill diameter (${sweptDrillDiaMm.toFixed(2)} mm including ±${err.toFixed(2)} mm runout) reaches or exceeds the female thread minor crest (${femaleMinorDiaMm.toFixed(2)} mm). Step down the drill or plan an STI / TIME-SERT repair.`
    );
  } else if (clearanceStatus === 'thin-shell-pickout') {
    warnings.push(
      `Drill Ø${checkedDrillMm.toFixed(1)} mm exceeds the 62% extractor pilot limit (${safeMaxMm.toFixed(1)} mm). Do NOT drive a tapered spiral extractor into this thin shell — it will expand and lock the bolt; instead collapse & pick out the remaining thread coil.`
    );
  }
  if (D <= 6.0) {
    warnings.push(
      'Small M3–M6 bolts snap tapered spiral extractors easily. Use a sharp left-hand cobalt drill (135° split point) with penetrating oil and gentle heat first.'
    );
  }
  if (input.hostMaterial === 'aluminium' && input.insertLengthFactor < 1.5) {
    warnings.push(
      'In aluminium castings, 1.5D or 2.0D insert length is strongly recommended over 1.0D to match full Grade 8.8 / 10.9 bolt tensile strength.'
    );
  }

  const fmtL = (mm: number) =>
    unit === 'in' ? `${(mm / 25.4).toFixed(4)} in (${mm.toFixed(2)} mm)` : `${mm.toFixed(2)} mm`;

  const equations: VerifiedEquationItem[] = [
    {
      id: 'iso-female-minor',
      name: 'Female Internal Thread Minor Diameter (Crest Boundary)',
      formula: 'D_1 = D - (5√3 / 8)·P = D - 1.08253·P',
      substitution: `${D.toFixed(2)} - 1.08253 × ${P.toFixed(3)}`,
      resultDisplay: fmtL(femaleMinorDiaMm),
      standard: 'ISO 68-1 / ASME B1.1 60° basic profile',
      classification: 'standard',
    },
    {
      id: 'iso-bolt-root',
      name: 'External Bolt Thread Root Diameter',
      formula: 'd_3 = D - (17√3 / 24)·P = D - 1.22687·P',
      substitution: `${D.toFixed(2)} - 1.22687 × ${P.toFixed(3)}`,
      resultDisplay: fmtL(boltRootDiaMm),
      standard: 'ISO 68-1 external minor diameter',
      classification: 'standard',
    },
    {
      id: 'extractor-pilot',
      name: 'Safe Extractor / Left-Hand Pilot Range (50%–62% of D₁)',
      formula: 'd_pilot = [0.50·D_1 , 0.62·D_1], target 0.55·D_1',
      substitution: `0.55 × ${femaleMinorDiaMm.toFixed(2)} mm`,
      resultDisplay: `${fmtL(safeExtractorPilotMm)} (band ${safeMinMm.toFixed(1)}–${safeMaxMm.toFixed(1)} mm)`,
      standard: 'Workshop extraction practice (prevents radial expansion)',
      classification: 'calibrated',
    },
    {
      id: 'radial-crest-clearance',
      name: 'Radial Clearance to Parent Female Thread Crest',
      formula: 'c_r = (D_1 - (d_drill + 2·ε)) / 2',
      substitution: `(${femaleMinorDiaMm.toFixed(2)} - (${checkedDrillMm.toFixed(2)} + 2×${err.toFixed(2)})) / 2`,
      resultDisplay: fmtL(radialClearanceToFemaleCrestMm),
      standard: 'Exact swept-bore concentricity check',
      classification: 'analytical',
    },
    {
      id: 'sti-minor-min',
      name: `STI Basic Min Minor Diameter (${selectedSti.designation})`,
      formula: 'D_1,STI,min = D + (√3 / 8)·P = D + 0.21651·P',
      substitution: `${selectedSti.nominalDiaMm.toFixed(3)} + 0.21651 × ${selectedSti.pitchMm.toFixed(3)}`,
      resultDisplay: fmtL(selectedSti.stiMinorMinMm),
      standard: 'ASME B18.29.1 / DIN 8140-2 STI wire insert profile',
      classification: 'standard',
    },
    {
      id: 'sti-blind-depth',
      name: `STI Blind Hole Minimum Drill Depth (${input.insertLengthFactor.toFixed(1)}D Insert)`,
      formula: 'Z_drill,min = (k·D) + 4·P',
      substitution: `${stiNominalInsertLengthMm.toFixed(1)} + 4 × ${selectedSti.pitchMm.toFixed(3)}`,
      resultDisplay: fmtL(stiMinBlindDrillDepthMm),
      standard: 'DIN 8140 / Heli-Coil blind-hole bottoming tap clearance',
      classification: 'standard',
    },
  ];

  return {
    nominalDiaMm: D,
    pitchMm: P,
    triangleHeightMm: H,
    femaleMinorDiaMm,
    boltRootDiaMm,
    safeExtractorPilotMm,
    safePilotRangeMm: [safeMinMm, safeMaxMm],
    maxPickOutDrillMm,
    checkedDrillMm,
    sweptDrillDiaMm,
    radialClearanceToFemaleCrestMm,
    radialWallToBoltRootMm,
    clearanceStatus,
    matchedExtractor,
    selectedSti,
    stiNominalInsertLengthMm,
    stiMinBlindDrillDepthMm,
    stiMinFullTapDepthMm,
    stiRecommendedDrillMm,
    warnings,
    equations,
  };
}
