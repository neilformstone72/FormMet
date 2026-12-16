// ============================================================================
// Group 11: Custom Steering, Exhaust & Body Hardware (Refs 49–52)
// Ordered by frequency of use in custom car workshops:
//   Ref 49: Coilover / Shock Mount & Bump-Stop Travel Checker
//   Ref 50: Exhaust Helmholtz Anti-Drone J-Pipe & Silencer Builder
//   Ref 51: Steering Column U-Joint Phasing & Routing Solver
//   Ref 52: Door / Bonnet Hinge Swing-Arc Clearance Checker
// ============================================================================

import {
  BellhousingAdapterInput,
  CAM_SHIM_PRESETS,
  CamValveShimInput,
  COMPRESSION_PRESETS,
  CompressionQuenchInput,
  createDefaultBellhousingInput,
  EngineSwapToolId,
  INJECTOR_PRESETS,
  InjectorFuelPumpInput,
  PULLEY_BELT_PRESETS,
  PulleyBeltDriveInput,
} from './engineSwapMath';

export type ChassisHardwareToolId =
  | 'coilover-shock-mount'
  | 'exhaust-helmholtz-silencer'
  | 'steering-column-ujoint'
  | 'hinge-swing-clearance';

export type EngineChassisToolId = EngineSwapToolId | ChassisHardwareToolId;

// ----------------------------------------------------------------------------
// REF 49: COILOVER / SHOCK MOUNT & BUMP-STOP TRAVEL CHECKER
// ----------------------------------------------------------------------------

export interface CoiloverShockMountInput {
  presetName: string;
  wheelBumpTravelMm: number;
  wheelDroopTravelMm: number;
  motionRatio: number; // Shock travel / wheel travel (0.5..1.0)
  shockAngleFromVertDeg: number; // Mounting inclination angle
  shockExtendedEyeMm: number;
  shockCompressedEyeMm: number;
  bumpStopFreeHeightMm: number;
  bumpStopCompressedHeightMm: number;
  springFreeLengthMm: number;
  springRateNmm: number;
  springWireDiaMm: number;
  springActiveCoils: number;
  springPreloadMm: number;
}

export interface CoiloverShockMountResult {
  effectiveMotionRatio: number;
  shockTotalStrokeMm: number;
  usableStrokeAboveBumpStopMm: number;
  shockBumpUsedMm: number;
  shockDroopUsedMm: number;
  shockTotalUsedMm: number;
  targetRideEyeToEyeMm: number;
  fullBumpEyeToEyeMm: number;
  fullDroopEyeToEyeMm: number;
  bumpStrokePct: number;
  droopStrokePct: number;
  bumpClearanceMarginMm: number; // Positive = safe above hard bottoming
  droopClearanceMarginMm: number; // Positive = safe below top-out
  springSolidHeightMm: number;
  springLengthAtFullBumpMm: number;
  coilBindMarginMm: number;
  effectiveWheelRateNmm: number;
  warnings: string[];
  notes: string[];
}

export const COILOVER_PRESETS: Record<string, CoiloverShockMountInput> = {
  'double-wishbone-front': {
    presetName: 'Double-Wishbone Front (14" / 355 mm Coilover)',
    wheelBumpTravelMm: 75,
    wheelDroopTravelMm: 60,
    motionRatio: 0.72,
    shockAngleFromVertDeg: 18,
    shockExtendedEyeMm: 380,
    shockCompressedEyeMm: 270,
    bumpStopFreeHeightMm: 32,
    bumpStopCompressedHeightMm: 14,
    springFreeLengthMm: 203,
    springRateNmm: 70,
    springWireDiaMm: 11.5,
    springActiveCoils: 6.5,
    springPreloadMm: 8,
  },
  '4link-live-axle-rear': {
    presetName: '4-Link Live-Axle Rear (Inboard 15° Coilover)',
    wheelBumpTravelMm: 85,
    wheelDroopTravelMm: 70,
    motionRatio: 0.92,
    shockAngleFromVertDeg: 15,
    shockExtendedEyeMm: 430,
    shockCompressedEyeMm: 280,
    bumpStopFreeHeightMm: 38,
    bumpStopCompressedHeightMm: 16,
    springFreeLengthMm: 254,
    springRateNmm: 45,
    springWireDiaMm: 10.5,
    springActiveCoils: 8.0,
    springPreloadMm: 10,
  },
  'hotrod-low-stance': {
    presetName: 'Low-Stance Restomod / Street Rod Rear',
    wheelBumpTravelMm: 55,
    wheelDroopTravelMm: 55,
    motionRatio: 0.85,
    shockAngleFromVertDeg: 22,
    shockExtendedEyeMm: 355,
    shockCompressedEyeMm: 250,
    bumpStopFreeHeightMm: 28,
    bumpStopCompressedHeightMm: 12,
    springFreeLengthMm: 203,
    springRateNmm: 55,
    springWireDiaMm: 11.0,
    springActiveCoils: 6.5,
    springPreloadMm: 6,
  },
};

