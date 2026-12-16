import { UnitSystem } from '../types/engineering';

export type EngineeringRefToolId =
  | 'limits-fits'
  | 'threads-3wire'
  | 'pcd-tapers'
  | 'milling-turning';

// ============================================================================
// 1. ISO 286 / ANSI B4.1 LIMITS & FITS CALCULATOR
// ============================================================================

export interface PreferredFitSpec {
  id: string;
  isoCode: string;
  ansiEquiv: string;
  holeZone: string;
  shaftZone: string;
  category: 'Clearance' | 'Transition' | 'Interference';
  name: string;
  application: string;
}

export const PREFERRED_ISO_FITS: PreferredFitSpec[] = [
  {
    id: 'H11-c11',
    isoCode: 'H11/c11',
    ansiEquiv: 'RC9',
    holeZone: 'H11',
    shaftZone: 'c11',
    category: 'Clearance',
    name: 'Loose Running',
    application: 'Wide commercial tolerances, dirty environments, thermal expansion allowance',
  },
  {
    id: 'H9-d9',
    isoCode: 'H9/d9',
    ansiEquiv: 'RC7',
    holeZone: 'H9',
    shaftZone: 'd9',
    category: 'Clearance',
    name: 'Free Running',
    application: 'High-speed bearings, large temp variations, long journals',
  },
  {
    id: 'H8-f7',
    isoCode: 'H8/f7',
    ansiEquiv: 'RC4',
    holeZone: 'H8',
    shaftZone: 'f7',
    category: 'Clearance',
    name: 'Close Running',
    application: 'Accurate running journals, grease-lubricated bronze bushings',
  },
  {
    id: 'H7-g6',
    isoCode: 'H7/g6',
    ansiEquiv: 'RC3 / LC2',
    holeZone: 'H7',
    shaftZone: 'g6',
    category: 'Clearance',
    name: 'Sliding Fit',
    application: 'Precision guide posts, die leader pins, pistons, smooth oil-film slide',
  },
  {
    id: 'H7-h6',
    isoCode: 'H7/h6',
    ansiEquiv: 'LC1',
    holeZone: 'H7',
    shaftZone: 'h6',
    category: 'Clearance',
    name: 'Locational Clearance',
    application: 'Snug hand-assembled spigots, fixture locating pins, stationary bearing housing',
  },
  {
    id: 'H7-js6',
    isoCode: 'H7/js6',
    ansiEquiv: 'LT2',
    holeZone: 'H7',
    shaftZone: 'js6',
    category: 'Transition',
    name: 'Symmetrical Transition',
    application: 'Accurate dowel location, light hand-press hubs & couplings',
  },
  {
    id: 'H7-k6',
    isoCode: 'H7/k6',
    ansiEquiv: 'LT3',
    holeZone: 'H7',
    shaftZone: 'k6',
    category: 'Transition',
    name: 'Locational Transition',
    application: 'Ball bearing inner rings on rotating shafts, keyed gears & pulleys',
  },
  {
    id: 'H7-n6',
    isoCode: 'H7/n6',
    ansiEquiv: 'LT5',
    holeZone: 'H7',
    shaftZone: 'n6',
    category: 'Transition',
    name: 'Tight Transition',
    application: 'Heavy-load bearing rings, precision permanent-location dowels',
  },
  {
    id: 'H7-p6',
    isoCode: 'H7/p6',
    ansiEquiv: 'LN2 / FN1',
    holeZone: 'H7',
    shaftZone: 'p6',
    category: 'Interference',
    name: 'Light Press / Interference',
    application: 'Arbor-pressed bronze bushings, permanent dowels, steel gears',
  },
  {
    id: 'H7-s6',
    isoCode: 'H7/s6',
    ansiEquiv: 'FN2',
    holeZone: 'H7',
    shaftZone: 's6',
    category: 'Interference',
    name: 'Medium Drive / Shrink Fit',
    application: 'Hydraulic press hubs, permanent bearing sleeves, high-torque shafts',
  },
  {
    id: 'H7-u6',
    isoCode: 'H7/u6',
    ansiEquiv: 'FN4',
    holeZone: 'H7',
    shaftZone: 'u6',
    category: 'Interference',
    name: 'Force / Heavy Shrink Fit',
    application: 'Heavy-duty thermal shrink-fit rings, flywheels & high-load steel hubs',
  },
];

export const HOLE_ZONES = ['H6', 'H7', 'H8', 'H9', 'H11', 'G7', 'JS7', 'K7', 'M7', 'N7', 'P7'] as const;
export const SHAFT_ZONES = [
  'c11',
  'd9',
  'e8',
  'f7',
  'g6',
  'h6',
  'h7',
  'js6',
  'k6',
  'm6',
  'n6',
  'p6',
  'r6',
  's6',
  'u6',
] as const;

export interface ShrinkMaterialSpec {
  id: string;
  label: string;
  ctePerC: number; // 10^-6 / °C
  modulusGPa: number;
  maxSafeHeatC: number;
}

export const SHRINK_MATERIALS: ShrinkMaterialSpec[] = [
  { id: 'steel', label: 'Carbon / Alloy Steel (1018, 4140)', ctePerC: 11.5, modulusGPa: 205, maxSafeHeatC: 260 },
  { id: 'cast-iron', label: 'Gray / Ductile Cast Iron', ctePerC: 10.5, modulusGPa: 120, maxSafeHeatC: 240 },
  { id: 'stainless-304', label: '304 / 316 Stainless Steel', ctePerC: 17.3, modulusGPa: 193, maxSafeHeatC: 300 },
  { id: 'aluminum-6061', label: '6061-T6 / 7075 Aluminum', ctePerC: 23.6, modulusGPa: 69, maxSafeHeatC: 150 },
  { id: 'bronze', label: 'SAE 660 Bearing Bronze / Brass', ctePerC: 18.0, modulusGPa: 105, maxSafeHeatC: 220 },
];

export interface LimitsFitsInput {
  nominalMm: number;
  holeZone: string;
  shaftZone: string;
  housingMaterialId: string;
  ambientTempC: number;
  assemblyClearanceMm: number;
  engagementLengthMm: number;
}

export interface LimitsFitsResult {
  nominalMm: number;
  bandLabel: string;
  holeUpperUm: number;
  holeLowerUm: number;
  holeTolUm: number;
  holeMaxMm: number;
  holeMinMm: number;
  shaftUpperUm: number;
  shaftLowerUm: number;
  shaftTolUm: number;
  shaftMaxMm: number;
  shaftMinMm: number;
  maxClearanceUm: number; // positive = clearance, negative = interference
  minClearanceUm: number; // positive = clearance, negative = interference
  fitClass: 'Clearance' | 'Transition' | 'Interference';
  fitBadgeNote: string;
  // Thermal shrink-fit & press-fit estimates
  maxInterferenceUm: number;
  requiredHeatTempC: number;
  heatDeltaC: number;
  heatWarning: string | null;
  dryIceShrinkUm: number; // cooling shaft to -78°C
  ln2ShrinkUm: number; // cooling shaft to -196°C
  estPressForceKN: number;
  estRadialPressureMPa: number;
}

const ISO_DIA_BANDS: Array<[number, number]> = [
  [0, 3],
  [3, 6],
  [6, 10],
  [10, 18],
  [18, 30],
  [30, 50],
  [50, 80],
  [80, 120],
  [120, 180],
  [180, 250],
  [250, 315],
  [315, 400],
  [400, 500],
];

// Standard ISO 286-1 IT tolerance values (µm) for bands 0..12
const IT_TABLE_UM: Record<number, number[]> = {
  5: [4, 5, 6, 8, 9, 11, 13, 15, 18, 20, 23, 25, 27],
  6: [6, 8, 9, 11, 13, 16, 19, 22, 25, 29, 32, 36, 40],
  7: [10, 12, 15, 18, 21, 25, 30, 35, 40, 46, 52, 57, 63],
  8: [14, 18, 22, 27, 33, 39, 46, 54, 63, 72, 81, 89, 97],
  9: [25, 30, 36, 43, 52, 62, 74, 87, 100, 115, 130, 140, 155],
  10: [40, 48, 58, 70, 84, 100, 120, 140, 160, 185, 210, 230, 250],
  11: [60, 75, 90, 110, 130, 160, 190, 220, 250, 290, 320, 360, 400],
};

// Standard ISO 286-2 shaft fundamental deviations (µm) across the 13 bands
// For a..h: upper deviation es (<= 0). For k..u: lower deviation ei (>= 0).
const SHAFT_FUNDAMENTAL_UM: Record<string, number[]> = {
  c: [-60, -70, -80, -95, -110, -120, -140, -170, -200, -240, -280, -330, -400],
  d: [-20, -30, -40, -50, -65, -80, -100, -120, -145, -170, -190, -210, -230],
  e: [-14, -20, -25, -32, -40, -50, -60, -72, -85, -100, -110, -125, -135],
  f: [-6, -10, -13, -16, -20, -25, -30, -36, -43, -50, -56, -62, -68],
  g: [-2, -4, -5, -6, -7, -9, -10, -12, -14, -15, -17, -18, -20],
  h: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  k: [0, 1, 1, 1, 2, 2, 2, 3, 3, 4, 4, 4, 5],
  m: [2, 4, 6, 7, 8, 9, 11, 13, 15, 17, 20, 21, 23],
  n: [4, 8, 10, 12, 15, 17, 20, 23, 27, 31, 34, 37, 40],
  p: [6, 12, 15, 18, 22, 26, 32, 37, 43, 50, 56, 62, 68],
  r: [10, 15, 19, 23, 28, 34, 41, 51, 63, 77, 94, 108, 126],
  s: [14, 19, 23, 28, 35, 43, 53, 71, 92, 122, 158, 190, 232],
  u: [18, 23, 28, 33, 41, 60, 87, 124, 170, 236, 315, 390, 490],
};

