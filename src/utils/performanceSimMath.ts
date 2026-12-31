// ============================================================================
// FIRST-PRINCIPLES VEHICLE PERFORMANCE SIMULATOR ENGINE
// Time-stepped longitudinal ODE (0-60, 0-100, 1/4-mile, Vmax, 60-0 braking)
// + Coupled 4-wheel lateral load-transfer & load-sensitivity cornering G model
// ============================================================================

import type { CarDriveType, CarProfile } from './carProfileStorage';
import {
  calculateTransmissionSetup,
  createDefaultTransmissionSetup,
  interpolateEngineTorqueNm,
  type TransmissionSetupConfig,
  type TransmissionWorkspaceInput,
} from './transmissionMath';

export const G_ACCEL = 9.80665; // ISO standard gravity (m/s^2)
export const ISA_AIR_DENSITY = 1.225; // kg/m^3 at sea level, 15 degC, 101.325 kPa
export const MPH_TO_MS = 0.44704; // Exact
export const MS_TO_MPH = 1 / MPH_TO_MS;
export const KMH_TO_MS = 1 / 3.6;
export const MS_TO_KMH = 3.6;
export const EIGHTH_MILE_M = 201.168; // 660 ft exact
export const QUARTER_MILE_M = 402.336; // 1320 ft exact
export const ONE_KM_M = 1000;

export type TireCompoundPresetId =
  | 'classic-road'
  | 'uhp-road'
  | 'semi-slick'
  | 'tarmac-slick'
  | 'gravel-rally'
  | 'custom';

export type AeroPresetId =
  | 'escort-mk2-gr4'
  | 'escort-mk1-road'
  | 'rs200-groupb'
  | 'locost-seven'
  | 'gt-winged'
  | 'custom';

export type DiffTypeId = 'lsd' | 'open';

export interface TireCompoundPreset {
  id: Exclude<TireCompoundPresetId, 'custom'>;
  label: string;
  muPeak: number; // Nominal peak tyre friction coefficient at reference corner load Fz0
  loadSensitivity: number; // k_mu: fractional drop in mu per 100% load increase above Fz0
  rollingCrr: number; // Rolling resistance coefficient Crr
  notes: string;
}

export const TIRE_COMPOUND_PRESETS: TireCompoundPreset[] = [
  {
    id: 'classic-road',
    label: 'Period / Classic Road',
    muPeak: 0.92,
    loadSensitivity: 0.1,
    rollingCrr: 0.015,
    notes: 'Historic road radial · 185–205 section',
  },
  {
    id: 'uhp-road',
    label: 'Modern Performance Road (UHP)',
    muPeak: 1.05,
    loadSensitivity: 0.1,
    rollingCrr: 0.014,
    notes: '200–300 TW performance street tyre',
  },
  {
    id: 'semi-slick',
    label: 'Trackday Semi-Slick (R-Compound)',
    muPeak: 1.22,
    loadSensitivity: 0.12,
    rollingCrr: 0.016,
    notes: 'MSA List 1B/1C (A048 / AR-1 / R888R)',
  },
  {
    id: 'tarmac-slick',
    label: 'Tarmac Rally / Circuit Slick',
    muPeak: 1.42,
    loadSensitivity: 0.13,
    rollingCrr: 0.018,
    notes: 'Warm competition slick (soft/medium compound)',
  },
  {
    id: 'gravel-rally',
    label: 'Gravel / Loose Forest Stage',
    muPeak: 0.72,
    loadSensitivity: 0.06,
    rollingCrr: 0.032,
    notes: 'Compacted gravel stage with rally knobblies',
  },
];

export interface AeroPreset {
  id: Exclude<AeroPresetId, 'custom'>;
  label: string;
  dragCdA: number; // Cd * Frontal Area (m^2)
  downforceClA: number; // Cl * Frontal Area (m^2); positive = downforce, negative = lift
  aeroFrontPct: number; // % of total aero vertical force acting on front axle
  notes: string;
}

export const AERO_PRESETS: AeroPreset[] = [
  {
    id: 'escort-mk2-gr4',
    label: 'Escort Mk2 Gr.4 (Bib + Ducktail)',
    dragCdA: 0.72,
    downforceClA: 0.08,
    aeroFrontPct: 40,
    notes: 'Box arches + front chin spoiler + boot lip',
  },
  {
    id: 'escort-mk1-road',
    label: 'Escort Mk1 Road / Historic',
    dragCdA: 0.76,
    downforceClA: -0.06,
    aeroFrontPct: 45,
    notes: 'Clean classic shell (mild high-speed aerodynamic lift)',
  },
  {
    id: 'rs200-groupb',
    label: 'Group B Mid-Engine Aero',
    dragCdA: 0.64,
    downforceClA: 0.38,
    aeroFrontPct: 42,
    notes: 'Low nose + roof ducts + rear deck wing',
  },
  {
    id: 'locost-seven',
    label: 'Locost / Seven Open-Wheel',
    dragCdA: 0.82,
    downforceClA: 0.0,
    aeroFrontPct: 50,
    notes: 'Exposed front wheels & upright screen',
  },
  {
    id: 'gt-winged',
    label: 'Track GT (Splitter + Rear Wing)',
    dragCdA: 0.74,
    downforceClA: 0.75,
    aeroFrontPct: 38,
    notes: 'Front splitter + adjustable rear airfoil',
  },
];

export interface PerformanceSimInput {
  // Vehicle Mass & Geometry
  vehicleMassKg: number;
  driverAndFuelMassKg: number; // Added to dry/kerb mass when computing running mass
  staticFrontPct: number; // % static weight on front axle (e.g. 53)
  wheelbaseMm: number;
  frontTrackMm: number;
  rearTrackMm: number;
  cgHeightMm: number;
  driveType: CarDriveType;
  diffType: DiffTypeId;
  frontRollStiffnessPct: number; // TLLTD: % of total lateral load transfer carried by front axle (e.g. 55)
  frontBrakeBiasPct: number; // % brake force bias on front axle (e.g. 68)

  // Tyre & Road
  tireCompoundId: TireCompoundPresetId;
  tireMuPeak: number;
  tireLoadSensitivity: number; // k_mu (0..0.30)
  rollingCoeffCrr: number;

  // Aerodynamics & Atmosphere
  aeroPresetId: AeroPresetId;
  dragCdA: number; // m^2
  downforceClA: number; // m^2 (+ downforce, - lift)
  aeroFrontPct: number; // % front aero balance
  airDensityKgM3: number; // kg/m^3 (1.225 ISA sea level)

  // Launch, Shifting & Rotational Inertia
  launchRpm: number; // Clutch slip target RPM off the line
  shiftTimeSec: number; // Torque interruption per upshift (s)
  wheelInertiaFactorPct: number; // Equivalent mass % for 4 wheels/tyres/discs (e.g. 3.5%)
  engineInertiaKgM2: number; // Flywheel + crank + clutch rotational inertia I_e (kg*m^2)

  // Embedded Drivetrain & Engine Curve (synced from Transmission & Car Profile)
  drivetrain: TransmissionSetupConfig;

