import { UnitSystem } from '../types/engineering';

export type RaceRallyRefToolId =
  | 'gearbox-ratios'
  | 'brake-bias'
  | 'ride-arb-corners'
  | 'steering-rosejoints'
  | 'cg-weight-balance'
  | 'tube-stiffness'
  | 'an-fuel-exhaust'
  | 'fia-harness-cage';

// ============================================================================
// 5. GEARBOX RATIOS, FINAL DRIVE & SPEED-IN-GEAR CALCULATOR
// ============================================================================

export interface GearboxPreset {
  id: string;
  name: string;
  ratios: number[];
  defaultDiff: number;
  notes: string;
}

export const GEARBOX_PRESETS: GearboxPreset[] = [
  {
    id: 'ford-type9-std',
    name: 'Ford Type 9 (Standard 5-Spd)',
    ratios: [3.65, 1.97, 1.37, 1.0, 0.82],
    defaultDiff: 3.89,
    notes: 'Classic Sierra/Escort conversion · Wide 1st–2nd gap',
  },
  {
    id: 'ford-type9-sccr',
    name: 'Quaife / Tran-X Type 9 SCCR',
    ratios: [2.39, 1.69, 1.21, 1.0, 0.87],
    defaultDiff: 4.44,
    notes: 'Clubman rally/race straight-cut close ratio',
  },
  {
    id: 'bgh-type9-e2',
    name: 'BGH Geartech Type 9 E2 (2.0 Long 1st)',
    ratios: [2.98, 1.97, 1.37, 1.0, 0.82],
    defaultDiff: 3.89,
    notes: 'BGH E2 Road · 3rd-gen helical · 145/145 Std or 240/200 HD · Opt 0.89 5th (+£250)',
  },
  {
    id: 'bgh-type9-e6',
    name: 'BGH Geartech Type 9 E6 (Road & Track 2.8)',
    ratios: [2.75, 1.81, 1.26, 1.0, 0.85],
    defaultDiff: 4.11,
    notes: 'BGH E6 Road & Track · 260 bhp/220 lb-ft HD · Opt 5th: 0.825/0.85/0.87/0.89',
  },
  {
    id: 'bgh-type9-e7',
    name: 'BGH Geartech Type 9 E7 (Pro 2.8 Sporting Close)',
    ratios: [2.66, 1.75, 1.26, 1.0, 0.84],
    defaultDiff: 4.11,
    notes: 'BGH E7 Pro Road & Track · 280 bhp/250 lb-ft HD · Opt 1st: 2.66/2.75 · Opt 5th: 0.82/0.84/0.86/0.89',
  },
  {
    id: 'bgh-type9-e8',
    name: 'BGH Geartech Type 9 E8 (HD Synchro 3rd/4th)',
    ratios: [2.66, 1.75, 1.26, 1.0, 0.82],
    defaultDiff: 4.11,
    notes: 'BGH E8 Pro Track & Road · HD 3rd/4th synchro · 280 bhp/250 lb-ft HD · Opt 1st: 2.66/2.75 · Opt 5th: 0.82/0.84/0.86/0.89',
  },
  {
    id: 'rocket-4spd-rally',
    name: 'Ford Rocket 4-Spd Rally (2.48)',
    ratios: [2.48, 1.69, 1.21, 1.0],
    defaultDiff: 4.63,
    notes: 'Escort Mk1/Mk2 Gr.4 tarmac/gravel staple',
  },
  {
    id: 'quaife-60g-6spd',
    name: 'Quaife 60G 6-Spd Sequential',
    ratios: [2.4, 1.84, 1.482, 1.26, 1.095, 1.0],
    defaultDiff: 4.7,
    notes: 'Tight rally/circuit sequential ratios · 1:1 6th',
  },
  {
    id: 'tremec-t5-wc',
    name: 'Tremec T5 World Class (V8/LS)',
    ratios: [2.95, 1.94, 1.34, 1.0, 0.63],
    defaultDiff: 3.73,
    notes: 'Popular RWD V8 swap box · tall 0.63 cruise overdrive',
  },
  {
    id: 'subaru-sti-6spd',
    name: 'Subaru STI 6-Spd (TY85)',
    ratios: [3.636, 2.375, 1.761, 1.346, 0.971, 0.756],
    defaultDiff: 3.9,
    notes: 'AWD rally tarmac/gravel 6-speed',
  },
];

export interface GearboxInput {
  presetId: string;
  ratios: number[]; // 4 to 6 gears
  finalDrive: number;
  tireWidthMm: number;
  tireAspectPct: number;
  rimDiaIn: number;
  redlineRpm: number;
  shiftRpm: number;
  engineTorqueNm: number;
}

export interface GearSpeedRow {
  gear: number;
  ratio: number;
  overallRatio: number;
  speedAtShiftKmh: number;
  speedAtRedlineKmh: number;
  speedAtRedlineMph: number;
  rpmAfterUpshift: number | null; // RPM landed in next gear when shifting at shiftRpm
  rpmDrop: number | null;
  wheelTorqueNm: number;
}

export interface GearboxResult {
  tireDiaMm: number;
  tireCircMm: number;
  rows: GearSpeedRow[];
  topSpeedKmh: number;
  topSpeedMph: number;
  rpmAt100KmhTopGear: number;
  rpmAt70MphTopGear: number;
}

export function calculateGearbox(input: GearboxInput): GearboxResult {
  const w = Math.max(125, input.tireWidthMm || 205);
  const asp = Math.max(25, Math.min(85, input.tireAspectPct || 60));
  const rimMm = Math.max(10, input.rimDiaIn || 13) * 25.4;
  const sidewallMm = w * (asp / 100);
  const tireDiaMm = rimMm + 2 * sidewallMm;
  // ~97% loaded rolling radius factor
  const tireCircMm = Math.PI * tireDiaMm * 0.97;
  const diff = Math.max(2.0, input.finalDrive || 4.11);
  const redline = Math.max(3000, input.redlineRpm || 7500);
  const shift = Math.max(2500, Math.min(redline, input.shiftRpm || 7200));
  const torque = Math.max(50, input.engineTorqueNm || 210);

  const validRatios = input.ratios.filter((r) => Number.isFinite(r) && r > 0.3);
  const speedKmh = (rpm: number, gearRatio: number) =>
    ((rpm / (gearRatio * diff)) * (tireCircMm / 1_000_000) * 60);

  const rows: GearSpeedRow[] = validRatios.map((ratio, i) => {
    const overallRatio = ratio * diff;
    const speedAtShiftKmh = speedKmh(shift, ratio);
    const speedAtRedlineKmh = speedKmh(redline, ratio);
    const nextRatio = validRatios[i + 1];
    const rpmAfterUpshift = nextRatio ? Math.round(shift * (nextRatio / ratio)) : null;
    const rpmDrop = rpmAfterUpshift !== null ? shift - rpmAfterUpshift : null;
    const wheelTorqueNm = torque * overallRatio * 0.88; // ~12% drivetrain loss
    return {
      gear: i + 1,
      ratio,
      overallRatio,
      speedAtShiftKmh,
      speedAtRedlineKmh,
      speedAtRedlineMph: speedAtRedlineKmh * 0.621371,
      rpmAfterUpshift,
      rpmDrop,
      wheelTorqueNm,
    };
  });

  const top = rows[rows.length - 1];
  const topRatio = top ? top.ratio : 1.0;
  const rpmPerKmhTop = (topRatio * diff) / ((tireCircMm / 1_000_000) * 60);

  return {
    tireDiaMm,
    tireCircMm,
    rows,
    topSpeedKmh: top ? top.speedAtRedlineKmh : 0,
    topSpeedMph: top ? top.speedAtRedlineMph : 0,
    rpmAt100KmhTopGear: Math.round(100 * rpmPerKmhTop),
    rpmAt70MphTopGear: Math.round(112.654 * rpmPerKmhTop),
  };
}