function getDiaBandIndex(nominalMm: number): { idx: number; label: string } {
  const d = Math.max(0.5, Math.min(500, nominalMm));
  for (let i = 0; i < ISO_DIA_BANDS.length; i++) {
    const [lo, hi] = ISO_DIA_BANDS[i];
    if (d <= hi) {
      return { idx: i, label: `Over ${lo} to ${hi} mm` };
    }
  }
  return { idx: ISO_DIA_BANDS.length - 1, label: 'Over 400 to 500 mm' };
}

function parseZone(zone: string): { letter: string; grade: number } {
  const m = zone.trim().match(/^([A-Za-z]+)(\d+)$/);
  if (!m) return { letter: 'H', grade: 7 };
  return { letter: m[1], grade: Math.max(5, Math.min(11, parseInt(m[2], 10))) };
}

function getShaftDeviationsUm(zone: string, bandIdx: number): { upper: number; lower: number; tol: number } {
  const { letter, grade } = parseZone(zone);
  const key = letter.toLowerCase();
  const tol = IT_TABLE_UM[grade]?.[bandIdx] ?? IT_TABLE_UM[6][bandIdx];
  if (key === 'js') {
    const half = Math.round(tol / 2);
    return { upper: half, lower: -half, tol };
  }
  const fund = SHAFT_FUNDAMENTAL_UM[key]?.[bandIdx] ?? 0;
  if (['c', 'd', 'e', 'f', 'g', 'h'].includes(key)) {
    return { upper: fund, lower: fund - tol, tol };
  }
  // k..u: fundamental is lower deviation ei
  return { upper: fund + tol, lower: fund, tol };
}

function getHoleDeviationsUm(zone: string, bandIdx: number): { upper: number; lower: number; tol: number } {
  const { letter, grade } = parseZone(zone);
  const key = letter.toUpperCase();
  const tol = IT_TABLE_UM[grade]?.[bandIdx] ?? IT_TABLE_UM[7][bandIdx];
  if (key === 'H') {
    return { upper: tol, lower: 0, tol };
  }
  if (key === 'JS') {
    const half = Math.round(tol / 2);
    return { upper: half, lower: -half, tol };
  }
  if (key === 'G') {
    const ei = -(SHAFT_FUNDAMENTAL_UM.g[bandIdx]);
    return { upper: ei + tol, lower: ei, tol };
  }
  // K, M, N, P holes: general rule ES = -ei + delta (delta = IT_n - IT_{n-1} for grade <= 8)
  const lowerKey = key.toLowerCase();
  const shaftEi = SHAFT_FUNDAMENTAL_UM[lowerKey]?.[bandIdx] ?? 0;
  const delta =
    grade <= 8 && IT_TABLE_UM[grade - 1]
      ? tol - IT_TABLE_UM[grade - 1][bandIdx]
      : 0;
  const es = -shaftEi + delta;
  return { upper: es, lower: es - tol, tol };
}

export function calculateLimitsFits(input: LimitsFitsInput): LimitsFitsResult {
  const nominalMm = Math.max(1, Math.min(500, input.nominalMm || 25));
  const { idx, label } = getDiaBandIndex(nominalMm);

  const hole = getHoleDeviationsUm(input.holeZone, idx);
  const shaft = getShaftDeviationsUm(input.shaftZone, idx);

  const holeMaxMm = nominalMm + hole.upper / 1000;
  const holeMinMm = nominalMm + hole.lower / 1000;
  const shaftMaxMm = nominalMm + shaft.upper / 1000;
  const shaftMinMm = nominalMm + shaft.lower / 1000;

  // Max clearance = Max Hole - Min Shaft; Min clearance = Min Hole - Max Shaft
  const maxClearanceUm = hole.upper - shaft.lower;
  const minClearanceUm = hole.lower - shaft.upper;

  let fitClass: 'Clearance' | 'Transition' | 'Interference' = 'Transition';
  let fitBadgeNote = 'May assemble with slight clearance or light interference depending on actual part sizes.';
  if (minClearanceUm >= 0) {
    fitClass = 'Clearance';
    fitBadgeNote = 'Guaranteed running or sliding clearance across worst-case tolerances.';
  } else if (maxClearanceUm <= 0) {
    fitClass = 'Interference';
    fitBadgeNote = 'Guaranteed press or thermal shrink interference across worst-case tolerances.';
  }

  // Thermal shrink-fit & press-fit calculations
  const mat = SHRINK_MATERIALS.find((m) => m.id === input.housingMaterialId) ?? SHRINK_MATERIALS[0];
  const maxInterferenceUm = Math.max(0, -minClearanceUm);
  const assemblyUm = Math.max(10, (input.assemblyClearanceMm || 0.025) * 1000);
  const totalExpansionNeededUm = maxInterferenceUm + assemblyUm;
  const heatDeltaC =
    maxInterferenceUm > 0
      ? totalExpansionNeededUm / (mat.ctePerC * 1e-6 * nominalMm * 1000)
      : 0;
  const requiredHeatTempC = input.ambientTempC + heatDeltaC;

  let heatWarning: string | null = null;
  if (maxInterferenceUm > 0 && requiredHeatTempC > mat.maxSafeHeatC) {
    heatWarning = `Heating ${mat.label} to ${Math.round(requiredHeatTempC)}°C exceeds safe temper/aging limit (${mat.maxSafeHeatC}°C). Combine moderate housing heat with dry-ice (-78°C) or LN2 shaft cooling.`;
  }

  // Shaft shrink when chilled (assume steel shaft CTE 11.5e-6 /°C)
  const shaftCte = 11.5e-6;
  const dryIceShrinkUm = Math.round(shaftCte * nominalMm * (input.ambientTempC - -78) * 1000);
  const ln2ShrinkUm = Math.round(shaftCte * nominalMm * (input.ambientTempC - -196) * 1000);

  // Lamé contact pressure estimate (solid steel shaft in hub with OD = 2×ID, mu = 0.14)
  let estRadialPressureMPa = 0;
  let estPressForceKN = 0;
  if (maxInterferenceUm > 0) {
    const deltaMm = maxInterferenceUm / 1000;
    const E_MPa = mat.modulusGPa * 1000;
    const E_shaft = 205000;
    const kRatio = 2.0; // typical hub OD/ID ratio
    const hubTerm = ((kRatio * kRatio + 1) / (kRatio * kRatio - 1) + 0.3) / E_MPa;
    const shaftTerm = (1 - 0.3) / E_shaft;
    estRadialPressureMPa = deltaMm / (nominalMm * (hubTerm + shaftTerm));
    const L = Math.max(5, input.engagementLengthMm || nominalMm);
    const mu = 0.14; // oiled steel press fit
    estPressForceKN = (mu * estRadialPressureMPa * Math.PI * nominalMm * L) / 1000;
  }

  return {
    nominalMm,
    bandLabel: label,
    holeUpperUm: hole.upper,
    holeLowerUm: hole.lower,
    holeTolUm: hole.tol,
    holeMaxMm,
    holeMinMm,
    shaftUpperUm: shaft.upper,
    shaftLowerUm: shaft.lower,
    shaftTolUm: shaft.tol,
    shaftMaxMm,
    shaftMinMm,
    maxClearanceUm,
    minClearanceUm,
    fitClass,
    fitBadgeNote,
    maxInterferenceUm,
    requiredHeatTempC,
    heatDeltaC,
    heatWarning,
    dryIceShrinkUm,
    ln2ShrinkUm,
    estPressForceKN,
    estRadialPressureMPa,
  };
}

// ============================================================================
// 2. THREAD DATA, TAP/CLEARANCE DRILLS & 3-WIRE PITCH MEASUREMENT
// ============================================================================

export type ThreadSeriesId =
  | 'metric-coarse'
  | 'metric-fine'
  | 'unc'
  | 'unf'
  | 'npt'
  | 'bspp'
  | 'acme'
  | 'trapezoidal';

export interface StandardThreadSpec {
  id: string;
  series: ThreadSeriesId;
  designation: string;
  majorMm: number;
  pitchMm: number;
  tpi?: number;
  flankAngleDeg: number; // 60 ISO/UN/NPT, 55 BSPP, 29 Acme, 30 Tr
  pitchDiaTolMm: number; // typical 6g / 2A pitch tolerance band
  shcsHeadDiaMm?: number;
  shcsHeadHeightMm?: number;
  notes?: string;
}

