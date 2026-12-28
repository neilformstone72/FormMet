// ============================================================================
// MOTORSPORT TRANSMISSION, FINAL DRIVE & SHIFT POINT RPM CURVE ENGINE
// ============================================================================

export type TorqueCurveShapeId =
  | 'na-motorsport-cam'
  | 'broad-street-group-a'
  | 'turbo-midrange'
  | 'high-rev-screamer'
  | 'custom-points';

export interface TransmissionTorquePoint {
  rpmPct: number; // 0.30 .. 1.00 of redlineRpm
  torquePct: number; // 0.35 .. 1.00 of peakEngineTorqueNm
}

export interface TransmissionPreset {
  id: string;
  name: string;
  category: 'Clubman / Historic' | 'Sequential / Race' | 'Production Swap';
  ratios: number[];
  defaultDiff: number;
  dropGearRatio: number;
  drivetrainLossPct: number;
  notes: string;
}

export const TRANSMISSION_PRESETS: TransmissionPreset[] = [
  {
    id: 'ford-type9-std',
    name: 'Ford Type 9 (Standard 5-Spd)',
    category: 'Clubman / Historic',
    ratios: [3.65, 1.97, 1.37, 1.0, 0.82],
    defaultDiff: 3.89,
    dropGearRatio: 1.0,
    drivetrainLossPct: 12,
    notes: 'Classic Sierra/Escort conversion · Wide 1st-to-2nd gap',
  },
  {
    id: 'ford-type9-sccr',
    name: 'Quaife / Tran-X Type 9 SCCR',
    category: 'Clubman / Historic',
    ratios: [2.39, 1.69, 1.21, 1.0, 0.87],
    defaultDiff: 4.44,
    dropGearRatio: 1.0,
    drivetrainLossPct: 12,
    notes: 'Close-ratio straight-cut clubman rally & circuit standard',
  },
  {
    id: 'bgh-type9-e2',
    name: 'BGH Geartech Type 9 E2 (2.0 Long 1st)',
    category: 'Clubman / Historic',
    ratios: [2.98, 1.97, 1.37, 1.0, 0.82],
    defaultDiff: 3.89,
    dropGearRatio: 1.0,
    drivetrainLossPct: 12,
    notes:
      'BGH E2 Road · 3rd-gen helical · 145/145 Std (£1080) or 240 bhp/200 lb-ft HD (£1335) · Opt 0.89 5th (+£250)',
  },
  {
    id: 'bgh-type9-e6',
    name: 'BGH Geartech Type 9 E6 (Road & Track 2.8)',
    category: 'Clubman / Historic',
    ratios: [2.75, 1.81, 1.26, 1.0, 0.85],
    defaultDiff: 4.11,
    dropGearRatio: 1.0,
    drivetrainLossPct: 12,
    notes:
      'BGH E6 Road & Track · 2.8 Long 1st · Helical HD · 260 bhp/220 lb-ft (£1890) · Opt 5th: 0.825/0.85/0.87/0.89',
  },
  {
    id: 'bgh-type9-e7',
    name: 'BGH Geartech Type 9 E7 (Pro 2.8 Sporting Close)',
    category: 'Clubman / Historic',
    ratios: [2.66, 1.75, 1.26, 1.0, 0.84],
    defaultDiff: 4.11,
    dropGearRatio: 1.0,
    drivetrainLossPct: 12,
    notes:
      'BGH E7 Pro Road & Track · Helical HD · 280 bhp/250 lb-ft (£2090) · Opt 1st: 2.66/2.75 · Opt 5th: 0.82/0.84/0.86/0.89',
  },
  {
    id: 'bgh-type9-e8',
    name: 'BGH Geartech Type 9 E8 (HD Synchro 3rd/4th)',
    category: 'Clubman / Historic',
    ratios: [2.66, 1.75, 1.26, 1.0, 0.82],
    defaultDiff: 4.11,
    dropGearRatio: 1.0,
    drivetrainLossPct: 12,
    notes:
      'BGH E8 Pro Track & Road · HD 3rd/4th baulk-ring synchro · 280 bhp/250 lb-ft (£2465) · Opt 1st: 2.66/2.75 · Opt 5th: 0.82/0.84/0.86/0.89',
  },
  {
    id: 'rocket-4spd-rally',
    name: 'Ford Rocket 4-Spd Rally (2.48)',
    category: 'Clubman / Historic',
    ratios: [2.48, 1.69, 1.21, 1.0],
    defaultDiff: 4.63,
    dropGearRatio: 1.0,
    drivetrainLossPct: 11,
    notes: 'Escort Mk1/Mk2 Gr.4 tarmac & gravel benchmark',
  },
  {
    id: 'quaife-60g-6spd',
    name: 'Quaife QBE60G 6-Spd Sequential',
    category: 'Sequential / Race',
    ratios: [2.4, 1.84, 1.482, 1.26, 1.095, 1.0],
    defaultDiff: 4.7,
    dropGearRatio: 1.0,
    drivetrainLossPct: 11,
    notes: 'Tight sequential dog-box spacing · 1:1 6th gear',
  },
  {
    id: 'sadev-st82-6spd',
    name: 'Sadev ST82-14 6-Spd Sequential',
    category: 'Sequential / Race',
    ratios: [2.538, 1.941, 1.579, 1.318, 1.136, 1.0],
    defaultDiff: 4.44,
    dropGearRatio: 1.0,
    drivetrainLossPct: 10,
    notes: 'FWD/RWD touring & rally sequential · minimal RPM drop',
  },
  {
    id: 'hewland-mk9-4spd',
    name: 'Hewland Mk9 4-Spd Formula',
    category: 'Sequential / Race',
    ratios: [2.31, 1.68, 1.36, 1.14],
    defaultDiff: 3.44,
    dropGearRatio: 1.0,
    drivetrainLossPct: 8,
    notes: 'Formula Ford / single-seater interchangeable gearsets',
  },
  {
    id: 'bmw-zf-s5d',
    name: 'BMW ZF S5D 320Z 5-Spd',
    category: 'Production Swap',
    ratios: [4.2, 2.49, 1.66, 1.24, 1.0],
    defaultDiff: 3.64,
    dropGearRatio: 1.0,
    drivetrainLossPct: 13,
    notes: 'E36 M3 / E46 track build · 1:1 5th with tall 3.15–3.91 diff',
  },
  {
    id: 'tremec-t56-magnum',
    name: 'Tremec T56 Magnum 6-Spd',
    category: 'Production Swap',
    ratios: [2.66, 1.78, 1.3, 1.0, 0.8, 0.63],
    defaultDiff: 3.73,
    dropGearRatio: 1.0,
    drivetrainLossPct: 13,
    notes: 'V8 track/GT close-ratio 1st–4th + twin overdrives',
  },
  {
    id: 'honda-k20-6spd',
    name: 'Honda K20A Type-R 6-Spd',
    category: 'Production Swap',
    ratios: [3.266, 2.13, 1.517, 1.147, 0.921, 0.738],
    defaultDiff: 4.76,
    dropGearRatio: 1.0,
    drivetrainLossPct: 10,
    notes: 'High-revving FWD NA 8,500+ RPM setup',
  },
  {
    id: 'subaru-sti-ty85',
    name: 'Subaru STI TY85 6-Spd AWD',
    category: 'Production Swap',
    ratios: [3.636, 2.375, 1.761, 1.346, 0.971, 0.756],
    defaultDiff: 3.9,
    dropGearRatio: 1.0,
    drivetrainLossPct: 18,
    notes: 'AWD rally & time attack heavy-duty 6-speed',
  },
];