// ============================================================================
// 6. BRAKE BIAS, DUAL MASTER CYLINDER & PEDAL BOX CALCULATOR
// ============================================================================

export interface BrakeBiasInput {
  vehicleMassKg: number;
  staticFrontPct: number;
  cgHeightMm: number;
  wheelbaseMm: number;
  tireRadiusMm: number;
  pedalRatio: number;
  pedalForceN: number;
  balanceBarFrontPct: number; // 40–65% mechanical bias to front MC
  frontMcDiaIn: number; // 0.625, 0.700, 0.750...
  rearMcDiaIn: number;
  frontPistonsPerSide: number; // opposing pistons on ONE side (2 for 4-pot)
  frontPistonDiaMm: number;
  frontDiscDiaMm: number;
  frontPadMu: number;
  rearPistonsPerSide: number; // 1 for 2-pot, 2 for 4-pot
  rearPistonDiaMm: number;
  rearDiscDiaMm: number;
  rearPadMu: number;
  targetDecelG: number;
}

export interface BrakeCurvePoint {
  decelG: number;
  idealFrontPct: number;
  actualFrontPct: number;
  frontDynWeightKg: number;
  rearDynWeightKg: number;
}

export interface BrakeBiasResult {
  frontLineBar: number;
  rearLineBar: number;
  frontLinePsi: number;
  rearLinePsi: number;
  frontTorqueNm: number; // total axle (both wheels)
  rearTorqueNm: number; // total axle (both wheels)
  actualFrontBiasPct: number;
  idealFrontBiasAtTargetG: number;
  achievedDecelG: number;
  pedalForceFor1G_N: number;
  lockupOrder: 'Front Locks First (Safe)' | 'Balanced Near Threshold' | 'Rear Locks First (Unstable!)';
  curve: BrakeCurvePoint[];
  warnings: string[];
}

export function calculateBrakeBias(input: BrakeBiasInput): BrakeBiasResult {
  const m = Math.max(400, input.vehicleMassKg || 950);
  const fStatic = Math.max(30, Math.min(75, input.staticFrontPct || 53)) / 100;
  const hCg = Math.max(200, input.cgHeightMm || 455);
  const wb = Math.max(1500, input.wheelbaseMm || 2408);
  const rTireM = Math.max(0.2, (input.tireRadiusMm || 295) / 1000);

  const pRatio = Math.max(3, input.pedalRatio || 5.5);
  const fPedal = Math.max(50, input.pedalForceN || 400);
  const barF = Math.max(35, Math.min(68, input.balanceBarFrontPct || 52)) / 100;
  const barR = 1 - barF;

  const totalPushrodForceN = fPedal * pRatio;
  const frontMcAreaMm2 = Math.PI * Math.pow((input.frontMcDiaIn * 25.4) / 2, 2);
  const rearMcAreaMm2 = Math.PI * Math.pow((input.rearMcDiaIn * 25.4) / 2, 2);

  // Pressure in MPa (N/mm²), then *10 for bar
  const frontMPa = (totalPushrodForceN * barF) / Math.max(10, frontMcAreaMm2);
  const rearMPa = (totalPushrodForceN * barR) / Math.max(10, rearMcAreaMm2);
  const frontLineBar = frontMPa * 10;
  const rearLineBar = rearMPa * 10;

  // Caliper clamp force per wheel (fixed caliper: pistons on one side apply force N, reacted by opposite side -> 2 friction faces)
  const frontPistonAreaOneSideMm2 =
    Math.max(1, input.frontPistonsPerSide) *
    Math.PI *
    Math.pow((input.frontPistonDiaMm || 38) / 2, 2);
  const rearPistonAreaOneSideMm2 =
    Math.max(1, input.rearPistonsPerSide) *
    Math.PI *
    Math.pow((input.rearPistonDiaMm || 34) / 2, 2);

  const frontClampOneWheelN = frontMPa * frontPistonAreaOneSideMm2;
  const rearClampOneWheelN = rearMPa * rearPistonAreaOneSideMm2;

  // Effective radius ~ (DiscDia/2 - 22mm pad half-height)
  const rEffFrontM = Math.max(0.06, ((input.frontDiscDiaMm || 285) / 2 - 22) / 1000);
  const rEffRearM = Math.max(0.055, ((input.rearDiscDiaMm || 260) / 2 - 20) / 1000);

  // 2 pad faces per rotor × 2 wheels per axle = 4 friction faces per axle
  const frontTorqueNm = frontClampOneWheelN * (input.frontPadMu || 0.48) * 2 * rEffFrontM * 2;
  const rearTorqueNm = rearClampOneWheelN * (input.rearPadMu || 0.45) * 2 * rEffRearM * 2;
  const totalTorqueNm = frontTorqueNm + rearTorqueNm;
  const actualFrontBiasPct = totalTorqueNm > 0 ? (frontTorqueNm / totalTorqueNm) * 100 : 65;

  const totalBrakeForceN = totalTorqueNm / rTireM;
  const achievedDecelG = totalBrakeForceN / (m * 9.81);
  const pedalForceFor1G_N = achievedDecelG > 0.05 ? fPedal / achievedDecelG : 0;

  const targetG = Math.max(0.3, Math.min(1.8, input.targetDecelG || 1.1));
  const idealAtG = (g: number) => Math.min(92, (fStatic + (g * hCg) / wb) * 100);
  const idealFrontBiasAtTargetG = idealAtG(targetG);

  const curve: BrakeCurvePoint[] = [];
  for (let g = 0.2; g <= 1.41; g += 0.2) {
    const gRound = Number(g.toFixed(1));
    const dynF = m * (fStatic + (gRound * hCg) / wb);
    curve.push({
      decelG: gRound,
      idealFrontPct: Number(idealAtG(gRound).toFixed(1)),
      actualFrontPct: Number(actualFrontBiasPct.toFixed(1)),
      frontDynWeightKg: Math.round(dynF),
      rearDynWeightKg: Math.round(Math.max(0, m - dynF)),
    });
  }

  const biasMargin = actualFrontBiasPct - idealFrontBiasAtTargetG;
  let lockupOrder: BrakeBiasResult['lockupOrder'] = 'Front Locks First (Safe)';
  const warnings: string[] = [];

  if (biasMargin < -1.5) {
    lockupOrder = 'Rear Locks First (Unstable!)';
    warnings.push(
      `Actual front bias (${actualFrontBiasPct.toFixed(1)}%) is BELOW the ideal dynamic front load (${idealFrontBiasAtTargetG.toFixed(1)}%) at ${targetG}g. Rear wheels will lock first and cause spin! Fit a larger rear master cylinder, smaller front MC, or wind balance bar forward.`
    );
  } else if (biasMargin <= 3.5) {
    lockupOrder = 'Balanced Near Threshold';
  }

  if (pedalForceFor1G_N > 550) {
    warnings.push(
      `High pedal effort (${Math.round(pedalForceFor1G_N)} N / ${Math.round(pedalForceFor1G_N * 0.2248)} lbf for 1.0g). Consider smaller master cylinder bores (e.g. 0.625" F / 0.700" R) or higher pedal ratio.`
    );
  } else if (pedalForceFor1G_N < 180) {
    warnings.push(
      `Very light/sensitive pedal (${Math.round(pedalForceFor1G_N)} N for 1.0g) — risk of over-long pedal travel or poor threshold modulation. Step up master cylinder bore size.`
    );
  }

  return {
    frontLineBar,
    rearLineBar,
    frontLinePsi: frontLineBar * 14.5038,
    rearLinePsi: rearLineBar * 14.5038,
    frontTorqueNm,
    rearTorqueNm,
    actualFrontBiasPct,
    idealFrontBiasAtTargetG,
    achievedDecelG,
    pedalForceFor1G_N,
    lockupOrder,
    curve,
    warnings,
  };
}