export function calculateCoiloverShockMount(input: CoiloverShockMountInput): CoiloverShockMountResult {
  const cosA = Math.cos((Math.max(0, Math.min(55, input.shockAngleFromVertDeg)) * Math.PI) / 180);
  const effectiveMotionRatio = Math.max(0.25, input.motionRatio * cosA);

  const shockTotalStrokeMm = Math.max(20, input.shockExtendedEyeMm - input.shockCompressedEyeMm);
  const hardBottomEyeMm = input.shockCompressedEyeMm + input.bumpStopCompressedHeightMm;
  const usableStrokeAboveBumpStopMm = Math.max(10, input.shockExtendedEyeMm - hardBottomEyeMm);

  const shockBumpUsedMm = input.wheelBumpTravelMm * effectiveMotionRatio;
  const shockDroopUsedMm = input.wheelDroopTravelMm * effectiveMotionRatio;
  const shockTotalUsedMm = shockBumpUsedMm + shockDroopUsedMm;

  // Target ride eye-to-eye placed so droop consumes shockDroopUsedMm below extended length (with small 6mm top-out cushion if room allows)
  const idealDroopCushion = Math.min(8, Math.max(0, (usableStrokeAboveBumpStopMm - shockTotalUsedMm) * 0.4));
  const targetRideEyeToEyeMm = input.shockExtendedEyeMm - shockDroopUsedMm - idealDroopCushion;
  const fullBumpEyeToEyeMm = targetRideEyeToEyeMm - shockBumpUsedMm;
  const fullDroopEyeToEyeMm = targetRideEyeToEyeMm + shockDroopUsedMm;

  const bumpClearanceMarginMm = fullBumpEyeToEyeMm - hardBottomEyeMm;
  const droopClearanceMarginMm = input.shockExtendedEyeMm - fullDroopEyeToEyeMm;

  const bumpStrokePct = ((targetRideEyeToEyeMm - hardBottomEyeMm) / usableStrokeAboveBumpStopMm) * 100;
  const droopStrokePct = 100 - bumpStrokePct;

  // Spring solid height (active coils + 2 closed/ground end coils)
  // Concentric coilover spring compresses 1:1 with shock shaft travel from full-droop preload to static ride
  const springSolidHeightMm = (input.springActiveCoils + 2) * input.springWireDiaMm;
  const rideSpringLengthMm = input.springFreeLengthMm - input.springPreloadMm - shockDroopUsedMm;
  const springLengthAtFullBumpMm = rideSpringLengthMm - shockBumpUsedMm;
  const coilBindMarginMm = springLengthAtFullBumpMm - springSolidHeightMm;

  const effectiveWheelRateNmm = input.springRateNmm * effectiveMotionRatio * effectiveMotionRatio;

  const warnings: string[] = [];
  const notes: string[] = [];

  if (bumpClearanceMarginMm < 0) {
    warnings.push(
      `Shock bottoms out hard ${Math.abs(bumpClearanceMarginMm).toFixed(1)} mm BEFORE full wheel bump! Choose a longer-stroke damper, reduce motion ratio, or raise the upper shock tab.`
    );
  } else if (bumpClearanceMarginMm < 8) {
    warnings.push(
      `Only ${bumpClearanceMarginMm.toFixed(1)} mm above compressed bump stop at full bump — verify tire/arch contact occurs AFTER bump-stop engagement.`
    );
  }
  if (coilBindMarginMm < 8) {
    warnings.push(
      `Coil bind risk! Spring reaches ${springLengthAtFullBumpMm.toFixed(1)} mm vs ${springSolidHeightMm.toFixed(1)} mm solid height (margin ${coilBindMarginMm.toFixed(1)} mm, target ≥ 10 mm). Fit a longer spring or helper spring.`
    );
  }
  if (input.shockAngleFromVertDeg > 25) {
    warnings.push(
      `Shock inclination (${input.shockAngleFromVertDeg}°) degrades damping efficiency by ${((1 - cosA * cosA) * 100).toFixed(0)}% (cos²θ). Try to keep mounting angle ≤ 20° from vertical.`
    );
  }

  notes.push(
    `Weld upper & lower shock tabs at ${targetRideEyeToEyeMm.toFixed(1)} mm center-to-center with the car blocked at static ride height (${bumpStrokePct.toFixed(0)}% bump / ${droopStrokePct.toFixed(0)}% droop split).`
  );
  notes.push(
    `Always cycle the suspension without the spring installed (bare shock + wheel fitted) to confirm zero chassis, brake-line, or arch contact from full droop to compressed bump stop.`
  );

  return {
    effectiveMotionRatio,
    shockTotalStrokeMm,
    usableStrokeAboveBumpStopMm,
    shockBumpUsedMm,
    shockDroopUsedMm,
    shockTotalUsedMm,
    targetRideEyeToEyeMm,
    fullBumpEyeToEyeMm,
    fullDroopEyeToEyeMm,
    bumpStrokePct,
    droopStrokePct,
    bumpClearanceMarginMm,
    droopClearanceMarginMm,
    springSolidHeightMm,
    springLengthAtFullBumpMm,
    coilBindMarginMm,
    effectiveWheelRateNmm,
    warnings,
    notes,
  };
}