export const STANDARD_THREADS: StandardThreadSpec[] = [
  // ISO Metric Coarse
  { id: 'M2', series: 'metric-coarse', designation: 'M2 × 0.4', majorMm: 2.0, pitchMm: 0.4, flankAngleDeg: 60, pitchDiaTolMm: 0.067, shcsHeadDiaMm: 3.8, shcsHeadHeightMm: 2.0 },
  { id: 'M2.5', series: 'metric-coarse', designation: 'M2.5 × 0.45', majorMm: 2.5, pitchMm: 0.45, flankAngleDeg: 60, pitchDiaTolMm: 0.071, shcsHeadDiaMm: 4.5, shcsHeadHeightMm: 2.5 },
  { id: 'M3', series: 'metric-coarse', designation: 'M3 × 0.5', majorMm: 3.0, pitchMm: 0.5, flankAngleDeg: 60, pitchDiaTolMm: 0.075, shcsHeadDiaMm: 5.5, shcsHeadHeightMm: 3.0 },
  { id: 'M4', series: 'metric-coarse', designation: 'M4 × 0.7', majorMm: 4.0, pitchMm: 0.7, flankAngleDeg: 60, pitchDiaTolMm: 0.09, shcsHeadDiaMm: 7.0, shcsHeadHeightMm: 4.0 },
  { id: 'M5', series: 'metric-coarse', designation: 'M5 × 0.8', majorMm: 5.0, pitchMm: 0.8, flankAngleDeg: 60, pitchDiaTolMm: 0.095, shcsHeadDiaMm: 8.5, shcsHeadHeightMm: 5.0 },
  { id: 'M6', series: 'metric-coarse', designation: 'M6 × 1.0', majorMm: 6.0, pitchMm: 1.0, flankAngleDeg: 60, pitchDiaTolMm: 0.112, shcsHeadDiaMm: 10.0, shcsHeadHeightMm: 6.0 },
  { id: 'M8', series: 'metric-coarse', designation: 'M8 × 1.25', majorMm: 8.0, pitchMm: 1.25, flankAngleDeg: 60, pitchDiaTolMm: 0.118, shcsHeadDiaMm: 13.0, shcsHeadHeightMm: 8.0 },
  { id: 'M10', series: 'metric-coarse', designation: 'M10 × 1.5', majorMm: 10.0, pitchMm: 1.5, flankAngleDeg: 60, pitchDiaTolMm: 0.132, shcsHeadDiaMm: 16.0, shcsHeadHeightMm: 10.0 },
  { id: 'M12', series: 'metric-coarse', designation: 'M12 × 1.75', majorMm: 12.0, pitchMm: 1.75, flankAngleDeg: 60, pitchDiaTolMm: 0.15, shcsHeadDiaMm: 18.0, shcsHeadHeightMm: 12.0 },
  { id: 'M14', series: 'metric-coarse', designation: 'M14 × 2.0', majorMm: 14.0, pitchMm: 2.0, flankAngleDeg: 60, pitchDiaTolMm: 0.16, shcsHeadDiaMm: 21.0, shcsHeadHeightMm: 14.0 },
  { id: 'M16', series: 'metric-coarse', designation: 'M16 × 2.0', majorMm: 16.0, pitchMm: 2.0, flankAngleDeg: 60, pitchDiaTolMm: 0.16, shcsHeadDiaMm: 24.0, shcsHeadHeightMm: 16.0 },
  { id: 'M18', series: 'metric-coarse', designation: 'M18 × 2.5', majorMm: 18.0, pitchMm: 2.5, flankAngleDeg: 60, pitchDiaTolMm: 0.17, shcsHeadDiaMm: 27.0, shcsHeadHeightMm: 18.0 },
  { id: 'M20', series: 'metric-coarse', designation: 'M20 × 2.5', majorMm: 20.0, pitchMm: 2.5, flankAngleDeg: 60, pitchDiaTolMm: 0.17, shcsHeadDiaMm: 30.0, shcsHeadHeightMm: 20.0 },
  { id: 'M24', series: 'metric-coarse', designation: 'M24 × 3.0', majorMm: 24.0, pitchMm: 3.0, flankAngleDeg: 60, pitchDiaTolMm: 0.2, shcsHeadDiaMm: 36.0, shcsHeadHeightMm: 24.0 },
  { id: 'M30', series: 'metric-coarse', designation: 'M30 × 3.5', majorMm: 30.0, pitchMm: 3.5, flankAngleDeg: 60, pitchDiaTolMm: 0.212, shcsHeadDiaMm: 45.0, shcsHeadHeightMm: 30.0 },
  { id: 'M36', series: 'metric-coarse', designation: 'M36 × 4.0', majorMm: 36.0, pitchMm: 4.0, flankAngleDeg: 60, pitchDiaTolMm: 0.224, shcsHeadDiaMm: 54.0, shcsHeadHeightMm: 36.0 },

  // ISO Metric Fine
  { id: 'M6x0.75', series: 'metric-fine', designation: 'M6 × 0.75', majorMm: 6.0, pitchMm: 0.75, flankAngleDeg: 60, pitchDiaTolMm: 0.1, shcsHeadDiaMm: 10.0, shcsHeadHeightMm: 6.0 },
  { id: 'M8x1.0', series: 'metric-fine', designation: 'M8 × 1.0', majorMm: 8.0, pitchMm: 1.0, flankAngleDeg: 60, pitchDiaTolMm: 0.112, shcsHeadDiaMm: 13.0, shcsHeadHeightMm: 8.0 },
  { id: 'M10x1.0', series: 'metric-fine', designation: 'M10 × 1.0', majorMm: 10.0, pitchMm: 1.0, flankAngleDeg: 60, pitchDiaTolMm: 0.112, shcsHeadDiaMm: 16.0, shcsHeadHeightMm: 10.0 },
  { id: 'M10x1.25', series: 'metric-fine', designation: 'M10 × 1.25', majorMm: 10.0, pitchMm: 1.25, flankAngleDeg: 60, pitchDiaTolMm: 0.118, shcsHeadDiaMm: 16.0, shcsHeadHeightMm: 10.0 },
  { id: 'M12x1.25', series: 'metric-fine', designation: 'M12 × 1.25', majorMm: 12.0, pitchMm: 1.25, flankAngleDeg: 60, pitchDiaTolMm: 0.132, shcsHeadDiaMm: 18.0, shcsHeadHeightMm: 12.0 },
  { id: 'M12x1.5', series: 'metric-fine', designation: 'M12 × 1.5', majorMm: 12.0, pitchMm: 1.5, flankAngleDeg: 60, pitchDiaTolMm: 0.14, shcsHeadDiaMm: 18.0, shcsHeadHeightMm: 12.0 },
  { id: 'M14x1.5', series: 'metric-fine', designation: 'M14 × 1.5', majorMm: 14.0, pitchMm: 1.5, flankAngleDeg: 60, pitchDiaTolMm: 0.14, shcsHeadDiaMm: 21.0, shcsHeadHeightMm: 14.0 },
  { id: 'M16x1.5', series: 'metric-fine', designation: 'M16 × 1.5', majorMm: 16.0, pitchMm: 1.5, flankAngleDeg: 60, pitchDiaTolMm: 0.14, shcsHeadDiaMm: 24.0, shcsHeadHeightMm: 16.0 },
  { id: 'M20x1.5', series: 'metric-fine', designation: 'M20 × 1.5', majorMm: 20.0, pitchMm: 1.5, flankAngleDeg: 60, pitchDiaTolMm: 0.14, shcsHeadDiaMm: 30.0, shcsHeadHeightMm: 20.0 },
  { id: 'M24x2.0', series: 'metric-fine', designation: 'M24 × 2.0', majorMm: 24.0, pitchMm: 2.0, flankAngleDeg: 60, pitchDiaTolMm: 0.17, shcsHeadDiaMm: 36.0, shcsHeadHeightMm: 24.0 },

  // Unified Coarse (UNC)
  { id: '4-40', series: 'unc', designation: '#4-40 UNC', majorMm: 2.845, pitchMm: 25.4 / 40, tpi: 40, flankAngleDeg: 60, pitchDiaTolMm: 0.064, shcsHeadDiaMm: 4.65, shcsHeadHeightMm: 2.84 },
  { id: '6-32', series: 'unc', designation: '#6-32 UNC', majorMm: 3.505, pitchMm: 25.4 / 32, tpi: 32, flankAngleDeg: 60, pitchDiaTolMm: 0.071, shcsHeadDiaMm: 5.74, shcsHeadHeightMm: 3.51 },
  { id: '8-32', series: 'unc', designation: '#8-32 UNC', majorMm: 4.166, pitchMm: 25.4 / 32, tpi: 32, flankAngleDeg: 60, pitchDiaTolMm: 0.074, shcsHeadDiaMm: 6.86, shcsHeadHeightMm: 4.17 },
  { id: '10-24', series: 'unc', designation: '#10-24 UNC', majorMm: 4.826, pitchMm: 25.4 / 24, tpi: 24, flankAngleDeg: 60, pitchDiaTolMm: 0.084, shcsHeadDiaMm: 7.92, shcsHeadHeightMm: 4.83 },
  { id: '1/4-20', series: 'unc', designation: '1/4"-20 UNC', majorMm: 6.35, pitchMm: 25.4 / 20, tpi: 20, flankAngleDeg: 60, pitchDiaTolMm: 0.094, shcsHeadDiaMm: 9.53, shcsHeadHeightMm: 6.35 },
  { id: '5/16-18', series: 'unc', designation: '5/16"-18 UNC', majorMm: 7.938, pitchMm: 25.4 / 18, tpi: 18, flankAngleDeg: 60, pitchDiaTolMm: 0.102, shcsHeadDiaMm: 11.91, shcsHeadHeightMm: 7.94 },
  { id: '3/8-16', series: 'unc', designation: '3/8"-16 UNC', majorMm: 9.525, pitchMm: 25.4 / 16, tpi: 16, flankAngleDeg: 60, pitchDiaTolMm: 0.112, shcsHeadDiaMm: 14.29, shcsHeadHeightMm: 9.53 },
  { id: '7/16-14', series: 'unc', designation: '7/16"-14 UNC', majorMm: 11.113, pitchMm: 25.4 / 14, tpi: 14, flankAngleDeg: 60, pitchDiaTolMm: 0.119, shcsHeadDiaMm: 16.67, shcsHeadHeightMm: 11.11 },
  { id: '1/2-13', series: 'unc', designation: '1/2"-13 UNC', majorMm: 12.7, pitchMm: 25.4 / 13, tpi: 13, flankAngleDeg: 60, pitchDiaTolMm: 0.127, shcsHeadDiaMm: 19.05, shcsHeadHeightMm: 12.7 },
  { id: '5/8-11', series: 'unc', designation: '5/8"-11 UNC', majorMm: 15.875, pitchMm: 25.4 / 11, tpi: 11, flankAngleDeg: 60, pitchDiaTolMm: 0.14, shcsHeadDiaMm: 23.81, shcsHeadHeightMm: 15.88 },
  { id: '3/4-10', series: 'unc', designation: '3/4"-10 UNC', majorMm: 19.05, pitchMm: 25.4 / 10, tpi: 10, flankAngleDeg: 60, pitchDiaTolMm: 0.15, shcsHeadDiaMm: 28.58, shcsHeadHeightMm: 19.05 },
  { id: '1-8', series: 'unc', designation: '1"-8 UNC', majorMm: 25.4, pitchMm: 25.4 / 8, tpi: 8, flankAngleDeg: 60, pitchDiaTolMm: 0.173, shcsHeadDiaMm: 38.1, shcsHeadHeightMm: 25.4 },

  // Unified Fine (UNF)
  { id: '10-32', series: 'unf', designation: '#10-32 UNF', majorMm: 4.826, pitchMm: 25.4 / 32, tpi: 32, flankAngleDeg: 60, pitchDiaTolMm: 0.076, shcsHeadDiaMm: 7.92, shcsHeadHeightMm: 4.83 },
  { id: '1/4-28', series: 'unf', designation: '1/4"-28 UNF', majorMm: 6.35, pitchMm: 25.4 / 28, tpi: 28, flankAngleDeg: 60, pitchDiaTolMm: 0.084, shcsHeadDiaMm: 9.53, shcsHeadHeightMm: 6.35 },
  { id: '5/16-24', series: 'unf', designation: '5/16"-24 UNF', majorMm: 7.938, pitchMm: 25.4 / 24, tpi: 24, flankAngleDeg: 60, pitchDiaTolMm: 0.094, shcsHeadDiaMm: 11.91, shcsHeadHeightMm: 7.94 },
  { id: '3/8-24', series: 'unf', designation: '3/8"-24 UNF', majorMm: 9.525, pitchMm: 25.4 / 24, tpi: 24, flankAngleDeg: 60, pitchDiaTolMm: 0.097, shcsHeadDiaMm: 14.29, shcsHeadHeightMm: 9.53 },
  { id: '7/16-20', series: 'unf', designation: '7/16"-20 UNF', majorMm: 11.113, pitchMm: 25.4 / 20, tpi: 20, flankAngleDeg: 60, pitchDiaTolMm: 0.107, shcsHeadDiaMm: 16.67, shcsHeadHeightMm: 11.11 },
  { id: '1/2-20', series: 'unf', designation: '1/2"-20 UNF', majorMm: 12.7, pitchMm: 25.4 / 20, tpi: 20, flankAngleDeg: 60, pitchDiaTolMm: 0.109, shcsHeadDiaMm: 19.05, shcsHeadHeightMm: 12.7 },
  { id: '5/8-18', series: 'unf', designation: '5/8"-18 UNF', majorMm: 15.875, pitchMm: 25.4 / 18, tpi: 18, flankAngleDeg: 60, pitchDiaTolMm: 0.119, shcsHeadDiaMm: 23.81, shcsHeadHeightMm: 15.88 },
  { id: '3/4-16', series: 'unf', designation: '3/4"-16 UNF', majorMm: 19.05, pitchMm: 25.4 / 16, tpi: 16, flankAngleDeg: 60, pitchDiaTolMm: 0.127, shcsHeadDiaMm: 28.58, shcsHeadHeightMm: 19.05 },
  { id: '1-12', series: 'unf', designation: '1"-12 UNF', majorMm: 25.4, pitchMm: 25.4 / 12, tpi: 12, flankAngleDeg: 60, pitchDiaTolMm: 0.15, shcsHeadDiaMm: 38.1, shcsHeadHeightMm: 25.4 },

  // NPT Tapered Pipe
  { id: '1/8-NPT', series: 'npt', designation: '1/8"-27 NPT', majorMm: 10.287, pitchMm: 25.4 / 27, tpi: 27, flankAngleDeg: 60, pitchDiaTolMm: 0.12, notes: '1:16 taper (1°47\' half-angle) · Use R (8.6 mm) drill' },
  { id: '1/4-NPT', series: 'npt', designation: '1/4"-18 NPT', majorMm: 13.716, pitchMm: 25.4 / 18, tpi: 18, flankAngleDeg: 60, pitchDiaTolMm: 0.15, notes: '1:16 taper · Use 7/16" (11.1 mm) drill' },
  { id: '3/8-NPT', series: 'npt', designation: '3/8"-18 NPT', majorMm: 17.145, pitchMm: 25.4 / 18, tpi: 18, flankAngleDeg: 60, pitchDiaTolMm: 0.15, notes: '1:16 taper · Use 37/64" (14.7 mm) drill' },
  { id: '1/2-NPT', series: 'npt', designation: '1/2"-14 NPT', majorMm: 21.336, pitchMm: 25.4 / 14, tpi: 14, flankAngleDeg: 60, pitchDiaTolMm: 0.18, notes: '1:16 taper · Use 45/64" (17.9 mm) drill' },
  { id: '3/4-NPT', series: 'npt', designation: '3/4"-14 NPT', majorMm: 26.67, pitchMm: 25.4 / 14, tpi: 14, flankAngleDeg: 60, pitchDiaTolMm: 0.18, notes: '1:16 taper · Use 59/64" (23.4 mm) drill' },
  { id: '1-NPT', series: 'npt', designation: '1"-11.5 NPT', majorMm: 33.401, pitchMm: 25.4 / 11.5, tpi: 11.5, flankAngleDeg: 60, pitchDiaTolMm: 0.2, notes: '1:16 taper · Use 1-5/32" (29.4 mm) drill' },

  // BSPP Parallel Pipe (55° Whitworth)
  { id: 'G1/8', series: 'bspp', designation: 'G1/8"-28 BSPP', majorMm: 9.728, pitchMm: 25.4 / 28, tpi: 28, flankAngleDeg: 55, pitchDiaTolMm: 0.107, notes: '55° Whitworth parallel · 8.8 mm tap drill' },
  { id: 'G1/4', series: 'bspp', designation: 'G1/4"-19 BSPP', majorMm: 13.157, pitchMm: 25.4 / 19, tpi: 19, flankAngleDeg: 55, pitchDiaTolMm: 0.125, notes: '55° Whitworth parallel · 11.8 mm tap drill' },
  { id: 'G3/8', series: 'bspp', designation: 'G3/8"-19 BSPP', majorMm: 16.662, pitchMm: 25.4 / 19, tpi: 19, flankAngleDeg: 55, pitchDiaTolMm: 0.125, notes: '55° Whitworth parallel · 15.25 mm tap drill' },
  { id: 'G1/2', series: 'bspp', designation: 'G1/2"-14 BSPP', majorMm: 20.955, pitchMm: 25.4 / 14, tpi: 14, flankAngleDeg: 55, pitchDiaTolMm: 0.142, notes: '55° Whitworth parallel · 19.0 mm tap drill' },
  { id: 'G3/4', series: 'bspp', designation: 'G3/4"-14 BSPP', majorMm: 26.441, pitchMm: 25.4 / 14, tpi: 14, flankAngleDeg: 55, pitchDiaTolMm: 0.142, notes: '55° Whitworth parallel · 24.5 mm tap drill' },
  { id: 'G1', series: 'bspp', designation: 'G1"-11 BSPP', majorMm: 33.249, pitchMm: 25.4 / 11, tpi: 11, flankAngleDeg: 55, pitchDiaTolMm: 0.18, notes: '55° Whitworth parallel · 30.75 mm tap drill' },

  // ACME 29° Power Screws
  { id: 'ACME-1/2-10', series: 'acme', designation: '1/2"-10 ACME', majorMm: 12.7, pitchMm: 25.4 / 10, tpi: 10, flankAngleDeg: 29, pitchDiaTolMm: 0.18, notes: '29° general purpose power screw (2G)' },
  { id: 'ACME-5/8-8', series: 'acme', designation: '5/8"-8 ACME', majorMm: 15.875, pitchMm: 25.4 / 8, tpi: 8, flankAngleDeg: 29, pitchDiaTolMm: 0.2, notes: '29° power screw · common vise/jack leadscrew' },
  { id: 'ACME-3/4-6', series: 'acme', designation: '3/4"-6 ACME', majorMm: 19.05, pitchMm: 25.4 / 6, tpi: 6, flankAngleDeg: 29, pitchDiaTolMm: 0.23, notes: '29° power screw · heavy press/wheel adjuster' },
  { id: 'ACME-1-5', series: 'acme', designation: '1"-5 ACME', majorMm: 25.4, pitchMm: 25.4 / 5, tpi: 5, flankAngleDeg: 29, pitchDiaTolMm: 0.26, notes: '29° heavy jackscrew / ring roller adjuster' },

  // Metric Trapezoidal Tr (30°)
  { id: 'Tr12x3', series: 'trapezoidal', designation: 'Tr12 × 3', majorMm: 12.0, pitchMm: 3.0, flankAngleDeg: 30, pitchDiaTolMm: 0.22, notes: 'ISO 2904 30° metric leadscrew' },
  { id: 'Tr16x4', series: 'trapezoidal', designation: 'Tr16 × 4', majorMm: 16.0, pitchMm: 4.0, flankAngleDeg: 30, pitchDiaTolMm: 0.25, notes: 'ISO 2904 30° metric leadscrew' },
  { id: 'Tr20x4', series: 'trapezoidal', designation: 'Tr20 × 4', majorMm: 20.0, pitchMm: 4.0, flankAngleDeg: 30, pitchDiaTolMm: 0.25, notes: 'ISO 2904 30° metric leadscrew' },
  { id: 'Tr24x5', series: 'trapezoidal', designation: 'Tr24 × 5', majorMm: 24.0, pitchMm: 5.0, flankAngleDeg: 30, pitchDiaTolMm: 0.28, notes: 'ISO 2904 30° heavy jackscrew' },
  { id: 'Tr30x6', series: 'trapezoidal', designation: 'Tr30 × 6', majorMm: 30.0, pitchMm: 6.0, flankAngleDeg: 30, pitchDiaTolMm: 0.31, notes: 'ISO 2904 30° heavy jackscrew' },
];