export const COMMON_DIFF_RATIOS = [
  3.44, 3.54, 3.64, 3.73, 3.77, 3.89, 4.11, 4.44, 4.63, 4.86, 5.14, 5.3,
];

export const COMMON_TIRE_PRESETS = [
  { label: '205/60R13', w: 205, a: 60, r: 13 },
  { label: '195/50R15', w: 195, a: 50, r: 15 },
  { label: '205/50R15', w: 205, a: 50, r: 15 },
  { label: '225/45R17', w: 225, a: 45, r: 17 },
  { label: '245/40R18', w: 245, a: 40, r: 18 },
];

export const TORQUE_CURVE_PRESETS: Record<
  Exclude<TorqueCurveShapeId, 'custom-points'>,
  { label: string; summary: string; points: TransmissionTorquePoint[] }
> = {
  'na-motorsport-cam': {
    label: 'NA Motorsport Cam (High-RPM)',
    summary: 'Peaks ~76% redline; strong top-end carry to limiter',
    points: [
      { rpmPct: 0.3, torquePct: 0.62 },
      { rpmPct: 0.45, torquePct: 0.76 },
      { rpmPct: 0.6, torquePct: 0.91 },
      { rpmPct: 0.76, torquePct: 1.0 },
      { rpmPct: 0.88, torquePct: 0.96 },
      { rpmPct: 0.95, torquePct: 0.9 },
      { rpmPct: 1.0, torquePct: 0.83 },
    ],
  },
  'broad-street-group-a': {
    label: 'Broad Street / Group A',
    summary: 'Flat mid-range from 55–85% RPM; gentle taper above 90%',
    points: [
      { rpmPct: 0.3, torquePct: 0.72 },
      { rpmPct: 0.45, torquePct: 0.86 },
      { rpmPct: 0.6, torquePct: 0.97 },
      { rpmPct: 0.72, torquePct: 1.0 },
      { rpmPct: 0.85, torquePct: 0.94 },
      { rpmPct: 0.93, torquePct: 0.85 },
      { rpmPct: 1.0, torquePct: 0.76 },
    ],
  },
  'turbo-midrange': {
    label: 'Turbocharged Mid-Range',
    summary: 'Sharp boost plateau 45–80%, tapers near redline — favours short-shifting',
    points: [
      { rpmPct: 0.3, torquePct: 0.56 },
      { rpmPct: 0.45, torquePct: 0.92 },
      { rpmPct: 0.6, torquePct: 1.0 },
      { rpmPct: 0.75, torquePct: 0.97 },
      { rpmPct: 0.86, torquePct: 0.86 },
      { rpmPct: 0.94, torquePct: 0.74 },
      { rpmPct: 1.0, torquePct: 0.64 },
    ],
  },
  'high-rev-screamer': {
    label: 'High-Revving ITB / VTEC',
    summary: 'Steep cam/VTEC step near 65%, holds torque right up to redline',
    points: [
      { rpmPct: 0.3, torquePct: 0.58 },
      { rpmPct: 0.48, torquePct: 0.71 },
      { rpmPct: 0.65, torquePct: 0.92 },
      { rpmPct: 0.8, torquePct: 1.0 },
      { rpmPct: 0.9, torquePct: 0.98 },
      { rpmPct: 0.96, torquePct: 0.95 },
      { rpmPct: 1.0, torquePct: 0.91 },
    ],
  },
};