// ----------------------------------------------------------------------------
// REF 50: EXHAUST HELMHOLTZ ANTI-DRONE J-PIPE & SILENCER BUILDER
// ----------------------------------------------------------------------------

export interface ExhaustHelmholtzInput {
  presetName: string;
  cylinders: number;
  exhaustBankType: 'single-combined' | 'dual-split-banks';
  droneRpm: number;
  exhaustGasTempC: number;
  mainPipeIdMm: number;
  jPipeIdMm: number;
  // Silencer / Muffler packing sizing
  silencerBodyLengthMm: number;
  silencerShellWidthMm: number;
  silencerShellHeightMm: number; // Equal to width for round canister
  packingType: 'basalt-wool' | 'e-glass-mat' | 'stainless-wire-plus-wool';
}

export interface ExhaustHelmholtzResult {
  firingFrequencyHz: number;
  secondHarmonicHz: number;
  speedOfSoundMs: number;
  quarterWaveLengthMm: number;
  endCorrectedJPipeMm: number;
  jPipeUbendRadiusMm: number;
  recommendedJPipeIdMm: number;
  silencerShellVolumeL: number;
  silencerCoreVolumeL: number;
  packingVolumeL: number;
  packingWeightGrams: number;
  estimatedDbDrop: number;
  warnings: string[];
  notes: string[];
}

export const EXHAUST_HELMHOLTZ_PRESETS: Record<string, ExhaustHelmholtzInput> = {
  'v8-dual-2100rpm': {
    presetName: 'V8 Dual Exhaust Cruise Drone (2,100 RPM)',
    cylinders: 8,
    exhaustBankType: 'dual-split-banks',
    droneRpm: 2100,
    exhaustGasTempC: 340,
    mainPipeIdMm: 60.5,
    jPipeIdMm: 48.0,
    silencerBodyLengthMm: 420,
    silencerShellWidthMm: 180,
    silencerShellHeightMm: 120,
    packingType: 'basalt-wool',
  },
  '4cyl-2400rpm': {
    presetName: '4-Cyl Turbo / NA Highway Drone (2,400 RPM)',
    cylinders: 4,
    exhaustBankType: 'single-combined',
    droneRpm: 2400,
    exhaustGasTempC: 380,
    mainPipeIdMm: 63.5,
    jPipeIdMm: 50.8,
    silencerBodyLengthMm: 460,
    silencerShellWidthMm: 150,
    silencerShellHeightMm: 150,
    packingType: 'stainless-wire-plus-wool',
  },
  '6cyl-2200rpm': {
    presetName: 'Inline-6 / V6 Combined System (2,200 RPM)',
    cylinders: 6,
    exhaustBankType: 'single-combined',
    droneRpm: 2200,
    exhaustGasTempC: 350,
    mainPipeIdMm: 72.0,
    jPipeIdMm: 54.0,
    silencerBodyLengthMm: 500,
    silencerShellWidthMm: 200,
    silencerShellHeightMm: 130,
    packingType: 'basalt-wool',
  },
};