  // Optional Side-by-Side Setup Comparison (Setup A vs. Setup B)
  setupALabel?: string;
  setupBLabel?: string;
  compareEnabled?: boolean;
  compareSetup?: PerformanceSimScenario;
}

export type PerformanceSimScenario = Omit<
  PerformanceSimInput,
  'setupALabel' | 'setupBLabel' | 'compareEnabled' | 'compareSetup'
>;

export function extractBaseScenario(input: PerformanceSimInput): PerformanceSimScenario {
  const {
    setupALabel: _a,
    setupBLabel: _b,
    compareEnabled: _c,
    compareSetup: _s,
    ...base
  } = input;
  return {
    ...base,
    drivetrain: {
      ...base.drivetrain,
      ratios: [...base.drivetrain.ratios],
      customTorquePoints: base.drivetrain.customTorquePoints.map((p) => ({ ...p })),
    },
  };
}

export interface PerformanceAccelPoint {
  timeSec: number;
  speedKmh: number;
  speedMph: number;
  distanceM: number;
  accelG: number;
  rpm: number;
  gear: number;
  isShifting: boolean;
  isTractionLimited: boolean;
  tractiveForceN: number;
  dragForceN: number;
}

export interface PerformanceGearSplit {
  gear: number;
  ratio: number;
  overallRatio: number;
  effectiveMassKg: number;
  startTimeSec: number;
  endTimeSec: number;
  durationSec: number;
  startSpeedMph: number;
  endSpeedMph: number;
  startSpeedKmh: number;
  endSpeedKmh: number;
  peakAccelG: number;
  wasTractionLimited: boolean;
}

export interface CornerRadiusResult {
  label: string;
  radiusM: number;
  maxLatG: number;
  maxSpeedKmh: number;
  maxSpeedMph: number;
  aeroDownforceN: number;
  limitingAxle: 'front' | 'rear' | 'neutral';
}

export interface CorneringSpeedPoint {
  speedKmh: number;
  speedMph: number;
  maxLatG: number;
  aeroDownforceKg: number;
  limitingAxle: 'front' | 'rear' | 'neutral';
}

export interface PerformanceSimResult {
  // Core Mass & Power Summary
  runningMassKg: number;
  peakEngineHp: number;
  peakWheelHp: number;
  peakEngineHpRpm: number;
  powerToWeightHpPerTonne: number;
  wheelHpPerTonne: number;
  loadedRollingRadiusM: number;

  // Acceleration Benchmarks (null if vehicle cannot reach speed within 60 s)
  zeroTo30MphSec: number | null;
  zeroTo60MphSec: number | null;
  zeroTo100KmhSec: number | null;
  zeroTo100MphSec: number | null;
  zeroTo120MphSec: number | null;
  sixtyTo100MphSec: number | null;
  eighthMileTimeSec: number | null;
  eighthMileTrapMph: number | null;
  eighthMileTrapKmh: number | null;
  quarterMileTimeSec: number | null;
  quarterMileTrapMph: number | null;
  quarterMileTrapKmh: number | null;
  oneKmTimeSec: number | null;
  oneKmTrapMph: number | null;
  oneKmTrapKmh: number | null;

  // Launch & Traction Diagnostics
  peakLaunchG: number;
  tractionHookSpeedMph: number;
  tractionHookSpeedKmh: number;
  launchTractionLimited: boolean;
  gearsUsedTo60Mph: number;
  gearsUsedTo100Mph: number;

  // Top Speed Analysis
  topSpeedMph: number;
  topSpeedKmh: number;
  gearLimitedTopSpeedMph: number;
  gearLimitedTopSpeedKmh: number;
  aeroLimitedTopSpeedMph: number;
  aeroLimitedTopSpeedKmh: number;
  topSpeedLimiter: 'gear-redline' | 'aero-power';
  topSpeedGear: number;
  topSpeedRpm: number;
  aeroDragAtVmaxN: number;
  rollingDragAtVmaxN: number;
  aeroDownforceAt100MphKg: number;

  // Braking Analysis (60-0 mph & 100-0 km/h)
  braking60To0M: number;
  braking60To0Ft: number;
  braking60To0Sec: number;
  braking100KmhTo0M: number;
  peakBrakingG: number;
  brakingLimitingAxle: 'front' | 'rear' | 'balanced';

  // Lateral Cornering G Analysis
  mechCorneringG: number; // Steady-state at 50 km/h (minimal aero)
  aeroCorneringGAt100Mph: number; // Steady-state at 100 mph (160.9 km/h)
  peakCorneringG: number;
  peakCorneringSpeedMph: number;
  corneringBalanceAt50Kmh: 'understeer' | 'oversteer' | 'neutral';
  corneringBalanceAt100Mph: 'understeer' | 'oversteer' | 'neutral';
  staticStabilityFactorG: number; // Rigid rollover threshold t_avg / (2 * h_CG)
  frontWheelLiftG: number;
  rearWheelLiftG: number;
  cornerRadiusTable: CornerRadiusResult[];
  corneringSpeedCurve: CorneringSpeedPoint[];

  // Per-Gear Breakdown & Plot Series
  gearSplits: PerformanceGearSplit[];
  accelTrace: PerformanceAccelPoint[];
  notes: string[];
}

export function createDefaultPerformanceSimInput(): PerformanceSimInput {
  const drivetrain = createDefaultTransmissionSetup('Active Setup');
  return {
    vehicleMassKg: 940,
    driverAndFuelMassKg: 90, // 75 kg driver + ~15 kg fuel
    staticFrontPct: 53,
    wheelbaseMm: 2408,
    frontTrackMm: 1410,
    rearTrackMm: 1390,
    cgHeightMm: 455,
    driveType: 'rwd',
    diffType: 'lsd',
    frontRollStiffnessPct: 56,
    frontBrakeBiasPct: 68,

    tireCompoundId: 'semi-slick',
    tireMuPeak: 1.22,
    tireLoadSensitivity: 0.12,
    rollingCoeffCrr: 0.016,

    aeroPresetId: 'escort-mk2-gr4',
    dragCdA: 0.72,
    downforceClA: 0.08,
    aeroFrontPct: 40,
    airDensityKgM3: ISA_AIR_DENSITY,

    launchRpm: 4200,
    shiftTimeSec: 0.22,
    wheelInertiaFactorPct: 3.5,
    engineInertiaKgM2: 0.18,

    drivetrain,
  };
}