export interface ThreadCalcInput {
  series: ThreadSeriesId;
  threadId: string;
  engagementPct: number; // 55 - 85%
  customWireDiaMm: number; // 0 = use best wire
}

export interface ThreadCalcResult {
  spec: StandardThreadSpec;
  majorMm: number;
  pitchMm: number;
  tpi: number;
  pitchDiaMaxMm: number;
  pitchDiaMinMm: number;
  minorDiaInternalMm: number;
  minorDiaExternalMm: number;
  threadDepthMm: number;
  tensileStressAreaMm2: number;
  leadAngleDeg: number;
  // Tap & clearance drills
  cutTapDrillMm: number;
  formTapDrillMm: number;
  nearestMetricDrill: string;
  nearestImperialDrill: string;
  clearanceCloseMm: number;
  clearanceNormalMm: number;
  clearanceLooseMm: number;
  cboreDiaMm: number;
  cboreDepthMm: number;
  // 3-Wire measurement
  bestWireMm: number;
  minWireMm: number;
  maxWireMm: number;
  activeWireMm: number;
  wireInRange: boolean;
  wireConstantK: number; // M = E + K
  mOverWiresMaxMm: number;
  mOverWiresMinMm: number;
}

const FRACTIONAL_DRILLS: Array<{ label: string; mm: number }> = [
  { label: '#50', mm: 1.778 }, { label: '#43', mm: 2.261 }, { label: '#36', mm: 2.705 },
  { label: '#29', mm: 3.454 }, { label: '#25', mm: 3.797 }, { label: '#21', mm: 4.039 },
  { label: '#16', mm: 4.496 }, { label: '#7', mm: 5.105 }, { label: 'F', mm: 6.528 },
  { label: 'I', mm: 6.909 }, { label: 'Q', mm: 8.433 }, { label: 'U', mm: 9.347 },
  { label: '1/16"', mm: 1.588 }, { label: '3/32"', mm: 2.381 }, { label: '1/8"', mm: 3.175 },
  { label: '5/32"', mm: 3.969 }, { label: '3/16"', mm: 4.763 }, { label: '7/32"', mm: 5.556 },
  { label: '1/4"', mm: 6.35 }, { label: '17/64"', mm: 6.747 }, { label: '9/32"', mm: 7.144 },
  { label: '5/16"', mm: 7.938 }, { label: '21/64"', mm: 8.334 }, { label: '11/32"', mm: 8.731 },
  { label: '3/8"', mm: 9.525 }, { label: '25/64"', mm: 9.922 }, { label: '27/64"', mm: 10.716 },
  { label: '7/16"', mm: 11.113 }, { label: '29/64"', mm: 11.509 }, { label: '1/2"', mm: 12.7 },
  { label: '17/32"', mm: 13.494 }, { label: '9/16"', mm: 14.288 }, { label: '37/64"', mm: 14.684 },
  { label: '5/8"', mm: 15.875 }, { label: '21/32"', mm: 16.669 }, { label: '45/64"', mm: 17.859 },
  { label: '3/4"', mm: 19.05 }, { label: '7/8"', mm: 22.225 }, { label: '59/64"', mm: 23.416 },
  { label: '1"', mm: 25.4 }, { label: '1-5/32"', mm: 29.369 }, { label: '1-1/4"', mm: 31.75 },
];