export function calculateExhaustHelmholtz(input: ExhaustHelmholtzInput): ExhaustHelmholtzResult {
  const effectiveCyls =
    input.exhaustBankType === 'dual-split-banks'
      ? Math.max(2, Math.round(input.cylinders / 2))
      : Math.max(1, Math.round(input.cylinders));

  // Primary 4-stroke firing frequency: f = (RPM / 60) * (cyls / 2)
  const firingFrequencyHz = (Math.max(600, input.droneRpm) / 60) * (effectiveCyls / 2);
  const secondHarmonicHz = firingFrequencyHz * 2;

  // Speed of sound in hot exhaust gas (gamma ≈ 1.35, R ≈ 287 J/(kg·K))
  const tempK = Math.max(293, input.exhaustGasTempC + 273.15);
  const speedOfSoundMs = Math.sqrt(1.35 * 287 * tempK);

  // Quarter-wave resonator length: L = c / (4 * f)
  const quarterWaveLengthMm = (speedOfSoundMs / (4 * firingFrequencyHz)) * 1000;
  // Acoustic flanged end correction at tee junction (~0.6 * radius of branch pipe)
  const endCorrectionMm = 0.6 * (input.jPipeIdMm / 2);
  const endCorrectedJPipeMm = Math.max(120, quarterWaveLengthMm - endCorrectionMm);

  const recommendedJPipeIdMm = Math.round(input.mainPipeIdMm * 0.78);
  const jPipeUbendRadiusMm = Math.round(input.jPipeIdMm * 1.5);

  // Straight-through silencer packing volume (oval or round shell minus perforated core)
  const shellCrossAreaMm2 = Math.PI * (input.silencerShellWidthMm / 2) * (input.silencerShellHeightMm / 2);
  const coreCrossAreaMm2 = Math.PI * Math.pow(input.mainPipeIdMm / 2, 2);
  const silencerShellVolumeL = (shellCrossAreaMm2 * input.silencerBodyLengthMm) / 1e6;
  const silencerCoreVolumeL = (coreCrossAreaMm2 * input.silencerBodyLengthMm) / 1e6;
  const packingVolumeL = Math.max(0.2, silencerShellVolumeL - silencerCoreVolumeL);

  // Optimal packing density: ~145 g/L basalt, ~130 g/L E-glass, ~165 g/L stainless+wool
  const densityGL =
    input.packingType === 'basalt-wool'
      ? 145
      : input.packingType === 'e-glass-mat'
        ? 130
        : 165;
  const packingWeightGrams = packingVolumeL * densityGL;

  // Empirical straight-through silencer attenuation estimate
  const ratioVol = packingVolumeL / Math.max(0.4, silencerCoreVolumeL);
  const estimatedDbDrop = Math.min(22, Math.max(3, 4.5 + Math.log10(Math.max(1.2, ratioVol)) * 9.5 + (input.silencerBodyLengthMm / 500) * 4));

  const warnings: string[] = [];
  const notes: string[] = [];

  if (input.jPipeIdMm < input.mainPipeIdMm * 0.65) {
    warnings.push(
      `Branch J-pipe ID (${input.jPipeIdMm} mm) is under 65% of main pipe ID — cancellation bandwidth will be narrow. Use ~${recommendedJPipeIdMm} mm ID for strong drone suppression.`
    );
  }
  if (packingVolumeL < silencerCoreVolumeL * 2.5) {
    warnings.push(
      `Silencer case volume (${silencerShellVolumeL.toFixed(1)} L) is slim relative to core size — expect a loud, raspy note (~${estimatedDbDrop.toFixed(0)} dB drop). Increase shell diameter or length.`
    );
  }

  notes.push(
    `Measure J-pipe centerline length (${Math.round(endCorrectedJPipeMm)} mm) from the main pipe wall to the welded dead-end cap — bends/J-curves do not hurt tuning as long as centerline length stays accurate.`
  );
  notes.push(
    `Wrap perforated core (35–45% open area) tightly in 1 layer of stainless steel wool before packing ${Math.round(packingWeightGrams)} g of acoustic fiber so exhaust pulses don't blow the packing out.`
  );
  notes.push(
    `For tunable fine adjustment, slip a 100 mm telescoping sleeve with a V-band or band clamp at the capped end so you can slide ±40 mm during road testing.`
  );

  return {
    firingFrequencyHz,
    secondHarmonicHz,
    speedOfSoundMs,
    quarterWaveLengthMm,
    endCorrectedJPipeMm,
    jPipeUbendRadiusMm,
    recommendedJPipeIdMm,
    silencerShellVolumeL,
    silencerCoreVolumeL,
    packingVolumeL,
    packingWeightGrams,
    estimatedDbDrop,
    warnings,
    notes,
  };
}

// ----------------------------------------------------------------------------
// REF 51: STEERING COLUMN U-JOINT PHASING & ROUTING SOLVER
// ----------------------------------------------------------------------------

export interface SteeringColumnUJointInput {
  presetName: string;
  jointConfig: '2-joint-direct' | '3-joint-heim-support';
  // Coordinates in side/plan space (X = forward from firewall, Y = up from rack datum, Z = lateral from column CL)
  firewallExitXMm: number;
  firewallExitYMm: number;
  firewallExitZMm: number;
  columnSlopeDownDeg: number; // Column shaft angle heading forward-down
  supportHeimXMm: number;
  supportHeimYMm: number;
  supportHeimZMm: number;
  rackPinionXMm: number;
  rackPinionYMm: number;
  rackPinionZMm: number;
  rackPinionUpDeg: number; // Pinion input shaft angle pointing rearward-up toward firewall
  yokeSocketEngageMm: number; // Typical Borgeson / 3/4" DD yoke engagement per end (~26 mm)
  shaftProfile: '3/4-dd-steel' | '3/4-36-spline' | 'collapsible-dd-tube';
}

export interface SteeringColumnUJointResult {
  joint1AngleDeg: number; // At firewall / upper column
  joint2AngleDeg: number; // At middle support heim (if 3-joint) or rack pinion (if 2-joint)
  joint3AngleDeg: number; // At rack pinion (only for 3-joint)
  maxJointAngleDeg: number;
  upperShaftC2CMm: number;
  upperShaftCutLenMm: number;
  lowerShaftC2CMm: number;
  lowerShaftCutLenMm: number;
  phasingClockAdvice: string;
  steeringFeelRating: 'Smooth (Linear)' | 'Noticeable Ripple' | 'Binding Risk (>30°)';
  warnings: string[];
  notes: string[];
}