export function syncPerformanceInputFromCarAndTransmission(
  current: PerformanceSimInput,
  car: CarProfile,
  txInput?: TransmissionWorkspaceInput,
  extra?: {
    frontRollStiffnessPct?: number;
    frontBrakeBiasPct?: number;
  }
): PerformanceSimInput {
  const txSetup = txInput
    ? txInput.setupA
    : {
        ...current.drivetrain,
        finalDrive: car.finalDrive || current.drivetrain.finalDrive,
        redlineRpm: car.redlineRpm || current.drivetrain.redlineRpm,
        shiftRpm: Math.max(
          3000,
          Math.min(car.redlineRpm || current.drivetrain.redlineRpm, Math.round((car.redlineRpm || current.drivetrain.redlineRpm) * 0.96))
        ),
        peakTorqueNm: car.engineTorqueNm || current.drivetrain.peakTorqueNm,
        tireWidthMm: car.tireWidthMm || current.drivetrain.tireWidthMm,
        tireAspectPct: car.tireAspectPct || current.drivetrain.tireAspectPct,
        rimDiaIn: car.wheelRimDiaIn || current.drivetrain.rimDiaIn,
      };
  const resolvedRoll =
    extra?.frontRollStiffnessPct !== undefined
      ? Math.max(25, Math.min(80, Number(extra.frontRollStiffnessPct.toFixed(1))))
      : current.frontRollStiffnessPct;
  const resolvedBrakeBias =
    extra?.frontBrakeBiasPct !== undefined
      ? Math.max(45, Math.min(85, Number(extra.frontBrakeBiasPct.toFixed(1))))
      : Math.max(45, Math.min(85, car.frontBrakeBiasPct || 68));

  return {
    ...current,
    vehicleMassKg: Math.max(300, car.vehicleMassKg || txInput?.vehicleMassKg || 940),
    staticFrontPct: Math.max(25, Math.min(75, car.staticFrontPct || 53)),
    wheelbaseMm: Math.max(1500, car.wheelbaseMm || 2408),
    frontTrackMm: Math.max(1000, car.frontTrackMm || 1410),
    rearTrackMm: Math.max(1000, car.rearTrackMm || 1390),
    cgHeightMm: Math.max(200, car.cgHeightMm || 455),
    driveType: car.driveType || 'rwd',
    frontRollStiffnessPct: resolvedRoll,
    frontBrakeBiasPct: resolvedBrakeBias,
    dragCdA: txInput?.dragCdA ?? current.dragCdA,
    rollingCoeffCrr: txInput?.rollingCoeffCrr ?? current.rollingCoeffCrr,
    launchRpm: Math.max(
      2000,
      Math.min(txSetup.redlineRpm - 600, Math.round(txSetup.redlineRpm * 0.55))
    ),
    drivetrain: {
      ...txSetup,
      ratios: [...txSetup.ratios],
      customTorquePoints: txSetup.customTorquePoints.map((p) => ({ ...p })),
    },
  };
}

/**
 * Milliken & Milliken linear load-sensitivity friction law:
 *   mu(Fz) = mu0 * clamp(1 - k_mu * (Fz - Fz0) / Fz0, 0.50, 1.15)
 */
export function evaluateTireFriction(
  wheelLoadN: number,
  refCornerLoadN: number,
  muPeak: number,
  loadSensitivity: number
): number {
  if (wheelLoadN <= 0 || refCornerLoadN <= 0) return 0;
  const relDelta = (wheelLoadN - refCornerLoadN) / refCornerLoadN;
  const scale = Math.max(0.5, Math.min(1.15, 1 - loadSensitivity * relDelta));
  return muPeak * scale;
}

/**
 * Solves exact steady-state balanced cornering G at a given speed vMs (m/s),
 * accounting for 4-wheel lateral weight transfer, front/rear roll stiffness split,
 * tyre load sensitivity, aero downforce/lift, and yaw-moment equilibrium.
 */
export function solveSteadyStateCorneringG(
  speedMs: number,
  params: {
    massKg: number;
    staticFrontFrac: number;
    frontTrackM: number;
    rearTrackM: number;
    cgHeightM: number;
    frontRollFrac: number;
    muPeak: number;
    loadSensitivity: number;
    downforceClA: number;
    aeroFrontFrac: number;
    airDensity: number;
  }
): {
  maxLatG: number;
  limitingAxle: 'front' | 'rear' | 'neutral';
  aeroDownforceN: number;
} {
  const {
    massKg,
    staticFrontFrac,
    frontTrackM,
    rearTrackM,
    cgHeightM,
    frontRollFrac,
    muPeak,
    loadSensitivity,
    downforceClA,
    aeroFrontFrac,
    airDensity,
  } = params;

  const weightN = massKg * G_ACCEL;
  const refCornerLoadN = weightN / 4;
  const staticRearFrac = 1 - staticFrontFrac;
  const aeroDownforceN = 0.5 * airDensity * downforceClA * speedMs * speedMs;
  const wf = Math.max(0, weightN * staticFrontFrac + aeroDownforceN * aeroFrontFrac);
  const wr = Math.max(0, weightN * staticRearFrac + aeroDownforceN * (1 - aeroFrontFrac));

  if (wf <= 1 || wr <= 1) {
    return { maxLatG: 0, limitingAxle: 'neutral', aeroDownforceN };
  }

  const evalAxleCapacities = (latG: number) => {
    const ay = latG * G_ACCEL;
    const dFzf = (massKg * ay * cgHeightM * frontRollFrac) / frontTrackM;
    const dFzr = (massKg * ay * cgHeightM * (1 - frontRollFrac)) / rearTrackM;

    const fzFL = Math.max(0, wf * 0.5 - dFzf);
    const fzFR = wf - fzFL;
    const fzRL = Math.max(0, wr * 0.5 - dFzr);
    const fzRR = wr - fzRL;

    const fyFront =
      fzFL * evaluateTireFriction(fzFL, refCornerLoadN, muPeak, loadSensitivity) +
      fzFR * evaluateTireFriction(fzFR, refCornerLoadN, muPeak, loadSensitivity);
    const fyRear =
      fzRL * evaluateTireFriction(fzRL, refCornerLoadN, muPeak, loadSensitivity) +
      fzRR * evaluateTireFriction(fzRR, refCornerLoadN, muPeak, loadSensitivity);

    // Yaw moment equilibrium (a/L = staticRearFrac, b/L = staticFrontFrac => FyF/staticFrontFrac = FyR/staticRearFrac)
    const maxTotalFromFront = fyFront / staticFrontFrac;
    const maxTotalFromRear = fyRear / staticRearFrac;
    return {
      maxLatGFromFront: maxTotalFromFront / weightN,
      maxLatGFromRear: maxTotalFromRear / weightN,
    };
  };

  // Bisection on f(g) = min(g_front(g), g_rear(g)) - g = 0
  let lo = 0;
  let hi = 4.5;
  for (let iter = 0; iter < 30; iter++) {
    const mid = 0.5 * (lo + hi);
    const caps = evalAxleCapacities(mid);
    const availG = Math.min(caps.maxLatGFromFront, caps.maxLatGFromRear);
    if (availG >= mid) {
      lo = mid;
    } else {
      hi = mid;
    }
  }

  const finalG = lo;
  const finalCaps = evalAxleCapacities(finalG);
  const diff = finalCaps.maxLatGFromFront - finalCaps.maxLatGFromRear;
  const limitingAxle: 'front' | 'rear' | 'neutral' =
    Math.abs(diff) <= 0.015 ? 'neutral' : diff < 0 ? 'front' : 'rear';

  return { maxLatG: finalG, limitingAxle, aeroDownforceN };
}

