// ============================================================================
// FIRST-PRINCIPLES MOTORSPORT BRAKE SYSTEM, PEDAL BOX & ROTOR THERMAL ENGINE
// Hydraulics, Annular Effective Radius, Limpert Ideal Parabolic Bias Curve,
// Pedal Travel / Swept Volume, Master Cylinder Matrix & Rotor Fade Thermal Rise
// ============================================================================

import type { CarProfile } from './carProfileStorage';

export const G_BRAKE = 9.80665; // ISO gravity (m/s^2)
export const CAST_IRON_CP_J_KGK = 460; // Grey cast iron specific heat capacity J/(kg*K)
export const ROTOR_HEAT_PARTITION_ALPHA = 0.88; // Limpert rotor heat absorption fraction (vs pad/caliper)
export const BAR_TO_PSI = 14.5037738;
export const N_TO_LBF = 0.224808943;

export const STANDARD_MC_BORES_IN = [
  { label: '0.625" (5/8")', value: 0.625 },
  { label: '0.700"', value: 0.7 },
  { label: '0.750" (3/4")', value: 0.75 },
  { label: '0.8125" (13/16")', value: 0.8125 },
  { label: '0.875" (7/8")', value: 0.875 },
  { label: '0.9375" (15/16")', value: 0.9375 },
  { label: '1.000" (1")', value: 1.0 },
];

export interface CaliperPreset {
  id: string;
  label: string;
  axle: 'front' | 'rear' | 'both';
  pistonsPerSide: number;
  pistonDiaMm: number;
  padRadialHeightMm: number;
  notes: string;
}

export const CALIPER_PRESETS: CaliperPreset[] = [
  {
    id: 'ap-cp5040-4pot',
    label: 'AP Racing 4-Pot (41.3 / 38.1 avg 39.7 mm)',
    axle: 'front',
    pistonsPerSide: 2,
    pistonDiaMm: 39.7,
    padRadialHeightMm: 46,
    notes: 'Classic Gr.4 / tarmac rally 4-piston opposed',
  },
  {
    id: 'wilwood-midilite-4pot',
    label: 'Wilwood Midilite 4-Pot (38.1 mm)',
    axle: 'front',
    pistonsPerSide: 2,
    pistonDiaMm: 38.1,
    padRadialHeightMm: 44,
    notes: '1.50" × 4 opposed pistons · clubman standard',
  },
  {
    id: 'brembo-4pot-40',
    label: 'Brembo 4-Pot Radial (40 mm)',
    axle: 'front',
    pistonsPerSide: 2,
    pistonDiaMm: 40.0,
    padRadialHeightMm: 48,
    notes: 'High-stiffness monobloc / radial 4-pot',
  },
  {
    id: 'ap-6pot-34',
    label: 'AP / Alcon 6-Pot Track (34 mm eq.)',
    axle: 'front',
    pistonsPerSide: 3,
    pistonDiaMm: 34.0,
    padRadialHeightMm: 50,
    notes: '3 pistons per side for Ø315–355 mm discs',
  },
  {
    id: 'ford-m16-2pot',
    label: 'Ford M16 / Princess 2-Pot Iron (54 mm)',
    axle: 'front',
    pistonsPerSide: 1,
    pistonDiaMm: 54.0,
    padRadialHeightMm: 44,
    notes: 'Historic Escort Mk1/Mk2 standard opposed 2-pot',
  },
  {
    id: 'sierra-cosworth-rear',
    label: 'Ford Sierra / Golf Rear Slider (43 mm)',
    axle: 'rear',
    pistonsPerSide: 1,
    pistonDiaMm: 43.0,
    padRadialHeightMm: 38,
    notes: 'Single-piston sliding caliper w/ handbrake',
  },
  {
    id: 'wilwood-powerlite-rear',
    label: 'Wilwood Powerlite / AP 2-Pot Rear (34.9 mm)',
    axle: 'rear',
    pistonsPerSide: 1,
    pistonDiaMm: 34.9,
    padRadialHeightMm: 38,
    notes: 'Lightweight 1.375" opposed motorsport rear',
  },
  {
    id: 'ap-4pot-rear-31',
    label: 'AP Racing 4-Pot Rear (31.8 mm)',
    axle: 'rear',
    pistonsPerSide: 2,
    pistonDiaMm: 31.8,
    padRadialHeightMm: 40,
    notes: '1.25" × 4 opposed rear track caliper',
  },
];