export const STEERING_COLUMN_PRESETS: Record<string, SteeringColumnUJointInput> = {
  '2joint-rack-swap': {
    presetName: '2-Joint Standard Rack-and-Pinion Swap',
    jointConfig: '2-joint-direct',
    firewallExitXMm: 0,
    firewallExitYMm: 240,
    firewallExitZMm: 0,
    columnSlopeDownDeg: 22,
    supportHeimXMm: 220,
    supportHeimYMm: 130,
    supportHeimZMm: 65,
    rackPinionXMm: 440,
    rackPinionYMm: 0,
    rackPinionZMm: 55,
    rackPinionUpDeg: 28,
    yokeSocketEngageMm: 25,
    shaftProfile: 'collapsible-dd-tube',
  },
  '3joint-v8-header-dodge': {
    presetName: '3-Joint V8 Header Clearance Route (with Support Heim)',
    jointConfig: '3-joint-heim-support',
    firewallExitXMm: 0,
    firewallExitYMm: 265,
    firewallExitZMm: 0,
    columnSlopeDownDeg: 20,
    supportHeimXMm: 235,
    supportHeimYMm: 155,
    supportHeimZMm: 105,
    rackPinionXMm: 490,
    rackPinionYMm: 0,
    rackPinionZMm: 40,
    rackPinionUpDeg: 32,
    yokeSocketEngageMm: 25,
    shaftProfile: '3/4-dd-steel',
  },
};

function vecAngleDeg(
  ax: number,
  ay: number,
  az: number,
  bx: number,
  by: number,
  bz: number
): number {
  const la = Math.hypot(ax, ay, az);
  const lb = Math.hypot(bx, by, bz);
  if (la < 1e-6 || lb < 1e-6) return 0;
  const dot = Math.max(-1, Math.min(1, (ax * bx + ay * by + az * bz) / (la * lb)));
  return (Math.acos(dot) * 180) / Math.PI;
}

export function calculateSteeringColumnUJoint(input: SteeringColumnUJointInput): SteeringColumnUJointResult {
  // Column unit vector pointing forward & down into engine bay
  const colRad = (input.columnSlopeDownDeg * Math.PI) / 180;
  const colVx = Math.cos(colRad);
  const colVy = -Math.sin(colRad);
  const colVz = 0;

  // Rack pinion unit vector pointing forward & down (opposite of pinion pointing rearward-up)
  const rackRad = (input.rackPinionUpDeg * Math.PI) / 180;
  const rackVx = Math.cos(rackRad);
  const rackVy = -Math.sin(rackRad);
  const rackVz = 0;

  let joint1AngleDeg = 0;
  let joint2AngleDeg = 0;
  let joint3AngleDeg = 0;
  let upperShaftC2CMm = 0;
  let lowerShaftC2CMm = 0;

  if (input.jointConfig === '2-joint-direct') {
    const dx = input.rackPinionXMm - input.firewallExitXMm;
    const dy = input.rackPinionYMm - input.firewallExitYMm;
    const dz = input.rackPinionZMm - input.firewallExitZMm;
    upperShaftC2CMm = Math.hypot(dx, dy, dz);
    joint1AngleDeg = vecAngleDeg(colVx, colVy, colVz, dx, dy, dz);
    joint2AngleDeg = vecAngleDeg(dx, dy, dz, rackVx, rackVy, rackVz);
    joint3AngleDeg = 0;
  } else {
    const dx1 = input.supportHeimXMm - input.firewallExitXMm;
    const dy1 = input.supportHeimYMm - input.firewallExitYMm;
    const dz1 = input.supportHeimZMm - input.firewallExitZMm;
    const dx2 = input.rackPinionXMm - input.supportHeimXMm;
    const dy2 = input.rackPinionYMm - input.supportHeimYMm;
    const dz2 = input.rackPinionZMm - input.supportHeimZMm;
    upperShaftC2CMm = Math.hypot(dx1, dy1, dz1);
    lowerShaftC2CMm = Math.hypot(dx2, dy2, dz2);
    joint1AngleDeg = vecAngleDeg(colVx, colVy, colVz, dx1, dy1, dz1);
    joint2AngleDeg = vecAngleDeg(dx1, dy1, dz1, dx2, dy2, dz2);
    joint3AngleDeg = vecAngleDeg(dx2, dy2, dz2, rackVx, rackVy, rackVz);
  }

  const maxJointAngleDeg = Math.max(joint1AngleDeg, joint2AngleDeg, joint3AngleDeg);
  // Standard single Borgeson U-joint is ~82 mm OAL (41 mm center-to-mouth per end):
  // Shaft cut length between two joint centers = C2C - 2 * (41 - yokeSocketEngageMm) = C2C - (82 - 2 * engage)
  const deductPerShaftMm = Math.max(20, 82 - 2 * input.yokeSocketEngageMm);
  const upperShaftCutLenMm = Math.max(40, upperShaftC2CMm - deductPerShaftMm);
  const lowerShaftCutLenMm =
    input.jointConfig === '3-joint-heim-support' ? Math.max(40, lowerShaftC2CMm - deductPerShaftMm) : 0;

  let steeringFeelRating: SteeringColumnUJointResult['steeringFeelRating'] = 'Smooth (Linear)';
  if (maxJointAngleDeg > 32) {
    steeringFeelRating = 'Binding Risk (>30°)';
  } else if (maxJointAngleDeg > 22 || Math.abs(joint1AngleDeg - joint2AngleDeg) > 12) {
    steeringFeelRating = 'Noticeable Ripple';
  }

  const phasingClockAdvice =
    input.jointConfig === '2-joint-direct'
      ? `Align inner yokes on the intermediate shaft IN-PHASE (0° parallel) if column & rack sit in one plane; if offset laterally (Z = ${Math.abs(input.rackPinionZMm - input.firewallExitZMm).toFixed(0)} mm), rotate lower yoke by the dihedral plane angle to cancel velocity surge.`
      : `Mount the support heim bearing within 25–40 mm of the center U-joint! Phase Joint 1 & Joint 2 in-phase across the upper shaft, then test-feel Joint 3 phasing before dimpling set-screws.`;

  const warnings: string[] = [];
  const notes: string[] = [];

  if (maxJointAngleDeg > 35) {
    warnings.push(
      `Peak U-joint angle (${maxJointAngleDeg.toFixed(1)}°) exceeds the 35° physical lock-up limit of a single needle-bearing U-joint! Switch to a 3-joint route, reposition the rack pinion, or use a double-Cardan U-joint (max 70°).`
    );
  } else if (maxJointAngleDeg > 28) {
    warnings.push(
      `Peak U-joint angle (${maxJointAngleDeg.toFixed(1)}°) is near the 30° smooth-operation ceiling — steering effort may pulse every 90° of wheel turn.`
    );
  }
  if (input.jointConfig === '3-joint-heim-support') {
    notes.push(
      `A 3-joint steering shaft MUST use a rigid chassis-mounted support heim bearing next to the middle joint, or the shaft will flop and bind under torque.`
    );
  }
  notes.push(
    `Dimple/spot-drill DD shafts 2 mm deep under every set-screw, apply medium threadlocker, and never weld directly onto needle-bearing U-joint yokes (heat destroys the grease seals).`
  );
  if (input.shaftProfile !== 'collapsible-dd-tube') {
    notes.push(
      `For road-registered / IVA builds, incorporate a telescoping collapsible DD shaft section or shear-pin column to prevent spear-through in a frontal impact.`
    );
  }

  return {
    joint1AngleDeg,
    joint2AngleDeg,
    joint3AngleDeg,
    maxJointAngleDeg,
    upperShaftC2CMm,
    upperShaftCutLenMm,
    lowerShaftC2CMm,
    lowerShaftCutLenMm,
    phasingClockAdvice,
    steeringFeelRating,
    warnings,
    notes,
  };
}