export interface TransmissionSetupConfig {
  label: string;
  presetId: string;
  ratios: number[];
  finalDrive: number;
  dropGearRatio: number;
  tireWidthMm: number;
  tireAspectPct: number;
  rimDiaIn: number;
  loadedRadiusFactor: number; // e.g. 0.97
  tireGrowthPct: number; // e.g. 1.0% centrifugal expansion at Vmax
  redlineRpm: number;
  shiftRpm: number; // Global shift RPM when useOptimalShiftPoints is false
  useOptimalShiftPoints: boolean;
  powerbandFloorRpm: number; // "On-Cam" floor RPM
  peakTorqueNm: number;
  drivetrainLossPct: number;
  torqueShapeId: TorqueCurveShapeId;
  customTorquePoints: TransmissionTorquePoint[];
}

export interface CircuitCornerTarget {
  id: string;
  name: string;
  speedKmh: number;
}

export const DEFAULT_CIRCUIT_CORNERS: CircuitCornerTarget[] = [
  { id: 'c1', name: 'T1 Hairpin', speedKmh: 58 },
  { id: 'c2', name: 'T3 Chicane Apex', speedKmh: 84 },
  { id: 'c3', name: 'T5 Sweeper Exit', speedKmh: 122 },
  { id: 'c4', name: 'T7 Fast Esses', speedKmh: 148 },
  { id: 'c5', name: 'Main Straight End', speedKmh: 196 },
];

export interface TransmissionWorkspaceInput {
  setupA: TransmissionSetupConfig;
  compareEnabled: boolean;
  setupB: TransmissionSetupConfig;
  vehicleMassKg: number;
  cornerTargetSpeedKmh: number;
  dragCdA?: number;
  rollingCoeffCrr?: number;
  circuitCorners?: CircuitCornerTarget[];
}

export interface TractiveSamplePoint {
  speedKmh: number;
  rpm: number;
  wheelTorqueNm: number;
  wheelForceN: number;
  wheelHp: number;
}

export interface ComputedGearCurveRow {
  gear: number;
  ratio: number;
  overallRatio: number;
  chosenShiftRpm: number;
  optimalShiftRpm: number;
  isShortShiftOptimal: boolean;
  speedAtShiftKmh: number;
  speedAtShiftMph: number;
  speedAtRedlineKmh: number;
  speedAtRedlineMph: number;
  rpmAfterUpshift: number | null;
  rpmDrop: number | null;
  rpmDropPct: number | null;
  belowPowerband: boolean;
  peakWheelTorqueNm: number;
  peakTractiveForceN: number;
  peakTractiveG: number;
  samples: TractiveSamplePoint[];
}

export interface ShiftCrossoverPoint {
  fromGear: number;
  toGear: number;
  speedKmh: number;
  fromGearRpm: number;
  toGearRpm: number;
  wheelForceN: number;
  isAtRedline: boolean;
}