// ============================================================================
// 7. RIDE FREQUENCY, ANTI-ROLL BAR (ARB) & CORNER-WEIGHT BALANCE
// ============================================================================

export interface RideArbInput {
  flWeightKg: number;
  frWeightKg: number;
  rlWeightKg: number;
  rrWeightKg: number;
  unsprungFrontPerCornerKg: number;
  unsprungRearPerCornerKg: number;
  frontTrackMm: number;
  rearTrackMm: number;
  frontSpringNmm: number;
  frontMotionRatio: number;
  rearSpringNmm: number;
  rearMotionRatio: number;
  // Front ARB
  frontArbOdMm: number;
  frontArbIdMm: number;
  frontArbLengthMm: number;
  frontArbArmMm: number;
  frontArbMr: number;
  // Rear ARB
  rearArbOdMm: number;
  rearArbIdMm: number;
  rearArbLengthMm: number;
  rearArbArmMm: number;
  rearArbMr: number;
}

export interface RideArbResult {
  totalWeightKg: number;
  frontPct: number;
  leftPct: number;
  crossWeightKg: number;
  crossWeightPct: number;
  frontWheelRateNmm: number;
  rearWheelRateNmm: number;
  frontRideFreqHz: number;
  rearRideFreqHz: number;
  freqRatioRearToFront: number;
  frontArbWheelRateNmm: number;
  rearArbWheelRateNmm: number;
  frontRollStiffNmDeg: number;
  rearRollStiffNmDeg: number;
  frontRollStiffPct: number; // TLLTD proxy
  balanceVerdict: string;
  targetBandNote: string;
}

function calcArbWheelRateNmm(
  odMm: number,
  idMm: number,
  lenMm: number,
  armMm: number,
  mr: number
): number {
  if (odMm <= 1 || lenMm <= 10 || armMm <= 10) return 0;
  const safeId = Math.max(0, Math.min(odMm - 1.5, idMm));
  const G_MPa = 79300; // Steel shear modulus G = 79.3 GPa = 79,300 N/mm²
  // Classic Staniforth / Milliken torsion bar stiffness at one arm tip (opposite wheel roll):
  // K_tip (N/mm) = (G * pi * (D^4 - d^4)) / (16 * L * A^2)  [two-wheel roll doubles twist per wheel -> factor 16 instead of 32]
  const kBarTip =
    (G_MPa * Math.PI * (Math.pow(odMm, 4) - Math.pow(safeId, 4))) /
    (16 * lenMm * armMm * armMm);
  return kBarTip * mr * mr;
}

export function calculateRideArbCorners(input: RideArbInput): RideArbResult {
  const fl = Math.max(50, input.flWeightKg || 255);
  const fr = Math.max(50, input.frWeightKg || 250);
  const rl = Math.max(50, input.rlWeightKg || 222);
  const rr = Math.max(50, input.rrWeightKg || 228);
  const totalWeightKg = fl + fr + rl + rr;
  const frontPct = ((fl + fr) / totalWeightKg) * 100;
  const leftPct = ((fl + rl) / totalWeightKg) * 100;
  const crossWeightKg = fr + rl;
  const crossWeightPct = (crossWeightKg / totalWeightKg) * 100;

  const frontSprungCorner = Math.max(30, (fl + fr) / 2 - (input.unsprungFrontPerCornerKg || 32));
  const rearSprungCorner = Math.max(30, (rl + rr) / 2 - (input.unsprungRearPerCornerKg || 36));

  const frontWheelRateNmm = (input.frontSpringNmm || 52) * Math.pow(input.frontMotionRatio || 0.9, 2);
  const rearWheelRateNmm = (input.rearSpringNmm || 38) * Math.pow(input.rearMotionRatio || 0.88, 2);

  // Natural frequency f = (1 / 2pi) * sqrt(K_w [N/m] / m_s [kg])
  const frontRideFreqHz = (1 / (2 * Math.PI)) * Math.sqrt((frontWheelRateNmm * 1000) / frontSprungCorner);
  const rearRideFreqHz = (1 / (2 * Math.PI)) * Math.sqrt((rearWheelRateNmm * 1000) / rearSprungCorner);
  const freqRatioRearToFront = frontRideFreqHz > 0.1 ? rearRideFreqHz / frontRideFreqHz : 1;

  const frontArbWheelRateNmm = calcArbWheelRateNmm(
    input.frontArbOdMm,
    input.frontArbIdMm,
    input.frontArbLengthMm,
    input.frontArbArmMm,
    input.frontArbMr || 0.85
  );
  const rearArbWheelRateNmm = calcArbWheelRateNmm(
    input.rearArbOdMm,
    input.rearArbIdMm,
    input.rearArbLengthMm,
    input.rearArbArmMm,
    input.rearArbMr || 0.85
  );

  // Axle Roll Stiffness (Nm/deg) = (pi / 180) * 0.5 * T_m^2 * (Kw_Nm + Karb_Nm)
  const tF = (input.frontTrackMm || 1380) / 1000;
  const tR = (input.rearTrackMm || 1360) / 1000;
  const frontRollStiffNmDeg =
    (Math.PI / 180) * 0.5 * tF * tF * ((frontWheelRateNmm + frontArbWheelRateNmm) * 1000);
  const rearRollStiffNmDeg =
    (Math.PI / 180) * 0.5 * tR * tR * ((rearWheelRateNmm + rearArbWheelRateNmm) * 1000);

  const frontRollStiffPct =
    frontRollStiffNmDeg + rearRollStiffNmDeg > 0
      ? (frontRollStiffNmDeg / (frontRollStiffNmDeg + rearRollStiffNmDeg)) * 100
      : 55;

  const diffVsWeight = frontRollStiffPct - frontPct;
  let balanceVerdict = 'Neutral / Slight Safe Understeer';
  if (diffVsWeight > 8) balanceVerdict = 'Strong Understeer Bias (Front Roll Stiff)';
  else if (diffVsWeight < -3) balanceVerdict = 'Oversteer Bias (Rear Roll Stiff — Lively Tail)';

  let targetBandNote = 'Fast Road / Tarmac Rally (1.8–2.4 Hz)';
  if (frontRideFreqHz < 1.65) targetBandNote = 'Loose Gravel / Forest Rally Soft (1.2–1.65 Hz)';
  else if (frontRideFreqHz >= 2.4 && frontRideFreqHz <= 3.4) targetBandNote = 'Circuit Race / Slicks Non-Aero (2.4–3.4 Hz)';
  else if (frontRideFreqHz > 3.4) targetBandNote = 'High-Downforce Aero Race (>3.4 Hz)';

  return {
    totalWeightKg,
    frontPct,
    leftPct,
    crossWeightKg,
    crossWeightPct,
    frontWheelRateNmm,
    rearWheelRateNmm,
    frontRideFreqHz,
    rearRideFreqHz,
    freqRatioRearToFront,
    frontArbWheelRateNmm,
    rearArbWheelRateNmm,
    frontRollStiffNmDeg,
    rearRollStiffNmDeg,
    frontRollStiffPct,
    balanceVerdict,
    targetBandNote,
  };
}