function findNearestImperialDrill(targetMm: number): string {
  let best = FRACTIONAL_DRILLS[0];
  let bestDiff = Math.abs(targetMm - best.mm);
  for (const d of FRACTIONAL_DRILLS) {
    const diff = Math.abs(targetMm - d.mm);
    if (diff < bestDiff) {
      best = d;
      bestDiff = diff;
    }
  }
  return `${best.label} (${(best.mm / 25.4).toFixed(4)}")`;
}

export function calculateThreadData(input: ThreadCalcInput): ThreadCalcResult {
  const spec =
    STANDARD_THREADS.find((t) => t.id === input.threadId) ??
    STANDARD_THREADS.find((t) => t.series === input.series) ??
    STANDARD_THREADS[6]; // M8 default

  const D = spec.majorMm;
  const P = spec.pitchMm;
  const tpi = spec.tpi ?? 25.4 / P;
  const alphaRad = (spec.flankAngleDeg * Math.PI) / 180;
  const halfAlpha = alphaRad / 2;

  const isPowerScrew = spec.series === 'acme' || spec.series === 'trapezoidal';
  const H = P / (2 * Math.tan(halfAlpha));

  // Pitch Diameter & Minor Diameter
  const pitchDiaMaxMm = isPowerScrew
    ? D - 0.5 * P
    : spec.flankAngleDeg === 55
      ? D - 0.640327 * P
      : D - 0.649519 * P;
  const pitchDiaMinMm = pitchDiaMaxMm - spec.pitchDiaTolMm;

  const minorDiaInternalMm = isPowerScrew
    ? D - P
    : spec.flankAngleDeg === 55
      ? D - 1.280654 * P
      : D - 1.082532 * P;
  const minorDiaExternalMm = isPowerScrew
    ? D - P - 0.5
    : spec.flankAngleDeg === 55
      ? D - 1.280654 * P
      : D - 1.226869 * P;
  const threadDepthMm = (D - minorDiaExternalMm) / 2;

  // Tensile stress area: ASME B1.1 (D - 0.9743 * P) for Unified UNC/UNF; ISO 898-1 (D - 0.938194 * P) for Metric
  const isUnified = spec.series === 'unc' || spec.series === 'unf';
  const dStress = isUnified ? D - 0.9743 * P : D - 0.938194 * P;
  const tensileStressAreaMm2 = (Math.PI / 4) * dStress * dStress;

  // Lead angle (single start)
  const leadAngleDeg = (Math.atan(P / (Math.PI * pitchDiaMaxMm)) * 180) / Math.PI;

  // Tap drill formula by % thread engagement (for 60°: D - % * 0.01299 * P; generalized via 1.299 for 60°, 1.28 for 55°, 1.0 for power)
  const pct = Math.max(50, Math.min(90, input.engagementPct || 75)) / 100;
  const tapFactor = isPowerScrew ? 1.0 : spec.flankAngleDeg === 55 ? 1.2807 : 1.299;
  const cutTapDrillMm = D - pct * tapFactor * P;
  const formTapDrillMm = D - 0.5 * P; // Cold-forming tap sits near pitch diameter

  const metricRounded =
    cutTapDrillMm < 14
      ? Math.round(cutTapDrillMm * 10) / 10
      : Math.round(cutTapDrillMm * 4) / 4;
  const nearestMetricDrill = `${metricRounded.toFixed(2)} mm`;
  const nearestImperialDrill = findNearestImperialDrill(cutTapDrillMm);

  // Clearance holes (ISO 273)
  const clearanceCloseMm = Number((D + Math.max(0.2, D * 0.04)).toFixed(2));
  const clearanceNormalMm = Number((D + Math.max(0.4, D * 0.08)).toFixed(2));
  const clearanceLooseMm = Number((D + Math.max(0.6, D * 0.14)).toFixed(2));
  const cboreDiaMm = spec.shcsHeadDiaMm ? Number((spec.shcsHeadDiaMm + 1.0).toFixed(1)) : Number((D * 1.65).toFixed(1));
  const cboreDepthMm = spec.shcsHeadHeightMm ? Number((spec.shcsHeadHeightMm + 0.4).toFixed(1)) : Number((D * 1.05).toFixed(1));

  // 3-Wire Method (Machinery's Handbook exact equation)
  const bestWireMm = P / (2 * Math.cos(halfAlpha));
  const minWireMm = 0.505 * P;
  const maxWireMm = 1.01 * P;
  const activeWireMm = input.customWireDiaMm > 0 ? input.customWireDiaMm : bestWireMm;
  const wireInRange = activeWireMm >= minWireMm && activeWireMm <= maxWireMm;

  // M = E + G * (1 + csc(alpha/2)) - (P / 2) * cot(alpha/2)
  const wireConstantK = activeWireMm * (1 + 1 / Math.sin(halfAlpha)) - H;
  const mOverWiresMaxMm = pitchDiaMaxMm + wireConstantK;
  const mOverWiresMinMm = pitchDiaMinMm + wireConstantK;

  return {
    spec,
    majorMm: D,
    pitchMm: P,
    tpi,
    pitchDiaMaxMm,
    pitchDiaMinMm,
    minorDiaInternalMm,
    minorDiaExternalMm,
    threadDepthMm,
    tensileStressAreaMm2,
    leadAngleDeg,
    cutTapDrillMm,
    formTapDrillMm,
    nearestMetricDrill,
    nearestImperialDrill,
    clearanceCloseMm,
    clearanceNormalMm,
    clearanceLooseMm,
    cboreDiaMm,
    cboreDepthMm,
    bestWireMm,
    minWireMm,
    maxWireMm,
    activeWireMm,
    wireInRange,
    wireConstantK,
    mOverWiresMaxMm,
    mOverWiresMinMm,
  };
}