export interface CornerGearRecommendation {
  gear: number;
  rpmAtApex: number;
  inPowerband: boolean;
  headroomToShiftRpm: number;
  wheelForceN: number;
}

export interface RoadLoadSamplePoint {
  speedKmh: number;
  aeroDragN: number;
  rollingDragN: number;
  totalDragN: number;
}

export interface CircuitCornerEvaluation {
  id: string;
  name: string;
  speedKmh: number;
  recommendedGear: number;
  rpmAtCorner: number;
  inPowerband: boolean;
  rpmPctOfShift: number;
  headroomToShiftRpm: number;
  nearestShiftSpeedDeltaKmh: number;
  shiftProximityWarning: boolean;
  statusLabel: string;
}

export interface TransmissionSetupResult {
  tireDiaMm: number;
  loadedRollingRadiusM: number;
  tireCircMm: number;
  peakEngineHp: number;
  peakWheelHp: number;
  peakEngineHpRpm: number;
  rows: ComputedGearCurveRow[];
  crossovers: ShiftCrossoverPoint[];
  topSpeedKmh: number;
  topSpeedMph: number;
  aeroLimitedTopSpeedKmh: number;
  aeroLimitedTopSpeedMph: number;
  isGearLimitedVmax: boolean;
  dragCurve: RoadLoadSamplePoint[];
  rpmAt100KmhTopGear: number;
  rpmAt70MphTopGear: number;
  avgRpmDropPct: number;
  maxShiftDropRpm: number;
  powerbandWarnings: string[];
  cornerRecommendations: CornerGearRecommendation[];
  circuitCornerEvaluations: CircuitCornerEvaluation[];
}

export function createDefaultTransmissionSetup(
  label = 'Setup A (Active)'
): TransmissionSetupConfig {
  const preset = TRANSMISSION_PRESETS[1]; // Quaife Type 9 SCCR
  return {
    label,
    presetId: preset.id,
    ratios: [...preset.ratios],
    finalDrive: preset.defaultDiff,
    dropGearRatio: preset.dropGearRatio,
    tireWidthMm: 205,
    tireAspectPct: 50,
    rimDiaIn: 15,
    loadedRadiusFactor: 0.97,
    tireGrowthPct: 0.5,
    redlineRpm: 7800,
    shiftRpm: 7500,
    useOptimalShiftPoints: true,
    powerbandFloorRpm: 4600,
    peakTorqueNm: 225,
    drivetrainLossPct: preset.drivetrainLossPct,
    torqueShapeId: 'na-motorsport-cam',
    customTorquePoints: TORQUE_CURVE_PRESETS['na-motorsport-cam'].points.map(
      (p) => ({ ...p })
    ),
  };
}

export function createDefaultTransmissionInput(): TransmissionWorkspaceInput {
  const setupA = createDefaultTransmissionSetup('Setup A (Primary)');
  const setupB = {
    ...createDefaultTransmissionSetup('Setup B (Tall 4.11 Diff)'),
    finalDrive: 4.11,
  };
  return {
    setupA,
    compareEnabled: false,
    setupB,
    vehicleMassKg: 940,
    cornerTargetSpeedKmh: 72,
    dragCdA: 0.68,
    rollingCoeffCrr: 0.015,
    circuitCorners: DEFAULT_CIRCUIT_CORNERS.map((c) => ({ ...c })),
  };
}

function getSortedTorquePoints(
  setup: TransmissionSetupConfig
): Array<{ rpmPct: number; torquePct: number }> {
  const pts =
    setup.torqueShapeId === 'custom-points'
      ? setup.customTorquePoints
      : TORQUE_CURVE_PRESETS[setup.torqueShapeId].points;
  // Fast check: presets and well-formed custom curves are already sorted ascending
  let alreadySorted = true;
  for (let i = 1; i < pts.length; i++) {
    if (pts[i].rpmPct < pts[i - 1].rpmPct) {
      alreadySorted = false;
      break;
    }
  }
  return alreadySorted ? pts : [...pts].sort((a, b) => a.rpmPct - b.rpmPct);
}