// ----------------------------------------------------------------------------
// REF 52: DOOR / BONNET HINGE SWING-ARC CLEARANCE CHECKER
// ----------------------------------------------------------------------------

export type HingeArchitecture = 'concealed-pivot' | 'swan-neck-gooseneck' | 'suicide-rear-hinge';

export interface HingeSwingClearanceInput {
  presetName: string;
  architecture: HingeArchitecture;
  panelSkinThicknessMm: number; // Door/bonnet hem thickness including paint/seal
  panelReturnFlangeMm: number; // Leading-edge fold depth (hem return)
  staticShutGapMm: number; // Nominal panel-to-fender shut line gap (typically 3.5–5.0 mm)
  pivotInwardDepthMm: number; // How far inside the outer skin the hinge pin sits (Y inward)
  pivotRearwardOffsetMm: number; // How far behind the leading edge the hinge pin sits (X into door; negative = ahead into fender/A-pillar)
  maxOpenAngleDeg: number;
  adjacentFenderLipDepthMm: number;
}

export interface HingeSweepSample {
  angleDeg: number;
  leadingEdgeXMm: number; // Positive = moving rearward into opening, Negative = swinging forward into fender!
  leadingEdgeYMm: number; // Positive = moving outward away from car
  clearanceToFenderMm: number;
}

export interface HingeSwingClearanceResult {
  samples: HingeSweepSample[];
  minClearanceMm: number;
  worstAngleDeg: number;
  collisionDetected: boolean;
  maxNoseDiveForwardMm: number;
  recommendedPivotRearwardMaxMm: number;
  recommendedMinShutGapMm: number;
  warnings: string[];
  notes: string[];
}