export interface PadCompoundPreset {
  id: string;
  label: string;
  mu: number;
  maxTempC: number;
  notes: string;
}

export const PAD_COMPOUND_PRESETS: PadCompoundPreset[] = [
  { id: 'fast-road', label: 'Fast Road (μ 0.40)', mu: 0.4, maxTempC: 450, notes: 'Cold bite, low dust' },
  { id: 'ferodo-ds2500', label: 'Club Track / DS2500 (μ 0.46)', mu: 0.46, maxTempC: 550, notes: 'Dual-duty fast road & trackday' },
  { id: 'ds3000-mintex1155', label: 'Rally / Race DS3000 / M1155 (μ 0.52)', mu: 0.52, maxTempC: 680, notes: 'High bite tarmac rally & circuit' },
  { id: 'endurance-sinter', label: 'Endurance Ceramic / Carbon (μ 0.56)', mu: 0.56, maxTempC: 780, notes: 'High thermal stability' },
];

export interface BrakeSystemInput {
  // Vehicle & Tyre Parameters
  vehicleMassKg: number;
  staticFrontPct: number;
  cgHeightMm: number;
  wheelbaseMm: number;
  tireRadiusMm: number;
  tireMuPeak: number;
  targetDecelG: number;

  // Pedal Box & Dual Master Cylinders
  pedalRatio: number; // Mechanical ratio L_pedal / L_pushrod (e.g. 5.8)
  pedalForceN: number; // Driver test pedal input force (N), e.g. 400 N (~90 lbf)
  balanceBarFrontPct: number; // % pushrod force to front MC (38..65)
  frontMcDiaIn: number;
  rearMcDiaIn: number;
  padKnockbackMm: number; // Combined clearance per pad face before contact (e.g. 0.25 mm)
  complianceMultiplier: number; // Hydraulic hose/caliper/pad deflection factor (1.35 braided, 1.75 rubber)

  // Front Brakes
  frontPistonsPerSide: number;
  frontPistonDiaMm: number;
  frontDiscDiaMm: number;
  frontPadHeightMm: number;
  frontDiscEdgeClearMm: number;
  frontPadMu: number;
  frontRotorMassKg: number; // Single front rotor mass (kg)

  // Rear Brakes
  rearPistonsPerSide: number;
  rearPistonDiaMm: number;
  rearDiscDiaMm: number;
  rearPadHeightMm: number;
  rearDiscEdgeClearMm: number;
  rearPadMu: number;
  rearRotorMassKg: number; // Single rear rotor mass (kg)

  // Thermal Test Scenario
  thermalStartKmh: number; // e.g. 160 km/h (100 mph)
  thermalEndKmh: number; // e.g. 60 km/h (apex speed)
  repeatedStopsCount: number; // Consecutive heavy stops on circuit/stage
  ambientTempC: number; // Starting rotor ambient temp (degC)
  coolingRetentionPerStop: number; // Fraction of heat retained between successive heavy stops (0.55..0.85)
}

export interface BrakeForceCurvePoint {
  decelG: number;
  idealFrontForceN: number;
  idealRearForceN: number;
  actualFrontForceN: number;
  actualRearForceN: number;
  idealFrontPct: number;
  actualFrontPct: number;
  frontDynLoadKg: number;
  rearDynLoadKg: number;
}

export interface MasterCylinderComboEval {
  frontMcIn: number;
  rearMcIn: number;
  actualFrontBiasPct: number;
  biasMarginAtTargetPct: number;
  pedalForce1G_N: number;
  pedalTravel1G_Mm: number;
  status: 'optimal' | 'front-safe' | 'rear-lock-risk';
}

export interface BrakeSystemResult {
  // Effective Annular Radii (exact uniform-pressure annulus formula)
  frontEffRadiusMm: number;
  rearEffRadiusMm: number;
  frontPistonAreaOneSideMm2: number;
  rearPistonAreaOneSideMm2: number;