// ============================================================================
// 8. STEERING ACKERMANN, RACK RATIO & ROSE JOINT (ROD END) REFERENCE
// ============================================================================

export interface SteeringInput {
  wheelbaseMm: number;
  kingpinTrackMm: number;
  innerLockAngleDeg: number;
  ackermannPct: number; // 100% = true geometric Ackermann, 0% = parallel
  rackTravelMmPerRev: number; // e.g. 52 mm/rev quick rack
  steeringArmLenMm: number;
  totalRackStrokeMm: number;
}

export interface SteeringResult {
  idealAckermannArmDeg: number;
  outerWheelAngleDeg: number;
  parallelOuterAngleDeg: number;
  toeOutOnTurnsDeg: number;
  turningCircleM: number;
  turnsLockToLock: number;
  steeringRatioOverall: number;
}

export interface RoseJointSpec {
  id: string;
  series: 'Metric (Aurora/FK)' | 'Imperial UNF (Aurora/NMB)';
  designation: string;
  boreMm: number;
  thread: string;
  staticRadialLoadKN: number;
  ballWidthMm: number;
  stdMisalignDeg: number;
  hiMisalignDeg: number;
  recBoltGrade: string;
  typicalUse: string;
}

export const ROSE_JOINT_TABLE: RoseJointSpec[] = [
  { id: 'M6-XAM', series: 'Metric (Aurora/FK)', designation: 'M6 × 1.0 Chromoly', boreMm: 6.0, thread: 'M6×1.0', staticRadialLoadKN: 12.8, ballWidthMm: 9.0, stdMisalignDeg: 13, hiMisalignDeg: 22, recBoltGrade: 'M6 12.9', typicalUse: 'Throttle linkages, ARB drop-links (light)' },
  { id: 'M8-XAM', series: 'Metric (Aurora/FK)', designation: 'M8 × 1.25 Chromoly', boreMm: 8.0, thread: 'M8×1.25', staticRadialLoadKN: 21.5, ballWidthMm: 12.0, stdMisalignDeg: 14, hiMisalignDeg: 25, recBoltGrade: 'M8 12.9', typicalUse: 'ARB blades, gear linkages, light pushrods' },
  { id: 'M10-XAM', series: 'Metric (Aurora/FK)', designation: 'M10 × 1.5 Chromoly', boreMm: 10.0, thread: 'M10×1.5', staticRadialLoadKN: 33.4, ballWidthMm: 14.0, stdMisalignDeg: 14, hiMisalignDeg: 26, recBoltGrade: 'M10 12.9', typicalUse: 'Upper wishbones (light kit cars), steering tie-rods' },
  { id: 'M12-XAM', series: 'Metric (Aurora/FK)', designation: 'M12 × 1.75 Chromoly', boreMm: 12.0, thread: 'M12×1.75', staticRadialLoadKN: 49.0, ballWidthMm: 16.0, stdMisalignDeg: 13, hiMisalignDeg: 26, recBoltGrade: 'M12 12.9', typicalUse: 'Escort 4-link bars, Panhard rods, rally TCAs' },
  { id: 'M14-XAM', series: 'Metric (Aurora/FK)', designation: 'M14 × 2.0 Chromoly', boreMm: 14.0, thread: 'M14×2.0', staticRadialLoadKN: 66.5, ballWidthMm: 19.0, stdMisalignDeg: 15, hiMisalignDeg: 28, recBoltGrade: 'M14 12.9', typicalUse: 'Heavy tarmac/gravel trailing arms & Watts bellcrank' },
  { id: 'M16-XAM', series: 'Metric (Aurora/FK)', designation: 'M16 × 2.0 Chromoly', boreMm: 16.0, thread: 'M16×2.0', staticRadialLoadKN: 88.0, ballWidthMm: 21.0, stdMisalignDeg: 15, hiMisalignDeg: 28, recBoltGrade: 'M16 12.9', typicalUse: 'Gravel rally lower links, heavy off-road radius arms' },
  { id: 'AM-6', series: 'Imperial UNF (Aurora/NMB)', designation: '3/8"-24 (AM-6T / JMX-6)', boreMm: 9.525, thread: '3/8"-24 UNF', staticRadialLoadKN: 42.4, ballWidthMm: 12.7, stdMisalignDeg: 12, hiMisalignDeg: 24, recBoltGrade: 'AN6 (3/8")', typicalUse: 'Formula Ford / Locost wishbones & pushrods' },
  { id: 'AM-7', series: 'Imperial UNF (Aurora/NMB)', designation: '7/16"-20 (AM-7T / JMX-7)', boreMm: 11.113, thread: '7/16"-20 UNF', staticRadialLoadKN: 54.0, ballWidthMm: 14.3, stdMisalignDeg: 12, hiMisalignDeg: 25, recBoltGrade: 'AN7 (7/16")', typicalUse: 'Clubman rally tie-rods & upper 4-link bars' },
  { id: 'AM-8', series: 'Imperial UNF (Aurora/NMB)', designation: '1/2"-20 (AM-8T / JMX-8)', boreMm: 12.7, thread: '1/2"-20 UNF', staticRadialLoadKN: 72.1, ballWidthMm: 15.9, stdMisalignDeg: 12, hiMisalignDeg: 26, recBoltGrade: 'AN8 (1/2")', typicalUse: 'Escort Gr.4 4-link, compression struts, Panhard' },
  { id: 'AM-10', series: 'Imperial UNF (Aurora/NMB)', designation: '5/8"-18 (AM-10T / JMX-10)', boreMm: 15.875, thread: '5/8"-18 UNF', staticRadialLoadKN: 99.6, ballWidthMm: 19.1, stdMisalignDeg: 14, hiMisalignDeg: 28, recBoltGrade: 'AN10 (5/8")', typicalUse: 'Heavy rally lower control arms & live-axle torque arms' },
  { id: 'AM-12', series: 'Imperial UNF (Aurora/NMB)', designation: '3/4"-16 (AM-12T / JMX-12)', boreMm: 19.05, thread: '3/4"-16 UNF', staticRadialLoadKN: 125.0, ballWidthMm: 22.2, stdMisalignDeg: 14, hiMisalignDeg: 28, recBoltGrade: 'AN12 (3/4")', typicalUse: 'Raid/Baja trailing arms & heavy GT suspension' },
];