export const HINGE_SWING_PRESETS: Record<string, HingeSwingClearanceInput> = {
  'concealed-door-hinge': {
    presetName: 'Concealed Door Hinge (Classic / Custom Door)',
    architecture: 'concealed-pivot',
    panelSkinThicknessMm: 2.5,
    panelReturnFlangeMm: 14,
    staticShutGapMm: 4.5,
    pivotInwardDepthMm: 28,
    pivotRearwardOffsetMm: 18,
    maxOpenAngleDeg: 70,
    adjacentFenderLipDepthMm: 16,
  },
  'swan-neck-boot-bonnet': {
    presetName: 'Swan-Neck / Gooseneck Boot & Bonnet Hinge',
    architecture: 'swan-neck-gooseneck',
    panelSkinThicknessMm: 2.5,
    panelReturnFlangeMm: 12,
    staticShutGapMm: 4.5,
    pivotInwardDepthMm: 52,
    pivotRearwardOffsetMm: -14, // Pivot sits forward of shut line via gooseneck arm!
    maxOpenAngleDeg: 65,
    adjacentFenderLipDepthMm: 18,
  },
  'suicide-door-rear': {
    presetName: 'Suicide Door (Rear B-Pillar Hidden Hinge)',
    architecture: 'suicide-rear-hinge',
    panelSkinThicknessMm: 3.0,
    panelReturnFlangeMm: 16,
    staticShutGapMm: 5.0,
    pivotInwardDepthMm: 34,
    pivotRearwardOffsetMm: 22,
    maxOpenAngleDeg: 75,
    adjacentFenderLipDepthMm: 18,
  },
};

export function calculateHingeSwingClearance(input: HingeSwingClearanceInput): HingeSwingClearanceResult {
  // Coordinate system:
  // Origin (0, 0) is the outer corner of the door/bonnet leading edge when closed.
  // +X = along the door (rearward), -X = toward the adjacent fender (fender trailing edge sits at X = -staticShutGapMm, Y in [-adjacentFenderLipDepthMm, 0]).
  // +Y = outward from vehicle skin, -Y = inward inside body cavity.
  // Pivot is located at P = (px, py) = (pivotRearwardOffsetMm, -pivotInwardDepthMm).
  // When opening by theta > 0, the door swings OUTWARD (+Y) around P!
  // Let's check rotation direction: a point along +X (door body) must swing toward +Y (outward), which is COUNTER-CLOCKWISE (+theta)!
  // Check: vector from P to door body is (+100, 0) -> rotating by +theta sends it to (+100 cos, +100 sin) = outward (+Y)!
  // Meanwhile, the outer leading-edge corner is at (0, 0), so vector from P = (-px, +inward).
  // Rotating (-px, +inward) by +theta:
  //   x'(theta) = px + (-px)*cos(theta) - inward*sin(theta)
  //   y'(theta) = -inward + (-px)*sin(theta) + inward*cos(theta)
  // Notice: because inward > 0, -inward*sin(theta) drives the leading edge NEGATIVE (forward into the fender gap!)
  // That is the exact real-world "nose dive" that chips fresh paint on custom doors!

  const px = input.pivotRearwardOffsetMm;
  const py = -Math.max(4, input.pivotInwardDepthMm);
  const gap = Math.max(1, input.staticShutGapMm);
  const maxAng = Math.max(20, Math.min(105, input.maxOpenAngleDeg));

  // Test corners on the leading edge of the door: outer skin corner (0,0) and inner hem return (0, -returnFlange)
  const testPts: Array<[number, number]> = [
    [0, 0],
    [0, -Math.min(input.panelReturnFlangeMm, 8)],
    [0, -input.panelReturnFlangeMm],
  ];

  // Adjacent fender edge lies along X = -gap from Y = 0 down to Y = -adjacentFenderLipDepthMm
  const fenderX = -gap;
  const fenderMinY = -input.adjacentFenderLipDepthMm;

  const samples: HingeSweepSample[] = [];
  let minClearanceMm = 999;
  let worstAngleDeg = 0;
  let maxNoseDiveForwardMm = 0;

  for (let ang = 0; ang <= maxAng; ang += 5) {
    const rad = (ang * Math.PI) / 180;
    const c = Math.cos(rad);
    const s = Math.sin(rad);

    // Outer skin corner position
    const rx0 = 0 - px;
    const ry0 = 0 - py;
    const outerX = px + rx0 * c - ry0 * s;
    const outerY = py + rx0 * s + ry0 * c;

    if (-outerX > maxNoseDiveForwardMm) {
      maxNoseDiveForwardMm = -outerX;
    }

    // Closest signed clearance from leading edge points to fender lip segment (x = -gap, y in [fenderMinY, 0])
    let stepMinClear = 999;
    for (const [tx, ty] of testPts) {
      const rx = tx - px;
      const ry = ty - py;
      const xNew = px + rx * c - ry * s;
      const yNew = py + rx * s + ry * c;

      // If yNew is within the fender lip vertical zone (or slightly behind it), check horizontal clearance to x = -gap
      if (yNew <= 2 && yNew >= fenderMinY - 4) {
        const horizClear = xNew - fenderX;
        if (horizClear < stepMinClear) stepMinClear = horizClear;
      } else {
        // Point has swung clear outside (yNew > 2) or deeper inside; compute Euclidean distance to nearest fender lip endpoint
        const clampedY = Math.max(fenderMinY, Math.min(0, yNew));
        const d = Math.hypot(xNew - fenderX, yNew - clampedY);
        const signedD = xNew < fenderX && yNew < 0 ? -d : d;
        if (signedD < stepMinClear) stepMinClear = signedD;
      }
    }

    if (stepMinClear < minClearanceMm) {
      minClearanceMm = stepMinClear;
      worstAngleDeg = ang;
    }

    samples.push({
      angleDeg: ang,
      leadingEdgeXMm: outerX,
      leadingEdgeYMm: outerY,
      clearanceToFenderMm: stepMinClear,
    });
  }

  const collisionDetected = minClearanceMm < 0.8;
  const recommendedMinShutGapMm = Math.max(3.0, maxNoseDiveForwardMm + 2.0);
  // Rough guidance on moving pivot forward (more negative X) to cancel nose-dive
  const recommendedPivotRearwardMaxMm = Math.round(px - Math.max(0, 2.0 - minClearanceMm) * 1.4);

  const warnings: string[] = [];
  const notes: string[] = [];

  if (collisionDetected) {
    warnings.push(
      `Panel leading edge crashes into the adjacent fender/pillar lip at ~${worstAngleDeg}° open (min clearance ${minClearanceMm.toFixed(1)} mm)! Move hinge pivot forward toward/ahead of the shut line, reduce inward depth, or switch to a swan-neck hinge.`
    );
  } else if (minClearanceMm < 2.0) {
    warnings.push(
      `Tight swing clearance (${minClearanceMm.toFixed(1)} mm at ${worstAngleDeg}°) — paint buildup or door sag could cause edge chipping. Aim for ≥ 2.5 mm minimum swing clearance.`
    );
  }

  if (input.architecture === 'suicide-rear-hinge') {
    warnings.push(
      `Suicide doors MUST include positive mechanical safety deadbolts / pin-locks (engaged when ignition is ON or above 5 mph) plus check-straps so wind load cannot rip the door open.`
    );
  }

  notes.push(
    `Peak forward nose-dive of outer corner: ${maxNoseDiveForwardMm.toFixed(1)} mm. Moving the hinge pin closer to the outer skin or forward of the shut line (gooseneck style) dramatically reduces nose-dive.`
  );
  notes.push(
    `Mock up hinge pivot points in 3 mm ply/cardboard or tack-welded scrap straps and sweep full 0–${maxAng}° travel BEFORE final welding A/B-pillar backing plates.`
  );

  return {
    samples,
    minClearanceMm,
    worstAngleDeg,
    collisionDetected,
    maxNoseDiveForwardMm,
    recommendedPivotRearwardMaxMm,
    recommendedMinShutGapMm,
    warnings,
    notes,
  };
}