function interpolateSortedTorqueNm(
  rpm: number,
  redline: number,
  peakTorqueNm: number,
  sorted: Array<{ rpmPct: number; torquePct: number }>
): number {
  const frac = Math.max(0.15, Math.min(1.05, rpm / redline));

  if (sorted.length === 0) return peakTorqueNm;
  if (frac <= sorted[0].rpmPct) {
    const t = Math.max(0.4, (frac / Math.max(0.05, sorted[0].rpmPct)) * sorted[0].torquePct);
    return peakTorqueNm * Math.min(1, t);
  }
  const last = sorted[sorted.length - 1];
  if (frac >= last.rpmPct) {
    const slope =
      sorted.length >= 2
        ? (last.torquePct - sorted[sorted.length - 2].torquePct) /
          Math.max(0.01, last.rpmPct - sorted[sorted.length - 2].rpmPct)
        : -0.5;
    const pct = Math.max(0.35, last.torquePct + slope * (frac - last.rpmPct));
    return peakTorqueNm * pct;
  }

  for (let i = 0; i < sorted.length - 1; i++) {
    const p0 = sorted[i];
    const p1 = sorted[i + 1];
    if (frac >= p0.rpmPct && frac <= p1.rpmPct) {
      const span = Math.max(0.0001, p1.rpmPct - p0.rpmPct);
      const u = (frac - p0.rpmPct) / span;
      const pct = p0.torquePct + (p1.torquePct - p0.torquePct) * u;
      return peakTorqueNm * pct;
    }
  }
  return peakTorqueNm;
}

export function interpolateEngineTorqueNm(
  rpm: number,
  setup: TransmissionSetupConfig
): number {
  const redline = Math.max(3000, setup.redlineRpm);
  const sorted = getSortedTorquePoints(setup);
  return interpolateSortedTorqueNm(rpm, redline, setup.peakTorqueNm, sorted);
}