  // Hydraulic Line Pressures at input pedalForceN
  frontLineBar: number;
  rearLineBar: number;
  frontLinePsi: number;
  rearLinePsi: number;
  frontClampPerWheelN: number;
  rearClampPerWheelN: number;

  // Axle Torques & Braking Forces at input pedalForceN
  frontAxleTorqueNm: number;
  rearAxleTorqueNm: number;
  frontAxleForceN: number;
  rearAxleForceN: number;
  totalBrakeForceN: number;

  // Bias & Deceleration Metrics
  actualFrontBiasPct: number;
  idealFrontBiasAtTargetG: number;
  biasMarginPct: number;
  achievedDecelG: number;
  pedalForceFor1G_N: number;
  pedalForceFor1G_Lbf: number;
  pedalForceAtThresholdN: number;
  thresholdDecelG: number; // Max non-locking decel G on tireMuPeak
  lockupOrder: 'Front Locks First (Safe)' | 'Balanced Near Threshold' | 'Rear Locks First (Unstable!)';

  // Pedal Travel & Hydraulic Swept Volume
  frontMcStroke1G_Mm: number;
  rearMcStroke1G_Mm: number;
  pedalTravelAt1G_Mm: number;
  pedalTravelAtThreshold_Mm: number;

  // Rotor Thermal Analysis
  singleStopEnergyKJ: number;
  frontRotorSingleStopDeltaC: number;
  rearRotorSingleStopDeltaC: number;
  frontRotorPeakRepeatedC: number;
  rearRotorPeakRepeatedC: number;

  // Curves & Recommender Matrix
  curve: BrakeForceCurvePoint[];
  mcMatrix: MasterCylinderComboEval[];
  warnings: string[];
}

export function createDefaultBrakeSystemInput(): BrakeSystemInput {
  return {
    vehicleMassKg: 1030, // 940 kg kerb + 90 kg driver/fuel
    staticFrontPct: 53,
    cgHeightMm: 455,
    wheelbaseMm: 2408,
    tireRadiusMm: 292,
    tireMuPeak: 1.22,
    targetDecelG: 1.15,

    pedalRatio: 5.8,
    pedalForceN: 400,
    balanceBarFrontPct: 52,
    frontMcDiaIn: 0.625,
    rearMcDiaIn: 0.7,
    padKnockbackMm: 0.25,
    complianceMultiplier: 1.4,

    frontPistonsPerSide: 2,
    frontPistonDiaMm: 39.7,
    frontDiscDiaMm: 285,
    frontPadHeightMm: 46,
    frontDiscEdgeClearMm: 2,
    frontPadMu: 0.48,
    frontRotorMassKg: 5.4,

    rearPistonsPerSide: 1,
    rearPistonDiaMm: 38.1,
    rearDiscDiaMm: 260,
    rearPadHeightMm: 38,
    rearDiscEdgeClearMm: 2,
    rearPadMu: 0.45,
    rearRotorMassKg: 3.6,

    thermalStartKmh: 160,
    thermalEndKmh: 60,
    repeatedStopsCount: 5,
    ambientTempC: 25,
    coolingRetentionPerStop: 0.72,
  };
}

export function syncBrakeInputFromCarProfile(
  current: BrakeSystemInput,
  car: CarProfile
): BrakeSystemInput {
  return {
    ...current,
    vehicleMassKg: Math.max(400, (car.vehicleMassKg || 940) + 90),
    staticFrontPct: Math.max(25, Math.min(75, car.staticFrontPct || 53)),
    cgHeightMm: Math.max(200, car.cgHeightMm || 455),
    wheelbaseMm: Math.max(1500, car.wheelbaseMm || 2408),
    tireRadiusMm: Math.max(200, car.tireRadiusMm || 292),
    frontDiscDiaMm: Math.max(200, car.frontDiscDiaMm || 285),
    rearDiscDiaMm: Math.max(180, car.rearDiscDiaMm || 260),
    targetDecelG: Math.max(0.5, Math.min(1.8, car.targetDecelG || 1.1)),
  };
}