// ----------------------------------------------------------------------------
// COMBINED PERSISTED STATE FOR GROUPS 10 & 11 (REFS 44–52)
// ----------------------------------------------------------------------------

export interface EngineChassisToolsState {
  compressionQuench: CompressionQuenchInput;
  injectorFuelPump: InjectorFuelPumpInput;
  pulleyBeltDrive: PulleyBeltDriveInput;
  camValveShim: CamValveShimInput;
  bellhousingAdapter: BellhousingAdapterInput;
  coiloverShockMount: CoiloverShockMountInput;
  exhaustHelmholtz: ExhaustHelmholtzInput;
  steeringColumnUJoint: SteeringColumnUJointInput;
  hingeSwingClearance: HingeSwingClearanceInput;
}

export function createDefaultEngineChassisToolsState(): EngineChassisToolsState {
  return {
    compressionQuench: { ...COMPRESSION_PRESETS['honda-k24-na'] },
    injectorFuelPump: { ...INJECTOR_PRESETS['turbo-450hp-petrol'] },
    pulleyBeltDrive: {
      ...PULLEY_BELT_PRESETS['3-pulley-swap'],
      pulleys: PULLEY_BELT_PRESETS['3-pulley-swap'].pulleys.map((p) => ({ ...p })),
    },
    camValveShim: {
      ...CAM_SHIM_PRESETS['dohc-4cyl-shim'],
      shimRows: CAM_SHIM_PRESETS['dohc-4cyl-shim'].shimRows.map((r) => ({ ...r })),
    },
    bellhousingAdapter: createDefaultBellhousingInput(),
    coiloverShockMount: { ...COILOVER_PRESETS['double-wishbone-front'] },
    exhaustHelmholtz: { ...EXHAUST_HELMHOLTZ_PRESETS['v8-dual-2100rpm'] },
    steeringColumnUJoint: { ...STEERING_COLUMN_PRESETS['3joint-v8-header-dodge'] },
    hingeSwingClearance: { ...HINGE_SWING_PRESETS['concealed-door-hinge'] },
  };
}