// ============================================================================
// 3. BOLT CIRCLE (PCD), SINE BAR & STANDARD MACHINE TAPERS
// ============================================================================

export interface PcdInput {
  pcdMm: number;
  holeCount: number;
  startAngleDeg: number;
  arcSpanDeg: number; // 360 for full circle
  centerXMm: number;
  centerYMm: number;
  holeDiaMm: number;
  // Sine Bar
  sineBarLengthMm: number;
  sineAngleDeg: number;
  // Custom Taper
  taperBigDiaMm: number;
  taperSmallDiaMm: number;
  taperLengthMm: number;
  partTotalLengthMm: number;
}

export interface PcdHolePoint {
  index: number;
  angleDeg: number;
  xMm: number;
  yMm: number;
}

export interface PcdResult {
  holes: PcdHolePoint[];
  stepAngleDeg: number;
  chordMm: number;
  edgeLigamentMm: number;
  radiusMm: number;
  // Sine Bar
  sineStackHeightMm: number;
  sineBaseLengthMm: number;
  sineDegPer01Mm: number;
  // Taper
  taperPerFootIn: number;
  taperRatio1ToX: number;
  taperIncludedDeg: number;
  taperHalfAngleDeg: number;
  tailstockSetoverMm: number;
}

export interface StandardTaperSpec {
  id: string;
  family: 'Morse' | 'R8 / Mill' | 'Jacobs' | 'ISO / CAT' | 'ER Collet';
  designation: string;
  bigDiaMm: number;
  smallDiaMm: number;
  lengthMm: number;
  tpfIn: number;
  ratioLabel: string;
  halfAngleDeg: number;
  notes: string;
}

export const STANDARD_MACHINE_TAPERS: StandardTaperSpec[] = [
  { id: 'MT0', family: 'Morse', designation: 'MT0 (Morse #0)', bigDiaMm: 9.045, smallDiaMm: 6.459, lengthMm: 50.0, tpfIn: 0.6246, ratioLabel: '1 : 19.212', halfAngleDeg: 1.4908, notes: 'Small watchmaker/micro lathe centers' },
  { id: 'MT1', family: 'Morse', designation: 'MT1 (Morse #1)', bigDiaMm: 12.065, smallDiaMm: 9.37, lengthMm: 53.98, tpfIn: 0.5986, ratioLabel: '1 : 20.047', halfAngleDeg: 1.4287, notes: 'Bench drill presses & mini-lathe tailstocks' },
  { id: 'MT2', family: 'Morse', designation: 'MT2 (Morse #2)', bigDiaMm: 17.78, smallDiaMm: 14.529, lengthMm: 65.09, tpfIn: 0.5994, ratioLabel: '1 : 20.020', halfAngleDeg: 1.4307, notes: 'Most common home-shop lathe tailstock & drill press' },
  { id: 'MT3', family: 'Morse', designation: 'MT3 (Morse #3)', bigDiaMm: 23.825, smallDiaMm: 19.761, lengthMm: 80.96, tpfIn: 0.6024, ratioLabel: '1 : 19.922', halfAngleDeg: 1.4378, notes: '12"–14" engine lathe spindle / tailstock & mill' },
  { id: 'MT4', family: 'Morse', designation: 'MT4 (Morse #4)', bigDiaMm: 31.267, smallDiaMm: 25.908, lengthMm: 103.19, tpfIn: 0.6233, ratioLabel: '1 : 19.254', halfAngleDeg: 1.4876, notes: 'Heavy engine lathe tailstock & radial drills' },
  { id: 'MT5', family: 'Morse', designation: 'MT5 (Morse #5)', bigDiaMm: 44.399, smallDiaMm: 37.465, lengthMm: 131.76, tpfIn: 0.6315, ratioLabel: '1 : 19.002', halfAngleDeg: 1.5073, notes: 'Large industrial engine lathe spindles' },
  { id: 'R8', family: 'R8 / Mill', designation: 'R8 (Bridgeport)', bigDiaMm: 24.13, smallDiaMm: 16.51, lengthMm: 101.6, tpfIn: 3.60, ratioLabel: '1 : 3.333', halfAngleDeg: 8.425, notes: '16°51\' included · 7/16"-20 drawbar · 0.949" pilot' },
  { id: 'BS7', family: 'R8 / Mill', designation: 'B&S #7 (Brown & Sharpe)', bigDiaMm: 18.29, smallDiaMm: 15.24, lengthMm: 73.03, tpfIn: 0.502, ratioLabel: '1 : 23.90', halfAngleDeg: 1.198, notes: 'Classic horizontal mill & dividing head taper' },
  { id: 'JT1', family: 'Jacobs', designation: 'JT1 (Jacobs #1)', bigDiaMm: 9.754, smallDiaMm: 8.468, lengthMm: 16.66, tpfIn: 0.9251, ratioLabel: '1 : 12.97', halfAngleDeg: 2.208, notes: 'Small 1/4" drill chucks' },
  { id: 'JT2', family: 'Jacobs', designation: 'JT2 (Jacobs #2)', bigDiaMm: 14.199, smallDiaMm: 12.385, lengthMm: 22.23, tpfIn: 0.9786, ratioLabel: '1 : 12.26', halfAngleDeg: 2.335, notes: '3/8" precision keyless/keyed chucks' },
  { id: 'JT33', family: 'Jacobs', designation: 'JT33 (Jacobs #33)', bigDiaMm: 15.85, smallDiaMm: 14.237, lengthMm: 25.4, tpfIn: 0.7619, ratioLabel: '1 : 15.75', halfAngleDeg: 1.818, notes: 'Very common 1/2" drill press chucks' },
  { id: 'JT3', family: 'Jacobs', designation: 'JT3 (Jacobs #3)', bigDiaMm: 20.599, smallDiaMm: 18.951, lengthMm: 30.96, tpfIn: 0.639, ratioLabel: '1 : 18.78', halfAngleDeg: 1.525, notes: 'Heavy 1/2"–5/8" industrial chucks' },
  { id: 'JT6', family: 'Jacobs', designation: 'JT6 (Jacobs #6)', bigDiaMm: 17.17, smallDiaMm: 15.852, lengthMm: 25.4, tpfIn: 0.6229, ratioLabel: '1 : 19.26', halfAngleDeg: 1.487, notes: 'Heavy 1/2" drill chucks' },
  { id: 'ISO30', family: 'ISO / CAT', designation: 'ISO 30 / NMTB 30', bigDiaMm: 31.75, smallDiaMm: 17.75, lengthMm: 47.8, tpfIn: 3.50, ratioLabel: '7 : 24 (1:3.429)', halfAngleDeg: 8.297, notes: 'Self-releasing steep 16°35\'39" CNC/mill taper' },
  { id: 'CAT40', family: 'ISO / CAT', designation: 'CAT 40 / BT 40 / ISO 40', bigDiaMm: 44.45, smallDiaMm: 25.4, lengthMm: 65.4, tpfIn: 3.50, ratioLabel: '7 : 24 (1:3.429)', halfAngleDeg: 8.297, notes: 'Standard VMC spindle taper · 5/8"-11 pull stud' },
  { id: 'CAT50', family: 'ISO / CAT', designation: 'CAT 50 / BT 50 / ISO 50', bigDiaMm: 69.85, smallDiaMm: 39.6, lengthMm: 101.6, tpfIn: 3.50, ratioLabel: '7 : 24 (1:3.429)', halfAngleDeg: 8.297, notes: 'Heavy vertical/horizontal machining center' },
  { id: 'ER16', family: 'ER Collet', designation: 'ER16 (DIN 6499)', bigDiaMm: 17.0, smallDiaMm: 12.6, lengthMm: 27.5, tpfIn: 3.37, ratioLabel: '1 : 3.55', halfAngleDeg: 8.0, notes: '16° included collet seat · holds Ø1–10 mm' },
  { id: 'ER32', family: 'ER Collet', designation: 'ER32 (DIN 6499)', bigDiaMm: 33.0, smallDiaMm: 25.0, lengthMm: 40.0, tpfIn: 3.37, ratioLabel: '1 : 3.55', halfAngleDeg: 8.0, notes: '16° included collet seat · holds Ø2–20 mm' },
];