export function calculateSteeringAckermann(input: SteeringInput): SteeringResult {
  const wb = Math.max(1500, input.wheelbaseMm || 2408);
  const tr = Math.max(900, input.kingpinTrackMm || 1290);
  const innerDeg = Math.max(5, Math.min(50, input.innerLockAngleDeg || 32));
  const ack = Math.max(0, Math.min(130, input.ackermannPct ?? 85)) / 100;

  const idealAckermannArmDeg = (Math.atan((tr / 2) / wb) * 180) / Math.PI;
  const innerRad = (innerDeg * Math.PI) / 180;
  // True 100% Ackermann: cot(outer) - cot(inner) = track / wheelbase
  const cotOuter100 = 1 / Math.tan(innerRad) + tr / wb;
  const outer100Deg = (Math.atan(1 / cotOuter100) * 180) / Math.PI;
  const outerWheelAngleDeg = innerDeg - ack * (innerDeg - outer100Deg);
  const toeOutOnTurnsDeg = innerDeg - outerWheelAngleDeg;

  // Turning circle diameter (wall-to-wall approx from outer wheel radius)
  const outerRad = (Math.max(3, outerWheelAngleDeg) * Math.PI) / 180;
  const turningRadiusMm = wb / Math.sin(outerRad) + 180;
  const turningCircleM = (turningRadiusMm * 2) / 1000;

  const rackPerRev = Math.max(20, input.rackTravelMmPerRev || 52);
  const rackStroke = Math.max(60, input.totalRackStrokeMm || 130);
  const turnsLockToLock = rackStroke / rackPerRev;

  const armLen = Math.max(70, input.steeringArmLenMm || 122);
  // Deg wheel turn per 1 rev (360° steering wheel)
  const wheelDegPerRev = (Math.asin(Math.min(0.95, rackPerRev / armLen)) * 180) / Math.PI;
  const steeringRatioOverall = 360 / Math.max(5, wheelDegPerRev);

  return {
    idealAckermannArmDeg,
    outerWheelAngleDeg,
    parallelOuterAngleDeg: innerDeg,
    toeOutOnTurnsDeg,
    turningCircleM,
    turnsLockToLock,
    steeringRatioOverall,
  };
}

// ============================================================================
// 9. WORKSHOP CG HEIGHT & WEIGHT TRANSFER CALCULATOR
// ============================================================================

export interface CgHeightInput {
  wheelbaseMm: number;
  tireRadiusMm: number;
  levelFrontWeightKg: number;
  levelRearWeightKg: number;
  raisedAxle: 'rear' | 'front';
  raiseHeightMm: number;
  raisedLevelAxleWeightKg: number; // new reading on the NON-lifted axle
  testAccelG: number;
  testBrakeG: number;
}

export interface CgHeightResult {
  totalMassKg: number;
  frontStaticPct: number;
  cgFromFrontMm: number;
  cgHeightMm: number;
  weightDeltaKg: number;
  tiltAngleDeg: number;
  brakeTransferKg: number;
  accelTransferKg: number;
  validMeasurement: boolean;
  warning: string | null;
}

export function calculateCgHeight(input: CgHeightInput): CgHeightResult {
  const wb = Math.max(1500, input.wheelbaseMm || 2408);
  const rTire = Math.max(180, input.tireRadiusMm || 295);
  const wF = Math.max(100, input.levelFrontWeightKg || 505);
  const wR = Math.max(100, input.levelRearWeightKg || 445);
  const totalMassKg = wF + wR;
  const frontStaticPct = (wF / totalMassKg) * 100;
  const cgFromFrontMm = wb * (wR / totalMassKg);

  const h = Math.max(50, Math.min(wb * 0.45, input.raiseHeightMm || 300));
  const baseWeight = input.raisedAxle === 'rear' ? wF : wR;
  const weightDeltaKg = input.raisedLevelAxleWeightKg - baseWeight;

  const tiltRad = Math.asin(Math.min(0.85, h / wb));
  const tiltAngleDeg = (tiltRad * 180) / Math.PI;
  const horizProj = Math.sqrt(Math.max(1, wb * wb - h * h));

  // Staniforth exact workshop formula: H_cg = R_tire + (DeltaW * L * cos(theta)) / (W_total * sin(theta))
  // Note: cos/sin = horizProj / h
  const cgAboveAxleMm = (weightDeltaKg * wb * horizProj) / (totalMassKg * h);
  const cgHeightMm = rTire + cgAboveAxleMm;

  const brakeTransferKg = (totalMassKg * (input.testBrakeG || 1.1) * Math.max(150, cgHeightMm)) / wb;
  const accelTransferKg = (totalMassKg * (input.testAccelG || 0.75) * Math.max(150, cgHeightMm)) / wb;

  let warning: string | null = null;
  let validMeasurement = true;
  if (weightDeltaKg <= 0) {
    validMeasurement = false;
    warning =
      'The raised-axle reading on the grounded scales must be HIGHER than the level weight (remember to lock suspension solid before lifting!).';
  } else if (cgHeightMm < 220 || cgHeightMm > 850) {
    warning = `Calculated CG height (${Math.round(cgHeightMm)} mm) looks unusual for a car — check that suspension droop was locked solid and wheel chocks did not bind scales.`;
  }

  return {
    totalMassKg,
    frontStaticPct,
    cgFromFrontMm,
    cgHeightMm,
    weightDeltaKg,
    tiltAngleDeg,
    brakeTransferKg,
    accelTransferKg,
    validMeasurement,
    warning,
  };
}

// ============================================================================
// 10. CHASSIS TUBE STIFFNESS-TO-WEIGHT COMPARATOR
// ============================================================================

export type TubeShapeKind = 'round' | 'square-rhs';

export interface TubeCompareSpec {
  label: string;
  shape: TubeShapeKind;
  outerMm: number; // OD or Width
  heightMm: number; // OD or Height
  wallMm: number;
  material: 'steel' | 'aluminum';
}

export interface TubeSectionMetrics {
  areaMm2: number;
  massKgPerM: number;
  ixMm4: number;
  jMm4: number;
  zMm3: number;
  bendStiffPerKg: number; // E * I / mass (relative kN·m² per kg/m)
  torsionStiffPerKg: number; // G * J / mass
}