/**
 * Computes exact traction-limited longitudinal drive force F_trac (N)
 * with coupled dynamic longitudinal weight transfer and load-sensitive tyre friction.
 */
function solveTractionLimitedForceN(params: {
  massKg: number;
  effectiveMassKg: number;
  staticFrontFrac: number;
  wheelbaseM: number;
  cgHeightM: number;
  driveType: CarDriveType;
  diffFactor: number;
  muPeak: number;
  loadSensitivity: number;
  aeroDownforceN: number;
  aeroFrontFrac: number;
  resistiveForceN: number; // F_drag + F_roll
}): number {
  const {
    massKg,
    effectiveMassKg,
    staticFrontFrac,
    wheelbaseM,
    cgHeightM,
    driveType,
    diffFactor,
    muPeak,
    loadSensitivity,
    aeroDownforceN,
    aeroFrontFrac,
    resistiveForceN,
  } = params;

  const weightN = massKg * G_ACCEL;
  const refCornerLoadN = weightN / 4;
  const wf0 = weightN * staticFrontFrac + aeroDownforceN * aeroFrontFrac;
  const wr0 = weightN * (1 - staticFrontFrac) + aeroDownforceN * (1 - aeroFrontFrac);

  // Fixed-point iteration (8 passes converges to < 1e-5 N even with load sensitivity!)
  let fTrac = weightN * muPeak * diffFactor * (driveType === 'awd' ? 1 : 0.6);
  for (let i = 0; i < 8; i++) {
    const ax = Math.max(0, (fTrac - resistiveForceN) / effectiveMassKg);
    const dFzLong = (massKg * ax * cgHeightM) / wheelbaseM;
    const wf = Math.max(0, wf0 - dFzLong);
    const wr = Math.max(0, wr0 + dFzLong);

    if (driveType === 'rwd') {
      const wWheel = wr * 0.5;
      const mu = evaluateTireFriction(wWheel, refCornerLoadN, muPeak, loadSensitivity);
      fTrac = wr * mu * diffFactor;
    } else if (driveType === 'fwd') {
      const wWheel = wf * 0.5;
      const mu = evaluateTireFriction(wWheel, refCornerLoadN, muPeak, loadSensitivity);
      fTrac = wf * mu * diffFactor;
    } else {
      const wfWheel = wf * 0.5;
      const wrWheel = wr * 0.5;
      const muF = evaluateTireFriction(wfWheel, refCornerLoadN, muPeak, loadSensitivity);
      const muR = evaluateTireFriction(wrWheel, refCornerLoadN, muPeak, loadSensitivity);
      fTrac = (wf * muF + wr * muR) * diffFactor;
    }
  }
  return Math.max(0, fTrac);
}

/**
 * Main physics simulator entry point.
 */