export function calculatePcdAndTapers(input: PcdInput): PcdResult {
  const pcd = Math.max(5, input.pcdMm || 100);
  const n = Math.max(2, Math.min(36, Math.round(input.holeCount || 6)));
  const span = Math.max(15, Math.min(360, input.arcSpanDeg || 360));
  const isFullCircle = span >= 359.9;
  const stepAngleDeg = isFullCircle ? 360 / n : span / Math.max(1, n - 1);
  const radiusMm = pcd / 2;

  const holes: PcdHolePoint[] = [];
  for (let i = 0; i < n; i++) {
    const ang = input.startAngleDeg + i * stepAngleDeg;
    const rad = (ang * Math.PI) / 180;
    holes.push({
      index: i + 1,
      angleDeg: Number((((ang % 360) + 360) % 360).toFixed(3)),
      xMm: Number((input.centerXMm + radiusMm * Math.cos(rad)).toFixed(3)),
      yMm: Number((input.centerYMm + radiusMm * Math.sin(rad)).toFixed(3)),
    });
  }

  const chordMm = 2 * radiusMm * Math.sin(((stepAngleDeg / 2) * Math.PI) / 180);
  const edgeLigamentMm = chordMm - Math.max(0, input.holeDiaMm || 0);

  // Sine Bar
  const barL = Math.max(25, input.sineBarLengthMm || 125);
  const sineDeg = Math.max(0, Math.min(60, input.sineAngleDeg || 15));
  const sineRad = (sineDeg * Math.PI) / 180;
  const sineStackHeightMm = barL * Math.sin(sineRad);
  const sineBaseLengthMm = barL * Math.cos(sineRad);
  const cosVal = Math.max(0.1, Math.cos(sineRad));
  const sineDegPer01Mm = ((0.01 / (barL * cosVal)) * 180) / Math.PI;

  // Taper
  const D = Math.max(1, input.taperBigDiaMm || 25);
  const d = Math.max(0.5, Math.min(D - 0.05, input.taperSmallDiaMm || 18));
  const L = Math.max(2, input.taperLengthMm || 80);
  const taperPerMm = (D - d) / L;
  const taperPerFootIn = taperPerMm * 12;
  const taperRatio1ToX = 1 / Math.max(1e-6, taperPerMm);
  const taperHalfAngleDeg = (Math.atan((D - d) / (2 * L)) * 180) / Math.PI;
  const taperIncludedDeg = taperHalfAngleDeg * 2;
  const totalL = Math.max(L, input.partTotalLengthMm || L);
  const tailstockSetoverMm = (totalL * (D - d)) / (2 * L);

  return {
    holes,
    stepAngleDeg,
    chordMm,
    edgeLigamentMm,
    radiusMm,
    sineStackHeightMm,
    sineBaseLengthMm,
    sineDegPer01Mm,
    taperPerFootIn,
    taperRatio1ToX,
    taperIncludedDeg,
    taperHalfAngleDeg,
    tailstockSetoverMm,
  };
}

// ============================================================================
// 4. MILLING & TURNING FEEDS, SPEEDS & POWER CALCULATOR
// ============================================================================

export type MachiningOperationMode = 'milling' | 'turning';
export type CutterMaterialId = 'hss' | 'carbide-uncoated' | 'carbide-coated';

export interface MachinabilityMaterialSpec {
  id: string;
  name: string;
  kcNmm2: number; // Specific cutting force (N/mm²)
  millVcHss: number; // m/min
  millVcCarbide: number; // m/min (coated)
  turnVcHss: number;
  turnVcCarbide: number;
  baseChipLoadMm: number; // for Ø12mm endmill reference
  turnFeedMmRev: number;
  coolantNote: string;
}

export const MACHINABILITY_MATERIALS: MachinabilityMaterialSpec[] = [
  { id: '1018-steel', name: '1018 / A36 Mild Steel', kcNmm2: 2100, millVcHss: 28, millVcCarbide: 135, turnVcHss: 32, turnVcCarbide: 165, baseChipLoadMm: 0.065, turnFeedMmRev: 0.18, coolantNote: 'Flood soluble oil or mist' },
  { id: '4140-prehard', name: '4140 Pre-Hard (28–32 HRC)', kcNmm2: 2550, millVcHss: 18, millVcCarbide: 105, turnVcHss: 22, turnVcCarbide: 130, baseChipLoadMm: 0.055, turnFeedMmRev: 0.15, coolantNote: 'Flood coolant / TiAlN air blast for carbide' },
  { id: '304-stainless', name: '304 / 316 Stainless Steel', kcNmm2: 2450, millVcHss: 14, millVcCarbide: 75, turnVcHss: 18, turnVcCarbide: 105, baseChipLoadMm: 0.045, turnFeedMmRev: 0.14, coolantNote: 'Heavy flood coolant; keep positive chip load to avoid work-hardening' },
  { id: 'cast-iron', name: 'Gray Cast Iron (GG25)', kcNmm2: 1450, millVcHss: 24, millVcCarbide: 120, turnVcHss: 26, turnVcCarbide: 145, baseChipLoadMm: 0.075, turnFeedMmRev: 0.22, coolantNote: 'Dry + air blast (prevents abrasive slurry)' },
  { id: '6061-alu', name: '6061-T6 Aluminum', kcNmm2: 750, millVcHss: 95, millVcCarbide: 320, turnVcHss: 120, turnVcCarbide: 380, baseChipLoadMm: 0.085, turnFeedMmRev: 0.2, coolantNote: 'MQL mist, kerosene/WD-40 or flood — prevent BUE' },
  { id: '7075-alu', name: '7075-T651 Aerospace Alu', kcNmm2: 850, millVcHss: 85, millVcCarbide: 290, turnVcHss: 110, turnVcCarbide: 340, baseChipLoadMm: 0.08, turnFeedMmRev: 0.18, coolantNote: 'High-polish ZrN or uncoated 3-flute carbide + mist' },
  { id: 'c360-brass', name: 'C360 Free-Machining Brass', kcNmm2: 800, millVcHss: 75, millVcCarbide: 240, turnVcHss: 95, turnVcCarbide: 280, baseChipLoadMm: 0.075, turnFeedMmRev: 0.18, coolantNote: 'Dry or light oil; 0° rake prevents grabbing' },
  { id: 'bronze-660', name: 'SAE 660 Bearing Bronze', kcNmm2: 1150, millVcHss: 45, millVcCarbide: 155, turnVcHss: 55, turnVcCarbide: 180, baseChipLoadMm: 0.06, turnFeedMmRev: 0.15, coolantNote: 'Dry or light cutting oil' },
  { id: 'ti-6al4v', name: 'Titanium Ti-6Al-4V', kcNmm2: 1800, millVcHss: 9, millVcCarbide: 48, turnVcHss: 11, turnVcCarbide: 55, baseChipLoadMm: 0.04, turnFeedMmRev: 0.12, coolantNote: 'High-pressure flood coolant; low radial stepover (10–20%)' },
  { id: 'delrin', name: 'Acetal / Delrin (POM)', kcNmm2: 260, millVcHss: 140, millVcCarbide: 380, turnVcHss: 160, turnVcCarbide: 420, baseChipLoadMm: 0.12, turnFeedMmRev: 0.25, coolantNote: 'Dry air blast + sharp uncoated high-rake cutters' },
];

export interface MillingTurningInput {
  mode: MachiningOperationMode;
  materialId: string;
  cutterMat: CutterMaterialId;
  // Milling
  cutterDiaMm: number;
  flutes: number;
  axialDepthMm: number; // ap
  radialWidthMm: number; // ae
  chipLoadMm: number; // fz
  // Turning
  workDiaMm: number;
  turnDocMm: number;
  turnFeedMmRev: number;
  noseRadiusMm: number;
  // Machine envelope
  maxSpindleRpm: number;
  spindlePowerKw: number;
}

export interface MillingTurningResult {
  material: MachinabilityMaterialSpec;
  recommendedVcMMin: number;
  recommendedSfm: number;
  idealRpm: number;
  actualRpm: number;
  rpmClamped: boolean;
  // Milling specific
  radialEngagementPct: number;
  rctfMultiplier: number; // Radial Chip Thinning Factor
  adjustedChipLoadMm: number;
  engagementAngleDeg: number;
  // Turning specific
  theoreticalRaUm: number;
  theoreticalRaUin: number;
  // Common performance
  feedRateMmMin: number;
  feedRateIpm: number;
  mrrCm3Min: number;
  mrrIn3Min: number;
  tangentialForceN: number;
  requiredPowerKw: number;
  requiredPowerHp: number;
  powerLoadPct: number;
  requiredTorqueNm: number;
  warnings: string[];
}