/**
 * Exact uniform-pressure annular effective friction radius:
 *   R_eff = (2/3) * (R_o^3 - R_i^3) / (R_o^2 - R_i^2)
 */
export function calculateAnnularEffectiveRadiusMm(
  discDiaMm: number,
  padHeightMm: number,
  edgeClearMm = 2
): number {
  const ro = Math.max(50, discDiaMm / 2 - Math.max(0, edgeClearMm));
  const ri = Math.max(20, Math.min(ro - 8, ro - Math.max(10, padHeightMm)));
  return (2 / 3) * ((ro * ro * ro - ri * ri * ri) / (ro * ro - ri * ri));
}

function evaluateHydraulicPair(
  input: BrakeSystemInput,
  frontMcDiaIn: number,
  rearMcDiaIn: number,
  frontEffRadiusMm: number,
  rearEffRadiusMm: number,
  frontPistonAreaOneSideMm2: number,
  rearPistonAreaOneSideMm2: number
) {
  const m = Math.max(350, input.vehicleMassKg || 1000);
  const rTireM = Math.max(0.2, (input.tireRadiusMm || 292) / 1000);
  const pRatio = Math.max(3, input.pedalRatio || 5.8);
  const fPedal = Math.max(20, input.pedalForceN || 400);
  const barF = Math.max(30, Math.min(70, input.balanceBarFrontPct || 52)) / 100;
  const barR = 1 - barF;

  const totalPushrodN = fPedal * pRatio;
  const fMcArea = Math.PI * Math.pow((frontMcDiaIn * 25.4) / 2, 2);
  const rMcArea = Math.PI * Math.pow((rearMcDiaIn * 25.4) / 2, 2);

  const frontMPa = (totalPushrodN * barF) / Math.max(10, fMcArea);
  const rearMPa = (totalPushrodN * barR) / Math.max(10, rMcArea);

  const frontClampOneWheelN = frontMPa * frontPistonAreaOneSideMm2;
  const rearClampOneWheelN = rearMPa * rearPistonAreaOneSideMm2;

  // 2 pad faces per rotor * 2 wheels per axle = 4 friction faces per axle
  const frontAxleTorqueNm =
    frontClampOneWheelN * Math.max(0.2, input.frontPadMu) * 2 * (frontEffRadiusMm / 1000) * 2;
  const rearAxleTorqueNm =
    rearClampOneWheelN * Math.max(0.2, input.rearPadMu) * 2 * (rearEffRadiusMm / 1000) * 2;

  const frontAxleForceN = frontAxleTorqueNm / rTireM;
  const rearAxleForceN = rearAxleTorqueNm / rTireM;
  const totalBrakeForceN = frontAxleForceN + rearAxleForceN;
  const actualFrontBiasPct =
    totalBrakeForceN > 0 ? (frontAxleForceN / totalBrakeForceN) * 100 : 65;

  const achievedDecelG = totalBrakeForceN / (m * G_BRAKE);
  const pedalForceFor1G_N = achievedDecelG > 0.02 ? fPedal / achievedDecelG : 0;

  // Hydraulic swept volume for 2 wheels × 2 opposing faces moving padKnockbackMm
  // (total fluid volume displaced into front circuit = 2 wheels * 2 sides * A_side * knockback)
  const knockback = Math.max(0.05, input.padKnockbackMm ?? 0.25);
  const compliance = Math.max(1.0, input.complianceMultiplier ?? 1.4);
  const frontVolMm3 = 4 * frontPistonAreaOneSideMm2 * knockback * compliance;
  const rearVolMm3 = 4 * rearPistonAreaOneSideMm2 * knockback * compliance;

  const frontMcStrokeMm = frontVolMm3 / Math.max(10, fMcArea);
  const rearMcStrokeMm = rearVolMm3 / Math.max(10, rMcArea);
  // Balance bar averages front & rear MC stroke at the clevis pivot
  const avgMcStrokeMm = barF * frontMcStrokeMm + barR * rearMcStrokeMm;
  const pedalTravelAt1G_Mm = avgMcStrokeMm * pRatio;

  return {
    frontLineBar: frontMPa * 10,
    rearLineBar: rearMPa * 10,
    frontClampOneWheelN,
    rearClampOneWheelN,
    frontAxleTorqueNm,
    rearAxleTorqueNm,
    frontAxleForceN,
    rearAxleForceN,
    totalBrakeForceN,
    actualFrontBiasPct,
    achievedDecelG,
    pedalForceFor1G_N,
    frontMcStroke1G_Mm: frontMcStrokeMm,
    rearMcStroke1G_Mm: rearMcStrokeMm,
    pedalTravelAt1G_Mm,
  };
}