export function calculateTransmissionSetup(
  setup: TransmissionSetupConfig,
  vehicleMassKg: number,
  cornerTargetSpeedKmh: number,
  options?: {
    dragCdA?: number;
    rollingCoeffCrr?: number;
    circuitCorners?: CircuitCornerTarget[];
  }
): TransmissionSetupResult {
  const sortedTorquePts = getSortedTorquePoints(setup);
  const peakTqNm = setup.peakTorqueNm;
  const w = Math.max(115, setup.tireWidthMm || 205);
  const asp = Math.max(25, Math.min(85, setup.tireAspectPct || 50));
  const rimMm = Math.max(10, setup.rimDiaIn || 15) * 25.4;
  const sidewallMm = w * (asp / 100);
  const tireDiaMm = rimMm + 2 * sidewallMm;
  const loadFactor = Math.max(0.92, Math.min(1.01, setup.loadedRadiusFactor || 0.97));
  const tireCircMm = Math.PI * tireDiaMm * loadFactor;
  const loadedRollingRadiusM = (tireCircMm / (2 * Math.PI)) / 1000;

  const diff = Math.max(1.5, setup.finalDrive || 4.11);
  const drop = Math.max(0.5, setup.dropGearRatio || 1.0);
  const redline = Math.max(3000, setup.redlineRpm || 7800);
  const manualShift = Math.max(2000, Math.min(redline, setup.shiftRpm || redline));
  const floorRpm = Math.max(1500, Math.min(redline - 300, setup.powerbandFloorRpm || 4500));
  const efficiency = Math.max(0.65, Math.min(0.97, 1 - (setup.drivetrainLossPct || 12) / 100));
  const growthScale = 1 + Math.max(0, Math.min(5, setup.tireGrowthPct || 0)) / 100;

  const validRatios = setup.ratios.filter((r) => Number.isFinite(r) && r > 0.35);

  const speedKmhAt = (rpm: number, gearRatio: number) => {
    const overall = gearRatio * diff * drop;
    const baseKmh = (rpm / overall) * (tireCircMm / 1_000_000) * 60;
    // Apply subtle speed-dependent tire growth factor
    const growth = 1 + ((growthScale - 1) * Math.min(1, baseKmh / 240));
    return baseKmh * growth;
  };

  const rpmAtSpeed = (kmh: number, gearRatio: number) => {
    const overall = gearRatio * diff * drop;
    const growth = 1 + ((growthScale - 1) * Math.min(1, kmh / 240));
    return (kmh / growth / ((tireCircMm / 1_000_000) * 60)) * overall;
  };

  // Peak engine HP sweep
  let peakEngineHp = 0;
  let peakEngineHpRpm = Math.round(redline * 0.85);
  for (let rpm = Math.round(redline * 0.3); rpm <= redline; rpm += 100) {
    const tq = interpolateSortedTorqueNm(rpm, redline, peakTqNm, sortedTorquePts);
    const hp = (tq * rpm) / 7120.91; // Exact mechanical HP: Nm * RPM / (60 * 745.699872 / (2*pi))
    if (hp > peakEngineHp) {
      peakEngineHp = hp;
      peakEngineHpRpm = rpm;
    }
  }

  // First compute optimal shift RPMs between adjacent gears by finding tractive force crossover
  const optimalShiftRpms: number[] = [];
  const crossovers: ShiftCrossoverPoint[] = [];

  for (let i = 0; i < validRatios.length; i++) {
    const rCurr = validRatios[i];
    const rNext = validRatios[i + 1];
    if (!rNext) {
      optimalShiftRpms.push(redline);
      continue;
    }

    let foundCrossoverRpm = redline;
    let isAtRedline = true;
    const step = 25;
    const startSweep = Math.round(redline * 0.55);

    for (let rpm = startSweep; rpm <= redline; rpm += step) {
      const nextRpm = rpm * (rNext / rCurr);
      const tqCurr = interpolateSortedTorqueNm(rpm, redline, peakTqNm, sortedTorquePts);
      const tqNext = interpolateSortedTorqueNm(nextRpm, redline, peakTqNm, sortedTorquePts);
      const wheelTqCurr = tqCurr * rCurr;
      const wheelTqNext = tqNext * rNext;
      if (wheelTqNext >= wheelTqCurr) {
        foundCrossoverRpm = rpm;
        isAtRedline = false;
        break;
      }
    }

    const optRpm = Math.max(floorRpm + 200, Math.min(redline, foundCrossoverRpm));
    optimalShiftRpms.push(optRpm);

    const crossSpd = speedKmhAt(optRpm, rCurr);
    const nextRpmAtCross = Math.round(optRpm * (rNext / rCurr));
    const tqAtCross = interpolateSortedTorqueNm(optRpm, redline, peakTqNm, sortedTorquePts);
    const forceAtCross = (tqAtCross * rCurr * diff * drop * efficiency) / loadedRollingRadiusM;

    crossovers.push({
      fromGear: i + 1,
      toGear: i + 2,
      speedKmh: crossSpd,
      fromGearRpm: optRpm,
      toGearRpm: nextRpmAtCross,
      wheelForceN: forceAtCross,
      isAtRedline,
    });
  }

  const mass = Math.max(300, vehicleMassKg || 940);
  const warnings: string[] = [];

  const rows: ComputedGearCurveRow[] = validRatios.map((ratio, i) => {
    const overallRatio = ratio * diff * drop;
    const optimalShiftRpm = optimalShiftRpms[i];
    const isShortShiftOptimal = i < validRatios.length - 1 && optimalShiftRpm < redline - 50;
    const chosenShiftRpm =
      i === validRatios.length - 1
        ? redline
        : setup.useOptimalShiftPoints
        ? optimalShiftRpm
        : manualShift;

    const speedAtShiftKmh = speedKmhAt(chosenShiftRpm, ratio);
    const speedAtRedlineKmh = speedKmhAt(redline, ratio);
    const nextRatio = validRatios[i + 1];
    const rpmAfterUpshift = nextRatio
      ? Math.round(chosenShiftRpm * (nextRatio / ratio))
      : null;
    const rpmDrop = rpmAfterUpshift !== null ? chosenShiftRpm - rpmAfterUpshift : null;
    const rpmDropPct =
      rpmDrop !== null && chosenShiftRpm > 0
        ? (rpmDrop / chosenShiftRpm) * 100
        : null;
    const belowPowerband = rpmAfterUpshift !== null && rpmAfterUpshift < floorRpm;

    if (belowPowerband && rpmAfterUpshift !== null) {
      warnings.push(
        `Gear ${i + 1} -> ${i + 2} shift drops to ${rpmAfterUpshift} RPM (${floorRpm - rpmAfterUpshift} RPM below ${floorRpm} RPM powerband floor).`
      );
    }

    const startRpm = i === 0 ? Math.max(1500, Math.round(redline * 0.25)) : Math.max(1800, Math.round(redline * 0.38));
    const samples: TractiveSamplePoint[] = [];
    const nSamples = 28;
    let peakWheelTorqueNm = 0;
    let peakTractiveForceN = 0;

    for (let s = 0; s <= nSamples; s++) {
      const rpm = startRpm + ((redline - startRpm) * s) / nSamples;
      const engTq = interpolateSortedTorqueNm(rpm, redline, peakTqNm, sortedTorquePts);
      const wheelTq = engTq * overallRatio * efficiency;
      const wheelForce = wheelTq / loadedRollingRadiusM;
      const spd = speedKmhAt(rpm, ratio);
      const wheelHp = ((engTq * rpm) / 7120.91) * efficiency;
      if (wheelTq > peakWheelTorqueNm) peakWheelTorqueNm = wheelTq;
      if (wheelForce > peakTractiveForceN) peakTractiveForceN = wheelForce;
      samples.push({
        speedKmh: spd,
        rpm,
        wheelTorqueNm: wheelTq,
        wheelForceN: wheelForce,
        wheelHp,
      });
    }

    return {
      gear: i + 1,
      ratio,
      overallRatio,
      chosenShiftRpm,
      optimalShiftRpm,
      isShortShiftOptimal,
      speedAtShiftKmh,
      speedAtShiftMph: speedAtShiftKmh * 0.621371,
      speedAtRedlineKmh,
      speedAtRedlineMph: speedAtRedlineKmh * 0.621371,
      rpmAfterUpshift,
      rpmDrop,
      rpmDropPct,
      belowPowerband,
      peakWheelTorqueNm,
      peakTractiveForceN,
      peakTractiveG: peakTractiveForceN / (mass * 9.80665),
      samples,
    };
  });

  const top = rows[rows.length - 1];
  const topRatio = top ? top.ratio : 1.0;
  const rpmPerKmhTop = (topRatio * diff * drop) / ((tireCircMm / 1_000_000) * 60);

  const dropRows = rows.filter((r) => r.rpmDropPct !== null && r.rpmDrop !== null);
  const avgRpmDropPct =
    dropRows.length > 0
      ? dropRows.reduce((s, r) => s + (r.rpmDropPct ?? 0), 0) / dropRows.length
      : 0;
  const maxShiftDropRpm =
    dropRows.length > 0
      ? Math.max(...dropRows.map((r) => r.rpmDrop ?? 0))
      : 0;

  const targetKmh = Math.max(15, cornerTargetSpeedKmh || 70);
  const cornerRecommendations: CornerGearRecommendation[] = rows.map((row) => {
    const rpmAtApex = Math.round(rpmAtSpeed(targetKmh, row.ratio));
    const clampedRpm = Math.max(1000, rpmAtApex);
    const engTq = interpolateSortedTorqueNm(
      Math.min(redline, clampedRpm),
      redline,
      peakTqNm,
      sortedTorquePts
    );
    const wheelForceN =
      (engTq * row.overallRatio * efficiency) / loadedRollingRadiusM;
    const inPowerband = rpmAtApex >= floorRpm && rpmAtApex <= row.chosenShiftRpm;
    return {
      gear: row.gear,
      rpmAtApex,
      inPowerband,
      headroomToShiftRpm: row.chosenShiftRpm - rpmAtApex,
      wheelForceN: rpmAtApex <= redline ? wheelForceN : 0,
    };
  });

  // Aero & Rolling Road-Load Drag + Equilibrium Top Speed
  const cdA = Math.max(0.15, Math.min(2.5, options?.dragCdA ?? 0.68));
  const crr = Math.max(0.005, Math.min(0.05, options?.rollingCoeffCrr ?? 0.015));
  const airDensity = 1.225; // kg/m^3 at sea level ISA
  const rollingDragN = crr * mass * 9.80665;
  const topSpeedKmh = top ? top.speedAtRedlineKmh : 0;

  const roadLoadAt = (kmh: number): RoadLoadSamplePoint => {
    const vMs = Math.max(0, kmh) / 3.6;
    const aeroDragN = 0.5 * airDensity * cdA * vMs * vMs;
    return {
      speedKmh: kmh,
      aeroDragN,
      rollingDragN,
      totalDragN: aeroDragN + rollingDragN,
    };
  };

  const dragCurve: RoadLoadSamplePoint[] = [];
  const curveMaxKmh = Math.max(160, topSpeedKmh * 1.08);
  for (let i = 0; i <= 32; i++) {
    dragCurve.push(roadLoadAt((curveMaxKmh * i) / 32));
  }

  const bestForceAtSpeed = (spd: number) => {
    let bestWheelForceN = 0;
    for (const row of rows) {
      const rpm = rpmAtSpeed(spd, row.ratio);
      if (rpm <= redline) {
        const engTq = interpolateSortedTorqueNm(
          Math.max(1200, rpm),
          redline,
          peakTqNm,
          sortedTorquePts
        );
        const f = (engTq * row.overallRatio * efficiency) / loadedRollingRadiusM;
        if (f > bestWheelForceN) bestWheelForceN = f;
      }
    }
    return bestWheelForceN;
  };

  let aeroLimitedTopSpeedKmh = topSpeedKmh;
  let isGearLimitedVmax = true;
  const maxSearchSpd = Math.max(topSpeedKmh, 340);
  const coarseStep = 8;
  for (let spd = 40; spd <= maxSearchSpd; spd += coarseStep) {
    const { totalDragN } = roadLoadAt(spd);
    if (bestForceAtSpeed(spd) < totalDragN) {
      const refineStart = Math.max(40, spd - coarseStep + 1);
      for (let fine = refineStart; fine <= spd; fine += 1) {
        if (bestForceAtSpeed(fine) < roadLoadAt(fine).totalDragN) {
          aeroLimitedTopSpeedKmh = fine;
          isGearLimitedVmax = fine >= topSpeedKmh - 1;
          break;
        }
      }
      break;
    }
  }
  if (aeroLimitedTopSpeedKmh > topSpeedKmh) {
    aeroLimitedTopSpeedKmh = topSpeedKmh;
    isGearLimitedVmax = true;
  }

  // Multi-corner circuit speed & mid-corner shift proximity table
  const cornerTargets = options?.circuitCorners ?? DEFAULT_CIRCUIT_CORNERS;
  const circuitCornerEvaluations: CircuitCornerEvaluation[] = cornerTargets.map((corner) => {
    const spd = Math.max(15, corner.speedKmh || 60);
    type CandidateGear = { row: ComputedGearCurveRow; rpm: number; wheelForceN: number };
    let bestOnCam: CandidateGear | null = null;
    let bestNonRev: CandidateGear | null = null;
    let lastValid: CandidateGear | null = null;

    for (const row of rows) {
      const rpm = Math.round(rpmAtSpeed(spd, row.ratio));
      if (rpm > redline) continue;
      const engTq = interpolateSortedTorqueNm(
        Math.max(1000, Math.min(redline, rpm)),
        redline,
        peakTqNm,
        sortedTorquePts
      );
      const wheelForceN = (engTq * row.overallRatio * efficiency) / loadedRollingRadiusM;
      const cand: CandidateGear = { row, rpm, wheelForceN };
      lastValid = cand;
      if (rpm <= row.chosenShiftRpm) {
        if (!bestNonRev || rpm > bestNonRev.rpm) bestNonRev = cand;
        if (rpm >= floorRpm && (!bestOnCam || wheelForceN > bestOnCam.wheelForceN)) {
          bestOnCam = cand;
        }
      }
    }

    const chosen: CandidateGear = bestOnCam ??
      bestNonRev ??
      lastValid ?? {
        row: rows[rows.length - 1],
        rpm: Math.round(rpmAtSpeed(spd, rows[rows.length - 1]?.ratio ?? 1)),
        wheelForceN: 0,
      };

    const recRow = chosen.row;
    const rpmAtCorner = chosen.rpm;
    const inPowerband = rpmAtCorner >= floorRpm && rpmAtCorner <= recRow.chosenShiftRpm;
    const headroomToShiftRpm = recRow.chosenShiftRpm - rpmAtCorner;
    const rpmPctOfShift = recRow.chosenShiftRpm > 0 ? (rpmAtCorner / recRow.chosenShiftRpm) * 100 : 100;

    const shiftSpeeds = rows.slice(0, -1).map((r) => r.speedAtShiftKmh);
    const nearestShiftSpeedDeltaKmh =
      shiftSpeeds.length > 0
        ? Math.min(...shiftSpeeds.map((s) => Math.abs(spd - s)))
        : 99;

    const isOverRev = rpmAtCorner > redline;
    const shiftProximityWarning =
      !isOverRev &&
      recRow.gear < rows.length &&
      (nearestShiftSpeedDeltaKmh <= 6 || rpmPctOfShift >= 93);

    const statusLabel = isOverRev
      ? 'Over-Rev Risk'
      : shiftProximityWarning
      ? 'Mid-Corner Shift Risk'
      : inPowerband
      ? 'On-Cam Solid'
      : 'Below Powerband';

    return {
      id: corner.id,
      name: corner.name,
      speedKmh: spd,
      recommendedGear: recRow.gear,
      rpmAtCorner,
      inPowerband,
      rpmPctOfShift,
      headroomToShiftRpm,
      nearestShiftSpeedDeltaKmh,
      shiftProximityWarning,
      statusLabel,
    };
  });

  return {
    tireDiaMm,
    loadedRollingRadiusM,
    tireCircMm,
    peakEngineHp,
    peakWheelHp: peakEngineHp * efficiency,
    peakEngineHpRpm,
    rows,
    crossovers,
    topSpeedKmh,
    topSpeedMph: top ? top.speedAtRedlineMph : 0,
    aeroLimitedTopSpeedKmh,
    aeroLimitedTopSpeedMph: aeroLimitedTopSpeedKmh * 0.621371,
    isGearLimitedVmax,
    dragCurve,
    rpmAt100KmhTopGear: Math.round(100 * rpmPerKmhTop),
    rpmAt70MphTopGear: Math.round(112.654 * rpmPerKmhTop),
    avgRpmDropPct,
    maxShiftDropRpm,
    powerbandWarnings: warnings,
    cornerRecommendations,
    circuitCornerEvaluations,
  };
}