export function calculateMillingTurning(input: MillingTurningInput): MillingTurningResult {
  const mat =
    MACHINABILITY_MATERIALS.find((m) => m.id === input.materialId) ??
    MACHINABILITY_MATERIALS[0];

  const toolScale =
    input.cutterMat === 'hss'
      ? 1.0
      : input.cutterMat === 'carbide-uncoated'
        ? 0.8
        : 1.0;

  const baseVc =
    input.mode === 'milling'
      ? input.cutterMat === 'hss'
        ? mat.millVcHss
        : mat.millVcCarbide * toolScale
      : input.cutterMat === 'hss'
        ? mat.turnVcHss
        : mat.turnVcCarbide * toolScale;

  const recommendedVcMMin = Number(baseVc.toFixed(1));
  const recommendedSfm = Number((recommendedVcMMin * 3.28084).toFixed(0));

  const effDiaMm =
    input.mode === 'milling'
      ? Math.max(1, input.cutterDiaMm || 12)
      : Math.max(2, input.workDiaMm || 50);

  const idealRpm = (recommendedVcMMin * 1000) / (Math.PI * effDiaMm);
  const maxRpm = Math.max(100, input.maxSpindleRpm || 3000);
  const rpmClamped = idealRpm > maxRpm;
  const actualRpm = Math.round(Math.min(idealRpm, maxRpm));
  const actualVcMMin = (Math.PI * effDiaMm * actualRpm) / 1000;

  const warnings: string[] = [];
  if (rpmClamped) {
    warnings.push(
      `Ideal spindle speed (${Math.round(idealRpm)} RPM) exceeds machine max (${maxRpm} RPM). Clamped to ${actualRpm} RPM; feed rate scaled automatically to preserve chip load.`
    );
  }

  let radialEngagementPct = 50;
  let rctfMultiplier = 1.0;
  let adjustedChipLoadMm = Math.max(0.005, input.chipLoadMm || 0.06);
  let engagementAngleDeg = 90;
  let theoreticalRaUm = 0;
  let theoreticalRaUin = 0;
  let feedRateMmMin = 0;
  let mrrCm3Min = 0;

  if (input.mode === 'milling') {
    const D = effDiaMm;
    const z = Math.max(1, Math.min(12, Math.round(input.flutes || 4)));
    const ap = Math.max(0.1, input.axialDepthMm || 4);
    const ae = Math.max(0.1, Math.min(D, input.radialWidthMm || D * 0.25));
    radialEngagementPct = (ae / D) * 100;
    engagementAngleDeg = (Math.acos(Math.max(-1, Math.min(1, 1 - (2 * ae) / D))) * 180) / Math.PI;

    // Radial chip thinning compensation when ae < 50% of D
    if (ae < D * 0.5) {
      const sinTheta = (2 * Math.sqrt(ae * (D - ae))) / D;
      rctfMultiplier = Math.min(2.6, 1 / Math.max(0.25, sinTheta));
    } else {
      rctfMultiplier = 1.0;
    }

    adjustedChipLoadMm = (input.chipLoadMm || 0.06) * rctfMultiplier;
    feedRateMmMin = actualRpm * z * adjustedChipLoadMm;
    mrrCm3Min = (ap * ae * feedRateMmMin) / 1000;

    if (ae >= D * 0.95 && ap > D * 0.6) {
      warnings.push(
        `Full-width slotting at ${(ap / D).toFixed(2)}×D axial depth risks chip re-cutting and endmill deflection. Consider helical/trochoidal stepover (10–25% WOC).`
      );
    }
    if (mat.id === '6061-alu' && z >= 4) {
      warnings.push(
        `${z}-flute cutters have smaller gullets in 6061 aluminum and can pack chips. Prefer 2- or 3-flute high-helix polished cutters.`
      );
    }
  } else {
    const doc = Math.max(0.05, input.turnDocMm || 1.5);
    const fRev = Math.max(0.02, input.turnFeedMmRev || 0.18);
    const rNose = Math.max(0.1, input.noseRadiusMm || 0.8);
    feedRateMmMin = actualRpm * fRev;
    // Turning MRR (cm³/min) = Vc (m/min) * DOC (mm) * f (mm/rev)
    mrrCm3Min = actualVcMMin * doc * fRev;
    // Brammertz theoretical arithmetic surface roughness Ra (um) = f^2 / (32 * r) * 1000
    theoreticalRaUm = ((fRev * fRev) / (32 * rNose)) * 1000;
    theoreticalRaUin = theoreticalRaUm * 39.3701;

    if (doc < rNose * 0.5) {
      warnings.push(
        `Depth of cut (${doc.toFixed(2)} mm) is less than half the insert nose radius (${rNose.toFixed(2)} mm), increasing radial push-off and chatter.`
      );
    }
  }

  // Power & Torque: P_cut (kW) = (MRR_cm3/min * Kc_N/mm2) / (60,000 * eta)
  const driveEfficiency = 0.82;
  const requiredPowerKw = (mrrCm3Min * mat.kcNmm2) / (60000 * driveEfficiency);
  const requiredPowerHp = requiredPowerKw * 1.34102;
  const spindlePowerKw = Math.max(0.25, input.spindlePowerKw || 2.2);
  const powerLoadPct = (requiredPowerKw / spindlePowerKw) * 100;
  const requiredTorqueNm = (requiredPowerKw * 9549.3) / Math.max(1, actualRpm);
  const tangentialForceN =
    actualVcMMin > 0.1 ? (requiredPowerKw * driveEfficiency * 60000) / actualVcMMin : 0;

  if (powerLoadPct > 85) {
    warnings.push(
      `Estimated spindle demand (${requiredPowerKw.toFixed(2)} kW / ${powerLoadPct.toFixed(0)}% of capacity) is near or above machine limit. Reduce depth of cut or stepover.`
    );
  }

  return {
    material: mat,
    recommendedVcMMin,
    recommendedSfm,
    idealRpm: Math.round(idealRpm),
    actualRpm,
    rpmClamped,
    radialEngagementPct,
    rctfMultiplier,
    adjustedChipLoadMm,
    engagementAngleDeg,
    theoreticalRaUm,
    theoreticalRaUin,
    feedRateMmMin,
    feedRateIpm: feedRateMmMin / 25.4,
    mrrCm3Min,
    mrrIn3Min: mrrCm3Min / 16.3871,
    tangentialForceN,
    requiredPowerKw,
    requiredPowerHp,
    powerLoadPct,
    requiredTorqueNm,
    warnings,
  };
}

// ============================================================================
// DEFAULT STATE & FORMAT HELPERS
// ============================================================================

export interface EngineeringRefState {
  activeTool: EngineeringRefToolId;
  limits: LimitsFitsInput;
  threads: ThreadCalcInput;
  pcd: PcdInput;
  machining: MillingTurningInput;
}

export function createDefaultEngineeringRefState(): EngineeringRefState {
  return {
    activeTool: 'limits-fits',
    limits: {
      nominalMm: 25,
      holeZone: 'H7',
      shaftZone: 'g6',
      housingMaterialId: 'steel',
      ambientTempC: 20,
      assemblyClearanceMm: 0.025,
      engagementLengthMm: 25,
    },
    threads: {
      series: 'metric-coarse',
      threadId: 'M10',
      engagementPct: 75,
      customWireDiaMm: 0,
    },
    pcd: {
      pcdMm: 108,
      holeCount: 4,
      startAngleDeg: 0,
      arcSpanDeg: 360,
      centerXMm: 0,
      centerYMm: 0,
      holeDiaMm: 12.5,
      sineBarLengthMm: 125,
      sineAngleDeg: 15,
      taperBigDiaMm: 23.825,
      taperSmallDiaMm: 19.761,
      taperLengthMm: 80.96,
      partTotalLengthMm: 150,
    },
    machining: {
      mode: 'milling',
      materialId: '1018-steel',
      cutterMat: 'carbide-coated',
      cutterDiaMm: 10,
      flutes: 4,
      axialDepthMm: 5,
      radialWidthMm: 2.0,
      chipLoadMm: 0.055,
      workDiaMm: 40,
      turnDocMm: 1.5,
      turnFeedMmRev: 0.16,
      noseRadiusMm: 0.8,
      maxSpindleRpm: 4000,
      spindlePowerKw: 2.2,
    },
  };
}

export function fmtLen(mm: number, unit: UnitSystem, mmDec = 2, inDec = 4): string {
  if (unit === 'in') return `${(mm / 25.4).toFixed(inDec)}"`;
  return `${mm.toFixed(mmDec)} mm`;
}

export function fmtTolUm(um: number, unit: UnitSystem): string {
  const sign = um > 0 ? '+' : '';
  if (unit === 'in') {
    const thou = (um / 25400);
    return `${sign}${thou.toFixed(4)}"`;
  }
  return `${sign}${um} µm (${sign}${(um / 1000).toFixed(3)} mm)`;
}