export const CHASSIS_TUBE_LIBRARY: TubeCompareSpec[] = [
  { label: '25.4 × 1.6 mm Round (1"×16ga)', shape: 'round', outerMm: 25.4, heightMm: 25.4, wallMm: 1.6, material: 'steel' },
  { label: '25.4 × 2.0 mm Round (1"×14ga)', shape: 'round', outerMm: 25.4, heightMm: 25.4, wallMm: 2.0, material: 'steel' },
  { label: '31.75 × 1.6 mm Round (1¼"×16ga)', shape: 'round', outerMm: 31.75, heightMm: 31.75, wallMm: 1.6, material: 'steel' },
  { label: '38.1 × 2.0 mm Round (1½"×14ga)', shape: 'round', outerMm: 38.1, heightMm: 38.1, wallMm: 2.0, material: 'steel' },
  { label: '45.0 × 2.5 mm CDS FIA Main Hoop', shape: 'round', outerMm: 45.0, heightMm: 45.0, wallMm: 2.5, material: 'steel' },
  { label: '45.0 × 1.6 mm T45/4130 Thinwall', shape: 'round', outerMm: 45.0, heightMm: 45.0, wallMm: 1.6, material: 'steel' },
  { label: '50.0 × 2.0 mm CDS FIA Main Hoop', shape: 'round', outerMm: 50.0, heightMm: 50.0, wallMm: 2.0, material: 'steel' },
  { label: '25 × 25 × 1.6 mm RHS (Locost)', shape: 'square-rhs', outerMm: 25, heightMm: 25, wallMm: 1.6, material: 'steel' },
  { label: '25 × 25 × 2.0 mm RHS (Spaceframe)', shape: 'square-rhs', outerMm: 25, heightMm: 25, wallMm: 2.0, material: 'steel' },
  { label: '30 × 30 × 2.0 mm RHS', shape: 'square-rhs', outerMm: 30, heightMm: 30, wallMm: 2.0, material: 'steel' },
  { label: '40 × 25 × 2.0 mm Rect RHS (Edge)', shape: 'square-rhs', outerMm: 25, heightMm: 40, wallMm: 2.0, material: 'steel' },
  { label: '50 × 25 × 2.0 mm Rect RHS (Edge)', shape: 'square-rhs', outerMm: 25, heightMm: 50, wallMm: 2.0, material: 'steel' },
  { label: '50 × 50 × 2.5 mm Heavy Chassis', shape: 'square-rhs', outerMm: 50, heightMm: 50, wallMm: 2.5, material: 'steel' },
  { label: '38.1 × 3.2 mm 6061-T6 Alu Round', shape: 'round', outerMm: 38.1, heightMm: 38.1, wallMm: 3.2, material: 'aluminum' },
];

export function calculateTubeSection(spec: TubeCompareSpec): TubeSectionMetrics {
  const t = Math.max(0.5, spec.wallMm);
  const E_GPa = spec.material === 'aluminum' ? 69 : 205;
  const G_GPa = spec.material === 'aluminum' ? 26 : 79.3;
  const densityKgM3 = spec.material === 'aluminum' ? 2700 : 7850;

  let areaMm2 = 0;
  let ixMm4 = 0;
  let jMm4 = 0;
  let zMm3 = 0;

  if (spec.shape === 'round') {
    const D = Math.max(t * 2.2, spec.outerMm);
    const d = Math.max(0.5, D - 2 * t);
    areaMm2 = (Math.PI / 4) * (D * D - d * d);
    ixMm4 = (Math.PI / 64) * (Math.pow(D, 4) - Math.pow(d, 4));
    jMm4 = ixMm4 * 2;
    zMm3 = ixMm4 / (D / 2);
  } else {
    const B = Math.max(t * 2.2, spec.outerMm);
    const H = Math.max(t * 2.2, spec.heightMm);
    const b = Math.max(0.5, B - 2 * t);
    const h = Math.max(0.5, H - 2 * t);
    areaMm2 = B * H - b * h;
    ixMm4 = (B * Math.pow(H, 3) - b * Math.pow(h, 3)) / 12;
    // Bredt-Batho thin-wall closed rectangular torsion constant J = 4 * Am^2 * t / perimeter
    const Am = (B - t) * (H - t);
    const perim = 2 * ((B - t) + (H - t));
    jMm4 = (4 * Am * Am * t) / Math.max(1, perim);
    zMm3 = ixMm4 / (H / 2);
  }

  const massKgPerM = (areaMm2 / 1_000_000) * densityKgM3;
  // EI in kN·m² = E_GPa * ixMm4 * 1e-6
  const eiKNm2 = E_GPa * ixMm4 * 1e-6;
  const gjKNm2 = G_GPa * jMm4 * 1e-6;

  return {
    areaMm2,
    massKgPerM,
    ixMm4,
    jMm4,
    zMm3,
    bendStiffPerKg: eiKNm2 / Math.max(0.05, massKgPerM),
    torsionStiffPerKg: gjKNm2 / Math.max(0.05, massKgPerM),
  };
}

// ============================================================================
// 11. AN FITTINGS, FUEL SYSTEM & EXHAUST HEADER SIZER
// ============================================================================

export interface AnFittingSpec {
  dash: string;
  hoseIdIn: string;
  hoseIdMm: number;
  jicThread: string;
  wrenchHexIn: string;
  maxFlowLph: number;
  typicalUse: string;
}

export const AN_FITTING_TABLE: AnFittingSpec[] = [
  { dash: '-3 AN', hoseIdIn: '3/16"', hoseIdMm: 4.8, jicThread: '3/8"-24 UNF', wrenchHexIn: '1/2"', maxFlowLph: 70, typicalUse: 'Braided PTFE brake & clutch hydraulic lines, oil pressure gauge' },
  { dash: '-4 AN', hoseIdIn: '1/4"', hoseIdMm: 6.4, jicThread: '7/16"-20 UNF', wrenchHexIn: '9/16"', maxFlowLph: 140, typicalUse: 'Turbo oil feed, clutch line, nitrous, vacuum/boost' },
  { dash: '-6 AN', hoseIdIn: '3/8"', hoseIdMm: 9.5, jicThread: '9/16"-18 UNF', wrenchHexIn: '11/16"', maxFlowLph: 340, typicalUse: 'Standard EFI fuel supply & return (up to ~500 HP petrol)' },
  { dash: '-8 AN', hoseIdIn: '1/2"', hoseIdMm: 12.7, jicThread: '3/4"-16 UNF', wrenchHexIn: '7/8"', maxFlowLph: 680, typicalUse: 'High-HP EFI / E85 fuel feed, diff/gearbox cooler lines' },
  { dash: '-10 AN', hoseIdIn: '5/8"', hoseIdMm: 15.9, jicThread: '7/8"-14 UNF', wrenchHexIn: '1"', maxFlowLph: 1150, typicalUse: 'Engine oil cooler, turbo oil drain, catch-can breathers' },
  { dash: '-12 AN', hoseIdIn: '3/4"', hoseIdMm: 19.1, jicThread: '1-1/16"-12 UN', wrenchHexIn: '1-1/4"', maxFlowLph: 1850, typicalUse: 'Dry-sump tank feed/scavenge, high-flow breathers' },
  { dash: '-16 AN', hoseIdIn: '1"', hoseIdMm: 25.4, jicThread: '1-5/16"-12 UN', wrenchHexIn: '1-1/2"', maxFlowLph: 3400, typicalUse: 'Radiator coolant hoses, large dry-sump tank return' },
];

export type FuelTypeId = 'petrol-na' | 'petrol-turbo' | 'e85-na' | 'e85-turbo' | 'methanol';

export interface FuelExhaustInput {
  targetHp: number;
  cylinders: number;
  fuelType: FuelTypeId;
  maxDutyPct: number;
  // Exhaust
  displacementCc: number;
  peakRpm: number;
  exhaustValveDiaMm: number;
}

export interface FuelExhaustResult {
  bsfc: number;
  injectorLbHr: number;
  injectorCcMin: number;
  pumpLphAtPressure: number;
  recFeedAn: string;
  recReturnAn: string;
  // Exhaust
  primaryIdMm: number;
  primaryOdMm: number;
  primaryLengthMm: number;
  collectorIdMm: number;
  tailpipeOdMm: number;
}