export function simulateVehiclePerformance(
  input: PerformanceSimInput
): PerformanceSimResult {
  const runningMassKg = Math.max(
    320,
    (input.vehicleMassKg || 940) + Math.max(0, input.driverAndFuelMassKg || 0)
  );
  const staticFrontFrac = Math.max(0.25, Math.min(0.75, (input.staticFrontPct || 53) / 100));
  const wheelbaseM = Math.max(1.4, (input.wheelbaseMm || 2408) / 1000);
  const frontTrackM = Math.max(0.95, (input.frontTrackMm || 1410) / 1000);
  const rearTrackM = Math.max(0.95, (input.rearTrackMm || 1390) / 1000);
  const cgHeightM = Math.max(0.18, (input.cgHeightMm || 455) / 1000);
  const frontRollFrac = Math.max(
    0.2,
    Math.min(0.85, (input.frontRollStiffnessPct || 56) / 100)
  );
  const frontBrakeFrac = Math.max(
    0.45,
    Math.min(0.85, (input.frontBrakeBiasPct || 68) / 100)
  );
  const muPeak = Math.max(0.35, Math.min(2.4, input.tireMuPeak || 1.05));
  const loadSensitivity = Math.max(0, Math.min(0.3, input.tireLoadSensitivity ?? 0.1));
  const crr = Math.max(0.005, Math.min(0.06, input.rollingCoeffCrr || 0.015));
  const cdA = Math.max(0.15, Math.min(2.5, input.dragCdA || 0.72));
  const clA = Math.max(-0.5, Math.min(3.5, input.downforceClA ?? 0));
  const aeroFrontFrac = Math.max(0.1, Math.min(0.9, (input.aeroFrontPct || 40) / 100));
  const airDensity = Math.max(0.8, Math.min(1.5, input.airDensityKgM3 || ISA_AIR_DENSITY));
  const shiftTimeSec = Math.max(0.02, Math.min(1.0, input.shiftTimeSec ?? 0.22));
  const wheelInertiaFrac = Math.max(0, Math.min(0.15, (input.wheelInertiaFactorPct ?? 3.5) / 100));
  const engineInertiaKgM2 = Math.max(0.02, Math.min(1.0, input.engineInertiaKgM2 ?? 0.18));
  const diffFactor = input.diffType === 'open' ? 0.9 : 1.0;

  const txResult = calculateTransmissionSetup(input.drivetrain, runningMassKg, 70, {
    dragCdA: cdA,
    rollingCoeffCrr: crr,
  });

  const rw = txResult.loadedRollingRadiusM;
  const eff = Math.max(
    0.65,
    Math.min(0.97, 1 - (input.drivetrain.drivetrainLossPct || 12) / 100)
  );
  const redlineRpm = Math.max(3000, input.drivetrain.redlineRpm || 7800);
  const launchRpm = Math.max(1800, Math.min(redlineRpm - 300, input.launchRpm || 4200));
  const growthScale =
    1 + Math.max(0, Math.min(5, input.drivetrain.tireGrowthPct || 0)) / 100;

  const gearRows = txResult.rows;
  const numGears = gearRows.length;

  const effectiveMassForGear = (gearIdx: number): number => {
    const overall = gearRows[gearIdx]?.overallRatio ?? 4.0;
    return (
      runningMassKg * (1 + wheelInertiaFrac) +
      (engineInertiaKgM2 * overall * overall * eff) / (rw * rw)
    );
  };

  const speedMsToRpm = (vMs: number, overallRatio: number): number => {
    const kmh = vMs * MS_TO_KMH;
    const growth = 1 + (growthScale - 1) * Math.min(1, kmh / 240);
    const omegaWheel = vMs / (rw * growth);
    return (omegaWheel * overallRatio * 60) / (2 * Math.PI);
  };

  const rpmToSpeedMs = (rpm: number, overallRatio: number): number => {
    const baseMs = ((rpm / overallRatio) * (2 * Math.PI) * rw) / 60;
    const baseKmh = baseMs * MS_TO_KMH;
    const growth = 1 + (growthScale - 1) * Math.min(1, baseKmh / 240);
    return baseMs * growth;
  };

  // Helper evaluating instantaneous net longitudinal acceleration (m/s^2) in a given gear
  const evalLongitudinalStep = (
    vMs: number,
    gearIdx: number,
    isShifting: boolean
  ): {
    accelMs2: number;
    rpm: number;
    tractiveN: number;
    dragN: number;
    isTractionLimited: boolean;
  } => {
    const row = gearRows[gearIdx];
    const aeroDragN = 0.5 * airDensity * cdA * vMs * vMs;
    const aeroDownforceN = 0.5 * airDensity * clA * vMs * vMs;
    const rollingN = crr * Math.max(0, runningMassKg * G_ACCEL + aeroDownforceN);
    const resistiveN = aeroDragN + rollingN;

    if (isShifting || !row) {
      const rpm = row ? Math.max(1000, speedMsToRpm(vMs, row.overallRatio)) : 1000;
      const mCoast = runningMassKg * (1 + wheelInertiaFrac);
      return {
        accelMs2: -resistiveN / mCoast,
        rpm,
        tractiveN: 0,
        dragN: resistiveN,
        isTractionLimited: false,
      };
    }

    const mEff = effectiveMassForGear(gearIdx);
    const roadRpm = speedMsToRpm(vMs, row.overallRatio);
    // In 1st gear below launchRpm, clutch slips to hold engine at launchRpm
    const engineRpm = gearIdx === 0 ? Math.max(launchRpm, roadRpm) : Math.max(1200, roadRpm);

    if (roadRpm >= redlineRpm) {
      return {
        accelMs2: Math.min(0, -resistiveN / mEff),
        rpm: redlineRpm,
        tractiveN: 0,
        dragN: resistiveN,
        isTractionLimited: false,
      };
    }

    const engTqNm = interpolateEngineTorqueNm(engineRpm, input.drivetrain);
    const wheelForceRawN = (engTqNm * row.overallRatio * eff) / rw;

    const tracLimitN = solveTractionLimitedForceN({
      massKg: runningMassKg,
      effectiveMassKg: mEff,
      staticFrontFrac,
      wheelbaseM,
      cgHeightM,
      driveType: input.driveType,
      diffFactor,
      muPeak,
      loadSensitivity,
      aeroDownforceN,
      aeroFrontFrac,
      resistiveForceN: resistiveN,
    });

    const isTractionLimited = wheelForceRawN > tracLimitN;
    const actualDriveN = Math.min(wheelForceRawN, tracLimitN);
    const accelMs2 = (actualDriveN - resistiveN) / mEff;

    return {
      accelMs2,
      rpm: engineRpm,
      tractiveN: actualDriveN,
      dragN: resistiveN,
      isTractionLimited,
    };
  };

  // -------------------------------------------------------------------------
  // Time-stepped RK2 Longitudinal Acceleration Simulation (dt = 0.01 s, up to 60 s)
  // -------------------------------------------------------------------------
  const dt = 0.01;
  const maxTimeSec = 60;
  let t = 0;
  let v = 0;
  let dist = 0;
  let gearIdx = 0;
  let shiftRemaining = 0;

  let zeroTo30MphSec: number | null = null;
  let zeroTo60MphSec: number | null = null;
  let zeroTo100KmhSec: number | null = null;
  let zeroTo100MphSec: number | null = null;
  let zeroTo120MphSec: number | null = null;
  let eighthMileTimeSec: number | null = null;
  let eighthMileTrapMs: number | null = null;
  let quarterMileTimeSec: number | null = null;
  let quarterMileTrapMs: number | null = null;
  let oneKmTimeSec: number | null = null;
  let oneKmTrapMs: number | null = null;

  let peakLaunchG = 0;
  let launchTractionLimited = false;
  let tractionHookSpeedMs = 0;
  let gearsUsedTo60Mph = 1;
  let gearsUsedTo100Mph = 1;

  const gearSplits: PerformanceGearSplit[] = [];
  let activeSplit: PerformanceGearSplit | null =
    numGears > 0
      ? {
          gear: 1,
          ratio: gearRows[0].ratio,
          overallRatio: gearRows[0].overallRatio,
          effectiveMassKg: effectiveMassForGear(0),
          startTimeSec: 0,
          endTimeSec: 0,
          durationSec: 0,
          startSpeedMph: 0,
          endSpeedMph: 0,
          startSpeedKmh: 0,
          endSpeedKmh: 0,
          peakAccelG: 0,
          wasTractionLimited: false,
        }
      : null;

  const accelTrace: PerformanceAccelPoint[] = [];
  let nextSampleTime = 0;
  let stallSeconds = 0;

  const interpolateCrossing = (
    prevVal: number,
    nextVal: number,
    target: number,
    prevT: number,
    nextT: number
  ): number => {
    const span = nextVal - prevVal;
    if (span <= 1e-9) return nextT;
    const frac = Math.max(0, Math.min(1, (target - prevVal) / span));
    return prevT + frac * (nextT - prevT);
  };

  while (t <= maxTimeSec && numGears > 0) {
    const isShifting = shiftRemaining > 1e-6;
    const k1 = evalLongitudinalStep(v, gearIdx, isShifting);

    if (t === 0 || t >= nextSampleTime - 1e-6) {
      accelTrace.push({
        timeSec: Number(t.toFixed(2)),
        speedKmh: v * MS_TO_KMH,
        speedMph: v * MS_TO_MPH,
        distanceM: dist,
        accelG: k1.accelMs2 / G_ACCEL,
        rpm: Math.round(k1.rpm),
        gear: gearIdx + 1,
        isShifting,
        isTractionLimited: k1.isTractionLimited,
        tractiveForceN: k1.tractiveN,
        dragForceN: k1.dragN,
      });
      nextSampleTime += t < 15 ? 0.1 : 0.25;
    }

    // Track launch & per-gear peak metrics
    const curG = k1.accelMs2 / G_ACCEL;
    if (curG > peakLaunchG) peakLaunchG = curG;
    if (k1.isTractionLimited) {
      if (gearIdx === 0) launchTractionLimited = true;
      if (v > tractionHookSpeedMs) tractionHookSpeedMs = v;
    }
    if (activeSplit && !isShifting) {
      if (curG > activeSplit.peakAccelG) activeSplit.peakAccelG = curG;
      if (k1.isTractionLimited) activeSplit.wasTractionLimited = true;
    }

    // RK2 Midpoint step
    const vMid = Math.max(0, v + k1.accelMs2 * dt * 0.5);
    const k2 = evalLongitudinalStep(vMid, gearIdx, isShifting);
    const prevT = t;
    const prevV = v;
    const prevDist = dist;

    v = Math.max(0, v + k2.accelMs2 * dt);
    dist += 0.5 * (prevV + v) * dt;
    t += dt;

    // Speed milestone crossings (exact linear interpolation across dt = 0.01 s)
    const target30Ms = 30 * MPH_TO_MS;
    const target60Ms = 60 * MPH_TO_MS;
    const target100KmhMs = 100 * KMH_TO_MS;
    const target100MphMs = 100 * MPH_TO_MS;
    const target120MphMs = 120 * MPH_TO_MS;

    if (zeroTo30MphSec === null && v >= target30Ms) {
      zeroTo30MphSec = interpolateCrossing(prevV, v, target30Ms, prevT, t);
    }
    if (zeroTo60MphSec === null && v >= target60Ms) {
      zeroTo60MphSec = interpolateCrossing(prevV, v, target60Ms, prevT, t);
      gearsUsedTo60Mph = gearIdx + 1;
    }
    if (zeroTo100KmhSec === null && v >= target100KmhMs) {
      zeroTo100KmhSec = interpolateCrossing(prevV, v, target100KmhMs, prevT, t);
    }
    if (zeroTo100MphSec === null && v >= target100MphMs) {
      zeroTo100MphSec = interpolateCrossing(prevV, v, target100MphMs, prevT, t);
      gearsUsedTo100Mph = gearIdx + 1;
    }
    if (zeroTo120MphSec === null && v >= target120MphMs) {
      zeroTo120MphSec = interpolateCrossing(prevV, v, target120MphMs, prevT, t);
    }

    // Distance milestone crossings (1/8 mile, 1/4 mile, 1 km)
    if (eighthMileTimeSec === null && dist >= EIGHTH_MILE_M) {
      const tCross = interpolateCrossing(prevDist, dist, EIGHTH_MILE_M, prevT, t);
      const frac = (tCross - prevT) / dt;
      eighthMileTimeSec = tCross;
      eighthMileTrapMs = prevV + frac * (v - prevV);
    }
    if (quarterMileTimeSec === null && dist >= QUARTER_MILE_M) {
      const tCross = interpolateCrossing(prevDist, dist, QUARTER_MILE_M, prevT, t);
      const frac = (tCross - prevT) / dt;
      quarterMileTimeSec = tCross;
      quarterMileTrapMs = prevV + frac * (v - prevV);
    }
    if (oneKmTimeSec === null && dist >= ONE_KM_M) {
      const tCross = interpolateCrossing(prevDist, dist, ONE_KM_M, prevT, t);
      const frac = (tCross - prevT) / dt;
      oneKmTimeSec = tCross;
      oneKmTrapMs = prevV + frac * (v - prevV);
    }

    // Manage gear shifting
    if (isShifting) {
      shiftRemaining = Math.max(0, shiftRemaining - dt);
      if (shiftRemaining <= 1e-6 && activeSplit === null && gearIdx < numGears) {
        activeSplit = {
          gear: gearIdx + 1,
          ratio: gearRows[gearIdx].ratio,
          overallRatio: gearRows[gearIdx].overallRatio,
          effectiveMassKg: effectiveMassForGear(gearIdx),
          startTimeSec: t,
          endTimeSec: t,
          durationSec: 0,
          startSpeedMph: v * MS_TO_MPH,
          endSpeedMph: v * MS_TO_MPH,
          startSpeedKmh: v * MS_TO_KMH,
          endSpeedKmh: v * MS_TO_KMH,
          peakAccelG: 0,
          wasTractionLimited: false,
        };
      }
    } else if (gearIdx < numGears - 1) {
      const shiftRpmTarget = gearRows[gearIdx].chosenShiftRpm;
      const roadRpm = speedMsToRpm(v, gearRows[gearIdx].overallRatio);
      if (roadRpm >= shiftRpmTarget) {
        if (activeSplit) {
          activeSplit.endTimeSec = t;
          activeSplit.durationSec = Math.max(0, t - activeSplit.startTimeSec);
          activeSplit.endSpeedMph = v * MS_TO_MPH;
          activeSplit.endSpeedKmh = v * MS_TO_KMH;
          gearSplits.push(activeSplit);
          activeSplit = null;
        }
        gearIdx += 1;
        shiftRemaining = shiftTimeSec;
      }
    }

    // Stop early once top speed equilibrium is reached and 1 km is complete (or stalled for 3 s)
    if (!isShifting && k2.accelMs2 <= 0.015 && t > 5) {
      stallSeconds += dt;
      if (stallSeconds >= 2.5 && (oneKmTimeSec !== null || t >= 30)) {
        break;
      }
    } else {
      stallSeconds = 0;
    }
  }

  // Finalize last gear split
  if (activeSplit) {
    activeSplit.endTimeSec = t;
    activeSplit.durationSec = Math.max(0, t - activeSplit.startTimeSec);
    activeSplit.endSpeedMph = v * MS_TO_MPH;
    activeSplit.endSpeedKmh = v * MS_TO_KMH;
    gearSplits.push(activeSplit);
  }

  // -------------------------------------------------------------------------
  // Exact Analytical Equilibrium Top Speed Sweep (including aero downforce Crr!)
  // -------------------------------------------------------------------------
  const topRow = gearRows[numGears - 1];
  const gearLimitedTopSpeedMs = topRow ? rpmToSpeedMs(redlineRpm, topRow.overallRatio) : 0;

  const bestWheelForceAtMs = (spdMs: number): { forceN: number; gear: number; rpm: number } => {
    let best = { forceN: 0, gear: numGears, rpm: 0 };
    for (let i = 0; i < numGears; i++) {
      const row = gearRows[i];
      const rpm = speedMsToRpm(spdMs, row.overallRatio);
      if (rpm <= redlineRpm) {
        const tq = interpolateEngineTorqueNm(Math.max(1200, rpm), input.drivetrain);
        const f = (tq * row.overallRatio * eff) / rw;
        if (f > best.forceN) {
          best = { forceN: f, gear: i + 1, rpm };
        }
      }
    }
    return best;
  };

  const totalResistiveAtMs = (spdMs: number) => {
    const aeroDragN = 0.5 * airDensity * cdA * spdMs * spdMs;
    const aeroDownN = 0.5 * airDensity * clA * spdMs * spdMs;
    const rollingN = crr * Math.max(0, runningMassKg * G_ACCEL + aeroDownN);
    return { aeroDragN, rollingN, totalN: aeroDragN + rollingN };
  };

  let vMaxMs = gearLimitedTopSpeedMs;
  let topSpeedLimiter: 'gear-redline' | 'aero-power' = 'gear-redline';
  const maxSearchMs = Math.max(gearLimitedTopSpeedMs, 110); // up to ~396 km/h
  for (let spd = 10; spd <= maxSearchMs; spd += 1.0) {
    const { forceN } = bestWheelForceAtMs(spd);
    const { totalN } = totalResistiveAtMs(spd);
    if (forceN < totalN) {
      // Refine to 0.05 m/s via bisection
      let lo = Math.max(0, spd - 1.0);
      let hi = spd;
      for (let b = 0; b < 14; b++) {
        const mid = 0.5 * (lo + hi);
        if (bestWheelForceAtMs(mid).forceN >= totalResistiveAtMs(mid).totalN) {
          lo = mid;
        } else {
          hi = mid;
        }
      }
      vMaxMs = lo;
      topSpeedLimiter = vMaxMs >= gearLimitedTopSpeedMs - 0.35 ? 'gear-redline' : 'aero-power';
      break;
    }
  }
  if (vMaxMs > gearLimitedTopSpeedMs) {
    vMaxMs = gearLimitedTopSpeedMs;
    topSpeedLimiter = 'gear-redline';
  }
  const vMaxState = bestWheelForceAtMs(Math.max(0, vMaxMs - 0.05));
  const vMaxResist = totalResistiveAtMs(vMaxMs);

  // Aero-only theoretical top speed (ignoring redline ceiling) for diagnostic readout
  let aeroOnlyTopSpeedMs = vMaxMs;
  if (topSpeedLimiter === 'gear-redline' && topRow) {
    // Power-limited speed: P_wheel_max = F_drag(v)*v + F_roll(v)*v
    const peakWheelWatts = txResult.peakWheelHp * 745.699872;
    let lo = 10;
    let hi = 130;
    for (let b = 0; b < 24; b++) {
      const mid = 0.5 * (lo + hi);
      const reqWatts = totalResistiveAtMs(mid).totalN * mid;
      if (reqWatts <= peakWheelWatts) lo = mid;
      else hi = mid;
    }
    aeroOnlyTopSpeedMs = lo;
  }

  // -------------------------------------------------------------------------
  // Exact 60-0 mph & 100-0 km/h Braking Simulation (coupled weight transfer + bias)
  // -------------------------------------------------------------------------
  const simulateBrakingFromMs = (startMs: number) => {
    let vB = startMs;
    let distB = 0;
    let timeB = 0;
    let peakDecelG = 0;
    let limiter: 'front' | 'rear' | 'balanced' = 'balanced';
    const refCornerLoadN = (runningMassKg * G_ACCEL) / 4;
    const mBrake = runningMassKg * (1 + wheelInertiaFrac);

    while (vB > 0.05 && timeB < 15) {
      const aeroDragN = 0.5 * airDensity * cdA * vB * vB;
      const aeroDownN = 0.5 * airDensity * clA * vB * vB;
      const rollingN = crr * Math.max(0, runningMassKg * G_ACCEL + aeroDownN);
      const wf0 = runningMassKg * G_ACCEL * staticFrontFrac + aeroDownN * aeroFrontFrac;
      const wr0 =
        runningMassKg * G_ACCEL * (1 - staticFrontFrac) + aeroDownN * (1 - aeroFrontFrac);

      // Fixed-point solve for max non-locking braking force given frontBrakeFrac
      let fBrake = runningMassKg * G_ACCEL * muPeak * 0.9;
      let axLim: 'front' | 'rear' | 'balanced' = 'balanced';
      for (let it = 0; it < 8; it++) {
        const decel = (fBrake + aeroDragN + rollingN) / mBrake;
        const dFz = (runningMassKg * decel * cgHeightM) / wheelbaseM;
        const wf = Math.max(0, wf0 + dFz);
        const wr = Math.max(0, wr0 - dFz);
        const fMaxFront =
          wf * evaluateTireFriction(wf * 0.5, refCornerLoadN, muPeak, loadSensitivity);
        const fMaxRear =
          wr * evaluateTireFriction(wr * 0.5, refCornerLoadN, muPeak, loadSensitivity);
        const totalCapFromFront = fMaxFront / frontBrakeFrac;
        const totalCapFromRear = fMaxRear / (1 - frontBrakeFrac);
        fBrake = Math.min(totalCapFromFront, totalCapFromRear);
        const diff = totalCapFromFront - totalCapFromRear;
        axLim = Math.abs(diff) < 350 ? 'balanced' : diff < 0 ? 'front' : 'rear';
      }

      const decelMs2 = (fBrake + aeroDragN + rollingN) / mBrake;
      const decelG = decelMs2 / G_ACCEL;
      if (decelG > peakDecelG) {
        peakDecelG = decelG;
        limiter = axLim;
      }
      const nextV = Math.max(0, vB - decelMs2 * dt);
      const stepDt = nextV === 0 && decelMs2 > 0 ? vB / decelMs2 : dt;
      distB += 0.5 * (vB + nextV) * stepDt;
      timeB += stepDt;
      vB = nextV;
    }

    return { distM: distB, timeSec: timeB, peakDecelG, limiter };
  };

  const brake60 = simulateBrakingFromMs(60 * MPH_TO_MS);
  const brake100Kmh = simulateBrakingFromMs(100 * KMH_TO_MS);

  // -------------------------------------------------------------------------
  // Steady-State Lateral Cornering G & Corner Speed Table
  // -------------------------------------------------------------------------
  const latParams = {
    massKg: runningMassKg,
    staticFrontFrac,
    frontTrackM,
    rearTrackM,
    cgHeightM,
    frontRollFrac,
    muPeak,
    loadSensitivity,
    downforceClA: clA,
    aeroFrontFrac,
    airDensity,
  };

  const latAt50Kmh = solveSteadyStateCorneringG(50 * KMH_TO_MS, latParams);
  const latAt100Mph = solveSteadyStateCorneringG(100 * MPH_TO_MS, latParams);

  const corneringSpeedCurve: CorneringSpeedPoint[] = [];
  const curveTopMs = Math.max(vMaxMs, 65);
  let peakCorneringG = latAt50Kmh.maxLatG;
  let peakCorneringSpeedMs = 50 * KMH_TO_MS;

  for (let i = 0; i <= 24; i++) {
    const spdMs = (curveTopMs * i) / 24;
    const res = solveSteadyStateCorneringG(spdMs, latParams);
    if (res.maxLatG > peakCorneringG) {
      peakCorneringG = res.maxLatG;
      peakCorneringSpeedMs = spdMs;
    }
    corneringSpeedCurve.push({
      speedKmh: spdMs * MS_TO_KMH,
      speedMph: spdMs * MS_TO_MPH,
      maxLatG: res.maxLatG,
      aeroDownforceKg: res.aeroDownforceN / G_ACCEL,
      limitingAxle: res.limitingAxle,
    });
  }

  const cornerRadiiSpec: Array<{ label: string; radiusM: number }> = [
    { label: 'Tight Hairpin', radiusM: 15 },
    { label: 'Slow Chicane / 90°', radiusM: 30 },
    { label: 'Medium Club Corner', radiusM: 60 },
    { label: 'Fast Sweeper', radiusM: 120 },
    { label: 'High-Speed Bend', radiusM: 220 },
  ];

  const cornerRadiusTable: CornerRadiusResult[] = cornerRadiiSpec.map((item) => {
    // Fixed-point solve for coupled v = sqrt(g_y(v) * g * R)
    let vCorner = Math.sqrt(Math.max(0.2, latAt50Kmh.maxLatG) * G_ACCEL * item.radiusM);
    let last = latAt50Kmh;
    for (let it = 0; it < 10; it++) {
      const clampedV = Math.min(vCorner, vMaxMs);
      last = solveSteadyStateCorneringG(clampedV, latParams);
      vCorner = Math.sqrt(Math.max(0.05, last.maxLatG) * G_ACCEL * item.radiusM);
    }
    return {
      label: item.label,
      radiusM: item.radiusM,
      maxLatG: last.maxLatG,
      maxSpeedKmh: vCorner * MS_TO_KMH,
      maxSpeedMph: vCorner * MS_TO_MPH,
      aeroDownforceN: last.aeroDownforceN,
      limitingAxle: last.limitingAxle,
    };
  });

  // Rigid rollover threshold (SSF) & static inside-wheel lift G per axle
  const avgTrackM = 0.5 * (frontTrackM + rearTrackM);
  const staticStabilityFactorG = avgTrackM / (2 * cgHeightM);
  const frontWheelLiftG =
    frontRollFrac > 0.05
      ? (staticFrontFrac * frontTrackM) / (2 * cgHeightM * frontRollFrac)
      : 9.9;
  const rearWheelLiftG =
    1 - frontRollFrac > 0.05
      ? ((1 - staticFrontFrac) * rearTrackM) / (2 * cgHeightM * (1 - frontRollFrac))
      : 9.9;

  const aeroDownforceAt100MphKg =
    (0.5 * airDensity * clA * Math.pow(100 * MPH_TO_MS, 2)) / G_ACCEL;

  const balanceMap = (ax: 'front' | 'rear' | 'neutral'): 'understeer' | 'oversteer' | 'neutral' =>
    ax === 'front' ? 'understeer' : ax === 'rear' ? 'oversteer' : 'neutral';

  const notes: string[] = [];
  if (launchTractionLimited) {
    notes.push(
      `1st-gear launch is traction-limited up to ${(tractionHookSpeedMs * MS_TO_MPH).toFixed(0)} mph (${(tractionHookSpeedMs * MS_TO_KMH).toFixed(0)} km/h) on current tyre grip (μ = ${muPeak.toFixed(2)}).`
    );
  }
  if (topSpeedLimiter === 'gear-redline') {
    notes.push(
      `Top speed (${(vMaxMs * MS_TO_MPH).toFixed(1)} mph) hits the ${redlineRpm} RPM rev limiter in Gear ${vMaxState.gear} — power alone could push ~${(aeroOnlyTopSpeedMs * MS_TO_MPH).toFixed(0)} mph with a taller final drive.`
    );
  } else {
    notes.push(
      `Top speed (${(vMaxMs * MS_TO_MPH).toFixed(1)} mph) is aero/drag-limited at ${Math.round(vMaxState.rpm)} RPM in Gear ${vMaxState.gear} (CdA ${cdA.toFixed(2)} m²).`
    );
  }
  if (clA < -0.01) {
    notes.push(
      `Negative ClA (${clA.toFixed(2)} m²) produces ${Math.abs(aeroDownforceAt100MphKg).toFixed(0)} kg of aerodynamic lift at 100 mph, reducing high-speed cornering grip from ${latAt50Kmh.maxLatG.toFixed(2)} G to ${latAt100Mph.maxLatG.toFixed(2)} G.`
    );
  } else if (clA > 0.05) {
    notes.push(
      `Aerodynamic downforce adds +${aeroDownforceAt100MphKg.toFixed(0)} kg at 100 mph, raising cornering grip from ${latAt50Kmh.maxLatG.toFixed(2)} G (mechanical) to ${latAt100Mph.maxLatG.toFixed(2)} G.`
    );
  }
  if (peakCorneringG >= Math.min(frontWheelLiftG, rearWheelLiftG)) {
    notes.push(
      `Inside-wheel lift threshold (${Math.min(frontWheelLiftG, rearWheelLiftG).toFixed(2)} G) is reached before peak tyre adhesion — check roll-stiffness split or lower CG height.`
    );
  }

  return {
    runningMassKg,
    peakEngineHp: txResult.peakEngineHp,
    peakWheelHp: txResult.peakWheelHp,
    peakEngineHpRpm: txResult.peakEngineHpRpm,
    powerToWeightHpPerTonne: (txResult.peakEngineHp / runningMassKg) * 1000,
    wheelHpPerTonne: (txResult.peakWheelHp / runningMassKg) * 1000,
    loadedRollingRadiusM: rw,

    zeroTo30MphSec,
    zeroTo60MphSec,
    zeroTo100KmhSec,
    zeroTo100MphSec,
    zeroTo120MphSec,
    sixtyTo100MphSec:
      zeroTo60MphSec !== null && zeroTo100MphSec !== null
        ? zeroTo100MphSec - zeroTo60MphSec
        : null,
    eighthMileTimeSec,
    eighthMileTrapMph: eighthMileTrapMs !== null ? eighthMileTrapMs * MS_TO_MPH : null,
    eighthMileTrapKmh: eighthMileTrapMs !== null ? eighthMileTrapMs * MS_TO_KMH : null,
    quarterMileTimeSec,
    quarterMileTrapMph: quarterMileTrapMs !== null ? quarterMileTrapMs * MS_TO_MPH : null,
    quarterMileTrapKmh: quarterMileTrapMs !== null ? quarterMileTrapMs * MS_TO_KMH : null,
    oneKmTimeSec,
    oneKmTrapMph: oneKmTrapMs !== null ? oneKmTrapMs * MS_TO_MPH : null,
    oneKmTrapKmh: oneKmTrapMs !== null ? oneKmTrapMs * MS_TO_KMH : null,

    peakLaunchG,
    tractionHookSpeedMph: tractionHookSpeedMs * MS_TO_MPH,
    tractionHookSpeedKmh: tractionHookSpeedMs * MS_TO_KMH,
    launchTractionLimited,
    gearsUsedTo60Mph,
    gearsUsedTo100Mph,

    topSpeedMph: vMaxMs * MS_TO_MPH,
    topSpeedKmh: vMaxMs * MS_TO_KMH,
    gearLimitedTopSpeedMph: gearLimitedTopSpeedMs * MS_TO_MPH,
    gearLimitedTopSpeedKmh: gearLimitedTopSpeedMs * MS_TO_KMH,
    aeroLimitedTopSpeedMph: aeroOnlyTopSpeedMs * MS_TO_MPH,
    aeroLimitedTopSpeedKmh: aeroOnlyTopSpeedMs * MS_TO_KMH,
    topSpeedLimiter,
    topSpeedGear: vMaxState.gear,
    topSpeedRpm: Math.round(vMaxState.rpm),
    aeroDragAtVmaxN: vMaxResist.aeroDragN,
    rollingDragAtVmaxN: vMaxResist.rollingN,
    aeroDownforceAt100MphKg,

    braking60To0M: brake60.distM,
    braking60To0Ft: brake60.distM * 3.28084,
    braking60To0Sec: brake60.timeSec,
    braking100KmhTo0M: brake100Kmh.distM,
    peakBrakingG: brake60.peakDecelG,
    brakingLimitingAxle: brake60.limiter,

    mechCorneringG: latAt50Kmh.maxLatG,
    aeroCorneringGAt100Mph: latAt100Mph.maxLatG,
    peakCorneringG,
    peakCorneringSpeedMph: peakCorneringSpeedMs * MS_TO_MPH,
    corneringBalanceAt50Kmh: balanceMap(latAt50Kmh.limitingAxle),
    corneringBalanceAt100Mph: balanceMap(latAt100Mph.limitingAxle),
    staticStabilityFactorG,
    frontWheelLiftG,
    rearWheelLiftG,
    cornerRadiusTable,
    corneringSpeedCurve,

    gearSplits,
    accelTrace,
    notes,
  };
}