export function calculateBrakeSystem(input: BrakeSystemInput): BrakeSystemResult {
  const m = Math.max(350, input.vehicleMassKg || 1000);
  const weightN = m * G_BRAKE;
  const fStatic = Math.max(0.25, Math.min(0.75, (input.staticFrontPct || 53) / 100));
  const hCgM = Math.max(0.18, (input.cgHeightMm || 455) / 1000);
  const wbM = Math.max(1.4, (input.wheelbaseMm || 2408) / 1000);
  const muTire = Math.max(0.4, Math.min(2.2, input.tireMuPeak || 1.2));
  const targetG = Math.max(0.3, Math.min(1.8, input.targetDecelG || 1.15));

  const frontEffRadiusMm = calculateAnnularEffectiveRadiusMm(
    input.frontDiscDiaMm,
    input.frontPadHeightMm,
    input.frontDiscEdgeClearMm
  );
  const rearEffRadiusMm = calculateAnnularEffectiveRadiusMm(
    input.rearDiscDiaMm,
    input.rearPadHeightMm,
    input.rearDiscEdgeClearMm
  );

  const frontPistonAreaOneSideMm2 =
    Math.max(1, input.frontPistonsPerSide) *
    Math.PI *
    Math.pow(Math.max(16, input.frontPistonDiaMm || 38) / 2, 2);
  const rearPistonAreaOneSideMm2 =
    Math.max(1, input.rearPistonsPerSide) *
    Math.PI *
    Math.pow(Math.max(16, input.rearPistonDiaMm || 34) / 2, 2);

  const hyd = evaluateHydraulicPair(
    input,
    input.frontMcDiaIn,
    input.rearMcDiaIn,
    frontEffRadiusMm,
    rearEffRadiusMm,
    frontPistonAreaOneSideMm2,
    rearPistonAreaOneSideMm2
  );

  const idealFrontFracAtG = (g: number) =>
    Math.min(0.94, Math.max(0.15, fStatic + (g * hCgM) / wbM));
  const idealFrontBiasAtTargetG = idealFrontFracAtG(targetG) * 100;
  const biasMarginPct = hyd.actualFrontBiasPct - idealFrontBiasAtTargetG;

  // Exact analytical threshold deceleration G on tireMuPeak before first axle locks:
  // Front lock: beta_act * a_g = mu * (fStatic + a_g * hCg/wb) => a_g_front = (mu * fStatic) / (beta_act - mu * hCg/wb)
  // Rear lock:  (1 - beta_act) * a_g = mu * (1 - fStatic - a_g * hCg/wb) => a_g_rear = (mu * (1 - fStatic)) / ((1 - beta_act) + mu * hCg/wb)
  const betaAct = hyd.actualFrontBiasPct / 100;
  const cgRatio = hCgM / wbM;
  const denomFront = betaAct - muTire * cgRatio;
  const gFrontLock = denomFront > 0.02 ? (muTire * fStatic) / denomFront : muTire * 2;
  const gRearLock = (muTire * (1 - fStatic)) / (1 - betaAct + muTire * cgRatio);
  const thresholdDecelG = Math.max(0.1, Math.min(muTire, gFrontLock, gRearLock));

  const pedalForceAtThresholdN = hyd.pedalForceFor1G_N * thresholdDecelG;
  const pedalTravelAtThreshold_Mm =
    hyd.pedalTravelAt1G_Mm * Math.min(1.5, Math.max(0.7, 0.75 + 0.25 * thresholdDecelG));

  let lockupOrder: BrakeSystemResult['lockupOrder'] = 'Front Locks First (Safe)';
  if (biasMarginPct < -1.5) {
    lockupOrder = 'Rear Locks First (Unstable!)';
  } else if (biasMarginPct <= 3.5) {
    lockupOrder = 'Balanced Near Threshold';
  }

  // Generate Limpert ideal parabolic front-vs-rear curve from 0.0 to 1.5 g
  const curve: BrakeForceCurvePoint[] = [];
  for (let i = 0; i <= 15; i++) {
    const g = Number((i * 0.1).toFixed(1));
    const idealFrac = idealFrontFracAtG(g);
    const totalF = weightN * g;
    const dynFrontKg = m * idealFrac;
    curve.push({
      decelG: g,
      idealFrontForceN: totalF * idealFrac,
      idealRearForceN: totalF * (1 - idealFrac),
      actualFrontForceN: totalF * betaAct,
      actualRearForceN: totalF * (1 - betaAct),
      idealFrontPct: Number((idealFrac * 100).toFixed(1)),
      actualFrontPct: Number(hyd.actualFrontBiasPct.toFixed(1)),
      frontDynLoadKg: Math.round(dynFrontKg),
      rearDynLoadKg: Math.round(Math.max(0, m - dynFrontKg)),
    });
  }

  // Rotor Thermal Energy & Temperature Rise
  const v1 = Math.max(0, (input.thermalStartKmh || 160) / 3.6);
  const v2 = Math.max(0, Math.min(v1, (input.thermalEndKmh || 60) / 3.6));
  const singleStopEnergyJ = 0.5 * m * (v1 * v1 - v2 * v2);
  const frontSingleRotorJ =
    singleStopEnergyJ * betaAct * ROTOR_HEAT_PARTITION_ALPHA * 0.5;
  const rearSingleRotorJ =
    singleStopEnergyJ * (1 - betaAct) * ROTOR_HEAT_PARTITION_ALPHA * 0.5;

  const frontRotorSingleStopDeltaC =
    frontSingleRotorJ / (Math.max(1.5, input.frontRotorMassKg || 5.4) * CAST_IRON_CP_J_KGK);
  const rearRotorSingleStopDeltaC =
    rearSingleRotorJ / (Math.max(1.0, input.rearRotorMassKg || 3.6) * CAST_IRON_CP_J_KGK);

  // Geometric series thermal accumulation over N repeated heavy stops with inter-stop retention r
  const nStops = Math.max(1, Math.min(20, Math.round(input.repeatedStopsCount || 5)));
  const rRet = Math.max(0.2, Math.min(0.95, input.coolingRetentionPerStop ?? 0.72));
  const accumFactor = (1 - Math.pow(rRet, nStops)) / (1 - rRet);
  const amb = input.ambientTempC ?? 25;
  const frontRotorPeakRepeatedC = amb + frontRotorSingleStopDeltaC * accumFactor;
  const rearRotorPeakRepeatedC = amb + rearRotorSingleStopDeltaC * accumFactor;

  // Standard Master Cylinder Bore Combo Recommender Matrix
  const bores = [0.625, 0.7, 0.75, 0.8125];
  const mcMatrix: MasterCylinderComboEval[] = [];
  for (const fMc of bores) {
    for (const rMc of bores) {
      const ev = evaluateHydraulicPair(
        input,
        fMc,
        rMc,
        frontEffRadiusMm,
        rearEffRadiusMm,
        frontPistonAreaOneSideMm2,
        rearPistonAreaOneSideMm2
      );
      const margin = ev.actualFrontBiasPct - idealFrontBiasAtTargetG;
      const status: MasterCylinderComboEval['status'] =
        margin < -1.5
          ? 'rear-lock-risk'
          : margin <= 4.0 && ev.pedalForceFor1G_N >= 220 && ev.pedalForceFor1G_N <= 520
          ? 'optimal'
          : 'front-safe';
      mcMatrix.push({
        frontMcIn: fMc,
        rearMcIn: rMc,
        actualFrontBiasPct: ev.actualFrontBiasPct,
        biasMarginAtTargetPct: margin,
        pedalForce1G_N: ev.pedalForceFor1G_N,
        pedalTravel1G_Mm: ev.pedalTravelAt1G_Mm,
        status,
      });
    }
  }

  const warnings: string[] = [];
  if (biasMarginPct < -1.5) {
    warnings.push(
      `Rear-first lockup risk: actual front bias (${hyd.actualFrontBiasPct.toFixed(1)}%) is ${Math.abs(biasMarginPct).toFixed(1)}% below the ideal dynamic front load (${idealFrontBiasAtTargetG.toFixed(1)}%) at ${targetG.toFixed(2)}g. Fit a larger rear MC bore, smaller front MC bore, or bias balance bar forward.`
    );
  } else if (biasMarginPct > 9) {
    warnings.push(
      `Excessive front bias (+${biasMarginPct.toFixed(1)}% over ideal at ${targetG.toFixed(2)}g): rear axle is under-utilised, limiting threshold deceleration to ${thresholdDecelG.toFixed(2)}g (vs ${muTire.toFixed(2)}g tyre grip).`
    );
  }
  if (hyd.pedalForceFor1G_N > 550) {
    warnings.push(
      `High unassisted pedal effort (${Math.round(hyd.pedalForceFor1G_N)} N / ${Math.round(hyd.pedalForceFor1G_N * N_TO_LBF)} lbf for 1.0g). Drop master cylinder bore size or raise pedal ratio.`
    );
  } else if (hyd.pedalForceFor1G_N < 180) {
    warnings.push(
      `Very light pedal (${Math.round(hyd.pedalForceFor1G_N)} N for 1.0g) with ${hyd.pedalTravelAt1G_Mm.toFixed(0)} mm estimated travel — consider stepping up master cylinder bores for firmer modulation.`
    );
  }
  if (frontRotorPeakRepeatedC > 620) {
    warnings.push(
      `High front rotor thermal load (~${Math.round(frontRotorPeakRepeatedC)} °C after ${nStops} stops): requires high-temp race pads (>650 °C) and active brake ducting.`
    );
  }

  return {
    frontEffRadiusMm,
    rearEffRadiusMm,
    frontPistonAreaOneSideMm2,
    rearPistonAreaOneSideMm2,
    frontLineBar: hyd.frontLineBar,
    rearLineBar: hyd.rearLineBar,
    frontLinePsi: hyd.frontLineBar * BAR_TO_PSI,
    rearLinePsi: hyd.rearLineBar * BAR_TO_PSI,
    frontClampPerWheelN: hyd.frontClampOneWheelN,
    rearClampPerWheelN: hyd.rearClampOneWheelN,
    frontAxleTorqueNm: hyd.frontAxleTorqueNm,
    rearAxleTorqueNm: hyd.rearAxleTorqueNm,
    frontAxleForceN: hyd.frontAxleForceN,
    rearAxleForceN: hyd.rearAxleForceN,
    totalBrakeForceN: hyd.totalBrakeForceN,
    actualFrontBiasPct: hyd.actualFrontBiasPct,
    idealFrontBiasAtTargetG,
    biasMarginPct,
    achievedDecelG: hyd.achievedDecelG,
    pedalForceFor1G_N: hyd.pedalForceFor1G_N,
    pedalForceFor1G_Lbf: hyd.pedalForceFor1G_N * N_TO_LBF,
    pedalForceAtThresholdN,
    thresholdDecelG,
    lockupOrder,
    frontMcStroke1G_Mm: hyd.frontMcStroke1G_Mm,
    rearMcStroke1G_Mm: hyd.rearMcStroke1G_Mm,
    pedalTravelAt1G_Mm: hyd.pedalTravelAt1G_Mm,
    pedalTravelAtThreshold_Mm,
    singleStopEnergyKJ: singleStopEnergyJ / 1000,
    frontRotorSingleStopDeltaC,
    rearRotorSingleStopDeltaC,
    frontRotorPeakRepeatedC,
    rearRotorPeakRepeatedC,
    curve,
    mcMatrix,
    warnings,
  };
}