export function calculateFuelAndExhaust(input: FuelExhaustInput): FuelExhaustResult {
  const hp = Math.max(40, input.targetHp || 220);
  const cyl = Math.max(1, Math.min(12, Math.round(input.cylinders || 4)));
  const duty = Math.max(60, Math.min(95, input.maxDutyPct || 80)) / 100;

  const bsfcMap: Record<FuelTypeId, { bsfc: number; sg: number }> = {
    'petrol-na': { bsfc: 0.50, sg: 0.74 },
    'petrol-turbo': { bsfc: 0.62, sg: 0.74 },
    'e85-na': { bsfc: 0.68, sg: 0.785 },
    'e85-turbo': { bsfc: 0.82, sg: 0.785 },
    methanol: { bsfc: 1.05, sg: 0.79 },
  };
  const f = bsfcMap[input.fuelType] ?? bsfcMap['petrol-na'];

  const totalFuelLbHr = hp * f.bsfc;
  const injectorLbHr = totalFuelLbHr / (cyl * duty);
  const injectorCcMin = injectorLbHr * (453.592 / (60 * f.sg));
  // Pump flow with 25% safety margin
  const pumpLphAtPressure = (totalFuelLbHr * 453.592 * 1.25) / (1000 * f.sg);

  const recFeedAn = pumpLphAtPressure > 420 ? '-10 AN' : pumpLphAtPressure > 260 ? '-8 AN' : '-6 AN';
  const recReturnAn = pumpLphAtPressure > 380 ? '-8 AN' : '-6 AN';

  // Exhaust Header Sizing (A. Graham Bell / Staniforth tuned 4-stroke empirical equations)
  const cc = Math.max(500, input.displacementCc || 1998);
  const cylCc = cc / cyl;
  const rpm = Math.max(3500, Math.min(13000, input.peakRpm || 7200));
  // Tuned primary length (mm): L_in = (850 * (180 + EVO_deg)) / RPM - 3 -> typical race cam EVO ~60° => ~240
  const primaryLenIn = (850 * 240) / rpm - 3;
  const primaryLengthMm = Math.max(380, Math.min(1100, primaryLenIn * 25.4));
  // Primary ID (mm): D_in = sqrt(cyl_ci / ((L_in + 3) * 25)) * 2.1
  const cylCi = cylCc / 16.387;
  const primaryIdIn = Math.sqrt(cylCi / ((primaryLenIn + 3) * 25)) * 2.1;
  const primaryIdMm = Math.max(28, Math.min(60, primaryIdIn * 25.4));
  const primaryOdMm = primaryIdMm + 3.2; // 1.6mm wall stainless
  const collectorIdMm = primaryIdMm * (cyl >= 6 ? 1.55 : 1.48);
  const tailpipeOdMm = Math.max(50.8, Math.round((collectorIdMm + 3.2) / 3.175) * 3.175);

  return {
    bsfc: f.bsfc,
    injectorLbHr,
    injectorCcMin,
    pumpLphAtPressure,
    recFeedAn,
    recReturnAn,
    primaryIdMm,
    primaryOdMm,
    primaryLengthMm,
    collectorIdMm,
    tailpipeOdMm,
  };
}

// ============================================================================
// 12. FIA HARNESS ANGLES & ROLL CAGE SPEC REFERENCE
// ============================================================================

export interface FiaHarnessInput {
  harnessBarBackMm: number; // horizontal distance behind seat pass-through
  harnessBarDropMm: number; // vertical drop below shoulder pass-through (+ = below, - = above)
  lapBeltAngleDeg: number; // 45–60° ideal
  crotchStrapAngleDeg: number; // 10–20° rear of vertical
}

export interface FiaHarnessResult {
  shoulderAngleDeg: number;
  shoulderStatus: 'FIA Optimal (0°–10°)' | 'FIA Acceptable (10°–20°)' | 'FAIL — Too Steep (>20°)' | 'FAIL — Upward (<0°)';
  lapStatus: 'FIA Compliant (45°–60°)' | 'Warning — Outside 45°–60°';
  crotchStatus: 'FIA Compliant (0°–20°)' | 'Warning — Check Anti-Sub Angle';
  strapLengthMm: number;
}

export function calculateFiaHarness(input: FiaHarnessInput): FiaHarnessResult {
  const back = Math.max(80, input.harnessBarBackMm || 280);
  const drop = input.harnessBarDropMm ?? 35;
  const shoulderAngleDeg = (Math.atan2(drop, back) * 180) / Math.PI;
  const strapLengthMm = Math.hypot(back, drop);

  let shoulderStatus: FiaHarnessResult['shoulderStatus'] = 'FIA Optimal (0°–10°)';
  if (shoulderAngleDeg < 0) shoulderStatus = 'FAIL — Upward (<0°)';
  else if (shoulderAngleDeg > 20) shoulderStatus = 'FAIL — Too Steep (>20°)';
  else if (shoulderAngleDeg > 10) shoulderStatus = 'FIA Acceptable (10°–20°)';

  const lapStatus: FiaHarnessResult['lapStatus'] =
    input.lapBeltAngleDeg >= 45 && input.lapBeltAngleDeg <= 60
      ? 'FIA Compliant (45°–60°)'
      : 'Warning — Outside 45°–60°';

  const crotchStatus: FiaHarnessResult['crotchStatus'] =
    input.crotchStrapAngleDeg >= 0 && input.crotchStrapAngleDeg <= 20
      ? 'FIA Compliant (0°–20°)'
      : 'Warning — Check Anti-Sub Angle';

  return {
    shoulderAngleDeg,
    shoulderStatus,
    lapStatus,
    crotchStatus,
    strapLengthMm,
  };
}

export interface FiaCageTubeRule {
  member: string;
  cdsMinSpec: string;
  t45Or4130Spec: string;
  minTensileMPa: string;
  ruleNote: string;
}

export const FIA_CAGE_TUBE_RULES: FiaCageTubeRule[] = [
  { member: 'Main Rollbar / Lateral Rollbars', cdsMinSpec: '45 × 2.5 mm OR 50 × 2.0 mm', t45Or4130Spec: '45 × 2.0 mm (T45 / ROPS)', minTensileMPa: '350 MPa (CDS) / 620 MPa (T45)', ruleNote: 'Mandatory single continuous bent length · Min bend CLR ≥ 3×OD' },
  { member: 'Front Legs, Backstays, Diagonals & Door Bars', cdsMinSpec: '38 × 2.5 mm OR 40 × 2.0 mm', t45Or4130Spec: '38 × 1.6 mm / 40 × 1.5 mm', minTensileMPa: '350 MPa (CDS) / 620 MPa (T45)', ruleNote: 'Full 360° perimeter TIG/MIG weld · Ovality at bends ≤ 0.9' },
  { member: 'Harness Bar & Gusset Tubes', cdsMinSpec: '38 × 2.5 mm OR 40 × 2.0 mm', t45Or4130Spec: '38 × 1.6 mm', minTensileMPa: '350 MPa', ruleNote: 'Must wrap harness cleanly or use 7/16"-20 UNF FIA eye-bolts' },
  { member: 'Mounting Footplates & Reinforcement Pads', cdsMinSpec: '3.0 mm Steel Plate ≥ 120 cm²', t45Or4130Spec: '3.0 mm Mild Steel Welded', minTensileMPa: '350 MPa', ruleNote: 'Min 3× M8 (Grade 8.8+) bolts per foot OR continuous weld to shell' },
];

export interface MotorsportBoltShearSpec {
  size: string;
  diaMm: number;
  grade: string;
  singleShearKN: number;
  doubleShearKN: number;
  tensileYieldKN: number;
}

export const MOTORSPORT_BOLT_SHEAR_TABLE: MotorsportBoltShearSpec[] = [
  { size: 'AN4 (1/4"-28)', diaMm: 6.35, grade: 'AN / MIL-S-8879', singleShearKN: 16.4, doubleShearKN: 32.8, tensileYieldKN: 20.5 },
  { size: 'AN5 (5/16"-24)', diaMm: 7.94, grade: 'AN / MIL-S-8879', singleShearKN: 25.6, doubleShearKN: 51.2, tensileYieldKN: 32.5 },
  { size: 'AN6 (3/8"-24)', diaMm: 9.53, grade: 'AN / MIL-S-8879', singleShearKN: 36.8, doubleShearKN: 73.6, tensileYieldKN: 49.0 },
  { size: 'AN7 (7/16"-20)', diaMm: 11.11, grade: 'AN / MIL-S-8879', singleShearKN: 50.1, doubleShearKN: 100.2, tensileYieldKN: 66.5 },
  { size: 'AN8 (1/2"-20)', diaMm: 12.7, grade: 'AN / MIL-S-8879', singleShearKN: 65.4, doubleShearKN: 130.8, tensileYieldKN: 88.5 },
  { size: 'M8 × 1.25', diaMm: 8.0, grade: 'ISO 12.9 (1220 MPa)', singleShearKN: 35.6, doubleShearKN: 71.2, tensileYieldKN: 40.3 },
  { size: 'M10 × 1.5', diaMm: 10.0, grade: 'ISO 12.9 (1220 MPa)', singleShearKN: 55.6, doubleShearKN: 111.2, tensileYieldKN: 63.8 },
  { size: 'M12 × 1.75', diaMm: 12.0, grade: 'ISO 12.9 (1220 MPa)', singleShearKN: 80.1, doubleShearKN: 160.2, tensileYieldKN: 92.7 },
  { size: 'M14 × 2.0', diaMm: 14.0, grade: 'ISO 12.9 (1220 MPa)', singleShearKN: 109.0, doubleShearKN: 218.0, tensileYieldKN: 126.5 },
];

// ============================================================================
// COMBINED STATE & DEFAULTS
// ============================================================================

export interface RaceRallyRefState {
  gearbox: GearboxInput;
  brakes: BrakeBiasInput;
  rideArb: RideArbInput;
  steering: SteeringInput;
  cg: CgHeightInput;
  tubeA: TubeCompareSpec;
  tubeB: TubeCompareSpec;
  fuelExhaust: FuelExhaustInput;
  fiaHarness: FiaHarnessInput;
}

export function createDefaultRaceRallyRefState(): RaceRallyRefState {
  return {
    gearbox: {
      presetId: 'ford-type9-sccr',
      ratios: [2.39, 1.69, 1.21, 1.0, 0.87],
      finalDrive: 4.44,
      tireWidthMm: 205,
      tireAspectPct: 60,
      rimDiaIn: 13,
      redlineRpm: 7600,
      shiftRpm: 7400,
      engineTorqueNm: 225,
    },
    brakes: {
      vehicleMassKg: 940,
      staticFrontPct: 53,
      cgHeightMm: 455,
      wheelbaseMm: 2408,
      tireRadiusMm: 295,
      pedalRatio: 5.5,
      pedalForceN: 400,
      balanceBarFrontPct: 52,
      frontMcDiaIn: 0.625,
      rearMcDiaIn: 0.7,
      frontPistonsPerSide: 2,
      frontPistonDiaMm: 38.1,
      frontDiscDiaMm: 285,
      frontPadMu: 0.48,
      rearPistonsPerSide: 1,
      rearPistonDiaMm: 38.1,
      rearDiscDiaMm: 260,
      rearPadMu: 0.44,
      targetDecelG: 1.1,
    },
    rideArb: {
      flWeightKg: 256,
      frWeightKg: 248,
      rlWeightKg: 220,
      rrWeightKg: 226,
      unsprungFrontPerCornerKg: 32,
      unsprungRearPerCornerKg: 36,
      frontTrackMm: 1380,
      rearTrackMm: 1360,
      frontSpringNmm: 52,
      frontMotionRatio: 0.92,
      rearSpringNmm: 36,
      rearMotionRatio: 0.88,
      frontArbOdMm: 22,
      frontArbIdMm: 0,
      frontArbLengthMm: 980,
      frontArbArmMm: 260,
      frontArbMr: 0.85,
      rearArbOdMm: 16,
      rearArbIdMm: 0,
      rearArbLengthMm: 940,
      rearArbArmMm: 220,
      rearArbMr: 0.85,
    },
    steering: {
      wheelbaseMm: 2408,
      kingpinTrackMm: 1290,
      innerLockAngleDeg: 32,
      ackermannPct: 85,
      rackTravelMmPerRev: 54,
      steeringArmLenMm: 122,
      totalRackStrokeMm: 130,
    },
    cg: {
      wheelbaseMm: 2408,
      tireRadiusMm: 295,
      levelFrontWeightKg: 504,
      levelRearWeightKg: 446,
      raisedAxle: 'rear',
      raiseHeightMm: 300,
      raisedLevelAxleWeightKg: 519,
      testAccelG: 0.78,
      testBrakeG: 1.15,
    },
    tubeA: {
      label: '45 × 2.5 mm CDS Round',
      shape: 'round',
      outerMm: 45,
      heightMm: 45,
      wallMm: 2.5,
      material: 'steel',
    },
    tubeB: {
      label: '40 × 40 × 2.0 mm Square RHS',
      shape: 'square-rhs',
      outerMm: 40,
      heightMm: 40,
      wallMm: 2.0,
      material: 'steel',
    },
    fuelExhaust: {
      targetHp: 245,
      cylinders: 4,
      fuelType: 'petrol-na',
      maxDutyPct: 80,
      displacementCc: 1998,
      peakRpm: 7600,
      exhaustValveDiaMm: 34,
    },
    fiaHarness: {
      harnessBarBackMm: 280,
      harnessBarDropMm: 35,
      lapBeltAngleDeg: 52,
      crotchStrapAngleDeg: 15,
    },
  };
}

export function fmtMass(kg: number, unit: UnitSystem, dec = 0): string {
  if (unit === 'in') return `${(kg * 2.20462).toFixed(dec)} lb`;
  return `${kg.toFixed(dec)} kg`;
}

export function fmtSpeed(kmh: number, unit: UnitSystem, dec = 1): string {
  if (unit === 'in') return `${(kmh * 0.621371).toFixed(dec)} mph`;
  return `${kmh.toFixed(dec)} km/h`;
}

export function fmtSpringRate(nmm: number, unit: UnitSystem): string {
  if (unit === 'in') return `${Math.round(nmm * 5.71015)} lb/in`;
  return `${nmm.toFixed(1)} N/mm`;
}
